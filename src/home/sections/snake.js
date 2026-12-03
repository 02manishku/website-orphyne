/* ===== #sec-snake — framed band with procedural "garden" art + horizontal pixel snake =====
   Layout/behaviour mirror the reference band: 22px striped bar, 371px CRT stage, art slides
   that rotate every 5s (click to advance), PLAY GAME overlay, 50x15 grid snake with 2x2 food,
   combo/levels, pause, game over → art returns, best score in localStorage, swipe/tap on touch. */

import { BRAND, pixelRatio, onVisible, localPointer, visibleLoop, prefersReducedMotion, rng } from '../lib.js';

/* Optional real files. Leave src empty to use the procedural art. */
export const MEDIA = {
  art: [
    { src: '', alt: '' },
    { src: '', alt: '' },
    { src: '', alt: '' },
  ],
};

export const CONTENT = {
  title: 'GROWTH RUN',
  score: 'SCORE',
  best: 'BEST',
  level: 'LVL',
  combo: 'COMBO',
  back: 'BACK',
  gameTitle: 'GROW THE SNAKE',
  play: 'PLAY GAME →',
  again: 'PLAY AGAIN →',
  paused: 'PAUSED',
  helpKeys: 'WASD',
  helpRest: ' / ARROWS ',
  helpSep: '/',
  helpPause: ' SPACE PAUSE',
  artAlt: n => `${BRAND.name} game artwork ${n}`,
  stageLabel: `${BRAND.name} snake game`,
};

const STORE_KEY = 'orphyne_snake_best';
const SLIDE_MS = 5000;
const ART_W = 1008, ART_H = 371;           // stage size in design px

/* game constants (logical grid space 1000 x 300, stretched to the stage like the reference) */
const CELL = 20, COLS = 50, ROWS = 15, LW = COLS * CELL, LH = ROWS * CELL;
const RED = '#ff2b2b', DARK = '#7a1414', BG = '#050505', GRID = '#141414';
const FOOD_COL = { red: RED, gold: '#ffd64a', blue: '#39a8ff', poison: '#8cff00' };

const h = (tag, cls, attrs) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (attrs) for (const k in attrs) el.setAttribute(k, attrs[k]);
  return el;
};
const pad2 = n => String(n).padStart(2, '0');

function readBest() {
  try { return parseInt(localStorage.getItem(STORE_KEY) || '0', 10) || 0; } catch (e) { return 0; }
}
function writeBest(v) {
  try { localStorage.setItem(STORE_KEY, String(v)); } catch (e) { /* storage blocked */ }
}

/* ------------------------------------------------------------------ */
/* procedural art                                                       */
/* ------------------------------------------------------------------ */

function grain(ctx, W, H, seed, amount) {
  const R = rng(seed);
  const t = document.createElement('canvas');
  t.width = t.height = 96;
  const tc = t.getContext('2d');
  const id = tc.createImageData(96, 96);
  for (let i = 0; i < id.data.length; i += 4) {
    const v = (R() * 255) | 0;
    id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255;
  }
  tc.putImageData(id, 0, 0);
  ctx.save();
  ctx.globalAlpha = amount;
  ctx.globalCompositeOperation = 'overlay';
  ctx.fillStyle = ctx.createPattern(t, 'repeat');
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/* Sequinned / scaled surface: draw a white mask, then cover it with lit dots. */
function sequins(ctx, drawMask, opts = {}) {
  const R = rng(opts.seed || 7);
  const step = opts.step || 6;
  const m = document.createElement('canvas');
  m.width = ART_W; m.height = ART_H;
  const mc = m.getContext('2d', { willReadFrequently: true });
  mc.fillStyle = '#fff'; mc.strokeStyle = '#fff'; mc.lineCap = 'round'; mc.lineJoin = 'round';
  drawMask(mc);
  const d = mc.getImageData(0, 0, ART_W, ART_H).data;
  const A = (x, y) => (x < 0 || y < 0 || x >= ART_W || y >= ART_H) ? 0 : d[((y | 0) * ART_W + (x | 0)) * 4 + 3];
  const L = opts.light || { x: 560, y: 60 };
  const tint = opts.tint || [205, 215, 255];
  const rim = opts.rim || [255, 60, 30];
  // dark underlay so gaps between sequins read as black
  ctx.save();
  const under = document.createElement('canvas');
  under.width = ART_W; under.height = ART_H;
  const uc = under.getContext('2d');
  uc.drawImage(m, 0, 0);
  uc.globalCompositeOperation = 'source-in';
  uc.fillStyle = '#06060b';
  uc.fillRect(0, 0, ART_W, ART_H);
  ctx.drawImage(under, 0, 0);
  ctx.restore();

  let row = 0;
  for (let y = step / 2; y < ART_H; y += step * .86, row++) {
    for (let x = (row % 2) * step / 2; x < ART_W; x += step) {
      if (A(x, y) < 128) continue;
      const e = step * 1.6;
      const out = (A(x + e, y) < 128) + (A(x - e, y) < 128) + (A(x, y + e) < 128) + (A(x, y - e) < 128);
      const dist = Math.hypot(x - L.x, y - L.y);
      const lit = Math.max(0, 1 - dist / (opts.reach || 520));
      const r = R();
      let b = Math.pow(r, 2.4) * (.35 + lit * 1.1) + lit * .12;
      if (out) b *= .45;
      b = Math.min(1, b);
      let cr = 14 + (tint[0] - 14) * b, cg = 14 + (tint[1] - 14) * b, cb = 22 + (tint[2] - 22) * b;
      if (out && R() < .6) { cr = cr * .4 + rim[0] * .5; cg = cg * .4 + rim[1] * .3; cb = cb * .4 + rim[2] * .3; }
      ctx.fillStyle = `rgb(${cr | 0},${cg | 0},${cb | 0})`;
      ctx.beginPath();
      ctx.arc(x, y, step * .42, 0, Math.PI * 2);
      ctx.fill();
      if (r > .985 - lit * .03) {           // specular glints
        ctx.fillStyle = 'rgba(255,255,255,.9)';
        ctx.fillRect(x - .8, y - .8, 1.6, 1.6);
        ctx.fillStyle = 'rgba(230,236,255,.35)';
        ctx.fillRect(x - 4, y - .4, 8, .8);
        ctx.fillRect(x - .4, y - 4, .8, 8);
      }
    }
  }
}

function backdrop(ctx, x0, x1, c0, c1, c2) {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, ART_W, ART_H);
  const g = ctx.createLinearGradient(x0, 0, x1, ART_H);
  g.addColorStop(0, c0); g.addColorStop(.55, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.fillRect(x0, 0, x1 - x0, ART_H);
  const v = ctx.createRadialGradient(ART_W / 2, ART_H * .42, 60, ART_W / 2, ART_H * .5, 560);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.65)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, ART_W, ART_H);
  // edge falloff of the inner panel
  for (const [a, b] of [[x0, x0 + 40], [x1, x1 - 40]]) {
    const e = ctx.createLinearGradient(a, 0, b, 0);
    e.addColorStop(0, 'rgba(0,0,0,.7)'); e.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = e;
    ctx.fillRect(Math.min(a, b), 0, 40, ART_H);
  }
}

