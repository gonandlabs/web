/* =========================================================
   GTL — Descarga del Curriculum en PDF
   ---------------------------------------------------------
   Monta un PDF A4 (sin librerías) con aspecto de ventana de
   Windows 95 y los datos que
   hay en la web: ventana Curriculum, Idiomas y Contacto.
   Así, al cambiar el Curriculum en escritorio.html, el PDF cambia
   solo. Formación, experiencia y logros van de la más reciente a la
   más antigua, como en un CV normal.
   ========================================================= */

(function () {
    "use strict";

    const boton = document.querySelector("[data-descargar-cv]");
    if (!boton) return;

    /* ---------- Medidas y colores (puntos PDF; A4 = 595 × 842) ---------- */
    // Cada página es una ventana de Windows 95 sobre el escritorio verde azulado:
    // barra de título, menú, un panel blanco hundido con el texto y barra de estado.

    const ANCHO = 595.28;
    const ALTO = 841.89;
    const BORDE = 18;                      // escritorio visible alrededor de la ventana
    const V_IZQ = BORDE, V_DER = ANCHO - BORDE, V_ABAJO = BORDE, V_ARRIBA = ALTO - BORDE;
    const PANEL_ARRIBA = V_ARRIBA - 44;    // debajo de la barra de título y el menú
    const PANEL_ABAJO = V_ABAJO + 26;      // encima de la barra de estado
    const PANEL_IZQ = V_IZQ + 6, PANEL_DER = V_DER - 6;
    const MARGEN_IZQ = PANEL_IZQ + 22;
    const MARGEN_DER = PANEL_DER - 22;
    const TOPE = PANEL_ARRIBA - 14;        // primera línea de texto
    const FONDO = PANEL_ABAJO + 18;        // última línea de texto
    const COL_FECHA = 112;                 // ancho de la columna de fechas

    const AZUL = [0, 0, 0.5];              // #000080, barras de título
    const VERDE_ESCRITORIO = [0, 0.5, 0.5];// #008080
    const GRIS_95 = [0.75, 0.75, 0.75];    // #C0C0C0, cara de las ventanas
    const GRIS_LUZ = [0.875, 0.875, 0.875];// #DFDFDF
    const GRIS_SOMBRA = [0.5, 0.5, 0.5];   // #808080
    const GRIS = [0.4, 0.4, 0.4];
    const BLANCO = [1, 1, 1];
    const NEGRO = [0, 0, 0];
    const ARCHIVO = "Curriculum-Gonzalo-Andres-Gomez.pdf";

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


    /* ---------- Dibujo: operadores PDF sueltos ---------- */

    const opTexto = (x, y, cadena, { fuente = "F1", tam = 10, rgb = NEGRO } = {}) =>
        `BT /${fuente} ${num(tam)} Tf ${color(rgb)} rg ${num(x)} ${num(y)} Td ${cadenaPdf(cadena)} Tj ET`;
    const opRect = (x, y, w, h, rgb) => `${color(rgb)} rg ${num(x)} ${num(y)} ${num(w)} ${num(h)} re f`;
    const opLinea = (x1, y1, x2, y2, grosor, rgb) =>
        `${color(rgb)} RG ${num(grosor)} w ${num(x1)} ${num(y1)} m ${num(x2)} ${num(y2)} l S`;

    // Bisel de dos líneas, como los botones y campos de Windows 95.
    // Saliente: luz arriba-izquierda y sombra abajo-derecha; hundido, al revés.
    function opBisel(x, y, w, h, hundido = false) {
        const [luz1, sombra1, luz2, sombra2] = hundido
            ? [GRIS_SOMBRA, BLANCO, NEGRO, GRIS_LUZ]
            : [BLANCO, NEGRO, GRIS_LUZ, GRIS_SOMBRA];
        const ops = [];
        [[0, luz1, sombra1], [1, luz2, sombra2]].forEach(([d, luz, sombra]) => {
            const x0 = x + d, y0 = y + d, ww = w - 2 * d, hh = h - 2 * d;
            ops.push(opRect(x0, y0, ww, 1, sombra), opRect(x0 + ww - 1, y0, 1, hh, sombra),
                     opRect(x0, y0 + hh - 1, ww - 1, 1, luz), opRect(x0, y0 + 1, 1, hh - 1, luz));
        });
        return ops;
    }

    // Botón pequeño de la barra de título (minimizar, maximizar, cerrar)
    function opBotonTitulo(x, y, tipo) {
        const ops = [opRect(x, y, 14, 12, GRIS_95), ...opBisel(x, y, 14, 12)];
        if (tipo === "min") ops.push(opRect(x + 4, y + 3, 5, 1.6, NEGRO));
        if (tipo === "max") ops.push(opRect(x + 3, y + 8, 8, 1.6, NEGRO),
            `${color(NEGRO)} RG 0.8 w ${num(x + 3.4)} ${num(y + 2.4)} 7.2 6 re S`);
        if (tipo === "cerrar") ops.push(opLinea(x + 4, y + 3, x + 10, y + 9, 1.4, NEGRO),
            opLinea(x + 4, y + 9, x + 10, y + 3, 1.4, NEGRO));
        return ops;
    }

    // Marco de la página: escritorio, ventana, barra de título y menú
    function opMarco(titulo) {
        const ops = [
            opRect(0, 0, ANCHO, ALTO, VERDE_ESCRITORIO),
            opRect(V_IZQ, V_ABAJO, V_DER - V_IZQ, V_ARRIBA - V_ABAJO, GRIS_95),
            ...opBisel(V_IZQ, V_ABAJO, V_DER - V_IZQ, V_ARRIBA - V_ABAJO),
        ];
        // Barra de título con su icono de documento
        const tY = V_ARRIBA - 22;
        ops.push(opRect(V_IZQ + 4, tY, V_DER - V_IZQ - 8, 18, AZUL),
                 opRect(V_IZQ + 8, tY + 3, 9, 12, BLANCO),
                 `${color(NEGRO)} RG 0.6 w ${num(V_IZQ + 8)} ${num(tY + 3)} 9 12 re S`,
                 opRect(V_IZQ + 10, tY + 11, 5, 0.8, AZUL), opRect(V_IZQ + 10, tY + 8.5, 5, 0.8, AZUL),
                 opRect(V_IZQ + 10, tY + 6, 3.5, 0.8, AZUL),
                 opTexto(V_IZQ + 22, tY + 5, titulo, { fuente: "F2", tam: 9.5, rgb: BLANCO }));
        const bY = tY + 3;
        ops.push(...opBotonTitulo(V_DER - 22, bY, "cerrar"),
                 ...opBotonTitulo(V_DER - 38, bY, "max"),
                 ...opBotonTitulo(V_DER - 52, bY, "min"));
        // Menú con la primera letra subrayada
        let x = V_IZQ + 10;
        const mY = V_ARRIBA - 36;
        for (const item of ["Archivo", "Edición", "Ver", "Ayuda"]) {
            ops.push(opTexto(x, mY, item, { tam: 9 }),
                     opRect(x, mY - 1.6, anchoTexto(item[0], "F1", 9), 0.7, NEGRO));
            x += anchoTexto(item, "F1", 9) + 14;
        }
        // Panel blanco hundido donde va el texto
        ops.push(opRect(PANEL_IZQ, PANEL_ABAJO, PANEL_DER - PANEL_IZQ, PANEL_ARRIBA - PANEL_ABAJO, BLANCO),
                 ...opBisel(PANEL_IZQ, PANEL_ABAJO, PANEL_DER - PANEL_IZQ, PANEL_ARRIBA - PANEL_ABAJO, true));
        return ops;
    }

    // Barra de estado: dos casillas hundidas (web y número de página)
    function opEstado(izquierda, derecha) {
        const y = V_ABAJO + 5, h = 17, anchoDer = 120;
        const xDer = PANEL_DER - anchoDer;
        return [
            ...opBisel(PANEL_IZQ, y, xDer - 4 - PANEL_IZQ, h, true),
            ...opBisel(xDer, y, anchoDer, h, true),
            opTexto(PANEL_IZQ + 7, y + 5.5, izquierda, { tam: 8.5 }),
            opTexto(xDer + 7, y + 5.5, derecha, { tam: 8.5 }),
        ];
    }


    /* ---------- Documento: páginas con un cursor «y» que baja ---------- */

    function crearDocumento(titulo) {
        const paginas = [];
        let ops;
        let y;

        function nuevaPagina() {
            ops = opMarco(titulo);
            paginas.push(ops);
            y = TOPE;
        }
        nuevaPagina();

        return {
            paginas,
            get y() { return y; },
            bajar(dy) { y -= dy; },
            // Salta de página si no caben «alto» puntos más
            sitio(alto) { if (y - alto < FONDO) nuevaPagina(); },
            texto(x, yy, cadena, opciones) { ops.push(opTexto(x, yy, cadena, opciones)); },
            rect(x, yy, w, h, rgb) { ops.push(opRect(x, yy, w, h, rgb)); },
            linea(x1, x2, yy, grosor, rgb) { ops.push(opLinea(x1, yy, x2, yy, grosor, rgb)); },
            bisel(x, yy, w, h, hundido) { ops.push(...opBisel(x, yy, w, h, hundido)); },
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
            const pie = opEstado("gonlabs.es", `Página ${i + 1} de ${paginas.length}`).join("\n");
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
        // El PDF usa su propio perfil (p[data-cv-pdf]); si no hay, el «Sobre mí» de la web
        const parrafo = cv.querySelector("[data-cv-pdf]")
            || (secciones["Sobre mí"] || []).find((n) => n.tagName === "P");

        return {
            nombre: limpio(cv.querySelector(".cv-header h1")),
            subtitulo: limpio(cv.querySelector(".cv-subtitle")),
            contacto: [...document.querySelectorAll("#contactWindow .contacto-valor")].map(limpio),
            sobreMi: limpio(parrafo),
            formacion: lista("Formación"),
            experiencia: lista("Experiencia"),
            logros: lista("Logros"),
            habilidades: barras(cv),
            idiomas: barras(document.getElementById("langWindow") || document.createElement("div")),
        };
    }


    /* ---------- Maquetación ---------- */

    function maquetar(datos) {
        const doc = crearDocumento(`Curriculum - ${datos.nombre}`);
        const izq = MARGEN_IZQ;
        const der = MARGEN_DER;
        const anchoUtil = der - izq;

        // Cabecera: nombre, subtítulo y datos de contacto, con una raya grabada debajo
        doc.bajar(14);
        doc.texto(izq, doc.y, datos.nombre, { fuente: "F2", tam: 24, rgb: AZUL });
        doc.bajar(19);
        doc.texto(izq, doc.y, datos.subtitulo, { fuente: "F2", tam: 11, rgb: GRIS });
        doc.bajar(16);
        doc.texto(izq, doc.y, datos.contacto.join("   ·   "), { tam: 9.5 });
        doc.bajar(12);
        doc.rect(izq, doc.y, anchoUtil, 1, GRIS_SOMBRA);
        doc.rect(izq, doc.y - 1, anchoUtil, 1, GRIS_LUZ);
        doc.bajar(4);

        // Cada sección empieza con una barra azul, como una barra de título
        function seccion(titulo) {
            doc.sitio(60);
            doc.bajar(18);
            doc.rect(izq, doc.y - 5, anchoUtil, 17, AZUL);
            doc.texto(izq + 7, doc.y, titulo, { fuente: "F2", tam: 10.5, rgb: BLANCO });
            doc.bajar(23);
        }

        function parrafo(texto, x, ancho, opciones = {}) {
            const { fuente = "F1", tam = 10, interlinea = 14.5, rgb = NEGRO } = opciones;
            for (const linea of partir(texto, fuente, tam, ancho)) {
                doc.sitio(interlinea);
                doc.texto(x, doc.y, linea, { fuente, tam, rgb });
                doc.bajar(interlinea);
            }
        }

        // Entradas con la fecha en un botón gris a la izquierda y título + centro a la derecha
        function entradas(lista) {
            const x = izq + COL_FECHA;
            const ancho = der - x;
            lista.forEach((e, i) => {
                doc.sitio(34);
                const anchoFecha = Math.min(anchoTexto(e.fecha, "F2", 8.5) + 12, COL_FECHA - 10);
                doc.rect(izq, doc.y - 4.5, anchoFecha, 14, GRIS_95);
                doc.bisel(izq, doc.y - 4.5, anchoFecha, 14);
                doc.texto(izq + 6, doc.y, e.fecha, { fuente: "F2", tam: 8.5 });
                parrafo(e.titulo, x, ancho, { fuente: "F2", tam: 10.5, interlinea: 14 });
                if (e.lugar) parrafo(e.lugar, x, ancho, { tam: 10, rgb: GRIS, interlinea: 14 });
                if (i < lista.length - 1) doc.bajar(8);
            });
        }

        // Barras de progreso de Windows 95: campo hundido con bloques azules
        function barras(lista) {
            const anchoBarra = 132;
            // Hueco para el texto más largo (90%, «Muy fluido»…), igual en todas las barras
            const anchoValor = Math.max(30, ...[...datos.habilidades, ...datos.idiomas]
                .filter((x) => !x.grupo).map((x) => anchoTexto(x.texto, "F2", 9.5)));
            const xBarra = der - anchoBarra - anchoValor - 12;
            const BLOQUE = 6, HUECO = 2;
            const bloques = Math.floor((anchoBarra - 4 + HUECO) / (BLOQUE + HUECO));
            lista.forEach((b) => {
                doc.sitio(17);
                if (b.grupo) {                            // título de grupo, sin barra
                    doc.texto(izq, doc.y, b.grupo, { fuente: "F2", tam: 10 });
                    doc.bajar(16);
                    return;
                }
                doc.texto(b.sub ? izq + 14 : izq, doc.y, b.nombre, { tam: 10 });
                const yBarra = doc.y - 3;
                doc.rect(xBarra, yBarra, anchoBarra, 12, BLANCO);
                doc.bisel(xBarra, yBarra, anchoBarra, 12, true);
                const llenos = Math.round(bloques * Math.min(Math.max(b.nivel, 0), 100) / 100);
                for (let i = 0; i < llenos; i++) {
                    doc.rect(xBarra + 3 + i * (BLOQUE + HUECO), yBarra + 2.5, BLOQUE, 7, AZUL);
                }
                doc.texto(der - anchoTexto(b.texto, "F2", 9.5), doc.y, b.texto, { fuente: "F2", tam: 9.5 });
                doc.bajar(16);
            });
        }

        if (datos.sobreMi) {
            seccion("Perfil");
            parrafo(datos.sobreMi, izq, anchoUtil, { interlinea: 14 });
        }
        if (datos.experiencia.length) {
            seccion("Experiencia");
            entradas(datos.experiencia);
        }
        if (datos.formacion.length) {
            seccion("Formación");
            entradas(datos.formacion);
        }
        if (datos.logros.length) {
            seccion("Logros");
            entradas(datos.logros);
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
