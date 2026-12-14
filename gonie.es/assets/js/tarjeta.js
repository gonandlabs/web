/* =========================================================
   GTL — Tarjeta de presentación descargable (PNG)
   ---------------------------------------------------------
   Dibuja en un canvas una tarjeta de 85 × 55 mm (a 12 px/mm,
   unos 300 ppp: vale para imprimir) con aspecto de ventana de
   Windows 95 y la descarga como imagen. Los datos salen de la
   ventana Contacto y del Curriculum, así que si cambian en
   escritorio.html la tarjeta cambia sola.
   ========================================================= */

(function () {
    "use strict";

    const boton = document.querySelector("[data-descargar-tarjeta]");
    if (!boton) return;

    const ESCALA = 12;                 // px por mm
    const ANCHO = 85 * ESCALA;         // 1020
    const ALTO = 55 * ESCALA;          // 660
    const FUENTE = '"MS Sans Serif", "Microsoft Sans Serif", Tahoma, "Segoe UI", Arial, sans-serif';

    const AZUL = "#000080", AZUL_CLARO = "#1084D0", VERDE = "#008080";
    const GRIS = "#C0C0C0", LUZ = "#FFFFFF", LUZ2 = "#DFDFDF", SOMBRA = "#808080", NEGRO = "#000000";

    function cargar(src) {
        return new Promise((ok) => {
            const img = new Image();
            img.onload = () => ok(img);
            img.onerror = () => ok(null);   // sin icono, la tarjeta sale igual
            img.src = src;
        });
    }

    // Borde 3D de Win95: hundido = sombra arriba-izquierda, luz abajo-derecha
    function bisel(c, x, y, w, h, hundido) {
        const [a, b, a2, b2] = hundido ? [SOMBRA, LUZ, NEGRO, LUZ2] : [LUZ, NEGRO, LUZ2, SOMBRA];
        const g = 3;
        c.fillStyle = a;  c.fillRect(x, y, w, g); c.fillRect(x, y, g, h);
        c.fillStyle = b;  c.fillRect(x, y + h - g, w, g); c.fillRect(x + w - g, y, g, h);
        c.fillStyle = a2; c.fillRect(x + g, y + g, w - 2 * g, g); c.fillRect(x + g, y + g, g, h - 2 * g);
        c.fillStyle = b2; c.fillRect(x + g, y + h - 2 * g, w - 2 * g, g); c.fillRect(x + w - 2 * g, y + g, g, h - 2 * g);
    }

    function botonTitulo(c, x, y, s, texto) {
        c.fillStyle = GRIS;
        c.fillRect(x, y, s, s);
        bisel(c, x, y, s, s, false);
        c.fillStyle = NEGRO;
        c.font = `bold ${s * 0.6}px ${FUENTE}`;
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(texto, x + s / 2, y + s / 2 + 1);
        c.textAlign = "left";
    }

    function leerDatos() {
        const texto = (el) => (el ? el.textContent.replace(/\s+/g, " ").trim() : "");
        const cv = document.getElementById("cvWindow");
        const datos = {
            nombre: texto(cv && cv.querySelector("h1")) || "Gonzalo Andrés Gómez",
            lema: texto(cv && cv.querySelector(".cv-subtitle")),
            contactos: [],
        };
        document.querySelectorAll("#contactWindow .contact-list li").forEach((li) => {
            const icono = li.querySelector("b img");
            const valor = li.querySelector(".contacto-valor");
            if (!valor) return;
            datos.contactos.push({ icono: icono ? icono.getAttribute("src") : "", valor: texto(valor) });
        });
        datos.contactos.push({ icono: "assets/img/icons/globo.ico", valor: "gonlabs.es" });
        return datos;
    }

    async function dibujar() {
        const d = leerDatos();
        const lienzo = document.createElement("canvas");
        lienzo.width = ANCHO;
        lienzo.height = ALTO;
        const c = lienzo.getContext("2d");
        c.imageSmoothingEnabled = false;   // iconos pixel art nítidos

        const [logo, ...iconos] = await Promise.all([
            cargar("favicon.svg"),
            ...d.contactos.map((k) => cargar(k.icono)),
        ]);

        // Escritorio verde azulado alrededor de la ventana
        c.fillStyle = VERDE;
        c.fillRect(0, 0, ANCHO, ALTO);

        // Ventana
        const m = 30;
        const vx = m, vy = m, vw = ANCHO - 2 * m, vh = ALTO - 2 * m;
        c.fillStyle = GRIS;
        c.fillRect(vx, vy, vw, vh);
        bisel(c, vx, vy, vw, vh, false);

        // Barra de título
        const tx = vx + 9, ty = vy + 9, tw = vw - 18, th = 48;
        const grad = c.createLinearGradient(tx, 0, tx + tw, 0);
        grad.addColorStop(0, AZUL);
        grad.addColorStop(1, AZUL_CLARO);
        c.fillStyle = grad;
        c.fillRect(tx, ty, tw, th);
        if (logo) c.drawImage(logo, tx + 8, ty + 6, 36, 36);
        c.fillStyle = LUZ;
        c.font = `bold 26px ${FUENTE}`;
        c.textBaseline = "middle";
        c.fillText("Tarjeta de presentación", tx + 54, ty + th / 2 + 1);
        const s = 34;
        botonTitulo(c, tx + tw - s - 6, ty + 7, s, "×");
        botonTitulo(c, tx + tw - 2 * s - 12, ty + 7, s, "□");
        botonTitulo(c, tx + tw - 3 * s - 14, ty + 7, s, "_");

        // Barra de estado (abajo)
        const eh = 40, ey = vy + vh - 9 - eh;
        c.fillStyle = GRIS;
        c.fillRect(tx, ey, tw, eh);
        bisel(c, tx, ey, tw * 0.66 - 4, eh, true);
        bisel(c, tx + tw * 0.66, ey, tw * 0.34, eh, true);
        c.fillStyle = NEGRO;
        c.font = `20px ${FUENTE}`;
        c.fillText("GTL — Gon Technical Laboratories", tx + 14, ey + eh / 2 + 1);
        c.fillText("gonlabs.es", tx + tw * 0.66 + 14, ey + eh / 2 + 1);

        // Panel blanco hundido
        const px = tx, py = ty + th + 10, pw = tw, ph = ey - 8 - py;
        c.fillStyle = LUZ;
        c.fillRect(px, py, pw, ph);
        bisel(c, px, py, pw, ph, true);

        // Nombre y lema
        const izq = px + 36;
        c.textBaseline = "alphabetic";
        c.fillStyle = AZUL;
        c.font = `bold 58px ${FUENTE}`;
        c.fillText(d.nombre, izq, py + 82);
        c.fillStyle = "#404040";
        c.font = `24px ${FUENTE}`;
        if (d.lema) c.fillText(d.lema, izq, py + 120);

        // Separador grabado (estilo Win95)
        c.fillStyle = SOMBRA;
        c.fillRect(izq, py + 140, pw - 72, 2);
        c.fillStyle = LUZ2;
        c.fillRect(izq, py + 142, pw - 72, 2);

        // Contactos, con su icono
        c.textBaseline = "middle";
        c.fillStyle = NEGRO;
        c.font = `28px ${FUENTE}`;
        const alto = Math.min(58, (ph - 180) / Math.max(1, d.contactos.length));
        d.contactos.forEach((k, i) => {
            const y = py + 172 + i * alto + alto / 2;
            if (iconos[i]) c.drawImage(iconos[i], izq, y - 16, 32, 32);
            c.fillText(k.valor, izq + 48, y + 1);
        });

        // Logo de GTL en grande, a la derecha de los contactos
        if (logo) {
            const lado = 176;
            c.drawImage(logo, px + pw - lado - 48, py + 172 + (Math.min(58 * d.contactos.length, ph - 180) - lado) / 2, lado, lado);
        }

        return lienzo;
    }

    boton.addEventListener("click", async (e) => {
        e.preventDefault();
        boton.disabled = true;
        try {
            const lienzo = await dibujar();
            const blob = await new Promise((ok) => lienzo.toBlob(ok, "image/png"));
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "Tarjeta-Gonzalo-Andres-Gomez.png";
            document.body.append(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 2000);
        } finally {
            boton.disabled = false;
        }
    });

    // Para revisar el diseño desde la consola: GTL_tarjeta().then(c => document.body.append(c))
    window.GTL_tarjeta = dibujar;
})();

/* Misceláneo › Tarjeta-Gonzalo-Andres-Gomez.png: se dibuja al cargar y el icono
   (data-tarjeta) la abre en el visor de imágenes como cualquier otra imagen */
(function () {
    "use strict";
    const iconos = document.querySelectorAll(".file-icon[data-tarjeta]");
    if (!iconos.length || !window.GTL_tarjeta) return;
    window.GTL_tarjeta()
        .then((lienzo) => new Promise((ok) => lienzo.toBlob(ok, "image/png")))
        .then((blob) => {
            const url = URL.createObjectURL(blob);
            iconos.forEach((icono) => { icono.dataset.imagen = url; });
        });
})();