function apple(ctx, x, y, r, seed) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 18;
  const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .08, x, y, r * 1.05);
  g.addColorStop(0, '#e06a44'); g.addColorStop(.35, '#a3241a'); g.addColorStop(.8, '#4a0b08'); g.addColorStop(1, '#1a0303');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x, y - r * .78);
  ctx.bezierCurveTo(x + r * .55, y - r * 1.12, x + r * 1.12, y - r * .55, x + r * .98, y + r * .1);
  ctx.bezierCurveTo(x + r * .9, y + r * .78, x + r * .42, y + r * 1.02, x, y + r * .9);
  ctx.bezierCurveTo(x - r * .42, y + r * 1.02, x - r * .9, y + r * .78, x - r * .98, y + r * .1);
  ctx.bezierCurveTo(x - r * 1.12, y - r * .55, x - r * .55, y - r * 1.12, x, y - r * .78);
  ctx.fill();
  ctx.restore();
  // sheen
  ctx.save();
  ctx.globalAlpha = .5;
  const s = ctx.createRadialGradient(x - r * .4, y - r * .42, 0, x - r * .4, y - r * .42, r * .32);
  s.addColorStop(0, 'rgba(255,220,200,.9)'); s.addColorStop(1, 'rgba(255,220,200,0)');
  ctx.fillStyle = s;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
  // stem
  ctx.strokeStyle = '#1c0c06'; ctx.lineWidth = Math.max(2, r * .06); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y - r * .72); ctx.quadraticCurveTo(x + r * .05, y - r * .98, x + r * .14, y - r * 1.1); ctx.stroke();
  // speckles
  const R = rng(seed || 3);
  ctx.fillStyle = 'rgba(255,170,120,.18)';
  for (let i = 0; i < 40; i++) {
    const a = R() * Math.PI * 2, d = R() * r * .8;
    ctx.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, 1.4, 1.4);
  }
}

function glowEye(ctx, x, y, w, hgt, tilt) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(tilt || 0);
  ctx.shadowColor = '#ff2a00'; ctx.shadowBlur = 14;
  ctx.fillStyle = '#ff3a1c';
  ctx.beginPath();
  ctx.moveTo(-w, 0); ctx.quadraticCurveTo(0, -hgt * 1.4, w, 0); ctx.quadraticCurveTo(0, hgt * 1.1, -w, 0);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#2a0000';
  ctx.beginPath(); ctx.ellipse(0, 0, w * .22, hgt * .7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,230,.9)';
  ctx.fillRect(w * .15, -hgt * .45, 1.6, 1.6);
  ctx.restore();
}

function snakeHead(ctx, x, y, ang, s) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  // forked tongue
  ctx.strokeStyle = '#d0201a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(0, 62); ctx.lineTo(-7, 76); ctx.moveTo(0, 62); ctx.lineTo(7, 76); ctx.stroke();
  const g = ctx.createRadialGradient(-8, -10, 2, 0, 0, 40);
  g.addColorStop(0, '#3a3c4c'); g.addColorStop(1, '#07070b');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, 36);
  ctx.bezierCurveTo(26, 30, 38, 0, 30, -22);
  ctx.bezierCurveTo(22, -42, -22, -42, -30, -22);
  ctx.bezierCurveTo(-38, 0, -26, 30, 0, 36);
  ctx.fill();
  // scale glints on head
  const R = rng(11);
  for (let i = 0; i < 40; i++) {
    const a = R() * Math.PI * 2, d = R() * 28;
    const b = Math.pow(R(), 3);
    ctx.fillStyle = `rgba(210,220,255,${(.15 + b * .8).toFixed(2)})`;
    ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d * .9 - 4, 2, 0, Math.PI * 2); ctx.fill();
  }
  glowEye(ctx, -16, -6, 9, 6, .35);
  glowEye(ctx, 16, -6, 9, 6, -.35);
  ctx.restore();
}

