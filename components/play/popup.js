// BLASI PLAY — pop-up de bienvenida de la campaña (solo tipografía y color, sin imágenes).
// Reglas (BLASI_PLAY_Actualizado.md §3):
//  · Solo durante la campaña (campaignState().popup). Nunca en carrito ni checkout.
//  · Aparece apenas abre la página (en cuanto sus estilos están listos), sin bloquear el render.
//  · Máximo una vez por sesión; si se descarta, no vuelve a salir solo en esta campaña y navegador.
//  · Cierra con X, Escape, clic fuera y «Ahora no, preciosa.»; devuelve el foco y no toca el scroll.
//  · Si hay otro panel abierto (menú, búsqueda, carrito, Experiencia BLASI) espera a que se cierre.
import { PLAY_COPY as T } from '../../lib/play/copy.js';
import { CAMPAIGN, campaignState } from '../../lib/play/campaign.js';

const html = document.documentElement;
const SEEN_SESSION = 'blasi-play-popup-session';
const DISMISSED = `blasi-play-popup-dismissed:${CAMPAIGN.id}`;
const store = (s, k, v) => { try { if (v === undefined) return s.getItem(k); s.setItem(k, v); } catch { return null; } return null; };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const page = location.pathname.split('/').pop() || 'index.html';
const forced = new URLSearchParams(location.search).get('popup') === '1' && CAMPAIGN.status === 'demo'; // solo pruebas en demo

export function shouldShowPopup() {
  if (!campaignState().popup) return false;
  if (/^(carrito|play|checkout)/.test(page)) return false;
  if (forced) return true;
  return !store(sessionStorage, SEEN_SESSION) && !store(localStorage, DISMISSED);
}

const busy = () => document.body.classList.contains('lock') || html.classList.contains('xp-lock') || html.classList.contains('play-lock');

let el = null, lastFocus = null, closing = false;

function show() {
  if (!shouldShowPopup()) return;
  if (busy()) { setTimeout(show, 1500); return; } // otro panel abierto: reintenta luego
  store(sessionStorage, SEEN_SESSION, '1');
  lastFocus = document.activeElement;
  el = document.createElement('div');
  el.className = 'bpp';
  el.innerHTML = `
    <div class="bpp-scrim" data-bpp-dismiss></div>
    <div class="bpp-card" role="dialog" aria-modal="true" aria-labelledby="bpp-title" aria-describedby="bpp-sub">
      <button class="bpp-x" type="button" data-bpp-dismiss aria-label="Cerrar">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
      </button>
      <h2 id="bpp-title" class="bpp-head"><span class="bpp-l"><span>WELCOME TO</span></span><span class="bpp-l"><span>BLASI PLAY.</span></span></h2>
      <p class="bpp-game"><span>${T.gameCaps}</span></p>
      <p class="bpp-sub" id="bpp-sub">${T.subtitle}</p>
      <p class="bpp-slogan">${T.campaignSlogan}</p>
      <div class="bpp-actions">
        <button class="bpp-cta" type="button" data-bpp-play>${T.cta}</button>
        <button class="bpp-later" type="button" data-bpp-dismiss>${T.dismiss}</button>
      </div>
    </div>`;
  document.body.append(el);
  html.classList.add('play-lock');
  document.body.classList.add('lock');
  el.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-open')));
  el.querySelector('[data-bpp-play]').focus({ preventScroll: true });
  track('popup_open');
}

function close(reason, then) {
  if (!el || closing) return;
  closing = true;
  store(localStorage, DISMISSED, String(Date.now()));
  document.removeEventListener('keydown', onKey);
  el.classList.remove('is-open');
  const node = el;
  setTimeout(() => {
    node.remove(); el = null; closing = false;
    html.classList.remove('play-lock');
    document.body.classList.remove('lock');
    if (then) then(); else lastFocus?.focus?.({ preventScroll: true });
  }, reduced ? 0 : 380);
  track('popup_close', { reason });
}

function onClick(e) {
  if (e.target.closest('[data-bpp-play]')) {
    // abre el juego directamente (se carga en ese momento, no antes)
    const opener = lastFocus;
    const load = import('./game.js');
    close('play', () => load.then((m) => m.openGame({ origin: 'popup', returnFocus: opener })).catch(() => { location.href = 'play.html'; opener?.focus?.(); }));
  } else if (e.target.closest('[data-bpp-dismiss]')) close(e.target.closest('.bpp-scrim') ? 'outside' : 'dismiss');
}

function onKey(e) {
  if (!el) return;
  if (e.key === 'Escape') { e.preventDefault(); close('escape'); return; }
  if (e.key !== 'Tab') return;
  const f = [...el.querySelectorAll('.bpp-card button')];
  const first = f[0], last = f[f.length - 1];
  if (!el.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
  else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

function track(name, data = {}) {
  const detail = { event: `blasi_play_${name}`, campaign: CAMPAIGN.id, ...data };
  window.dataLayer?.push?.(detail);
  window.dispatchEvent(new CustomEvent('blasi:play', { detail }));
}

/** Muestra el pop-up apenas se abre la página (pedido por Carolina): solo espera a que estén listos sus
 *  estilos y, como máximo 300 ms, la tipografía, para que no aparezca sin formato. No bloquea el render. */
export function schedulePopup() {
  if (!shouldShowPopup()) return;
  const fonts = document.fonts?.ready ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 300))]) : null;
  Promise.all([ensureStyles(), fonts]).then(() => requestAnimationFrame(show));
}

/** Carga play.css si hace falta y resuelve cuando ya se aplica (en la home viene precargado sin bloquear). */
function ensureStyles() {
  let l = document.querySelector('link[data-play-css]');
  if (!l) {
    l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = new URL('../../styles/play.css', import.meta.url).href; l.dataset.playCss = '';
    document.head.append(l);
  }
  const ready = () => l.sheet && l.media !== 'print';
  if (ready()) return Promise.resolve();
  return new Promise((res) => {
    const check = () => (ready() ? res() : setTimeout(check, 30));
    l.addEventListener('load', () => setTimeout(check, 0), { once: true });
    l.addEventListener('error', res, { once: true });
    setTimeout(check, 30);
    setTimeout(res, 2500); // nunca esperar indefinidamente
  });
}

// Textos de campaña en cualquier página (p. ej. la banda de la home): solo con recompensas activas.
const st = campaignState();
document.querySelectorAll('[data-play-when="campaign"]').forEach((n) => { n.hidden = !st.rewards; });

schedulePopup();
