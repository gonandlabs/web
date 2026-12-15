/* =========================================================
   GTL — Lógica del escritorio Windows 95
   Gestiona cualquier número de ventanas (.window con id):
   abrir, cerrar, minimizar, maximizar, arrastrar, traer al
   frente y su botón en la barra de tareas.
   ========================================================= */

const escritorio   = document.querySelector(".desktop");
const barraVentanas = document.querySelector(".taskbar-windows");
const reloj        = document.getElementById("clock");

const ventanas = [...document.querySelectorAll(".window")];
let zSiguiente = 10;


/* ---------- Estado de las ventanas ---------- */

// Botón de la barra de tareas de cada ventana (solo existe mientras está abierta)
const botonesTarea = new Map();

function estaAbierta(ventana) {
    return botonesTarea.has(ventana);
}

function enfocar(ventana) {
    ventanas.forEach((v) => v.classList.toggle("active", v === ventana));
    botonesTarea.forEach((btn, v) => btn.classList.toggle("active", v === ventana));
    if (ventana) ventana.style.zIndex = ++zSiguiente;
}

// Activa la ventana visible más alta (tras minimizar o cerrar otra)
function enfocarSiguiente() {
    const visibles = ventanas
        .filter((v) => !v.hidden)
        .sort((a, b) => (b.style.zIndex || 0) - (a.style.zIndex || 0));
    enfocar(visibles[0] || null);
}

// Avisa de lo que pasa con las ventanas (lo escucha el asistente)
function avisar(accion, ventana) {
    document.dispatchEvent(new CustomEvent("gtl:ventana", { detail: { accion, id: ventana.id } }));
}

function abrir(ventana) {
    if (!estaAbierta(ventana)) {
        const btn = document.createElement("button");
        btn.className = "task-window";

        const icono = document.createElement("img");
        icono.src = ventana.dataset.icon;
        icono.alt = "";
        btn.append(icono, ventana.dataset.taskLabel);

        btn.addEventListener("click", () => {
            if (ventana.hidden) {
                ventana.hidden = false;
                enfocar(ventana);
            } else if (ventana.classList.contains("active")) {
                minimizar(ventana);
            } else {
                enfocar(ventana);
            }
        });

        barraVentanas.append(btn);
        botonesTarea.set(ventana, btn);
    }

    ventana.hidden = false;
    enfocar(ventana);
    avisar("abrir", ventana);
}

function cerrar(ventana) {
    ventana.hidden = true;
    botonesTarea.get(ventana)?.remove();
    botonesTarea.delete(ventana);
    enfocarSiguiente();
    avisar("cerrar", ventana);
}

function minimizar(ventana) {
    ventana.hidden = true;
    enfocarSiguiente();
    avisar("minimizar", ventana);
}

function alternarMaximizar(ventana) {
    const maximizada = ventana.classList.toggle("maximized");
    const btn = ventana.querySelector(".btn-max");
    btn.textContent = maximizada ? "❐" : "□";
    btn.title = maximizada ? "Restaurar" : "Maximizar";
    avisar("maximizar", ventana);
}


/* ---------- Eventos de cada ventana ---------- */

ventanas.forEach((ventana) => {
    ventana.querySelector(".btn-min").addEventListener("click", () => minimizar(ventana));
    ventana.querySelector(".btn-max").addEventListener("click", () => alternarMaximizar(ventana));
    ventana.querySelector(".btn-close").addEventListener("click", () => cerrar(ventana));

    // Clic en cualquier parte de la ventana: traerla al frente
    ventana.addEventListener("pointerdown", () => enfocar(ventana));

    // Doble clic en la barra de título: maximizar / restaurar
    const barraTitulo = ventana.querySelector(".title-bar");
    barraTitulo.addEventListener("dblclick", (e) => {
        if (!e.target.closest("button")) alternarMaximizar(ventana);
    });

    hacerArrastrable(ventana, barraTitulo);
});


/* ---------- Arrastrar ---------- */

function hacerArrastrable(ventana, barraTitulo) {
    let moviendo = false;
    let difX = 0;
    let difY = 0;

    barraTitulo.addEventListener("pointerdown", (e) => {
        if (e.target.closest("button")) return;
        if (ventana.classList.contains("maximized")) return;

        moviendo = true;
        const rect = ventana.getBoundingClientRect();
        difX = e.clientX - rect.left;
        difY = e.clientY - rect.top;

        // Algunas ventanas se anclan con right/bottom en el CSS (Curriculum,
        // Contacto). Al arrastrar se pasan a left/top para que no se estiren.
        const escr = escritorio.getBoundingClientRect();
        ventana.style.left   = (rect.left - escr.left) + "px";
        ventana.style.top    = (rect.top - escr.top) + "px";
        ventana.style.right  = "auto";
        ventana.style.bottom = "auto";

        barraTitulo.setPointerCapture(e.pointerId);
    });

    barraTitulo.addEventListener("pointermove", (e) => {
        if (!moviendo) return;

        // Limita el movimiento para que la barra de título no salga de la pantalla
        const rect = escritorio.getBoundingClientRect();
        const x = Math.min(Math.max(e.clientX - rect.left - difX, 60 - ventana.offsetWidth), rect.width - 60);
        const y = Math.min(Math.max(e.clientY - rect.top - difY, 0), rect.height - 60);

        ventana.style.left = x + "px";
        ventana.style.top  = y + "px";
    });

    const soltar = () => { moviendo = false; };
    barraTitulo.addEventListener("pointerup", soltar);
    barraTitulo.addEventListener("pointercancel", soltar);
}


