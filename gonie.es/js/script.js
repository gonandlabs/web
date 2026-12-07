
/* ELEMENTOS PRINCIPALES */

const ventana = document.querySelector(".window");

const barraTitulo = ventana.querySelector(".title-bar");

const escritorio = document.querySelector(".desktop");

const minimizarBtn = document.getElementById("minimizeBtn");
const maximizarBtn = document.getElementById("maximizeBtn");
const cerrarBtn = document.getElementById("closeBtn");

const taskWindow = document.getElementById("taskWindow");


/* BOTON INTERACTIVO */



/* MINIMIZAR */

minimizarBtn.addEventListener("click", function() {

    ventana.hidden = true;

    taskWindow.hidden = false;

});


/* MAXIMIZAR Y RESTAURAR */

maximizarBtn.addEventListener("click", function() {

    ventana.classList.toggle("maximized");

    if (ventana.classList.contains("maximized")) {
        maximizarBtn.textContent = "❐";
        maximizarBtn.title = "Restaurar";
    } else {
        maximizarBtn.textContent = "□";
        maximizarBtn.title = "Maximizar";
    }

});


/* CERRAR */

cerrarBtn.addEventListener("click", function() {

    ventana.hidden = true;

    taskWindow.hidden = true;

});


/* RECUPERAR DESDE LA BARRA DE TAREAS */

taskWindow.addEventListener("click", function() {

    ventana.hidden = false;

    taskWindow.hidden = true;

});


/* ARRASTRAR LA VENTANA */

let moviendo = false;

let diferenciaX = 0;
let diferenciaY = 0;


barraTitulo.addEventListener("pointerdown", function(e) {

    if (e.target.closest("button")) return;

    if (ventana.classList.contains("maximized")) return;

    moviendo = true;

    const rect = ventana.getBoundingClientRect();

    diferenciaX = e.clientX - rect.left;
    diferenciaY = e.clientY - rect.top;

    barraTitulo.setPointerCapture(e.pointerId);

});


barraTitulo.addEventListener("pointermove", function(e) {

    if (!moviendo) return;

    const rect = escritorio.getBoundingClientRect();

    ventana.style.left =
        (e.clientX - rect.left - diferenciaX) + "px";

    ventana.style.top =
        (e.clientY - rect.top - diferenciaY) + "px";

});


barraTitulo.addEventListener("pointerup", function() {

    moviendo = false;

});

barraTitulo.addEventListener("pointercancel", function() {

    moviendo = false;

});
