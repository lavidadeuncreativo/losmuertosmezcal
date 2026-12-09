/* Cantimplora de cerámica Los Muertos en 3D (three.js).
   Frente: dedicatoria o logo a 1 tinta. Reverso: cara de Los Muertos con su agave. Se gira arrastrando. */
import * as THREE from './vendor/three.module.min.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const BASE = { blanca: '#F2EDE3', negra: '#171514' };
const INK = { blanca: '#16298A', negra: '#ECE7DE' };
const AGAVE = { blanca: '40% ALC. 100% AGAVE KARWINSKII', negra: '40% ALC. 100% AGAVE ANGUSTIFOLIA' };
const asset = (p) => new URL(p, import.meta.url).href;
const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = no; i.src = src; });

/* logo del cliente a 1 tinta: usa la transparencia si la trae; si no, lo que contrasta con el fondo es tinta */
export function inkify(img, ink) {
  const W = 700, H = Math.max(1, Math.round(700 * img.height / img.width)) || 700;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.drawImage(img, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H), p = d.data;
  let transp = 0; for (let i = 3; i < p.length; i += 4 * 37) if (p[i] < 200) transp++;
  const useAlpha = transp > 20, bgL = (p[0] + p[1] + p[2]) / 3, darkInk = bgL > 128;
  const [r, g, b] = [1, 3, 5].map((k) => parseInt(ink.slice(k, k + 2), 16));
  for (let i = 0; i < p.length; i += 4) {
    const L = (p[i] + p[i + 1] + p[i + 2]) / 3;
    const a = useAlpha ? p[i + 3] : Math.max(0, Math.min(255, (darkInk ? bgL - 40 - L : L - bgL - 40) * 3));
    p[i] = r; p[i + 1] = g; p[i + 2] = b; p[i + 3] = a;
  }
  x.putImageData(d, 0, 0); return c;
}

const tint = (img, color, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(img, 0, 0, w, h); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, w, h); return c; };
function star(x, cx, cy, r) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); }
function fit(x, txt, font, max, size) { let s = size; do { x.font = font.replace('{s}', s); s -= 2; } while (x.measureText(txt).width > max && s > 12); }
function drops(x, cx, cy, k, ink) {
  x.save(); x.translate(cx, cy); x.scale(k, k); x.fillStyle = ink;
  [-1, 1].forEach((s) => { x.beginPath(); x.moveTo(0, 28); x.bezierCurveTo(s * 10, 10, s * 30, -6, s * 42, -10); x.bezierCurveTo(s * 58, -14, s * 54, 10, s * 36, 8); x.bezierCurveTo(s * 22, 8, s * 8, 18, 0, 28); x.fill(); });
  x.beginPath(); x.arc(0, 6, 5, 0, Math.PI * 2); x.fill(); x.restore();
}


