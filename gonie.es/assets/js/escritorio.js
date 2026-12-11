/* =========================================================
   GTL — Extras del escritorio
   · Menú de clic derecho en el fondo: actualizar y fondo de
     escritorio (se recuerda en localStorage).
   ========================================================= */

(() => {
    const escritorio = document.querySelector(".desktop");

    /* ---------- Fondos de escritorio ---------- */

    const FONDOS = [
        ["campo", "Campo"],
        ["teal",  "Verde azulado"],
        ["plano", "Plano técnico"],
    ];
    const CLASES_FONDO = FONDOS.map(([id]) => "fondo-" + id);

    function leerFondo() {
        try {
            const id = localStorage.getItem("gtl-fondo");
            return FONDOS.some(([f]) => f === id) ? id : "campo";
        } catch (e) { return "campo"; }
    }

    function ponerFondo(id) {
        escritorio.classList.remove(...CLASES_FONDO);
        if (id !== "campo") escritorio.classList.add("fondo-" + id);
        try { localStorage.setItem("gtl-fondo", id); } catch (e) {}
    }

    ponerFondo(leerFondo());


    /* ---------- Menú contextual del escritorio ---------- */

    const menu = document.createElement("div");
    menu.className = "menu-desplegable menu-escritorio";
    menu.setAttribute("role", "menu");
    menu.hidden = true;
    document.body.append(menu);

    function opcion(texto, accion, { marca = "", atajo = "" } = {}) {
        const btn = document.createElement("button");
        btn.className = "menu-opcion";
        btn.setAttribute("role", "menuitem");
        const m = document.createElement("span");
        m.className = "menu-marca";
        m.textContent = marca;
        const t = document.createElement("span");
        t.textContent = texto;
        const a = document.createElement("span");
        a.className = "menu-atajo";
        a.textContent = atajo;
        btn.append(m, t, a);
        btn.addEventListener("click", () => {
            cerrarMenu();
            accion();
        });
        menu.append(btn);
    }

    function separador() {
        const s = document.createElement("div");
        s.className = "menu-separador";
        menu.append(s);
    }

    function titulo(texto) {
        const s = document.createElement("div");
        s.className = "menu-escritorio-titulo";
        s.textContent = texto;
        menu.append(s);
    }

    function construirMenu() {
        menu.replaceChildren();
        opcion("Actualizar", () => location.reload(), { atajo: "F5" });
        separador();
        titulo("Fondo de escritorio");
        const actual = leerFondo();
        FONDOS.forEach(([id, nombre]) =>
            opcion(nombre, () => ponerFondo(id), { marca: id === actual ? "●" : "" }));
    }

    function abrirMenu(x, y) {
        construirMenu();
        menu.hidden = false;
        const r = menu.getBoundingClientRect();
        menu.style.left = Math.max(0, Math.min(x, innerWidth - r.width - 2)) + "px";
        menu.style.top = Math.max(0, Math.min(y, innerHeight - r.height - 2)) + "px";
        menu.querySelector("button").focus({ preventScroll: true });
    }

    function cerrarMenu() {
        menu.hidden = true;
    }

    escritorio.addEventListener("contextmenu", (e) => {
        // Solo en el fondo: no sobre ventanas, iconos, barra de tareas ni Clippy
        if (e.target.closest(".window, .taskbar, .asistente, .desktop-icon, .menu-inicio")) return;
        e.preventDefault();
        abrirMenu(e.clientX, e.clientY);
    });

    document.addEventListener("pointerdown", (e) => {
        if (!menu.hidden && !menu.contains(e.target)) cerrarMenu();
    });
    window.addEventListener("resize", cerrarMenu);
    window.addEventListener("blur", cerrarMenu);
    document.addEventListener("keydown", (e) => {
        if (menu.hidden) return;
        if (e.key === "Escape") cerrarMenu();
        else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const opciones = [...menu.querySelectorAll("button")];
            const i = opciones.indexOf(document.activeElement);
            const paso = e.key === "ArrowDown" ? 1 : -1;
            opciones[(i + paso + opciones.length) % opciones.length].focus();
        }
    });

})();
