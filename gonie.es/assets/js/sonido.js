/* =========================================================
   GTL — Sonidos de inicio y apagado (sintetizados, sin archivos)
   Melodía propia al estilo de los arranques de los 90: un
   arpegio que sube y un acorde que se queda flotando.
   Los navegadores no dejan sonar nada hasta que el visitante
   toca la página: si aún no ha tocado, suena en su primer
   clic o tecla (si llega en menos de 30 s).
   ========================================================= */

window.sonidoGTL = (() => {
    let ctx = null;

    // Mi bemol mayor con novena: Mib, Sol, Sib, Fa
    const NOTAS = {
        Eb3: 155.56, Bb3: 233.08, Eb4: 311.13, G4: 392.0, Bb4: 466.16,
        Eb5: 622.25, F5: 698.46, G5: 783.99, Bb5: 932.33,
    };

    const MELODIAS = {
        // [nota, inicio (s), duración (s), volumen]
        bienvenida: {
            arpegio: [["Eb4", 0, 1.6, .5], ["Bb4", .14, 1.6, .45], ["Eb5", .28, 1.8, .4], ["G5", .42, 2, .35], ["Bb5", .56, 2.4, .3]],
            acorde:  { notas: ["Eb3", "Bb3", "G4", "Bb4", "F5"], inicio: .55, duracion: 3.2, volumen: .22 },
        },
        despedida: {
            arpegio: [["Bb5", 0, 1.4, .3], ["G5", .16, 1.4, .35], ["Eb5", .32, 1.6, .4], ["Bb4", .48, 1.8, .45]],
            acorde:  { notas: ["Eb3", "Bb3", "Eb4", "G4"], inicio: .6, duracion: 2.6, volumen: .22 },
        },
    };

    function contexto() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            ctx = new AC();
        }
        return ctx;
    }

    // Una voz: triángulo + seno una octava arriba, ligeramente desafinados
    function voz(salida, frecuencia, inicio, duracion, volumen, ataque) {
        const t0 = ctx.currentTime + inicio;
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t0);
        env.gain.exponentialRampToValueAtTime(volumen, t0 + ataque);
        env.gain.exponentialRampToValueAtTime(0.0001, t0 + duracion);
        env.connect(salida);

        [["triangle", 1, 0], ["sine", 2, 4], ["triangle", 1, -6]].forEach(([tipo, mult, cents], i) => {
            const osc = ctx.createOscillator();
            osc.type = tipo;
            osc.frequency.value = frecuencia * mult;
            osc.detune.value = cents;
            const g = ctx.createGain();
            g.gain.value = i === 1 ? .25 : .5;
            osc.connect(g).connect(env);
            osc.start(t0);
            osc.stop(t0 + duracion + .1);
        });
    }

    function sonar(nombre) {
        const m = MELODIAS[nombre];

        // Cadena: filtro suave → volumen general → altavoces, con eco tipo sala
        const general = ctx.createGain();
        general.gain.value = .35;
        const filtro = ctx.createBiquadFilter();
        filtro.type = "lowpass";
        filtro.frequency.value = 3200;
        const eco = ctx.createDelay();
        eco.delayTime.value = .27;
        const realimentacion = ctx.createGain();
        realimentacion.gain.value = .32;
        const humedo = ctx.createGain();
        humedo.gain.value = .35;

        filtro.connect(general).connect(ctx.destination);
        filtro.connect(eco);
        eco.connect(realimentacion).connect(eco);
        eco.connect(humedo).connect(general);

        m.arpegio.forEach(([nota, inicio, duracion, volumen]) =>
            voz(filtro, NOTAS[nota], inicio, duracion, volumen * .5, .02));
        m.acorde.notas.forEach((nota) =>
            voz(filtro, NOTAS[nota], m.acorde.inicio, m.acorde.duracion, m.acorde.volumen * .5, .5));
    }

    function tocar(nombre) {
        try {
            if (!contexto()) return;
            if (ctx.state === "running") {
                sonar(nombre);
                return;
            }
            ctx.resume().catch(() => {});
            const pedido = Date.now();
            const alTocar = () => {
                document.removeEventListener("pointerdown", alTocar, true);
                document.removeEventListener("keydown", alTocar, true);
                if (Date.now() - pedido > 30000) return;
                ctx.resume().then(() => sonar(nombre)).catch(() => {});
            };
            // Puede que ya se pueda (el propio clic que lo pidió)
            setTimeout(() => {
                if (ctx.state === "running") sonar(nombre);
                else {
                    document.addEventListener("pointerdown", alTocar, true);
                    document.addEventListener("keydown", alTocar, true);
                }
            }, 60);
        } catch (e) { /* sin sonido, sin problema */ }
    }

    return { tocar };
})();
