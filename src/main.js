import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import './style.css';
import { BRAND, MANIFESTO, MAGAZINE, MANIFESTO_SIDE, COLLAGE, PROJECTS, NEXT, HERO_TRAIL, HERO_SLIDES } from './data.js';

gsap.registerPlugin(ScrollTrigger);
// phones resize the viewport whenever the address bar slides; don't re-measure every time
ScrollTrigger.config({ ignoreMobileResize: true });

const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;

const THEMES = {
  ink: ['#0a0a0a', '#ece7de'],
  forest: ['#0c1512', '#dde4d8'],
  grey: ['#a9a9a9', '#111111'],
  red: ['#8a1c18', '#f3e9dd'],
  paper: ['#f1eee8', '#121212'],
};
const BY_ID = Object.fromEntries(PROJECTS.map(p => [p.id, p]));

/* ================= templates ================= */
const src = (set, key, w) => `/img/${set}/${key}-${w}.webp`;
const img = (set, key, alt, sizes = '(max-width: 899px) 80vw, 42vw', eager = false) =>
  `<img src="${src(set, key, 600)}" srcset="${src(set, key, 600)} 600w, ${src(set, key, 1200)} 1200w" sizes="${sizes}" alt="${alt}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" draggable="false">`;
const heroImg = (set, key, eager = false) =>
  `<img src="${src(set, key, 600)}" srcset="${src(set, key, 600)} 600w, ${src(set, key, 800)} 800w, ${src(set, key, 1200)} 1200w" sizes="(max-width: 899px) 66vw, 40vw" alt="" fetchpriority="${eager ? 'high' : 'low'}" decoding="async" draggable="false">`;
const fig = (p, key) =>
  `<button class="fig" type="button" data-lb="${p.id}:${key}" aria-label="Open image from ${p.title}"><span class="fig__in">${img(p.id, key, `${p.title} — House of Orphyne`)}</span></button>`;
