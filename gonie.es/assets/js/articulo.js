/* =========================================================
   GTL — Páginas de artículo de proyecto (proyectos/*.html)
   Solo necesitan el reloj de la barra de tareas.
   ========================================================= */

const reloj = document.getElementById("clock");

// Fecha (dd/mm/aaaa) a la izquierda de la hora (hh:mm)
function actualizarReloj() {
    const ahora = new Date();
    const fecha = ahora.toLocaleDateString("es-ES", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
    const hora = ahora.toLocaleTimeString("es-ES", {
        hour: "2-digit",
        minute: "2-digit",
    });
    reloj.textContent = `${fecha}  ${hora}`;
}

actualizarReloj();
setInterval(actualizarReloj, 1000);
