// BLASI — diccionario de lenguaje "Irreverent Luxury" (V3).
// Visualmente una marca de lujo; verbalmente, tu mejor amiga.
// Todos los textos de personalidad viven aquí: no repartir strings por la aplicación.
// Fuente: BLASI_V3_Irreverent_Luxury.md (§3 categorías, §4 navegación, §5 microcopy, §6 composición).
//
// Reglas: el humor acompaña, nunca reemplaza la instrucción. Cada nombre creativo va con su etiqueta
// funcional visible. Los botones críticos (Agregar al carrito, Pagar, Confirmar, Cancelar) son claros.
// Los nombres son editoriales: "Anti-lloradas" NO es una certificación waterproof, etc.

/* ---------- §3 Categorías: nombre BLASI + categoría real + microcopy ----------
 * `id` es el slug estable que usan URL, filtros y catálogo (?cat=<id>).
 * `aliases` son términos convencionales para que la búsqueda encuentre la categoría.
 * Solo se muestran las categorías con productos; las demás quedan configuradas aquí. */
export const CATEGORY_COPY = [
  { id: 'pestaninas', title: 'ANTI-LLORADAS', label: 'Pestañinas', tagline: 'Por él no, por tus pestañas sí.', gesture: 'drip',
    aliases: ['pestañina', 'pestañinas', 'máscara', 'mascara', 'rímel', 'rimel', 'pestañas'] },
  { id: 'labiales', title: 'RELACIONES TÓXICAS', label: 'Labiales y glosses', tagline: 'Los únicos que queremos que duren.', gesture: 'jitter',
    aliases: ['labial', 'labiales', 'gloss', 'glosses', 'labios', 'lápiz labial', 'delineador de labios'] },
  { id: 'bases', title: 'SEGUNDA PIEL', label: 'Bases', tagline: 'Porque fingir estabilidad emocional ya es suficiente.', gesture: 'settle',
    aliases: ['base', 'bases', 'base líquida', 'foundation'] },
  { id: 'correctores', title: 'BORRA EL PASADO', label: 'Correctores', tagline: 'No borra a tu ex, pero sí disimula tus ojeras.', gesture: 'erase',
    aliases: ['corrector', 'correctores', 'concealer', 'ojeras'] },
  { id: 'rubores', title: 'SONROJADAS', label: 'Rubores', tagline: 'Que te sonroje el maquillaje, no sus mensajes.', gesture: 'blush',
    aliases: ['rubor', 'rubores', 'blush', 'colorete'] },
  { id: 'iluminadores', title: 'BRILLA SOLA', label: 'Iluminadores', tagline: 'Nunca necesitaste que nadie te diera luz.', gesture: 'shine',
    aliases: ['iluminador', 'iluminadores', 'highlighter', 'glow'] },
  { id: 'delineadores', title: 'CERO INDIRECTAS', label: 'Delineadores', tagline: 'La única línea que necesitas tener clara.', gesture: 'line',
    aliases: ['delineador', 'delineadores', 'eyeliner', 'liner'] },
  { id: 'sombras', title: 'OJOS QUE NO VEN', label: 'Sombras', tagline: 'Corazón que no siente, pero qué ojos tan divinos.', gesture: 'blink',
    aliases: ['sombra', 'sombras', 'paleta', 'paleta de sombras', 'ojos'] },
  { id: 'polvos', title: 'TODO BAJO CONTROL', label: 'Polvos', tagline: 'Al menos tu maquillaje sí.', gesture: 'align',
    aliases: ['polvo', 'polvos', 'polvo compacto', 'polvo suelto'] },
  { id: 'fijadores', title: 'COMPROMISO REAL', label: 'Fijadores', tagline: 'Este sí se queda contigo.', gesture: 'stick',
    aliases: ['fijador', 'fijadores', 'setting spray', 'spray fijador'] },
  { id: 'brochas', title: 'MANOS A LA OBRA', label: 'Brochas y esponjas', tagline: 'Las herramientas para tu obra maestra.', gesture: 'stroke',
    aliases: ['brocha', 'brochas', 'esponja', 'esponjas', 'accesorios', 'herramientas'] },
  { id: 'skincare', title: 'TERAPIA FACIAL', label: 'Skincare', tagline: 'Un ratito para ti y tu rutina.', gesture: 'breathe',
    aliases: ['skincare', 'cuidado facial', 'sérum', 'serum', 'limpiador', 'crema', 'piel'] },
];

/** Enlaces antiguos (V2) que siguen funcionando: ?cat=labios, ?cat=rostro… */
export const LEGACY_CATEGORY = { labios: 'labiales', rostro: 'bases', ojos: 'sombras', accesorios: 'brochas' };