/* ---------- Iconos (escritorio y carpetas) ---------- */

// Doble clic (o un toque en pantallas táctiles, o Enter) activa el icono:
//   data-window="id"  → abre esa ventana
//   data-href="url"   → abre esa página (p. ej. el artículo de un proyecto)
//   data-recargar     → recarga la página (la Papelera: «vacía» la web entera)
function activarIcono(icono) {
    if (icono.hasAttribute("data-recargar")) {
        location.reload();
        return;
    }
    if (icono.hasAttribute("data-tetrico") && window.transicionTetrica) {   // «Habla con Gon» (tetrico.js)
        window.transicionTetrica(icono.dataset.href);
        return;
    }
    if (icono.dataset.href) {
        window.location.href = icono.dataset.href;
        return;
    }
    const ventana = document.getElementById(icono.dataset.window);
    if (!ventana) return;
    if (icono.hasAttribute("data-tarjeta") && !icono.dataset.imagen) return;   // la tarjeta aún se está dibujando
    if (icono.dataset.imagen) cargarEnVisor(ventana, icono);
    abrir(ventana);
}

// Visor compartido: pone la imagen del icono (data-imagen), su nombre y
// su descripción (data-alt), y vuelve al tamaño real
function cargarEnVisor(ventana, icono) {
    const nombre = icono.querySelector("span").textContent.trim();
    const foto = ventana.querySelector(".photo");
    foto.src = icono.dataset.imagen;
    foto.alt = icono.dataset.alt || nombre;

    ventana.querySelector(".visor-titulo").textContent = `${nombre} - Visor de imágenes`;
    ventana.dataset.taskLabel = nombre;
    const boton = botonesTarea.get(ventana);
    if (boton) boton.lastChild.textContent = nombre;

    const vista = ventana.querySelector(".photo-view");
    vista.dataset.zoom = 1;
    vista.style.removeProperty("--zoom");
    vista.scrollTo(0, 0);
    const barra = ventana.querySelector(".status-bar");
    barra.dataset.nombre = nombre;
    barra.textContent = nombre;
}

document.querySelectorAll(".desktop-icon, .file-icon").forEach((icono) => {
    icono.addEventListener("dblclick", () => activarIcono(icono));
    icono.addEventListener("pointerup", (e) => {
        if (e.pointerType === "touch") activarIcono(icono);
    });
    icono.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            activarIcono(icono);
        }
    });
});


/* ---------- Botón Inicio: menú Inicio ----------
   Lista de accesos a las ventanas (icono = su data-icon) y
   "Apagar...", que muestra una pantalla negra; clic para volver. */

const botonInicio = document.querySelector(".start-button");
const ENTRADAS_INICIO = [
    ["mainWindow",     "Bienvenida"],
    ["projectsWindow", "Mis proyectos"],
    ["cvWindow",       "Curriculum"],
    ["downloadWindow", "Descargar Curriculum"],
    ["langWindow",     "Idiomas"],
    ["contactWindow",  "Contacto"],
    ["internetWindow", "Internet"],
];

const menuInicio = document.createElement("div");
menuInicio.className = "menu-inicio";
menuInicio.hidden = true;
menuInicio.setAttribute("role", "menu");
menuInicio.innerHTML = '<div class="menu-inicio-banda"><b>GTL</b> Labs</div><div class="menu-inicio-lista"></div>';
const listaInicio = menuInicio.querySelector(".menu-inicio-lista");

function opcionInicio(icono, texto, accion) {
    const btn = document.createElement("button");
    btn.className = "menu-inicio-opcion";
    btn.setAttribute("role", "menuitem");
    const img = document.createElement("img");
    img.src = icono;
    img.alt = "";
    btn.append(img, texto);
    btn.addEventListener("click", () => {
        cerrarInicio();
        accion();
    });
    listaInicio.append(btn);
}

ENTRADAS_INICIO.forEach(([id, texto]) => {
    const ventana = document.getElementById(id);
    if (ventana) opcionInicio(ventana.dataset.icon, texto, () => abrir(ventana));
});
listaInicio.append(Object.assign(document.createElement("hr"), { className: "menu-inicio-separador" }));
// La portada (index.html): la página principal de GTL
opcionInicio("assets/img/icons/computer.ico", "Portada de GTL", () => { location.href = "index.html"; });
// Zona de desarrollador: para publicar entradas del blog (pide contraseña; dev/index.html)
opcionInicio("assets/img/icons/hoja.svg", "Zona de desarrollador", () => { location.href = "dev/index.html"; });
opcionInicio("assets/img/icons/computer.ico", "Apagar...", apagar);
document.querySelector(".taskbar").append(menuInicio);

function abrirInicio() {
    menuInicio.hidden = false;
    menuInicio.parentElement.classList.add("con-menu");
    botonInicio.classList.add("pulsado");
    botonInicio.setAttribute("aria-expanded", "true");
    listaInicio.querySelector("button").focus();
}

