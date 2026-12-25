// Vita degli NPC (CLAUDE.md §8.3): carattere, posti dove andare, prossima cosa da fare, strada non squadrata.
// Senza Phaser e senza DOM. La griglia è quella di logic/route.js: { w, h, cost }, cost = Infinity se la tile è bloccata.
import { prop, typeOf, objectLayer } from './tiled.js';
import { reach } from './mirtilla.js';

const SIDES = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const key = t => `${t.x},${t.y}`;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const free = (g, x, y) => x >= 0 && y >= 0 && x < g.w && y < g.h && g.cost[y * g.w + x] !== Infinity;

// Carattere, sempre lo stesso per lo stesso nome: passo svelto o lento, voglia di camminare, chiacchierare, guardare
// il telefono, curiosità verso il giocatore, voglia di leggere. Valori tra 0 e 1, tranne pace (moltiplica la velocità).
export function traits(name) {
  let h = 2166136261;
  for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const next = () => { h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13; return (h >>> 0) / 2 ** 32; };
  next();
  return { pace: 0.8 + next() * 0.5, roam: next(), social: next(), phone: next(), curious: next(), read: next() };
}

// Tile vicine a porte, passaggi, attività e punti di arrivo: ci si passa, ma non ci si ferma davanti.
export function keepClear(mapData, margin = 2) {
  const { tilewidth: tw, tileheight: th } = mapData, out = new Set();
  const busy = [...objectLayer(mapData, 'interactive').filter(o => typeOf(o) !== 'sign'), ...objectLayer(mapData, 'spawn').filter(o => typeOf(o) === 'player')];
  for (const o of busy)
    for (let y = Math.floor(o.y / th) - margin; y <= Math.floor((o.y + (o.height ?? 0)) / th) + margin; y++)
      for (let x = Math.floor(o.x / tw) - margin; x <= Math.floor((o.x + (o.width ?? 0)) / tw) + margin; x++) out.add(`${x},${y}`);
  return out;
}

// Dove può fermarsi un NPC che parte da `home` e gira entro `radius` tile: { tiles, spots }. spots = posti con qualcosa da
// guardare: cartelli (si leggono), laghetti (`pond`), alberi (ombra), posti a sedere (`seat`: si va accanto, poi ci si siede).
// look = da che parte ci si gira.
export function placesOf(mapData, grid, home, radius, clear = keepClear(mapData)) {
  const { tilewidth: tw, tileheight: th } = mapData;
  const open = t => !clear.has(key(t)) && [-1, 0, 1].flatMap(dy => [-1, 0, 1].map(dx => free(grid, t.x + dx, t.y + dy))).filter(Boolean).length >= 7;
  const walkable = reach(grid, home).filter(t => t.d <= radius * 2 && dist(t, home) <= radius && !clear.has(key(t)));
  const at = new Map(walkable.map(t => [key(t), t])), spots = [];
  const spot = (x, y, look, kind) => { if (at.has(`${x},${y}`)) spots.push({ x, y, look, kind }); };
  for (const o of objectLayer(mapData, 'interactive'))
    if (typeOf(o) === 'sign') spot(Math.floor(o.x / tw), Math.floor(o.y / th) + 1, 'up', 'sign');
  for (const o of objectLayer(mapData, 'collisions').filter(o => o.name === 'pond')) {
    const x0 = Math.floor(o.x / tw), y0 = Math.floor(o.y / th), x1 = Math.ceil((o.x + o.width) / tw) - 1, y1 = Math.ceil((o.y + o.height) / th) - 1;
    for (let x = x0; x <= x1; x += 2) { spot(x, y0 - 1, 'down', 'water'); spot(x, y1 + 1, 'up', 'water'); }
    for (let y = y0; y <= y1; y += 2) { spot(x0 - 1, y, 'right', 'water'); spot(x1 + 1, y, 'left', 'water'); }
  }
  for (const o of objectLayer(mapData, 'objects'))
    if (typeOf(o) === 'breakable' && o.name === 'tree') spot(prop(o, 'tx') + Math.floor(prop(o, 'tw') / 2), prop(o, 'ty') + prop(o, 'th'), 'down', 'tree');
  for (const seat of seatsOf(mapData)) {
    const x = Math.floor(seat.x / tw), y = Math.floor((seat.y - 1) / th);
    const t = [[0, 1], [0, 0], [-1, 0], [1, 0], [-1, 1], [1, 1]].map(([dx, dy]) => at.get(`${x + dx},${y + dy}`)).find(Boolean);
    if (t) spots.push({ x: t.x, y: t.y, look: seat.dir, kind: 'seat', seat });
  }
  return { tiles: walkable.filter(open), spots };
}

// Posti a sedere (oggetti `seat`): { x, y, dir }, punto dei piedi di chi è seduto, in px.
export const seatsOf = mapData => objectLayer(mapData, 'objects').filter(o => typeOf(o) === 'seat').map(o => ({ x: o.x, y: o.y, dir: prop(o, 'dir') }));

