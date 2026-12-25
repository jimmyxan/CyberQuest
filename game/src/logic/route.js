// Percorso verso un punto della mappa (allarme di Red Hat, CLAUDE.md §6.7), senza Phaser e senza DOM.
// Griglia delle tile: bloccate quelle toccate da un rettangolo di `collisions`, economiche quelle con una tile
// nel livello `path` (strade, sentieri, piazzali), care le altre. A* a 8 direzioni senza tagliare gli angoli.
import { objectLayer } from './tiled.js';

const BLOCK_PX = 2;      // una collisione blocca la tile se la copre per più di 2 px in entrambe le direzioni

// { w, h, cost }: cost[y * w + x] = costo per entrare nella tile, Infinity se bloccata.
export function routeGrid(mapData, offRoad) {
  const { width: w, height: h, tilewidth: tw, tileheight: th } = mapData;
  const road = mapData.layers.find(l => l.type === 'tilelayer' && l.name === 'path')?.data ?? [];
  const cost = new Float32Array(w * h).map((_, i) => (road[i] ? 1 : offRoad));
  for (const o of objectLayer(mapData, 'collisions')) {
    const x0 = Math.max(0, Math.floor(o.x / tw)), y0 = Math.max(0, Math.floor(o.y / th));
    const x1 = Math.min(w - 1, Math.floor((o.x + o.width) / tw)), y1 = Math.min(h - 1, Math.floor((o.y + o.height) / th));
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const ox = Math.min(o.x + o.width, (x + 1) * tw) - Math.max(o.x, x * tw);
        const oy = Math.min(o.y + o.height, (y + 1) * th) - Math.max(o.y, y * th);
        if (ox > BLOCK_PX && oy > BLOCK_PX) cost[y * w + x] = Infinity;
      }
  }
  return { w, h, cost };
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// Tile da `from` a `to` ({ x, y } in tile), estremi compresi; null se irraggiungibile.
// Solo mosse orizzontali e verticali, e ogni svolta costa `turn` in più: il tracciato segue i viali con poche
// curve, come un navigatore, invece di tagliare in diagonale piazzali e prati.
// Partenza e arrivo valgono anche se bloccati: il giocatore e il punto dell'attività stanno spesso accanto a un muro.
export function findRoute({ w, h, cost }, from, to, turn = 4) {
  const N = w * h, goal = to.y * w + to.x, start = from.y * w + from.x;
  const free = i => i === goal || i === start || cost[i] !== Infinity;
  const hScore = i => Math.abs(i % w - to.x) + Math.abs(Math.floor(i / w) - to.y);
  // stato = tile * 5 + direzione di arrivo (4 = nessuna, alla partenza)
  const g = new Float64Array(N * 5).fill(Infinity), prev = new Int32Array(N * 5).fill(-1);
  const heap = [];        // [f, stato, g], min-heap su f
  const push = (f, st, gs) => { heap.push([f, st, gs]); let k = heap.length - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      for (let k = 0; ;) {
        const l = 2 * k + 1, r = l + 1;
        let m = k;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === k) break;
        [heap[m], heap[k]] = [heap[k], heap[m]]; k = m;
      }
    }
    return top;
  };
  g[start * 5 + 4] = 0;
  push(hScore(start), start * 5 + 4, 0);
  let end = -1;
  while (heap.length) {
    const [, st, gs] = pop();
    if (gs > g[st]) continue;                     // voce vecchia nella coda
    const i = Math.floor(st / 5), d0 = st % 5;
    if (i === goal) { end = st; break; }
    const x = i % w, y = Math.floor(i / w);
    DIRS.forEach(([dx, dy], d) => {
      const nx = x + dx, ny = y + dy, n = ny * w + nx;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || !free(n)) return;
      const c = gs + (cost[n] === Infinity ? 1 : cost[n]) + (d0 !== 4 && d0 !== d ? turn : 0), ns = n * 5 + d;
      if (c < g[ns]) { g[ns] = c; prev[ns] = st; push(c + hScore(n), ns, c); }
    });
  }
  if (end < 0) return null;
  const out = [];
  for (let st = end; st !== -1; st = prev[st]) out.push({ x: Math.floor(st / 5) % w, y: Math.floor(Math.floor(st / 5) / w) });
  return out.reverse();
}
