/* SPECIALIZING — giant service lines + wireframe globe + glitch info box.
   Root: #sec-specializing (page top 623, height 922). Everything is laid out in
   design px relative to the root. */
import { BRAND, getScale, pixelRatio, onVisible, visibleLoop, prefersReducedMotion } from '../lib.js';

/* Optional external media. Empty src = built-in default / procedural. */
export const MEDIA = {
  /* TopoJSON world atlas (countries object). Empty = public-domain world-atlas@2 from jsDelivr. */
  worldAtlas: { src: '' },
};
const WORLD_ATLAS_DEFAULT = 'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json';

export const CONTENT = {
  intro: { brand: BRAND.name, rest: 'FASHION AGENCY', spec: 'SPECIALIZING IN' },
  lines: [
    { label: '+CREATIVE DIRECTION', info: 'One vision from mood board to final frame — casting, sets, styling and the story that ties a collection together.' },
    { label: '+FASHION FILM', info: 'Campaign films and runway cuts that move like the clothes do — shot, cut and graded to stop the scroll.' },
    { label: 'CAMPAIGNS', info: 'キャンペーン — Loud, sharp, unforgettable; your label sticks or we keep going.' },
    { label: 'EDITORIAL', info: 'エディトリアル — Lookbooks and editorials with attitude that turn a glance into a yes.' },
    { label: 'FASHION E-COMMERCE', info: 'Stores that sell the look — fast product pages, drop-day launches and checkout that keeps up with the hype.' },
  ],
  close: '[X]',
  globeCursor: 'ROTATE 3D/CLICK',
  globeLabel: 'Interactive wireframe globe. Drag to rotate, click to launch a signal.',
};

/* ---- tunables (from the reference) ---- */
const LINE_H = 97;
const TYPE_MS = 34;          // typewriter per char
const SCRAMBLE_MS = 700;     // hover scramble duration
const SCRAMBLE_TICK = 45;
const GBOX_TYPE_MS = 16;
const GBOX_HOLD_MS = 5000;
const STATIC_TARGET_W = 1000; // visual width of the intro line in design px
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

const CURSOR_ROTATE = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='128' height='34'><path d='M15 2v26M2 15h26' stroke='white' stroke-width='2.2'/><text x='34' y='9' fill='%23999999' font-family='monospace' font-size='9' letter-spacing='0.5'>${CONTENT.globeCursor}</text></svg>") 15 15, crosshair`;
const CURSOR_INFO = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='34' height='26'><path d='M8.5 2.5c-1 0-1.8.8-1.8 1.8v8.6l-1.5-1.5c-.7-.7-1.8-.7-2.5 0s-.7 1.7-.1 2.4l4.4 5.8c.8 1 2 1.6 3.3 1.6h3.4c2.3 0 4.2-1.9 4.2-4.2v-6c0-.9-.7-1.6-1.6-1.6-.3 0-.6.1-.9.2-.3-.7-1-1.1-1.7-1.1-.4 0-.8.1-1.1.3-.3-.6-.9-1-1.6-1-.3 0-.6.1-.8.2V4.3c0-1-.8-1.8-1.7-1.8z' fill='white' stroke='black' stroke-width='1.2'/><circle cx='27' cy='8' r='6' fill='black' stroke='white' stroke-width='1.2'/><circle cx='27' cy='5.3' r='1' fill='white'/><rect x='26.2' y='7.1' width='1.6' height='4.6' fill='white'/></svg>") 9 3, pointer`;

const isMobile = () => document.body.classList.contains('gb-mobile');

/* Lifecycle bag: every resource init creates registers its teardown here so
   dispose() can undo it all (in reverse order). Safe to call dispose() while
   async work is still pending — check life.disposed after every await. */
function makeLife() {
  const fns = [];
  let disposed = false;
  return {
    get disposed() { return disposed; },
    add(fn) { if (disposed) { try { fn(); } catch (e) { /* ignore */ } } else fns.push(fn); },
    on(target, type, fn, opts) {
      if (!target || !target.addEventListener) return;
      target.addEventListener(type, fn, opts);
      this.add(() => target.removeEventListener(type, fn, opts));
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      fns.splice(0).reverse().forEach(fn => {
        try { fn(); } catch (err) { console.error('[specializing] dispose step failed', err); }
      });
    },
  };
}

