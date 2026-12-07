// BLASI — layout compartido: header, menú móvil, búsqueda, bolsa lateral, footer,
// cursor, reveals, transiciones de página y toasts. Cada página importa este módulo.
import { CONFIG } from '../../lib/config.js';
import { cart } from '../commerce/cart.js';
import { getProducts } from '../../lib/store.js';
import { formatPrice, escapeHTML } from '../../lib/format.js';
import { artSVG } from '../commerce/product-card.js';
import { NAV, COPY, categoryById } from '../../lib/brand-copy.js';

const html = document.documentElement;
html.classList.remove('no-js');
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reducedMotion) html.classList.add('reduced');

const ICON = {
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
};

// Menú completo (pantalla borgoña). V3: nombre BLASI + etiqueta funcional visible.
const MENU = [NAV.home, NAV.shop, NAV.newIn, NAV.play, NAV.about, NAV.contact, NAV.faq, NAV.cart];
/** Enlace con nombre creativo y su función real (el lector de pantalla oye ambas). */
const navPill = (n) => `<a class="pill pill--nav" href="${n.href}"${currentPage(n.href) ? ' aria-current="page"' : ''}><span class="pill-k">${n.label}</span>${n.title}</a>`;

function currentPage(href) {
  return location.pathname.split('/').pop() + location.search === href;
}

function headerHTML() {
  return `
  <header class="site-header" data-header>
    <div class="wrap bar">
      <a class="wordmark" href="index.html" aria-label="BLASI, inicio">BLASI</a>
      <div class="nav-tools">
        <nav class="hide-sm" aria-label="Principal" style="display:flex;gap:.5rem">
          ${navPill(NAV.shop)}
          ${navPill(NAV.about)}
        </nav>
        <button class="pill icon-pill" type="button" data-open-search aria-label="Buscar">${ICON.search}</button>
        <button class="pill pill--brand" type="button" data-open-cart aria-label="Abrir carrito">
          <span class="hide-sm">Carrito</span><span class="cart-count" data-cart-count>0</span>
        </button>
        <button class="pill" type="button" data-open-menu aria-label="Abrir menú" aria-expanded="false" aria-controls="mobile-menu">
          <span class="hide-sm">Menú</span><span class="pill-dots" aria-hidden="true"><i></i><i></i></span>
        </button>
      </div>
    </div>
  </header>
  ${CONFIG.devMode ? '<p class="demo-flag" role="note">Demo · productos y políticas de ejemplo</p>' : ''}
  <div class="mobile-menu" id="mobile-menu" role="dialog" aria-modal="true" aria-label="Menú">
    <div class="top"><span class="wordmark">BLASI</span><button class="pill pill--brand" style="background:var(--ivory);color:var(--brand)" type="button" data-close-menu aria-label="Cerrar menú">Cerrar ${ICON.close}</button></div>
    <nav aria-label="Menú completo">${MENU.map((n, i) => `<a href="${n.href}"${n.openPlay ? ` data-open-play="${n.openPlay}"` : ''}${n.accent ? ` class="${n.accent}"` : ''}><small>${String(i + 1).padStart(2, '0')}</small><span class="m-t">${n.title}<em class="m-k">${n.label}</em></span></a>`).join('')}</nav>
    <div class="foot"><span>${CONFIG.slogan}</span><span>Tu ex te falla, BLASI no.</span></div>
  </div>
  <div class="search-overlay" role="dialog" aria-modal="true" aria-label="Buscar productos" hidden>
    <form class="wrap search-form" action="shop.html" role="search">
      <label class="label" for="site-search">¿Qué se te antoja hoy? · Buscar</label>
      <div class="search-row">
        <input id="site-search" name="q" type="search" placeholder="Pestañina, Relaciones tóxicas, base…" autocomplete="off">
        <button class="btn" type="submit">Buscar <span class="arrow">→</span></button>
      </div>
      <button class="icon-btn search-close" type="button" data-close-search aria-label="Cerrar búsqueda">${ICON.close}</button>
    </form>
  </div>
  <div class="drawer-scrim" data-close-cart hidden></div>
  <aside class="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title" aria-hidden="true" inert>
    <div class="drawer-head"><h2 id="drawer-title"><span class="label muted">${NAV.cart.label}</span>${NAV.cart.title}</h2><button class="icon-btn" type="button" data-close-cart aria-label="Cerrar carrito">${ICON.close}</button></div>
    <div class="drawer-body" data-drawer-body></div>
    <div class="drawer-foot" data-drawer-foot></div>
  </aside>
  <div class="toast-zone" aria-live="polite" role="status"></div>
  <div class="cursor" aria-hidden="true"><div class="cursor-ring"></div><div class="cursor-dot"></div></div>
  <div class="page-veil out" aria-hidden="true"></div>`;
}

