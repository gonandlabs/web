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
import hashlib
import hmac
import json
import os
import re
import secrets
import sys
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
COPIAS = Path(os.environ.get("GTL_DEV_COPIAS", AQUI / "copias"))
ORIGENES = set(os.environ.get("GTL_DEV_ORIGENES", "https://gonlabs.es,https://www.gonlabs.es").split(","))
PUERTO = int(os.environ.get("GTL_DEV_PUERTO", "8787"))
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
RUTA_IMAGEN = re.compile(r"^(img/[a-z0-9._-]{1,100}|https://[^\s\"'<>]{1,500})?$")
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


def nombre_imagen(original, ext):
    base = re.sub(r"[^a-z0-9_-]+", "-", Path(original).stem.lower()).strip("-")[:60] or "imagen"
    nombre = f"{base}.{ext}"
    n = 2
    while (IMAGENES / nombre).exists():
        nombre = f"{base}-{n}.{ext}"
        n += 1
    return nombre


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
            self.error(404, "No existe.")
        except OverflowError:
            self.error(413, "Demasiado grande.")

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
        original = parse_qs(urlparse(self.path).query).get("nombre", ["imagen"])[0]
        with cerrojo:
            nombre = nombre_imagen(original, ext)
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