const logo = (mono = false) => `<span class="logo${mono ? ' logo--mono' : ''}" role="img" aria-label="Orphyne"><i></i><i></i></span>`;
const title = t => t.replace(/ (of|the) /gi, ' <em>$1</em> ').replace(/(^|\s)& /g, '$1<em>&amp;</em> ');
const lines = t => t.split('|').map(l => `<span class="ln"><span>${title(l)}</span></span>`).join('');
const cred = list => `<dl class="cred">${list.map(([k, v]) => `<div><dt class="mono">${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const top = p => `<div class="ch__top mono"><span>N° ${p.no}</span><span>${p.kind}</span><span>${p.year}</span></div>`;
const SPLIT = { aod: 'Anatomy|of Lust', atw: 'After|the White', sss: 'Skin, Sin|& System' };

/* ---------- project pages ---------- */
const BODY = {
  aod: p => `
    <div class="ch__head">
      ${top(p)}
      <h1 class="ch__title">${lines(SPLIT.aod)}</h1>
      <div class="ch__info"><p class="ch__blurb">${p.blurb}</p>${cred(p.credits)}</div>
    </div>
    <div class="strip" aria-label="${p.title} gallery">
      <div class="strip__track">
        ${p.frames.slice(0, 11).map(k => fig(p, k)).join('')}
        <div class="strip__word" aria-hidden="true"><em>lust</em></div>
        ${p.frames.slice(11).map(k => fig(p, k)).join('')}
      </div>
      <div class="strip__hud mono" aria-hidden="true"><span>01</span><span class="strip__bar"><i></i></span><span>${String(p.frames.length).padStart(2, '0')} frames</span></div>
    </div>`,
  atw: p => `
    <div class="cover">
      <div class="cover__img">${img('atw', p.cover, 'After the White — a veiled figure in a forest', '100vw', true)}</div>
      <div class="cover__t">${top(p)}<h1 class="ch__title">${lines(SPLIT.atw)}</h1></div>
    </div>
    <div class="ch__head" style="padding-top:clamp(40px,7vh,90px)">
      <div class="ch__info"><p class="ch__blurb">${p.blurb}</p>${cred(p.credits)}</div>
    </div>
    <div class="drift">${p.frames.map(k => fig(p, k)).join('')}</div>
    <div class="blood" data-theme="ink">
      <p>and then, the red.</p>
      ${p.red.map(k => fig(p, k)).join('')}
    </div>`,
  sss: p => `
    <div class="ch__head">
      ${top(p)}
      <h1 class="ch__title">${lines(SPLIT.sss)}</h1>
    </div>
    <div class="sss__cover">
      <p class="ch__blurb">This is not a collection about looking beautiful inside the rules. ${p.blurb}</p>
      ${fig(p, p.cover)}
    </div>
    <dl class="defs">${p.defs.map(([k, v]) => `<div><dt>${k.replace('I', '<b>I</b>').replace(/T(?=E)/, '<b>T</b>')}</dt><dd>${v}</dd></div>`).join('')}</dl>
    <div class="spreads">
      ${p.spreads.map(s => `<article class="spread">
        <div class="spread__imgs${s.img2 ? '' : ' is-one'}">${fig(p, s.img)}${s.img2 ? fig(p, s.img2) : ''}</div>
        <div class="spread__q"><blockquote>${s.quote}</blockquote><cite class="mono">${s.name}</cite></div>
      </article>`).join('')}
    </div>
    <div class="posters">${p.posters.map(k => fig(p, k)).join('')}</div>
    <p class="closing">${p.closing.replace('It is a defection.', '<b>It is a defection.</b>')}</p>
    <div class="ch__foot">${cred(p.credits)}</div>`,
};

function projectView(p) {
  const next = PROJECTS[(PROJECTS.indexOf(p) + 1) % PROJECTS.length];
  return `
  <article class="ch ch--${p.id}" data-theme="${p.theme}">${BODY[p.id](p)}</article>
  <section class="nxt" data-theme="${next.theme}">
    <a class="nxt__link" href="/work/${next.id}">
      <span class="mono">Next story — N° ${next.no}</span>
      <span class="nxt__img liquid">${img(next.id, next.cover, '', '(max-width: 899px) 60vw, 26vw')}</span>
      <span class="nxt__t">${title(next.title)}</span>
    </a>
    <a class="nxt__back mono" href="/#work">← All work</a>
  </section>`;
}

/* ---------- home ---------- */
// a tilted wall of photos; each row holds its photos twice so it can loop without a seam
const collage = () => `
    <div class="wall" aria-hidden="true"><div class="wall__tilt">
      ${COLLAGE.map(row => `<div class="wall__row"><div class="wall__track">${[...row, ...row].map(([s, k]) => `<img src="${src(s, k, 400)}" width="400" height="${s === 'sss' ? 566 : 500}" alt="" fetchpriority="low" decoding="async" draggable="false">`).join('')}</div></div>`).join('')}
    </div></div>`;
function homeView() {
  return `
  <section class="hero" id="top" data-theme="ink">
    <div class="hero__trail" aria-hidden="true"></div>
    <div class="hero__frame" aria-hidden="true">${HERO_SLIDES.map(([s, k], i) => (i ? `<div data-slide="${s}:${k}"></div>` : `<div class="is-on">${heroImg(s, k, true)}</div>`)).join('')}</div>
    <p class="hero__houseof" aria-hidden="true">House of</p>
    <h1 class="hero__logo"><span class="sr">${BRAND.name}</span>${logo(true)}</h1>
    <div class="hero__meta mono"><span>${BRAND.line}</span></div>
  </section>

  <section class="mani mani--${MANIFESTO_SIDE}" data-theme="ink">
    <p class="mani__txt">${MANIFESTO.split(' ').map(w => `<span class="w">${w}</span>`).join(' ')}</p>
    ${MANIFESTO_SIDE === 'collage' ? collage() : `
    <div class="mani__fig">
      <div class="mag" role="group" tabindex="0" aria-roledescription="magazine" aria-label="Orphyne covers. Click the right side to turn the page, the left side to go back.">
        ${MAGAZINE.map(([s, k], n) => `<div class="mag__page"${n ? ' hidden' : ''}><div class="mag__face liquid">${n ? `<img data-src="${src(s, k, 600)}" data-srcset="${src(s, k, 600)} 600w, ${src(s, k, 1200)} 1200w" sizes="(max-width: 899px) 64vw, 26vw" alt="" decoding="async" draggable="false">` : img(s, k, 'Orphyne magazine cover', '(max-width: 899px) 64vw, 26vw')}</div><i class="mag__shade"></i></div>`).join('')}
        <i class="mag__curl"></i>
      </div>
    </div>
    `}
    <p class="mani__sub">${BRAND.name} is a network of designers, photographers, models and editors making conceptual fashion shoots and films.</p>
  </section>

  <section class="idx" id="work" data-theme="ink">
    <div class="idx__head mono"><span>Selected work</span><span>${PROJECTS.length} stories</span></div>
    <ol>
      ${PROJECTS.map(p => `<li><a href="/work/${p.id}" data-peek="${p.id}"><span class="mono">${p.no}</span><span class="idx__t">${title(p.title)}</span><span class="idx__k mono">${p.kind}</span></a></li>`).join('')}
      <li><div class="idx__soon"><span class="mono">04</span><span class="idx__t"><em>${NEXT.title}</em></span><span class="idx__k mono">Fashion film · ${NEXT.note}</span></div></li>
    </ol>
  </section>

  ${PROJECTS.map(p => `
  <section class="tz" data-theme="${p.theme}">
    <a class="tz__link" href="/work/${p.id}" aria-label="Open ${p.title}">
      ${top(p)}
      <div class="tz__img liquid">${img(p.id, p.tease || p.cover, `${p.title} — House of Orphyne`, '(max-width: 899px) 78vw, 36vw')}</div>
      <h2 class="tz__t ch__title">${lines(SPLIT[p.id])}</h2>
      <span class="tz__go mono">Open the story <i>→</i></span>
    </a>
  </section>`).join('')}

  <section class="next" data-theme="red" aria-label="Next: ${NEXT.title}">
    <div class="mono"><span>N° 04</span><span>Next</span><span>${NEXT.note}</span></div>
    <div><h2 class="next__t">${NEXT.title}</h2><p class="next__l">${NEXT.line}</p></div>
  </section>

  <section class="house" id="house" data-theme="paper">
    <h2 class="house__h">${lines('The|House')}</h2>
    <p class="house__p">Nothing here was made by one person. Every story is credited to the people who built it.</p>
    <div class="house__grid">${PROJECTS.map(p => `<div><h3>${title(p.title)}</h3>${cred(p.credits)}</div>`).join('')}</div>
  </section>`;
}

/* ---------- page not found: the O stands in for the zero ---------- */
function lostView() {
  return `
  <section class="lost" data-theme="ink">
    <p class="mono">Error 404</p>
    <h1 class="lost__n" aria-label="404"><span>4</span><i class="lost__o"><b></b><b></b></i><span>4</span></h1>
    <p class="lost__l">This page is not part of the house.</p>
    <a class="lost__a mono" href="/">Return home <i>→</i></a>
  </section>`;
}

/* ---------- shell: everything that survives a page change ---------- */
$('#app').innerHTML = `
<div class="loader" aria-hidden="true"><div class="loader__row"><span></span><span class="loader__count mono">000</span></div></div>
<div class="intro" aria-hidden="true">
  <i class="intro__fill"></i>
  <div class="intro__logo">${logo()}</div>
  <i class="intro__o intro__ring"></i><i class="intro__o intro__star"></i>
</div>

<header class="hdr mono">
  <a class="hdr__brand" href="/" aria-label="House of Orphyne, home">${logo(true)}</a>
  <nav aria-label="Main"><a href="/#work">Work</a><a href="/#house">The House</a><a href="${BRAND.instagram}" target="_blank" rel="noopener">Instagram</a></nav>
  <button class="hdr__menu" type="button" aria-expanded="false" aria-controls="menu">Menu</button>
</header>

<div class="menu" id="menu" role="dialog" aria-modal="true" aria-label="Menu" hidden>
  <div class="menu__bar mono"><a class="hdr__brand" href="/">${logo(true)}</a><button type="button" class="menu__x">Close</button></div>
  <ol class="menu__list">
    ${PROJECTS.map(p => `<li><a href="/work/${p.id}"><span class="mono">${p.no}</span><span class="menu__t"><span>${title(p.title)}</span></span></a></li>`).join('')}
    <li class="is-soon"><div><span class="mono">04</span><span class="menu__t"><span><em>${NEXT.title}</em> <small class="mono">${NEXT.note}</small></span></span></div></li>
  </ol>
  <div class="menu__foot mono"><a href="/">Home</a><a href="/#house">The House</a><a href="${BRAND.instagram}" target="_blank" rel="noopener">Instagram ↗</a><a href="${BRAND.linkedin}" target="_blank" rel="noopener">LinkedIn ↗</a></div>
</div>

<main id="view"></main>

<footer class="ftr" data-theme="ink">
  <div class="ftr__mark"><p class="ftr__houseof">House of</p><div class="ftr__word">${logo()}</div></div>
  <nav class="ftr__links mono" aria-label="Elsewhere">
    <div class="ftr__social"><span class="ftr__lbl">Follow</span><a href="${BRAND.instagram}" target="_blank" rel="noopener">Instagram <i aria-hidden="true">↗</i></a><a href="${BRAND.linkedin}" target="_blank" rel="noopener">LinkedIn <i aria-hidden="true">↗</i></a></div>
    <a class="ftr__top" href="#top" data-top>Back to top <i aria-hidden="true">↑</i></a>
  </nav>
  <div class="ftr__base mono"><span>© 2026 ${BRAND.name}</span><span>${BRAND.line}</span></div>
</footer>

<button class="prog" type="button" aria-label="Back to top">
  <i class="prog__dim"></i><i class="prog__fill"></i><i class="prog__star"></i>
</button>

<div class="peek" aria-hidden="true">${(FINE ? PROJECTS : []).map(p => `<img data-peek-img="${p.id}" src="${src(p.id, p.tease || p.cover, 600)}" alt="" loading="lazy">`).join('')}</div>
<div class="lb" role="dialog" aria-modal="true" aria-label="Image viewer">
  <div class="lb__bar mono"><span class="lb__cap"></span><button type="button" class="lb__x">Close ✕</button></div>
  <div class="lb__stage"><img alt=""></div>
  <div class="lb__nav mono"><button type="button" class="lb__p">← Prev</button><span class="lb__n"></span><button type="button" class="lb__nx">Next →</button></div>
</div>

<div class="iris" aria-hidden="true"></div><i class="iris-o" aria-hidden="true"></i>
<svg class="fx" aria-hidden="true"><filter id="liquid" x="-10%" y="-10%" width="120%" height="120%">
  <feTurbulence type="fractalNoise" baseFrequency="0.011 0.017" numOctaves="2" seed="4" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G"/>
</filter></svg>`;

document.body.classList.add('is-loading');
const view = $('#view');

/* footer wordmark: 3D bead sculpture, loaded only when the footer gets close */
{
  const word = $('.ftr__word');
  const near = new IntersectionObserver(([en]) => {
    if (!en.isIntersecting) return;
    near.disconnect();
    import('./ftrWord.js').then(m => m.mountFooterWord(word, { reduced: RM, fine: FINE })).catch(() => {});
  }, { rootMargin: '0px 0px 900px 0px' });
  near.observe(word);
}

/* ================= smooth scroll ================= */
let lenis = null;
if (!RM) {
  lenis = new Lenis({ duration: 1.15, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}
const jump = y => (lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, typeof y === 'number' ? y : $(y)?.offsetTop || 0));
const glide = target => (lenis ? lenis.scrollTo(target, { duration: 1.6 }) : (typeof target === 'number' ? scrollTo(0, target) : $(target)?.scrollIntoView()));

/* ================= per-page scenes ================= */
let disposers = [];
const setTheme = (name, instant) => {
  const [bg, ink] = THEMES[name];
  gsap.to(root, { '--bg': bg, '--ink': ink, duration: instant || RM ? 0 : 0.9, ease: 'power2.out', overwrite: true });
};

function scenes() {
  const mm = gsap.matchMedia();
  disposers.push(() => mm.revert());

  // pinned horizontal filmstrip (desktop); phones get a native swipe row
  const strip = $('.strip', view);
  if (strip) mm.add('(min-width: 900px)', () => {
    const track = $('.strip__track', strip);
    if (RM) { strip.style.overflowX = 'auto'; return; }
    const dist = () => track.scrollWidth - innerWidth;
    gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: strip, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.7, invalidateOnRefresh: true,
        onUpdate: s => gsap.set('.strip__bar i', { scaleX: s.progress }) },
    });
  });

  // colour worlds
  $$('[data-theme]').forEach(sec => ScrollTrigger.create({
    trigger: sec, start: 'top 55%', end: 'bottom 55%',
    onToggle: s => s.isActive && setTheme(sec.dataset.theme),
  }));

  if (RM) return;
  const st = (trigger, extra) => ({ trigger, start: 'top 88%', ...extra });

  if ($('.hero', view)) {
    gsap.to('.hero__frame', { yPercent: 18, scale: 1.12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero__logo', { yPercent: -60, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.fromTo('.mani__txt .w', FINE ? { opacity: 0.12, filter: 'blur(10px)' } : { opacity: 0.14 }, {
      opacity: 1, ...(FINE ? { filter: 'blur(0px)' } : {}), stagger: 0.08, ease: 'none',
      scrollTrigger: { trigger: '.mani__txt', start: 'top 80%', end: 'bottom 45%', scrub: 0.6 },
    });
    if ($('.mag', view)) gsap.from('.mag', { opacity: 0, y: 70, rotationY: -28, transformPerspective: 1200, duration: 1.7, ease: 'expo.out', scrollTrigger: { trigger: '.mani__fig', start: 'top 85%', once: true } });
    // the magazine is held in the hand: it tilts toward the cursor
    if (FINE && $('.mani__fig', view)) {
      const figEl = $('.mani__fig'), zone = $('.mani');
      gsap.set(figEl, { transformPerspective: 900 });
      const rx = gsap.quickTo(figEl, 'rotationX', { duration: 0.9, ease: 'power3' }), ry = gsap.quickTo(figEl, 'rotationY', { duration: 0.9, ease: 'power3' });
      zone.addEventListener('mousemove', e => {
        const r = figEl.getBoundingClientRect();
        ry(gsap.utils.clamp(-11, 11, ((e.clientX - (r.left + r.width / 2)) / innerWidth) * 26));
        rx(gsap.utils.clamp(-9, 9, ((r.top + r.height / 2 - e.clientY) / innerHeight) * 22));
      });
      zone.addEventListener('mouseleave', () => { rx(0); ry(0); });
    }
    const wall = $('.wall', view);
    if (wall) {
      gsap.from(wall, { opacity: 0, duration: 1.6, ease: 'power2.out', scrollTrigger: { trigger: '.mani', start: 'top 75%', once: true } });
      // the rows also slide a little with the scroll, alternating direction
      $$('.wall__row', wall).forEach((row, n) => gsap.fromTo(row, { xPercent: n % 2 ? -5 : 5 }, { xPercent: n % 2 ? 5 : -5, ease: 'none', scrollTrigger: { trigger: '.mani', start: 'top bottom', end: 'bottom top', scrub: 0.8 } }));
      // only animate while it is on screen
      const io = new IntersectionObserver(([en]) => wall.classList.toggle('is-live', en.isIntersecting));
      io.observe(wall);
      disposers.push(() => io.disconnect());
    }
    $$('.idx li').forEach((li, i) => gsap.from(li, { y: 50, opacity: 0, duration: 1, ease: 'expo.out', delay: i * 0.05, scrollTrigger: { trigger: '.idx ol', start: 'top 85%' } }));
    gsap.from('.next__t', { scale: 0.7, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.next', start: 'top 80%', end: 'center center', scrub: 0.6 } });
  }

  // teasers: the cover rises through its frame while the title drifts across it
  $$('.tz', view).forEach(tz => {
    gsap.from($('.tz__img', tz), { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.5, ease: 'expo.out', scrollTrigger: { trigger: tz, start: 'top 70%' } });
    gsap.fromTo($('.tz__img img', tz), { yPercent: -4, scale: 1.09 }, { yPercent: 4, scale: 1.09, ease: 'none', scrollTrigger: { trigger: tz, start: 'top bottom', end: 'bottom top', scrub: true } });
    if (FINE) gsap.fromTo($('.tz__t', tz), { yPercent: 30 }, { yPercent: -30, ease: 'none', scrollTrigger: { trigger: tz, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  // titles rise line by line
  $$('.ch__title, .house__h', view).forEach(t => gsap.from($$('.ln > span', t), {
    yPercent: 110, duration: 1.3, ease: 'expo.out', stagger: 0.09, scrollTrigger: st(t),
  }));

  // images unveil (everything outside the filmstrip)
  $$('.fig', view).filter(f => !f.closest('.strip')).forEach(f => {
    gsap.timeline({ scrollTrigger: { trigger: f, start: 'top 90%' } })
      .from($('.fig__in', f), { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.4, ease: 'expo.out' })
      .from($('img', f), { scale: 1.35, duration: 1.8, ease: 'expo.out' }, 0);
  });
  $$('.drift .fig', view).forEach((f, i) => gsap.to(f, { y: [-70, 40, -110, 60, -40, 90][i % 6], ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true } }));
  if ($('.cover__img', view)) gsap.to('.cover__img', { yPercent: 10, ease: 'none', scrollTrigger: { trigger: '.cover', start: 'top bottom', end: 'bottom top', scrub: true } });

  if ($('.nxt', view)) {
    gsap.from('.nxt__img', { clipPath: 'inset(50% 50% 50% 50%)', duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.nxt', start: 'top 65%' } });
    gsap.from('.nxt__t', { yPercent: 40, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.nxt', start: 'top 65%' } });
  }
  // the footer outlives page changes, so its start and end states are both explicit
  gsap.fromTo('.ftr__mark > *', { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.4, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: '.ftr', start: 'top 80%' } });
}

/* ---------- text: lines rise from behind a mask, statements light up with the scroll ---------- */
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
let splitDone = [];
function splitLines(el) {
  const text = el.textContent.trim().replace(/\s+/g, ' ');
  el.innerHTML = text.split(' ').map(w => `<span class="sw">${esc(w)}</span>`).join(' ');
  const rows = []; let topY = null;
  $$('.sw', el).forEach(w => { if (topY === null || Math.abs(w.offsetTop - topY) > 4) { rows.push([]); topY = w.offsetTop; } rows[rows.length - 1].push(w.textContent); });
  el.innerHTML = rows.map(r => `<span class="sl"><span class="sl__in">${esc(r.join(' '))}</span></span>`).join(' ');
  splitDone.push([el, text]);
  return $$('.sl__in', el);
}
function splitWords(node) {
  [...node.childNodes].forEach(c => {
    if (c.nodeType !== 3) return splitWords(c);
    const f = document.createDocumentFragment();
    c.textContent.split(/(\s+)/).forEach(t => {
      if (!t) return;
      if (/^\s+$/.test(t)) return f.append(' ');
      const sp = document.createElement('span'); sp.className = 'sw'; sp.textContent = t; f.append(sp);
    });
    c.replaceWith(f);
  });
}
function texts() {
  if (RM) return;
  splitDone = [];
  $$('.ch__blurb, .mani__sub, .house__p, .spread blockquote, .next__l, .blood p, .lost__l', view).forEach(el => {
    gsap.from(splitLines(el), { yPercent: 118, duration: 1.35, ease: 'expo.out', stagger: 0.085, scrollTrigger: { trigger: el, start: 'top 88%' } });
  });
  const closing = $('.closing', view);
  if (closing) {
    splitWords(closing);
    gsap.fromTo($$('.sw', closing), { opacity: 0.14 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: closing, start: 'top 82%', end: 'bottom 52%', scrub: 0.8 } });
  }
  $$('.cred', view).forEach(dl => gsap.from($$('div', dl), { opacity: 0, y: 20, duration: 1, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: dl, start: 'top 90%' } }));
  $$('.defs', view).forEach(d => gsap.from($$('dt, dd', d), { yPercent: 60, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: d, start: 'top 85%' } }));
  $$('.spread cite, .tz__go, .lost__a', view).forEach(el => gsap.from(el, { opacity: 0, y: 14, duration: 1, ease: 'power3.out', delay: 0.35, scrollTrigger: { trigger: el, start: 'top 92%' } }));
  ScrollTrigger.sort();
}
// if the column width changes, split lines no longer match: put the plain text back
let lastW = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === lastW) return;
  lastW = innerWidth;
  splitDone.splice(0).forEach(([el, text]) => { if (el.isConnected) el.textContent = text; });
});

/* ---------- the magazine: a stack of covers you can page through ----------
   Click or tap the right side to turn forward, the left side to go back; arrow
   keys work when it is focused; swipe on touch. Left alone, it turns by itself. */
function magazine() {
  const mag = $('.mag', view);
  if (!mag) return;
  const pages = $$('.mag__page', mag), N = pages.length;
  let cur = 0, turning = false, touched = 0, sx = 0;
  const load = i => { const im = $('img[data-src]', pages[(i + N) % N]); if (im) { im.srcset = im.dataset.srcset; im.src = im.dataset.src; im.removeAttribute('data-src'); } };
  const show = (pg, z) => { pg.hidden = false; pg.style.zIndex = z; };
  load(1); load(-1);

  function turn(dir) {
    if (turning || N < 2) return;
    const from = pages[cur], to = pages[(cur + dir + N) % N];
    const done = () => { from.hidden = true; gsap.set([from, to], { clearProps: 'transform,zIndex' }); gsap.set($$('.mag__shade', mag), { opacity: 0 }); cur = (cur + dir + N) % N; turning = false; load(cur + 1); load(cur - 1); };
    if (RM) { show(to, 1); done(); return; }
    turning = true;
    if (dir > 0) {
      // the top page lifts from its outer edge and swings over the spine until it is edge-on
      show(to, 1); show(from, 2);
      gsap.timeline({ onComplete: done })
        .fromTo(from, { rotationY: 0 }, { rotationY: -91, duration: 0.95, ease: 'power2.in' })
        .fromTo($('.mag__shade', from), { opacity: 0 }, { opacity: 0.6, duration: 0.95, ease: 'power2.in' }, 0)
        .fromTo($('.mag__shade', to), { opacity: 0.55 }, { opacity: 0, duration: 0.95, ease: 'power1.in' }, 0);
    } else {
      // the previous page swings back down over the current one
      show(from, 1); show(to, 2);
      gsap.timeline({ onComplete: done })
        .fromTo(to, { rotationY: -91 }, { rotationY: 0, duration: 1, ease: 'power3.out' })
        .fromTo($('.mag__shade', to), { opacity: 0.6 }, { opacity: 0, duration: 1, ease: 'power3.out' }, 0)
        .fromTo($('.mag__shade', from), { opacity: 0 }, { opacity: 0.5, duration: 1, ease: 'power2.out' }, 0);
    }
  }
  const user = dir => { touched = Date.now(); turn(dir); };
  mag.addEventListener('click', e => { const r = mag.getBoundingClientRect(); user(e.clientX - r.left < r.width * 0.38 ? -1 : 1); });
  mag.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); user(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); user(-1); } });
  mag.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  mag.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) { e.preventDefault(); user(dx < 0 ? 1 : -1); } });

  // turns by itself while it is on screen and nobody has touched it for a while
  let seen = false;
  const io = new IntersectionObserver(([en]) => { seen = en.isIntersecting; }, { threshold: 0.5 });
  io.observe(mag);
  const auto = setInterval(() => { if (seen && !document.hidden && !RM && Date.now() - touched > 9000) turn(1); }, 4200);
  disposers.push(() => { clearInterval(auto); io.disconnect(); });
}

