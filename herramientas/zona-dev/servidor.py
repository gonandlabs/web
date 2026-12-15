#!/usr/bin/env python3
"""
GTL — Zona de desarrollador: servidor para publicar entradas del blog desde la web.

Corre en la Raspberry (como el usuario gonie), escuchando solo en 127.0.0.1:8787.
nginx le pasa las peticiones de https://gonlabs.es/dev/api/... (ver nginx-zona-dev.conf).
Solo usa la biblioteca estándar de Python: no hay nada que instalar.

  Poner o cambiar la contraseña (se pide por teclado, nunca se guarda en claro):
      python3 ~/gtl-dev/servidor.py --cambiar-clave

  Arrancarlo a mano (normalmente lo arranca systemd, ver gtl-dev.service):
      python3 ~/gtl-dev/servidor.py

Seguridad:
  - Contraseña guardada como hash PBKDF2-SHA256 (600 000 vueltas) con sal, en
    ~/gtl-dev/config.json (fuera de la carpeta de la web, permisos 600).
  - Tras 5 intentos fallidos desde la misma IP, esa IP queda bloqueada 15 minutos.
  - Sesión con una cookie aleatoria HttpOnly + Secure + SameSite=Strict que caduca a
    las 8 horas. Las peticiones que cambian algo exigen además la cabecera
    «X-GTL-Dev: 1» y que el Origin sea el de la web (contra CSRF).
  - Todo lo que llega se valida (tamaños, formato de cada campo, tipo real de las
    imágenes) y se escribe de forma atómica, guardando una copia de lo anterior.
"""

import getpass
import gzip
import hashlib
import hmac
import html as html_mod
import json
import os
import re
import secrets
import sys
import textwrap
import unicodedata
import threading
import time
from http import HTTPStatus
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

AQUI = Path(__file__).resolve().parent
CONFIG = Path(os.environ.get("GTL_DEV_CONFIG", AQUI / "config.json"))
WEB = Path(os.environ.get("GTL_DEV_WEB", "/var/www/gonie.es"))
BLOG = WEB / "blog"
ENTRADAS = BLOG / "entradas.json"
IMAGENES = BLOG / "img"
PROYECTOS = WEB / "proyectos"
INDICE = WEB / "escritorio.html"          # el escritorio (index.html es la portada)
IMG_PROYECTOS = WEB / "assets" / "img" / "proyectos"
SKILLS = WEB / "assets" / "img" / "skills"
COPIAS = Path(os.environ.get("GTL_DEV_COPIAS", AQUI / "copias"))
# Archivos de la web cambiados desde aquí (publicar.sh se los trae a git y luego lo vacía)
CAMBIOS = Path(os.environ.get("GTL_DEV_CAMBIOS", AQUI / "cambios.txt"))
# Mientras publicar.sh sube la web, este archivo existe y no se dejan cambiar proyectos
CANDADO = Path(os.environ.get("GTL_DEV_CANDADO", AQUI / "publicando"))
ORIGENES = set(os.environ.get("GTL_DEV_ORIGENES", "https://gonlabs.es,https://www.gonlabs.es").split(","))
PUERTO = int(os.environ.get("GTL_DEV_PUERTO", "8787"))
# Registro de páginas vistas que escribe nginx (ver nginx-visitas.conf) y el resumen guardado
LOG_VISITAS = Path(os.environ.get("GTL_DEV_LOG_VISITAS", "/var/log/nginx/visitas.log"))
VISITAS = Path(os.environ.get("GTL_DEV_VISITAS", AQUI / "visitas.json"))
COOKIE_SEGURA = os.environ.get("GTL_DEV_COOKIE_INSEGURA") != "1"     # solo para probar en http local

VUELTAS = 600_000
DURACION_SESION = 8 * 3600
MAX_FALLOS = 5
BLOQUEO = 15 * 60
MAX_JSON = 2 * 1024 * 1024
MAX_IMAGEN = 8 * 1024 * 1024
MAX_ENTRADAS = 500
COPIAS_A_GUARDAR = 30

sesiones = {}        # token → caduca (epoch)
fallos = {}          # ip → [número de fallos, bloqueada hasta]
cerrojo = threading.Lock()


# ---------- Contraseña ----------
def hash_clave(clave, sal):
    return hashlib.pbkdf2_hmac("sha256", clave.encode(), sal, VUELTAS).hex()


def leer_config():
    try:
        return json.loads(CONFIG.read_text())
    except FileNotFoundError:
        return {}


def cambiar_clave():
    clave = getpass.getpass("Nueva contraseña de la zona de desarrollador: ")
    if len(clave) < 12:
        sys.exit("Demasiado corta: usa al menos 12 caracteres.")
    if clave != getpass.getpass("Repítela: "):
        sys.exit("No coinciden.")
    sal = secrets.token_bytes(16)
    CONFIG.parent.mkdir(parents=True, exist_ok=True)
    tmp = CONFIG.with_suffix(".tmp")
    tmp.write_text(json.dumps({"sal": sal.hex(), "hash": hash_clave(clave, sal), "vueltas": VUELTAS}))
    os.chmod(tmp, 0o600)
    os.replace(tmp, CONFIG)
    print("Contraseña guardada. Reinicia el servicio para cerrar las sesiones abiertas:")
    print("    sudo systemctl restart gtl-dev")


