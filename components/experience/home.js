// BLASI — Home: coreografía entre el DOM y el motor 3D (BLASI Stage).
// Etapas ligadas al scroll nativo (sin secuestrarlo):
//  0  Marco 16:9 bajo el titular, racimo de labiales vivo (cursor + física).
//  1  La máscara crece hasta pantalla completa: la página pasa de marfil a borgoña.
//  2  La cámara se acerca y las piezas se reorganizan en un carrusel de tonos.
//  3  Llega el Manifiesto sobre el mismo borgoña; el motor se pausa al quedar cubierto.
import { reducedMotion, observeReveals, header } from '../brand/layout.js';
import { scrubAll } from '../brand/scrub.js';
import { getProducts, CATEGORIES } from '../../lib/store.js';
import { productCard, skeletonCards, artSVG } from '../commerce/product-card.js';
import { escapeHTML } from '../../lib/format.js';

const html = document.documentElement;
const stageHost = document.querySelector('[data-stage]');
const frameEl = document.querySelector('[data-scene-frame]');
const trackEl = document.querySelector('[data-scene-track]');
const manifestoEl = document.querySelector('[data-manifesto]');
const momentEl = document.querySelector('[data-moment]');
const isMobile = matchMedia('(max-width: 760px)').matches;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;

let stage = null;
const g = {}; // geometría en coordenadas de documento (solo se mide en resize)
function measure() {
  const y = scrollY;
  const fr = frameEl.getBoundingClientRect();
  g.frameTop = fr.top + y; g.frameLeft = fr.left; g.frameW = fr.width; g.frameH = fr.height;
  g.radius = parseFloat(getComputedStyle(frameEl).borderTopLeftRadius) || 24;
  const tr = trackEl.getBoundingClientRect();
  g.trackTop = tr.top + y; g.trackH = tr.height;
  const mr = manifestoEl.getBoundingClientRect();
  g.manTop = mr.top + y; g.manBottom = mr.bottom + y;
  g.vw = innerWidth; g.vh = innerHeight;
  g.headerH = header.offsetHeight;
}

function update() {
  const y = scrollY;
  const motion = stage && !reducedMotion;
  // 1 · expansión de la máscara
  const e = motion ? easeInOut(clamp01(y / Math.max(1, g.frameTop + g.vh * 0.35))) : 0;
  const fx = g.frameLeft, fy = g.frameTop - y;
  const rect = {
    x: lerp(fx, 0, e), y: lerp(fy, 0, e),
    w: lerp(g.frameW, g.vw, e), h: lerp(g.frameH, g.vh, e),
    r: lerp(g.radius, 0, e),
  };
  // 2 · reorganización + dolly
  const span = Math.max(1, g.trackH + g.vh * 0.2);
  const organize = motion ? clamp01((y - g.frameTop - g.vh * 0.1) / (span * 0.75)) : 0;
  const dolly = motion ? clamp01((y - g.frameTop * 0.5) / span) : 0;
  // 4 · pausa cuando el manifiesto cubre la pantalla
  const visible = y < g.manTop + 2;
  // 3 · el Momento BLASI salta como pop-up cuando el labial ya tomó forma
  const popped = Boolean(motion) && organize > 0.6; // sin 3D, el CSS lo muestra fijo
  momentEl?.classList.toggle('is-popped', popped);
  stage?.set({ rect, organize, dolly, visible, shiftY: isMobile && motion && popped ? -g.vh * 0.2 : 0,
    shiftX: !isMobile && motion && popped ? -g.vw * 0.14 : 0 });

  // Header: transparente sobre marfil del hero, marfil sobre borgoña, sólido después del manifiesto
  const overBrand = rect.y <= g.headerH * 0.5 && y < g.manBottom - g.headerH && (motion || y >= g.manTop - g.headerH);
  header.classList.toggle('on-brand', overBrand);
  header.classList.toggle('is-solid', (y > 20 && !overBrand) || y > g.manBottom - g.headerH);
  metaEl.style.opacity = String(1 - clamp01(e * 5));
}
const metaEl = document.querySelector('.scene-meta');

measure();
addEventListener('resize', () => { measure(); update(); });
addEventListener('scroll', update, { passive: true });
document.fonts?.ready.then(() => { measure(); update(); });

// Motor 3D diferido: el titular y el CTA ya son interactivos antes de que llegue el WebGL.
const boot = () => import('./stage.js')
  .then(({ createStage }) => {
    stage = createStage(stageHost, { reducedMotion, isMobile });
    if (!stage) throw new Error('WebGL2 no disponible');
    html.classList.add('stage-ready');
    measure(); update();
  })
  .catch((err) => {
    console.warn('[BLASI] Se mantiene el fallback estático del hero.', err);
    html.classList.add('no-stage');
    measure(); update();
  });
