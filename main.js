import * as THREE from 'three';
import { gsap } from 'gsap';
import { SITE, MENU, INTRO_CARDS, CAROUSEL_MEDIA } from './media.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const INTRO_KEY = 'vriddhi_projects_intro_complete';
const ACTIVE_PAGE = 'projects'; // the dial item this page highlights
const mod = (a, n) => ((a % n) + n) % n;

/* ================================================================
   Static chrome (header / footer text from config)
================================================================ */
document.getElementById('tagline-1').textContent = SITE.tagline[0] || '';
document.getElementById('tagline-2').textContent = SITE.tagline[1] || '';
document.getElementById('logo-text').textContent = SITE.name;
document.getElementById('footer-year').textContent = new Date().getFullYear();
document.getElementById('header-links').innerHTML = SITE.links
  .map(l => `<li class="header-link-item"><a class="header-link" href="${l.href}" target="_blank" rel="noreferrer">${l.label}</a></li>`)
  .join('');
document.getElementById('footer-credit').innerHTML =
  `${SITE.credit.label} <a href="${SITE.credit.href}">${SITE.credit.name}</a>`;

/* ================================================================
   Media loading (real files or generated placeholders)
================================================================ */
const PALETTE = [
  ['#d8cfc4', '#a3978a'], ['#c9c2b8', '#6f675f'], ['#e4ddd2', '#b9ab9b'],
  ['#b7aca0', '#4f4943'], ['#dcd3cb', '#8c7f73'], ['#cbc0b2', '#7a6d62'],
  ['#e8e2d9', '#9c9289'], ['#a99f95', '#3e3934'],
];

function makePlaceholder(item, index, animated) {
  const aspect = item.aspect || 0.75;
  const w = 640;
  const h = Math.round(w / aspect);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const [light, dark] = PALETTE[index % PALETTE.length];
  const label = String(index + 1).padStart(2, '0');

  const draw = (t = 0) => {
    const g = ctx.createLinearGradient(0, 0, w * 0.3, h);
    g.addColorStop(0, light);
    g.addColorStop(1, dark);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // soft "light" that drifts on video placeholders
    const cx = w * (0.5 + 0.28 * Math.sin(t * 0.6 + index));
    const cy = h * (0.42 + 0.16 * Math.cos(t * 0.45 + index * 1.7));
    const r = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.6);
    r.addColorStop(0, 'rgba(255,255,255,0.55)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, w, h);
    // silhouette-ish shape for an editorial feel
    ctx.fillStyle = 'rgba(20,18,18,0.14)';
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.36, w * 0.13, w * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.86, w * 0.34, h * 0.32, 0, Math.PI, 0);
    ctx.fill();
    // type
    ctx.fillStyle = 'rgba(20,18,18,0.75)';
    ctx.textAlign = 'center';
    ctx.font = `${Math.round(w * 0.2)}px Marcellus, Georgia, serif`;
    ctx.fillText(label, w / 2, h * 0.17 + w * 0.08);
    ctx.font = `${Math.round(w * 0.055)}px Marcellus, Georgia, serif`;
    ctx.fillText((item.title || item.category || 'Placeholder').toUpperCase(), w / 2, h - w * 0.09);
    if (animated) {
      ctx.font = `${Math.round(w * 0.04)}px Manrope, Arial, sans-serif`;
      ctx.fillText('▶ VIDEO', w / 2, h - w * 0.18);
    }
  };
  draw();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { texture, aspect, tick: animated ? (t) => { draw(t); texture.needsUpdate = true; } : null };
}

function loadImageTexture(url) {
  return new Promise(resolve => {
    new THREE.TextureLoader().load(
      url,
      tex => { tex.colorSpace = THREE.SRGBColorSpace; resolve(tex); },
      undefined,
      () => resolve(null),
    );
  });
}