/* hero: slideshow + photo trail */
function hero(delay = 0) {
  const slides = $$('.hero__frame > div');
  let cur = 0, z = 1, timer = 0;
  const fillSlides = () => $$('.hero__frame > div[data-slide]').forEach(d => {
    const [set, key] = d.dataset.slide.split(':');
    d.innerHTML = heroImg(set, key);
    d.removeAttribute('data-slide');
  });
  if (!RM && slides.length > 1) {
    const pre = setTimeout(fillSlides, Math.max(0, delay - 1800));
    disposers.push(() => clearTimeout(pre));
    const wait = setTimeout(() => {
      timer = setInterval(() => {
        if (document.hidden) return;
        fillSlides();
        // move to the next photo that has finished downloading (never stall on a slow one)
        let step = 1;
        while (step < slides.length && !$('img', slides[(cur + step) % slides.length])?.complete) step++;
        if (step === slides.length) return;
        const next = slides[(cur = (cur + step) % slides.length)];
        next.style.zIndex = ++z;
        gsap.fromTo(next, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'expo.inOut' });
        gsap.fromTo($('img', next), { scale: 1.3 }, { scale: 1, duration: 1.8, ease: 'expo.out' });
      }, 3400);
    }, delay);
    disposers.push(() => { clearTimeout(wait); clearInterval(timer); });
  }
  if (!FINE || RM) return;
  const box = $('.hero__trail');
  const pool = HERO_TRAIL.map(([s, k]) => {
    const d = document.createElement('div');
    d.innerHTML = `<img src="${src(s, k, 600)}" alt="">`;
    box.appendChild(d);
    return d;
  });
  let i = 0, lx = 0, ly = 0, zi = 1;
  $('.hero').addEventListener('mousemove', e => {
    if (Math.hypot(e.clientX - lx, e.clientY - ly) < 120) return;
    const dx = e.clientX - lx, dy = e.clientY - ly;
    lx = e.clientX; ly = e.clientY;
    const el = pool[i++ % pool.length];
    el.style.zIndex = ++zi;
    gsap.killTweensOf(el);
    gsap.timeline()
      .set(el, { x: lx, y: ly, xPercent: -50, yPercent: -50, opacity: 1, scale: 0.6, rotate: gsap.utils.random(-7, 7) })
      .to(el, { scale: 1, x: lx + dx * 0.25, y: ly + dy * 0.25, duration: 0.7, ease: 'expo.out' })
      .to(el, { opacity: 0, scale: 0.9, duration: 0.6, ease: 'power2.in' }, 0.75);
  });
}

