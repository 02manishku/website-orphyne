/* Footer wordmark as a living 3D particle sculpture (after the particle
   letter on emotion-agency.com).

   The ORPHYNE logo is sampled into thousands of very small matte dots spread
   through a shallow 3D volume. The dots never sit still: a slow drifting
   field and each dot's own small orbit keep the whole word swimming, and a
   few loose dots wander around the letters. Every dot is also a spring-loaded
   particle: a spring pulls it home, and the cursor drags it along. Moving the
   cursor through the word drags the dots in the direction of travel and
   churns the whole word, so they stream through all of ORPHYNE and settle
   back once it's left alone. The word also turns toward the pointer in
   perspective.

   The springs and the cursor run on the CPU in typed arrays; the calm drift
   is computed per dot on the GPU, and drawing is one WebGL point draw call
   with depth testing (no sorting). Cream follows the footer's text colour,
   the Y stays red, nothing glints. The loop runs only while the footer is on
   screen. Reduced motion gets the formed word drawn once, still, and without
   WebGL the flat logo simply stays. */

const LOGO = '/brand/logo.svg';
const LOGO_Y = '/brand/logo-y.svg';
const RATIO = 1372 / 257;
const RED = [163 / 255, 33 / 255, 28 / 255];
const F = 2200;               // perspective focal length (css px)
const DEPTH_RANGE = 3000;     // css px of z mapped onto clip space

/* fixed rotation for the CPU flow field, so its swirls never line up with the letters */
const FR = (() => {
  const [a, b, c] = [0.7, 0.4, 0.3];
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
  return [
    cb * cc, -cb * sc, sb,
    sa * sb * cc + ca * sc, -sa * sb * sc + ca * cc, -sa * cb,
    -ca * sb * cc + sa * sc, ca * sb * sc + sa * cc, ca * cb,
  ];
})();

const VS = `
attribute vec4 aP;      // screen x, y (css px), rotated depth, perspective scale
attribute vec2 aT;      // 1 = red dot, brightness
attribute vec4 aR;      // home x, y in the word (css px), random phase, how far this dot wanders
uniform vec2 uRes;
uniform float uDpr, uSize, uShade, uTime, uIdle, uKf;
uniform vec3 uInk, uRed;
varying vec3 vC;
void main() {
  // calm drift: a slowly changing swirl field laid over the word, plus each dot's own orbit
  vec2 q = aR.xy * uKf;
  float t = uTime;
  float a1 = cos(1.3 * q.y + 1.4 * t), a2 = cos(1.1 * q.x - 1.3 * t);
  float a3 = cos(0.7 * q.x - 0.4 * q.y + 1.0 * t), a4 = cos(0.9 * q.x + 0.8 * q.y - 1.7 * t);
  vec2 flow = vec2(1.3 * a1 - 0.4 * a3 + 0.8 * a4, -(1.1 * a2 + 0.7 * a3 + 0.9 * a4)) * 0.45;
  float ph = aR.z * 6.2832;
  vec2 orbit = vec2(sin(t * (1.3 + aR.z) + ph), cos(t * (1.1 + aR.z * 0.8) + ph * 1.7));
  vec2 off = (flow + orbit * 0.6) * uIdle * aR.w;
  vec2 c = (aP.xy + off * aP.w) / uRes * 2.0 - 1.0;
  gl_Position = vec4(c.x, -c.y, clamp(aP.z / ${DEPTH_RANGE.toFixed(1)}, -1.0, 1.0), 1.0);
  gl_PointSize = max(1.0, uSize * aP.w * uDpr * (aR.w > 1.8 ? 0.8 : 1.0));
  float shade = clamp(0.97 - aP.z * uShade, 0.62, 1.0);
  vC = mix(uInk, uRed, aT.x) * aT.y * shade;
}`;
const FS = `
precision mediump float;
varying vec3 vC;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  if (dot(d, d) > 0.25) discard;
  gl_FragColor = vec4(vC, 1.0);
}`;

const loadImg = url => new Promise((res, rej) => {
  const i = new Image();
  i.onload = () => res(i);
  i.onerror = rej;
  i.src = url;
});

function parseColor(c) {
  const m = c.match(/[\d.]+/g);
  if (/^rgb/.test(c) && m) return m.slice(0, 3).map(v => +v / 255);
  if (c[0] === '#' && c.length >= 7) return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
  return [0.925, 0.906, 0.871];
}

