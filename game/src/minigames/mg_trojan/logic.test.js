import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PHASES, infected, enoughSymptoms, isAnomaly, allMarked, canKill, killOutcome, needsHint, loads, totals, sortRows, scanOutcome, foundAt, nextHint, clampPos } from './logic.js';
import { TUNE, PROCESSES, THREATS, FILES, ADS } from './data.js';
import texts from './texts.js';

const FASI = ['search', 'install', 'slow', 'stats', 'hunt', 'killed', 'clean'];
const sani = PROCESSES.filter(p => p.kind !== 'malware');

test('fasi nell\'ordine del piano', () => assert.deepEqual(PHASES, FASI));

test('sintomi: serve il gioco più un altro', () => {
  assert.ok(!enoughSymptoms(new Set(['game'])));
  assert.ok(!enoughSymptoms(new Set(['browser', 'downloads'])));
  assert.ok(enoughSymptoms(new Set(['game', 'downloads'])));
});

test('statistiche: contano solo CPU, GPU e upload', () => {
  assert.deepEqual(['cpu', 'gpu', 'disk', 'down', 'up'].filter(isAnomaly), ['cpu', 'gpu', 'up']);
  assert.ok(!allMarked(new Set(['cpu', 'gpu'])) && allMarked(new Set(['cpu', 'gpu', 'up'])));
});

test('un solo processo responsabile, riconoscibile da editore e percorso', () => {
  assert.deepEqual(PROCESSES.filter(p => killOutcome(p) === 'solved').map(p => p.name), ['gpuhelper.exe']);
  assert.ok(PROCESSES.every(p => p.ok === (p.kind !== 'malware') && p.path.includes('Temp') === (p.kind === 'malware')));
  assert.deepEqual(FASI.filter(canKill), ['hunt', 'killed', 'clean']);
  assert.ok(!needsHint(TUNE.hintAfter - 1) && needsHint(TUNE.hintAfter));
});

test('da infetto CPU e GPU sempre al 99–100% e upload alto; dopo, valori normali', () => {
  for (let tick = 0; tick < 500; tick++) {
    const r = loads(PROCESSES, tick), t = totals(r, tick), q = totals(loads(sani, tick), tick);
    for (const k of ['cpu', 'gpu']) assert.ok(t[k] >= 99 && t[k] <= 100);
    assert.ok(t.up >= 45 && t.up <= TUNE.upMax && t.disk < 30 && t.down < 5);
    for (const k of ['cpu', 'gpu', 'up']) assert.equal(r.reduce((a, b) => (b[k] > a[k] ? b : a)).id, 'malware');
    assert.ok(q.cpu < 35 && q.gpu < 25 && q.up < 15);
  }
});

test('antivirus: esito di ogni fase', () => {
  assert.deepEqual(FASI.map(scanOutcome), ['stale', 'stale', 'locked', 'locked', 'locked', 'removable', 'clean']);
  assert.deepEqual(FASI.filter(infected), ['slow', 'stats', 'hunt']);
  assert.deepEqual([foundAt(0), foundAt(1)], [0, THREATS.length]);
  assert.ok(THREATS.every(x => FILES.includes(x.where)));
});

test('suggerimenti: tre livelli, poi resta il terzo', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(nextHint), [1, 2, 3, 3, 3]);
  for (const t of [texts.it, texts.en]) for (const [key, list] of Object.entries(t.hints)) {
    assert.equal(list.length, 3, key);
    assert.ok(t.goal[key], `obiettivo ${key}`);
  }
});

test('ordinamento e finestre trascinate', () => {
  assert.equal(sortRows(PROCESSES, 'name', 1)[0].name, 'baluardo.exe');
  assert.equal(sortRows(loads(PROCESSES, 3), 'gpu', -1)[0].id, 'malware');
  const size = { w: 300, h: 200 }, desk = { w: 1000, h: 500 };
  assert.deepEqual(clampPos(-9999, -50, size, desk), { x: -210, y: 0 });
  assert.deepEqual(clampPos(9999, 9999, size, desk), { x: 910, y: 456 });
  assert.deepEqual(clampPos(900, 400, size, desk, true), { x: 700, y: 300 });
  assert.deepEqual(clampPos(50, 50, { w: 2000, h: 900 }, desk, true), { x: 0, y: 0 });
});

test('ogni elemento dei dati ha i suoi testi', () => {
  for (const t of [texts.it, texts.en]) {
    assert.deepEqual(Object.keys(t.proc).sort(), PROCESSES.map(x => x.id).sort());
    assert.deepEqual(Object.keys(t.threat).sort(), THREATS.map(x => x.id).sort());
    assert.deepEqual(Object.keys(t.ads).sort(), [...ADS].sort());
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