/* ================= router ================= */
const routeOf = path => {
  const m = path.match(/^\/work\/([a-z]+)\/?$/);
  if (m && BY_ID[m[1]]) return { name: 'project', p: BY_ID[m[1]] };
  return path === '/' || path === '/index.html' ? { name: 'home' } : { name: 'lost' };
};

let shown = '', fontsReady = false;
function render(path, heroDelay = 0) {
  shown = path;
  disposers.splice(0).forEach(fn => fn());
  ScrollTrigger.getAll().forEach(t => t.kill());
  const r = routeOf(path);
  view.innerHTML = r.name === 'project' ? projectView(r.p) : r.name === 'lost' ? lostView() : homeView();
  document.title = r.name === 'project' ? `${r.p.title} — ${BRAND.name}` : r.name === 'lost' ? `Page not found — ${BRAND.name}` : `${BRAND.name} — Conceptual Fashion & Film`;
  $('.peek').classList.remove('is-on');
  jump(0);
  setTheme($('[data-theme]', view).dataset.theme, true);
  scenes();
  if (fontsReady) texts();
  if (r.name === 'home') { hero(heroDelay); magazine(); }
  ScrollTrigger.refresh();
}

/* The O carries you between pages: it closes on the point you clicked,
   the page changes behind it, and it opens again from the centre. */
