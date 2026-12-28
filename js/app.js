import { CONFIG } from './config.js';
import { capitulosDe } from './preguntas.js';
import { PALETAS, urlBaldosa } from './baldosas.js';
import { cargar, guardar, fusionar, contestada, vacia, apuntarBorrador, leerAjuste, ponerAjuste } from './almacen.js';
import { componerLibro, leerCopia, esc } from './lectura.js';
import { dictar, grabar, prepararFoto, hayDictado, hayGrabadora, minutos } from './medios.js';
import { crearLector } from './lector.js';

const libro = document.documentElement.dataset.libro;
const leyendo = new URLSearchParams(location.search).has('leer'); // el libro que te han mandado, solo para leer
const sitio = leyendo ? `recibido-${libro}` : libro; // se guardan aparte: lo recibido no se mezcla con lo escrito aquí
const yo = CONFIG[libro];
const pal = PALETAS[libro];
const capitulos = capitulosDe(libro);
const preguntas = capitulos.flatMap((c) => c.preguntas);
const porId = new Map(preguntas.map((q) => [q.id, q]));
const azulejos = capitulos.map((c) => urlBaldosa(c.i, pal, 96));

const $ = (s, d = document) => d.querySelector(s);
const hoja = $('#hoja'), aviso = $('#aviso');
let respuestas = new Map();
let escena = null;
let vista = '';
let cerrarVista = null; // guarda y para micrófonos al salir de una pregunta
let sinGuardar = false;
let ultimaGrabacion = null; // promesa: se cumple cuando la voz ya está guardada

