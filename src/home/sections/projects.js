/* LATEST DONE — giant head + project grid (#sec-projects, design top 6150).
   P/01 · P/02 on the first row, P/03 + a "next project" placeholder below.
   Each block: kicker, title, one-liner, a framed media stage (procedural
   canvas art behind a CRT post stack: duotone, vignette, scanlines, RGB-split
   ghosts, sweep bar), an optional long red link, DONE list and tag chips. */
import { BRAND, pixelRatio, onVisible, visibleLoop, prefersReducedMotion, rng } from '../lib.js';

/* Plug real media in here later. Empty src = procedural canvas art.
   p01: still image + optional hard-cut hover image.  p02: still image.
   p03: the reel (mp4, muted loop, plays only on screen) + optional poster. */
export const MEDIA = {
  p01: { src: '', hoverSrc: '' },
  p02: { src: '' },
  p03: { src: '', poster: '' },
};

export const CONTENT = {
  head: 'LATEST DONE',
  gridLabel: `${BRAND.name} latest projects in three blocks`,
  cards: [
    {
      v: 'a',
      kicker: 'P/01 — SHIPPED',
      title: 'LABEL NOIR',
      copy: 'Full SS27 campaign for a streetwear label — art direction, shoot, mascot and the site, old cartoon soul on modern cuts.',
      art: { name: 'Label Noir — campaign site: poster type and a rubber-hose mascot',
        lines: ['WEAR', 'IT', 'LOUD'],
        ticker: 'SS27 COLLECTION ✦ CAMPAIGN ✦ LOOKBOOK ✦ FASHION FILM ✦ WORLDWIDE ✦ ',
        badge: 'DROP LIVE' },
      link: null,
      pitch: 'Small label. Loud presence on the street.',
      done: [
        { t: 'Campaign site and e-store', note: '[in process]' },
        { t: '40-look SS27 lookbook shoot' },
        { t: 'Art direction, casting and styling' },
        { t: 'Animated mascot for the drop' },
        { t: 'Short-form fashion films for social' },
      ],
      tags: [['CAMPAIGN'], ['STREETWEAR'], ['ART DIRECTION', 1], ['LOOKBOOK'], ['STYLING'], ['FILM']],
    },
    {
      v: 'b',
      kicker: 'P/02 — LIVE',
      title: 'ECLIPSE DROP',
      copy: 'A spin-to-unlock launch game for a luxury capsule — every win reveals a piece of the collection.',
      art: { name: 'Eclipse Drop — a spin-to-unlock collection reveal under a violet moon',
        logo: 'Eclipse', win: 6, balance: '1,000.00', bet: '$1.00', spins: '3/12' },
      link: { href: '/projects', label: 'VIEW ECLIPSE DROP ↗', hover: 'opens the projects page' },
      pitch: 'Sold out in 48 hours. Six-digit plays in the first days.',
      done: [
        { t: '15 garment icons, full capsule set' },
        { t: '4 models, shot and animated' },
        { t: '5 reveal stages — look / full look / bonus' },
        { t: 'Drop-day store and waitlist backend' },
        { t: 'Every win unlocks early access to a piece' },
      ],
      tags: [['LUXURY'], ['CAPSULE'], ['ANIMATED'], ['INTERACTIVE AF', 1], ['LAUNCH'], ['GAMIFIED']],
    },
    {
      v: 'c',
      kicker: 'P/03 — LIVE',
      title: 'INKWELL FW',
      copy: 'The show site for an indie designer’s FW runway — one hand-drawn page you can play, drag, pull, spin and flip.',
      art: { name: 'Inkwell FW — a 10 second walk through the show site',
        title: 'INSIDE', window: 'BACKSTAGE', button: 'WATCH THE SHOW',
        cards: 'LOOK CARDS', board: 'RUNWAY SHOWS', duo: 'DUO PLAY',
        rows: [['PARIS', '19:30', 'ON TIME'], ['MILAN', '20:00', 'BOARDING'], ['SEOUL', '21:15', 'ON TIME'], ['LONDON', '22:40', 'DELAYED'], ['MUMBAI', '23:05', 'ON TIME']] },
      link: { href: '/projects', label: 'VIEW INKWELL FW ↗', hover: 'opens the projects page' },
      pitch: 'Every block does something. Nothing just sits there.',
      done: [
        { t: 'Custom 3D title engine for the collection name' },
        { t: 'DUO PLAY: a two-player dress-up game, built in' },
        { t: 'Look cards you drag, tilt and flip' },
        { t: 'Runway film on a 3D TV you spin' },
        { t: 'Flight-board show schedule, a hidden doodle hunt, live front row' },
      ],
      tags: [['RUNWAY'], ['PLAYABLE', 1], ['FW'], ['INTERACTIVE', 1], ['SHOW SITE'], ['ILLUSTRATED'], ['ONE PAGE']],
    },
  ],
  next: { k: 'P/04', t: 'NEXT COLLECTION — UPDATING SOON' },
};

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */
const STAGE_W = 496, STAGE_H = 258;
const F_DISPLAY = "'League Gothic', 'Kode Mono', sans-serif";
const F_MONO = "'Kode Mono', monospace";
const F_BODY = "'Anonymous Pro', monospace";
const F_SCRIPT = "'Cossette Titre', 'League Gothic', serif";

function h(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
}

function svgDefs() {
  const wrap = h('div', 'pj-svg');
  wrap.setAttribute('aria-hidden', 'true');
  wrap.innerHTML = `<svg width="0" height="0" xmlns="http://www.w3.org/2000/svg"><defs>
    <filter id="pjThreshStrong" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
      <feGaussianBlur stdDeviation="0.55" result="soft"/>
      <feColorMatrix in="soft" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 8 -3.2"/>
    </filter>
    <filter id="pjRedOnly" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"/></filter>
    <filter id="pjCyanOnly" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0"/></filter>
  </defs></svg>`;
  return wrap;
}

function typeHead(el, full, speed, track) {
  if (prefersReducedMotion() || !('IntersectionObserver' in window)) { el.textContent = full; return; }
  el.textContent = full.charAt(0);
  let timer = 0, dead = false;
  const io = new IntersectionObserver(es => {
    if (dead || !es.some(e => e.isIntersecting)) return;
    io.disconnect();
    let i = 1;
    (function step() {
      if (dead) return;
      i++;
      el.textContent = full.slice(0, i) + (i < full.length ? '█' : '');
      if (i < full.length) timer = setTimeout(step, speed);
    })();
  }, { threshold: 0, rootMargin: '0px 0px -12% 0px' });
  io.observe(el);
  track(() => { dead = true; io.disconnect(); clearTimeout(timer); });
}

function offscreen(w, hgt) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(hgt));
  return c;
}

/* free a canvas's backing store right away instead of waiting for GC */
function releaseCanvas(c) {
  if (!c) return;
  try { c.width = 0; c.height = 0; } catch (e) { /* ignore */ }
}

const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);

