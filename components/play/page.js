// BLASI PLAY — página permanente del juego (play.html) y textos que dependen de la campaña.
// · [data-play-when="campaign"] solo se muestra mientras la campaña da recompensas.
// · ?vista=obsesion muestra «TU PRÓXIMA OBSESIÓN.» con los productos elegibles (sin inventar productos).
import { observeReveals } from '../brand/layout.js';
import { campaignState } from '../../lib/play/campaign.js';
import { termsHTML } from './terms.js';

const state = campaignState();
applyCampaign(document, state);
const terms = document.querySelector('[data-play-terms]');
if (terms) terms.innerHTML = termsHTML(state);

const obsession = document.querySelector('[data-play-obsession]');
if (obsession && new URLSearchParams(location.search).get('vista') === 'obsesion') {
  obsession.hidden = false;
  const grid = obsession.querySelector('[data-play-grid]');
  const [{ productCard, skeletonCards }, { eligibleProducts, track }] = await Promise.all([
    import('../commerce/product-card.js'), import('../../lib/play/commerce.js'),
  ]);
  grid.innerHTML = skeletonCards(4);
  const list = await eligibleProducts();
  grid.innerHTML = list.length ? list.map(productCard).join('') : '<p class="muted">Todavía no hay productos elegibles.</p>';
  obsession.querySelector('[data-play-demo-note]').hidden = !(state.simulated && list.some((p) => p.placeholder));
  observeReveals(grid);
  track('obsession_view', { count: list.length });
  if (location.hash === '#obsesion') obsession.scrollIntoView({ block: 'start' });
}

/** Muestra u oculta los textos de campaña (descuentos) según el estado actual. */
export function applyCampaign(root, s) {
  root.querySelectorAll('[data-play-when="campaign"]').forEach((n) => { n.hidden = !s.rewards; });
}

// enlace directo: play.html#jugar abre el juego
if (location.hash === '#jugar') import('./game.js').then((m) => m.openGame({ origin: 'hash' }));
