// BLASI PLAY — "Refranes que nadie pidió." Interfaz del juego (diálogo a pantalla completa).
// Se carga solo cuando alguien abre el juego (import dinámico). Sin bucles de render permanentes:
// las animaciones son transiciones CSS de opacity/transform; los listeners se limpian al cerrar.
import { PLAY_COPY as T } from '../../lib/play/copy.js';
import { CAMPAIGN, campaignState } from '../../lib/play/campaign.js';
import { createRound, answer, hits, score, isDone, resultKey, ROUND } from '../../lib/play/session.js';
import { requestReward, track } from '../../lib/play/commerce.js';
import { escapeHTML } from '../../lib/format.js';
import { termsHTML } from './terms.js';
import { CONFIG } from '../../lib/config.js';

const html = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LAST = 'blasi-play-last-round';
const pad = (n) => String(n).padStart(2, '0');
const officialLine = (q) => `${q.prompt} ${q.answer}`;
const OBSESSION_URL = 'play.html?vista=obsesion#obsesion';

ensureStyles();

let el = null, round = null, state = null, lastFocus = null, cheerIdx = Math.floor(Math.random() * T.correct.length);
let answered = false, busyScreen = false;

function ensureStyles() {
  if (document.querySelector('link[data-play-css]')) return;
  const l = document.createElement('link');
  l.rel = 'stylesheet'; l.href = new URL('../../styles/play.css', import.meta.url).href; l.dataset.playCss = '';
  document.head.append(l);
}

function build() {
  el = document.createElement('div');
  el.className = 'bp';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'bp-title');
  el.hidden = true;
  el.innerHTML = `
    <div class="bp-sheet">
      <header class="bp-top wrap">
        <p class="bp-mark"><span>${T.section}</span><span class="bp-camp" data-bp-camp>${T.campaign}</span></p>
        <button class="bp-x" type="button" data-bp-close aria-label="${T.close}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
        </button>
      </header>
      <div class="bp-body wrap" data-bp-screen></div>
      <div class="bp-confetti" aria-hidden="true"></div>
    </div>`;
  document.body.append(el);
  el.querySelector('[data-bp-close]').addEventListener('click', closeGame);
}

/* ---------------- Abrir / cerrar ---------------- */
export function openGame({ origin = 'page', returnFocus = null } = {}) {
  if (!el) build();
  if (!el.hidden) return;
  state = campaignState();
  el.querySelector('[data-bp-camp]').hidden = state.phase !== 'live';
  lastFocus = returnFocus || document.activeElement;
  el.hidden = false;
  html.classList.add('play-lock');
  document.body.classList.add('lock');
  renderIntro(false);
  document.addEventListener('keydown', onKey);
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-open')));
  track('open', { origin });
}

export function closeGame() {
  if (!el || el.hidden) return;
  document.removeEventListener('keydown', onKey);
  el.classList.remove('is-open');
  const done = () => {
    el.hidden = true;
    el.querySelector('[data-bp-screen]').innerHTML = '';
    el.querySelector('.bp-confetti').innerHTML = '';
    html.classList.remove('play-lock');
    // solo quita el bloqueo si no hay otro panel abierto debajo (menú, búsqueda, carrito)
    if (!document.querySelector('.mobile-menu.open, .cart-drawer.open') && document.querySelector('.search-overlay')?.hidden !== false) document.body.classList.remove('lock');
    lastFocus?.focus?.({ preventScroll: true });
  };
  if (reduced) done(); else setTimeout(done, 420);
  track('close', { step: round ? round.answers.length : 0 });
}

function onKey(e) {
  if (e.key === 'Escape') { e.preventDefault(); closeGame(); return; }
  if (e.key === 'Tab') return trap(e);
  // atajos: 1-3 o A-C para responder
  const opts = el.querySelectorAll('[data-opt]');
  if (!opts.length || answered || e.metaKey || e.ctrlKey || e.altKey) return;
  const i = { 1: 0, 2: 1, 3: 2, a: 0, b: 1, c: 2 }[e.key.toLowerCase()];
  if (i !== undefined && opts[i] && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) { e.preventDefault(); choose(opts[i]); }
}