const de = (id) => respuestas.get(id) || vacia(id);
const pideCalma = matchMedia('(prefers-reduced-motion: reduce)').matches;
let quieto = pideCalma && !leerAjuste('todos', 'animado');
const hecha = (q) => contestada(respuestas.get(q.id));
const cuantas = (c) => c.preguntas.filter(hecha).length;
const total = () => preguntas.filter(hecha).length;
const ir = (h) => { location.hash = h; };
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const lector = leyendo ? crearLector({ sitio, yo, preguntas, capitulos, de, hecha, pintar, escena: () => escena, hoja }) : null;
const ICONO = {
  micro: '<path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3ZM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  disco: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.6" fill="currentColor" stroke="none"/>',
  parar: '<rect x="6.5" y="6.5" width="11" height="11" rx="1.5" fill="currentColor" stroke="none"/>',
  foto: '<path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4Z"/><circle cx="12" cy="13" r="3.4"/>',
};
const icono = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONO[n]}</svg>`;

/* ---------- avisos ---------- */
let relojAviso;
function avisar(texto, seg = 5) {
  (document.querySelector('dialog[open]') || document.body).append(aviso); // por encima de la ventana abierta
  aviso.textContent = texto;
  aviso.classList.add('ver');
  clearTimeout(relojAviso);
  relojAviso = setTimeout(() => aviso.classList.remove('ver'), seg * 1000);
}

/* ---------- guardar ---------- */
async function salvar(r) {
  r.t = Date.now();
  respuestas.set(r.id, r);
  try {
    await guardar(sitio, r);
    sinGuardar = false;
    return true;
  } catch (e) {
    console.error(e);
    sinGuardar = true;
    avisar('Este navegador no está dejando guardar. Pulsa Mandar antes de cerrar la página, para no perder nada.', 12);
    return false;
  }
}
function ponerBaldosa(id) {
  const q = porId.get(id), puesta = hecha(q);
  escena?.baldosa(q.n, puesta);
  rotularBarra();
  if (puesta && !leerAjuste(libro, 'primera')) {
    ponerAjuste(libro, 'primera', true);
    avisar('Cada respuesta pone una baldosa en el suelo. Entre todas hacen el de tu casa.', 8);
  }
}
addEventListener('beforeunload', (e) => { if (sinGuardar) e.preventDefault(); });

/* ---------- encuadre: qué parte de la pantalla le queda al 3D ---------- */
function repartir(seg) {
  const vw = innerWidth, vh = innerHeight, ancho = matchMedia('(min-width: 900px)').matches;
  if (vista === 'regalo') return escena?.zona({ x: 0, y: 40, w: vw, h: Math.max(240, vh - 40 - (hoja.offsetHeight || 200)) }, seg);
  if (ancho) return escena?.zona({ x: 0, y: 56, w: Math.max(320, vw - hoja.offsetWidth), h: vh - 56 }, seg);
  const alto = parseFloat(getComputedStyle(document.body).getPropertyValue('--escena')) || 40;
  escena?.zona({ x: 0, y: 54, w: vw, h: (alto / 100) * vh - 54 }, seg);
}
addEventListener('resize', () => repartir(0));

// «Mandar» aparece cuando ya hay algo que mandar.
function rotularBarra() { $('[data-ir="mandar"]').hidden = leyendo || !total(); }

function pintar(nombre, html, { cap = 0 } = {}) {
  vista = nombre;
  document.body.dataset.vista = nombre;
  hoja.style.setProperty('--azulejo', `url(${azulejos[cap]})`);
  hoja.innerHTML = html;
  hoja.scrollTop = 0;
  scrollTo(0, 0);
  rotularBarra();
  repartir();
  if (document.activeElement !== document.body || nombre !== 'regalo') $('h1', hoja)?.focus({ preventScroll: true });
}

/* ---------- vistas ---------- */
function verRegalo() {
  pintar('regalo', `
    <h1 tabindex="-1">Para ${esc(yo.nombre.toLowerCase())}</h1>
    <button class="grande" id="abrir">Abrir el regalo</button>`);
  rotularMovimiento();
  escena?.mostrarRegalo();
  let abierto = false;
  verRegalo.abrir = async () => {
    if (abierto) return;
    abierto = true;
    $('#abrir').disabled = true;
    hoja.classList.add('fuera');
    ponerAjuste(libro, 'abierto', true);
    const fin = escena?.abrirRegalo();
    await Promise.race([fin, new Promise((ok) => setTimeout(ok, 2600))]);
    hoja.classList.remove('fuera');
    if (location.hash === '#dedicatoria') mostrar(); else ir('dedicatoria');
  };
  $('#abrir').onclick = verRegalo.abrir;
}

function verDedicatoria() {
  pintar('dedicatoria', `
    <h1 tabindex="-1">${esc(yo.nombre)}:</h1>
    <div class="lectura">${yo.dedicatoria.map((p) => `<p>${esc(p)}</p>`).join('')}<p class="firma">${esc(CONFIG.firma)}</p></div>
    <div class="pie"><button class="grande" data-ir="capitulo/${capitulos[0].id}">Abrir el libro</button></div>`);
  escena?.portada();
}

function verVuelta() {
  const n = total(), ultima = porId.get(leerAjuste(sitio, 'ultima')) || preguntas[0];
  pintar('vuelta', `
    <h1 tabindex="-1">Hola otra vez, ${esc(yo.nombre.toLowerCase())}</h1>
    <div class="lectura"><p>${n ? `Llevas ${plural(n, 'respuesta', 'respuestas')}. ` : ''}Te quedaste aquí:</p>
    <p class="cita">${esc(ultima.t)}</p></div>
    <div class="pie"><button class="grande" data-ir="${ultima.id}">Seguir</button></div>`, { cap: ultima.cap });
  escena?.portada();
}

function verCapitulo(c) {
  const n = cuantas(c), lista = leyendo ? c.preguntas.filter(hecha) : c.preguntas;
  const sig = leyendo ? lector.primera(lista) : c.preguntas.find((q) => !hecha(q)) || c.preguntas[0];
  pintar('capitulo', `
    <p class="donde">Capítulo ${c.i + 1} de ${capitulos.length}</p>
    <h1 tabindex="-1">${esc(c.titulo)}</h1>
    <div class="lectura"><p>${esc(c.intro)}</p></div>
    ${!leyendo && !total() ? '<p class="pista">Las preguntas salen de una en una. Escribes o hablas, y tocas Siguiente. Se guarda solo, y la que no te apetezca te la saltas.</p>' : ''}
    ${sig ? `<div class="pie"><button class="grande" data-ir="${sig.id}">${leyendo ? 'Leer este capítulo' : n ? 'Seguir' : 'Empezar'}</button></div>
    ${!total() ? '' : `<details class="otras"><summary>Elegir una pregunta</summary><ul class="preguntas" style="--azulejo:url(${azulejos[c.i]})">${lista.map((q) =>
      `<li><button data-ir="${q.id}"><i class="${hecha(q) ? 'puesta' : ''}"></i><span>${esc(q.t)}${hecha(q) && !leyendo ? ' <small>(contestada)</small>' : ''}</span></button></li>`).join('')}</ul></details>`}` : '<p class="pista">Este capítulo está en blanco todavía.</p>'}`, { cap: c.i });
  escena?.capitulo(c.i);
}

function verIndice() {
  pintar('indice', `
    <h1 tabindex="-1">Capítulos</h1>
    <ol class="indice">${capitulos.map((c) => { const n = cuantas(c); return `<li><button data-ir="capitulo/${c.id}" ${leyendo && !n ? 'disabled' : ''}><i class="${n ? 'puesta' : ''}" style="--azulejo:url(${azulejos[c.i]})"></i><span>${esc(c.titulo)}</span><small>${n} de ${c.preguntas.length}</small></button></li>`; }).join('')}</ol>
    <div class="pie"><button class="linea" data-abrir="leer">Leer o imprimir el libro</button></div>
    ${leyendo ? '' : `<details class="otras"><summary>He cambiado de móvil o de ordenador</summary>
      <p class="pista">Si me mandaste tu libro, pídeme el archivo y ábrelo aquí: vuelve todo lo que habías escrito.</p>
      <label class="boton" for="traer">Abrir el archivo de mi libro</label><input type="file" id="traer"></details>`}`);
  if (!leyendo) $('#traer').onchange = recuperar;
  escena?.suelo();
}

/* ---------- mandar el libro ---------- */
const BLOQUE_MANDAR = '<button class="grande enviar" id="mandar" disabled>Preparando tu libro…</button><div id="ayuda" class="pista" role="status"></div>';

function verMandar() {
  pintar('mandar', `
    <h1 tabindex="-1">Mándame tu libro</h1>
    <div class="lectura"><p>${total() === 1 ? 'Va tu respuesta' : `Van tus ${total()} respuestas`}, con las fotos y la voz. Me lo puedes mandar aunque esté a medias, y todas las veces que quieras.</p></div>
    ${BLOQUE_MANDAR}`);
  escena?.suelo();
  prepararEnvio('Mandar mi libro');
}

function verDescanso(c) {
  const sig = capitulos[c.i + 1];
  if (!cuantas(c)) return location.replace(`#capitulo/${sig.id}`); // se lo ha saltado entero
  pintar('descanso', `
    <h1 tabindex="-1">Capítulo terminado</h1>
    <div class="lectura"><p>«${esc(c.titulo)}» ya está. Mándame lo que llevas y lo voy leyendo.</p></div>
    ${BLOQUE_MANDAR}
    <div class="pie"><button class="linea" data-ir="capitulo/${sig.id}">Seguir contestando</button></div>`, { cap: c.i });
  escena?.suelo();
  escena?.confeti(0, 1, 0, 0.8);
  prepararEnvio('Mandar lo que llevo');
}

