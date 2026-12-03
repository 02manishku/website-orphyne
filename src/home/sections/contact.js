/* CONTACT — the closing band of the home page.
   - #carBand: a big glowing planet on the left (procedural three.js sphere:
     GPU-baked continent/cloud data, blue atmosphere, HDR bloom, CRT scanlines,
     grain, slight RGB split). Drag to spin it; it auto-rotates slowly.
   - SEND BRIEF intake: 2 steps (choose the build -> drop your email) and the
     send POSTs the brief to the Node API (/api/brief); if no server answers,
     it falls back to opening the visitor's mail app with the brief filled in.
   - "OR EMAIL US DIRECTLY" divider + the giant email with a hover scramble.
   Lifecycle: init(root) returns dispose(); everything init creates (timers,
   rAF loop, observers, document listeners, fetches, WebGL renderer + GPU
   resources) is registered on a per-run context and torn down by dispose. */
import { BRAND, onVisible, visibleLoop, pixelRatio, prefersReducedMotion } from '../lib.js';

/* Optional real media. Leave src empty for the procedural planet.
   planet.src: an equirectangular colour map (e.g. earth day texture).
   clouds.src: an equirectangular greyscale cloud map. */
export const MEDIA = {
  planet: { src: '' },
  clouds: { src: '' },
};

export const CONTENT = {
  status: 'GO LIVE',
  steps: ['1/2 CHOOSE THE WORK', '2/2 DROP YOUR EMAIL'],
  servicesLabel: 'WHAT SHOULD WE CREATE FOR YOU?',
  services: [
    ['CAMPAIGN', 'CAMPAIGN'],
    ['LOOKBOOK', 'LOOKBOOK'],
    ['FASHION FILM', 'FASHION FILM'],
    ['E-COMMERCE', 'E-COMMERCE'],
    ['BRAND', 'BRAND'],
    null, // line break
    ['STYLING', '+ STYLING'],
    ['RUNWAY & EVENTS', '+ RUNWAY & EVENTS'],
  ],
  emailLabel: ['ONE TAP SENDS THE BRIEF STRAIGHT TO US.', '[TAKING 2 NEW LABELS THIS SEASON]'],
  emailPlaceholder: 'EMAIL@DOMAIN.COM',
  next: 'NEXT →',
  send: 'SEND BRIEF →',
  back: '← BACK',
  errPick: 'SELECT WHAT YOU NEED',
  errEmpty: 'ENTER EMAIL',
  errBad: 'ENTER REAL EMAIL',
  sending: 'SENDING…',
  sentOk: 'BRIEF RECEIVED — WE WILL BE IN TOUCH.',
  sent: 'MAIL OPENED — HIT SEND.',
  errServer: 'COULD NOT SEND — TRY AGAIN',
  endpoint: '/api/brief',
  subject: 'NEW PROJECT BRIEF — ',
  bodyServices: 'SERVICES: ',
  bodyContact: 'CONTACT: ',
  bodySign: '— Sent from the ' + BRAND.name + ' website',
  divider: 'OR EMAIL US DIRECTLY ↓',
  email: BRAND.email,
  bandLabel: 'Rotating planet. Drag to spin.',
};

/* layout (design px, measured from the reference at 1024 wide) */
const BAND_W = 1018, BAND_H = 819;
const PLANET_CX = -40, PLANET_CY = 870, PLANET_R = 470;   // on-screen centre / radius in the band
const FOV = 30;
const EMAIL_W_PER_CHAR = 398 / 17;                        // reference glyph run width per character

const el = (tag, attrs = {}, parent) => {
  const n = document.createElement(tag);
  for (const k in attrs) {
    if (k === 'text') n.textContent = attrs[k];
    else if (k === 'class') n.className = attrs[k];
    else n.setAttribute(k, attrs[k]);
  }
  if (parent) parent.appendChild(n);
  return n;
};

