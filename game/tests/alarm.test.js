import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start, left, penalize, timer, fmt, shouldStart } from '../src/logic/alarm.js';
import { ALARM } from '../src/config/game.config.js';
import { ACTIVITIES } from '../src/logic/progress.js';

test('countdown, penalità, tempo supplementare', () => {
  const a = start(1000, 600);
  assert.equal(left(a, 1000), 600000);
  penalize(a, 15000);
  assert.equal(left(a, 1000), 585000);
  let now = 1000;
  const t = timer(a, () => now);
  now += 600000;
  assert.equal(t.left(), -15000);
  t.penalize(5000);
  assert.equal(left(a, now), -20000);
});

test('fmt', () => {
  assert.equal(fmt(600000), '10:00');
  assert.equal(fmt(500), '00:01');
  assert.equal(fmt(0), '00:00');
  assert.equal(fmt(-999), '00:00');
  assert.equal(fmt(-65000), '−01:05');
});

test('shouldStart', () => {
  const cfg = { activity: 'b', after: ['a'] };
  assert.equal(shouldStart({ act: {} }, cfg), false);
  assert.equal(shouldStart({ act: { a: true } }, cfg), true);
  assert.equal(shouldStart({ act: { a: true, b: true } }, cfg), false);
});

test('ALARM punta ad attività del suo villaggio', () => {
  for (const id of [ALARM.activity, ...ALARM.after]) assert.ok(ACTIVITIES[ALARM.village].includes(id), id);
});
