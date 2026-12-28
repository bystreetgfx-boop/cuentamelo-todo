// Las doce escenas de papel recortado que se levantan al abrir cada capítulo.
// Medidas: la doble página va de x -2 a 2 y de z -1.4 (fondo) a 1.4 (delante).
// La franja de delante (z > 0.6) se deja libre para el título.

import * as THREE from 'three';

export const COLOR_PAGINA = [
  '#f0c25c', '#8fcac3', '#f3a27a', '#6b43a3', '#a3c96d', '#e6d3bb',
  '#2b4a80', '#f6bfae', '#5a9cc2', '#f8d34a', '#d9725a', '#93cbea',
];

const TAU = Math.PI * 2;

/* ---------- formas ---------- */
const F = {
  poli(pts) { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; },
  rect(w, h, x = 0, y = 0, r = 0) {
    if (!r) return F.poli([[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]]);
    const s = new THREE.Shape(), a = x - w / 2, b = x + w / 2, c = y, d = y + h;
    s.moveTo(a + r, c); s.lineTo(b - r, c); s.quadraticCurveTo(b, c, b, c + r); s.lineTo(b, d - r); s.quadraticCurveTo(b, d, b - r, d);
    s.lineTo(a + r, d); s.quadraticCurveTo(a, d, a, d - r); s.lineTo(a, c + r); s.quadraticCurveTo(a, c, a + r, c);
    return s;
  },
  circ(r, x = 0, y = 0) { const s = new THREE.Shape(); s.absarc(x, y, r, 0, TAU); return s; },
  elipse(a, b, x = 0, y = 0, giro = 0) { const s = new THREE.Shape(); s.absellipse(x, y, a, b, 0, TAU, false, giro); return s; },
  medio(r, x = 0, y = 0) { const s = new THREE.Shape(); s.absarc(x, y, r, 0, Math.PI); s.closePath(); return s; },
  anillo(r, q, x = 0, y = 0) { const s = F.circ(r, x, y); const h = new THREE.Path(); h.absarc(x, y, q, 0, TAU, true); s.holes.push(h); return s; },
  arco(w, h, x = 0, y = 0) { const s = new THREE.Shape(), r = w / 2; s.moveTo(x - r, y); s.lineTo(x + r, y); s.lineTo(x + r, y + h - r); s.absarc(x, y + h - r, r, 0, Math.PI); s.closePath(); return s; },
  colina(w, h, x = 0) { const s = new THREE.Shape(); s.moveTo(x - w / 2, 0); s.bezierCurveTo(x - w * 0.3, h * 1.1, x - w * 0.12, h, x, h); s.bezierCurveTo(x + w * 0.12, h, x + w * 0.3, h * 1.1, x + w / 2, 0); s.closePath(); return s; },
  estrella(r, q, n = 5, x = 0, y = 0) { const p = []; for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n + Math.PI / 2, k = i % 2 ? q : r; p.push([x + Math.cos(a) * k, y + Math.sin(a) * k]); } return F.poli(p); },
  luna(r, x = 0, y = 0) { const s = new THREE.Shape(), d = 0.52, a = Math.atan2(0.866, 0.5 - d); s.absarc(x, y, r, Math.PI / 3, (Math.PI * 5) / 3); s.absarc(x + d * r, y, Math.hypot(0.5 - d, 0.866) * r, -a, a, true); s.closePath(); return s; },
  hoja(l, a) { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(-a, l * 0.3, -a, l * 0.75, 0, l); s.bezierCurveTo(a, l * 0.75, a, l * 0.3, 0, 0); return s; },
  nube(e = 1, x = 0, y = 0) { return [F.circ(0.2 * e, x - 0.24 * e, y + 0.16 * e), F.circ(0.27 * e, x, y + 0.25 * e), F.circ(0.18 * e, x + 0.26 * e, y + 0.17 * e), F.rect(0.62 * e, 0.17 * e, x, y - 0.015 * e, 0.08 * e)]; },
  copa(r, x = 0, y = 0) { return [F.circ(r * 0.72, x - r * 0.52, y), F.circ(r * 0.78, x + r * 0.5, y + r * 0.06), F.circ(r * 0.82, x, y + r * 0.55), F.circ(r * 0.6, x + r * 0.05, y - r * 0.12)]; },
  olas(w, h, n, fase = 0) {
    const s = new THREE.Shape(); s.moveTo(-w / 2, 0);
    const pasos = n * 14;
    for (let i = 0; i <= pasos; i++) { const k = i / pasos; s.lineTo(-w / 2 + k * w, h + Math.pow(Math.abs(Math.sin(k * Math.PI * n + fase)), 0.8) * 0.17); }
    s.lineTo(w / 2, 0); s.closePath(); return s;
  },
};

/* ---------- papel ---------- */
export function crearKit(grano) {
  const mats = new Map();
  const mat = (color, op = '') => {
    const clave = color + op;
    if (!mats.has(clave)) {
      const m = new THREE.MeshStandardMaterial({ color, map: grano, roughness: 0.93 });
      if (op === 'luz') { m.emissive = new THREE.Color(color); m.emissiveIntensity = 0.55; }
      if (op === 'doble') m.side = THREE.DoubleSide;
      if (op === 'canto') m.color.lerp(new THREE.Color('#ffffff'), 0.38);
      mats.set(clave, m);
    }
    return mats.get(clave);
  };
  const colocar = (m, padre, { x = 0, y = 0, z = 0, giro = 0, esc = 1 } = {}) => {
    m.position.set(x, y, z); m.rotation.z = giro; m.scale.setScalar(esc);
    m.castShadow = m.receiveShadow = true;
    padre.add(m);
    return m;
  };
  /** Un recorte de papel con su canto claro. p es el grosor. */
  const pieza = (padre, forma, color, op = {}) => {
    const geo = new THREE.ExtrudeGeometry(forma, { depth: op.p ?? 0.035, bevelEnabled: false, curveSegments: op.finura ?? 18 });
    return colocar(new THREE.Mesh(geo, [mat(color, op.luz ? 'luz' : ''), mat(color, op.luz ? 'luz' : 'canto')]), padre, op);
  };
  const solido = (padre, geo, color, op = {}) => colocar(new THREE.Mesh(geo, mat(color, op.luz ? 'luz' : op.doble ? 'doble' : '')), padre, op);
  const grupo = (padre, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
  /** Un hilo entre dos puntos que se puede recolocar en cada fotograma. */
  const cilindro = new THREE.CylinderGeometry(1, 1, 1, 6);
  const hilo = (padre, color, r = 0.008) => {
    const m = new THREE.Mesh(cilindro, mat(color)); m.castShadow = true; padre.add(m);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), arriba = new THREE.Vector3(0, 1, 0);
    return (ax, ay, az, bx, by, bz) => {
      a.set(ax, ay, az); b.set(bx, by, bz);
      m.position.copy(a).add(b).multiplyScalar(0.5);
      b.sub(a); const l = b.length();
      m.scale.set(r, l, r); m.quaternion.setFromUnitVectors(arriba, b.normalize());
    };
  };
  return { pieza, solido, grupo, hilo, mat };
}

export function crearDesplegable(i, kit) {
  const raiz = new THREE.Group(), laminas = [], ticks = [];
  /** Lámina con bisagra en la página: se pliega hacia delante o hacia atrás. */
  const lam = (x, z, retraso = 0) => {
    const g = kit.grupo(raiz, x, 0, z);
    laminas.push({ g, retraso, tipo: 'pliegue', dir: z < -0.3 ? 1 : -1 });
    return g;
  };
  /** Algo que no se pliega: brota creciendo. */
  const brote = (x, y, z, retraso = 0.5) => {
    const g = kit.grupo(raiz, x, y, z);
    laminas.push({ g, retraso, tipo: 'brote' });
    return g;
  };
  const cada = (f) => ticks.push(f);
  const { construir, suelo } = ESCENAS[i % ESCENAS.length];
  construir({ ...kit, raiz, lam, brote, cada });
  return { grupo: raiz, laminas, suelo, tick: (t, dt) => ticks.forEach((f) => f(t, dt)) };
}

/* ---------- piezas que se repiten ---------- */
function ventanas(k, g, cols, filas, op) {
  const { x = 0, y = 0, dx = 0.2, dy = 0.24, w = 0.1, h = 0.14, z = 0.036, color = '#f7d774', luz = false, salto = 0 } = op;
  for (let c = 0; c < cols; c++) for (let f = 0; f < filas; f++) {
    if (salto && (c * 7 + f * 5) % salto === 0) continue;
    k.pieza(g, F.rect(w, h, x + (c - (cols - 1) / 2) * dx, y + f * dy), color, { z, p: 0.008, luz });
  }
}
function humo(k, g, x, y, z, color = '#ffffff', n = 4, alto = 0.6) {
  const bolas = Array.from({ length: n }, () => k.pieza(g, F.circ(0.1), color, { x, y, z, p: 0.02 }));
  k.cada((t) => bolas.forEach((b, i) => {
    const r = (t * 0.28 + i / n) % 1;
    b.position.set(x + Math.sin(r * 5 + i) * 0.07 + r * 0.12, y + r * alto, z);
    b.scale.setScalar(Math.max(0.001, Math.sin(r * Math.PI) * (0.5 + r * 0.7)));
  }));
}
function arbol(k, g, op) {
  const { x = 0, alto = 0.6, r = 0.36, tronco = '#7a5238', copa = '#5f8f4e', copa2 = '#78a85c', z = 0 } = op;
  k.pieza(g, F.poli([[-0.055, 0], [0.055, 0], [0.032, alto], [-0.032, alto]]), tronco, { x, z });
  const c = k.grupo(g, x, alto + r * 0.25, z);
  k.pieza(c, F.copa(r), copa, { z: -0.03 });
  k.pieza(c, F.copa(r * 0.62, -r * 0.12, r * 0.06), copa2, { z: 0.04 });
  k.cada((t) => (c.rotation.z = Math.sin(t * 0.9 + x * 3) * 0.035));
  return c;
}

