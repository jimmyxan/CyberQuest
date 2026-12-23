import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answer, isComplete, demoCode, secondsLeft, periodOf, PERIOD } from './logic.js';
import texts from './texts.js';

test('solo No blocca l\'accesso', () => {
  assert.equal(answer('no'), 'blocked');
  assert.equal(answer('yes'), 'breached');
});

test('completata solo dopo tutte le spiegazioni della risposta giusta', () => {
  const pages = texts.it.tfa.ok.length;
  assert.ok(!isComplete('blocked', pages - 1, pages));
  assert.ok(isComplete('blocked', pages, pages));
  assert.ok(!isComplete('breached', pages, pages));
});

test('codice di 6 cifre, anche con zeri iniziali', () => {
  assert.equal(demoCode(() => 0), '000000');
  assert.equal(demoCode(() => 0.0421), '042100');
  assert.match(demoCode(), /^\d{6}$/);
});

test('conto alla rovescia da 30 a 1, poi nuovo periodo', () => {
  assert.equal(secondsLeft(0), PERIOD);
  assert.equal(secondsLeft(29_999), 1);
  assert.equal(secondsLeft(30_000), PERIOD);
  assert.equal(periodOf(29_999), 0);
  assert.equal(periodOf(30_000), 1);
});

test('tre schermate di spiegazione e riepilogo entro 60 parole', () => {
  for (const lang of ['it', 'en']) {
    assert.equal(texts[lang].tfa.ok.length, 3);
    assert.ok(texts[lang].summary.split(/\s+/).length <= 60);
  }
});

// Da tenere in ogni attività: stesse chiavi, stesse lunghezze, nessun testo vuoto.
test('italiano e inglese hanno gli stessi testi', () => {
  const shape = x => {
    if (typeof x === 'string') { assert.ok(x.trim(), 'testo vuoto'); return 'testo'; }
    return Array.isArray(x) ? x.map(shape) : Object.fromEntries(Object.keys(x).sort().map(k => [k, shape(x[k])]));
  };
  assert.deepEqual(shape(texts.en), shape(texts.it));
});
