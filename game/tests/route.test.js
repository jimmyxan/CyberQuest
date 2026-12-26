import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { routeGrid, findRoute } from '../src/logic/route.js';
import { objectLayer, openDoors, atExit } from '../src/logic/tiled.js';

// Mappa di prova 7 × 5: muro verticale in x = 3 (righe 0–3), strada lungo la riga 4.
const T = 48;
const mapOf = () => ({
  width: 7, height: 5, tilewidth: T, tileheight: T,
  layers: [
    { type: 'tilelayer', name: 'path', data: [...Array(28).fill(0), ...Array(7).fill(1)] },
    { type: 'objectgroup', name: 'collisions', objects: [
      { x: 3 * T, y: 0, width: T, height: 4 * T },
      { x: 5 * T + 47, y: 0, width: 1, height: T },          // copre 1 px: non blocca
    ] },
  ],
});

test('griglia: collisioni bloccate, strada economica, ritagli sottili ignorati', () => {
  const g = routeGrid(mapOf(), 5);
  assert.equal(g.cost[0 * 7 + 3], Infinity);
  assert.equal(g.cost[3 * 7 + 3], Infinity);
  assert.equal(g.cost[4 * 7 + 3], 1);
  assert.equal(g.cost[0 * 7 + 5], 5);
  assert.equal(g.cost[0], 5);
});

test('percorso: gira attorno al muro passando dalla strada, a passi orizzontali e verticali', () => {
  const path = findRoute(routeGrid(mapOf(), 5), { x: 1, y: 1 }, { x: 5, y: 1 });
  assert.deepEqual(path[0], { x: 1, y: 1 });
  assert.deepEqual(path.at(-1), { x: 5, y: 1 });
  assert.ok(path.some(p => p.x === 3 && p.y === 4), 'passa sotto il muro');
  assert.ok(!path.some(p => p.x === 3 && p.y < 4), 'non attraversa il muro');
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    assert.equal(Math.abs(a.x - b.x) + Math.abs(a.y - b.y), 1, 'passi adiacenti, niente diagonali');
  }
});

test('percorso: preferisce la strada anche se più lunga', () => {
  // in campo aperto la linea retta; con il campo caro la strada sulla riga 4
  const open = { ...mapOf(), layers: [mapOf().layers[0]] };
  assert.ok(findRoute(routeGrid(open, 1), { x: 0, y: 3 }, { x: 6, y: 3 }).every(p => p.y === 3));
  assert.ok(findRoute(routeGrid(open, 10), { x: 0, y: 3 }, { x: 6, y: 3 }).some(p => p.y === 4));
});

test('percorso: le svolte costano, quindi poche curve', () => {
  const open = { ...mapOf(), layers: [] };
  const path = findRoute(routeGrid(open, 1), { x: 0, y: 0 }, { x: 6, y: 4 });
  const turns = path.slice(2).filter((p, i) => (p.x - path[i + 1].x) !== (path[i + 1].x - path[i].x)).length;
  assert.equal(turns, 1, 'una sola curva, a L');
});

test('percorso: partenza bloccata ammessa, arrivo irraggiungibile = null', () => {
  const g = routeGrid(mapOf(), 5);
  assert.ok(findRoute(g, { x: 3, y: 0 }, { x: 0, y: 0 }));
  g.cost.fill(Infinity, 7, 35);                           // tutto bloccato tranne la prima riga
  g.cost[3] = Infinity;
  assert.equal(findRoute(g, { x: 0, y: 0 }, { x: 6, y: 0 }), null);
});

test('Red Hat: dall\'ingresso al deposito server si arriva, quasi tutto su strada', () => {
  const data = JSON.parse(readFileSync(new URL('../../maps/redhat.tmj', import.meta.url)));
  const objs = name => data.layers.find(l => l.name === name).objects;
  const sp = objs('spawn').find(o => o.name === 'default');
  const act = objs('interactive').find(o => o.properties?.some(p => p.name === 'targetMap' && p.value === 'house_rh_serverdepot'));
  const g = routeGrid(data, 5);
  const path = findRoute(g, { x: Math.floor(sp.x / T), y: Math.floor(sp.y / T) }, { x: Math.floor((act.x + act.width / 2) / T), y: Math.floor((act.y + act.height / 2) / T) });
  assert.ok(path, 'raggiungibile');
  const onRoad = path.filter(p => g.cost[p.y * g.w + p.x] === 1).length;
  assert.ok(onRoad / path.length > 0.8, `su strada ${onRoad}/${path.length}`);
});

test('atExit: si esce anche accanto allo zerbino e contro il muro, ma solo andando verso il basso', () => {
  const r = { x: 288, y: 748, w: 96, h: 20 };
  for (const x of [245, 336, 430]) assert.ok(atExit(r, x, 772, 1, 48), `x ${x}`);
  assert.ok(!atExit(r, 245, 772, 0, 48));
  assert.ok(atExit(r, 336, 760, 0, 48));
  assert.ok(!atExit(r, 200, 772, 1, 48));
  assert.ok(!atExit(r, 336, 700, 1, 48));
});

test('atExit con tocca e vai: decide la destinazione, non il passo in basso per mettersi al centro della tile', () => {
  const r = { x: 576, y: 652, w: 96, h: 20 };          // house_rh_cyberlab, dallo spawn sulla soglia
  assert.ok(atExit(r, 624, 646, 1, 48), 'camminando in basso si esce');
  assert.ok(!atExit(r, 624, 646, 1, 48, { x: 168, y: 500 }), 'si va alla scrivania');
  assert.ok(!atExit(r, 624, 660, 1, 48, { x: 168, y: 500 }), 'anche passando sullo zerbino');
  assert.ok(atExit(r, 624, 646, 1, 48, { x: 648, y: 660 }), 'toccata l\'uscita');
});

test('openDoors: ogni porta delle mappe si raggiunge a piedi e ci si entra', () => {
  const dir = new URL('../../maps/', import.meta.url);
  for (const f of readdirSync(dir).filter(n => n.endsWith('.tmj'))) {
    const m = JSON.parse(readFileSync(new URL(f, dir)));
    openDoors(m);
    const g = routeGrid(m, 1), at = o => ({ x: Math.floor(o.x / 48), y: Math.floor(o.y / 48) });
    const start = objectLayer(m, 'spawn').find(o => o.name === 'default');
    for (const d of objectLayer(m, 'interactive').filter(o => o.type === 'door')) {
      const t = at({ x: d.x + d.width / 2, y: d.y + d.height - 1 });
      assert.notEqual(g.cost[t.y * g.w + t.x], Infinity, `${f}: ${d.name} murata`);
      assert.ok(findRoute(g, at(start), t), `${f}: ${d.name} irraggiungibile`);
    }
  }
});
