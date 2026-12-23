import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SECTIONS, canQuiz, markSeen, isRight, ipFor, arrived, scramble, PACKETS, LOST } from './logic.js';
import texts from './texts.js';

test('il quiz si sblocca solo dopo le tre animazioni viste fino in fondo', () => {
  let seen = new Set();
  seen = markSeen(seen, 'http', 3, 4);
  seen = markSeen(seen, 'tcp', 1, 3);          // non all'ultimo passo: non conta
  assert.ok(!canQuiz(seen));
  seen = markSeen(seen, 'tcp', 2, 3);
  seen = markSeen(seen, 'dhcp', 4, 5);
  assert.ok(canQuiz(seen));
  assert.deepEqual([...seen].sort(), [...SECTIONS].sort());
});

test('risposte del quiz', () => {
  const q = texts.it.quiz;
  assert.ok(isRight(q[0], 0) && !isRight(q[0], 1));
  assert.ok(isRight(q[1], 1));
  assert.ok(isRight(q[2], 1) && !isRight(q[2], 2));
});

test('quiz valido in entrambe le lingue: una domanda per argomento, risposta tra le opzioni', () => {
  for (const lang of ['it', 'en']) {
    assert.equal(texts[lang].quiz.length, 3);
    for (const q of texts[lang].quiz) assert.ok(q.correct >= 0 && q.correct < q.options.length);
  }
});

test('DHCP: .23 allo smartphone, .24 al dispositivo successivo', () => {
  assert.equal(ipFor(0), '192.168.1.23');
  assert.equal(ipFor(1), '192.168.1.24');
});

test('pacchetto perso: TCP lo rispedisce, UDP no', () => {
  assert.deepEqual(arrived('udp', false), Array(PACKETS).fill(true));
  assert.deepEqual(arrived('tcp', true), Array(PACKETS).fill(true));
  const udp = arrived('udp', true);
  assert.equal(udp.filter(x => !x).length, 1);
  assert.equal(udp[LOST - 1], false);
});

test('testo illeggibile: stessa lunghezza, diverso dall\'originale, sempre uguale', () => {
  const p = 'utente=Ada password=sole2024';
  assert.equal(scramble(p).length, p.length);
  assert.notEqual(scramble(p), p);
  assert.equal(scramble(p), scramble(p));
});

test('riepilogo entro 60 parole', () => {
  for (const lang of ['it', 'en']) assert.ok(texts[lang].summary.split(/\s+/).length <= 60);
});

// Da tenere in ogni attività: stesse chiavi, stesse lunghezze, nessun testo vuoto.
test('italiano e inglese hanno gli stessi testi', () => {
  const shape = x => {
    if (typeof x === 'string') { assert.ok(x.trim(), 'testo vuoto'); return 'testo'; }
    if (typeof x === 'number') return x;
    return Array.isArray(x) ? x.map(shape) : Object.fromEntries(Object.keys(x).sort().map(k => [k, shape(x[k])]));
  };
  assert.deepEqual(shape(texts.en), shape(texts.it));
});
