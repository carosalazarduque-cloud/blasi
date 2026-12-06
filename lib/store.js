// BLASI — capa de datos de la tienda.
// Hoy lee el catálogo local de desarrollo. Cuando haya credenciales de Shopify Storefront API
// en lib/config.js, lee productos reales y crea el carrito/checkout en Shopify.
// ⚠️ La rama Shopify está escrita según la documentación pública de Storefront API pero NO se ha
// probado contra una tienda real (no hay credenciales). Probar antes de publicar.
import { CONFIG, isShopifyConfigured } from './config.js';
import { PRODUCTS, CATEGORIES, BRANDS, TONE_FAMILIES } from './catalog.js';
import { categoryFromText } from './brand-copy.js';

export { CATEGORIES, TONE_FAMILIES };

async function storefront(query, variables = {}) {
  const { domain, storefrontToken, apiVersion } = CONFIG.shopify;
  const res = await fetch(`https://${domain}/api/${apiVersion}/graphql.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Shopify-Storefront-Access-Token': storefrontToken },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`Storefront API ${res.status}`);
  const json = await res.json();
  if (json.errors) throw new Error(json.errors.map((e) => e.message).join('; '));
  return json.data;
}

const PRODUCTS_QUERY = `query Products($first: Int!) {
  products(first: $first) { nodes {
    id handle title vendor productType availableForSale
    images(first: 4) { nodes { url altText width height } }
    priceRange { minVariantPrice { amount currencyCode } }
    variants(first: 30) { nodes { id title availableForSale quantityAvailable price { amount } selectedOptions { name value } } }
    descriptionHtml
  } }
}`;

function mapShopifyProduct(n) {
  return {
    id: n.handle, shopifyId: n.id, name: n.title, brand: n.vendor,
    category: categoryFromText(n.productType), // V3: se asigna a la categoría BLASI por nombre o alias
    price: Math.round(Number(n.priceRange.minVariantPrice.amount)),
    stock: n.variants.nodes.reduce((s, v) => s + (v.quantityAvailable ?? (v.availableForSale ? 1 : 0)), 0),
    images: n.images.nodes,
    tones: n.variants.nodes.filter((v) => v.title !== 'Default Title').map((v) => ({ name: v.title, variantId: v.id, hex: null, family: null })),
    variantId: n.variants.nodes[0]?.id,
    descriptionHtml: n.descriptionHtml,
    placeholder: false, isNew: false,
  };
}

let cache = null;
export async function getProducts() {
  if (cache) return cache;
  if (isShopifyConfigured()) {
    const data = await storefront(PRODUCTS_QUERY, { first: 100 });
    cache = data.products.nodes.map(mapShopifyProduct);
  } else {
    cache = PRODUCTS;
  }
  return cache;
}

export async function getProduct(id) {
  return (await getProducts()).find((p) => p.id === id) || null;
}

export async function getBrands() {
  const list = await getProducts();
  return isShopifyConfigured() ? [...new Set(list.map((p) => p.brand))].sort() : BRANDS;
}

const CART_CREATE = `mutation CartCreate($lines: [CartLineInput!]) {
  cartCreate(input: { lines: $lines }) { cart { checkoutUrl } userErrors { message } }
}`;

/** Devuelve la URL de checkout de Shopify, o null si la tienda no está configurada. */
export async function createCheckout(lines) {
  if (!isShopifyConfigured()) return null;
  const data = await storefront(CART_CREATE, {
    lines: lines.map((l) => ({ merchandiseId: l.variantId, quantity: l.qty })),
  });
  const { cart, userErrors } = data.cartCreate;
  if (userErrors?.length) throw new Error(userErrors.map((e) => e.message).join('; '));
  return cart.checkoutUrl;
}
