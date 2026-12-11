/* =========================================================
   GTL — Descarga del Curriculum en PDF
   ---------------------------------------------------------
   Monta un PDF A4 limpio (sin librerías) con los datos que
   hay en la web: ventana Curriculum, Idiomas y Contacto.
   Así, al cambiar el Curriculum en index.html, el PDF cambia
   solo. Formación y experiencia van de la más reciente a la
   más antigua, como en un CV normal.
   ========================================================= */

(function () {
    "use strict";

    const boton = document.querySelector("[data-descargar-cv]");
    if (!boton) return;

    /* ---------- Medidas y colores (puntos PDF; A4 = 595 × 842) ---------- */

    const ANCHO = 595.28;
    const ALTO = 841.89;
    const MARGEN = 56;
    const COL_FECHA = 112;                 // ancho de la columna de fechas
    const AZUL = [0, 0, 0.5];              // el azul marino de las ventanas
    const GRIS = [0.4, 0.4, 0.4];
    const GRIS_CLARO = [0.75, 0.75, 0.75];
    const NEGRO = [0.1, 0.1, 0.1];
    const ARCHIVO = "Curriculum-Gonzalo-Andres.pdf";

    // Anchos de Helvetica y Helvetica-Bold (milésimas de em), caracteres 32–126
    const ANCHOS = {
        F1: [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,
             1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,
             333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584],
        F2: [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,
             975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,
             333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584],
    };
    const ESPECIALES = { "·": 278, "–": 556, "—": 1000, "«": 556, "»": 556, "’": 222, "“": 333, "”": 333, "•": 350 };

    function anchoCaracter(c, fuente) {
        if (c in ESPECIALES) return ESPECIALES[c];
        const base = c.normalize("NFD")[0];          // á → a, Ñ → N…
        const codigo = base.charCodeAt(0);
        return codigo >= 32 && codigo <= 126 ? ANCHOS[fuente][codigo - 32] : 556;
    }

    const anchoTexto = (texto, fuente, tam) =>
        [...texto].reduce((suma, c) => suma + anchoCaracter(c, fuente), 0) * tam / 1000;

    // Texto → bytes WinAnsi dentro de ( … ), con los caracteres especiales escapados
    const WIN_ANSI = { "–": 0x96, "—": 0x97, "’": 0x92, "‘": 0x91, "“": 0x93, "”": 0x94, "•": 0x95, "€": 0x80 };
    function cadenaPdf(texto) {
        let salida = "";
        for (const c of texto) {
            let codigo = WIN_ANSI[c] ?? c.charCodeAt(0);
            if (codigo > 255) codigo = 0x3F;           // «?» si no existe en WinAnsi
            const letra = String.fromCharCode(codigo);
            salida += letra === "(" || letra === ")" || letra === "\\" ? "\\" + letra : letra;
        }
        return "(" + salida + ")";
    }

    // Parte un texto en líneas que quepan en «ancho»
    function partir(texto, fuente, tam, ancho) {
        const lineas = [];
        let actual = "";
        for (const palabra of texto.split(/\s+/).filter(Boolean)) {
            const prueba = actual ? actual + " " + palabra : palabra;
            if (actual && anchoTexto(prueba, fuente, tam) > ancho) {
                lineas.push(actual);
                actual = palabra;
            } else {
                actual = prueba;
            }
        }
        if (actual) lineas.push(actual);
        return lineas;
    }

    const num = (n) => (Math.round(n * 100) / 100).toString();
    const color = (rgb) => rgb.map(num).join(" ");


    /* ---------- Documento: páginas con un cursor «y» que baja ---------- */

    function crearDocumento() {
        const paginas = [];
        let ops;
        let y;

        function nuevaPagina() {
            ops = [];
            paginas.push(ops);
            y = ALTO - MARGEN;
        }
        nuevaPagina();

        return {
            paginas,
            get y() { return y; },
            bajar(dy) { y -= dy; },
            // Salta de página si no caben «alto» puntos más
            sitio(alto) { if (y - alto < MARGEN) nuevaPagina(); },
            texto(x, yy, cadena, { fuente = "F1", tam = 10, rgb = NEGRO } = {}) {
                ops.push(`BT /${fuente} ${num(tam)} Tf ${color(rgb)} rg ${num(x)} ${num(yy)} Td ${cadenaPdf(cadena)} Tj ET`);
            },
            rect(x, yy, w, h, rgb) {
                ops.push(`${color(rgb)} rg ${num(x)} ${num(yy)} ${num(w)} ${num(h)} re f`);
            },
            linea(x1, x2, yy, grosor, rgb) {
                ops.push(`${color(rgb)} RG ${num(grosor)} w ${num(x1)} ${num(yy)} m ${num(x2)} ${num(yy)} l S`);
            },
        };
    }

    // Une las páginas en un PDF 1.4 (objetos, tabla xref y trailer)
    function generarPdf(paginas) {
        const objetos = [];
        const reservar = () => objetos.push(null);
        const CATALOGO = reservar(), PAGINAS = reservar(), F1 = reservar(), F2 = reservar();
        objetos[F1 - 1] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
        objetos[F2 - 1] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";

        const hijos = paginas.map((ops, i) => {
            const pie = `BT /F1 8 Tf ${color(GRIS)} rg ${num(MARGEN)} 30 Td ${cadenaPdf("gonlabs.es")} Tj ET`
                + (paginas.length > 1 ? `\nBT /F1 8 Tf ${color(GRIS)} rg ${num(ANCHO - MARGEN - 30)} 30 Td ${cadenaPdf(`${i + 1} / ${paginas.length}`)} Tj ET` : "");
            const contenido = ops.join("\n") + "\n" + pie;
            const flujo = reservar();
            objetos[flujo - 1] = `<< /Length ${contenido.length} >>\nstream\n${contenido}\nendstream`;
            const pagina = reservar();
            objetos[pagina - 1] = `<< /Type /Page /Parent ${PAGINAS} 0 R /MediaBox [0 0 ${num(ANCHO)} ${num(ALTO)}] `
                + `/Resources << /Font << /F1 ${F1} 0 R /F2 ${F2} 0 R >> >> /Contents ${flujo} 0 R >>`;
            return pagina;
        });
        objetos[PAGINAS - 1] = `<< /Type /Pages /Kids [${hijos.map((h) => h + " 0 R").join(" ")}] /Count ${hijos.length} >>`;
        objetos[CATALOGO - 1] = `<< /Type /Catalog /Pages ${PAGINAS} 0 R >>`;

        // Cada carácter es un byte (WinAnsi), así que la longitud del texto = bytes
        let pdf = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
        const posiciones = objetos.map((cuerpo, i) => {
            const pos = pdf.length;
            pdf += `${i + 1} 0 obj\n${cuerpo}\nendobj\n`;
            return pos;
        });
        const xref = pdf.length;
        pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`
            + posiciones.map((p) => String(p).padStart(10, "0") + " 00000 n \n").join("")
            + `trailer\n<< /Size ${objetos.length + 1} /Root ${CATALOGO} 0 R >>\nstartxref\n${xref}\n%%EOF`;

        const bytes = new Uint8Array(pdf.length);
        for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xFF;
        return new Blob([bytes], { type: "application/pdf" });
    }


    /* ---------- Datos sacados de la web ---------- */

    const limpio = (nodo) => (nodo ? nodo.textContent.replace(/\s+/g, " ").trim() : "");

    function leerDatos() {
        const cv = document.querySelector("#cvWindow .cv");
        const secciones = {};
        let actual = null;
        for (const nodo of cv.children) {
            if (nodo.tagName === "H2") {
                actual = limpio(nodo);
                secciones[actual] = [];
            } else if (actual) {
                secciones[actual].push(nodo);
            }
        }
        const lista = (nombre) => (secciones[nombre] || [])
            .flatMap((n) => (n.matches(".cv-list") ? [...n.children] : []))
            .map((li) => {
                const [titulo, ...resto] = limpio(li.querySelector(".cv-fecha + span")).split(" · ");
                return { fecha: limpio(li.querySelector(".cv-fecha")), titulo, lugar: resto.join(" · ") };
            })
            .reverse();                                   // lo más reciente primero
        const barras = (raiz) => [...raiz.querySelectorAll(".skill, .skill-grupo-titulo")].map((s) => s.matches(".skill-grupo-titulo") ? { grupo: limpio(s) } : ({
            sub: !!s.closest(".skill-grupo"),
            nombre: limpio(s.querySelector(".skill-nombre")),
            nivel: parseFloat(s.querySelector(".progress").style.getPropertyValue("--nivel")) || 0,
            texto: limpio(s.querySelector(".skill-valor")),
        }));
        const parrafo = (secciones["Sobre mí"] || []).find((n) => n.tagName === "P");

        return {
            nombre: limpio(cv.querySelector(".cv-header h1")),
            subtitulo: limpio(cv.querySelector(".cv-subtitle")),
            contacto: [...document.querySelectorAll("#contactWindow .contacto-valor")].map(limpio),
            sobreMi: limpio(parrafo),
            formacion: lista("Formación"),
            experiencia: lista("Experiencia"),
            habilidades: barras(cv),
            idiomas: barras(document.getElementById("langWindow") || document.createElement("div")),
        };
    }


    /* ---------- Maquetación ---------- */

    function maquetar(datos) {
        const doc = crearDocumento();
        const izq = MARGEN;
        const der = ANCHO - MARGEN;
        const anchoUtil = der - izq;

        // Cabecera: nombre, subtítulo y datos de contacto
        doc.bajar(22);
        doc.texto(izq, doc.y, datos.nombre, { fuente: "F2", tam: 26, rgb: AZUL });
        doc.bajar(20);
        doc.texto(izq, doc.y, datos.subtitulo, { fuente: "F2", tam: 11.5, rgb: GRIS });
        doc.bajar(17);
        doc.texto(izq, doc.y, datos.contacto.join("   ·   "), { tam: 9.5, rgb: NEGRO });
        doc.bajar(12);
        doc.linea(izq, der, doc.y, 2, AZUL);
        doc.bajar(8);

        function seccion(titulo) {
            doc.sitio(60);
            doc.bajar(22);
            doc.texto(izq, doc.y, titulo.toUpperCase(), { fuente: "F2", tam: 11.5, rgb: AZUL });
            doc.bajar(6);
            doc.linea(izq, der, doc.y, 0.6, GRIS_CLARO);
            doc.bajar(16);
        }

        function parrafo(texto, x, ancho, opciones = {}) {
            const { fuente = "F1", tam = 10, interlinea = 14.5, rgb = NEGRO } = opciones;
            for (const linea of partir(texto, fuente, tam, ancho)) {
                doc.sitio(interlinea);
                doc.texto(x, doc.y, linea, { fuente, tam, rgb });
                doc.bajar(interlinea);
            }
        }

        // Entradas con fecha a la izquierda y título + centro a la derecha
        function entradas(lista) {
            const x = izq + COL_FECHA;
            const ancho = der - x;
            lista.forEach((e, i) => {
                doc.sitio(34);
                doc.texto(izq, doc.y, e.fecha, { fuente: "F2", tam: 9.5, rgb: GRIS });
                parrafo(e.titulo, x, ancho, { fuente: "F2", tam: 10.5, interlinea: 14 });
                if (e.lugar) parrafo(e.lugar, x, ancho, { tam: 10, rgb: GRIS, interlinea: 14 });
                if (i < lista.length - 1) doc.bajar(6);
            });
        }

        // Barras de nivel, como en la ventana pero en limpio
        function barras(lista) {
            const anchoBarra = 120;
            const xBarra = der - anchoBarra - 92;
            lista.forEach((b) => {
                doc.sitio(18);
                if (b.grupo) {                            // título de grupo, sin barra
                    doc.texto(izq, doc.y, b.grupo, { fuente: "F2", tam: 10 });
                    doc.bajar(17);
                    return;
                }
                doc.texto(b.sub ? izq + 14 : izq, doc.y, b.nombre, { tam: 10 });
                doc.rect(xBarra, doc.y - 1, anchoBarra, 7, [0.88, 0.88, 0.92]);
                doc.rect(xBarra, doc.y - 1, anchoBarra * Math.min(b.nivel, 100) / 100, 7, AZUL);
                doc.texto(der - anchoTexto(b.texto, "F2", 9.5), doc.y, b.texto, { fuente: "F2", tam: 9.5, rgb: GRIS });
                doc.bajar(17);
            });
        }

        if (datos.sobreMi) {
            seccion("Sobre mí");
            parrafo(datos.sobreMi, izq, anchoUtil, { interlinea: 15 });
        }
        if (datos.experiencia.length) {
            seccion("Experiencia");
            entradas(datos.experiencia);
        }
        if (datos.formacion.length) {
            seccion("Formación");
            entradas(datos.formacion);
        }
        if (datos.habilidades.length) {
            seccion("Habilidades");
            barras(datos.habilidades);
        }
        if (datos.idiomas.length) {
            seccion("Idiomas");
            barras(datos.idiomas);
        }

        return generarPdf(doc.paginas);
    }


    /* ---------- Botón ---------- */

    boton.addEventListener("click", () => {
        const enlace = document.createElement("a");
        enlace.href = URL.createObjectURL(maquetar(leerDatos()));
        enlace.download = ARCHIVO;
        document.body.append(enlace);
        enlace.click();
        enlace.remove();
        setTimeout(() => URL.revokeObjectURL(enlace.href), 10000);
    });

    // Expuesto para Archivo › Descargar PDF (menus.js)
    window.descargarCurriculum = () => boton.click();
})();
