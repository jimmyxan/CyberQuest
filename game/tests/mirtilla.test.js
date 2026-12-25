import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { reach, approachTile, nearTile, delay } from '../src/logic/mirtilla.js';
import { routeGrid, findRoute } from '../src/logic/route.js';
import { prop, typeOf, objectLayer } from '../src/logic/tiled.js';
import { VILLAGES } from '../src/logic/progress.js';

// '#' = bloccata
const gridOf = (...rows) => ({ w: rows[0].length, h: rows.length, cost: Float32Array.from([...rows.join('')].map(c => (c === '#' ? Infinity : 1))) });

test('tile raggiungibili: in ordine di distanza, senza attraversare i muri', () => {
  const r = reach(gridOf('..#.', '..#.'), { x: 0, y: 0 });
  assert.deepEqual(r.map(t => t.d), [0, 1, 1, 2]);
  assert.ok(r.every(t => t.x < 2));
});

test('arrivo: fuori dallo schermo, raggiungibile, tra le più vicine', () => {
  const g = gridOf('............'), inView = x => x < 5;
  for (const k of [0, 0.5, 0.999]) {
    const t = approachTile(g, { x: 0, y: 0 }, inView, () => k, 2);
    assert.ok(t.x >= 5 && t.x <= 7, `x = ${t.x}`);
  }
  assert.equal(approachTile(g, { x: 0, y: 0 }, () => true).x, 11);             // si vede tutto: la più lontana
  assert.equal(approachTile(gridOf('.#', '##'), { x: 0, y: 0 }, () => false, () => 0)?.d, 0);
  assert.equal(approachTile(gridOf('.#', '##'), { x: 0, y: 0 }, () => true), null);   // nessun posto
});

test('posto vicino all\'ingresso e attesa', () => {
  assert.equal(nearTile(gridOf('.....'), { x: 0, y: 0 }, 3).x, 3);
  assert.deepEqual(nearTile(gridOf('.#'), { x: 0, y: 0 }, 3), { x: 0, y: 0 });
  assert.equal(delay([10, 30], () => 0.5), 20);
});

test('in ogni villaggio Mirtilla può raggiungere il giocatore da fuori schermo', () => {
  for (const v of VILLAGES) {
    const m = JSON.parse(readFileSync(new URL(`../../maps/${v}.tmj`, import.meta.url)));
    const grid = routeGrid(m, 1);
    for (const o of objectLayer(m, 'spawn').filter(o => typeOf(o) === 'player')) {
      const from = { x: Math.floor(o.x / 48), y: Math.floor((o.y - 1) / 48) };
      const t = approachTile(grid, from, (x, y) => Math.abs(x - from.x) < 14 && Math.abs(y - from.y) < 9);
      assert.ok(t && findRoute(grid, t, from, 1), `${v}: ${prop(o, 'id')}`);
    }
  }
});