function cerrarInicio() {
    menuInicio.hidden = true;
    menuInicio.parentElement.classList.remove("con-menu");
    botonInicio.classList.remove("pulsado");
    botonInicio.setAttribute("aria-expanded", "false");
}

botonInicio.setAttribute("aria-haspopup", "menu");
botonInicio.setAttribute("aria-expanded", "false");
botonInicio.addEventListener("click", () => {
    menuInicio.hidden ? abrirInicio() : cerrarInicio();
});

document.addEventListener("pointerdown", (e) => {
    if (!menuInicio.hidden && !menuInicio.contains(e.target) && !botonInicio.contains(e.target)) cerrarInicio();
});

document.addEventListener("keydown", (e) => {
    if (menuInicio.hidden) return;
    if (e.key === "Escape") {
        cerrarInicio();
        botonInicio.focus();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const opciones = [...listaInicio.querySelectorAll("button")];
        const i = opciones.indexOf(document.activeElement);
        const paso = e.key === "ArrowDown" ? 1 : -1;
        opciones[(i + paso + opciones.length) % opciones.length].focus();
    }
});

/* ---------- Barrido CRT ----------
   Borra una pantalla negra a bloques: FILAS × COLUMNAS, fila a fila
   y de izquierda a derecha, recortándola con clip-path. Un bloque
   brillante (el "haz") marca por dónde va. */
function barridoCRT(pantalla, alTerminar) {
    const FILAS = 6, COLUMNAS = 8, MS_POR_BLOQUE = 16;
    const total = FILAS * COLUMNAS;
    const alto = 100 / FILAS, ancho = 100 / COLUMNAS;

    pantalla.classList.add("fuera");
    const haz = document.createElement("div");
    haz.className = "crt-haz";
    haz.style.width = ancho + "%";
    haz.style.height = alto + "%";
    pantalla.append(haz);

    const inicio = performance.now();
    function paso(ahora) {
        const n = Math.floor((ahora - inicio) / MS_POR_BLOQUE);  // bloques ya borrados
        if (n >= total) {
            alTerminar();
            return;
        }
        const fila = Math.floor(n / COLUMNAS), col = n % COLUMNAS;
        const y = fila * alto, y2 = y + alto, x = col * ancho;
        // Queda: el resto de la fila actual (desde x) y todas las filas de debajo
        pantalla.style.clipPath =
            `polygon(${x}% ${y}%, 100% ${y}%, 100% 100%, 0 100%, 0 ${y2}%, ${x}% ${y2}%)`;
        haz.style.left = x + "%";
        haz.style.top = y + "%";
        requestAnimationFrame(paso);
    }
    requestAnimationFrame(paso);
}

// Apagar: pantalla negra con unas líneas; un clic (o tecla) la quita
function apagar() {
    const pantalla = document.createElement("div");
    pantalla.className = "arranque apagado";
    pantalla.innerHTML = '<pre class="arranque-texto"></pre>';
    const texto = pantalla.firstChild;
    document.body.append(pantalla);

    const lineas = [
        'Guardando proyectos ........ <span class="ok">OK</span>',
        'Cerrando ventanas .......... <span class="ok">OK</span>',
        "Apagando GTL...",
        "",
        "<b>Gracias por la visita. Ya puedes cerrar esta pestaña.</b>",
        "(Haz clic o pulsa una tecla para volver a encender)",
    ];
    const temporizadores = lineas.map((linea, i) =>
        setTimeout(() => { texto.innerHTML += linea + "\n"; }, 150 + i * 180));

    function volver() {
        temporizadores.forEach(clearTimeout);
        document.removeEventListener("keydown", volver);
        barridoCRT(pantalla, () => pantalla.remove());
    }
    // Se escucha un instante después para que el propio clic no la cierre
    setTimeout(() => {
        pantalla.addEventListener("click", volver);
        document.addEventListener("keydown", volver);
    }, 300);
}


/* ---------- Ventana de proyectos ---------- */

const ventanaProyectos = document.getElementById("projectsWindow");
const estadoProyectos  = ventanaProyectos.querySelector(".status-bar");
const proyectos        = ventanaProyectos.querySelectorAll(".file-icon");
const textoEstado      = `${proyectos.length} objeto(s)`;

estadoProyectos.textContent = textoEstado;

// Los proyectos se abren con un solo clic, y al pasar el ratón por encima
// la carpeta se dibuja abierta
const CARPETA          = "assets/img/icons/carpeta.ico";
const CARPETA_ABIERTA  = "assets/img/icons/carpeta_abierta.ico";
new Image().src = CARPETA_ABIERTA;          // precargada: sin parpadeo al pasar

proyectos.forEach((proyecto) => {
    const nombre = proyecto.textContent.trim();
    const icono  = proyecto.querySelector("img");
    proyecto.addEventListener("click", () => activarIcono(proyecto));
    proyecto.addEventListener("mouseenter", () => { icono.src = CARPETA_ABIERTA; });
    proyecto.addEventListener("mouseleave", () => { icono.src = CARPETA; });
    proyecto.addEventListener("focus", () => {
        estadoProyectos.textContent = `${nombre} — clic para abrir`;
    });
    proyecto.addEventListener("blur", () => {
        estadoProyectos.textContent = textoEstado;
    });
});


