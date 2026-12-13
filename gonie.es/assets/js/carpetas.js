/* =========================================================
   GTL — Carpetas con vida
   ---------------------------------------------------------
   · Escritorio: al pasar el ratón por una carpeta, se dibuja
     abierta y le salen hojitas volando.
   · Mis proyectos: al pasar el ratón por un proyecto aparece
     una vista previa de su artículo (título, primera imagen y
     primer párrafo), leída de la propia página del proyecto.
   · Resto de iconos del escritorio: cada uno tiene su propia
     animación al pasar el ratón.
   ========================================================= */

(function () {
    "use strict";

    const CARPETA = "assets/img/icons/carpeta.ico";
    const CARPETA_ABIERTA = "assets/img/icons/carpeta_abierta.ico";
    const HOJA = "assets/img/icons/hoja.svg";
    const sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const conRaton = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    new Image().src = CARPETA_ABIERTA;
    new Image().src = HOJA;


    /* ---------- Escritorio: hojas que salen de dentro de las carpetas ----------
       Capas: carpeta abierta (fondo) → hojas → tapa delantera (::after en CSS,
       la misma imagen recortada a la tapa). Así las hojas nacen dentro de la
       carpeta y asoman por la boca. */

    document.querySelectorAll(".desktop-icon").forEach((icono) => {
        const img = icono.querySelector("img");
        // Solo con ratón (en táctil el toque ya abre la ventana)
        if (!conRaton || !img || !img.getAttribute("src").endsWith("carpeta.ico")) return;
        icono.classList.add("carpeta-escritorio");
        let temporizador = null;
        let encima = false;
        let enVuelo = 0;

        // La carpeta se cierra cuando el ratón se ha ido y ya no queda ninguna
        // hoja saliendo (si no, una hoja a medio salir taparía la carpeta cerrada)
        function cerrarSiToca() {
            if (encima || enVuelo > 0) return;
            img.src = CARPETA;
            icono.classList.remove("abierta");
        }

        function soltarHoja() {
            const hoja = document.createElement("img");
            hoja.className = "hoja-volando";
            hoja.src = HOJA;
            hoja.alt = "";
            // Cada hoja sale con su desvío y su giro
            hoja.style.setProperty("--dx", `${Math.round(Math.random() * 56 - 28)}px`);
            hoja.style.setProperty("--dy", `${Math.round(-34 - Math.random() * 10)}px`);
            hoja.style.setProperty("--giro", `${Math.round(Math.random() * 70 - 35)}deg`);
            hoja.addEventListener("animationend", () => {
                hoja.remove();
                enVuelo--;
                cerrarSiToca();
            });
            enVuelo++;
            icono.append(hoja);
        }

        icono.addEventListener("mouseenter", () => {
            encima = true;
            img.src = CARPETA_ABIERTA;
            icono.classList.add("abierta");
            if (sinMovimiento) return;
            soltarHoja();
            setTimeout(() => encima && soltarHoja(), 180);
            setTimeout(() => encima && soltarHoja(), 360);
            // Mientras el ratón siga encima, de vez en cuando sale otra
            clearInterval(temporizador);
            temporizador = setInterval(soltarHoja, 650);
        });
        icono.addEventListener("mouseleave", () => {
            encima = false;
            clearInterval(temporizador);
            cerrarSiToca();
        });
    });


    /* ---------- Mis proyectos: vista previa del artículo ---------- */

    const ventanaProyectos = document.getElementById("projectsWindow");
    if (!ventanaProyectos || !conRaton) return;

    const globo = document.createElement("div");
    globo.className = "vista-previa";
    globo.hidden = true;
    document.body.append(globo);

    const cache = new Map();                 // href → Promise de { imagen, texto }
    let actual = null;                       // proyecto bajo el ratón
    let espera = null;

    // Lee la página del proyecto y saca su primera imagen y su primer párrafo
    function leerArticulo(href) {
        if (!cache.has(href)) {
            const url = new URL(href, location.href);
            cache.set(href, fetch(url)
                .then((r) => (r.ok ? r.text() : ""))
                .then((html) => {
                    const doc = new DOMParser().parseFromString(html, "text/html");
                    const articulo = doc.querySelector(".articulo") || doc.body;
                    const img = articulo.querySelector("img[src]");
                    const parrafo = [...articulo.querySelectorAll("p")]
                        .map((p) => p.textContent.replace(/\s+/g, " ").trim())
                        .find(Boolean);
                    return {
                        imagen: img ? new URL(img.getAttribute("src"), url).href : null,
                        texto: parrafo || "",
                    };
                })
                .catch(() => ({ imagen: null, texto: "" })));
        }
        return cache.get(href);
    }

    function recortar(texto, max = 170) {
        return texto.length > max ? texto.slice(0, max).replace(/\s+\S*$/, "") + "…" : texto;
    }

    function colocar(proyecto) {
        const r = proyecto.getBoundingClientRect();
        const ancho = globo.offsetWidth;
        const alto = globo.offsetHeight;
        let x = r.right + 6;
        if (x + ancho > innerWidth - 6) x = r.left - ancho - 6;   // si no cabe, a la izquierda
        let y = r.top;
        if (y + alto > innerHeight - 36) y = innerHeight - 36 - alto;
        globo.style.left = `${Math.max(6, x)}px`;
        globo.style.top = `${Math.max(6, y)}px`;
    }

    function pintar(proyecto, datos) {
        globo.replaceChildren();
        const cabecera = document.createElement("div");
        cabecera.className = "vista-previa-titulo";
        const icono = document.createElement("img");
        icono.src = CARPETA_ABIERTA;
        icono.alt = "";
        cabecera.append(icono, proyecto.querySelector("span").textContent.trim());
        globo.append(cabecera);

        if (datos === null) {
            globo.append(Object.assign(document.createElement("p"), { className: "vista-previa-vacia", textContent: "Cargando…" }));
        } else {
            if (datos.imagen) {
                const img = document.createElement("img");
                img.className = "vista-previa-imagen";
                img.src = datos.imagen;
                img.alt = "";
                img.addEventListener("load", () => colocar(proyecto));
                globo.append(img);
            }
            const texto = document.createElement("p");
            if (datos.texto) {
                texto.textContent = recortar(datos.texto);
            } else {
                texto.className = "vista-previa-vacia";
                texto.textContent = "Artículo en preparación.";
            }
            globo.append(texto);
        }
        globo.append(Object.assign(document.createElement("div"), { className: "vista-previa-pie", textContent: "Clic para abrir" }));
        globo.hidden = false;
        colocar(proyecto);
    }

    function mostrar(proyecto) {
        actual = proyecto;
        let listo = false;
        const promesa = leerArticulo(proyecto.dataset.href).then((datos) => {
            listo = true;
            if (actual === proyecto) pintar(proyecto, datos);
        });
        // Si tarda, se ve «Cargando…» mientras tanto
        setTimeout(() => { if (!listo && actual === proyecto) pintar(proyecto, null); }, 120);
        return promesa;
    }

    function ocultar() {
        clearTimeout(espera);
        actual = null;
        globo.hidden = true;
    }

    ventanaProyectos.querySelectorAll(".file-icon[data-href]").forEach((proyecto) => {
        proyecto.addEventListener("mouseenter", () => {
            clearTimeout(espera);
            // Pequeña espera para que no salten globos al cruzar la ventana
            espera = setTimeout(() => mostrar(proyecto), globo.hidden ? 350 : 0);
        });
        proyecto.addEventListener("mouseleave", ocultar);
        proyecto.addEventListener("click", ocultar);
    });
    ventanaProyectos.querySelector(".content").addEventListener("scroll", ocultar);
    window.addEventListener("blur", ocultar);

    /* La foto del proyecto asoma de su carpeta al pasar el ratón.
       Mismas capas que en el escritorio: carpeta abierta (fondo) → foto →
       tapa delantera (::after). Sin foto, asoma una hoja. */
    ventanaProyectos.querySelectorAll(".file-icon[data-href]").forEach((proyecto) => {
        const img = proyecto.querySelector("img");
        if (!img || !img.getAttribute("src").endsWith("carpeta.ico")) return;
        proyecto.classList.add("carpeta-proyecto");
        const foto = document.createElement("img");
        foto.className = "foto-asoma";
        foto.alt = "";
        proyecto.append(foto);
        let encima = false;

        proyecto.addEventListener("mouseenter", () => {
            encima = true;
            img.src = CARPETA_ABIERTA;
            proyecto.classList.add("abierta");
            leerArticulo(proyecto.dataset.href).then((datos) => {
                if (!encima) return;
                const src = datos.imagen || HOJA;
                foto.classList.toggle("es-hoja", !datos.imagen);
                const asomar = () => { if (encima) proyecto.classList.add("asomando"); };
                if (foto.src !== new URL(src, location.href).href) {
                    foto.onload = asomar;
                    foto.src = src;
                } else {
                    requestAnimationFrame(asomar);
                }
            });
        });
        // La foto vuelve a entrar y, cuando ya está dentro, se cierra la carpeta
        proyecto.addEventListener("mouseleave", () => {
            encima = false;
            proyecto.classList.remove("asomando");
            setTimeout(() => {
                if (encima) return;
                img.src = CARPETA;
                proyecto.classList.remove("abierta");
            }, 260);
        });
    });


    /* ---------- Escritorio: el resto de iconos también se animan ----------
       Cada uno a su manera, solo mientras el ratón está encima:
       · Mi PC: la pantalla se enciende y escribe líneas.
       · Curriculum: el papel se balancea como si pasara páginas.
       · Internet: el globo se mece y emite ondas de conexión.
       · Papelera: se tambalea y recibe bolas de papel arrugado.
       · Contacto: el sobre se abre y salen cartas de dentro. Capas como en
         las carpetas: sobre abierto → carta → bolsillo delantero (::after). */

    const SOBRE = "assets/img/icons/correo.png";
    const SOBRE_ABIERTO = "assets/img/icons/sobre-abierto.svg";
    const BOLA = "assets/img/icons/bola-papel.svg";
    [SOBRE_ABIERTO, "assets/img/icons/sobre-frente.svg", BOLA].forEach((src) => { new Image().src = src; });

    const ANIMACIONES = {
        pcWindow: { clase: "icono-pc" },
        cvWindow: { clase: "icono-cv" },
        internetWindow: { clase: "icono-internet" },
        trashWindow: { clase: "icono-papelera", papel: BOLA, cada: 900 },
        contactWindow: { clase: "icono-correo", papel: HOJA, cada: 800, abierto: SOBRE_ABIERTO, cerrado: SOBRE },
    };

    document.querySelectorAll(".desktop-icon[data-window]").forEach((icono) => {
        const anim = ANIMACIONES[icono.dataset.window];
        if (!anim || !conRaton || sinMovimiento) return;
        const img = icono.querySelector("img");
        icono.classList.add("icono-vivo", anim.clase);
        let temporizador = null;
        let encima = false;
        let enVuelo = 0;

        // El sobre se cierra cuando el ratón se ha ido y ya no sale ninguna carta
        function cerrarSiToca() {
            if (encima || enVuelo > 0) return;
            icono.classList.remove("abierta");
            if (anim.cerrado) img.src = anim.cerrado;
        }

        function soltarPapel() {
            const papel = document.createElement("img");
            papel.className = "papel-animado";
            papel.src = anim.papel;
            papel.alt = "";
            papel.style.setProperty("--dx", `${Math.round(Math.random() * 16 - 8)}px`);
            papel.style.setProperty("--giro", `${Math.round(Math.random() * 240 - 120)}deg`);
            papel.addEventListener("animationend", () => {
                papel.remove();
                enVuelo--;
                cerrarSiToca();
            });
            enVuelo++;
            icono.append(papel);
        }

        icono.addEventListener("mouseenter", () => {
            encima = true;
            icono.classList.add("animando");
            if (anim.abierto) {
                img.src = anim.abierto;
                icono.classList.add("abierta");
            }
            if (!anim.papel) return;
            soltarPapel();
            clearInterval(temporizador);
            temporizador = setInterval(soltarPapel, anim.cada);
        });
        icono.addEventListener("mouseleave", () => {
            encima = false;
            icono.classList.remove("animando");
            clearInterval(temporizador);
            cerrarSiToca();
        });
    });
})();
