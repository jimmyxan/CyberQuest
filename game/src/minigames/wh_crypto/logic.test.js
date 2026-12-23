import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, caesar, vigenere, caesarRows, vigRows, keyspace, caesarChallenge, caesarHint, vigChallenge,
         vigRevealed, vigCorrect, randomKey, scramble, shiftOf } from './logic.js';
import texts from './texts.js';

const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };

test('normalizza: maiuscolo, senza accenti, solo A–Z', () => {
  assert.equal(normalize('Perché è così? 42!'), 'PERCHEECOSI');
  assert.equal(normalize('vigenère'), 'VIGENERE');
});

test('Cesare: CIAO con chiave 3 → FLDR, e si torna indietro', () => {
  assert.equal(caesar('CIAO', 3), 'FLDR');
  assert.equal(caesar('XYZ', 3), 'ABC');
  assert.equal(caesar('FLDR', -3), 'CIAO');
  assert.deepEqual(caesarRows('AZ', 1), [{ p: 'A', s: 1, c: 'B' }, { p: 'Z', s: 1, c: 'A' }]);
});

test('Vigenère: ATTACCO con RETE, e decifratura', () => {
  assert.equal(vigenere('ATTACCO', 'RETE'), 'RXMETGH');
  assert.equal(vigenere('RXMETGH', 'RETE', -1), 'ATTACCO');
  assert.deepEqual(vigRows('AB', 'C').map(r => r.s), [2, 2]);
  assert.equal(shiftOf('A'), 0);
  assert.ok(keyspace(5) > 11e6 && keyspace(5) < 12e6);   // "quasi 12 milioni"
});

test('sfida di Cesare: chiave 1–25 e parola diversa dalla precedente', () => {
  const c = caesarChallenge(['RETE', 'BIT'], seq(0, 0.99), 'RETE');
  assert.equal(c.word, 'BIT');
  assert.equal(c.key, 25);
  assert.equal(caesar(c.cipher, -c.key), c.word);
  for (let i = 0; i < 200; i++) { const k = randomKey(); assert.ok(k >= 1 && k <= 25); }
  assert.ok(!caesarHint(4));
  assert.ok(caesarHint(5));
});

test('sfida di Vigenère: lettere rivelate a 3 e 6 errori, risposta senza maiuscole', () => {
  const v = vigChallenge(texts.it.pairs, seq(0));
  assert.equal(v.key, 'RETE');
  assert.equal(vigenere(v.cipher, v.key, -1), v.word);
  assert.equal(vigRevealed('RETE', 2), '');
  assert.equal(vigRevealed('RETE', 3), 'R');
  assert.equal(vigRevealed('RETE', 6), 'RE');
  assert.equal(vigRevealed('RETE', 20), 'RE');
  assert.ok(vigCorrect('RETE', ' rete '));
  assert.ok(!vigCorrect('RETE', 'RETI'));
});

test('dati delle sfide validi in entrambe le lingue', () => {
  for (const lang of ['it', 'en']) {
    const t = texts[lang];
    for (const w of t.words) assert.equal(normalize(w), w);
    for (const p of t.pairs) {
      assert.equal(normalize(p.word), p.word);
      assert.ok(p.key.length >= 3 && p.key.length <= 5, p.key);
    }
  }
});

test('testo illeggibile: stessa lunghezza e stessi spazi, diverso dall\'originale', () => {
  const m = 'Ci vediamo alle 18?';
  const s = scramble(m);
  assert.equal(s.length, m.length);
  assert.equal(s.indexOf(' '), m.indexOf(' '));
  assert.notEqual(s, m);
  assert.equal(scramble(m), s);
});

test('riepilogo entro 60 parole', () => {
  for (const lang of ['it', 'en']) assert.ok(texts[lang].summary.split(/\s+/).length <= 60);
});

// Da tenere in ogni attività: stesse chiavi, stesse lunghezze, nessun testo vuoto.
test('italiano e inglese hanno gli stessi testi', () => {
  const shape = x => {
    if (typeof x === 'string') { assert.ok(x.trim(), 'testo vuoto'); return 'testo'; }
    return Array.isArray(x) ? x.map(shape) : Object.fromEntries(Object.keys(x).sort().map(k => [k, shape(x[k])]));
  };
  assert.deepEqual(shape(texts.en), shape(texts.it));
});
