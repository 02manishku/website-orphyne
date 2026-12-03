/* =====================================================================
   GLOBAL CHROME for the ORPHYNE home page
   (a) fixed top HUD: brand lockup, badges, music toggle, invert, e-mail
   (b) right-side minimap with smooth scroll + scroll-spy
   (c) bottom RGB melt strip (backdrop blur + SVG turbulence drift)
   (d) bottom-left animated stamp emblem
   (e) full-page site loader (pixel snake + big % + optional boot log)
   Everything is procedural; MEDIA lets the owner plug in real files later.
   ===================================================================== */
import { BRAND, DESIGN_W, getScale, prefersReducedMotion } from './lib.js';

/* Optional real media. Leave src empty to use the procedural versions. */
export const MEDIA = {
  music: { src: '' },          // mp3/ogg loop; empty → generated WebAudio ambient synth
  stamp: { src: '' },          // gif/webp/png for the bottom-left stamp; empty → animated canvas emblem
  icons: { src: '', hoverSrc: '' }, // 94x31 badge strip + hover strip; empty → inline SVG emblems
};

export const CONTENT = {
  brandWord: BRAND.name + BRAND.mark,
  brandRest: ' ' + BRAND.tagline,
  email: BRAND.email,
  music: { label: 'MUSIC', on: 'ON', off: 'OFF' },
  invert: 'INVERT SITE',
  iconsLabel: BRAND.name + ' emblems — back to top',
  minimapLabel: BRAND.name + ' minimap',
  minimap: [
    // y = scroll target, from = scroll-spy range start (design px, same as the reference layout)
    { key: 'main', label: 'MAIN', y: 0, from: 0 },
    { key: 'about', label: 'ABOUT', y: 623, from: 560 },
    { key: 'work', label: 'WORK', y: 1712, from: 1670 },
    { key: 'contact', label: 'CONTACT', bottom: true, from: 2749 },
  ],
  loader: {
    showTerminal: false,       // the reference keeps its boot log hidden; flip to show it
    lines: [
      '<span class="p">&gt;</span> ' + BRAND.name + ' FASHION AGENCY',
      'LOADING LOOKBOOK 3D <span class="ok">[OK]</span>',
      'LOADING RUNWAY GLOBE <span class="ok">[OK]</span>',
      'LOADING THRESHOLD FX <span class="ok">[OK]</span>',
      'CALIBRATING THERMAL <span class="ok">[OK]</span>',
      '<span class="p">&gt;</span> <span class="ready">READY</span>',
    ],
  },
  stampRing: BRAND.name + ' • WEAR IT LOUD • 2026 • ',
  stampAlt: BRAND.name + ' 2026 stamp',
};

/* Browser checks are evaluated lazily (inside init), so importing this module
   has no side effects. */
const isSafari = () => /^((?!chrome|crios|android).)*safari/i.test(navigator.userAgent);
const isCoarse = () => matchMedia('(pointer: coarse)').matches;
const LOADER_MIN_MS = 350;
const LOADER_MAX_MS = 10000;

const el = (tag, attrs = {}, html) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (html != null) n.innerHTML = html;
  return n;
};

/* ------------------------------------------------------------------ */
/* lifecycle: every timer / frame / listener / teardown made by one init()  */
/* is registered here so dispose() can undo all of it.                     */
/* ------------------------------------------------------------------ */
function makeLife() {
  const timeouts = new Set(), intervals = new Set(), rafs = new Set();
  const listeners = [], cleanups = [];
  const life = {
    dead: false,
    timeout(fn, ms) {
      if (life.dead) return 0;
      const id = setTimeout(() => { timeouts.delete(id); if (!life.dead) fn(); }, ms);
      timeouts.add(id);
      return id;
    },
    clearTimeout(id) { clearTimeout(id); timeouts.delete(id); },
    interval(fn, ms) {
      if (life.dead) return 0;
      const id = setInterval(() => { if (!life.dead) fn(); }, ms);
      intervals.add(id);
      return id;
    },
    clearInterval(id) { clearInterval(id); intervals.delete(id); },
    raf(fn) {
      if (life.dead) return 0;
      const id = requestAnimationFrame(t => { rafs.delete(id); if (!life.dead) fn(t); });
      rafs.add(id);
      return id;
    },
    cancelRaf(id) { cancelAnimationFrame(id); rafs.delete(id); },
    on(target, type, fn, opts) {
      if (life.dead || !target) return () => {};
      target.addEventListener(type, fn, opts);
      const rec = { target, type, fn, opts };
      listeners.push(rec);
      return () => {
        target.removeEventListener(type, fn, opts);
        const i = listeners.indexOf(rec);
        if (i >= 0) listeners.splice(i, 1);
      };
    },
    add(fn) { if (life.dead) { try { fn(); } catch (e) { /* noop */ } } else cleanups.push(fn); },
    dispose() {
      if (life.dead) return;
      life.dead = true;
      timeouts.forEach(id => clearTimeout(id)); timeouts.clear();
      intervals.forEach(id => clearInterval(id)); intervals.clear();
      rafs.forEach(id => cancelAnimationFrame(id)); rafs.clear();
      listeners.splice(0).forEach(({ target, type, fn, opts }) => target.removeEventListener(type, fn, opts));
      cleanups.splice(0).reverse().forEach(fn => { try { fn(); } catch (e) { console.warn('[chrome] dispose', e); } });
    },
  };
  return life;
}