export async function init(root) {
  if (!root) return () => {};
  root.innerHTML = '';
  const life = makeLife();
  life.add(() => { root.innerHTML = ''; });
  const reduced = prefersReducedMotion();

  /* ---------- SVG threshold filters (own ids) ---------- */
  const svgNS = 'http://www.w3.org/2000/svg';
  const defs = document.createElementNS(svgNS, 'svg');
  defs.setAttribute('class', 'spz-defs');
  defs.setAttribute('aria-hidden', 'true');
  defs.setAttribute('width', '0');
  defs.setAttribute('height', '0');
  defs.innerHTML = `
    <filter id="spz-thr" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
      <feGaussianBlur stdDeviation="0.55" result="s"/>
      <feColorMatrix in="s" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 8 -3.2"/>
    </filter>
    <filter id="spz-thr-hov" x="-18%" y="-18%" width="136%" height="136%" color-interpolation-filters="sRGB">
      <feGaussianBlur stdDeviation="0.65" result="s"/>
      <feColorMatrix in="s" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 8 -3.4"/>
    </filter>`;
  root.appendChild(defs);

  /* ---------- giant block ---------- */
  const giant = document.createElement('div');
  giant.className = 'spz-giant';
  const pStatic = document.createElement('p');
  pStatic.className = 'spz-static';
  const stTxt = document.createElement('span');
  stTxt.className = 'spz-st';
  stTxt.textContent = `${CONTENT.intro.brand} ${CONTENT.intro.rest} ${CONTENT.intro.spec}`;
  pStatic.appendChild(stTxt);
  giant.appendChild(pStatic);

  const lines = CONTENT.lines.map((item, i) => {
    const p = document.createElement('p');
    p.className = 'spz-line';
    p.dataset.idx = String(i);
    p.setAttribute('role', 'button');
    p.setAttribute('tabindex', '0');
    p.setAttribute('aria-label', `${item.label} — more info`);
    const sel = document.createElement('span');
    sel.className = 'seltxt';
    const tx = document.createElement('span');
    tx.className = 'spz-tx';
    tx.textContent = item.label;
    sel.appendChild(tx);
    p.appendChild(sel);
    giant.appendChild(p);
    return { p, sel, tx, item };
  });
  root.appendChild(giant);

  /* ---------- globe zone ---------- */
  const zone = document.createElement('div');
  zone.className = 'spz-globe';
  zone.setAttribute('role', 'img');
  zone.setAttribute('aria-label', CONTENT.globeLabel);
  zone.style.cursor = CURSOR_ROTATE;
  root.appendChild(zone);

  /* ---------- glitch info box (fixed, owned by this module, lives on <body>) ---------- */
  const box = createGBox(life);

  /* ---------- fit the display face to the reference widths ---------- */
  function fit() {
    try {
      const cs = getComputedStyle(pStatic);
      // natural (untransformed) width of the intro line
      const w = stTxt.scrollWidth || stTxt.offsetWidth;
      if (!w) return;
      const k = Math.max(0.6, Math.min(1.45, STATIC_TARGET_W / w));
      giant.style.setProperty('--k', k.toFixed(4));
      // vertical metrics: centre the hover band + squares on the cap height
      const c = document.createElement('canvas').getContext('2d');
      c.font = `${cs.fontSize} ${cs.fontFamily}`;
      const m = c.measureText('H');
      const fs = parseFloat(cs.fontSize) || 124;
      const fA = m.fontBoundingBoxAscent ?? fs * 0.8;
      const fD = m.fontBoundingBoxDescent ?? fs * 0.2;
      const capH = m.actualBoundingBoxAscent || fs * 0.7;
      const baseline = (LINE_H - (fA + fD)) / 2 + fA;
      const capMid = baseline - capH / 2;
      const bandY = Math.max(-18, Math.min(18, capMid - LINE_H / 2 + 3));
      giant.style.setProperty('--band-y', bandY.toFixed(1) + 'px');
      giant.style.setProperty('--sq-va', Math.max(4, capH / 2 - 16).toFixed(1) + 'px');
    } catch (e) { /* keep CSS defaults */ }
  }
  fit();
  if (document.fonts) {
    document.fonts.ready.then(() => { if (!life.disposed) fit(); }).catch(() => {});
    life.on(document.fonts, 'loadingdone', fit);
  }
  life.on(document, 'orphyne:rescale', () => { fit(); reqPick(); });

  /* ---------- typewriter on first scroll into view ---------- */
  const typeState = { done: reduced };
  if (!reduced) {
    lines.forEach(l => { l.tx.textContent = ' '; l.p.classList.add('twp'); });
    let typeTimer = 0;
    const io = new IntersectionObserver(es => {
      if (typeState.started || !es.some(e => e.isIntersecting)) return;
      typeState.started = true; io.disconnect();
      let k = 0;
      const next = () => {
        if (life.disposed) return;
        if (k >= lines.length) { typeState.done = true; return; }
        const l = lines[k++], full = l.item.label;
        let i = 0;
        (function step() {
          typeTimer = 0;
          if (life.disposed) return;
          i++;
          l.tx.textContent = full.slice(0, i) + (i < full.length ? '█' : '');
          if (i < full.length) typeTimer = setTimeout(step, TYPE_MS);
          else { l.p.classList.remove('twp'); next(); }
        })();
      };
      next();
    }, { threshold: 0, rootMargin: '0px 0px -10% 0px' });
    io.observe(giant);
    life.add(() => { io.disconnect(); clearTimeout(typeTimer); typeTimer = 0; });
  }

  /* ---------- hit test (globe canvas sits on top, so test by row bands) ---------- */
  function hitAt(x, y) {
    const rows = lines.map(l => ({ l, r: l.sel.getBoundingClientRect() }));
    const s = getScale();
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i], prev = rows[i - 1], next = rows[i + 1];
      const top = prev ? (prev.r.bottom + row.r.top) / 2 : row.r.top - 2;
      const bottom = next ? (row.r.bottom + next.r.top) / 2 : row.r.bottom + 2;
      if (x >= row.r.left && x <= row.r.right + 8 * s && y >= top && y <= bottom) return row.l;
    }
    return null;
  }

  /* ---------- scroll highlight (until first hover/click) ---------- */
  let giantOff = false, ticking = false;
  function pickScroll() {
    ticking = false;
    if (giantOff) { lines.forEach(l => l.p.classList.remove('shov')); return; }
    const focus = innerHeight * 0.75;
    let best = null, bestD = Infinity;
    for (const l of lines) {
      const r = l.p.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) continue;
      const d = Math.abs((r.top + r.bottom) / 2 - focus);
      if (d < bestD) { bestD = d; best = l; }
    }
    lines.forEach(l => l.p.classList.toggle('shov', l === best));
  }
  let pickRaf = 0;
  const reqPick = () => {
    if (life.disposed || ticking) return;
    ticking = true;
    pickRaf = requestAnimationFrame(() => { pickRaf = 0; pickScroll(); });
  };
  life.add(() => { cancelAnimationFrame(pickRaf); pickRaf = 0; ticking = false; });
  let nearView = false;
  life.add(onVisible(root, v => { nearView = v; if (v) reqPick(); }, '100px'));
  life.on(window, 'scroll', () => { if (nearView) reqPick(); }, { passive: true });
  life.on(window, 'resize', reqPick, { passive: true });

  /* ---------- hover + scramble ---------- */
  let hovered = null, cursorSet = false;
  const scr = new Map(); // line -> state
  function scrRestore(l) {
    const st = scr.get(l); if (!st) return;
    clearTimeout(st.timer); clearInterval(st.iv);
    st.overlay.remove();
    l.sel.style.color = '';
    scr.delete(l);
  }
  const scrRestoreAll = () => [...scr.keys()].forEach(scrRestore);
  life.add(scrRestoreAll);
  function scramble(l) {
    if (reduced || scr.has(l)) return;
    scrRestoreAll();
    const p = l.p;
    const pr = p.getBoundingClientRect();
    const fx = p.offsetWidth ? pr.width / p.offsetWidth : 1;
    const fy = p.offsetHeight ? pr.height / p.offsetHeight : 1;
    const cells = [];
    const overlay = document.createElement('span');
    overlay.className = 'spz-scr';
    overlay.setAttribute('aria-hidden', 'true');
    const walker = document.createTreeWalker(l.tx, NodeFilter.SHOW_TEXT);
    let node, idx = 0;
    while ((node = walker.nextNode())) {
      const t = node.nodeValue;
      for (let i = 0; i < t.length; i++) {
        const ch = t[i];
        if (ch === ' ' || ch === ' ' || ch === '█') continue;
        const rg = document.createRange(); rg.setStart(node, i); rg.setEnd(node, i + 1);
        const r = rg.getBoundingClientRect();
        if (!r.width) continue;
        const cell = document.createElement('span');
        const h = r.height / fy;
        cell.style.cssText = `left:${(r.left - pr.left) / fx}px;top:${(r.top - pr.top) / fy}px;width:${r.width / fx + 3}px;height:${h}px;line-height:${h}px`;
        cell.textContent = GLYPHS[(Math.random() * GLYPHS.length) | 0];
        overlay.appendChild(cell);
        cells.push({ cell, ch, settle: 120 + idx * 22 + Math.random() * 80, done: false });
        idx++;
      }
    }
    if (!cells.length) return;
    const st = { overlay, timer: 0, iv: 0 };
    scr.set(l, st);
    l.sel.style.color = 'transparent';
    p.appendChild(overlay);
    const t0 = performance.now();
    st.iv = setInterval(() => {
      const t = performance.now() - t0; let all = true;
      for (const c of cells) {
        if (c.done) continue;
        if (t >= c.settle) { c.cell.textContent = c.ch; c.done = true; }
        else { c.cell.textContent = GLYPHS[(Math.random() * GLYPHS.length) | 0]; all = false; }
      }
      if (all) clearInterval(st.iv);
    }, SCRAMBLE_TICK);
    st.timer = setTimeout(() => scrRestore(l), SCRAMBLE_MS + 120);
  }

  function setHover(found) {
    if (found === hovered) return;
    hovered = found;
    lines.forEach(l => l.p.classList.toggle('hov', l === found));
    if (found) {
      giantOff = true;
      lines.forEach(l => l.p.classList.remove('shov'));
      scramble(found);
    } else scrRestoreAll();
    const c = found ? CURSOR_INFO : '';
    zone.style.cursor = found ? CURSOR_INFO : CURSOR_ROTATE;
    if (found || cursorSet) { document.body.style.cursor = c; cursorSet = !!found; }
  }
  life.add(() => {
    if (cursorSet) { document.body.style.cursor = ''; cursorSet = false; }
    hovered = null;
  });

  life.on(window, 'pointermove', e => {
    if (isMobile() || e.pointerType === 'touch') return;
    if (!nearView) { if (hovered) setHover(null); return; }
    const rr = root.getBoundingClientRect();
    if (e.clientY < rr.top || e.clientY > rr.bottom) { if (hovered) setHover(null); return; }
    setHover(hitAt(e.clientX, e.clientY));
  }, { passive: true });
  life.on(document.documentElement, 'mouseleave', () => setHover(null));

  /* ---------- click -> info box ---------- */
  function openFor(l) {
    giantOff = true;
    lines.forEach(x => x.p.classList.remove('shov'));
    box.show(l.item.label, l.item.info);
  }
  life.on(window, 'click', e => {
    if (box.el.contains(e.target)) return;
    const rr = root.getBoundingClientRect();
    const inside = e.clientX >= rr.left && e.clientX <= rr.right && e.clientY >= rr.top && e.clientY <= rr.bottom;
    let hit = hitAt(e.clientX, e.clientY);
    if (!hit && inside && !isMobile()) hit = lines.find(l => l.p.classList.contains('hov')) || lines.find(l => l.p.classList.contains('shov')) || null;
    if (isMobile()) lines.forEach(l => l.p.classList.toggle('hov', l === hit));
    if (hit) { scrRestoreAll(); openFor(hit); }
  });
  lines.forEach(l => life.on(l.p, 'keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFor(l); }
  }));

  /* ---------- globe (async, never blocks boot) ---------- */
  initGlobe(zone, reduced, life).catch(err => {
    if (life.disposed) return;
    console.warn('[specializing] globe fallback', err);
    drawFallback(zone);
  });

  return () => life.dispose();
}