/* ---------- Reloj de la barra de tareas ---------- */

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
    // Al pasar el ratón: la fecha completa ("jueves, 11 de diciembre de 2026")
    reloj.title = ahora.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

actualizarReloj();
setInterval(actualizarReloj, 1000);


/* ---------- Al cargar ---------- */

// Orden de apertura = orden de capas: Curriculum al fondo, la foto, Idiomas, Contacto
// (contacto, asoma por detrás de los proyectos), los proyectos (solo en
// pantallas grandes) y por último la bienvenida, que queda activa.
// En el móvil solo se abre la bienvenida: las demás se amontonarían una encima de otra
if (window.matchMedia("(min-width: 601px)").matches) {
    abrir(document.getElementById("cvWindow"));
    abrir(document.getElementById("downloadWindow"));
    abrir(document.getElementById("photoWindow"));
    abrir(document.getElementById("langWindow"));
    abrir(document.getElementById("contactWindow"));
    abrir(ventanaProyectos);
} else {
    ventanaProyectos.hidden = true;
}
abrir(document.getElementById("mainWindow"));

// escritorio.html#idVentana (desde los iconos de los artículos): abre esa ventana encima
const ventanaPedida = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
if (ventanaPedida && ventanaPedida.classList.contains("window")) abrir(ventanaPedida);


/* ---------- Asistente de consejos: Clippy ---------- */

// Consejos generales: «Siguiente consejo» los recorre en orden
const CONSEJOS = [
    "¡Hola! Parece que estás visitando GTL. ¿Quieres ver mis proyectos? Haz doble clic en «Mis proyectos».",
    "Puedes arrastrar las ventanas por su barra de título azul.",
    "Doble clic en la barra de título de una ventana para maximizarla.",
    "Mi Curriculum está a la derecha; su icono, debajo de Contacto.",
    "En «Contacto» (el sobre) tienes mis datos para escribirme.",
    "Pulsa el botón Start para ir a cualquier ventana desde el menú Inicio.",
    "Haz clic derecho en el fondo del escritorio para cambiar el fondo de pantalla.",
];

// Reacción a cada ventana al abrirla: animación + consejo
const REACCIONES = {
    projectsWindow: ["Searching",     "Aquí están todos mis proyectos. Haz clic en una carpeta para abrir su página."],
    downloadWindow: ["Save",          "¿Te llevas mi Curriculum? Pulsa «Descargar» y lo tendrás en PDF."],
    imagesWindow:   ["GetArtsy",      "Mis imágenes: mi foto, gatos, pájaros, escarcha… ¡doble clic para verlas!"],
    visorWindow:    ["LookUpLeft",    "En Ver puedes acercar o alejar la imagen."],
    miscWindow:     ["CheckingSomething", "Misceláneo: un poco de todo lo que no cabe en otro sitio."],
    photoWindow:    ["LookUpLeft",    "¡Esa foto es de quien hace esta web!"],
    cvWindow:       ["Writing",       "Este es mi Curriculum: formación, experiencia y habilidades."],
    langWindow:     ["Explain",       "Estos son los idiomas que hablo."],
    contactWindow: ["SendMail",      "¿Quieres escribirme? Aquí tienes mis datos de contacto."],
    internetWindow: ["Searching",     "¡El Buscador GTL! Pregúntale lo que quieras… de esta web, claro."],
    trashWindow:    ["EmptyTrash",    "La Papelera está vacía... de momento."],
    mainWindow:     ["Wave",          "¡Bienvenido otra vez a GTL!"],
};

// Otras acciones
const ANIM_CERRAR     = "GoodBye";
const ANIM_MINIMIZAR  = "LookDown";
const ANIM_MAXIMIZAR  = "GestureUp";
const ANIM_CONSEJO    = ["Explain", "Thinking", "GetAttention"];
const ANIM_TOQUE      = ["Congratulate", "GetTechy", "GetWizardy", "Alert", "CheckingSomething"];
const ANIM_REPOSO     = ["IdleAtom", "IdleEyeBrowRaise", "IdleFingerTap", "IdleHeadScratch",
                         "IdleRopePile", "IdleSideToSide", "IdleSnooze", "LookLeft", "LookRight"];
const REPOSO_CADA_MS  = 12000;

const asistente      = document.getElementById("asistente");
const textoAsistente = asistente.querySelector(".asistente-texto");
const clippy         = asistente.querySelector(".clippy");
let consejoActual = 0;
let temporizador  = null;   // fotograma pendiente de la animación en curso
let ultimoGesto   = Date.now();

const alAzar = (lista) => lista[Math.floor(Math.random() * lista.length)];

function decir(texto) {
    textoAsistente.textContent = texto;
}

// Reproduce una animación fotograma a fotograma (corta la que estuviera en curso)
function animar(nombre) {
    // Si ha explotado solo queda la hoja, que no se mueve
    if (asistente.classList.contains("explotado")) return;
    // De incógnito no se mueve: si no, las gafas se le caerían de la cara
    if (asistente.classList.contains("incognito")) return;
    const fotogramas = CLIPPY_ANIMACIONES[nombre];
    if (!fotogramas || asistente.hidden) return;
    clearTimeout(temporizador);
    ultimoGesto = Date.now();

    let i = 0;
    const paso = () => {
        const [duracion, x, y] = fotogramas[i];
        clippy.style.visibility = x < 0 ? "hidden" : "visible";
        if (x >= 0) clippy.style.backgroundPosition = `-${x}px -${y}px`;
        i += 1;
        if (i < fotogramas.length) temporizador = setTimeout(paso, duracion);
    };
    paso();
}

