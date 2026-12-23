import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';
import { TARGETS } from './data.js';
import texts from './texts.js';
import { ICONS } from './pixel.js';

const solve = a => L.target(a.id).slots.forEach(s => L.pick(a, s.id, s.right));

test('sei profili, con difficoltà da 1 a 6', () => {
  assert.deepEqual(TARGETS.map(t => t.level), [1, 2, 3, 4, 5, 6]);
});

test('ogni profilo ha due spazi più della sua difficoltà e risposte valide', () => {
  for (const t of TARGETS) {
    assert.equal(t.slots.length, t.level + 2, t.id);
    for (const s of t.slots) {
      assert.ok(s.options.includes(s.right), `${t.id}.${s.id}`);
      assert.ok(s.options.length === (t.level > 3 ? 4 : 3) && new Set(s.options).size === s.options.length, `${t.id}.${s.id}`);
    }
  }
});

test('una sola mail riuscita, con qualsiasi profilo, basta per concludere', () => {
  for (const t of TARGETS) {
    const g = L.newGame(), a = L.newAttempt(t.id);
    assert.equal(L.canFinish(g), false);
    solve(a);
    assert.equal(L.send(g, a).fooled, true);
    assert.equal(L.canFinish(g), true);
  }
});

test('ogni risposta sbagliata ferma la lettura in quel punto e non fa concludere', () => {
  for (const t of TARGETS) for (const [i, s] of t.slots.entries()) for (const o of s.options.filter(x => x !== s.right)) {
    const g = L.newGame(), a = L.newAttempt(t.id);
    solve(a);
    L.pick(a, s.id, o);
    const r = L.send(g, a);
    assert.equal(r.fooled, false);
    assert.equal(r.steps.length, i + 1);
    assert.equal(L.canFinish(g), false);
    assert.equal(L.retry(a, r), s.id);
    assert.equal(a.picks[s.id], undefined);
    assert.equal(Object.keys(a.picks).length, t.slots.length - 1);
  }
});

test('una mail incompleta non parte e una risposta inesistente è rifiutata', () => {
  const g = L.newGame(), a = L.newAttempt('pino');
  assert.equal(L.send(g, a), null);
  assert.equal(L.pick(a, 'sender', 'xxx'), false);
  assert.equal(L.pick(a, 'xxx', 'courier'), false);
  assert.ok(L.pick(a, 'subject', 'parcel'));
  assert.equal(L.nextEmpty(a, 'subject'), 'link');
  L.pick(a, 'link', 'call');
  assert.equal(L.nextEmpty(a, 'link'), 'sender');
});

test('mescolare non perde e non aggiunge risposte', () => {
  assert.deepEqual(L.shuffle(['a', 'b', 'c', 'd']).sort(), ['a', 'b', 'c', 'd']);
});

test('ogni dato ha i suoi testi e ogni spazio compare una volta nella mail', () => {
  for (const lang of ['it', 'en']) for (const t of TARGETS) {
    const x = texts[lang].targets[t.id];
    assert.ok(x?.name && x.job && x.teaser, t.id);
    assert.deepEqual(Object.keys(x.facts).sort(), [...t.facts].sort());
    for (const f of t.facts) assert.ok(texts[lang].card.facts[f] && ICONS[f], f);
    assert.match(x.trap.url, /^[\w-]+\.example\//);
    assert.deepEqual(Object.keys(x.slots).sort(), t.slots.map(s => s.id).sort());
    const mail = JSON.stringify(x.mail);
    for (const s of t.slots) {
      assert.deepEqual(Object.keys(x.slots[s.id].options).sort(), [...s.options].sort());
      for (const o of Object.values(x.slots[s.id].options)) assert.equal(o.length, 2);
      assert.equal(mail.split(`{${s.id}}`).length, 2, `${lang} ${t.id}.${s.id}`);
    }
  }
});

test('gli indirizzi sono inventati (.example)', () => {
  for (const m of JSON.stringify(texts).matchAll(/@([\w.-]+)|https?:\/\/([\w.-]+)/g)) assert.match(m[1] ?? m[2], /\.example$/);
});

// Da tenere in ogni attività: stesse chiavi, stesse lunghezze, nessun testo vuoto.
test('italiano e inglese hanno gli stessi testi', () => {
  const shape = x => {
    if (typeof x === 'string') { assert.ok(x.trim(), 'testo vuoto'); return 'testo'; }
    return Array.isArray(x) ? x.map(shape) : Object.fromEntries(Object.keys(x).sort().map(k => [k, shape(x[k])]));
  };
  assert.deepEqual(shape(texts.en), shape(texts.it));
});