/* wobbly hand-drawn line from a to b */
function sketchLine(ctx, x1, y1, x2, y2, r, amp = 0.8) {
  const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 10));
  ctx.moveTo(x1 + (r() - .5) * amp, y1 + (r() - .5) * amp);
  for (let i = 1; i <= n; i++) {
    const k = i / n;
    ctx.lineTo(x1 + (x2 - x1) * k + (r() - .5) * amp, y1 + (y2 - y1) * k + (r() - .5) * amp);
  }
}
function sketchRect(ctx, x, y, w, hh, r, amp) {
  sketchLine(ctx, x, y, x + w, y, r, amp);
  sketchLine(ctx, x + w, y, x + w, y + hh, r, amp);
  sketchLine(ctx, x + w, y + hh, x, y + hh, r, amp);
  sketchLine(ctx, x, y + hh, x, y, r, amp);
}
function sketchCircle(ctx, cx, cy, rad, r, amp = 0.9, loops = 1.1) {
  const n = Math.max(10, Math.round(rad * 1.2));
  const a0 = r() * Math.PI * 2;
  for (let i = 0; i <= n * loops; i++) {
    const a = a0 + (i / n) * Math.PI * 2;
    const rr = rad + (r() - .5) * amp * 2;
    const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
}

/* ------------------------------------------------------------------ */
/* Stage: canvas sizing, visibility-gated 30fps loop, in-canvas RGB    */
/* split ghosts (red/cyan channel copies, screen-blended, ±1.2px)      */
/* ------------------------------------------------------------------ */
function makeCanvasStage(stage, card, art, track) {
  const canvas = h('canvas', 'pj-shot');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', art.label);
  stage.prepend(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  let dead = false;
  track(() => { dead = true; });
  const st = { hover: false, pr: 1, W: STAGE_W, H: STAGE_H };
  let tmpR = null, tmpC = null;
  const reduced = prefersReducedMotion();

  let sizedKey = '';
  function size(force) {
    const W = stage.clientWidth || STAGE_W, H = stage.clientHeight || STAGE_H, pr = pixelRatio(2);
    const key = W + 'x' + H + '@' + pr.toFixed(3);
    if (!force && key === sizedKey) return;   // nothing changed: keep the caches
    sizedKey = key;
    st.W = W; st.H = H; st.pr = pr;
    canvas.width = Math.round(st.W * st.pr);
    canvas.height = Math.round(st.H * st.pr);
    releaseCanvas(tmpR); releaseCanvas(tmpC);
    tmpR = offscreen(canvas.width, canvas.height);
    tmpC = offscreen(canvas.width, canvas.height);
    try { art.build && art.build(st); } catch (e) { /* keep going */ }
  }

  function ghosts(amount) {
    const w = canvas.width, hh = canvas.height, d = 1.2 * st.pr;
    const r = tmpR.getContext('2d'), c = tmpC.getContext('2d');
    if (!r || !c) return;
    for (const [t, col] of [[r, '#f00'], [c, '#0ff']]) {
      t.globalCompositeOperation = 'copy';
      t.drawImage(canvas, 0, 0);
      t.globalCompositeOperation = 'multiply';
      t.fillStyle = col;
      t.fillRect(0, 0, w, hh);
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = amount;
    ctx.drawImage(tmpR, d, 0);
    ctx.drawImage(tmpC, -d, 0);
    ctx.restore();
  }

  let lastT = 0;
  function render(t) {
    ctx.setTransform(st.pr, 0, 0, st.pr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    try { art.draw(ctx, t, st); } catch (e) { /* never break the loop */ }
    const g = art.ghosts ? art.ghosts(st) : 0;
    if (g > 0) ghosts(g);
  }

  size(true);
  // resize fires 'orphyne:rescale' continuously while dragging; rebuilding the
  // sprite/page caches every event is expensive, so settle first
  let rsT = 0;
  const onRescale = () => {
    clearTimeout(rsT);
    rsT = setTimeout(() => { if (dead) return; size(false); render(lastT); }, 140);
  };
  document.addEventListener('orphyne:rescale', onRescale);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (dead) return; size(true); render(lastT); }).catch(() => {});

  const onEnter = () => { st.hover = true; if (reduced) render(lastT); };
  const onLeave = () => { st.hover = false; if (reduced) render(lastT); };
  card.addEventListener('mouseenter', onEnter);
  card.addEventListener('mouseleave', onLeave);

  track(() => {
    document.removeEventListener('orphyne:rescale', onRescale);
    clearTimeout(rsT);
    card.removeEventListener('mouseenter', onEnter);
    card.removeEventListener('mouseleave', onLeave);
    try { art.release && art.release(); } catch (e) { /* ignore */ }
    releaseCanvas(tmpR); releaseCanvas(tmpC); tmpR = tmpC = null;
    releaseCanvas(canvas);
  });

  if (reduced) { lastT = art.still || 1.6; render(lastT); return; }
  let acc = 1;
  const loop = visibleLoop(stage, (t, dt) => {
    if (dead) return;
    acc += dt;
    if (acc < 1 / 30) return;
    acc = 0;
    lastT = t;
    render(t);
  });
  track(() => loop.stop());
}

/* ------------------------------------------------------------------ */
/* P/01 — red poster, bold type, rocking wheel + rubber-hose mascot,   */
/* ticker. Hover = hard-cut swap to the cream/ink variant.             */
/* ------------------------------------------------------------------ */
function posterArt(copy) {
  let grain = null;
  return {
    label: copy.name,
    still: 1.2,
    ghosts: () => 0.26,
    release() { if (grain) grain.forEach(releaseCanvas); grain = null; },
    build(st) {
      // a few grain/dust frames, cycled at 12fps (old film feel)
      if (grain) grain.forEach(releaseCanvas);
      grain = [];
      for (let k = 0; k < 4; k++) {
        const c = offscreen(st.W * st.pr, st.H * st.pr), g = c.getContext('2d');
        const r = rng(91 + k * 17);
        g.scale(st.pr, st.pr);
        for (let i = 0; i < 260; i++) {
          g.fillStyle = r() < .5 ? 'rgba(0,0,0,.35)' : 'rgba(255,255,255,.25)';
          const s = r() * 1.3 + .3;
          g.fillRect(r() * st.W, r() * st.H, s, s);
        }
        if (r() < .7) {
          g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = .6;
          const x = r() * st.W;
          g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - .5) * 6, st.H); g.stroke();
        }
        grain.push(c);
      }
    },
    draw(ctx, t, st) {
      const { W, H } = st;
      const alt = st.hover && !MEDIA.p01.src;
      const bg = alt ? '#ebe1cb' : '#e2462b';
      const ink = alt ? '#141210' : '#f3ede2';
      const shade = alt ? '#d8301b' : '#1b0e0a';
      const line = '#120a08';
      const step = Math.floor(t * 12);            // 12fps "on twos" for the cartoon bits
      const jr = rng(step * 31 + 7);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      const lg = ctx.createRadialGradient(W * .3, H * .45, 10, W * .4, H * .5, W * .75);
      lg.addColorStop(0, 'rgba(255,255,255,.10)');
      lg.addColorStop(1, 'rgba(0,0,0,.28)');
      ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);

      // top nav strip
      ctx.fillStyle = ink;
      ctx.font = `700 7px ${F_MONO}`;
      ctx.textBaseline = 'top';
      ctx.fillText(BRAND.name + BRAND.mark, 12, 10);
      ctx.font = `5px ${F_BODY}`;
      ['SHOP', 'LOOKBOOK', 'CONTACT'].forEach((s, i) => ctx.fillText(s, 120 + i * 34, 11));
      ctx.strokeStyle = ink; ctx.lineWidth = 1;
      ctx.strokeRect(W - 64, 8, 50, 16);
      ctx.fillStyle = (step % 12 < 6) ? shade : ink;
      ctx.fillRect(W - 60, 14, 4, 4);
      ctx.fillStyle = ink;
      ctx.font = `700 5.5px ${F_MONO}`;
      ctx.fillText(copy.badge, W - 52, 13);

      // big poster type with hard drop shadow, slight boil
      ctx.font = `64px ${F_DISPLAY}`;
      ctx.textBaseline = 'alphabetic';
      copy.lines.forEach((s, i) => {
        const x = 22 + (jr() - .5) * .8, y = 88 + i * 56 + (jr() - .5) * .8;
        ctx.fillStyle = shade; ctx.fillText(s, x + 3.5, y + 3.5);
        ctx.fillStyle = ink; ctx.fillText(s, x, y);
      });

      // ship-style wheel, rocking
      const cx = 352, cy = 122, R = 76;
      const ang = Math.sin(t * 1.3) * .55 + t * .15;
      ctx.save();
      ctx.translate(cx + (jr() - .5) * .6, cy + (jr() - .5) * .6);
      ctx.rotate(ang);
      ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        ctx.save(); ctx.rotate(a);
        ctx.strokeStyle = line; ctx.lineWidth = 9;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R + 16, 0); ctx.stroke();
        ctx.strokeStyle = '#f1ede6'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R + 15, 0); ctx.stroke();
        ctx.fillStyle = '#f1ede6'; ctx.strokeStyle = line; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(R + 18, 0, 7, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      ctx.lineWidth = 15; ctx.strokeStyle = line;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 11; ctx.strokeStyle = '#ebe6dc';
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(0,0,0,.45)';
      ctx.beginPath(); ctx.arc(0, 0, R - 2, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ebe6dc'; ctx.strokeStyle = line; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = line;
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // rubber-hose star mascot, squash & stretch, in front of the wheel
      const bounce = Math.abs(Math.sin(t * 2.6));
      const mx = 418, my = 196 - bounce * 16;
      const sq = 1 + (1 - bounce) * .12;
      ctx.save();
      ctx.translate(mx, my);
      ctx.scale(sq, 2 - sq);
      ctx.rotate(Math.sin(t * 2.6) * .12);
      // arms reaching to the wheel
      ctx.strokeStyle = line; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-14, -6); ctx.quadraticCurveTo(-40, -40, -56, -52); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(14, -6); ctx.quadraticCurveTo(26, -30, 16, -50); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(-57, -53, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(16, -52, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // legs + shoes
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-8, 22); ctx.lineTo(-14, 44); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8, 22); ctx.lineTo(16, 44); ctx.stroke();
      ctx.fillStyle = line;
      ctx.beginPath(); ctx.ellipse(-18, 46, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(20, 46, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
      // star body
      ctx.fillStyle = alt ? '#e2462b' : '#151010';
      ctx.strokeStyle = line; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 13 : 28;
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr + 2);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // pie-cut eyes + grin
      for (const ex of [-6, 6]) {
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.ellipse(ex, -3, 4.2, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.moveTo(ex + 1, 0); ctx.ellipse(ex + 1, 0, 2.2, 3.4, 0, -.4, Math.PI * 1.75); ctx.fill();
      }
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 7, 6, .2, Math.PI - .2); ctx.stroke();
      ctx.restore();

      // ticker band
      const ty = H - 17;
      ctx.fillStyle = alt ? '#141210' : '#1a0c08';
      ctx.fillRect(0, ty, W, 13);
      ctx.fillStyle = alt ? '#ebe1cb' : '#f0d6c8';
      ctx.font = `700 5.6px ${F_MONO}`;
      ctx.textBaseline = 'middle';
      const tk = (BRAND.name + ' ' + copy.ticker);
      const tw = ctx.measureText(tk).width || 300;
      let x = -((t * 22) % tw);
      for (; x < W; x += tw) ctx.fillText(tk, x, ty + 6.8);

      // film grain
      if (grain && grain.length) {
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(grain[step % grain.length], 0, 0);
        ctx.restore();
      }
      // gate flicker
      ctx.fillStyle = `rgba(0,0,0,${.03 + jr() * .05})`;
      ctx.fillRect(0, 0, W, H);
    },
  };
}