let busy = false;
const iris = $('.iris'), irisO = $('.iris-o');
const irisSet = (x, y, r) => {
  for (const el of [iris, irisO]) { el.style.setProperty('--x', x + 'px'); el.style.setProperty('--y', y + 'px'); el.style.setProperty('--r', Math.max(0, r) + 'px'); }
};
async function navigate(path, e, hash, push = true) {
  if (busy) return;
  if (RM) { if (push) history.pushState({}, '', path + (hash || '')); render(path); if (hash) jump(hash); return; }
  busy = true;
  lenis?.stop();
  const W = innerWidth, H = innerHeight;
  let x = e?.clientX || W / 2, y = e?.clientY || H / 2;
  const s = { r: Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) + 60 };
  irisSet(x, y, s.r);
  gsap.set([iris, irisO], { visibility: 'visible' });
  await gsap.to(s, { r: 0, duration: 0.8, ease: 'expo.inOut', onUpdate: () => irisSet(x, y, s.r) });

  closeMenu(true);
  if (push) history.pushState({}, '', path + (hash || ''));
  render(path, 1400);
  if (hash) jump(hash);
  await new Promise(r => setTimeout(r, 140));

  x = W / 2; y = H / 2;
  await gsap.to(s, { r: Math.hypot(W, H) / 2 + 60, duration: 1.1, ease: 'expo.inOut', onUpdate: () => irisSet(x, y, s.r) });
  gsap.set([iris, irisO], { visibility: 'hidden' });
  lenis?.start();
  busy = false;
  if (location.pathname !== shown) navigate(location.pathname, null, '', false);
}

