/* HERO — the first screen.
   A procedural three.js rig of four hanging monitors (dark housings, red
   neon bezels, cables, a red light block on the hub) over a red pentagram /
   ring floor that fades into black. Screens show canvas-drawn "videos".
   Camera: starts on the red poster screen, pulls back over 4s, then idles
   in a slow orbit; drag rotates (polar clamped), the mouse tilts the rig and
   scrolling lifts it. Post: bloom + film grain + thermal-camera false colour
   with afterimage trails, toggled by #thermalBtn. */

import { BRAND, pixelRatio, getScale, onVisible, visibleLoop, prefersReducedMotion, rng } from '../lib.js';

/* Optional real media. Leave src empty to use the procedural screens.
   Any src set here (mp4/webm/image) replaces that screen's canvas art. */
export const MEDIA = {
  poster:   { src: '' },  // red brand poster screen (left, faces the camera at rest)
  portrait: { src: '' },  // CRT portrait screen (right)
  terminal: { src: '' },  // back screen
  signal:   { src: '' },  // side screen
};

export const CONTENT = {
  h1: `${BRAND.name} — fashion agency for creative direction, campaigns, editorial and fashion film`,
  thermal: 'THERMAL EFFECT',
  hint: 'CLICK TO SEE WHAT RUNS HOT',
  poster: {
    head: BRAND.name,
    slogan: ['DRESSED TO', 'DISRUPT'],
    sub: 'FASHION AGENCY SPECIALIZING IN',
    cols: [
      ['CREATIVE DIRECTION', '+', 'CAMPAIGNS', '+', 'EDITORIAL'],
      ['FASHION FILM', '+', 'LOOKBOOKS', '+', 'STYLING'],
      ['E-COMMERCE', '+', 'BRAND IDENTITY', '+', 'SOCIAL'],
    ],
  },
  terminal: [
    '> BOOT ORPHYNE_OS 2.6 ............ OK',
    '> LOAD SS27_COLLECTION ........... OK',
    '> MOUNT /STUDIO/LOOKBOOK ......... OK',
    '> LINK CASTING_DESK .............. OK',
    '> FITTING QUEUE: 48 LOOKS',
    '> SCAN MARKET :: GENERIC = 0%',
    '> STYLE THE SET .................. OK',
    '> CUE THE RUNWAY? [Y/N] Y',
    '> STATUS: NOT ANOTHER FASHION AGENCY',
    '> SHOWS 12 // CITIES 4',
    '> HEAT RISING // REACH +312%',
  ],
  signal: ['SIGNAL 04 // LIVE', 'FREQ 77.3', 'GAIN +12DB'],
};

const RED = '#ff1a1a';

/* ------------------------------------------------------------------ */
/* canvas "video" painters                                             */
/* ------------------------------------------------------------------ */

function mkCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function scanlineOverlay(w, h, alpha = 0.28) {
  const c = mkCanvas(w, h), g = c.getContext('2d');
  g.fillStyle = `rgba(0,0,0,${alpha})`;
  for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
  const v = g.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, w * 0.7);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.75)');
  g.fillStyle = v; g.fillRect(0, 0, w, h);
  return c;
}

function emblem(g, x, y, r, kind) {
  g.save();
  g.translate(x, y);
  g.strokeStyle = RED; g.fillStyle = RED; g.lineWidth = 2;
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(0, 0, r - 4, 0, Math.PI * 2); g.lineWidth = 1; g.stroke();
  g.lineWidth = 2;
  if (kind === 0) {           // star
    g.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i * Math.PI * 4 / 5;
      g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * (r - 7), Math.sin(a) * (r - 7));
    }
    g.closePath(); g.stroke();
  } else if (kind === 1) {    // eye
    g.beginPath(); g.ellipse(0, 0, r - 7, (r - 7) * 0.5, 0, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(0, 0, 3, 0, Math.PI * 2); g.fill();
  } else {                    // bolt
    const k = (r - 7) / 10;
    g.beginPath();
    g.moveTo(2 * k, -10 * k); g.lineTo(-5 * k, 1 * k); g.lineTo(0, 1 * k);
    g.lineTo(-2 * k, 10 * k); g.lineTo(5 * k, -1 * k); g.lineTo(0, -1 * k); g.closePath();
    g.fill();
  }
  g.restore();
}

function fitText(g, text, maxW, font) {
  g.font = font;
  const w = g.measureText(text).width;
  return w > maxW ? maxW / w : 1;
}

