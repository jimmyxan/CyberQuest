import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stickDir } from '../src/logic/touch.js';

test('joystick: zona morta, direzione unitaria, corsa oltre il raggio, manopola dentro il cerchio', () => {
  assert.deepEqual(stickDir(3, 4, 50, 10), { x: 0, y: 0, run: false, knob: { x: 3, y: 4 } });
  const walk = stickDir(30, 40, 56, 10);
  assert.deepEqual([walk.x, walk.y, walk.run], [0.6, 0.8, false]);
  assert.deepEqual(walk.knob, { x: 30, y: 40 });
  const run = stickDir(0, -100, 56, 10);
  assert.deepEqual([run.x, run.y, run.run], [0, -1, true]);
  assert.deepEqual(run.knob, { x: 0, y: -56 });
});