document.addEventListener('click', e => {
  const a = e.target.closest('a');
  if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const href = a.getAttribute('href') || '';
  if (a.hasAttribute('data-top')) { e.preventDefault(); glide(0); return; }
  if (href.startsWith('#')) { e.preventDefault(); glide(href); return; }
  if (!href.startsWith('/')) return;
  e.preventDefault();
  const [path, hash] = href.split('#');
  const target = path || '/', here = routeOf(location.pathname), there = routeOf(target);
  const same = here.name === there.name && here.p === there.p;
  if (same) { closeMenu(); glide(hash ? '#' + hash : 0); }
  else navigate(target, e, hash ? '#' + hash : '');
});
addEventListener('popstate', () => navigate(location.pathname, null, '', false));

/* ================= phone menu: opens as a circle growing from its button ================= */
const menu = $('.menu'), menuBtn = $('.hdr__menu');
let menuOpen = false;
function openMenu() {
  if (menuOpen || busy) return;
  menuOpen = true;
  menu.hidden = false;
  menuBtn.setAttribute('aria-expanded', 'true');
  document.body.classList.add('menu-open');
  lenis?.stop();
  const r = menuBtn.getBoundingClientRect();
  menu.style.setProperty('--mx', r.left + r.width / 2 + 'px');
  menu.style.setProperty('--my', r.top + r.height / 2 + 'px');
  const full = Math.hypot(innerWidth, innerHeight) + 40;
  gsap.killTweensOf(menu);
  if (RM) { menu.style.setProperty('--m', full + 'px'); $('.menu__x').focus(); return; }
  gsap.fromTo(menu, { '--m': '0px' }, { '--m': full + 'px', duration: 0.95, ease: 'expo.inOut' });
  gsap.fromTo($$('.menu__list .mono, .menu__t > span, .menu__foot a', menu), { yPercent: 115, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.1, ease: 'expo.out', stagger: 0.045, delay: 0.3 });
  $('.menu__x').focus();
}
function closeMenu(instant) {
  if (!menuOpen) return;
  menuOpen = false;
  menuBtn.setAttribute('aria-expanded', 'false');
  document.body.classList.remove('menu-open');
  if (!busy) lenis?.start();
  gsap.killTweensOf(menu);
  if (RM || instant) { menu.hidden = true; return; }
  gsap.to(menu, { '--m': '0px', duration: 0.7, ease: 'expo.inOut', onComplete: () => { menu.hidden = true; } });
}
menuBtn.onclick = openMenu;
$('.menu__x').onclick = () => closeMenu();
addEventListener('keydown', e => e.key === 'Escape' && closeMenu());