/* per-run lifecycle context: every resource registers its teardown here */
function makeCtx() {
  const ctx = {
    disposed: false,
    cleanups: [],
    add(fn) { if (ctx.disposed) { try { fn(); } catch (e) { /* ignore */ } } else ctx.cleanups.push(fn); return fn; },
    timeout(fn, ms) {
      const id = setTimeout(() => { ctx.timers.delete(id); if (!ctx.disposed) fn(); }, ms);
      ctx.timers.add(id);
      return id;
    },
    clearTimeout(id) { clearTimeout(id); ctx.timers.delete(id); },
    on(target, type, fn, opts) { target.addEventListener(type, fn, opts); ctx.add(() => target.removeEventListener(type, fn, opts)); },
    timers: new Set(),
  };
  return ctx;
}

export async function init(root) {
  if (!root) return () => {};
  const ctx = makeCtx();
  const dispose = () => {
    if (ctx.disposed) return;
    ctx.disposed = true;
    ctx.timers.forEach(id => clearTimeout(id));
    ctx.timers.clear();
    ctx.cleanups.splice(0).reverse().forEach(fn => { try { fn(); } catch (e) { console.warn('[contact] cleanup failed', e); } });
    /* remove only what this run built, so a dispose that lands late can never
       wipe a newer run's DOM in the same root */
    own.forEach(n => n.remove());
    own.length = 0;
  };
  const own = [];
  root.textContent = '';
  let reduced = false;
  try { reduced = prefersReducedMotion(); } catch (e) { /* ignore */ }

  /* own SVG threshold filter for the giant email (soft, slightly chewed edges) */
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  defs.setAttribute('class', 'ct-defs');
  defs.setAttribute('aria-hidden', 'true');
  defs.setAttribute('width', '0'); defs.setAttribute('height', '0');
  defs.innerHTML = `
    <filter id="ctThresh" color-interpolation-filters="sRGB" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="1.05" result="soft"/>
      <feColorMatrix in="soft" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 7 -2.6"/>
    </filter>`;
  root.appendChild(defs);

  const band = el('div', { class: 'ct-band', id: 'carBand', role: 'img', 'aria-label': CONTENT.bandLabel }, root);
  buildIntake(root, ctx);
  el('div', { class: 'ct-divider', id: 'contactDivider' }, root).appendChild(el('span', { text: CONTENT.divider }));
  buildEndcap(root, reduced, ctx);
  own.push(...root.childNodes);

  try {
    await buildPlanet(band, reduced, ctx);
  } catch (err) {
    if (!ctx.disposed) {
      console.warn('[contact] planet fell back to 2D', err);
      /* drop a half-built WebGL canvas so the fallback is the only one shown */
      band.querySelectorAll('canvas').forEach(c => c.remove());
      try { buildFallback(band, ctx); } catch (e) { /* nothing more to do */ }
    }
  }
  return dispose;
}

