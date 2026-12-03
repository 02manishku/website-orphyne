/* Runs vanilla scene modules inside a React page.

   Each module exports `init(rootEl)`, which may be async and must return a
   dispose() function that fully tears the scene down: loops, listeners,
   WebGL contexts, audio, timers and DOM it created outside rootEl. On unmount
   every disposer runs, including for modules that finish initialising after
   the page has already gone.

   Modules marked `lazy: true` start only when their root comes within about
   one viewport of the screen, so below-the-fold scenes cost nothing on first
   load. `onReady` fires once the eager modules are up. */
import { useEffect } from 'react';

export function useScene(modules, { onReady } = {}) {
  useEffect(() => {
    let gone = false;
    const disposers = [];
    const observers = [];
    const run = d => { try { d(); } catch (err) { console.error('[scene] dispose failed', err); } };

    const start = async ({ name, load, rootId }) => {
      try {
        const mod = await load();
        if (gone) return [name, 'skipped'];
        const root = document.getElementById(rootId);
        const dispose = await mod.init(root);
        if (typeof dispose === 'function') {
          if (gone) run(dispose); else disposers.push(dispose);
        }
        return [name, 'ok'];
      } catch (err) {
        console.error(`[scene] "${name}" failed`, err);
        return [name, 'failed'];
      }
    };

    /* Lazy modules start whichever comes first: (a) an idle moment after load
       (one module per idle slot, so warming them never causes a frame hitch),
       or (b) the user scrolling within ~1.5 viewports of them. */
    const started = new Set();
    const startOnce = m => {
      if (started.has(m) || gone) return;
      started.add(m);
      start(m);
    };
    const startWhenNear = m => {
      const root = document.getElementById(m.rootId);
      if (!root || !('IntersectionObserver' in window)) { startOnce(m); return; }
      const io = new IntersectionObserver(entries => {
        if (!entries.some(e => e.isIntersecting)) return;
        io.disconnect();
        startOnce(m);
      }, { rootMargin: '150% 0px' });
      io.observe(root);
      observers.push(io);
    };
    const idle = cb => (window.requestIdleCallback
      ? window.requestIdleCallback(cb, { timeout: 2500 })
      : window.setTimeout(cb, 400));
    const cancelIdle = id => (window.cancelIdleCallback ? window.cancelIdleCallback(id) : window.clearTimeout(id));
    let idleId = 0;
    const warmNext = queue => {
      if (gone || !queue.length) return;
      idleId = idle(() => {
        const next = queue.shift();
        startOnce(next);
        warmNext(queue);
      });
    };
    observers.push({ disconnect: () => cancelIdle(idleId) });

    (async () => {
      const eager = modules.filter(m => !m.lazy);
      const results = await Promise.all(eager.map(start));
      if (gone) return;
      const lazy = modules.filter(m => m.lazy);
      lazy.forEach(startWhenNear);
      warmNext(lazy.slice());
      onReady?.(Object.fromEntries([
        ...results,
        ...modules.filter(m => m.lazy).map(m => [m.name, 'lazy']),
      ]));
    })();

    return () => {
      gone = true;
      observers.splice(0).forEach(io => io.disconnect());
      disposers.splice(0).reverse().forEach(run);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