function verFinal() {
  if (!total()) return verVuelta();
  pintar('final', `
    <h1 tabindex="-1">Última página</h1>
    <div class="lectura"><p>Gracias por contármelo. Mándame el libro, que tengo muchas ganas de leerte.</p><p class="firma">${esc(CONFIG.firma)}</p></div>
    ${BLOQUE_MANDAR}
    <div class="pie"><button class="linea" data-ir="indice">Volver a los capítulos</button></div>`, { cap: 11 });
  escena?.suelo();
  escena?.confeti(0, 1, 0, 1.6);
  prepararEnvio('Mandar mi libro');
}

async function archivoLibro() {
  await ultimaGrabacion;
  const html = await componerLibro(datosLibro({ suelto: true }));
  const h = new Date(), f = [h.getFullYear(), h.getMonth() + 1, h.getDate()].map((x) => String(x).padStart(2, '0')).join('-');
  return new File([html], `libro-de-${libro}-${f}.html`, { type: 'text/html' });
}

// El archivo se monta al entrar en la pantalla: el móvil solo deja compartir justo después del toque.
async function prepararEnvio(rotulo) {
  const b = $('#mandar'), ayuda = $('#ayuda');
  b.disabled = true;
  try {
    const a = await archivoLibro();
    if (!b.isConnected) return;
    const compartir = !!navigator.canShare?.({ files: [a] });
    ayuda.textContent = compartir ? 'Toca el botón, elige WhatsApp y búscame.' : '';
    b.textContent = rotulo;
    b.onclick = async () => {
      if (!compartir) return descargar(a, ayuda);
      try {
        await navigator.share({ files: [a], title: yo.titulo });
        ayuda.textContent = 'Listo. Cuando escribas más, me lo mandas otra vez igual.';
      } catch (e) { if (e.name !== 'AbortError') descargar(a, ayuda); } // si cierra el menú sin elegir, no pasa nada
    };
  } catch (e) {
    console.error(e);
    if (!b.isConnected) return;
    b.textContent = 'Volver a intentarlo';
    b.onclick = () => { b.textContent = 'Preparando tu libro…'; prepararEnvio(rotulo); };
    ayuda.textContent = 'No he podido preparar el libro. Tus respuestas siguen guardadas.';
  }
  b.disabled = false;
}

