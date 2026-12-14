/* =========================================================
   GTL — Portada (index.html), la página principal «de empresa»

   - Cifras: cuántos proyectos y entradas del blog hay.
   - Proyectos destacados: los 6 primeros de la carpeta «Mis proyectos» del
     escritorio (escritorio.html), en el orden que elijas en la zona de
     desarrollador, con su foto, subtítulo y estado.
   - Noticias: las 3 primeras entradas del blog (blog/entradas.json).
   - Las miniaturas genéricas salen de blog.js (GTL_TEMAS).
   ========================================================= */

(function () {
    const $ = (id) => document.getElementById(id);
    const TEMAS = window.GTL_TEMAS || {};

    $("anio").textContent = new Date().getFullYear();

    // ---------- Menú en el móvil ----------
    const boton = document.querySelector(".menu-movil");
    boton.addEventListener("click", () => {
        const abierto = document.body.classList.toggle("menu-abierto");
        boton.setAttribute("aria-expanded", abierto);
    });
    document.querySelectorAll(".navegacion a").forEach((a) => a.addEventListener("click", () => {
        document.body.classList.remove("menu-abierto");
        boton.setAttribute("aria-expanded", "false");
    }));

    // ---------- Tarjetas ----------
    const fechaBonita = (f) => {
        const d = new Date(f + "T12:00:00");
        return isNaN(d) ? "" : d.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
    };

    // Miniatura: una foto, o la genérica de un tema, o el logo de GTL
    function miniatura(marco, { foto, tema }) {
        const t = TEMAS[tema];
        if (foto) {
            const img = Object.assign(document.createElement("img"), { src: foto, alt: "", loading: "lazy" });
            img.addEventListener("error", () => { img.remove(); marco.classList.add("sin-foto"); });
            marco.append(img);
        } else if (t) {
            marco.classList.add("generica");
            marco.style.setProperty("--color", t[1]);
            // Dirección completa: dentro de una variable CSS, url() se resolvería respecto a portada.css
            marco.style.setProperty("--icono", `url("${new URL(`assets/img/${t[2] || "skills"}/${tema}.svg`, location.href).href}")`);
            marco.dataset.texto = t[0];
        } else {
            marco.classList.add("sin-foto");
        }
    }

    function tarjeta({ href, titulo, linea, texto }) {
        const a = document.createElement("a");
        a.className = "tarjeta";
        a.href = href;
        a.innerHTML = `<div class="tarjeta-imagen"></div>
            <div class="tarjeta-texto"><p class="tarjeta-linea"></p><h3></h3><p class="tarjeta-resumen"></p>
            <span class="tarjeta-mas">Leer más →</span></div>`;
        a.querySelector("h3").textContent = titulo;
        a.querySelector(".tarjeta-linea").textContent = linea || "";
        a.querySelector(".tarjeta-resumen").textContent = texto || "";
        return a;
    }

    const recortar = (t, n = 150) => (t.length > n ? t.slice(0, n).replace(/\s+\S*$/, "") + "…" : t);

    // ---------- Noticias (blog) ----------
    fetch("blog/entradas.json", { cache: "no-cache" })
        .then((r) => r.json())
        .then((d) => {
            const entradas = d.entradas || [];
            $("cifraEntradas").textContent = entradas.length;
            if (!entradas.length) {
                $("portadaBlog").innerHTML = '<p class="cargando">Todavía no hay ninguna entrada. ¡Vuelve pronto!</p>';
                return;
            }
            $("portadaBlog").replaceChildren(...entradas.slice(0, 3).map((e) => {
                const t = tarjeta({
                    href: `blog/index.html?entrada=${encodeURIComponent(e.id)}`,
                    titulo: e.titulo, linea: fechaBonita(e.fecha), texto: recortar(e.resumen || ""),
                });
                const im = e.imagen || "";
                miniatura(t.querySelector(".tarjeta-imagen"), im.startsWith("gtl:") ? { tema: im.slice(4) }
                    : { foto: im ? (im.startsWith("https://") ? im : "blog/" + im) : null });
                return t;
            }));
        })
        .catch(() => { $("noticias").hidden = true; });

    // ---------- Proyectos destacados ----------
    fetch("escritorio.html", { cache: "no-cache" })
        .then((r) => r.text())
        .then((html) => {
            const doc = new DOMParser().parseFromString(html, "text/html");
            const lista = [...doc.querySelectorAll("#projectsWindow .file-icon[data-href]")];
            $("cifraProyectos").textContent = lista.length;
            if (!lista.length) throw new Error("sin proyectos");

            const tarjetas = lista.slice(0, 6).map((p) => {
                const href = p.dataset.href;
                const t = tarjeta({ href, titulo: (p.querySelector("span") || p).textContent.trim(), texto: "Cargando…" });
                rellenarProyecto(t, href);
                return t;
            });
            $("portadaProyectos").replaceChildren(...tarjetas);
        })
        .catch(() => {
            $("portadaProyectos").innerHTML = '<p class="cargando"><a href="blog/proyectos.html">Ver la lista de proyectos →</a></p>';
        });

    async function rellenarProyecto(t, href) {
        const marco = t.querySelector(".tarjeta-imagen");
        try {
            const html = await (await fetch(href)).text();
            const doc = new DOMParser().parseFromString(html, "text/html");
            const art = doc.querySelector(".articulo") || doc.body;
            const h1 = art.querySelector("h1");
            if (h1) t.querySelector("h3").textContent = h1.textContent.trim();
            const sub = art.querySelector(".cv-subtitle, .cv-header p");
            const textos = [...art.querySelectorAll("p")]
                .filter((x) => !x.closest("figure, figcaption, .cv-header, .articulo-galeria"))
                .map((x) => x.textContent.replace(/\s+/g, " ").trim());
            const texto = (sub && sub.textContent.trim()) || textos.find((x) => x.length > 60) || textos.find(Boolean) || "";
            t.querySelector(".tarjeta-resumen").textContent = recortar(texto) || "Artículo en preparación.";

            const ficha = doc.querySelector(".ficha-window");
            const estado = ficha?.dataset.estado?.trim();
            t.querySelector(".tarjeta-linea").textContent = estado || "Proyecto";

            // Igual que en «Mis proyectos»: su foto, la genérica elegida, su vídeo o el logo
            const foto = [...art.querySelectorAll("img[src]")].find((x) => /\/img\/proyectos\//.test(x.getAttribute("src")));
            const tema = ficha?.dataset.miniatura;
            const video = html.match(/youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=)([\w-]{11})/);
            if (foto) miniatura(marco, { foto: new URL(foto.getAttribute("src"), new URL(href, location.href)).href });
            else if (TEMAS[tema]) miniatura(marco, { tema });
            else miniatura(marco, { foto: video ? `https://i.ytimg.com/vi/${video[1]}/hqdefault.jpg` : null });
        } catch {
            t.querySelector(".tarjeta-resumen").textContent = "";
            miniatura(marco, {});
        }
    }
})();
