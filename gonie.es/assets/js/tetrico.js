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
        document.body.classList.remove("tetrico");
        document.querySelector(".tetrico-velo")?.remove();
        enMarcha = false;
    }

    // Filtro SVG que pixela lo que lo use (filter: url(#gtl-pixelado) en style.css): toma un
    // punto de cada cuadro de 5×5 y lo agranda hasta llenarlo
    function ponerPixelado() {
        if (document.getElementById("gtl-pixelado")) return;
        document.body.insertAdjacentHTML("beforeend",
            '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="gtl-pixelado" x="0" y="0" width="100%" height="100%">' +
            '<feFlood x="2" y="2" width="1" height="1"/><feComposite width="5" height="5"/><feTile result="t"/>' +
            '<feComposite in="SourceGraphic" in2="t" operator="in"/><feMorphology operator="dilate" radius="2.5"/></filter></svg>');
    }

    // Fecha de la cinta, como las de las cámaras de vídeo de antes
    function rotuloFecha() {
        const d = new Date();
        const dos = (n) => String(n).padStart(2, "0");
        return `${dos(d.getHours() % 12 || 12)}:${dos(d.getMinutes())} ${d.getHours() < 12 ? "AM" : "PM"}<br>` +
               `${["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"][d.getMonth()]}. ${dos(d.getDate())} 1987`;
    }

    window.transicionTetrica = async function (destino) {
        if (enMarcha) return;
        enMarcha = true;
        ponerPixelado();
        const velo = Object.assign(document.createElement("div"), { className: "tetrico-velo" });
        velo.innerHTML = `<span class="tetrico-rotulo arriba">▶ PLAY</span><span class="tetrico-rotulo abajo">${rotuloFecha()}</span>`;
        document.body.append(velo);
        document.body.classList.add("tetrico");

        // Saca el Curriculum (la foto de la sudadera solo cambia si ya estaba abierta)
        const cv = document.getElementById("cvWindow");
        if (cv) abrir(cv);

        // Un instante… y cambian
        await espera(200);
        document.body.classList.add("tetrico-cambio");
        const fotos = [...document.querySelectorAll(`img[src*="${FOTO}"]`)];
        fotos.forEach((img) => {
            cambiar(img, "src", SILUETA + "?t=" + Date.now());   // cada vez desde el principio
            cambiar(img, "alt", "Ya no soy yo");
        });
        // Las lágrimas empiezan cuando la imagen ya está cargada: se espera a eso (como mucho 400 ms)
        await Promise.race([Promise.all(fotos.map((img) => img.decode().catch(() => {}))), espera(400)]);
        const visor = document.querySelector("#visorWindow .visor-titulo");
        if (visor && visor.textContent.includes(FOTO)) {
            cambiados.push([visor, "data-texto", visor.textContent]);
            visor.textContent = "yo_ya_no_soy_yo.jpg - Visor de imágenes";
        }
        await espera(120);
        document.body.classList.remove("tetrico-cambio");

        // Lo justo para ver bajar las lágrimas, y corte seco a la aplicación (sin fundido)
        await espera(1100);
        location.href = destino;
    };

    // Si vuelve con «Atrás», el navegador puede enseñar la página tal como la dejó
    window.addEventListener("pageshow", () => {
        const visor = cambiados.find(([el, a]) => a === "data-texto");
        if (visor) { visor[0].textContent = visor[2]; cambiados.splice(cambiados.indexOf(visor), 1); }
        if (enMarcha) volverANormal();
    });
    /* Cinco clics en una foto de la sudadera (Curriculum o visor): esa foto, y solo esa, se vuelve la
       silueta que llora, pixelada y temblando, durante un par de segundos, y vuelve a ser la foto */
    document.addEventListener("click", async (e) => {
        const img = e.target.closest(`img.cv-foto, img.photo`);
        if (!img || enMarcha || img.dataset.llorando || !(img.getAttribute("src") || "").includes(FOTO)) return;
        // Hacen falta 5 clics; con cada uno se cuenta y, al quinto, llora (y vuelve a contar)
        img.dataset.clics = (Number(img.dataset.clics) || 0) + 1;
        if (img.dataset.clics < 5) return;
        img.dataset.clics = 0;
        img.dataset.llorando = "1";
        ponerPixelado();
        const antes = [img.getAttribute("src"), img.getAttribute("alt")];
        img.classList.add("foto-llorando");
        img.src = SILUETA + "?t=" + Date.now();
        img.alt = "Ya no soy yo";
        await espera(2200);
        img.classList.remove("foto-llorando");
        img.setAttribute("src", antes[0]);
        img.setAttribute("alt", antes[1]);
        delete img.dataset.llorando;
    });
})();

/* «Gon» en el icono de la Papelera: se le va la imagen a menudo (cambia de letras y tiembla) y
   vuelve a ponerse normal como si nada. Al abrir la Papelera glitchea seguido 2–3 segundos */
(function () {
    const gon = document.querySelector(".gon-glitch");
    if (!gon || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const papelera = gon.closest(".window");
    const variantes = ["G0n", "GON", "Gøn", "N0G", "g̷o̷n̷", "G̶o̶n̶", "▒on", "Go▓", "Gon̸", "noG", "G n", "GGGon", "ȜƟИ", "Ǥon"];
    const azar = (l) => l[Math.floor(Math.random() * l.length)];
    let hasta = 0, cambio = null, siguiente = null;

    // Glitchea durante «ms» milisegundos, cambiando de letras cada 60–110 ms
    function glitch(ms) {
        hasta = Math.max(hasta, performance.now() + ms);
        if (cambio) return;
        gon.classList.add("glitcheando");
        const paso = () => {
            if (performance.now() < hasta) {
                gon.textContent = azar(variantes);
                cambio = setTimeout(paso, 60 + Math.random() * 50);
            } else {
                gon.textContent = gon.dataset.texto;
                gon.classList.remove("glitcheando");
                cambio = null;
            }
        };
        paso();
    }

    // Fuera de eso, cada 0,8–2,8 s un glitch corto
    function programar() {
        clearTimeout(siguiente);
        siguiente = setTimeout(() => { glitch(150 + Math.random() * 300); programar(); }, 800 + Math.random() * 2000);
    }
    programar();

    // Al abrir la Papelera (deja de estar oculta), 2–3 segundos seguidos
    const alAbrir = () => { if (papelera && !papelera.hidden) glitch(2000 + Math.random() * 1000); };
    if (papelera) new MutationObserver(alAbrir).observe(papelera, { attributes: true, attributeFilter: ["hidden"] });
    alAbrir();
})();
