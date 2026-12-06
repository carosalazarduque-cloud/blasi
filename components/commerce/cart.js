// BLASI — estado del carrito (localStorage). Emite 'cart:change' en window.
const KEY = 'blasi.cart.v1';

const read = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
};
const write = (items) => {
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* modo privado: carrito solo en memoria */ }
  memory = items;
  window.dispatchEvent(new CustomEvent('cart:change', { detail: { items } }));
};
let memory = read();

export const lineKey = (id, tone) => `${id}::${tone || ''}`;

export const cart = {
  items: () => memory.slice(),
  count: () => memory.reduce((s, l) => s + l.qty, 0),

  /** product: objeto de catálogo; tone: nombre del tono o null */
  add(product, tone = null, qty = 1) {
    const items = read();
    const key = lineKey(product.id, tone);
    const line = items.find((l) => l.key === key);
    const max = Math.max(0, product.stock ?? 99);
    if (max === 0) return { ok: false, reason: 'agotado' };
    if (line) {
      if (line.qty + qty > max) { line.qty = max; write(items); return { ok: false, reason: 'stock', max }; }
      line.qty += qty;
    } else {
      const t = product.tones?.find((x) => x.name === tone);
      items.push({ key, id: product.id, tone, qty: Math.min(qty, max), variantId: t?.variantId || product.variantId || null });
    }
    write(items);
    return { ok: true };
  },
  setQty(key, qty, max = 99) {
    const items = read();
    const line = items.find((l) => l.key === key);
    if (!line) return;
    line.qty = Math.max(1, Math.min(qty, max));
    write(items);
  },
  remove(key) { write(read().filter((l) => l.key !== key)); },
  clear() { write([]); },
};

window.addEventListener('storage', (e) => { if (e.key === KEY) { memory = read(); window.dispatchEvent(new CustomEvent('cart:change', { detail: { items: memory } })); } });
