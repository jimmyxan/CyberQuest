import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stickDir, viewSize } from '../src/logic/touch.js';

test('joystick: zona morta, direzione unitaria, corsa oltre il raggio, manopola dentro il cerchio', () => {
  assert.deepEqual(stickDir(3, 4, 50, 10), { x: 0, y: 0, run: false, knob: { x: 3, y: 4 } });
  const walk = stickDir(30, 40, 56, 10);
  assert.deepEqual([walk.x, walk.y, walk.run], [0.6, 0.8, false]);
  assert.deepEqual(walk.knob, { x: 30, y: 40 });
  const run = stickDir(0, -100, 56, 10);
  assert.deepEqual([run.x, run.y, run.run], [0, -1, true]);
  assert.deepEqual(run.knob, { x: 0, y: -56 });
});

test('visuale touch: riempie lo schermo, negli interni si avvicina finché la stanza lo copre', () => {
  const iphone = [844, 390], ratio = 844 / 390;
  assert.deepEqual(viewSize(720, 336, 5760, 4800, ...iphone), { w: Math.round(720 * ratio), h: 720 });      // villaggio
  const lab = viewSize(720, 336, 1152, 720, ...iphone);
  assert.equal(lab.w, 1152);
  assert.ok(lab.h < 720);
  assert.equal(viewSize(720, 336, 672, 528, 844, 290).h, 336);           // stanza piccola: non oltre il minimo
  assert.deepEqual(viewSize(720, 336, 5760, 4800, 390, 844), { w: 960, h: 720 });      // in verticale c'è l'invito a ruotare
  assert.deepEqual(viewSize(720, 336, 5760, 4800, 0, 0), { w: 1280, h: 720 });
});