function descargar(a, ayuda) {
  const u = URL.createObjectURL(a), e = document.createElement('a');
  e.href = u; e.download = a.name; e.click();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
  ayuda.innerHTML = `<p>Tu libro ya está en la carpeta Descargas. Ahora:</p><ol><li>Abre WhatsApp o tu correo y búscame.</li><li>Adjunta el archivo <b>${esc(a.name)}</b>.</li></ol>`;
}

async function recuperar(e) {
  const a = e.target.files[0];
  e.target.value = '';
  if (!a) return;
  try {
    const x = await leerCopia(a);
    if (x.libro !== libro) throw new Error(`Este es el libro de ${CONFIG[x.libro].nombre.toLowerCase()}, no el tuyo.`);
    const nuevas = await fusionar(sitio, respuestas, x.respuestas.filter((r) => porId.has(r.id)));
    nuevas.forEach((r) => ponerBaldosa(r.id));
    mostrar();
    avisar(nuevas.length ? `He recuperado ${plural(nuevas.length, 'respuesta', 'respuestas')}.` : 'Ya lo tenías todo aquí.', 7);
  } catch (err) { avisar(err.message || 'No he podido leer ese archivo.', 9); }
}


/* ---------- la pregunta ---------- */
const HABLAR = 'Contarlo hablando', GRABAR = 'Grabar mi voz';
function verPregunta(q) {
  const c = capitulos[q.cap];
  const r = structuredClone({ ...de(q.id), fotos: [], audios: [] });
  r.fotos = [...de(q.id).fotos];
  r.audios = [...de(q.id).audios];
  const ant = preguntas[q.n - 1], sig = preguntas[q.n + 1];
  const irAnt = ant ? (ant.cap === q.cap ? ant.id : `capitulo/${c.id}`) : `capitulo/${c.id}`;
  const irSig = !sig ? 'final' : sig.cap === q.cap ? sig.id : `descanso/${c.id}`;
  ponerAjuste(sitio, 'ultima', q.id);

  // A la vista, solo escribir o hablar. Lo demás va plegado en «Otras formas de contestar».
  const conVoz = q.tipo !== 'rapidas', esFoto = q.tipo === 'foto';
  const boton = (id, ico, txt, clase = '') => `<button id="${id}" class="${clase}" aria-pressed="false">${icono(ico)}<span>${txt}</span></button>`;
  const hablar = !conVoz ? '' : hayDictado ? boton('dictar', 'micro', HABLAR, 'hablar') : hayGrabadora ? boton('grabar', 'micro', HABLAR, 'hablar') : '';
  const entrada = '<input type="file" id="foto" accept="image/*" multiple>';
  const extras = [
    hayGrabadora && !hablar.includes('id="grabar"') ? boton('grabar', 'disco', GRABAR) : '',
    esFoto ? '' : `<label class="boton" for="foto">${icono('foto')}<span>Añadir una foto</span></label>${entrada}`,
    q.tipo === 'larga' ? `<label class="persona"><input type="checkbox" id="persona" ${r.persona ? 'checked' : ''}><span>Esta prefiero contártela en persona</span></label>` : '',
  ].join('');
  pintar('pregunta', `
    <p class="donde">${esc(c.titulo)}, ${q.j + 1} de ${c.preguntas.length}</p>
    <h1 id="t" tabindex="-1">${esc(q.t)}</h1>
    ${q.p ? `<p class="pista">${esc(q.p)}</p>` : ''}
    ${conVoz ? '' : `<div class="campos">${q.campos.map((n, i) => `<label for="c${i}">${esc(n)}<input id="c${i}" data-campo="${i}" value="${esc(r.campos[i] || '')}" autocomplete="off"></label>`).join('')}</div>`}
    <div id="audios" class="audios"></div>
    <div id="fotos" class="fotos"></div>
    ${esFoto ? `<label class="subir" for="foto">${icono('foto')}<span>Elegir o hacer una foto</span></label>${entrada}` : ''}
    ${conVoz ? `<textarea id="texto" aria-labelledby="t" rows="${esFoto ? 3 : 6}" placeholder="${esFoto ? 'Qué se ve, quién sale, cuándo fue…' : 'Escribe aquí…'}">${esc(r.texto)}</textarea>` : ''}
    ${hablar}
    ${extras ? `<details class="otras" ${r.persona ? 'open' : ''}><summary>Otras formas de contestar</summary><div class="utiles">${extras}</div></details>` : ''}
    <nav class="pasar" aria-label="Pasar de pregunta">
      <button class="linea" data-ir="${irAnt}">Atrás</button>
      <span id="estado" role="status"></span>
      <button class="grande" data-ir="${irSig}">${!sig ? 'Terminar' : 'Siguiente'}</button>
    </nav>`, { cap: q.cap });
  escena?.capitulo(q.cap);

  const estado = $('#estado');
  let pendiente = 0, tocado = false, parar = null, grabadora = null, viva = true;
  const urls = [];

  const ya = async () => {
    clearTimeout(pendiente);
    pendiente = 0;
    if (!tocado) return;
    tocado = false;
    const bien = await salvar(r);
    if (viva) estado.textContent = bien ? 'Guardado' : 'Sin guardar';
  };
  const cambiar = () => {
    tocado = true;
    r.t = Date.now();
    apuntarBorrador(sitio, r);
    estado.textContent = 'Guardando…';
    clearTimeout(pendiente);
    pendiente = setTimeout(ya, 600);
  };

  const texto = $('#texto');
  const crecer = () => { if (texto && !CSS.supports('field-sizing', 'content')) { texto.style.height = 'auto'; texto.style.height = texto.scrollHeight + 4 + 'px'; } };
  if (texto) { crecer(); texto.addEventListener('input', () => { r.texto = texto.value; crecer(); cambiar(); }); }
  hoja.querySelectorAll('[data-campo]').forEach((i) => i.addEventListener('input', () => { r.campos[i.dataset.campo] = i.value; cambiar(); }));
  hoja.querySelectorAll('textarea,input').forEach((i) => {
    i.addEventListener('focus', () => escena?.ritmo(true));
    i.addEventListener('blur', () => { escena?.ritmo(false); ya().then(() => ponerBaldosa(q.id)); });
  });
  $('#persona')?.addEventListener('change', (e) => { r.persona = e.target.checked; cambiar(); ya().then(() => ponerBaldosa(q.id)); });

  const adjuntos = () => {
    urls.splice(0).forEach(URL.revokeObjectURL);
    const enlace = (b) => { const u = URL.createObjectURL(b); urls.push(u); return u; };
    $('#fotos').innerHTML = r.fotos.map((f) => `<figure><img src="${enlace(f.blob)}" alt="Foto que has añadido"><button data-quitar="fotos" data-id="${esc(f.id)}">Quitar</button></figure>`).join('');
    $('#audios').innerHTML = r.audios.map((a) => `<div><audio controls preload="metadata" src="${enlace(a.blob)}"></audio><span>${minutos(a.seg || 0)}</span><button data-quitar="audios" data-id="${esc(a.id)}">Quitar</button></div>`).join('');
    hoja.querySelectorAll('[data-quitar]').forEach((b) => (b.onclick = () => {
      const que = b.dataset.quitar;
      if (!confirm(que === 'fotos' ? '¿Quitar esta foto?' : '¿Borrar esta grabación? No se puede recuperar.')) return;
      r[que] = r[que].filter((x) => x.id !== b.dataset.id);
      cambiar(); ya().then(() => ponerBaldosa(q.id)); adjuntos();
    }));
  };
  adjuntos();

  $('#foto').addEventListener('change', async (e) => {
    for (const a of e.target.files) {
      try { r.fotos.push(await prepararFoto(a)); } catch { avisar(`No he podido abrir «${a.name}». Prueba con una foto en JPG o PNG.`, 8); }
    }
    e.target.value = '';
    cambiar(); await ya(); ponerBaldosa(q.id);
    if (viva) { adjuntos(); $('#fotos').lastElementChild?.scrollIntoView({ block: 'nearest' }); }
  });

  const bDictar = $('#dictar'), bGrabar = $('#grabar');
  const rotular = (b, on, ico, txt) => { b.setAttribute('aria-pressed', on); b.innerHTML = icono(ico) + `<span>${txt}</span>`; };
  if (bDictar) bDictar.onclick = () => {
    if (parar) return parar();
    grabadora?.parar();
    try {
      parar = dictar(texto, {
        alEscribir: () => texto.dispatchEvent(new Event('input')),
        alParar: (m) => { parar = null; if (viva) rotular(bDictar, false, 'micro', HABLAR); if (m) { avisar(m, 8); if (viva) $('.otras', hoja)?.setAttribute('open', ''); } ya().then(() => ponerBaldosa(q.id)); },
      });
      rotular(bDictar, true, 'parar', 'Te escucho. Toca para parar');
    } catch { avisar('No he podido encender el dictado. Prueba con el micrófono del teclado.', 8); }
  };
  if (bGrabar) bGrabar.onclick = async () => {
    if (grabadora) return grabadora.parar();
    parar?.();
    try {
      bGrabar.disabled = true;
      let vozGuardada;
      grabadora = await grabar({
        cadaSegundo: (s) => { if (viva) $('span', bGrabar).textContent = `Grabando ${minutos(s)}. Toca para parar`; },
        alAcabar: async (a) => {
          grabadora = null;
          if (viva) hayDictado || !conVoz ? rotular(bGrabar, false, 'disco', GRABAR) : rotular(bGrabar, false, 'micro', HABLAR);
          if (a) {
            r.audios.push(a);
            tocado = true; await ya(); ponerBaldosa(q.id);
            if (viva) { adjuntos(); $('#audios').scrollIntoView({ block: 'center' }); }
          }
          vozGuardada();
        },
      });
      ultimaGrabacion = new Promise((ok) => { vozGuardada = ok; });
      rotular(bGrabar, true, 'parar', 'Grabando 0:00. Toca para parar');
      if (!viva) grabadora.parar();
    } catch { avisar('No tengo permiso para usar el micrófono. Actívalo en el candado que hay junto a la dirección.', 9); }
    bGrabar.disabled = false;
  };

  cerrarVista = () => {
    parar?.();
    grabadora?.parar();
    ya().then(() => ponerBaldosa(q.id));
    viva = false;
    urls.forEach(URL.revokeObjectURL);
    escena?.ritmo(false);
  };
  cerrarVista.ya = ya;
}
addEventListener('pagehide', () => cerrarVista?.ya?.());
document.addEventListener('visibilitychange', () => { if (document.hidden) cerrarVista?.ya?.(); });