function footerHTML() {
  const c = CONFIG.contact;
  const social = [['Instagram', c.instagram], ['TikTok', c.tiktok]]
    .map(([n, u]) => (u ? `<li><a href="${u}" rel="noopener" target="_blank" aria-label="${n} de BLASI, ${c.social} (abre en otra pestaña)">${n} <span class="muted">${c.social}</span></a></li>` : `<li><span class="muted">${n} · por confirmar</span></li>`)).join('');
  return `<footer class="site-footer">
    <div class="wrap">
      <div class="footer-grid">
        <div class="f-news">
          <p class="display" style="font-size:clamp(2rem,3.4vw,3rem)">Seriously beautiful.<br>Never boring.</p>
          <form class="news-form" data-newsletter novalidate>
            <div class="news-row"><label for="news-email" class="sr-only">Correo electrónico</label>
              <input id="news-email" type="email" name="email" placeholder="Tu correo, prometemos no ser intensas" required>
              <button type="submit" class="link-arrow" style="border:0">Unirme →</button></div>
            <label class="consent"><input type="checkbox" name="consent" required> Acepto recibir correos de BLASI y la <a href="privacidad.html" style="text-decoration:underline">política de privacidad</a>.</label>
          </form>
        </div>
        <div><h3>${NAV.shop.title} · ${NAV.shop.label}</h3><ul><li><a href="shop.html">Todo</a></li>${['labiales', 'bases', 'sombras', 'pestaninas', 'skincare'].map((id) => { const c = categoryById(id); return `<li><a href="shop.html?cat=${id}">${c.title.charAt(0) + c.title.slice(1).toLowerCase()} <span class="muted">· ${c.label}</span></a></li>`; }).join('')}</ul></div>
        <div><h3>Ayuda</h3><ul><li><a href="envios.html">Envíos</a></li><li><a href="devoluciones.html">Devoluciones</a></li><li><a href="faq.html">${NAV.faq.title} <span class="muted">· ${NAV.faq.label}</span></a></li><li><a href="contacto.html">${NAV.contact.title} <span class="muted">· ${NAV.contact.label}</span></a></li></ul></div>
        <div><h3>BLASI</h3><ul><li><a href="nosotros.html">${NAV.about.title} <span class="muted">· ${NAV.about.label}</span></a></li><li><a href="${NAV.play.href}">BLASI PLAY <span class="muted">· Juego</span></a></li>${social}</ul></div>
      </div>
      <div class="footer-mark" aria-hidden="true">BLASI</div>
      <div class="footer-legal">
        <span>© ${new Date().getFullYear()} BLASI. Nació entre risas.</span>
        <span><a href="terminos.html">Términos</a> · <a href="privacidad.html">Privacidad</a></span>
      </div>
    </div>
  </footer>`;
}

/* ---------------- Montaje ---------------- */
document.body.insertAdjacentHTML('afterbegin', `<a class="skip-link" href="#main">Saltar al contenido</a>` + headerHTML());
// El header es fijo: en páginas interiores se reserva su altura. La home gestiona su propio espacio.
if (!document.body.classList.contains('home')) document.querySelector('[data-header]').insertAdjacentHTML('afterend', '<div class="header-spacer" aria-hidden="true"></div>');
const footSlot = document.querySelector('[data-footer]');
if (footSlot) footSlot.outerHTML = footerHTML(); else document.body.insertAdjacentHTML('beforeend', footerHTML());

