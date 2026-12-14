/* =========================================================
   GTL — «Mis blogs» y «Mis proyectos» (blog/index.html y blog/proyectos.html)

   - Las entradas del blog están en blog/entradas.json. Se cambian desde la zona
     de desarrollador (dev/, con contraseña), en el orden que se ven.
   - El texto de cada entrada va en Markdown sencillo (lo convierte
     GTL_markdown, que también usa el editor para la vista previa).
   - «Mis proyectos» lee la lista de escritorio.html y cada artículo de proyectos/.
   ========================================================= */

(function () {

    /* ---------- Markdown sencillo → HTML (sin HTML suelto: todo se escapa) ----------
       # Título  ## Subtítulo  ### Apartado
       **negrita**  *cursiva*  `código`  [texto](enlace)  ![descripción](img/foto.jpg)
       - lista   1. lista numerada   > cita   ``` bloque de código ```
       Una línea con solo un enlace de YouTube → el vídeo incrustado. */
    const escapar = (t) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

    // Solo enlaces normales (http, https, mailto o rutas de la web): nada de javascript:
    const urlSegura = (u) => (/^\s*[a-z][\w+.-]*:/i.test(u) ? /^\s*(https?|mailto):/i.test(u) : true);

    function enLinea(texto) {
        let t = escapar(texto);
        t = t.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, alt, src) =>
            urlSegura(src) ? `<img src="${src}" alt="${alt}" loading="lazy">` : m);
        t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, txt, href) =>
            urlSegura(href) ? `<a href="${href}"${/^https?:/i.test(href) ? ' target="_blank" rel="noopener"' : ""}>${txt}</a>` : m);
        t = t.replace(/`([^`]+)`/g, "<code>$1</code>");
        t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
        t = t.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
        return t;
    }

    function youtube(linea) {
        const m = linea.trim().match(/^https?:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{11})\S*$/);
        return m ? `<iframe class="articulo-video" src="https://www.youtube-nocookie.com/embed/${m[1]}" title="Vídeo de YouTube" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>` : null;
    }

    function markdown(md) {
        const lineas = String(md || "").replace(/\r\n?/g, "\n").split("\n");
        const html = [];
        let parrafo = [];
        let lista = null;          // { tipo: "ul" | "ol", items: [] }

        const cerrarParrafo = () => {
            if (parrafo.length) html.push(`<p>${parrafo.map(enLinea).join("<br>")}</p>`);
            parrafo = [];
        };
        const cerrarLista = () => {
            if (lista) html.push(`<${lista.tipo}>${lista.items.map((i) => `<li>${enLinea(i)}</li>`).join("")}</${lista.tipo}>`);
            lista = null;
        };

        for (let i = 0; i < lineas.length; i++) {
            const linea = lineas[i];
            if (/^```/.test(linea)) {                         // bloque de código
                cerrarParrafo(); cerrarLista();
                const codigo = [];
                while (++i < lineas.length && !/^```/.test(lineas[i])) codigo.push(lineas[i]);
                html.push(`<pre><code>${escapar(codigo.join("\n"))}</code></pre>`);
                continue;
            }
            if (!linea.trim()) { cerrarParrafo(); cerrarLista(); continue; }

            const titulo = linea.match(/^(#{1,3})\s+(.*)$/);
            const vineta = linea.match(/^\s*[-*]\s+(.*)$/);
            const numero = linea.match(/^\s*\d+[.)]\s+(.*)$/);
            const video = youtube(linea);

            if (titulo) {
                cerrarParrafo(); cerrarLista();
                const n = titulo[1].length + 1;                // # → h2 (el h1 es el título de la entrada)
                html.push(`<h${n}>${enLinea(titulo[2])}</h${n}>`);
            } else if (vineta || numero) {
                cerrarParrafo();
                const tipo = vineta ? "ul" : "ol";
                if (lista && lista.tipo !== tipo) cerrarLista();
                lista ??= { tipo, items: [] };
                lista.items.push((vineta || numero)[1]);
            } else if (/^>\s?/.test(linea)) {
                cerrarParrafo(); cerrarLista();
                html.push(`<blockquote>${enLinea(linea.replace(/^>\s?/, ""))}</blockquote>`);
            } else if (video) {
                cerrarParrafo(); cerrarLista();
                html.push(video);
            } else {
                cerrarLista();
                parrafo.push(linea);
            }
        }
        cerrarParrafo(); cerrarLista();
        return html.join("\n");
    }

    window.GTL_markdown = markdown;

    /* ---------- Miniaturas genéricas (para artículos sin foto) ----------
       Un color y un icono con su nombre: [nombre, color, carpeta del icono]. Los
       técnicos usan los de las habilidades (assets/img/skills/); los demás, los de
       assets/img/miniaturas/ (se dibujan con herramientas/dibujar-miniaturas.py).
       En el blog se guardan como imagen "gtl:<tema>"; en los proyectos, en
       data-miniatura de la ficha técnica. El servidor acepta cualquier tema que
       tenga su icono en una de esas dos carpetas. */
    const TEMAS = {
        "electronica": ["Electrónica", "#0b6e4f"],
        "robotica": ["Robótica", "#1a56db"],
        "diseno-3d": ["Diseño 3D", "#7b2cbf"],
        "programacion": ["Programación", "#2b2b2b"],
        "fabricacion": ["Fabricación", "#b45309"],
        "pcb": ["PCBs", "#2e7d32"],
        "laser": ["Láser", "#b91c1c"],
        "sensores": ["Sensores", "#0e7490"],
        "cpp": ["C++", "#1e3a8a"],
        "python": ["Python", "#305998"],
        "pid": ["Control PID", "#4b5563"],
        // Fuera de tema
        "noticias": ["Noticias", "#374151", "miniaturas"],
        "idea": ["Idea", "#a16207", "miniaturas"],
        "tutorial": ["Tutorial", "#1d4ed8", "miniaturas"],
        "en-marcha": ["En marcha", "#9a3412", "miniaturas"],
        "opinion": ["Opinión", "#6d28d9", "miniaturas"],
        "preguntas": ["Preguntas", "#0f766e", "miniaturas"],
        "avisos": ["Avisos", "#7f1d1d", "miniaturas"],
        "fallos": ["Fallos", "#991b1b", "miniaturas"],
        "lanzamiento": ["Lanzamiento", "#0f172a", "miniaturas"],
        "resenas": ["Reseñas", "#a21caf", "miniaturas"],
        "concursos": ["Concursos", "#854d0e", "miniaturas"],
        "taller": ["Taller", "#57534e", "miniaturas"],
        "estudios": ["Estudios", "#4d7c0f", "miniaturas"],
        "diario": ["Diario", "#475569", "miniaturas"],
        "correo": ["Correo", "#1e40af", "miniaturas"],
        "retro": ["Retro", "#008080", "miniaturas"],
        "videojuegos": ["Videojuegos", "#4338ca", "miniaturas"],
        "musica": ["Música", "#be185d", "miniaturas"],
        "fotografia": ["Fotografía", "#334155", "miniaturas"],
        "viajes": ["Viajes", "#0369a1", "miniaturas"],
        "deporte": ["Deporte", "#ea580c", "miniaturas"],
        "naturaleza": ["Naturaleza", "#15803d", "miniaturas"],
        "cafe": ["Café", "#78350f", "miniaturas"],
        "me-encanta": ["Me encanta", "#db2777", "miniaturas"],
        "celebracion": ["Celebración", "#7e22ce", "miniaturas"],
        "verano": ["Verano", "#0284c7", "miniaturas"],
        "halloween": ["Halloween", "#3b0764", "miniaturas"],
        "navidad": ["Navidad", "#166534", "miniaturas"],
    };
    function miniaturaGenerica(marco, tema, raiz = "../") {
        const t = TEMAS[tema];
        if (!t) return false;
        marco.replaceChildren();
        marco.classList.remove("sin-foto");
        marco.classList.add("generica");
        marco.dataset.texto = t[0];
        marco.style.setProperty("--color", t[1]);
        // Dirección completa: dentro de una variable CSS, url() se resolvería respecto a style.css
        marco.style.setProperty("--icono", `url("${new URL(`${raiz}assets/img/${t[2] || "skills"}/${tema}.svg`, location.href).href}")`);
        return true;
    }
    window.GTL_TEMAS = TEMAS;
    window.GTL_miniaturaGenerica = miniaturaGenerica;

    function fechaBonita(iso) {
        const d = new Date(iso + "T12:00:00");
        return isNaN(d) ? iso : d.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
    }

    const zona = document.getElementById("blog");
    if (!zona) return;                                     // (el editor solo quiere GTL_markdown)
    const direccion = document.querySelector(".ie-url");
    const avisar = (texto) => { zona.replaceChildren(Object.assign(document.createElement("p"), { className: "blog-vacio", textContent: texto })); };

    /* ---------- Mis blogs ---------- */
    async function paginaBlogs() {
        let entradas = [];
        try {
            const r = await fetch("entradas.json", { cache: "no-cache" });
            entradas = (await r.json()).entradas || [];
        } catch {
            avisar("No se han podido cargar las entradas. Prueba a recargar la página.");
            return;
        }
        // Se muestran en el orden del archivo (el que eliges en la zona de desarrollador)

        const id = new URLSearchParams(location.search).get("entrada");
        const entrada = id && entradas.find((e) => e.id === id);

        if (entrada) {
            document.title = `${entrada.titulo} - Mis blogs - GTL`;
            direccion.value = `http://busca.gtl/blog/?entrada=${entrada.id}`;
            zona.innerHTML = `
                <p class="blog-volver"><a href="index.html">« Todas las entradas</a></p>
                <header class="blog-entrada-cabecera">
                    <h1></h1>
                    <p class="blog-fecha"></p>
                </header>
                <div class="blog-texto">${markdown(entrada.texto)}</div>
                <p class="blog-volver"><a href="index.html">« Todas las entradas</a></p>`;
            zona.querySelector("h1").textContent = entrada.titulo;
            zona.querySelector(".blog-fecha").textContent = fechaBonita(entrada.fecha);
            if (entrada.imagen && !entrada.imagen.startsWith("gtl:")) {
                const img = Object.assign(document.createElement("img"), { src: entrada.imagen, alt: "", className: "blog-portada" });
                zona.querySelector(".blog-entrada-cabecera").after(img);
            }
            return;
        }

        if (!entradas.length) {
            avisar("Todavía no hay ninguna entrada. ¡Vuelve pronto!");
            return;
        }
        zona.replaceChildren(...entradas.map((e) => tarjeta({
            href: `?entrada=${encodeURIComponent(e.id)}`,
            titulo: e.titulo,
            linea: fechaBonita(e.fecha),
            texto: e.resumen || "",
            imagen: e.imagen,
        })));
    }

    /* ---------- Mis proyectos (en el mismo estilo) ---------- */
    async function paginaProyectos() {
        let lista = [];
        try {
            const html = await (await fetch("../escritorio.html", { cache: "no-cache" })).text();
            const doc = new DOMParser().parseFromString(html, "text/html");
            lista = [...doc.querySelectorAll("#projectsWindow .file-icon[data-href]")].map((p) => ({
                href: "../" + p.dataset.href,
                nombre: (p.querySelector("span") || p).textContent.trim(),
            }));
        } catch { /* se queda vacía */ }
        if (!lista.length) {
            avisar("No se ha podido cargar la lista de proyectos.");
            return;
        }

        // Primero las tarjetas con lo básico; luego se rellenan con cada artículo
        const tarjetas = lista.map((p) => {
            const t = tarjeta({ href: p.href, titulo: p.nombre, linea: "", texto: "Cargando…" });
            zona.append(t);
            return t;
        });
        lista.forEach(async (p, i) => {
            const t = tarjetas[i];
            try {
                const html = await (await fetch(p.href)).text();
                const doc = new DOMParser().parseFromString(html, "text/html");
                const art = doc.querySelector(".articulo") || doc.body;
                const sub = art.querySelector(".cv-subtitle, .cv-header p");
                const textos = [...art.querySelectorAll("p")]
                    .filter((x) => !x.closest("figure, figcaption, .cv-header, .articulo-galeria"))
                    .map((x) => x.textContent.replace(/\s+/g, " ").trim());
                let texto = (sub && sub.textContent.trim()) || textos.find((x) => x.length > 60) || textos.find(Boolean) || "";
                if (texto.length > 220) texto = texto.slice(0, 220).replace(/\s+\S*$/, "") + "…";
                t.querySelector(".blog-resumen").textContent = texto || "Artículo en preparación.";

                const h1 = art.querySelector("h1");
                if (h1) t.querySelector(".blog-titulo a").textContent = h1.textContent.trim();

                const ficha = doc.querySelector(".ficha-window");
                const estado = ficha?.dataset.estado?.trim();
                t.querySelector(".blog-fecha").textContent = estado ? `Estado: ${estado}` : "";

                // Miniatura: su primera foto; si no tiene, la genérica que elegiste
                // (data-miniatura de la ficha); si no, la de su vídeo; si no, el logo de GTL
                const foto = [...art.querySelectorAll("img[src]")].find((x) => /\/img\/proyectos\//.test(x.getAttribute("src")));
                if (!foto && miniaturaGenerica(t.querySelector(".blog-miniatura"), ficha?.dataset.miniatura)) return;
                const video = html.match(/youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=)([\w-]{11})/);
                const src = foto ? new URL(foto.getAttribute("src"), new URL(p.href, location.href)).href
                    : video ? `https://i.ytimg.com/vi/${video[1]}/hqdefault.jpg` : null;
                ponerImagen(t, src);
            } catch {
                t.querySelector(".blog-resumen").textContent = "";
            }
        });
    }

    // Tarjeta de la lista: miniatura a la izquierda, título, fecha/estado, resumen y «Leer más»
    function tarjeta({ href, titulo, linea, texto, imagen }) {
        const art = document.createElement("article");
        art.className = "blog-tarjeta";
        art.innerHTML = `
            <a class="blog-miniatura sin-foto" tabindex="-1" aria-hidden="true"></a>
            <div>
                <h2 class="blog-titulo"><a></a></h2>
                <p class="blog-fecha"></p>
                <p class="blog-resumen"></p>
                <a class="blog-leer">Leer más »</a>
            </div>`;
        art.querySelectorAll("a").forEach((a) => { a.href = href; });
        art.querySelector(".blog-titulo a").textContent = titulo;
        art.querySelector(".blog-fecha").textContent = linea;
        art.querySelector(".blog-resumen").textContent = texto;
        if (imagen?.startsWith("gtl:")) miniaturaGenerica(art.querySelector(".blog-miniatura"), imagen.slice(4));
        else if (imagen) ponerImagen(art, imagen);
        return art;
    }

    function ponerImagen(tarjeta, src) {
        if (!src) return;
        const marco = tarjeta.querySelector(".blog-miniatura");
        const img = Object.assign(document.createElement("img"), { src, alt: "", loading: "lazy" });
        img.addEventListener("error", () => { img.remove(); marco.classList.add("sin-foto"); });
        marco.classList.remove("sin-foto");
        marco.replaceChildren(img);
    }

    // Botones del navegador: atrás/adelante del historial; Inicio vuelve al buscador
    document.querySelector('[data-ie="atras"]')?.addEventListener("click", () => history.back());
    document.querySelector('[data-ie="adelante"]')?.addEventListener("click", () => history.forward());

    if (document.body.dataset.pagina === "proyectos") paginaProyectos();
    else paginaBlogs();
})();