/* ---------- las escenas ---------- */
const ESCENAS = [
  // 1. De dónde vienes: el pueblo, la torre y la cigüeña
  {
    suelo(g) {
      g.strokeStyle = 'rgba(178,118,30,.32)'; g.lineWidth = 0.035;
      for (let i = -9; i < 12; i++) { g.beginPath(); g.moveTo(i * 0.12, -1.4); g.quadraticCurveTo(i * 0.2, -0.3, i * 0.42, 1.3); g.stroke(); }
    },
    construir(k) {
      const { pieza, grupo, lam, cada } = k;
      const f = lam(0, -1.12);
      pieza(f, F.circ(0.36), '#ef6a45', { x: -1.12, y: 1.42, z: -0.05 });
      pieza(f, F.colina(2.5, 1.02, -0.8), '#7d9f58');
      pieza(f, F.colina(2.7, 0.78, 0.8), '#a5bf6a', { z: 0.05 });

      const to = lam(0.42, -0.62, 0.15);
      pieza(to, F.rect(0.56, 1.42), '#f5e8cc', { p: 0.3, z: -0.15 });
      pieza(to, F.rect(0.66, 0.07, 0, 0.92), '#d9c08f', { p: 0.36, z: -0.18 });
      pieza(to, F.rect(0.66, 0.06, 0, 1.42), '#d9c08f', { p: 0.36, z: -0.18 });
      pieza(to, F.poli([[-0.34, 1.48], [0.34, 1.48], [0, 1.86]]), '#c8553d', { p: 0.3, z: -0.15 });
      pieza(to, F.arco(0.27, 0.36, 0, 1.02), '#6d4436', { z: 0.152, p: 0.006 });
      pieza(to, F.circ(0.13, 0, 0.68), '#fffaf0', { z: 0.152, p: 0.015 });
      pieza(to, F.rect(0.016, 0.1, 0, 0.68), '#33272a', { z: 0.168, p: 0.006 });
      pieza(to, F.rect(0.08, 0.016, 0.035, 0.675), '#33272a', { z: 0.168, p: 0.006 });
      pieza(to, F.arco(0.2, 0.34), '#8a5a3c', { z: 0.152, p: 0.01 });
      const ca = grupo(to, 0, 1.33, 0.17);
      pieza(ca, F.poli([[-0.035, 0], [0.035, 0], [0.06, -0.12], [0.1, -0.2], [-0.1, -0.2], [-0.06, -0.12]]), '#e2a92f');
      cada((t) => (ca.rotation.z = Math.sin(t * 2.6) * 0.32));
      // nido y cigüeña
      const ni = grupo(to, 0, 1.8, 0);
      pieza(ni, F.poli([[-0.2, 0.1], [0.2, 0.1], [0.13, 0], [-0.13, 0]]), '#8c6a43', { p: 0.16, z: -0.08 });
      const ci = grupo(ni, 0, 0.1, 0.02);
      pieza(ci, F.rect(0.014, 0.17, -0.02), '#e2483d'); pieza(ci, F.rect(0.014, 0.17, 0.04), '#e2483d');
      pieza(ci, F.elipse(0.16, 0.09, 0, 0.23, 0.25), '#ffffff', { p: 0.05 });
      pieza(ci, F.elipse(0.1, 0.045, -0.1, 0.2, 0.3), '#2f2a35', { z: 0.052, p: 0.01 });
      pieza(ci, F.poli([[0.1, 0.25], [0.15, 0.23], [0.2, 0.44], [0.15, 0.45]]), '#ffffff', { p: 0.04 });
      const cb = grupo(ci, 0.175, 0.45, 0);
      pieza(cb, F.circ(0.05), '#ffffff', { p: 0.045 });
      pieza(cb, F.poli([[0.03, 0.025], [0.24, -0.03], [0.03, -0.025]]), '#e2483d', { p: 0.03 });
      cada((t) => (cb.rotation.z = Math.max(0, Math.sin(t * 0.8)) ** 8 * (0.9 + Math.sin(t * 26) * 0.12)));

      const casa = (g, x, w, h, muro, tejado, z = 0) => {
        pieza(g, F.rect(w, h, x), muro, { p: 0.22, z: z - 0.11 });
        pieza(g, F.poli([[x - w / 2 - 0.06, h], [x + w / 2 + 0.06, h], [x + w / 2 - 0.08, h + 0.23], [x - w / 2 + 0.08, h + 0.23]]), tejado, { p: 0.28, z: z - 0.14 });
        pieza(g, F.arco(0.14, 0.27, x), '#7a4a35', { z: z + 0.112, p: 0.01 });
        for (const s of [-1, 1]) {
          pieza(g, F.rect(0.1, 0.14, x + s * w * 0.29, h * 0.56), '#4b5f86', { z: z + 0.112, p: 0.006 });
          pieza(g, F.rect(0.035, 0.16, x + s * w * 0.29 - 0.07, h * 0.55), '#4c8a66', { z: z + 0.112, p: 0.014 });
          pieza(g, F.rect(0.035, 0.16, x + s * w * 0.29 + 0.07, h * 0.55), '#4c8a66', { z: z + 0.112, p: 0.014 });
        }
      };
      const c1 = lam(-0.75, -0.42, 0.28);
      casa(c1, -0.38, 0.66, 0.62, '#fffaf0', '#c8553d');
      casa(c1, 0.32, 0.62, 0.48, '#f2b08a', '#a9452f', 0.03);
      pieza(c1, F.rect(0.1, 0.24, -0.52, 0.78), '#e8d9bd', { p: 0.09, z: -0.05 });
      humo(k, c1, -0.52, 1.05, 0);
      const c2 = lam(1.28, -0.35, 0.36);
      casa(c2, 0, 0.7, 0.55, '#fffaf0', '#c8553d');
      const ol = lam(-1.52, 0.18, 0.5);
      arbol(k, ol, { alto: 0.42, r: 0.3, copa: '#7f9a68', copa2: '#a3b98a' });
      const ov = lam(1.1, 0.38, 0.6);
      const oveja = (x, z, e) => {
        const o = grupo(ov, x, 0, z); o.scale.setScalar(e);
        for (const p of [-0.12, -0.05, 0.07, 0.13]) pieza(o, F.rect(0.025, 0.14, p), '#3a2f33');
        pieza(o, [F.circ(0.09, -0.1, 0.2), F.circ(0.1, 0, 0.23), F.circ(0.09, 0.1, 0.2), F.circ(0.09, 0, 0.16)], '#fffaf0', { p: 0.09, z: -0.03 });
        const c = grupo(o, 0.2, 0.25, 0.02);
        pieza(c, F.elipse(0.07, 0.05, 0.02, 0, -0.5), '#3a2f33', { p: 0.05 });
        cada((t) => (c.rotation.z = -0.5 + Math.sin(t * 1.3 + x * 9) * 0.35));
      };
      oveja(0, 0, 1); oveja(0.5, 0.05, 0.82);
    },
  },

  // 2. La casa donde creciste: casa de muñecas
  {
    suelo(g) {
      g.fillStyle = 'rgba(255,255,255,.35)';
      g.beginPath(); g.moveTo(-0.16, -0.3); g.lineTo(0.16, -0.3); g.quadraticCurveTo(0.2, 0.3, 0.62, 0.72); g.lineTo(0.1, 0.72); g.quadraticCurveTo(-0.2, 0.3, -0.16, -0.3); g.fill();
      g.fillStyle = 'rgba(40,110,90,.18)'; g.beginPath(); g.ellipse(0, -0.5, 1.75, 0.55, 0, 0, TAU); g.fill();
    },
    construir(k) {
      const { pieza, grupo, lam, cada } = k;
      const c = lam(-0.12, -0.72);
      const P = 0.44;
      pieza(c, F.rect(2.2, 1.56), '#fffaf0', { p: 0.05, z: -0.05 });
      const cuartos = [[-0.53, 0.06, '#f4a65b'], [0.53, 0.06, '#f7d774'], [-0.53, 0.82, '#8fb8dc'], [0.53, 0.82, '#e58a8f']];
      for (const [x, y, col] of cuartos) pieza(c, F.rect(1.0, 0.7, x, y), col, { p: 0.008, z: 0.001 });
      for (const y of [0, 0.75, 1.5]) pieza(c, F.rect(2.2, 0.06, 0, y), '#fffaf0', { p: P });
      for (const x of [-1.07, 0, 1.07]) pieza(c, F.rect(0.06, 1.5, x), '#fffaf0', { p: P });
      pieza(c, F.poli([[-1.24, 1.56], [1.24, 1.56], [0.72, 2.06], [-0.72, 2.06]]), '#c8553d', { p: P + 0.1, z: -0.08 });
      for (let i = 0; i < 4; i++) pieza(c, F.rect(2.3 - i * 0.24, 0.02, 0, 1.63 + i * 0.12), '#a9402c', { p: 0.012, z: P + 0.02 });
      pieza(c, F.rect(0.2, 0.36, 0.52, 1.95), '#f2dcc0', { p: 0.16, z: 0.12 });
      humo(k, c, 0.52, 2.32, 0.2, '#ffffff', 4, 0.34);
      // cocina
      pieza(c, F.rect(0.5, 0.035, -0.6, 0.3), '#8a5a3c', { p: 0.2, z: 0.14 });
      for (const x of [-0.8, -0.4]) pieza(c, F.rect(0.03, 0.24, x, 0.06), '#8a5a3c', { p: 0.18, z: 0.15 });
      pieza(c, F.poli([[-0.68, 0.335], [-0.5, 0.335], [-0.47, 0.44], [-0.71, 0.44]]), '#c23b2c', { p: 0.12, z: 0.18 });
      pieza(c, F.rect(0.2, 0.3, -0.18, 0.06), '#fffaf0', { p: 0.2, z: 0.02 });
      humo(k, c, -0.59, 0.46, 0.24, '#fffaf0', 3, 0.22);
      const la = grupo(c, -0.6, 0.75, 0.24);
      pieza(la, F.rect(0.012, 0.12, 0, -0.12), '#33272a', { p: 0.012 });
      pieza(la, F.poli([[-0.12, -0.2], [0.12, -0.2], [0.05, -0.11], [-0.05, -0.11]]), '#4c8a66', { p: 0.1, z: -0.05 });
      cada((t) => (la.rotation.z = Math.sin(t * 1.7) * 0.12));
      // salón con la tele
      pieza(c, F.rect(0.5, 0.17, 0.38, 0.08, 0.04), '#3f7f8c', { p: 0.24, z: 0.08 });
      pieza(c, F.rect(0.5, 0.33, 0.38, 0.08, 0.05), '#35707c', { p: 0.07, z: 0.03 });
      pieza(c, F.rect(0.24, 0.12, 0.86, 0.06), '#8a5a3c', { p: 0.18, z: 0.12 });
      pieza(c, F.rect(0.26, 0.2, 0.86, 0.18, 0.02), '#5a3b2c', { p: 0.16, z: 0.13 });
      const tele = pieza(c, F.rect(0.17, 0.14, 0.84, 0.21, 0.02), '#dff3f0', { p: 0.006, z: 0.292, luz: true });
      for (const s of [-1, 1]) pieza(c, F.rect(0.01, 0.15, 0, 0), '#33272a', { x: 0.86, y: 0.38, z: 0.2, p: 0.01, giro: s * 0.5 });
      cada((t) => (tele.visible = Math.sin(t * 9) + Math.sin(t * 5.3) > -1.5));
      // dormitorio
      pieza(c, F.rect(0.64, 0.12, -0.5, 0.88), '#fffaf0', { p: 0.26, z: 0.08 });
      pieza(c, F.rect(0.42, 0.14, -0.4, 0.88), '#c23b2c', { p: 0.28, z: 0.07 });
      pieza(c, F.rect(0.05, 0.32, -0.84, 0.81), '#8a5a3c', { p: 0.28, z: 0.07 });
      pieza(c, F.rect(0.26, 0.3, -0.3, 1.13), '#fbeab5', { p: 0.01, z: 0.01 });
      pieza(c, F.rect(0.02, 0.3, -0.3, 1.13), '#fffaf0', { p: 0.012, z: 0.02 });
      // cuarto de los niños
      pieza(c, F.rect(0.36, 0.42, 0.78, 0.81), '#a8623f', { p: 0.14, z: 0.03 });
      for (const y of [0.94, 1.08]) for (let i = 0; i < 5; i++) pieza(c, F.rect(0.035, 0.09, 0.66 + i * 0.055, y), ['#f7d774', '#4c8a66', '#fffaf0', '#c23b2c', '#3f7f8c'][i], { p: 0.012, z: 0.172 });
      const cab = grupo(c, 0.32, 0.81, 0.24);
      pieza(cab, F.poli([[-0.13, 0.13], [0.09, 0.13], [0.13, 0.26], [0.19, 0.24], [0.17, 0.31], [0.09, 0.33], [0.05, 0.23], [-0.13, 0.22]]), '#fffaf0', { p: 0.05 });
      pieza(cab, F.poli([[-0.18, 0.03], [-0.1, 0], [0.1, 0], [0.18, 0.03], [0.1, 0.13], [0.07, 0.13], [0.09, 0.04], [-0.09, 0.04], [-0.07, 0.13], [-0.1, 0.13]]), '#c23b2c', { p: 0.05 });
      cada((t) => (cab.rotation.z = Math.sin(t * 2.8) * 0.13));

      const te = lam(1.52, -0.05, 0.35);
      pieza(te, F.rect(0.035, 0.85, -0.36), '#8a5a3c'); pieza(te, F.rect(0.035, 0.85, 0.36), '#8a5a3c');
      pieza(te, F.rect(0.72, 0.01, 0, 0.78), '#33272a', { p: 0.01 });
      const ropa = [
        [F.poli([[-0.1, 0], [0.1, 0], [0.16, -0.07], [0.11, -0.12], [0.08, -0.09], [0.08, -0.26], [-0.08, -0.26], [-0.08, -0.09], [-0.11, -0.12], [-0.16, -0.07]]), '#fffaf0', -0.19],
        [F.poli([[-0.07, 0], [0.07, 0], [0.09, -0.3], [0.02, -0.3], [0, -0.1], [-0.02, -0.3], [-0.09, -0.3]]), '#2f5fa8', 0.05],
        [F.poli([[-0.06, 0], [0.06, 0], [0.12, -0.25], [-0.12, -0.25]]), '#e0574a', 0.24],
      ].map(([f, col, x]) => { const g = grupo(te, x, 0.785, 0.012); pieza(g, f, col, { p: 0.015 }); return g; });
      cada((t) => ropa.forEach((r, i) => { r.rotation.x = Math.sin(t * 1.9 + i) * 0.28; r.rotation.z = Math.sin(t * 1.3 + i * 2) * 0.05; }));

      const li = lam(-1.6, -0.1, 0.42);
      arbol(k, li, { alto: 0.55, r: 0.33, copa: '#3f8a5a', copa2: '#57a56d' });
      for (const [x, y] of [[-0.18, 0.62], [0.1, 0.58], [0.2, 0.75], [-0.05, 0.86], [-0.24, 0.8]]) pieza(li, F.elipse(0.045, 0.035, x, y), '#ffd84d', { p: 0.03, z: 0.08 });

      const ge = lam(-0.78, 0.36, 0.55);
      [-0.3, 0, 0.3].forEach((x, i) => {
        pieza(ge, F.poli([[x - 0.07, 0], [x + 0.07, 0], [x + 0.1, 0.17], [x - 0.1, 0.17]]), '#c96a42', { p: 0.13, z: -0.05 });
        const m = grupo(ge, x, 0.17, 0.01);
        pieza(m, [F.circ(0.08, -0.05, 0.05), F.circ(0.08, 0.05, 0.06), F.circ(0.07, 0, 0.11)], '#3f8a5a');
        for (const [a, b] of [[-0.06, 0.12], [0.05, 0.14], [0, 0.06], [-0.01, 0.2]]) pieza(m, F.circ(0.035, a, b), ['#e2483d', '#f58ba0', '#e2483d'][i], { z: 0.036, p: 0.015 });
        cada((t) => (m.rotation.z = Math.sin(t * 1.5 + i) * 0.06));
      });
    },
  },

  // 3. El cole y la calle: cometa, columpio, peonza y rayuela
  {
    suelo(g) {
      g.save(); g.translate(1.18, 0.2); g.rotate(0.16);
      g.strokeStyle = '#fffaf0'; g.lineWidth = 0.022; g.fillStyle = '#fffaf0'; g.font = '0.13px Caprasimo, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const c = 0.22;
      [[0, 0], [0, -1], [-0.5, -2], [0.5, -2], [0, -3], [-0.5, -4], [0.5, -4]].forEach(([x, y], i) => { g.strokeRect(x * c - c / 2, y * c - c / 2 + 0.3, c, c); g.fillText(i + 1, x * c, y * c + 0.31); });
      g.restore();
    },
    construir(k) {
      const { pieza, solido, grupo, lam, brote, cada, hilo } = k;
      const e = lam(-0.1, -1.1);
      pieza(e, F.rect(2.7, 0.92), '#fbe6bb', { p: 0.2, z: -0.1 });
      pieza(e, F.rect(2.8, 0.07, 0, 0.92), '#b7472f', { p: 0.26, z: -0.12 });
      pieza(e, F.rect(0.86, 1.22), '#fff4d8', { p: 0.3, z: -0.1 });
      pieza(e, F.poli([[-0.52, 1.22], [0.52, 1.22], [0, 1.58]]), '#b7472f', { p: 0.34, z: -0.12 });
      pieza(e, F.arco(0.3, 0.46), '#2f7f77', { p: 0.015, z: 0.2 });
      pieza(e, F.rect(0.012, 0.42), '#1f5c56', { p: 0.018, z: 0.2 });
      pieza(e, F.circ(0.17, 0, 0.9), '#ffffff', { p: 0.02, z: 0.2 });
      const hm = grupo(e, 0, 0.9, 0.222), hh = grupo(e, 0, 0.9, 0.222);
      pieza(hm, F.rect(0.016, 0.135), '#33272a', { p: 0.006 }); pieza(hh, F.rect(0.02, 0.085), '#33272a', { p: 0.006 });
      cada((t) => { hm.rotation.z = -t * 0.8; hh.rotation.z = -t * 0.8 / 12 - 1; });
      for (const s of [-1, 1]) { ventanas(k, e, 3, 2, { x: s * 0.9, y: 0.14, dx: 0.27, dy: 0.38, w: 0.17, h: 0.25, z: 0.1, color: '#5b8fb5' }); }
      const ca = grupo(e, 0, 1.36, 0.2);
      pieza(ca, F.poli([[-0.025, 0.02], [0.025, 0.02], [0.065, -0.1], [-0.065, -0.1]]), '#f2b632', { p: 0.03 });
      cada((t) => (ca.rotation.z = Math.sin(t * 7) * 0.4 * Math.max(0, Math.sin(t * 0.5)) ** 3));

      const co = lam(-1.3, -0.12, 0.25);
      for (const s of [-1, 1]) {
        const p = grupo(co, s * 0.38, 0, 0);
        pieza(p, F.rect(0.045, 1.12), '#c23b2c', { giro: s * 0.1, z: 0.12 }); pieza(p, F.rect(0.045, 1.12), '#c23b2c', { giro: s * 0.1, z: -0.12 });
      }
      pieza(co, F.rect(0.72, 0.05, 0, 1.08), '#c23b2c', { p: 0.3, z: -0.13 });
      const as = grupo(co, 0, 1.08, 0.02);
      pieza(as, F.rect(0.012, 0.76, -0.14, -0.76), '#6d5540', { p: 0.012 }); pieza(as, F.rect(0.012, 0.76, 0.14, -0.76), '#6d5540', { p: 0.012 });
      pieza(as, F.rect(0.36, 0.04, 0, -0.78), '#f2b632', { p: 0.18, z: -0.09 });
      cada((t) => (as.rotation.x = Math.sin(t * 1.9) * 0.62));

      const cm = brote(0.95, 1.72, -0.35, 0.55), cometa = grupo(cm);
      pieza(cometa, F.poli([[0, 0.34], [0.24, 0.06], [0, -0.4], [-0.24, 0.06]]), '#e2483d', { p: 0.02 });
      pieza(cometa, F.poli([[0, 0.34], [0.24, 0.06], [0, 0.06]]), '#f7d774', { p: 0.01, z: 0.021 });
      pieza(cometa, F.poli([[0, -0.4], [-0.24, 0.06], [0, 0.06]]), '#f7d774', { p: 0.01, z: 0.021 });
      const lazos = [0, 1, 2, 3].map((i) => pieza(cm, F.poli([[-0.07, 0.035], [0, 0], [-0.07, -0.035], [0.07, -0.035], [0, 0], [0.07, 0.035]]), ['#3f7fb5', '#fffaf0', '#3f9a78', '#fffaf0'][i], { p: 0.012 }));
      const cuerda = hilo(cm, '#fffaf0', 0.006);
      cada((t) => {
        const x = Math.sin(t * 0.9) * 0.22, y = Math.sin(t * 1.6) * 0.09;
        cometa.position.set(x, y, 0); cometa.rotation.z = -x * 1.4 - 0.2;
        lazos.forEach((l, i) => { l.position.set(x - 0.1 - i * 0.075 + Math.sin(t * 2.6 - i * 0.9) * 0.07, y - 0.5 - i * 0.14, 0); l.rotation.z = Math.sin(t * 2.6 - i) * 0.6; });
        cuerda(x, y, 0, -0.55, -1.7, 0.65);
      });

      const pe = brote(-0.32, 0, 0.32, 0.62), eje = grupo(pe);
      const perfil = [[0.001, 0], [0.02, 0.03], [0.05, 0.1], [0.17, 0.24], [0.19, 0.31], [0.13, 0.38], [0.04, 0.4], [0.035, 0.48], [0.001, 0.49]].map(([a, b]) => new THREE.Vector2(a, b));
      const cuerpo = solido(eje, new THREE.LatheGeometry(perfil, 28), '#2f7f77');
      for (const [y, r, col] of [[0.29, 0.187, '#f7d774'], [0.23, 0.165, '#e2483d']]) solido(cuerpo, new THREE.TorusGeometry(r, 0.014, 8, 28), col, { y }).rotation.x = Math.PI / 2;
      pieza(cuerpo, F.rect(0.03, 0.1, 0, 0.28), '#fffaf0', { z: 0.172, p: 0.012 });
      cada((t) => { cuerpo.rotation.y = t * 13; eje.rotation.set(Math.sin(t * 2.1) * 0.16, 0, Math.cos(t * 2.1) * 0.16); eje.position.x = Math.sin(t * 0.5) * 0.12; });

      const ba = brote(0.4, 0, 0.12, 0.7);
      const bo = solido(ba, new THREE.SphereGeometry(0.15, 28, 18), '#e2483d');
      solido(bo, new THREE.TorusGeometry(0.146, 0.018, 8, 32), '#fffaf0');
      cada((t) => { const r = Math.abs(Math.sin(t * 2.7)); bo.position.y = 0.15 + r * 0.55; bo.rotation.z = -t * 2; const a = r < 0.12 ? 0.86 : 1; bo.scale.set(1 / a, a, 1 / a); });
    },
  },

  // 4. Tus quince, tus veinte: la ciudad de noche y el radiocasete
  {
    suelo(g) {
      for (let i = 5; i > 0; i--) { g.fillStyle = i % 2 ? 'rgba(255,120,160,.16)' : 'rgba(80,220,230,.13)'; g.beginPath(); g.ellipse(-0.1, 0.02, i * 0.36, i * 0.17, 0, 0, TAU); g.fill(); }
    },
    construir(k) {
      const { pieza, grupo, lam, brote, cada } = k;
      const f = lam(0, -1.12);
      pieza(f, F.circ(0.3), '#fbe39a', { x: -1.3, y: 1.62, z: -0.05, luz: true });
      const ed = (x, w, h, col, c, r, s) => { pieza(f, F.rect(w, h, x), col, { p: 0.12, z: s * 0.04 }); ventanas(k, f, c, r, { x, y: 0.12, z: s * 0.04 + 0.121, salto: 3, luz: true, w: 0.085, h: 0.11, dx: 0.17, dy: 0.21, color: s ? '#ffd86b' : '#ff9fb4' }); };
      ed(-1.6, 0.5, 1.05, '#3a2268', 2, 4, 1); ed(-1.12, 0.52, 1.4, '#472c7c', 3, 6, 0); ed(-0.58, 0.6, 1.0, '#3a2268', 3, 4, 1);
      ed(0.02, 0.5, 1.62, '#472c7c', 2, 7, 0); ed(0.56, 0.56, 1.12, '#3a2268', 3, 5, 1); ed(1.1, 0.5, 1.5, '#472c7c', 2, 6, 0); ed(1.6, 0.52, 0.92, '#3a2268', 3, 4, 1);
      pieza(f, F.rect(0.02, 0.36, 0.02, 1.62), '#472c7c'); pieza(f, F.rect(0.2, 0.02, 0.02, 1.84), '#472c7c');

      const r = lam(-0.12, -0.2, 0.28), P = 0.34;
      pieza(r, F.rect(2.15, 1.0, 0, 0.04, 0.09), '#f05a7e', { p: P, z: -P / 2 });
      const asa = F.rect(1.5, 0.3, 0, 0.98, 0.08); const ha = new THREE.Path(); [[-0.67, 1.0], [-0.67, 1.2], [0.67, 1.2], [0.67, 1.0]].forEach(([x, y], i) => (i ? ha.lineTo(x, y) : ha.moveTo(x, y))); asa.holes.push(ha);
      pieza(r, asa, '#3a2268', { p: 0.09, z: -0.05 });
      const z = P / 2;
      const conos = [-0.71, 0.71].map((x) => {
        pieza(r, F.circ(0.33, x, 0.46), '#fffaf0', { z, p: 0.02 }); pieza(r, F.circ(0.295, x, 0.46), '#2b1a4e', { z: z + 0.02, p: 0.012 });
        const c = grupo(r, x, 0.46, z + 0.032);
        pieza(c, F.anillo(0.24, 0.2), '#7c5cc0', { p: 0.012 }); pieza(c, F.anillo(0.17, 0.135), '#7c5cc0', { p: 0.018 }); pieza(c, F.circ(0.09), '#53e0e6', { p: 0.03 });
        return c;
      });
      pieza(r, F.rect(0.62, 0.38, 0, 0.2, 0.04), '#fffaf0', { z, p: 0.02 }); pieza(r, F.rect(0.54, 0.3, 0, 0.24, 0.03), '#2b1a4e', { z: z + 0.02, p: 0.008 });
      pieza(r, F.rect(0.44, 0.23, 0, 0.275, 0.02), '#ffd86b', { z: z + 0.028, p: 0.012 });
      const rue = [-0.11, 0.11].map((x) => { const g = grupo(r, x, 0.385, z + 0.041); pieza(g, F.circ(0.066), '#fffaf0', { p: 0.008 }); pieza(g, F.estrella(0.055, 0.026, 6), '#2b1a4e', { p: 0.014 }); return g; });
      pieza(r, F.rect(0.62, 0.13, 0, 0.8, 0.02), '#fffaf0', { z, p: 0.015 });
      for (let i = 0; i < 9; i++) pieza(r, F.rect(0.008, i % 2 ? 0.04 : 0.07, -0.26 + i * 0.065, 0.83), '#2b1a4e', { z: z + 0.015, p: 0.006 });
      const dial = pieza(r, F.rect(0.016, 0.11, 0, 0.81), '#e2483d', { z: z + 0.021, p: 0.008 });
      ['#53e0e6', '#ffd86b', '#fffaf0', '#53e0e6', '#ffd86b'].forEach((c, i) => pieza(r, F.rect(0.1, 0.07, -0.26 + i * 0.13, 0.65, 0.01), c, { z, p: 0.045 }));
      for (const x of [-0.92, -0.76, 0.76, 0.92]) pieza(r, F.circ(0.05, x, 0.89), '#fffaf0', { z, p: 0.05 });
      const an = pieza(r, F.rect(0.018, 1.0), '#e9e4f5', { x: 0.92, y: 1.03, z: -0.1, p: 0.018, giro: -0.42 });
      cada((t) => {
        const b = Math.max(0, Math.sin(t * 6.2)) ** 6;
        conos.forEach((c) => c.scale.set(1 + b * 0.09, 1 + b * 0.09, 1 + b * 2.4));
        rue.forEach((g) => (g.rotation.z = -t * 1.8));
        dial.position.x = Math.sin(t * 0.4) * 0.24; an.rotation.z = -0.42 + b * 0.012;
        r.scale.y = 1 + b * 0.012;
      });
      const nota = () => [F.elipse(0.075, 0.055, 0, 0, 0.4), F.poli([[0.05, 0.01], [0.075, 0.01], [0.075, 0.33], [0.05, 0.33]]), F.poli([[0.05, 0.33], [0.075, 0.33], [0.2, 0.2], [0.19, 0.15], [0.05, 0.25]])];
      [[-1.55, 0.95, '#53e0e6'], [1.45, 1.35, '#ffd86b'], [-0.6, 1.62, '#ffd86b'], [0.62, 1.75, '#ff8fab']].forEach(([x, y, c], i) => {
        const g = brote(x, y, 0.05 + (i % 2) * 0.1, 0.6 + i * 0.08), n = pieza(g, nota(), c, { p: 0.03, esc: 1.15 });
        cada((t) => { n.position.y = Math.sin(t * 1.7 + i * 1.6) * 0.09; n.rotation.z = Math.sin(t * 2.1 + i) * 0.24; });
      });
      const ci = lam(1.4, 0.3, 0.5);
      pieza(ci, F.rect(0.62, 0.4, 0, 0, 0.03), '#53c9d0', { p: 0.05, giro: 0.12 });
      const cg = grupo(ci, 0, 0, 0.05); cg.rotation.z = 0.12;
      pieza(cg, F.rect(0.5, 0.2, 0, 0.13, 0.02), '#fffaf0', { p: 0.01 }); pieza(cg, F.rect(0.24, 0.09, 0, 0.17, 0.03), '#2b1a4e', { p: 0.014 });
      for (const x of [-0.17, 0.17]) pieza(cg, F.circ(0.035, x, 0.215), '#2b1a4e', { p: 0.014 });
      pieza(cg, F.rect(0.5, 0.05, 0, 0.285), '#f05a7e', { p: 0.014 });
    },
  },

  // 5. Salir al mundo: el tren sobre el viaducto
  {
    suelo(g) {
      g.fillStyle = '#6fb4d8'; g.beginPath(); g.moveTo(-0.5, -1.4); g.bezierCurveTo(0.4, -0.7, -0.7, -0.2, 0.2, 0.68); g.lineTo(0.72, 0.68); g.bezierCurveTo(-0.1, -0.2, 0.9, -0.7, 0.05, -1.4); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 0.018;
      for (const [x, y] of [[0.05, -0.5], [0.12, 0.05], [0.3, 0.42]]) { g.beginPath(); g.moveTo(x - 0.09, y); g.quadraticCurveTo(x, y - 0.04, x + 0.09, y); g.stroke(); }
    },
    construir(k) {
      const { pieza, grupo, lam, cada } = k;
      const f = lam(0, -1.12);
      const pico = (x, w, h, c, z) => {
        pieza(f, F.poli([[x - w / 2, 0], [x + w / 2, 0], [x + w * 0.12, h * 0.8], [x, h], [x - w * 0.16, h * 0.74]]), c, { z });
        pieza(f, F.poli([[x - w * 0.16, h * 0.74], [x - w * 0.08, h * 0.68], [x - w * 0.02, h * 0.76], [x + w * 0.05, h * 0.7], [x + w * 0.12, h * 0.8], [x, h]]), '#ffffff', { z: z + 0.036, p: 0.01 });
      };
      pico(-1.0, 1.9, 1.5, '#7d97c4', 0); pico(0.35, 1.9, 1.85, '#6783b5', -0.05); pico(1.35, 1.4, 1.3, '#8ea7cf', 0.05);
      const nubes = [[-0.4, 1.75, 0.9], [1.0, 1.72, 0.7]].map(([x, y, e], i) => { const n = pieza(f, F.nube(e), '#ffffff', { x, y, z: 0.1 }); cada((t) => (n.position.x = x + Math.sin(t * 0.25 + i * 2) * 0.22)); return n; });

      const v = lam(0, -0.4, 0.2), H = 0.74;
      const puente = F.rect(3.75, H);
      for (let i = 0; i < 6; i++) { const x = -1.55 + i * 0.62, h = new THREE.Path(); h.moveTo(x - 0.23, 0.001); h.lineTo(x - 0.23, 0.36); h.absarc(x, 0.36, 0.23, Math.PI, 0, true); h.lineTo(x + 0.23, 0.001); h.closePath(); puente.holes.push(h); }
      pieza(v, puente, '#e3bd8c', { p: 0.26, z: -0.13 });
      pieza(v, F.rect(3.8, 0.06, 0, H), '#b98554', { p: 0.34, z: -0.17 });
      const tren = [];
      const vagon = (col, loco) => {
        const g = grupo(v, 0, H + 0.06, 0);
        for (const x of [-0.15, 0.15]) pieza(g, F.circ(0.055, x, 0.055), '#33272a', { p: 0.2, z: -0.1 });
        if (loco) {
          pieza(g, F.poli([[-0.24, 0.07], [0.27, 0.07], [0.27, 0.16], [0.2, 0.34], [-0.24, 0.36]]), col, { p: 0.2, z: -0.1 });
          pieza(g, F.poli([[0.08, 0.22], [0.235, 0.22], [0.19, 0.31], [0.08, 0.31]]), '#dff0f5', { p: 0.008, z: 0.1 });
          pieza(g, F.rect(0.5, 0.03, 0.01, 0.13), '#ffd84d', { p: 0.008, z: 0.1 });
        } else {
          pieza(g, F.rect(0.48, 0.28, 0, 0.07, 0.03), col, { p: 0.2, z: -0.1 });
          for (const x of [-0.14, 0, 0.14]) pieza(g, F.rect(0.09, 0.09, x, 0.2), '#dff0f5', { p: 0.008, z: 0.1 });
          pieza(g, F.rect(0.48, 0.03, 0, 0.13), '#ffd84d', { p: 0.008, z: 0.1 });
        }
        tren.push(g);
      };
      vagon('#d8402f', true); vagon('#d8402f'); vagon('#2f5fa8'); vagon('#d8402f');
      cada((t) => tren.forEach((g, i) => { const x = ((t * 0.55 - i * 0.53 + 40) % 4.6) - 2.3; g.position.x = x; g.visible = Math.abs(x) < 1.62; g.position.y = H + 0.06 + Math.abs(Math.sin(t * 9 + i)) * 0.006; }));
      for (const s of [-1, 1]) {
        const m = lam(s * 1.68, -0.24, 0.32);
        pieza(m, F.colina(0.98, 1.36), s < 0 ? '#5f9450' : '#6ba05a', { p: 0.07 });
        for (const [x, y, e] of [[-0.12, 0.25, 0.9], [0.14, 0.42, 0.75], [-0.02, 0.72, 0.7]]) pieza(m, F.poli([[x - 0.11 * e, y], [x + 0.11 * e, y], [x, y + 0.34 * e]]), '#3f7544', { z: 0.071, p: 0.03 });
      }
      const ma = lam(-0.88, 0.34, 0.5);
      pieza(ma, F.rect(0.86, 0.54, 0, 0.02, 0.05), '#b8532f', { p: 0.24, z: -0.12 });
      for (const x of [-0.26, 0.26]) pieza(ma, F.rect(0.07, 0.56, x, 0.01), '#f0d9a8', { p: 0.26, z: -0.13 });
      pieza(ma, F.anillo(0.11, 0.075, 0, 0.56), '#6d3a25', { p: 0.05, z: -0.02 });
      pieza(ma, F.circ(0.1, 0.02, 0.36), '#5fa8d0', { z: 0.121, p: 0.01 }); pieza(ma, F.estrella(0.1, 0.045, 5, -0.1, 0.18), '#ffd84d', { z: 0.121, p: 0.01 }); pieza(ma, F.rect(0.17, 0.1, 0.1, 0.13), '#fffaf0', { z: 0.121, p: 0.01, giro: 0.12 });
      const se = lam(1.08, 0.36, 0.58);
      pieza(se, F.rect(0.055, 0.95), '#7a5238');
      const fl = (y, s, c) => pieza(se, F.poli([[-0.24 * s, 0], [0.22 * s, 0], [0.34 * s, 0.075], [0.22 * s, 0.15], [-0.24 * s, 0.15]]), c, { y, z: 0.036, p: 0.025 });
      const fs = [fl(0.74, 1, '#d8402f'), fl(0.54, -1, '#fffaf0'), fl(0.34, 1, '#2f5fa8')];
      cada((t) => fs.forEach((m, i) => (m.rotation.z = Math.sin(t * 1.1 + i * 2) * 0.05)));
    },
  },

  // 6. Ganarte la vida: el despertador, la grúa y la caja de herramientas
  {
    suelo(g) {
      g.strokeStyle = 'rgba(120,90,60,.2)'; g.lineWidth = 0.012;
      for (let x = -2; x <= 2.01; x += 0.25) { g.beginPath(); g.moveTo(x, -1.4); g.lineTo(x, 0.7); g.stroke(); }
      for (let y = -1.4; y <= 0.7; y += 0.25) { g.beginPath(); g.moveTo(-2, y); g.lineTo(2, y); g.stroke(); }
    },
    construir(k) {
      const { pieza, solido, grupo, lam, cada } = k;
      const f = lam(0, -1.12);
      const ed = (x, w, h, col, c, r, z, v) => { pieza(f, F.rect(w, h, x), col, { p: 0.12, z }); ventanas(k, f, c, r, { x, y: 0.12, z: z + 0.121, w: 0.09, h: 0.12, dx: 0.17, dy: 0.22, color: v }); };
      ed(-1.6, 0.56, 1.2, '#3f8a86', 3, 5, 0, '#d9efe8'); ed(-1.05, 0.5, 0.86, '#e2a24a', 2, 3, 0.05, '#fff1d0'); ed(-0.5, 0.56, 1.5, '#59a19a', 3, 6, 0, '#d9efe8');
      ed(0.1, 0.56, 1.02, '#d97a56', 3, 4, 0.05, '#fff1d0'); ed(0.68, 0.5, 1.32, '#3f8a86', 2, 5, 0, '#d9efe8'); ed(1.62, 0.5, 0.72, '#e2a24a', 2, 3, 0.05, '#fff1d0');

      const g = lam(1.2, -0.72, 0.2);
      pieza(g, F.rect(0.035, 1.72, -0.07), '#f2b632'); pieza(g, F.rect(0.035, 1.72, 0.07), '#f2b632');
      for (let i = 0; i < 9; i++) pieza(g, F.rect(0.2, 0.02, 0, 0), '#f2b632', { y: 0.14 + i * 0.185, giro: i % 2 ? 0.7 : -0.7, x: i % 2 ? 0.0 : 0.0, p: 0.03 });
      const br = grupo(g, 0, 1.74, 0.02);
      pieza(br, F.rect(0.2, 0.17, 0, -0.02), '#c23b2c', { p: 0.16, z: -0.08 });
      pieza(br, F.rect(1.35, 0.045, -0.36, 0.13), '#f2b632', { p: 0.05 }); pieza(br, F.poli([[0, 0.17], [0.03, 0.17], [0.03, 0.4], [0, 0.4]]), '#f2b632');
      pieza(br, F.poli([[0, 0.39], [0.02, 0.4], [-0.98, 0.18], [-1.0, 0.17]]), '#8a5a3c', { p: 0.012 }); pieza(br, F.rect(0.15, 0.15, 0.27, 0.01), '#6d5540', { p: 0.12, z: -0.04 });
      const ga = grupo(br, -0.75, 0.13, 0.02);
      const cable = pieza(ga, F.rect(0.012, 1, 0, -1), '#33272a', { p: 0.012 });
      const viga = pieza(ga, F.rect(0.36, 0.08, 0, -0.08), '#c23b2c', { p: 0.08, z: -0.04 });
      cada((t) => { br.rotation.y = Math.sin(t * 0.35) * 0.6 + 0.1; const l = 0.5 + Math.sin(t * 0.6) * 0.22; cable.scale.y = l; viga.position.y = -l; ga.rotation.z = Math.sin(t * 1.4) * 0.05; });

      const d = lam(-0.28, -0.12, 0.35), R = 0.6;
      for (const s of [-1, 1]) pieza(d, F.rect(0.09, 0.24), '#8c2f26', { x: s * 0.38, y: 0, giro: s * 0.42, p: 0.12, z: -0.06 });
      const des = grupo(d, 0, 0.78, 0);
      pieza(des, F.circ(R), '#e2483d', { p: 0.3, z: -0.15, finura: 40 }); pieza(des, F.circ(R * 0.84), '#fffaf0', { p: 0.02, z: 0.15, finura: 40 });
      for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; pieza(des, F.rect(i % 3 ? 0.02 : 0.034, i % 3 ? 0.055 : 0.1, 0, -0.05), '#33272a', { x: Math.sin(a) * 0.42, y: Math.cos(a) * 0.42, z: 0.17, p: 0.008, giro: -a }); }
      const aH = grupo(des, 0, 0, 0.18), aM = grupo(des, 0, 0, 0.19), aS = grupo(des, 0, 0, 0.2);
      pieza(aH, F.rect(0.042, 0.25, 0, -0.03), '#33272a', { p: 0.01 }); pieza(aM, F.rect(0.03, 0.38, 0, -0.03), '#33272a', { p: 0.01 }); pieza(aS, F.rect(0.012, 0.42, 0, -0.08), '#e2483d', { p: 0.008 });
      pieza(des, F.circ(0.045), '#e2483d', { z: 0.2, p: 0.02 });
      const camp = [-1, 1].map((s) => { const c = grupo(des, s * 0.33, 0.56, 0); c.rotation.z = -s * 0.5; pieza(c, F.medio(0.2), '#f2b632', { p: 0.22, z: -0.11 }); pieza(c, F.rect(0.03, 0.06, 0, 0.19), '#8c2f26'); return c; });
      const mar = grupo(des, 0, 0.58, 0); pieza(mar, F.rect(0.03, 0.17), '#33272a'); pieza(mar, F.circ(0.05, 0, 0.18), '#33272a', { p: 0.06, z: -0.02 });
      cada((t) => {
        const h = new Date(), s = h.getSeconds() + h.getMilliseconds() / 1000, m = h.getMinutes() + s / 60;
        aS.rotation.z = -(s / 60) * TAU; aM.rotation.z = -(m / 60) * TAU; aH.rotation.z = -(((h.getHours() % 12) + m / 60) / 12) * TAU;
        const suena = t % 7 < 1.1 ? 1 : 0;
        des.rotation.z = Math.sin(t * 60) * 0.035 * suena; mar.rotation.z = Math.sin(t * 60) * 0.55 * suena;
        camp.forEach((c, i) => (c.position.y = 0.56 + Math.sin(t * 70 + i) * 0.012 * suena));
      });

      const h = lam(1.08, 0.24, 0.5);
      pieza(h, F.rect(0.82, 0.32, 0, 0, 0.02), '#2f6f8f', { p: 0.3, z: -0.1 }); pieza(h, F.rect(0.86, 0.05, 0, 0.3), '#24566f', { p: 0.34, z: -0.12 }); pieza(h, F.rect(0.14, 0.07, 0, 0.17), '#f2b632', { z: 0.2, p: 0.015 });
      pieza(h, F.rect(0.045, 0.42), '#a8703f', { x: -0.24, y: 0.3, z: 0.02, giro: 0.14 }); pieza(h, F.poli([[-0.13, 0], [0.1, 0], [0.1, 0.1], [-0.07, 0.1]]), '#6b6f7a', { x: -0.3, y: 0.7, z: 0, p: 0.08, giro: 0.14 });
      pieza(h, F.rect(0.055, 0.3), '#8b919e', { x: 0.03, y: 0.3, z: 0.04 }); const ll = F.anillo(0.09, 0.05, 0.03, 0.66); pieza(h, ll, '#8b919e', { z: 0.04 });
      pieza(h, F.rect(0.05, 0.22), '#e2483d', { x: 0.27, y: 0.3, z: 0.02, giro: -0.12 }); pieza(h, F.poli([[-0.07, 0], [0.07, 0], [0.08, 0.17], [-0.08, 0.17]]), '#f7e2b0', { x: 0.295, y: 0.51, z: 0.02, giro: -0.12 });
      const c = lam(-1.42, 0.3, 0.58);
      solido(c, new THREE.CylinderGeometry(0.17, 0.15, 0.34, 28), '#fffaf0', { y: 0.17 }); solido(c, new THREE.CylinderGeometry(0.145, 0.145, 0.01, 24), '#5a3524', { y: 0.342 });
      solido(c, new THREE.TorusGeometry(0.09, 0.025, 8, 20), '#fffaf0', { x: 0.19, y: 0.18 }); solido(c, new THREE.TorusGeometry(0.163, 0.012, 6, 28), '#2f6f8f', { y: 0.25 }).rotation.x = Math.PI / 2;
      humo(k, c, 0, 0.4, 0, '#ffffff', 3, 0.42);
    },
  },

  // 7. Amores: almendros, un banco, la farola y las golondrinas
  {
    suelo(g) {
      const c = g.createRadialGradient(0.62, 0.1, 0.05, 0.62, 0.1, 0.95); c.addColorStop(0, 'rgba(255,226,140,.6)'); c.addColorStop(1, 'rgba(255,226,140,0)');
      g.save(); g.scale(1, 0.62); g.fillStyle = c; g.fillRect(-2, -1.4, 4, 3); g.restore();
      g.fillStyle = 'rgba(246,170,180,.75)';
      for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 0.13 * Math.sqrt(i); g.beginPath(); g.ellipse(-1.1 + Math.cos(a) * r * 1.2, -0.25 + Math.sin(a) * r * 0.75, 0.028, 0.017, a, 0, TAU); g.fill(); }
    },
    construir(k) {
      const { pieza, solido, grupo, lam, brote, cada, hilo } = k;
      const f = lam(0, -1.12);
      pieza(f, F.circ(0.46), '#fdeaa8', { x: 0.42, y: 1.6, z: -0.05, luz: true, finura: 40 }); pieza(f, [F.circ(0.08, 0.28, 1.7), F.circ(0.05, 0.52, 1.46), F.circ(0.06, 0.58, 1.76)], '#f3d88a', { z: -0.01, p: 0.006, luz: true });
      pieza(f, F.colina(2.9, 0.66, -0.7), '#1c3260', { z: 0.02 }); pieza(f, F.colina(2.8, 0.5, 0.85), '#243f73', { z: 0.07 });
      [[-1.55, 1.75], [-0.85, 1.95], [-0.35, 1.5], [1.2, 1.95], [1.6, 1.5]].forEach(([x, y], i) => { const g = brote(x, y, -1.1, 0.3 + i * 0.08), e = pieza(g, F.estrella(0.075, 0.03, 4), '#fdeaa8', { luz: true, p: 0.02 }); cada((t) => { e.scale.setScalar(0.75 + Math.sin(t * 2 + i * 1.7) * 0.35); }); });

      const alm = (x, z, e, r) => {
        const a = lam(x, z, r); a.scale.setScalar(1);
        const t0 = grupo(a); t0.scale.setScalar(e);
        pieza(t0, F.poli([[-0.09, 0], [0.09, 0], [0.05, 0.45], [0.26, 0.86], [0.2, 0.89], [0.02, 0.6], [-0.03, 0.62], [-0.22, 0.94], [-0.28, 0.9], [-0.05, 0.45]]), '#5b3d3a', { p: 0.06 });
        const c = grupo(t0, 0, 0.95, 0);
        pieza(c, F.copa(0.5), '#ee8ea0', { z: -0.06 }); pieza(c, F.copa(0.34, -0.16, -0.02), '#f7b4be', { z: 0.07 }); pieza(c, F.copa(0.2, 0.26, 0.14), '#fcd3d8', { z: 0.12 });
        cada((t) => (c.rotation.z = Math.sin(t * 0.8 + x) * 0.03));
      };
      alm(-1.22, -0.5, 1.02, 0.18); alm(1.55, -0.62, 0.78, 0.26);
      const petalos = Array.from({ length: 14 }, (_, i) => { const g = brote(0, 0, 0, 0.6); const m = pieza(g, F.elipse(0.035, 0.02), '#fbc6ce', { p: 0.006 }); return { m, i }; });
      cada((t) => petalos.forEach(({ m, i }) => { const r = (t * 0.13 + i * 0.618) % 1, x = -1.55 + ((i * 0.37) % 1) * 0.9; m.position.set(x + r * 0.75 + Math.sin(t * 1.4 + i) * 0.08, 1.25 * (1 - r) + 0.02, -0.38 + ((i * 0.53) % 1) * 0.75); m.rotation.set(t * 1.6 + i, t + i, 0); }));

      const fa = lam(0.72, 0.0, 0.32);
      pieza(fa, F.poli([[-0.12, 0], [0.12, 0], [0.07, 0.1], [0.045, 0.24], [-0.045, 0.24], [-0.07, 0.1]]), '#17223f', { p: 0.12, z: -0.06 }); pieza(fa, F.rect(0.05, 1.02, 0, 0.2), '#17223f', { p: 0.05, z: -0.025 }); pieza(fa, F.rect(0.32, 0.03, 0, 1.08), '#17223f');
      pieza(fa, F.poli([[-0.075, 1.22], [0.075, 1.22], [0.13, 1.5], [-0.13, 1.5]]), '#ffe28c', { p: 0.16, z: -0.08, luz: true }); pieza(fa, F.poli([[-0.16, 1.5], [0.16, 1.5], [0.05, 1.62], [0, 1.7], [-0.05, 1.62]]), '#17223f', { p: 0.2, z: -0.1 });

      const b = lam(-0.2, 0.14, 0.45), P = 0.34;
      for (const x of [-0.48, 0.48]) { pieza(b, F.rect(0.06, 0.62, x), '#17223f', { p: 0.05, z: -0.05 }); pieza(b, F.rect(0.06, 0.28, x), '#17223f', { p: 0.05, z: P - 0.09 }); }
      for (let i = 0; i < 3; i++) { pieza(b, F.rect(1.16, 0.075, 0, 0.36 + i * 0.105), '#d98a4e', { p: 0.03 }); pieza(b, F.rect(1.16, 0.03, 0, 0.27), '#d98a4e', { p: 0.085, z: 0.02 + i * 0.105 }); }
      const ra = grupo(b, 0.2, 0.32, 0.16); ra.rotation.set(-1.15, 0, -0.7);
      pieza(ra, F.poli([[-0.03, -0.2], [0.03, -0.2], [0.12, 0.08], [-0.12, 0.08]]), '#fffaf0', { p: 0.03 }); [[-0.07, 0.12, '#e2483d'], [0.02, 0.15, '#ffd84d'], [0.08, 0.1, '#e2483d'], [0, 0.07, '#f7b4be']].forEach(([x, y, c]) => solido(ra, new THREE.IcosahedronGeometry(0.05, 1), c, { x, y, z: 0.03 }));
      pieza(b, F.rect(0.24, 0.045, 0, 0), '#2f8a78', { x: -0.28, y: 0.3, z: 0.06, p: 0.17 }); pieza(b, F.rect(0.22, 0.03, 0, 0), '#fffaf0', { x: -0.28, y: 0.345, z: 0.07, p: 0.15 });

      const lu = brote(0, 0, -0.1, 0.5), N = 11, pts = Array.from({ length: N + 1 }, (_, i) => { const s = i / N; return [-1.0 + s * 1.72, 1.42 + s * 0.06 - Math.sin(s * Math.PI) * 0.28, -0.22 + s * 0.24]; });
      pts.slice(1).forEach((p, i) => hilo(lu, '#17223f', 0.007)(...pts[i], ...p));
      pts.slice(1, -1).forEach((p, i) => solido(lu, new THREE.SphereGeometry(0.036, 12, 8), ['#ffe28c', '#ff9f8f', '#a6e3d8'][i % 3], { x: p[0], y: p[1] - 0.05, z: p[2], luz: true }));

      const ave = () => {
        const g = new THREE.Group();
        pieza(g, F.poli([[0.17, 0], [0.09, 0.035], [-0.09, 0.022], [-0.26, 0.07], [-0.16, 0], [-0.26, -0.07], [-0.09, -0.022], [0.09, -0.035]]), '#fffaf0', { p: 0.02 }).rotation.x = -Math.PI / 2;
        const ala = (s) => { const a = grupo(g, 0.02, 0.012, 0); const m = new THREE.Shape(); m.moveTo(0.07, 0); m.quadraticCurveTo(0.03, 0.2, -0.17, 0.33); m.quadraticCurveTo(-0.05, 0.16, -0.07, 0); m.closePath(); const w = pieza(a, m, '#fffaf0', { p: 0.01 }); w.rotation.x = (-s * Math.PI) / 2; return a; };
        return { g, i: ala(1), d: ala(-1) };
      };
      const vu = brote(0, 1.5, 0, 0.65);
      [0, Math.PI].forEach((f0, i) => { const a = ave(); a.g.scale.setScalar(0.95); vu.add(a.g); cada((t) => { const u = t * 0.85 + f0; a.g.position.set(-0.15 + Math.cos(u) * 0.62, 0.16 + Math.sin(u * 2) * 0.13, Math.sin(u) * 0.36); a.g.rotation.set(0, -u - Math.PI / 2, Math.cos(u * 2) * 0.25); const al = Math.sin(t * 11 + i * 2) * 0.55 * (0.45 + 0.55 * Math.max(0, Math.sin(t * 1.3 + i))); a.i.rotation.x = -al; a.d.rotation.x = al; }); });
    },
  },

  // 8. Y entonces llegué yo: la cuna y el móvil
  {
    suelo(g) {
      [['#fffaf0', 1.45, 0.62], ['#ef7f6d', 1.32, 0.55], ['#fffaf0', 1.05, 0.43], ['#7fb0d8', 0.92, 0.37]].forEach(([c, a, b]) => { g.fillStyle = c; g.beginPath(); g.ellipse(0, 0.02, a, b, 0, 0, TAU); g.fill(); });
    },
    construir(k) {
      const { pieza, solido, grupo, lam, brote, cada, hilo } = k;
      const f = lam(0, -1.12);
      pieza(f, F.rect(3.4, 1.85, 0, 0, 0.06), '#7fb0d8');
      for (let x = -7; x <= 7; x++) for (let y = 0; y < 7; y++) if ((x + y) % 2 === 0) pieza(f, F.circ(0.028, x * 0.22, 0.2 + y * 0.24), '#a9cdea', { z: 0.035, p: 0.004, finura: 8 });
      pieza(f, F.rect(3.4, 0.12), '#fffaf0', { z: 0.036, p: 0.02 });
      const v = grupo(f, -0.85, 0.55, 0.036);
      pieza(v, F.rect(0.92, 1.0, 0, 0), '#fffaf0', { p: 0.03 }); pieza(v, F.rect(0.8, 0.88, 0, 0.06), '#27386f', { z: 0.03, p: 0.006 });
      pieza(v, F.luna(0.17, 0.14, 0.62), '#fdeaa8', { z: 0.037, p: 0.012, luz: true });
      [[-0.22, 0.72], [-0.12, 0.42], [0.26, 0.3], [-0.28, 0.24]].forEach(([x, y], i) => { const e = pieza(v, F.estrella(0.045, 0.018, 5), '#fdeaa8', { x, y, z: 0.037, p: 0.01, luz: true }); cada((t) => e.scale.setScalar(0.8 + Math.sin(t * 2.2 + i * 2) * 0.4)); });
      pieza(v, F.rect(0.03, 0.88, 0, 0.06), '#fffaf0', { z: 0.037, p: 0.02 }); pieza(v, F.rect(0.8, 0.03, 0, 0.5), '#fffaf0', { z: 0.037, p: 0.02 });
      const cu = [-1, 1].map((s) => { const c = grupo(v, s * 0.5, 1.02, 0.06); pieza(c, F.poli([[-0.1, 0], [0.1, 0], [0.12 + s * 0.02, -1.08], [-0.12 + s * 0.02, -1.08]]), '#ef7f6d', { p: 0.03 }); return c; });
      cada((t) => cu.forEach((c, i) => (c.rotation.z = Math.sin(t * 0.9 + i * 2) * 0.03)));
      pieza(v, F.rect(1.3, 0.04, 0, 1.02), '#a8703f', { z: 0.05, p: 0.05 });
      const cd = grupo(f, 0.92, 0.95, 0.036); pieza(cd, F.rect(0.5, 0.42), '#a8703f', { p: 0.03 }); pieza(cd, F.rect(0.42, 0.34, 0, 0.04), '#fffaf0', { z: 0.03, p: 0.006 });
      pieza(cd, F.colina(0.4, 0.13, 0), '#6ba05a', { y: 0.045, z: 0.037, p: 0.008 }); pieza(cd, F.circ(0.06, 0.08, 0.27), '#ffd84d', { z: 0.037, p: 0.008 });

      const c = lam(-0.05, -0.22, 0.28), cuna = grupo(c, 0, 0.62, 0);
      cada((t) => (cuna.rotation.z = Math.sin(t * 1.5) * 0.085));
      const B = grupo(cuna, 0, -0.62, 0);
      for (const z of [-0.02, 0.44]) {
        const s = new THREE.Shape(); s.absarc(0, 0.92, 0.92, -Math.PI / 2 - 0.62, -Math.PI / 2 + 0.62); s.absarc(0, 0.92, 0.855, -Math.PI / 2 + 0.62, -Math.PI / 2 - 0.62, true); pieza(B, s, '#a8703f', { z, p: 0.045 });
        for (const x of [-0.36, 0.36]) pieza(B, F.rect(0.05, 0.22, x, 0.07), '#a8703f', { z, p: 0.045 });
      }
      pieza(B, F.poli([[-0.56, 0.27], [0.56, 0.27], [0.68, 0.72], [-0.68, 0.72]]), '#fffaf0', { p: 0.46 });
      for (let i = 0; i < 9; i++) pieza(B, F.rect(0.02, 0.36, -0.48 + i * 0.12, 0.31), '#e8dcc6', { z: 0.461, p: 0.012 });
      pieza(B, F.rect(1.42, 0.05, 0, 0.71), '#a8703f', { p: 0.52, z: -0.03 });
      const cap = new THREE.Shape(); cap.moveTo(-0.7, 0.72); cap.lineTo(-0.7, 0.92); cap.quadraticCurveTo(-0.68, 1.28, -0.3, 1.27); cap.quadraticCurveTo(-0.44, 1.0, -0.4, 0.72); cap.closePath(); pieza(B, cap, '#ef7f6d', { p: 0.48, z: -0.01 });
      const ma = new THREE.Shape(); ma.moveTo(-0.32, 0.74); ma.quadraticCurveTo(0.1, 0.96, 0.62, 0.8); ma.lineTo(0.69, 0.74); ma.lineTo(0.62, 0.42); ma.quadraticCurveTo(0.4, 0.52, 0.22, 0.4); ma.quadraticCurveTo(0, 0.52, -0.24, 0.42); ma.closePath(); pieza(B, ma, '#ffd84d', { p: 0.5, z: -0.015 });
      [[0.0, 0.62], [0.3, 0.68], [0.5, 0.56], [-0.14, 0.54]].forEach(([x, y]) => pieza(B, F.estrella(0.055, 0.024, 5, x, y), '#fffaf0', { z: 0.486, p: 0.008 }));

      const mo = brote(0.05, 1.98, 0.02, 0.55);
      const aro = grupo(mo); solido(aro, new THREE.TorusGeometry(0.44, 0.018, 8, 40), '#a8703f').rotation.x = Math.PI / 2;
      for (const a of [0, Math.PI / 2]) solido(aro, new THREE.CylinderGeometry(0.011, 0.011, 0.88, 6), '#a8703f').rotation.set(Math.PI / 2, 0, a, 'YXZ');
      const col = [[F.estrella(0.13, 0.055, 5), '#ffd84d'], [F.luna(0.13), '#fffaf0'], [F.nube(0.42), '#ffffff'], [F.estrella(0.12, 0.05, 5), '#ef7f6d'], [F.circ(0.095), '#4f8f86'], [F.nube(0.36), '#fdeaa8']];
      col.forEach(([fo, cl], i) => { const a = (i * TAU) / 6, l = 0.3 + (i % 2) * 0.14, x = Math.cos(a) * 0.44, z = Math.sin(a) * 0.44; hilo(aro, '#fffaf0', 0.005)(x, 0, z, x, -l, z); const g = grupo(aro, x, -l - 0.1, z); pieza(g, fo, cl, { p: 0.03 }); cada((t) => (g.rotation.y = t * 0.7 + i)); });
      cada((t) => (aro.rotation.y = t * 0.4));

      const os = lam(1.32, 0.16, 0.45), O = '#b9794a', C = '#e6b887';
      for (const s of [-1, 1]) { pieza(os, F.elipse(0.1, 0.075, s * 0.17, 0.07, s * 0.3), O, { p: 0.2, z: 0.02 }); pieza(os, F.circ(0.05, s * 0.19, 0.07), C, { z: 0.22, p: 0.01 }); }
      pieza(os, F.elipse(0.2, 0.22, 0, 0.24), O, { p: 0.18, z: -0.05 }); pieza(os, F.elipse(0.12, 0.14, 0, 0.22), C, { z: 0.13, p: 0.012 });
      const ce = grupo(os, 0, 0.55, 0.02); for (const s of [-1, 1]) { pieza(ce, F.circ(0.075, s * 0.14, 0.13), O, { p: 0.07, z: 0 }); pieza(ce, F.circ(0.04, s * 0.14, 0.13), C, { p: 0.01, z: 0.07 }); }
      pieza(ce, F.circ(0.19), O, { p: 0.17, z: -0.05 }); pieza(ce, F.elipse(0.085, 0.065, 0, -0.055), C, { z: 0.12, p: 0.03 }); pieza(ce, F.elipse(0.03, 0.02, 0, -0.025), '#33272a', { z: 0.15, p: 0.012 }); for (const s of [-1, 1]) pieza(ce, F.circ(0.02, s * 0.07, 0.035), '#33272a', { z: 0.12, p: 0.014 });
      const br = [-1, 1].map((s) => { const b = grupo(os, s * 0.17, 0.35, 0.04); pieza(b, F.elipse(0.055, 0.12, s * 0.06, -0.07, s * 0.6), O, { p: 0.1 }); return b; });
      cada((t) => { ce.rotation.z = Math.sin(t * 1.1) * 0.12; br[1].rotation.z = Math.max(0, Math.sin(t * 0.7)) ** 4 * (1.5 + Math.sin(t * 9) * 0.3); });
      const pi = brote(-1.38, 0, 0.2, 0.52);
      [['#ef7f6d', 0.26], ['#ffd84d', 0.21], ['#4f8f86', 0.165], ['#7fb0d8', 0.12]].forEach(([c0, r], i) => solido(pi, new THREE.TorusGeometry(r - 0.055, 0.06, 12, 28), c0, { y: 0.06 + i * 0.112 }).rotation.x = Math.PI / 2);
      solido(pi, new THREE.SphereGeometry(0.075, 18, 12), '#ef7f6d', { y: 0.53 });
    },
  },

  // 9. Los días difíciles: el barco de papel y el faro
  {
    suelo(g) {
      g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 0.02;
      for (let y = -1.25; y < 0.7; y += 0.17) { g.beginPath(); for (let x = -2; x <= 2; x += 0.05) g.lineTo(x, y + Math.sin(x * 7 + y * 9) * 0.03); g.stroke(); }
    },
    construir(k) {
      const { pieza, grupo, lam, brote, cada, solido } = k;
      const fa = lam(1.32, -1.0, 0.05);
      pieza(fa, F.poli([[-0.62, 0], [0.55, 0], [0.42, 0.26], [0.1, 0.36], [-0.32, 0.3]]), '#4a5568', { p: 0.12, z: -0.02 });
      const an = (y) => 0.2 - y * 0.075;
      for (let i = 0; i < 5; i++) { const a = i * 0.24, b = a + 0.24; pieza(fa, F.poli([[-an(a), 0.3 + a], [an(a), 0.3 + a], [an(b), 0.3 + b], [-an(b), 0.3 + b]]), i % 2 ? '#fffaf0' : '#d8402f', { p: 0.14 }); }
      pieza(fa, F.rect(0.32, 0.05, 0, 1.5), '#33405c', { p: 0.2, z: -0.03 }); pieza(fa, F.rect(0.17, 0.2, 0, 1.55), '#ffe28c', { p: 0.12, z: 0.01, luz: true }); pieza(fa, F.poli([[-0.15, 1.75], [0.15, 1.75], [0, 1.92]]), '#d8402f', { p: 0.16, z: -0.01 });
      const haz = grupo(fa, 0, 1.65, 0.07);
      const luz = new THREE.MeshBasicMaterial({ color: '#ffeeb0', transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });
      for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.ShapeGeometry(F.poli([[0, 0.03], [s * 1.7, 0.27], [s * 1.7, -0.27], [0, -0.03]])), luz); haz.add(m); }
      cada((t) => (haz.rotation.y = t * 0.75));

      const nu = [[-1.05, 1.62, -0.75, 1.5, '#55657f'], [-0.15, 1.85, -0.95, 1.25, '#6b7c96'], [-1.45, 1.95, -1.05, 1.0, '#7d8da6']].map(([x, y, z, e, c], i) => {
        const g = brote(x, y, z, 0.25 + i * 0.1); pieza(g, F.nube(e), c, { p: 0.09 });
        if (i < 2) { const go = Array.from({ length: 7 }, (_, j) => pieza(g, F.rect(0.016, 0.15), '#d5ebf5', { x: (-0.3 + j * 0.1) * e, z: 0.04, p: 0.012, giro: -0.12 })); cada((t) => go.forEach((m, j) => { const r = (t * 0.95 + j * 0.37) % 1; m.position.y = -0.12 - r * (y - 0.45); m.visible = r < 0.93; })); }
        cada((t) => (g.position.x = x + Math.sin(t * 0.32 + i) * 0.12)); return g;
      });
      const filas = [['#2f6f98', -0.72, 0.42, 6], ['#3b83ad', -0.36, 0.34, 5], ['#57a3c8', 0.06, 0.25, 6], ['#86c6de', 0.42, 0.13, 5]].map(([c, z, h, n], i) => {
        const l = lam(0, z, 0.12 + i * 0.1), o = pieza(l, F.olas(3.7, h, n, i), c, { p: 0.06, finura: 4 });
        cada((t) => { o.position.x = Math.sin(t * (0.7 + i * 0.12) + i * 1.8) * 0.13; o.position.y = Math.sin(t * 0.95 + i) * 0.025 - 0.02; }); return o;
      });
      const ba = brote(-0.35, 0.36, -0.13, 0.55), b = grupo(ba);
      pieza(b, F.poli([[-0.62, 0.3], [-0.3, 0], [0.3, 0], [0.62, 0.3], [0, 0.2]]), '#fffaf0', { p: 0.05, z: 0.05 }); pieza(b, F.poli([[-0.62, 0.3], [-0.3, 0], [0.3, 0], [0.62, 0.3], [0, 0.2]]), '#e6dfd0', { p: 0.03, z: -0.06 });
      pieza(b, F.poli([[-0.3, 0.17], [0.3, 0.17], [0, 0.68]]), '#ffffff', { p: 0.05, z: -0.01 }); pieza(b, F.poli([[0, 0.17], [0.3, 0.17], [0, 0.68]]), '#ece5d6', { p: 0.006, z: 0.041 });
      pieza(b, F.poli([[0, 0.66], [0.02, 0.66], [0.02, 0.9], [0, 0.9]]), '#33405c', { p: 0.02 }); const ban = grupo(b, 0.02, 0.88, 0); pieza(ban, F.poli([[0, 0], [0.22, -0.07], [0, -0.14]]), '#d8402f', { p: 0.015 });
      cada((t) => { b.rotation.z = Math.sin(t * 1.15) * 0.17; b.position.set(Math.sin(t * 0.5) * 0.14, Math.sin(t * 1.15 + 1) * 0.06, 0); ban.rotation.y = Math.sin(t * 5) * 0.35; });
      const pz = lam(1.35, 0.24, 0.6); pieza(pz, F.elipse(0.1, 0.05, 0, 0.32), '#f2a13c', { p: 0.03, z: -0.05 });
      pieza(pz, F.poli([[-0.08, 0.32], [-0.17, 0.38], [-0.17, 0.26]]), '#f2a13c', { p: 0.03, z: -0.05 }); cada((t) => { const s = Math.max(0, Math.sin(t * 0.9)); pz.position.y = -0.2 + s * 0.5; pz.children.forEach((m) => (m.rotation.z = Math.cos(t * 0.9) * 0.6)); });
    },
  },

  // 10. Lo mejor de todo: la noria y la verbena
  {
    suelo(g) {
      const cs = ['#ef6a5b', '#fffaf0', '#3f9a8c', '#fffaf0'];
      for (let i = 0; i < 24; i++) { g.fillStyle = cs[i % 4]; g.globalAlpha = 0.5; g.beginPath(); g.moveTo(-0.2, -0.15); g.ellipse(-0.2, -0.15, 1.7, 0.78, 0, (i * TAU) / 24, ((i + 1) * TAU) / 24); g.fill(); }
      g.globalAlpha = 1;
      for (let i = 0; i < 60; i++) { g.fillStyle = ['#ef6a5b', '#3f6fc0', '#3f9a8c', '#fffaf0'][i % 4]; g.save(); g.translate(((i * 0.733) % 1) * 3.8 - 1.9, ((i * 0.419) % 1) * 1.9 - 1.25); g.rotate(i); g.fillRect(-0.03, -0.012, 0.06, 0.024); g.restore(); }
    },
    construir(k) {
      const { pieza, grupo, lam, brote, cada, hilo, solido } = k;
      const n = lam(-0.32, -0.7), CY = 1.12, R = 0.83;
      for (const z of [-0.17, 0.21]) for (const s of [-1, 1]) pieza(n, F.poli([[s * 0.55 - 0.04, 0], [s * 0.55 + 0.04, 0], [0.03, CY], [-0.03, CY]]), '#2f5fa8', { z });
      const ru = grupo(n, 0, CY, 0);
      for (const z of [-0.12, 0.13]) { pieza(ru, F.anillo(R, R - 0.045), '#ef5a4c', { z, p: 0.025, finura: 48 }); pieza(ru, F.anillo(R * 0.55, R * 0.55 - 0.025), '#fffaf0', { z, p: 0.02, finura: 36 }); for (let i = 0; i < 5; i++) pieza(ru, F.rect(0.022, R * 2 - 0.06, 0, -R + 0.03), '#fffaf0', { z, p: 0.018, giro: (i * Math.PI) / 5 }); }
      pieza(ru, F.circ(0.11), '#ffffff', { z: -0.18, p: 0.42 }); pieza(ru, F.estrella(0.09, 0.04, 5), '#ef5a4c', { z: 0.24, p: 0.012 });
      const cab = Array.from({ length: 10 }, (_, i) => {
        const g = grupo(ru), c = ['#3f9a8c', '#f28a35', '#3f6fc0', '#ee7f9a', '#8a5cc0'][i % 5];
        pieza(g, F.poli([[-0.11, -0.2], [0.11, -0.2], [0.13, -0.09], [-0.13, -0.09]]), c, { p: 0.2, z: -0.09 }); pieza(g, F.poli([[-0.14, 0], [0.14, 0], [0, 0.08]]), c, { p: 0.22, z: -0.1 }); for (const s of [-1, 1]) pieza(g, F.rect(0.012, 0.1, s * 0.11, -0.095), '#fffaf0', { p: 0.012 }); return g;
      });
      cada((t) => { const a = t * 0.28; ru.rotation.z = a; cab.forEach((g, i) => { const b = (i * TAU) / 10 + Math.PI / 10; g.position.set(Math.cos(b) * (R - 0.02), Math.sin(b) * (R - 0.02), 0); g.rotation.z = -a + Math.sin(t * 2 + i) * 0.06; }); });

      const ca = lam(1.18, -0.42, 0.25), an = 1.0;
      for (let i = 0; i < 8; i++) { const a = -an / 2 + (i * an) / 8, b = a + an / 8, c = i % 2 ? '#fffaf0' : '#3f9a8c'; pieza(ca, F.poli([[a, 0], [b, 0], [b * 0.94, 0.56], [a * 0.94, 0.56]]), c, { p: 0.2, z: -0.1 }); pieza(ca, F.poli([[a * 1.16, 0.56], [b * 1.16, 0.56], [0, 1.1]]), i % 2 ? '#fffaf0' : '#ef5a4c', { p: 0.24, z: -0.12 }); pieza(ca, F.medio(an / 16 * 1.16, ((a + b) / 2) * 1.16, 0), i % 2 ? '#fffaf0' : '#ef5a4c', { y: 0.57, z: 0.121, p: 0.012 }).rotation.x = Math.PI; }
      pieza(ca, F.arco(0.28, 0.42), '#6b3040', { z: 0.101, p: 0.01 }); pieza(ca, F.rect(0.02, 0.28, 0, 1.06), '#6b3040', { p: 0.02 }); const bf = grupo(ca, 0.01, 1.33, 0.01); pieza(bf, F.poli([[0, 0], [0.24, -0.06], [0, -0.13]]), '#ffffff', { p: 0.012 }); cada((t) => (bf.rotation.y = Math.sin(t * 4) * 0.45));

      const po = [-1.82, 1.82].map((x) => { const l = lam(x, 0.2, 0.35); pieza(l, F.rect(0.045, 1.52), '#2f5fa8', { p: 0.045 }); return l; });
      const gu = brote(0, 0, 0.22, 0.6), G = 14, py = (s) => 1.5 - Math.sin(s * Math.PI) * 0.36;
      const px = (s) => -1.8 + s * 3.6;
      for (let i = 0; i < G; i++) { const a = i / G, b = (i + 1) / G; hilo(gu, '#6b3040', 0.007)(px(a), py(a), 0, px(b), py(b), 0); const m = grupo(gu, (px(a) + px(b)) / 2, (py(a) + py(b)) / 2, 0); pieza(m, F.poli([[-0.09, 0], [0.09, 0], [0, -0.2]]), ['#ef5a4c', '#fffaf0', '#3f6fc0', '#3f9a8c', '#ee7f9a'][i % 5], { p: 0.012 }); cada((t) => (m.rotation.x = Math.sin(t * 2.3 + i * 0.6) * 0.35)); }

      const gl = lam(-1.42, 0.3, 0.5);
      [[-0.17, 0.78, '#ef5a4c'], [0.02, 0.98, '#3f6fc0'], [0.2, 0.74, '#fffaf0'], [0.06, 0.6, '#3f9a8c']].forEach(([x, y, c], i) => { const g = grupo(gl), h = hilo(g, '#6b3040', 0.005), b = solido(g, new THREE.SphereGeometry(0.13, 22, 16), c); b.scale.y = 1.18; cada((t) => { const dx = x + Math.sin(t * 1.1 + i) * 0.06, dy = y + Math.sin(t * 1.6 + i * 2) * 0.02; b.position.set(dx, dy, i * 0.05); h(0, 0.02, 0, dx, dy - 0.15, i * 0.05); }); });
      [[-1.5, 1.85, '#ef5a4c'], [0.98, 1.95, '#3f6fc0'], [1.62, 1.5, '#ee7f9a']].forEach(([x, y, c], i) => { const g = brote(x, y, -1.12, 0.7 + i * 0.1), p = grupo(g); for (let j = 0; j < 12; j++) { const m = pieza(p, F.hoja(0.2, 0.026), c, { giro: (j * TAU) / 12, p: 0.015 }); m.position.set(-Math.sin((j * TAU) / 12) * 0.12, Math.cos((j * TAU) / 12) * 0.12, 0); } pieza(p, F.circ(0.05), '#fffaf0', { p: 0.02 }); cada((t) => { const r = (t * 0.42 + i * 0.33) % 1; p.scale.setScalar(Math.max(0.001, r < 0.75 ? 1 - (1 - r / 0.75) ** 3 : 1 - (r - 0.75) * 4)); p.rotation.z = r * 0.5; }); });
    },
  },

  // 11. Tú, cuando nadie te necesita: el sillón, la ventana y el gato
  {
    suelo(g) {
      g.strokeStyle = 'rgba(120,45,35,.28)'; g.lineWidth = 0.012;
      for (let y = -1.3, i = 0; y < 0.7; y += 0.17, i++) { g.beginPath(); g.moveTo(-2, y); g.lineTo(2, y); g.stroke(); for (let x = -1.8 + (i % 2) * 0.4; x < 2; x += 0.8) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 0.17); g.stroke(); } }
      [['#fff1d6', 1.4, 0.5], ['#2f7f77', 1.26, 0.43], ['#fff1d6', 1.12, 0.37], ['#f2b03c', 0.98, 0.31]].forEach(([c, a, b]) => { g.fillStyle = c; g.beginPath(); g.ellipse(0.1, 0.1, a, b, 0, 0, TAU); g.fill(); });
    },
    construir(k) {
      const { pieza, solido, grupo, lam, cada } = k;
      const f = lam(0, -1.12);
      pieza(f, F.rect(3.5, 1.95, 0, 0, 0.05), '#2f7f77'); pieza(f, F.rect(3.5, 0.14), '#fff1d6', { z: 0.036, p: 0.02 });
      const v = grupo(f, -0.72, 0.52, 0.036);
      pieza(v, F.rect(1.1, 1.16), '#fff1d6', { p: 0.03 }); pieza(v, F.rect(0.98, 1.04, 0, 0.06), '#bfe4f0', { z: 0.03, p: 0.005 });
      pieza(v, F.circ(0.14, 0.24, 0.84), '#ffd84d', { z: 0.036, p: 0.006 }); pieza(v, F.colina(0.96, 0.32, 0), '#7fae62', { y: 0.062, z: 0.045, p: 0.006 });
      const nb = pieza(v, F.nube(0.5), '#ffffff', { y: 0.62, z: 0.052, p: 0.008 }); cada((t) => (nb.position.x = Math.sin(t * 0.3) * 0.26));
      pieza(v, F.rect(0.035, 1.04, 0, 0.06), '#fff1d6', { z: 0.062, p: 0.014 }); pieza(v, F.rect(0.98, 0.035, 0, 0.56), '#fff1d6', { z: 0.062, p: 0.014 }); pieza(v, F.rect(1.24, 0.06, 0, -0.04), '#fff1d6', { p: 0.12 });
      const cu = [-1, 1].map((s) => { const c = grupo(v, s * 0.6, 1.2, 0.07); const m = new THREE.Shape(); m.moveTo(-0.13, 0); m.lineTo(0.13, 0); m.quadraticCurveTo(0.1 - s * 0.05, -0.6, 0.15 + s * 0.02, -1.24); m.lineTo(-0.15 + s * 0.02, -1.24); m.quadraticCurveTo(-0.1 - s * 0.05, -0.6, -0.13, 0); pieza(c, m, '#f2b03c', { p: 0.04 }); return c; });
      cada((t) => cu.forEach((c, i) => (c.rotation.z = Math.sin(t * 0.8 + i * 1.6) * 0.035)));
      pieza(v, F.rect(1.6, 0.04, 0, 1.2), '#8c3b2c', { z: 0.06, p: 0.06 });
      const es = grupo(f, 0.85, 1.12, 0.036);
      pieza(es, F.rect(1.1, 0.05), '#8c3b2c', { p: 0.2 });
      let x = -0.48; [['#d9725a', 0.32, 0.07], ['#fff1d6', 0.38, 0.055], ['#f2b03c', 0.3, 0.08], ['#5b8fb5', 0.36, 0.06], ['#fff1d6', 0.28, 0.07], ['#8c3b2c', 0.35, 0.06], ['#f2b03c', 0.33, 0.05]].forEach(([c, h, w]) => { pieza(es, F.rect(w, h, x + w / 2, 0.05), c, { p: 0.15, z: 0.02 }); x += w + 0.006; });
      pieza(es, F.rect(0.07, 0.34, 0, 0), '#5b8fb5', { x: x + 0.1, y: 0.05, z: 0.02, p: 0.15, giro: 0.22 });
      const ra = grupo(es, 0.36, 0.05, 0.02); pieza(ra, F.rect(0.3, 0.2, 0, 0, 0.03), '#d9725a', { p: 0.13 }); pieza(ra, F.circ(0.065, -0.07, 0.1), '#fff1d6', { z: 0.13, p: 0.01 }); pieza(ra, F.rect(0.1, 0.07, 0.075, 0.08), '#fff1d6', { z: 0.13, p: 0.01 });

      const s = lam(0.62, -0.5, 0.25), A = '#e0574a', B = '#c4453a';
      pieza(s, F.rect(0.94, 0.98, 0, 0.12, 0.16), B, { p: 0.14, z: -0.1 }); pieza(s, F.rect(0.76, 0.3, 0, 0.12, 0.05), A, { p: 0.5, z: 0.02 }); pieza(s, F.rect(0.72, 0.12, 0, 0.38, 0.05), '#ee7365', { p: 0.48, z: 0.05 });
      for (const q of [-1, 1]) { pieza(s, F.rect(0.18, 0.52, q * 0.46, 0.1, 0.08), A, { p: 0.56, z: 0 }); for (const z of [0.02, 0.46]) pieza(s, F.rect(0.05, 0.13, q * 0.42), '#6b3527', { z, p: 0.05 }); }
      const co = grupo(s, -0.08, 0.5, 0.1); co.rotation.set(-0.3, 0, 0.18); pieza(co, F.rect(0.36, 0.34, 0, 0, 0.06), '#fff1d6', { p: 0.09 }); pieza(co, F.estrella(0.1, 0.045, 8, 0, 0.17), '#2f7f77', { z: 0.09, p: 0.008 });

      const la = lam(1.52, -0.5, 0.35);
      solido(la, new THREE.CylinderGeometry(0.15, 0.17, 0.04, 24), '#6b3527', { y: 0.02 }); solido(la, new THREE.CylinderGeometry(0.018, 0.018, 1.2, 8), '#6b3527', { y: 0.6 }); solido(la, new THREE.CylinderGeometry(0.15, 0.27, 0.32, 28, 1, true), '#ffdf8a', { y: 1.3, luz: true });

      const pl = lam(-1.52, -0.2, 0.4);
      solido(pl, new THREE.CylinderGeometry(0.2, 0.15, 0.32, 24), '#fff1d6', { y: 0.16 }); solido(pl, new THREE.TorusGeometry(0.19, 0.02, 8, 24), '#d9725a', { y: 0.24 }).rotation.x = Math.PI / 2;
      [[-0.95, 0.72], [-0.5, 0.92], [-0.1, 1.08], [0.32, 0.98], [0.75, 0.8], [1.1, 0.6]].forEach(([g0, l], i) => { const h = grupo(pl, 0, 0.3, (i % 3) * 0.05 - 0.04); pieza(h, F.hoja(l, 0.13), i % 2 ? '#5fa35e' : '#3f8a4f', { p: 0.014 }); pieza(h, F.rect(0.012, l * 0.9), '#a6cf8f', { z: 0.015, p: 0.006 }); cada((t) => (h.rotation.z = g0 + Math.sin(t * 0.9 + i) * 0.035)); });

      const ga = lam(-0.52, 0.22, 0.55), N = '#2c2933';
      const cu2 = new THREE.Shape(); cu2.moveTo(-0.2, 0); cu2.bezierCurveTo(-0.3, 0.2, -0.13, 0.4, -0.1, 0.5); cu2.lineTo(0.1, 0.5); cu2.bezierCurveTo(0.13, 0.4, 0.3, 0.2, 0.2, 0); cu2.closePath(); pieza(ga, cu2, N, { p: 0.16, z: -0.06 });
      const cz = grupo(ga, 0, 0.56, 0); pieza(cz, F.elipse(0.145, 0.125), N, { p: 0.17, z: -0.05 });
      const or = [-1, 1].map((q) => { const o = grupo(cz, q * 0.085, 0.07, 0.03); pieza(o, F.poli([[-0.055, 0], [0.055, 0], [q * 0.03, 0.13]]), N, { p: 0.05 }); return o; });
      const oj = [-1, 1].map((q) => pieza(cz, F.elipse(0.026, 0.03), '#c8e06a', { x: q * 0.058, y: 0.015, z: 0.12, p: 0.008 })); pieza(cz, F.poli([[-0.016, -0.025], [0.016, -0.025], [0, -0.045]]), '#f2a0a0', { z: 0.12, p: 0.01 });
      const cola = []; let pa = grupo(ga, 0.17, 0.05, 0.02); for (let i = 0; i < 7; i++) { pieza(pa, F.elipse(0.068, 0.036 - i * 0.0025, 0.05, 0), N, { p: 0.05 }); cola.push(pa); pa = grupo(pa, 0.085, 0, 0); }
      cada((t) => { cola.forEach((g, i) => (g.rotation.z = (i ? 0.28 : 0.1) + Math.sin(t * 1.7 - i * 0.55) * 0.2)); cz.rotation.z = Math.sin(t * 0.6) * 0.12; const p = t % 4.2 < 0.13 ? 0.1 : 1; oj.forEach((o) => (o.scale.y = p)); or[1].rotation.z = t % 5.1 < 0.25 ? 0.3 : 0; });
    },
  },

  // 12. Lo que queda: el camino, el sol y el buzón
  {
    suelo(g) {
      g.fillStyle = '#8fc26a'; g.beginPath(); g.moveTo(-2, -0.85); g.quadraticCurveTo(0, -1.15, 2, -0.85); g.lineTo(2, 0.72); g.quadraticCurveTo(0, 0.5, -2, 0.72); g.fill();
      g.fillStyle = '#fff3d6'; g.beginPath(); g.moveTo(-0.05, -0.95); g.bezierCurveTo(0.5, -0.6, -0.75, -0.25, 0.05, 0.62); g.lineTo(0.72, 0.62); g.bezierCurveTo(-0.15, -0.2, 0.75, -0.6, 0.04, -0.95); g.fill();
    },
    construir(k) {
      const { pieza, solido, grupo, lam, brote, cada } = k;
      const f = lam(0, -1.15);
      const so = grupo(f, 0, 0.98, -0.06);
      const ry = grupo(so); for (let i = 0; i < 16; i++) { const a = (i * TAU) / 16; const m = pieza(ry, F.poli([[-0.055, 0], [0.055, 0], [0.11, 0.42], [-0.11, 0.42]]), i % 2 ? '#ffd84d' : '#fff3d6', { giro: a, p: 0.02 }); m.position.set(-Math.sin(a) * 0.62, Math.cos(a) * 0.62, 0); }
      pieza(so, F.circ(0.56), '#f28a35', { z: 0.01, finura: 44 }); pieza(so, F.circ(0.42), '#f7a94a', { z: 0.046, p: 0.01, finura: 40 }); cada((t) => (ry.rotation.z = t * 0.09));
      const m = lam(0, -0.98, 0.12);
      pieza(m, F.poli([[-1.85, 0], [-1.85, 0.3], [-1.3, 0.82], [-0.95, 0.5], [-0.55, 0.74], [0.05, 0]]), '#6f8fc4'); pieza(m, F.poli([[-0.1, 0], [0.45, 0.58], [0.75, 0.4], [1.25, 0.9], [1.85, 0.34], [1.85, 0]]), '#86a4d4', { z: 0.04 });
      const c = lam(0, -0.68, 0.22); pieza(c, F.colina(2.2, 0.4, -0.95), '#5f9f56'); pieza(c, F.colina(2.3, 0.32, 0.92), '#78b264', { z: 0.04 });
      for (const [x, y, e] of [[-1.35, 0.26, 1], [-1.1, 0.33, 0.8], [1.3, 0.24, 0.9], [1.52, 0.2, 0.7]]) pieza(c, F.elipse(0.055 * e, 0.2 * e, x, y + 0.16 * e), '#3f7f4c', { z: 0.08, p: 0.03 });

      const avion = () => {
        const g = new THREE.Group(), geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute([0.3, 0, 0, -0.22, 0.05, 0.2, -0.22, 0.02, 0.025, 0.3, 0, 0, -0.22, 0.02, -0.025, -0.22, 0.05, -0.2, 0.3, 0, 0, -0.22, 0.02, 0.025, -0.2, -0.1, 0, 0.3, 0, 0, -0.2, -0.1, 0, -0.22, 0.02, -0.025], 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(24).fill(0.5), 2)); geo.computeVertexNormals();
        solido(g, geo, '#ffffff', { doble: true }); return g;
      };
      [[0, 0.95, 0.45, 1.45, 1.15], [2.1, 0.75, 0.3, 1.75, 0.9], [4.2, 1.2, 0.5, 1.2, 0.85]].forEach(([f0, rx, rz, y, e], i) => { const b = brote(0, 0, 0, 0.55 + i * 0.1), a = avion(); a.scale.setScalar(e); b.add(a); cada((t) => { const u = -(t * 0.5 + f0); a.position.set(Math.cos(u) * rx, y + Math.sin(u * 2 + i) * 0.13, -0.15 + Math.sin(u) * rz); a.rotation.set(0, -Math.atan2(-Math.cos(u) * rz, Math.sin(u) * rx), Math.cos(u * 2 + i) * -0.22, 'YXZ'); }); });

      const bz = brote(1.2, 0, 0.12, 0.45), Y = '#ffc928';
      solido(bz, new THREE.CylinderGeometry(0.25, 0.25, 0.06, 32), '#2b3a6b', { y: 0.03 }); solido(bz, new THREE.CylinderGeometry(0.22, 0.22, 0.72, 36), Y, { y: 0.42 }); solido(bz, new THREE.CylinderGeometry(0.25, 0.25, 0.05, 36), Y, { y: 0.8 });
      const cu = solido(bz, new THREE.SphereGeometry(0.235, 32, 12, 0, TAU, 0, Math.PI / 2), Y, { y: 0.82 }); cu.scale.y = 0.45; for (const y of [0.18, 0.5]) solido(bz, new THREE.TorusGeometry(0.221, 0.012, 8, 36), '#c23b2c', { y }).rotation.x = Math.PI / 2;
      pieza(bz, F.rect(0.25, 0.045, 0, 0), '#2b2430', { y: 0.65, z: 0.2, p: 0.025 }); pieza(bz, F.rect(0.17, 0.12, 0, 0), '#fffaf0', { y: 0.3, z: 0.205, p: 0.02 });
      const ca = grupo(bz, 0, 0.672, 0.2); const so2 = grupo(ca); pieza(so2, F.rect(0.2, 0.012, 0, -0.006), '#ffffff', { p: 0.24 }); const se = pieza(so2, F.rect(0.045, 0.004, 0.06, 0.006), '#c23b2c', { z: 0.16, p: 0.05 });
      cada((t) => { const r = (t * 0.22) % 1; so2.position.z = 0.42 * Math.max(0, 1 - r * 2.2) - 0.25 * Math.min(1, r * 2.2); so2.position.y = Math.max(0, 1 - r * 2.6) ** 2 * 0.18; so2.visible = r < 0.46; });

      const ar = lam(-1.25, 0.12, 0.5); pieza(ar, F.rect(0.03, 0.78, 0.09), '#a8703f'); const br = grupo(ar);
      pieza(br, F.rect(0.028, 0.72), '#6b4a33'); [[0.3, 1.0], [0.42, -1.0], [0.54, 0.85], [0.62, -0.75], [0.72, 0.12]].forEach(([y, a], i) => { const h = grupo(br, 0, y, 0.01); pieza(h, F.hoja(0.24, 0.075), i % 2 ? '#4f9a50' : '#66b05c', { p: 0.014 }); h.rotation.z = a; cada((t) => (h.rotation.z = a + Math.sin(t * 1.6 + i) * 0.09)); });
      cada((t) => (br.rotation.z = Math.sin(t * 0.9) * 0.03)); pieza(ar, F.colina(0.5, 0.09), '#7a5238', { z: 0.02, p: 0.08 });
    },
  },
];
