// BLASI — configuración pública del sitio.
// NUNCA poner aquí claves privadas ni tokens de Admin API. Solo valores públicos.
export const CONFIG = {
  brand: 'BLASI',
  slogan: 'Seriously beautiful. Never boring.',
  sloganEs: 'Belleza en serio. Aburrida jamás.',
  currency: 'COP',
  locale: 'es-CO',

  // Modo desarrollo: muestra banner y etiquetas de placeholder. Debe ser false solo
  // cuando el catálogo real esté conectado y verificado.
  devMode: true,

  // Shopify Storefront API (⏳ pendiente de confirmar plataforma).
  // El token de Storefront es público por diseño, pero confírmalo con Shopify antes de usarlo.
  shopify: {
    domain: '',            // ej. 'tu-tienda.myshopify.com'
    storefrontToken: '',   // token público de Storefront API
    apiVersion: '2025-01',
  },

  // BLASI PLAY: URL pública del backend de recompensas (Fase B). Vacío = sin descuentos reales.
  // La campaña se configura en lib/play/campaign.js.
  play: {
    rewardsEndpoint: '',
  },

  // ⏳ Datos comerciales pendientes de confirmar. Mientras sean null, la UI muestra "Por confirmar".
  contact: {
    whatsapp: null,        // ej. '573001234567' (solo dígitos)
    email: null,
    // ✅ Confirmadas por Carolina (dic 2026). URLs limpias, sin parámetros de rastreo.
    social: '@ohblasi',
    instagram: 'https://www.instagram.com/ohblasi/',
    tiktok: 'https://www.tiktok.com/@ohblasi',
  },
};

export const isShopifyConfigured = () => Boolean(CONFIG.shopify.domain && CONFIG.shopify.storefrontToken);