/* =====================================================================
   Glitch info box
   ===================================================================== */
function createGBox(life) {
  let wrap = document.getElementById('spz-gbox-wrap');
  if (wrap) wrap.remove();
  wrap = document.createElement('div');
  wrap.id = 'spz-gbox-wrap';
  wrap.innerHTML = `<div class="spz-gbox" role="dialog" aria-live="polite"><button type="button" class="gb-x" aria-label="Close">${CONTENT.close}</button><span class="gb-t"></span><span class="gb-d"></span></div>`;
  document.body.appendChild(wrap);
  life.add(() => wrap.remove());
  const el = wrap.firstElementChild, t = el.querySelector('.gb-t'), d = el.querySelector('.gb-d');
  const rescale = () => { wrap.style.transform = `scale(${getScale()})`; };
  rescale();
  life.on(document, 'orphyne:rescale', rescale);

  let raf = 0, closeT = 0, hideT = 0;
  const stop = () => { cancelAnimationFrame(raf); clearTimeout(closeT); clearTimeout(hideT); raf = closeT = hideT = 0; };
  life.add(stop);
  function type(txt) {
    cancelAnimationFrame(raf);
    const ch = [...(txt || '')], total = ch.length;
    let shown = -1, t0 = null;
    d.textContent = '';
    const step = now => {
      if (t0 === null) t0 = now;
      const n = Math.min(total, Math.floor((now - t0) / GBOX_TYPE_MS));
      if (n !== shown) { shown = n; d.textContent = ch.slice(0, n).join('') + (n < total ? '▌' : ''); }
      if (n < total) raf = requestAnimationFrame(step); else raf = 0;
    };
    raf = requestAnimationFrame(step);
  }
  function close() {
    if (life.disposed) return;
    clearTimeout(closeT); closeT = 0; cancelAnimationFrame(raf); raf = 0;
    if (!el.classList.contains('on')) return;
    el.classList.remove('gx', 'gxo'); void el.offsetWidth;
    el.classList.add('gxo');
    clearTimeout(hideT);
    hideT = setTimeout(() => { el.classList.remove('on', 'gx', 'gxo'); hideT = 0; }, 500);
  }
  function show(title, txt) {
    if (life.disposed) return;
    stop();
    t.textContent = title + ' /';
    el.classList.remove('gxo');
    if (!el.classList.contains('on')) { el.classList.remove('gx'); void el.offsetWidth; el.classList.add('on', 'gx'); }
    type(txt);
    closeT = setTimeout(close, isMobile() ? 6000 : GBOX_HOLD_MS);
  }
  life.on(el.querySelector('.gb-x'), 'click', e => { e.stopPropagation(); close(); });
  life.on(window, 'keydown', e => { if (e.key === 'Escape' && el.classList.contains('on')) close(); });
  /* public hooks (other sections may reuse the box, e.g. a "brief sent" message) */
  if (!window.__gbMessage) window.__gbMessage = show;
  if (!window.__gbClose) window.__gbClose = close;
  life.add(() => {
    if (window.__gbMessage === show) delete window.__gbMessage;
    if (window.__gbClose === close) delete window.__gbClose;
  });
  return { el, show, close };
}

