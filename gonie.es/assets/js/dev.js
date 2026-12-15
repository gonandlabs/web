/* =========================================================
   GTL — Zona de desarrollador (dev/index.html)
   Inicia sesión contra el servidor de la Raspberry (herramientas/zona-dev/servidor.py,
   detrás de /dev/api/) y edita las entradas de «Mis blogs» desde la web.
   La seguridad la pone el servidor: esta página sin sesión no puede cambiar nada.
   ========================================================= */

(function () {
    const $ = (id) => document.getElementById(id);
    const API = "api/";
    const campos = ["titulo", "fecha", "id", "resumen", "imagen", "texto"];
    let entradas = [];
    let actual = -1;
    let cambios = false;

    const estado = (t, aviso = false) => {
        $("devEstado").textContent = t;
        $("devEstado").classList.toggle("dev-aviso", aviso);
    };
    const hoy = () => new Date().toISOString().slice(0, 10);
    const aDireccion = (t) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
        .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "entrada";

    // Todas las peticiones llevan la cabecera que pide el servidor (contra CSRF)
    async function api(ruta, opciones = {}) {
        const r = await fetch(API + ruta, {
            credentials: "same-origin",
            ...opciones,
            headers: { "X-GTL-Dev": "1", ...(opciones.headers || {}) },
        });
        let datos = {};
        try { datos = await r.json(); } catch { /* sin cuerpo */ }
        if (r.status === 401 && ruta !== "entrar") mostrarLogin("La sesión ha caducado: vuelve a entrar.");
        if (!r.ok) throw new Error(datos.error || `Error ${r.status}`);
        return datos;
    }

    function mostrarLogin(mensaje = "") {
        $("devEditor").hidden = true;
        $("devEntrar").hidden = false;
        $("devErrorLogin").textContent = mensaje;
        $("devClave").value = "";
        $("devClave").focus();
    }

    async function mostrarEditor() {
        $("devEntrar").hidden = true;
        $("devEditor").hidden = false;
        try {
            entradas = (await api("entradas")).entradas || [];
            // El orden es el del archivo: se cambia con ▲ ▼
            cambios = false;
            pintarLista();
            elegir(entradas.length ? 0 : -1);
            estado(`${entradas.length} entrada(s) publicadas. Los cambios se ven en la web al pulsar «Publicar cambios».`);
        } catch (e) {
            estado("No se han podido cargar las entradas: " + e.message, true);
        }
    }

    // ---------- Inicio de sesión ----------
    $("devLogin").addEventListener("submit", async (e) => {
        e.preventDefault();
        const boton = e.submitter || $("devLogin").querySelector("button");
        boton.disabled = true;
        $("devErrorLogin").textContent = "Comprobando…";
        try {
            await api("entrar", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ clave: $("devClave").value }),
            });
            $("devClave").value = "";
            mostrarEditor();
        } catch (err) {
            $("devErrorLogin").textContent = err.message;
            $("devClave").select();
        } finally {
            boton.disabled = false;
        }
    });

    $("devSalir").addEventListener("click", async () => {
        if (cambios && !confirm("Hay cambios sin publicar. ¿Salir igualmente?")) return;
        try { await api("salir", { method: "POST" }); } catch { /* da igual */ }
        cambios = false;
        mostrarLogin("Sesión cerrada.");
    });

    // ---------- Lista y formulario ----------
    function pintarLista() {
        $("devLista").replaceChildren(...entradas.map((e, i) => {
            const li = document.createElement("li");
            li.textContent = e.titulo || "(sin título)";
            const s = document.createElement("small");
            s.textContent = e.fecha;
            li.append(s);
            li.classList.toggle("activa", i === actual);
            li.addEventListener("click", () => elegir(i));
            return li;
        }));
    }

    function elegir(i) {
        actual = i;
        const e = entradas[i] || {};
        campos.forEach((c) => { $(c).value = e[c] || ""; });
        $("devFormulario").querySelectorAll("input, textarea, button").forEach((x) => { x.disabled = i < 0; });
        $("devBorrar").disabled = i < 0;
        pintarLista();
        vista();
    }

    // En la vista previa, las rutas «img/...» son de la carpeta del blog
    function vista() {
        sincronizarGenerica();
        $("vistaTitulo").textContent = $("titulo").value;
        $("vistaFecha").textContent = $("fecha").value;
        $("vistaTexto").innerHTML = window.GTL_markdown($("texto").value);
        $("vistaTexto").querySelectorAll('img[src^="img/"]').forEach((img) => {
            img.src = "../blog/" + img.getAttribute("src");
        });
    }

    // ---------- Miniaturas genéricas (blog.js: GTL_TEMAS y GTL_miniaturaGenerica) ----------
    document.querySelectorAll("select[data-genericas]").forEach((sel) => {
        const grupos = { skills: "Temas técnicos", miniaturas: "Otros temas" };
        for (const [carpeta, titulo] of Object.entries(grupos)) {
            const grupo = Object.assign(document.createElement("optgroup"), { label: titulo });
            for (const [tema, [nombre, , donde = "skills"]] of Object.entries(window.GTL_TEMAS || {})) {
                if (donde === carpeta) grupo.append(new Option(nombre, tema));
            }
            sel.append(grupo);
        }
    });
    function muestra(el, tema) {
        el.className = "dev-muestra";
        el.removeAttribute("data-texto");
        if (tema) window.GTL_miniaturaGenerica(el, tema);
    }
    // Blog: la genérica se guarda como imagen "gtl:<tema>"
    function sincronizarGenerica() {
        const im = $("imagen").value;
        $("devGenerica").value = im.startsWith("gtl:") ? im.slice(4) : "";
        muestra($("muestraBlog"), $("devGenerica").value);
    }
    $("devGenerica").addEventListener("change", () => {
        const v = $("devGenerica").value;
        if (v) $("imagen").value = "gtl:" + v;
        else if ($("imagen").value.startsWith("gtl:")) $("imagen").value = "";
        $("imagen").dispatchEvent(new Event("input"));
    });

    campos.forEach((c) => $(c).addEventListener("input", () => {
        if (actual < 0) return;
        const e = entradas[actual];
        if (c === "titulo" && e._idAuto) {
            e.id = aDireccion($("titulo").value);
            $("id").value = e.id;
        }
        if (c === "id") delete e._idAuto;
        e[c] = $(c).value;
        cambios = true;
        estado("Cambios sin publicar.");
        pintarLista();
        vista();
    }));

    $("devNueva").addEventListener("click", () => {
        entradas.unshift({ id: "", titulo: "", fecha: hoy(), resumen: "", imagen: "", texto: "", _idAuto: true });
        cambios = true;
        elegir(0);
        $("titulo").focus();
    });

    // ▲ ▼: cambia el orden de las entradas (se ve en la web al publicar)
    function moverEntrada(paso) {
        const destino = actual + paso;
        if (actual < 0 || destino < 0 || destino >= entradas.length) return;
        [entradas[actual], entradas[destino]] = [entradas[destino], entradas[actual]];
        cambios = true;
        elegir(destino);
        estado("Orden cambiado. Pulsa «Publicar cambios» para que se vea así en la web.");
    }
    $("devSubir").addEventListener("click", () => moverEntrada(-1));
    $("devBajar").addEventListener("click", () => moverEntrada(1));

    $("devBorrar").addEventListener("click", () => {
        if (actual < 0) return;
        const e = entradas[actual];
        if (!confirm(`¿Borrar la entrada «${e.titulo || "(sin título)"}»? (No se quita de la web hasta que pulses «Publicar cambios».)`)) return;
        entradas.splice(actual, 1);
        cambios = true;
        elegir(Math.min(actual, entradas.length - 1));
        estado("Entrada borrada. Pulsa «Publicar cambios» para que se quede así.");
    });

    $("devGuardar").addEventListener("click", async () => {
        const vistas = new Set();
        for (const e of entradas) {
            if (!e.titulo?.trim()) { estado("Hay una entrada sin título.", true); return; }
            if (!/^\d{4}-\d{2}-\d{2}$/.test(e.fecha || "")) { estado(`«${e.titulo}» no tiene fecha.`, true); return; }
            e.id = aDireccion(e.id || e.titulo);
            if (vistas.has(e.id)) { estado(`Hay dos entradas con la dirección «${e.id}». Cambia una.`, true); return; }
            vistas.add(e.id);
        }
        const limpio = entradas.map(({ id, titulo, fecha, resumen, imagen, texto }) =>
            ({ id, titulo, fecha, resumen: resumen || "", imagen: imagen || "", texto: texto || "" }));
        $("devGuardar").disabled = true;
        estado("Publicando…");
        try {
            const r = await api("entradas", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ entradas: limpio }),
            });
            entradas.forEach((e) => { delete e._idAuto; });
            cambios = false;
            elegir(actual);
            estado(`Publicado ✔ (${r.entradas} entrada(s)). Ya se ve en gonlabs.es/blog.`);
        } catch (e) {
            estado("No se ha podido publicar: " + e.message, true);
        } finally {
            $("devGuardar").disabled = false;
        }
    });

    // ---------- Imágenes: se suben a blog/img/ en la Raspberry ----------
    let alSubir = null;
    function elegirImagen(despues) {
        alSubir = despues;
        $("devArchivo").value = "";
        $("devArchivo").click();
    }
    $("devArchivo").addEventListener("change", async () => {
        const f = $("devArchivo").files[0];
        if (!f || !alSubir) return;
        if (f.size > 8 * 1024 * 1024) { estado("La imagen pasa de 8 MB.", true); return; }
        estado(`Subiendo ${f.name}…`);
        try {
            const r = await api("imagen?nombre=" + encodeURIComponent(f.name), { method: "POST", body: f });
            alSubir(r.ruta);
            estado(`Imagen subida: ${r.ruta}. Recuerda «Publicar cambios».`);
        } catch (e) {
            estado("No se ha podido subir la imagen: " + e.message, true);
        }
    });

    $("devPortada").addEventListener("click", () => elegirImagen((ruta) => {
        $("imagen").value = ruta;
        $("imagen").dispatchEvent(new Event("input"));
    }));

    $("devMeterImagen").addEventListener("click", () => elegirImagen((ruta) => {
        const t = $("texto");
        t.setRangeText(`\n![](${ruta})\n`, t.selectionStart, t.selectionEnd, "end");
        t.dispatchEvent(new Event("input"));
        t.focus();
    }));

    // ---------- Pestañas ----------
    document.querySelectorAll(".dev-pestanas [role=tab]").forEach((tab) => {
        tab.addEventListener("click", () => {
            document.querySelectorAll(".dev-pestanas [role=tab]").forEach((t) => {
                t.setAttribute("aria-selected", String(t === tab));
                $(t.dataset.panel).hidden = t !== tab;
            });
            if (tab.dataset.panel === "panelProyectos" && !proyectos.length) cargarProyectos();
            if (tab.dataset.panel === "panelVisitas") cargarVisitas();
        });
    });

    // ---------- Visitas ----------
    const fechaCorta = (f) => new Date(f + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "short" });

    function lista(id, filas, vacio) {
        const ol = $(id);
        ol.replaceChildren(...(filas.length ? filas : [vacio]).map(([nombre, n]) => {
            const li = document.createElement("li");
            li.append(Object.assign(document.createElement("span"), { textContent: nombre }));
            if (n !== undefined) li.append(Object.assign(document.createElement("b"), { textContent: n }));
            return li;
        }));
    }

    async function cargarVisitas() {
        $("visActualizar").disabled = true;
        try {
            const v = await api("visitas");
            $("visHoy").textContent = v.hoy;
            $("visSemana").textContent = v.semana;
            $("visMes").textContent = v.mes;
            $("visTotal").textContent = v.total;
            $("visDesde").textContent = v.activo
                ? (v.desde ? `Contando desde el ${new Date(v.desde + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })}.` : "Aún no ha llegado ninguna visita.")
                : "El registro de visitas aún no está activado en nginx (mira el MANUAL).";

            // Gráfica: una barra por día, la altura es el número de visitas
            const max = Math.max(1, ...v.dias.map((d) => d.personas));
            $("visBarras").replaceChildren(...v.dias.map((d) => {
                const barra = document.createElement("div");
                barra.className = "vis-barra";
                barra.style.setProperty("--alto", `${(d.personas / max) * 100}%`);
                const texto = `${fechaCorta(d.fecha)}: ${d.personas} visita${d.personas === 1 ? "" : "s"}, ${d.paginas} página${d.paginas === 1 ? "" : "s"} vista${d.paginas === 1 ? "" : "s"}`;
                barra.title = texto;
                barra.addEventListener("mouseenter", () => { $("visDato").textContent = texto; });
                return barra;
            }));
            $("visEjeIni").textContent = fechaCorta(v.dias[0].fecha);

            lista("visPaginas", v.paginas.map((p) => [p.pagina, p.vistas]), ["Todavía nada"]);
            lista("visOrigenes", v.origenes.map((o) => [o.web, o.visitas]), ["Nadie ha llegado desde otra web todavía"]);
            estado("Visitas actualizadas.");
        } catch (e) {
            estado("No se han podido cargar las visitas: " + e.message, true);
        } finally {
            $("visActualizar").disabled = false;
        }
    }

    $("visActualizar").addEventListener("click", cargarVisitas);

    // ---------- Proyectos ----------
    let proyectos = [];
    let proActual = null;          // slug del que se está editando
    let proCambios = false;
    const FICHA = { dificultad: "fichaDificultad", complejidad: "fichaComplejidad", coste: "fichaCoste", tiempo: "fichaTiempo", estado: "fichaEstado", miniatura: "fichaMiniatura" };
    const escHtml = (t) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

    async function cargarProyectos(elegido) {
        try {
            const r = await api("proyectos");
            proyectos = r.proyectos;
            $("fichaAreas").replaceChildren(...r.areas.map((a) => {
                const l = document.createElement("label");
                const c = Object.assign(document.createElement("input"), { type: "checkbox", value: a });
                c.addEventListener("change", marcarProyecto);
                const img = Object.assign(document.createElement("img"), { src: `../assets/img/skills/${a}.svg`, alt: "" });
                l.append(c, img, a);
                return l;
            }));
            pintarProyectos();
            await elegirProyecto(elegido || proActual || proyectos[0]?.slug);
        } catch (e) {
            estado("No se han podido cargar los proyectos: " + e.message, true);
        }
    }

    function pintarProyectos() {
        $("proLista").replaceChildren(...proyectos.map((p) => {
            const li = document.createElement("li");
            li.textContent = p.corto;
            const s = document.createElement("small");
            s.textContent = p.slug + ".html";
            li.append(s);
            li.classList.toggle("activa", p.slug === proActual);
            li.addEventListener("click", () => elegirProyecto(p.slug));
            return li;
        }));
    }

    async function elegirProyecto(slug) {
        if (!slug) return;
        if (proCambios && slug !== proActual && !confirm("Hay cambios sin publicar en este proyecto. ¿Descartarlos?")) return;
        try {
            const p = await api("proyecto?slug=" + encodeURIComponent(slug));
            proActual = slug;
            $("proTitulo").value = p.titulo;
            $("proSubtitulo").value = p.subtitulo;
            $("proCuerpo").value = p.cuerpo;
            for (const [c, id] of Object.entries(FICHA)) $(id).value = p.ficha[c] || "";
            const areas = (p.ficha.areas || "").split(/\s+/);
            $("fichaAreas").querySelectorAll("input").forEach((c) => { c.checked = areas.includes(c.value); });
            $("proVer").href = `../proyectos/${slug}.html`;
            proCambios = false;
            pintarProyectos();
            vistaProyecto();
            estado(`Editando «${p.corto}». Los cambios se ven en la web al pulsar «Publicar cambios».`);
        } catch (e) {
            estado("No se ha podido abrir el proyecto: " + e.message, true);
        }
    }

    function marcarProyecto() {
        proCambios = true;
        estado("Cambios sin publicar en el proyecto.");
        vistaProyecto();
    }
    ["proTitulo", "proSubtitulo", "proCuerpo", ...Object.values(FICHA)].forEach((id) => $(id).addEventListener("input", marcarProyecto));

    // Vista previa: la página del proyecto en un iframe aislado (sin scripts)
    let temporizadorVista;
    function vistaProyecto() {
        muestra($("muestraProyecto"), $("fichaMiniatura").value);
        clearTimeout(temporizadorVista);
        temporizadorVista = setTimeout(() => {
            const base = new URL("../proyectos/", location.href).href;
            const sub = $("proSubtitulo").value ? `<p class="cv-subtitle">${escHtml($("proSubtitulo").value)}</p>` : "";
            $("proVista").srcdoc = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><base href="${base}">
<link rel="stylesheet" href="../assets/css/style.css">
<style>body{margin:0;background:#c0c0c0}.window.article-window{position:static;inset:auto;width:auto;max-width:none;height:100vh;max-height:none;translate:none;margin:0;box-sizing:border-box}</style>
</head><body><div class="window article-window active"><article class="content cv articulo">
<header class="cv-header"><h1>${escHtml($("proTitulo").value)}</h1>${sub}</header>
${$("proCuerpo").value}</article></div></body></html>`;
        }, 300);
    }

    $("proGuardar").addEventListener("click", async () => {
        if (!proActual) return;
        const ficha = { areas: [...$("fichaAreas").querySelectorAll("input:checked")].map((c) => c.value).join(" ") };
        for (const [c, id] of Object.entries(FICHA)) ficha[c] = $(id).value;
        $("proGuardar").disabled = true;
        estado("Publicando el proyecto…");
        try {
            await api("proyecto", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ slug: proActual, titulo: $("proTitulo").value, subtitulo: $("proSubtitulo").value, cuerpo: $("proCuerpo").value, ficha }),
            });
            proCambios = false;
            estado(`Publicado ✔ Ya se ve en gonlabs.es/proyectos/${proActual}.html`);
        } catch (e) {
            estado("No se ha podido publicar: " + e.message, true);
        } finally {
            $("proGuardar").disabled = false;
        }
    });

    // ▲ ▼: cambia el orden de los proyectos (iconos y flechas ◄ ►). Se guarda al momento.
    async function moverProyecto(paso) {
        const i = proyectos.findIndex((p) => p.slug === proActual);
        const j = i + paso;
        if (i < 0 || j < 0 || j >= proyectos.length) return;
        const orden = proyectos.map((p) => p.slug);
        [orden[i], orden[j]] = [orden[j], orden[i]];
        $("proSubir").disabled = $("proBajar").disabled = true;
        estado("Guardando el orden…");
        try {
            const r = await api("proyectos-orden", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ orden }),
            });
            proyectos = r.proyectos;
            pintarProyectos();
            estado(`Orden guardado ✔ «${proyectos[j].corto}» es ahora el ${j + 1}.º de ${proyectos.length}.`);
        } catch (e) {
            estado("No se ha podido cambiar el orden: " + e.message, true);
        } finally {
            $("proSubir").disabled = $("proBajar").disabled = false;
        }
    }
    $("proSubir").addEventListener("click", () => moverProyecto(-1));
    $("proBajar").addEventListener("click", () => moverProyecto(1));

    $("proNuevo").addEventListener("click", async () => {
        if (proCambios && !confirm("Hay cambios sin publicar en este proyecto. ¿Descartarlos?")) return;
        const corto = prompt("Nombre del proyecto nuevo (el que sale debajo del icono):");
        if (!corto?.trim()) return;
        const slug = prompt("Dirección de la página (solo minúsculas, números y guiones):", aDireccion(corto));
        if (!slug) return;
        estado("Creando el proyecto…");
        try {
            await api("proyecto-nuevo", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ slug, corto: corto.trim(), titulo: corto.trim() }),
            });
            proCambios = false;
            await cargarProyectos(slug);
            estado(`Proyecto «${corto.trim()}» creado ✔ Ya sale en «Mis proyectos». Escribe su contenido y pulsa «Publicar cambios».`);
        } catch (e) {
            estado("No se ha podido crear: " + e.message, true);
        }
    });

    // Trozos de HTML listos para rellenar, donde está el cursor
    function meter(html) {
        const t = $("proCuerpo");
        const antes = t.value.slice(0, t.selectionStart);
        const salto = antes && !antes.endsWith("\n") ? "\n" : "";
        t.setRangeText(salto + html, t.selectionStart, t.selectionEnd, "end");
        t.dispatchEvent(new Event("input"));
        t.focus();
    }
    // Negrita y cursiva: envuelve lo seleccionado en <b>…</b> o <i>…</i>.
    // Si ya lo estaba, lo quita. Sin selección, mete «texto» ya seleccionado para escribir encima.
    function envolver(etiqueta) {
        if (!proActual) return;
        const t = $("proCuerpo");
        const abre = `<${etiqueta}>`, cierra = `</${etiqueta}>`;
        let ini = t.selectionStart, fin = t.selectionEnd;
        const sel = t.value.slice(ini, fin);
        if (sel.startsWith(abre) && sel.endsWith(cierra) && sel.length >= abre.length + cierra.length) {
            const dentro = sel.slice(abre.length, sel.length - cierra.length);
            t.setRangeText(dentro, ini, fin, "select");
        } else if (t.value.slice(ini - abre.length, ini) === abre && t.value.slice(fin, fin + cierra.length) === cierra) {
            t.setRangeText(sel, ini - abre.length, fin + cierra.length, "select");
        } else {
            const texto = sel || "texto";
            t.setRangeText(abre + texto + cierra, ini, fin, "end");
            ini += abre.length;
            t.setSelectionRange(ini, ini + texto.length);
        }
        t.dispatchEvent(new Event("input"));
        t.focus();
    }
    $("proNegrita").addEventListener("click", () => envolver("b"));
    $("proCursiva").addEventListener("click", () => envolver("i"));
    $("proCuerpo").addEventListener("keydown", (e) => {
        if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
        const tecla = e.key.toLowerCase();
        if (tecla === "b" || tecla === "i") {
            e.preventDefault();
            envolver(tecla);
        }
    });

    const TROZOS = {
        apartado: "<h2>Título del apartado</h2>\n<p>Texto del apartado.</p>\n",
        parrafo: "<p>Texto.</p>\n",
        lista: "<ul>\n    <li>Una cosa.</li>\n    <li>Otra cosa.</li>\n</ul>\n",
    };
    document.querySelectorAll("[data-trozo]").forEach((b) => b.addEventListener("click", () => {
        if (!proActual) return;
        if (b.dataset.trozo !== "youtube") return meter(TROZOS[b.dataset.trozo]);
        const url = prompt("Enlace del vídeo de YouTube:");
        const id = url && (url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{6,})/) || [])[1];
        if (!id) { if (url) estado("Ese enlace no parece de YouTube.", true); return; }
        meter(`<iframe class="articulo-video" src="https://www.youtube-nocookie.com/embed/${id}" title="Vídeo" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>\n`);
    }));

    const figura = (ruta, dentro) => dentro
        ? `    <figure><a href="${ruta}" target="_blank"><img src="${ruta}" alt="Descripción de la foto" loading="lazy"></a><figcaption>Pie de foto.</figcaption></figure>\n`
        : `<figure class="articulo-figura">\n    <a href="${ruta}" target="_blank"><img src="${ruta}" alt="Descripción de la foto" loading="lazy"></a>\n    <figcaption>Pie de foto.</figcaption>\n</figure>\n`;

    let modoFoto = "foto";
    $("proFoto").addEventListener("click", () => { modoFoto = "foto"; $("proArchivo").multiple = false; $("proArchivo").value = ""; if (proActual) $("proArchivo").click(); });
    $("proGaleria").addEventListener("click", () => { modoFoto = "galeria"; $("proArchivo").multiple = true; $("proArchivo").value = ""; if (proActual) $("proArchivo").click(); });
    $("proArchivo").addEventListener("change", async () => {
        const archivos = [...$("proArchivo").files];
        const rutas = [];
        for (const f of archivos) {
            if (f.size > 8 * 1024 * 1024) { estado(`${f.name} pasa de 8 MB.`, true); return; }
            estado(`Subiendo ${f.name}…`);
            try {
                const r = await api(`imagen?proyecto=${encodeURIComponent(proActual)}&nombre=${encodeURIComponent(f.name)}`, { method: "POST", body: f });
                rutas.push(r.ruta);
            } catch (e) {
                estado(`No se ha podido subir ${f.name}: ${e.message}`, true);
                return;
            }
        }
        if (!rutas.length) return;
        if (modoFoto === "foto") meter(figura(rutas[0]));
        else meter(`<div class="articulo-galeria contener">\n${rutas.map((r) => figura(r, true)).join("")}</div>\n`);
        estado(`${rutas.length} foto(s) subida(s). Cambia la descripción y el pie, y pulsa «Publicar cambios».`);
    });

    window.addEventListener("beforeunload", (e) => { if (cambios || proCambios) e.preventDefault(); });

    // ¿Ya hay sesión abierta?
    (async () => {
        try {
            const s = await api("sesion");
            if (s.dentro) mostrarEditor();
            else mostrarLogin(s.configurada ? "" : "La zona de desarrollador aún no tiene contraseña.");
        } catch {
            mostrarLogin("El servidor de la zona de desarrollador no responde.");
        }
    })();
})();