/* ------------------------------------------------------------------ */
/* SEND BRIEF intake                                                   */
/* ------------------------------------------------------------------ */
function buildIntake(root, ctx) {
  const box = el('div', { class: 'ct-intake', id: 'intake' }, root);
  const bar = el('div', { class: 'ik-bar' }, box);
  el('span', { class: 'ik-status', text: CONTENT.status }, bar);

  const body = el('div', { class: 'ik-body' }, box);
  const prompt = el('p', { class: 'ik-prompt', 'aria-live': 'polite' }, body);

  const stepServices = el('div', { class: 'ik-step is-on', 'data-step': 'services' }, body);
  el('p', { class: 'ik-label', text: CONTENT.servicesLabel }, stepServices);
  const chips = el('div', { class: 'ik-chips', role: 'group', 'aria-label': CONTENT.servicesLabel }, stepServices);
  for (const s of CONTENT.services) {
    if (!s) { el('i', { class: 'ik-nl', 'aria-hidden': 'true' }, chips); continue; }
    const b = el('button', { class: 'ik-chip', type: 'button', 'data-v': s[0], 'aria-pressed': 'false', text: s[1] }, chips);
    ctx.on(b, 'click', () => {
      const on = b.classList.toggle('on');
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      note.textContent = '';
    });
  }

  const stepEmail = el('div', { class: 'ik-step', 'data-step': 'email' }, body);
  const lab = el('p', { class: 'ik-label' }, stepEmail);
  lab.append(CONTENT.emailLabel[0], document.createElement('br'), CONTENT.emailLabel[1]);
  const err = el('p', { class: 'ik-email-error', role: 'alert' }, stepEmail);
  const email = el('input', {
    class: 'ik-email', type: 'email', autocomplete: 'email', placeholder: CONTENT.emailPlaceholder,
    'aria-label': 'Your email', spellcheck: 'false',
  }, stepEmail);
  /* honeypot: invisible to people, bots tend to fill it; the API drops those */
  const trap = el('div', {
    'aria-hidden': 'true',
    style: 'position:absolute;left:-10000px;top:auto;width:1px;height:1px;overflow:hidden;',
  }, stepEmail);
  const honey = el('input', { type: 'text', name: 'website', tabindex: '-1', autocomplete: 'off', value: '' }, trap);

  const foot = el('div', { class: 'ik-foot' }, body);
  const next = el('button', { class: 'ik-send', type: 'button', text: CONTENT.next }, foot);
  const back = el('button', { class: 'ik-back is-hidden', type: 'button', text: CONTENT.back }, foot);
  const note = el('p', { class: 'ik-note', 'aria-live': 'polite' }, foot);

  const steps = [stepServices, stepEmail];
  let step = 0, typeTimer = 0, shakeTimer = 0, focusTimer = 0, seen = false, sending = false, req = null;

  const picked = () => [...chips.querySelectorAll('.ik-chip.on')].map(c => c.getAttribute('data-v'));
  const shake = () => {
    box.classList.remove('shake');
    void box.offsetWidth;
    box.classList.add('shake');
    ctx.clearTimeout(shakeTimer);
    shakeTimer = ctx.timeout(() => box.classList.remove('shake'), 260);
  };
  const typePrompt = text => {
    ctx.clearTimeout(typeTimer);
    let i = 0;
    prompt.textContent = '';
    const run = () => {
      i++;
      prompt.textContent = text.slice(0, i);
      if (i < text.length) typeTimer = ctx.timeout(run, 18);
    };
    run();
  };
  const show = (focus = true) => {
    steps.forEach((s, i) => s.classList.toggle('is-on', i === step));
    typePrompt(CONTENT.steps[step]);
    next.textContent = step < 1 ? CONTENT.next : CONTENT.send;
    back.classList.toggle('is-hidden', step === 0);
    err.classList.remove('on');
    ctx.clearTimeout(focusTimer);
    if (step === 1 && focus) focusTimer = ctx.timeout(() => { try { email.focus({ preventScroll: true }); } catch (e) { email.focus(); } }, 60);
  };
  const fail = msg => {
    note.textContent = '';
    err.textContent = msg;
    err.classList.add('on');
    shake();
    try { email.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  };

  const say = msg => {
    note.innerHTML = '&gt; <b></b>';
    note.querySelector('b').textContent = msg;
  };
  const reset = () => {
    chips.querySelectorAll('.ik-chip.on').forEach(c => { c.classList.remove('on'); c.setAttribute('aria-pressed', 'false'); });
    email.value = '';
    honey.value = '';
    step = 0;
    show(false);
  };
  const openMail = (svc, mail) => {
    const subject = CONTENT.subject + (svc || 'GENERAL');
    const text = [CONTENT.bodyServices + (svc || '—'), CONTENT.bodyContact + mail, '', CONTENT.bodySign].join('\n');
    try {
      window.location.href = 'mailto:' + BRAND.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(text);
    } catch (e) { /* no mail handler */ }
  };
  /* POST the brief. Resolves { ok } / { error } from the API, or { offline }
     when no API answered at all (network failure or a non-JSON reply, e.g. a
     static host) so the caller can fall back to mailto. */
  const postBrief = async payload => {
    const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
    req = ac;
    let res;
    try {
      res = await fetch(CONTENT.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
        signal: ac ? ac.signal : undefined,
      });
    } catch (e) {
      if (ac && ac.signal.aborted) return { aborted: true };
      return { offline: true };
    }
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (ac && ac.signal.aborted) return { aborted: true };
    if (!data || typeof data !== 'object') return { offline: true };
    if (res.ok && data.ok) return { ok: true };
    return { error: (data.error || CONTENT.errServer).toString() };
  };
  ctx.add(() => { if (req) { try { req.abort(); } catch (e) { /* ignore */ } req = null; } });

  ctx.on(email, 'input', () => err.classList.remove('on'));
  ctx.on(email, 'keydown', e => { if (e.key === 'Enter') { e.preventDefault(); next.click(); } });
  ctx.on(back, 'click', () => { if (sending) return; if (step > 0) { step--; note.textContent = ''; show(); } });
  ctx.on(next, 'click', async () => {
    if (sending) return;
    if (step === 0) {
      if (!picked().length) {
        say(CONTENT.errPick);
        shake();
        return;
      }
      note.textContent = '';
      step = 1; show();
      return;
    }
    const mail = email.value.trim();
    if (!mail) return fail(CONTENT.errEmpty);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return fail(CONTENT.errBad);
    err.classList.remove('on');
    const choices = picked();
    const svc = choices.join(', ');
    sending = true;
    box.setAttribute('aria-busy', 'true');
    say(CONTENT.sending);
    const r = await postBrief({
      choices, name: '', email: mail, company: '', budget: '', timeline: '', message: '',
      website: honey.value,
    });
    req = null;
    if (ctx.disposed || r.aborted) return;
    sending = false;
    box.removeAttribute('aria-busy');
    if (r.ok) {
      reset();
      say(CONTENT.sentOk);
    } else if (r.offline) {
      openMail(svc, mail);
      reset();
      say(CONTENT.sent);
    } else {
      fail(r.error.toUpperCase());
    }
  });

  /* initial state; the prompt types itself in when the block first scrolls in */
  steps.forEach((s, i) => s.classList.toggle('is-on', i === step));
  prompt.textContent = CONTENT.steps[0];
  const stop = onVisible(box, v => {
    if (v && !seen && !ctx.disposed) { seen = true; show(false); stop(); }
  }, '0px 0px -8% 0px');
  ctx.add(stop);
}

