// Comandi e visuale touch (CLAUDE.md §6.7 e §7.1), senza Phaser e senza DOM.
// Spostamento del dito dal centro (dx, dy, px) -> direzione { x, y } di lunghezza 1 (0, 0 nella zona morta),
// run = dito oltre il raggio, knob = posizione della manopola, che non esce dal cerchio.
export function stickDir(dx, dy, radius, dead) {
  const d = Math.hypot(dx, dy);
  if (d < dead) return { x: 0, y: 0, run: false, knob: { x: dx, y: dy } };
  const x = dx / d, y = dy / d, m = Math.min(d, radius);
  return { x, y, run: d > radius, knob: { x: x * m, y: y * m } };
}

// Visuale che riempie lo schermo (px interni): alta `base`, larga in proporzione. Negli interni si abbassa finché la mappa copre tutto lo
// schermo, così la stanza si vede più grande, ma mai sotto `min` (in una stanza piccola il personaggio diventerebbe enorme).
export function viewSize(base, min, mapW, mapH, screenW, screenH) {
  const ratio = Math.max(4 / 3, screenW / screenH || 16 / 9), h = Math.max(min, Math.min(base, mapH, mapW / ratio));
  return { w: Math.round(h * ratio), h: Math.round(h) };
}
