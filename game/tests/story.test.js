import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newSave, migrate } from '../src/logic/save.js';
import { ACTIVITIES, VILLAGES, required } from '../src/logic/progress.js';
import { STAGES, advance, isFree, isBriefed, phase, reportBack, storyVillage, trips } from '../src/logic/story.js';

const fresh = () => newSave({ lang: 'it', nick: 'abc', skin: 'scout1' });
const doneIn = (s, v, n) => ACTIVITIES[v].slice(0, n).forEach(id => { s.act[id] = true; });

test('dall\'inizio alla fine: ogni villaggio si apre solo dopo il precedente, e non si torna indietro', () => {
  const s = fresh();
  for (const [i, v] of VILLAGES.entries()) {
    assert.equal(storyVillage(s), v);
    assert.equal(phase(s), 'meet');
    assert.ok(!isBriefed(s, v));
    advance(s, `${v}:tasks`);
    assert.ok(isBriefed(s, v));
    doneIn(s, v, required(v) - 1);
    assert.ok(!reportBack(s));
    assert.deepEqual(trips(s, v), { prev: null, next: null });
    doneIn(s, v, required(v));
    assert.ok(reportBack(s));
    assert.equal(trips(s, v).next, null);                        // prima si torna da chi guida il villaggio
    advance(s, `${v}:go`);
    assert.ok(!reportBack(s));
    assert.deepEqual(trips(s, v), { prev: null, next: VILLAGES[i + 1] ?? null });
    advance(s, VILLAGES[i + 1] ? `${VILLAGES[i + 1]}:meet` : 'end');
  }
  assert.ok(isFree(s));
  assert.deepEqual(VILLAGES.map(v => trips(s, v)), VILLAGES.map((v, i) => ({ prev: VILLAGES[i - 1] ?? null, next: VILLAGES[i + 1] ?? null })));
});

test('la storia non torna indietro', () => {
  const s = fresh();
  advance(s, 'blackhat:go');
  advance(s, 'whitehat:tasks');
  assert.equal(s.story, 'blackhat:go');
});

test('salvataggi di prima della storia: si riprende dal villaggio più avanti', () => {
  const old = f => { const s = fresh(); delete s.story; f(s); return migrate(s).story; };
  assert.equal(old(() => {}), 'whitehat:meet');
  assert.equal(old(s => { s.tour = true; }), 'whitehat:tasks');
  assert.equal(old(s => doneIn(s, 'whitehat', 2)), 'whitehat:tasks');
  assert.equal(old(s => { doneIn(s, 'whitehat', 5); doneIn(s, 'blackhat', 1); }), 'blackhat:meet');
  assert.equal(old(s => { s.place = { map: 'malwaregroove', spawn: 'default' }; }), 'malwaregroove:meet');
  assert.equal(old(s => VILLAGES.forEach(v => doneIn(s, v, 9))), 'end');
  assert.equal(migrate({ ...fresh(), story: 'boh' }).story, 'whitehat:meet');
  assert.equal(migrate({ ...fresh(), story: 'redhat:go' }).story, STAGES.at(-2));
});
