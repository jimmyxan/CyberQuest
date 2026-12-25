// Piccoli aiuti per il DOM: testi tradotti e creazione di elementi.
import { ctx } from '../context.js';

// Elementi con data-t="chiave" (testo) e data-t-aria="chiave" (aria-label e title).
export function fillTexts(root = document) {
  document.documentElement.lang = ctx.language;
  for (const e of root.querySelectorAll('[data-t]')) e.textContent = ctx.t(e.dataset.t);
  for (const e of root.querySelectorAll('[data-t-aria]')) {
    e.setAttribute('aria-label', ctx.t(e.dataset.tAria));
    e.title = ctx.t(e.dataset.tAria);
  }
}

// el('button', { class: 'x', onclick }, 'testo', figlio, ...). Il testo va sempre come textContent.
export function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...children.filter(c => c != null && c !== false));
  return e;
}

export const $ = id => document.getElementById(id);

// Icona pixel ('#' = pixel acceso, una stringa per riga), coerente con la grafica del gioco.
export function pixelIcon(rows) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 9 9');
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('aria-hidden', 'true');
  rows.forEach((row, y) => [...row].forEach((c, x) => {
    if (c !== '#') return;
    const r = document.createElementNS(NS, 'rect');
    for (const [k, v] of Object.entries({ x, y, width: 1, height: 1, fill: 'currentColor' })) r.setAttribute(k, v);
    svg.append(r);
  }));
  return svg;
}
