/* =========================================================
   GTL — Lógica del escritorio Windows 95
   Gestiona cualquier número de ventanas (.window con id):
   abrir, cerrar, minimizar, maximizar, arrastrar, traer al
   frente y su botón en la barra de tareas.
   ========================================================= */

const escritorio   = document.querySelector(".desktop");
const barraVentanas = document.querySelector(".taskbar-windows");
const reloj        = document.getElementById("clock");

const ventanas = [...document.querySelectorAll(".window")];
let zSiguiente = 10;


/* ---------- Estado de las ventanas ---------- */

// Botón de la barra de tareas de cada ventana (solo existe mientras está abierta)
const botonesTarea = new Map();

function estaAbierta(ventana) {
    return botonesTarea.has(ventana);
}

function enfocar(ventana) {
    ventanas.forEach((v) => v.classList.toggle("active", v === ventana));
    botonesTarea.forEach((btn, v) => btn.classList.toggle("active", v === ventana));
    if (ventana) ventana.style.zIndex = ++zSiguiente;
}

// Activa la ventana visible más alta (tras minimizar o cerrar otra)
function enfocarSiguiente() {
    const visibles = ventanas
        .filter((v) => !v.hidden)
        .sort((a, b) => (b.style.zIndex || 0) - (a.style.zIndex || 0));
    enfocar(visibles[0] || null);
}

function abrir(ventana) {
    if (!estaAbierta(ventana)) {
        const btn = document.createElement("button");
        btn.className = "task-window";

        const icono = document.createElement("img");
        icono.src = ventana.dataset.icon;
        icono.alt = "";
        btn.append(icono, ventana.dataset.taskLabel);

        btn.addEventListener("click", () => {
            if (ventana.hidden) {
                ventana.hidden = false;
                enfocar(ventana);
            } else if (ventana.classList.contains("active")) {
                minimizar(ventana);
            } else {
                enfocar(ventana);
            }
        });

        barraVentanas.append(btn);
        botonesTarea.set(ventana, btn);
    }

    ventana.hidden = false;
    enfocar(ventana);
}

function cerrar(ventana) {
    ventana.hidden = true;
    botonesTarea.get(ventana)?.remove();
    botonesTarea.delete(ventana);
    enfocarSiguiente();
}

function minimizar(ventana) {
    ventana.hidden = true;
    enfocarSiguiente();
}

function alternarMaximizar(ventana) {
    const maximizada = ventana.classList.toggle("maximized");
    const btn = ventana.querySelector(".btn-max");
    btn.textContent = maximizada ? "❐" : "□";
    btn.title = maximizada ? "Restaurar" : "Maximizar";
}


/* ---------- Eventos de cada ventana ---------- */

ventanas.forEach((ventana) => {
    ventana.querySelector(".btn-min").addEventListener("click", () => minimizar(ventana));
    ventana.querySelector(".btn-max").addEventListener("click", () => alternarMaximizar(ventana));
    ventana.querySelector(".btn-close").addEventListener("click", () => cerrar(ventana));

    // Clic en cualquier parte de la ventana: traerla al frente
    ventana.addEventListener("pointerdown", () => enfocar(ventana));

    // Doble clic en la barra de título: maximizar / restaurar
    const barraTitulo = ventana.querySelector(".title-bar");
    barraTitulo.addEventListener("dblclick", (e) => {
        if (!e.target.closest("button")) alternarMaximizar(ventana);
    });

    hacerArrastrable(ventana, barraTitulo);
});


/* ---------- Arrastrar ---------- */

function hacerArrastrable(ventana, barraTitulo) {
    let moviendo = false;
    let difX = 0;
    let difY = 0;

    barraTitulo.addEventListener("pointerdown", (e) => {
        if (e.target.closest("button")) return;
        if (ventana.classList.contains("maximized")) return;

        moviendo = true;
        const rect = ventana.getBoundingClientRect();
        difX = e.clientX - rect.left;
        difY = e.clientY - rect.top;
        barraTitulo.setPointerCapture(e.pointerId);
    });

    barraTitulo.addEventListener("pointermove", (e) => {
        if (!moviendo) return;

        // Limita el movimiento para que la barra de título no salga de la pantalla
        const rect = escritorio.getBoundingClientRect();
        const x = Math.min(Math.max(e.clientX - rect.left - difX, 60 - ventana.offsetWidth), rect.width - 60);
        const y = Math.min(Math.max(e.clientY - rect.top - difY, 0), rect.height - 60);

        ventana.style.left = x + "px";
        ventana.style.top  = y + "px";
    });

    const soltar = () => { moviendo = false; };
    barraTitulo.addEventListener("pointerup", soltar);
    barraTitulo.addEventListener("pointercancel", soltar);
}


/* ---------- Iconos del escritorio ---------- */

// Doble clic (o un toque en pantallas táctiles, o Enter) abre la ventana
document.querySelectorAll(".desktop-icon").forEach((icono) => {
    const abrirDesdeIcono = () => {
        const ventana = document.getElementById(icono.dataset.window);
        if (ventana) abrir(ventana);
    };

    icono.addEventListener("dblclick", abrirDesdeIcono);
    icono.addEventListener("pointerup", (e) => {
        if (e.pointerType === "touch") abrirDesdeIcono();
    });
    icono.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            abrirDesdeIcono();
        }
    });
});


/* ---------- Ventana de proyectos ---------- */

const ventanaProyectos = document.getElementById("projectsWindow");
const estadoProyectos  = ventanaProyectos.querySelector(".status-bar");
const proyectos        = ventanaProyectos.querySelectorAll(".file-icon");
const textoEstado      = `${proyectos.length} objeto(s)`;

estadoProyectos.textContent = textoEstado;

proyectos.forEach((proyecto) => {
    const nombre = proyecto.textContent.trim();
    proyecto.addEventListener("focus", () => {
        estadoProyectos.textContent = `${nombre} — documentación próximamente`;
    });
    proyecto.addEventListener("blur", () => {
        estadoProyectos.textContent = textoEstado;
    });
});


/* ---------- Reloj de la barra de tareas ---------- */

function actualizarReloj() {
    reloj.textContent = new Date().toLocaleTimeString("es-ES", {
        hour: "2-digit",
        minute: "2-digit",
    });
}

actualizarReloj();
setInterval(actualizarReloj, 1000);


/* ---------- Al cargar ---------- */

// En pantallas grandes se abren las dos ventanas; en móvil solo la de bienvenida
if (window.matchMedia("(min-width: 601px)").matches) {
    abrir(ventanaProyectos);
} else {
    ventanaProyectos.hidden = true;
}
abrir(document.getElementById("mainWindow"));
