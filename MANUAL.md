# Manual: cómo subir entradas del blog y proyectos a GTL (gonlabs.es)

Este manual explica cómo publicar dos cosas:

- **Entradas del blog** («Mis blogs»): desde la **zona de desarrollador** de la
  web, con contraseña, desde cualquier ordenador o el móvil. Sin tocar código.
- **Proyectos**: también desde la zona de desarrollador (editar y añadir), o a
  mano en el PC para cambios grandes.

Todo lo que se ve en la web está en la carpeta `gonie.es/`. La portada
(gonlabs.es, la página principal de GTL) es `index.html`, con
`assets/css/portada.css`; el escritorio de
Windows 95 está en `escritorio.html`, y el curriculum tiene su propia página,
`curriculum.html` (con `assets/css/curriculum.css` y `assets/js/curriculum.js`),
que copia los datos de las ventanas Curriculum, Idiomas y Contacto del escritorio:
el curriculum se cambia solo en `escritorio.html`. La carpeta
`herramientas/` no se sube a la web: tiene el script para publicar y el servidor
de la zona de desarrollador.

---

## 1. Entradas del blog (zona de desarrollador)

### Entrar

- En la web: menú **Inicio → Zona de desarrollador**, o directamente
  **https://gonlabs.es/dev/**.
- Escribe tu contraseña y pulsa **Aceptar**.
- La sesión dura 8 horas. **Cerrar sesión** (arriba a la derecha) la cierra antes;
  hazlo siempre en un ordenador que no sea tuyo.
- Si fallas la contraseña 5 veces, esa conexión queda bloqueada 15 minutos.

### Escribir una entrada

1. Pulsa **Nueva entrada** y rellena:
   - **Título** — la «dirección» (`?entrada=...`) se rellena sola a partir de él.
   - **Fecha** — sale por defecto la de hoy. Las entradas nuevas salen las primeras;
     el orden lo cambias con **▲ Subir** y **▼ Bajar**.
   - **Resumen** — una o dos frases; es lo que sale en la lista.
   - **Imagen de portada** (opcional) — pulsa **Subir…** y elige una foto (JPG,
     PNG, GIF o WEBP, hasta 8 MB).
     Si no tienes foto, elige una **miniatura genérica**: un color con un icono y su
     nombre. Hay temas técnicos (Electrónica, Robótica, Diseño 3D…) y otros 28
     (Noticias, Idea, Tutorial, Fallos, Café, Viajes, Música, Navidad…). Sin nada,
     sale el logo de GTL.

     Para añadir más: dibuja el icono en `herramientas/dibujar-miniaturas.py` (cada
     dibujo son 16 filas de 16 letras, una letra por color), ejecútalo con
     `python3` y añade el tema a `TEMAS` en `assets/js/blog.js`. No hace falta
     reiniciar el servidor: acepta cualquier tema que tenga su icono.
   - **Texto** — lo que pone la entrada. A la derecha ves cómo quedará.
2. Pulsa **💾 Publicar cambios**. En ese momento ya se ve en gonlabs.es/blog.

### Cambiar o borrar una entrada

- **Cambiar el orden:** elige una entrada y pulsa **▲ Subir** o **▼ Bajar**. En el
  blog salen en el orden de esta lista. Se ve en la web al pulsar **Publicar cambios**.
- Elige la entrada en la lista de la izquierda, cámbiala y pulsa **Publicar cambios**.
- **Borrar entrada** la quita de la lista. No se quita de la web hasta que pulsas
  **Publicar cambios**.
- Al cambiar el título de una entrada que ya existe, su dirección no cambia, para
  que no se rompan los enlaces. Si quieres cambiarla, edita el campo
  «Dirección» a mano.
- Cada vez que publicas, la Raspberry guarda la versión anterior en
  `~/gtl-dev/copias/` (las 30 últimas), por si te equivocas.

### Cómo dar formato al texto

| Escribes | Sale |
|---|---|
| `## Subtítulo` | un subtítulo grande |
| `### Apartado` | un subtítulo más pequeño |
| `**negrita**` | **negrita** |
| `*cursiva*` | *cursiva* |
| `[texto](https://enlace.com)` | un enlace (se abre en otra pestaña) |
| `![descripción](img/foto.jpg)` | una foto dentro del texto (usa **Meter una imagen en el texto…** y se escribe solo) |
| `- algo` | una lista con viñetas |
| `1. algo` | una lista numerada |
| `> frase` | una cita |
| una línea con solo un enlace de YouTube | el vídeo incrustado |
| ` ``` ` en una línea, el código, y otra línea con ` ``` ` | un bloque de código |