function makeProgram(gl) {
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
  return p;
}

export function mountFooterWord(host, { reduced = false, fine = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'ftr__beads';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return () => {};
  let prog;
  try { prog = makeProgram(gl); } catch { return () => {}; }
  host.appendChild(canvas);

  const loc = {
    aP: gl.getAttribLocation(prog, 'aP'), aT: gl.getAttribLocation(prog, 'aT'), aR: gl.getAttribLocation(prog, 'aR'),
    uRes: gl.getUniformLocation(prog, 'uRes'), uDpr: gl.getUniformLocation(prog, 'uDpr'),
    uSize: gl.getUniformLocation(prog, 'uSize'), uShade: gl.getUniformLocation(prog, 'uShade'),
    uInk: gl.getUniformLocation(prog, 'uInk'), uRed: gl.getUniformLocation(prog, 'uRed'),
    uTime: gl.getUniformLocation(prog, 'uTime'), uIdle: gl.getUniformLocation(prog, 'uIdle'),
    uKf: gl.getUniformLocation(prog, 'uKf'),
  };
  const posBuf = gl.createBuffer(), toneBuf = gl.createBuffer(), homeBuf = gl.createBuffer();
  gl.useProgram(prog);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.clearColor(0, 0, 0, 0);

  const ftr = host.closest('.ftr') || host;
  let imgs = null, alive = true, visible = false, ratio = 0, raf = 0, lost = false;
  let W = 0, H = 0, PADX = 0, PADY = 0, dpr = 1, dot = 1, Dz = 1;
  let N = 0, n = 0;                       // sampled / currently simulated
  let px, py, pz, vx, vy, vz, tx, ty, tz, sc, act, sx, sy, out;
  let start = null, last = 0, stir = 0, tapHold = 0, inkKey = '';
  const clock0 = performance.now() / 1000;
  const rot = { x: 0, y: 0 };
  const ptr = { has: false, cx: 0, cy: 0, dx: 0, dy: 0 };
  let tap = null;
  const cost = { sum: 0, frames: 0 };

  function syncInk() {
    const c = getComputedStyle(ftr).color;
    if (c === inkKey) return false;
    inkKey = c;
    gl.useProgram(prog);
    gl.uniform3fv(loc.uInk, parseColor(c));
    return true;
  }

  /* rasterise the logo and fill its letters with blue-noise dots */
  function build() {
    const rect = host.getBoundingClientRect();
    W = Math.round(rect.width);
    H = Math.round(W / RATIO);
    if (!W || !imgs) return false;
    PADX = Math.round(Math.min(56, W * 0.035));
    PADY = Math.round(H * 0.5);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = W + PADX * 2, ch = H + PADY * 2;
    Object.assign(canvas.style, { left: -PADX + 'px', top: -PADY + 'px', width: cw + 'px', height: ch + 'px' });
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);

    const m = document.createElement('canvas');
    m.width = W; m.height = H;
    const g = m.getContext('2d', { willReadFrequently: true });
    g.drawImage(imgs[0], 0, 0, W, H);
    const all = g.getImageData(0, 0, W, H).data;
    g.clearRect(0, 0, W, H);
    g.drawImage(imgs[1], 0, 0, W, H);
    const yy = g.getImageData(0, 0, W, H).data;
    let area = 0;
    for (let i = 3; i < all.length; i += 4) if (all[i] > 70 || yy[i] > 70) area++;

    // very small dots, packed edge to edge; capped so the simulation stays light
    dot = Math.min(1.4, Math.max(0.85, W / 1050));
    const cap = fine && W >= 900 ? 24000 : W >= 600 ? 12000 : 6000;
    let gap = dot;
    if (0.68 * area / (gap * gap) > cap) gap = Math.sqrt(0.68 * area / cap);
    Dz = H * 0.06;

    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const gap2 = gap * gap, gw = Math.ceil(W / gap) + 2, grid = new Map(), pts = [];
    const stepS = gap * 0.5;
    for (let y = stepS / 2; y < H; y += stepS) {
      for (let x = stepS / 2; x < W; x += stepS) {
        const fx = x + (rnd() - 0.5) * stepS, fy = y + (rnd() - 0.5) * stepS;
        const ix = Math.min(W - 1, Math.max(0, fx | 0)), iy = Math.min(H - 1, Math.max(0, fy | 0));
        const a = (iy * W + ix) * 4 + 3;
        const inY = yy[a] > 70;
        if (!(all[a] > 70 || inY)) continue;
        const gx = Math.floor(fx / gap) + 1, gy = Math.floor(fy / gap) + 1;
        let free = true;
        for (let oy = -1; oy <= 1 && free; oy++) for (let ox = -1; ox <= 1 && free; ox++) {
          const cell = grid.get((gy + oy) * gw + gx + ox);
          if (cell) for (let k = 0; k < cell.length; k += 2) {
            const ddx = cell[k] - fx, ddy = cell[k + 1] - fy;
            if (ddx * ddx + ddy * ddy < gap2) { free = false; break; }
          }
        }
        if (!free) continue;
        const key = gy * gw + gx;
        let cell = grid.get(key);
        if (!cell) grid.set(key, cell = []);
        cell.push(fx, fy);
        pts.push(fx, fy, inY ? 1 : 0);
      }
    }
    N = n = pts.length / 3;

    // shuffle, so any prefix is an even subsample if we ever need to drop dots
    const order = new Uint32Array(N).map((_, i) => i);
    for (let i = N - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; const tmp = order[i]; order[i] = order[j]; order[j] = tmp; }

    const A = () => new Float32Array(N);
    px = A(); py = A(); pz = A(); vx = A(); vy = A(); vz = A(); tx = A(); ty = A(); tz = A();
    sc = A(); act = A(); sx = A(); sy = A();
    out = new Float32Array(N * 4);
    const tone = new Float32Array(N * 2);
    const home = new Float32Array(N * 4);
    for (let k = 0; k < N; k++) {
      const i = order[k];
      tx[k] = pts[i * 3] - W / 2;
      ty[k] = pts[i * 3 + 1] - H / 2;
      tz[k] = (rnd() * 2 - 1) * Dz;
      tone[k * 2] = pts[i * 3 + 2];
      tone[k * 2 + 1] = 0.86 + rnd() * 0.14;
      // for the GPU drift: where the dot lives, its phase, and how far it roams (a few loose ones roam far)
      home[k * 4] = tx[k]; home[k * 4 + 1] = ty[k]; home[k * 4 + 2] = rnd();
      home[k * 4 + 3] = rnd() < 0.07 ? 2.2 + rnd() * 2.3 : 0.7 + rnd() * 0.6;
      // start in a loose cloud around the word; each dot is called home left to right
      const th = rnd() * Math.PI * 2, ph = Math.acos(rnd() * 2 - 1), r = 0.35 + rnd() * 0.65;
      px[k] = tx[k] * 0.25 + Math.cos(th) * Math.sin(ph) * r * W * 0.6;
      py[k] = ty[k] * 0.25 + Math.sin(th) * Math.sin(ph) * r * H * 1.6;
      pz[k] = Math.cos(ph) * r * W * 0.35;
      act[k] = 0.1 + (tx[k] / W + 0.5) * 0.75 + rnd() * 0.3;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, toneBuf);
    gl.bufferData(gl.ARRAY_BUFFER, tone, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, homeBuf);
    gl.bufferData(gl.ARRAY_BUFFER, home, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, out.byteLength, gl.DYNAMIC_DRAW);

    gl.useProgram(prog);
    gl.uniform2f(loc.uRes, cw, ch);
    gl.uniform1f(loc.uDpr, dpr);
    gl.uniform1f(loc.uSize, dot);
    gl.uniform1f(loc.uShade, 1 / (Dz * 6));
    gl.uniform1f(loc.uKf, (Math.PI * 2) / (W * 0.05));
    gl.uniform3fv(loc.uRed, RED);
    inkKey = '';
    syncInk();
    return true;
  }

  function settle() {
    for (let i = 0; i < N; i++) { px[i] = tx[i]; py[i] = ty[i]; pz[i] = tz[i]; vx[i] = vy[i] = vz[i] = 0; sc[i] = 0; }
  }

  function draw(t, idle) {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!n) return;
    gl.useProgram(prog);
    gl.uniform1f(loc.uTime, t);
    gl.uniform1f(loc.uIdle, idle);
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, out.subarray(0, n * 4));
    gl.enableVertexAttribArray(loc.aP);
    gl.vertexAttribPointer(loc.aP, 4, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, toneBuf);
    gl.enableVertexAttribArray(loc.aT);
    gl.vertexAttribPointer(loc.aT, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, homeBuf);
    gl.enableVertexAttribArray(loc.aR);
    gl.vertexAttribPointer(loc.aR, 4, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.POINTS, 0, n);
  }

  /* project every dot through the current tilt into canvas space */
  function project() {
    const cy = Math.cos(rot.y), sy_ = Math.sin(rot.y), cx = Math.cos(rot.x), sx_ = Math.sin(rot.x);
    const ox = PADX + W / 2, oy = PADY + H / 2;
    for (let i = 0; i < n; i++) {
      const x = px[i], y = py[i], z = pz[i];
      const x1 = x * cy - z * sy_, z1 = x * sy_ + z * cy;
      const y1 = y * cx - z1 * sx_, z2 = y * sx_ + z1 * cx;
      const k = F / (F + z2);
      const X = ox + x1 * k, Y = oy + y1 * k;
      sx[i] = X; sy[i] = Y;
      const o = i * 4;
      out[o] = X; out[o + 1] = Y; out[o + 2] = z2; out[o + 3] = k;
    }
  }

  function frame(now) {
    raf = 0;
    if (!alive || lost) return;
    const t0 = performance.now();
    const t = now / 1000;
    const f = last ? Math.min(3, (now - last) / 16.667) : 1;   // 1 = one 60 fps frame
    last = now;
    // the scattered dots fly home once, the first time the word is well in view (after the intro)
    if (start === null && ratio >= 0.4 && !document.body.classList.contains('is-loading')) start = t;
    const el = start === null ? -1 : t - start;

    // pointer in canvas space, and how far it moved since the last frame
    const r = canvas.getBoundingClientRect();
    let mx = -1e5, my = -1e5, over = false;
    let mvx = ptr.dx / f, mvy = ptr.dy / f;
    ptr.dx = ptr.dy = 0;
    const ml = Math.hypot(mvx, mvy);
    if (ml > 40) { mvx *= 40 / ml; mvy *= 40 / ml; }
    if (ptr.has) {
      mx = ptr.cx - r.left; my = ptr.cy - r.top;
      over = mx > PADX - 24 && mx < PADX + W + 24 && my > PADY - 40 && my < PADY + H + 40;
    }
    if (tapHold > 0) tapHold -= f / 60;
    // moving the cursor over the word stirs all of it; resting lets it settle
    const goal = tapHold > 0 ? 0.8 : over ? Math.min(0.6, ml / 40) : 0;
    stir += (goal - stir) * Math.min(1, (goal > stir ? 0.12 : 0.14) * f);

    // tilt toward the pointer while it's over the word, otherwise sway slowly
    let ry, rx;
    if (fine && over) { ry = ((mx - PADX) / W - 0.5) * 0.26; rx = -((my - PADY) / H - 0.5) * 0.08; }
    else { ry = Math.sin(t * 0.3) * 0.09; rx = Math.sin(t * 0.21) * 0.035; }
    rot.y += (ry - rot.y) * Math.min(1, 0.09 * f);
    rot.x += (rx - rot.x) * Math.min(1, 0.09 * f);

    // a tap on touch screens kicks the dots out from the finger
    let tx0 = 0, ty0 = 0, tapOn = false;
    if (tap) { tx0 = tap.x - r.left; ty0 = tap.y - r.top; tapOn = true; tap = null; }

    const R0 = W * 0.025, R1 = W * 0.078, iR = 1 / (R1 - R0);
    const RT = W * 0.16;
    const capF = W * 0.0046;                      // max push per frame from the cursor
    const vmax = W * 0.014;
    const kf = (Math.PI * 2) / (W * 0.12), kt = (Math.PI * 2) / (W * 0.035), tf = t * 0.35;
    const flyFlow = W * 5e-5, turbBase = W * 3e-5;
    const formed = el > 4;
    const springBase = formed ? 0.024 : 0.011;
    const damp = Math.pow(formed ? 0.8 : 0.88, f);
    const decay = f / (60 * (over ? 0.55 : 0.3)); // stirred dots stay loose ~0.5 s, ~0.3 s once the cursor leaves
    const drag = over && ml > 0.05;
    const sweep = W * 0.42, iSweep = 1 / (sweep * sweep);

    for (let i = 0; i < n; i++) {
      const x = px[i], y = py[i], z = pz[i];
      let ax = 0, ay = 0, az = 0, fm = 0;

      if (drag) {
        const ddx = sx[i] - mx, ddy = sy[i] - my;
        // the whole word feels a gentle current in the direction the cursor moves
        const wide = Math.exp(-(ddx * ddx) * iSweep) * 0.016;
        ax += mvx * wide; ay += mvy * wide;
        // dots under the cursor are dragged along with it
        if (ddx < R1 && ddx > -R1 && ddy < R1 && ddy > -R1) {
          const d = Math.sqrt(ddx * ddx + ddy * ddy);
          if (d < R1) {
            let m = d <= R0 ? 1 : 1 - (d - R0) * iR;
            m = m * m * (3 - 2 * m);
            let fx = mvx * 0.2 * m, fy = mvy * 0.2 * m;
            const fl = Math.sqrt(fx * fx + fy * fy);
            if (fl > capF) { fx *= capF / fl; fy *= capF / fl; }
            fm = Math.min(1, fl / capF) * 0.8;
            ax += fx; ay += fy; az -= Math.min(fl, capF) * 0.4;
          }
        }
      }
      if (tapOn) {
        const ddx = sx[i] - tx0, ddy = sy[i] - ty0, d = Math.sqrt(ddx * ddx + ddy * ddy);
        if (d < RT) {
          const m = 1 - d / RT, inv = 1 / (d || 1);
          ax += ddx * inv * m * capF * 1.2; ay += ddy * inv * m * capF * 1.2; az -= m * capF;
          fm = Math.max(fm, m);
        }
      }

      // stirred dots stay loose for a while before the spring takes them home
      let s = sc[i];
      const st = Math.min(1, fm * 1.5);
      s = st > s ? s + (st - s) * Math.min(1, 0.25 * f) : Math.max(0, s - decay);
      sc[i] = s;
      let hold = Math.min(1, s / 0.35);
      hold = hold * hold * (3 - 2 * hold);

      const live = el >= act[i];
      if (live) {
        const dx = tx[i] - x, dy = ty[i] - y, dz = tz[i] - z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const amp = 1 + Math.min(3, dist / (W * 0.12));
        const loose = Math.max(0.15, (1 - fm * 0.8) * (1 - hold * 0.7) * (1 - stir * 0.35));
        const k = springBase * amp * loose;
        ax += dx * k; ay += dy * k; az += dz * k;
      }

      // CPU flow only while a dot waits in the cloud or has been stirred (the calm drift is on the GPU)
      const churn = fm * 1.4 + hold * 0.9 + stir * 0.6;
      if (!live || churn > 0.02) {
        const qx = FR[0] * x + FR[1] * y + FR[2] * z;
        const qy = FR[3] * x + FR[4] * y + FR[5] * z;
        const qz = FR[6] * x + FR[7] * y + FR[8] * z;
        let cx_ = 0, cy_ = 0, cz_ = 0;
        if (!live) {
          // a wide, slow swirl while it floats in the cloud before its turn to fly home
          cx_ = flyFlow * (0.8 * Math.cos(0.8 * qy * kf + 1.3 * tf) - 0.9 * Math.cos(0.9 * qz * kf + 1.1 * tf));
          cy_ = flyFlow * (1.3 * Math.cos(1.3 * qz * kf - 0.7 * tf) - 1.2 * Math.cos(1.2 * qx * kf - 0.8 * tf));
          cz_ = flyFlow * (1.6 * Math.cos(1.6 * qx * kf + 0.6 * tf) - 1.0 * Math.cos(qy * kf + 0.9 * tf));
        }
        if (churn > 0.02) {
          // fine turbulence wherever the word is stirred, so dots stream rather than letters bend
          const ts = churn * turbBase;
          cx_ += ts * (0.8 * Math.cos(0.8 * qy * kt + 2.1 * tf) - 0.9 * Math.cos(0.9 * qz * kt - 1.7 * tf));
          cy_ += ts * (1.3 * Math.cos(1.3 * qz * kt + 1.5 * tf) - 1.2 * Math.cos(1.2 * qx * kt + 1.9 * tf));
          cz_ += ts * (1.6 * Math.cos(1.6 * qx * kt - 1.2 * tf) - 1.0 * Math.cos(qy * kt + 2.3 * tf));
        }
        ax += FR[0] * cx_ + FR[3] * cy_ + FR[6] * cz_;
        ay += FR[1] * cx_ + FR[4] * cy_ + FR[7] * cz_;
        az += FR[2] * cx_ + FR[5] * cy_ + FR[8] * cz_;
      }

      let vxi = (vx[i] + ax * f) * damp, vyi = (vy[i] + ay * f) * damp, vzi = (vz[i] + az * f) * damp;
      const sp = Math.sqrt(vxi * vxi + vyi * vyi + vzi * vzi);
      if (sp > vmax) { const q = vmax / sp; vxi *= q; vyi *= q; vzi *= q; }
      vx[i] = vxi; vy[i] = vyi; vz[i] = vzi;
      px[i] = x + vxi * f; py[i] = y + vyi * f; pz[i] = z + vzi * f;
    }

    project();
    // the calm drift grows while the cursor churns the word
    draw(t - clock0, W * 0.0032 * (1 + stir * 0.5));

    // if this device struggles, quietly simulate fewer dots
    if (el > 2.5) cost.sum += performance.now() - t0;
    if (el > 2.5 && ++cost.frames === 45) {
      if (cost.sum / 45 > 7 && n > 1500) n = Math.max(1500, Math.round(n * 0.7));
      cost.sum = 0; cost.frames = 0;
    }

    if (visible) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf && alive && !lost) raf = requestAnimationFrame(frame); };

  function drawStill() {
    if (!N) return;
    settle();
    rot.x = rot.y = 0;
    if (start === null) start = 0;
    project();
    draw(0, 0);
  }

  const onMove = e => {
    if (e.pointerType !== 'mouse') return;
    if (ptr.has) { ptr.dx += e.clientX - ptr.cx; ptr.dy += e.clientY - ptr.cy; }
    ptr.cx = e.clientX; ptr.cy = e.clientY; ptr.has = true;
  };
  const onOut = e => { if (!e.relatedTarget) { ptr.has = false; ptr.dx = ptr.dy = 0; } };
  const onBlur = () => { ptr.has = false; ptr.dx = ptr.dy = 0; };
  const onDown = e => {
    if (e.pointerType === 'mouse') return;
    const r = host.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top - 40 || e.clientY > r.bottom + 40) return;
    tap = { x: e.clientX, y: e.clientY };
    tapHold = 0.8;
    kick();
  };
  if (!reduced) {
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerout', onOut);
    window.addEventListener('blur', onBlur);
    window.addEventListener('pointerdown', onDown, { passive: true });
  }

  const io = new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    ratio = en.intersectionRatio;
    if (!visible) return;
    last = 0; ptr.dx = ptr.dy = 0;
    if (reduced) { if (ratio >= 0.2) drawStill(); } else kick();
  }, { threshold: [0, 0.2, 0.4, 0.6, 1] });

  let rzT = 0, lastW = 0;
  const ro = new ResizeObserver(() => {
    clearTimeout(rzT);
    rzT = setTimeout(() => {
      const w = Math.round(host.getBoundingClientRect().width);
      if (!w || w === lastW || lost) return;
      lastW = w;
      const began = start !== null;
      if (!build()) return;
      if (reduced) { drawStill(); return; }
      if (began) { settle(); start = -Infinity; }
      kick();
    }, 150);
  });

  // the page tints the footer per chapter; keep the cream dots in step with it
  const inkTimer = setInterval(() => {
    if (!visible || lost) return;
    if (syncInk() && reduced) draw(0, 0);
  }, 300);

  const onLost = e => {
    e.preventDefault();
    lost = true;
    cancelAnimationFrame(raf); raf = 0;
    host.classList.remove('has-beads');
  };
  canvas.addEventListener('webglcontextlost', onLost);

  Promise.all([loadImg(LOGO), loadImg(LOGO_Y)]).then(list => {
    if (!alive) return;
    imgs = list;
    if (!build()) return;
    lastW = W;
    host.classList.add('has-beads');
    io.observe(host);
    ro.observe(host);
  }).catch(() => { /* keep the flat logo */ });

  return () => {
    alive = false;
    cancelAnimationFrame(raf);
    io.disconnect(); ro.disconnect();
    clearInterval(inkTimer); clearTimeout(rzT);
    window.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerout', onOut);
    window.removeEventListener('blur', onBlur);
    window.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('webglcontextlost', onLost);
    host.classList.remove('has-beads');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    canvas.remove();
  };
}