/* ------------------------------------------------------------------ */
/* SVG filter defs (threshold crisping + melt turbulence)               */
/* ------------------------------------------------------------------ */
function buildDefs(root) {
  const wrap = el('div', { class: 'chr-defs', 'aria-hidden': 'true' });
  wrap.innerHTML = `
<svg width="0" height="0" xmlns="http://www.w3.org/2000/svg">
  <filter id="chrThreshStrong" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
    <feGaussianBlur stdDeviation="0.55" result="soft"/>
    <feColorMatrix in="soft" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 8 -3.2"/>
  </filter>
  <filter id="meltWave" x="-20%" y="-20%" width="140%" height="140%">
    <feTurbulence id="meltTurb" type="fractalNoise" baseFrequency="0.004 0.028" numOctaves="2" seed="7" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="46" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
</svg>`;
  root.appendChild(wrap);
  return wrap.querySelector('#meltTurb');
}

/* ------------------------------------------------------------------ */
/* Badge strip (3 round emblems, 94x31 design px)                       */
/* ------------------------------------------------------------------ */
function badgeStrip(hover) {
  const ring = (cx) => `<circle cx="${cx}" cy="15.5" r="14.2" fill="#0d0d0d" stroke="#cfcfcf" stroke-width="1.3"/>
    <circle cx="${cx}" cy="15.5" r="11.6" fill="none" stroke="#cfcfcf" stroke-width=".5" stroke-dasharray="1.2 1.1"/>`;
  // 1: chevrons
  const b1 = `${ring(15.5)}
    <path d="M9.5 21 L15.5 15 L21.5 21" fill="none" stroke="#e6e6e6" stroke-width="2.2"/>
    <path d="M9.5 15.5 L15.5 9.5 L21.5 15.5" fill="none" stroke="#e6e6e6" stroke-width="2.2"/>
    <rect x="14.6" y="6.2" width="1.8" height="1.8" fill="#e6e6e6"/>`;
  // 2: coiled serpent / spiral
  const b2 = `${ring(47)}
    <path d="M47 15.5 a1.5 1.5 0 0 1 3 0 a3 3 0 0 1 -6 0 a4.5 4.5 0 0 1 9 0 a6 6 0 0 1 -12 0 a7.2 7.2 0 0 1 7 -7.2"
      fill="none" stroke="#e6e6e6" stroke-width="1.5" stroke-linecap="round"/>
    <circle cx="40.6" cy="13.2" r="1.3" fill="#e6e6e6"/>`;
  // 3: eye (hover: opens red, pupil wide)
  const b3 = hover
    ? `${ring(78.5)}
    <path d="M69.5 15.5 Q78.5 6.5 87.5 15.5 Q78.5 24.5 69.5 15.5 Z" fill="#e6e6e6"/>
    <circle cx="78.5" cy="15.5" r="4.2" fill="#ff0000"/>
    <circle cx="78.5" cy="15.5" r="1.7" fill="#000"/>
    <path d="M72 9 L70.5 7 M78.5 7.2 V5 M85 9 L86.5 7" stroke="#e6e6e6" stroke-width="1.1"/>`
    : `${ring(78.5)}
    <path d="M70 16 Q78.5 10 87 16" fill="none" stroke="#e6e6e6" stroke-width="1.6"/>
    <path d="M71.5 17.5 Q78.5 21.5 85.5 17.5" fill="none" stroke="#e6e6e6" stroke-width="1.1"/>
    <path d="M72.5 19 L71.6 21 M76 20.4 L75.6 22.6 M81 20.4 L81.4 22.6 M84.5 19 L85.4 21" stroke="#e6e6e6" stroke-width=".9"/>`;
  return `<svg viewBox="0 0 94 31" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${b1}${b2}${b3}</svg>`;
}

