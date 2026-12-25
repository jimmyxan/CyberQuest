import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canHit, hit, inFront, distToRect } from '../src/logic/combat.js';
import { format, npcLines, splitLines } from '../src/logic/i18n.js';
import { prop, props, typeOf, objectLayer, mapTexts } from '../src/logic/tiled.js';

test('combattimento: NPC della storia immuni, hp fino a sconfitta', () => {
  assert.equal(hit({ story: true, hp: 3 }), 'immune');
  assert.equal(hit({ hp: 0 }), 'immune');
  const t = { hp: 2 };
  assert.equal(hit(t), 'hit');
  assert.equal(hit(t), 'defeated');
  assert.ok(!canHit(t));
});

test('bersaglio davanti', () => {
  assert.ok(inFront(0, 0, 'right', 40, 5, 50));
  assert.ok(!inFront(0, 0, 'right', -40, 0, 50));
  assert.ok(!inFront(0, 0, 'down', 0, 80, 50));
  assert.ok(!inFront(0, 0, 'up', 45, -10, 50));
  assert.ok(inFront(0, 0, 'up', 0, -30, 50));
});

test('distanza punto-rettangolo', () => {
  const r = { x: 10, y: 10, w: 10, h: 10 };
  assert.equal(distToRect(15, 15, r), 0);
  assert.equal(distToRect(0, 15, r), 10);
  assert.equal(distToRect(23, 24, r), 5);
});

test('formato dei testi: variabili e genere', () => {
  assert.equal(format('{name} è arrabbiat{g:o|a}', { name: 'Lena', gender: 'f' }), 'Lena è arrabbiata');
  assert.equal(format('{name} è arrabbiat{g:o|a}', { name: 'Marco', gender: 'm' }), 'Marco è arrabbiato');
  assert.equal(format('ciao {x} {manca}', { x: 1 }), 'ciao 1 {manca}');
});

test('battute degli NPC', () => {
  const p = { lines: 'Ciao| Come va? |', angry: 'Ahi!', done: 'Bravo!' };
  assert.deepEqual(npcLines(p), ['Ciao', 'Come va?']);
  assert.deepEqual(npcLines(p, { hit: true, villageDone: true }), ['Ahi!']);
  assert.deepEqual(npcLines(p, { villageDone: true }), ['Bravo!']);
  assert.deepEqual(npcLines({ lines: 'x' }, { hit: true }), ['x']);
  assert.deepEqual(npcLines({}), []);
  assert.deepEqual(splitLines('a|b'), ['a', 'b']);
});

test('lettura delle mappe Tiled', () => {
  const m = {
    properties: [{ name: 'title', value: 'Piazza' }],
    layers: [
      { type: 'objectgroup', name: 'interactive', objects: [{ type: 'sign', properties: [{ name: 'text', value: 'Benvenuti' }] }] },
      { type: 'objectgroup', name: 'spawn', objects: [
        { class: 'npc', name: 'Lena', properties: [{ name: 'lines', value: 'Ciao|Benvenuti' }, { name: 'tip', value: 'Usa la 2FA' }] },
        { type: 'player', properties: [] }] },
    ],
  };
  assert.equal(prop(m, 'title'), 'Piazza');
  assert.equal(prop(m, 'manca', 7), 7);
  assert.equal(prop({ properties: { a: 1 } }, 'a'), 1);
  assert.deepEqual(props(objectLayer(m, 'spawn')[0]), { lines: 'Ciao|Benvenuti', tip: 'Usa la 2FA' });
  assert.equal(typeOf(objectLayer(m, 'spawn')[0]), 'npc');
  assert.deepEqual(objectLayer(m, 'nessuno'), []);
  assert.deepEqual(mapTexts(m).sort(), ['Benvenuti', 'Ciao', 'Piazza', 'Usa la 2FA']);
});
