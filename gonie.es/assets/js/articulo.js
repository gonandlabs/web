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


/* ---------- Iconos del escritorio ----------
   Doble clic (o un toque, o Enter) vuelve al escritorio con esa ventana abierta. */

document.querySelectorAll(".desktop-icon[data-href]").forEach((icono) => {
    const ir = () => { window.location.href = icono.dataset.href; };
    icono.addEventListener("dblclick", ir);
    icono.addEventListener("pointerup", (e) => {
        if (e.pointerType === "touch") ir();
    });
    icono.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            ir();
        }
    });
});


/* ---------- Ficha técnica ----------
   Pinta la ventana .ficha-window a partir de sus data-*:
   medidores de 1 a 5 con iconos (los apagados en gris), tiempo,
   estado y las áreas con los iconos de habilidades. Vacío = "por rellenar". */

const AREAS = {
    "diseno-3d": "Diseño 3D",
    "electronica": "Electrónica",
    "programacion": "Programación",
    "fabricacion": "Fabricación",
    "robotica": "Robótica",
    "pcb": "PCBs",
    "laser": "Láser",
    "sensores": "Sensores",
    "cpp": "C++",
    "python": "Python",
    "pid": "Control PID",
};

function elemento(etiqueta, clase, texto) {
    const el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto) el.textContent = texto;
    return el;
}

function porRellenar() {
    return elemento("span", "pendiente", "Por rellenar");
}

function filaFicha(ficha, icono, titulo) {
    const fila = elemento("div", "ficha-fila");
    const cabeza = elemento("div", "ficha-titulo");
    const img = elemento("img");
    img.src = `../assets/img/ficha/${icono}.svg`;
    img.alt = "";
    cabeza.append(img, titulo);
    const valor = elemento("div", "ficha-valor");
    fila.append(cabeza, valor);
    ficha.append(fila);
    return valor;
}

document.querySelectorAll(".ficha-window").forEach((ventana) => {
    const ficha = ventana.querySelector(".ficha");
    const d = ventana.dataset;

    // Valor de 1 a 5. En el coste, si no es un número se muestra como texto ("100€ - 200€").
    [["dificultad", "Dificultad"], ["complejidad", "Complejidad técnica"], ["coste", "Coste"]]
        .forEach(([clave, titulo]) => {
            const valor = filaFicha(ficha, clave, titulo);
            const m = String(d[clave] || "").match(/^\s*([1-5])\s*$/);
            const euros = clave === "coste" && !m ? (d.coste || "").trim() : "";
            if (!m) {
                valor.append(euros ? euros : porRellenar());
                return;
            }
            const n = Number(m[1]);
            const medidor = elemento("span", "ficha-medidor");
            medidor.setAttribute("role", "img");
            medidor.setAttribute("aria-label", `${n} de 5`);
            medidor.title = `${n} de 5`;
            for (let i = 1; i <= 5; i++) {
                const img = elemento("img", i <= n ? "" : "apagado");
                img.src = `../assets/img/ficha/${clave}.svg`;
                img.alt = "";
                medidor.append(img);
            }
            valor.append(medidor, elemento("span", "ficha-nota", `${n}/5`));
        });


    filaFicha(ficha, "tiempo", "Tiempo").append(d.tiempo ? d.tiempo : porRellenar());

    const estado = elemento("div", "ficha-fila ficha-estado");
    estado.append(elemento("div", "ficha-titulo", "Estado"));
    const valorEstado = elemento("div", "ficha-valor");
    if (d.estado) {
        const terminado = /termin|campe/i.test(d.estado);
        valorEstado.append(elemento("span", "ficha-led" + (terminado ? " verde" : " ambar")), d.estado);
    } else {
        valorEstado.append(porRellenar());
    }
    estado.append(valorEstado);
    ficha.append(estado);

    const areas = elemento("div", "ficha-fila");
    areas.append(elemento("div", "ficha-titulo", "Áreas"));
    const lista = elemento("div", "ficha-areas");
    const claves = (d.areas || "").split(/\s+/).filter((a) => AREAS[a]);
    if (!claves.length) lista.append(porRellenar());
    claves.forEach((clave) => {
        const area = elemento("span", "ficha-area");
        const img = elemento("img");
        img.src = `../assets/img/skills/${clave}.svg`;
        img.alt = "";
        area.append(img, elemento("span", "", AREAS[clave]));
        lista.append(area);
    });
    areas.append(lista);
    ficha.append(areas);
});


/* ---------- Ventana «Siguiente artículo» ----------
   Se crea sola a partir del enlace ► de la barra de abajo del artículo.
   Animación de «copiando archivos» de Win95: una hoja vuela de una carpeta
   a otra y la barra de progreso se llena. Va en la columna de la ficha
   (colocarPremio) y se puede cerrar con la ×. */