// Cosa fa adesso: 'walk', 'look', 'phone', 'read' o 'chat'. can = { walk, chat }: cosa è possibile. last = ultime cose fatte
// (la più recente per ultima): ripetere subito la stessa è raro, ma a volte capita, come alle persone.
export function nextAct(tr, last, can, rnd = Math.random) {
  const weights = {
    walk: can.walk ? 2 + tr.roam * 3 : 0,
    look: can.walk ? 1.2 : 4,
    phone: 0.2 + tr.phone * 1.2,
    read: 0.1 + (tr.read ?? 0) * 1.1,
    chat: can.chat ? 0.5 + tr.social * 2.5 : 0,
  };
  for (const k in weights) {
    if (k === last.at(-1)) weights[k] *= k === 'walk' ? 0.5 : k === 'look' && !can.walk ? 0.6 : 0.1;
    else if (last.includes(k)) weights[k] *= can.walk ? 0.6 : 0.3;
  }
  let r = rnd() * Object.values(weights).reduce((a, b) => a + b, 0);
  for (const k in weights) if ((r -= weights[k]) < 0) return k;
  return 'look';
}

// Prossima meta: tra alcune a caso la più lontana dai posti visti di recente (seen). taken = posti già scelti da altri.
export function nextPlace({ tiles, spots }, from, seen, taken = [], rnd = Math.random) {
  let best = null, bestScore = -Infinity;
  const seats = spots.filter(s => s.kind === 'seat');
  if (seats.length && rnd() < 0.4) spots = tiles = seats;           // ha voglia di sedersi
  for (let i = 0; i < 10; i++) {
    const list = spots.length && rnd() < 0.35 ? spots : tiles;
    const t = list[Math.floor(rnd() * list.length)];
    if (!t || dist(t, from) < 3 || taken.some(o => dist(o, t) < (t.kind === 'seat' ? 1 : 2))) continue;
    const score = Math.min(12, ...seen.map(s => dist(s, t))) + rnd() * 8;
    if (score > bestScore) { best = t; bestScore = score; }
  }
  return best;
}

// Corpo sui piedi, in frazioni di tile attorno al punto (x, y) dei piedi.
const BODY = { left: -0.32, right: 0.32, top: -0.46, bottom: -0.04 };

// Si va dritti da a a b (in tile, punto dei piedi) senza toccare tile bloccate?
export function clearLine(grid, a, b) {
  const n = Math.ceil(dist(a, b) * 5) || 1;
  for (let i = 0; i <= n; i++) {
    const x = a.x + (b.x - a.x) * i / n, y = a.y + (b.y - a.y) * i / n;
    for (const dx of [BODY.left, BODY.right]) for (const dy of [BODY.top, BODY.bottom]) if (!free(grid, Math.floor(x + dx), Math.floor(y + dy))) return false;
  }
  return true;
}

// Dal percorso a tile (logic/route.js) a pochi punti: taglia le svolte dove si passa e non pesta sempre il centro delle tile.
// Un tratto dritto non supera `max` tile, così sulle strade lunghe la camminata ondeggia un po'.
export function naturalPath(grid, tiles, rnd = Math.random, max = 7) {
  const pts = tiles.map(t => {
    const c = { x: t.x + 0.5, y: t.y + 0.85 }, p = { x: c.x + (rnd() - 0.5) * 0.7, y: c.y + (rnd() - 0.5) * 0.5 };
    return clearLine(grid, p, p) ? p : c;
  });
  const centre = i => ({ x: tiles[i].x + 0.5, y: tiles[i].y + 0.85 });
  const out = [];
  for (let i = 0; i < pts.length - 1;) {
    const from = out.at(-1) ?? centre(0);
    let j = Math.min(pts.length - 1, i + max);
    while (j > i + 1 && !clearLine(grid, from, pts[j])) j--;
    if (!clearLine(grid, from, pts[j])) {           // angolo stretto: si passa dai centri, che sono liberi per costruzione
      if (dist(from, centre(i)) > 0.05) out.push(centre(i));
      pts[j] = centre(j);
    }
    out.push(pts[j]);
    i = j;
  }
  return out;
}

// Direzione verso (dx, dy): cambia asse solo se l'altro è nettamente più lungo, altrimenti in diagonale il personaggio si
// girerebbe di continuo.
export function steady(facing, dx, dy, bias = 1.4) {
  const horizontal = facing === 'left' || facing === 'right';
  const h = horizontal ? Math.abs(dx) * bias > Math.abs(dy) : Math.abs(dx) > Math.abs(dy) * bias;
  return h ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
}

// Tile libera accanto a `t` in cui spostarsi per lasciar passare chi sta in `from`: la più lontana da lui.
export function asideTile(grid, t, from) {
  return Object.values(SIDES).map(([dx, dy]) => ({ x: t.x + dx, y: t.y + dy })).filter(n => free(grid, n.x, n.y))
    .sort((a, b) => dist(b, from) - dist(a, from))[0] ?? null;
}