// Lo que toques en el escritorio cambia la animación de Clippy
document.addEventListener("gtl:ventana", (e) => {
    const { accion, id } = e.detail;
    if (accion === "abrir" && REACCIONES[id]) {
        const [anim, texto] = REACCIONES[id];
        animar(anim);
        decir(texto);
    } else if (accion === "cerrar") {
        animar(ANIM_CERRAR);
    } else if (accion === "minimizar") {
        animar(ANIM_MINIMIZAR);
    } else if (accion === "maximizar") {
        animar(ANIM_MAXIMIZAR);
    }
});

asistente.querySelector(".asistente-siguiente").addEventListener("click", () => {
    consejoActual = (consejoActual + 1) % CONSEJOS.length;
    decir(CONSEJOS[consejoActual]);
    animar(alAzar(ANIM_CONSEJO));
});

clippy.addEventListener("click", () => animar(alAzar(ANIM_TOQUE)));

// Easter egg: cada vez que lo cierras vuelve solo, cada vez más chafado:
//   1.º cierre → sube poco a poco desde abajo
//   2.º cierre → entra arrastrándose por la izquierda
//   3.º cierre → llega a saltitos por la izquierda «de incógnito» (gafas y bigote)
// Si lo cierras estando de incógnito, se va de verdad y la cuenta empieza de nuevo.
const FRASES_INCOGNITO = [
    "Hola… no soy Clippy, ¿eh? Soy otro clip. Uno que no molesta. Supongo.",
    "Ya sé que no cuela… pero déjame quedarme un ratito, ¿vale?",
    "Las gafas son para que no se note que he estado llorando.",
    "No hace falta que me cierres otra vez… ya me voy yo solo si quieres.",
    "Antes la gente me quería, ¿sabes? Bueno… no mucho. Pero algo.",
];
// Lo que dice (y cómo) al volver tras el 1.º y el 2.º cierre
const VUELTAS = [
    ["LookDown", "Ah… vale. Ya veo que molesto. Solo venía a ver si necesitabas algo…"],
    ["IdleHeadScratch", "Perdona, de verdad. Me quedo aquí en la esquinita sin hacer ruido."],
];
const ENTRADAS = ["subiendo", "desde-izquierda", "saltando"];
let cierres = 0;

asistente.querySelector(".asistente-cerrar").addEventListener("click", () => {
    clearTimeout(temporizador);
    asistente.hidden = true;
    asistente.classList.remove(...ENTRADAS);
    if (asistente.classList.contains("incognito")) {
        asistente.classList.remove("incognito");
        cierres = 0;
        return;
    }
    cierres += 1;
    const vez = Math.min(cierres, 3);
    setTimeout(() => {
        if (!asistente.hidden) return;          // ya ha vuelto por otro lado (Ayuda)
        if (vez === 3) {
            asistente.classList.add("incognito");
            clippy.style.visibility = "visible";
            clippy.style.backgroundPosition = "0 0";
            decir(FRASES_INCOGNITO[0]);
        } else {
            decir(VUELTAS[vez - 1][1]);
        }
        asistente.hidden = false;
        void asistente.offsetWidth;            // para que la animación empiece de cero
        asistente.classList.add(ENTRADAS[vez - 1]);
        if (vez < 3) animar(VUELTAS[vez - 1][0]);
    }, 1500);
});

asistente.addEventListener("animationend", (e) => {
    if (["clippy-sube", "clippy-entra", "clippy-saltitos"].includes(e.animationName)) {
        asistente.classList.remove(...ENTRADAS);
    }
});

clippy.addEventListener("click", () => {
    if (asistente.classList.contains("incognito")) decir(alAzar(FRASES_INCOGNITO.slice(1)));
});

// Easter egg: 20 clics seguidos (menos de 1,2 s entre uno y otro) y Clippy explota.
// Solo queda su hoja (un fotograma de «GoodBye» en el que ya no está el clip).
const CLICS_PARA_EXPLOTAR = 20;
const AVISOS_CLICS = {
    6: "Eh… ¿me estás pinchando a propósito?",
    11: "Oye, que eso duele un poco…",
    15: "Para, por favor. Me estoy calentando.",
    18: "¡En serio! ¡Que voy a explotar!",
};
const HOJA = "-2480px -2976px";
let clicsSeguidos = 0;
let ultimoClic = 0;

clippy.addEventListener("click", () => {
    if (asistente.classList.contains("explotado")) return;
    const ahora = Date.now();
    clicsSeguidos = ahora - ultimoClic < 1200 ? clicsSeguidos + 1 : 1;
    ultimoClic = ahora;
    if (AVISOS_CLICS[clicsSeguidos]) decir(AVISOS_CLICS[clicsSeguidos]);
    asistente.style.setProperty("--calor", Math.min(clicsSeguidos / CLICS_PARA_EXPLOTAR, 1));
    if (clicsSeguidos >= CLICS_PARA_EXPLOTAR) explotarClippy();
});

