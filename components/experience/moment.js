// BLASI — Momento BLASI + Experiencia de compra.
//  1. La tarjeta "Tu ex te falla, BLASI no." salta como pop-up sobre la escena 3D cuando el pigmento
//     ya se volvió labial (home.js), con rebote y palabras que saltan una a una.
//  2. "Comprobarlo" abre la Experiencia BLASI: una capa a pantalla completa que nace desde el botón,
//     con un carrusel de productos (arrastrar, flechas o teclado), tarjetas que se inclinan con el
//     cursor y un "vuelo" del producto hasta la bolsa al agregarlo. Usa el carrito real del sitio.
import { reducedMotion, toast, openCart } from '../brand/layout.js';
import { getProducts, CATEGORIES } from '../../lib/store.js';
import { cart } from '../commerce/cart.js';
import { artSVG } from '../commerce/product-card.js';
import { formatPrice, escapeHTML } from '../../lib/format.js';
import { COPY } from '../../lib/brand-copy.js';

const html = document.documentElement;

/* 1 · El pop-up de entrada lo controla home.js según el scroll (aparece cuando el labial ya tomó forma). */

/* ---------------- 2 · Experiencia de compra ---------------- */
const trigger = document.querySelector('[data-open-xp]');
let xp = null, lastFocus = null;

