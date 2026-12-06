// BLASI — Shop: filtros (categoría, marca, tono, precio, disponibilidad), búsqueda y orden.
// El estado vive en la URL para que se pueda compartir y usar el botón atrás.
import { observeReveals } from '../brand/layout.js';
import { getProducts, getBrands, CATEGORIES, TONE_FAMILIES } from '../../lib/store.js';
import { productCard, skeletonCards } from './product-card.js';
import { formatPrice, escapeHTML } from '../../lib/format.js';
import { COPY, NAV, LEGACY_CATEGORY } from '../../lib/brand-copy.js';

const $ = (s) => document.querySelector(s);
const form = $('[data-filters]');
const grid = $('[data-grid]');
const price = $('[data-price]');
const priceOut = $('[data-price-out]');
const sortSel = $('[data-sort]');

grid.innerHTML = skeletonCards(8);

const [products, brands] = await Promise.all([getProducts(), getBrands()]).catch(() => [[], []]);
const maxPrice = Math.ceil(Math.max(0, ...products.map((p) => p.price || 0)) / 1000) * 1000;
price.max = maxPrice;

const countBy = (fn) => products.reduce((m, p) => { [].concat(fn(p)).forEach((k) => { m[k] = (m[k] || 0) + 1; }); return m; }, {});
const catCount = countBy((p) => p.category);
const brandCount = countBy((p) => p.brand);
const famOf = (p) => [...new Set((p.tones || []).map((t) => t.family).filter(Boolean))];

// Solo categorías con productos: nombre BLASI + categoría real como subtítulo.
form.querySelector('[data-group="cat"]').insertAdjacentHTML('beforeend', CATEGORIES.filter((c) => catCount[c.id]).map((c) =>
  `<label class="f-check"><input type="checkbox" name="cat" value="${c.id}"> <span class="f-cat"><b>${escapeHTML(c.title)}</b><small>${escapeHTML(c.name)}</small></span><span class="count">${catCount[c.id]}</span></label>`).join(''));
form.querySelector('[data-group="brand"]').insertAdjacentHTML('beforeend', brands.map((b) =>
  `<label class="f-check"><input type="checkbox" name="brand" value="${escapeHTML(b)}"> ${escapeHTML(b)}<span class="count">${brandCount[b] || 0}</span></label>`).join(''));
form.querySelector('[data-group="tone"]').innerHTML = TONE_FAMILIES.map((t) =>
  `<label class="tone-opt"><input type="checkbox" name="tone" value="${t.id}"><span style="--c:${t.hex}">${t.name}</span></label>`).join('');

/* ---- URL ⇄ formulario ---- */
function readURL() {
  const u = new URLSearchParams(location.search);
  form.q.value = u.get('q') || '';
  const multi = (n) => (u.get(n) || '').split(',').filter(Boolean).map((v) => (n === 'cat' && LEGACY_CATEGORY[v]) || v);
  form.querySelectorAll('input[type=checkbox]').forEach((i) => {
    i.checked = i.name === 'stock' ? u.get('stock') === '1' : multi(i.name).includes(i.value);
  });
  price.value = u.get('max') || maxPrice;
  sortSel.value = u.get('sort') || 'featured';
}
function state() {
  const vals = (n) => [...form.querySelectorAll(`input[name="${n}"]:checked`)].map((i) => i.value);
  return { q: form.q.value.trim(), cat: vals('cat'), brand: vals('brand'), tone: vals('tone'),
    max: Number(price.value), stock: form.stock.checked, sort: sortSel.value };
}
function writeURL(s) {
  const u = new URLSearchParams();
  if (s.q) u.set('q', s.q);
  ['cat', 'brand', 'tone'].forEach((k) => s[k].length && u.set(k, s[k].join(',')));
  if (s.max < maxPrice) u.set('max', s.max);
  if (s.stock) u.set('stock', '1');
  if (s.sort !== 'featured') u.set('sort', s.sort);
  const qs = u.toString();
  history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
}