Deja una **línea en blanco** entre párrafos. Si pulsas Intro una sola vez, el
texto salta de línea dentro del mismo párrafo.

> Por seguridad, si escribes HTML (`<script>`, `<b>`...) se muestra como texto,
> no se ejecuta.

---

## 2. Proyectos

Cada proyecto tiene tres partes:

- **Su página:** `gonie.es/proyectos/nombre-del-proyecto.html`.
- **Sus fotos:** `gonie.es/assets/img/proyectos/nombre-del-proyecto/`.
- **Su icono** en la carpeta «Mis proyectos» del escritorio, que está en
  `gonie.es/escritorio.html`.

La página «Mis proyectos» (estilo blog) y el buscador GTL Busca **se actualizan
solos** con lo que haya en la carpeta de proyectos. Si un proyecto no tiene ninguna
foto ni vídeo, en su tarjeta sale el logo de GTL.

Hay dos formas de cambiarlos: desde la **zona de desarrollador** (lo más fácil, y
sirve desde el móvil) o a mano en el PC.

### Desde la zona de desarrollador

Entra en **https://gonlabs.es/dev/** y abre la pestaña **Mis proyectos**.

- **Cambiar el orden:** elige un proyecto y pulsa **▲ Subir** o **▼ Bajar**. Se
  guarda al momento: cambia el orden de los iconos de la carpeta, de la página «Mis
  proyectos» y de las flechas ◄ ► de los artículos.
- **Editar uno:** elígelo en la lista de la izquierda y cambia el título, el
  subtítulo, la ficha técnica o el contenido. A la derecha ves cómo quedará.
  Pulsa **💾 Publicar cambios** y ya se ve en la web.
- **Miniatura si no hay fotos** (en la ficha técnica): la que sale en «Mis
  proyectos» si el artículo no tiene ninguna foto. Puede ser el logo de GTL o una
  genérica de un tema. Si la eliges, gana a la miniatura del vídeo de YouTube.
- **Contenido:** es el HTML del artículo. Los botones de debajo meten trozos listos
  para rellenar donde esté el cursor:
  - **N** (negrita) y ***C*** (cursiva), o **Ctrl+B** y **Ctrl+I**: selecciona el
    texto y pulsa. Si ya estaba en negrita o cursiva, se la quita. Sin nada
    seleccionado mete «texto» listo para escribir encima;
  - **+ Apartado**, **+ Párrafo** y **+ Lista**;
  - **+ Foto…** y **+ Galería…**: suben las fotos a la carpeta del proyecto y meten
    el código; cambia «Descripción de la foto» y «Pie de foto»;
  - **+ Vídeo de YouTube**: pide el enlace del vídeo.
- **Añadir uno nuevo:** pulsa **Nuevo proyecto…**, escribe el nombre (el que sale
  debajo del icono) y la dirección de la página. Se crea solo:
  - la página;
  - el icono al final de la carpeta «Mis proyectos»;
  - las flechas ◄ ► con sus vecinos.

  Luego escribe su contenido y publica.
- **Por seguridad** no se aceptan scripts, formularios ni vídeos que no sean de
  YouTube. Cada página que cambias se guarda antes en `~/gtl-dev/copias/proyectos/`.
- **No se puede** borrar un proyecto ni cambiar el nombre corto de su icono desde
  aquí: eso, a mano en el PC (abajo).

> Lo que cambias desde la web se mezcla con git solo la próxima vez que publicas
> desde el PC (apartado 3). Si has tocado lo mismo en el PC y en la web,
> `publicar.cmd` se para y te avisa sin publicar nada.

### Editar un proyecto a mano en el PC

Abre su página en `gonie.es/proyectos/` con un editor de texto (VS Code, Notepad++…)
y cambia lo que haya entre `<article class="content cv articulo">` y `</article>`.
Ejemplos completos para copiar: `hiladora.html`, `robot-sumo-2025.html` y
`robot-sumo-2026.html`.

Piezas que puedes usar:

