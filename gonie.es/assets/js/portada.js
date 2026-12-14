/* =========================================================
   GTL — Portada (index.html)

   - Consejos «¿Sabías que…?» (uno al azar; «Otro consejo» pasa al siguiente).
   - Lo último: 3 entradas del blog (blog/entradas.json) y los primeros
     proyectos de la carpeta «Mis proyectos» del escritorio (escritorio.html).
   - «Mostrar esta pantalla la próxima vez»: si la quitas, gonlabs.es te lleva
     directo al escritorio (se vuelve aquí desde Inicio › Portada de GTL).
   ========================================================= */

(function () {
    const $ = (id) => document.getElementById(id);

    // ---------- Consejos ----------
    const CONSEJOS = [
        "Haz doble clic en <b>Mis proyectos</b>, en el escritorio, para ver todos los proyectos.",
        "Arrastra las ventanas por su barra de título y usa <b>_ □ ×</b> para minimizar, maximizar o cerrar.",
        "Las ventanas abiertas aparecen en la barra de tareas, abajo del escritorio.",
        "Cada artículo tiene una <b>ficha técnica</b> con su dificultad, complejidad, coste y tiempo.",
        "En el icono <b>Internet</b> del escritorio está <b>GTL Busca</b>, para buscar en toda la web.",
        "Mi <b>Curriculum</b> se puede descargar en PDF desde el escritorio.",
        "Clippy esconde un secreto. Pista: no le gusta nada que le hagan muchos clics seguidos.",
    ];
    let consejo = Math.floor(Math.random() * CONSEJOS.length);
    const ponerConsejo = () => { $("portadaConsejo").innerHTML = CONSEJOS[consejo]; };
    ponerConsejo();
    $("portadaOtro").addEventListener("click", () => {
        consejo = (consejo + 1) % CONSEJOS.length;
        ponerConsejo();
    });

    // ---------- Mostrar la portada la próxima vez ----------
    try {
        $("portadaMostrar").checked = localStorage.getItem("gtl-portada") !== "no";
        $("portadaMostrar").addEventListener("change", (e) => {
            if (e.target.checked) localStorage.removeItem("gtl-portada");
            else localStorage.setItem("gtl-portada", "no");
        });
    } catch {
        $("portadaMostrar").closest("label").hidden = true;   // sin localStorage no se puede recordar
    }

    // ---------- Lo último ----------
    const fecha = (f) => {
        const d = new Date(f + "T12:00:00");
        return isNaN(d) ? "" : d.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });
    };
    const elemento = (href, texto, nota) => {
        const li = document.createElement("li");
        const a = Object.assign(document.createElement("a"), { href, textContent: texto });
        li.append(a);
        if (nota) li.append(Object.assign(document.createElement("span"), { textContent: nota }));
        return li;
    };
    const mostrar = () => { $("portadaUltimo").hidden = false; };

    fetch("blog/entradas.json", { cache: "no-cache" })
        .then((r) => r.json())
        .then((d) => {
            const entradas = (d.entradas || []).slice(0, 3);
            if (!entradas.length) return;
            $("portadaBlog").replaceChildren(...entradas.map((e) =>
                elemento(`blog/index.html?entrada=${encodeURIComponent(e.id)}`, e.titulo, fecha(e.fecha))));
            mostrar();
        })
        .catch(() => { $("portadaBlog").closest(".portada-lista").hidden = true; });

    fetch("escritorio.html", { cache: "no-cache" })
        .then((r) => r.text())
        .then((html) => {
            const doc = new DOMParser().parseFromString(html, "text/html");
            const lista = [...doc.querySelectorAll("#projectsWindow .file-icon[data-href]")].slice(0, 5);
            if (!lista.length) return;
            $("portadaProyectos").replaceChildren(...lista.map((p) =>
                elemento(p.dataset.href, (p.querySelector("span") || p).textContent.trim())));
            mostrar();
        })
        .catch(() => { $("portadaProyectos").closest(".portada-lista").hidden = true; });
})();