/* anillo de talavera dibujado con código: perfectamente concéntrico (antes venía de una foto y quedaba chueco) */
function brush(x, pts, prof) {
  for (let i = 1; i < pts.length; i++) {
    x.lineWidth = prof(i / (pts.length - 1));
    x.beginPath(); x.moveTo(pts[i - 1][0], pts[i - 1][1]); x.lineTo(pts[i][0], pts[i][1]); x.stroke();
  }
}
const swell = (a, m, b) => (t) => (t < .5 ? a + (m - a) * Math.sin(t * Math.PI) : b + (m - b) * Math.sin(t * Math.PI));
function bez(p0, p1, p2, p3, n) { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u*u*u*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t*t*t*p3[0], u*u*u*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t*t*t*p3[1]]); } return o; }
function spiral(cx, cy, r0, turns, dir, a0, n) { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + dir * t * turns * Math.PI * 2, r = r0 * (1 - t * .78); o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; }
/* gota con colita, como las de la talavera */
function drop(x, cx, cy, len, wid, ang, curl = .5) {
  x.save(); x.translate(cx, cy); x.rotate(ang); x.beginPath(); x.moveTo(len * curl * .3, -len * .6);
  x.bezierCurveTo(wid * .2, -len * .25, wid * .62, len * .1, wid * .28, len * .38);
  x.bezierCurveTo(0, len * .55, -wid * .5, len * .45, -wid * .52, len * .18);
  x.bezierCurveTo(-wid * .5, -len * .1, 0, -len * .3, len * curl * .3, -len * .6); x.fill(); x.restore();
}
const ringCache = {};
function talavera(color) {
  if (ringCache[color]) return ringCache[color];
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
  const base = BASE[color], ink = INK[color];
  x.fillStyle = base; x.fillRect(0, 0, 1024, 1024);
  x.strokeStyle = ink; x.fillStyle = ink; x.lineCap = 'round'; x.lineJoin = 'round';
  x.lineWidth = 12; x.beginPath(); x.arc(512, 512, 474, 0, Math.PI * 2); x.stroke();
  x.lineWidth = 7; x.beginPath(); x.arc(512, 512, 326, 0, Math.PI * 2); x.stroke();
  const N = 9, rc = 400;
  for (let k = 0; k < N; k++) {
    x.save(); x.translate(512, 512); x.rotate(k / N * Math.PI * 2); x.translate(0, -rc); if (k % 2) x.scale(-1, 1);
    /* voluta grande: entra delgada, engorda y termina enroscada */
    brush(x, bez([-138, 50], [-90, 58], [-30, 34], [12, -14], 30).concat(spiral(48, -14, 40, 1.15, 1, Math.PI, 44)), swell(5, 30, 9));
    /* voluta chica hacia la orilla */
    brush(x, bez([-6, 8], [-34, -36], [-80, -50], [-104, -30], 20).concat(spiral(-92, -16, 18, 1, -1, Math.PI * 1.25, 22)), swell(14, 18, 6));
    /* gotas */
    drop(x, -128, -30, 58, 38, -2.2); drop(x, 108, 40, 60, 40, 2.5); drop(x, 122, -40, 44, 28, .6);
    drop(x, -58, 56, 40, 26, -2.8, .2); drop(x, 82, -52, 30, 20, -.4, .2);
    x.beginPath(); x.arc(-156, 8, 8, 0, Math.PI * 2); x.fill(); x.beginPath(); x.arc(150, 6, 7, 0, Math.PI * 2); x.fill();
    x.restore();
  }
  return (ringCache[color] = c);
}