```html
<!-- Título y subtítulo (el subtítulo es el resumen que sale en «Mis proyectos») -->
<header class="cv-header">
    <h1>Nombre del proyecto</h1>
    <p class="cv-subtitle">Una frase que lo explique.</p>
</header>

<!-- Foto principal con pie (la primera foto será la miniatura del proyecto) -->
<figure class="articulo-figura">
    <a href="../assets/img/proyectos/mi-proyecto/foto.jpg" target="_blank"><img src="../assets/img/proyectos/mi-proyecto/foto.jpg" alt="Qué se ve en la foto"></a>
    <figcaption>Texto debajo de la foto.</figcaption>
</figure>

<!-- Apartados -->
<h2>¿Qué es?</h2>
<p>Un párrafo.</p>

<ul>
    <li><b>Algo:</b> explicación.</li>
</ul>

<!-- Vídeo de YouTube (cambia ID_DEL_VIDEO; para un Short añade la clase «vertical») -->
<iframe class="articulo-video" src="https://www.youtube-nocookie.com/embed/ID_DEL_VIDEO" title="Título del vídeo" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
<p class="articulo-pie">Texto debajo del vídeo.</p>

<!-- Galería de fotos -->
<h2>Fotos</h2>
<div class="articulo-galeria">
    <figure><a href="../assets/img/proyectos/mi-proyecto/foto-1.jpg" target="_blank"><img src="../assets/img/proyectos/mi-proyecto/foto-1.jpg" alt="Descripción" loading="lazy"></a><figcaption>Pie de foto.</figcaption></figure>
</div>
```

**Ficha técnica** (la ventanita de la derecha): se rellena con los atributos de la
etiqueta `<aside class="window ficha-window" ...>`:

| Atributo | Qué poner | Ejemplo |
|---|---|---|
| `data-dificultad` | número del 1 al 5 | `"3"` |
| `data-complejidad` | número del 1 al 5 | `"4"` |
| `data-coste` | número del 1 al 5 o texto | `"100€ - 200€"` |
| `data-tiempo` | texto | `"Unos 4 meses"` |
| `data-estado` | texto (sale también en «Mis proyectos») | `"Terminado"` |
| `data-areas` | nombres de iconos de `assets/img/skills/`, separados por espacios | `"diseno-3d electronica programacion"` |

Si un atributo está vacío (`""`), sale «Por rellenar».

### Añadir un proyecto nuevo a mano en el PC

1. **Fotos:** crea la carpeta `gonie.es/assets/img/proyectos/mi-proyecto/` y mete
   ahí las fotos. Usa nombres sin espacios ni tildes (`foto-1.jpg`, `robot.jpg`…).
   - Tapa las caras de las personas que no quieran salir.
2. **Página:**
   1. Copia un proyecto parecido de `gonie.es/proyectos/` (por ejemplo
      `lidar.html`) y renómbralo, por ejemplo `mi-proyecto.html`.
   2. Cambia el `<title>`, el título de la ventana («… - WordPad»), el texto de la
      barra de tareas, el contenido del `<article>` y la ficha técnica.
3. **Flechas ◄ ►:** al final de cada página hay un `<footer class="status-bar
   article-nav">` con el proyecto anterior y el siguiente.
   - En la página nueva, apunta a sus vecinos.
   - En esos dos vecinos, cambia su flecha para que apunte al nuevo.
4. **Icono en «Mis proyectos»:** en `gonie.es/escritorio.html`, busca
   `id="projectsWindow"`. Copia una de las líneas `<button class="file-icon"
   data-href="proyectos/...">` y cámbiale el archivo y el nombre:
   ```html
   <button class="file-icon" data-href="proyectos/mi-proyecto.html"><img src="assets/img/icons/carpeta.ico" alt=""><span>Mi proyecto</span></button>
   ```
   - El número de «objeto(s)» de la barra de abajo se cuenta solo.
   - El orden de estos botones es el orden en que salen los proyectos en todas
     partes.
5. **Opcional:** marca el proyecto en `ARTICULOS.md`, la lista de pendientes.
6. **Publica** (apartado 3).

### Si cambias un archivo .css o .js

Cloudflare guarda los `.css` y `.js` en caché hasta 4 horas. Después de cambiarlos,
sube el número `?v=...` de sus enlaces en `index.html`, `escritorio.html`,
`proyectos/*.html` y `blog/*.html`; si no, los visitantes seguirán viendo los viejos. Si solo cambias
HTML, fotos o el blog, no hace falta.

---

## 3. Publicar proyectos y cambios de código en gonlabs.es

(Lo que cambias desde la zona de desarrollador **no** necesita esto: ya está en la
web. Esto es para lo que cambias en el PC.)

Haz doble clic en **`herramientas/publicar.cmd`**. Hace todo esto:

1. Bloquea un momento la zona de desarrollador, para que nadie cambie proyectos
   mientras publica.
2. Se trae a git lo hecho desde la web:
   - las entradas del blog, como copia (un commit local);
   - los proyectos y fotos cambiados, que mezcla (`git merge`) con lo tuyo. Si los
     dos habéis tocado lo mismo, **para sin publicar** y te dice qué commit
     tiene los cambios de la web para que los mezcles a mano.
3. Hace una copia de seguridad de la web en la Raspberry
   (`~/backup-web-FECHA.tar.gz`).