/* ---------------- Toast ---------------- */
/** toast('texto') o toast({ quip, info }): el chiste arriba, la información funcional debajo. */
export function toast(msg) {
  const zone = document.querySelector('.toast-zone');
  const t = document.createElement('div');
  t.className = 'toast';
  if (typeof msg === 'string') t.textContent = msg;
  else { const box = document.createElement('span'); if (msg.quip) { const b = document.createElement('b'); b.textContent = msg.quip; box.append(b); } const i = document.createElement('span'); i.textContent = msg.info; box.append(i); t.append(box); }
  zone.appendChild(t);
  setTimeout(() => { t.style.transition = 'opacity .4s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 400); }, 3200);
}

/* ---------------- Header: un único controlador ----------------
   Es el único código que escribe is-solid / is-hidden / on-brand. Lee el scroll una vez por frame
   (requestAnimationFrame), solo escribe una clase cuando cambia y usa histéresis de dirección, así
   el header no parpadea al cambiar rápido de dirección ni con el rebote elástico de iOS.
   Una página puede aportar su "tema" con headerCtl.setTheme((y) => ({ onBrand, solid, allowHide })). */
export const header = document.querySelector('[data-header]');
export const headerCtl = (() => {
  const HIDE_AFTER = 600; // px de scroll antes de permitir ocultarlo
  const DOWN = 28, UP = 14; // px acumulados en una dirección para ocultar / mostrar
  let theme = null, raf = 0, lastY = -1, acc = 0, hidden = false;
  const cur = { 'is-solid': null, 'on-brand': null, 'is-hidden': null };
  const set = (cls, on) => { if (cur[cls] !== on) { header.classList.toggle(cls, on); cur[cls] = on; } };
  function update() {
    raf = 0;
    const max = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    const y = Math.min(Math.max(0, scrollY), max); // ignora el rebote elástico (scroll negativo o pasado el final)
    const dy = lastY < 0 ? 0 : y - lastY; lastY = y;
    const t = { solid: y > 20, onBrand: false, allowHide: true, ...(theme ? theme(y) : null) };
    if (dy && Math.sign(dy) !== Math.sign(acc)) acc = 0; // cambio de dirección: empieza a contar de nuevo
    acc += dy;
    const busy = document.body.classList.contains('lock') || header.contains(document.activeElement);
    if (!t.allowHide || y < HIDE_AFTER || busy) { hidden = false; acc = 0; }
    else if (acc > DOWN) hidden = true;
    else if (acc < -UP) hidden = false;
    set('on-brand', t.onBrand);
    set('is-solid', t.solid);
    set('is-hidden', hidden);
  }
  const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  header.addEventListener('focusin', schedule); // con teclado el header siempre se ve
  update();
  return { setTheme(fn) { theme = fn; schedule(); }, update: schedule };
})();

/* ---------------- Diálogos accesibles ---------------- */
let lastFocus = null;
function trapFocus(container, e) {
  if (e.key !== 'Tab') return;
  const f = [...container.querySelectorAll('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter((el) => el.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

// Menú móvil
const menu = document.getElementById('mobile-menu');
const menuBtn = document.querySelector('[data-open-menu]');
function setMenu(open) {
  menu.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('lock', open);
  if (open) { lastFocus = document.activeElement; menu.querySelector('[data-close-menu]').focus(); } else lastFocus?.focus();
}
menuBtn.addEventListener('click', () => setMenu(true));
menu.querySelector('[data-close-menu]').addEventListener('click', () => setMenu(false));
menu.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); trapFocus(menu, e); });

// Búsqueda
const search = document.querySelector('.search-overlay');
function setSearch(open) {
  search.hidden = !open;
  document.body.classList.toggle('lock', open);
  if (open) { lastFocus = document.activeElement; requestAnimationFrame(() => search.querySelector('input').focus()); } else lastFocus?.focus();
}
document.querySelector('[data-open-search]').addEventListener('click', () => setSearch(true));
search.querySelector('[data-close-search]').addEventListener('click', () => setSearch(false));
search.addEventListener('keydown', (e) => { if (e.key === 'Escape') setSearch(false); trapFocus(search, e); });
search.addEventListener('click', (e) => { if (e.target === search) setSearch(false); });

/* ---------------- Bolsa lateral ---------------- */
const drawer = document.querySelector('.cart-drawer');
const scrim = document.querySelector('.drawer-scrim');
export function openCart() {
  lastFocus = document.activeElement;
  renderDrawer();
  scrim.hidden = false; drawer.removeAttribute('inert'); drawer.setAttribute('aria-hidden', 'false');
  requestAnimationFrame(() => { drawer.classList.add('open'); scrim.classList.add('open'); });
  document.body.classList.add('lock');
  drawer.querySelector('[data-close-cart]').focus();
}
function closeCart() {
  drawer.classList.remove('open'); scrim.classList.remove('open');
  drawer.setAttribute('aria-hidden', 'true'); drawer.setAttribute('inert', '');
  document.body.classList.remove('lock');
  setTimeout(() => { scrim.hidden = true; }, 500);
  lastFocus?.focus();
}
document.querySelector('[data-open-cart]').addEventListener('click', openCart);
document.querySelectorAll('[data-close-cart]').forEach((b) => b.addEventListener('click', closeCart));
drawer.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCart(); trapFocus(drawer, e); });