function trap(e) {
  const f = [...el.querySelectorAll('a[href],button:not([disabled])')].filter((n) => n.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (!el.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
  else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

/* ---------------- Pantallas ---------------- */
/** Cambia de pantalla con una salida/entrada corta (solo opacity/transform). */
function swap(markup, focusSel) {
  const host = el.querySelector('[data-bp-screen]');
  const put = () => {
    host.innerHTML = markup;
    host.classList.remove('is-leaving');
    host.classList.add('is-entering');
    void host.offsetWidth;
    host.classList.remove('is-entering');
    const f = host.querySelector(focusSel);
    f?.focus({ preventScroll: true });
    host.scrollTop = 0; el.querySelector('.bp-sheet').scrollTop = 0;
    busyScreen = false;
  };
  if (!host.innerHTML || reduced) { put(); return host; }
  busyScreen = true;
  host.classList.add('is-leaving');
  setTimeout(put, 220);
  return host;
}

function renderIntro(animated = true) {
  round = null;
  const markup = `
    <section class="bp-intro">
      <div class="bp-intro-main">
        <h2 id="bp-title" class="bp-title" tabindex="-1">
          <span class="bp-line"><span style="--d:1">REFRANES</span></span>
          <span class="bp-line"><span style="--d:2">QUE NADIE</span></span>
          <span class="bp-line"><span class="bp-accent" style="--d:3">PIDIÓ.</span></span>
        </h2>
        <p class="bp-sub bp-in" style="--d:4">${T.subtitle}</p>
      </div>
      <div class="bp-intro-side bp-in" style="--d:5">
        ${state.rewards ? `<p class="bp-support">${T.support}</p>` : ''}
        <p class="bp-note">${T.official}</p>
        ${termsHTML(state)}
        <button class="bp-btn" type="button" data-bp-start>${T.start} <span aria-hidden="true">↗</span></button>
        ${state.phase === 'live' ? `<p class="bp-slogan">${T.campaignSlogan}</p>` : ''}
      </div>
    </section>`;
  const host = animated ? swap(markup, '#bp-title') : (el.querySelector('[data-bp-screen]').innerHTML = markup, el.querySelector('[data-bp-screen]'));
  if (!animated) el.querySelector('#bp-title').focus({ preventScroll: true });
  wireStart(host);
}

function wireStart(host) {
  // la pantalla puede montarse tras la animación de salida: escuchar en el contenedor
  host.onclick = (e) => {
    if (e.target.closest('[data-bp-start]') || e.target.closest('[data-bp-replay]')) startRound();
    else if (e.target.closest('[data-opt]')) choose(e.target.closest('[data-opt]'));
    else if (e.target.closest('[data-bp-next]')) next();
    else if (e.target.closest('[data-bp-copy]')) copyCode(e.target.closest('[data-bp-copy]'));
    else if (e.target.closest('[data-bp-obsession]')) track('catalog_click', {});
  };
}

function startRound() {
  if (busyScreen) return;
  let previous = [];
  try { previous = JSON.parse(sessionStorage.getItem(LAST)) || []; } catch { /* sin storage */ }
  round = createRound({ previous });
  try { sessionStorage.setItem(LAST, JSON.stringify(round.questions.map((q) => q.id))); } catch { /* sin storage */ }
  el.querySelector('.bp-confetti').innerHTML = '';
  track('start', {});
  renderQuestion();
}

function renderQuestion() {
  answered = false;
  const n = round.answers.length;
  const q = round.questions[n];
  const pts = score(round);
  swap(`
    <section class="bp-q" aria-labelledby="bp-title">
      <div class="bp-meter">
        <p class="bp-progress"><span class="sr-only">Refrán </span><b>${pad(n + 1)}</b><span aria-hidden="true"> / </span><span class="sr-only"> de </span>${pad(ROUND)}</p>
        <div class="bp-bar" aria-hidden="true"><i style="--p:${n / ROUND}"></i><i class="bp-bar-next" style="--p:${(n + 1) / ROUND}"></i></div>
        <p class="bp-score" data-bp-score><b>${pts}</b> pts</p>
      </div>
      <h2 id="bp-title" class="bp-prompt" tabindex="-1">${escapeHTML(q.prompt)}</h2>
      <ol class="bp-opts" role="list">
        ${q.options.map((o, i) => `<li style="--d:${i}"><button class="bp-opt" type="button" data-opt="${o.key}"><span class="bp-letter" aria-hidden="true">${'ABC'[i]}</span><span class="bp-opt-t">${escapeHTML(o.text)}</span></button></li>`).join('')}
      </ol>
      <div class="bp-feedback" aria-live="polite" data-bp-feedback></div>
    </section>`, '#bp-title');
}

function choose(btn) {
  if (answered || busyScreen || !round) return;
  const rec = answer(round, btn.dataset.opt);
  if (!rec) return;
  answered = true;
  const q = round.questions[round.answers.length - 1];
  const list = el.querySelectorAll('[data-opt]');
  list.forEach((b) => {
    b.disabled = true;
    const o = q.options.find((x) => x.key === b.dataset.opt);
    if (o.correct) { b.classList.add('is-correct'); b.setAttribute('aria-label', `${o.text} (respuesta oficial)`); }
    else if (b === btn) b.classList.add('is-wrong');
    else b.classList.add('is-muted');
  });
  btn.classList.add('is-picked');

  const scoreEl = el.querySelector('[data-bp-score]');
  if (rec.correct) {
    scoreEl.innerHTML = `<b>${score(round)}</b> pts`;
    scoreEl.classList.remove('bump'); void scoreEl.offsetWidth; scoreEl.classList.add('bump');
  }
  const cheer = T.correct[cheerIdx++ % T.correct.length];
  const last = isDone(round);
  el.querySelector('[data-bp-feedback]').innerHTML = `
    <p class="bp-verdict ${rec.correct ? 'is-yes' : 'is-no'}">${rec.correct ? cheer : T.wrong}</p>
    <p class="bp-official"><span class="bp-k">${T.officialLabel}</span>${escapeHTML(officialLine(q))}</p>
    <button class="bp-btn bp-btn--next" type="button" data-bp-next>${last ? T.seeResult : T.next} <span aria-hidden="true">→</span></button>`;
  // en pantallas bajas, que la respuesta y el botón queden a la vista
  el.querySelector('[data-bp-next]').focus({ preventScroll: true });
  el.querySelector('[data-bp-feedback]').scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
}

function next() {
  if (!round || busyScreen) return;
  if (isDone(round)) renderResult(); else renderQuestion();
}

async function renderResult() {
  const n = hits(round);
  const pts = score(round);
  track('finish', { hits: n, score: pts });
  busyScreen = true;
  const reward = await requestReward(round, n);
  busyScreen = false;
  if (reward.kind === 'coupon') track('coupon_issued', { percent: reward.percent, demo: Boolean(reward.demo), repeated: Boolean(reward.repeated) });

  swap(`
    <section class="bp-result" aria-labelledby="bp-title">
      <div class="bp-result-main">
        <p class="bp-k">${n} de ${ROUND} aciertos</p>
        <p class="bp-points" aria-hidden="true"><b>${pts}</b><span>pts</span></p>
        <h2 id="bp-title" class="bp-result-title" tabindex="-1"><span class="sr-only">${pts} puntos. </span>${T[resultKey(n)]}</h2>
        <p class="bp-hint">${hintHTML()}</p>
      </div>
      <div class="bp-result-side">
        ${rewardHTML(reward)}
        <button class="bp-btn ${reward.kind === 'coupon' ? 'bp-btn--ghost' : ''}" type="button" data-bp-replay>${T.replay} <span aria-hidden="true">↻</span></button>
        <p class="bp-tags">${T.hashtags}</p>
      </div>
    </section>`, '#bp-title');
  if (reward.kind === 'coupon' || n === ROUND) setTimeout(confetti, reduced ? 0 : 260);
}

function hintHTML() {
  const ig = CONFIG.contact.instagram;
  return ig ? T.hint.replace(T.instagram, `<a href="${ig}" target="_blank" rel="noopener">${T.instagram}<span class="sr-only"> (abre en otra pestaña)</span></a>`) : T.hint;
}

const NONE_MSG = {
  budget: 'Las recompensas de esta campaña se agotaron.',
  limit: 'Ya recibiste tu recompensa de esta campaña.',
  backend: 'Las recompensas no están disponibles en este momento.',
  network: 'No pudimos consultar las recompensas. Inténtalo de nuevo más tarde.',
  identity: 'Las recompensas no están disponibles en este momento.',
  unknown: 'Las recompensas no están disponibles en este momento.',
};

function rewardHTML(r) {
  if (r.kind !== 'coupon') {
    const msg = NONE_MSG[r.reason];
    return msg ? `<p class="bp-note">${msg}</p>` : '';
  }
  const until = new Date(r.expiresAt).toLocaleString(CONFIG.locale, { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', timeZone: CAMPAIGN.timeZone });
  return `<div class="bp-reward">
    <p class="bp-k">${T.rewardTitle}</p>
    <p class="bp-pct"><b>${r.percent}</b><span>%</span></p>
    <p class="bp-reward-line">${T.rewardLine}</p>
    <div class="bp-code">
      <code data-code>${escapeHTML(r.code)}</code>
      <button class="bp-copy" type="button" data-bp-copy>Copiar código</button>
    </div>
    <p class="bp-fine">${r.repeated ? 'Ya tienes tu recompensa de esta campaña: un cupón por persona. ' : ''}Una unidad de un producto elegible. No acumulable. Válido hasta el ${escapeHTML(until)} (hora de Colombia).</p>
    ${r.demo ? '<p class="bp-demo">Código simulado de demostración: no tiene valor comercial.</p>' : ''}
    <a class="bp-btn" href="${OBSESSION_URL}" data-bp-obsession>${T.rewardCta}</a>
  </div>`;
}

async function copyCode(btn) {
  const code = el.querySelector('[data-code]')?.textContent || '';
  try { await navigator.clipboard.writeText(code); btn.textContent = 'Copiado'; }
  catch { btn.textContent = 'Selecciona y copia'; const r = document.createRange(); r.selectNodeContents(el.querySelector('[data-code]')); getSelection().removeAllRanges(); getSelection().addRange(r); }
  setTimeout(() => { btn.textContent = 'Copiar código'; }, 1800);
}

/** Confeti ligero: 26 piezas CSS, se borran solas. Nada si el usuario pidió menos movimiento. */
function confetti() {
  if (reduced || !el || el.hidden) return;
  const box = el.querySelector('.bp-confetti');
  const colors = ['var(--brand)', 'var(--butter)', 'var(--bp-rosa)', 'var(--ivory)'];
  box.innerHTML = Array.from({ length: 26 }, (_, i) => {
    const x = (Math.random() * 2 - 1) * 46, y = -(30 + Math.random() * 45), r = Math.round(Math.random() * 720 - 360);
    return `<i style="--x:${x.toFixed(1)}vw;--y:${y.toFixed(1)}vh;--r:${r}deg;--c:${colors[i % 4]};--t:${(0.9 + Math.random() * 0.6).toFixed(2)}s;--w:${6 + (i % 3) * 3}px"></i>`;
  }).join('');
  setTimeout(() => { box.innerHTML = ''; }, 1700);
}