function posterPainter(isAlive = () => true) {
  const W = 512, H = 384;
  const canvas = mkCanvas(W, H), g = canvas.getContext('2d');
  const base = mkCanvas(W, H), b = base.getContext('2d');
  const lines = scanlineOverlay(W, H, 0.32);
  const P = CONTENT.poster;

  function paintBase() {
    b.clearRect(0, 0, W, H);
    b.fillStyle = '#050000'; b.fillRect(0, 0, W, H);
    const glow = b.createRadialGradient(W * 0.45, H * 0.45, 20, W * 0.45, H * 0.45, W * 0.7);
    glow.addColorStop(0, 'rgba(120,0,0,0.35)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    b.fillStyle = glow; b.fillRect(0, 0, W, H);

    b.strokeStyle = RED; b.lineWidth = 3; b.strokeRect(9, 9, W - 18, H - 18);

    // header block
    b.fillStyle = RED;
    b.beginPath(); b.roundRect ? b.roundRect(22, 20, W - 44, 84, 10) : b.rect(22, 20, W - 44, 84); b.fill();
    b.strokeStyle = '#000'; b.lineWidth = 3; b.strokeRect(30, 28, W - 60, 68);
    b.fillStyle = '#000'; b.textAlign = 'center'; b.textBaseline = 'middle';
    const hf = '76px "League Gothic", Impact, sans-serif';
    const hs = fitText(b, P.head, W - 90, hf);
    b.save(); b.translate(W / 2, 64); b.scale(hs * 1.25, 1);
    b.font = hf; b.fillText(P.head, 0, 0); b.restore();

    // emblem column
    emblem(b, 52, 148, 19, 0);
    emblem(b, 52, 196, 19, 1);
    emblem(b, 52, 244, 19, 2);

    // slogan
    b.save();
    b.shadowColor = RED; b.shadowBlur = 14;
    b.fillStyle = RED; b.textAlign = 'left'; b.textBaseline = 'alphabetic';
    const sf = '82px "League Gothic", Impact, sans-serif';
    P.slogan.forEach((ln, i) => {
      const s = fitText(b, ln, W - 120, sf);
      b.save(); b.translate(88, 182 + i * 76); b.scale(Math.min(1.35, s * 1.35), 1);
      b.font = sf; b.fillText(ln, 0, 0); b.restore();
    });
    b.restore();

    // sub line
    b.fillStyle = RED; b.textAlign = 'center';
    const uf = '30px "League Gothic", Impact, sans-serif';
    const us = fitText(b, P.sub, W - 60, uf);
    b.save(); b.translate(W / 2, 298); b.scale(Math.min(1.2, us * 1.2), 1); b.font = uf; b.fillText(P.sub, 0, 0); b.restore();

    // three columns of small copy
    b.font = '11px "Kode Mono", monospace';
    P.cols.forEach((col, ci) => {
      const x = 100 + ci * 156;
      col.forEach((t, li) => b.fillText(t, x, 320 + li * 12));
    });
  }
  paintBase();
  if (document.fonts && document.fonts.load) {
    Promise.all([
      document.fonts.load('80px "League Gothic"'),
      document.fonts.load('11px "Kode Mono"'),
    ]).then(() => { if (isAlive()) paintBase(); }, () => {});
  }

  let glitchUntil = 0, nextGlitch = 2;
  const R = rng(7);
  function draw(t) {
    g.globalAlpha = 1;
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    // subtle flicker
    const fl = 0.88 + 0.12 * Math.sin(t * 31) * Math.sin(t * 7.3) + (R() < 0.04 ? -0.25 : 0);
    g.globalAlpha = Math.max(0.55, Math.min(1, fl));
    g.drawImage(base, 0, 0);
    g.globalAlpha = 1;
    // blinking cursor after slogan
    if (Math.floor(t * 2) % 2 === 0) { g.fillStyle = RED; g.fillRect(W - 46, 234, 16, 18); }
    // glitch slices
    if (t > nextGlitch) { glitchUntil = t + 0.18 + R() * 0.25; nextGlitch = t + 2.5 + R() * 3.5; }
    if (t < glitchUntil) {
      for (let i = 0; i < 6; i++) {
        const y = Math.floor(R() * H), h = 4 + Math.floor(R() * 22), dx = (R() - 0.5) * 50;
        g.drawImage(base, 0, y, W, h, dx, y, W, h);
      }
    }
    // rolling bright band
    const by = ((t * 70) % (H + 120)) - 60;
    const band = g.createLinearGradient(0, by - 50, 0, by + 50);
    band.addColorStop(0, 'rgba(255,40,40,0)'); band.addColorStop(0.5, 'rgba(255,40,40,0.09)'); band.addColorStop(1, 'rgba(255,40,40,0)');
    g.fillStyle = band; g.fillRect(0, by - 50, W, 100);
    g.drawImage(lines, 0, 0);
  }
  return { canvas, draw, fps: 15 };
}

function portraitPainter() {
  const W = 512, H = 384, LW = 160, LH = 120;
  const canvas = mkCanvas(W, H), g = canvas.getContext('2d');
  const low = mkCanvas(LW, LH), l = low.getContext('2d', { willReadFrequently: true });
  const lines = scanlineOverlay(W, H, 0.38);
  const R = rng(42);
  const strands = Array.from({ length: 34 }, () => ({
    ox: (R() - 0.5) * 70, len: 40 + R() * 60, w: 1.5 + R() * 3.5, bend: (R() - 0.5) * 40, ph: R() * 6.28,
  }));
  function draw(t) {
    const bg = l.createLinearGradient(0, 0, LW, LH);
    bg.addColorStop(0, '#0c0712'); bg.addColorStop(0.6, '#140818'); bg.addColorStop(1, '#060308');
    l.fillStyle = bg; l.fillRect(0, 0, LW, LH);
    const cx = 84 + Math.sin(t * 0.37) * 7, cy = 64 + Math.sin(t * 0.29 + 1) * 4;
    const tilt = Math.sin(t * 0.21) * 0.12;
    // face glow
    l.save(); l.translate(cx, cy); l.rotate(tilt);
    const fg = l.createRadialGradient(6, 6, 2, 0, 4, 40);
    fg.addColorStop(0, 'rgba(255,110,230,0.95)');
    fg.addColorStop(0.35, 'rgba(230,40,190,0.75)');
    fg.addColorStop(0.75, 'rgba(90,10,90,0.35)');
    fg.addColorStop(1, 'rgba(0,0,0,0)');
    l.fillStyle = fg;
    l.beginPath(); l.ellipse(0, 4, 26, 34, 0, 0, Math.PI * 2); l.fill();
    // eye + mouth shadows
    l.fillStyle = 'rgba(10,0,12,0.85)';
    l.beginPath(); l.ellipse(-8, -2, 6, 3, -0.15, 0, Math.PI * 2); l.fill();
    l.beginPath(); l.ellipse(12, -1, 5, 2.6, 0.1, 0, Math.PI * 2); l.fill();
    l.fillStyle = 'rgba(255,200,250,0.9)'; l.fillRect(-7, -3, 1.5, 1.5);
    l.fillStyle = 'rgba(40,0,30,0.7)';
    l.beginPath(); l.ellipse(2, 20, 7, 2, 0, 0, Math.PI * 2); l.fill();
    // hair strands falling across the face
    l.lineCap = 'round';
    for (const s of strands) {
      const sw = Math.sin(t * 0.6 + s.ph) * 4;
      l.strokeStyle = 'rgba(4,1,6,0.85)'; l.lineWidth = s.w;
      l.beginPath();
      l.moveTo(s.ox * 0.5, -44);
      l.quadraticCurveTo(s.ox + s.bend + sw, -10, s.ox * 1.1 + sw, -44 + s.len);
      l.stroke();
    }
    l.restore();
    // sensor noise + tracking tear
    const img = l.getImageData(0, 0, LW, LH), d = img.data;
    const tearY = (t * 23) % LH, tear = Math.sin(t * 1.7) > 0.93 ? 6 : 0;
    for (let y = 0; y < LH; y++) {
      const shift = Math.abs(y - tearY) < 3 ? tear : 0;
      for (let x = 0; x < LW; x++) {
        const i = (y * LW + x) * 4;
        const n = (R() - 0.5) * 34;
        if (shift) {
          const sx = Math.min(LW - 1, x + shift), j = (y * LW + sx) * 4;
          d[i] = d[j]; d[i + 1] = d[j + 1]; d[i + 2] = d[j + 2];
        }
        d[i] += n; d[i + 1] += n * 0.6; d[i + 2] += n;
      }
    }
    l.putImageData(img, 0, 0);
    g.imageSmoothingEnabled = true;
    g.drawImage(low, 0, 0, W, H);
    // slight RGB ghost to the right
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.18;
    g.drawImage(low, 3, 0, W, H);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.drawImage(lines, 0, 0);
  }
  return { canvas, draw, fps: 12 };
}

function terminalPainter() {
  const W = 512, H = 384;
  const canvas = mkCanvas(W, H), g = canvas.getContext('2d');
  const lines = scanlineOverlay(W, H, 0.3);
  const L = CONTENT.terminal;
  function draw(t) {
    g.fillStyle = '#030000'; g.fillRect(0, 0, W, H);
    g.fillStyle = RED; g.fillRect(0, 0, W, 30);
    g.fillStyle = '#000'; g.font = 'bold 16px "Kode Mono", monospace'; g.textBaseline = 'middle';
    g.fillText(`${BRAND.name}//SYS`, 14, 16);
    g.textAlign = 'right'; g.fillText(new Date().toTimeString().slice(0, 8), W - 14, 16); g.textAlign = 'left';
    g.font = '15px "Kode Mono", monospace'; g.fillStyle = RED;
    const step = 24, scroll = (t * 14) % step, first = Math.floor(t * 14 / step);
    for (let i = 0; i < 15; i++) {
      const y = 50 + i * step - scroll;
      if (y < 40 || y > H - 10) continue;
      g.globalAlpha = 0.45 + 0.55 * (i / 15);
      g.fillText(L[(first + i) % L.length], 16, y);
    }
    g.globalAlpha = 1;
    if (Math.floor(t * 2.5) % 2) g.fillRect(16, H - 28, 10, 16);
    g.drawImage(lines, 0, 0);
  }
  return { canvas, draw, fps: 10 };
}

function signalPainter() {
  const W = 512, H = 384;
  const canvas = mkCanvas(W, H), g = canvas.getContext('2d');
  const lines = scanlineOverlay(W, H, 0.3);
  function draw(t) {
    g.fillStyle = '#020000'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,26,26,0.18)'; g.lineWidth = 1;
    for (let x = 0; x <= W; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y <= H; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    // waves
    g.strokeStyle = RED; g.lineWidth = 2.5; g.shadowColor = RED; g.shadowBlur = 8;
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      for (let x = 0; x <= 300; x += 4) {
        const y = 120 + k * 80 + Math.sin(x * 0.04 * (k + 1) + t * (2 + k)) * (18 - k * 4) * Math.sin(t * 0.7 + k);
        x ? g.lineTo(x + 16, y) : g.moveTo(16, y);
      }
      g.stroke();
    }
    // radar sweep
    const cx = 410, cy = 200, r = 78;
    g.lineWidth = 1.5;
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(cx, cy, r * 0.55, 0, Math.PI * 2); g.stroke();
    const a = t * 1.6;
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke();
    g.shadowBlur = 0;
    g.fillStyle = 'rgba(255,26,26,0.25)';
    g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a - 0.6, a); g.closePath(); g.fill();
    g.fillStyle = RED; g.font = '15px "Kode Mono", monospace'; g.textBaseline = 'top';
    CONTENT.signal.forEach((s, i) => g.fillText(s, 16, 18 + i * 20));
    g.drawImage(lines, 0, 0);
  }
  return { canvas, draw, fps: 12 };
}