def clave_correcta(clave):
    cfg = leer_config()
    if not cfg.get("hash"):
        return False
    calculado = hashlib.pbkdf2_hmac("sha256", clave.encode(), bytes.fromhex(cfg["sal"]), cfg.get("vueltas", VUELTAS)).hex()
    return hmac.compare_digest(calculado, cfg["hash"])


# ---------- Validación de entradas ----------
FECHA = re.compile(r"^\d{4}-\d{2}-\d{2}$")
ID = re.compile(r"^[a-z0-9][a-z0-9-]{0,79}$")
# Imagen de portada: una subida (img/...), un enlace https o una miniatura genérica (gtl:<tema>)
RUTA_IMAGEN = re.compile(r"^(img/[a-z0-9._-]{1,100}|https://[^\s\"'<>]{1,500}|gtl:[a-z0-9-]{1,40})?$")
LIMITES = {"titulo": 200, "resumen": 600, "texto": 200_000}


def validar(datos):
    if not isinstance(datos, dict) or not isinstance(datos.get("entradas"), list):
        raise ValueError("Formato incorrecto.")
    entradas = datos["entradas"]
    if len(entradas) > MAX_ENTRADAS:
        raise ValueError("Demasiadas entradas.")
    limpias, ids = [], set()
    for e in entradas:
        if not isinstance(e, dict):
            raise ValueError("Formato incorrecto.")
        limpia = {}
        for campo in ("id", "titulo", "fecha", "resumen", "imagen", "texto"):
            valor = e.get(campo, "")
            if not isinstance(valor, str):
                raise ValueError(f"El campo «{campo}» tiene que ser texto.")
            limpia[campo] = valor if campo == "texto" else valor.strip()
        if not ID.match(limpia["id"]):
            raise ValueError(f"Dirección no válida: «{limpia['id']}».")
        if limpia["id"] in ids:
            raise ValueError(f"Hay dos entradas con la dirección «{limpia['id']}».")
        ids.add(limpia["id"])
        if not limpia["titulo"]:
            raise ValueError("Hay una entrada sin título.")
        if not FECHA.match(limpia["fecha"]):
            raise ValueError(f"«{limpia['titulo']}» no tiene una fecha válida.")
        if not RUTA_IMAGEN.match(limpia["imagen"]):
            raise ValueError(f"La imagen de «{limpia['titulo']}» no es válida.")
        if limpia["imagen"].startswith("gtl:") and not tema_valido(limpia["imagen"][4:]):
            raise ValueError(f"La miniatura genérica de «{limpia['titulo']}» no existe.")
        for campo, maximo in LIMITES.items():
            if len(limpia[campo]) > maximo:
                raise ValueError(f"El campo «{campo}» de «{limpia['titulo']}» es demasiado largo.")
        limpias.append(limpia)
    return {"entradas": limpias}


def escribir_atomico(destino, contenido):
    destino.parent.mkdir(parents=True, exist_ok=True)
    tmp = destino.with_name(f".{destino.name}.{secrets.token_hex(4)}.tmp")
    tmp.write_bytes(contenido)
    os.chmod(tmp, 0o644)
    os.replace(tmp, destino)


def copia_de_seguridad():
    if not ENTRADAS.exists():
        return
    COPIAS.mkdir(parents=True, exist_ok=True)
    (COPIAS / f"entradas-{time.strftime('%Y%m%d-%H%M%S')}.json").write_bytes(ENTRADAS.read_bytes())
    viejas = sorted(COPIAS.glob("entradas-*.json"))[:-COPIAS_A_GUARDAR]
    for v in viejas:
        v.unlink(missing_ok=True)


# ---------- Imágenes ----------
TIPOS = [
    (b"\xff\xd8\xff", "jpg"),
    (b"\x89PNG\r\n\x1a\n", "png"),
    (b"GIF87a", "gif"),
    (b"GIF89a", "gif"),
]


def tipo_imagen(datos):
    for firma, ext in TIPOS:
        if datos.startswith(firma):
            return ext
    if datos[:4] == b"RIFF" and datos[8:12] == b"WEBP":
        return "webp"
    return None


def nombre_imagen(carpeta, original, ext):
    sin_tildes = unicodedata.normalize("NFKD", Path(original).stem).encode("ascii", "ignore").decode()
    base = re.sub(r"[^a-z0-9_-]+", "-", sin_tildes.lower()).strip("-")[:60] or "imagen"
    nombre = f"{base}.{ext}"
    n = 2
    while (carpeta / nombre).exists():
        nombre = f"{base}-{n}.{ext}"
        n += 1
    return nombre


