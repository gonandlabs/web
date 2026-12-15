# GTL — Gon Technical Laboratories (gonie.es)

Web personal con estética de **Windows 95**: un escritorio con iconos, una ventana
que se puede mover, minimizar, maximizar y cerrar, y una barra de tareas con reloj.
Sirve como portfolio de proyectos de electrónica, robótica y fabricación.

HTML + CSS + JS puros, sin dependencias ni build: basta con abrir `index.html` (la portada) o `escritorio.html`.

## Estructura

```
index.html              Portada (bienvenida)
escritorio.html         El escritorio de Windows 95
curriculum.html         El curriculum (copia los datos del escritorio)
favicon.ico
assets/
  css/style.css         Estilos (variables de color/bordes al principio)
  js/script.js          Ventanas, iconos, barra de tareas y reloj del escritorio
  js/articulo.js        Reloj de las páginas de proyecto
  js/menus.js           Menús Archivo / Edición / Ver / Ayuda de todas las ventanas
  js/curriculum-pdf.js  Botón «Descargar PDF» del Curriculum (monta el PDF sin librerías)
  js/carpetas.js        Hojas que salen de las carpetas del escritorio y vista previa de los proyectos
  js/clippy-animaciones.js  Fotogramas de cada animación de Clippy (asistente de consejos)
  img/
    backgrounds/        Fondos de escritorio
    logos/              Logo del botón Inicio
    icons/              Iconos .ico estilo Win95 (biblioteca completa) y correo.png
                        (sobre de Windows 98, de windowsicons.alexmeub.com)
    skills/             Iconos pixel-art (SVG) de habilidades e idiomas del Curriculum
    asistente/          Hoja de fotogramas de Clippy (de github.com/pithings/clippy; gráficos de Microsoft)
    extras/             Imágenes que aún no se usan en la web
proyectos/              Una página (artículo) por proyecto, enlazada desde «Mis proyectos»
apps/                   «Habla con una pared» (en Misceláneo) y «Habla con Gon» (en la Papelera), con assets/js/habla.js
docs/
  layout.md             Plan de contenidos (iconos, ventanas y proyectos)
```

## Al cambiar CSS o JS

Cloudflare guarda en caché los .css y .js hasta 4 horas. Tras cambiarlos, sube el
número `?v=` de sus enlaces en index.html, escritorio.html y proyectos/*.html para que se descarguen
los nuevos.

## Pendiente

- Crear las ventanas que faltan para los iconos del escritorio (`data-window`:
  `pcWindow`) y diseñar las de Internet y la Papelera, que son provisionales.
- Rellenar el artículo de cada proyecto (proyectos/*.html) y poner tu foto en «yo.jpg».
- Páginas de Portfolio y Curriculum, y una ficha por proyecto (ver `docs/layout.md`).