/* ------------------------------------------------------------------ */
/* (a) fixed HUD                                                        */
/* ------------------------------------------------------------------ */
function buildHud(root, life) {
  const layer = el('div', { id: 'fixedLayer2' });

  const mail = el('a', { class: 'mail', href: 'mailto:' + CONTENT.email });
  mail.textContent = CONTENT.email;

  const music = el('div', { class: 'music clickable', id: 'musicToggle', role: 'button', tabindex: '0', 'aria-pressed': 'false' });
  music.innerHTML = `
    <div class="switch-body"><div class="slot"><div class="lever"></div></div></div>
    <div class="title">${CONTENT.music.label} <span class="chr-mstate">${CONTENT.music.off}</span></div>
    <div class="equalizer" aria-hidden="true">${'<div class="equalizer-bar"><div class="progress"></div></div>'.repeat(4)}</div>`;

  const invert = el('button', { class: 'clickable', id: 'invertSite', type: 'button', 'aria-pressed': 'false' });
  invert.textContent = CONTENT.invert;

  const icons = el('div', { class: 'icons clickable', role: 'button', tabindex: '0', 'aria-label': CONTENT.iconsLabel });
  const hz = el('div', { class: 'hovzone' });
  if (MEDIA.icons.src) {
    icons.appendChild(el('img', { src: MEDIA.icons.src, alt: '' }));
    hz.appendChild(el('img', { src: MEDIA.icons.hoverSrc || MEDIA.icons.src, alt: '' }));
  } else {
    icons.insertAdjacentHTML('beforeend', badgeStrip(false));
    hz.insertAdjacentHTML('beforeend', badgeStrip(true));
  }
  icons.appendChild(hz);

  const brand = el('div', { class: 'brand' });
  brand.innerHTML = `<p><span class="brandtxt"><a class="r" id="brandHov" href="#page"><span id="brandWord"></span></a><span id="brandRest1"></span></span></p>`;
  brand.querySelector('#brandWord').textContent = CONTENT.brandWord;
  brand.querySelector('#brandRest1').textContent = CONTENT.brandRest;

  layer.append(mail, music, invert, icons, brand);
  root.appendChild(layer);

  const toTop = e => { if (e) e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  life.on(icons, 'click', toTop);
  life.on(icons, 'keydown', e => { if (e.key === 'Enter' || e.key === ' ') toTop(e); });
  const brandHov = brand.querySelector('#brandHov');
  life.on(brandHov, 'click', toTop);
  const hovArt = hz.firstElementChild;
  life.on(brandHov, 'mouseenter', () => hovArt && hovArt.classList.add('on'));
  life.on(brandHov, 'mouseleave', () => hovArt && hovArt.classList.remove('on'));

  life.on(invert, 'click', () => {
    const on = document.body.classList.toggle('site-inverted');
    invert.classList.toggle('on', on);
    invert.setAttribute('aria-pressed', String(on));
  });

  setupMusic(music, life);

  return { layer, brand };
}

/* brand typewriter (2 chars per step, very fast, like the reference) */
function makeTypewriter(brand, life) {
  const parts = [brand.querySelector('#brandWord'), brand.querySelector('#brandRest1')].filter(Boolean);
  parts.forEach(n => { n.__full = n.textContent; n.textContent = ' '; });
  let started = false;
  return function start() {
    if (started) return;
    started = true;
    if (prefersReducedMotion()) { parts.forEach(n => { n.textContent = n.__full; }); return; }
    let p = 0, i = 0;
    const step = () => {
      if (p >= parts.length) return;
      i += 2;
      parts.forEach((n, idx) => {
        if (idx < p) n.textContent = n.__full;
        else if (idx === p) n.textContent = n.__full.slice(0, i) + (i < n.__full.length ? '█' : '');
        else n.textContent = ' ';
      });
      if (i >= parts[p].__full.length) { parts[p].textContent = parts[p].__full; p++; i = 0; }
      life.timeout(step, 4);
    };
    step();
  };
}

/* ------------------------------------------------------------------ */
/* music: MEDIA.music.src if provided, else a generated dark ambient    */
/* ------------------------------------------------------------------ */
function setupMusic(btn, life) {
  const stateEl = btn.querySelector('.chr-mstate');
  let on = false;
  let engine = null;

  const set = v => {
    on = v;
    btn.classList.toggle('on', v);
    btn.setAttribute('aria-pressed', String(v));
    stateEl.textContent = v ? CONTENT.music.on : CONTENT.music.off;
  };

  const toggle = () => {
    try {
      if (life.dead) return;
      if (!engine) engine = MEDIA.music.src ? fileEngine(MEDIA.music.src, () => set(false)) : synthEngine();
    } catch (e) { engine = null; set(false); return; }
    if (!engine) { set(false); return; }
    set(!on);
    try { on ? engine.play() : engine.stop(); } catch (e) { set(false); }
  };
  life.on(btn, 'click', toggle);
  life.on(btn, 'keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
  life.add(() => { if (engine) { try { engine.destroy(); } catch (e) { /* noop */ } engine = null; } });
}

function fileEngine(src, onEnd) {
  const a = new Audio();
  a.preload = 'none';
  a.src = src;
  a.loop = true;
  a.addEventListener('error', onEnd);
  let dead = false;
  return {
    play() { if (!dead) a.play().catch(() => { if (!dead) onEnd(); }); },
    stop() { a.pause(); a.currentTime = 0; },
    destroy() {
      dead = true;
      a.removeEventListener('error', onEnd);
      a.pause();
      a.removeAttribute('src');
      a.load();
    },
  };
}

function synthEngine() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const ctx = new AC();
  const out = ctx.createGain(); out.gain.value = 0;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -20; comp.ratio.value = 3;
  out.connect(comp); comp.connect(ctx.destination);

  // generated reverb impulse
  const verb = ctx.createConvolver();
  const len = Math.floor(ctx.sampleRate * 4.2);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
  }
  verb.buffer = ir;
  const verbGain = ctx.createGain(); verbGain.gain.value = 0.55;
  verb.connect(verbGain); verbGain.connect(out);

  // feedback delay for the plucks
  const delay = ctx.createDelay(2); delay.delayTime.value = 0.42;
  const fb = ctx.createGain(); fb.gain.value = 0.42;
  const dTone = ctx.createBiquadFilter(); dTone.type = 'lowpass'; dTone.frequency.value = 1800;
  delay.connect(dTone); dTone.connect(fb); fb.connect(delay);
  dTone.connect(out); dTone.connect(verb);

  // pad bus: lowpass swept by a slow LFO
  const padF = ctx.createBiquadFilter(); padF.type = 'lowpass'; padF.frequency.value = 520; padF.Q.value = 4;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.055;
  const lfoAmt = ctx.createGain(); lfoAmt.gain.value = 320;
  lfo.connect(lfoAmt); lfoAmt.connect(padF.frequency); lfo.start();
  const padG = ctx.createGain(); padG.gain.value = 0.11;
  padF.connect(padG); padG.connect(out); padG.connect(verb);

  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  // dark minor progression: Cm  Ab  Fm  G(sus)
  const CHORDS = [[48, 51, 55, 58], [44, 48, 51, 55], [41, 44, 48, 53], [43, 47, 50, 55]];
  const BASS = [36, 32, 29, 31];
  const voices = [];
  for (let v = 0; v < 4; v++) {
    const pair = [-7, 7].map(det => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.detune.value = det + (Math.random() * 4 - 2);
      o.frequency.value = mtof(CHORDS[0][v]); o.connect(padF); o.start(); return o;
    });
    voices.push(pair);
  }
  const sub = ctx.createOscillator(); sub.type = 'sine'; sub.frequency.value = mtof(BASS[0]);
  const subG = ctx.createGain(); subG.gain.value = 0.16; sub.connect(subG); subG.connect(out); sub.start();

  // low tape hiss
  const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const nd = nb.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource(); noise.buffer = nb; noise.loop = true;
  const nF = ctx.createBiquadFilter(); nF.type = 'bandpass'; nF.frequency.value = 2400; nF.Q.value = .6;
  const nG = ctx.createGain(); nG.gain.value = 0.012;
  noise.connect(nF); nF.connect(nG); nG.connect(out); noise.start();

  let chord = 0, step = 0, timer = 0, beat = 0;
  const BEAT = 0.5; // seconds per 8th-ish step (≈ 60 bpm pulse)

  const pluck = (midi, t, gain) => {
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = mtof(midi);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(400, t + 0.6);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    o.connect(f); f.connect(g); g.connect(out); g.connect(delay);
    o.start(t); o.stop(t + 1);
  };
  const thump = t => {
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.5);
  };

  let nextT = 0, stopToken = 0, suspendTimer = 0, dead = false;
  const schedule = () => {
    while (nextT < ctx.currentTime + 0.3) {
      const t = nextT;
      if (step % 16 === 0) {
        const ch = CHORDS[chord];
        voices.forEach((pair, v) => pair.forEach(o => o.frequency.setTargetAtTime(mtof(ch[v]), t, 0.6)));
        sub.frequency.setTargetAtTime(mtof(BASS[chord]), t, 0.3);
      }
      if (step % 4 === 0) thump(t);
      if (step % 2 === 1 || Math.random() < 0.3) {
        const ch = CHORDS[chord];
        const n = ch[(beat * 3 + (Math.random() * 2 | 0)) % ch.length] + 12 + (Math.random() < 0.25 ? 12 : 0);
        pluck(n, t, 0.05 + Math.random() * 0.035);
        beat++;
      }
      step++;
      if (step % 16 === 0) chord = (chord + 1) % CHORDS.length;
      nextT += BEAT;
    }
  };

  return {
    play() {
      if (dead) return;
      stopToken++;
      ctx.resume().catch(() => {});
      const t = ctx.currentTime;
      out.gain.cancelScheduledValues(t);
      out.gain.setValueAtTime(out.gain.value, t);
      out.gain.linearRampToValueAtTime(0.85, t + 2.2);
      nextT = t + 0.05;
      clearInterval(timer);
      timer = setInterval(schedule, 100);
      schedule();
    },
    stop() {
      if (dead) return;
      clearInterval(timer);
      const t = ctx.currentTime;
      out.gain.cancelScheduledValues(t);
      out.gain.setValueAtTime(out.gain.value, t);
      out.gain.linearRampToValueAtTime(0, t + 0.5);
      const token = ++stopToken;
      timer = 0;
      // only suspend if nobody pressed play again during the fade-out
      clearTimeout(suspendTimer);
      suspendTimer = setTimeout(() => { if (!dead && token === stopToken && !timer) ctx.suspend().catch(() => {}); }, 600);
    },
    destroy() {
      if (dead) return;
      dead = true;
      clearInterval(timer); timer = 0;
      clearTimeout(suspendTimer);
      const stopAll = n => { try { n.stop(); } catch (e) { /* already stopped */ } };
      voices.forEach(pair => pair.forEach(stopAll));
      stopAll(sub); stopAll(lfo); stopAll(noise);
      try { out.disconnect(); comp.disconnect(); } catch (e) { /* noop */ }
      ctx.close().catch(() => {});
    },
  };
}

