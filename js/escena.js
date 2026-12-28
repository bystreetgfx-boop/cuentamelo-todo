// El mundo 3D: el regalo, el libro que se abre, las páginas que pasan
// y el suelo que se va embaldosando con cada respuesta.

import * as THREE from 'three';
import { crearKit, crearDesplegable, COLOR_PAGINA } from './desplegables.js';
import { dibujarBaldosa, dibujarPortada, lienzo, partirLineas } from './baldosas.js';

const W = 2, H = 2.8;          // una página
const T = 0.16;                // grosor de cada mitad de hojas
const TAPA = 0.045;
const LADO = 0.7;              // baldosa
const BASE = 0.05;             // altura a la que descansa el libro
const Y_PAGINA = TAPA + T;

const suave = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
const salir = (k) => 1 - (1 - k) ** 3;
const muelle = (k) => { const c = 1.35; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
const rebote = (k) => {
  const n = 7.5625, d = 2.75;
  if (k < 1 / d) return n * k * k;
  if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75;
  if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375;
  return n * (k -= 2.625 / d) * k + 0.984375;
};
const mezcla = (a, b, k) => a + (b - a) * k;

const POSES = {
  regalo:   { x: 0, y: 0.72, z: 0, ancho: 4.4, alto: 3.5, elev: 0.42, giro: -0.42 },
  portada:  { x: 0, y: 1.72, z: 0, ancho: 2.9, alto: 3.5, elev: 0.2, giro: 0 },
  capitulo: { x: 0, y: 0.86, z: -0.1, ancho: 5, alto: 3.5, elev: 0.52, giro: 0 },
  suelo:    { x: 0, y: 0, z: 0.9, ancho: 11.4, alto: 9.6, elev: 1.12, giro: 0 },
};

export async function crearEscena({ canvas, titulo, capitulos, pal, quieto = false, alTocarBaldosa, alTocarRegalo }) {
  const movil = Math.min(innerWidth, innerHeight) < 700;

  await Promise.race([
    Promise.all([document.fonts.load('40px Caprasimo', 'áñ¿M'), document.fonts.ready]),
    new Promise((ok) => setTimeout(ok, 3000)),
  ]);

  const render = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  render.setPixelRatio(Math.min(devicePixelRatio, movil ? 1.75 : 2));
  render.shadowMap.enabled = true;
  render.shadowMap.type = THREE.PCFSoftShadowMap;

  const mundo = new THREE.Scene();
  mundo.background = new THREE.Color(pal.fondo);
  mundo.fog = new THREE.Fog(pal.fondo, 10, 20);
  const camara = new THREE.PerspectiveCamera(30, 1, 0.1, 80);

  mundo.add(new THREE.HemisphereLight('#ffffff', '#c9c0d8', 1.75));
  const sol = new THREE.DirectionalLight('#fff3df', 2.3);
  sol.position.set(-3.6, 7.2, 5);
  sol.castShadow = true;
  sol.shadow.mapSize.set(movil ? 1024 : 2048, movil ? 1024 : 2048);
  Object.assign(sol.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 20 });
  sol.shadow.bias = -0.0006;
  sol.shadow.normalBias = 0.02;
  sol.shadow.radius = 4;
  mundo.add(sol);

  /* ---------- animaciones ---------- */
  const tareas = new Set();
  function anim(seg, fn, curva = suave, espera = 0) {
    if (quieto) { fn(1); return Promise.resolve(); }
    return new Promise((ok) => tareas.add({ t: -espera, seg, fn, curva, ok }));
  }
  function avanzar(dt) {
    for (const a of [...tareas]) {
      a.t += dt;
      if (a.t < 0) continue;
      const k = Math.min(1, a.t / a.seg);
      a.fn(a.curva(k));
      if (k === 1) { tareas.delete(a); a.ok(); }
    }
  }

  /* ---------- texturas ---------- */
  const textura = (c, rep) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); }
    return t;
  };
  const cGrano = lienzo(256, 256);
  {
    const g = cGrano.getContext('2d');
    const im = g.createImageData(256, 256);
    for (let i = 0; i < im.data.length; i += 4) {
      const v = 240 + Math.random() * 15;
      im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
      im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }
  const grano = textura(cGrano, 1.4);
  const kit = crearKit(grano);
  const papel = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.94, map: grano, ...extra });

  /* ---------- suelo ---------- */
  const suelo = new THREE.Group();
  mundo.add(suelo);
  const bajo = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: pal.junta, roughness: 1 }));
  bajo.rotation.x = -Math.PI / 2;
  bajo.position.y = -0.035;
  suelo.add(bajo);

  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const poner = (malla, i, x, y, z, rx = 0, rz = 0, s = 1) => {
    malla.setMatrixAt(i, m4.compose(p3.set(x, y, z), q4.setFromEuler(e3.set(rx, 0, rz)), s3.set(s, s, s)));
  };

  {
    const celdas = [];
    for (let cx = -15; cx <= 15; cx++) for (let cz = -13; cz <= 10; cz++) celdas.push([cx * LADO, cz * LADO]);
    const geo = new THREE.BoxGeometry(LADO - 0.02, 0.05, LADO - 0.02);
    const malla = new THREE.InstancedMesh(geo, papel('#ffffff'), celdas.length);
    const col = new THREE.Color();
    celdas.forEach(([x, z], i) => {
      poner(malla, i, x, -0.025, z);
      malla.setColorAt(i, col.set(pal.cemento).multiplyScalar(0.93 + Math.random() * 0.12));
    });
    malla.receiveShadow = true;
    suelo.add(malla);
  }

  const total = capitulos.reduce((n, c) => n + c.preguntas.length, 0);
  const sitios = [];
  for (let cx = -11; cx <= 11; cx++) for (let cz = -9; cz <= 9; cz++) {
    const x = cx * LADO, z = cz * LADO;
    if (Math.abs(x) < 1.8 && Math.abs(z) < 1.1) continue;
    // primero las de delante, que son las que se ven; al final las que asoman bajo el libro
    const asoma = Math.abs(x) < 2.3 && Math.abs(z) < 1.6 ? 1.6 : 0;
    sitios.push({ x, z, d: Math.hypot(x / 1.22, z) - z * 0.42 + asoma });
  }
  sitios.sort((a, b) => a.d - b.d);
  sitios.length = total;

  const geoBaldosa = new THREE.BoxGeometry(LADO - 0.015, 0.05, LADO - 0.015);
  const mallas = capitulos.map((c) => {
    const lz = lienzo(256, 256);
    const g = lz.getContext('2d');
    dibujarBaldosa(g, c.i, 0, 0, 256, pal);
    g.globalAlpha = 0.1; g.globalCompositeOperation = 'multiply'; g.drawImage(cGrano, 0, 0);
    const cara = new THREE.MeshStandardMaterial({ map: textura(lz), roughness: 0.5 });
    const canto = papel(pal.claro);
    const malla = new THREE.InstancedMesh(geoBaldosa, [canto, canto, cara, canto, canto, canto], c.preguntas.length);
    malla.castShadow = malla.receiveShadow = true;
    malla.frustumCulled = false;
    c.preguntas.forEach((q, i) => poner(malla, i, sitios[q.n].x, 0.02, sitios[q.n].z, 0, 0, 0));
    malla.userData.preguntas = c.preguntas;
    suelo.add(malla);
    return malla;
  });
  const puestas = new Set();
  const porN = new Map();
  capitulos.forEach((c) => c.preguntas.forEach((q) => porN.set(q.n, q)));

  function baldosa(n, puesta, animado = true) {
    if (puestas.has(n) === puesta) return;
    puesta ? puestas.add(n) : puestas.delete(n);
    const q = porN.get(n), malla = mallas[q.cap], s = sitios[n];
    const fijar = (y, rx, rz, esc) => { poner(malla, q.j, s.x, y, s.z, rx, rz, esc); malla.instanceMatrix.needsUpdate = true; };
    if (!animado) return fijar(0.02, 0, 0, puesta ? 1 : 0);
    if (!puesta) return void anim(0.4, (k) => fijar(0.02 + k * 0.5, 0, k * 2, 1 - k));
    anim(1.15, (k) => fijar(0.02 + (1 - rebote(k)) * 1.9, 0, (1 - salir(Math.min(1, k * 1.35))) * Math.PI * 2, Math.min(1, k * 5)), (k) => k);
  }

  /* ---------- el libro ---------- */
  const libro = new THREE.Group();
  mundo.add(libro);
  const cuerpo = new THREE.Group();
  libro.add(cuerpo);

  const tela = papel(pal.tela, { roughness: 0.8 });
  const cPortada = dibujarPortada(titulo, pal, 1024);
  const portadaMat = new THREE.MeshStandardMaterial({ map: textura(cPortada), roughness: 0.72 });
  const cCanto = lienzo(8, 64);
  {
    const g = cCanto.getContext('2d');
    for (let y = 0; y < 64; y++) { g.fillStyle = ['#f6efdf', '#e9dfc8', '#fbf6ea', '#dfd3b9'][(y * 7) % 4]; g.fillRect(0, y, 8, 1); }
  }
  const canto = new THREE.MeshStandardMaterial({ map: textura(cCanto), roughness: 1 });
  const sombra = (m) => { m.castShadow = m.receiveShadow = true; return m; };

  function plano(ladoIzq) {
    // Media doble página: la izquierda se define ya girada, con la bisagra en x = 0.
    const s = ladoIzq ? -1 : 1;
    const geo = new THREE.BufferGeometry();
    const x = [0, s * W], z = [-H / 2, H / 2];
    const p = [], uv = [];
    for (const zz of z) for (const xx of x) { p.push(xx, 0, zz); uv.push(0.5 + xx / (2 * W), 0.5 - zz / H); }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(ladoIzq ? [0, 1, 2, 1, 3, 2] : [0, 2, 1, 1, 2, 3]);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.96 }));
    m.receiveShadow = true;
    return m;
  }

  const tapaGeo = new THREE.BoxGeometry(W + 0.08, TAPA, H + 0.16);
  const hojasGeo = new THREE.BoxGeometry(W, T, H);
  const der = new THREE.Group();
  const tapaDer = sombra(new THREE.Mesh(tapaGeo, tela));
  tapaDer.position.set((W + 0.08) / 2, TAPA / 2, 0);
  const hojasDer = sombra(new THREE.Mesh(hojasGeo, canto));
  hojasDer.position.set(W / 2, TAPA + T / 2, 0);
  const pagDer = plano(false);
  pagDer.position.y = Y_PAGINA + 0.002;
  der.add(tapaDer, hojasDer, pagDer);

  // La mitad izquierda gira sobre el lomo: cerrada descansa encima de la derecha.
  const izq = new THREE.Group();
  izq.position.y = Y_PAGINA;
  const tapaIzq = sombra(new THREE.Mesh(tapaGeo, [tela, tela, portadaMat, tela, tela, tela]));
  tapaIzq.position.set((W + 0.08) / 2, T + TAPA / 2, 0);
  const hojasIzq = sombra(new THREE.Mesh(hojasGeo, canto));
  hojasIzq.position.set(W / 2, T / 2, 0);
  const pagIzq = plano(true);
  pagIzq.rotation.z = Math.PI;
  pagIzq.position.y = -0.002;
  izq.add(tapaIzq, hojasIzq, pagIzq);

  const lomo = sombra(new THREE.Mesh(new THREE.BoxGeometry(TAPA, 1, H + 0.16), tela));
  cuerpo.add(der, izq, lomo);

  const cierre = { th: 0 };
  function abertura(k) { // 0 cerrado, 1 abierto
    cierre.th = k;
    izq.rotation.z = k * Math.PI;
    const alto = 2 * TAPA + 2 * T;
    const g = Math.min(1, k * 1.1);
    lomo.scale.y = mezcla(alto, 0.12, g);
    lomo.rotation.z = (g * Math.PI) / 2;
    lomo.position.set(mezcla(-TAPA / 2, 0, g), mezcla(alto / 2, TAPA / 2, g), 0);
    cuerpo.position.x = mezcla(-W / 2, 0, k);
  }
  abertura(0);

  /* dobles páginas */
  const dobles = new Map();
  function doble(i) {
    if (dobles.has(i)) return dobles.get(i);
    const u = movil ? 384 : 512;
    const c = lienzo(4 * u, 2.8 * u), g = c.getContext('2d');
    g.fillStyle = COLOR_PAGINA[i];
    g.fillRect(0, 0, c.width, c.height);
    g.save();
    g.translate(c.width / 2, c.height / 2);
    g.scale(u, u);
    desplegable(i).suelo?.(g);
    g.restore();
    // cenefa y título
    const s = 0.16 * u, y0 = c.height - s;
    for (let x = 0; x < c.width; x += s) dibujarBaldosa(g, i, x, y0, s, pal);
    // las letras van estiradas a lo alto porque la página se ve tumbada
    const alto = 1.4;
    g.font = `${0.215 * u}px Caprasimo, Georgia, serif`;
    g.textBaseline = 'alphabetic';
    let cuerpoLetra = 0.215, lineas = partirLineas(g, capitulos[i].titulo, 1.8 * u);
    if (lineas.length > 2) { cuerpoLetra = 0.172; g.font = `${cuerpoLetra * u}px Caprasimo, Georgia, serif`; lineas = partirLineas(g, capitulos[i].titulo, 1.8 * u); }
    const luz = new THREE.Color(COLOR_PAGINA[i]).getHSL({}).l;
    g.fillStyle = luz > 0.42 ? '#2a2430' : '#fffaf0';
    g.save();
    g.scale(1, alto);
    lineas.forEach((l, k) => g.fillText(l, 0.14 * u, (y0 - 0.13 * u) / alto - (lineas.length - 1 - k) * cuerpoLetra * 0.96 * u));
    g.restore();
    // sombra del lomo
    const som = g.createLinearGradient(c.width / 2 - 0.22 * u, 0, c.width / 2 + 0.22 * u, 0);
    som.addColorStop(0, 'rgba(40,20,40,0)'); som.addColorStop(0.5, 'rgba(40,20,40,.3)'); som.addColorStop(1, 'rgba(40,20,40,0)');
    g.fillStyle = som;
    g.fillRect(c.width / 2 - 0.22 * u, 0, 0.44 * u, c.height);
    g.globalAlpha = 0.5; g.globalCompositeOperation = 'multiply';
    g.fillStyle = g.createPattern(cGrano, 'repeat');
    g.fillRect(0, 0, c.width, c.height);
    const t = textura(c);
    dobles.set(i, t);
    if (dobles.size > 5) {
      for (const [k, v] of dobles) {
        if (k !== i && pagDer.material.map !== v && pagIzq.material.map !== v) { v.dispose(); dobles.delete(k); break; }
      }
    }
    return t;
  }
  const vestir = (malla, tex) => { malla.material.map = tex; malla.material.needsUpdate = true; };

  /* páginas que pasan */
  const N = 22;
  function crearHoja() {
    const geo = new THREE.PlaneGeometry(1, 1, N, 1);
    const uvD = new Float32Array((N + 1) * 2 * 2), uvI = new Float32Array((N + 1) * 2 * 2);
    for (let f = 0; f < 2; f++) for (let i = 0; i <= N; i++) {
      const k = (f * (N + 1) + i) * 2, r = i / N;
      uvD[k] = 0.5 + r / 2; uvI[k] = 0.5 - r / 2; uvD[k + 1] = uvI[k + 1] = 1 - f;
    }
    const geoI = geo.clone();
    geo.setAttribute('uv', new THREE.BufferAttribute(uvD, 2));
    geoI.setAttribute('uv', new THREE.BufferAttribute(uvI, 2));
    const cara = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.96, side: THREE.FrontSide }));
    const dorso = new THREE.Mesh(geoI, new THREE.MeshStandardMaterial({ roughness: 0.96, side: THREE.BackSide }));
    cara.castShadow = true;
    cara.receiveShadow = dorso.receiveShadow = true;
    cara.frustumCulled = dorso.frustumCulled = false;
    const g = new THREE.Group();
    g.add(cara, dorso);
    g.visible = false;
    cuerpo.add(g);
    const curvar = (t) => {
      const ang = t * Math.PI, curva = Math.sin(ang) * 1.5, dr = W / N;
      let x = 0, y = Y_PAGINA + 0.006;
      for (let i = 0; i <= N; i++) {
        for (const ge of [geo, geoI]) {
          ge.attributes.position.setXYZ(i, x, y, -H / 2);
          ge.attributes.position.setXYZ(N + 1 + i, x, y, H / 2);
        }
        const a = Math.min(Math.PI, Math.max(0, ang + curva * (0.5 - i / N)));
        x += Math.cos(a) * dr; y += Math.sin(a) * dr;
      }
      for (const ge of [geo, geoI]) { ge.attributes.position.needsUpdate = true; ge.computeVertexNormals(); }
    };
    return { g, cara, dorso, curvar };
  }
  const hojas = [crearHoja(), crearHoja(), crearHoja()];
  const enBlanco = textura((() => { const c = lienzo(8, 8), g = c.getContext('2d'); g.fillStyle = '#f7f4ea'; g.fillRect(0, 0, 8, 8); return c; })());

  async function pasarPaginas(de, a) {
    const adelante = a > de;
    const nueva = doble(a), vieja = doble(de);
    const n = Math.abs(a - de) > 1 ? 3 : 1;
    const usadas = hojas.slice(0, n);
    // En orden de derecha a izquierda (o al revés), la primera lleva la vieja y la última la nueva.
    usadas.forEach((h, i) => {
      const primera = i === 0, ultima = i === n - 1;
      if (adelante) { vestir(h.cara, primera ? vieja : enBlanco); vestir(h.dorso, ultima ? nueva : enBlanco); }
      else { vestir(h.dorso, primera ? vieja : enBlanco); vestir(h.cara, ultima ? nueva : enBlanco); }
      h.curvar(adelante ? 0.001 : 0.999);
      h.g.position.y = (adelante ? n - i : n - i) * 0.0025;
      h.g.visible = true;
    });
    if (adelante) vestir(pagDer, nueva); else vestir(pagIzq, nueva);
    await Promise.all(usadas.map((h, i) =>
      anim(0.95, (k) => {
        h.curvar(adelante ? k : 1 - k);
        if (k > 0.5) h.g.position.y = (i + 1) * 0.0025;
      }, suave, i * 0.13)));
    if (adelante) vestir(pagIzq, nueva); else vestir(pagDer, nueva);
    usadas.forEach((h) => (h.g.visible = false));
  }

  /* desplegables */
  const montados = new Map();
  function desplegable(i) {
    if (!montados.has(i)) {
      const d = crearDesplegable(i, kit);
      d.grupo.position.y = Y_PAGINA + 0.004;
      d.grupo.visible = false;
      d.k = 0;
      d.v = 0;
      cuerpo.add(d.grupo);
      montados.set(i, d);
      aplicarPliegue(d, 0);
      d.tick(2.3, 0); // cada pieza en su sitio aunque no haya movimiento
    }
    return montados.get(i);
  }
  const DURA = 0.62;
  function aplicarPliegue(d, k) {
    d.k = k;
    const fin = Math.max(...d.laminas.map((l) => l.retraso)) + DURA;
    for (const l of d.laminas) {
      const r = Math.min(1, Math.max(0, (k * fin - l.retraso) / DURA));
      const e = muelle(r);
      if (l.tipo === 'pliegue') l.g.rotation.x = l.dir * (Math.PI / 2) * (1 - e);
      else l.g.scale.setScalar(Math.max(0.0001, e));
      l.g.visible = r > 0.001;
    }
  }
  function mover(d, hasta, seg) {
    const v = ++d.v, desde = d.k;
    d.grupo.visible = true;
    return anim(seg, (k) => { if (d.v === v) aplicarPliegue(d, mezcla(desde, hasta, k)); }, (k) => k)
      .then(() => { if (d.v === v && hasta === 0) d.grupo.visible = false; });
  }

  /* qué se quiere ver y qué se está viendo */
  let deseo = { abierto: false, cap: 0 };
  const est = { abierto: false, cap: -1, pop: null };
  let ocupado = null;
  const listo = () => est.abierto === deseo.abierto && (!deseo.abierto || est.cap === deseo.cap);
  function sincronizar() {
    if (listo()) return ocupado ?? Promise.resolve();
    ocupado ??= (async () => {
      while (!listo()) {
        const d = { ...deseo };
        if (est.pop) { await mover(est.pop, 0, 0.42); est.pop = null; }
        if (!d.abierto) {
          await Promise.all([anim(1.1, (k) => abertura(1 - k)), levantar(true, 1.1)]);
          est.abierto = false;
        } else if (!est.abierto) {
          vestir(pagIzq, doble(d.cap)); vestir(pagDer, doble(d.cap));
          await Promise.all([levantar(false, 0.9), anim(1.35, abertura, suave, 0.45)]);
          est.abierto = true; est.cap = d.cap;
        } else {
          await pasarPaginas(est.cap, d.cap);
          est.cap = d.cap;
        }
        if (listo() && est.abierto) { est.pop = desplegable(est.cap); mover(est.pop, 1, 1.5); }
      }
    })().finally(() => { ocupado = null; });
    return ocupado;
  }

  // El libro cerrado flota de pie, mirando a quien lo va a leer.
  const pose3d = { alza: 0 };
  function levantar(arriba, seg) {
    const desde = pose3d.alza, hasta = arriba ? 1 : 0;
    return anim(seg, (k) => { pose3d.alza = mezcla(desde, hasta, k); });
  }

  /* ---------- el regalo ---------- */
  let regalo = null;
  function crearRegalo() {
    const g = new THREE.Group();
    const BW = 2.75, BH = 1.0, BD = 3.3, e = 0.05;
    const c = lienzo(256, 256), x = c.getContext('2d');
    x.fillStyle = pal.papel; x.fillRect(0, 0, 256, 256);
    const estrella = (cx, cy, r, col) => {
      x.fillStyle = col; x.beginPath();
      for (let i = 0; i < 16; i++) { const rr = i % 2 ? r * 0.42 : r, a = (i * Math.PI) / 8; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
      x.fill();
    };
    const corona = (cx, cy, s, col) => {
      x.fillStyle = col; x.beginPath();
      [[-1, 0.6], [-1, -0.45], [-0.5, 0.1], [0, -0.75], [0.5, 0.1], [1, -0.45], [1, 0.6]].forEach(([a, b]) => x.lineTo(cx + a * s, cy + b * s));
      x.fill();
      [[-1, -0.55], [0, -0.88], [1, -0.55]].forEach(([a, b]) => { x.beginPath(); x.arc(cx + a * s, cy + b * s, s * 0.17, 0, 7); x.fill(); });
    };
    estrella(64, 64, 30, pal.claro); corona(192, 68, 32, pal.a); corona(64, 196, 32, pal.a); estrella(192, 192, 30, pal.claro);
    const envoltorio = new THREE.MeshStandardMaterial({ map: textura(c, 1), roughness: 0.62 });
    const cinta = new THREE.MeshStandardMaterial({ color: pal.cinta, roughness: 0.42, side: THREE.DoubleSide });
    const dentro = papel(pal.claro);
    const caja = (w, h, d, mat) => {
      const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv, u = 0.95;
      const caras = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      for (let i = 0; i < 24; i++) { const [a, b] = caras[i >> 2]; uv.setXY(i, (uv.getX(i) * a) / u, (uv.getY(i) * b) / u); }
      return sombra(new THREE.Mesh(geo, mat));
    };
    const lados = [];
    const lado = (w, px, pz, giro) => {
      const b = new THREE.Group(); // bisagra en la arista de abajo
      b.position.set(px, 0.01, pz); b.rotation.y = giro;
      const h = new THREE.Group(); b.add(h);
      const m = caja(w, BH, e, [envoltorio, envoltorio, dentro, envoltorio, envoltorio, dentro]);
      m.position.set(0, BH / 2, -e / 2); h.add(m);
      const t = sombra(new THREE.Mesh(new THREE.BoxGeometry(0.3, BH, 0.012), cinta));
      t.position.set(0, BH / 2, 0.006); h.add(t);
      g.add(b); lados.push(h);
    };
    lado(BW, 0, BD / 2, 0); lado(BW, 0, -BD / 2, Math.PI);
    lado(BD, BW / 2, 0, Math.PI / 2); lado(BD, -BW / 2, 0, -Math.PI / 2);

    const tapa = new THREE.Group();
    const LH = 0.3;
    const mt = caja(BW + 0.12, LH, BD + 0.12, envoltorio); mt.position.y = LH / 2; tapa.add(mt);
    const banda = (w, d) => { const b = sombra(new THREE.Mesh(new THREE.BoxGeometry(w, LH + 0.02, d), cinta)); b.position.y = LH / 2 + 0.002; tapa.add(b); };
    banda(0.3, BD + 0.145); banda(BW + 0.145, 0.3);
    tapa.position.y = BH - LH + 0.03;
    g.add(tapa);

    const lazo = new THREE.Group();
    const bucle = new THREE.Shape();
    bucle.moveTo(0, 0); bucle.bezierCurveTo(0.2, 0.55, 1, 0.75, 1, 0.33); bucle.bezierCurveTo(1, -0.03, 0.4, -0.06, 0, 0);
    const hueco = new THREE.Path();
    hueco.moveTo(0.09, 0.04); hueco.bezierCurveTo(0.27, 0.45, 0.94, 0.65, 0.94, 0.33); hueco.bezierCurveTo(0.94, 0.04, 0.42, 0, 0.09, 0.04);
    bucle.holes.push(hueco);
    const gb = new THREE.ExtrudeGeometry(bucle, { depth: 0.28, bevelEnabled: false, curveSegments: 24 });
    gb.translate(0, 0, -0.14);
    [[0.5, 1], [Math.PI + 0.5, 1], [Math.PI / 2 + 0.4, 0.82], [-Math.PI / 2 + 0.4, 0.82]].forEach(([a, s]) => {
      const m = sombra(new THREE.Mesh(gb, cinta)); m.rotation.y = a; m.scale.setScalar(s * 0.95); lazo.add(m);
    });
    const nudo = sombra(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.26), cinta)); nudo.position.y = 0.07; nudo.rotation.y = 0.5; lazo.add(nudo);
    lazo.position.y = LH + 0.02;
    tapa.add(lazo);
    mundo.add(g);
    regalo = { g, lados, tapa, lazo };
  }

  const NC = 130;
  const confeti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.1, 0.07), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), NC);
  const motas = [];
  confeti.visible = false;
  confeti.frustumCulled = false;
  mundo.add(confeti);
  function lanzarConfeti(x, y, z, fuerza = 1) {
    if (quieto) return;
    const col = new THREE.Color(), cs = [pal.a, pal.b, pal.c, pal.claro, pal.d];
    motas.length = 0;
    for (let i = 0; i < NC; i++) {
      const a = Math.random() * 6.28, v = (0.6 + Math.random() * 1.7) * fuerza;
      motas.push({ x, y, z, vx: Math.cos(a) * v, vy: 3 + Math.random() * 3.6, vz: Math.sin(a) * v, r: Math.random() * 6, vr: 3 + Math.random() * 8, vida: 4.5 + Math.random() });
      confeti.setColorAt(i, col.set(cs[i % cs.length]));
    }
    confeti.instanceColor.needsUpdate = true;
    confeti.visible = true;
  }
  function moverConfeti(dt) {
    if (!confeti.visible) return;
    let vivas = 0;
    motas.forEach((m, i) => {
      m.vida -= dt;
      if (m.y > 0.06) {
        m.vy -= 5.2 * dt; m.vx *= 1 - 0.9 * dt; m.vz *= 1 - 0.9 * dt; m.vy *= 1 - 1.1 * dt;
        m.x += m.vx * dt; m.y = Math.max(0.055, m.y + m.vy * dt); m.z += m.vz * dt; m.r += m.vr * dt;
      } else m.r = Math.PI / 2;
      const s = Math.min(1, Math.max(0, m.vida));
      if (s > 0) vivas++;
      poner(confeti, i, m.x, m.y, m.z, m.y > 0.06 ? m.r : Math.PI / 2, i, s);
    });
    confeti.instanceMatrix.needsUpdate = true;
    if (!vivas) confeti.visible = false;
  }

  async function abrirRegalo() {
    if (!regalo) return;
    const { g, lados, tapa, lazo } = regalo;
    const y0 = tapa.position.y;
    libro.visible = true;
    pose3d.alza = 0;
    await anim(0.55, (k) => { lazo.rotation.y = k * 2.4; lazo.scale.set(1 + k * 0.25, 1 - k * 0.55, 1 + k * 0.25); });
    anim(0.95, (k) => {
      tapa.position.set(k * 1.7, y0 + Math.sin(k * Math.PI * 0.62) * 2.5, -k * 2.6);
      tapa.rotation.set(-k * 1.5, k * 0.5, -k * 1.1);
      tapa.scale.setScalar(1 - Math.max(0, k - 0.6) * 2.5 + 0.0001);
    }, salir).then(() => (tapa.visible = false));
    await anim(0.35, () => {});
    lanzarConfeti(0, 0.9, 0);
    lados.forEach((l, i) => anim(0.95, (k) => { l.rotation.x = k * (Math.PI / 2); }, rebote, i * 0.06));
    await Promise.all([levantar(true, 1.6), anim(1.6, () => {})]);
    anim(0.6, (k) => { g.scale.set(1 - k * 0.999, 1, 1 - k * 0.999); }).then(() => { mundo.remove(g); regalo = null; });
  }

  /* ---------- cámara ---------- */
  const cam = { ...POSES.regalo };
  const zona = { x: 0, y: 0, w: 1, h: 1 };
  let zonaV = 0, camV = 0, vw = 1, vh = 1;
  const mano = { giro: 0, elev: 0, gx: 0, ex: 0 };
  const puntero = { x: 0, y: 0 };

  function encuadrar(nombre, seg = 1.3) {
    const v = ++camV, a = { ...cam }, b = POSES[nombre];
    mano.gx = mano.ex = 0;
    return anim(seg, (k) => { if (v === camV) for (const c in b) cam[c] = mezcla(a[c], b[c], k); });
  }
  function ponerZona(z, seg = 0.8) { // en píxeles
    const v = ++zonaV, a = { ...zona };
    if (!seg || zona.w <= 1) { Object.assign(zona, z); return; }
    anim(seg, (k) => { if (v === zonaV) for (const c in z) zona[c] = mezcla(a[c], z[c], k); });
  }
  function medir() {
    vw = canvas.clientWidth || innerWidth; vh = canvas.clientHeight || innerHeight;
    render.setSize(vw, vh, false);
    camara.aspect = vw / vh;
  }
  new ResizeObserver(medir).observe(canvas);
  medir();
  Object.assign(zona, { x: 0, y: 0, w: vw, h: vh });

  function colocarCamara() {
    const tan = Math.tan((camara.fov * Math.PI) / 360);
    const d = Math.max(cam.alto / 2 / (tan * (zona.h / vh)), cam.ancho / 2 / (tan * camara.aspect * (zona.w / vw)));
    const el = Math.min(1.45, Math.max(0.12, cam.elev + mano.elev + puntero.y * 0.03));
    const gi = cam.giro + mano.giro + puntero.x * 0.05;
    camara.position.set(cam.x + Math.sin(gi) * Math.cos(el) * d, cam.y + Math.sin(el) * d, cam.z + Math.cos(gi) * Math.cos(el) * d);
    camara.lookAt(cam.x, cam.y, cam.z);
    camara.setViewOffset(vw, vh, vw / 2 - (zona.x + zona.w / 2), vh / 2 - (zona.y + zona.h / 2), vw, vh);
    mundo.fog.near = d + 1.5; mundo.fog.far = d + 7.5;
    camara.far = d + 30;
    camara.updateProjectionMatrix();
  }

  /* ---------- manos ---------- */
  let toque = null;
  canvas.addEventListener('pointerdown', (e) => {
    toque = { x: e.clientX, y: e.clientY, g: mano.gx, e: mano.ex, lejos: false };
    try { canvas.setPointerCapture(e.pointerId); } catch {}
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { puntero.tx = (e.clientX / vw - 0.5) * -1; puntero.ty = e.clientY / vh - 0.5; }
    if (!toque) return;
    const dx = e.clientX - toque.x, dy = e.clientY - toque.y;
    if (Math.hypot(dx, dy) > 7) toque.lejos = true;
    if (toque.lejos) {
      mano.gx = Math.max(-0.95, Math.min(0.95, toque.g - dx * 0.006));
      mano.ex = Math.max(-0.35, Math.min(0.6, toque.e + dy * 0.004));
    }
  });
  const rayo = new THREE.Raycaster();
  const soltar = (e) => {
    const t = toque; toque = null;
    if (!t || t.lejos || e.type === 'pointercancel') return;
    if (regalo) return alTocarRegalo?.();
    const r = canvas.getBoundingClientRect();
    rayo.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / vw) * 2 - 1, -((e.clientY - r.top) / vh) * 2 + 1), camara);
    const hit = rayo.intersectObjects([...mallas, cuerpo], true)[0];
    const q = hit?.object.userData.preguntas?.[hit.instanceId];
    if (q && puestas.has(q.n)) alTocarBaldosa?.(q);
  };
  canvas.addEventListener('pointerup', soltar);
  canvas.addEventListener('pointercancel', soltar);

  /* ---------- bucle ---------- */
  let ultimo = performance.now(), reloj = 0, lento = false;
  function paso(dt) {
    reloj += dt;
    avanzar(dt);
    moverConfeti(Math.min(dt, 0.05));
    const f = 1 - Math.exp(-dt * 6);
    mano.giro += (mano.gx - mano.giro) * f; mano.elev += (mano.ex - mano.elev) * f;
    puntero.x += ((puntero.tx || 0) - puntero.x) * f; puntero.y += ((puntero.ty || 0) - puntero.y) * f;
    const a = pose3d.alza, vaiven = quieto ? 0 : 1;
    if (quieto && tareas.size) avanzar(99);
    libro.position.set(0, BASE + a * (1.62 + Math.sin(reloj * 1.1) * 0.05 * vaiven), 0);
    libro.rotation.set(a * 1.3, a * Math.sin(reloj * 0.7) * 0.16 * vaiven, 0);
    if (regalo && !quieto) {
      const s = Math.max(0, Math.sin(reloj * 1.6)) ** 24; // un respingo de vez en cuando
      regalo.g.rotation.z = Math.sin(reloj * 40) * 0.012 * s;
    }
    if (est.pop && !quieto) est.pop.tick(reloj, dt);
  }
  function dibujar() { colocarCamara(); render.render(mundo, camara); }
  // En un móvil o un ordenador justo se baja la nitidez hasta que vaya fluido.
  const niveles = [render.getPixelRatio(), 1.25, 1, 0.75].filter((n, i, a) => !i || n < a[0]);
  let nivel = 0, cuenta = 0, suma = 0;
  function vigilar(ms) {
    if (lento || document.hidden || ms > 400) { cuenta = suma = 0; return; }
    suma += ms;
    if (++cuenta < 40) return;
    if (suma / cuenta > 36 && nivel < niveles.length - 1) {
      render.setPixelRatio(niveles[++nivel]);
      medir();
      if (nivel === niveles.length - 1) { sol.shadow.mapSize.set(512, 512); sol.shadow.map?.dispose(); sol.shadow.map = null; }
    }
    cuenta = suma = 0;
  }
  render.setAnimationLoop((ahora) => {
    const ms = ahora - ultimo;
    if (lento && ms < 40) return;
    vigilar(ms);
    ultimo = ahora;
    paso(Math.min(0.25, ms / 1000));
    dibujar();
  });
  // Con la pestaña oculta el navegador no pinta, pero las esperas tienen que terminar.
  setInterval(() => { if (document.hidden) avanzar(1); }, 1000);

  return {
    mostrarRegalo() { crearRegalo(); libro.visible = false; encuadrar('regalo', 0.01); },
    async abrirRegalo() { encuadrar('portada', 2.6); await abrirRegalo(); },
    portada(seg) { deseo = { abierto: false, cap: 0 }; if (!est.abierto && !ocupado) levantar(true, seg ?? 1); encuadrar('portada', seg); return sincronizar(); },
    capitulo(i) { deseo = { abierto: true, cap: i }; encuadrar('capitulo'); return sincronizar(); },
    suelo() { encuadrar('suelo'); },
    zona: ponerZona,
    baldosa,
    confeti: lanzarConfeti,
    ritmo(v) { lento = v; },
    movimiento(v) { quieto = !v; },
    _tarjeta() { const g = render.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return [x && g.getParameter(x.UNMASKED_RENDERER_WEBGL), nivel, render.info.render.calls, render.info.render.triangles]; },
    _probar(seg = 3) { for (let t = 0; t < seg; t += 1 / 30) paso(1 / 30); dibujar(); }, // para hacer capturas
  };
}