export async function mount(el, opts = {}) {
  if (!window.WebGLRenderingContext) throw new Error('sin webgl');
  const logo = await loadImg(asset('../img/logo-solid.svg'));
  try { await Promise.all(['italic 90px "Instrument Serif"', '600 40px "Inter Tight"', '500 30px "Inter Tight"'].map((f) => document.fonts.load(f))); } catch (e) {}

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !!opts.still });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  const cam = new THREE.PerspectiveCamera(24, 1, .1, 60);
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(3, 4, 5); scene.add(key);
  scene.add(new THREE.AmbientLight(0xffffff, .25));

  /* proporciones de la pieza real: disco, canto con bisel, cuello corto, pie trapezoidal */
  const R = 1, D = .30, BV = .06, BS = .055;
  const disc = new THREE.Shape(); disc.absarc(0, 0, R, 0, Math.PI * 2, false);
  const bodyG = new THREE.ExtrudeGeometry(disc, { depth: D, bevelEnabled: true, bevelThickness: BV, bevelSize: BS, bevelSegments: 10, curveSegments: 128 });
  bodyG.translate(0, 0, -D / 2);
  const glaze = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .28, clearcoat: 1, clearcoatRoughness: .18, envMapIntensity: 1 });
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner); scene.add(g);
  const body = new THREE.Mesh(bodyG, glaze(BASE.blanca)); inner.add(body);
  /* la línea del molde, a la mitad del canto */
  const seam = new THREE.Mesh(new THREE.TorusGeometry(R + BS + .002, .011, 10, 200), glaze(INK.blanca)); inner.add(seam);
  const zF = D / 2 + BV + .0015;
  const mkCanvas = () => { const c = document.createElement('canvas'); c.width = c.height = 1024; return c; };
  const cf = mkCanvas(), cb = mkCanvas();
  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };
  const tf = tex(cf), tb = tex(cb);
  const faceMat = (t) => new THREE.MeshPhysicalMaterial({ map: t, roughness: .28, clearcoat: 1, clearcoatRoughness: .18 });
  const front = new THREE.Mesh(new THREE.CircleGeometry(R, 160), faceMat(tf)); front.position.z = zF; inner.add(front);
  const back = new THREE.Mesh(new THREE.CircleGeometry(R, 160), faceMat(tb)); back.position.z = -zF; back.rotation.y = Math.PI; inner.add(back);
  /* cuello y boca (blanca) o tapón con dos franjas (negra) */
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.16, .2, .3, 64), glaze(BASE.blanca)); neck.position.y = R + .17; inner.add(neck);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(.17, .04, 20, 64), glaze(INK.blanca)); lip.rotation.x = Math.PI / 2; lip.position.y = R + .33; inner.add(lip);
  const cap = new THREE.Group(); cap.position.y = R + .43; inner.add(cap);
  const capBody = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .26, 64), glaze(BASE.negra)); cap.add(capBody);
  const stripes = [-.04, .05].map((y) => { const s = new THREE.Mesh(new THREE.TorusGeometry(.201, .012, 8, 64), glaze(INK.negra)); s.rotation.x = Math.PI / 2; s.position.y = y; cap.add(s); return s; });
  const capTop = new THREE.Mesh(new THREE.SphereGeometry(.2, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), glaze(BASE.negra)); capTop.scale.y = .25; capTop.position.y = .13; cap.add(capTop);
  /* pie trapezoidal */
  const ft = new THREE.Shape(); ft.moveTo(-.5, 0); ft.lineTo(.5, 0); ft.lineTo(.44, .17); ft.lineTo(-.44, .17); ft.closePath();
  const footG = new THREE.ExtrudeGeometry(ft, { depth: D + .1, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 4 }); footG.translate(0, 0, -(D + .1) / 2);
  const foot = new THREE.Mesh(footG, glaze(INK.blanca)); foot.position.y = -R - .06; inner.add(foot);
  /* sombra de contacto suave */
  const sc = document.createElement('canvas'); sc.width = sc.height = 256; const sx = sc.getContext('2d');
  const gr = sx.createRadialGradient(128, 128, 4, 128, 128, 128); gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 256, 256);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -R - .07; scene.add(shadow);
  /* centrar el conjunto en el cuadro */
  const box = new THREE.Box3().setFromObject(inner), ctr = box.getCenter(new THREE.Vector3()); inner.position.sub(ctr); shadow.position.y -= ctr.y;
  const H = box.max.y - box.min.y;

  let st = { color: 'blanca', mode: 'texto', l1: '', l2: '', l3: '', logo: null };
  const drawFront = () => {
    const x = cf.getContext('2d'), c = st.color, ink = INK[c];
    x.drawImage(talavera(c), 0, 0);
    x.fillStyle = BASE[c]; x.beginPath(); x.arc(512, 512, 300, 0, Math.PI * 2); x.fill();
    x.fillStyle = ink; for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; star(x, 512 + Math.cos(a) * 284, 512 + Math.sin(a) * 284, 7); }
    drops(x, 512, 300, 1, ink);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = ink;
    if (st.mode === 'logo' && st.logo) {
      const L = st.logo, k = Math.min(400 / L.width, (st.l2 ? 220 : 280) / L.height);
      x.drawImage(L, 512 - L.width * k / 2, (st.l2 ? 495 : 525) - L.height * k / 2, L.width * k, L.height * k);
      if (st.l2) { fit(x, st.l2.toUpperCase(), '600 {s}px "Inter Tight", sans-serif', 420, 34); x.fillText(st.l2.toUpperCase(), 512, 665); }
    } else {
      const l1 = st.l1 || opts.p1 || 'Tu nombre', l2 = st.l2 || opts.p2 || 'Tu dedicatoria', l3 = st.l3 || opts.p3 || String(new Date().getFullYear()), dim = opts.still ? 1 : .75;
      x.globalAlpha = st.l1 ? 1 : dim; fit(x, l1, 'italic {s}px "Instrument Serif", serif', 460, 116); x.fillText(l1, 512, 472);
      x.globalAlpha = st.l2 ? 1 : dim; fit(x, l2.toUpperCase(), '600 {s}px "Inter Tight", sans-serif', 440, 36); x.fillText(l2.toUpperCase(), 512, 578);
      x.globalAlpha = st.l3 ? 1 : dim; fit(x, l3, '500 {s}px "Inter Tight", sans-serif', 300, 30); x.fillText(l3, 512, 642);
      x.globalAlpha = 1;
    }
    tf.needsUpdate = true;
  };
  const drawBack = () => {
    const x = cb.getContext('2d'), c = st.color, ink = INK[c];
    x.drawImage(talavera(c), 0, 0);
    x.fillStyle = BASE[c]; x.beginPath(); x.arc(512, 512, 300, 0, Math.PI * 2); x.fill();
    x.fillStyle = ink; for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; star(x, 512 + Math.cos(a) * 284, 512 + Math.sin(a) * 284, 7); }
    const lw = 380, lh = lw * 874 / 1029, cut = .83; x.drawImage(tint(logo, ink, lw, lh), 0, 0, lw, lh * cut, 512 - lw / 2, 240, lw, lh * cut); /* sin la palabra MEZCAL del logo: abajo dice MEZCAL ARTESANAL */
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = ink;
    fit(x, 'MEZCAL ARTESANAL', '600 {s}px "Inter Tight", sans-serif', 420, 46); x.fillText('MEZCAL ARTESANAL', 512, 580);
    fit(x, AGAVE[c], '500 {s}px "Inter Tight", sans-serif', 400, 20); x.fillText(AGAVE[c], 512, 628);
    x.font = '500 20px "Inter Tight", sans-serif'; x.fillText('MEZCAL 5 ESTRELLAS', 512, 658);
    for (let i = 0; i < 5; i++) star(x, 512 + (i - 2) * 24, 694, 8);
    tb.needsUpdate = true;
  };
  const paint = () => {
    const c = st.color, b = BASE[c];
    [body, neck].forEach((m) => m.material.color.set(b));
    [seam, lip, foot].forEach((m) => m.material.color.set(c === 'negra' ? INK.negra : INK.blanca));
    const rough = c === 'negra' ? .55 : .26, cc = c === 'negra' ? .35 : 1;
    [body, neck, front, back, foot, seam, lip].forEach((m) => { m.material.roughness = rough; m.material.clearcoat = cc; });
    /* como la pieza real: blanca con tapón blanco liso; negra con tapón negro de dos franjas blancas */
    lip.visible = false; cap.visible = true;
    [capBody, capTop].forEach((m) => m.material.color.set(b));
    stripes.forEach((m) => { m.visible = c === 'negra'; m.material.color.set(INK.negra); });
    drawFront(); drawBack();
  };

  /* giro: arrastrar con inercia; vuelta lenta cuando nadie lo toca */
  let ry = opts.ry ?? 0, rx = opts.rx ?? 0, vy = 0, drag = false, px = 0, py = 0, idle = 0, target = null;
  const dom = renderer.domElement;
  if (!opts.still) {
    dom.style.touchAction = 'pan-y'; dom.style.cursor = 'grab';
    dom.addEventListener('pointerdown', (e) => { drag = true; px = e.clientX; py = e.clientY; vy = 0; target = null; dom.setPointerCapture(e.pointerId); dom.style.cursor = 'grabbing'; });
    dom.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY; vy = dx * .012; ry += vy; rx = Math.max(-.3, Math.min(.35, rx + dy * .005)); });
    const up = () => { drag = false; idle = performance.now() + 3500; dom.style.cursor = 'grab'; };
    dom.addEventListener('pointerup', up); dom.addEventListener('pointercancel', up);
  }
  const size = () => {
    const w = el.clientWidth || 400, h = el.clientHeight || 400; renderer.setSize(w, h, false); dom.style.width = w + 'px'; dom.style.height = h + 'px';
    cam.aspect = w / h; const fov = THREE.MathUtils.degToRad(cam.fov), need = (H * 1.18) / 2 / Math.tan(fov / 2), needW = (2.6 / cam.aspect) / 2 / Math.tan(fov / 2);
    cam.position.set(0, 0, Math.max(need, needW) * (opts.zoom || 1)); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
  };
  new ResizeObserver(size).observe(el); size();
  let vis = true; if (!opts.still) new IntersectionObserver((es) => { vis = es[0].isIntersecting; }).observe(el);
  const calm = opts.still || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frame = (t) => {
    if (target != null) { ry += (target - ry) * .08; if (Math.abs(target - ry) < .002) target = null; }
    else if (!drag) {
      vy *= .92; ry += vy;
      /* sin tocarla: regresa de frente y se mece poquito para que se note que es 3D */
      if (!calm && t > idle && Math.abs(vy) < .002) { const home = Math.round(ry / (Math.PI * 2)) * Math.PI * 2; ry += (home + .14 * Math.sin(t / 2600) - ry) * .035; }
    }
    if (!drag && !opts.still) rx += (0 - rx) * .06;
    g.rotation.set(rx, ry, 0); g.position.y = calm ? 0 : Math.sin(t / 1400) * .025;
    renderer.render(scene, cam);
  };
  const tick = (t) => { requestAnimationFrame(tick); if (vis) frame(t); };
  paint();
  if (opts.still) frame(0); else requestAnimationFrame(tick);
  const face = (side) => { const k = Math.round((ry - (side === 'back' ? Math.PI : 0)) / (Math.PI * 2)); target = k * Math.PI * 2 + (side === 'back' ? Math.PI : 0); idle = performance.now() + 5000; };
  return {
    set(p) { const cc = p.color && p.color !== st.color; Object.assign(st, p); if (cc) paint(); else drawFront(); if (opts.still) frame(0); },
    face, render: () => frame(0)
  };
}
