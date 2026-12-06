// BLASI — Página de producto.
import { toast, openCart, observeReveals } from '../brand/layout.js';
import { getProduct, getProducts, CATEGORIES } from '../../lib/store.js';
import { cart } from './cart.js';
import { artSVG, productCard } from './product-card.js';
import { formatPrice, escapeHTML, qs } from '../../lib/format.js';
import { COPY, NAV } from '../../lib/brand-copy.js';

const root = document.querySelector('[data-pdp]');
const id = qs('id');
const p = id ? await getProduct(id).catch(() => null) : null;

if (!p) {
  root.innerHTML = `<section class="page-hero empty-state" style="margin-block:var(--s-8)">
    <p class="display">${COPY.notFound.quip}</p>
    <p class="muted">Producto no encontrado.</p>
    <a class="btn" href="shop.html">Volver a la tienda <span class="arrow">→</span></a></section>`;
  root.setAttribute('aria-busy', 'false');
  document.title = 'Producto no encontrado — BLASI';
} else {
  const cat = CATEGORIES.find((c) => c.id === p.category);
  document.title = `${p.name} — BLASI`;
  const stockClass = p.stock === 0 ? 'out' : p.stock <= 5 ? 'low' : '';
  const stockText = p.stock === 0 ? `${COPY.soldOut.quip} ${COPY.soldOut.info}.` : p.stock <= 5 ? `Disponible · quedan ${p.stock}` : 'Disponible';
  const tones = p.tones || [];
  const media = p.images?.length
    ? `<img src="${p.images[0].url}" alt="${escapeHTML(p.images[0].altText || p.name)}" width="1000" height="1250">`
    : artSVG(p.art);

  root.innerHTML = `
  <nav class="label muted" aria-label="Ruta" style="padding-top:var(--s-6)"><a href="shop.html">${NAV.shop.title} · ${NAV.shop.label}</a> / <a href="shop.html?cat=${p.category}">${cat ? `${escapeHTML(cat.title)} · ${escapeHTML(cat.name)}` : escapeHTML(p.category)}</a></nav>
  <div class="pdp">
    <div class="pdp-gallery">
      <div class="pdp-main">${media}${p.placeholder ? '<span class="p-flags"><span class="ph-badge">Placeholder · foto real pendiente</span></span>' : ''}</div>
    </div>
    <div class="pdp-info">
      <div class="stack">
        <p class="label muted">${escapeHTML(p.brand)}</p>
        <h1>${escapeHTML(p.name)}</h1>
        <p class="pdp-price">${formatPrice(p.price)}</p>
        <p class="stock-note ${stockClass}">${stockText}</p>
      </div>
      ${tones.length ? `<fieldset class="tone-picker" data-tones><legend>Tono: <b data-tone-name>${escapeHTML(tones[0].name)}</b></legend>
        ${tones.map((t, i) => `<label class="tone-swatch${t.hex ? '' : ' text'}"><input type="radio" name="tone" value="${escapeHTML(t.name)}" ${i === 0 ? 'checked' : ''} aria-label="${escapeHTML(t.name)}"><span style="--c:${t.hex || 'transparent'}">${t.hex ? '' : escapeHTML(t.name)}</span></label>`).join('')}
      </fieldset>` : ''}
      <div class="buy-row">
        <div class="qty" role="group" aria-label="Cantidad">
          <button type="button" data-q="-1" aria-label="Menos">−</button>
          <input type="number" min="1" max="${Math.max(1, p.stock)}" value="1" aria-label="Cantidad" data-qty>
          <button type="button" data-q="1" aria-label="Más">+</button>
        </div>
        <button class="btn" type="button" data-add ${p.stock === 0 ? 'disabled' : ''}>${p.stock === 0 ? COPY.soldOut.info : 'Agregar al carrito <span class="arrow">→</span>'}</button>
      </div>
      <div class="perks"><div>Envíos<br><b>por confirmar</b></div><div>Pagos<br><b>por confirmar</b></div><div>Devoluciones<br><b>por confirmar</b></div></div>
      <div class="accordion">
        <details open><summary>Descripción</summary><div class="acc-body">${p.descriptionHtml || '<div class="pending-note"><strong>Pendiente</strong>Descripción del producto por proveer desde la ficha oficial de la marca.</div>'}</div></details>
        <details><summary>Cómo usarlo</summary><div class="acc-body"><div class="pending-note"><strong>Pendiente</strong>Modo de uso verificado del fabricante.</div></div></details>
        <details><summary>Ingredientes</summary><div class="acc-body">${p.ingredients ? escapeHTML(p.ingredients) : '<div class="pending-note"><strong>Pendiente</strong>Lista INCI oficial del fabricante. No publicamos ingredientes ni beneficios sin verificar.</div>'}</div></details>
      </div>
    </div>
  </div>`;
  root.setAttribute('aria-busy', 'false');

  const qty = root.querySelector('[data-qty]');
  const max = Math.max(1, p.stock);
  root.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => {
    qty.value = Math.min(max, Math.max(1, Number(qty.value) + Number(b.dataset.q)));
  }));
  qty.addEventListener('change', () => { qty.value = Math.min(max, Math.max(1, Number(qty.value) || 1)); });
  root.querySelector('[data-tones]')?.addEventListener('change', (e) => { root.querySelector('[data-tone-name]').textContent = e.target.value; });
  root.querySelector('[data-add]').addEventListener('click', () => {
    const tone = root.querySelector('input[name="tone"]:checked')?.value || null;
    const res = cart.add(p, tone, Number(qty.value));
    if (res.ok) { toast(COPY.added); openCart(); }
    else toast(res.reason === 'agotado' ? COPY.soldOut : COPY.stockLimit(res.max));
  });

  // Recomendados: misma categoría, si no, otros
  const all = await getProducts();
  const rel = all.filter((x) => x.id !== p.id && x.category === p.category).concat(all.filter((x) => x.id !== p.id && x.category !== p.category)).slice(0, 4);
  const relSec = document.querySelector('[data-related]');
  relSec.querySelector('[data-related-grid]').innerHTML = rel.map(productCard).join('');
  relSec.hidden = false;
  observeReveals(relSec);
  // Datos estructurados: solo para productos reales (no se emiten para placeholders).
  if (!p.placeholder) {
    const ld = document.createElement('script');
    ld.type = 'application/ld+json';
    ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: p.name, brand: { '@type': 'Brand', name: p.brand },
      image: p.images?.map((i) => i.url), offers: { '@type': 'Offer', priceCurrency: 'COP', price: p.price, availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' } });
    document.head.appendChild(ld);
  }
}