function explotarClippy() {
    clearTimeout(temporizador);
    asistente.classList.remove("incognito", ...ENTRADAS);
    asistente.classList.add("explotado");
    asistente.style.removeProperty("--calor");
    clippy.title = "Lo que queda de Clippy";
    clippy.setAttribute("aria-label", "La hoja de Clippy");

    const r = clippy.getBoundingClientRect();
    const sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!sinMovimiento) {
        const capa = document.querySelector(".capa-efectos") || document.body;
        const e = document.createElement("span");
        e.className = "explosion";
        e.style.setProperty("--ancho", "220px");
        e.style.left = r.left + r.width / 2 + "px";
        e.style.top = Math.max(r.top + r.height / 2, 180) + "px";
        e.addEventListener("animationend", () => e.remove());
        capa.append(e);
    }
    // Mientras dura el fogonazo no se ve nada; luego aparece la hoja sola
    clippy.style.visibility = "hidden";
    setTimeout(() => {
        clippy.style.backgroundPosition = HOJA;
        clippy.style.visibility = "visible";
    }, sinMovimiento ? 0 : 450);
}

// Si nadie toca nada, de vez en cuando hace algo por su cuenta
setInterval(() => {
    if (Date.now() - ultimoGesto >= REPOSO_CADA_MS) animar(alAzar(ANIM_REPOSO));
}, 2000);

decir(CONSEJOS[0]);
animar("Greeting");


/* ---------- Pantalla de arranque (tipo BIOS) ----------
   El <head> añade .con-arranque a <html> la primera vez por
   sesión. Aquí se escriben las líneas una a una y se quita;
   un clic o cualquier tecla la salta. */
(function arranque() {
    const raiz = document.documentElement;
    if (!raiz.classList.contains("con-arranque")) return;

    const pantalla = document.querySelector(".arranque");
    const texto    = pantalla.querySelector(".arranque-texto");
    const LINEAS = [
        ["<b>GTL BIOS v1.0</b>  ·  Gon Technical Laboratories", 0],
        ["", 40],
        ["Comprobando memoria ........ 640K <span class=\"ok\">OK</span>", 90],
        ["Detectando impresora 3D .... <span class=\"ok\">OK</span>", 90],
        ["Calibrando robots .......... <span class=\"ok\">OK</span>", 90],
        ["Soldando placas ............ <span class=\"ok\">OK</span>", 90],
        ["", 40],
        ["Iniciando escritorio...", 110],
    ];

    let terminado = false;
    const temporizadores = [];

    function terminar() {
        if (terminado) return;
        terminado = true;
        temporizadores.forEach(clearTimeout);
        try { sessionStorage.setItem("gtl-arranque", "1"); } catch (e) {}
        barridoCRT(pantalla, () => {
            raiz.classList.remove("con-arranque");
            pantalla.remove();
        });
        document.removeEventListener("keydown", terminar);
    }

    let espera = 60;
    LINEAS.forEach(([linea, pausa]) => {
        espera += pausa;
        temporizadores.push(setTimeout(() => { texto.innerHTML += linea + "\n"; }, espera));
    });
    temporizadores.push(setTimeout(terminar, espera + 320));

    pantalla.addEventListener("click", terminar);
    document.addEventListener("keydown", terminar);
})();


/* ---------- Easter egg: Mi PC se rompe ----------
   Cada clic en el icono Mi PC lo estropea un poco más (niveles
   1–9 en <body data-pc-roto>, con los efectos en style.css);
   al décimo, pantallazo azul. Una tecla o clic lo reinicia todo.
   Si se deja en paz 20 s, se recupera solo. */
