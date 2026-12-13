/* ---------- Internet: un navegador tipo Explorer con el «Buscador GTL» ----------
   No sale a internet de verdad: busca dentro de esta web (proyectos y ventanas).
   - Portada: logo, caja de búsqueda y «Páginas recomendadas»: mis proyectos en
     miniatura, primero los que has visitado (se guardan en localStorage).
   - Al pinchar en la caja salen búsquedas easter egg que se pueden pulsar.
   - Barra de estado de módem: marca, conecta a 56,6 Kbps y parpadea al descargar.
   - Los resultados de un proyecto llevan a su artículo; los de una ventana la abren.
   - Atrás / Adelante / Inicio funcionan con un historial propio. */
(function internet() {
    const ventana = document.getElementById("internetWindow");
    if (!ventana) return;

    const pagina = ventana.querySelector(".ie-pagina");
    const url = ventana.querySelector(".ie-url");
    const estado = ventana.querySelector(".status-bar");
    const btnAtras = ventana.querySelector('[data-ie="atras"]');
    const btnAdelante = ventana.querySelector('[data-ie="adelante"]');
    const INICIO = "http://busca.gtl/";

    // Todo lo que se puede encontrar: los proyectos (de «Mis proyectos») y algunas ventanas
    const proyectos = [...document.querySelectorAll("#projectsWindow .file-icon[data-href]")].map((p) => ({
        titulo: (p.querySelector("span") || p).textContent.trim(),
        href: p.dataset.href,
        dir: "busca.gtl/" + p.dataset.href,
    }));
    // Las páginas de blog/ (assets/js/blog.js): salen las primeras en la portada
    const PAGINAS_BLOG = [
        { titulo: "Mis blogs", href: "blog/index.html", dir: "busca.gtl/blog/", portada: "portada-blog",
          texto: "Notas, ideas y avances de mis cacharros.", claves: "blog blogs entradas noticias notas diario" },
        { titulo: "Mis proyectos", href: "blog/proyectos.html", dir: "busca.gtl/blog/proyectos.html", portada: "portada-proyectos",
          texto: "Todos los cacharros que he hecho, con su artículo.", claves: "proyectos robots robotica electronica cacharros" },
    ];
    const VENTANAS = [
        { titulo: "Curriculum de Gonzalo Andrés", ventana: "cvWindow", dir: "busca.gtl/curriculum",
          texto: "Formación, experiencia y habilidades. También se puede descargar en PDF.",
          claves: "curriculum cv quien gonzalo andres formacion estudios experiencia trabajo" },
        { titulo: "Contacto", ventana: "contactWindow", dir: "busca.gtl/contacto",
          texto: "Cómo escribirme: los datos de contacto, listos para copiar.",
          claves: "contacto correo email escribir quien gonzalo andres" },
        { titulo: "Mis imágenes", ventana: "imagesWindow", dir: "busca.gtl/imagenes",
          texto: "Fotos y alguna que otra imagen, incluida una mía con mi sudadera favorita.",
          claves: "imagenes fotos foto quien gonzalo andres" },
        { titulo: "Carpeta «Mis proyectos»", ventana: "projectsWindow", dir: "busca.gtl/proyectos",
          texto: "La carpeta con todos los cacharros que he hecho.",
          claves: "proyectos robots robotica electronica cacharros" },
    ];

    // Búsquedas con resultados elegidos a mano (si alguien las escribe tal cual)
    const ELEGIDAS = [
        { q: "proyectos de robótica de Gonzalo",
          hrefs: ["robot-sumo-2026", "robot-sumo-2025", "robot-cartesiano", "roomba-teledirigida", "lidar"] },
        { q: "quién es Gonzalo Andrés",
          ventanas: ["cvWindow", "contactWindow", "imagesWindow"] },
        { q: "cómo hacer PCBs caseras",
          hrefs: ["pcbs-caseras", "tutoriales-electronica", "cortadora-laser"] },
    ];

    const normal = (t) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));

    /* ---------- Módem (barra de estado) ----------
       El texto va en la barra; las lucecitas y la velocidad las pinta el CSS
       (::after), así no se pierden cuando menus.js escribe un aviso en la barra. */
    let conectado = false;
    let conectando = null;
    const VELOCIDAD = "Conectado a 56,6 Kbps";

    function modem(texto, transmitiendo = false) {
        estado.textContent = texto;
        estado.classList.toggle("transmitiendo", transmitiendo);
    }

    function conectar() {
        if (conectado) return Promise.resolve();
        if (conectando) return conectando;
        estado.dataset.modem = "";
        conectando = (async () => {
            const pasos = [
                ["Marcando… ☎ (piii-pooo-piii)", 1100],
                ["Negociando con el módem… KRRRSHHHHH ¡bip-bop!", 1400],
                ["Verificando nombre de usuario y contraseña…", 900],
                ["Iniciando sesión en la red…", 700],
            ];
            for (const [texto, ms] of pasos) {
                modem(texto, true);
                await espera(ms);
            }
            conectado = true;
            estado.dataset.modem = "56,6K";
            modem(VELOCIDAD);
        })();
        return conectando;
    }

    // «Descarga» una página: unos instantes con las luces parpadeando
    async function descargar(direccion, kb) {
        await conectar();
        modem(`Abriendo página ${direccion}…`, true);
        await espera(350);
        modem(`Descargando ${kb} KB (a 5,2 KB/s)…`, true);
        await espera(Math.min(1200, 250 + kb * 60));
        modem(VELOCIDAD);
    }

    // Conecta cada vez que se abre la ventana (si aún no lo estaba)
    // (y si está en la portada, la repinta para que salgan las últimas visitas)
    new MutationObserver(() => {
        if (ventana.hidden) return;
        conectar();
        if (historial[pos] === null) pintarInicio();
    })
        .observe(ventana, { attributes: true, attributeFilter: ["hidden"] });
    if (!ventana.hidden) conectar();
    else modem("Sin conexión");

    /* ---------- Proyectos visitados ----------
       Los artículos se apuntan solos (articulo.js); en la portada salen primero. */
    const CLAVE = "gtl-visitadas";
    const leerVisitadas = () => {
        try { return JSON.parse(localStorage.getItem(CLAVE)) || []; } catch { return []; }
    };
    function cuando(d) {
        if (!d) return "hace tiempo";
        const dias = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5);
        const hora = new Date(d).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
        if (dias <= 0) return `hoy, ${hora}`;
        if (dias === 1) return `ayer, ${hora}`;
        return new Date(d).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
    }

    /* ---------- Easter eggs del desplegable de búsqueda ---------- */
    const EASTER_EGGS = [
        { q: "descargar más RAM", accion: descargarRam },
        { q: "haz un barrel roll", accion: barrelRoll },
        { q: "cómo librarme de Clippy", accion: librarmeDeClippy },
        { q: "fotos de gatos", accion: fotosDeGatos },
        { q: "google", accion: gugel },
    ];
    const esEasterEgg = (q) => EASTER_EGGS.find((e) => normal(e.q) === normal(q.trim()));

    function decirClippy(anim, texto) {
        if (typeof asistente === "undefined") return;
        asistente.hidden = false;
        if (typeof decir === "function") decir(texto);
        if (typeof animar === "function" && !asistente.classList.contains("incognito")) animar(anim);
    }

    function parrafo(texto, clase = "") {
        const p = document.createElement("p");
        p.className = clase;
        p.textContent = texto;
        return p;
    }

    async function descargarRam(zona) {
        const caja = document.createElement("div");
        caja.className = "ie-descarga";
        caja.innerHTML = `<p>Descargando <b>RAM_extra_64MB.exe</b> desde ram-gratis.gtl…</p>
            <div class="ie-progreso"><div></div></div><p class="ie-progreso-texto">0%</p>`;
        zona.append(caja);
        const barra = caja.querySelector(".ie-progreso div");
        const texto = caja.querySelector(".ie-progreso-texto");
        for (const pct of [3, 9, 17, 31, 46, 58, 71, 84, 93, 97, 99, 99, 99]) {
            if (!caja.isConnected) return;
            barra.style.width = pct + "%";
            texto.textContent = `${pct}% — quedan ${Math.max(1, Math.round((100 - pct) * 1.7))} minutos`;
            modem(`Descargando RAM… ${pct}%`, true);
            await espera(380);
        }
        if (!caja.isConnected) return;
        texto.textContent = "99% — calculando tiempo restante…";
        await espera(1400);
        if (!caja.isConnected) return;
        caja.append(parrafo("⚠ Error 640K: la RAM no se descarga, se compra. Y 640 KB deberían bastarle a cualquiera.", "ie-error"));
        modem(VELOCIDAD);
        decirClippy("GetAttention", "¿Descargar RAM? Eso no funciona así… pero el intento ha sido bonito.");
        await espera(2200);
        if (!caja.isConnected) return;
        // …y al final, lo de siempre: te han rickrolleado
        caja.append(parrafo("Redirigiendo a un servidor espejo…"));
        modem("Abriendo página http://www.youtube.com/…", true);
        await espera(1200);
        if (caja.isConnected) location.href = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
    }

    // Todas las ventanas abiertas dan la vuelta (un poco a destiempo)
    function barrelRoll(zona) {
        zona.append(parrafo("¿Así? 🛩"));
        document.querySelectorAll(".window:not([hidden])").forEach((v, i) => {
            v.classList.remove("ie-barrel-roll");
            void v.offsetWidth;
            v.style.animationDelay = i * 90 + "ms";
            v.classList.add("ie-barrel-roll");
            v.addEventListener("animationend", () => {
                v.classList.remove("ie-barrel-roll");
                v.style.animationDelay = "";
            }, { once: true });
        });
    }

    function librarmeDeClippy(zona) {
        zona.append(parrafo("No se han encontrado resultados para «cómo librarme de Clippy»."),
            parrafo("Sugerencias:"), (() => {
                const ul = document.createElement("ul");
                ["Comprueba que no lo estás diciendo en serio.", "Prueba a ser más amable con los clips.",
                 "Clippy ha visto tu búsqueda."].forEach((t) => {
                    const li = document.createElement("li");
                    li.textContent = t;
                    ul.append(li);
                });
                return ul;
            })());
        setTimeout(() => decirClippy("LookDown", "…lo he visto, ¿eh? No pasa nada. Estoy bien. De verdad."), 900);
    }

    function fotosDeGatos(zona) {
        const gatos = [...document.querySelectorAll("#imagesWindow .file-icon[data-imagen]")]
            .filter((i) => /gat/i.test(i.textContent + " " + (i.dataset.alt || "")));
        zona.append(parrafo(`${gatos.length} imágenes de gatos (las únicas que importan):`));
        const rejilla = document.createElement("div");
        rejilla.className = "ie-gatos";
        gatos.forEach((icono) => {
            const b = document.createElement("button");
            b.type = "button";
            b.title = icono.textContent.trim();
            const img = document.createElement("img");
            img.src = icono.dataset.imagen;
            img.alt = icono.dataset.alt || "";
            img.loading = "lazy";
            b.append(img);
            b.addEventListener("click", () => {
                const visor = document.getElementById("visorWindow");
                cargarEnVisor(visor, icono);
                abrir(visor);
            });
            rejilla.append(b);
        });
        zona.append(rejilla);
        const nyanito = document.createElement("img");
        nyanito.className = "ie-nyan";
        nyanito.src = "assets/img/efectos/nyan.svg";
        nyanito.alt = "Nyan cat";
        zona.prepend(nyanito);
        empezarNyan();
    }

    function gugel(zona) {
        const troll = document.createElement("img");
        troll.className = "ie-troll";
        troll.src = "assets/img/efectos/trollface.png";
        troll.alt = "Una cara de troll sonriendo de oreja a oreja";
        zona.append(parrafo("¿«Gugel»? No me suena de nada."),
            parrafo("Aquí solo existe GTL Busca. Además, en esta web todavía es 1998."), troll);
    }

    /* Nyan cat: cruza la pantalla una y otra vez y el fondo se vuelve arcoíris
       mientras estés en la página de «fotos de gatos» */
    let nyan = null;
    function empezarNyan() {
        if (nyan) return;
        document.body.classList.add("fondo-arcoiris");
        nyan = document.createElement("div");
        nyan.className = "nyan";
        nyan.setAttribute("aria-hidden", "true");
        nyan.innerHTML = '<div class="nyan-arcoiris"></div><img src="assets/img/efectos/nyan.svg" alt="">';
        const altura = () => { nyan.style.top = Math.round(40 + Math.random() * (innerHeight - 220)) + "px"; };
        altura();
        nyan.addEventListener("animationiteration", altura);
        document.body.append(nyan);
    }
    function pararNyan() {
        if (!nyan) return;
        nyan.remove();
        nyan = null;
        document.body.classList.remove("fondo-arcoiris");
    }
    new MutationObserver(() => { if (ventana.hidden) pararNyan(); })
        .observe(ventana, { attributes: true, attributeFilter: ["hidden"] });

    /* ---------- Búsqueda normal ---------- */
    const resumenes = new Map();
    function resumen(href) {
        if (!resumenes.has(href)) {
            resumenes.set(href, fetch(new URL(href, location.href))
                .then((r) => (r.ok ? r.text() : ""))
                .then((html) => {
                    const doc = new DOMParser().parseFromString(html, "text/html");
                    const art = doc.querySelector(".articulo") || doc.body;
                    // el primer párrafo de verdad (no un pie de foto o de vídeo)
                    const textos = [...art.querySelectorAll("p")]
                        .filter((x) => !x.closest("figure, figcaption, .video, .galeria"))
                        .map((x) => x.textContent.replace(/\s+/g, " ").trim());
                    const p = textos.find((t) => t.length > 60) || textos.find(Boolean) || "";
                    return p.length > 160 ? p.slice(0, 160).replace(/\s+\S*$/, "") + "…" : p;
                })
                .catch(() => ""));
        }
        return resumenes.get(href);
    }

    // Miniatura de un proyecto: su primera foto; si no tiene, la de su vídeo
    // de YouTube; y si tampoco, nada (sale un hueco «en construcción»)
    const miniaturas = new Map();
    function miniatura(href) {
        if (!miniaturas.has(href)) {
            const base = new URL(href, location.href);
            miniaturas.set(href, fetch(base)
                .then((r) => (r.ok ? r.text() : ""))
                .then((html) => {
                    const doc = new DOMParser().parseFromString(html, "text/html");
                    const art = doc.querySelector(".articulo") || doc.body;
                    const foto = [...art.querySelectorAll("img[src]")]
                        .find((i) => /\/img\/proyectos\//.test(i.getAttribute("src")));
                    if (foto) return new URL(foto.getAttribute("src"), base).href;
                    const video = html.match(/youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=)([\w-]{11})/);
                    return video ? `https://i.ytimg.com/vi/${video[1]}/hqdefault.jpg` : null;
                })
                .catch(() => null));
        }
        return miniaturas.get(href);
    }

    function buscar(q) {
        const elegida = ELEGIDAS.find((s) => normal(s.q) === normal(q));
        if (elegida) {
            return [
                ...(elegida.ventanas || []).map((id) => VENTANAS.find((v) => v.ventana === id)),
                ...(elegida.hrefs || []).map((h) => proyectos.find((p) => p.href.includes(h + ".html"))),
            ].filter(Boolean);
        }
        const palabras = normal(q).split(/\s+/).filter((w) => w.length > 2 && !["de", "del", "los", "las", "con", "para", "como"].includes(w));
        if (!palabras.length) return [];
        const puntua = (texto) => palabras.filter((w) => texto.includes(w) || texto.includes(w.replace(/s$/, ""))).length;
        return [
            ...PAGINAS_BLOG.map((v) => [v, puntua(normal(v.titulo + " " + v.claves))]),
            ...VENTANAS.map((v) => [v, puntua(normal(v.titulo + " " + v.claves))]),
            ...proyectos.map((p) => [p, puntua(normal(p.titulo + " " + p.href))]),
        ].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([r]) => r);
    }

    // ---------- Historial ----------
    const historial = [];
    let pos = -1;

    function ir(entrada, nueva = true) {
        pararNyan();                          // al salir de «fotos de gatos»
        if (nueva) {
            historial.splice(pos + 1);
            historial.push(entrada);
            pos = historial.length - 1;
        }
        btnAtras.disabled = pos <= 0;
        btnAdelante.disabled = pos >= historial.length - 1;
        if (entrada === null) pintarInicio();
        else pintarResultados(entrada);
    }

    // ---------- Caja de búsqueda con el desplegable de easter eggs ----------
    function cajaBusqueda(valor = "") {
        const form = document.createElement("form");
        form.className = "ie-busca";
        form.setAttribute("role", "search");
        form.innerHTML = `
            <div class="ie-caja">
                <input type="text" class="ie-campo" autocomplete="off" aria-label="Buscar en GTL"
                       placeholder="Busca en GTL…">
                <ul class="ie-sugerencias" role="listbox" hidden></ul>
            </div>
            <button type="submit" class="ie-buscar">Buscar</button>`;
        const campo = form.querySelector(".ie-campo");
        const lista = form.querySelector(".ie-sugerencias");
        campo.value = valor;

        // al pinchar salen todos; al escribir, solo los que encajan
        function mostrar(e) {
            const t = e?.type === "input" ? normal(campo.value.trim()) : "";
            const opciones = EASTER_EGGS.map((s) => s.q).filter((q) => !t || normal(q).includes(t) ||
                t.split(/\s+/).some((w) => w.length > 2 && normal(q).includes(w)));
            lista.replaceChildren(...opciones.map((q) => {
                const li = document.createElement("li");
                li.setAttribute("role", "option");
                li.textContent = q;
                // mousedown para que no se pierda antes el foco (y se cierre la lista)
                li.addEventListener("mousedown", (e) => { e.preventDefault(); ir(q); });
                return li;
            }));
            lista.hidden = !opciones.length;
        }
        campo.addEventListener("focus", mostrar);
        campo.addEventListener("click", mostrar);
        campo.addEventListener("input", mostrar);
        campo.addEventListener("blur", () => { lista.hidden = true; });
        campo.addEventListener("keydown", (e) => {
            const items = [...lista.children];
            const i = items.findIndex((x) => x.classList.contains("activa"));
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                if (lista.hidden || !items.length) return;
                e.preventDefault();
                items.forEach((x) => x.classList.remove("activa"));
                const abajo = e.key === "ArrowDown";
                const n = i < 0 ? (abajo ? 0 : items.length - 1) : (i + (abajo ? 1 : -1) + items.length) % items.length;
                items[n].classList.add("activa");
                campo.value = items[n].textContent;
            } else if (e.key === "Escape") {
                lista.hidden = true;
            }
        });
        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const q = campo.value.trim();
            if (q) ir(q);
        });
        return form;
    }

    function logo(pequeno) {
        const d = document.createElement("div");
        d.className = "ie-logo" + (pequeno ? " pequeno" : "");
        d.innerHTML = "<b>G</b><b>T</b><b>L</b> <span>Busca</span>";
        d.addEventListener("click", () => ir(null));
        return d;
    }

    function pintarInicio() {
        url.value = INICIO;
        if (conectado) descargar(INICIO, 4);

        // Páginas recomendadas: todos mis proyectos en miniatura,
        // primero los que has visitado hace poco
        const bloque = document.createElement("div");
        bloque.className = "ie-recomendadas";
        bloque.append(parrafo("Páginas recomendadas:"));
        const vistos = leerVisitadas().filter((v) => v.h);
        // Las dos primeras siempre: mis blogs y mis proyectos (las páginas de blog/)
        const orden = [
            ...PAGINAS_BLOG,
            ...vistos.map((v) => proyectos.find((p) => p.href === v.h)).filter(Boolean),
            ...proyectos.filter((p) => !vistos.some((v) => v.h === p.href)),
        ];
        const rejilla = document.createElement("div");
        rejilla.className = "ie-miniaturas";
        orden.forEach((p) => {
            const a = document.createElement("a");
            a.href = p.href;
            a.className = "ie-mini";
            const marco = document.createElement("span");
            marco.className = "ie-mini-marco";
            const titulo = document.createElement("span");
            titulo.className = "ie-mini-titulo";
            titulo.textContent = p.titulo;
            a.append(marco, titulo);
            const visita = vistos.find((v) => v.h === p.href);
            if (visita) {
                const fecha = document.createElement("span");
                fecha.className = "ie-fecha";
                fecha.textContent = "Visitada " + cuando(visita.d);
                a.append(fecha);
            }
            if (p.portada) {
                marco.classList.add(p.portada);
                marco.dataset.texto = p.titulo;
            } else miniatura(p.href).then((src) => {
                if (!src) { marco.classList.add("sin-foto"); return; }
                const img = document.createElement("img");
                img.src = src;
                img.alt = "";
                img.loading = "lazy";
                img.addEventListener("error", () => { img.remove(); marco.classList.add("sin-foto"); });
                marco.append(img);
            });
            let antes = "";
            a.addEventListener("mouseenter", () => { antes = estado.textContent; modem("http://" + p.dir); });
            a.addEventListener("mouseleave", () => modem(conectado ? VELOCIDAD : antes));
            rejilla.append(a);
        });
        bloque.append(rejilla);

        const portada = document.createElement("div");
        portada.className = "ie-portada";
        portada.append(logo(false), cajaBusqueda(), bloque);
        pagina.replaceChildren(portada);
        pagina.scrollTop = 0;
    }

    function pintarResultados(q) {
        url.value = INICIO + "buscar?q=" + q.trim().replace(/\s+/g, "+");
        const cabecera = document.createElement("div");
        cabecera.className = "ie-cabecera";
        cabecera.append(logo(true), cajaBusqueda(q));

        const huevo = esEasterEgg(q);
        if (huevo) {
            const zona = document.createElement("div");
            zona.className = "ie-huevo";
            pagina.replaceChildren(cabecera, zona);
            pagina.scrollTop = 0;
            descargar(url.value, 3).then(() => { if (zona.isConnected) huevo.accion(zona); });
            return;
        }

        const resultados = buscar(q);
        const lista = document.createElement("ol");
        lista.className = "ie-resultados";
        resultados.forEach((r) => {
            const li = document.createElement("li");
            const a = document.createElement("a");
            a.href = r.href || "#";
            a.textContent = r.titulo;
            a.addEventListener("click", (e) => {
                if (!r.ventana) return;                 // proyecto: sigue el enlace
                e.preventDefault();
                abrir(document.getElementById(r.ventana));
            });
            a.addEventListener("mouseenter", () => modem("http://" + r.dir));
            a.addEventListener("mouseleave", () => modem(VELOCIDAD));
            const dir = document.createElement("cite");
            dir.textContent = r.dir;
            const texto = document.createElement("p");
            texto.textContent = r.texto || "Cargando…";
            if (r.href && !r.texto) resumen(r.href).then((t) => { texto.textContent = t || "Uno de mis proyectos."; });
            li.append(a, dir, texto);
            lista.append(li);
        });

        const vacio = parrafo(`No hay nada en GTL que coincida con «${q}». Prueba con otras palabras.`, "ie-vacio");
        pagina.replaceChildren(cabecera, resultados.length ? lista : vacio);
        pagina.scrollTop = 0;
        descargar(url.value, 6 + resultados.length * 3);
    }

    btnAtras.addEventListener("click", () => { if (pos > 0) ir(historial[--pos], false); });
    btnAdelante.addEventListener("click", () => { if (pos < historial.length - 1) ir(historial[++pos], false); });
    ventana.querySelector('[data-ie="inicio"]').addEventListener("click", () => ir(null));

    ir(null);
})();
