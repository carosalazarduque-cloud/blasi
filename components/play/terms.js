// BLASI PLAY — condiciones de la recompensa (se informan ANTES de jugar). Compartido por el juego y la página.
import { CAMPAIGN } from '../../lib/play/campaign.js';

export function termsHTML(state) {
  if (!state.rewards) return '';
  const t = CAMPAIGN.tiers;
  return `<div class="bp-terms">
    <p class="bp-k">Recompensa</p>
    <ul role="list">
      <li><span><b>3</b> aciertos</span><span>${t[3]} %</span></li>
      <li><span><b>4</b> aciertos</span><span>${t[4]} %</span></li>
      <li><span><b>5</b> aciertos</span><span>${t[5]} %</span></li>
    </ul>
    <p class="bp-fine">Un cupón por persona durante la campaña, para una unidad de un producto elegible. No acumulable. Válido ${CAMPAIGN.couponHours} horas o hasta el fin de la campaña, lo que ocurra primero.</p>
    ${state.simulated ? '<p class="bp-demo">Modo demostración: los códigos son simulados y no tienen valor comercial.</p>' : ''}
  </div>`;
}
