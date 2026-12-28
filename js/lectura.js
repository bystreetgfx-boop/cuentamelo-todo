// El libro terminado: una página HTML que se vale por sí sola.
// Es lo que se lee en pantalla, lo que se imprime en A5 y también
// la copia de seguridad (lleva los datos dentro y se puede volver a abrir).

import { dibujarPortada, urlBaldosa } from './baldosas.js';
import { contestada, vacia } from './almacen.js';
import { aDataURL, deDataURL, minutos } from './medios.js';

export const FUENTES = 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Caprasimo&family=Literata:ital,opsz,wght@0,7..72,400..600;1,7..72,400&display=swap';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const parrafos = (t) => t.trim().split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join('');
const lineas = (n) => `<div class="lineas" aria-hidden="true">${'<i></i>'.repeat(n)}</div>`;

async function fuentesDentro() {
  try {
    const css = await (await fetch(FUENTES)).text();
    const latinas = [...css.matchAll(/\/\* latin \*\/\s*(@font-face\s*\{[^}]*\})/g)].map((m) => m[1]);
    const listas = await Promise.all(latinas.map(async (b) => {
      const url = /url\((https:[^)]+)\)/.exec(b)[1];
      return b.replace(url, await aDataURL(await (await fetch(url)).blob()));
    }));
    if (listas.length) return `<style>${listas.join('\n')}</style>`;
  } catch { /* sin conexión: se enlazan */ }
  return `<link rel="stylesheet" href="${FUENTES}">`;
}

const CSS = (pal) => `
:root{--tinta:#2a2733;--color:${pal.a};--acento:${pal.c}}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;background:${pal.fondo};color:var(--tinta);font:11.5pt/1.6 Literata,Georgia,serif}
h1,h2,h3{font-family:Caprasimo,Georgia,serif;font-weight:400;line-height:1.12;margin:0;text-wrap:balance}
p{margin:0 0 .7em;overflow-wrap:anywhere}
.libro{max-width:148mm;margin:0 auto;background:#fffefb}
.portada img{display:block;width:100%}
.dedica{padding:34mm 18mm;font-size:13pt}
.dedica .firma{font-family:Caprasimo,Georgia,serif;color:var(--acento);font-size:15pt;margin-top:1.4em}
.apertura{min-height:120mm}
.apertura .azulejo{height:92.5mm;background-size:18.5mm 18.5mm}
.apertura h2{font-size:30pt;color:var(--color);padding:12mm 14mm 0}
.apertura p{padding:5mm 24mm 14mm 14mm;font-size:12.5pt}
.preg{padding:9mm 14mm 4mm}
.preg h3{font-size:15.5pt;color:var(--color);margin-bottom:.5em;break-after:avoid}
.pista{font:9.5pt/1.45 "Atkinson Hyperlegible",Arial,sans-serif;color:#5d5968;margin-bottom:1em;break-after:avoid}
figure{margin:5mm 0;break-inside:avoid}figure img{display:block;max-width:100%;max-height:125mm;margin:auto}
dl{margin:0}dl div{break-inside:avoid;margin-bottom:.8em}dt{font:700 9.5pt/1.3 "Atkinson Hyperlegible",Arial,sans-serif;color:#5d5968}dd{margin:0;font-size:12.5pt}
.persona{font-style:italic;color:#5d5968}
audio{width:100%;margin:.4em 0}.soloimp{display:none}
.lineas i{display:block;height:8.4mm;border-bottom:.25mm solid #b9b4c4}
.hueco{height:105mm;border:.4mm dashed #b9b4c4;margin-bottom:5mm}
.vacio{padding:20mm 14mm;font-size:13pt}
.imprimir{position:fixed;right:16px;bottom:16px;border:0;border-radius:6px;padding:14px 20px;background:${pal.b};color:#1d2233;font:700 16px "Atkinson Hyperlegible",Arial,sans-serif;cursor:pointer;box-shadow:0 3px 0 rgba(0,0,0,.25)}
@media(max-width:600px){.preg,.vacio{padding-left:22px;padding-right:22px}.apertura h2{padding:28px 22px 0}.apertura p{padding:14px 22px 30px}.apertura .azulejo{height:50vw;background-size:12.5vw 12.5vw}.dedica{padding:60px 22px}body{font-size:18px}.preg h3{font-size:24px}.pista,dt{font-size:15px}dd{font-size:19px}}
@page{size:A5;margin:15mm 14mm 17mm;@bottom-center{content:counter(page);font:9pt "Atkinson Hyperlegible",Arial,sans-serif;color:#5d5968}}
@page plena{margin:0;@bottom-center{content:none}}
@media print{
body,.libro{background:none}.libro{max-width:none}h2,h3,.pista{break-inside:avoid}p{orphans:3;widows:3}.preg:has(figure),.preg:has(dl){break-inside:avoid}.imprimir,audio{display:none}.soloimp{display:block}
.portada{page:plena;break-after:page;height:210mm;overflow:hidden;background:${pal.tela}}.portada img{width:148mm;height:auto;margin-top:1.4mm}
.dedica{break-after:page;padding:38mm 4mm 0}
.apertura{page:plena;break-before:page;break-after:page;height:209mm}.apertura .azulejo{height:111mm}
.preg{padding:0 0 9mm}.blanco .preg{break-before:page;padding:0}.apertura+.preg{break-before:auto}
.vacio{padding:0}}
`;

/**
 * @param enBlanco  con renglones, para escribir a mano
 * @param suelto    archivo independiente: fuentes y datos dentro, botón de imprimir
 */
