// Baldosas hidráulicas: un dibujo por capítulo. Se usan en el suelo 3D,
// en la portada, en las cenefas de la hoja y en el libro impreso.

export const PALETAS = {
  mama: {
    fondo: '#3346b8', cemento: '#4a5cc8', junta: '#2a3a9e', tela: '#f7c52f', titulo: '#2f43b5',
    claro: '#f7f4ea', a: '#2f43b5', b: '#f7c52f', c: '#ee6a5b', d: '#8fb4e8',
    papel: '#ee6a5b', cinta: '#f7c52f',
  },
  papa: {
    fondo: '#12705a', cemento: '#2a8570', junta: '#0c5b49', tela: '#f28a35', titulo: '#0c4a3b',
    claro: '#f7f4ea', a: '#0f6b55', b: '#f28a35', c: '#b93a32', d: '#a9cfae',
    papel: '#f28a35', cinta: '#b93a32',
  },
};

const TAU = Math.PI * 2;

function circulo(g, x, y, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
}
function poli(g, pts, color) {
  g.fillStyle = color;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
}
function rombo(g, r, color) { poli(g, [[0, -r], [r, 0], [0, r], [-r, 0]], color); }
function cuadro(g, r, color) { poli(g, [[-r, -r], [r, -r], [r, r], [-r, r]], color); }
function cuatro(g, fn) {
  for (let i = 0; i < 4; i++) { g.save(); g.rotate((i * Math.PI) / 2); fn(i); g.restore(); }
}
function petalos(g, n, largo, ancho, color, giro = 0, desde = 0) {
  g.fillStyle = color;
  for (let i = 0; i < n; i++) {
    g.save();
    g.rotate(giro + (i * TAU) / n);
    g.beginPath();
    g.moveTo(0, -desde);
    g.bezierCurveTo(-ancho, -desde - (largo - desde) * 0.35, -ancho, -largo * 0.85, 0, -largo);
    g.bezierCurveTo(ancho, -largo * 0.85, ancho, -desde - (largo - desde) * 0.35, 0, -desde);
    g.fill();
    g.restore();
  }
}
const esquinas = (g, aros) => cuatro(g, () => aros.forEach(([r, c]) => circulo(g, 1, 1, r, c)));

// Cada dibujo va de -1 a 1 y es igual por los cuatro lados.
const DIBUJOS = [
  (g, p) => { cuadro(g, 1, p.claro); esquinas(g, [[0.6, p.a], [0.36, p.claro], [0.2, p.c]]); cuadro(g, 0.5, p.b); g.save(); g.rotate(Math.PI / 4); cuadro(g, 0.5, p.b); g.restore(); circulo(g, 0, 0, 0.34, p.claro); petalos(g, 8, 0.32, 0.07, p.a); },
  (g, p) => { cuadro(g, 1, p.a); petalos(g, 4, 1.38, 0.5, p.claro, Math.PI / 4); petalos(g, 4, 1.05, 0.2, p.c, Math.PI / 4, 0.3); cuatro(g, () => poli(g, [[0, -1], [0.2, -0.8], [0, -0.6], [-0.2, -0.8]], p.b)); circulo(g, 0, 0, 0.17, p.b); },
  (g, p) => { cuadro(g, 1, p.claro); esquinas(g, [[0.42, p.d], [0.2, p.a]]); rombo(g, 1, p.c); rombo(g, 0.78, p.claro); rombo(g, 0.6, p.a); petalos(g, 4, 0.52, 0.16, p.b); },
  (g, p) => { cuadro(g, 1, p.claro); cuatro(g, () => { poli(g, [[0, 0], [0, -1], [1, -1]], p.a); poli(g, [[0, 0], [0, -0.52], [0.52, -0.52]], p.b); }); circulo(g, 0, 0, 0.15, p.claro); },
  (g, p) => { const o = (r) => { const k = r * 0.4142; return [[k, -r], [r, -k], [r, k], [k, r], [-k, r], [-r, k], [-r, -k], [-k, -r]]; }; cuadro(g, 1, p.b); poli(g, o(1), p.claro); poli(g, o(0.8), p.c); petalos(g, 8, 0.72, 0.13, p.claro, Math.PI / 8); circulo(g, 0, 0, 0.2, p.b); },
  (g, p) => { cuadro(g, 1, p.b); esquinas(g, [[0.5, p.a], [0.3, p.claro], [0.14, p.a]]); petalos(g, 4, 0.98, 0.4, p.claro); petalos(g, 4, 0.78, 0.2, p.c, 0, 0.12); circulo(g, 0, 0, 0.14, p.a); },
  (g, p) => { cuadro(g, 1, p.c); esquinas(g, [[0.3, p.claro]]); cuatro(g, () => circulo(g, 0, -0.42, 0.44, p.claro)); cuatro(g, () => circulo(g, 0, -0.44, 0.25, p.a)); g.save(); g.rotate(Math.PI / 4); cuadro(g, 0.24, p.b); g.restore(); },
  (g, p) => { cuadro(g, 1, p.claro); esquinas(g, [[0.3, p.b], [0.14, p.claro]]); circulo(g, 0, 0, 0.86, p.a); for (let i = 0; i < 12; i++) circulo(g, Math.cos((i * TAU) / 12) * 0.71, Math.sin((i * TAU) / 12) * 0.71, 0.075, p.claro); circulo(g, 0, 0, 0.56, p.claro); petalos(g, 6, 0.5, 0.16, p.c); circulo(g, 0, 0, 0.1, p.b); },
  (g, p) => { cuadro(g, 1, p.b); esquinas(g, [[1, p.a], [0.8, p.claro], [0.62, p.d], [0.44, p.claro], [0.26, p.a]]); circulo(g, 0, 0, 0.13, p.claro); },
  (g, p) => { cuadro(g, 1, p.c); for (let i = 0; i < 16; i++) { g.save(); g.rotate((i * TAU) / 16); poli(g, [[0, 0], [-0.14, -1.45], [0.14, -1.45]], p.claro); g.restore(); } circulo(g, 0, 0, 0.56, p.b); circulo(g, 0, 0, 0.4, p.claro); petalos(g, 8, 0.36, 0.08, p.c); },
  (g, p) => { for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? p.a : p.claro; g.fillRect(-1 + x * 0.5, -1 + y * 0.5, 0.51, 0.51); } rombo(g, 0.86, p.claro); rombo(g, 0.74, p.b); rombo(g, 0.46, p.claro); petalos(g, 4, 0.42, 0.12, p.a); },
  (g, p) => { cuadro(g, 1, p.d); esquinas(g, [[0.5, p.a], [0.34, p.claro], [0.18, p.b]]); petalos(g, 8, 0.96, 0.24, p.claro, Math.PI / 8); petalos(g, 8, 0.72, 0.13, p.c, Math.PI / 8, 0.2); circulo(g, 0, 0, 0.2, p.b); },
];