/* Slide 1 — the figure, the serpent and the fruit */
function paintFigure(ctx) {
  backdrop(ctx, 84, 952, '#5a120c', '#a8301a', '#4a0c08');
  // backdrop glow behind the head
  const halo = ctx.createRadialGradient(512, 110, 10, 512, 120, 280);
  halo.addColorStop(0, 'rgba(255,120,70,.35)'); halo.addColorStop(1, 'rgba(255,80,40,0)');
  ctx.fillStyle = halo; ctx.fillRect(0, 0, ART_W, ART_H);

  // hair mass
  ctx.fillStyle = '#08070b';
  ctx.beginPath();
  ctx.moveTo(380, 371);
  ctx.bezierCurveTo(360, 240, 372, 60, 430, 18);
  ctx.bezierCurveTo(470, -12, 556, -12, 596, 18);
  ctx.bezierCurveTo(652, 60, 664, 240, 644, 371);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,130,190,.16)'; ctx.lineWidth = 1.2;
  const RH = rng(5);
  for (let i = 0; i < 46; i++) {
    const sx = 400 + RH() * 224, side = sx < 512 ? -1 : 1;
    ctx.beginPath(); ctx.moveTo(sx, 20 + RH() * 30);
    ctx.bezierCurveTo(sx + side * 30, 120, sx + side * 40, 220, sx + side * (20 + RH() * 40), 330 + RH() * 40);
    ctx.stroke();
  }
  // neck
  const ng = ctx.createLinearGradient(480, 0, 544, 0);
  ng.addColorStop(0, '#2c2a48'); ng.addColorStop(.5, '#6d6a9c'); ng.addColorStop(1, '#2c2a48');
  ctx.fillStyle = ng; ctx.fillRect(482, 160, 60, 70);
  // face
  const fg = ctx.createRadialGradient(500, 80, 6, 512, 100, 92);
  fg.addColorStop(0, '#c9c5ec'); fg.addColorStop(.45, '#9894c8'); fg.addColorStop(.85, '#4d4a7a'); fg.addColorStop(1, '#25233e');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(512, 18);
  ctx.bezierCurveTo(566, 18, 584, 70, 580, 108);
  ctx.bezierCurveTo(576, 150, 548, 184, 512, 186);
  ctx.bezierCurveTo(476, 184, 448, 150, 444, 108);
  ctx.bezierCurveTo(440, 70, 458, 18, 512, 18);
  ctx.fill();
  // fringe shadow
  ctx.fillStyle = '#08070b';
  ctx.beginPath();
  ctx.moveTo(436, 70); ctx.bezierCurveTo(456, 26, 490, 22, 512, 34); ctx.bezierCurveTo(540, 20, 574, 30, 590, 72);
  ctx.lineTo(600, 0); ctx.lineTo(424, 0); ctx.closePath(); ctx.fill();
  // brows / lids
  ctx.strokeStyle = 'rgba(20,16,36,.85)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(466, 84); ctx.quadraticCurveTo(484, 76, 500, 84); ctx.moveTo(524, 84); ctx.quadraticCurveTo(540, 76, 558, 84); ctx.stroke();
  glowEye(ctx, 484, 101, 15, 6, .1);
  glowEye(ctx, 540, 101, 15, 6, -.1);
  // nose shade
  ctx.strokeStyle = 'rgba(40,36,70,.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(512, 104); ctx.quadraticCurveTo(504, 128, 506, 134); ctx.quadraticCurveTo(512, 138, 520, 134); ctx.stroke();
  // lips
  const lg = ctx.createLinearGradient(0, 144, 0, 166);
  lg.addColorStop(0, '#4a0d16'); lg.addColorStop(1, '#22040a');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.moveTo(490, 154); ctx.quadraticCurveTo(504, 142, 512, 148); ctx.quadraticCurveTo(520, 142, 534, 154);
  ctx.quadraticCurveTo(512, 172, 490, 154); ctx.fill();
  ctx.fillStyle = 'rgba(255,200,210,.35)'; ctx.fillRect(506, 157, 9, 2);
  // hoop earrings
  ctx.strokeStyle = '#b9bfd8'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(446, 132, 7, 13, .2, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(578, 132, 7, 13, -.2, 0, Math.PI * 2); ctx.stroke();

  // the apple, held up on the right
  apple(ctx, 800, 118, 74, 4);

  // serpent + sequinned gown / glove
  sequins(ctx, mc => {
    // shoulders / gown
    mc.beginPath();
    mc.moveTo(330, 371); mc.bezierCurveTo(360, 250, 440, 214, 512, 214);
    mc.bezierCurveTo(584, 214, 664, 250, 700, 371); mc.closePath(); mc.fill();
    // serpent body: from the head at upper-left, down and across the figure
    mc.lineWidth = 58;
    mc.beginPath();
    mc.moveTo(150, 140);
    mc.bezierCurveTo(130, 240, 200, 300, 300, 290);
    mc.bezierCurveTo(400, 280, 420, 222, 512, 230);
    mc.bezierCurveTo(610, 238, 640, 330, 760, 340);
    mc.bezierCurveTo(840, 346, 900, 300, 940, 260);
    mc.stroke();
    mc.lineWidth = 44;
    mc.beginPath(); mc.moveTo(90, 360); mc.bezierCurveTo(160, 330, 230, 360, 260, 400); mc.stroke();
    // gloved arm + fingers around the apple
    mc.lineWidth = 50;
    mc.beginPath(); mc.moveTo(700, 371); mc.bezierCurveTo(760, 300, 860, 250, 880, 170); mc.stroke();
    mc.lineWidth = 16;
    for (const [a, b, c, d] of [[868, 190, 876, 110], [856, 198, 856, 96], [842, 204, 838, 104], [884, 176, 896, 128]]) {
      mc.beginPath(); mc.moveTo(a, b); mc.quadraticCurveTo((a + c) / 2 + 14, (b + d) / 2, c, d); mc.stroke();
    }
  }, { seed: 21, step: 6, light: { x: 520, y: 120 }, reach: 560 });

  snakeHead(ctx, 150, 112, 0, 1.2);
  grain(ctx, ART_W, ART_H, 91, .22);
}

