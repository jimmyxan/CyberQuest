import { test } from 'node:test';
import assert from 'node:assert/strict';
import { localTimer, fmt, markLine, found, REQUIRED, isolationResult, backupResult, orderErrors, STEPS, isCorrect, PENALTY_MS } from './logic.js';
import { TERMINAL, CARDS, BACKUPS } from './data.js';
import texts from './texts.js';

test('countdown: penalità e tempo supplementare', () => {
  let now = 0;
  const t = localTimer(10, () => now);
  assert.equal(t.left(), 10000);
  now = 4000;
  t.penalize(PENALTY_MS);
  assert.equal(t.left(), -9000);
  assert.equal(fmt(t.left()), '−00:09');
});

test('fmt', () => {
  assert.equal(fmt(600000), '10:00');
  assert.equal(fmt(61001), '01:02');
  assert.equal(fmt(500), '00:01');
  assert.equal(fmt(0), '00:00');
  assert.equal(fmt(-999), '00:00');
  assert.equal(fmt(-65000), '−01:05');
});

test('righe del terminale: indicatori, esche, intestazioni', () => {
  assert.deepEqual(markLine('l1'), { ioc: 'account' });
  assert.deepEqual(markLine('p2'), { decoy: 'nginx' });
  assert.equal(markLine('p0'), null);
  assert.equal(markLine('nessuna'), null);
  assert.ok(!REQUIRED.every(c => found(new Set(['l1', 'a1', 'a2', 'a4'])).has(c)));
  assert.ok(REQUIRED.every(c => found(new Set(['a3', 'p1', 's1', 'p2'])).has(c)));
  const ids = TERMINAL.flatMap(c => c.lines.map(l => l.id));
  assert.equal(new Set(ids).size, ids.length, 'id delle righe unici');
});

test('ogni indicatore ed esca ha la sua spiegazione', () => {
  for (const l of TERMINAL.flatMap(c => c.lines)) {
    if (l.ioc) assert.ok(texts.it.ioc[l.ioc], l.id);
    if (l.decoy) assert.ok(texts.it.decoy[l.decoy], l.id);
  }
});

test('isolamento', () => {
  const ok = { net: 'quarantine', blockIp: true, blockAll: false, disableDeploy: true };
  assert.equal(isolationResult(ok), 'ok');
  assert.equal(isolationResult({ ...ok, net: 'unplugged' }), 'unplugged');
  assert.equal(isolationResult({ ...ok, blockAll: true }), 'blockAll');
  assert.equal(isolationResult({ ...ok, net: 'prod' }), 'onlyIp');
  assert.equal(isolationResult({ ...ok, net: 'prod', blockIp: false }), 'notIsolated');
  assert.equal(isolationResult({ ...ok, blockIp: false }), 'noBlock');
  assert.equal(isolationResult({ ...ok, disableDeploy: false }), 'account');
  for (const k of ['unplugged', 'blockAll', 'onlyIp', 'notIsolated', 'noBlock', 'account']) assert.ok(texts.it.isolation[k], k);
});

test('backup: solo quello delle 01:00, prima dell\'intrusione', () => {
  assert.equal(backupResult('b1'), 'ok');
  for (const b of BACKUPS) if (b.id !== 'b1') assert.ok(texts.it.backup[backupResult(b.id)], b.id);
});

test('ordine del piano: precedenze necessarie', () => {
  assert.equal(orderErrors(['rebuild', 'patch', 'creds', 'restore', 'verify', 'online']), null);
  assert.equal(orderErrors(['rebuild', 'restore', 'creds', 'patch', 'verify', 'online']), null);   // ordine equivalente
  assert.equal(orderErrors(['patch', 'rebuild', 'creds', 'restore', 'verify', 'online']), 'rebuildFirst');
  assert.equal(orderErrors(['rebuild', 'patch', 'creds', 'restore', 'online', 'verify']), 'onlineLast');
  assert.equal(orderErrors(['rebuild', 'verify', 'patch', 'creds', 'restore', 'online']), 'verifyLate');
  assert.equal(orderErrors(['rebuild', 'patch']), 'incomplete');
  assert.equal(orderErrors(CARDS), 'rebuildFirst');
  for (const k of ['incomplete', 'rebuildFirst', 'onlineLast', 'verifyLate']) assert.ok(texts.it.order[k], k);
});

test('passi', () => {
  const s = { snapshot: 'none', maintenance: false, marked: new Set(), isolated: false, backup: null, executed: false };
  assert.ok(!STEPS[0].done(s));
  assert.ok(!STEPS[0].done({ ...s, snapshot: 'running', maintenance: true }));
  assert.ok(STEPS[0].done({ ...s, snapshot: 'done', maintenance: true }));
  assert.ok(STEPS[1].done({ ...s, marked: new Set(['l1', 'p1', 's1']) }));
  assert.ok(STEPS[2].done({ ...s, isolated: true }));
  assert.ok(!STEPS[3].done({ ...s, backup: 'b2' }) && STEPS[3].done({ ...s, backup: 'b1' }));
  assert.ok(STEPS[4].done({ ...s, executed: true }));
});

test('ogni domanda ha una sola risposta giusta, le altre hanno una spiegazione', () => {
  for (const lang of ['it', 'en']) texts[lang].steps.forEach((st, i) => {
    if (!st.q) return assert.equal(STEPS[i].ok, undefined);
    st.q.opts.forEach((o, j) => assert.equal(!o.why, isCorrect(i, j), `${lang} passo ${i + 1} opzione ${j}`));
  });
});

test('ogni scheda del piano ha il suo testo', () => {
  for (const c of CARDS) assert.ok(texts.it.cards[c] && texts.en.cards[c], c);
});

// Da tenere in ogni attività: stesse chiavi, stesse lunghezze, nessun testo vuoto.
test('italiano e inglese hanno gli stessi testi', () => {
  const shape = x => {
    if (typeof x === 'string') { assert.ok(x.trim(), 'testo vuoto'); return 'testo'; }
    return Array.isArray(x) ? x.map(shape) : Object.fromEntries(Object.keys(x).sort().map(k => [k, shape(x[k])]));
  };
  assert.deepEqual(shape(texts.en), shape(texts.it));
});
