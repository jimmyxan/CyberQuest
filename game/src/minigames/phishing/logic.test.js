import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parts, cluesOf, evaluate, passed, hintFor, MIN_CLUES, MAX_WRONG } from './logic.js';
import mails from './mails.js';
import texts from './texts.js';

const all = Object.entries(mails).flatMap(([v, list]) => list.map((m, i) => [`${v} ${i + 1}`, m]));
const fake = mails.whitehat[0], real = mails.redhat[1];
const bad = m => parts(m).filter(p => p.clue), plain = m => parts(m).filter(p => !p.clue);

test('phishing: servono abbastanza indizi e pochi segni sbagliati', () => {
  assert.equal(evaluate(fake, 'ok', new Set(bad(fake))).result, 'danger');
  assert.equal(evaluate(fake, 'phish', new Set()).result, 'few');
  const three = cluesOf(fake).slice(0, MIN_CLUES).map(c => bad(fake).find(p => p.clue === c));
  assert.equal(evaluate(fake, 'phish', new Set(three.slice(1))).result, 'few');
  const r = evaluate(fake, 'phish', new Set(three));
  assert.deepEqual([r.result, r.found.length, r.missed.length, r.wrong], ['great', 3, 2, 0]);
  assert.equal(evaluate(fake, 'phish', new Set([...three, ...plain(fake).slice(0, MAX_WRONG)])).result, 'great');
});

test('segnare tutto non basta, in nessun messaggio di phishing', () => {
  for (const [name, m] of all) if (cluesOf(m).length) assert.equal(evaluate(m, 'phish', new Set(parts(m))).result, 'many', name);
});

test('due parti con lo stesso indizio contano una volta', () => {
  const same = bad(fake).filter(p => p.clue === 'urgency');
  assert.equal(same.length, 2);
  assert.equal(evaluate(fake, 'phish', new Set(same)).found.length, 1);
});

test('messaggio legittimo: giusto se affidabile, altrimenti falso allarme', () => {
  assert.equal(evaluate(real, 'ok', new Set()).result, 'right');
  assert.equal(evaluate(real, 'phish', new Set(parts(real))).result, 'false');
  assert.ok(passed('right') && passed('great') && !passed('false') && !passed('few') && !passed('danger') && !passed('many'));
});

test('suggerimenti: dal secondo errore, a rotazione', () => {
  assert.equal(hintFor(['a', 'b'], 1), null);
  assert.deepEqual([2, 3, 4].map(n => hintFor(['a', 'b'], n)), ['a', 'b', 'a']);
  assert.equal(hintFor([], 5), null);
});

test('contenuti: White Hat solo phishing, Red Hat uno di phishing e uno legittimo, spiegazioni complete, domini .example', () => {
  assert.deepEqual(Object.fromEntries(Object.entries(mails).map(([v, list]) => [v, list.map(m => cluesOf(m).length > 0)])), { whitehat: [true], redhat: [true, false] });
  for (const [name, m] of all) {
    const clues = cluesOf(m);
    assert.ok(!clues.length || clues.length > MIN_CLUES, `${name}: pochi indizi`);
    assert.deepEqual(Object.keys(m.clues ?? {}).sort(), [...clues].sort(), `${name}: spiegazioni`);
    for (const pair of [m.from, m.why, ...Object.values(m.clues ?? {}), ...parts(m).map(p => p.text)]) assert.ok(pair.length === 2 && pair.every(s => s.trim()), name);
    for (const c of clues) for (const t of Object.values(texts)) assert.ok(t.hints[c], `${name}: hints.${c}`);
    for (const p of parts(m)) {
      if (p.href) assert.match(new URL(p.href).hostname, /\.example$/, name);
      if (p.type) for (const t of Object.values(texts)) assert.ok(t.types[p.type], name);
      for (const s of p.text) for (const [, d] of s.matchAll(/@([\w.-]+)/g)) assert.match(d, /\.example$/, name);
    }
    for (const h of m.headers ?? []) for (const t of Object.values(texts)) assert.ok(t.headers[h.label], name);
  }
});

test('italiano e inglese hanno gli stessi testi', () => {
  const shape = x => (typeof x === 'string' ? 'testo' : Array.isArray(x) ? x.map(shape) : Object.fromEntries(Object.keys(x).sort().map(k => [k, shape(x[k])])));
  assert.deepEqual(shape(texts.en), shape(texts.it));
  for (const t of Object.values(texts)) for (const v of Object.keys(mails)) assert.ok(t.tutorial.intro[v] && t.owner[v]);
});