/* ---------- leer e imprimir ---------- */
const dLeer = $('#d-leer');
const datosLibro = (op) => ({ libro, config: CONFIG, capitulos, respuestas, pal, ...op });

async function abrirLectura(enBlanco = false) {
  await cerrarVista?.ya?.();
  if (!dLeer.open) dLeer.showModal();
  $('#en-blanco').checked = enBlanco;
  const marco = $('#marco');
  marco.srcdoc = '<p style="font:18px sans-serif;padding:40px;text-align:center">Montando el libro…</p>';
  marco.srcdoc = await componerLibro(datosLibro({ enBlanco }));
}
$('#en-blanco').onchange = (e) => abrirLectura(e.target.checked);
$('#imprimir').onclick = async () => {
  const w = $('#marco').contentWindow;
  await w.document.fonts?.ready;
  w.focus();
  w.print();
};

/* ---------- movimiento ---------- */
// Si el aparato pide menos movimiento se respeta, pero se puede cambiar aquí.
function rotularMovimiento() {
  document.body.classList.toggle('quieto', quieto);
  $('#movimiento').hidden = !pideCalma;
  $('#movimiento').textContent = quieto ? 'Activar animaciones' : 'Quitar animaciones';
}
$('#movimiento').onclick = () => {
  quieto = !quieto;
  ponerAjuste('todos', 'animado', !quieto);
  escena?.movimiento(!quieto);
  rotularMovimiento();
};