# ---------- Proyectos ----------
# Cada proyecto es proyectos/<slug>.html (misma estructura en todos) y un icono en
# la ventana «Mis proyectos» de escritorio.html. Aquí se cambian solo las partes que
# tocan: título, subtítulo, el cuerpo del artículo y la ficha técnica.
SLUG = re.compile(r"^[a-z0-9][a-z0-9-]{0,59}$")
MAX_CUERPO = 1_000_000
ICONO = re.compile(r'([ \t]*)<button class="file-icon" data-href="proyectos/([a-z0-9-]+)\.html">.*?<span>(.*?)</span></button>')
P_CABECERA = re.compile(r'([ \t]*)<header class="cv-header">.*?</header>', re.S)
P_CUERPO = re.compile(r"(</header>)(.*?)(\s*</article>)", re.S)
P_FICHA = re.compile(r'<aside class="window ficha-window"[^>]*>', re.S)
P_TITLE = re.compile(r"<title>.*?</title>", re.S)
P_VENTANA = re.compile(r'(<div class="window article-window[^"]*">.*?<span class="title-bar-text">\s*<img[^>]*>\s*)(.*?)(\s*</span>)', re.S)
P_TAREA = re.compile(r'(<span class="task-window active">\s*<img[^>]*>\s*)(.*?)(\s*</span>)', re.S)
P_ANTERIOR = re.compile(r'<a href="[^"]*">◄[^<]*</a>')
P_SIGUIENTE = re.compile(r'<a href="[^"]*">[^<]*►</a>')
CAMPOS_FICHA = ["dificultad", "complejidad", "coste", "tiempo", "estado", "areas", "miniatura"]
# Miniaturas genéricas para artículos sin foto (TEMAS en blog.js): vale cualquier
# tema que tenga su icono en assets/img/skills/ o assets/img/miniaturas/
TEMA = re.compile(r"^[a-z0-9][a-z0-9-]{0,39}$")


def tema_valido(tema):
    return bool(TEMA.match(tema)) and any(
        (WEB / "assets" / "img" / carpeta / f"{tema}.svg").is_file() for carpeta in ("skills", "miniaturas"))
# Lo que no se deja meter en el cuerpo de un proyecto (código que se ejecuta, formularios…)
PROHIBIDO = re.compile(
    r"<\s*/?\s*(script|object|embed|form|base|meta|link|style|article|html|head|body|svg|math)\b"
    r"|javascript\s*:|vbscript\s*:|data\s*:\s*text/html|\son[a-z]+\s*=|srcdoc\s*=", re.I)
IFRAME = re.compile(r"<\s*iframe\b[^>]*>", re.I)
IFRAME_OK = re.compile(r'\ssrc="https://www\.youtube(-nocookie)?\.com/embed/[A-Za-z0-9_?=&;.-]+"')


def leer(p):
    return p.read_bytes().decode("utf-8")


def salto(t):
    return "\r\n" if "\r\n" in t else "\n"


def texto_plano(fragmento):
    return html_mod.unescape(re.sub(r"<[^>]+>", "", fragmento)).strip()


def esc(t):
    return html_mod.escape(t, quote=False)


def apuntar_cambio(*rutas):
    with open(CAMBIOS, "a", encoding="utf-8") as f:
        for r in rutas:
            f.write(Path(r).relative_to(WEB).as_posix() + "\n")


def publicando():
    try:
        return time.time() - CANDADO.stat().st_mtime < 600
    except FileNotFoundError:
        return False


def copia_de(archivo, etiqueta):
    carpeta = COPIAS / "proyectos"
    carpeta.mkdir(parents=True, exist_ok=True)
    (carpeta / f"{etiqueta}-{time.strftime('%Y%m%d-%H%M%S')}.html").write_bytes(archivo.read_bytes())
    for v in sorted(carpeta.glob(f"{etiqueta}-*.html"))[:-COPIAS_A_GUARDAR]:
        v.unlink(missing_ok=True)


def guardar_html(archivo, texto, etiqueta):
    if archivo.exists():
        copia_de(archivo, etiqueta)
    escribir_atomico(archivo, texto.encode("utf-8"))
    apuntar_cambio(archivo)


def lista_proyectos():
    t = leer(INDICE)
    return [{"slug": m[2], "corto": texto_plano(m[3])} for m in ICONO.finditer(t)]


def areas_disponibles():
    return sorted(p.stem for p in SKILLS.glob("*.svg"))


def leer_proyecto(slug):
    t = leer(PROYECTOS / f"{slug}.html").replace("\r\n", "\n")
    cab = P_CABECERA.search(t).group(0)
    h1 = re.search(r"<h1>(.*?)</h1>", cab, re.S)
    sub = re.search(r'<p class="cv-subtitle">(.*?)</p>', cab, re.S)
    cuerpo = textwrap.dedent(P_CUERPO.search(t).group(2).strip("\n")).strip()
    atributos = dict(re.findall(r'data-([a-z]+)="([^"]*)"', P_FICHA.search(t).group(0)))
    corto = next((p["corto"] for p in lista_proyectos() if p["slug"] == slug), slug)
    return {
        "slug": slug, "corto": corto,
        "titulo": texto_plano(h1.group(1)) if h1 else "",
        "subtitulo": texto_plano(sub.group(1)) if sub else "",
        "cuerpo": cuerpo,
        "ficha": {c: html_mod.unescape(atributos.get(c, "")) for c in CAMPOS_FICHA},
    }


