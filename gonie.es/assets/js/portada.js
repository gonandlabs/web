/* =========================================================
   GTL — Portada (index.html): la ventana de «Símbolo del sistema»

   - «dir proyectos»: los primeros proyectos de la carpeta «Mis proyectos»
     del escritorio (escritorio.html), en el orden que elijas en la zona de
     desarrollador, con su estado de la ficha técnica.
   - La línea de abajo acepta órdenes (escribe «ayuda»).
   ========================================================= */

(function () {
    const CUANTOS = 8;
    const $ = (id) => document.getElementById(id);
    const salida = $("salida");
    const entrada = $("ordenTexto");
    const pantalla = $("pantalla");
    let proyectos = [];                  // [{ href, carpeta, titulo, estado }]

    const linea = (texto = "", clase = "") => {
        const p = document.createElement("p");
        if (clase) p.className = clase;
        p.textContent = texto;
        return p;
    };
    // Nombre corto de 8 letras, como en MS-DOS: robot-sumo-2025 → ROBOT-~1
    const usados = {};
    function nombreDos(carpeta) {
        const n = carpeta.toUpperCase().replace(/[^A-Z0-9-]/g, "");
        if (n.length <= 8) return n;
        const base = n.slice(0, 6);
        usados[base] = (usados[base] || 0) + 1;
        return `${base}~${usados[base]}`;
    }

    // Una línea de «dir»: <DIR>  CARPETA   Título · estado (con enlace)
    function lineaDir(p) {
        const el = linea(`<DIR>    ${p.dos.padEnd(10)}`);
        const a = Object.assign(document.createElement("a"), { href: p.href, textContent: p.titulo });
        el.append(a);
        if (p.estado) el.append(Object.assign(document.createElement("span"), { className: "estado", textContent: `  ${p.estado}` }));
        return el;
    }

    function listado(lista, total) {
        return [
            linea(" El volumen de la unidad C es GTL", "atenuado"),
            linea(" Directorio de C:\\GTL\\PROYECTOS", "atenuado"),
            linea(""),
            ...lista.map(lineaDir),
            linea(`${String(lista.length).padStart(16)} dirs${lista.length < total ? `  (de ${total}: escribe «proyectos» para verlos todos)` : ""}`),
        ];
    }

    // ---------- dir proyectos ----------
    async function datos(p) {
        try {
            const doc = new DOMParser().parseFromString(await (await fetch(p.href)).text(), "text/html");
            const h1 = (doc.querySelector(".articulo") || doc.body).querySelector("h1");
            if (h1) p.titulo = h1.textContent.trim();
            p.estado = doc.querySelector(".ficha-window")?.dataset.estado?.trim() || "";
        } catch { /* se queda con el nombre del icono */ }
        return p;
    }

    fetch("escritorio.html", { cache: "no-cache" })
        .then((r) => r.text())
        .then(async (html) => {
            const doc = new DOMParser().parseFromString(html, "text/html");
            proyectos = [...doc.querySelectorAll("#projectsWindow .file-icon[data-href]")].map((b) => ({
                href: b.dataset.href,
                carpeta: b.dataset.href.split("/").pop().replace(/\.html$/, ""),
                dos: "",
                titulo: (b.querySelector("span") || b).textContent.trim(),
                estado: "",
            }));
            if (!proyectos.length) throw new Error("vacío");
            proyectos.forEach((p) => { p.dos = nombreDos(p.carpeta); });
            await Promise.all(proyectos.slice(0, CUANTOS).map(datos));
            $("dirProyectos").replaceChildren(...listado(proyectos.slice(0, CUANTOS), proyectos.length));
        })
        .catch(() => {
            $("dirProyectos").replaceChildren(linea("Error al leer la unidad C. Escribe «proyectos» para ir a la lista."));
        });

    // ---------- Órdenes ----------
    const ir = (url) => () => { location.href = url; return ["Abriendo…"]; };
    const ORDENES = {
        ayuda: () => [
            "PROYECTOS   Todos los proyectos, con su artículo",
            "BLOG        Notas, ideas y avances",
            "ESCRITORIO  Mi escritorio de Windows 95",
            "CV          Mi curriculum",
            "CONTACTO    Cómo escribirme",
            "GITHUB      Mi código en GitHub",
            "DIR         Los últimos proyectos",
            "VER         La versión de GTL-DOS",
            "FECHA       La fecha de hoy",
            "CLS         Limpia la pantalla",
        ],
        proyectos: ir("blog/proyectos.html"),
        blog: ir("blog/index.html"),
        escritorio: ir("escritorio.html"),
        win: ir("escritorio.html"),
        cv: ir("escritorio.html#cvWindow"),
        curriculum: ir("escritorio.html#cvWindow"),
        contacto: ir("escritorio.html#contactWindow"),
        github: ir("https://github.com/gonandlabs"),
        ver: () => ["", "GTL-DOS [Versión 1.0]"],
        fecha: () => [`La fecha actual es: ${new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}`],
        dir: () => (proyectos.length ? listado(proyectos.slice(0, CUANTOS), proyectos.length) : ["Leyendo el disco…"]),
        cls: () => { pantalla.querySelectorAll(":scope > :not(#salida):not(.linea-orden)").forEach((e) => e.remove()); salida.replaceChildren(); return []; },
        exit: ir("escritorio.html"),
    };
    ORDENES.help = ORDENES.ayuda;
    ORDENES.date = ORDENES.fecha;
    ORDENES.ls = ORDENES.dir;

    $("orden").addEventListener("submit", (e) => {
        e.preventDefault();
        const texto = entrada.value.trim();
        entrada.value = "";
        const eco = linea("");
        eco.append(Object.assign(document.createElement("span"), { className: "simbolo", textContent: "C:\\GTL>" }), texto);
        eco.style.marginTop = "1.45em";
        salida.append(eco);
        if (!texto) return;

        const [nombre, ...resto] = texto.split(/\s+/);
        const clave = nombre.toLowerCase();
        let respuesta;
        if (clave === "echo") respuesta = [resto.join(" ")];
        else if (ORDENES[clave]) respuesta = ORDENES[clave]();
        else respuesta = [`"${nombre}" no se reconoce como un comando interno o externo,`, "programa o archivo por lotes ejecutable. Escribe «ayuda»."];
        salida.append(...respuesta.map((r) => (typeof r === "string" ? linea(r) : r)));
        entrada.scrollIntoView({ block: "nearest" });
    });

    // Un clic en la pantalla negra (fuera de un enlace) pone el cursor en la línea de órdenes
    pantalla.addEventListener("click", (e) => {
        if (!e.target.closest("a") && !getSelection().toString()) entrada.focus({ preventScroll: true });
    });
})();

/* Con ratón (no en el móvil, para no sacar el teclado): el cursor ya parpadeando en la línea de órdenes */
if (matchMedia("(pointer: fine)").matches) document.getElementById("ordenTexto").focus({ preventScroll: true });