4. Copia la web a la Raspberry **sin tocar** las entradas ni las imágenes del
   blog que hay allí. Las de la web siempre mandan.
5. Comprueba que gonlabs.es responde.

Al terminar debe poner «Copia de seguridad: OK», «Web copiada: OK» y «responde: 200».

> **Ojo:** `publicar.cmd` sube lo último que hay guardado en git (el último
> commit), y no arranca si tienes cambios sin guardar. Antes haz un commit:
> ```
> git add -A
> git commit -m "Qué he cambiado"
> ```
> Desde VS Code: pestaña «Control de código fuente», escribe el mensaje y pulsa
> «Confirmar».

---

## 4. Subir a GitHub (copia del código)

Publicar en la Raspberry **no** sube nada a GitHub. Para guardar una copia en
GitHub (gonandlabs/web), después de hacer commit:

```
git push
```

---

## 5. La zona de desarrollador por dentro

- **Cómo funciona:**
  - **Página:** `gonie.es/dev/index.html` (con `assets/js/dev.js`). Sin sesión no
    puede cambiar nada.
  - **Servidor:** `servidor.py`, en la Raspberry, en `~/gtl-dev/`. Es el que
    comprueba la contraseña y escribe en la web (blog, proyectos, fotos y `escritorio.html`). Apunta en `~/gtl-dev/cambios.txt` qué archivos ha cambiado, para que `publicar.cmd` se los traiga. Funciona como servicio
    (`gtl-dev`), solo escucha dentro de la Raspberry, y nginx le pasa las
    peticiones de `/dev/api/`.
  - **Visitas:** la pestaña «Visitas» lee `/var/log/nginx/visitas.log`, un registro
    solo de páginas vistas que escribe nginx (`nginx-visitas.conf`, instalado en
    `/etc/nginx/conf.d/gtl-visitas.conf`). Cuenta personas distintas por día y quita los
    robots, las páginas que la web carga por dentro y tus visitas (las IPs desde las que
    entras en la zona de desarrollador). El resumen por día se guarda en
    `~/gtl-dev/visitas.json`, sin IPs, así que el historial dura más que los 14 días del registro.
  - **Copia del código:** los archivos originales están en `herramientas/zona-dev/`.
- **Instalarlo (una sola vez):** en la Raspberry
  ```
  bash ~/gtl-dev/instalar.sh
  ```
  Pide tu contraseña de `sudo` y luego la contraseña nueva de la zona de
  desarrollador (mínimo 12 caracteres).
- **Cambiar la contraseña:** en la Raspberry
  ```
  python3 ~/gtl-dev/servidor.py --cambiar-clave
  sudo systemctl restart gtl-dev
  ```
- **Cómo se guarda la contraseña:** solo como hash (PBKDF2) en
  `~/gtl-dev/config.json`, que solo puede leer tu usuario. Nadie, ni siquiera
  Claude, la ve escrita.
- **Si cambias algo de `herramientas/zona-dev/`:** cópialo a la Raspberry y vuelve a
  ejecutar el instalador (si pregunta por la contraseña, contesta que no):
  ```
  scp herramientas/zona-dev/* gonie@raspgon:~/gtl-dev/
  ssh -t gonie@raspgon bash ~/gtl-dev/instalar.sh
  ```

---

## Si algo falla

| Problema | Solución |
|---|---|
| La zona de desarrollador dice «El servidor … no responde» | El servicio está parado. En la Raspberry: `sudo systemctl restart gtl-dev` y mira `journalctl -u gtl-dev -n 30`. |
| «Demasiados intentos» | Espera 15 minutos (o reinicia el servicio en la Raspberry). |
| No recuerdo la contraseña | Ponla nueva con `--cambiar-clave` (apartado 5). |
| He borrado una entrada sin querer | Las versiones anteriores están en `~/gtl-dev/copias/` en la Raspberry, y en git si habías publicado con `publicar.cmd`. |
| `publicar.cmd` dice CONFLICTO | Has cambiado lo mismo en el PC y en la web. Haz `git merge` del commit que te dice, arregla el conflicto, haz commit y vuelve a publicar. |
| La web dice «Se está publicando la web desde el PC» | Espera a que acabe `publicar.cmd` (como mucho, unos minutos). |
| `publicar.cmd` falla al empezar | La Raspberry está apagada o sin red, o no está tu clave SSH. Prueba `ssh gonie@raspgon`. |
| Los cambios de CSS o JS no se ven | Sube el `?v=` (apartado 2) o espera unas horas. |
| Algo se ha roto en la web | En la Raspberry hay una copia por cada publicación (`~/backup-web-*.tar.gz`). |
