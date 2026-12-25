// Uccelli (logic/birds.js): scappano insieme, spariscono, tornano solo quando il giocatore è lontano.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newBird, stepFlock } from '../src/logic/birds.js';

const cfg = { scare: 100, far: 800, calm: 300, awayMs: [1000, 2000], speed: 400 };
const rnd = () => 0.5;
const run = (birds, player, ms) => { for (let t = 0; t < ms; t += 20) stepFlock(birds, 20, player, cfg, rnd); };

test('lontano restano a terra; vicino partono tutti, verso l\'alto e via dal giocatore', () => {
  const birds = [newBird(1000, 1000), newBird(1080, 1000)], states = () => birds.map(b => b.state);
  run(birds, { x: 700, y: 1000 }, 500);
  assert.deepEqual(states(), ['ground', 'ground']);
  run(birds, { x: 920, y: 1000 }, 600);
  assert.deepEqual(states(), ['up', 'up']);
  for (const b of birds) assert.ok(b.y < 1000 && b.x > b.home.x);
});

test('tornano al loro posto solo se il giocatore se n\'è andato', () => {
  const birds = [newBird(1000, 1000)], near = { x: 950, y: 1000 }, gone = { x: 0, y: 1000 };
  run(birds, near, 10_000);
  assert.equal(birds[0].state, 'away');
  run(birds, gone, 5000);
  assert.deepEqual([birds[0].state, birds[0].x, birds[0].y], ['ground', 1000, 1000]);
});

test('se il giocatore torna mentre atterrano, ripartono', () => {
  const birds = [newBird(1000, 1000)];
  run(birds, { x: 950, y: 1000 }, 10_000);
  while (birds[0].state !== 'down') run(birds, { x: 0, y: 0 }, 20);
  run(birds, { x: 950, y: 1000 }, 40);
  assert.equal(birds[0].state, 'up');
});

test('riduci movimento (far = 0): spariscono sul posto e ricompaiono', () => {
  const birds = [newBird(1000, 1000)], still = { ...cfg, far: 0 };
  for (let t = 0; t < 600; t += 20) stepFlock(birds, 20, { x: 950, y: 1000 }, still, rnd);
  assert.equal(birds[0].state, 'away');
  for (let t = 0; t < 3000; t += 20) stepFlock(birds, 20, { x: 0, y: 0 }, still, rnd);
  assert.deepEqual([birds[0].state, birds[0].x, birds[0].y], ['ground', 1000, 1000]);
});