export async function componerLibro({ libro, config, capitulos, respuestas, pal, enBlanco = false, suelto = false }) {
  const yo = config[libro];
  const hechas = [];
  const cuerpo = [];

  for (const c of capitulos) {
    const bloques = [];
    for (const q of c.preguntas) {
      const r = respuestas.get(q.id);
      if (enBlanco) { bloques.push(preguntaEnBlanco(q)); continue; }
      if (!contestada(r)) continue;
      const fotos = await Promise.all(r.fotos.map(async (f) => `<figure><img data-foto="${esc(f.id)}" src="${await aDataURL(f.blob)}" alt="Foto de la respuesta"></figure>`));
      const audios = await Promise.all(r.audios.map(async (a) => `<audio controls data-audio="${esc(a.id)}" src="${await aDataURL(a.blob)}"></audio>`));
      const campos = q.campos.map((n, i) => [n, r.campos[i]]).filter(([, v]) => v?.trim());
      hechas.push({ id: r.id, texto: r.texto, campos: r.campos, persona: r.persona, t: r.t, fotos: r.fotos.map(({ id }) => ({ id })), audios: r.audios.map(({ id, seg }) => ({ id, seg })) });
      bloques.push(`<section class="preg"><h3>${esc(q.t)}</h3>
${r.persona && !r.texto.trim() ? `<p class="persona">Esta me la quiere contar en persona. Aquí apunto lo que me diga:</p>${lineas(5)}` : ''}
${fotos.join('')}
${campos.length ? `<dl>${campos.map(([n, v]) => `<div><dt>${esc(n)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
${r.texto.trim() ? parrafos(r.texto) : ''}
${audios.join('')}${audios.length ? `<p class="persona soloimp">Contada de viva voz (${minutos(r.audios.reduce((s, a) => s + (a.seg || 0), 0))}). Se escucha en la copia digital.</p>` : ''}
</section>`);
    }
    if (!bloques.length) continue;
    cuerpo.push(`<header class="apertura"><div class="azulejo" style="background-image:url(${urlBaldosa(c.i, pal, 220)})"></div><h2>${esc(c.titulo)}</h2><p>${esc(c.intro)}</p></header>${bloques.join('\n')}`);
  }

  const portada = dibujarPortada(yo.titulo, pal, 1240).toDataURL('image/jpeg', 0.9);
  const datos = JSON.stringify({ v: 1, libro, fecha: new Date().toISOString(), respuestas: hechas }).replace(/</g, '\\u003c');

  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(yo.titulo)}</title>
${suelto ? await fuentesDentro() : `<link rel="stylesheet" href="${FUENTES}">`}
<style>${CSS(pal)}</style></head>
<body class="${enBlanco ? 'blanco' : ''}"><main class="libro">
<div class="portada"><img src="${portada}" alt="${esc(yo.titulo)}"></div>
<section class="dedica"><p>${esc(yo.nombre)}:</p>${yo.dedicatoria.map((p) => `<p>${esc(p)}</p>`).join('')}<p class="firma">${esc(config.firma)}</p></section>
${cuerpo.join('\n') || '<p class="vacio">Todavía no hay ninguna respuesta. En cuanto escribas la primera, aparecerá aquí.</p>'}
</main>
${suelto ? '<button class="imprimir" onclick="print()">Imprimir o guardar en PDF</button>' : ''}
${enBlanco ? '' : `<script type="application/json" id="datos">${datos}</script>`}
</body></html>`;
}

function preguntaEnBlanco(q) {
  const cab = `<h3>${esc(q.t)}</h3>${q.p ? `<p class="pista">${esc(q.p)}</p>` : ''}`;
  if (q.tipo === 'rapidas') return `<section class="preg">${cab}<dl>${q.campos.map((c) => `<div><dt>${esc(c)}</dt><dd>${lineas(2)}</dd></div>`).join('')}</dl></section>`;
  if (q.tipo === 'foto') return `<section class="preg">${cab}<div class="hueco"></div>${lineas(3)}</section>`;
  return `<section class="preg">${cab}${lineas(q.t.length + (q.p || '').length > 190 ? 15 : 16)}</section>`;
}

/** Lee el archivo de un libro. Solo se fía de los datos y de las imágenes y audios incrustados. */
export async function leerCopia(archivo) {
  const doc = new DOMParser().parseFromString(await archivo.text(), 'text/html');
  let d = null;
  try { d = JSON.parse(doc.getElementById('datos')?.textContent); } catch { /* no es un libro */ }
  if (!['mama', 'papa'].includes(d?.libro) || !Array.isArray(d.respuestas)) throw new Error(`«${archivo.name}» no es uno de los libros. El bueno se llama «libro-de-…» y acaba en .html.`);
  const media = (tipo, id) => deDataURL([...doc.querySelectorAll(`[data-${tipo}]`)].find((e) => e.dataset[tipo] === id)?.getAttribute('src'));
  const respuestas = d.respuestas.map((r) => ({
    ...vacia(String(r.id)),
    texto: String(r.texto || ''),
    campos: Object.fromEntries(Object.entries(r.campos || {}).map(([k, v]) => [k, String(v)])),
    persona: !!r.persona,
    t: Number(r.t) || 0,
    fotos: (r.fotos || []).map((f) => ({ id: String(f.id), blob: media('foto', f.id) })).filter((f) => f.blob),
    audios: (r.audios || []).map((a) => ({ id: String(a.id), seg: Number(a.seg) || 0, blob: media('audio', a.id) })).filter((a) => a.blob),
  }));
  return { libro: d.libro, respuestas };
}
