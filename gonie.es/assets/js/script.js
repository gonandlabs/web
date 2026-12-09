/* =========================================================
   GTL — Lógica del escritorio Windows 95
   ========================================================= */

/* ---------- Elementos ---------- */

const escritorio   = document.querySelector(".desktop");
const ventana      = document.getElementById("mainWindow");
const barraTitulo  = ventana.querySelector(".title-bar");

const minimizarBtn = document.getElementById("minimizeBtn");
const maximizarBtn = document.getElementById("maximizeBtn");
const cerrarBtn    = document.getElementById("closeBtn");

const taskWindow   = document.getElementById("taskWindow");
const reloj        = document.getElementById("clock");


/* ---------- Botones de la ventana ---------- */

// Minimizar: oculta la ventana y muestra su botón en la barra de tareas
minimizarBtn.addEventListener("click", () => {
    ventana.hidden = true;
    taskWindow.hidden = false;
});

// Maximizar / restaurar
maximizarBtn.addEventListener("click", () => {
    const maximizada = ventana.classList.toggle("maximized");
    maximizarBtn.textContent = maximizada ? "❐" : "□";
    maximizarBtn.title = maximizada ? "Restaurar" : "Maximizar";
});

// Cerrar: oculta la ventana y su botón de la barra de tareas
cerrarBtn.addEventListener("click", () => {
    ventana.hidden = true;
    taskWindow.hidden = true;
});

// Recuperar la ventana desde la barra de tareas
taskWindow.addEventListener("click", () => {
    ventana.hidden = false;
    taskWindow.hidden = true;
});


/* ---------- Arrastrar la ventana ---------- */

let moviendo = false;
let diferenciaX = 0;
let diferenciaY = 0;

barraTitulo.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    if (ventana.classList.contains("maximized")) return;

    moviendo = true;

    const rect = ventana.getBoundingClientRect();
    diferenciaX = e.clientX - rect.left;
    diferenciaY = e.clientY - rect.top;

    barraTitulo.setPointerCapture(e.pointerId);
});

barraTitulo.addEventListener("pointermove", (e) => {
    if (!moviendo) return;

    // Limita el movimiento para que la barra de título no salga de la pantalla
    const rect = escritorio.getBoundingClientRect();
    const maxX = rect.width - 60;
    const maxY = rect.height - 60;
    const x = Math.min(Math.max(e.clientX - rect.left - diferenciaX, 60 - ventana.offsetWidth), maxX);
    const y = Math.min(Math.max(e.clientY - rect.top  - diferenciaY, 0), maxY);

    ventana.style.left = x + "px";
    ventana.style.top  = y + "px";
});

const soltar = () => { moviendo = false; };
barraTitulo.addEventListener("pointerup", soltar);
barraTitulo.addEventListener("pointercancel", soltar);


/* ---------- Reloj de la barra de tareas ---------- */

function actualizarReloj() {
    const ahora = new Date();
    reloj.textContent = ahora.toLocaleTimeString("es-ES", {
        hour: "2-digit",
        minute: "2-digit",
    });
}

actualizarReloj();
setInterval(actualizarReloj, 1000);