/* ------------------------------------------------------------------ */
/* P/02 — dark-fantasy game UI: violet moon, hooded figure, 6x5 reel   */
/* grid that spins, lands a cluster win, arcs lightning, counts up.    */
/* ------------------------------------------------------------------ */
function slotArt(copy) {
  const COLS = 6, ROWS = 5, CW = 36, CH = 38, GX = 140, GY = 30;
  const CYCLE = 5.2;
  let bg = null, syms = null, wins = null;

  function drawSymbol(g, k, w, hh, win) {
    g.save();
    g.translate(w / 2, hh / 2);
    const main = win ? '#ffffff' : ['#7f5bd6', '#b33a6b', '#4f8fd6', '#c79a3c', '#9a9ab8', '#6ad0c0'][k];
    g.fillStyle = win ? '#f2a9d4' : '#140c22';
    g.fillRect(-w / 2 + 1, -hh / 2 + 1, w - 2, hh - 2);
    if (win) {
      g.strokeStyle = '#fff'; g.lineWidth = 1.4;
      g.strokeRect(-w / 2 + 2, -hh / 2 + 2, w - 4, hh - 4);
      g.fillStyle = '#d06aa5';
      g.fillRect(-w / 2 + 4, -hh / 2 + 4, w - 8, hh - 8);
    } else {
      g.strokeStyle = 'rgba(160,120,255,.18)'; g.lineWidth = 1;
      g.strokeRect(-w / 2 + 1.5, -hh / 2 + 1.5, w - 3, hh - 3);
    }
    g.fillStyle = main; g.strokeStyle = main; g.lineWidth = 2;
    switch (k) {
      case 0: // gem
        g.beginPath(); g.moveTo(0, -11); g.lineTo(9, -2); g.lineTo(0, 11); g.lineTo(-9, -2); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.moveTo(0, -11); g.lineTo(4, -2); g.lineTo(-4, -2); g.closePath(); g.fill();
        break;
      case 1: // crescent
        g.beginPath(); g.arc(0, 0, 10, 0, Math.PI * 2); g.fill();
        g.globalCompositeOperation = 'destination-out';
        g.beginPath(); g.arc(4, -3, 8.5, 0, Math.PI * 2); g.fill();
        g.globalCompositeOperation = 'source-over';
        break;
      case 2: // eye
        g.beginPath(); g.ellipse(0, 0, 11, 6, 0, 0, Math.PI * 2); g.stroke();
        g.beginPath(); g.arc(0, 0, 3.5, 0, Math.PI * 2); g.fill();
        break;
      case 3: // crown
        g.beginPath(); g.moveTo(-10, 7); g.lineTo(-10, -5); g.lineTo(-5, 1); g.lineTo(0, -8); g.lineTo(5, 1); g.lineTo(10, -5); g.lineTo(10, 7); g.closePath(); g.fill();
        break;
      case 4: // rune letter
        g.font = `700 20px ${F_MONO}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('K', 0, 1);
        break;
      default: // rune circle
        g.beginPath(); g.arc(0, 0, 9, 0, Math.PI * 2); g.stroke();
        g.beginPath(); g.moveTo(0, -9); g.lineTo(0, 9); g.moveTo(-6, -3); g.lineTo(6, 3); g.stroke();
    }
    if (win) { // a little portrait face in the winning frame
      g.fillStyle = 'rgba(40,10,40,.55)';
      g.beginPath(); g.arc(0, -hh / 2 + 9, 3, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  }

  function cycleData(n) {
    const r = rng(1000 + n * 7919);
    const grid = [];
    for (let c = 0; c < COLS; c++) { grid.push([]); for (let rr = 0; rr < ROWS; rr++) grid[c].push(Math.floor(r() * 6)); }
    // a connected cluster of 6-8 cells
    const cl = [];
    let c0 = 1 + Math.floor(r() * 3), r0 = 1 + Math.floor(r() * 3);
    const seen = new Set();
    const target = 6 + Math.floor(r() * 3);
    let guard = 0;
    while (cl.length < target && guard++ < 60) {
      const key = c0 + ',' + r0;
      if (!seen.has(key)) { seen.add(key); cl.push([c0, r0]); }
      const d = Math.floor(r() * 4);
      c0 = Math.max(0, Math.min(COLS - 1, c0 + (d === 0 ? 1 : d === 1 ? -1 : 0)));
      r0 = Math.max(0, Math.min(ROWS - 1, r0 + (d === 2 ? 1 : d === 3 ? -1 : 0)));
    }
    return { grid, cl, win: (copy.win * (0.5 + r())).toFixed(2), seen };
  }

  return {
    label: copy.name,
    still: 3.2,
    ghosts: st => (st.hover && !MEDIA.p02.src ? 0.26 : 0),
    release() {
      releaseCanvas(bg); bg = null;
      if (syms) syms.forEach(releaseCanvas);
      if (wins) wins.forEach(releaseCanvas);
      syms = wins = null;
    },
    build(st) {
      const { W, H, pr } = st;
      this.release();
      bg = offscreen(W * pr, H * pr);
      const g = bg.getContext('2d');
      g.scale(pr, pr);
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#0b0716'); sky.addColorStop(.6, '#1d1030'); sky.addColorStop(1, '#0a0610');
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      // moon
      const mg = g.createRadialGradient(W - 70, 58, 4, W - 70, 58, 90);
      mg.addColorStop(0, 'rgba(190,140,255,.55)'); mg.addColorStop(.35, 'rgba(120,60,200,.22)'); mg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = mg; g.fillRect(0, 0, W, H);
      g.fillStyle = '#cdb5ff'; g.beginPath(); g.arc(W - 70, 58, 24, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(80,40,140,.35)';
      [[-6, -5, 5], [7, 6, 4], [-3, 10, 3]].forEach(([dx, dy, rr]) => { g.beginPath(); g.arc(W - 70 + dx, 58 + dy, rr, 0, Math.PI * 2); g.fill(); });
      // castle / spires silhouette
      const r = rng(55);
      g.fillStyle = '#07040d';
      g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 8) {
        const sp = r() < .18 ? 30 + r() * 40 : 8 + r() * 14;
        g.lineTo(x, H - 30 - sp); g.lineTo(x + 4, H - 30 - sp - (sp > 30 ? 10 : 0)); g.lineTo(x + 8, H - 30 - sp * .6);
      }
      g.lineTo(W, H); g.closePath(); g.fill();
      // hooded figure (left)
      g.fillStyle = '#05030a';
      g.beginPath();
      g.moveTo(20, H); g.bezierCurveTo(22, 150, 40, 70, 78, 52); g.bezierCurveTo(110, 66, 124, 150, 128, H); g.closePath(); g.fill();
      g.fillStyle = '#d9d2e8'; // face
      g.beginPath(); g.ellipse(76, 92, 13, 17, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#0d0716'; // hair fringe
      g.beginPath(); g.moveTo(58, 92); g.bezierCurveTo(60, 66, 94, 66, 94, 92); g.lineTo(88, 80); g.lineTo(76, 86); g.lineTo(66, 80); g.closePath(); g.fill();
      g.fillStyle = '#291a3e'; // collar / armour
      g.beginPath(); g.moveTo(52, 128); g.lineTo(100, 128); g.lineTo(112, H); g.lineTo(40, H); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(170,120,255,.35)'; g.lineWidth = 1;
      for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(56 + i * 2, 140 + i * 18); g.lineTo(98 - i * 2, 140 + i * 18); g.stroke(); }
      // reel frame
      g.fillStyle = 'rgba(8,4,16,.92)';
      g.fillRect(GX - 6, GY - 6, COLS * CW + 12, ROWS * CH + 12);
      g.strokeStyle = '#6c4bb0'; g.lineWidth = 1.4;
      g.strokeRect(GX - 6, GY - 6, COLS * CW + 12, ROWS * CH + 12);
      g.strokeStyle = 'rgba(200,170,255,.3)'; g.lineWidth = .6;
      g.strokeRect(GX - 3, GY - 3, COLS * CW + 6, ROWS * CH + 6);
      // right-hand controls
      const bx = W - 54;
      g.fillStyle = 'rgba(15,8,28,.9)'; g.strokeStyle = '#8b6bd0'; g.lineWidth = 1.2;
      g.beginPath(); g.arc(bx, 150, 14, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(bx, 176); g.lineTo(bx + 16, 192); g.lineTo(bx, 208); g.lineTo(bx - 16, 192); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#e8e0ff'; g.font = `700 7px ${F_MONO}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(copy.spins, bx, 192);
      g.font = `700 6.5px ${F_MONO}`;
      g.fillText(copy.bet, bx, 222);
      // logo
      g.font = `30px ${F_SCRIPT}`;
      g.fillStyle = 'rgba(140,100,255,.35)'; g.fillText(copy.logo, W - 58, 34);
      g.fillStyle = '#c9b2ff'; g.fillText(copy.logo, W - 59, 33);
      // balance
      g.textAlign = 'left';
      g.font = `5px ${F_BODY}`; g.fillStyle = '#9a8cb8'; g.fillText('BALANCE', 14, H - 22);
      g.font = `700 7px ${F_MONO}`; g.fillStyle = '#efe8ff'; g.fillText(copy.balance, 14, H - 13);

      // symbol sprites (normal + win)
      syms = []; wins = [];
      for (let k = 0; k < 6; k++) {
        const a = offscreen(CW * pr, CH * pr), ag = a.getContext('2d'); ag.scale(pr, pr); drawSymbol(ag, k, CW, CH, false); syms.push(a);
        const b = offscreen(CW * pr, CH * pr), bg2 = b.getContext('2d'); bg2.scale(pr, pr); drawSymbol(bg2, k, CW, CH, true); wins.push(b);
      }
    },
    draw(ctx, t, st) {
      const { W, H } = st;
      if (!bg || !syms) return;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bg, 0, 0); ctx.restore();

      const n = Math.floor(t / CYCLE), ph = t - n * CYCLE;
      const cur = cycleData(n), prev = cycleData(n - 1);
      const spinEnd = c => 0.55 + c * 0.12;
      ctx.save();
      ctx.beginPath(); ctx.rect(GX, GY, COLS * CW, ROWS * CH); ctx.clip();
      for (let c = 0; c < COLS; c++) {
        const x = GX + c * CW;
        if (ph < spinEnd(c)) {
          // spinning column: symbols race downward, blurred by thin repeats
          const off = (ph * 900 + c * 47) % CH;
          for (let rr = -1; rr < ROWS + 1; rr++) {
            const k = (rr + Math.floor(ph * 24) + c * 3 + 60) % 6;
            ctx.globalAlpha = .55;
            ctx.drawImage(syms[k], x, GY + rr * CH + off, CW, CH);
            ctx.globalAlpha = .25;
            ctx.drawImage(syms[k], x, GY + rr * CH + off - 9, CW, CH);
          }
          ctx.globalAlpha = 1;
        } else {
          const land = Math.min(1, (ph - spinEnd(c)) / .12);
          const bounce = (1 - land) * 6;
          for (let rr = 0; rr < ROWS; rr++) {
            const isWin = ph > 1.45 && ph < CYCLE - .25 && cur.seen.has(c + ',' + rr);
            const flash = isWin && Math.floor(ph * 6) % 2 === 0 ? 1 : .88;
            ctx.globalAlpha = isWin ? flash : (ph > 1.45 ? .55 : 1);
            ctx.drawImage(isWin ? wins[cur.grid[c][rr]] : syms[cur.grid[c][rr]], x, GY + rr * CH + bounce, CW, CH);
          }
          ctx.globalAlpha = 1;
        }
      }
      ctx.restore();

      // lightning arcs between consecutive winning cells
      const showWin = ph > 1.45 && ph < CYCLE - .25;
      if (showWin) {
        const jr = rng(Math.floor(t * 14) + 3);
        const pts = cur.cl.map(([c, rr]) => [GX + c * CW + CW / 2, GY + rr * CH + CH / 2]);
        for (const [w, col] of [[3.2, 'rgba(170,110,255,.35)'], [1, '#f6eeff']]) {
          ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineJoin = 'round';
          ctx.beginPath();
          for (let i = 0; i < pts.length - 1; i++) {
            const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
            const jr2 = rng(Math.floor(t * 14) * 13 + i);
            ctx.moveTo(x1, y1);
            for (let s = 1; s < 5; s++) {
              const k = s / 5;
              ctx.lineTo(x1 + (x2 - x1) * k + (jr2() - .5) * 9, y1 + (y2 - y1) * k + (jr2() - .5) * 9);
            }
            ctx.lineTo(x2, y2);
          }
          ctx.stroke();
        }
        // random stray branch
        if (jr() < .5 && pts.length) {
          const [sx, sy] = pts[Math.floor(jr() * pts.length)];
          ctx.strokeStyle = 'rgba(230,210,255,.8)'; ctx.lineWidth = .7;
          ctx.beginPath(); ctx.moveTo(sx, sy);
          let x = sx, y = sy;
          for (let s = 0; s < 4; s++) { x += (jr() - .5) * 22; y += (jr() - .5) * 22; ctx.lineTo(x, y); }
          ctx.stroke();
        }
      }

      // win readouts
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const winVal = showWin ? (Math.min(1, (ph - 1.45) / 1.2) * cur.win).toFixed(2) : (ph < 1.45 ? prev.win : cur.win);
      ctx.font = `700 9px ${F_MONO}`; ctx.fillStyle = '#efe6ff';
      ctx.fillText(ph < 1.45 ? '0.00' : String(winVal), GX + COLS * CW / 2, GY - 15);
      ctx.font = `700 8px ${F_MONO}`;
      ctx.fillStyle = showWin ? '#ffffff' : '#bfb0dc';
      ctx.fillText(`TOTAL WIN ${showWin ? winVal : '0.00'}`, GX + COLS * CW / 2, GY + ROWS * CH + 15);
      if (showWin) {
        ctx.font = `700 13px ${F_MONO}`;
        ctx.fillStyle = `rgba(255,190,230,${.6 + .4 * Math.sin(t * 8)})`;
        ctx.fillText(`${Math.max(2, cur.cl.length - 3)}X`, GX + COLS * CW / 2 - 50, GY + ROWS * CH - 14);
      }
      // spin button arrows rotate while spinning
      const bx = W - 54;
      ctx.save(); ctx.translate(bx, 150); ctx.rotate(ph < 1.2 ? ph * 10 : 0);
      ctx.strokeStyle = '#e8e0ff'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, 0, 7, .3, Math.PI - .3); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 7, Math.PI + .3, -.3); ctx.stroke();
      ctx.restore();
      // figure's eyes glow
      ctx.fillStyle = `rgba(190,120,255,${.6 + .4 * Math.sin(t * 2.2)})`;
      ctx.fillRect(69, 90, 4, 2); ctx.fillRect(80, 90, 4, 2);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    },
  };
}

