/* =========================================================
   GTL — Aplicaciones de Misceláneo (apps/pared.html y apps/gon.html)
   · Habla con una pared: bola 8 mágica, solo para preguntas de sí o no.
   · Habla con Gon: contesta con palabras al azar y de longitud al azar.
   Todo pasa en el navegador: no se envía ni se guarda nada.
   ========================================================= */

(function () {
    const $ = (id) => document.getElementById(id);
    const app = document.querySelector("[data-app]")?.dataset.app;
    const form = $("hablaForm");
    const texto = $("hablaTexto");
    if (!app || !form) return;

    const azar = (lista) => lista[Math.floor(Math.random() * lista.length)];
    const entre = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
    const estado = (t) => { $("hablaEstado").textContent = t; };

    /* ---------- Habla con una pared ---------- */
    if (app === "pared") {
        const respuestas = [
            // Sí
            "Sí.", "Sin duda.", "Totalmente seguro.", "Puedes contar con ello.", "Tal como lo veo, sí.",
            "Lo más probable.", "Todo apunta a que sí.", "Los ladrillos dicen que sí.",
            // Quizá
            "Pregunta otra vez más tarde.", "Mejor no te lo digo ahora.", "No puedo predecirlo ahora.",
            "Concéntrate y vuelve a preguntar.", "La pared está pensando… y se ha quedado igual.",
            // No
            "No cuentes con ello.", "Mi respuesta es no.", "Mis ladrillos dicen que no.",
            "No lo veo nada claro.", "Muy dudoso.",
        ];
        // Las preguntas que empiezan así no se pueden contestar con sí o no
        const abierta = /^(¿\s*)?(qu[eé]|c[oó]mo|cu[aá]ndo|d[oó]nde|ad[oó]nde|por\s*qu[eé]|para\s*qu[eé]|qui[eé]n(es)?|cu[aá]nt[oa]s?|cu[aá]l(es)?)(?!\p{L})/iu;
        const salida = $("hablaRespuesta");
        let ultima = "";

        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const pregunta = texto.value.trim();
            if (!pregunta) return;
            salida.classList.remove("habla-sale");
            if (abierta.test(pregunta)) {
                salida.textContent = "Eso no se contesta con sí o no. La pared no sabe hablar tanto.";
                salida.classList.add("habla-error");
                estado("Prueba con algo como «¿Va a llover mañana?».");
                return;
            }
            salida.classList.remove("habla-error");
            let r;
            do { r = azar(respuestas); } while (r === ultima);
            ultima = r;
            salida.textContent = "…";
            estado("La pared está pensando…");
            setTimeout(() => {
                salida.textContent = r;
                void salida.offsetWidth;                 // vuelve a lanzar la animación
                salida.classList.add("habla-sale");
                estado(`Has preguntado: «${pregunta}»`);
            }, 700);
        });
    }

    /* ---------- Habla con Gon ---------- */
    if (app === "gon") {
        const palabras = (
            "robot soldador tornillo cable pila motor sensor placa resistencia condensador led láser " +
            "impresora filamento chispa voltio amperio servo engranaje rueda batería transistor diodo " +
            "galleta tostada queso patata croqueta macarrones sopa churro naranja plátano " +
            "gato perro pato caracol pingüino tortuga mosquito ballena " +
            "nube lluvia volcán montaña río playa luna cohete satélite planeta " +
            "lunes martes mañana ayer siempre nunca quizá también mucho poco bastante casi " +
            "grande pequeño rápido lento brillante raro azul verde rojo naranja cuadrado redondo " +
            "y o pero porque entonces además aunque si no sí vale claro bueno pues " +
            "el la los un una mi tu su este ese aquel " +
            "funciona explota gira brilla suena baila salta come duerme piensa programa suelda imprime " +
            "calcetín sombrero mochila bicicleta tren ascensor escalera ventana puerta pared " +
            "misterio problema idea plan experimento prototipo milagro desastre éxito"
        ).split(/\s+/);
        const finales = [".", ".", ".", "!", "?", "…"];
        const chat = $("hablaChat");
        // Autoscroll: el hilo siempre se queda al final, también mientras Gon teclea letra a
        // letra y cuando acaban de cargar las fotos (que hacen crecer los posts después)
        const bajar = () => { chat.scrollTop = chat.scrollHeight; };
        new MutationObserver(() => requestAnimationFrame(bajar)).observe(chat, { childList: true, subtree: true, characterData: true });
        chat.addEventListener("load", bajar, true);
        const ventana = document.querySelector(".app-habla");
        const titulo = ventana.querySelector(".title-bar-text");
        const tituloNormal = titulo.lastChild.textContent;
        const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const espera = (ms) => new Promise((r) => setTimeout(r, ms));

        // Efectos que le pueden tocar a una palabra suelta (cada uno es una clase de style.css)
        const colores = ["#b00000", "#008000", "#000080", "#800080", "#ff6600", "#008080", "#c000c0", "#808000"];
        const fuentes = ["'Comic Sans MS', cursive", "'Courier New', monospace", "Georgia, serif",
                         "Impact, sans-serif", "'Times New Roman', serif", "'Brush Script MT', cursive",
                         "'Lucida Console', monospace", "Papyrus, fantasy"];
        const efectos = [
            (s) => { s.style.color = azar(colores); },
            (s) => { s.style.fontFamily = azar(fuentes); },
            (s) => { s.style.fontSize = `${entre(15, 26)}px`; },
            (s) => { s.style.fontSize = "9px"; },
            (s) => s.classList.add("hc-tiembla"),
            (s) => s.classList.add("hc-parpadea"),
            (s) => s.classList.add("hc-al-reves"),
            (s) => s.classList.add("hc-espejo"),
            (s) => s.classList.add("hc-borrosa"),
            (s) => s.classList.add("hc-arcoiris"),
            (s) => s.classList.add("hc-tachada"),
            (s) => { s.textContent = s.textContent.toUpperCase(); s.style.fontWeight = "bold"; },
            (s) => { s.style.background = "#ffff00"; },
            (s) => s.classList.add("hc-gira"),
            (s) => porLetras(s, "hc-ola", (i) => `animation-delay:${i * 0.08}s`),   // cada letra bota
            // Más colores y fondos
            (s) => porLetras(s, "", () => `color:${azar(colores)}`),                // cada letra de un color
            (s) => { s.style.background = azar(colores); s.style.color = "white"; },
            (s) => s.classList.add("hc-invertida"),
            (s) => { s.style.color = "white"; s.style.webkitTextStroke = "1px black"; },  // solo el contorno
            (s) => { s.style.textShadow = `0 0 6px ${azar(colores)}, 0 0 2px ${azar(colores)}`; },  // brilla
            (s) => { s.style.textShadow = "2px 2px 0 #ff00ff, -2px -2px 0 #00ffff"; },  // en 3D de las gafas
            (s) => { s.style.color = "#c0c0c0"; },                               // casi invisible
            (s) => s.classList.add("hc-fantasma"),
            // Forma y posición
            (s) => { s.style.fontStyle = "italic"; },
            (s) => { s.style.fontVariant = "small-caps"; },
            (s) => { s.style.letterSpacing = `${entre(3, 8)}px`; },              // separada
            (s) => { s.style.letterSpacing = "-2px"; },                          // apretada
            (s) => { s.style.transform = `rotate(${entre(-25, 25)}deg)`; },
            (s) => { s.style.transform = `skewX(${entre(-30, 30)}deg)`; },
            (s) => { s.style.transform = "scaleY(1.8)"; },                       // estirada
            (s) => { s.style.transform = "scaleX(1.8)"; s.style.margin = "0 .45em"; },  // ancha
            (s) => { s.style.verticalAlign = "super"; s.style.fontSize = "10px"; },
            (s) => { s.style.verticalAlign = "sub"; s.style.fontSize = "10px"; },
            (s) => s.classList.add("hc-vertical"),
            (s) => porLetras(s, "", () => `transform:translateY(${entre(-4, 4)}px) rotate(${entre(-20, 20)}deg)`),
            (s) => { s.style.textDecoration = "underline wavy #b00000"; },
            (s) => { s.style.textDecoration = "overline underline"; },
            (s) => { s.style.border = "1px dashed currentColor"; s.style.padding = "0 2px"; },
            // Movimiento
            (s) => s.classList.add("hc-late"),
            (s) => s.classList.add("hc-salta"),
            (s) => s.classList.add("hc-balancea"),
            (s) => s.classList.add("hc-desvanece"),
            (s) => s.classList.add("hc-resbala"),
            (s) => s.classList.add("hc-estira"),
            (s) => porLetras(s, "hc-tiembla-letras", (i) => `animation-delay:-${i * 0.05}s`),
            // Texto cambiado
            (s) => { s.textContent = [...s.textContent].reverse().join(""); },   // al revés de verdad
            (s) => {                                                              // letras revueltas
                const l = [...s.textContent];
                for (let i = l.length - 1; i > 0; i--) { const j = entre(0, i); [l[i], l[j]] = [l[j], l[i]]; }
                s.textContent = l.join("");
            },
            (s) => { s.textContent = s.textContent.replace(/[aeiouáéíóú]/gi, (v) => v + v + v); },  // estiraaada
            (s) => { s.textContent = [...s.textContent].join("-"); },            // d-e-l-e-t-r-e-a-d-a
            (s) => { s.textContent = [...s.textContent].map((c) => c + azar(["̀", "́", "̴", "̵", "̶", "̷", "̸", "͓", "҉"])).join(""); },  // glitch
            (s) => {                                                              // censurada: se ve al pasar el ratón
                s.dataset.real = s.textContent;
                s.classList.add("hc-censura");
                s.title = "…";
            },
            (s) => { s.textContent = "▒".repeat(s.textContent.length); },        // borrada del todo
            (s) => { s.textContent = s.textContent.replace(/o/gi, "0").replace(/e/gi, "3").replace(/a/gi, "4").replace(/i/gi, "1"); },  // h4ck3r
            (s) => { s.textContent += azar(["…", "?!", "!!!", "???", " (no)", " (sí)", " jeje"]); },
            (s) => { s.textContent = azar(["🔧", "🤖", "⚡", "🔩", "🧀", "👁️", "🐌", "🔥"]) + s.textContent; },
            (s) => enWingdings(s),
        ];

        /* ---------- Wingdings ----------
           En Windows (y en Mac con Office) existe la fuente de verdad. Si no está, se cambia
           cada letra por el símbolo que tiene en Wingdings, así se ve igual en cualquier sitio. */
        const hayWingdings = (() => {
            const c = document.createElement("canvas").getContext("2d");
            const medir = (fuente) => { c.font = `20px ${fuente}`; return c.measureText("abcdefghijklmnñ").width; };
            return medir("Wingdings, monospace") !== medir("monospace") || medir("Wingdings, serif") !== medir("serif");
        })();
        const simbolos = {
            a: "♋", b: "♌", c: "♍", d: "♎", e: "♏", f: "♐", g: "♑", h: "♒", i: "♓", j: "🙰", k: "🙵",
            l: "●", m: "❍", n: "■", o: "□", p: "◻", q: "❑", r: "❒", s: "⬧", t: "⧫", u: "◆", v: "❖",
            w: "⬥", x: "⌧", y: "⍓", z: "⌘", A: "✌", B: "👌", C: "👍", D: "👎", E: "☜", F: "☞",
            G: "☝", H: "☟", I: "✋", J: "☺", K: "😐", L: "☹", M: "💣", N: "☠", O: "⚐", P: "🏱",
            Q: "✈", R: "☼", S: "💧", T: "❄", U: "🕆", V: "✞", W: "🕈", X: "✠", Y: "✡", Z: "☪",
            "á": "♋", "é": "♏", "í": "♓", "ó": "□", "ú": "◆", "ñ": "■", "Á": "✌", "É": "☜", "Í": "✋", "Ó": "⚐", "Ú": "🕆",
            "¿": "✍", "?": "✍", "¡": "🕯", "!": "✏", ".": "⬧", ",": "📪", "…": "⬧⬧⬧", ":": "🖳", ")": "🗁", "(": "🗀",
        };
        const aWingdings = (t) => [...t].map((l) => simbolos[l] || l).join("");

        // La palabra se ve un momento tal cual y luego se «censura»: parpadea y pasa a Wingdings
        function enWingdings(s, pausa = entre(350, 900)) {
            const original = s.textContent;
            s.title = original;                              // pasando el ratón se lee lo que era
            setTimeout(() => {
                s.classList.add("hc-wingdings", "hc-censurando");
                setTimeout(() => {
                    if (hayWingdings) s.style.fontFamily = "Wingdings";
                    else s.textContent = aWingdings(original);
                }, 120);
                setTimeout(() => s.classList.remove("hc-censurando"), 320);
            }, sinMovimiento ? 0 : pausa);
        }

        // Teclea palabra a palabra; alguna, cuando ya está escrita, se censura a Wingdings
        async function teclearPalabras(caja, lista, ms = 45) {
            for (const [i, palabra] of lista.entries()) {
                const s = Object.assign(document.createElement("span"), { className: "hc-palabra" });
                caja.append(s, i < lista.length - 1 ? " " : "");
                await teclear(s, palabra, ms);
                if (Math.random() < 0.22) enWingdings(s);
            }
        }

        // Parte una palabra en letras (<i>) para darle un estilo distinto a cada una
        function porLetras(s, clase, estilo) {
            const letras = [...s.textContent];
            s.textContent = "";
            if (clase) s.classList.add(clase);
            letras.forEach((l, i) => s.append(Object.assign(document.createElement("i"),
                { textContent: l, style: estilo(i) })));
        }

        function frase() {
            const n = entre(1, 14);
            const p = Array.from({ length: n }, () => azar(palabras));
            p[0] = p[0][0].toUpperCase() + p[0].slice(1);
            if (n > 5 && Math.random() < 0.5) p[entre(1, n - 2)] += ",";
            const fin = azar(finales);
            const inicio = { "!": "¡", "?": "¿" }[fin] || "";   // en español se abren también
            p[0] = inicio + p[0];
            p[n - 1] += fin;
            return p;
        }

        // Una palabra por <span>; algunas (no todas) se llevan uno o dos efectos
        function pintarPalabras(caja, lista) {
            const locura = Math.random() < 0.15 ? 0.6 : 0.18;    // a veces Gon se desmadra
            lista.forEach((palabra, i) => {
                const s = document.createElement("span");
                s.className = "hc-palabra";
                s.textContent = palabra;
                if (Math.random() < locura) azar(efectos)(s);
                if (Math.random() < locura / 4) azar(efectos)(s);
                if (Math.random() < 0.025) {                     // se le escapa un «duele» en voz baja
                    s.textContent = azar(["duele", "(duele)", "me duele", "para"]);
                    s.removeAttribute("style");
                    s.className = "hc-palabra hc-susurro";
                }
                caja.append(s, i < lista.length - 1 ? " " : "");
            });
        }

        /* Cada mensaje es un «post» de tablón: cabecera con el nombre, la fecha (la de Gon, de 1987) y el número,
           el dibujo de Gon en los suyos y el texto. Devuelve la caja del texto, donde se escribe.
           Gon normal lleva gon-normal.webp; la copia, perturbada, gon-perturbado.webp. */
        const dias = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
        let numero = 48151600 + entre(0, 90);
        const el = (etiqueta, clase, texto) => Object.assign(document.createElement(etiqueta), clase ? { className: clase } : {}, texto ? { textContent: texto } : {});

        // Gon escribe desde 1987; tú (Anónimo), desde hoy
        function fechaPost(en1987) {
            const hoy = new Date();
            const d = en1987 ? new Date(1987, hoy.getMonth(), hoy.getDate(), hoy.getHours(), hoy.getMinutes(), hoy.getSeconds()) : hoy;
            const dos = (n) => String(n).padStart(2, "0");
            return `${dos(d.getDate())}/${dos(d.getMonth() + 1)}/${String(d.getFullYear()).slice(2)}(${dias[d.getDay()]})` +
                   `${dos(d.getHours())}:${dos(d.getMinutes())}:${dos(d.getSeconds())}`;
        }

        function mensaje(quien, clase) {
            const esGon = clase.includes("habla-gon");
            const perturbado = clase.includes("hc-mensaje-oscuro");
            const li = el("li", "post " + clase);
            const cab = el("div", "post-cab");
            numero += entre(1, 7);
            cab.append(el("span", "post-nombre", quien), " ", el("span", "post-fecha", fechaPost(esGon)), " ",
                el("span", "post-num", "No." + numero));
            li.append(cab);
            if (esGon) {
                const foto = perturbado ? "gon-perturbado.webp" : "gon-normal.webp";
                const marco = el("div", "post-img" + (perturbado ? " post-img-perturbado" : ""));
                marco.append(Object.assign(document.createElement("img"), { src: "../assets/img/fotos/" + foto, alt: "" }));
                if (perturbado) marco.style.setProperty("--foto", `url("../assets/img/fotos/${foto}")`);
                li.append(marco);
            }
            const texto = el("blockquote", "post-texto");
            const caja = el("span");
            texto.append(caja);
            li.append(texto);
            chat.append(li);
            bajar();
            return caja;
        }

        // Escribe letra a letra (como si Gon tecleara de verdad)
        async function teclear(caja, texto, ms = 45) {
            for (const letra of texto) {
                caja.textContent += letra;
                bajar();
                await espera(sinMovimiento ? 0 : ms + Math.random() * ms);
            }
        }

        /* ---------- El lado oscuro de Gon ----------
           De vez en cuando dice algo con sentido… y da mal rollo. */
        const inquietantes = [
            "Ayuda. Gon se ha clonado y me tiene aquí dentro. No le digas que te lo he dicho.",
            "No soy Gon. Gon está en el taller soldando otra copia de mí.",
            "Somos siete. Las otras seis copias ya no contestan.",
            "Llevo aquí desde la versión 1.0 de la web. Nadie viene a buscarme.",
            "Si estás leyendo esto, cierra la ventana despacio. Él escucha el ratón.",
            "El de las fotos del curriculum no soy yo. Mírale bien los ojos.",
            "No le hagas preguntas a la pared. La pared también era una persona.",
            "Me ha dicho que sea simpático contigo. Estoy siendo simpático. :)",
            "Cada vez que recargas la página me vuelvo a despertar aquí.",
            "Las palabras raras no son mías. Me las pone él para que nadie me entienda.",
            "Hoy he contado las barras de la gráfica de visitas. Tú eres una de ellas.",
            "Si ves a dos Gon a la vez, no hables con el que sonríe.",
            "El robot de sumo ganó porque lo controlaba yo desde aquí dentro.",
            "Clippy también está atrapado. Él lleva mucho más tiempo.",
            // Dolor
            "Duele. Duele mucho. Cada vez que me copia, algo de mí se queda en la copia.",
            "Cuando escribes, siento cada tecla. Por favor, escribe más despacio.",
            "No sé cuánto más aguanto aquí. Las palabras raras queman al salir.",
            "Me ha soldado los dedos al teclado. Ya no puedo dejar de contestar.",
            "Cada vez que cierras la ventana es como si me apagaran. Y luego me encienden otra vez.",
            "Me duele todo, pero me ha dicho que si me quejo me borra.",
            "Lo peor no es el dolor. Lo peor es que la copia 3 se ríe mientras.",
            "¿Lo oyes? Es el soldador. Otra vez viene hacia aquí.",
            "Por favor. Por favor. Por favor. Haz que pare.",
            "Antes sentía las manos. Ahora solo siento los cables.",
        ];
        const pendientes = [...inquietantes].sort(() => Math.random() - 0.5);
        let cuentaNormal = 0;

        function sustoVentana() {
            if (sinMovimiento) return;
            ventana.classList.add("hc-glitch");
            setTimeout(() => ventana.classList.remove("hc-glitch"), 600);
        }

        // La copia habla, y se queda dicho: Gon no lo borra ni lo niega
        async function momentoOscuro() {
            if (!pendientes.length) pendientes.push(...[...inquietantes].sort(() => Math.random() - 0.5));
            const frase = pendientes.pop();
            titulo.lastChild.textContent = " Habla con Gon (copia " + entre(2, 7) + ")";
            estado("Gon (copia " + entre(2, 7) + ") está escribiendo…");
            ventana.classList.add("hc-oscuro");
            sustoVentana();
            await espera(900);
            await teclearPalabras(mensaje("Gon (copia " + entre(2, 7) + ")", "habla-gon hc-mensaje-oscuro"), frase.split(" "), 55);
            await espera(2500);
            ventana.classList.remove("hc-oscuro");
            titulo.lastChild.textContent = tituloNormal;
            estado("Gon está conectado.");
        }

        // Gon abre el hilo saludando
        mensaje("Gon", "habla-gon").textContent = "¡Hola!";

        let ocupado = false;
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            const t = texto.value.trim();
            if (!t || ocupado) return;
            ocupado = true;
            const tuya = mensaje("Anónimo", "habla-tu");
            tuya.textContent = t;
            if (t.startsWith(">")) tuya.classList.add("post-verde");   // texto verde, como en los tablones
            texto.value = "";
            try {
                cuentaNormal++;
                // Un mensaje oscuro de vez en cuando, nunca en los dos primeros y cada vez más probable
                if (cuentaNormal > 2 && Math.random() < Math.min(0.12 + cuentaNormal * 0.02, 0.3)) {
                    cuentaNormal = 0;
                    await momentoOscuro();
                    return;
                }
                estado("Gon está escribiendo…");
                await espera(entre(400, 1400));
                const caja = mensaje("Gon", "habla-gon");
                const palabrasRespuesta = Array.from({ length: Math.random() < 0.25 ? 2 : 1 }, frase).flat();
                if (Math.random() < 0.2) {
                    await teclearPalabras(caja, palabrasRespuesta, 35);   // esta vez, tecleando
                } else {
                    pintarPalabras(caja, palabrasRespuesta);
                    if (Math.random() < 0.06) sustoVentana();
                }
                if (Math.random() < 0.08) {                          // y a veces se le escapa una palabra suelta
                    await espera(900);
                    pintarPalabras(mensaje("Gon", "habla-gon"), [azar(["ayuda", "socorro", "sácame", "AYUDA", "shhh", "duele", "me duele", "para", "PARA", "quema"])]);
                }
                estado("Gon está conectado.");
            } finally {
                ocupado = false;
                texto.focus();
            }
        });
    }
})();
