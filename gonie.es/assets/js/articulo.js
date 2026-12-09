/* =========================================================
   GTL — Páginas de artículo de proyecto (proyectos/*.html)
   Solo necesitan el reloj de la barra de tareas.
   ========================================================= */

const reloj = document.getElementById("clock");

function actualizarReloj() {
    reloj.textContent = new Date().toLocaleTimeString("es-ES", {
        hour: "2-digit",
        minute: "2-digit",
    });
}

actualizarReloj();
setInterval(actualizarReloj, 1000);
