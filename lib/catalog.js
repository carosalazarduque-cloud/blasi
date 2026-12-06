// BLASI — catálogo de DESARROLLO.
// ⚠️ TODO ES PLACEHOLDER: nombres, marcas, precios, stock y tonos son ficticios y existen solo para
// diseñar y probar la interfaz. No publicar. Reemplazar por el catálogo real (Shopify o archivo
// confirmado por Carolina). No se incluyen ingredientes, beneficios ni resultados cosméticos.

// V3: las categorías vienen del diccionario de marca (nombre BLASI + categoría real + microcopy).
import { CATEGORY_COPY } from './brand-copy.js';
export const CATEGORIES = CATEGORY_COPY.map((c) => ({ id: c.id, name: c.label, title: c.title, blurb: c.tagline, aliases: c.aliases, gesture: c.gesture }));

export const TONE_FAMILIES = [
  { id: 'nude', name: 'Nude', hex: '#C9A08D' },
  { id: 'rosa', name: 'Rosa', hex: '#D89AAE' },
  { id: 'rojo', name: 'Rojo', hex: '#A3283C' },
  { id: 'berry', name: 'Berry', hex: '#6F2C4F' },
  { id: 'cafe', name: 'Café', hex: '#7A4F3A' },
  { id: 'universal', name: 'Universal', hex: '#E8D6D5' },
];

// art: datos para el visual abstracto de placeholder (no representa el envase real).
const P = (o) => ({ placeholder: true, compareAt: null, ingredients: null, isNew: false, ...o });

export const PRODUCTS = [
  P({ id: 'p01', name: 'Labial satinado — ejemplo', brand: 'Marca A', category: 'labiales', price: 42000, stock: 14, isNew: true,
      tones: [{ name: 'Tono 01', hex: '#B5475E', family: 'rojo' }, { name: 'Tono 02', hex: '#C98C8A', family: 'nude' }, { name: 'Tono 03', hex: '#7A2E4E', family: 'berry' }],
      art: { shape: 'lipstick', a: '#B5475E', b: '#302820' } }),
  P({ id: 'p02', name: 'Gloss con brillo — ejemplo', brand: 'Marca B', category: 'labiales', price: 36000, stock: 22, isNew: true,
      tones: [{ name: 'Cristal', hex: '#E9D9E4', family: 'universal' }, { name: 'Rosa', hex: '#D89AAE', family: 'rosa' }],
      art: { shape: 'tube', a: '#D89AAE', b: '#641D35' } }),
  P({ id: 'p03', name: 'Delineador de labios — ejemplo', brand: 'Marca A', category: 'labiales', price: 24000, stock: 0,
      tones: [{ name: 'Nude 1', hex: '#B07E6E', family: 'nude' }, { name: 'Café 2', hex: '#7A4F3A', family: 'cafe' }],
      art: { shape: 'pencil', a: '#B07E6E', b: '#302820' } }),
  P({ id: 'p04', name: 'Base líquida — ejemplo', brand: 'Marca C', category: 'bases', price: 68000, stock: 9, isNew: true,
      tones: [{ name: 'Claro', hex: '#E8C6AE', family: 'nude' }, { name: 'Medio', hex: '#C89B7B', family: 'nude' }, { name: 'Profundo', hex: '#8A5A3F', family: 'cafe' }],
      art: { shape: 'bottle', a: '#C89B7B', b: '#641D35' } }),
  P({ id: 'p05', name: 'Rubor en crema — ejemplo', brand: 'Marca B', category: 'rubores', price: 39000, stock: 17,
      tones: [{ name: 'Petal', hex: '#E0A3B1', family: 'rosa' }, { name: 'Terra', hex: '#B5705E', family: 'cafe' }],
      art: { shape: 'compact', a: '#E0A3B1', b: '#641D35' } }),
  P({ id: 'p06', name: 'Iluminador — ejemplo', brand: 'Marca D', category: 'iluminadores', price: 45000, stock: 5,
      tones: [{ name: 'Perla', hex: '#EDE6F0', family: 'universal' }],
      art: { shape: 'compact', a: '#EDE6F0', b: '#641D35' } }),
  P({ id: 'p07', name: 'Paleta de sombras — ejemplo', brand: 'Marca C', category: 'sombras', price: 89000, stock: 7, isNew: true,
      tones: [{ name: 'Única', hex: '#641D35', family: 'universal' }],
      art: { shape: 'palette', a: '#641D35', b: '#641D35' } }),
  P({ id: 'p08', name: 'Máscara de pestañas — ejemplo', brand: 'Marca D', category: 'pestaninas', price: 41000, stock: 30,
      tones: [{ name: 'Negro', hex: '#221F26', family: 'universal' }],
      art: { shape: 'tube', a: '#302820', b: '#641D35' } }),
  P({ id: 'p09', name: 'Delineador líquido — ejemplo', brand: 'Marca A', category: 'delineadores', price: 32000, stock: 12,
      tones: [{ name: 'Negro', hex: '#221F26', family: 'universal' }, { name: 'Café', hex: '#5A3A2C', family: 'cafe' }],
      art: { shape: 'pencil', a: '#221F26', b: '#641D35' } }),
  P({ id: 'p10', name: 'Sérum facial — ejemplo', brand: 'Marca E', category: 'skincare', price: 74000, stock: 11, isNew: true,
      tones: [], art: { shape: 'bottle', a: '#E8D6D5', b: '#641D35' } }),
  P({ id: 'p11', name: 'Limpiador — ejemplo', brand: 'Marca E', category: 'skincare', price: 49000, stock: 0,
      tones: [], art: { shape: 'tube', a: '#F4EFE6', b: '#641D35' } }),
  P({ id: 'p12', name: 'Brocha kabuki — ejemplo', brand: 'Marca D', category: 'brochas', price: 28000, stock: 25,
      tones: [], art: { shape: 'brush', a: '#302820', b: '#641D35' } }),
];

export const BRANDS = [...new Set(PRODUCTS.map((p) => p.brand))].sort();