function loadVideoTexture(url) {
  return new Promise(resolve => {
    const video = document.createElement('video');
    Object.assign(video, { crossOrigin: 'anonymous', loop: true, muted: true, playsInline: true, preload: 'auto' });
    video.setAttribute('playsinline', '');
    const done = ok => {
      clearTimeout(timer);
      if (!ok) { resolve(null); return; }
      video.pause();
      const tex = new THREE.VideoTexture(video);
      tex.colorSpace = THREE.SRGBColorSpace;
      resolve(tex);
    };
    const timer = setTimeout(() => done(false), 15000);
    video.addEventListener('loadeddata', () => done(true), { once: true });
    video.addEventListener('error', () => done(false), { once: true });
    video.src = url;
  });
}

const sizeOf = tex => {
  const img = tex?.image;
  return (img?.videoWidth || img?.width || 1) / (img?.videoHeight || img?.height || 1);
};

/* Resolves to an entry {item, texture, aspect, video, tick}. Videos with
   a poster show the poster first and swap to the live video once ready. */
async function loadEntry(item, index) {
  const isVideo = item.type === 'video' || /\.(mp4|webm|ogg|mov)$/i.test(item.src || '');
  if (!item.src) {
    const p = makePlaceholder(item, index, isVideo);
    return { item, texture: p.texture, aspect: p.aspect, video: null, tick: p.tick };
  }
  if (isVideo) {
    const entry = { item, texture: null, aspect: item.aspect || 0.75, video: null, tick: null };
    if (item.poster) {
      const poster = await loadImageTexture(item.poster);
      if (poster) { entry.texture = poster; entry.aspect = sizeOf(poster); }
    }
    const videoPromise = loadVideoTexture(item.src).then(vt => {
      if (!vt) return;
      entry.texture = vt;
      entry.video = vt.image;
      entry.aspect = sizeOf(vt);
      entry.swapped = true;
    });
    if (!entry.texture) await videoPromise;
    if (!entry.texture) {
      const p = makePlaceholder(item, index, true);
      Object.assign(entry, { texture: p.texture, aspect: p.aspect, tick: p.tick });
    }
    return entry;
  }
  const tex = await loadImageTexture(item.src);
  if (!tex) {
    const p = makePlaceholder(item, index, false);
    return { item, texture: p.texture, aspect: p.aspect, video: null, tick: null };
  }
  return { item, texture: tex, aspect: sizeOf(tex), video: null, tick: null };
}

/* ================================================================
   3D ring carousel
================================================================ */
const O = {
  collisionScale: 0.94, curveFrequency: 0.18, curveStrength: 0.11, depthCurveStrength: 0.05,
  maxPlaneWidth: 9.9, minPlaneWidth: 5.6, orbitSensitivity: 0.253, planeHeight: 8.1,
  radius: 15.2, segments: 16, visibleCount: 12, wheelDirection: -1, wheelFactor: 0.5,
  yOffset: -0.9, yScale: 0.88, topPullDown: 0.8,
};
const RING_R = 0.95 * O.radius;
const SLOTS = Array.from({ length: O.visibleCount }, (_, e) => {
  const r = (e / O.visibleCount) * Math.PI * 2;
  const n = 0.52 * Math.PI + 0.24 * ((e % 3) - 1);
  const i = O.radius * Math.cos(n) * O.yScale;
  return { x: RING_R * Math.cos(r), y: i - Math.max(0, i) * O.topPullDown + O.yOffset, z: RING_R * Math.sin(r) };
});
const planeSize = aspect => ({
  height: O.planeHeight * O.collisionScale,
  width: Math.max(O.minPlaneWidth, Math.min(O.maxPlaneWidth, O.planeHeight * aspect)) * O.collisionScale,
});
// slots whose centre faces the camera direction (used for video playback)
const facingSlots = orbit => SLOTS
  .map((s, index) => ({ index, facing: (s.x * Math.sin(orbit) + s.z * Math.cos(orbit)) / Math.hypot(s.x, s.z) }))
  .filter(s => s.facing >= 0.499999)
  .sort((a, b) => b.facing - a.facing)
  .map(s => s.index);

const curveUniforms = {
  curveFrequency: { value: O.curveFrequency },
  curveStrength: { value: O.curveStrength },
  depthCurveStrength: { value: O.depthCurveStrength },
  scrollSpeed: { value: 0 },
};

