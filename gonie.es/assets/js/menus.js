/* =========================================================
   GTL — Menús Archivo / Edición / Ver / Ayuda
   Desplegables de Windows 95 para la barra de menú (.menu) de
   cada ventana. Sirve en el escritorio (después de script.js,
   cuyas funciones abrir/cerrar/minimizar usa) y en los artículos.

   Cada ventana recibe las opciones comunes más las suyas:
     Curriculum y artículos → Archivo › Imprimir…
     Carpetas               → Ver › Iconos / Lista / Detalles, Ordenar
     Contacto               → Edición › Copiar correo
     Visor de foto          → Ver › Acercar / Alejar / Tamaño real
   ========================================================= */

(() => {
    "use strict";

    // En el escritorio existen las funciones del gestor de ventanas de script.js
    const enEscritorio = typeof abrir === "function";
    const raiz = document.querySelector(".article-window") ? "../" : "";
    const SEP = "separador";

    const VISTAS = [
        ["grandes",  "Iconos grandes"],
        ["pequenos", "Iconos pequeños"],
        ["lista",    "Lista"],
        ["detalles", "Detalles"],
    ];
    const ZOOMS = [0.25, 0.5, 0.75, 1, 1.5, 2, 3];

    // Texto de «Ayuda › Temas de ayuda» de cada ventana (lo dice Clippy)
    const AYUDA = {
        mainWindow:     "Esta es la bienvenida. Desde el escritorio puedes abrir Mis proyectos, el Curriculum o Contacto.",
        projectsWindow: "Haz clic en una carpeta para leer su proyecto. En Ver puedes elegir iconos, lista o detalles.",
        imagesWindow:   "Doble clic en una imagen para verla. En Ver puedes cambiar cómo se muestran.",
        miscWindow:     "Aquí va lo que no cabe en otro sitio. Doble clic para abrir; en Ver cambias la vista.",
        cvWindow:       "En la ventana «Descargar Curriculum», abajo a la derecha, te llevas mi Curriculum en PDF.",
        downloadWindow: "Pulsa «Descargar» y se guardará mi Curriculum en PDF, ordenado y listo para imprimir.",
        contactWindow:  "Pulsa el botón de copiar junto a cada dato y lo tendrás listo para pegar.",
        photoWindow:    "En Ver puedes acercar, alejar o volver al tamaño real de la foto.",
        visorWindow:    "En Ver puedes acercar, alejar o volver al tamaño real de la imagen.",
        internetWindow: "Pincha en la caja de búsqueda y prueba alguna de las sugerencias… Abajo tienes mis blogs y mis proyectos. Con ◄ y ► vuelves atrás y adelante.",
        trashWindow:    "La Papelera… ahí hay algo que no tiré yo. No lo abras.",
    };
    const AYUDA_GENERAL = "Arrastra la ventana por su barra de título y usa _ □ × para minimizarla, maximizarla o cerrarla.";
    const AYUDA_ARTICULO = "Usa ◄ y ► en la barra de abajo para pasar de un proyecto a otro, o «Escritorio» para volver.";


    /* ---------- Utilidades ---------- */

    function el(etiqueta, clase, texto) {
        const nodo = document.createElement(etiqueta);
        if (clase) nodo.className = clase;
        if (texto !== undefined) nodo.textContent = texto;
        return nodo;
    }

    const esArticulo = (v) => v.classList.contains("article-window");

    // Mensaje temporal en la barra de estado (en los artículos, un diálogo)
    function avisoEstado(ventana, texto) {
        const barra = ventana.querySelector(".status-bar");
        if (!barra || barra.classList.contains("article-nav")) {
            mostrarDialogo({ titulo: "GTL", lineas: [texto] });
            return;
        }
        if (!("original" in barra.dataset)) barra.dataset.original = barra.textContent;
        barra.textContent = texto;
        clearTimeout(barra._aviso);
        barra._aviso = setTimeout(() => {
            barra.textContent = barra.dataset.original;
            delete barra.dataset.original;
        }, 2000);
    }

    // Datos de la lista de Contacto como texto: «Email: …» una línea por dato
    function textoContacto(ventana) {
        return [...ventana.querySelectorAll(".contact-list li")]
            .map((li) => `${li.querySelector("b").textContent.trim()}: ${li.querySelector(".contacto-valor").textContent.trim()}`)
            .join("\n");
    }

    async function copiar(ventana, texto, aviso = "Copiado al portapapeles") {
        if (!texto) return;
        let ok = false;
        try {
            await navigator.clipboard.writeText(texto);
            ok = true;
        } catch {
            // Sin permiso de portapapeles (p. ej. abriendo el archivo en local)
            const campo = el("textarea");
            campo.value = texto;
            campo.style.cssText = "position:fixed;opacity:0";
            document.body.append(campo);
            campo.select();
            ok = document.execCommand("copy");
            campo.remove();
        }
        avisoEstado(ventana, ok ? aviso : "No se ha podido copiar");
    }

    function seleccionarTodo(ventana) {
        const contenido = ventana.querySelector(".content");
        if (!contenido) return;
        const rango = document.createRange();
        rango.selectNodeContents(contenido);
        const seleccion = document.getSelection();
        seleccion.removeAllRanges();
        seleccion.addRange(rango);
    }

    function cerrarVentana(ventana) {
        if (enEscritorio && !esArticulo(ventana)) {
            cerrar(ventana);
        } else {
            window.location.href = ventana.querySelector("a.btn-close")?.href || raiz + "escritorio.html";
        }
    }

    function pantallaCompleta() {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen?.();
    }


    /* ---------- Imprimir ---------- */

    // Solo se imprime la ventana marcada con .para-imprimir (ver @media print).
    // Con Ctrl+P se imprime la ventana activa.
    function imprimir(ventana) {
        document.querySelectorAll(".para-imprimir").forEach((v) => v.classList.remove("para-imprimir"));
        ventana.classList.add("para-imprimir");
        window.print();
    }

    window.addEventListener("beforeprint", () => {
        if (document.querySelector(".para-imprimir")) return;
        const activa = document.querySelector(".article-window")
            || document.querySelector(".window.active:not([hidden]):not(.dialogo)");
        activa?.classList.add("para-imprimir");
    });

    window.addEventListener("afterprint", () => {
        document.querySelectorAll(".para-imprimir").forEach((v) => v.classList.remove("para-imprimir"));
    });


    /* ---------- Carpetas: vistas y orden ---------- */

    function tipoDe(icono) {
        if (/\.gif$/i.test(icono.textContent.trim())) return "Imagen GIF";
        if (/\.webp$/i.test(icono.textContent.trim())) return "Imagen WEBP";
        if (/\.png$/i.test(icono.textContent.trim())) return "Imagen PNG";
        if (icono.dataset.href) return "Carpeta de archivos";
        if (/\.jpe?g$/i.test(icono.textContent.trim())) return "Imagen JPEG";
        if (/\.pdf$/i.test(icono.textContent.trim())) return "Documento PDF";
        return "Acceso directo";
    }

    // Prepara cada carpeta para la vista Detalles: cabecera y columna Tipo
    document.querySelectorAll(".folder-view").forEach((vista) => {
        vista.querySelectorAll(".file-icon").forEach((icono) => {
            icono.append(el("span", "file-tipo", tipoDe(icono)));
        });
        const cabecera = el("div", "detalles-cabecera");
        cabecera.setAttribute("aria-hidden", "true");
        cabecera.append(el("span", null, "Nombre"), el("span", null, "Tipo"));
        vista.prepend(cabecera);
    });

    function cambiarVista(ventana, clave) {
        const vista = ventana.querySelector(".folder-view");
        VISTAS.forEach(([k]) => vista.classList.remove("vista-" + k));
        if (clave !== "grandes") vista.classList.add("vista-" + clave);
        ventana.dataset.vista = clave;
    }

    // Cada vez que se elige, alterna A→Z y Z→A
    function ordenarPorNombre(ventana) {
        const vista = ventana.querySelector(".folder-view");
        const iconos = [...vista.querySelectorAll(".file-icon")];
        const nombre = (icono) => icono.querySelector("span").textContent.trim();
        const ascendente = ventana.dataset.orden !== "asc";
        iconos.sort((a, b) => nombre(a).localeCompare(nombre(b), "es", { numeric: true }));
        if (!ascendente) iconos.reverse();
        vista.append(...iconos);
        ventana.dataset.orden = ascendente ? "asc" : "desc";
    }


    /* ---------- Visor de foto: zoom ---------- */

    function zoomActual(ventana) {
        return Number(ventana.querySelector(".photo-view").dataset.zoom || 1);
    }

    function zoomFoto(ventana, paso) {
        const vista = ventana.querySelector(".photo-view");
        const i = ZOOMS.indexOf(zoomActual(ventana));
        const nuevo = paso === 0 ? 1 : ZOOMS[Math.min(Math.max(i + paso, 0), ZOOMS.length - 1)];
        vista.dataset.zoom = nuevo;
        vista.style.setProperty("--zoom", nuevo);

        const barra = ventana.querySelector(".status-bar");
        if (barra) {
            barra.dataset.nombre ??= barra.textContent.trim();
            barra.textContent = nuevo === 1 ? barra.dataset.nombre : `${barra.dataset.nombre} — ${Math.round(nuevo * 100)}%`;
        }
    }


    /* ---------- Diálogos (Acerca de, avisos) ---------- */

    function mostrarDialogo({ titulo, icono, lineas }) {
        document.querySelector(".dialogo")?.remove();

        const dialogo = el("div", "window dialogo active");
        dialogo.setAttribute("role", "dialog");
        dialogo.setAttribute("aria-label", titulo);

        const barra = el("div", "title-bar");
        const botones = el("div", "window-buttons");
        const cruz = el("button", "btn-close", "×");
        cruz.title = "Cerrar";
        botones.append(cruz);
        barra.append(el("span", "title-bar-text", titulo), botones);

        const cuerpo = el("div", "dialogo-cuerpo");
        if (icono) {
            const img = el("img");
            img.src = icono;
            img.alt = "";
            cuerpo.append(img);
        }
        const textos = el("div", "dialogo-texto");
        lineas.forEach((linea) => textos.append(el("p", null, linea)));
        cuerpo.append(textos);

        const pie = el("div", "dialogo-botones");
        const aceptar = el("button", "boton-95", "Aceptar");
        pie.append(aceptar);

        dialogo.append(barra, cuerpo, pie);
        (document.querySelector(".desktop") || document.body).append(dialogo);

        const cerrarDialogo = () => {
            dialogo.remove();
            document.removeEventListener("keydown", alPulsar);
        };
        const alPulsar = (e) => {
            if (e.key === "Escape") cerrarDialogo();
        };
        cruz.addEventListener("click", cerrarDialogo);
        aceptar.addEventListener("click", cerrarDialogo);
        document.addEventListener("keydown", alPulsar);
        aceptar.focus();
    }

    function acercaDe() {
        mostrarDialogo({
            titulo: "Acerca de GTL",
            icono: raiz + "assets/img/icons/computer.ico",
            lineas: [
                "GTL — Gon Technical Laboratories",
                "Versión 1.0 · diciembre de 2026",
                "© 2026 Gonzalo Andrés Gómez",
                "Hecho a mano con HTML, CSS y JavaScript, sin librerías.",
                "Clippy y los iconos de Windows son © Microsoft.",
            ],
        });
    }

    // En el escritorio responde Clippy; en los artículos, un diálogo
    function temasDeAyuda(ventana) {
        if (esArticulo(ventana)) {
            mostrarDialogo({ titulo: "Ayuda", icono: raiz + "assets/img/icons/computer.ico", lineas: [AYUDA_ARTICULO] });
            return;
        }
        const texto = AYUDA[ventana.id] || AYUDA_GENERAL;
        const asistente = document.getElementById("asistente");
        if (asistente && typeof decir === "function" && typeof animar === "function") {
            asistente.hidden = false;
            decir(texto);
            animar("Explain");
        } else {
            mostrarDialogo({ titulo: "Ayuda", lineas: [texto] });
        }
    }


    /* ---------- Opciones de cada menú ---------- */

    function opcionesDe(ventana, menu) {
        const articulo = esArticulo(ventana);
        const id = ventana.id;

        if (menu === "Archivo") {
            const opciones = [];
            if ((id === "cvWindow" || id === "downloadWindow") && window.descargarCurriculum) {
                opciones.push({ texto: "Descargar PDF", accion: () => window.descargarCurriculum() });
            }
            if (id === "cvWindow" || articulo) {
                opciones.push({ texto: "Imprimir…", atajo: "Ctrl+P", accion: () => imprimir(ventana) }, SEP);
            }
            if (enEscritorio && !articulo) {
                const maximizada = ventana.classList.contains("maximized");
                opciones.push(
                    { texto: "Minimizar", accion: () => minimizar(ventana) },
                    { texto: maximizada ? "Restaurar" : "Maximizar", accion: () => alternarMaximizar(ventana) },
                    SEP,
                );
            }
            opciones.push({ texto: "Cerrar", accion: () => cerrarVentana(ventana) });
            return opciones;
        }

        if (menu === "Edición") {
            const seleccion = document.getSelection();
            const texto = seleccion && !seleccion.isCollapsed && ventana.contains(seleccion.anchorNode)
                ? seleccion.toString() : "";
            const opciones = [
                { texto: "Deshacer", atajo: "Ctrl+Z", desactivado: true },
                SEP,
                { texto: "Cortar", atajo: "Ctrl+X", desactivado: true },
                { texto: "Copiar", atajo: "Ctrl+C", desactivado: !texto, accion: () => copiar(ventana, texto) },
                { texto: "Pegar", atajo: "Ctrl+V", desactivado: true },
            ];
            const correo = ventana.querySelector("[data-correo]");
            if (correo) {
                opciones.push(SEP, { texto: "Copiar correo", accion: () => copiar(ventana, correo.textContent.trim()) });
            }
            if (ventana.querySelector(".contact-list")) {
                if (!correo) opciones.push(SEP);
                opciones.push({ texto: "Copiar contacto", accion: () => copiar(ventana, textoContacto(ventana)) });
            }
            if (articulo) {
                opciones.push(SEP, { texto: "Copiar enlace", accion: () => copiar(ventana, window.location.href) });
            }
            opciones.push(SEP, { texto: "Seleccionar todo", atajo: "Ctrl+A", accion: () => seleccionarTodo(ventana) });
            return opciones;
        }

        if (menu === "Ver") {
            const opciones = [];
            if (ventana.querySelector(".folder-view")) {
                const actual = ventana.dataset.vista || "grandes";
                VISTAS.forEach(([clave, texto]) => {
                    opciones.push({ texto, radio: true, marcado: actual === clave, accion: () => cambiarVista(ventana, clave) });
                });
                opciones.push(SEP, { texto: "Ordenar por nombre", accion: () => ordenarPorNombre(ventana) }, SEP);
            }
            if (ventana.querySelector(".photo-view")) {
                const zoom = zoomActual(ventana);
                opciones.push(
                    { texto: "Acercar",     desactivado: zoom === ZOOMS.at(-1), accion: () => zoomFoto(ventana, 1) },
                    { texto: "Alejar",      desactivado: zoom === ZOOMS[0],     accion: () => zoomFoto(ventana, -1) },
                    { texto: "Tamaño real", desactivado: zoom === 1,            accion: () => zoomFoto(ventana, 0) },
                    SEP,
                );
            }
            const barra = ventana.querySelector(".status-bar");
            if (barra) {
                opciones.push({ texto: "Barra de estado", marcado: !barra.hidden, accion: () => { barra.hidden = !barra.hidden; } });
            }
            opciones.push({
                texto: "Pantalla completa",
                atajo: "F11",
                marcado: !!document.fullscreenElement,
                desactivado: !document.fullscreenEnabled,
                accion: pantallaCompleta,
            });
            return opciones;
        }

        if (menu === "Ayuda") {
            return [
                { texto: "Temas de ayuda", accion: () => temasDeAyuda(ventana) },
                SEP,
                { texto: "Acerca de GTL…", accion: acercaDe },
            ];
        }
        return [];
    }


    /* ---------- Desplegable ---------- */

    const desplegable = el("div", "menu-desplegable");
    desplegable.setAttribute("role", "menu");
    desplegable.hidden = true;
    document.body.append(desplegable);

    // Sin esto, pulsar el menú borraría el texto seleccionado (para «Copiar»)
    desplegable.addEventListener("mousedown", (e) => e.preventDefault());

    let tituloAbierto = null;

    function cerrarMenu() {
        tituloAbierto?.classList.remove("abierto");
        tituloAbierto = null;
        desplegable.hidden = true;
    }

    function abrirMenu(titulo) {
        cerrarMenu();
        const ventana = titulo.closest(".window");
        const opciones = opcionesDe(ventana, titulo.textContent.trim());
        desplegable.replaceChildren();

        opciones.forEach((op) => {
            if (op === SEP) {
                const linea = el("div", "menu-separador");
                linea.setAttribute("role", "separator");
                desplegable.append(linea);
                return;
            }
            const boton = el("button", "menu-opcion");
            boton.type = "button";
            if (op.marcado !== undefined) {
                boton.setAttribute("role", op.radio ? "menuitemradio" : "menuitemcheckbox");
                boton.setAttribute("aria-checked", String(op.marcado));
            } else {
                boton.setAttribute("role", "menuitem");
            }
            boton.disabled = !!op.desactivado;
            boton.append(
                el("span", "menu-marca", op.marcado ? (op.radio ? "●" : "✓") : ""),
                el("span", "menu-texto", op.texto),
                el("span", "menu-atajo", op.atajo || ""),
            );
            boton.addEventListener("click", () => {
                cerrarMenu();
                op.accion?.();
            });
            desplegable.append(boton);
        });

        titulo.classList.add("abierto");
        tituloAbierto = titulo;
        desplegable.hidden = false;

        const r = titulo.getBoundingClientRect();
        const izquierda = Math.min(r.left, window.innerWidth - desplegable.offsetWidth - 2);
        desplegable.style.left = Math.max(0, izquierda) + "px";
        desplegable.style.top = r.bottom + "px";
    }

    document.querySelectorAll(".window .menu > span").forEach((titulo) => {
        titulo.setAttribute("role", "menuitem");
        titulo.setAttribute("aria-haspopup", "true");
        titulo.addEventListener("mousedown", (e) => e.preventDefault());
        titulo.addEventListener("click", () => {
            if (tituloAbierto === titulo) cerrarMenu();
            else abrirMenu(titulo);
        });
        // Con un menú abierto, pasar por encima de otro lo abre (como en Windows)
        titulo.addEventListener("mouseenter", () => {
            if (tituloAbierto && tituloAbierto !== titulo && tituloAbierto.parentElement === titulo.parentElement) {
                abrirMenu(titulo);
            }
        });
    });

    // Clic fuera, Escape, redimensionar: cierra el menú
    document.addEventListener("pointerdown", (e) => {
        if (tituloAbierto && !desplegable.contains(e.target) && !e.target.closest(".menu > span")) cerrarMenu();
    });
    // Botones de copiar de cada dato de Contacto
    document.querySelectorAll("[data-copiar]").forEach((boton) => {
        boton.addEventListener("click", () => {
            const fila = boton.closest("li");
            const nombre = fila.querySelector("b").textContent.trim();
            const valor = fila.querySelector(".contacto-valor");
            copiar(boton.closest(".window"), valor.dataset.copiarValor || valor.textContent.trim(),
                `${nombre} copiado al portapapeles`);
        });
    });

    window.addEventListener("resize", cerrarMenu);
    window.addEventListener("blur", cerrarMenu);

    document.addEventListener("keydown", (e) => {
        if (!desplegable.hidden) {
            if (e.key === "Escape") {
                cerrarMenu();
                return;
            }
            // Flechas arriba/abajo: recorrer las opciones activas
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                const activas = [...desplegable.querySelectorAll(".menu-opcion:not(:disabled)")];
                const i = activas.indexOf(document.activeElement);
                const siguiente = e.key === "ArrowDown" ? i + 1 : (i <= 0 ? activas.length - 1 : i - 1);
                activas[siguiente % activas.length]?.focus();
                return;
            }
            // Flechas izquierda/derecha: menú vecino
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                e.preventDefault();
                const titulos = [...tituloAbierto.parentElement.children];
                const i = titulos.indexOf(tituloAbierto) + (e.key === "ArrowRight" ? 1 : -1);
                abrirMenu(titulos[(i + titulos.length) % titulos.length]);
                desplegable.querySelector(".menu-opcion:not(:disabled)")?.focus();
                return;
            }
        }

        // Ctrl+A: selecciona solo el contenido de la ventana activa
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a" && !e.target.closest("input, textarea, [contenteditable]")) {
            const activa = document.querySelector(".article-window")
                || document.querySelector(".window.active:not([hidden]):not(.dialogo)");
            if (activa) {
                e.preventDefault();
                seleccionarTodo(activa);
            }
        }
    });
})();