async function renderDrawer() {
  const body = drawer.querySelector('[data-drawer-body]');
  const foot = drawer.querySelector('[data-drawer-foot]');
  const items = cart.items();
  if (!items.length) {
    body.innerHTML = `<div class="drawer-empty"><p class="display">${COPY.cartEmpty.quip}</p><p class="muted">${COPY.cartEmpty.info}</p><a class="btn" href="shop.html">${COPY.cartEmpty.cta} <span class="arrow">→</span></a></div>`;
    foot.innerHTML = '';
    return;
  }
  const products = await getProducts();
  let subtotal = 0;
  body.innerHTML = `<ul class="mini-lines" role="list">${items.map((l) => {
    const p = products.find((x) => x.id === l.id);
    if (!p) return '';
    subtotal += (p.price || 0) * l.qty;
    return `<li class="mini-line">
      <a class="mini-media" href="producto.html?id=${p.id}">${p.images?.length ? `<img src="${p.images[0].url}" alt="">` : artSVG(p.art, { label: false })}</a>
      <div><p class="mini-name">${escapeHTML(p.name)}</p><p class="muted small">${l.tone ? escapeHTML(l.tone) + ' · ' : ''}Cant. ${l.qty}</p>
      <button class="text-btn" type="button" data-remove="${l.key}">Quitar</button></div>
      <p class="mini-price">${formatPrice((p.price || 0) * l.qty)}</p></li>`;
  }).join('')}</ul>`;
  foot.innerHTML = `<div class="sum-row"><span>Subtotal</span><b>${formatPrice(subtotal)}</b></div>
    <p class="muted small">Envío e impuestos se calculan al finalizar (por confirmar).</p>
    <a class="btn btn--block" href="carrito.html">Ver carrito y pagar <span class="arrow">→</span></a>`;
  body.querySelectorAll('[data-remove]').forEach((b) => b.addEventListener('click', () => { cart.remove(b.dataset.remove); renderDrawer(); }));
}

function syncCount(bump) {
  document.querySelectorAll('[data-cart-count]').forEach((el) => {
    el.textContent = cart.count();
    if (bump) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  });
}
syncCount(false);
window.addEventListener('cart:change', () => { syncCount(true); if (drawer.classList.contains('open')) renderDrawer(); });

