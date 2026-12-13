/* ---------- Internet: un navegador tipo Explorer con el «Buscador GTL» ----------
   No sale a internet de verdad: busca dentro de esta web (proyectos y ventanas).
   - Página de inicio: logo, caja de búsqueda y búsquedas sugeridas.
   - Al escribir (o al pinchar en la caja) salen sugerencias que se pueden pulsar.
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
        { titulo: "Mis proyectos", ventana: "projectsWindow", dir: "busca.gtl/proyectos",
          texto: "La carpeta con todos los cacharros que he hecho.",
          claves: "proyectos robots robotica electronica cacharros" },
    ];

    // Búsquedas sugeridas: cada una con sus resultados elegidos a mano
    const SUGERIDAS = [
        { q: "proyectos de robótica de Gonzalo",
          hrefs: ["robot-sumo-2026", "robot-sumo-2025", "robot-cartesiano", "roomba-teledirigida", "lidar"] },
        { q: "quién es Gonzalo Andrés",
          ventanas: ["cvWindow", "contactWindow", "imagesWindow"] },
        { q: "cómo hacer PCBs caseras",
          hrefs: ["pcbs-caseras", "tutoriales-electronica", "cortadora-laser"] },
    ];

    const normal = (t) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

    // Primer párrafo de cada artículo, para el texto de debajo de cada resultado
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

    function buscar(q) {
        const sug = SUGERIDAS.find((s) => normal(s.q) === normal(q));
        if (sug) {
            return [
                ...(sug.ventanas || []).map((id) => VENTANAS.find((v) => v.ventana === id)),
                ...(sug.hrefs || []).map((h) => proyectos.find((p) => p.href.includes(h + ".html"))),
            ].filter(Boolean);
        }
        const palabras = normal(q).split(/\s+/).filter((w) => w.length > 2 && !["de", "del", "los", "las", "con", "para", "como"].includes(w));
        if (!palabras.length) return [];
        const puntua = (texto) => palabras.filter((w) => texto.includes(w) || texto.includes(w.replace(/s$/, ""))).length;
        return [
            ...VENTANAS.map((v) => [v, puntua(normal(v.titulo + " " + v.claves))]),
            ...proyectos.map((p) => [p, puntua(normal(p.titulo + " " + p.href))]),
        ].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([r]) => r);
    }

    // ---------- Historial ----------
    const historial = [];
    let pos = -1;

    function ir(entrada, nueva = true) {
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

    // ---------- Caja de búsqueda con sugerencias ----------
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

        function mostrar() {
            const t = normal(campo.value.trim());
            const opciones = SUGERIDAS.map((s) => s.q).filter((q) => !t || normal(q).includes(t) ||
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
        estado.textContent = "Listo";
        const sugeridas = document.createElement("div");
        sugeridas.className = "ie-populares";
        sugeridas.innerHTML = "<p>Búsquedas sugeridas:</p>";
        const ul = document.createElement("ul");
        SUGERIDAS.forEach(({ q }) => {
            const li = document.createElement("li");
            const a = document.createElement("a");
            a.href = "#";
            a.textContent = q;
            a.addEventListener("click", (e) => { e.preventDefault(); ir(q); });
            li.append(a);
            ul.append(li);
        });
        sugeridas.append(ul);
        const portada = document.createElement("div");
        portada.className = "ie-portada";
        portada.append(logo(false), cajaBusqueda(), sugeridas);
        pagina.replaceChildren(portada);
        pagina.scrollTop = 0;
    }

    function pintarResultados(q) {
        url.value = INICIO + "buscar?q=" + q.trim().replace(/\s+/g, "+");
        const resultados = buscar(q);
        estado.textContent = `${resultados.length} resultado(s)`;

        const cabecera = document.createElement("div");
        cabecera.className = "ie-cabecera";
        cabecera.append(logo(true), cajaBusqueda(q));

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
            a.addEventListener("mouseenter", () => { estado.textContent = "http://" + r.dir; });
            a.addEventListener("mouseleave", () => { estado.textContent = `${resultados.length} resultado(s)`; });
            const dir = document.createElement("cite");
            dir.textContent = r.dir;
            const texto = document.createElement("p");
            texto.textContent = r.texto || "Cargando…";
            if (r.href) resumen(r.href).then((t) => { texto.textContent = t || "Uno de mis proyectos."; });
            li.append(a, dir, texto);
            lista.append(li);
        });

        const vacio = document.createElement("p");
        vacio.className = "ie-vacio";
        vacio.textContent = `No hay nada en GTL que coincida con «${q}». Prueba con otras palabras o con una de las búsquedas sugeridas.`;

        pagina.replaceChildren(cabecera, resultados.length ? lista : vacio);
        pagina.scrollTop = 0;
    }

    btnAtras.addEventListener("click", () => { if (pos > 0) ir(historial[--pos], false); });
    btnAdelante.addEventListener("click", () => { if (pos < historial.length - 1) ir(historial[++pos], false); });
    ventana.querySelector('[data-ie="inicio"]').addEventListener("click", () => ir(null));

    ir(null);
})();