def validar_proyecto(d):
    if not isinstance(d, dict):
        raise ValueError("Formato incorrecto.")
    limpio = {}
    for campo, maximo in (("titulo", 200), ("subtitulo", 400), ("cuerpo", MAX_CUERPO)):
        v = d.get(campo, "")
        if not isinstance(v, str) or len(v) > maximo:
            raise ValueError(f"El campo «{campo}» no es válido o es demasiado largo.")
        limpio[campo] = v.strip() if campo != "cuerpo" else v.replace("\r\n", "\n").strip()
    if not limpio["titulo"]:
        raise ValueError("Falta el título.")
    malo = PROHIBIDO.search(limpio["cuerpo"])
    if malo:
        raise ValueError(f"El texto lleva algo que no se permite: «{malo.group(0).strip()}».")
    for f in IFRAME.findall(limpio["cuerpo"]):
        if not IFRAME_OK.search(f):
            raise ValueError("Solo se pueden meter vídeos de YouTube (youtube-nocookie.com/embed/...).")
    ficha = d.get("ficha") or {}
    if not isinstance(ficha, dict):
        raise ValueError("Ficha incorrecta.")
    limpio["ficha"] = {}
    for c in CAMPOS_FICHA:
        v = ficha.get(c, "")
        if not isinstance(v, str) or len(v) > 80:
            raise ValueError(f"El dato «{c}» de la ficha no es válido.")
        v = v.strip()
        if c in ("dificultad", "complejidad") and v not in ("", "1", "2", "3", "4", "5"):
            raise ValueError(f"«{c}» tiene que ser de 1 a 5.")
        if c == "miniatura" and v != "" and not tema_valido(v):
            raise ValueError("Esa miniatura genérica no existe.")
        if c == "areas":
            validas = set(areas_disponibles())
            partes = v.split()
            if any(p not in validas for p in partes):
                raise ValueError("Hay un área de la ficha que no existe.")
            v = " ".join(partes)
        limpio["ficha"][c] = v
    return limpio


def aplicar(t, datos):
    """Mete título, subtítulo, cuerpo y ficha en el HTML de una página de proyecto."""
    nl = salto(t)
    t = t.replace("\r\n", "\n")
    m = P_CABECERA.search(t)
    ind = m.group(1)
    cab = [f'{ind}<header class="cv-header">', f"{ind}    <h1>{esc(datos['titulo'])}</h1>"]
    if datos["subtitulo"]:
        cab.append(f'{ind}    <p class="cv-subtitle">{esc(datos["subtitulo"])}</p>')
    cab.append(f"{ind}</header>")
    t = t[:m.start()] + "\n".join(cab) + t[m.end():]
    cuerpo = textwrap.indent(datos["cuerpo"], ind, lambda linea: linea.strip() != "")
    t = P_CUERPO.sub(lambda x: x.group(1) + ("\n\n" + cuerpo if cuerpo else "") + x.group(3), t, count=1)
    t = P_TITLE.sub(lambda x: f"<title>{esc(datos['titulo'])} - GTL</title>", t, count=1)

    def ficha(x):
        tag = x.group(0)
        for c in CAMPOS_FICHA:
            valor = html_mod.escape(datos["ficha"][c], quote=True)
            if f"data-{c}=" in tag:
                tag = re.sub(rf'data-{c}="[^"]*"', lambda _: f'data-{c}="{valor}"', tag)
            else:
                tag = tag[:-1] + f' data-{c}="{valor}">'
        return tag
    t = P_FICHA.sub(ficha, t, count=1)
    return t.replace("\n", nl)


def nav(anterior, siguiente):
    return (f'<a href="{anterior["slug"]}.html">◄ {esc(anterior["corto"])}</a>',
            f'<a href="{siguiente["slug"]}.html">{esc(siguiente["corto"])} ►</a>')