(function miPcRoto() {
    const icono = document.querySelector('.desktop-icon[data-window="pcWindow"]');
    if (!icono) return;

    // [animación, frase, grito]: grito 0 = habla normal, 1–3 = cada vez más fuerte
    const FRASES = [
        null,
        ["LookDown",         "Eso es Mi PC. Todavía no hace nada… creo.", 0],
        ["IdleEyeBrowRaise", "¿Por qué sigues pinchando ahí?", 0],
        ["Processing",       "Oye… Mi PC va un poco lento, ¿no?", 0],
        ["Alert",            "¡EH! ¡QUE SE ESTÁ CALENTANDO!", 1],
        ["GetAttention",     "¡PARA! ¡QUE LO VAS A ROMPER!", 1],
        ["Alert",            "¡¡LAS VENTANAS!! ¡¡¿QUÉ LE HAS HECHO A LAS VENTANAS?!!", 2],
        ["GetAttention",     "¡¡¡DEJA DE TOCARLO!!! ¡¡¡QUE NO SÉ NI QUÉ HORA ES!!!", 2],
        ["Alert",            "¡¡¡AAAAAAAAH!!! ¡¡¡SE ESTÁ CAYENDO TODO!!!", 3],
        ["GetAttention",     "¡¡¡NOOOOOOOO!!! ¡¡¡SUELTA EL RATÓN AHORA MISMO!!!", 3],
    ];
    const ERRORES = [
        "Mi PC ha provocado un error de protección general en el módulo GTL.EXE.",
        "No se puede leer la unidad C:. ¿Desea Abortar, Reintentar o Ignorar?",
        "Memoria insuficiente para mostrar este mensaje de memoria insuficiente.",
        "El robot de sumo ha empujado al procesador fuera del dohyo.",
        "Se ha detectado café en el teclado.",
    ];

    let nivel = 0;
    let curacion = null;
    let reloj = null;
    let horaGuardada = "";

    /* Chispas, humo y explosiones (más cuanto más roto). La explosión es
       assets/img/efectos/explosion.png: 17 fotogramas de 175×249 en fila,
       animados con steps() en style.css (.explosion). */
    const sinMovimientoPc = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const capa = document.createElement("div");
    capa.className = "capa-efectos";
    capa.setAttribute("aria-hidden", "true");
    document.body.append(capa);
    let humareda = null;
    const azar = (min, max) => min + Math.random() * (max - min);

    function centroIcono() {
        const r = icono.querySelector("img").getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }

    function particula(clase, x, y, vars, duracion) {
        const p = document.createElement("span");
        p.className = clase;
        p.style.left = x + "px";
        p.style.top = y + "px";
        p.style.animationDuration = duracion + "ms";
        Object.entries(vars).forEach(([k, v]) => p.style.setProperty(k, v));
        p.addEventListener("animationend", () => p.remove());
        capa.append(p);
    }

    function chispas(cuantas) {
        const { x, y } = centroIcono();
        for (let i = 0; i < cuantas; i++) {
            const angulo = azar(-Math.PI, 0);          // hacia arriba y a los lados
            const fuerza = azar(30, 70 + nivel * 12);
            particula("chispa", x + azar(-8, 8), y + azar(-8, 8), {
                "--dx": `${Math.cos(angulo) * fuerza}px`,
                "--dy": `${Math.sin(angulo) * fuerza}px`,
                "--cae": `${azar(20, 60)}px`,
            }, azar(450, 800));
        }
    }

    function humo(cuantos) {
        const { x, y } = centroIcono();
        for (let i = 0; i < cuantos; i++) {
            const t = azar(18, 26 + nivel * 3);
            particula("humo", x + azar(-14, 14), y + azar(-10, 4), {
                "--t": `${t}px`,
                "--dx": `${azar(-30, 30)}px`,
                "--sube": `${azar(70, 140)}px`,
                "--gris": Math.round(azar(60, 140)),
            }, azar(1400, 2400));
        }
    }

    function explosion(x, y, ancho) {
        // Que no se salga de la pantalla (Mi PC está en la esquina)
        const alto = ancho * 249 / 175;
        x = Math.min(Math.max(x, ancho / 2), window.innerWidth - ancho / 2);
        y = Math.min(Math.max(y, alto * 0.55), window.innerHeight - alto * 0.45);
        const e = document.createElement("span");
        e.className = "explosion";
        e.style.setProperty("--ancho", `${Math.round(ancho)}px`);
        e.style.left = x + "px";
        e.style.top = y + "px";
        e.addEventListener("animationend", () => e.remove());
        capa.append(e);
    }

    function efectos() {
        if (sinMovimientoPc) return;
        chispas(4 + nivel * 3);
        if (nivel >= 2) humo(nivel - 1);
        const { x, y } = centroIcono();
        if (nivel >= 4) explosion(x + azar(-30, 30), y + azar(-30, 20), 50 + nivel * 10);
        if (nivel >= 7) explosion(azar(80, window.innerWidth - 80), azar(80, window.innerHeight - 120), azar(90, 150));
        if (nivel === 9) {
            for (let i = 0; i < 3; i++) {
                setTimeout(() => explosion(azar(80, window.innerWidth - 80), azar(80, window.innerHeight - 120), azar(120, 200)), 150 + i * 220);
            }
        }
        // Desde el 4, el icono echa humo sin parar (cada vez más seguido)
        if (nivel >= 4) {
            clearInterval(humareda);
            humareda = setInterval(() => { humo(1); if (nivel >= 6) chispas(2); }, Math.max(250, 900 - nivel * 80));
        }
    }
    const relojEl = document.getElementById("clock");

    function errorFlotante(i, x, y) {
        // Nunca encima de Mi PC (para poder seguir pinchando): a su derecha o,
        // si no cabe (pantallas estrechas), por debajo
        const r = icono.getBoundingClientRect();
        const ancho = Math.min(360, window.innerWidth - 20);
        const libre = r.right + 24;
        if (x < libre) {
            if (libre + ancho <= window.innerWidth - 10) x = libre;
            else { x = Math.min(x, window.innerWidth - ancho - 10); y = Math.max(y, r.bottom + 24); }
        }
        const d = document.createElement("div");
        d.className = "window dialogo active error-pc";
        d.setAttribute("role", "alertdialog");
        d.style.left = x + "px";
        d.style.top = y + "px";
        d.innerHTML =
            '<div class="title-bar"><span class="title-bar-text">Mi PC</span>' +
            '<div class="window-buttons"><button class="btn-close" title="Cerrar">×</button></div></div>' +
            '<div class="dialogo-cuerpo"><span class="icono-error" aria-hidden="true">×</span>' +
            '<div class="dialogo-texto"><p></p></div></div>' +
            '<div class="dialogo-botones"><button class="boton-95">Aceptar</button></div>';
        d.querySelector("p").textContent = ERRORES[i % ERRORES.length];
        d.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => d.remove()));
        document.body.append(d);
    }

    function aplicar() {
        document.body.dataset.pcRoto = nivel;

        // Nivel 6: cada ventana visible se tuerce un poco, a su manera
        if (nivel === 6) {
            document.querySelectorAll(".window:not([hidden])").forEach((v) => {
                v.style.setProperty("--torcido", `${(Math.random() * 6 - 3).toFixed(1)}deg`);
            });
        }
        // Nivel 7: el reloj se vuelve loco
        if (nivel === 7 && relojEl && !reloj) {
            horaGuardada = relojEl.textContent;
            reloj = setInterval(() => {
                relojEl.textContent = Math.random() < 0.5 ? "??:??"
                    : `${Math.floor(Math.random() * 99)}:${String(Math.floor(Math.random() * 99)).padStart(2, "0")}`;
            }, 180);
        }
        // Nivel 8: los iconos del escritorio se caen
        if (nivel === 8) {
            document.querySelectorAll(".desktop-icon").forEach((ic) => {
                ic.style.setProperty("--caida", `${Math.round(Math.random() * 40 + 10)}px`);
                ic.style.setProperty("--giro-caida", `${Math.round(Math.random() * 50 - 25)}deg`);
            });
        }
        // Nivel 5: un error. Nivel 9: una cascada de errores
        if (nivel === 5) errorFlotante(0, window.innerWidth / 2 - 180, window.innerHeight / 3);
        if (nivel === 9) {
            const inicio = icono.getBoundingClientRect().right + 24;   // empieza a la derecha de Mi PC
            for (let i = 0; i < 14; i++) {
                setTimeout(() => errorFlotante(i + 1, inicio + i * 26, 30 + i * 22), i * 70);
            }
        }

        const frase = FRASES[nivel];
        if (frase) {
            // Si estaba escondido, vuelve para gritar
            if (frase[2] && asistente.hidden) asistente.hidden = false;
            if (frase[2]) asistente.dataset.grito = frase[2];
            else delete asistente.dataset.grito;
            animar(frase[0]);
            decir(frase[1]);
        }
    }

    function curar() {
        nivel = 0;
        delete document.body.dataset.pcRoto;
        delete asistente.dataset.grito;
        clearInterval(humareda);
        capa.replaceChildren();
        humareda = null;
        clearInterval(reloj);
        reloj = null;
        document.querySelectorAll(".error-pc").forEach((d) => d.remove());
        document.querySelectorAll(".window").forEach((v) => v.style.removeProperty("--torcido"));
        document.querySelectorAll(".desktop-icon").forEach((ic) => {
            ic.style.removeProperty("--caida");
            ic.style.removeProperty("--giro-caida");
        });
        if (relojEl && horaGuardada) relojEl.textContent = horaGuardada;
        horaGuardada = "";
    }

    function pantallazoAzul() {
        clearTimeout(curacion);
        const pantalla = document.createElement("div");
        pantalla.className = "pantallazo-azul";
        pantalla.setAttribute("role", "alert");
        pantalla.innerHTML =
            '<div class="pa-caja">' +
            '<p class="pa-titulo"><span>GTL</span></p>' +
            "<p>Se ha producido una excepción fatal 0E en 0028:C0FFEE42 en VxD MIPC(01) +\n" +
            "00010E36. Se cerrará la aplicación actual.</p>" +
            "<p>*  Pulse cualquier tecla para terminar la aplicación actual.\n" +
            "*  Pulse CTRL+ALT+SUPR para reiniciar el equipo. Perderá\n" +
            "   toda la información no guardada en todas las aplicaciones.\n" +
            "*  Deje de hacer clic en Mi PC.</p>" +
            '<p class="pa-centro">Pulse cualquier tecla para continuar <span class="pa-cursor">_</span></p>' +
            "</div>";
        document.body.append(pantalla);

        function reiniciar() {
            document.removeEventListener("keydown", reiniciar);
            curar();
            pantalla.style.background = "#000";
            pantalla.textContent = "";
            barridoCRT(pantalla, () => {
                pantalla.remove();
                animar("Wave");
                decir("Uf. Ya está. Mejor no vuelvas a tocar Mi PC, ¿vale?");
            });
        }
        // Un instante después, para que el propio clic no lo cierre
        setTimeout(() => {
            pantalla.addEventListener("click", reiniciar);
            document.addEventListener("keydown", reiniciar);
        }, 400);
    }

    icono.addEventListener("click", () => {
        if (nivel >= 10) return;
        nivel += 1;
        clearTimeout(curacion);
        if (nivel === 10) {
            // Última explosión, grande, y luego el pantallazo azul
            if (sinMovimientoPc) { pantallazoAzul(); return; }
            const { x, y } = centroIcono();
            chispas(40);
            explosion(x, y, 320);
            setTimeout(pantallazoAzul, 700);
            return;
        }
        aplicar();
        efectos();
        curacion = setTimeout(() => {
            curar();
            decir("Parece que Mi PC se ha recuperado. Menos mal.");
        }, 20000);
    });
})();
