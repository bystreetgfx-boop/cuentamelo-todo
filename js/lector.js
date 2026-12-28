// Modo lectura (/mama/?leer): el mismo libro, con lo que te han mandado dentro.
// Aquí no se escribe nada; solo se apunta qué respuestas has leído ya.

import { leerAjuste, ponerAjuste } from './almacen.js';
import { esc } from './lectura.js';
import { minutos } from './medios.js';

export function crearLector({ sitio, yo, preguntas, capitulos, de, hecha, pintar, escena, hoja }) {
  const quien = esc(yo.nombre.toLowerCase());
  const leidas = leerAjuste(sitio, 'leidas') || {};
  const sinLeer = (q) => leidas[q.id] !== de(q.id).t;
  const primera = (lista) => lista.find(sinLeer) || lista[0];
  const todoSeguido = '<button class="linea" data-abrir="leer">Leerlo todo seguido o imprimirlo</button>';

  function portada() {
    const lista = preguntas.filter(hecha);
    escena()?.portada();
    if (!lista.length) {
      return pintar('vuelta', `
        <h1 tabindex="-1">Aún no tienes el libro de ${quien}</h1>
        <div class="lectura"><p>Cuando te mande el archivo, ábrelo aquí.</p></div>
        <div class="pie"><a class="grande" href="../leer/">Abrir el archivo</a></div>`);
    }
    const nuevas = lista.filter(sinLeer).length, q = primera(lista), entero = nuevas === lista.length;
    pintar('vuelta', `
      <h1 tabindex="-1">Lo que te ha contado ${quien}</h1>
      <div class="lectura"><p>Ha contestado ${lista.length} de ${preguntas.length} preguntas.${nuevas && !entero ? ` Tienes ${nuevas} sin leer.` : ''}</p></div>
      <div class="pie"><button class="grande" data-ir="${entero || !nuevas ? `capitulo/${capitulos[q.cap].id}` : q.id}">${entero ? 'Empezar a leer' : nuevas ? 'Leer lo nuevo' : 'Leerlo otra vez'}</button>
      ${todoSeguido}</div>`, { cap: q.cap });
  }

  /** Enseña una respuesta. Devuelve lo que hay que hacer al salir de ella. */
  function respuesta(q) {
    const r = de(q.id), c = capitulos[q.cap], urls = [];
    const enlace = (b) => { const u = URL.createObjectURL(b); urls.push(u); return u; };
    const todas = preguntas.filter(hecha), i = todas.indexOf(q), ant = todas[i - 1], sig = todas[i + 1];
    const delCap = todas.filter((x) => x.cap === q.cap);
    const campos = q.campos.map((n, k) => [n, r.campos[k]]).filter(([, v]) => v?.trim());
    pintar('respuesta', `
      <p class="donde">${esc(c.titulo)}, ${delCap.indexOf(q) + 1} de ${delCap.length}</p>
      <h1 tabindex="-1">${esc(q.t)}</h1>
      ${r.fotos.length ? `<div class="fotos">${r.fotos.map((f) => `<figure><img src="${enlace(f.blob)}" alt="Foto que ha puesto ${quien}"></figure>`).join('')}</div>` : ''}
      ${r.audios.length ? `<div class="audios">${r.audios.map((a) => `<div><audio controls preload="metadata" src="${enlace(a.blob)}"></audio><span>${minutos(a.seg || 0)}</span></div>`).join('')}</div>` : ''}
      ${campos.length ? `<dl class="contado">${campos.map(([n, v]) => `<div><dt>${esc(n)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
      ${r.texto.trim() ? `<div class="lectura">${r.texto.trim().split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join('')}</div>` : ''}
      ${r.persona ? '<p class="pista">Esta prefiere contártela en persona. Pregúntasela cuando os veáis.</p>' : ''}
      <nav class="pasar" aria-label="Pasar de respuesta">
        <button class="linea" data-ir="${ant?.cap === q.cap ? ant.id : `capitulo/${c.id}`}">Atrás</button>
        <button class="grande" data-ir="${!sig ? 'final' : sig.cap === q.cap ? sig.id : `capitulo/${capitulos[sig.cap].id}`}">Siguiente</button>
      </nav>`, { cap: q.cap });
    escena()?.capitulo(q.cap);
    leidas[q.id] = r.t;
    ponerAjuste(sitio, 'leidas', leidas);
    return () => urls.forEach(URL.revokeObjectURL);
  }

  function final() {
    const faltan = preguntas.length - preguntas.filter(hecha).length;
    pintar('final', `
      <h1 tabindex="-1">Hasta aquí ha contado ${quien}</h1>
      <div class="lectura"><p>${faltan ? `Le quedan ${faltan} preguntas. Cuando te mande más, abre el archivo nuevo igual que este y te llevo directo a lo que no hayas leído.` : 'Las ha contestado todas.'}</p></div>
      <div class="pie">${todoSeguido}<a class="linea" href="../leer/">Volver a los libros</a></div>`, { cap: 11 });
    escena()?.suelo();
  }

  return { portada, respuesta, final, primera };
}
