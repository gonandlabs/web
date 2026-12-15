/* =========================================================
   GTL — Transición tétrica antes de «Habla con Gon» (escritorio.html)
   El icono lleva data-tetrico: en vez de ir directo a apps/gon.html, el escritorio
   se oscurece, se abre el Curriculum, las fotos de Gonzalo (y la de la sudadera, si está abierta) se
   vuelven una silueta negra que llora un reguero blanco (assets/img/fotos/yo_tetrico.svg) y,
   cuando ya da bastante mal rollo, se va a la aplicación.
   ========================================================= */

(function () {
    const FOTO = "yo_con_mi_sudadera_favorita.jpg";
    const SILUETA = "assets/img/fotos/yo_tetrico.svg";
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    let enMarcha = false;
    const cambiados = [];             // [elemento, atributo, valor de antes] para dejarlo todo como estaba

    function cambiar(el, atributo, valor) {
        cambiados.push([el, atributo, el.getAttribute(atributo)]);
        el.setAttribute(atributo, valor);
    }

    function volverANormal() {
        while (cambiados.length) {
            const [el, atributo, antes] = cambiados.pop();
            if (antes === null) el.removeAttribute(atributo); else el.setAttribute(atributo, antes);
        }
        document.body.classList.remove("tetrico", "tetrico-fin");
        document.querySelector(".tetrico-velo")?.remove();
        enMarcha = false;
    }

    window.transicionTetrica = async function (destino) {
        if (enMarcha) return;
        enMarcha = true;
        const velo = Object.assign(document.createElement("div"), { className: "tetrico-velo" });
        document.body.append(velo);
        document.body.classList.add("tetrico");

        // Saca el Curriculum (la foto de la sudadera solo cambia si ya estaba abierta)
        await espera(150);
        const cv = document.getElementById("cvWindow");
        if (cv) abrir(cv);

        // Un instante… y cambian
        await espera(300);
        document.body.classList.add("tetrico-cambio");
        document.querySelectorAll(`img[src*="${FOTO}"]`).forEach((img) => {
            cambiar(img, "src", SILUETA + "?t=" + Date.now());   // cada vez desde el principio
            cambiar(img, "alt", "Ya no soy yo");
        });
        const visor = document.querySelector("#visorWindow .visor-titulo");
        if (visor && visor.textContent.includes(FOTO)) {
            cambiados.push([visor, "data-texto", visor.textContent]);
            visor.textContent = "yo_ya_no_soy_yo.jpg - Visor de imágenes";
        }
        await espera(150);
        document.body.classList.remove("tetrico-cambio");

        // Lo justo para ver bajar las lágrimas, y fundido a negro
        await espera(1500);
        document.body.classList.add("tetrico-fin");
        await espera(450);
        location.href = destino;
    };

    // Si vuelve con «Atrás», el navegador puede enseñar la página tal como la dejó
    window.addEventListener("pageshow", () => {
        const visor = cambiados.find(([el, a]) => a === "data-texto");
        if (visor) { visor[0].textContent = visor[2]; cambiados.splice(cambiados.indexOf(visor), 1); }
        if (enMarcha) volverANormal();
    });
})();