(() => {
    const enlace = [...document.querySelectorAll(".article-nav a")].find((a) => a.textContent.includes("►"));
    const escritorio = document.querySelector(".article-window")?.parentElement;
    if (!enlace || !escritorio || sessionStorage.getItem("gtl-siguiente-cerrada")) return;

    const titulo = enlace.textContent.replace("►", "").trim();
    const ventana = elemento("aside", "window premio-window siguiente-window");
    ventana.setAttribute("aria-label", "Siguiente artículo");
    ventana.innerHTML = `
        <div class="title-bar">
            <span class="title-bar-text"><img src="../assets/img/icons/carpeta_abierta.ico" alt="">Siguiente artículo</span>
            <div class="window-buttons"><button class="btn-close" type="button" title="Cerrar">×</button></div>
        </div>
        <div class="siguiente">
            <div class="siguiente-animacion" aria-hidden="true">
                <img class="siguiente-carpeta" src="../assets/img/icons/carpeta_abierta.ico" alt="">
                <img class="siguiente-hoja" src="../assets/img/icons/hoja.svg" alt="">
                <img class="siguiente-carpeta" src="../assets/img/icons/carpeta.ico" alt="">
            </div>
            <p class="siguiente-texto">Abriendo <b></b>…</p>
            <div class="progress siguiente-progreso" aria-hidden="true"><div></div></div>
            <div class="siguiente-botones"><a class="boton-95" href=""></a></div>
        </div>`;
    ventana.querySelector(".siguiente-texto b").textContent = titulo;
    const boton = ventana.querySelector(".siguiente-botones a");
    boton.href = enlace.getAttribute("href");
    boton.textContent = "Abrir ►";
    boton.title = titulo;
    ventana.querySelector(".btn-close").addEventListener("click", () => {
        ventana.remove();
        document.querySelector(".premio-hueco")?.remove();
        sessionStorage.setItem("gtl-siguiente-cerrada", "1");
        if (typeof colocarPremio === "function") colocarPremio();
    });
    const ultima = [...escritorio.querySelectorAll(":scope > .ficha-window, :scope > .premio-window")].pop();
    if (ultima) ultima.after(ventana);
    else document.querySelector(".article-window").after(ventana);
})();


/* ---------- Ficha técnica arrastrable ----------
   Con sitio al lado del artículo (ventana con position: absolute) se puede
   mover por la barra de título. La posición se recuerda en la sesión;
   doble clic en la barra la devuelve a su sitio. */

// Las ventanas del premio (si las hay) van apiladas debajo de la ficha,
// cada una debajo de la anterior, mientras no se muevan a mano.
// Las que llevan data-lado="izquierda" van a la izquierda del artículo, más grandes:
// al lado de los iconos del escritorio si caben, si no debajo de ellos; si hay
// varias, cada una debajo de la anterior.
function colocarIzquierda(premio, debajoDe) {
    const articulo = document.querySelector(".article-window");
    if (!articulo) return false;
    const borde = articulo.offsetLeft;
    let iconosDer = 0;
    let iconosAbajo = 0;
    document.querySelectorAll(".desktop-icons").forEach((g) => {
        iconosDer = Math.max(iconosDer, g.offsetLeft + g.offsetWidth);
        iconosAbajo = Math.max(iconosAbajo, g.offsetTop + g.offsetHeight);
    });
    const alLado = borde - 10 - (iconosDer + 10);
    let ancho, x, y;
    if (alLado >= 300) {
        ancho = Math.min(440, alLado - 30);
        // Centrada en el hueco entre los iconos y el artículo
        x = iconosDer + 10 + Math.round((alLado - ancho) / 2);
        y = 16;
    } else if (borde - 20 >= 260) {
        ancho = Math.min(440, borde - 20);
        x = Math.round((borde - ancho) / 2);
        y = iconosAbajo + 14;
    } else {
        return false;
    }
    if (debajoDe) y = debajoDe.offsetTop + debajoDe.offsetHeight + 10;
    premio.style.width = ancho + "px";
    premio.style.left = x + "px";
    premio.style.top = y + "px";
    premio.style.right = "auto";
    return true;
}

// data-lado="derecha": a la derecha de la ficha técnica, si cabe
function colocarDerecha(premio) {
    const ficha = document.querySelector(".ficha-window");
    if (!ficha) return false;
    const x = ficha.offsetLeft + ficha.offsetWidth + 10;
    const sitio = premio.parentElement.clientWidth - x - 10;
    if (sitio < 260) return false;
    premio.style.width = Math.min(440, sitio) + "px";
    premio.style.left = x + "px";
    premio.style.top = ficha.offsetTop + "px";
    premio.style.right = "auto";
    return true;
}