/* ------------------------------------------------------------------ */
/* giant email + hover scramble                                        */
/* ------------------------------------------------------------------ */
function buildEndcap(root, reduced, ctx) {
  const cap = el('div', { class: 'ct-endcap', id: 'endcap' }, root);
  el('div', { class: 'ec-meta' }, cap);
  const a = el('a', { class: 'ec-head', href: 'mailto:' + CONTENT.email, 'aria-label': 'Email ' + CONTENT.email }, cap);
  const txt = el('span', { class: 'ec-txt', 'aria-hidden': 'true' }, a);
  const label = CONTENT.email.toUpperCase();
  const cells = [...label].map(ch => el('span', { class: 'ec-ch', text: ch }, txt));

  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const DUR = 700, TICK = 45;
  let locked = false, iv = 0, endT = 0;

  /* fit the run to the reference's width (our face is wider than theirs) and
     freeze each glyph slot so the scramble never shifts the layout */
  const fit = () => {
    if (ctx.disposed) return;
    cells.forEach(c => { c.style.width = ''; });
    txt.style.transform = 'translate(-6px,3px)';
    txt.style.marginRight = '';
    const w = txt.offsetWidth;
    if (!w) return;
    const ratio = txt.getBoundingClientRect().width / w || 1;   // screen px per layout px
    const target = Math.min(560, EMAIL_W_PER_CHAR * label.length);
    const k = Math.min(1, target / w);
    const widths = cells.map(c => c.getBoundingClientRect().width / ratio);
    cells.forEach((c, i) => { c.style.width = widths[i].toFixed(3) + 'px'; });
    txt.style.transform = `translate(-6px,3px) scaleX(${k.toFixed(4)})`;
    txt.style.marginRight = (w * k - w).toFixed(2) + 'px';
    locked = true;
  };
  fit();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit, () => {});

  const restore = () => {
    clearInterval(iv); clearTimeout(endT); iv = 0;
    cells.forEach((c, i) => { c.textContent = label[i]; });
  };
  ctx.add(() => { clearInterval(iv); clearTimeout(endT); iv = 0; });
  const scramble = () => {
    if (ctx.disposed || iv || reduced || !locked) return;
    const plan = cells.map((c, i) => ({
      c, ch: label[i], skip: label[i] === '@' || label[i] === '.',
      settle: 120 + i * 22 + Math.random() * 80, done: false,
    }));
    const t0 = performance.now();
    const step = () => {
      const t = performance.now() - t0;
      let all = true;
      for (const p of plan) {
        if (p.done) continue;
        if (p.skip || t >= p.settle) { p.c.textContent = p.ch; p.done = true; }
        else { p.c.textContent = GLYPHS[(Math.random() * GLYPHS.length) | 0]; all = false; }
      }
      if (all) { clearInterval(iv); }
    };
    step();
    iv = setInterval(step, TICK);
    endT = setTimeout(() => { restore(); }, DUR + 120);
  };
  ctx.on(a, 'mouseenter', scramble);
  ctx.on(a, 'focus', scramble);
}