function makeCurvedMaterial(texture) {
  const mat = new THREE.MeshBasicMaterial({
    map: texture, transparent: true, opacity: 1, side: THREE.DoubleSide, toneMapped: false,
  });
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, curveUniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float curveFrequency; uniform float curveStrength;
        uniform float depthCurveStrength; uniform float scrollSpeed;`)
      .replace('#include <begin_vertex>', `
        float worldY = (modelMatrix * vec4(position, 1.0)).y;
        vec3 transformed = vec3(
          position.x + curveStrength * cos(worldY * curveFrequency) - curveStrength,
          position.y - sin(uv.x * PI) * scrollSpeed,
          position.z - pow(abs(worldY), 1.25) * depthCurveStrength
        );`);
  };
  mat.customProgramCacheKey = () => 'curved-plane';
  return mat;
}

function createRing(canvas, entries) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, 0, 0.001);

  const n = entries.length;
  const slotEntry = []; // which entry index each slot shows
  const wasVisible = Array(O.visibleCount).fill(false);
  let nextEntry = O.visibleCount;
  const meshes = SLOTS.map((s, slot) => {
    const ei = mod(mod(slot - 2, O.visibleCount), Math.max(n, 1));
    slotEntry[slot] = ei;
    const entry = entries[ei];
    const size = planeSize(entry.aspect);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(size.width, size.height, O.segments, O.segments),
      makeCurvedMaterial(entry.texture),
    );
    mesh.material.opacity = 0;
    mesh.position.set(s.x, s.y, s.z);
    mesh.lookAt(0, 0, 0);
    mesh.userData.slot = slot;
    scene.add(mesh);
    return mesh;
  });

  const setEntry = (mesh, entry) => {
    mesh.material.map = entry.texture;
    mesh.material.needsUpdate = true;
    mesh.userData.shownTexture = entry.texture;
    const size = planeSize(entry.aspect);
    mesh.geometry.dispose();
    mesh.geometry = new THREE.PlaneGeometry(size.width, size.height, O.segments, O.segments);
  };
  meshes.forEach((m, slot) => { m.userData.shownTexture = entries[slotEntry[slot]].texture; });

  let velocity = 0;
  let orbit = 0;
  let interactive = false;
  let lastVideoCheck = 0;

  const addVelocity = d => {
    if (interactive) velocity = Math.max(-180, Math.min(180, velocity + d));
  };
  window.addEventListener('wheel', e => addVelocity(0.18 * e.deltaY), { passive: true });

  // touch / pen drag (mouse uses the wheel, like the reference)
  const drag = { id: null, axis: null, startX: 0, startY: 0, lastX: 0, lastY: 0 };
  let suppressClickUntil = 0;
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || !interactive || drag.id !== null) return;
    Object.assign(drag, { id: e.pointerId, axis: null, startX: e.clientX, startY: e.clientY, lastX: e.clientX, lastY: e.clientY });
    velocity = 0;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (drag.id === e.pointerId) {
      let delta = 0;
      const dx = e.clientX - drag.startX, dy = e.clientY - drag.startY;
      if (drag.axis) delta = drag.axis === 'x' ? e.clientX - drag.lastX : e.clientY - drag.lastY;
      else if (Math.max(Math.abs(dx), Math.abs(dy)) >= 6) {
        drag.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
        delta = drag.axis === 'x' ? dx : dy;
      }
      drag.lastX = e.clientX; drag.lastY = e.clientY;
      if (drag.axis) { addVelocity(-(0.9 * delta)); if (e.cancelable) e.preventDefault(); }
      return;
    }
    updateHover(e);
  });
  const endDrag = e => {
    if (drag.id !== e.pointerId) return;
    if (drag.axis) suppressClickUntil = performance.now() + 250;
    drag.id = null; drag.axis = null;
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('lostpointercapture', endDrag);

  // hover + click
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const pick = e => {
    pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(meshes, false)[0];
    return hit ? entries[slotEntry[hit.object.userData.slot]] : null;
  };
  function updateHover(e) {
    if (!interactive) return;
    document.body.style.cursor = pick(e) ? 'pointer' : '';
  }
  canvas.addEventListener('pointerleave', () => { document.body.style.cursor = ''; });
  canvas.addEventListener('click', e => {
    if (!interactive || drag.axis || performance.now() < suppressClickUntil) return;
    const entry = pick(e);
    if (entry?.item.href && entry.item.href !== '#') window.location.href = entry.item.href;
  });

  const clock = new THREE.Clock();
  const lookTarget = new THREE.Vector3();

  function frame() {
    const dt = clock.getDelta();
    const t = clock.elapsedTime;

    const o = 60 * Math.max(0, Math.min(dt, 0.05));
    const a = 0.92 ** o;
    const displacement = (0.92 * velocity * (1 - a)) / (1 - 0.92);
    velocity *= a;

    curveUniforms.scrollSpeed.value = 0.5 * (0.005 * velocity * O.wheelFactor * O.wheelDirection);
    if (interactive) orbit += 0.005 * displacement * O.wheelFactor * O.wheelDirection * O.orbitSensitivity;

    camera.position.set(0, 0, 0);
    lookTarget.set(0.9 * O.radius * Math.sin(orbit), -4, 0.9 * O.radius * Math.cos(orbit));
    camera.lookAt(lookTarget);
    camera.updateMatrixWorld();

    // which slots are in front; recycle the ones that just left view
    const lx = 0.9 * O.radius * Math.sin(orbit), lz = 0.9 * O.radius * Math.cos(orbit);
    const visible = new Set(SLOTS
      .map((s, slot) => ({ dot: s.x * lx - 4 * s.y + s.z * lz, slot }))
      .sort((p, q) => q.dot - p.dot)
      .slice(0, O.visibleCount - 4)
      .map(s => s.slot));
    const left = [];
    for (let s = 0; s < O.visibleCount; s++) {
      const v = visible.has(s);
      if (wasVisible[s] && !v) left.push(s);
      wasVisible[s] = v;
    }
    let swaps = 0;
    for (const s of Array.from({ length: O.visibleCount }, (_, e) => (e + 9) % O.visibleCount)) {
      if (!interactive || !left.includes(s)) continue;
      if (swaps >= 4 || !n) break;
      const ei = mod(nextEntry, n);
      nextEntry += 1;
      slotEntry[s] = ei;
      setEntry(meshes[s], entries[ei]);
      swaps += 1;
    }

    const front = facingSlots(orbit);
    const playing = new Set();
    meshes.forEach((mesh, slot) => {
      const entry = entries[slotEntry[slot]];
      if (mesh.userData.shownTexture !== entry.texture) setEntry(mesh, entry); // poster → video swap
      if (mesh.material.opacity > 0.01 && front.includes(slot)) {
        if (entry.video) playing.add(entry.video);
        if (entry.tick) entry.tick(t);
      }
    });
    if (performance.now() - lastVideoCheck >= 100) {
      lastVideoCheck = performance.now();
      for (const entry of entries) {
        if (!entry.video) continue;
        if (playing.has(entry.video)) { if (entry.video.paused) entry.video.play().catch(() => {}); }
        else if (!entry.video.paused) entry.video.pause();
      }
    }

    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(frame);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  });

  return {
    setInteractive(v) { interactive = v; },
    reveal(t) {
      const tl = gsap.timeline();
      [...SLOTS.keys()]
        .sort((p, q) => SLOTS[q].y - SLOTS[p].y || SLOTS[p].x - SLOTS[q].x)
        .forEach((slot, i) => {
          const mesh = meshes[slot];
          const s = SLOTS[slot];
          mesh.position.set(s.x, s.y - 1.25, s.z - 0.45);
          mesh.lookAt(0, 0, 0);
          mesh.scale.setScalar(0.92);
          mesh.material.opacity = 0;
          const at = i * Math.min(0.045, t / 18);
          tl.to(mesh.position, { y: s.y, z: s.z, duration: 0.78 * t, ease: 'power3.out' }, at);
          tl.to(mesh.scale, { x: 1, y: 1, z: 1, duration: 0.78 * t, ease: 'power3.out' }, at);
          tl.to(mesh.material, { opacity: 1, duration: 0.48 * t, ease: 'power2.out' }, at + 0.03);
        });
      return tl;
    },
  };
}

/* ================================================================
   Intro cards (the five tilted cards that fan in)
================================================================ */
const CARD_ORDER = [3, 2, 1, 0, 4];
const CARD_DESKTOP = [
  { x: 0.78, y: 0.39, z: 0.34, r: -23, s: 0.8 },
  { x: 0.66, y: 0.27, z: 0.16, r: -18, s: 0.84 },
  { x: 0.5, y: 0.19, z: 0, r: 0, s: 0.9 },
  { x: 0.34, y: 0.27, z: 0.16, r: 19, s: 0.84 },
  { x: 0.22, y: 0.39, z: 0.34, r: 23, s: 0.8 },
];
const CARD_MOBILE = [
  { x: 0.78, y: 0.56, z: 0.28, r: -23, s: 0.72 },
  { x: 0.68, y: 0.37, z: 0.14, r: -18, s: 0.76 },
  { x: 0.5, y: 0.18, z: 0, r: 0, s: 0.82 },
  { x: 0.32, y: 0.37, z: 0.14, r: 19, s: 0.76 },
  { x: 0.22, y: 0.56, z: 0.28, r: 23, s: 0.72 },
];

function createIntroCards(stage, canvas, cardEntries) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.1, 20);
  camera.position.set(0, 0, 4.25);

  const cards = cardEntries.map((entry, i) => {
    const mat = new THREE.MeshBasicMaterial({ map: entry.texture, transparent: true, opacity: 0, toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    mesh.userData.aspect = entry.aspect;
    mesh.userData.index = i;
    mesh.scale.setScalar(0.88);
    scene.add(mesh);
    return mesh;
  });

  const layout = () => {
    const w = window.innerWidth, h = window.innerHeight;
    const mobile = w <= 767;
    cards.forEach(mesh => {
      const s = (mobile ? CARD_MOBILE : CARD_DESKTOP)[mesh.userData.index];
      const aspect = mesh.userData.aspect;
      const rot = (Math.abs(s.r) * Math.PI) / 180;
      const u = aspect * Math.cos(rot) + Math.sin(rot);
      const heightRatio = mobile ? Math.min(0.19 * s.s, ((w / h) * 0.26) / u) : 0.19 * s.s;
      const g = 2 * Math.tan(THREE.MathUtils.degToRad(30) / 2) * (4.25 - s.z);
      const x = (s.x - 0.5) * g * (w / h) * 0.98;
      const y = (0.5 - s.y) * g * 0.98;
      const b = g * heightRatio;
      mesh.geometry.dispose();
      mesh.geometry = new THREE.PlaneGeometry(b * aspect, b);
      const revealed = mesh.userData.revealed;
      mesh.position.set(x, revealed ? y : y - 0.12, s.z - 0.12);
      mesh.rotation.set(0, 0, THREE.MathUtils.degToRad(s.r));
      mesh.userData.targetY = y;
    });
  };
  layout();

  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    layout();
  };
  window.addEventListener('resize', onResize);
  renderer.setAnimationLoop(() => renderer.render(scene, camera));

  return {
    reveal(i) {
      const tl = gsap.timeline();
      const mesh = cards[i];
      if (!mesh) return tl;
      mesh.userData.revealed = true;
      const d = 0.58 / 1.1;
      tl.to(mesh.material, { opacity: 1, duration: d, ease: 'power3.out' }, 0);
      tl.to(mesh.scale, { x: 1, y: 1, z: 1, duration: d, ease: 'power3.out' }, 0);
      tl.to(mesh.position, { y: mesh.userData.targetY, duration: d, ease: 'power3.out' }, 0);
      return tl;
    },
    exit() {
      const tl = gsap.timeline({
        onComplete: () => {
          renderer.setAnimationLoop(null);
          window.removeEventListener('resize', onResize);
          renderer.dispose();
          stage.remove();
        },
      });
      cards.forEach((mesh, r) => {
        const at = (0.04 + 0.11 * r) / 1.1;
        const d = 0.28 / 1.1;
        tl.to(mesh.material, { opacity: 0, duration: d, ease: 'power2.in' }, at);
        tl.to(mesh.position, { y: mesh.position.y + 0.1, duration: d, ease: 'power2.in' }, at);
        tl.to(mesh.scale, { x: 0.97, y: 0.97, z: 0.97, duration: d, ease: 'power2.in' }, at);
      });
      tl.to(stage, { opacity: 0, filter: 'blur(8px)', duration: 0.72 / 1.1, ease: 'power2.inOut' }, 0.18 / 1.1);
      return tl;
    },
  };
}

/* ================================================================
   Clock dial menu
================================================================ */
function createClockDial(nav, sections, categoryLabels) {
  const viewport = nav.querySelector('.clock-menu__viewport');
  const dialList = nav.querySelector('.clock-menu__dial');
  const clockEl = nav.querySelector('.clock-menu__clock');

  const angles = [...sections.map(s => s.angle), ...sections.map(s => s.ghostAngle)];
  const links = sections.map(s => s.link);
  const homeIndex = Math.max(links.indexOf(ACTIVE_PAGE), 0);
  const SLOT_OPACITY = [0.4, 0.4, 0.4, 1, 0.4, 0.1, 0.05, 0, 0.05, 0.1];
  const stops = SLOT_OPACITY.map((opacity, slot) => ({ opacity, slot }));
  stops.push({ opacity: SLOT_OPACITY[0], slot: SLOT_OPACITY.length });

  const items = [...sections, ...sections].map((s, l) => {
    const ghost = l >= sections.length;
    const li = document.createElement('li');
    li.className = ghost ? 'clock-menu__item clock-menu__item--ghost' : 'clock-menu__item';
    li.dataset.link = s.link;
    if (ghost) li.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.className = 'clock-menu__category-label';
    label.textContent = categoryLabels[s.link] || '';
    const a = document.createElement('a');
    a.className = 'clock-menu__primary-link';
    a.href = s.href;
    a.textContent = s.label;
    if (ghost) a.tabIndex = -1;
    a.addEventListener('click', e => {
      if (nav.dataset.introLocked === 'true') e.preventDefault();
    });
    li.append(label, a);
    dialList.append(li);
    return { node: li, label, link: a, ghost, name: links[l % links.length], angle: angles[l], slotPosition: l, targetSlotPosition: l };
  });

  let sizes = { centerX: 0, centerY: 0, radiusX: 0, radiusY: 0 };
  const measure = () => {
    const w = viewport.offsetWidth, h = viewport.offsetHeight, m = window.innerWidth <= 720;
    sizes = { centerX: w / 2, centerY: h * (m ? 0.82 : 0.8), radiusX: w * (m ? 0.28 : 0.22), radiusY: h * (m ? 0.34 : 0.29) };
  };

  const slotOpacity = pos => {
    let p = mod(pos, angles.length);
    for (let i = 0; i < stops.length - 1; i++) {
      const a = stops[i], b = stops[i + 1];
      if (p < a.slot || p > b.slot) continue;
      return gsap.utils.interpolate(a.opacity, b.opacity, (p - a.slot) / (b.slot - a.slot || 1));
    }
    return 0.4;
  };

  let current = ACTIVE_PAGE;
  const paint = () => {
    const len = items.length;
    for (const it of items) {
      const slot = mod(it.slotPosition, len);
      const rad = (it.angle * Math.PI) / 180;
      const x = sizes.centerX + sizes.radiusX * Math.cos(rad);
      const y = sizes.centerY + sizes.radiusY * Math.sin(rad);
      const upper = slot <= 4;
      const active = upper && Math.abs(slot - homeIndex) < 0.55 && it.name === current;
      it.node.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${active ? 1 : 0.97})`;
      it.node.style.opacity = String(active ? 1 : slotOpacity(slot));
      it.node.style.zIndex = active ? '3' : upper ? '2' : '1';
      it.node.dataset.active = String(active);
      it.node.dataset.visible = String(upper);
      it.link.tabIndex = upper && !it.ghost ? 0 : -1;
    }
  };

  const placeAtShift = shift => {
    items.forEach((it, i) => {
      it.slotPosition = mod(i - shift, angles.length);
      it.targetSlotPosition = it.slotPosition;
      it.angle = angles[it.slotPosition];
    });
  };
  // signed angle travelled when stepping `steps` slots from `from`
  const angleDelta = (from, steps) => {
    let total = 0, at = mod(from, angles.length);
    const dir = Math.sign(steps);
    for (let k = 0; k < Math.abs(steps); k++) {
      const next = mod(at + dir, angles.length);
      let d = angles[next] - angles[at];
      if (dir > 0 && d < 0) d += 360;
      if (dir < 0 && d > 0) d -= 360;
      total += d;
      at = next;
    }
    return total;
  };
  const shortest = d => {
    const t = mod(d, links.length);
    return t > links.length / 2 ? t - links.length : t;
  };

  const zoom = { scale: 1 };
  const applyZoom = () => gsap.set(viewport, {
    scale: window.innerWidth <= 767 ? Math.min(zoom.scale, 1) : zoom.scale,
    transformOrigin: '50% 100%', force3D: true,
  });

  let tl = null;
  const animateTo = (target, duration, ease = 'power4.inOut') => {
    if (current === target) return null;
    const from = links.indexOf(current), to = links.indexOf(target);
    if (from < 0 || to < 0) return null;
    const steps = shortest(to - from);
    current = target;
    if (!steps) return null;
    tl?.progress(1).kill();
    tl = gsap.timeline({
      defaults: { duration: reducedMotion ? 0.01 : duration, ease: reducedMotion ? 'none' : ease },
      onUpdate: paint,
      onComplete: () => {
        for (const it of items) {
          it.slotPosition = mod(it.targetSlotPosition, angles.length);
          it.angle = angles[it.slotPosition];
        }
        paint();
        gsap.set(clockEl, { rotation: 0 });
      },
    });
    tl.fromTo(clockEl, { rotation: 0 }, { rotation: -360 * Math.sign(steps) }, 0);
    for (const it of items) {
      const start = it.slotPosition;
      it.targetSlotPosition = mod(start - steps, angles.length);
      tl.to(it, { angle: it.angle + angleDelta(start, -steps), slotPosition: start - steps }, 0);
    }
    return tl;
  };

  const setState = s => { nav.dataset.introState = s; };

  const api = {
    animateTo,
    zoomTo: (scale, duration, ease = 'power2.out') =>
      gsap.to(zoom, { scale, duration, ease, onUpdate: applyZoom }),
    reset() {
      tl?.kill();
      gsap.killTweensOf(zoom);
      zoom.scale = 1;
      applyZoom();
      gsap.set(clockEl, { rotation: 0 });
      placeAtShift(0);
      current = ACTIVE_PAGE;
      paint();
      gsap.set(items.map(i => i.label), { clearProps: 'opacity' });
      gsap.set(items.map(i => i.link), { clearProps: 'opacity' });
    },
    setState,
    setLocked: v => { nav.dataset.introLocked = String(v); },
    fadeOutCategoryLabels(t = 1) {
      setState('transition');
      return gsap.to(items.slice(0, sections.length).map(i => i.label), {
        opacity: 0,
        duration: reducedMotion ? 0.01 : 0.24 / t,
        stagger: reducedMotion ? 0 : 0.018 / t,
        ease: 'power2.out',
        onComplete: () => setState('break'),
      });
    },
    fadeInPageLabels(t = 1) {
      setState('break');
      const links_ = items.filter(i => !i.ghost).map(i => i.link);
      gsap.set(links_, { opacity: 0 });
      return gsap.to(links_, {
        opacity: 1,
        duration: reducedMotion ? 0.01 : 0.52 / t,
        stagger: reducedMotion ? 0 : 0.04 / t,
        ease: 'power2.out',
        onComplete: () => setState('pages'),
      });
    },
  };

  measure();
  placeAtShift(0);
  paint();
  applyZoom();
  nav.classList.add('clock-menu--enhanced', 'clock-menu--ready');
  window.addEventListener('resize', () => { measure(); applyZoom(); paint(); });
  return api;
}

