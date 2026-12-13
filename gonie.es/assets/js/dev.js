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
            entradas.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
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
        $("vistaTitulo").textContent = $("titulo").value;
        $("vistaFecha").textContent = $("fecha").value;
        $("vistaTexto").innerHTML = window.GTL_markdown($("texto").value);
        $("vistaTexto").querySelectorAll('img[src^="img/"]').forEach((img) => {
            img.src = "../blog/" + img.getAttribute("src");
        });
    }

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

    window.addEventListener("beforeunload", (e) => { if (cambios) e.preventDefault(); });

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