/* ------------------------------------------------------------------ */

function buildDom(root) {
  root.textContent = '';
  const h1 = document.createElement('h1');
  h1.className = 'hero-h1';
  h1.textContent = CONTENT.h1;
  const scene = document.createElement('div');
  scene.id = 'scene3d';
  const btn = document.createElement('button');
  btn.id = 'thermalBtn'; btn.type = 'button';
  btn.textContent = CONTENT.thermal;
  btn.setAttribute('aria-pressed', 'false');
  const hint = document.createElement('div');
  hint.id = 'thermalHint';
  hint.textContent = CONTENT.hint;
  root.append(h1, scene, btn, hint);
  return { scene, btn, hint };
}

function fallback(scene, root, isAlive) {
  scene.classList.add('is-fallback');
  const p = posterPainter(isAlive);
  p.canvas.className = 'hero-fallback';
  scene.appendChild(p.canvas);
  p.draw(0);
  let loop = null;
  if (!prefersReducedMotion()) {
    let acc = 0;
    loop = visibleLoop(root, (t, dt) => { acc += dt; if (acc > 1 / p.fps) { acc = 0; p.draw(t); } });
  }
  return () => {
    if (loop) loop.stop();
    p.canvas.width = p.canvas.height = 0;
    p.canvas.remove();
  };
}