if ('requestIdleCallback' in window) requestIdleCallback(boot, { timeout: 800 }); else setTimeout(boot, 200);

/* ---------- Categorías: lista editorial con vista previa que sigue al cursor ---------- */
// Filas de tipografía grande (sin tarjetas de plantilla). En escritorio, una vista previa recortada
// sigue al cursor con inercia y se revela con una máscara; en táctil cada fila muestra su miniatura.
const catList = document.querySelector('[data-categories]');
const catPreview = document.querySelector('[data-cat-preview]');
getProducts().then((list) => {
  // Solo categorías con productos. Nombre BLASI + categoría real (subtítulo visible) + microcopy.
  // Cada nombre tiene su gesto (data-g): se reproduce al pasar el cursor o enfocar; en táctil, una vez al entrar en pantalla.
  const cats = CATEGORIES.filter((c) => list.some((x) => x.category === c.id));
  // letras agrupadas por palabra: el salto de línea solo ocurre entre palabras
  const letters = (t) => { let j = 0; return t.split(' ').map((w) => `<span class="cw">${[...w].map((ch) => `<span class="ch" style="--j:${j++}">${escapeHTML(ch)}</span>`).join('')}</span>`).join(' '); };
  catList.innerHTML = cats.map((c, i) => {
    const p = list.find((x) => x.category === c.id);
    return `<li class="cat-row reveal" style="--i:${i}">
      <a href="shop.html?cat=${c.id}" data-cat="${c.id}" data-cursor="Ver">
        <span class="c-num">${String(i + 1).padStart(2, '0')}</span>
        <span class="c-main"><span class="sr-only">${escapeHTML(c.title)}</span><span class="c-name" data-g="${c.gesture}" aria-hidden="true">${letters(c.title)}</span><span class="c-label">${escapeHTML(c.name)}</span></span>
        <span class="c-blurb">${escapeHTML(c.blurb)}</span>
        <span class="c-thumb" aria-hidden="true">${p ? artSVG(p.art, { label: false }) : ''}</span>
        <span class="c-arrow" aria-hidden="true">→</span>
      </a></li>`;
  }).join('');
  observeReveals(catList);
  // táctil: el gesto se reproduce una vez cuando la fila entra en pantalla
  if (!reducedMotion && !matchMedia('(hover: hover)').matches && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('g-play'); io.unobserve(e.target); } }), { threshold: 0.8 });
    catList.querySelectorAll('.cat-row').forEach((r) => io.observe(r));
  }
  if (!catPreview || reducedMotion || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  // vista previa flotante
  const arts = Object.fromEntries(cats.map((c) => [c.id, list.find((x) => x.category === c.id)]));
  let px = 0, py = 0, x = 0, y = 0, raf = 0, on = false;
  const loop = () => {
    x += (px - x) * 0.14; y += (py - y) * 0.14;
    const tilt = Math.max(-8, Math.min(8, (px - x) * 0.08));
    catPreview.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${tilt}deg)`;
    raf = on || Math.abs(px - x) > 0.5 ? requestAnimationFrame(loop) : 0;
  };
  catList.addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(loop); });
  catList.addEventListener('pointerover', (e) => {
    const a = e.target.closest('[data-cat]'); if (!a) return;
    const p = arts[a.dataset.cat];
    if (catPreview.dataset.cat !== a.dataset.cat) {
      catPreview.dataset.cat = a.dataset.cat;
      catPreview.querySelector('.cp-media').innerHTML = p ? artSVG(p.art, { label: false }) : '';
      catPreview.classList.remove('swap'); void catPreview.offsetWidth; catPreview.classList.add('swap');
    }
    if (!on) { x = px = e.clientX; y = py = e.clientY; }
    on = true; catPreview.classList.add('is-on');
    if (!raf) raf = requestAnimationFrame(loop);
  });
  catList.addEventListener('pointerleave', () => { on = false; catPreview.classList.remove('is-on'); });
});

/* ---------- Historia: las palabras se encienden con el scroll ---------- */
scrubAll();

/* ---------- Novedades ---------- */
const grid = document.querySelector('[data-new-grid]');
grid.innerHTML = skeletonCards(4);
getProducts().then((list) => {
  const items = list.filter((p) => p.isNew).slice(0, 4);
  grid.innerHTML = (items.length ? items : list.slice(0, 4)).map(productCard).join('');
  measure(); update();
}).catch(() => { grid.innerHTML = '<p class="muted">No pudimos cargar los productos. Intenta recargar la página.</p>'; });
observeReveals(document);
import('./moment.js');