/* ------------------------------------------------------------------ */
/* P/03 — the reel: a 10 s walk through a hand-drawn blue sketchbook   */
/* page (boiling ink, three pre-rendered boil frames), fixed player    */
/* bar and a moving cursor.                                            */
/* ------------------------------------------------------------------ */
function sketchArt(copy) {
  const PAGES = 3, LOOP = 10;
  let pages = null;
  const BLUE = '#2c3fd4', INK = '#0c1250', PAPER = '#f4f1ff', PINK = '#ff6fae';

  function paint(g, W, H, seed) {
    const r = rng(seed);
    const HV = H * PAGES;
    g.fillStyle = BLUE; g.fillRect(0, 0, W, HV);
    // paper fibres
    g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = .5;
    for (let i = 0; i < 160; i++) { const x = r() * W, y = r() * HV; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + r() * 10, y + (r() - .5) * 2); g.stroke(); }
    // scribbled clouds with hatching
    const clouds = [[300, 40, 70], [440, 120, 46], [90, 210, 52], [380, 330, 64], [120, 440, 50], [460, 520, 52], [250, 640, 70], [60, 720, 40]];
    for (const [cx, cy, s] of clouds) {
      g.save();
      g.beginPath();
      for (let k = 0; k < 5; k++) g.arc(cx + (k - 2) * s * .32, cy + Math.sin(k * 1.7) * s * .12, s * (.26 + (k % 2) * .08), 0, Math.PI * 2);
      g.clip();
      g.strokeStyle = 'rgba(230,235,255,.55)'; g.lineWidth = .7;
      g.beginPath();
      for (let x = cx - s * 1.2; x < cx + s * 1.2; x += 3) sketchLine(g, x, cy - s * .6, x + s * .5, cy + s * .6, r, 1.2);
      g.stroke();
      g.restore();
      g.strokeStyle = PAPER; g.lineWidth = 1.1;
      g.beginPath();
      for (let k = 0; k < 5; k++) sketchCircle(g, cx + (k - 2) * s * .32, cy + Math.sin(k * 1.7) * s * .12, s * (.26 + (k % 2) * .08), r, 1, .55);
      g.stroke();
    }
    // left icon rail doodles
    g.strokeStyle = PAPER; g.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      const y = 30 + i * 84;
      g.beginPath();
      if (i % 3 === 0) { sketchRect(g, 10, y, 20, 14, r, 1); sketchLine(g, 14, y - 6, 20, y, r, .6); sketchLine(g, 26, y - 6, 20, y, r, .6); }
      else if (i % 3 === 1) { sketchCircle(g, 20, y + 7, 8, r, .9, 1); sketchLine(g, 20, y + 15, 20, y + 24, r, .6); }
      else { sketchLine(g, 10, y + 14, 20, y, r, .8); sketchLine(g, 20, y, 30, y + 14, r, .8); sketchLine(g, 30, y + 14, 10, y + 14, r, .8); }
      g.stroke();
    }

    // --- page 1: big pink title + MAKING OF window + doodled fridge-bot ---
    g.save();
    g.font = `78px ${F_DISPLAY}`;
    g.textBaseline = 'alphabetic';
    g.lineJoin = 'round';
    const tx = 52 + (r() - .5), ty = 96 + (r() - .5);
    g.fillStyle = INK; g.fillText(copy.title, tx + 4, ty + 4);
    g.strokeStyle = INK; g.lineWidth = 5; g.strokeText(copy.title, tx, ty);
    g.fillStyle = PINK; g.fillText(copy.title, tx, ty);
    // hand-drawn hatch highlights inside the letters
    g.save();
    g.beginPath(); g.rect(tx, ty - 34, 400, 14); g.clip();
    g.fillStyle = 'rgba(255,255,255,.28)'; g.fillText(copy.title, tx, ty);
    g.restore();
    g.restore();

    // window
    const wx = 60, wy = 124, ww = 168, wh = 104;
    g.fillStyle = 'rgba(8,12,60,.5)'; g.fillRect(wx + 4, wy + 4, ww, wh);
    g.fillStyle = PAPER; g.fillRect(wx, wy, ww, wh);
    g.strokeStyle = INK; g.lineWidth = 1.2; g.beginPath(); sketchRect(g, wx, wy, ww, wh, r, .7); g.stroke();
    g.fillStyle = '#d7d4ee'; g.fillRect(wx + 1, wy + 1, ww - 2, 9);
    g.fillStyle = INK; g.font = `5px ${F_MONO}`; g.textBaseline = 'middle'; g.fillText(BRAND.name + '.EXE', wx + 5, wy + 5.5);
    [0, 1, 2].forEach(i => g.strokeRect(wx + ww - 24 + i * 7, wy + 2.5, 5, 5));
    g.font = `22px ${F_DISPLAY}`; g.textBaseline = 'alphabetic'; g.fillText(copy.window, wx + 10, wy + 34);
    g.strokeStyle = PINK; g.lineWidth = 2; g.beginPath(); sketchLine(g, wx + 10, wy + 38, wx + 76, wy + 37, r, .8); g.stroke();
    for (let i = 0; i < 6; i++) {
      const lw = 60 + r() * 80;
      g.fillStyle = i === 1 ? 'rgba(255,111,174,.55)' : 'rgba(12,18,80,.35)';
      g.fillRect(wx + 10, wy + 46 + i * 7, lw, 2.4);
    }
    g.fillStyle = PINK; g.fillRect(wx + 10, wy + wh - 16, 92, 11);
    g.strokeStyle = INK; g.lineWidth = .8; g.strokeRect(wx + 10, wy + wh - 16, 92, 11);
    g.fillStyle = INK; g.font = `700 5px ${F_MONO}`; g.textBaseline = 'middle'; g.fillText('▶ ' + copy.button, wx + 15, wy + wh - 10.3);
    g.textBaseline = 'alphabetic';

    // fridge-bot doodle (right)
    g.strokeStyle = PAPER; g.lineWidth = 1.2;
    g.fillStyle = 'rgba(244,241,255,.12)';
    g.beginPath(); sketchRect(g, 340, 150, 64, 92, r, 1.1); g.fill(); g.stroke();
    g.beginPath(); sketchLine(g, 340, 186, 404, 186, r, .8); sketchLine(g, 396, 160, 396, 176, r, .4); sketchLine(g, 396, 194, 396, 214, r, .4); g.stroke();
    g.beginPath(); sketchCircle(g, 372, 120, 12, r, .8, 1); g.stroke();
    g.beginPath(); sketchLine(g, 372, 132, 372, 150, r, .6); sketchLine(g, 366, 100, 372, 108, r, .6); g.stroke();
    g.strokeStyle = 'rgba(230,235,255,.4)'; g.lineWidth = .6; g.beginPath();
    for (let y = 192; y < 240; y += 3) sketchLine(g, 342, y, 362, y - 6, r, .5);
    g.stroke();
    // flying fish
    g.fillStyle = PAPER; g.beginPath(); g.ellipse(372, 70, 9, 4, -.1, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(362, 70); g.lineTo(355, 65); g.lineTo(355, 75); g.closePath(); g.fill();

    // --- page 2: holo poster cards + TV ---
    const p2 = H;
    g.fillStyle = PAPER; g.font = `36px ${F_DISPLAY}`; g.fillText(copy.cards, 60, p2 + 54);
    g.strokeStyle = PINK; g.lineWidth = 2; g.beginPath(); sketchLine(g, 60, p2 + 60, 180, p2 + 58, r, 1); g.stroke();
    for (let i = 0; i < 3; i++) {
      g.save();
      g.translate(110 + i * 92, p2 + 150);
      g.rotate((i - 1) * .14);
      const hg = g.createLinearGradient(-34, -50, 34, 50);
      hg.addColorStop(0, '#ff9ccc'); hg.addColorStop(.35, '#a0f0ff'); hg.addColorStop(.7, '#d6b0ff'); hg.addColorStop(1, '#ffd58a');
      g.fillStyle = 'rgba(8,12,60,.5)'; g.fillRect(-31, -45, 68, 98);
      g.fillStyle = hg; g.fillRect(-34, -49, 68, 98);
      g.strokeStyle = INK; g.lineWidth = 1.2; g.beginPath(); sketchRect(g, -34, -49, 68, 98, r, .7); g.stroke();
      g.fillStyle = INK; g.beginPath(); sketchCircle(g, 0, -8, 16, r, .8, 1); g.fill();
      g.fillStyle = PAPER; g.fillRect(-8, -12, 4, 4); g.fillRect(4, -12, 4, 4);
      g.fillStyle = INK; g.font = `700 6px ${F_MONO}`; g.textAlign = 'center'; g.fillText('NO.0' + (i + 1), 0, 38);
      g.textAlign = 'left';
      g.restore();
    }
    // TV
    g.strokeStyle = PAPER; g.lineWidth = 1.3;
    g.beginPath(); sketchRect(g, 380, p2 + 110, 80, 62, r, 1); sketchRect(g, 388, p2 + 118, 54, 46, r, .8);
    sketchLine(g, 405, p2 + 110, 392, p2 + 92, r, .6); sketchLine(g, 415, p2 + 110, 432, p2 + 94, r, .6); g.stroke();
    g.fillStyle = 'rgba(255,111,174,.6)'; g.fillRect(390, p2 + 120, 50, 42);

    // --- page 3: flight board + duo play cabinet ---
    const p3 = H * 2;
    g.fillStyle = '#0a0d2e'; g.fillRect(56, p3 + 30, 250, 160);
    g.strokeStyle = PAPER; g.lineWidth = 1.2; g.beginPath(); sketchRect(g, 56, p3 + 30, 250, 160, r, .8); g.stroke();
    g.fillStyle = '#ffd04a'; g.font = `700 10px ${F_MONO}`; g.fillText(copy.board, 68, p3 + 50);
    g.font = `700 7px ${F_MONO}`;
    copy.rows.forEach((row, i) => {
      const y = p3 + 74 + i * 22;
      g.fillStyle = '#161b4a'; g.fillRect(64, y - 9, 234, 15);
      g.fillStyle = '#f2f0ff'; g.fillText(row[0], 70, y + 1);
      g.fillText(row[1], 170, y + 1);
      g.fillStyle = row[2] === 'DELAYED' ? PINK : '#7dffb0'; g.fillText(row[2], 230, y + 1);
    });
    // arcade cabinet
    g.fillStyle = 'rgba(244,241,255,.12)'; g.strokeStyle = PAPER; g.lineWidth = 1.2;
    g.beginPath(); sketchRect(g, 350, p3 + 40, 96, 150, r, 1.1); g.fill(); g.stroke();
    g.fillStyle = '#0a0d2e'; g.fillRect(360, p3 + 64, 76, 56);
    g.fillStyle = PINK; g.font = `20px ${F_DISPLAY}`; g.fillText(copy.duo, 362, p3 + 58);
    g.fillStyle = '#7dffb0'; for (let i = 0; i < 6; i++) g.fillRect(368 + i * 6, p3 + 92, 5, 5);
    g.fillStyle = PINK; for (let i = 0; i < 4; i++) g.fillRect(420 - i * 6, p3 + 104, 5, 5);
    g.strokeStyle = PAPER; g.beginPath(); sketchCircle(g, 378, p3 + 150, 6, r, .6, 1); sketchCircle(g, 418, p3 + 150, 6, r, .6, 1); g.stroke();
  }

  return {
    label: copy.name,
    still: 1.4,
    ghosts: () => 0,
    release() { if (pages) pages.forEach(releaseCanvas); pages = null; },
    build(st) {
      const { W, H, pr } = st;
      if (pages) pages.forEach(releaseCanvas);
      pages = [];
      for (let k = 0; k < 3; k++) {
        const c = offscreen(W * pr, H * PAGES * pr), g = c.getContext('2d');
        if (!g) continue;
        g.scale(pr, pr);
        paint(g, W, H, 400 + k * 101);
        pages.push(c);
      }
    },
    draw(ctx, t, st) {
      const { W, H, pr } = st;
      if (!pages || !pages.length) return;
      const lt = t % LOOP;
      // camera: hold, glide, hold, glide, hold, cut back
      const stops = [[0, 0], [2.2, 0], [3.2, H], [5.6, H], [6.6, H * 2], [9.6, H * 2]];
      let cy = H * 2;
      for (let i = 0; i < stops.length - 1; i++) {
        const [t0, y0] = stops[i], [t1, y1] = stops[i + 1];
        if (lt >= t0 && lt < t1) { cy = y0 + (y1 - y0) * ease((lt - t0) / (t1 - t0)); break; }
      }
      if (lt >= 9.6) cy = 0;
      const boil = pages[Math.floor(t * 8) % pages.length];
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(boil, 0, Math.round(cy * pr), boil.width, Math.round(H * pr), 0, 0, boil.width, Math.round(H * pr));
      ctx.restore();

      // floating fish swims across the top
      const fx = ((t * 40) % (W + 60)) - 30, fy = 30 + Math.sin(t * 2) * 6;
      ctx.fillStyle = '#f4f1ff';
      ctx.beginPath(); ctx.ellipse(fx, fy, 7, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(fx - 7, fy); ctx.lineTo(fx - 12, fy - 4); ctx.lineTo(fx - 12, fy + 4); ctx.closePath(); ctx.fill();

      // right tool rail
      ctx.strokeStyle = 'rgba(244,241,255,.8)'; ctx.lineWidth = .8;
      for (let i = 0; i < 4; i++) ctx.strokeRect(W - 16, 26 + i * 18, 9, 9);

      // cursor
      const cx = 150 + Math.sin(lt * .9) * 110 + Math.sin(lt * 2.3) * 20, cyy = 120 + Math.cos(lt * .7) * 60;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = .8;
      ctx.beginPath(); ctx.moveTo(cx, cyy); ctx.lineTo(cx, cyy + 11); ctx.lineTo(cx + 3, cyy + 8); ctx.lineTo(cx + 5.5, cyy + 12.5); ctx.lineTo(cx + 7, cyy + 11.8); ctx.lineTo(cx + 4.6, cyy + 7.4); ctx.lineTo(cx + 8, cyy + 7.4); ctx.closePath(); ctx.fill(); ctx.stroke();

      // player bar
      const by = H - 16;
      ctx.fillStyle = 'rgba(14,16,40,.92)'; ctx.fillRect(14, by, W - 28, 12);
      ctx.strokeStyle = 'rgba(244,241,255,.35)'; ctx.strokeRect(14.5, by + .5, W - 29, 11);
      ctx.fillStyle = '#f4f1ff';
      ctx.beginPath(); ctx.moveTo(22, by + 3); ctx.lineTo(22, by + 9); ctx.lineTo(27, by + 6); ctx.closePath(); ctx.fill();
      ctx.font = `5px ${F_MONO}`; ctx.textBaseline = 'middle';
      const sec = Math.floor(lt);
      ctx.fillText(`00:0${sec} / 00:10`, 34, by + 6.3);
      const px0 = 90, pw = W - 160;
      ctx.fillStyle = 'rgba(244,241,255,.2)'; ctx.fillRect(px0, by + 5, pw, 2);
      ctx.fillStyle = '#ff6fae'; ctx.fillRect(px0, by + 5, pw * (lt / LOOP), 2);
      ctx.fillStyle = '#f4f1ff'; ctx.fillRect(px0 + pw * (lt / LOOP) - 1.5, by + 3.5, 3, 5);
      ctx.fillText('REEL', W - 60, by + 6.3);
      ctx.textBaseline = 'alphabetic';
    },
  };
}

