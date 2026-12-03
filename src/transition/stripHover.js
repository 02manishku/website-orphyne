/* Builds the 9-slice hover layer inside every [data-strip-hover] element
   under `root`. Safe to call repeatedly. */
export function applyStripHover(root = document) {
  root.querySelectorAll('[data-strip-hover]').forEach(el => {
    if (el.__strips) return;
    el.__strips = true;
    const src = el.getAttribute('data-strip-hover');
    const wrap = document.createElement('div');
    wrap.className = 'strip-hover';
    wrap.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 9; i++) {
      const slice = document.createElement('div');
      slice.className = 'strip-hover__slice';
      slice.style.transitionDelay = `${i * 20}ms`;
      const img = document.createElement('div');
      img.className = 'strip-hover__img';
      img.style.backgroundImage = `url("${src}")`;
      img.style.backgroundPosition = `${(i / 8) * 100}% center`;
      slice.appendChild(img);
      wrap.appendChild(slice);
    }
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.appendChild(wrap);
  });
}