/* Slide 2 — the coil around the fruit */
function paintCoil(ctx) {
  backdrop(ctx, 60, 948, '#3a0806', '#8c2414', '#250404');
  const halo = ctx.createRadialGradient(512, 180, 20, 512, 190, 320);
  halo.addColorStop(0, 'rgba(255,110,60,.4)'); halo.addColorStop(1, 'rgba(255,60,30,0)');
  ctx.fillStyle = halo; ctx.fillRect(0, 0, ART_W, ART_H);
  // back half of the coil (behind the apple)
  sequins(ctx, mc => {
    mc.lineWidth = 40;
    mc.beginPath(); mc.ellipse(512, 210, 196, 44, -.08, Math.PI, Math.PI * 2); mc.stroke();
    mc.beginPath(); mc.ellipse(512, 290, 250, 52, .05, Math.PI, Math.PI * 2); mc.stroke();
  }, { seed: 31, step: 6, light: { x: 512, y: 100 }, reach: 420, tint: [150, 160, 210] });
  apple(ctx, 512, 196, 128, 9);
  // front half of the coil + rising neck
  sequins(ctx, mc => {
    mc.lineWidth = 46;
    mc.beginPath(); mc.ellipse(512, 210, 196, 44, -.08, 0, Math.PI); mc.stroke();
    mc.beginPath(); mc.ellipse(512, 290, 250, 52, .05, 0, Math.PI); mc.stroke();
    mc.lineWidth = 50;
    mc.beginPath(); mc.moveTo(262, 290); mc.bezierCurveTo(150, 320, 120, 371, 180, 420); mc.stroke();
    mc.lineWidth = 40;
    mc.beginPath(); mc.moveTo(708, 214); mc.bezierCurveTo(800, 200, 790, 90, 740, 70); mc.stroke();
  }, { seed: 33, step: 6, light: { x: 600, y: 120 }, reach: 520 });
  snakeHead(ctx, 720, 66, -2.1, 1.05);
  grain(ctx, ART_W, ART_H, 77, .24);
}

