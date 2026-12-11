/* =========================================================
   GTL — Extras del escritorio
   · Menú de clic derecho en el fondo: actualizar, fondo de
     escritorio (se recuerda en localStorage) y salvapantallas.
   · Salvapantallas de estrellas tras un rato sin actividad
     (solo con ratón y sin "reducir movimiento").
   ========================================================= */

(() => {
    const escritorio = document.querySelector(".desktop");

    /* ---------- Fondos de escritorio ---------- */

    const FONDOS = [
        ["campo", "Campo"],
        ["teal",  "Verde azulado"],
        ["azul",  "Azul GTL"],
        ["plano", "Plano técnico"],
    ];
    const CLASES_FONDO = FONDOS.map(([id]) => "fondo-" + id);

    function leerFondo() {
        try { return localStorage.getItem("gtl-fondo") || "campo"; } catch (e) { return "campo"; }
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
        separador();
        opcion("Salvapantallas", () => setTimeout(empezarSalvapantallas, 150));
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


    /* ---------- Salvapantallas ---------- */

    const ESPERA_MS = 90 * 1000;
    const conRaton = matchMedia("(hover: hover) and (pointer: fine)").matches;
    const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lienzo = null;
    let temporizador = null;

    function reiniciarEspera() {
        clearTimeout(temporizador);
        if (conRaton && !sinMovimiento) temporizador = setTimeout(intentarSalvapantallas, ESPERA_MS);
    }

    function intentarSalvapantallas() {
        // No interrumpe el arranque, el apagado ni una pestaña oculta
        if (document.hidden || document.querySelector(".arranque.apagado, .con-arranque")) {
            reiniciarEspera();
            return;
        }
        empezarSalvapantallas();
    }

    function empezarSalvapantallas() {
        if (lienzo) return;
        clearTimeout(temporizador);
        lienzo = document.createElement("canvas");
        lienzo.className = "salvapantallas";
        lienzo.setAttribute("aria-hidden", "true");
        document.body.append(lienzo);
        const c = lienzo.getContext("2d");

        let ancho, alto;
        function medir() {
            ancho = lienzo.width = innerWidth;
            alto = lienzo.height = innerHeight;
        }
        medir();
        window.addEventListener("resize", medir);

        // Estrellas en 3D que vienen hacia la pantalla
        const estrellas = Array.from({ length: 260 }, () => nueva(true));
        function nueva(alAzar) {
            return { x: (Math.random() - .5) * 2, y: (Math.random() - .5) * 2, z: alAzar ? Math.random() : 1 };
        }

        // Rótulo "GTL" que rebota por la pantalla y cambia de color en cada choque
        const COLORES = ["#FFE000", "#55FFFF", "#FF55FF", "#55FF55", "#FFFFFF", "#FF8040"];
        const rotulo = { x: 80, y: 80, vx: 1.6, vy: 1.2, color: 0 };

        let anterior = performance.now();
        function dibujar(ahora) {
            if (!lienzo) return;
            const dt = Math.min(50, ahora - anterior) / 16.7;
            anterior = ahora;

            c.fillStyle = "#000";
            c.fillRect(0, 0, ancho, alto);
            const cx = ancho / 2, cy = alto / 2, escala = Math.max(ancho, alto) / 2;

            estrellas.forEach((s, i) => {
                s.z -= .006 * dt;
                if (s.z <= .02) { estrellas[i] = nueva(false); return; }
                const px = cx + (s.x / s.z) * escala * .5;
                const py = cy + (s.y / s.z) * escala * .5;
                if (px < 0 || px > ancho || py < 0 || py > alto) { estrellas[i] = nueva(false); return; }
                const tam = Math.max(1, (1 - s.z) * 3);
                const brillo = Math.round(120 + (1 - s.z) * 135);
                c.fillStyle = `rgb(${brillo},${brillo},${brillo})`;
                c.fillRect(px, py, tam, tam);
            });

            c.font = "bold 64px 'MS Sans Serif', Tahoma, Arial, sans-serif";
            const anchoTexto = c.measureText("GTL").width;
            rotulo.x += rotulo.vx * dt;
            rotulo.y += rotulo.vy * dt;
            let choque = false;
            if (rotulo.x < 0 || rotulo.x + anchoTexto > ancho) { rotulo.vx *= -1; rotulo.x = Math.max(0, Math.min(rotulo.x, ancho - anchoTexto)); choque = true; }
            if (rotulo.y < 56 || rotulo.y > alto - 8) { rotulo.vy *= -1; rotulo.y = Math.max(56, Math.min(rotulo.y, alto - 8)); choque = true; }
            if (choque) rotulo.color = (rotulo.color + 1) % COLORES.length;
            c.fillStyle = COLORES[rotulo.color];
            c.fillText("GTL", rotulo.x, rotulo.y);

            requestAnimationFrame(dibujar);
        }
        requestAnimationFrame(dibujar);

        // Se quita al mover el ratón (un poco), pulsar o tocar una tecla
        let origen = null;
        function alMover(e) {
            if (!origen) { origen = [e.clientX, e.clientY]; return; }
            if (Math.hypot(e.clientX - origen[0], e.clientY - origen[1]) > 12) terminar();
        }
        function terminar(e) {
            if (e && e.type !== "mousemove") e.preventDefault?.();
            window.removeEventListener("resize", medir);
            document.removeEventListener("mousemove", alMover, true);
            document.removeEventListener("pointerdown", terminar, true);
            document.removeEventListener("keydown", terminar, true);
            document.removeEventListener("wheel", terminar, true);
            lienzo.remove();
            lienzo = null;
            reiniciarEspera();
        }
        document.addEventListener("mousemove", alMover, true);
        document.addEventListener("pointerdown", terminar, true);
        document.addEventListener("keydown", terminar, true);
        document.addEventListener("wheel", terminar, true);
    }

    ["mousemove", "pointerdown", "keydown", "wheel", "scroll"].forEach((tipo) =>
        document.addEventListener(tipo, () => { if (!lienzo) reiniciarEspera(); }, { passive: true, capture: true }));
    reiniciarEspera();
})();