export async function init(root) {
  if (!root) return () => {};
  let disposed = false;
  const isAlive = () => !disposed;
  const cleanups = [];
  const runCleanups = () => {
    for (const fn of cleanups.splice(0).reverse()) {
      try { fn(); } catch (e) { console.warn('[hero] cleanup failed', e); }
    }
  };
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    runCleanups();
    root.textContent = '';
  };

  const { scene: container, btn } = buildDom(root);

  let THREE, OrbitControls, EffectComposer, RenderPass, UnrealBloomPass, ShaderPass, AfterimagePass;
  try {
    THREE = await import('three');
    [{ OrbitControls }, { EffectComposer }, { RenderPass }, { UnrealBloomPass }, { ShaderPass }, { AfterimagePass }] = await Promise.all([
      import('three/addons/controls/OrbitControls.js'),
      import('three/addons/postprocessing/EffectComposer.js'),
      import('three/addons/postprocessing/RenderPass.js'),
      import('three/addons/postprocessing/UnrealBloomPass.js'),
      import('three/addons/postprocessing/ShaderPass.js'),
      import('three/addons/postprocessing/AfterimagePass.js'),
    ]);
  } catch (e) {
    if (disposed) return dispose;
    console.warn('[hero] three.js unavailable, using fallback', e);
    cleanups.push(fallback(container, root, isAlive));
    cleanups.push(wireThermalOnly(btn));
    return dispose;
  }
  // unmounted while the imports were loading: build nothing
  if (disposed) return dispose;

  try {
    buildScene({ THREE, OrbitControls, EffectComposer, RenderPass, UnrealBloomPass, ShaderPass, AfterimagePass }, root, container, btn, cleanups);
  } catch (e) {
    console.warn('[hero] WebGL scene failed, using fallback', e);
    runCleanups();           // tear down whatever buildScene got to before failing
    container.textContent = '';
    cleanups.push(fallback(container, root, isAlive));
    cleanups.push(wireThermalOnly(btn));
  }
  return dispose;
}

function wireThermalOnly(btn) {
  const onClick = () => {
    const on = !btn.classList.contains('on');
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', String(on));
  };
  btn.addEventListener('click', onClick);
  return () => btn.removeEventListener('click', onClick);
}

