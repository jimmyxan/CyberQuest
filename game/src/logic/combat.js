// Combattimento semplice (CLAUDE.md §1): bersagli con `hp`; gli NPC della storia non si colpiscono.

export const canHit = target => !target.story && target.hp > 0;

// Ritorna 'immune', 'hit' o 'defeated'.
export function hit(target) {
  if (!canHit(target)) return 'immune';
  target.hp -= 1;
  return target.hp <= 0 ? 'defeated' : 'hit';
}

export const DIR_VEC = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

// Il bersaglio (x, y) è davanti a chi colpisce (fx, fy, dir) entro reach?
export function inFront(fx, fy, dir, x, y, reach) {
  const [dx, dy] = DIR_VEC[dir];
  const vx = x - fx, vy = y - fy;
  const along = vx * dx + vy * dy, across = Math.abs(vx * dy - vy * dx);
  return along >= 0 && along <= reach && across <= reach * 0.75;
}

// Distanza da un punto a un rettangolo (0 se dentro).
export function distToRect(x, y, r) {
  const dx = Math.max(r.x - x, 0, x - (r.x + r.w));
  const dy = Math.max(r.y - y, 0, y - (r.y + r.h));
  return Math.hypot(dx, dy);
}