/* Slide 3 — the tree of growth */
function paintTree(ctx) {
  backdrop(ctx, 0, ART_W, '#2a0605', '#6e160c', '#120202');
  // blood sun
  const sun = ctx.createRadialGradient(700, 120, 10, 700, 120, 150);
  sun.addColorStop(0, 'rgba(255,90,40,.95)'); sun.addColorStop(.3, 'rgba(200,30,10,.6)'); sun.addColorStop(1, 'rgba(120,0,0,0)');
  ctx.fillStyle = sun; ctx.fillRect(0, 0, ART_W, ART_H);
  // ground
  ctx.fillStyle = '#050203';
  ctx.beginPath(); ctx.moveTo(0, 330); ctx.bezierCurveTo(300, 300, 700, 320, ART_W, 300); ctx.lineTo(ART_W, ART_H); ctx.lineTo(0, ART_H); ctx.fill();
  // tree
  const R = rng(42);
  const apples = [];
  ctx.strokeStyle = '#070304'; ctx.lineCap = 'round';
  const branch = (x, y, a, len, w, depth) => {
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
    ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo((x + x2) / 2 + (R() - .5) * len * .3, (y + y2) / 2 + (R() - .5) * len * .3, x2, y2);
    ctx.stroke();
    if (depth <= 0 || w < 1.2) { if (R() < .35) apples.push([x2, y2 + 6]); return; }
    const n = 2 + (R() < .4 ? 1 : 0);
    for (let i = 0; i < n; i++) branch(x2, y2, a + (R() - .5) * 1.3, len * (.62 + R() * .2), w * .64, depth - 1);
  };
  branch(380, 371, -Math.PI / 2 + .05, 120, 34, 7);
  apples.slice(0, 16).forEach(([x, y], i) => apple(ctx, x, y, 7 + (i % 3) * 2, i + 1));
  // serpent wound around the trunk and hanging from a bough
  sequins(ctx, mc => {
    mc.lineWidth = 22;
    mc.beginPath();
    mc.moveTo(330, 371);
    for (let t = 0; t <= 1; t += .02) {
      const y = 371 - t * 150, x = 380 + Math.sin(t * Math.PI * 4) * 34;
      mc.lineTo(x, y);
    }
    mc.bezierCurveTo(420, 190, 500, 170, 520, 230);
    mc.stroke();
  }, { seed: 51, step: 5, light: { x: 700, y: 120 }, reach: 520 });
  snakeHead(ctx, 522, 238, 0, .55);
  // a figure silhouette reaching up
  ctx.fillStyle = '#030102';
  ctx.beginPath();
  ctx.ellipse(640, 236, 13, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(620, 371); ctx.bezierCurveTo(616, 300, 622, 262, 640, 254); ctx.bezierCurveTo(660, 262, 664, 300, 660, 371); ctx.fill();
  ctx.lineWidth = 7; ctx.strokeStyle = '#030102';
  ctx.beginPath(); ctx.moveTo(648, 266); ctx.quadraticCurveTo(600, 230, 560, 214); ctx.stroke();
  grain(ctx, ART_W, ART_H, 13, .26);
}

const PAINTERS = [paintFigure, paintCoil, paintTree];

function paintSlide(cv, i) {
  const pr = pixelRatio(1.5);
  cv.width = Math.round(ART_W * pr);
  cv.height = Math.round(ART_H * pr);
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(pr, 0, 0, pr, 0, 0);
  try { PAINTERS[i % PAINTERS.length](ctx); } catch (e) { ctx.fillStyle = '#1a0303'; ctx.fillRect(0, 0, ART_W, ART_H); }
}

/* ------------------------------------------------------------------ */
/* DOM                                                                  */
/* ------------------------------------------------------------------ */

function build(root) {
  const band = h('div', '', { id: 'snakeBand' });

  const bar = h('div', 'sb-bar');
  const slashes = h('span', 'sb-slashes', { 'aria-hidden': 'true', 'data-slashes': '/'.repeat(260) });
  const title = h('span', 'sb-title'); title.textContent = CONTENT.title;
  const score = h('span', 'sb-score');
  const scoreB = h('b'), bestB = h('b'), lvlB = h('b'), comboB = h('b');
  const sep = h('span', 'sb-sep'); sep.textContent = '/';
  const m1 = h('span', 'sb-metric'), m2 = h('span', 'sb-metric');
  m1.append(CONTENT.level + ' ', lvlB); m2.append(CONTENT.combo + ' ', comboB);
  const home = h('button', 'sb-home', { type: 'button' }); home.textContent = CONTENT.back;
  score.append(CONTENT.score + ' ', scoreB, sep, CONTENT.best + ' ', bestB, m1, m2, home);
  bar.append(slashes, title, score);

  const stage = h('div', 'sb-stage', { role: 'application', 'aria-label': CONTENT.stageLabel });
  const cv = h('canvas', 'sb-canvas'); cv.width = LW; cv.height = LH;

  const ov = h('div', 'sb-overlay');
  const slides = PAINTERS.map((_, i) => {
    const m = MEDIA.art[i] || {};
    let el;
    if (m.src) {
      el = h('img', 'art-slide', { alt: m.alt || CONTENT.artAlt(i + 1), decoding: 'async', src: m.src });
    } else {
      el = h('canvas', 'art-slide', { role: 'img', 'aria-label': CONTENT.artAlt(i + 1) });
      el.width = 2; el.height = 2;
      el._painted = false;
    }
    if (i === 0) el.classList.add('is-on');
    return el;
  });
  const gameTitle = h('div', 'game-title', { 'aria-hidden': 'true' }); gameTitle.textContent = CONTENT.gameTitle;
  const btn = h('button', 'sb-play-btn', { type: 'button' }); btn.textContent = CONTENT.play;
  ov.append(...slides, gameTitle, btn);

  const trail = h('canvas', 'sb-trail', { 'aria-hidden': 'true' });

  const info = h('div', 'sb-info hidden', { 'aria-hidden': 'true' });
  const keys = h('div', 'sb-keys');
  const up = h('span', 'kc kc-up'); up.textContent = '↑';
  const row = h('div', 'kc-row');
  for (const k of ['←', '↓', '→']) { const s = h('span', 'kc'); s.textContent = k; row.append(s); }
  keys.append(up, row);
  const goal = h('div', 'sb-goal');
  goal.append(h('i', 'px-snake'), h('i', 'px-arr'), h('i', 'px-apple'));
  const help = h('div', 'sb-help');
  const hb = h('b'); hb.textContent = CONTENT.helpKeys;
  const hs = h('span'); hs.textContent = CONTENT.helpSep;
  help.append(hb, CONTENT.helpRest, hs, CONTENT.helpPause);
  info.append(keys, goal, help);

  stage.append(cv, ov, trail, info);
  band.append(bar, stage);
  root.append(band);
  return { band, stage, cv, ov, slides, btn, home, trail, info, scoreB, bestB, lvlB, comboB };
}

/* ------------------------------------------------------------------ */
/* init                                                                 */
/* ------------------------------------------------------------------ */

export async function init(root) {
  if (!root) return () => {};
  let disposed = false;
  /* tracked timers so dispose() can clear every pending callback */
  const timers = new Set();
  const later = (fn, ms) => {
    const id = setTimeout(() => { timers.delete(id); if (!disposed) fn(); }, ms);
    timers.add(id);
    return id;
  };
  const clearLater = id => { if (id) { clearTimeout(id); timers.delete(id); } };
  const idles = new Set();
  const ui = build(root);
  const { band, stage, cv, ov, slides, btn, home, trail, info } = ui;
  const ctx = cv.getContext('2d');
  const tctx = trail.getContext('2d');
  const reduced = prefersReducedMotion();

  /* ---- art slides ---- */
  let slideIdx = 0, slideTimer = 0, inView = false;
  const ensurePainted = i => {
    const el = slides[i];
    if (el.tagName === 'CANVAS' && !el._painted) { paintSlide(el, i); el._painted = true; }
  };
  const nextSlide = () => {
    slides[slideIdx].classList.remove('is-on');
    slideIdx = (slideIdx + 1) % slides.length;
    ensurePainted(slideIdx);
    slides[slideIdx].classList.add('is-on');
    // pre-paint the following one while idle so switching never stalls
    const n = (slideIdx + 1) % slides.length;
    if (window.requestIdleCallback) {
      const id = window.requestIdleCallback(() => { idles.delete(id); if (!disposed) ensurePainted(n); }, { timeout: 1200 });
      idles.add(id);
    } else later(() => ensurePainted(n), 60);
  };
  const scheduleSlide = () => {
    clearLater(slideTimer); slideTimer = 0;
    if (disposed || !inView || reduced || ov.classList.contains('hidden')) return;
    slideTimer = later(() => { nextSlide(); scheduleSlide(); }, SLIDE_MS);
  };
  ov.addEventListener('click', e => {
    if (e.target.closest && e.target.closest('button')) return;
    nextSlide(); scheduleSlide();
  });

  /* ---- canvas sizing ---- */
  let pr = 1, sx = 1, sy = 1;
  const resize = () => {
    pr = pixelRatio(2);
    const w = stage.clientWidth || ART_W, hgt = stage.clientHeight || ART_H;
    cv.width = Math.max(1, Math.round(w * pr));
    cv.height = Math.max(1, Math.round(hgt * pr));
    sx = cv.width / LW; sy = cv.height / LH;
    trail.width = cv.width; trail.height = cv.height;
    // repaint art at the new resolution
    slides.forEach((el, i) => { if (el.tagName === 'CANVAS' && el._painted) { el._painted = false; if (i === slideIdx) ensurePainted(i); } });
    draw(performance.now());
  };
  let rsT = 0;
  const onRescale = () => { clearLater(rsT); rsT = later(resize, 120); };
  document.addEventListener('orphyne:rescale', onRescale);

  /* ---- game state ---- */
  let snake = null, dir, nextDir, foods = [], score = 0, best = readBest(), level = 1, combo = 1;
  let alive = false, paused = false, hover = false, acc = 0, stepMs = 110, infoTimer = 0;
  let particles = [], ripples = [], slowUntil = 0, growBonus = 0, lastEat = 0, audio = null;

  const beep = (freq, dur, type) => {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (disposed) return;
      audio = audio || new AC();
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = type || 'square'; o.frequency.value = freq; g.gain.value = .0001;
      o.connect(g); g.connect(audio.destination); o.start();
      g.gain.exponentialRampToValueAtTime(.028, audio.currentTime + .01);
      g.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + dur);
      o.stop(audio.currentTime + dur + .02);
    } catch (e) { /* no audio */ }
  };

  const occupies = (f, x, y) => x >= f.x && x < f.x + f.size && y >= f.y && y < f.y + f.size;
  const cellFree = (x, y, sz) => {
    for (let yy = y; yy < y + sz; yy++) for (let xx = x; xx < x + sz; xx++) {
      if (xx < 0 || yy < 0 || xx >= COLS || yy >= ROWS) return false;
      if (snake && snake.some(s => s.x === xx && s.y === yy)) return false;
      if (foods.some(f => occupies(f, xx, yy))) return false;
    }
    return true;
  };
  const foodKind = () => { const r = Math.random(); return r > .9 ? 'poison' : r > .72 ? 'blue' : r > .54 ? 'gold' : 'red'; };
  const addFood = kind => {
    const type = kind || foodKind();
    const size = type === 'red' ? 2 : type === 'poison' ? 1 : (type === 'gold' && Math.random() < .45 ? 2 : 1);
    let x, y, t = 0;
    do { x = (Math.random() * (COLS - size)) | 0; y = (Math.random() * (ROWS - size)) | 0; t++; } while (!cellFree(x, y, size) && t < 400);
    foods.push({ x, y, type, size, born: performance.now() });
  };
  const refillFood = () => {
    const target = Math.min(5, 2 + Math.floor(score / 12));
    while (foods.length < target) addFood();
    if (!foods.some(f => f.type === 'red' && f.size === 2) && Math.random() < .36) addFood('red');
    if (!foods.some(f => f.type === 'poison') && Math.random() < .18) addFood('poison');
  };
  const hud = () => {
    ui.scoreB.textContent = pad2(score);
    ui.bestB.textContent = pad2(best);
    ui.lvlB.textContent = pad2(level);
    ui.comboB.textContent = 'x' + combo;
  };
  const reset = () => {
    snake = [{ x: 8, y: 8 }, { x: 7, y: 8 }, { x: 6, y: 8 }];
    dir = { x: 1, y: 0 }; nextDir = { x: 1, y: 0 };
    score = 0; level = 1; combo = 1; stepMs = 110; foods = []; particles = []; ripples = [];
    slowUntil = 0; growBonus = 0; lastEat = 0; paused = false;
    refillFood(); hud();
  };
  const setDir = (x, y) => {
    if (!snake) return;
    if (snake.length > 1 && x === -dir.x && y === -dir.y) return;
    nextDir = { x, y };
  };
  const clearInfo = () => {
    info.classList.add('hidden'); band.classList.remove('is-briefing');
    if (infoTimer) { clearLater(infoTimer); infoTimer = 0; }
  };
  const beginPlay = () => {
    clearInfo(); alive = true; paused = false; acc = 0;
    band.classList.add('is-playing'); beep(220, .08, 'sawtooth');
  };
  const launch = () => {
    reset();
    btn.textContent = CONTENT.play;
    band.classList.remove('is-playing');
    ov.classList.add('hidden'); clearLater(slideTimer); slideTimer = 0;
    info.classList.remove('hidden'); band.classList.add('is-briefing');
    infoTimer = later(beginPlay, 1500);
  };
  const showArt = () => {
    alive = false; paused = false; band.classList.remove('is-playing'); clearInfo();
    btn.textContent = CONTENT.play; ov.classList.remove('hidden'); scheduleSlide();
    draw(performance.now());
  };
  const endRun = () => {
    alive = false; paused = false; band.classList.remove('is-playing');
    if (score > best) { best = score; writeBest(best); }
    hud();
    btn.textContent = CONTENT.again; ov.classList.remove('hidden'); scheduleSlide();
    band.classList.add('is-shake'); later(() => band.classList.remove('is-shake'), 420);
    beep(78, .18, 'sawtooth');
  };
  const burst = (cx, cy, color, n, big) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * (big ? 5 : 3);
      particles.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, color, sz: big ? 4 : 3 });
    }
    ripples.push({ x: cx, y: cy, r: big ? 10 : 2, life: 1, color });
  };
  const flash = () => { band.classList.add('is-flash'); later(() => band.classList.remove('is-flash'), 90); };
  const eat = f => {
    const now = performance.now();
    combo = now - lastEat < 1800 ? Math.min(combo + 1, 9) : 1;
    lastEat = now;
    let val = 1; growBonus += 1;
    if (f.type === 'gold') { val = 4; growBonus += f.size * 2; }
    if (f.type === 'blue') { val = 2; slowUntil = now + 4200; }
    if (f.type === 'poison') { val = 0; growBonus += snake.length; slowUntil = now + 1600; }
    score += val * combo * f.size;
    level = 1 + Math.floor(score / 12);
    stepMs = Math.max(42, 112 - level * 6 - score * .22);
    burst((f.x + f.size / 2) * CELL, (f.y + f.size / 2) * CELL, FOOD_COL[f.type], f.size > 1 ? 34 : 18, f.size > 1);
    flash();
    beep(f.type === 'poison' ? 120 : f.type === 'gold' ? 940 : f.type === 'blue' ? 330 : 520, .075, 'square');
    hud();
  };
  const step = () => {
    if (paused) return;
    dir = nextDir;
    const head = { x: (snake[0].x + dir.x + COLS) % COLS, y: (snake[0].y + dir.y + ROWS) % ROWS };
    if (snake.some(s => s.x === head.x && s.y === head.y)) { endRun(); return; }
    snake.unshift(head);
    const fi = foods.findIndex(f => occupies(f, head.x, head.y));
    if (fi >= 0) {
      eat(foods.splice(fi, 1)[0]);
      while (growBonus > 0) { snake.push({ ...snake[snake.length - 1] }); growBonus--; }
      refillFood();
    } else snake.pop();
  };

  /* ---- drawing (logical 1000x300 space, stretched to the stage) ---- */
  const drawFood = (f, t) => {
    const x = f.x * CELL, y = f.y * CELL, sz = f.size * CELL, c = FOOD_COL[f.type];
    const pul = 1 + Math.sin((t - f.born) * .008) * .08;
    ctx.save();
    ctx.translate(x + sz / 2, y + sz / 2); ctx.scale(pul, pul);
    ctx.fillStyle = c;
    if (f.type === 'poison') {
      ctx.strokeStyle = c; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, sz * .34, 0, Math.PI * 2); ctx.stroke();
      ctx.fillRect(-2, -sz * .33, 4, sz * .66); ctx.fillRect(-sz * .33, -2, sz * .66, 4);
      ctx.fillStyle = '#000'; ctx.fillRect(-3, -3, 6, 6);
    } else if (f.type === 'gold') {
      ctx.rotate(Math.PI / 4); ctx.fillRect(-sz * .28, -sz * .28, sz * .56, sz * .56);
    } else if (f.type === 'blue') {
      ctx.strokeStyle = c; ctx.lineWidth = f.size > 1 ? 5 : 3;
      ctx.beginPath(); ctx.arc(0, 0, sz * .32, 0, Math.PI * 1.7); ctx.stroke();
      ctx.fillRect(-3, -3, 6, 6);
    } else {
      ctx.fillRect(-sz * .34, -sz * .25, sz * .68, sz * .56);
      ctx.fillRect(-sz * .25, -sz * .35, sz * .5, sz * .7);
      ctx.fillStyle = '#fff'; ctx.fillRect(-sz * .2, -sz * .1, 5, 5);
      ctx.fillStyle = '#19e65a'; ctx.fillRect(-2, -sz * .48, 4, 8);
    }
    ctx.restore();
  };
  const drawSnake = () => {
    if (!snake) return;
    for (let i = snake.length - 1; i >= 0; i--) {
      const s = snake[i], x = s.x * CELL, y = s.y * CELL, head = i === 0;
      ctx.fillStyle = head ? '#fff' : (i % 3 === 0 ? RED : i % 3 === 1 ? DARK : '#b51212');
      ctx.fillRect(x + 1, y + 1, CELL - 2, CELL - 2);
      if (head) { ctx.fillStyle = RED; ctx.fillRect(x + 4, y + 4, CELL - 8, CELL - 8); }
    }
  };
  const drawFx = k => {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * k; p.y += p.vy * k;
      const damp = Math.pow(.93, k); p.vx *= damp; p.vy *= damp;
      p.life -= .034 * k;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      ctx.globalAlpha = p.life; ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, p.sz, p.sz);
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.r += 2.1 * k; r.life -= .026 * k;
      if (r.life <= 0) { ripples.splice(i, 1); continue; }
      ctx.globalAlpha = r.life; ctx.strokeStyle = r.color; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };
  function draw(t, k = 1) {
    if (!ctx) return;
    ctx.setTransform(sx, 0, 0, sy, 0, 0);
    ctx.fillStyle = BG; ctx.fillRect(0, 0, LW, LH);
    ctx.fillStyle = GRID;
    for (let i = 0; i <= COLS; i++) ctx.fillRect(i * CELL, 0, 1, LH);
    for (let j = 0; j <= ROWS; j++) ctx.fillRect(0, j * CELL, LW, 1);
    foods.forEach(f => drawFood(f, t || 0));
    drawSnake();
    drawFx(k);
    if (paused) {
      ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, LW, LH);
      ctx.fillStyle = '#fff'; ctx.font = "700 28px 'Kode Mono', monospace"; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(CONTENT.paused, LW / 2, LH / 2);
    }
  }

  /* ---- cursor trail on the stage (white, 700ms life, difference blend) ---- */
  const trailPts = [];
  let trailDirty = false;
  stage.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const p = localPointer(stage, e);
    trailPts.push({ x: p.x, y: p.y, t: performance.now() });
  });
  const drawTrail = now => {
    if (!tctx) return;
    while (trailPts.length && now - trailPts[0].t > 700) trailPts.shift();
    if (!trailPts.length && !trailDirty) return;
    tctx.setTransform(1, 0, 0, 1, 0, 0);
    tctx.clearRect(0, 0, trail.width, trail.height);
    trailDirty = trailPts.length > 0;
    if (!trailDirty) return;
    const k = trail.width / (stage.clientWidth || ART_W);
    tctx.setTransform(k, 0, 0, k, 0, 0);
    tctx.lineCap = tctx.lineJoin = 'round'; tctx.lineWidth = 1;
    for (let i = 1; i < trailPts.length; i++) {
      const a = 1 - (now - trailPts[i].t) / 700;
      tctx.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`;
      tctx.beginPath(); tctx.moveTo(trailPts[i - 1].x, trailPts[i - 1].y); tctx.lineTo(trailPts[i].x, trailPts[i].y); tctx.stroke();
    }
  };

  /* ---- loop (only while near the viewport) ---- */
  const loop = visibleLoop(band, (t, dt) => {
    const now = performance.now();
    const k = Math.min(4, dt * 60);
    if (alive && !paused) {
      acc += dt * 1000;
      const target = now < slowUntil ? stepMs * 1.65 : stepMs;
      while (acc >= target) { step(); acc -= target; if (!alive) break; }
    }
    if (ov.classList.contains('hidden') || particles.length || ripples.length) draw(now, k);
    drawTrail(now);
  });

  const stopVisible = onVisible(band, v => {
    if (disposed) return;
    inView = v;
    if (v) { ensurePainted(slideIdx); scheduleSlide(); }
    else {
      clearLater(slideTimer); slideTimer = 0;
      if (alive && !paused) paused = true;      // don't keep hijacking arrows off-screen
    }
  }, '0px');

  /* ---- input ---- */
  band.addEventListener('mouseenter', () => { hover = true; });
  band.addEventListener('mouseleave', () => { hover = false; });

  const togglePause = () => {
    if (!alive || infoTimer) return;
    paused = !paused;
    beep(paused ? 160 : 260, .06, 'triangle');
    draw(performance.now());
  };

  const onKey = e => {
    if (disposed) return;
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    // never hijack keys while the band is scrolled away (a paused run would otherwise eat arrows/space)
    if (!inView && !hover) return;
    if (e.key === 'Escape' && alive) { showArt(); return; }
    if (!hover && !alive && !infoTimer) return;
    const tgt = e.target;
    if (tgt && tgt.closest && tgt.closest('input,textarea,select,[contenteditable="true"]')) return;
    // let Space/Enter activate a focused button (PLAY GAME / BACK) when no run is active
    if (!alive && !infoTimer && tgt && tgt.closest && tgt.closest('button')) return;
    let used = true;
    const k = e.key;
    if (k === 'ArrowUp' || k === 'w' || k === 'W') setDir(0, -1);
    else if (k === 'ArrowDown' || k === 's' || k === 'S') setDir(0, 1);
    else if (k === 'ArrowLeft' || k === 'a' || k === 'A') setDir(-1, 0);
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') setDir(1, 0);
    else if (k === ' ' || k === 'p' || k === 'P') togglePause();
    else used = false;
    if (!used || !snake) return;
    e.preventDefault();
    if (infoTimer) beginPlay();
  };
  window.addEventListener('keydown', onKey);

  // touch: swipe to steer, tap to pause (while playing or during the brief)
  let tStart = null, tMoved = false;
  stage.addEventListener('pointerdown', e => {
    tStart = { x: e.clientX, y: e.clientY, type: e.pointerType };
    tMoved = false;
  });
  stage.addEventListener('pointermove', e => {
    if (!tStart || tStart.type !== 'touch') return;
    if (!(alive || infoTimer)) return;
    const s = stage.getBoundingClientRect().width / (stage.offsetWidth || 1) || 1;
    const dx = (e.clientX - tStart.x) / s, dy = (e.clientY - tStart.y) / s;
    if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 1 : -1, 0); else setDir(0, dy > 0 ? 1 : -1);
    if (infoTimer) beginPlay();
    tStart.x = e.clientX; tStart.y = e.clientY; tMoved = true;
  });
  const endPointer = e => {
    if (!tStart) return;
    const st = tStart; tStart = null;
    if (e.type === 'pointercancel') return;
    if (st.type === 'touch') {
      if (alive || infoTimer) {
        if (!tMoved) { if (infoTimer) beginPlay(); else togglePause(); }
        return;
      }
      if (e.target === cv) launch();
      return;
    }
    // mouse / pen on the game canvas: drag to steer, click to (re)start
    if (e.target !== cv) return;
    const dx = e.clientX - st.x, dy = e.clientY - st.y;
    if (Math.hypot(dx, dy) < 18) { if (!alive && !infoTimer) launch(); return; }
    if (!snake) return;
    if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 1 : -1, 0); else setDir(0, dy > 0 ? 1 : -1);
    if (infoTimer) beginPlay();
  };
  stage.addEventListener('pointerup', endPointer);
  stage.addEventListener('pointercancel', endPointer);

  btn.addEventListener('click', e => { e.stopPropagation(); launch(); });
  home.addEventListener('click', showArt);
  cv.addEventListener('dblclick', showArt);

  // paint the first art slide shortly before the band scrolls in (keeps page load light)
  let prepaintDone = false;
  const stopPrepaint = onVisible(band, v => {
    if (v && !disposed && !prepaintDone) { prepaintDone = true; ensurePainted(slideIdx); stopPrepaint && stopPrepaint(); }
  }, '900px');

  /* ---- boot ---- */
  reset();
  hud();
  resize();

  /* ---- teardown ---- */
  return function dispose() {
    if (disposed) return;
    disposed = true;
    alive = false; paused = false;
    window.removeEventListener('keydown', onKey);
    document.removeEventListener('orphyne:rescale', onRescale);
    loop.stop();
    stopVisible();
    stopPrepaint();
    timers.forEach(id => clearTimeout(id)); timers.clear();
    if (window.cancelIdleCallback) idles.forEach(id => window.cancelIdleCallback(id));
    idles.clear();
    slideTimer = infoTimer = rsT = 0;
    if (audio) { try { audio.close(); } catch (e) { /* already closed */ } audio = null; }
    trailPts.length = 0; particles = []; ripples = []; foods = []; snake = null;
    // release canvas backing stores
    for (const c of [cv, trail, ...slides]) if (c.tagName === 'CANVAS') { c.width = 0; c.height = 0; }
    band.remove();
    root.innerHTML = '';
  };
}
