import { test } from 'node:test';
import assert from 'node:assert/strict';
import { respawn, floods, killOutcome, needsHint, load, sortRows, scanOutcome, foundAt, slots, clampPos } from './logic.js';
import { TUNE, ADS, PROCESSES, THREATS, FILES } from './data.js';
import texts from './texts.js';

const cap = TUNE.capDesktop;

test('chiudere una pubblicità ne apre altre, senza superare il limite', () => {
  const n = (action, open, closed, phase = 'popups') => respawn({ phase, action, open, closed, cap });
  assert.equal(n('close', 0, 1), 1);
  assert.equal(n('close', 1, 3), 2);
  assert.ok(n('click', 1, 0) > n('fake', 1, 0));
  assert.equal(n('click', cap - 1, 0), 1);
  assert.equal(n('close', cap - 1, 9, 'flood'), 1);
  assert.equal(n('close', cap, 9, 'flood'), 0);
  assert.equal(n('close', 3, 9, 'killed') + n('close', 3, 9, 'clean'), 0);
});

test('l\'invasione parte dopo abbastanza chiusure o troppe finestre, una volta sola', () => {
  assert.ok(!floods({ phase: 'popups', open: 2, closed: TUNE.closesToFlood - 1, cap }));
  assert.ok(floods({ phase: 'popups', open: 2, closed: TUNE.closesToFlood, cap }));
  assert.ok(floods({ phase: 'popups', open: cap / 2, closed: 0, cap }));
  assert.ok(!floods({ phase: 'flood', open: cap, closed: 20, cap }));
});

test('un solo processo è quello giusto, e gli indizi lo distinguono dagli altri', () => {
  assert.deepEqual(PROCESSES.filter(p => killOutcome(p) === 'solved').map(p => p.name), ['svcupdate.exe']);
  assert.ok(PROCESSES.every(p => p.ok === (p.kind !== 'adware') && p.path.includes('Temp') === (p.kind === 'adware')));
  assert.equal(killOutcome(PROCESSES.find(p => p.id === 'musicbox')), 'wrong');
  assert.equal(killOutcome(PROCESSES.find(p => p.id === 'lsass')), 'denied');
  assert.ok(!needsHint(TUNE.hintAfter - 1) && needsHint(TUNE.hintAfter));
});

test('il carico oscilla ma l\'adware resta sempre il primo per CPU', () => {
  for (let tick = 0; tick < 200; tick++) for (const share of [0, 0.5, 1]) {
    const loads = PROCESSES.map(p => ({ kind: p.kind, ...load(p, tick, share) }));
    assert.ok(loads.every(l => l.cpu >= 0 && l.mem > 0));
    assert.ok(loads.reduce((sum, l) => sum + l.cpu, 0) <= 100);
    assert.equal(sortRows(loads, 'cpu', -1)[0].kind, 'adware');
  }
  assert.equal(sortRows(PROCESSES, 'name', 1)[0].name, 'baluardo.exe');
});

test('antivirus: bloccato con il processo attivo, poi rimuove, poi pulito', () => {
  assert.deepEqual(['popups', 'flood', 'killed', 'clean'].map(scanOutcome), ['locked', 'locked', 'removable', 'clean']);
  assert.deepEqual([foundAt(0), foundAt(1)], [0, THREATS.length]);
  assert.ok(THREATS.every(x => FILES.includes(x.where)));
});

test('pubblicità dentro lo schermo; una finestra trascinata resta afferrabile', () => {
  const s = slots(cap, 6);
  assert.ok(s.length === cap && s.every(p => p.x > 0 && p.x < 1 && p.y > 0 && p.y < 1));
  const size = { w: 300, h: 200 }, desk = { w: 1000, h: 500 };
  assert.deepEqual(clampPos(-9999, -50, size, desk), { x: -210, y: 0 });
  assert.deepEqual(clampPos(9999, 9999, size, desk), { x: 910, y: 456 });
  assert.deepEqual(clampPos(900, 400, size, desk, true), { x: 700, y: 300 });
  assert.deepEqual(clampPos(50, 50, { w: 2000, h: 900 }, desk, true), { x: 0, y: 0 });
});

test('ogni elemento dei dati ha i suoi testi', () => {
  for (const t of [texts.it, texts.en]) for (const [a, b] of [[t.ads, ADS], [t.proc, PROCESSES], [t.threat, THREATS]])
    assert.deepEqual(Object.keys(a).sort(), b.map(x => x.id).sort());
});

// Da tenere in ogni attività: stesse chiavi, stesse lunghezze, nessun testo vuoto.
test('italiano e inglese hanno gli stessi testi', () => {
  const shape = x => {
    if (typeof x === 'string') { assert.ok(x.trim(), 'testo vuoto'); return 'testo'; }
    return Array.isArray(x) ? x.map(shape) : Object.fromEntries(Object.keys(x).sort().map(k => [k, shape(x[k])]));
  };
  assert.deepEqual(shape(texts.en), shape(texts.it));
});
