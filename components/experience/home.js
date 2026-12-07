// BLASI — Home: coreografía entre el DOM y el motor 3D (BLASI Stage).
// Etapas ligadas al scroll nativo (sin secuestrarlo):
//  0  Marco 16:9 bajo el titular, racimo de labiales vivo (cursor + física).
//  1  La máscara crece hasta pantalla completa: la página pasa de marfil a borgoña.
//  2  La cámara se acerca y las piezas se reorganizan en un carrusel de tonos.
//  3  Llega el Manifiesto sobre el mismo borgoña; el motor se pausa al quedar cubierto.
import { reducedMotion, observeReveals, header, headerCtl } from '../brand/layout.js';
import { scrubAll } from '../brand/scrub.js';
import { getProducts, CATEGORIES } from '../../lib/store.js';
import { productCard, skeletonCards } from '../commerce/product-card.js';
import { escapeHTML } from '../../lib/format.js';

const html = document.documentElement;
const stageHost = document.querySelector('[data-stage]');
const frameEl = document.querySelector('[data-scene-frame]');
const trackEl = document.querySelector('[data-scene-track]');
const manifestoEl = document.querySelector('[data-manifesto]');
const momentEl = document.querySelector('[data-moment]');
const metaEl = document.querySelector('.scene-meta');
const isMobile = matchMedia('(max-width: 760px)').matches;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;

let stage = null;
const g = {}; // geometría en coordenadas de documento: se mide solo al cambiar el tamaño, nunca en el scroll
function measure() {
  const y = scrollY;
  const fr = frameEl.getBoundingClientRect();
  g.frameTop = fr.top + y; g.frameLeft = fr.left; g.frameW = fr.width; g.frameH = fr.height;
  g.radius = parseFloat(getComputedStyle(frameEl).borderTopLeftRadius) || 24;
  const tr = trackEl.getBoundingClientRect();
  g.trackTop = tr.top + y; g.trackH = tr.height;
  const mr = manifestoEl.getBoundingClientRect();
  g.manTop = mr.top + y; g.manBottom = mr.bottom + y;
  g.vw = innerWidth;
  // alto estable: el canvas mide 100lvh, así que la barra del navegador móvil no cambia la escena
  g.vh = stageHost.clientHeight || innerHeight;
  g.headerH = header.offsetHeight;
}

// Expansión de la máscara (0 → marco bajo el titular, 1 → pantalla completa) para un scroll dado.
const motionOn = () => Boolean(stage) && !reducedMotion;
const expansion = (y) => (motionOn() ? easeInOut(clamp01(y / Math.max(1, g.frameTop + g.vh * 0.35))) : 0);

let popped = false, metaOpacity = -1, overlay = false;
function update() {
  const y = Math.max(0, scrollY);
  const motion = motionOn();
  // 1 · expansión de la máscara
  const e = expansion(y);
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
  // 3 · el Momento BLASI salta cuando el labial ya tomó forma. Histéresis: aparece en 0,6 y solo se
  //     esconde por debajo de 0,5, así no rebota al cambiar de dirección justo en el umbral.
  const nextPop = motion && (popped ? organize > 0.5 : organize > 0.6);
  if (nextPop !== popped) { popped = nextPop; momentEl?.classList.toggle('is-popped', popped); }
  // 4 · la escena se detiene cuando el manifiesto la cubre o una capa a pantalla completa la tapa
  const visible = y < g.manTop + 2 && !overlay;
  stage?.set({ rect, organize, dolly, visible, shiftY: isMobile && motion && popped ? -g.vh * 0.2 : 0,
    shiftX: !isMobile && motion && popped ? -g.vw * 0.14 : 0 });
  const mo = Math.round((1 - clamp01(e * 5)) * 100) / 100;
  if (mo !== metaOpacity) { metaOpacity = mo; metaEl.style.opacity = String(mo); }
}

// Tema del header: lo aplica el controlador único de layout.js.
//  · marfil transparente sobre el hero · marfil sobre la escena borgoña (on-brand)
//  · sólido marfil después del manifiesto · nunca se oculta durante la experiencia 3D
headerCtl.setTheme((y) => {
  if (g.frameTop === undefined) return {};
  const e = expansion(y);
  const rectY = lerp(g.frameTop - y, 0, e);
  const overBrand = rectY <= g.headerH * 0.5 && y < g.manBottom - g.headerH && (motionOn() || y >= g.manTop - g.headerH);
  return { onBrand: overBrand, solid: !overBrand && y > 20, allowHide: y > g.manBottom };
});