def crear_proyecto(slug, corto, titulo, subtitulo):
    lista = lista_proyectos()
    if not lista:
        raise ValueError("No encuentro la lista de proyectos en escritorio.html.")
    if any(p["slug"] == slug for p in lista) or (PROYECTOS / f"{slug}.html").exists():
        raise ValueError(f"Ya hay un proyecto «{slug}».")
    primero, ultimo = lista[0], lista[-1]
    nuevo = {"slug": slug, "corto": corto}

    # La página nueva se hace a partir de la del primer proyecto (misma estructura)
    t = leer(PROYECTOS / f"{primero['slug']}.html")
    t = P_VENTANA.sub(lambda x: x.group(1) + esc(corto) + " - WordPad" + x.group(3), t, count=1)
    t = P_TAREA.sub(lambda x: x.group(1) + esc(corto) + x.group(3), t, count=1)
    ant, sig = nav(ultimo, primero)
    t = P_ANTERIOR.sub(lambda _: ant, t, count=1)
    t = P_SIGUIENTE.sub(lambda _: sig, t, count=1)
    t = aplicar(t, {
        "titulo": titulo, "subtitulo": subtitulo,
        "cuerpo": "<h2>¿Qué es?</h2>\n<p>Pronto contaré más sobre este proyecto.</p>",
        "ficha": {c: "" for c in CAMPOS_FICHA},
    })

    # Las flechas ◄ ► de los vecinos: el último apunta al nuevo, y el primero vuelve a él
    t_ult = leer(PROYECTOS / f"{ultimo['slug']}.html")
    t_ult = P_SIGUIENTE.sub(lambda _: nav(nuevo, nuevo)[1], t_ult, count=1)
    if primero == ultimo:
        t_ult = P_ANTERIOR.sub(lambda _: nav(nuevo, nuevo)[0], t_ult, count=1)
    else:
        t_pri = leer(PROYECTOS / f"{primero['slug']}.html")
        t_pri = P_ANTERIOR.sub(lambda _: nav(nuevo, nuevo)[0], t_pri, count=1)

    # El icono en la carpeta «Mis proyectos», detrás del último
    t_ind = leer(INDICE)
    m = list(ICONO.finditer(t_ind))[-1]
    icono = (f'{salto(t_ind)}{m.group(1)}<button class="file-icon" data-href="proyectos/{slug}.html">'
             f'<img src="assets/img/icons/carpeta.ico" alt=""><span>{esc(corto)}</span></button>')
    t_ind = t_ind[:m.end()] + icono + t_ind[m.end():]

    guardar_html(PROYECTOS / f"{slug}.html", t, slug)
    guardar_html(PROYECTOS / f"{ultimo['slug']}.html", t_ult, ultimo["slug"])
    if primero != ultimo:
        guardar_html(PROYECTOS / f"{primero['slug']}.html", t_pri, primero["slug"])
    guardar_html(INDICE, t_ind, "index")


def ordenar_proyectos(orden):
    """Cambia el orden de los iconos de «Mis proyectos» y rehace las flechas ◄ ►."""
    lista = lista_proyectos()
    actuales = [p["slug"] for p in lista]
    if not isinstance(orden, list) or not all(isinstance(s, str) for s in orden) or sorted(orden) != sorted(actuales) or len(set(orden)) != len(orden):
        raise ValueError("La lista de proyectos ha cambiado. Recarga la página y vuelve a probar.")
    if orden == actuales:
        return
    por_slug = {p["slug"]: p for p in lista}
    nueva = [por_slug[s] for s in orden]

    # escritorio.html: los iconos se quedan en su sitio, pero cada hueco recibe el que toca
    t_ind = leer(INDICE)
    marcas = list(ICONO.finditer(t_ind))
    iconos = {m.group(2): m.group(0) for m in marcas}
    partes, ultimo = [], 0
    for m, slug in zip(marcas, orden):
        partes += [t_ind[ultimo:m.start()], iconos[slug]]
        ultimo = m.end()
    partes.append(t_ind[ultimo:])

    # Las flechas: cada proyecto apunta al de antes y al de después (en círculo)
    paginas = []
    for i, p in enumerate(nueva):
        archivo = PROYECTOS / f"{p['slug']}.html"
        t = leer(archivo)
        ant, sig = nav(nueva[i - 1], nueva[(i + 1) % len(nueva)])
        nuevo = P_SIGUIENTE.sub(lambda _: sig, P_ANTERIOR.sub(lambda _: ant, t, count=1), count=1)
        if nuevo != t:
            paginas.append((archivo, nuevo, p["slug"]))

    guardar_html(INDICE, "".join(partes), "index")
    for archivo, texto, slug in paginas:
        guardar_html(archivo, texto, slug)


# ---------- Visitas ----------
# nginx apunta cada página vista en visitas.log (una línea JSON por petición, ver
# nginx-visitas.conf). Aquí se resume: personas distintas por día, páginas más vistas
# y de qué webs llegan. No se guarda ninguna IP: solo un resumen por día y, para no
# contarte a ti, un hash (con sal) de las IPs desde las que entras en la zona de desarrollador.

BOT = re.compile(r"bot|crawl|spider|slurp|curl|wget|python|httpclient|java/|go-http|okhttp|"
                 r"headless|lighthouse|preview|facebookexternalhit|whatsapp|telegram|discord|"
                 r"monitor|uptime|scan|feed|fetch|axios|node|ahrefs|semrush|petal|bytespider|gpt", re.I)
DIAS_HISTORIAL = 400
cache_visitas = {"hora": 0, "datos": None}


def leer_visitas_guardadas():
    try:
        datos = json.loads(VISITAS.read_text(encoding="utf-8"))
        if isinstance(datos, dict):
            datos.setdefault("dias", {})
            datos.setdefault("propias", {})
            if datos.get("sal"):
                return datos
    except (FileNotFoundError, ValueError):
        pass
    return {"sal": secrets.token_hex(16), "dias": {}, "propias": {}}


def guardar_visitas(datos):
    escribir_atomico(VISITAS, (json.dumps(datos, ensure_ascii=False, indent=1) + "\n").encode("utf-8"))
    os.chmod(VISITAS, 0o600)


def huella(sal, *partes):
    return hashlib.sha256("|".join((sal,) + partes).encode()).hexdigest()[:20]