function buildScene(L, root, container, btn, cleanups) {
  const { THREE } = L;
  const track = fn => { cleanups.push(fn); return fn; };
  let gone = false;
  track(() => { gone = true; });
  const W = () => container.clientWidth || 1024;
  const H = () => container.clientHeight || 629;
  const reduced = prefersReducedMotion();

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false });
  renderer.setClearColor(0x000000, 1);
  const PR = () => pixelRatio(1);
  renderer.setPixelRatio(PR());
  renderer.setSize(W(), H(), false);
  container.appendChild(renderer.domElement);
  track(() => {
    renderer.setAnimationLoop(null);
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  });

  const scene = new THREE.Scene();
  // GPU resources owned by the scene graph (geometries, materials, textures)
  track(() => {
    const geos = new Set(), mats = new Set();
    scene.traverse(o => {
      if (o.geometry) geos.add(o.geometry);
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => mats.add(m));
    });
    geos.forEach(g => g.dispose());
    mats.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
    scene.clear();
  });
  // no fog: the reference floor lines run all the way to the frame edges

  const camera = new THREE.PerspectiveCamera(28.5, W() / H(), 0.1, 100);
  camera.position.set(-2.2, 1.9, -1.8);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();

  /* lights */
  scene.add(new THREE.AmbientLight(0x404060, 0.3));
  const spot = new THREE.SpotLight(0xffffff, 40);
  spot.position.set(0, 3, 0.5);
  spot.angle = Math.PI / 5; spot.penumbra = 0.3; spot.decay = 2; spot.distance = 15;
  scene.add(spot, spot.target);
  const rim = new THREE.DirectionalLight(0xff4d4d, 1.2); rim.position.set(-2, 2, -2); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xff1a1a, 0.8); fill.position.set(2, 1, 2); scene.add(fill);

  /* floor: pentagram + pulsing neon ring */
  const FR = 5, FY = -0.95;
  const pv = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    pv.push(new THREE.Vector3(Math.cos(a) * FR, FY, Math.sin(a) * FR));
  }
  scene.add(new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([0, 2, 4, 1, 3, 0].map(i => pv[i])),
    new THREE.LineBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.35 })
  ));
  const ringPts = [];
  for (let i = 0; i <= 128; i++) {
    const a = (i / 128) * Math.PI * 2;
    ringPts.push(new THREE.Vector3(Math.cos(a) * FR, FY + 0.01, Math.sin(a) * FR));
  }
  const ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPts),
    new THREE.LineBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.4 }));
  scene.add(ring);

  /* rig: everything that hangs; nudged ~68 design px screen-right */
  const rig = new THREE.Group();
  scene.add(rig);
  {
    const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    camRight.y = 0; camRight.normalize();
    const visW = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.length() * camera.aspect;
    rig.position.add(camRight.multiplyScalar(visW * 68 / 1024));
  }
  const model = new THREE.Group();
  rig.add(model);

  /* screens (same placement/orientation as the reference rig) */
  const painters = [];
  track(() => {
    for (const s of painters) { s.p.canvas.width = s.p.canvas.height = 0; }
    painters.length = 0;
  });
  function screenTexture(key, painterFn, flip) {
    let tex;
    const src = MEDIA[key] && MEDIA[key].src;
    if (src && /\.(mp4|webm|mov|m4v)(\?|$)/i.test(src)) {
      const v = document.createElement('video');
      v.src = src; v.loop = true; v.muted = true; v.playsInline = true; v.autoplay = true; v.crossOrigin = 'anonymous';
      v.setAttribute('playsinline', '');
      tex = new THREE.VideoTexture(v);
      const stop = onVisible(container, on => { if (on) v.play().catch(() => {}); else v.pause(); });
      track(() => { stop(); v.pause(); v.removeAttribute('src'); v.load(); });
    } else if (src) {
      tex = new THREE.TextureLoader().load(src);
    } else {
      const p = painterFn(() => !gone);
      p.draw(0);
      tex = new THREE.CanvasTexture(p.canvas);
      painters.push({ p, tex, acc: 1 });
    }
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    if (flip) { tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = -1; tex.offset.x = 1; }
    return tex;
  }

  const SCREENS = [
    { key: 'terminal', fn: terminalPainter, s: [0.69, 0.644], p: [-0.033, 0.144, 0.636], r: [0.318, 0.02, -0.02] },
    { key: 'signal',   fn: signalPainter,   s: [0.86, 0.64],  p: [0.905, 0.14, -0.144], r: [-1.26, 1.775, 1.26] },
    { key: 'poster',   fn: posterPainter,   s: [0.87, 0.65],  p: [-0.795, 0.188, -0.183], r: [-1.19, -1.86, -1.21] },
    { key: 'portrait', fn: portraitPainter, s: [0.689, 0.644], p: [0.117, 0.144, -0.83], r: [-0.24, 0, 0], flip: true },
  ];
  const CENTER = new THREE.Vector3(0.05, 0.15, -0.13);
  const HUB = new THREE.Vector3(0.05, 0.66, -0.13);

  const housingMat = new THREE.MeshStandardMaterial({ color: 0x141418, metalness: 0.55, roughness: 0.45, fog: false });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, metalness: 0.4, roughness: 0.38, fog: false });
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x101012, metalness: 0.35, roughness: 0.32, fog: false });
  const neonMat = new THREE.LineBasicMaterial({ color: 0xff2020, transparent: true, opacity: 0.75, fog: false });
  const frameMat = new THREE.LineBasicMaterial({ color: 0x5a5a5e, transparent: true, opacity: 0.55, fog: false });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a, toneMapped: false, fog: false });

  const screenMeshes = {};
  const lamps = [];
  for (const S of SCREENS) {
    const tex = screenTexture(S.key, S.fn, S.flip);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, toneMapped: false, fog: false }));
    mesh.scale.set(S.s[0], S.s[1], 1);
    mesh.position.set(...S.p);
    mesh.rotation.set(...S.r);
    model.add(mesh);
    screenMeshes[S.key] = mesh;

    // outward = plane normal pointing away from the rig centre
    const q = mesh.quaternion.clone();
    const n = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    const outward = n.clone();
    if (outward.dot(mesh.position.clone().sub(CENTER)) < 0) outward.negate();
    const depth = 0.28, bw = S.s[0] + 0.07, bh = S.s[1] + 0.07;
    const housing = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, depth), housingMat);
    housing.quaternion.copy(q);
    housing.position.copy(mesh.position).addScaledVector(outward, -(depth / 2 + 0.006));
    model.add(housing);

    // rear tapered back (CRT-ish casing)
    const back = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.7, bh * 0.68, 0.16), darkMat);
    back.quaternion.copy(q);
    back.position.copy(mesh.position).addScaledVector(outward, -(depth + 0.08));
    model.add(back);

    // red neon bezel around the glass + grey outline of the casing
    const bezel = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(S.s[0] + 0.035, S.s[1] + 0.035)), neonMat);
    bezel.quaternion.copy(q);
    bezel.position.copy(mesh.position).addScaledVector(outward, 0.004);
    model.add(bezel);
    const outline = new THREE.LineSegments(new THREE.EdgesGeometry(housing.geometry), frameMat);
    outline.quaternion.copy(housing.quaternion);
    outline.position.copy(housing.position);
    outline.scale.setScalar(1.004);
    model.add(outline);

    // hanging arm from the hub to the top of the casing
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    const top = housing.position.clone().addScaledVector(up, bh / 2);
    const armCurve = new THREE.CatmullRomCurve3([
      top, top.clone().lerp(HUB, 0.5).add(new THREE.Vector3(0, 0.1, 0)), HUB.clone(),
    ]);
    model.add(new THREE.Mesh(new THREE.TubeGeometry(armCurve, 12, 0.012, 6, false), darkMat));
    // little top rail
    const rail = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.9, 0.02, 0.04), darkMat);
    rail.quaternion.copy(q);
    rail.position.copy(top).addScaledVector(up, 0.03);
    model.add(rail);

    // indicator lamp on the top-left corner of the casing
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), lampMat);
    lamp.position.copy(mesh.position).addScaledVector(up, S.s[1] / 2 + 0.015)
      .addScaledVector(right, -S.s[0] * 0.38 * Math.sign(n.dot(outward)))
      .addScaledVector(outward, 0.01);
    model.add(lamp);
    lamps.push(lamp);
  }

  // hub + red light block on top
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.12, 12), darkMat);
  hub.position.copy(HUB);
  model.add(hub);
  const lightBlock = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.035, 0.16),
    new THREE.MeshBasicMaterial({ color: 0xff1f1f, toneMapped: false, fog: false }));
  lightBlock.position.copy(HUB).add(new THREE.Vector3(0, 0.2, 0));
  model.add(lightBlock);
  const lbFrame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.36, 0.06, 0.22)), neonMat);
  lbFrame.position.copy(lightBlock.position);
  model.add(lbFrame);
  const holder = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.2, 0.02), darkMat);
  holder.position.copy(HUB).add(new THREE.Vector3(0, 0.1, 0));
  model.add(holder);

  // cables: bundle going up out of frame + loops sagging under the rig
  const R = rng(1234);
  const tube = (pts, r) => model.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, r, 6, false), cableMat));
  for (let i = 0; i < 6; i++) {
    const ox = (R() - 0.5) * 0.14, oz = (R() - 0.5) * 0.14;
    tube([
      new THREE.Vector3(HUB.x + ox * 0.3, HUB.y, HUB.z + oz * 0.3),
      new THREE.Vector3(HUB.x + ox, HUB.y + 0.9, HUB.z + oz),
      new THREE.Vector3(HUB.x + ox * 2.2, HUB.y + 2.0, HUB.z + oz * 2.2),
      new THREE.Vector3(HUB.x + ox * 4, HUB.y + 3.4, HUB.z + oz * 4),
    ], 0.008 + R() * 0.006);
  }
  for (let i = 0; i < 10; i++) {
    const a0 = R() * Math.PI * 2, a1 = a0 + (R() - 0.5) * 2.4;
    const r0 = 0.08 + R() * 0.25, r1 = 0.15 + R() * 0.5;
    const sag = -0.35 - R() * 0.5;
    const mid = (a0 + a1) / 2;
    tube([
      new THREE.Vector3(HUB.x + Math.cos(a0) * 0.05, HUB.y - 0.04, HUB.z + Math.sin(a0) * 0.05),
      new THREE.Vector3(CENTER.x + Math.cos(a0) * r0, 0.1, CENTER.z + Math.sin(a0) * r0),
      new THREE.Vector3(CENTER.x + Math.cos(mid) * r1, sag, CENTER.z + Math.sin(mid) * r1),
      new THREE.Vector3(CENTER.x + Math.cos(a1) * r0 * 1.3, sag * 0.4, CENTER.z + Math.sin(a1) * r0 * 1.3),
      new THREE.Vector3(CENTER.x + Math.cos(a1) * 0.12, 0.35, CENTER.z + Math.sin(a1) * 0.12),
    ], 0.006 + R() * 0.008);
  }

  /* controls */
  const controls = new L.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.4;
  controls.autoRotate = false;
  controls.minPolarAngle = 1.35;
  controls.maxPolarAngle = 1.65;
  controls.enableZoom = false;
  controls.enablePan = false;
  let userHold = false;
  const onStart = () => { userHold = true; };
  const onEnd = () => { userHold = false; };
  controls.addEventListener('start', onStart);
  controls.addEventListener('end', onEnd);
  renderer.domElement.style.touchAction = 'pan-y';
  track(() => {
    controls.removeEventListener('start', onStart);
    controls.removeEventListener('end', onEnd);
    controls.dispose();
  });

  /* post-processing */
  const composer = new L.EffectComposer(renderer);
  track(() => {
    for (const pass of composer.passes) { try { pass.dispose(); } catch (e) { /* noop */ } }
    composer.dispose();
  });
  composer.setPixelRatio(PR());
  composer.setSize(W(), H());
  composer.addPass(new L.RenderPass(scene, camera));
  const bloom = new L.UnrealBloomPass(new THREE.Vector2(W(), H()), 0.8, 0.6, 0.2);
  composer.addPass(bloom);

  // film grain (same response as three's FilmShader at intensity .55) + faint chromatic
  // aberration toward the edges + thermal-cam false colour ramp
  const finalPass = new L.ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uTime: { value: 0 },
      uThermal: { value: 0 },
      uGrain: { value: 0.55 },
      uCA: { value: 0.0016 },
    },
    vertexShader: `varying vec2 vUv;
      void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uThermal, uGrain, uCA; varying vec2 vUv;
      highp float rand(vec2 co){ highp float d = dot(co, vec2(12.9898, 78.233)); return fract(sin(mod(d, 3.14)) * 43758.5453); }
      void main(){
        vec2 cc = vUv - 0.5;
        vec2 off = cc * uCA * 2.0;
        vec3 base = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
        float n = rand(fract(vUv + uTime));
        vec3 c = mix(base, base + base * clamp(0.1 + n, 0.0, 1.0), uGrain);
        float l = clamp(dot(c, vec3(0.299, 0.587, 0.114)) * 1.9, 0.0, 1.0);
        vec3 g = vec3(0.0);
        g = mix(g, vec3(0.03, 0.00, 0.38), smoothstep(0.02, 0.14, l));
        g = mix(g, vec3(0.48, 0.00, 0.80), smoothstep(0.14, 0.30, l));
        g = mix(g, vec3(1.00, 0.05, 0.00), smoothstep(0.30, 0.50, l));
        g = mix(g, vec3(1.00, 0.55, 0.00), smoothstep(0.50, 0.70, l));
        g = mix(g, vec3(1.00, 0.95, 0.10), smoothstep(0.70, 0.86, l));
        g = mix(g, vec3(1.00, 1.00, 1.00), smoothstep(0.86, 0.98, l));
        g *= 1.0 + 0.30 * uThermal;
        gl_FragColor = vec4(mix(c, min(g, vec3(1.0)), uThermal), 1.0);
      }`,
  });
  composer.addPass(finalPass);
  const afterPass = new L.AfterimagePass(0.93);
  afterPass.enabled = false;
  composer.addPass(afterPass);

  /* thermal toggle (exit snaps straight back, entry eases in) */
  let thermalOn = false;
  const onThermal = () => {
    thermalOn = !thermalOn;
    btn.classList.toggle('on', thermalOn);
    btn.setAttribute('aria-pressed', String(thermalOn));
    if (!thermalOn) { finalPass.uniforms.uThermal.value = 0; afterPass.enabled = false; }
  };
  btn.addEventListener('click', onThermal);
  track(() => btn.removeEventListener('click', onThermal));
  // prewarm the afterimage shader so the first toggle doesn't hitch
  try { afterPass.enabled = true; composer.render(); afterPass.enabled = false; } catch (e) { afterPass.enabled = false; }

  /* resize: canvas is sized in design px; page zoom does the rest */
  function resize() {
    const w = W(), h = H();
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.setPixelRatio(PR());
    renderer.setSize(w, h, false);
    composer.setPixelRatio(PR());
    composer.setSize(w, h);
  }
  document.addEventListener('orphyne:rescale', resize);
  track(() => document.removeEventListener('orphyne:rescale', resize));

  /* mouse → rig tilt */
  let msX = 0, msXs = 0;
  const onPointerMove = e => {
    const r = container.getBoundingClientRect();
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
      msX = ((e.clientX - r.left) / r.width - 0.5) * 2;
    } else msX = 0;
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  track(() => window.removeEventListener('pointermove', onPointerMove));

  /* intro: start square on the poster screen, pull back to the rest view */
  const UP = new THREE.Vector3(0, 1, 0);
  const SPIN_RATE = Math.PI * 2 * 0.6 / 60;
  const INTRO_DUR = 4000;
  const toPos = new THREE.Vector3(-2.62, 0.762, -2.145);
  const toLook = new THREE.Vector3(0, 0, 0);
  const fromPos = new THREE.Vector3(), fromLook = new THREE.Vector3(), lookNow = new THREE.Vector3();
  const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  let introState = 'wait', introStart = -1, introSpin = 0;

  function setupIntro() {
    rig.updateMatrixWorld(true);
    const m = screenMeshes.poster;
    const wp = m.getWorldPosition(new THREE.Vector3());
    const wq = m.getWorldQuaternion(new THREE.Quaternion());
    const nrm = new THREE.Vector3(0, 0, 1).applyQuaternion(wq);
    if (nrm.dot(wp.clone().sub(rig.position)) < 0) nrm.negate();
    const dist = (0.65 / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.1;
    fromLook.copy(wp);
    fromPos.copy(wp).addScaledVector(nrm, dist);
    camera.position.copy(fromPos);
    camera.lookAt(fromLook);
    controls.enabled = false;
  }
  function endIntro() {
    introState = 'done';
    controls.enabled = true;
    controls.target.copy(toLook);
    controls.update();
    window.dispatchEvent(new Event('orphyne:introdone'));
  }
  if (reduced) {
    camera.position.copy(toPos); camera.lookAt(toLook); endIntro();
  } else {
    setupIntro();
    const go = () => { if (introState === 'wait') { introState = 'run'; introStart = -1; } };
    document.addEventListener('orphyne:ready', go, { once: true });
    const goTimer = setTimeout(go, 1500);
    track(() => {
      document.removeEventListener('orphyne:ready', go);
      clearTimeout(goTimer);
    });
  }

  /* render loop (paused off-screen by visibleLoop) */
  const loop = visibleLoop(root, (t, dt) => {
    if (gone || document.hidden) return;
    const now = performance.now();
    if (introState === 'run') {
      if (introStart < 0) introStart = now;
      const k = Math.min(Math.max((now - introStart) / INTRO_DUR, 0), 1);
      const e = ease(k);
      camera.position.lerpVectors(fromPos, toPos, e);
      introSpin += SPIN_RATE * dt * Math.pow(Math.max((k - 0.45) / 0.55, 0), 2);
      camera.position.sub(toLook).applyAxisAngle(UP, -introSpin).add(toLook);
      camera.lookAt(lookNow.lerpVectors(fromLook, toLook, e));
      if (k >= 1) endIntro();
    } else if (introState === 'done') {
      if (!userHold && !reduced) camera.position.sub(controls.target).applyAxisAngle(UP, -SPIN_RATE * dt).add(controls.target);
      controls.update();
    }

    // neon pulse + lamps
    const pulse = 0.5 + Math.sin(now * 0.002) * 0.3;
    ring.material.opacity = 0.2 + pulse * 0.25;
    for (let i = 0; i < lamps.length; i++) lamps[i].visible = Math.sin(t * 2.2 + i * 1.7) > -0.6;

    // scroll + mouse parallax on the rig (floor stays)
    const sc = (window.scrollY || 0) / (getScale() || 1);
    msXs += (msX - msXs) * 0.046;
    rig.rotation.x += ((sc * 0.0005 + msXs * 0.045) - rig.rotation.x) * 0.07;
    rig.position.y += (sc * 0.0028 - rig.position.y) * 0.07;
    rig.rotation.y += (sc * 0.0004 - rig.rotation.y) * 0.07;

    // screen "videos"
    for (const s of painters) {
      s.acc += dt;
      if (s.acc >= 1 / s.p.fps) { s.acc = 0; s.p.draw(t); s.tex.needsUpdate = true; }
    }

    // thermal
    const u = finalPass.uniforms;
    u.uThermal.value += ((thermalOn ? 1 : 0) - u.uThermal.value) * 0.08;
    u.uTime.value = (now * 0.001) % 100;
    const thA = u.uThermal.value;
    afterPass.enabled = thA > 0.03;
    afterPass.uniforms.damp.value = 0.93 * thA;

    composer.render(dt);
  });
  track(() => loop.stop());
}