/** Agregar rápido desde cualquier tarjeta con [data-quick-add] */
document.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-quick-add]');
  if (!btn) return;
  const products = await getProducts();
  const p = products.find((x) => x.id === btn.dataset.quickAdd);
  if (!p) return;
  const res = cart.add(p, p.tones?.[0]?.name || null, 1);
  if (res.ok) { toast(COPY.added); openCart(); }
  else toast(res.reason === 'agotado' ? COPY.soldOut : COPY.stockLimit(res.max));
});

/* ---------------- Newsletter (sin backend: no envía datos) ---------------- */
const news = document.querySelector('[data-newsletter]');
news?.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!news.email.validity.valid) { toast('Ese correo se ve raro. ¿Lo revisamos?'); news.email.focus(); return; }
  if (!news.consent.checked) { toast('Necesitamos tu permiso para escribirte.'); news.consent.focus(); return; }
  toast('Suscripción pendiente de conectar (desarrollo). No guardamos tu correo.');
  news.reset();
});

/* ---------------- Reveal on scroll ---------------- */
export function observeReveals(root = document) {
  const els = root.querySelectorAll('.reveal, .split-line, [data-reveal]');
  if (reducedMotion || !('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('is-in')); return; }
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  els.forEach((el) => io.observe(el));
}
observeReveals();

/* ---------------- Cursor ---------------- */
if (!reducedMotion && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  html.classList.add('has-cursor');
  const cur = document.querySelector('.cursor');
  const ring = cur.querySelector('.cursor-ring');
  const dot = cur.querySelector('.cursor-dot');
  let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y, craf = 0;
  addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; cur.classList.remove('is-hidden'); if (!craf) craf = requestAnimationFrame(loop); }, { passive: true });
  document.addEventListener('pointerleave', () => cur.classList.add('is-hidden'));
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest('a, button, [data-cursor], input, select, label');
    // [data-cursor-plain]: el cursor no se convierte en botón flotante (lista de categorías)
    cur.classList.toggle('is-link', Boolean(t) && !e.target.closest('[data-cursor-plain]'));
    ring.textContent = t?.dataset.cursor || '';
  });
  // el bucle solo corre mientras el anillo alcanza al puntero; quieto, no gasta frames
  function loop() {
    rx += (x - rx) * 0.18; ry += (y - ry) * 0.18;
    if (Math.abs(x - rx) < 0.1 && Math.abs(y - ry) < 0.1) { rx = x; ry = y; }
    dot.style.transform = `translate(${x}px, ${y}px)`;
    ring.style.transform = `translate(${rx}px, ${ry}px)`;
    craf = rx === x && ry === y ? 0 : requestAnimationFrame(loop);
  }
  loop();
  // posiciona el contenedor en 0,0; los hijos se mueven
}

/* ---------------- Transición entre páginas ---------------- */
const veil = document.querySelector('.page-veil');
if (!reducedMotion) {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return;
    e.preventDefault();
    veil.classList.remove('out'); veil.classList.add('in');
    setTimeout(() => { location.href = url.href; }, 520);
  });
  addEventListener('pageshow', (e) => { if (e.persisted) { veil.classList.remove('in'); veil.classList.add('out'); } });
}

/* ---------------- BLASI PLAY ----------------
   El juego se descarga solo cuando alguien lo abre ([data-open-play]). El pop-up de campaña es un
   módulo pequeño que se programa después de que la página cargó y no corre fuera de la campaña. */
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-open-play]');
  if (!b) return;
  e.preventDefault();
  if (menu.classList.contains('open')) setMenu(false);
  import('../play/game.js').then((m) => m.openGame({ origin: b.dataset.openPlay || 'link' })).catch(() => { location.href = 'play.html'; });
}, true); // captura: va antes que la transición de página, que ignora los clics ya atendidos
import('../play/popup.js').catch(() => { /* sin pop-up: el sitio sigue igual */ });