def apuntar_ip_propia(ip):
    """Al entrar en la zona de desarrollador: esa IP no cuenta como visita."""
    with cerrojo:
        datos = leer_visitas_guardadas()
        datos["propias"][huella(datos["sal"], "propia", ip)] = time.strftime("%Y-%m-%d")
        # Las de hace más de 60 días ya no hacen falta (las IPs de casa cambian)
        limite = time.strftime("%Y-%m-%d", time.localtime(time.time() - 60 * 86400))
        datos["propias"] = {h: f for h, f in datos["propias"].items() if f >= limite}
        guardar_visitas(datos)
        cache_visitas["hora"] = 0


def lineas_de_visitas():
    for archivo in sorted(LOG_VISITAS.parent.glob(LOG_VISITAS.name + "*")):
        abrir = gzip.open if archivo.suffix == ".gz" else open
        try:
            with abrir(archivo, "rt", encoding="utf-8", errors="replace") as f:
                yield from f
        except OSError:
            continue


def nombre_pagina(ruta):
    ruta = urlparse(ruta).path or "/"
    if ruta in ("/", "/index.html"):
        return "Portada"
    return ruta.lstrip("/")


def resumen_visitas():
    with cerrojo:
        if cache_visitas["datos"] and time.time() - cache_visitas["hora"] < 60:
            return cache_visitas["datos"]
        guardado = leer_visitas_guardadas()
    sal, propias = guardado["sal"], set(guardado["propias"])
    personas = {}            # día → set de huellas (IP + navegador)
    paginas_dia = {}         # día → páginas vistas
    paginas, origenes = {}, {}
    hay_registro = False
    for linea in lineas_de_visitas():
        hay_registro = True
        try:
            v = json.loads(linea)
        except ValueError:
            continue
        dia = (v.get("t") or "")[:10]
        if not FECHA.match(dia):
            continue
        personas.setdefault(dia, set())              # el día está en el registro (aunque quede a 0)
        paginas_dia.setdefault(dia, 0)
        ip, agente, destino = v.get("ip") or "", v.get("a") or "", v.get("d") or ""
        if v.get("m") != "GET" or v.get("s") not in (200, 304) or not ip:
            continue
        if destino not in ("document", "") or BOT.search(agente) or not agente:
            continue                                  # la web pidiendo páginas por dentro, o un robot
        if huella(sal, "propia", ip) in propias:
            continue                                  # tú
        personas[dia].add(huella(sal, ip, agente))
        paginas_dia[dia] = paginas_dia.get(dia, 0) + 1
        pagina = nombre_pagina(v.get("u") or "/")
        paginas[pagina] = paginas.get(pagina, 0) + 1
        host = urlparse(v.get("r") or "").hostname or ""
        if host and not host.endswith("gonlabs.es"):
            host = host.removeprefix("www.")
            origenes[host] = origenes.get(host, 0) + 1

    # Los días que siguen en el registro se recalculan; los más viejos salen del resumen guardado
    with cerrojo:
        guardado = leer_visitas_guardadas()
        for dia, gente in personas.items():
            guardado["dias"][dia] = {"personas": len(gente), "paginas": paginas_dia[dia]}
        for dia in sorted(guardado["dias"])[:-DIAS_HISTORIAL]:
            del guardado["dias"][dia]
        if personas:
            guardar_visitas(guardado)
        dias = guardado["dias"]
        hoy = time.strftime("%Y-%m-%d")
        hace = lambda n: time.strftime("%Y-%m-%d", time.localtime(time.time() - n * 86400))
        suma = lambda desde: sum(d["personas"] for f, d in dias.items() if f >= desde)
        orden = lambda d: sorted(d.items(), key=lambda x: -x[1])[:10]
        datos = {
            "activo": hay_registro,
            "hoy": dias.get(hoy, {}).get("personas", 0),
            "semana": suma(hace(6)),
            "mes": suma(hace(29)),
            "total": sum(d["personas"] for d in dias.values()),
            "desde": min(dias) if dias else None,
            "dias": [{"fecha": f, **dias.get(f, {"personas": 0, "paginas": 0})}
                     for f in (hace(n) for n in range(29, -1, -1))],
            "paginas": [{"pagina": p, "vistas": n} for p, n in orden(paginas)],
            "origenes": [{"web": w, "visitas": n} for w, n in orden(origenes)],
        }
        cache_visitas.update(hora=time.time(), datos=datos)
        return datos


