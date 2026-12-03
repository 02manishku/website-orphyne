/* Page-to-page band transition (after almirakho.com).

   Ten full-width #0a0a0a bands. On navigation they grow down over the
   current page (scaleY 0→1 from each band's top, 0.4s, 30ms stagger,
   power4.out); while covered the next route mounts underneath; once that
   page reports ready and its first-screen images have decoded, the bands
   shrink toward their bottoms (same timing), so the new page is revealed
   through ten widening slits. */
import {
  Suspense, createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState,
} from 'react';
import { Routes, useLocation, useNavigate } from 'react-router-dom';
import { applyStripHover } from './stripHover.js';
import './transition.css';

const BANDS = 10;
const DURATION = 400;
const STAGGER = 30;
const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)'; // ≈ GSAP power4.out
const REVEAL_TIMEOUT = 1200;

const ReadyContext = createContext(() => {});
/* Pages call the returned function once their content is mounted and
   initialised; the reveal waits for it (or a timeout). */
export const usePageReady = () => useContext(ReadyContext);

const prefersReduced = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function deferred() {
  let resolve;
  const promise = new Promise(r => { resolve = r; });
  return { promise, resolve };
}

function firstScreenImagesReady() {
  const vh = window.innerHeight;
  const imgs = Array.from(document.images).filter(img => {
    const r = img.getBoundingClientRect();
    return r.bottom > 0 && r.top < vh * 1.2 && r.width > 0;
  });
  return Promise.all(imgs.map(img => {
    if (img.complete && img.naturalWidth) return img.decode ? img.decode().catch(() => {}) : null;
    return new Promise(res => {
      img.addEventListener('load', res, { once: true });
      img.addEventListener('error', res, { once: true });
    });
  }));
}

/* Map legacy static-file hrefs onto routes. */
function toRoute(pathname) {
  if (/\/projects(\.html)?\/?$/.test(pathname)) return '/projects';
  if (/\/(index\.html)?$/.test(pathname)) return '/';
  return pathname;
}

export default function PageTransition({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [shown, setShown] = useState(location);
  const overlayRef = useRef(null);
  const phase = useRef('idle');            // idle | covering | covered | revealing
  const pending = useRef(null);            // latest location waiting to be shown
  const ready = useRef(deferred());

  const markReady = useCallback(() => ready.current.resolve(), []);

  const bands = () => (overlayRef.current ? Array.from(overlayRef.current.children) : []);

  const run = useCallback((to, origin) => {
    const els = bands();
    const anims = els.map((el, i) => {
      const from = getComputedStyle(el).transform;
      el.getAnimations().forEach(a => a.cancel());
      el.style.transformOrigin = origin;
      return el.animate(
        [{ transform: from === 'none' ? 'scaleY(0)' : from }, { transform: `scaleY(${to})` }],
        { duration: DURATION, delay: i * STAGGER, easing: EASE, fill: 'forwards' },
      );
    });
    return Promise.all(anims.map(a => a.finished.catch(() => {})));
  }, []);

  const resetBands = () => {
    bands().forEach(el => { el.getAnimations().forEach(a => a.cancel()); el.style.transform = ''; });
    overlayRef.current?.classList.remove('is-active');
  };

  /* 1. route changed → cover the current page, then swap routes */
  useEffect(() => {
    if (location.pathname === shown.pathname) {
      if (location.key !== shown.key) setShown(location); // same page (hash/search): no transition
      return;
    }
    pending.current = location;
    if (prefersReduced()) {
      ready.current = deferred();
      setShown(location);
      return;
    }
    if (phase.current === 'covering') return; // the running cover will pick up `pending`
    phase.current = 'covering';
    overlayRef.current?.classList.add('is-active');
    run(1, 'top center').then(() => {
      phase.current = 'covered';
      ready.current = deferred();
      setShown(pending.current);
    });
  }, [location]); // eslint-disable-line react-hooks/exhaustive-deps

  /* 2. new page mounted under the bands → wait until it's ready, then reveal */
  useLayoutEffect(() => {
    if (phase.current !== 'covered') return;
    window.scrollTo(0, 0);
    let cancelled = false;
    const timeout = new Promise(r => setTimeout(r, REVEAL_TIMEOUT));
    const fonts = document.fonts?.ready ?? Promise.resolve();
    Promise.race([
      Promise.all([ready.current.promise, fonts]).then(firstScreenImagesReady),
      timeout,
    ]).then(() => {
      if (cancelled || phase.current !== 'covered') return;
      phase.current = 'revealing';
      requestAnimationFrame(() => requestAnimationFrame(() => {
        run(0, 'bottom center').then(() => {
          if (phase.current !== 'revealing') return;
          phase.current = 'idle';
          resetBands();
        });
      }));
    });
    return () => { cancelled = true; };
  }, [shown]); // eslint-disable-line react-hooks/exhaustive-deps

  /* 3. once a page is ready, wire any [data-strip-hover] cards on it */
  useEffect(() => {
    let live = true;
    ready.current.promise.then(() => { if (live) applyStripHover(document); });
    return () => { live = false; };
  }, [shown]);

  /* 4. intercept internal <a> clicks anywhere (including links created by
        the vanilla scene modules) and route them through the transition */
  useEffect(() => {
    const onClick = e => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest?.('a[href]');
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      let url;
      try { url = new URL(a.getAttribute('href'), window.location.href); } catch { return; }
      if (url.origin !== window.location.origin) return;
      const path = toRoute(url.pathname);
      if (path === toRoute(window.location.pathname)) return; // in-page anchors stay native
      e.preventDefault();
      navigate(path + url.search + url.hash);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [navigate]);

  return (
    <ReadyContext.Provider value={markReady}>
      <Suspense fallback={null}>
        <Routes location={shown}>{children}</Routes>
      </Suspense>
      <div className="page-overlay" ref={overlayRef} aria-hidden="true">
        {Array.from({ length: BANDS }, (_, i) => <div className="page-overlay__item" key={i} />)}
      </div>
    </ReadyContext.Provider>
  );
}