/* =====================================================================
   Globe — three.js wireframe, country outlines, scan ring, missiles
   ===================================================================== */
const GW = 1023, GH = 562;

async function initGlobe(zone, reduced, life) {
  const THREE = await import('three');
  if (life.disposed) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { drawFallback(zone); return; }
  const canvas = renderer.domElement;
  /* registered first so it runs LAST: GPU resources are freed before the context goes */
  life.add(() => {
    renderer.setAnimationLoop(null);
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  });
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.touchAction = 'pan-y';
  canvas.style.cursor = 'inherit';
  renderer.setClearColor(0x000000, 0);
  const resize = () => { renderer.setPixelRatio(pixelRatio(1.5)); renderer.setSize(GW, GH, false); };
  resize();
  life.on(document, 'orphyne:rescale', resize);
  zone.appendChild(canvas);
  life.on(canvas, 'webglcontextlost', e => e.preventDefault());

  const scene = new THREE.Scene();
  /* free every geometry / material reachable from the scene (missiles, land, ring, graticule) */
  life.add(() => {
    const geos = new Set(), mats = new Set();
    scene.traverse(o => {
      if (o.geometry) geos.add(o.geometry);
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => mats.add(m));
    });
    geos.forEach(g => g.dispose());
    mats.forEach(m => m.dispose());
    scene.clear();
  });
  const camera = new THREE.PerspectiveCamera(46, GW / GH, 0.1, 50);
  camera.position.set(0, 0.32, 4.675);
  camera.lookAt(0, 0, 0);

  const world = new THREE.Group();
  world.position.x = document.body.classList.contains('gb-mobile') ? 0 : -0.27;
  world.scale.setScalar(1.454);
  scene.add(world);
  const globe = new THREE.Group();
  world.add(globe);

  /* shared uniforms */
  const U = {
    uTheme: { value: 0 },
    uHover: { value: new THREE.Vector3(99, 99, 99) },
    uHoverOn: { value: 0 },
    uTime: { value: 0 },
    uPx: { value: 1 },
  };
  const VERT = `
    uniform vec3 uHover; uniform float uHoverOn; uniform float uTime; uniform float uPx;
    uniform float uDeform; uniform float uSize;
    varying float vHov;
    void main(){
      vec3 p = position;
      float h = 0.0;
      if (uDeform > 0.5) {
        float front = step(0.0, dot(normalize(p), normalize(uHover)));
        float seed = fract(sin(dot(floor(p * 24.0) + floor(uTime * 6.0), vec3(12.9898, 78.233, 45.164))) * 43758.5453);
        float edge = 0.30 + (seed - 0.5) * 0.18;
        h = (1.0 - smoothstep(edge - 0.14, edge, distance(p, uHover))) * front * uHoverOn;
        h *= 0.55 + seed * 0.9;
      }
      vHov = h;
      p += normalize(p) * h * 0.34;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = max(1.0, uSize * uPx / -mv.z);
    }`;
  const FRAG = `
    uniform float uTheme; uniform float uRing; uniform float uOpacity;
    varying float vHov;
    void main(){
      vec3 cR = vec3(1.0, 0.0, 0.0), cW = vec3(1.0);
      vec3 base = uRing > 0.5 ? mix(vec3(0.62), cR, uTheme) : mix(cR, cW, uTheme);
      vec3 col = mix(base, mix(cR, cW, uTheme), step(0.14, vHov));
      gl_FragColor = vec4(col, uOpacity);
    }`;
  const mkMat = ({ opacity = 1, ring = false, deform = true, size = 0 } = {}) => new THREE.ShaderMaterial({
    uniforms: {
      ...U,
      uRing: { value: ring ? 1 : 0 },
      uDeform: { value: deform ? 1 : 0 },
      uOpacity: { value: opacity },
      uSize: { value: size },
    },
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
  });

  const ll2v = (lat, lon, R) => {
    const phi = (90 - lat) * Math.PI / 180, th = (lon + 180) * Math.PI / 180;
    return [-R * Math.sin(phi) * Math.cos(th), R * Math.cos(phi), R * Math.sin(phi) * Math.sin(th)];
  };

  /* occluding core */
  const fill = new THREE.Mesh(new THREE.SphereGeometry(0.985, 24, 24), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  fill.renderOrder = -2;
  globe.add(fill);

  /* graticule */
  {
    const seg = [];
    const push = (a, b) => seg.push(a[0], a[1], a[2], b[0], b[1], b[2]);
    for (let lat = -75; lat <= 75; lat += 15) {
      const r = Math.cos(lat * Math.PI / 180), y = Math.sin(lat * Math.PI / 180);
      let prev = null;
      for (let a = 0; a <= 360; a += 8) {
        const v = [r * Math.cos(a * Math.PI / 180), y, r * Math.sin(a * Math.PI / 180)];
        if (prev) push(prev, v); prev = v;
      }
    }
    for (let lon = 0; lon < 180; lon += 15) {
      const l = lon * Math.PI / 180; let prev = null;
      for (let a = 0; a <= 360; a += 8) {
        const t = a * Math.PI / 180;
        const v = [Math.sin(t) * Math.cos(l), Math.cos(t), Math.sin(t) * Math.sin(l)];
        if (prev) push(prev, v); prev = v;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
    globe.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false })));
  }

  /* scan ring (lives in world space, does not spin) */
  const ringPts = [];
  for (let a = 0; a < 360; a += 8) ringPts.push(new THREE.Vector3(Math.cos(a * Math.PI / 180), 0, Math.sin(a * Math.PI / 180)));
  const ringMat = mkMat({ ring: true, deform: false, opacity: 0.9 });
  const ring = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ringPts), ringMat);
  world.add(ring);
  const placeRing = sy => {
    const sr = Math.sqrt(Math.max(0.0001, 1 - sy * sy)) * 1.012;
    ring.position.y = sy;
    ring.scale.set(sr, 1, sr);
    ringMat.uniforms.uOpacity.value = 0.7 + 0.3 * (1 - Math.abs(sy));
  };

  /* countries: built lazily, time-sliced */
  let landBuilt = false, drainRaf = 0;
  const atlasAbort = new AbortController();
  life.add(() => { atlasAbort.abort(); cancelAnimationFrame(drainRaf); drainRaf = 0; });
  async function buildLand() {
    if (landBuilt || life.disposed) return; landBuilt = true;
    try {
      const [topo, res] = await Promise.all([
        import('topojson-client'),
        fetch(MEDIA.worldAtlas.src || WORLD_ATLAS_DEFAULT, { signal: atlasAbort.signal }),
      ]);
      if (life.disposed) return;
      const w = await res.json();
      if (life.disposed) return;
      const obj = w.objects.countries || Object.values(w.objects)[0];
      const jobs = [];
      const addSegs = (mesh, R, opacity) => {
        jobs.push(() => {
          const seg = [];
          for (const line of mesh.coordinates) {
            for (let i = 1; i < line.length; i++) {
              const a = ll2v(line[i - 1][1], line[i - 1][0], R), b = ll2v(line[i][1], line[i][0], R);
              seg.push(a[0], a[1], a[2], b[0], b[1], b[2]);
            }
          }
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
          globe.add(new THREE.LineSegments(g, mkMat({ opacity })));
        });
      };
      addSegs(topo.mesh(w, obj, (a, b) => a === b), 1.003, 0.95);
      addSegs(topo.mesh(w, obj, (a, b) => a !== b), 1.002, 0.45);

      /* land dot grid via point-in-polygon with bbox rejection */
      const land = topo.feature(w, obj);
      const polys = [];
      for (const f of land.features) {
        if (!f.geometry) continue;
        const list = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
        for (const poly of list) {
          let x0 = 180, x1 = -180, y0 = 90, y1 = -90;
          for (const [x, y] of poly[0]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
          polys.push({ poly, x0, x1, y0, y1 });
        }
      }
      const inRing = (ringC, lon, lat) => {
        let inside = false;
        for (let i = 0, j = ringC.length - 1; i < ringC.length; j = i++) {
          const xi = ringC[i][0], yi = ringC[i][1], xj = ringC[j][0], yj = ringC[j][1];
          if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
        }
        return inside;
      };
      const inLand = (lon, lat) => {
        for (const P of polys) {
          if (lon < P.x0 || lon > P.x1 || lat < P.y0 || lat > P.y1) continue;
          if (inRing(P.poly[0], lon, lat)) {
            let hole = false;
            for (let h = 1; h < P.poly.length; h++) if (inRing(P.poly[h], lon, lat)) { hole = true; break; }
            if (!hole) return true;
          }
        }
        return false;
      };
      const dots = [];
      for (let lat = -58; lat <= 84; lat += 4) jobs.push(() => {
        const step = 4 / Math.max(0.25, Math.cos(lat * Math.PI / 180));
        for (let lon = -180; lon < 180; lon += step) if (inLand(lon, lat)) dots.push(...ll2v(lat, lon, 1.002));
      });
      jobs.push(() => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(dots, 3));
        globe.add(new THREE.Points(g, mkMat({ opacity: 0.6, size: 0.008 })));
      });
      (function drain() {
        drainRaf = 0;
        if (life.disposed) return;
        const t0 = performance.now();
        while (jobs.length && performance.now() - t0 < 6) jobs.shift()();
        if (jobs.length) drainRaf = requestAnimationFrame(drain);
      })();
    } catch (err) {
      if (life.disposed || err?.name === 'AbortError') return;
      console.warn('[specializing] world atlas unavailable, globe shows graticule only', err);
    }
  }

  /* ---------- interaction ---------- */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2(9, 9);
  let ptrX = -1e5, ptrY = -1e5, ptrIn = false;
  let dragging = false, px = 0, py = 0, vx = 0, vy = 0, spinY = 0;
  let downX = 0, downY = 0, touchSpawnT = 0;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const setNdc = (cx, cy) => {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return false;
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    return true;
  };
  const pickSphere = () => { ray.setFromCamera(ndc, camera); return ray.intersectObject(fill, false)[0]; };

  life.on(canvas, 'pointerdown', e => {
    dragging = true; px = downX = e.clientX; py = downY = e.clientY;
  });
  life.on(window, 'pointerup', () => { dragging = false; });
  life.on(window, 'pointercancel', () => { dragging = false; });
  life.on(window, 'pointermove', e => {
    if (dragging) {
      const dx = e.clientX - px, dy = e.clientY - py;
      px = e.clientX; py = e.clientY;
      vy = clamp(vy + dx * 0.0009, -0.25, 0.25);
      vx = clamp(vx + dy * 0.0004, -0.05, 0.05);
    }
    if (e.pointerType !== 'touch') { ptrX = e.clientX; ptrY = e.clientY; ptrIn = true; }
  }, { passive: true });
  life.on(document.documentElement, 'mouseleave', () => { ptrIn = false; });

  /* touch: finger drives the hover; a tap launches a missile */
  let tX = 0, tY = 0, tMoved = false;
  life.on(canvas, 'touchstart', e => {
    const t = e.touches[0]; tX = t.clientX; tY = t.clientY; tMoved = false;
    ptrX = t.clientX; ptrY = t.clientY; ptrIn = true;
  }, { passive: true });
  life.on(canvas, 'touchmove', e => {
    const t = e.touches[0];
    if (Math.hypot(t.clientX - tX, t.clientY - tY) > 8) tMoved = true;
    ptrX = t.clientX; ptrY = t.clientY;
  }, { passive: true });
  life.on(canvas, 'touchend', () => {
    if (!tMoved && setNdc(tX, tY)) {
      const hit = pickSphere();
      if (hit) { spawnMissile(globe.worldToLocal(hit.point.clone())); touchSpawnT = Date.now(); }
    }
    ptrIn = false;
  }, { passive: true });

  life.on(canvas, 'click', e => {
    if (Date.now() - touchSpawnT < 700) return;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
    if (!setNdc(e.clientX, e.clientY)) return;
    const hit = pickSphere();
    if (hit) spawnMissile(globe.worldToLocal(hit.point.clone()));
  });

  /* theme flip (red <-> white) — optional external trigger */
  const flipTheme = () => {
    U.uTheme.value = 1 - U.uTheme.value;
    const c = U.uTheme.value ? 0xff0000 : 0xffffff;
    missiles.forEach(m => { m.line.material.color.setHex(c); m.boom.material.color.setHex(c); });
  };
  life.on(document, 'click', e => { if (e.target && e.target.closest && e.target.closest('#themeBtn')) flipTheme(); });
  life.on(document, 'orphyne:globe-theme', flipTheme);

  /* ---------- missiles ---------- */
  const missiles = [];
  const N_ARC = 64;
  const boomGeo = (() => {
    const g = new THREE.BufferGeometry(), a = new Float32Array(33 * 3);
    for (let i = 0; i <= 32; i++) { const t = i / 32 * Math.PI * 2; a[i * 3] = Math.cos(t); a[i * 3 + 1] = Math.sin(t); }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    return g;
  })();
  life.add(() => boomGeo.dispose());
  const missileMat = () => new THREE.LineBasicMaterial({ transparent: true, opacity: 1, color: U.uTheme.value ? 0xff0000 : 0xffffff });
  const Z = new THREE.Vector3(0, 0, 1);
  function spawnMissile(pLocal) {
    if (life.disposed) return;
    const q = pLocal.clone().normalize();
    let p, guard = 0;
    do { p = new THREE.Vector3().randomDirection(); } while ((q.angleTo(p) < 0.6 || q.angleTo(p) > 1.5) && ++guard < 200);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N_ARC * 3), 3));
    geo.setDrawRange(0, 0);
    const line = new THREE.Line(geo, missileMat());
    line.frustumCulled = false;
    globe.add(line);
    const boom = new THREE.LineLoop(boomGeo, missileMat());
    boom.position.copy(q).multiplyScalar(1.02);
    boom.quaternion.setFromUnitVectors(Z, q);
    boom.scale.setScalar(0.001);
    globe.add(boom);
    missiles.push({ p, q, t: 0, line, boom, age: 0, done: 0 });
    if (missiles.length > 14) killMissile(missiles.shift());
  }
  function killMissile(m) {
    globe.remove(m.line); globe.remove(m.boom);
    m.line.geometry.dispose(); m.line.material.dispose(); m.boom.material.dispose();
  }
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  function arcPoint(p, q, t, out) {
    const a = p.angleTo(q), sa = Math.sin(a) || 1e-4;
    out.copy(p).multiplyScalar(Math.sin((1 - t) * a) / sa).add(tmpB.copy(q).multiplyScalar(Math.sin(t * a) / sa));
    return out.normalize().multiplyScalar(1.005 + Math.sin(t * Math.PI) * 0.28);
  }
  function updateMissiles(dt) {
    for (let i = missiles.length - 1; i >= 0; i--) {
      const m = missiles[i];
      m.age += dt;
      m.boom.scale.setScalar(0.001 + m.age * 0.16);
      m.boom.material.opacity = Math.max(1 - m.age * 0.9, 0);
      if (m.t < 1) {
        m.t = Math.min(m.t + dt * 1.65, 1);
        const n = Math.max(Math.floor(m.t * N_ARC), 2);
        const pos = m.line.geometry.attributes.position;
        for (let k = 0; k < n; k++) { arcPoint(m.p, m.q, (k / (n - 1)) * m.t, tmpA); pos.setXYZ(k, tmpA.x, tmpA.y, tmpA.z); }
        pos.needsUpdate = true;
        m.line.geometry.setDrawRange(0, n);
      } else {
        m.done += dt;
        m.line.material.opacity = Math.max(1 - m.done * 0.9, 0);
        if (m.done > 1.4) { killMissile(m); missiles.splice(i, 1); }
      }
    }
  }

  /* ---------- loop ---------- */
  let hoverTarget = 0, ringTargetY = 0, scanY = 0, scanDir = 1, clock = 0;
  const SA = 0.92, SW = 0.35;
  const tmpW = new THREE.Vector3();
  const tmpA2 = new THREE.Vector2();
  const baseSpin = reduced ? 0.003 : 0.0135;

  function updateHover() {
    hoverTarget = 0;
    if (ptrIn && setNdc(ptrX, ptrY) && Math.abs(ndc.x) <= 1 && Math.abs(ndc.y) <= 1) {
      const hit = pickSphere();
      if (hit) {
        U.uHover.value.copy(globe.worldToLocal(tmpW.copy(hit.point)));
        ringTargetY = world.worldToLocal(tmpW.copy(hit.point)).y;
        hoverTarget = 1;
      }
    }
  }

  let started = false, loop = null, idleId = 0;
  const hasIdle = typeof window.requestIdleCallback === 'function';
  life.add(() => {
    if (idleId) { if (hasIdle) cancelIdleCallback(idleId); else clearTimeout(idleId); idleId = 0; }
    if (loop) { loop.stop(); loop = null; }
  });
  const start = () => {
    if (started || life.disposed) return; started = true;
    const run = () => { idleId = 0; buildLand(); };
    idleId = hasIdle ? requestIdleCallback(run) : setTimeout(run, 200);
    loop = visibleLoop(zone, (t, dt) => {
      if (document.hidden) return;
      const f = dt * 60;
      clock += dt;
      spinY += (baseSpin + vy) * f;
      globe.rotation.y = spinY;
      world.rotation.x = clamp(world.rotation.x + vx * f, -0.6, 0.6);
      vy *= Math.pow(0.985, f); vx *= Math.pow(0.94, f);
      U.uTime.value = clock;
      U.uPx.value = renderer.getDrawingBufferSize(tmpA2).y / 2;
      updateMissiles(dt);
      updateHover();
      U.uHoverOn.value += (hoverTarget - U.uHoverOn.value) * (1 - Math.pow(0.85, f));
      const sDt = Math.min(dt, 0.05);
      if (hoverTarget > 0) {
        const tgt = clamp(ringTargetY, -SA, SA);
        if (Math.abs(tgt - scanY) > 0.002) scanDir = tgt > scanY ? 1 : -1;
        scanY += (tgt - scanY) * (1 - Math.pow(0.65, f));
      } else {
        scanY += scanDir * SW * Math.sqrt(Math.max(SA * SA - scanY * scanY, 0.004)) * sDt;
        if (scanY >= SA) { scanY = SA; scanDir = -1; } else if (scanY <= -SA) { scanY = -SA; scanDir = 1; }
      }
      placeRing(scanY);
      renderer.render(scene, camera);
    });
  };
  placeRing(0);
  renderer.render(scene, camera); // warm shaders
  life.add(onVisible(zone, v => { if (v) start(); }, '600px'));
}

/* Static 2D stand-in when WebGL / three is unavailable. */
function drawFallback(zone) {
  if (!zone.isConnected || zone.querySelector('canvas')) return;
  try {
    const c = document.createElement('canvas');
    c.style.width = '100%'; c.style.height = '100%';
    const pr = pixelRatio(1.5);
    c.width = Math.round(GW * pr); c.height = Math.round(GH * pr);
    zone.appendChild(c);
    const g = c.getContext('2d');
    g.scale(pr, pr);
    const cx = 473, cy = 326, R = 205;
    g.fillStyle = '#000'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1;
    for (let lat = -75; lat <= 75; lat += 15) {
      const y = cy - Math.sin(lat * Math.PI / 180) * R, rx = Math.cos(lat * Math.PI / 180) * R;
      g.beginPath(); g.ellipse(cx, y, rx, rx * 0.12, 0, 0, Math.PI * 2); g.stroke();
    }
    for (let lon = 0; lon < 180; lon += 15) {
      g.beginPath(); g.ellipse(cx, cy, Math.abs(Math.cos(lon * Math.PI / 180)) * R, R, 0, 0, Math.PI * 2); g.stroke();
    }
    g.strokeStyle = '#ff0000'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
  } catch (e) { /* nothing more to do */ }
}