/* ---------- navegación ---------- */
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ir],[data-abrir],[data-cerrar]');
  if (!b) return;
  if (b.dataset.ir !== undefined) ir(b.dataset.ir);
  if (b.dataset.abrir === 'leer') abrirLectura();
  if (b.dataset.cerrar !== undefined) b.closest('dialog').close();
});

function mostrar() {
  cerrarVista?.();
  cerrarVista = null;
  const h = decodeURIComponent(location.hash.slice(1));
  const cap = (pre) => h.startsWith(pre) && capitulos.find((x) => x.id === h.slice(pre.length));
  const q = porId.get(h);
  if (leyendo) {
    if (h === 'final') return lector.final();
    if (q && hecha(q)) { cerrarVista = lector.respuesta(q); return; }
  } else {
    if (!leerAjuste(libro, 'abierto')) return verRegalo();
    if (h === 'dedicatoria') return verDedicatoria();
    if (h === 'final') return verFinal();
    if (h === 'mandar' && total()) return verMandar();
    if (cap('descanso/')?.i < capitulos.length - 1) return verDescanso(cap('descanso/'));
    if (q) return verPregunta(q);
  }
  if (h === 'indice') return verIndice();
  if (cap('capitulo/')) return verCapitulo(cap('capitulo/'));
  return leyendo ? lector.portada() : verVuelta();
}
addEventListener('hashchange', mostrar);
/* ---------- arranque ---------- */
async function arrancar() {
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('../sw.js').catch(() => {});
  if (leyendo) {
    document.title = `El libro de ${yo.nombre.toLowerCase()}`;
    $('#en-blanco').closest('label').hidden = true;
  } else if (new URLSearchParams(location.search).has('regalo')) { // para volver a ver el envoltorio
    ponerAjuste(libro, 'abierto', false);
    history.replaceState(null, '', location.pathname);
  }
  try { respuestas = await cargar(sitio); } catch (e) {
    console.error(e);
    sinGuardar = true;
    avisar('Este navegador no deja guardar (¿ventana de incógnito?). Abre el enlace en una ventana normal.', 15);
  }
  navigator.storage?.persist?.().catch(() => {});
  try {
    const { crearEscena } = await import('./escena.js');
    escena = await crearEscena({
      canvas: $('#escena'), titulo: yo.titulo, capitulos, pal, quieto,
      alTocarBaldosa: (q) => ir(q.id),
      alTocarRegalo: () => verRegalo.abrir?.(),
    });
    preguntas.forEach((q) => { if (hecha(q)) escena.baldosa(q.n, true, false); });
    window.__escena = escena;
  } catch (e) { // sin WebGL el libro funciona igual, en plano
    console.error(e);
    document.body.classList.add('plano');
  }
  rotularMovimiento();
  document.body.classList.add('listo');
  mostrar();
}
arrancar();