/** Pinta la baldosa del capítulo n en (x, y) con lado s. */
export function dibujarBaldosa(g, n, x, y, s, pal) {
  g.save();
  g.beginPath();
  g.rect(x, y, s, s);
  g.clip();
  g.translate(x + s / 2, y + s / 2);
  g.scale(s / 2, s / 2);
  DIBUJOS[n % DIBUJOS.length](g, pal);
  g.restore();
}

export function lienzo(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** Una baldosa suelta como imagen, para usarla de cenefa en CSS. */
export function urlBaldosa(n, pal, s = 96) {
  const c = lienzo(s, s);
  dibujarBaldosa(c.getContext('2d'), n, 0, 0, s, pal);
  return c.toDataURL('image/png');
}

export function partirLineas(g, texto, ancho) {
  const lineas = [];
  let linea = '';
  for (const palabra of texto.split(' ')) {
    const prueba = linea ? linea + ' ' + palabra : palabra;
    if (g.measureText(prueba).width > ancho && linea) { lineas.push(linea); linea = palabra; } else linea = prueba;
  }
  if (linea) lineas.push(linea);
  return lineas;
}

/** Portada: muestrario con las doce baldosas y el título sobre la tela. */
export function dibujarPortada(titulo, pal, w = 900) {
  const h = Math.round(w * 1.4);
  const c = lienzo(w, h);
  const g = c.getContext('2d');
  g.fillStyle = pal.tela;
  g.fillRect(0, 0, w, h);

  const m = w * 0.08;
  const s = (w - m * 2) / 4;
  const orden = [0, 5, 2, 9, 7, 1, 10, 4, 3, 11, 8, 6];
  orden.forEach((n, i) => {
    const fila = Math.floor(i / 4);
    const y = fila === 0 ? m : h - m - s * (3 - fila);
    dibujarBaldosa(g, n, m + (i % 4) * s, y, s, pal);
  });

  const [nombre, resto] = titulo.split(/,\s*/);
  g.fillStyle = pal.titulo;
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  const alto = h - m * 2 - s * 3;
  let y = m + s + alto * 0.42;
  g.font = `${w * 0.215}px Caprasimo, Georgia, serif`;
  g.fillText(nombre + ',', m, y);
  g.font = `${w * 0.112}px Caprasimo, Georgia, serif`;
  partirLineas(g, resto || '', w - m * 2).forEach((l) => { y += w * 0.135; g.fillText(l, m, y); });
  return c;
}
