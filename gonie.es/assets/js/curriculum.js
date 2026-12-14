/* =========================================================
   GTL — Página del curriculum (curriculum.html)

   Copia el curriculum, los idiomas y el contacto de las ventanas
   de escritorio.html (#cvWindow, #langWindow, #contactWindow).
   Así el curriculum se cambia en un solo sitio y esta página,
   la ventana del escritorio y el PDF salen siempre iguales.
   ========================================================= */

(function () {
    "use strict";

    const destinoCv = document.getElementById("cvWindow");
    const destinoIdiomas = document.getElementById("langWindow");
    const destinoContacto = document.getElementById("contactWindow");
    const estado = document.getElementById("cvEstado");

    fetch("escritorio.html", { cache: "no-cache" })
        .then((r) => {
            if (!r.ok) throw new Error(r.status);
            return r.text();
        })
        .then((html) => {
            const doc = new DOMParser().parseFromString(html, "text/html");

            const cv = doc.querySelector("#cvWindow .cv");
            if (!cv) throw new Error("sin curriculum");
            destinoCv.replaceChildren(document.importNode(cv, true));

            const idiomas = doc.querySelector("#langWindow .skills");
            if (idiomas) {
                destinoIdiomas.append(document.importNode(idiomas, true));
                destinoIdiomas.hidden = false;
            }

            const contacto = doc.querySelector("#contactWindow .contact-list");
            if (contacto) destinoContacto.append(document.importNode(contacto, true));

            // Los enlaces de fuera (institutos, empresas…) se abren aparte
            destinoCv.querySelectorAll('a[href^="http"]').forEach((a) => {
                a.target = "_blank";
                a.rel = "noopener";
            });
        })
        .catch(() => {
            destinoCv.replaceChildren(Object.assign(document.createElement("p"), {
                className: "documento-cargando",
                textContent: "No se ha podido abrir Curriculum.doc. Prueba a recargar la página.",
            }));
            estado.textContent = "Error al abrir el documento";
        });
})();
