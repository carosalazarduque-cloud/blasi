// BLASI — páginas de contenido (Nosotros, Contacto): layout + palabras que se encienden + contacto.
import { CONFIG } from '../../lib/config.js';
import { scrubAll } from './scrub.js';

scrubAll();

const list = document.querySelector('[data-contact]');
if (list) {
  const c = CONFIG.contact;
  const rows = [
    ['WhatsApp', c.whatsapp && { href: `https://wa.me/${c.whatsapp}`, text: `+${c.whatsapp}` }],
    ['Correo', c.email && { href: `mailto:${c.email}`, text: c.email }],
    ['Instagram', c.instagram && { href: c.instagram, text: c.social || 'Instagram' }],
    ['TikTok', c.tiktok && { href: c.tiktok, text: c.social || 'TikTok' }],
  ];
  list.innerHTML = rows.map(([label, v], i) => `<li class="reveal is-in">
    <span class="t-num">${String(i + 1).padStart(2, '0')}</span><b>${label}</b>
    ${v ? `<a class="link-arrow" href="${v.href}" target="_blank" rel="noopener">${v.text}</a>` : '<span class="ph-badge">Por confirmar</span>'}
  </li>`).join('');
}