/* ------------------------------------------------------------------ */
/* planet                                                              */
/* ------------------------------------------------------------------ */
const NOISE_GLSL = /* glsl */`
  float h3(vec3 p){ p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float vnoise(vec3 x){
    vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p){
    float a = 0.5, s = 0.0;
    for (int i = 0; i < 6; i++){ s += a * vnoise(p); p = p * 2.03 + vec3(1.7, -2.3, 0.9); a *= 0.5; }
    return s;
  }
`;

/* bakes an equirect data map: r = land, g = clouds, b = surface detail */
const BAKE_FRAG = /* glsl */`
  varying vec2 vUv;
  ${NOISE_GLSL}
  void main(){
    float lon = vUv.x * 6.2831853, lat = (vUv.y - 0.5) * 3.1415927;
    vec3 d = vec3(cos(lat) * sin(lon), sin(lat), cos(lat) * cos(lon));
    vec3 w = vec3(fbm(d * 2.1 + 3.1), fbm(d * 2.1 - 7.4), fbm(d * 2.1 + 11.7));
    float c = fbm(d * 1.55 + (w - 0.5) * 1.3);
    float land = smoothstep(0.50, 0.545, c);
    float detail = fbm(d * 7.0 + w * 2.0);
    vec3 cd = vec3(d.x * 2.6, d.y * 5.5, d.z * 2.6);
    float cl = fbm(cd + (w - 0.5) * 2.4 + 21.0);
    float clouds = smoothstep(0.50, 0.70, cl) * (0.75 + 0.25 * detail);
    clouds = max(clouds, smoothstep(0.86, 0.98, abs(d.y)) * 0.9);   /* polar caps */
    gl_FragColor = vec4(land, clouds, detail, 1.0);
  }
`;

const EARTH_VERT = /* glsl */`
  varying vec2 vUv; varying vec3 vN; varying vec3 vV;
  void main(){
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const EARTH_FRAG = /* glsl */`
  uniform sampler2D uData; uniform sampler2D uMap; uniform sampler2D uCloudMap;
  uniform float uUseMap; uniform float uUseClouds; uniform float uTime; uniform vec3 uLight; uniform vec3 uFill;
  varying vec2 vUv; varying vec3 vN; varying vec3 vV;
  void main(){
    vec3 N = normalize(vN), V = normalize(vV);
    vec4 dat = texture2D(uData, vUv);
    float cloud = texture2D(uData, vUv + vec2(uTime * 0.0035, 0.0)).g;
    if (uUseClouds > 0.5) cloud = texture2D(uCloudMap, vUv + vec2(uTime * 0.0035, 0.0)).r;
    vec3 ocean = mix(vec3(0.012, 0.03, 0.16), vec3(0.04, 0.11, 0.42), dat.b);
    vec3 landC = mix(vec3(0.42, 0.48, 0.78), vec3(0.95, 0.97, 1.0), smoothstep(0.35, 0.7, dat.b));
    vec3 base = mix(ocean, landC, dat.r);
    if (uUseMap > 0.5) base = texture2D(uMap, vUv).rgb;
    base = mix(base, vec3(1.0), cloud * 0.92);
    float ndl = max(dot(N, normalize(uLight)), 0.0);
    float fill = max(dot(N, normalize(uFill)), 0.0);
    vec3 light = vec3(0.03, 0.05, 0.18) + vec3(1.0) * ndl * 1.9 + vec3(0.25, 0.45, 1.0) * fill * 0.22;
    vec3 col = base * light;
    float fr = pow(1.0 - max(dot(N, V), 0.0), 2.6);
    col += vec3(0.25, 0.45, 1.0) * fr * (0.55 + ndl * 1.4);
    gl_FragColor = vec4(col, 1.0);
  }
