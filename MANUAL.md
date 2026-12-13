# Manual: cómo subir entradas del blog y proyectos a GTL (gonlabs.es)

Este manual explica cómo publicar dos cosas:

- **Entradas del blog** («Mis blogs»): con el editor, sin tocar código.
- **Proyectos**: cada proyecto es una página HTML, así que aquí sí hay que editar
  un poco de código. Los pasos están más abajo.

Todo lo que se ve en la web está en la carpeta `gonie.es/`. La carpeta
`herramientas/` es solo para tu PC: nunca se sube a la web.

---

## 1. Entradas del blog

Las entradas se guardan en `gonie.es/blog/entradas.json` y sus fotos en
`gonie.es/blog/img/`. No hace falta abrir esos archivos: el editor lo hace por ti.

### Escribir una entrada

1. Abre `herramientas/editor-blog.html` con **Chrome o Edge** (doble clic o
   arrástralo al navegador). Con otros navegadores no funciona.
2. Pulsa **📂 Abrir carpeta del blog** y elige
   `C:\Users\gonie\web\gonie.es\blog`.
   - La primera vez el navegador pide permiso para editar la carpeta: acéptalo.
   - Después la recuerda; si vuelve a preguntar, acepta otra vez.
3. Pulsa **Nueva entrada** y rellena:
   - **Título** — la «dirección» (`?entrada=...`) se rellena sola a partir de él.
   - **Fecha** — sale por defecto la de hoy. Las entradas se ordenan por fecha, de
     la más nueva a la más vieja.
   - **Resumen** — una o dos frases; es lo que sale en la lista.
   - **Imagen de portada** (opcional) — pulsa **Elegir…** y escoge una foto. El
     editor la copia a `blog/img/` solo.
   - **Texto** — lo que pone la entrada. A la derecha ves cómo quedará.
4. Pulsa **💾 Guardar**.
5. Haz doble clic en `herramientas/publicar.cmd` (ver el apartado 3).

### Cambiar o borrar una entrada

- Elige la entrada en la lista de la izquierda, cámbiala y pulsa **Guardar**.
- **Borrar entrada** la quita de la lista. No es definitivo hasta que pulsas
  **Guardar**.
- Al cambiar el título de una entrada que ya existe, su dirección no cambia, para
  que no se rompan los enlaces. Si quieres cambiarla, edita el campo
  «Dirección» a mano.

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
  `gonie.es/index.html`.

La página «Mis proyectos» (estilo blog) y el buscador GTL Busca **se actualizan
solos** con lo que haya en la carpeta de proyectos.

### Editar un proyecto que ya existe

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

### Añadir un proyecto nuevo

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
4. **Icono en «Mis proyectos»:** en `gonie.es/index.html`, busca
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
sube el número `?v=...` de sus enlaces en `index.html`, `proyectos/*.html` y
`blog/*.html`; si no, los visitantes seguirán viendo los viejos. Si solo cambias
HTML, fotos o el blog, no hace falta.

---

## 3. Publicar en gonlabs.es

Haz doble clic en **`herramientas/publicar.cmd`**. Hace todo esto:

1. Guarda en git los cambios del blog (un commit local).
2. Hace una copia de seguridad de la web en la Raspberry
   (`~/backup-web-FECHA.tar.gz`).
3. Copia la web a la Raspberry.
4. Comprueba que gonlabs.es responde.

Al terminar debe poner «Copia de seguridad: OK», «Web copiada: OK» y «responde: 200».

> **Ojo:** `publicar.cmd` sube lo último que hay guardado en git (el último
> commit). El blog lo guarda solo, pero si has cambiado proyectos u otros archivos,
> antes haz un commit:
> ```
> git add -A
> git commit -m "Qué he cambiado"
> ```
> Desde VS Code: pestaña «Control de código fuente», escribe el mensaje y pulsa
> «Confirmar».

**Por qué solo tú puedes publicar:** la web no tiene ningún panel de edición ni
contraseña. Para cambiarla hacen falta tu PC, con el editor y el repositorio, y tu
clave SSH de la Raspberry (`gonie@raspgon`).

---

## 4. Subir a GitHub (copia del código)

Publicar en la Raspberry **no** sube nada a GitHub. Para guardar una copia en
GitHub (gonandlabs/web), después de hacer commit:

```
git push
```

---

## Si algo falla

| Problema | Solución |
|---|---|
| El editor dice «Este navegador no puede editar archivos» | Ábrelo con Chrome o Edge. |
| El editor dice que la carpeta no tiene `entradas.json` | Has elegido otra carpeta: elige `gonie.es\blog`. |
| `publicar.cmd` falla en la copia de seguridad | La Raspberry está apagada o sin red, o no está tu clave SSH. Prueba `ssh gonie@raspgon`. |
| Los cambios de CSS o JS no se ven | Sube el `?v=` (apartado 2) o espera unas horas. |
| Algo se ha roto en la web | En la Raspberry hay una copia por cada publicación (`~/backup-web-*.tar.gz`). |
