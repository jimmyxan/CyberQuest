import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from './data.js';
import * as L from './logic.js';
import texts from './texts.js';

test('il falso login accetta solo le credenziali inventate', () => {
  assert.ok(L.loginOk(' Giulio.Ferrante@Villaggio.example ', D.CREDS.pass));
  assert.ok(!L.loginOk(D.CREDS.mail, 'un-altra'));
  assert.ok(!L.loginOk('io@posta.example', D.CREDS.pass));
  assert.ok(!L.loginOk('', ''));
});

test('il contagio avanza solo con la rete accesa e si ferma a tutti i computer', () => {
  assert.equal(L.spread(1, true), 2);
  assert.equal(L.spread(3, false), 3);
  assert.equal(L.spread(D.NODES, true), D.NODES);
});

test('emergenza finita solo con le 5 mosse giuste', () => {
  assert.equal(L.GOOD_MOVES.length, 5);
  assert.ok(!L.emergencyOver(new Set(L.GOOD_MOVES.slice(1))));
  assert.ok(L.emergencyOver(new Set(L.GOOD_MOVES)));
});

test('recupero in ordine, rete riaccesa solo alla fine', () => {
  const done = new Set();
  for (const id of D.ORDER) { assert.equal(L.nextStep(done), id); done.add(id); }
  assert.equal(L.nextStep(done), null);
  assert.ok(!L.canReconnect({ step: 'check', restored: 3, files: 3 }));
  assert.ok(!L.canReconnect({ step: 'restore', restored: 2, files: 3 }));
  assert.ok(L.canReconnect({ step: 'restore', restored: 3, files: 3 }));
});

test('si scelgono al massimo 3 difese', () => {
  let s = new Set();
  for (const d of D.DEFENSES) s = L.toggle(s, d);
  assert.equal(s.size, D.BUDGET);
  assert.equal(L.toggle(s, [...s][0]).size, D.BUDGET - 1);
});

test('esiti della prova finale', () => {
  const v = (...d) => [L.stopped(L.outcomes(new Set(d))), L.verdict(new Set(d))];
  assert.deepEqual(v('train', 'alert', 'back'), [3, 'full']);
  assert.deepEqual(v('train', 'alert', 'mfa'), [3, 'noBackup']);
  assert.deepEqual(v('mfa', 'patch', 'back'), [2, 'onlyBackup']);
  assert.deepEqual(v('mfa', 'patch', 'alert'), [2, 'gap']);
  assert.equal(L.outcomes(new Set(['back']))[0].result, 'recovered');
  assert.equal(L.outcomes(new Set(['mfa']))[1].result, 'hit');
});

test('ogni scelta pratica ha una sola risposta giusta', () => {
  for (const list of [D.PASSWORDS, D.BOOTS, D.DISKS, D.COPIES, D.LINKS, D.USERS, D.REPORTS, D.EVENTS, D.PLACES])
    assert.equal(list.filter(x => x.ok).length, 1);
});

test('conto alla rovescia, mescolamento, finestre afferrabili', () => {
  assert.equal(L.countdown(D.TUNE.ransomSeconds), '71:59:59');
  assert.deepEqual(L.shuffle([1, 2, 3, 4]).sort(), [1, 2, 3, 4]);
  const size = { w: 300, h: 200 }, desk = { w: 1000, h: 500 };
  assert.deepEqual(L.clampPos(-9999, -50, size, desk), { x: -210, y: 0 });
  assert.deepEqual(L.clampPos(900, 400, size, desk, true), { x: 700, y: 300 });
});

test('ogni elemento dei dati ha i suoi testi', () => {
  const ids = l => l.map(x => x.id ?? x).sort();
  for (const t of [texts.it, texts.en]) {
    for (const [a, b] of [[t.files, D.FILES], [t.mails, D.MAILS], [t.moves, D.MOVES], [t.rec, D.ORDER], [t.passwords, D.PASSWORDS],
      [t.boots, D.BOOTS], [t.disks, D.DISKS], [t.copies, D.COPIES], [t.links, D.LINKS], [t.users, D.USERS], [t.reports, D.REPORTS],
      [t.events, D.EVENTS], [t.places, D.PLACES], [t.defs, D.DEFENSES], [t.attacks, D.ATTACKS]]) assert.deepEqual(Object.keys(a).sort(), ids(b));
    assert.equal(t.nodes.length, D.NODES);
    for (const a of D.ATTACKS) assert.deepEqual(Object.keys(t.attacks[a.id].by).sort(), [...a.by].sort());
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