`;
const ATMO_FRAG = /* glsl */`
  uniform vec3 uLight;
  varying vec2 vUv; varying vec3 vN; varying vec3 vV;
  void main(){
    vec3 N = normalize(vN), V = normalize(vV);
    float rim = pow(clamp(0.62 - dot(N, V), 0.0, 2.0), 6.0);
    float lit = 0.45 + 0.9 * max(dot(N, normalize(uLight)), 0.0);
    gl_FragColor = vec4(vec3(0.28, 0.5, 1.0) * rim * lit * 0.55, 1.0);
  }
`;
/* final grade: tone map, colour, CRT scanlines, grain, tiny RGB split, vignette */
const FINAL_FRAG = /* glsl */`
  uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uTime;
  varying vec2 vUv;
  float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
  void main(){
    vec2 off = (vUv - 0.5) * 0.0025;
    vec3 c;
    c.r = texture2D(tDiffuse, vUv + off).r;
    c.g = texture2D(tDiffuse, vUv).g;
    c.b = texture2D(tDiffuse, vUv - off).b;
    c = aces(c * 0.95);
    c = pow(c, vec3(1.0 / 2.2));
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    c = mix(vec3(l), c, 1.35);
    c = (c - 0.5) * 1.05 + 0.5;
    float s = sin(vUv.y * 280.0 * 6.2831853) * 0.5 + 0.5;
    c *= 1.0 - 0.22 * smoothstep(0.4, 1.0, s);
    c += (rnd(vUv * uRes + fract(uTime * 7.31) * 91.0) - 0.5) * 0.06;
    vec2 q = vUv - vec2(0.3, 0.45);
    c *= 1.0 - 0.35 * smoothstep(0.35, 1.0, length(q * vec2(1.0, 1.2)));
    gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
  }
