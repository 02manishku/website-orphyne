/* Shared helpers for every home-page module. Keep this file small and stable:
   section modules import from it, so changing a signature breaks them. */

export const BRAND = {
  name: 'ORPHYNE',
  mark: '™',
  tagline: 'NOT ANOTHER FASHION AGENCY.',
  email: 'hello@orphyne.com',
};

export const DESIGN_W = 1024;

/* Current design→screen scale (viewport width / 1024). */
export function getScale() {
  return window.__vScale || window.innerWidth / DESIGN_W;
}

/* Device pixel ratio to give WebGL / 2D canvases inside #page so they stay
   crisp after the page is scaled. Size canvases in DESIGN px
   (element.clientWidth / clientHeight) and multiply by this. */
export const MAX_PIXEL_RATIO = 1.5; // global ceiling: keeps every canvas light on hi-dpi screens
export function pixelRatio(max = MAX_PIXEL_RATIO) {
  return Math.min(max, MAX_PIXEL_RATIO, (window.devicePixelRatio || 1) * getScale());
}

/* Calls cb(true/false) as `el` enters/leaves the viewport (with margin).
   Use it to pause render loops, videos and timers when off-screen.
   Returns a function that stops observing. */
export function onVisible(el, cb, rootMargin = '200px') {
  const io = new IntersectionObserver(entries => {
    for (const e of entries) cb(e.isIntersecting);
  }, { rootMargin });
  io.observe(el);
  return () => io.disconnect();
}

/* Pointer position relative to an element, in DESIGN px, correct under the
   page's zoom/transform scaling. */
export function localPointer(el, evt) {
  const r = el.getBoundingClientRect();
  const sx = el.offsetWidth ? r.width / el.offsetWidth : 1;
  const sy = el.offsetHeight ? r.height / el.offsetHeight : 1;
  return { x: (evt.clientX - r.left) / sx, y: (evt.clientY - r.top) / sy, w: el.offsetWidth, h: el.offsetHeight };
}

/* rAF loop that only runs while `el` is near the viewport. tick(t, dt) gets
   seconds. Returns { stop() }. */
export function visibleLoop(el, tick) {
  let raf = 0, last = 0, on = false, dead = false;
  const frame = now => {
    if (!on || dead) return;
    const t = now / 1000, dt = last ? Math.min(0.1, t - last) : 0.016;
    last = t;
    tick(t, dt);
    raf = requestAnimationFrame(frame);
  };
  const stopObs = onVisible(el, v => {
    on = v;
    cancelAnimationFrame(raf);
    if (v && !dead) { last = 0; raf = requestAnimationFrame(frame); }
  });
  return { stop() { dead = true; cancelAnimationFrame(raf); stopObs(); } };
}

export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Small seeded PRNG for deterministic procedural art. */
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