/* ================= always-on pieces ================= */
// header steps aside on the way down
let lastY = 0;
const progFg = $('.prog__fill');
addEventListener('scroll', () => {
  const y = scrollY;
  $('.hdr').classList.toggle('is-away', y > lastY && y > innerHeight * 0.6);
  lastY = y;
  // the small O in the corner fills as you read
  const max = root.scrollHeight - innerHeight;
  progFg.style.setProperty('--p', (max > 0 ? Math.min(1, y / max) * 100 : 0).toFixed(2) + '%');
  // hidden on the first screen, and again at the footer so it never sits on the big wordmark
  $('.prog').classList.toggle('is-on', y > innerHeight * 0.5 && y < max - innerHeight * 0.55);
}, { passive: true });
$('.prog').onclick = () => glide(0);

function pointer() {
  if (!FINE) return;
  // work list preview: sits just beside the cursor, flips near the right edge
  const peek = $('.peek'), GAP = 22;
  const px = gsap.quickTo(peek, 'x', { duration: 0.35, ease: 'power3' }), py = gsap.quickTo(peek, 'y', { duration: 0.35, ease: 'power3' });
  const place = (e, snap) => {
    const w = peek.offsetWidth, h = peek.offsetHeight;
    const x = e.clientX + GAP + w > innerWidth ? e.clientX - GAP - w : e.clientX + GAP;
    const y = Math.max(8, Math.min(innerHeight - h - 8, e.clientY - h / 2));
    if (snap) gsap.set(peek, { x, y }); else { px(x); py(y); }
  };
  addEventListener('mousemove', e => place(e, false));
  document.addEventListener('mouseover', e => {
    const row = e.target.closest('[data-peek]');
    if (row && !peek.classList.contains('is-on')) place(e, true);
    peek.classList.toggle('is-on', !!row);
    if (row) $$('img', peek).forEach(im => im.classList.toggle('is-on', im.dataset.peekImg === row.dataset.peek));
  });
  if (RM) return;

  // covers ripple like fabric when the cursor arrives
  const disp = $('#liquid feDisplacementMap'), turb = $('#liquid feTurbulence');
  let wet = null;
  document.addEventListener('mouseover', e => {
    const el = e.target.closest('.liquid');
    if (!el || el === wet) return;
    if (wet) wet.style.filter = '';
    wet = el;
    el.style.filter = 'url(#liquid)';
    gsap.killTweensOf([disp, turb]);
    gsap.fromTo(turb, { attr: { baseFrequency: '0.011 0.017' } }, { attr: { baseFrequency: '0.004 0.007' }, duration: 1.3, ease: 'power2.out' });
    gsap.timeline({ onComplete: () => { el.style.filter = ''; if (wet === el) wet = null; } })
      .fromTo(disp, { attr: { scale: 0 } }, { attr: { scale: 70 }, duration: 0.35, ease: 'power2.out' })
      .to(disp, { attr: { scale: 0 }, duration: 0.95, ease: 'power3.out' });
  });

  // images lean with the speed of the scroll
  let lean = 0;
  gsap.ticker.add(() => {
    const target = gsap.utils.clamp(-2.2, 2.2, (lenis?.velocity || 0) * 0.07);
    lean += (target - lean) * 0.1;
    root.style.setProperty('--lean', Math.abs(lean) < 0.005 ? 0 : lean.toFixed(3));
  });
}