`;

async function buildPlanet(band, reduced, ctx) {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2') || probe.getContext('webgl');
  if (!gl) throw new Error('no webgl');
  /* free the probe context right away: the page runs many WebGL canvases and
     browsers cap live contexts (~16) */
  try { const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); } catch (e) { /* ignore */ }

  const THREE = await import('three');
  const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { ShaderPass }] = await Promise.all([
    import('three/addons/postprocessing/EffectComposer.js'),
    import('three/addons/postprocessing/RenderPass.js'),
    import('three/addons/postprocessing/UnrealBloomPass.js'),
    import('three/addons/postprocessing/ShaderPass.js'),
  ]);
  if (ctx.disposed) return;

  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 1);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  band.appendChild(canvas);
  /* GPU teardown list, run in reverse by dispose (renderer last) */
  const gpu = [];
  let glDead = false;
  const teardownGL = () => {
    if (glDead) return;
    glDead = true;
    try { renderer.setAnimationLoop(null); } catch (e) { /* ignore */ }
    gpu.splice(0).reverse().forEach(o => { try { o.dispose(); } catch (e) { /* ignore */ } });
    try { renderer.renderLists.dispose(); } catch (e) { /* ignore */ }
    try { renderer.dispose(); } catch (e) { /* ignore */ }
    try { renderer.forceContextLoss(); } catch (e) { /* ignore */ }
    canvas.remove();
  };
  ctx.add(teardownGL);

  try {
    buildScene();
  } catch (err) {
    /* free the WebGL context now (not at dispose) before the 2D fallback */
    teardownGL();
    throw err;
  }

  function buildScene() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, BAND_W / BAND_H, 0.1, 50);
  /* distance so the unit sphere's silhouette has PLANET_R px radius */
  const tanA = (PLANET_R / (BAND_H / 2)) * Math.tan((FOV / 2) * Math.PI / 180);
  const dist = 1 / Math.sin(Math.atan(tanA));
  camera.position.set(0, 0, dist);
  camera.lookAt(0, 0, 0);
  camera.setViewOffset(BAND_W, BAND_H, BAND_W / 2 - PLANET_CX, BAND_H / 2 - PLANET_CY, BAND_W, BAND_H);

  /* bake the surface data once on the GPU */
  const bakeRT = new THREE.WebGLRenderTarget(1024, 512, {
    wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping,
    minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true,
  });
  gpu.push(bakeRT);
  {
    const bScene = new THREE.Scene();
    const bCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const bMat = new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: BAKE_FRAG,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bMat);
    bScene.add(quad);
    renderer.setRenderTarget(bakeRT);
    renderer.render(bScene, bCam);
    renderer.setRenderTarget(null);
    quad.geometry.dispose(); bMat.dispose();
  }

  const lightDir = new THREE.Vector3(1.0, -0.35, 0.15).normalize();   // view-space key light (camera never moves)
  const fillDir = new THREE.Vector3(0.6, -0.2, 0.8).normalize();
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  blank.needsUpdate = true;
  gpu.push(blank);
  const uniforms = {
    uData: { value: bakeRT.texture }, uMap: { value: blank }, uCloudMap: { value: blank },
    uUseMap: { value: 0 }, uUseClouds: { value: 0 }, uTime: { value: 0 },
    uLight: { value: lightDir }, uFill: { value: fillDir },
  };
  const loadTex = (src, key, flag, srgb) => {
    if (!src) return;
    new THREE.TextureLoader().load(src, tex => {
      if (ctx.disposed) { tex.dispose(); return; }
      gpu.push(tex);
      tex.wrapS = THREE.RepeatWrapping;
      if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
      uniforms[key].value = tex; uniforms[flag].value = 1;
    }, undefined, () => console.warn('[contact] could not load', src));
  };
  loadTex(MEDIA.planet.src, 'uMap', 'uUseMap', true);
  loadTex(MEDIA.clouds.src, 'uCloudMap', 'uUseClouds', false);

  const rig = new THREE.Group();
  rig.rotation.z = 0.32;
  rig.rotation.x = 0.18;
  scene.add(rig);
  const spin = new THREE.Group();
  rig.add(spin);
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(1, 96, 64),
    new THREE.ShaderMaterial({ uniforms, vertexShader: EARTH_VERT, fragmentShader: EARTH_FRAG })
  );
  spin.add(earth);
  gpu.push(earth.geometry, earth.material);
  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(1.12, 64, 48),
    new THREE.ShaderMaterial({
      uniforms: { uLight: { value: lightDir } }, vertexShader: EARTH_VERT, fragmentShader: ATMO_FRAG,
      side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
    })
  );
  scene.add(atmo);
  gpu.push(atmo.geometry, atmo.material);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(BAND_W, BAND_H), 0.7, 0.6, 0.72);
  composer.addPass(bloom);
  const final = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(BAND_W, BAND_H) }, uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: FINAL_FRAG,
  });
  composer.addPass(final);
  /* passes own their render targets / materials; composer owns its two buffers */
  gpu.push(composer, ...composer.passes);

  const resize = () => {
    const pr = pixelRatio(1);
    renderer.setPixelRatio(pr);
    renderer.setSize(BAND_W, BAND_H, false);
    composer.setPixelRatio(pr);
    composer.setSize(BAND_W, BAND_H);
    final.uniforms.uRes.value.set(BAND_W * pr, BAND_H * pr);
    canvas.style.width = BAND_W + 'px';
    canvas.style.height = BAND_H + 'px';
    dirty = true;
  };
  let dirty = true;
  resize();
  ctx.on(document, 'orphyne:rescale', resize);

  /* drag to spin; auto-spin pauses while dragging and for 2 s after */
  let dragging = false, lastX = 0, lastY = 0, velY = 0, velX = 0, releasedAt = -1e9, tilt = 0;
  ctx.on(canvas, 'pointerdown', e => {
    dragging = true; lastX = e.clientX; lastY = e.clientY; velX = velY = 0;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  ctx.on(canvas, 'pointermove', e => {
    if (!dragging) return;
    const s = window.__vScale || 1;
    const dx = (e.clientX - lastX) / s, dy = (e.clientY - lastY) / s;
    lastX = e.clientX; lastY = e.clientY;
    velY = dx * 0.0042; velX = dy * 0.0042;
    spin.rotation.y += velY;
    tilt = Math.max(-0.6, Math.min(0.6, tilt + velX));
  });
  const release = () => { if (dragging) { dragging = false; releasedAt = performance.now(); } };
  ctx.on(canvas, 'pointerup', release);
  ctx.on(canvas, 'pointercancel', release);
  ctx.on(canvas, 'lostpointercapture', release);

  const AUTO = 0.0015 / 1.3 * 60;   // rad/s, as the reference's per-frame step at 60 fps
  let time = 0;
  const loop = visibleLoop(band, (t, dt) => {
    if (ctx.disposed || document.hidden) return;
    time += dt;
    if (!dragging) {
      spin.rotation.y += velY; velY *= 0.92;
      tilt += velX; velX *= 0.92;
      tilt = Math.max(-0.6, Math.min(0.6, tilt)) * (performance.now() - releasedAt > 2000 ? 0.985 : 1);
      if (!reduced && performance.now() - releasedAt > 2000) spin.rotation.y += AUTO * dt;
    }
    rig.rotation.x = 0.18 + tilt;
    uniforms.uTime.value = reduced ? 0 : time;
    final.uniforms.uTime.value = reduced ? 0 : t;
    if (reduced && !dirty && !dragging && Math.abs(velY) < 1e-5 && Math.abs(velX) < 1e-5) return;
    dirty = false;
    composer.render();
  });
  ctx.add(() => loop.stop());
  }
}

/* 2D stand-in when WebGL is unavailable: a lit blue disc with bloom-ish glow */
function buildFallback(band, ctx) {
  const c = el('canvas', { 'aria-hidden': 'true' }, band);
  const draw = () => {
    const pr = pixelRatio(1);
    c.width = Math.round(BAND_W * pr); c.height = Math.round(BAND_H * pr);
    const g = c.getContext('2d');
    if (!g) return;
    g.setTransform(pr, 0, 0, pr, 0, 0);
    g.fillStyle = '#000'; g.fillRect(0, 0, BAND_W, BAND_H);
    const halo = g.createRadialGradient(PLANET_CX, PLANET_CY, PLANET_R * 0.9, PLANET_CX, PLANET_CY, PLANET_R * 1.15);
    halo.addColorStop(0, 'rgba(70,120,255,.45)'); halo.addColorStop(1, 'rgba(70,120,255,0)');
    g.fillStyle = halo; g.fillRect(0, 0, BAND_W, BAND_H);
    const body = g.createRadialGradient(PLANET_CX + 230, PLANET_CY - 120, 20, PLANET_CX, PLANET_CY, PLANET_R);
    body.addColorStop(0, '#ffffff'); body.addColorStop(0.35, '#b9c6ff');
    body.addColorStop(0.7, '#2b3f9e'); body.addColorStop(1, '#0b1446');
    g.fillStyle = body;
    g.beginPath(); g.arc(PLANET_CX, PLANET_CY, PLANET_R, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(0,0,0,.2)';
    for (let y = 0; y < BAND_H; y += 3) g.fillRect(0, y, BAND_W, 1);
  };
  draw();
  ctx.on(document, 'orphyne:rescale', draw);
  ctx.add(() => c.remove());
}
