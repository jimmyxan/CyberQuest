import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alphabet, hasSequence, hasRepeat, formatTime, estimate, levelOf, showPassphrase, crackProgress, RATE } from './logic.js';
import texts from './texts.js';

const YEAR = 365 * 86400;

test('alfabeto: 26 + 26 + 10 + 33', () => {
  assert.equal(alphabet('abc'), 26);
  assert.equal(alphabet('aB'), 52);
  assert.equal(alphabet('aB3'), 62);
  assert.equal(alphabet('aB3!'), 95);
  assert.equal(alphabet('è'), 33);           // lettere accentate contano come simboli
});

test('password comune: istantanea e debole, anche con le maiuscole', () => {
  for (const pw of ['123456', 'password', 'Juventus', 'QWERTY']) {
    const r = estimate(pw);
    assert.equal(r.seconds, 0, pw);
    assert.equal(r.level, 'weak');
    assert.ok(r.issues.includes('common'));
    assert.deepEqual(r.time, { unit: 'instant' });
  }
});

test('parola comune con cifre o simboli in fondo: la parola vale un carattere', () => {
  const r = estimate('Gatto2024!');
  assert.ok(r.issues.includes('commonWord'));
  assert.equal(r.seconds, 95 ** 6 / 2 / RATE);
  assert.ok(!estimate('Gattone2024').issues.includes('commonWord'));
});

test('sequenze e ripetizioni da 4 in su, anche al contrario', () => {
  for (const pw of ['x1234y', 'ABCD', 'dcba', 'trewq', 'lkjh', 'azer', 'mnbv', '9876']) assert.ok(hasSequence(pw), pw);
  for (const pw of ['123', 'abc', 'a1b2c3d4', 'qwe']) assert.ok(!hasSequence(pw), pw);
  assert.ok(hasRepeat('xaaaay'));
  assert.ok(!hasRepeat('aaa'));
});

test('sequenza e ripetizione dividono per 1000 una volta sola', () => {
  const base = 26 ** 12 / 2 / RATE;
  const r = estimate('zpkfabcdxxxx');          // sequenza abcd + ripetizione xxxx
  assert.ok(r.issues.includes('sequence') && r.issues.includes('repeat'));
  assert.equal(r.seconds, base / 1000);
});

test('soglie: debole sotto 1 giorno, forte da 1000 anni e 12 caratteri', () => {
  assert.equal(levelOf(86399, 20), 'weak');
  assert.equal(levelOf(86400, 8), 'medium');
  assert.equal(levelOf(1000 * YEAR, 11), 'medium');
  assert.equal(levelOf(1000 * YEAR, 12), 'strong');
  assert.equal(estimate('Kq7#vP2m!xZ').level, 'medium');        // 11 caratteri: lunga migliaia di anni ma corta
  assert.equal(estimate('gatto-luna-treno-verde').level, 'strong');
  assert.equal(estimate('Kq7#vP2m!xZr').level, 'strong');
});

test('tempo mostrato nelle unità giuste', () => {
  assert.deepEqual(formatTime(0.5), { unit: 'instant' });
  assert.deepEqual(formatTime(59.9), { unit: 'seconds', n: 59 });
  assert.deepEqual(formatTime(120), { unit: 'minutes', n: 2 });
  assert.deepEqual(formatTime(7200), { unit: 'hours', n: 2 });
  assert.deepEqual(formatTime(3 * 86400), { unit: 'days', n: 3 });
  assert.deepEqual(formatTime(5 * YEAR), { unit: 'years', n: 5 });
  assert.deepEqual(formatTime(2e9 * YEAR), { unit: 'billion' });
});

test('consigli pertinenti, nessuno se è forte', () => {
  assert.deepEqual(estimate('ciaone').advice, ['length', 'upper', 'digit', 'symbol']);
  assert.ok(estimate('abcd').advice.includes('avoidCommon'));
  assert.deepEqual(estimate('gatto-luna-treno-verde').advice, []);
});

test('vuota: nessuna analisi; 64 caratteri non danno Infinity', () => {
  assert.equal(estimate(''), null);
  assert.ok(Number.isFinite(estimate('aB3!'.repeat(16)).seconds));
});

test('passphrase dopo il secondo tentativo non forte', () => {
  assert.ok(!showPassphrase(1));
  assert.ok(showPassphrase(2));
});

test('ogni problema e consiglio ha il suo testo', () => {
  for (const pw of ['123456', 'Gatto1', 'abcd', 'aaaa', 'x']) {
    const r = estimate(pw);
    for (const i of r.issues) assert.ok(texts.it.issues[i], i);
    for (const a of r.advice) assert.ok(texts.it.advice[a], a);
    assert.ok(texts.it.time[r.time.unit]);
    assert.ok(texts.it.levels[r.level]);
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

test('alfabeto, combinazioni e barra del tempo', () => {
  const r = estimate('aB3!');
  assert.equal(r.charset, 95);
  assert.equal(r.combos, 95 ** 4);
  assert.equal(crackProgress(0), 0);
  assert.equal(crackProgress(1e30), 1);
  const a = crackProgress(estimate('ciao').seconds), b = crackProgress(estimate('Kq7#vP2m!xZr').seconds);
  assert.ok(a < b && b === 1);
});