function lightbox() {
  const lb = $('.lb'), im = $('.lb__stage img'), cap = $('.lb__cap'), n = $('.lb__n');
  let list = [], i = 0, opener = null;
  const show = () => {
    const [set, key] = list[i].split(':');
    im.src = src(set, key, 1200);
    cap.textContent = BY_ID[set].title;
    im.alt = cap.textContent;
    n.textContent = `${String(i + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`;
    if (!RM) gsap.fromTo(im, { opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1, duration: 0.5, ease: 'power3.out' });
  };
  const step = d => { i = (i + d + list.length) % list.length; show(); };
  const close = () => {
    gsap.to(lb, { opacity: 0, duration: RM ? 0 : 0.3, onComplete: () => lb.classList.remove('is-open') });
    lenis?.start();
    opener?.focus({ preventScroll: true });
  };
  document.addEventListener('click', e => {
    const f = e.target.closest('[data-lb]');
    if (!f) return;
    const set = f.dataset.lb.split(':')[0];
    list = [...new Set($$(`[data-lb^="${set}:"]`).map(x => x.dataset.lb))];
    i = list.indexOf(f.dataset.lb);
    opener = f;
    lb.classList.add('is-open');
    gsap.to(lb, { opacity: 1, duration: RM ? 0 : 0.35 });
    lenis?.stop();
    show();
    $('.lb__x').focus();
  });
  $('.lb__x').onclick = close;
  $('.lb__p').onclick = () => step(-1);
  $('.lb__nx').onclick = () => step(1);
  $('.lb__stage').onclick = e => e.target === e.currentTarget && close();
  let tx = 0, ty = 0;
  lb.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  lb.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) step(dx < 0 ? 1 : -1);
    else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.5) close();
  }, { passive: true });
  addEventListener('keydown', e => {
    if (!lb.classList.contains('is-open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });
}

/* ================= boot + entrance ================= */
async function boot() {
  // seen within the last day? play the same entrance at a brisker pace
  let quick = false;
  try { quick = Date.now() - Number(localStorage.getItem('orphyne-seen') || 0) < 864e5; localStorage.setItem('orphyne-seen', String(Date.now())); } catch { /* storage blocked */ }
  render(location.pathname, quick ? 2700 : 5200);
  document.fonts.ready.then(() => { fontsReady = true; texts(); ScrollTrigger.refresh(); });
  pointer(); lightbox();
  const firstImg = $('.hero__frame img') || $('.cover__img img');
  const ready = Promise.all([
    document.fonts.ready,
    firstImg?.decode?.().catch(() => {}),
    new Promise(r => { const l = new Image(); l.onload = l.onerror = r; l.src = '/brand/logo.svg'; }),
  ]);
  const loader = $('.loader'), intro = $('.intro'), count = $('.loader__count');
  const release = () => {
    document.body.classList.remove('is-loading'); lenis?.start(); loader.remove(); intro.remove(); ScrollTrigger.refresh();
    if (location.hash.length > 1 && document.getElementById(location.hash.slice(1))) glide(location.hash);
  };
  if (RM) { await ready; release(); return; }

  /* The whole wordmark holds while the page loads to 100. Then the O leaves the
     word for the centre, flashing white and red; then it suddenly grows, its
     star goes out, and the O becomes the page. */
  const word = $('.intro__logo'), fill = $('.intro__fill'), parts = $$('.intro__o');
  const LW = word.offsetWidth;
  const O_LOGO = LW * (260 / 1372);
  const O_DX = LW * ((128 - 686) / 1372);
  const S0 = Math.min(innerWidth, innerHeight) * 0.34;
  const SMAX = Math.hypot(innerWidth, innerHeight) * 1.3;
  const WHITE = '#ece7de', RED = '#b3241e';
  const hole = v => { loader.style.setProperty('--s', v + 'px'); intro.style.setProperty('--s', v + 'px'); };
  const osize = v => intro.style.setProperty('--o', v + 'px');
  hole(S0); osize(O_LOGO);
  gsap.set(parts, { x: O_DX, opacity: 0, backgroundColor: WHITE });
  const landing = ['.hero__logo', '.hero__houseof', '.hero__meta', '.hdr'].filter(s => $(s));
  gsap.set(landing, { opacity: 0 });

  const c = { v: 0 };
  const arrive = gsap.timeline()
    .fromTo(word, { opacity: 0, clipPath: 'inset(0% 0% 100% 0%)' }, { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'expo.out' })
    .to(c, { v: 100, duration: 2.1, ease: 'power2.inOut', onUpdate: () => { count.textContent = String(Math.round(c.v)).padStart(3, '0'); } }, 0);
  arrive.timeScale(quick ? 3 : 1);
  await Promise.all([ready, arrive]);

  const w = { o: O_LOGO, x: O_DX };
  const T = 2.15; // the moment it bursts
  const tl = gsap.timeline({ onComplete: release })
    .set(parts, { opacity: 1 }, 0.15)
    .to(word, { opacity: 0, duration: 0.5, ease: 'power2.out' }, 0.15)
    .to('.loader__row', { opacity: 0, duration: 0.4 }, 0.15)
    .to(w, { o: S0, x: 0, duration: 1.2, ease: 'expo.inOut', onUpdate: () => { osize(w.o); gsap.set(parts, { x: w.x }); } }, 0.3)
    .to(parts, { backgroundColor: RED, duration: 0.2, ease: 'none', repeat: 7, yoyo: true }, 0.45)
    .to('.intro__star', { opacity: 0, scale: 0.4, duration: 0.25, ease: 'power2.in' }, T)
    .to(fill, { opacity: 0, duration: 0.3 }, T)
    .to(w, { o: SMAX, duration: 1.15, ease: 'power4.in', onUpdate: () => { osize(w.o); hole(w.o); } }, T);
  tl.timeScale(quick ? 1.9 : 1);
  if ($('.hero__frame img')) tl.fromTo('.hero__frame img', { scale: 1.7 }, { scale: 1, duration: 2.6, ease: 'expo.out' }, T);
  if ($('.hero__logo')) tl.fromTo('.hero__logo', { opacity: 0, clipPath: 'inset(0% 0% 100% 0%)' }, { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'expo.out' }, T + 1.05);
  tl.to(landing.filter(s => s !== '.hero__logo'), { opacity: 1, duration: 1, ease: 'power2.out', stagger: 0.1 }, T + 1.5);
}
boot();
