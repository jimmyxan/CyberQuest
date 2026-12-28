import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dropLost } from '../src/logic/keys.js';

const RUN = ['ShiftLeft', 'ShiftRight'];
const after = (held, e) => { const s = new Set(held); dropLost(s, e, RUN); return [...s]; };

test('tasti persi: Cmd e Alt lasciano tutto, senza Shift non si corre, il resto non cambia', () => {
  assert.deepEqual(after(['KeyD', 'ShiftLeft'], { shiftKey: true }), ['KeyD', 'ShiftLeft']);
  assert.deepEqual(after(['KeyD', 'ShiftLeft'], { shiftKey: true, metaKey: true }), []);
  assert.deepEqual(after(['KeyD'], { altKey: true }), []);
  assert.deepEqual(after(['KeyD', 'ShiftLeft', 'ShiftRight'], { shiftKey: false }), ['KeyD']);
});
