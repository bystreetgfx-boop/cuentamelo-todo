// Página para quien regala el libro: abre los archivos que le mandan.

import { CONFIG } from './config.js';
import { PALETAS, dibujarPortada } from './baldosas.js';
import { capitulosDe } from './preguntas.js';
import { cargar, fusionar, contestada, leerAjuste } from './almacen.js';
import { leerCopia } from './lectura.js';

const LIBROS = ['mama', 'papa'];
const $ = (s) => document.querySelector(s);
const estado = $('#estado');
const nombre = (l) => CONFIG[l].nombre.toLowerCase();

async function rotular(l) {
  const hechas = [...(await cargar(`recibido-${l}`)).values()].filter(contestada);
  const leidas = leerAjuste(`recibido-${l}`, 'leidas') || {};
  const nuevas = hechas.filter((r) => leidas[r.id] !== r.t).length;
  const a = $(`#${l}`);
  a.classList.toggle('falta', !hechas.length);
  if (hechas.length) a.href = `../${l}/?leer`; else a.removeAttribute('href');
  a.querySelector('b').textContent = hechas.length ? `Leer el de ${nombre(l)}` : `El de ${nombre(l)} no ha llegado aún`;
  a.querySelector('small').textContent = hechas.length ? `${hechas.length} ${hechas.length === 1 ? 'respuesta' : 'respuestas'}${nuevas ? `, ${nuevas} sin leer` : ''}` : '';
}

async function abrir(archivos) {
  if (!archivos.length) return;
  estado.textContent = 'Abriendo…';
  const dichos = [];
  let irA = null;
  for (const a of archivos) {
    try {
      const { libro, respuestas } = await leerCopia(a);
      const ids = new Set(capitulosDe(libro).flatMap((c) => c.preguntas.map((q) => q.id)));
      const sitio = `recibido-${libro}`;
      const nuevas = await fusionar(sitio, await cargar(sitio), respuestas.filter((r) => ids.has(r.id)));
      if (nuevas.length) irA = libro;
      dichos.push(nuevas.length ? `El libro de ${nombre(libro)} trae ${nuevas.length} ${nuevas.length === 1 ? 'respuesta nueva' : 'respuestas nuevas'}.` : `Ese libro de ${nombre(libro)} ya lo tenías: no trae nada nuevo.`);
      await rotular(libro);
    } catch (e) {
      console.error(e);
      dichos.push(e.name === 'QuotaExceededError' ? 'No queda sitio en este aparato para guardar el libro.' : e.message);
    }
  }
  estado.textContent = dichos.join(' ');
  if (irA && archivos.length === 1) location.href = `../${irA}/?leer`; // con uno solo, directo a leer
}

$('#archivo').onchange = (e) => { const a = [...e.target.files]; e.target.value = ''; abrir(a); };
addEventListener('dragover', (e) => { e.preventDefault(); document.body.classList.add('encima'); });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('encima'); });
addEventListener('drop', (e) => { e.preventDefault(); document.body.classList.remove('encima'); abrir([...e.dataTransfer.files]); });
addEventListener('pageshow', (e) => { if (e.persisted) LIBROS.forEach(rotular); }); // al volver atrás, cuentas al día

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('../sw.js').catch(() => {});
navigator.storage?.persist?.().catch(() => {});
LIBROS.forEach((l) => rotular(l).catch(() => { estado.textContent = 'Este navegador no deja guardar (¿ventana de incógnito?). Abre la página en una ventana normal.'; }));
await Promise.race([document.fonts.load('40px Caprasimo', 'Má'), new Promise((ok) => setTimeout(ok, 2500))]);
for (const l of LIBROS) {
  const c = $(`#${l} canvas`), p = dibujarPortada(CONFIG[l].titulo, PALETAS[l], 700);
  c.width = p.width; c.height = p.height;
  c.getContext('2d').drawImage(p, 0, 0);
}