/* ================================================================
   Boot + intro choreography
================================================================ */
async function boot() {
  try { await document.fonts.load('40px Marcellus'); } catch { /* fallback font is fine */ }
  await document.fonts.ready;

  const main = document.getElementById('main');
  const nav = document.querySelector('[data-clock-menu]');
  let introDone = false;
  try { introDone = sessionStorage.getItem(INTRO_KEY) === '1'; } catch { /* storage blocked */ }
  const mode = introDone || reducedMotion || !INTRO_CARDS.length ? 'skip' : 'full';

  nav.dataset.introState = mode === 'skip' ? 'pages' : 'categories';
  const categoryLabels = Object.fromEntries(INTRO_CARDS.map(c => [c.link, c.category]));
  const dial = createClockDial(nav, MENU, categoryLabels);

  const [ringEntries, cardEntries] = await Promise.all([
    Promise.all(CAROUSEL_MEDIA.map((item, i) => loadEntry(item, i))),
    mode === 'full'
      ? Promise.all(CARD_ORDER.map((e, r) => INTRO_CARDS[e] ?? INTRO_CARDS[r]).filter(Boolean)
        .map((item, i) => loadEntry({ ...item, title: item.category }, i + 3)))
      : Promise.resolve([]),
  ]);

  const ring = createRing(document.getElementById('ring-canvas'), ringEntries);
  const stage = document.querySelector('.intro-card-stage');
  const cards = mode === 'full'
    ? createIntroCards(stage, document.getElementById('intro-canvas'), cardEntries)
    : (stage.remove(), null);

  main.dataset.homePhase = mode === 'full' ? 'intro' : 'loading';
  dial.reset();
  dial.setLocked(true);

  const intro = gsap.timeline({ id: 'home-intro' });
  const at = (time, fn) => intro.call(fn, [], time);

  const finish = () => {
    dial.setState('pages');
    dial.setLocked(false);
    try { sessionStorage.setItem(INTRO_KEY, '1'); } catch { /* ignore */ }
    ring.setInteractive(true);
    main.dataset.homePhase = 'active';
  };
  const revealRing = time => {
    const t = (reducedMotion ? 0.4 : 0.98) / 1.1;
    at(time, () => ring.reveal(t));
    const end = time + 11 * Math.min(0.045, t / 18) + 0.78 * t;
    at(end, finish);
    at(mode === 'skip' ? end : time, () => {
      gsap.to('.header-grid, .footer-text', {
        opacity: 1,
        duration: reducedMotion ? 0 : 0.65,
        delay: reducedMotion ? 0 : 0.75,
      });
    });
  };

  if (mode === 'skip') {
    dial.setState('pages');
    revealRing(0);
    return;
  }

  dial.setState('categories');
  at(0, () => { dial.zoomTo(1.5, 0.9 / 1.1); cards.reveal(0); });
  const steps = ['photo', 'video', 'about', 'book'];
  steps.forEach((link, e) => {
    const r = (0.56 + 0.96 * e) / 1.1;
    at(r, () => dial.animateTo(link, 0.96 / 1.1));
    at(r + 0.34 / 1.1, () => cards.reveal(e + 1));
  });
  const p = (0.56 + 0.96 * steps.length) / 1.1;
  at(p, () => {
    dial.animateTo(ACTIVE_PAGE, 1.02 / 1.1);
    dial.zoomTo(1, 1.02 / 1.1, 'power4.inOut');
    const fade = dial.fadeOutCategoryLabels(1.1);
    const e = Math.max(2.4, p + (fade?.totalDuration() ?? 0));
    // schedule relative to the intro timeline's own clock
    at(e, () => { dial.fadeInPageLabels(1.1); cards.exit(); });
    revealRing(e + 0.98 / 1.1);
  });
}

boot();