// Un solo update por frame. Con el motor 3D activo, el propio motor llama a update() justo antes de
// dibujar (onFrame), así la máscara WebGL y el HTML usan el mismo scroll en el mismo frame.
let raf = 0;
const schedule = () => { if (!raf && !stage?.running) raf = requestAnimationFrame(() => { raf = 0; update(); }); };
addEventListener('scroll', schedule, { passive: true });
// En móvil la barra del navegador dispara resize al hacer scroll: solo se vuelve a medir si cambia el
// ancho o el alto cambia de verdad (rotación, teclado); el resto lo absorbe el canvas de 100lvh.
let lastW = innerWidth, lastH = innerHeight, rraf = 0;
addEventListener('resize', () => {
  if (rraf) return;
  rraf = requestAnimationFrame(() => {
    rraf = 0;
    const big = Math.abs(innerHeight - lastH) > 160;
    if (!isMobile || innerWidth !== lastW || big) { lastW = innerWidth; lastH = innerHeight; measure(); headerCtl.update(); }
    update();
  });
});
document.fonts?.ready.then(() => { measure(); update(); headerCtl.update(); });
// Si se abre la Experiencia BLASI, BLASI PLAY o el menú (pantalla completa), la escena 3D deja de dibujarse.
new MutationObserver(() => {
  const next = html.classList.contains('xp-lock') || html.classList.contains('play-lock') || Boolean(document.querySelector('.mobile-menu.open'));
  if (next !== overlay) { overlay = next; schedule(); update(); }
}).observe(html, { attributes: true, attributeFilter: ['class'], subtree: true });

measure();
update();

// Motor 3D diferido: el titular y el CTA ya son interactivos antes de que llegue el WebGL.
let booting = false;
function boot() {
  if (booting) return; booting = true;
  return import('./stage.js')
    .then(({ createStage }) => {
      stage = createStage(stageHost, {
        reducedMotion, isMobile,
        forceTier: new URLSearchParams(location.search).get('calidad'),
        onFrame: update,
        // pérdida del contexto WebGL: se muestra la ilustración estática hasta recuperarlo
        onContextLost: () => { html.classList.remove('stage-ready'); html.classList.add('stage-lost'); },
        onContextRestored: () => { const old = stage; stage = null; old?.dispose(); booting = false; boot(); },
      });
      if (!stage) throw new Error('WebGL2 no disponible');
      html.classList.remove('stage-lost');
      html.classList.add('stage-ready');
      measure(); update(); headerCtl.update();
    })
    .catch((err) => {
      console.warn('[BLASI] Se mantiene el fallback estático del hero.', err);
      html.classList.add('no-stage');
      measure(); update(); headerCtl.update();
    });
}
if ('requestIdleCallback' in window) requestIdleCallback(boot, { timeout: 800 }); else setTimeout(boot, 200);

/* ---------- Categorías: lista editorial ---------- */
// Filas de tipografía grande (sin tarjetas de plantilla). Sin vistas previas de producto: las fotos
// viven solo en el catálogo y en las fichas. Al pasar el cursor: barrido borgoña + gesto del nombre.
const catList = document.querySelector('[data-categories]');
getProducts().then((list) => {
  // Solo categorías con productos. Nombre BLASI + categoría real (subtítulo visible) + microcopy.
  // Cada nombre tiene su gesto (data-g): se reproduce al pasar el cursor o enfocar; en táctil, una vez al entrar en pantalla.
  const cats = CATEGORIES.filter((c) => list.some((x) => x.category === c.id));
  // letras agrupadas por palabra: el salto de línea solo ocurre entre palabras
  const letters = (t) => { let j = 0; return t.split(' ').map((w) => `<span class="cw">${[...w].map((ch) => `<span class="ch" style="--j:${j++}">${escapeHTML(ch)}</span>`).join('')}</span>`).join(' '); };
  catList.innerHTML = cats.map((c, i) => {
    return `<li class="cat-row reveal" style="--i:${i}">
      <a href="shop.html?cat=${c.id}" data-cat="${c.id}">
        <span class="c-num">${String(i + 1).padStart(2, '0')}</span>
        <span class="c-main"><span class="sr-only">${escapeHTML(c.title)}</span><span class="c-name" data-g="${c.gesture}" aria-hidden="true">${letters(c.title)}</span><span class="c-label">${escapeHTML(c.name)}</span></span>
        <span class="c-blurb">${escapeHTML(c.blurb)}</span>
        <span class="c-arrow" aria-hidden="true">→</span>
      </a></li>`;
  }).join('');
  observeReveals(catList);
  // táctil: el gesto se reproduce una vez cuando la fila entra en pantalla
  if (!reducedMotion && !matchMedia('(hover: hover)').matches && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('g-play'); io.unobserve(e.target); } }), { threshold: 0.8 });
    catList.querySelectorAll('.cat-row').forEach((r) => io.observe(r));
  }
});

/* ---------- Historia: las palabras se encienden con el scroll ---------- */
scrubAll();

/* ---------- Novedades ---------- */
const grid = document.querySelector('[data-new-grid]');
grid.innerHTML = skeletonCards(4);
getProducts().then((list) => {
  const items = list.filter((p) => p.isNew).slice(0, 4);
  grid.innerHTML = (items.length ? items : list.slice(0, 4)).map(productCard).join('');
  measure(); update(); headerCtl.update();
}).catch(() => { grid.innerHTML = '<p class="muted">No pudimos cargar los productos. Intenta recargar la página.</p>'; });
observeReveals(document);
import('./moment.js');