# ---------- Servidor ----------
class Manejador(BaseHTTPRequestHandler):
    server_version = "GTL-dev"
    sys_version = ""

    def log_message(self, formato, *args):
        sys.stderr.write(f"{self.ip()} {formato % args}\n")

    def ip(self):
        # Detrás de nginx + túnel de Cloudflare: la IP real viene en CF-Connecting-IP
        return self.headers.get("CF-Connecting-IP") or self.headers.get("X-Real-IP") or self.client_address[0]

    def responder(self, codigo, datos=None, cookie=None):
        cuerpo = json.dumps(datos if datos is not None else {}, ensure_ascii=False).encode()
        self.send_response(codigo)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(cuerpo)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        if cookie:
            self.send_header("Set-Cookie", cookie)
        self.end_headers()
        self.wfile.write(cuerpo)

    def error(self, codigo, mensaje):
        self.responder(codigo, {"error": mensaje})

    def cuerpo(self, maximo):
        largo = int(self.headers.get("Content-Length") or 0)
        if largo > maximo:
            raise OverflowError
        return self.rfile.read(largo)

    def token(self):
        c = SimpleCookie(self.headers.get("Cookie") or "")
        return c["gtl_dev"].value if "gtl_dev" in c else None

    def con_sesion(self):
        t = self.token()
        with cerrojo:
            caduca = sesiones.get(t) if t else None
            if caduca and caduca > time.time():
                return True
            if t:
                sesiones.pop(t, None)
        return False

    def peticion_segura(self):
        # Contra CSRF: cabecera propia (un formulario de otra web no puede ponerla) y Origin correcto
        origen = self.headers.get("Origin")
        return self.headers.get("X-GTL-Dev") == "1" and (origen is None or origen in ORIGENES)

    def cookie(self, valor, max_age):
        partes = [f"gtl_dev={valor}", "Path=/dev", "HttpOnly", "SameSite=Strict", f"Max-Age={max_age}"]
        if COOKIE_SEGURA:
            partes.append("Secure")
        return "; ".join(partes)

    def ruta(self):
        return urlparse(self.path).path.rstrip("/")

    # GET /dev/api/sesion  y  GET /dev/api/entradas
    def do_GET(self):
        r = self.ruta()
        if r == "/dev/api/sesion":
            return self.responder(200, {"dentro": self.con_sesion(), "configurada": bool(leer_config().get("hash"))})
        if r == "/dev/api/entradas":
            if not self.con_sesion():
                return self.error(401, "Tienes que iniciar sesión.")
            try:
                datos = json.loads(ENTRADAS.read_text(encoding="utf-8"))
            except FileNotFoundError:
                datos = {"entradas": []}
            return self.responder(200, datos)
        if r == "/dev/api/visitas":
            if not self.con_sesion():
                return self.error(401, "Tienes que iniciar sesión.")
            try:
                return self.responder(200, resumen_visitas())
            except OSError:
                return self.error(500, "No se ha podido leer el registro de visitas.")
        if r in ("/dev/api/proyectos", "/dev/api/proyecto"):
            if not self.con_sesion():
                return self.error(401, "Tienes que iniciar sesión.")
            if r == "/dev/api/proyectos":
                return self.responder(200, {"proyectos": lista_proyectos(), "areas": areas_disponibles()})
            slug = parse_qs(urlparse(self.path).query).get("slug", [""])[0]
            if not SLUG.match(slug) or not (PROYECTOS / f"{slug}.html").exists():
                return self.error(404, "Ese proyecto no existe.")
            try:
                return self.responder(200, leer_proyecto(slug))
            except AttributeError:
                return self.error(500, "Esta página no tiene la estructura de siempre; edítala en el PC.")
        self.error(404, "No existe.")

    def do_POST(self):
        r = self.ruta()
        if not self.peticion_segura():
            return self.error(403, "Petición no permitida.")
        try:
            if r == "/dev/api/entrar":
                return self.entrar()
            if r == "/dev/api/salir":
                t = self.token()
                with cerrojo:
                    sesiones.pop(t, None)
                return self.responder(200, {"ok": True}, cookie=self.cookie("", 0))
            if not self.con_sesion():
                return self.error(401, "Tienes que iniciar sesión.")
            if r == "/dev/api/entradas":
                return self.guardar_entradas()
            if r == "/dev/api/imagen":
                return self.subir_imagen()
            if r in ("/dev/api/proyecto", "/dev/api/proyecto-nuevo", "/dev/api/proyectos-orden"):
                if publicando():
                    return self.error(423, "Se está publicando la web desde el PC. Espera un minuto y vuelve a probar.")
                if r == "/dev/api/proyecto":
                    return self.guardar_proyecto()
                if r == "/dev/api/proyectos-orden":
                    return self.orden_proyectos()
                return self.nuevo_proyecto()
            self.error(404, "No existe.")
        except OverflowError:
            self.error(413, "Demasiado grande.")

    def guardar_proyecto(self):
        try:
            d = json.loads(self.cuerpo(MAX_CUERPO + 100_000))
            slug = d.get("slug", "") if isinstance(d, dict) else ""
            if not isinstance(slug, str) or not SLUG.match(slug) or not (PROYECTOS / f"{slug}.html").exists():
                return self.error(404, "Ese proyecto no existe.")
            datos = validar_proyecto(d)
        except ValueError as e:
            return self.error(400, str(e))
        with cerrojo:
            archivo = PROYECTOS / f"{slug}.html"
            try:
                nuevo = aplicar(leer(archivo), datos)
            except AttributeError:
                return self.error(500, "Esta página no tiene la estructura de siempre; edítala en el PC.")
            guardar_html(archivo, nuevo, slug)
        self.responder(200, {"ok": True})

    def orden_proyectos(self):
        try:
            d = json.loads(self.cuerpo(20_000))
            orden = d.get("orden") if isinstance(d, dict) else None
            with cerrojo:
                ordenar_proyectos(orden)
        except ValueError as e:
            return self.error(400, str(e))
        except AttributeError:
            return self.error(500, "Las páginas de proyecto no tienen la estructura de siempre.")
        self.responder(200, {"ok": True, "proyectos": lista_proyectos()})

    def nuevo_proyecto(self):
        try:
            d = json.loads(self.cuerpo(10_000))
            if not isinstance(d, dict):
                raise ValueError("Formato incorrecto.")
            slug, corto = d.get("slug", ""), d.get("corto", "")
            if not isinstance(slug, str) or not SLUG.match(slug):
                raise ValueError("Dirección no válida: solo minúsculas, números y guiones.")
            if not isinstance(corto, str) or not corto.strip() or len(corto) > 60:
                raise ValueError("Falta el nombre del proyecto (máximo 60 caracteres).")
            datos = validar_proyecto({"titulo": d.get("titulo") or corto, "subtitulo": d.get("subtitulo", "")})
            with cerrojo:
                crear_proyecto(slug, corto.strip(), datos["titulo"], datos["subtitulo"])
        except ValueError as e:
            return self.error(400, str(e))
        except AttributeError:
            return self.error(500, "Las páginas de proyecto no tienen la estructura de siempre.")
        self.responder(200, {"ok": True, "slug": slug})

    def entrar(self):
        ip = self.ip()
        with cerrojo:
            n, hasta = fallos.get(ip, [0, 0])
            if hasta > time.time():
                minutos = int((hasta - time.time()) // 60) + 1
                return self.error(429, f"Demasiados intentos. Espera {minutos} min.")
        try:
            clave = json.loads(self.cuerpo(4096) or b"{}").get("clave", "")
        except (ValueError, AttributeError):
            clave = ""
        if isinstance(clave, str) and clave and clave_correcta(clave):
            with cerrojo:
                fallos.pop(ip, None)
                ahora = time.time()
                for t in [t for t, c in sesiones.items() if c < ahora]:
                    sesiones.pop(t)
                token = secrets.token_urlsafe(32)
                sesiones[token] = ahora + DURACION_SESION
            try:
                apuntar_ip_propia(ip)                   # tus visitas no cuentan en «Visitas»
            except OSError:
                pass
            return self.responder(200, {"ok": True}, cookie=self.cookie(token, DURACION_SESION))
        time.sleep(1)                                   # frena los intentos a ciegas
        with cerrojo:
            n += 1
            fallos[ip] = [0, time.time() + BLOQUEO] if n >= MAX_FALLOS else [n, 0]
        self.error(401, "Contraseña incorrecta.")

    def guardar_entradas(self):
        try:
            datos = validar(json.loads(self.cuerpo(MAX_JSON)))
        except ValueError as e:
            return self.error(400, str(e))
        with cerrojo:
            copia_de_seguridad()
            texto = json.dumps(datos, ensure_ascii=False, indent=4) + "\n"
            escribir_atomico(ENTRADAS, texto.encode("utf-8"))
        self.responder(200, {"ok": True, "entradas": len(datos["entradas"])})

    def subir_imagen(self):
        datos = self.cuerpo(MAX_IMAGEN)
        ext = tipo_imagen(datos)
        if not ext:
            return self.error(400, "Solo se admiten imágenes JPG, PNG, GIF o WEBP.")
        q = parse_qs(urlparse(self.path).query)
        original = q.get("nombre", ["imagen"])[0]
        proyecto = q.get("proyecto", [""])[0]
        if proyecto:
            # Foto de un proyecto: va a assets/img/proyectos/<slug>/
            if not SLUG.match(proyecto) or not (PROYECTOS / f"{proyecto}.html").exists():
                return self.error(404, "Ese proyecto no existe.")
            if publicando():
                return self.error(423, "Se está publicando la web desde el PC. Espera un minuto.")
            carpeta = IMG_PROYECTOS / proyecto
            with cerrojo:
                carpeta.mkdir(parents=True, exist_ok=True)
                nombre = nombre_imagen(carpeta, original, ext)
                escribir_atomico(carpeta / nombre, datos)
                apuntar_cambio(carpeta / nombre)
            return self.responder(200, {"ok": True, "ruta": f"../assets/img/proyectos/{proyecto}/{nombre}"})
        with cerrojo:
            nombre = nombre_imagen(IMAGENES, original, ext)
            escribir_atomico(IMAGENES / nombre, datos)
        self.responder(200, {"ok": True, "ruta": f"img/{nombre}"})


def main():
    if "--cambiar-clave" in sys.argv:
        return cambiar_clave()
    if not leer_config().get("hash"):
        print("Aviso: aún no hay contraseña. Ponla con:  python3 servidor.py --cambiar-clave", file=sys.stderr)
    servidor = ThreadingHTTPServer(("127.0.0.1", PUERTO), Manejador)
    print(f"Zona de desarrollador escuchando en 127.0.0.1:{PUERTO} (web: {WEB})", file=sys.stderr)
    servidor.serve_forever()


if __name__ == "__main__":
    main()
