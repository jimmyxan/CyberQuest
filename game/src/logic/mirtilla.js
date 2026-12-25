// Mirtilla (CLAUDE.md §6.7): da dove arriva e dove si ferma, senza Phaser e senza DOM.
// La griglia è quella di logic/route.js: { w, h, cost }, cost = Infinity se la tile è bloccata.

// Tile raggiungibili a piedi da `from`, dalla più vicina: [{ x, y, d }], d = passi. La prima è `from`.
export function reach({ w, h, cost }, from) {
  const seen = new Uint8Array(w * h), out = [{ x: from.x, y: from.y, d: 0 }];
  seen[from.y * w + from.x] = 1;
  for (let i = 0; i < out.length; i++) {
    const { x, y, d } = out[i];
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      const n = ny * w + nx;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || seen[n] || cost[n] === Infinity) continue;
      seen[n] = 1;
      out.push({ x: nx, y: ny, d: d + 1 });
    }
  }
  return out;
}

// Da dove arriva: una tile a caso tra le più vicine fuori dallo schermo (inView(x, y) -> boolean), così entra
// camminando e il giocatore è sempre raggiungibile. Se si vede tutto, la più lontana. null se non c'è posto.
export function approachTile(grid, from, inView, rnd = Math.random, spread = 4) {
  const tiles = reach(grid, from), first = tiles.find(t => !inView(t.x, t.y));
  if (!first) return tiles.length > 1 ? tiles.at(-1) : null;
  const near = tiles.filter(t => t.d >= first.d && t.d <= first.d + spread && !inView(t.x, t.y));
  return near[Math.floor(rnd() * near.length)];
}

// La prima tile libera ad almeno `steps` passi: dove sta Mirtilla se la mappa non ha il punto `phishingNpc`.
export const nearTile = (grid, from, steps) => reach(grid, from).find(t => t.d >= steps) ?? from;

// Attesa prima che arrivi, in ms di esplorazione libera.
export const delay = ([min, max], rnd = Math.random) => min + rnd() * (max - min);