/* ---- Filtrado ---- */
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// La búsqueda entiende el nombre BLASI, la categoría real y los términos de siempre (rímel, gloss, blush…).
const catText = Object.fromEntries(CATEGORIES.map((c) => [c.id, norm(`${c.id} ${c.title} ${c.name} ${(c.aliases || []).join(' ')}`)]));
const haystack = (p) => `${norm(`${p.name} ${p.brand}`)} ${catText[p.category] || norm(p.category || '')}`;
function apply(s) {
  let list = products.filter((p) =>
    (!s.q || norm(s.q).split(/\s+/).every((w) => haystack(p).includes(w))) &&
    (!s.cat.length || s.cat.includes(p.category)) &&
    (!s.brand.length || s.brand.includes(p.brand)) &&
    (!s.tone.length || famOf(p).some((f) => s.tone.includes(f))) &&
    ((p.price || 0) <= s.max) &&
    (!s.stock || p.stock > 0));
  const by = {
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    new: (a, b) => Number(b.isNew) - Number(a.isNew),
    featured: (a, b) => Number(b.stock > 0) - Number(a.stock > 0),
  };
  return list.sort(by[s.sort] || by.featured);
}

function render() {
  const s = state();
  writeURL(s);
  priceOut.textContent = formatPrice(s.max);
  const list = apply(s);

  // Título contextual
  const cat = s.cat.length === 1 ? CATEGORIES.find((c) => c.id === s.cat[0]) : null;
  $('[data-title]').innerHTML = s.q ? `Resultados para <em>“${escapeHTML(s.q)}”</em>` : cat ? `${escapeHTML(cat.title)} <small class="cat-k">${escapeHTML(cat.name)}</small> <em class="cat-tag">${escapeHTML(cat.blurb)}</em>` : `${NAV.shop.title}. <em>Todo lo que te mereces.</em>`;
  const shopName = `${NAV.shop.title} · ${NAV.shop.label}`;
  $('[data-crumb]').textContent = cat ? `${shopName} / ${cat.name}` : shopName;
  document.title = `${cat ? `${cat.title} · ${cat.name}` : shopName} — BLASI`;
  $('[data-count]').textContent = `${list.length} ${list.length === 1 ? 'producto' : 'productos'}`;

  // Chips de filtros activos
  const chips = [];
  if (s.q) chips.push(['q', s.q, `“${s.q}”`]);
  s.cat.forEach((v) => chips.push(['cat', v, (({ title, name } = {}) => (title ? `${title} · ${name}` : v))(CATEGORIES.find((c) => c.id === v))]));
  s.brand.forEach((v) => chips.push(['brand', v, v]));
  s.tone.forEach((v) => chips.push(['tone', v, TONE_FAMILIES.find((t) => t.id === v)?.name || v]));
  if (s.stock) chips.push(['stock', '1', 'Disponibles']);
  if (s.max < maxPrice) chips.push(['max', '', `Hasta ${formatPrice(s.max)}`]);
  $('[data-active]').innerHTML = chips.map(([k, v, l]) => `<button type="button" data-chip="${k}" data-v="${escapeHTML(v)}" aria-label="Quitar filtro ${escapeHTML(l)}">${escapeHTML(l)} ✕</button>`).join('');

  grid.setAttribute('aria-busy', 'false');
  grid.innerHTML = list.length ? list.map(productCard).join('') : `<div class="empty-state" style="grid-column:1/-1">
      <p class="display">${COPY.noResults.quip}</p>
      <p class="muted">${COPY.noResults.info}</p>
      <button type="button" class="btn" data-clear>Limpiar filtros</button></div>`;
  observeReveals(grid);
}

/* ---- Eventos ---- */
let deb;
form.addEventListener('input', (e) => { clearTimeout(deb); deb = setTimeout(render, e.target.name === 'q' ? 220 : 0); });
sortSel.addEventListener('change', render);
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-clear]')) { form.reset(); price.value = maxPrice; sortSel.value = 'featured'; render(); }
  const chip = e.target.closest('[data-chip]');
  if (chip) {
    const k = chip.dataset.chip, v = chip.dataset.v;
    if (k === 'q') form.q.value = '';
    else if (k === 'max') price.value = maxPrice;
    else if (k === 'stock') form.stock.checked = false;
    else form.querySelector(`input[name="${k}"][value="${CSS.escape(v)}"]`).checked = false;
    render();
  }
});
$('[data-open-filters]').addEventListener('click', () => { form.classList.add('open'); form.querySelector('input').focus(); });
form.querySelectorAll('[data-close-filters]').forEach((b) => b.addEventListener('click', () => form.classList.remove('open')));
form.addEventListener('keydown', (e) => { if (e.key === 'Escape') form.classList.remove('open'); });

readURL();
render();