/* ------------------------------------------------------------------ */
/* real-media variants (used only when MEDIA.*.src is set)             */
/* ------------------------------------------------------------------ */
function mountImage(stage, card, src, alt, hoverSrc, track) {
  const img = h('img', 'pj-shot');
  img.alt = alt; img.decoding = 'async'; img.loading = 'lazy';
  img.src = src;
  stage.prepend(img);
  stage.classList.add('has-src');
  const setShot = s => card.style.setProperty('--shot', `url("${s}")`);
  setShot(src);
  if (hoverSrc) {
    const pre = new Image(); pre.src = hoverSrc;
    // instant hard-cut swap, no transition
    const onEnter = () => { img.src = hoverSrc; setShot(hoverSrc); };
    const onLeave = () => { img.src = src; setShot(src); };
    card.addEventListener('mouseenter', onEnter);
    card.addEventListener('mouseleave', onLeave);
    track(() => {
      card.removeEventListener('mouseenter', onEnter);
      card.removeEventListener('mouseleave', onLeave);
      pre.removeAttribute('src');
    });
  }
}

function mountReelVideo(stage, src, poster, label, track) {
  const v = h('video', 'pj-shot pj-vid');
  v.muted = true; v.loop = true; v.playsInline = true;
  v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
  v.preload = 'none';
  if (poster) v.poster = poster;
  v.setAttribute('aria-label', label);
  stage.prepend(v);
  let loaded = false, dead = false;
  const play = () => { if (dead) return; try { const p = v.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ } };
  const onEnded = () => { try { v.currentTime = 0; } catch (e) { /* ignore */ } play(); };
  const onError = () => { /* keep the poster / dark stage */ };
  v.addEventListener('ended', onEnded);
  v.addEventListener('error', onError);
  const stopVis = onVisible(stage, on => {
    if (dead) return;
    if (on) {
      if (!loaded) { loaded = true; v.src = src; }
      if (!prefersReducedMotion()) play();
    } else {
      try { v.pause(); } catch (e) { /* ignore */ }
    }
  }, '600px');
  track(() => {
    dead = true;
    stopVis();
    v.removeEventListener('ended', onEnded);
    v.removeEventListener('error', onError);
    try { v.pause(); } catch (e) { /* ignore */ }
    v.removeAttribute('src');
    try { v.load(); } catch (e) { /* ignore */ }
  });
}

