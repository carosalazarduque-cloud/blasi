// BLASI — palabras que se "encienden" a medida que el bloque cruza el viewport (ligado al scroll nativo).
import { reducedMotion } from './layout.js';

const clamp01 = (v) => Math.min(1, Math.max(0, v));

export function scrubWords(el) {
  const words = [];
  const wrap = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((t) => {
          if (!t) return;
          if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(t)); return; }
          const s = document.createElement('span'); s.className = 'scrub-w'; s.textContent = t;
          words.push(s); frag.appendChild(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) wrap(n);
    });
  };
  wrap(el);
  if (reducedMotion) { words.forEach((w) => w.classList.add('on')); return; }
  const tick = () => {
    const r = el.getBoundingClientRect();
    const p = clamp01((innerHeight * 0.85 - r.top) / (innerHeight * 0.55 + r.height * 0.5));
    const n = Math.round(p * words.length);
    words.forEach((w, i) => w.classList.toggle('on', i < n));
  };
  addEventListener('scroll', tick, { passive: true });
  addEventListener('resize', tick);
  tick();
}

export const scrubAll = (root = document) => root.querySelectorAll('[data-scrub]').forEach(scrubWords);
