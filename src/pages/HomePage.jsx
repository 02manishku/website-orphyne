/* Home: 1024px design canvas (gobold.live-style landing) scaled to the
   viewport, with each section driven by its own scene module. */
import { useLayoutEffect } from 'react';
import { usePageReady } from '../transition/PageTransition.jsx';
import { useScene } from './useScene.js';
import { DESIGN_W } from '../home/lib.js';

import '../home/base.css';
import '../home/chrome.css';
import '../home/sections/hero.css';
import '../home/sections/specializing.css';
import '../home/sections/snake.css';
import '../home/sections/projects.css';
import '../home/sections/contact.css';

const PAGE_H = 3811;
const IS_SAFARI = typeof navigator !== 'undefined'
  && /^((?!chrome|crios|android).)*safari/i.test(navigator.userAgent);
const BODY_CLASSES = ['gb-loading', 'gb-scaled', 'gb-mobile', 'gb-safari', 'fixed-up-enter', 'site-inverted'];

const MODULES = [
  { name: 'chrome', load: () => import('../home/chrome.js'), rootId: 'chrome-root' },
  { name: 'hero', load: () => import('../home/sections/hero.js'), rootId: 'sec-hero' },
  { name: 'specializing', load: () => import('../home/sections/specializing.js'), rootId: 'sec-specializing' },
  { name: 'snake', load: () => import('../home/sections/snake.js'), rootId: 'sec-snake', lazy: true },
  { name: 'projects', load: () => import('../home/sections/projects.js'), rootId: 'sec-projects', lazy: true },
  { name: 'contact', load: () => import('../home/sections/contact.js'), rootId: 'sec-contact', lazy: true },
];

function rescale() {
  const page = document.getElementById('page');
  if (!page) return;
  const s = (document.documentElement.clientWidth || window.innerWidth) / DESIGN_W;
  window.__vScale = s;
  page.style.height = PAGE_H + 'px';
  if (IS_SAFARI) {
    // Safari mis-reports geometry under CSS zoom; use transform + explicit body height.
    page.style.zoom = '';
    Object.assign(page.style, { position: 'absolute', top: '0', left: '0', transform: `scale(${s})` });
    document.body.style.height = Math.ceil(PAGE_H * s) + 'px';
  } else {
    Object.assign(page.style, { transform: '', position: '', zoom: s });
    document.body.style.height = '';
  }
  document.body.classList.toggle('gb-safari', IS_SAFARI);
  document.body.classList.toggle('gb-mobile', window.innerWidth < 768);
  document.dispatchEvent(new CustomEvent('orphyne:rescale', { detail: { scale: s } }));
}

export default function HomePage() {
  const markReady = usePageReady();

  useLayoutEffect(() => {
    document.title = 'ORPHYNE — Fashion Agency [Creative Direction | Campaigns | Editorial | Fashion Film]';
    document.documentElement.classList.add('route-home');
    // Full loader only on the first Home visit of a session; returning via the
    // band transition goes straight in (the bands already cover the switch).
    let seen = false;
    try { seen = sessionStorage.getItem('orphyne_home_seen') === '1'; sessionStorage.setItem('orphyne_home_seen', '1'); } catch { /* storage blocked */ }
    if (!seen) document.body.classList.add('gb-loading');
    rescale();
    document.body.classList.add('gb-scaled');
    window.addEventListener('resize', rescale);
    return () => {
      window.removeEventListener('resize', rescale);
      document.documentElement.classList.remove('route-home');
      document.body.classList.remove(...BODY_CLASSES);
      document.body.style.height = '';
      delete window.__vScale;
    };
  }, []);

  useScene(MODULES, {
    onReady(results) {
      try { performance.mark('home-ready'); } catch { /* ignore */ }
      window.__homeSections = results;
      document.dispatchEvent(new CustomEvent('orphyne:ready'));
      markReady();
    },
  });

  return (
    <>
      {/* Fixed HUD, loader, minimap, overlays: built by home/chrome.js */}
      <div id="chrome-root" />
      {/* 1024px design canvas */}
      <div id="page">
        <section className="sec" id="sec-hero" data-nav="main" aria-label="Intro" />
        <section className="sec" id="sec-specializing" data-nav="about" aria-label="What we do" />
        <section className="sec" id="sec-snake" aria-label="Game" />
        <section className="sec" id="sec-projects" data-nav="work" aria-label="Latest work" />
        <section className="sec" id="sec-contact" data-nav="contact" aria-label="Contact" />
      </div>
    </>
  );
}
