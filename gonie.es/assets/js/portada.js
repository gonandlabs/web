/* =========================================================
   GTL — Portada (index.html): la ventana de «Símbolo del sistema»

   - «dir proyectos»: los primeros proyectos de la carpeta «Mis proyectos»
     del escritorio (escritorio.html), en el orden que elijas en la zona de
     desarrollador, con su estado de la ficha técnica.
   - La línea de abajo acepta órdenes (escribe «ayuda»).
   ========================================================= */

(function () {
    const CUANTOS = 4;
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
        return el;
    }

    function listado(lista, total) {
        return [
            ...lista.map(lineaDir),
            ...(total > lista.length ? [linea(`  ... y ${total - lista.length} más`, "atenuado")] : []),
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
            /* La lista se guarda para la orden «dir» */
        })
        .catch(() => {
            /* Sin lista: «dir» dirá que está leyendo el disco */
        });

    // ---------- Órdenes (con sus nombres de PowerShell y los alias de siempre) ----------
    const ir = (url) => () => { location.href = url; return ["Abriendo…"]; };
    const ORDENES = {
        "get-help": () => [
            "Name            Descripción",
            "----            -----------",
            "proyectos       Todos los proyectos, con su artículo",
            "blog            Notas, ideas y avances",
            "escritorio      Mi escritorio de Windows 95",
            "cv              Mi curriculum",
            "contacto        Cómo escribirme",
            "github          Mi código en GitHub",
            "Get-ChildItem   Los últimos proyectos (dir, ls)",
            "Get-Date        La fecha de hoy",
            "Write-Output    Repite lo que escribas (echo)",
            "Clear-Host      Limpia la pantalla (cls)",
        ],
        proyectos: ir("blog/proyectos.html"),
        blog: ir("blog/index.html"),
        escritorio: ir("escritorio.html"),
        cv: ir("escritorio.html#cvWindow"),
        curriculum: ir("escritorio.html#cvWindow"),
        contacto: ir("escritorio.html#contactWindow"),
        github: ir("https://github.com/gonandlabs"),
        "$psversiontable": () => ["", "Name                Value", "----                -----", "PSVersion           10.0.2026", "GTLEdition          Desktop"],
        "get-date": () => ["", new Date().toLocaleString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" }), ""],
        "get-childitem": () => (proyectos.length
            ? [linea(""), linea("    Directorio: C:\\GTL\\proyectos"), linea(""), linea("Mode    Name"), linea("----    ----"), ...proyectos.slice(0, CUANTOS).map((p) => {
                const el = linea("d-----  ");
                el.append(Object.assign(document.createElement("a"), { href: p.href, textContent: p.titulo }));
                return el;
            }), ...(proyectos.length > CUANTOS ? [linea(`        ... y ${proyectos.length - CUANTOS} más (escribe «proyectos»)`, "atenuado")] : [])]
            : ["Leyendo el disco…"]),
        "clear-host": () => { pantalla.querySelectorAll(":scope > :not(#salida):not(.linea-orden)").forEach((e) => e.remove()); salida.replaceChildren(); return []; },
        exit: ir("escritorio.html"),
    };
    const ALIAS = { ayuda: "get-help", help: "get-help", man: "get-help", dir: "get-childitem", ls: "get-childitem", gci: "get-childitem",
        fecha: "get-date", date: "get-date", cls: "clear-host", clear: "clear-host", win: "escritorio", ver: "$psversiontable" };
    const ECO = new Set(["echo", "write-output", "write-host"]);

    $("orden").addEventListener("submit", (e) => {
        e.preventDefault();
        const texto = entrada.value.trim();
        entrada.value = "";
        const [nombre = "", ...resto] = texto.split(/\s+/);
        const eco = linea("");
        eco.append(
            Object.assign(document.createElement("span"), { className: "simbolo", textContent: "PS C:\\GTL> " }),
            Object.assign(document.createElement("span"), { className: "cmdlet", textContent: nombre }),
            resto.length ? " " + resto.join(" ") : "",
        );
        eco.style.marginTop = "1.4em";
        salida.append(eco);
        if (!texto) return;

        let clave = nombre.toLowerCase();
        clave = ALIAS[clave] || clave;
        let respuesta;
        if (ECO.has(clave)) respuesta = [resto.join(" ").replace(/^["']|["']$/g, "")];
        else if (ORDENES[clave]) respuesta = ORDENES[clave]();
        else respuesta = [
            linea(`${nombre} : El término '${nombre}' no se reconoce como nombre de un cmdlet, función, archivo de script o programa ejecutable. Escribe Get-Help para ver las órdenes.`, "error"),
            linea(`    + CategoryInfo          : ObjectNotFound: (${nombre}:String) [], CommandNotFoundException`, "error"),
        ];
        salida.append(...respuesta.map((r) => (typeof r === "string" ? linea(r) : r)));
        entrada.scrollIntoView({ block: "nearest" });
    });

    // Un clic en la pantalla (fuera de un enlace) pone el cursor en la línea de órdenes
    pantalla.addEventListener("click", (e) => {
        if (!e.target.closest("a") && !getSelection().toString()) entrada.focus({ preventScroll: true });
    });
})();

/* Con ratón (no en el móvil, para no sacar el teclado): el cursor ya parpadeando en la línea de órdenes */
if (matchMedia("(pointer: fine)").matches) document.getElementById("ordenTexto").focus({ preventScroll: true });
