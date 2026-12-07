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
  // Una lectura por frame (rAF), solo mientras el bloque está cerca de la pantalla, y solo se tocan las
  // palabras que cambian de estado (antes: getBoundingClientRect + todas las palabras en cada evento).
  let shown = 0, raf = 0, near = !('IntersectionObserver' in window);
  const tick = () => {
    raf = 0;
    const r = el.getBoundingClientRect();
    const p = clamp01((innerHeight * 0.85 - r.top) / (innerHeight * 0.55 + r.height * 0.5));
    const n = Math.round(p * words.length);
    if (n === shown) return;
    const [a, b, on] = n > shown ? [shown, n, true] : [n, shown, false];
    for (let i = a; i < b; i++) words[i].classList.toggle('on', on);
    shown = n;
  };
  const schedule = () => { if (near && !raf) raf = requestAnimationFrame(tick); };
  if (!near) new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near) schedule(); }, { rootMargin: '25% 0px' }).observe(el);
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  schedule();
}

export const scrubAll = (root = document) => root.querySelectorAll('[data-scrub]').forEach(scrubWords);
