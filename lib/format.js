import { CONFIG } from './config.js';

const money = new Intl.NumberFormat(CONFIG.locale, { style: 'currency', currency: CONFIG.currency, maximumFractionDigits: 0 });
export const formatPrice = (n) => (typeof n === 'number' ? money.format(n) : 'Precio por confirmar');

export const escapeHTML = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const qs = (name) => new URLSearchParams(location.search).get(name);