/* ------------------------------------------------------------------ */
/* DOM                                                                 */
/* ------------------------------------------------------------------ */
function buildCard(data) {
  const card = h('article', 'pj-card');
  card.dataset.v = data.v;
  if (data.link) card.classList.add('has-go');

  card.appendChild(h('span', 'pj-k', data.kicker));
  card.appendChild(h('p', 'pj-title', data.title));
  card.appendChild(h('p', 'pj-copy', data.copy));

  const stage = h('div', 'pj-stage');
  for (const c of ['pj-fx', 'pj-duo', 'pj-vig', 'pj-sweep']) {
    const d = h('div', c); d.setAttribute('aria-hidden', 'true'); stage.appendChild(d);
  }
  card.appendChild(stage);

  if (data.link) {
    const a = h('a', 'pj-go');
    a.href = data.link.href || '#';
    // external links open a new tab; internal ones ("/projects") stay plain
    // same-tab <a> so the app's PageTransition can intercept them
    if (/^https?:\/\//.test(a.getAttribute('href'))) { a.target = '_blank'; a.rel = 'noopener'; }
    a.appendChild(h('span', 'pv-def', data.link.label));
    a.appendChild(h('span', 'pv-hov', data.link.hover));
    card.appendChild(a);
  }

  const live = h('div', 'pj-live');
  live.appendChild(h('p', 'pj-pitch', data.pitch));
  live.appendChild(h('p', 'pj-done', 'DONE:'));
  const ul = h('ul', 'pj-list');
  for (const it of data.done) {
    const li = h('li', null, it.t);
    if (it.note) { li.append(' '); li.appendChild(h('span', 'pj-note', it.note)); }
    ul.appendChild(li);
  }
  live.appendChild(ul);
  card.appendChild(live);

  const tags = h('div', 'pj-status');
  for (const [t, hot] of data.tags) tags.appendChild(h('i', hot ? 'hot' : null, t));
  card.appendChild(tags);

  return { card, stage };
}

function mountMedia(data, card, stage, track) {
  try {
    if (data.v === 'a') {
      if (MEDIA.p01.src) mountImage(stage, card, MEDIA.p01.src, data.art.name, MEDIA.p01.hoverSrc, track);
      else makeCanvasStage(stage, card, posterArt(data.art), track);
    } else if (data.v === 'b') {
      if (MEDIA.p02.src) mountImage(stage, card, MEDIA.p02.src, data.art.name, null, track);
      else makeCanvasStage(stage, card, slotArt(data.art), track);
    } else if (data.v === 'c') {
      if (MEDIA.p03.src) mountReelVideo(stage, MEDIA.p03.src, MEDIA.p03.poster, data.art.name, track);
      else makeCanvasStage(stage, card, sketchArt(data.art), track);
    }
  } catch (e) {
    console.warn('[projects] media fallback', e);
  }
}

/* Builds the section into `root` and returns dispose(): stops every loop,
   timer, observer and listener, frees canvas backing stores, stops any video
   and empties root. Safe to call init → dispose → init repeatedly. */
export async function init(root) {
  if (!root) return () => {};
  const disposers = [];
  let disposed = false;
  const track = fn => { if (disposed) { try { fn(); } catch (e) { /* ignore */ } } else disposers.push(fn); };

  root.innerHTML = '';
  root.appendChild(svgDefs());

  const head = h('p', 'pj-head');
  head.id = 'projHead';
  head.setAttribute('aria-label', CONTENT.head);
  root.appendChild(head);
  typeHead(head, CONTENT.head, 130, track);

  const grid = h('div', 'pj-grid');
  grid.id = 'projGrid';
  grid.setAttribute('aria-label', CONTENT.gridLabel);
  root.appendChild(grid);

  const mounts = [];
  for (const data of CONTENT.cards) {
    const { card, stage } = buildCard(data);
    grid.appendChild(card);
    mounts.push([data, card, stage]);
  }

  const next = h('div', 'pj-next');
  next.appendChild(h('span', 'pj-next-k', CONTENT.next.k));
  const nt = h('p', 'pj-next-t', CONTENT.next.t);
  const cur = h('i'); cur.setAttribute('aria-hidden', 'true');
  nt.appendChild(cur);
  next.appendChild(nt);
  grid.appendChild(next);

  // column dividers, one per row
  for (const top of [0, 590]) {
    const d = h('div', 'pj-div'); d.style.top = top + 'px'; d.setAttribute('aria-hidden', 'true');
    grid.appendChild(d);
  }

  // media mounts after layout so stage sizes are real
  for (const [data, card, stage] of mounts) mountMedia(data, card, stage, track);

  return function dispose() {
    if (disposed) return;
    disposed = true;
    for (const fn of disposers.splice(0).reverse()) {
      try { fn(); } catch (e) { console.warn('[projects] dispose step failed', e); }
    }
    root.innerHTML = '';
  };
}
