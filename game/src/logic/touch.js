// Joystick touch (CLAUDE.md §6.7), senza Phaser e senza DOM.
// Spostamento del dito dal centro (dx, dy, px) -> direzione { x, y } di lunghezza 1 (0, 0 nella zona morta),
// run = dito oltre il raggio, knob = posizione della manopola, che non esce dal cerchio.
export function stickDir(dx, dy, radius, dead) {
  const d = Math.hypot(dx, dy);
  if (d < dead) return { x: 0, y: 0, run: false, knob: { x: dx, y: dy } };
  const x = dx / d, y = dy / d, m = Math.min(d, radius);
  return { x, y, run: d > radius, knob: { x: x * m, y: y * m } };
}