/* ------------------------------------------------------------------ */
/* (b) minimap                                                          */
/* ------------------------------------------------------------------ */
function buildMinimap(root, life) {
  const nav = el('nav', { id: 'miniMap', 'aria-label': CONTENT.minimapLabel });
  const links = CONTENT.minimap.map(item => {
    const a = el('a', { href: '#', 'data-section': item.key });
    if (item.bottom) a.setAttribute('data-bottom', 'true');
    a.textContent = item.label;
    nav.appendChild(a);
    return a;
  });
  root.appendChild(nav);

  const target = key => document.querySelector(`#page [data-nav="${key}"]`);
  const docTop = n => n.getBoundingClientRect().top + window.scrollY;
  const maxScroll = () => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) - window.innerHeight;

  const go = a => {
    const key = a.getAttribute('data-section');
    let y;
    if (a.getAttribute('data-bottom') === 'true') y = maxScroll();
    else {
      const item = CONTENT.minimap.find(i => i.key === key);
      if (item && typeof item.y === 'number') y = item.y * getScale();
      else { const t = target(key); if (!t) return; y = docTop(t); }
    }
    window.scrollTo({ top: Math.max(0, y), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  };
  links.forEach(a => life.on(a, 'click', e => { e.preventDefault(); go(a); }));

  let queued = false;
  const spy = () => {
    queued = false;
    const y = window.scrollY / (getScale() || 1); // design px
    let current = 'main';
    for (const item of CONTENT.minimap) {
      let from = item.from;
      if (typeof from !== 'number') { const t = target(item.key); from = t ? docTop(t) / (getScale() || 1) - 48 : Infinity; }
      if (y >= from) current = item.key;
    }
    if (window.scrollY >= maxScroll() - 8) current = 'contact';
    links.forEach(a => a.classList.toggle('is-on', a.getAttribute('data-section') === current));
  };
  const queue = () => { if (!queued && !life.dead) { queued = true; life.raf(spy); } };
  life.on(window, 'scroll', queue, { passive: true });
  life.on(window, 'resize', queue);
  life.on(document, 'orphyne:rescale', queue);
  life.on(document, 'orphyne:ready', queue);
  spy();
}

/* ------------------------------------------------------------------ */
/* (c) bottom RGB melt strip + drift                                    */
/* ------------------------------------------------------------------ */
function buildRgbBlur(root, turb, life) {
  const strip = el('div', { id: 'rgbBlur', 'aria-hidden': 'true' }, '<div class="b"></div><div class="b2"></div><div class="rgb"></div>');
  root.appendChild(strip);
  // No per-frame drift any more: animating the SVG turbulence forced the
  // backdrop blur to re-filter the WebGL scenes behind it every frame, the
  // single costliest effect on the page. The strip is one static blur now.
  void turb; void life;
}

/* ------------------------------------------------------------------ */
/* (d) bottom-left stamp — animated canvas emblem                       */
/* ------------------------------------------------------------------ */
function buildStamp(root, life) {
  if (MEDIA.stamp.src) {
    root.appendChild(el('img', { class: 'fixed-stamp-gif', src: MEDIA.stamp.src, alt: CONTENT.stampAlt }));
    return;
  }
  const cv = el('canvas', { class: 'fixed-stamp-gif', role: 'img', 'aria-label': CONTENT.stampAlt });
  root.appendChild(cv);
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  let W = 0, H = 0, dpr = 1;
  const fit = () => {
    dpr = Math.min(1.5, window.devicePixelRatio || 1);
    W = cv.clientWidth || 73; H = cv.clientHeight || 78;
    cv.width = Math.max(2, Math.round(W * dpr)); cv.height = Math.max(2, Math.round(H * dpr));
  };
  fit();
  life.on(window, 'resize', fit);
  life.on(document, 'orphyne:rescale', fit);
  life.add(() => { cv.width = 0; cv.height = 0; }); // release the 2D backing store

  const ring = CONTENT.stampRing;
  const draw = frame => {
    const cw = cv.clientWidth, ch = cv.clientHeight;
    if (cw && ch && (cw !== W || ch !== H)) fit();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const cx = W * 0.56, cy = H * 0.5, R = Math.min(W, H) * 0.4;
    const jx = (frame % 3 === 0) ? 0.6 : 0, jy = (frame % 5 === 0) ? -0.5 : 0; // gif-like frame jitter
    ctx.save();
    ctx.translate(cx + jx, cy + jy);
    ctx.strokeStyle = '#f2f2f2'; ctx.fillStyle = '#f2f2f2';
    ctx.lineWidth = Math.max(1, R * 0.05);
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = Math.max(0.6, R * 0.025);
    ctx.beginPath(); ctx.arc(0, 0, R * 0.68, 0, Math.PI * 2); ctx.stroke();

    // rotating ring text
    const fs = Math.max(5, R * 0.2);
    ctx.font = `700 ${fs}px 'Kode Mono', monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const rot = frame * 0.045;
    const step = (Math.PI * 2) / ring.length;
    for (let i = 0; i < ring.length; i++) {
      const a = rot + i * step;
      ctx.save();
      ctx.rotate(a);
      ctx.translate(0, -R * 0.84);
      ctx.fillText(ring[i], 0, 0);
      ctx.restore();
    }

    // centre: rising growth chevrons with a blinking eye-dot
    const k = R * 0.5;
    ctx.lineWidth = Math.max(1, R * 0.1);
    ctx.lineJoin = 'miter';
    const lift = (frame % 12) / 12;
    for (let c = 0; c < 3; c++) {
      const y = k * (0.55 - c * 0.55) - lift * k * 0.55;
      const alpha = c === 2 ? 1 - lift : (c === 0 ? Math.min(1, 0.3 + lift) : 1);
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.beginPath();
      ctx.moveTo(-k * 0.75, y + k * 0.45); ctx.lineTo(0, y - k * 0.3); ctx.lineTo(k * 0.75, y + k * 0.45);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (frame % 16 < 13) { ctx.beginPath(); ctx.arc(0, k * 0.95, R * 0.07, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();

    // tiny caption, bottom like the reference
    ctx.font = `${Math.max(4, H * 0.07)}px 'Anonymous Pro', monospace`;
    ctx.fillStyle = '#bdbdbd'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(BRAND.name + '. 2026', W * 0.2, H - 3);
  };

  if (prefersReducedMotion()) { draw(0); return; }
  let frame = 0, last = 0;
  const loop = now => {
    life.raf(loop);
    if (document.hidden || now - last < 100) return; // ~10fps, like a gif
    last = now;
    draw(frame++);
  };
  life.raf(loop);
}

/* ------------------------------------------------------------------ */
/* (e) site loader                                                      */
/* ------------------------------------------------------------------ */
function buildLoader(root, onRevealed, startTypewriter, life) {
  const body = document.body;
  if (!body.classList.contains('gb-loading')) {
    // loader already skipped; just play the entrance
    body.classList.add('fixed-up-enter');
    startTypewriter();
    onRevealed();
    return;
  }
  const sl = el('div', { id: 'siteLoader', 'aria-hidden': 'true' });
  if (CONTENT.loader.showTerminal) sl.classList.add('show-term');
  sl.innerHTML = `<canvas id="ldrCanvas"></canvas><div class="ldr-scan"></div>
    <div class="ldr-bignum" id="ldrBigNum">0%</div><div class="ldr-term" id="ldrTerm"></div><div class="ldr-pct" id="ldrPct">○ 0%</div>`;
  root.appendChild(sl);
  root.classList.add('chr-ready'); // drop the CSS-only pre-JS cover; the real loader is up

  const cv = sl.querySelector('#ldrCanvas');
  const big = sl.querySelector('#ldrBigNum');
  const term = sl.querySelector('#ldrTerm');
  const pct = sl.querySelector('#ldrPct');
  const ctx = cv.getContext && cv.getContext('2d');

  // keep the font-dependent % hidden until the display face is ready (no FOUT jump)
  let fontsReady = false;
  const markFonts = () => { if (!fontsReady && !life.dead) { fontsReady = true; big.style.visibility = 'visible'; } };
  big.style.visibility = 'hidden';
  try {
    if (document.fonts && document.fonts.load) {
      Promise.all([document.fonts.load("400 168px 'League Gothic'"), document.fonts.load("400 14px 'Anonymous Pro'")])
        .then(markFonts, markFonts);
      life.timeout(markFonts, 2000);
    } else markFonts();
  } catch (e) { markFonts(); }

  // boot log
  const lines = CONTENT.loader.lines.map(h => { const l = el('div', { class: 'l' }, h); term.appendChild(l); return l; });
  const cur = el('span', { class: 'cur' });

  let n = 0, done = false, raf = 0, W = 0, H = 0, DPR = 1;
  const showPct = () => { pct.textContent = done ? '◉ POSITION LOCKED 100%' : '○ ACQUIRING ' + Math.floor(n) + '%'; };
  const counter = life.interval(() => {
    n = Math.min(done ? 100 : 98, n + (done ? 16 : 2 + Math.random() * 6));
    showPct();
    if (n >= 100) life.clearInterval(counter);
  }, 140);

  const fit = () => {
    if (!ctx) return;
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.max(2, W * DPR); cv.height = Math.max(2, H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    big.style.transform = 'scale(' + (W / DESIGN_W) + ')';
  };
  fit();
  const offResize = life.on(window, 'resize', fit);
  life.add(() => { if (ctx) { cv.width = 0; cv.height = 0; } if (sl.parentNode) sl.remove(); });

  const drawSnake = t => {
    if (!ctx) return;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const cell = Math.max(10, Math.round(Math.min(W, H) / 26));
    const cols = Math.floor(W / cell), rowY = Math.round(H / 2 / cell) * cell;
    ctx.fillStyle = '#0c0c0c';
    for (let gy = 0; gy < H; gy += cell) for (let gx = 0; gx < W; gx += cell) ctx.fillRect(gx, gy, 1, 1);
    const prog = Math.min(1, t / 0.86);
    const head = Math.floor(cols * prog);
    for (let c = 0; c < cols; c++) {
      const px = c * cell + cell * 0.12, w = cell * 0.76;
      if (c < head) { ctx.fillStyle = 'rgba(255,0,0,.16)'; ctx.fillRect(px, rowY - cell * 0.26, w, cell * 1.52); }
      else { ctx.fillStyle = '#161616'; ctx.fillRect(px, rowY + cell * 0.10, w, cell * 0.80); }
    }
    for (let k = 0; k < 6; k++) {
      const sc = head - k; if (sc < 0) continue;
      ctx.fillStyle = `rgba(255,${k * 16},0,${1 - k * 0.15})`;
      ctx.fillRect(sc * cell + cell * 0.12, rowY - cell * 0.26, cell * 0.76, cell * 1.52);
    }
    if (head < cols) {
      ctx.save(); ctx.shadowColor = '#ff0000'; ctx.shadowBlur = 18; ctx.fillStyle = '#fff';
      ctx.fillRect(head * cell + cell * 0.12, rowY - cell * 0.26, cell * 0.76, cell * 1.52); ctx.restore();
    }
    big.textContent = Math.min(99, Math.floor(prog * 100)) + '%';
  };

  const tickTerm = p => {
    term.classList.toggle('on', p > 0 && fontsReady);
    const num = Math.floor(Math.max(0, Math.min(1, p / 0.85)) * lines.length);
    lines.forEach((l, i) => l.classList.toggle('on', i <= num));
    const line = lines[Math.min(num, lines.length - 1)];
    if (line && cur.parentNode !== line) line.appendChild(cur);
  };

  const frame = () => {
    raf = life.raf(frame);
    const p = Math.min(1, n / 100);
    drawSnake(Math.min(0.86, p * 0.98));
    tickTerm(p);
  };
  raf = life.raf(frame);

  const t0 = performance.now();
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    done = true; n = Math.max(n, 98); showPct();
    // let the snake / % run up for a beat, then open like the reference
    life.timeout(() => {
      n = 100; showPct();
      life.raf(() => life.raf(() => {
        sl.classList.add('content-out');
        life.timeout(() => sl.classList.add('open'), 40);
        life.timeout(() => {
          life.cancelRaf(raf);
          life.clearInterval(counter);
          offResize();
          if (sl.parentNode) sl.remove();
        }, 360);
        life.timeout(() => {
          body.classList.remove('gb-loading');
          body.classList.add('fixed-up-enter');
          try { performance.mark('home-interactive'); } catch (e) { /* ignore */ }
          startTypewriter();
          onRevealed();
        }, 450);
      }));
    }, 100);
  };
  const requestFinish = () => {
    const wait = Math.max(0, LOADER_MIN_MS - (performance.now() - t0));
    life.timeout(finish, wait);
  };
  // init() clears any stale window.__homeSections from a previous visit, so
  // this only short-circuits if this visit's sections are already up.
  if (window.__homeSections) requestFinish();
  else life.on(document, 'orphyne:ready', requestFinish, { once: true });
  life.timeout(finish, LOADER_MAX_MS);
}

/* ------------------------------------------------------------------ */
/* scaling of the 1024-design fixed layer                               */
/* ------------------------------------------------------------------ */
function makeScaler(layer) {
  const useTransform = isCoarse() || isSafari();
  return () => {
    const s = getScale();
    if (useTransform) { layer.style.zoom = ''; layer.style.transform = 'scale(' + s + ')'; }
    else { layer.style.transform = ''; layer.style.zoom = s; }
  };
}

/* ------------------------------------------------------------------ */
export async function init(root) {
  if (!root) return () => {};
  const life = makeLife();
  const body = document.body;
  // HomePage sets window.__homeSections once *all* modules (this one included)
  // have initialised; a value left from a previous visit to Home is stale and
  // would make the loader skip waiting for 'orphyne:ready'.
  delete window.__homeSections;
  root.innerHTML = '';

  life.add(() => {
    // If a new Home page has already mounted its own #chrome-root (passive
    // cleanup can run after the next page's layout effects), leave the body
    // classes it just set alone.
    const live = document.getElementById('chrome-root');
    if (!live || live === root) body.classList.remove('gb-loading', 'fixed-up-enter', 'site-inverted');
    root.classList.remove('chr-ready');
    root.innerHTML = '';
  });

  let turb = null;
  try { turb = buildDefs(root); } catch (e) { console.warn('[chrome] defs', e); }

  let hud = null;
  try { hud = buildHud(root, life); } catch (e) { console.warn('[chrome] hud', e); }

  try { root.appendChild(el('div', { class: 'chr-invert', 'aria-hidden': 'true' })); } catch (e) { /* noop */ }

  try { buildMinimap(root, life); } catch (e) { console.warn('[chrome] minimap', e); }
  try { buildRgbBlur(root, turb, life); } catch (e) { console.warn('[chrome] rgbBlur', e); }
  try { buildStamp(root, life); } catch (e) { console.warn('[chrome] stamp', e); }

  let startTypewriter = () => {};
  if (hud) {
    const scale = makeScaler(hud.layer);
    scale();
    life.on(window, 'resize', scale);
    life.on(document, 'orphyne:rescale', scale);
    try { startTypewriter = makeTypewriter(hud.brand, life); } catch (e) { /* keep static text */ }
    // reference starts the typewriter just after the brand starts dropping in
    life.timeout(() => startTypewriter(), 90);
  }

  try {
    buildLoader(root, () => {}, startTypewriter, life);
  } catch (e) {
    console.warn('[chrome] loader', e);
    root.classList.add('chr-ready');
    body.classList.remove('gb-loading');
    body.classList.add('fixed-up-enter');
    startTypewriter();
  }

  return () => life.dispose();
}
