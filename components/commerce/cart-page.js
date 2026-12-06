// BLASI — página del carrito ("Mis decisiones financieras"): cantidades, quitar, subtotal y paso a checkout.
// El checkout real solo existe cuando Shopify esté configurado (createCheckout devuelve null si no).
import { cart } from './cart.js';
import { getProducts, createCheckout } from '../../lib/store.js';
import { formatPrice, escapeHTML } from '../../lib/format.js';
import { artSVG } from './product-card.js';
import { toast } from '../brand/layout.js';
import { COPY } from '../../lib/brand-copy.js';

const linesEl = document.querySelector('[data-cart-lines]');
const sumEl = document.querySelector('[data-cart-summary]');

async function render() {
  const items = cart.items();
  if (!items.length) {
    linesEl.innerHTML = `<div class="cart-empty"><p class="display">${COPY.cartEmpty.quip}</p><p class="muted">${COPY.cartEmpty.info}</p><a class="btn" href="shop.html">${COPY.cartEmpty.cta} <span class="arrow" aria-hidden="true">→</span></a></div>`;
    sumEl.hidden = true;
    return;
  }
  sumEl.hidden = false;
  const products = await getProducts();
  let subtotal = 0;
  linesEl.innerHTML = `<ul class="cart-lines" role="list">${items.map((l) => {
    const p = products.find((x) => x.id === l.id);
    if (!p) return '';
    const max = Math.max(1, p.stock ?? 99);
    const total = (p.price || 0) * l.qty; subtotal += total;
    return `<li class="cart-line">
      <a class="thumb" href="producto.html?id=${p.id}">${p.images?.length ? `<img src="${p.images[0].url}" alt="">` : artSVG(p.art, { label: false })}</a>
      <div>
        <p class="label muted">${escapeHTML(p.brand)}${p.placeholder ? ' · <span class="ph-badge">Placeholder</span>' : ''}</p>
        <h3>${escapeHTML(p.name)}</h3>
        ${l.tone ? `<p class="muted small">Tono: ${escapeHTML(l.tone)}</p>` : ''}
        <div class="qty" role="group" aria-label="Cantidad de ${escapeHTML(p.name)}">
          <button type="button" data-dec="${l.key}" aria-label="Quitar una unidad">−</button>
          <input type="number" min="1" max="${max}" value="${l.qty}" data-qty="${l.key}" data-max="${max}" aria-label="Cantidad">
          <button type="button" data-inc="${l.key}" aria-label="Agregar una unidad" ${l.qty >= max ? 'disabled' : ''}>+</button>
        </div>
        <button class="text-btn" type="button" data-remove="${l.key}">Quitar</button>
      </div>
      <p class="line-total"><b>${formatPrice(total)}</b></p>
    </li>`;
  }).join('')}</ul>`;
  sumEl.innerHTML = `
    <p class="label">Resumen</p>
    <div class="sum-row"><span>Subtotal</span><b>${formatPrice(subtotal)}</b></div>
    <div class="sum-row"><span>Envío</span><span class="muted">Por confirmar</span></div>
    <div class="sum-row total"><span>Total estimado</span><b>${formatPrice(subtotal)}</b></div>
    <button class="btn btn--block" type="button" data-checkout>Finalizar compra <span class="arrow" aria-hidden="true">→</span></button>
    <p class="muted small">Los costos de envío e impuestos se confirman en el pago.</p>`;
}

document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-inc],[data-dec],[data-remove],[data-checkout]');
  if (!t) return;
  const line = cart.items().find((l) => l.key === (t.dataset.inc || t.dataset.dec || t.dataset.remove));
  if (t.dataset.remove) cart.remove(t.dataset.remove);
  else if (t.dataset.inc && line) cart.setQty(line.key, line.qty + 1, Number(document.querySelector(`[data-qty="${line.key}"]`)?.dataset.max) || 99);
  else if (t.dataset.dec && line) { if (line.qty <= 1) cart.remove(line.key); else cart.setQty(line.key, line.qty - 1); }
  else if (t.dataset.checkout) {
    t.disabled = true;
    try {
      const url = await createCheckout(cart.items());
      if (url) location.href = url;
      else toast(COPY.checkoutPending);
    } catch { toast(COPY.paymentError); }
    t.disabled = false;
  }
});
document.addEventListener('change', (e) => {
  const i = e.target.closest('[data-qty]'); if (!i) return;
  cart.setQty(i.dataset.qty, Math.max(1, parseInt(i.value, 10) || 1), Number(i.dataset.max) || 99);
});
addEventListener('cart:change', render);
render();