function buildXP() {
  const el = document.createElement('div');
  el.className = 'xp';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'xp-title');
  el.hidden = true;
  el.innerHTML = `
    <div class="xp-inner">
      <header class="xp-head wrap">
        <p class="label">Momento BLASI</p>
        <div class="xp-actions">
          <button class="pill pill--light" type="button" data-xp-bag>Ver mi carrito <span class="xp-count" data-xp-count>0</span></button>
          <button class="pill icon-pill icon-pill--light" type="button" data-xp-close aria-label="Cerrar">✕</button>
        </div>
      </header>
      <div class="wrap xp-intro">
        <h2 id="xp-title" class="xp-title"><span class="xp-line">Escoge tu</span> <span class="xp-line accent">drama.</span></h2>
        <p class="xp-help">Desliza, elige y agrégalo al carrito.</p>
      </div>
      <div class="xp-rail" data-xp-rail tabindex="0" aria-label="Productos"></div>
      <div class="wrap xp-foot">
        <div class="xp-progress" aria-hidden="true"><span data-xp-progress></span></div>
        <div class="xp-nav">
          <button class="pill icon-pill icon-pill--light" type="button" data-xp-prev aria-label="Anterior">←</button>
          <button class="pill icon-pill icon-pill--light" type="button" data-xp-next aria-label="Siguiente">→</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(el);
  return el;
}

function card(p, i) {
  const cat = CATEGORIES.find((c) => c.id === p.category)?.name || p.category;
  const tone = p.tones?.[0];
  const soldOut = p.stock === 0;
  return `<article class="xp-card" style="--i:${i}" data-id="${p.id}">
    <div class="xp-card-tilt">
      <div class="xp-media">${p.images?.length ? `<img src="${p.images[0].url}" alt="${escapeHTML(p.images[0].altText || p.name)}">` : artSVG(p.art)}
        ${p.placeholder ? '<span class="ph-badge">Placeholder</span>' : ''}</div>
      <div class="xp-info">
        <p class="label">${String(i + 1).padStart(2, '0')} · ${escapeHTML(cat)}</p>
        <h3>${escapeHTML(p.name)}</h3>
        <p class="xp-price">${formatPrice(p.price)}${tone ? ` <span class="xp-tone"><i style="--c:${tone.hex}"></i>${escapeHTML(tone.name)}</span>` : ''}</p>
        <button class="btn btn--light xp-add" type="button" data-xp-add="${p.id}" ${soldOut ? 'disabled' : ''}>${soldOut ? COPY.soldOut.info : "Agregar al carrito <span class=\"arrow\" aria-hidden=\"true\">+</span>"}</button>
      </div>
    </div>
  </article>`;
}

async function openXP(originEl) {
  if (!xp) {
    xp = buildXP();
    wireXP();
  }
  lastFocus = document.activeElement;
  // el círculo nace desde el botón
  const r = originEl.getBoundingClientRect();
  xp.style.setProperty('--ox', `${r.left + r.width / 2}px`);
  xp.style.setProperty('--oy', `${r.top + r.height / 2}px`);
  const rail = xp.querySelector('[data-xp-rail]');
  if (!rail.childElementCount) {
    rail.innerHTML = '<p class="xp-loading">Cargando…</p>';
    try {
      const list = await getProducts();
      const sorted = [...list].sort((a, b) => Number(b.isNew) - Number(a.isNew));
      rail.innerHTML = sorted.map(card).join('');
    } catch {
      rail.innerHTML = '<p class="xp-loading">No pudimos cargar los productos. Intenta de nuevo.</p>';
    }
  }
  syncCount();
  xp.hidden = false;
  html.classList.add('xp-lock');
  requestAnimationFrame(() => requestAnimationFrame(() => xp.classList.add('is-open')));
  xp.querySelector('[data-xp-close]').focus({ preventScroll: true });
  rail.scrollLeft = 0; updateProgress();
}

function closeXP() {
  if (!xp || xp.hidden) return;
  xp.classList.remove('is-open');
  html.classList.remove('xp-lock');
  const done = () => { xp.hidden = true; };
  if (reducedMotion) done(); else setTimeout(done, 700);
  lastFocus?.focus?.({ preventScroll: true });
}

function syncCount() {
  const n = cart.count();
  const el = xp?.querySelector('[data-xp-count]');
  if (el) el.textContent = String(n);
}

function updateProgress() {
  const rail = xp.querySelector('[data-xp-rail]');
  const max = rail.scrollWidth - rail.clientWidth;
  xp.querySelector('[data-xp-progress]').style.transform = `scaleX(${max > 0 ? 0.08 + 0.92 * (rail.scrollLeft / max) : 1})`;
}

/** el producto "vuela" desde la tarjeta hasta el botón de la bolsa */
function flyToBag(fromEl) {
  if (reducedMotion) return;
  const bag = xp.querySelector('[data-xp-bag]');
  const a = fromEl.getBoundingClientRect(), b = bag.getBoundingClientRect();
  const dot = document.createElement('span');
  dot.className = 'xp-fly';
  dot.style.left = `${a.left + a.width / 2}px`; dot.style.top = `${a.top + a.height / 2}px`;
  xp.appendChild(dot);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  dot.animate([
    { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
    { transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${dy * 0.5 - 120}px)) scale(1.4)`, opacity: 1, offset: 0.45 },
    { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.3)`, opacity: 0.2 },
  ], { duration: 750, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = () => {
    dot.remove();
    bag.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.34,1.56,.64,1)' });
  };
}

function wireXP() {
  const rail = xp.querySelector('[data-xp-rail]');
  xp.querySelector('[data-xp-close]').addEventListener('click', closeXP);
  xp.querySelector('[data-xp-bag]').addEventListener('click', () => { closeXP(); setTimeout(openCart, reducedMotion ? 0 : 450); });
  const step = (dir) => {
    const c = rail.querySelector('.xp-card');
    rail.scrollBy({ left: dir * (c ? c.getBoundingClientRect().width + 24 : 400), behavior: reducedMotion ? 'auto' : 'smooth' });
  };
  xp.querySelector('[data-xp-prev]').addEventListener('click', () => step(-1));
  xp.querySelector('[data-xp-next]').addEventListener('click', () => step(1));
  rail.addEventListener('scroll', updateProgress, { passive: true });

  // teclado: Esc cierra, flechas navegan, Tab queda dentro del diálogo
  xp.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); closeXP(); }
    else if (e.key === 'ArrowRight' && !e.target.matches('input')) { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft' && !e.target.matches('input')) { e.preventDefault(); step(-1); }
    else if (e.key === 'Tab') {
      const f = [...xp.querySelectorAll('button:not([disabled]), [href], [tabindex="0"]')].filter((n) => n.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  // arrastrar con el mouse (en táctil manda el scroll nativo)
  let drag = null;
  rail.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.target.closest('button')) return;
    drag = { x: e.clientX, left: rail.scrollLeft, moved: false };
    rail.classList.add('is-dragging');
  });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 4) drag.moved = true;
    rail.scrollLeft = drag.left - dx;
  });
  addEventListener('pointerup', () => { if (drag) { rail.classList.remove('is-dragging'); drag = null; } });

  // inclinación 3D de la tarjeta con el cursor
  if (!reducedMotion && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    rail.addEventListener('pointermove', (e) => {
      const c = e.target.closest('.xp-card'); if (!c || drag) return;
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      c.style.setProperty('--rx', `${(-y * 8).toFixed(2)}deg`);
      c.style.setProperty('--ry', `${(x * 10).toFixed(2)}deg`);
    });
    rail.addEventListener('pointerout', (e) => {
      const c = e.target.closest('.xp-card');
      if (c && !c.contains(e.relatedTarget)) { c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); }
    });
  }

  // agregar a la bolsa
  rail.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-xp-add]'); if (!btn) return;
    const p = (await getProducts()).find((x) => x.id === btn.dataset.xpAdd); if (!p) return;
    const res = cart.add(p, p.tones?.[0]?.name || null, 1);
    if (!res.ok) { toast(res.reason === 'agotado' ? COPY.soldOut : COPY.stockLimit(res.max)); return; }
    toast(COPY.added);
    const c = btn.closest('.xp-card');
    flyToBag(c.querySelector('.xp-media'));
    c.classList.remove('is-added'); void c.offsetWidth; c.classList.add('is-added');
    btn.innerHTML = 'En tu carrito <span class="arrow" aria-hidden="true">✓</span>';
    setTimeout(() => { btn.innerHTML = 'Agregar otro <span class="arrow" aria-hidden="true">+</span>'; }, 1600);
    syncCount();
  });
  addEventListener('cart:change', syncCount);
}

trigger?.addEventListener('click', () => openXP(trigger));