export const categoryById = (id) => CATEGORY_COPY.find((c) => c.id === (LEGACY_CATEGORY[id] || id));

/* ---------- §4 Navegación: nombre creativo + etiqueta funcional visible ---------- */
export const NAV = {
  home:     { title: 'Hola, preciosa',              label: 'Inicio',        href: 'index.html' },
  shop:     { title: 'Malas decisiones',            label: 'Tienda',        href: 'shop.html' },
  newIn:    { title: 'Nuevo ganado',                label: 'Novedades',     href: 'shop.html?sort=new' },
  about:    { title: 'La culpable de todo',         label: 'Nosotros',      href: 'nosotros.html' },
  cart:     { title: 'Mis decisiones financieras',  label: 'Carrito',       href: 'carrito.html' },
  contact:  { title: 'Hablemos, reina',             label: 'Contacto',      href: 'contacto.html' },
  faq:      { title: 'No te quedes con la duda',    label: 'FAQ',           href: 'faq.html' },
  // Menú: abre directamente el juego «Refranes que nadie pidió» (data-open-play); sin JS lleva a play.html.
  play:     { title: 'BLASI PLAY.',                 label: '¿Aburrida? Vení, que acá armamos el desorden.', href: 'play.html', openPlay: 'menu', accent: 'm-play' },
  // Configurados pero sin función real todavía (no se muestran para no simular nada):
  bestSellers: { title: 'Las favoritas del grupo',  label: 'Más vendidos',  href: null },
  sale:     { title: 'Precios de no creer',         label: 'Ofertas',       href: null },
  favorites:{ title: 'Mis obsesiones',              label: 'Favoritos',     href: null },
  tracking: { title: '¿Dónde está mi obsesión?',    label: 'Seguimiento de pedido', href: null },
  soldOut:  { title: 'Nos dejaron sin nada',        label: 'Agotados',      href: null },
};

/* ---------- §5 Microcopy contextual: texto BLASI + información funcional ---------- */
export const COPY = {
  added:      { quip: 'Otra excelente mala decisión.',               info: 'Producto agregado al carrito.' },
  cartEmpty:  { quip: 'Más vacío que sus promesas.',                 info: 'Tu carrito está vacío.', cta: 'Explorar tienda' },
  soldOut:    { quip: 'Se fue sin despedirse.',                      info: 'Agotado' },
  notFound:   { quip: 'Desapareció sin dar explicaciones. Qué familiar.', info: 'Página no encontrada.' },
  noResults:  { quip: 'Ni buscando sus likes encontramos eso.',      info: 'Sin resultados. Prueba otro término o limpia los filtros.' },
  // Estados que aún no existen en la web (sin pedidos ni favoritos reales). Quedan listos, no simulados:
  orderConfirmed: { quip: 'Por fin alguien que sí se compromete.',   info: 'Confirmación, número y resumen reales del pedido.' },
  shipped:    { quip: 'Esta vez sí te van a llegar cosas bonitas.',  info: 'Estado y enlace de seguimiento real.' },
  favorite:   { quip: 'Una nueva obsesión desbloqueada.',            info: 'Guardado en favoritos.' },
  // Error de pago: tono empático y claro, sin chistes (§5).
  paymentError: { quip: '', info: 'No pudimos procesar el pago. No se hizo ningún cobro. Revisa los datos o intenta de nuevo en un momento.' },
  stockLimit: (max) => ({ quip: '', info: `Solo hay ${max} unidades disponibles y ya están en tu carrito.` }),
  checkoutPending: { quip: '', info: 'El pago todavía no está conectado (desarrollo). Tu carrito queda guardado.' },
};

/* ---------- §6 Composición ---------- */
export const HOME = {
  categoriesTitle: '¿Cuál es tu problema de hoy?',
  heroCta: { title: 'Tomar malas decisiones', label: 'Explorar maquillaje' },
};

/** Texto de toast con humor + información funcional en una sola línea legible. */
export const say = ({ quip, info }) => (quip ? `${quip} ${info}` : info);

/** Asigna un texto de taxonomía (p. ej. productType de Shopify) a la categoría BLASI por nombre o alias. */
const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
export function categoryFromText(text) {
  const t = fold(text);
  if (!t) return '';
  const hit = CATEGORY_COPY.find((c) => fold(c.label) === t || c.id === t || c.aliases.some((a) => fold(a) === t));
  return hit ? hit.id : LEGACY_CATEGORY[t] || t;
}
