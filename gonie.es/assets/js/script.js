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
function activarIcono(icono) {
    if (icono.dataset.href) {
        window.location.href = icono.dataset.href;
        return;
    }
    const ventana = document.getElementById(icono.dataset.window);
    if (!ventana) return;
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
abrir(document.getElementById("cvWindow"));
abrir(document.getElementById("downloadWindow"));
abrir(document.getElementById("photoWindow"));
abrir(document.getElementById("langWindow"));
abrir(document.getElementById("contactWindow"));
if (window.matchMedia("(min-width: 601px)").matches) {
    abrir(ventanaProyectos);
} else {
    ventanaProyectos.hidden = true;
}
abrir(document.getElementById("mainWindow"));

// index.html#idVentana (desde los iconos de los artículos): abre esa ventana encima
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
    imagesWindow:   ["GetArtsy",      "Mis imágenes: fotos de gatos, pájaros, escarcha… ¡doble clic para verlas!"],
    visorWindow:    ["LookUpLeft",    "En Ver puedes acercar o alejar la imagen."],
    miscWindow:     ["CheckingSomething", "Misceláneo: un poco de todo lo que no cabe en otro sitio."],
    photoWindow:    ["LookUpLeft",    "¡Esa foto es de quien hace esta web!"],
    cvWindow:       ["Writing",       "Este es mi Curriculum: formación, experiencia y habilidades."],
    langWindow:     ["Explain",       "Estos son los idiomas que hablo."],
    contactWindow: ["SendMail",      "¿Quieres escribirme? Aquí tienes mis datos de contacto."],
    internetWindow: ["Searching",     "Internet está en obras: pronto habrá algo aquí."],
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

asistente.querySelector(".asistente-cerrar").addEventListener("click", () => {
    clearTimeout(temporizador);
    asistente.hidden = true;
});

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
