// Vita degli NPC (logic/npclife.js): carattere, mete, varietà, strada.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAPS, TILE } from '../src/config/assets.config.js';
import { REACH } from '../src/config/game.config.js';
import { objectLayer, prop, typeOf } from '../src/logic/tiled.js';
import { routeGrid, findRoute } from '../src/logic/route.js';
import { traits, keepClear, placesOf, nextAct, nextPlace, naturalPath, clearLine, steady, asideTile } from '../src/logic/npclife.js';

// generatore ripetibile, così il test non dipende dal caso
const seeded = (s = 1) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const gridOf = rows => ({ w: rows[0].length, h: rows.length, cost: Float32Array.from(rows.join(''), c => (c === '#' ? Infinity : 1)) });

test('carattere: sempre lo stesso per lo stesso nome, diverso tra nomi', () => {
  assert.deepEqual(traits('Sara'), traits('Sara'));
  const all = ['Sara', 'Giulia', 'Luca', 'Nino', 'Bruno', 'Elena'].map(traits);
  assert.equal(new Set(all.map(t => t.pace.toFixed(3))).size, all.length);
  for (const t of all) assert.ok(t.pace >= 0.8 && t.pace <= 1.3 && t.roam >= 0 && t.roam < 1);
});

test('cosa fare: varia, non ripete quasi mai la stessa cosa, rispetta ciò che è possibile', () => {
  const rnd = seeded(7), tr = traits('Sara');
  let last = [], repeats = 0;
  const seen = {};
  for (let i = 0; i < 2000; i++) {
    const k = nextAct(tr, last, { walk: true, chat: true }, rnd);
    seen[k] = (seen[k] ?? 0) + 1;
    if (k !== 'walk' && k === last.at(-1)) repeats++;
    last = [...last, k].slice(-3);
  }
  assert.deepEqual(Object.keys(seen).sort(), ['chat', 'look', 'phone', 'read', 'walk']);
  assert.ok(repeats < 100, `ripetizioni: ${repeats}`);
  for (let i = 0; i < 200; i++) assert.ok(!['walk', 'chat'].includes(nextAct(tr, [], { walk: false, chat: false }, rnd)));
});

test('mete: mai due volte di fila lo stesso posto, mai un posto già preso', () => {
  const tiles = Array.from({ length: 400 }, (_, i) => ({ x: i % 20, y: Math.floor(i / 20) })), rnd = seeded(3);
  let at = { x: 10, y: 10 }, seen = [];
  for (let i = 0; i < 200; i++) {
    const taken = [{ x: 5, y: 5 }], to = nextPlace({ tiles, spots: [] }, at, seen, taken, rnd);
    assert.ok(to && Math.hypot(to.x - at.x, to.y - at.y) >= 3 && Math.hypot(to.x - 5, to.y - 5) >= 2);
    at = to; seen = [...seen, to].slice(-5);
  }
});

test('posti a sedere: ogni tanto ci va, e mai dove è già seduto qualcuno', () => {
  const tiles = Array.from({ length: 400 }, (_, i) => ({ x: i % 20, y: Math.floor(i / 20) })), rnd = seeded(5);
  const spots = [{ x: 2, y: 2, kind: 'seat' }, { x: 17, y: 17, kind: 'seat' }];
  let sat = 0;
  for (let i = 0; i < 1000; i++) {
    const to = nextPlace({ tiles, spots }, { x: 10, y: 10 }, [], [{ x: 2, y: 2 }], rnd);
    if (to?.kind === 'seat') { sat++; assert.equal(to.x, 17); }
  }
  assert.ok(sat > 100 && sat < 600, `seduto ${sat} volte su 1000`);
});

test('strada: pochi punti, mai attraverso i muri, svolte tagliate', () => {
  const g = gridOf(['..........', '..........', '...####...', '...####...', '..........', '..........']);
  const tiles = findRoute(g, { x: 0, y: 0 }, { x: 9, y: 5 }, 1);
  for (let s = 1; s < 30; s++) {
    const pts = naturalPath(g, tiles, seeded(s));
    assert.ok(pts.length < tiles.length);
    let from = { x: 0.5, y: 0.85 };
    for (const p of pts) { assert.ok(clearLine(g, from, p), `${JSON.stringify(from)} -> ${JSON.stringify(p)}`); from = p; }
    assert.ok(Math.hypot(from.x - 9.5, from.y - 5.85) < 0.6);
  }
});

test('direzione stabile in diagonale; si sposta lontano da chi arriva', () => {
  assert.equal(steady('right', 10, 11), 'right');
  assert.equal(steady('down', 11, 10), 'down');
  assert.equal(steady('right', -10, 2), 'left');
  assert.deepEqual(asideTile(gridOf(['...', '...', '...']), { x: 1, y: 1 }, { x: 0, y: 1 }), { x: 2, y: 1 });
  assert.equal(asideTile(gridOf(['###', '#.#', '###']), { x: 1, y: 1 }, { x: 0, y: 1 }), null);
});

// Le mappe vere: ogni NPC sta su una tile libera e lontano dalle porte; chi passeggia ha dove andare.
for (const name of MAPS) {
  const m = JSON.parse(readFileSync(new URL(`../../maps/${name}.tmj`, import.meta.url)));
  const npcs = objectLayer(m, 'spawn').filter(o => typeOf(o) === 'npc');
  if (!npcs.length) continue;
  test(`NPC di ${name}: posizione e spazio per muoversi`, () => {
    const grid = routeGrid(m, 1), clear = keepClear(m), errs = [];
    for (const o of npcs) {
      const t = { x: Math.floor(o.x / TILE), y: Math.floor((o.y - 1) / TILE) }, wander = prop(o, 'wander') || 0;
      if (grid.cost[t.y * grid.w + t.x] === Infinity) errs.push(`${o.name}: su una tile bloccata (${t.x}, ${t.y})`);
      // Fermo dietro un banco: ci si deve poter parlare da davanti. Corpo del giocatore a 48 (§7.2): 28 × 16 px, 4 sopra i piedi.
      const hits = y => objectLayer(m, 'collisions').some(c => o.x + 14 > c.x && o.x - 14 < c.x + c.width && y - 4 > c.y && y - 20 < c.y + c.height);
      const front = Array.from({ length: 4 * TILE }, (_, i) => o.y + 33 + i).find(y => y < m.height * TILE && !hits(y));      // primo posto libero davanti; nessuno = c'è il muro
      if (!wander && prop(o, 'dir') === 'down' && front > o.y + REACH) errs.push(`${o.name}: troppo lontano per parlarci da davanti`);
      if (!wander) continue;
      const { tiles } = placesOf(m, grid, t, wander / TILE, clear);
      if (tiles.length < 40) errs.push(`${o.name}: solo ${tiles.length} tile dove andare`);
    }
    assert.deepEqual(errs, []);
  });
}
