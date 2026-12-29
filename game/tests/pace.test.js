import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newPace, pause, tick } from '../src/logic/pace.js';
import { dueSurprise, SURPRISES } from '../src/logic/progress.js';
import { PACE } from '../src/config/game.config.js';

const run = (p, ms, dt = 100) => { const out = []; for (let t = 0; t < ms; t += dt) { const e = tick(p, dt); if (e) out.push([e, t + dt]); } return out; };

test('pausa: l\'obiettivo nuovo arriva una volta sola, 10-15 s dopo la fine della missione', () => {
  assert.ok(PACE.next[0] >= 10_000 && PACE.next[1] <= 15_000);
  for (const [rnd, at] of [[0, PACE.next[0]], [1, PACE.next[1]]]) {
    const p = newPace();
    pause(p, undefined, PACE, () => rnd);
    assert.ok(p.rest > 0);
    assert.deepEqual(run(p, 60_000), [['next', at]]);
    assert.equal(p.rest, 0);
  }
  assert.deepEqual(run(newPace(), 60_000), []);
});

test('evento a sorpresa: 10-20 s dopo la missione, al posto dell\'obiettivo nuovo, che torna solo dopo l\'evento', () => {
  assert.ok(PACE.surprise[0] >= 10_000 && PACE.surprise[1] <= 20_000);
  const p = newPace();
  pause(p, {}, PACE, () => 1);
  assert.deepEqual(run(p, 120_000), [['surprise', PACE.surprise[1]]]);
  assert.equal(p.rest, Infinity);
  pause(p, undefined, PACE, () => 0);                        // evento completato
  assert.deepEqual(run(p, 60_000), [['next', PACE.next[0]]]);
});

test('una missione finita durante l\'attesa fa ricominciare la pausa', () => {
  const p = newPace();
  pause(p, {}, PACE, () => 0);
  run(p, 9000);
  pause(p, {}, PACE, () => 0);
  assert.deepEqual(run(p, 9000), []);
});

test('obiettivo mostrato prima (vai al Varco): l\'evento in arrivo non si perde', () => {
  const p = newPace();
  pause(p, {}, PACE, () => 0);
  p.rest = 0;
  assert.deepEqual(run(p, 60_000), [['surprise', PACE.surprise[0]]]);
});

test('la 2FA capita solo dopo wh_password, se è da fare e giocabile', () => {
  const yes = () => true;
  assert.equal(dueSurprise({ act: {} }, yes), undefined);
  assert.equal(dueSurprise({ act: { wh_crypto: true } }, yes), undefined);
  assert.equal(dueSurprise({ act: { wh_password: true } }, yes), SURPRISES.wh_2fa);
  assert.equal(dueSurprise({ act: { wh_password: true } }, () => false), undefined);
  assert.equal(dueSurprise({ act: { wh_password: true, wh_2fa: true } }, yes), undefined);
});