function colocarPremio() {
    let anterior = document.querySelector(".ficha-window");
    let fondo = 0;
    let alguna = null;
    let izquierdaAnterior = null;
    document.querySelectorAll(".premio-window").forEach((premio) => {
        const absoluta = getComputedStyle(premio).position === "absolute";
        alguna = premio;
        if (premio.dataset.lado) {
            if (!premio.dataset.movida) {
                premio.style.width = premio.style.left = premio.style.right = premio.style.top = "";
                const colocada = absoluta && (premio.dataset.lado === "derecha"
                    ? colocarDerecha(premio)
                    : colocarIzquierda(premio, izquierdaAnterior));
                if (colocada) {
                    if (premio.dataset.lado === "izquierda") izquierdaAnterior = premio;
                    fondo = Math.max(fondo, premio.offsetTop + premio.offsetHeight);
                    return;
                }
            } else if (absoluta) {
                fondo = Math.max(fondo, premio.offsetTop + premio.offsetHeight);
                return;
            }
        }
        if (!premio.dataset.movida) {
            premio.style.top = anterior && absoluta
                ? (anterior.offsetTop + anterior.offsetHeight + 10) + "px"
                : "";
        }
        if (absoluta) fondo = Math.max(fondo, premio.offsetTop + premio.offsetHeight);
        anterior = premio;
    });

    // Hueco invisible bajo la ventana más baja: al desplazar el escritorio, la barra
    // de tareas no la tapa (el margen de un elemento absoluto no cuenta para el scroll)
    if (!alguna) return;
    let hueco = document.querySelector(".premio-hueco");
    if (!hueco) {
        hueco = document.createElement("div");
        hueco.className = "premio-hueco";
        hueco.setAttribute("aria-hidden", "true");
        hueco.style.cssText = "position:absolute;left:0;width:1px;pointer-events:none;visibility:hidden";
        alguna.parentElement.append(hueco);
    }
    hueco.style.display = fondo ? "" : "none";
    hueco.style.top = fondo + "px";
    hueco.style.height = "48px";
}
if (window.ResizeObserver && document.querySelector(".premio-window")) {
    const observador = new ResizeObserver(colocarPremio);
    document.querySelectorAll(".ficha-window, .premio-window").forEach((v) => observador.observe(v));
}
window.addEventListener("resize", colocarPremio);
colocarPremio();

document.querySelectorAll(".ficha-window, .premio-window").forEach((ventana, i) => {
    const barra = ventana.querySelector(".title-bar");
    const escritorio = ventana.parentElement;
    const clave = (ventana.classList.contains("premio-window") ? `gtl-premio${i}:` : "gtl-ficha:") + location.pathname;
    const suelta = () => getComputedStyle(ventana).position === "absolute";

    function colocar(x, y) {
        const zona = escritorio.getBoundingClientRect();
        x = Math.min(Math.max(x, 60 - ventana.offsetWidth), zona.width - 60);
        y = Math.min(Math.max(y, 0), zona.height - 60);
        ventana.style.left = x + "px";
        ventana.style.top = y + "px";
        ventana.style.right = "auto";
        ventana.dataset.movida = "1";
        return { x, y };
    }

    function restaurar() {
        try {
            const guardada = JSON.parse(sessionStorage.getItem(clave));
            if (guardada && suelta()) colocar(guardada.x, guardada.y);
        } catch (e) { /* posición guardada no válida: se ignora */ }
    }
    restaurar();

    let moviendo = false;
    let difX = 0;
    let difY = 0;

    barra.addEventListener("pointerdown", (e) => {
        if (!suelta() || e.button !== 0 || e.target.closest("button")) return;
        moviendo = true;
        const rect = ventana.getBoundingClientRect();
        difX = e.clientX - rect.left;
        difY = e.clientY - rect.top;
        ventana.classList.add("arrastrando");
        barra.setPointerCapture(e.pointerId);
        e.preventDefault();
    });

    barra.addEventListener("pointermove", (e) => {
        if (!moviendo) return;
        const zona = escritorio.getBoundingClientRect();
        colocar(e.clientX - zona.left - difX, e.clientY - zona.top - difY);
    });

    const soltar = () => {
        if (!moviendo) return;
        moviendo = false;
        ventana.classList.remove("arrastrando");
        sessionStorage.setItem(clave, JSON.stringify({
            x: parseFloat(ventana.style.left), y: parseFloat(ventana.style.top),
        }));
    };
    barra.addEventListener("pointerup", soltar);
    barra.addEventListener("pointercancel", soltar);

    // Doble clic: vuelve a su sitio junto al artículo
    barra.addEventListener("dblclick", () => {
        sessionStorage.removeItem(clave);
        ventana.style.left = ventana.style.top = ventana.style.right = "";
        delete ventana.dataset.movida;
        colocarPremio();
    });

    // Si la ventana se estrecha y la ficha pasa debajo del artículo, quita la posición manual
    window.matchMedia("(min-width: 1000px)").addEventListener("change", (m) => {
        if (!m.matches) {
            ventana.style.left = ventana.style.top = ventana.style.right = "";
            delete ventana.dataset.movida;
        } else restaurar();
        colocarPremio();
    });
});
