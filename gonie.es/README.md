# GTL — Gon Technical Laboratories (gonie.es)

Web personal con estética de **Windows 95**: un escritorio con iconos, una ventana
que se puede mover, minimizar, maximizar y cerrar, y una barra de tareas con reloj.
Sirve como portfolio de proyectos de electrónica, robótica y fabricación.

HTML + CSS + JS puros, sin dependencias ni build: basta con abrir `index.html`.

## Estructura

```
index.html              Página principal (escritorio)
favicon.ico
assets/
  css/style.css         Estilos (variables de color/bordes al principio)
  js/script.js          Ventana, arrastre, barra de tareas y reloj
  img/
    backgrounds/        Fondos de escritorio
    logos/              Logo del botón Inicio
    icons/              Iconos .ico estilo Win95 (biblioteca completa)
    extras/             Imágenes que aún no se usan en la web
docs/
  layout.md             Plan de contenidos (iconos, ventanas y proyectos)
```

## Pendiente

- Crear las ventanas que faltan para los iconos del escritorio (`data-window`:
  `pcWindow`, `internetWindow`, `trashWindow`).
- Documentación de cada proyecto de la ventana «Mis proyectos».
- Páginas de Portfolio y Curriculum, y una ficha por proyecto (ver `docs/layout.md`).
