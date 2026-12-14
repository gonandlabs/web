/* =========================================================
   GTL — Portada (index.html)

   Ventana «Últimos proyectos» (a la derecha): los primeros de la carpeta
   «Mis proyectos» del escritorio (escritorio.html), en el orden que elijas
   en la zona de desarrollador. De cada uno saca de su página el título, el
   estado de la ficha técnica y la foto: su primera foto, la miniatura
   genérica que elegiste, la de su vídeo de YouTube o, si no, una carpeta.
   ========================================================= */

(function () {
    const CUANTOS = 8;
    const lista = document.getElementById("ultimosProyectos");
    const cuenta = document.getElementById("lateralCuenta");
    const TEMAS = window.GTL_TEMAS || {};          // de blog.js

    const aviso = (texto) => {
        lista.replaceChildren(Object.assign(document.createElement("li"), { className: "lateral-aviso", textContent: texto }));
    };

    function elemento(href, nombre) {
        const li = document.createElement("li");
        li.innerHTML = `<a><img class="lateral-foto icono" src="assets/img/icons/carpeta.ico" alt="">
            <span class="lateral-texto"><b></b><small>&nbsp;</small></span></a>`;
        li.querySelector("a").href = href;
        li.querySelector("b").textContent = nombre;
        return li;
    }

    async function rellenar(li, href) {
        try {
            const html = await (await fetch(href)).text();
            const doc = new DOMParser().parseFromString(html, "text/html");
            const art = doc.querySelector(".articulo") || doc.body;
            const h1 = art.querySelector("h1");
            if (h1) li.querySelector("b").textContent = h1.textContent.trim();

            const ficha = doc.querySelector(".ficha-window");
            li.querySelector("small").textContent = ficha?.dataset.estado?.trim() || "Proyecto";

            const img = li.querySelector("img");
            const foto = [...art.querySelectorAll("img[src]")].find((x) => /\/img\/proyectos\//.test(x.getAttribute("src")));
            const tema = ficha?.dataset.miniatura;
            const video = html.match(/youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=)([\w-]{11})/);
            if (foto) {
                img.src = new URL(foto.getAttribute("src"), new URL(href, location.href)).href;
                img.classList.remove("icono");
            } else if (TEMAS[tema]) {
                img.src = `assets/img/${TEMAS[tema][2] || "skills"}/${tema}.svg`;
                img.style.background = TEMAS[tema][1];
            } else if (video) {
                img.src = `https://i.ytimg.com/vi/${video[1]}/mqdefault.jpg`;
                img.classList.remove("icono");
            }
        } catch { /* se queda con la carpeta */ }
    }

    fetch("escritorio.html", { cache: "no-cache" })
        .then((r) => r.text())
        .then((html) => {
            const doc = new DOMParser().parseFromString(html, "text/html");
            const todos = [...doc.querySelectorAll("#projectsWindow .file-icon[data-href]")];
            if (!todos.length) throw new Error("sin proyectos");
            const elegidos = todos.slice(0, CUANTOS).map((p) => {
                const li = elemento(p.dataset.href, (p.querySelector("span") || p).textContent.trim());
                rellenar(li, p.dataset.href);
                return li;
            });
            lista.replaceChildren(...elegidos);
            cuenta.textContent = `${elegidos.length} de ${todos.length} objetos`;
        })
        .catch(() => aviso("No se han podido cargar los proyectos."));
})();
