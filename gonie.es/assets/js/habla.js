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

        function frase() {
            const n = entre(1, 14);
            const p = Array.from({ length: n }, () => azar(palabras));
            p[0] = p[0][0].toUpperCase() + p[0].slice(1);
            if (n > 5 && Math.random() < 0.5) p[entre(1, n - 2)] += ",";
            const fin = azar(finales);
            const inicio = { "!": "¡", "?": "¿" }[fin] || "";   // en español se abren también
            return inicio + p.join(" ") + fin;
        }

        function mensaje(quien, contenido, clase) {
            const li = document.createElement("li");
            li.className = clase;
            li.append(Object.assign(document.createElement("b"), { textContent: quien + ":" }), " ",
                Object.assign(document.createElement("span"), { textContent: contenido }));
            chat.append(li);
            chat.scrollTop = chat.scrollHeight;
            return li;
        }

        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const t = texto.value.trim();
            if (!t) return;
            mensaje("Tú", t, "habla-tu");
            texto.value = "";
            estado("Gon está escribiendo…");
            const respuesta = Array.from({ length: Math.random() < 0.25 ? 2 : 1 }, frase).join(" ");
            setTimeout(() => {
                mensaje("Gon", respuesta, "habla-gon");
                estado("Gon está conectado.");
            }, entre(400, 1400));
        });
    }
})();
