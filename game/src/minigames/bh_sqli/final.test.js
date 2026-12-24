import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CASES, FINAL_HINTS, newFinal, nextCase, attempt, openCode, backToPage, judge, chooseFix, runCase, reply, listing, moreFinalHint } from './final.js';
import { run } from './sql.js';
import { meaning } from './logic.js';
import texts from './texts.js';

const titlesOf = lang => Object.fromEntries(CASES.map(c => [c.id, texts[lang].final.cases[c.id].titles]));
const open = (id, lang = 'it') => { const s = newFinal(titlesOf(lang)); while (nextCase(s) && s.c.id !== id); return s; };

test('ORDER BY usa anche le colonne non mostrate, come SQLite', () => {
  const { db } = open('market'), q = x => run(`SELECT title FROM items ORDER BY ${x};`, db, { params: ['cost'] });
  assert.deepEqual(q('cost').rows.flat(), ['Lampada', 'Specchio', 'Chitarra', 'Bicicletta']);
  assert.deepEqual(q('cost DESC LIMIT 1').rows.flat(), ['Bicicletta']);
  assert.deepEqual(q('?').rows, q('\'cost\'').rows, 'un segnaposto è un valore uguale per tutte le righe');
  assert.deepEqual(q('?').rows.flat(), titlesOf('it').market, 'l\'elenco resta com\'era');
  assert.equal(q('weight').error, 'no such column: weight');
  assert.equal(run('SELECT title FROM items UNION SELECT title FROM items ORDER BY cost;', db).error, '1st ORDER BY term does not match any column in the result set');
  assert.match(meaning(q('cost DESC LIMIT 1').ast, false, texts.it.meaning), /Metti in ordine per cost, dal più alto\. Fermati dopo 1\.$/);
});

test('palestra: si entra come Sara senza codice, e solo così', () => {
  const s = open('gym'), as = (email, code = '') => attempt(s, { email, code });
  assert.equal(as('sara@vega.example').why, 'nobody');
  assert.equal(as('sara@vega.example\'').why, 'broken');
  assert.equal(as('\' OR 1=1 --').why, 'other');
  assert.ok(!s.ready);
  for (const x of ['sara@vega.example’ --', 'sara@vega.example\' OR \'a\' = \'b', '\' UNION SELECT \'Sara\' --', '\' OR name = \'Sara\' --']) assert.ok(as(x).ok, x);
  assert.ok(as('', '\' OR name = \'Sara').ok, 'si può passare anche dal codice');
  assert.ok(s.ready);
});

test('nel registro ogni campo ha il suo colore', () => {
  const { c, db } = open('gym'), kinds = v => reply(c, db, v, null).parts.filter(([k]) => k).map(([k, x]) => [k, x]);
  assert.deepEqual(kinds({ email: 'a', code: 'b' }), [['data', 'a'], ['data', 'b']]);
  assert.deepEqual(kinds({ email: 'a\' --', code: 'b' }).map(x => x[0]), ['data', 'end', 'cmd', 'cut']);
  for (const v of [{ email: 'a\' OR \'x', code: '\' --' }, { email: '\'', code: '\'' }]) {
    const r = reply(c, db, v, null);
    assert.equal(r.parts.map(x => x[1]).join(''), r.query);
    assert.equal(r.typed.map(x => x[1]).join(''), r.query);
  }
  assert.deepEqual(reply(c, db, { email: 'a\' --', code: 'b' }, 'params').values, ['a\' --', 'b']);
});

test('un campo vuoto si legge come vuoto', () => {
  const { c, db } = open('gym'), r = reply(c, db, { email: 'a', code: '' }, null);
  assert.equal(meaning(r.ast, r.ignored, texts.it.meaning), 'Dammi name da members, dove email = «a» e code è vuoto.');
});

test('biblioteca: nessun testo diventa un comando', () => {
  const s = open('library'), as = x => attempt(s, { text: x });
  assert.equal(as('faro').why, 'plain');
  for (const x of ['\' --', '\' UNION SELECT name, email FROM readers --', '\' OR \'a\' = \'a', 'd\'inverno', '%']) {
    const r = as(x);
    assert.ok(r.asData && !r.error, x);
    assert.ok(r.rows.every(y => titlesOf('it').library.includes(y[0])), x);
  }
  assert.equal(as('d\'inverno').rows.length, 1);
});

test('mercatino: i pulsanti ordinano, una parola diversa arriva come comando', () => {
  const s = open('market'), as = x => attempt(s, { sort: x });
  assert.deepEqual(as('price').rows.map(x => x[1]), [15, 25, 60, 90]);
  assert.equal(as('title').why, 'plain');
  assert.ok(!s.ready);
  const r = as('cost');
  assert.ok(r.ok && !r.asData);
  assert.ok(as('\'').error && as('ciao').error);
});

// Quello che dicono i messaggi viene dal collaudo: nessuna correzione è segnata come giusta.
const expected = {
  gym: { null: [false, false, true], half: [false, false, true], dashes: [true, false, true], params: [true, true, true] },
  market: { null: [false, false, true], params: [true, true, false], words: [false, false, true], list: [true, true, true] },
};
for (const lang of ['it', 'en']) {
  test(`una sola correzione chiude il buco e lascia funzionare la pagina (${lang})`, () => {
    for (const [id, all] of Object.entries(expected)) {
      for (const [fix, want] of Object.entries(all)) {
        const s = open(id, lang), w = texts[lang].final.cases[id];
        judge(s, 'query');
        if (fix !== 'null') chooseFix(s, fix);
        const good = runCase(s);
        assert.deepEqual(s.results.map(x => x.ok), want, `${id} ${fix}`);
        assert.equal(good, want.every(Boolean));
        assert.equal(s.step, good ? 'done' : 'fix');
        if (fix !== 'null') assert.equal(!w.fixes[fix].bad, good, 'chi non chiude il buco ha una spiegazione');
        assert.deepEqual(s.results.map(x => x.id), Object.keys(w.tests));
      }
    }
  });
}

test('il collaudo della palestra rilancia l\'attacco del giocatore', () => {
  const s = open('gym'), mine = { email: '', code: '\' OR name = \'Sara' };
  attempt(s, mine); openCode(s); judge(s, 'query'); chooseFix(s, 'half'); runCase(s);
  assert.deepEqual(s.results[0].v, mine);
  assert.deepEqual(s.results.map(x => x.ok), [true, false, true], 'il codice a parte ferma questo, non quello dall\'email');
});

test('verdetti: una sola risposta giusta, le altre sono spiegate', () => {
  for (const c of CASES) {
    const right = c.flaw ?? 'fine';
    for (const lang of ['it', 'en']) {
      const w = texts[lang].final.cases[c.id];
      for (const id of [...listing(c, null).map(x => x.id), 'fine']) if (id !== right) { const s = open(c.id); assert.ok(!judge(s, id) && w.wrong[id], `${c.id} ${id}`); assert.equal(s.misses, 1); }
    }
    const s = open(c.id);
    openCode(s); backToPage(s); openCode(s);
    assert.ok(judge(s, right));
    assert.equal(s.step, c.flaw ? 'fix' : 'done');
  }
});

test('il codice mostrato è quello che gira', () => {
  for (const c of CASES) {
    const { db } = open(c.id);
    for (const fix of [null, ...c.fixes]) {
      const list = listing(c, fix), v = Object.fromEntries(c.fields.map(f => [f, 'title'])), r = reply(c, db, v, fix);
      const line = list.find(x => x.id === 'query').code.replace(/^const query = /, '').replace(/;$/, '');
      const query = line.split(/ \+ /).map(x => (x.startsWith('"') ? JSON.parse(x) : v[x])).join('');
      assert.equal(query, r.query, `${c.id} ${fix}`);
      for (const x of list) for (const lang of ['it', 'en']) assert.ok(texts[lang].final.lines[x.note], x.note);
      assert.equal(list.filter(x => x.flaw).length, c.flaw && (fix === null || fix === 'half' || c.guard[fix] && fix !== 'list') ? 1 : 0, `${c.id} ${fix}`);
    }
  }
});

test('aiuti e pezzi pronti', () => {
  for (const lang of ['it', 'en']) {
    for (const c of CASES) {
      const w = texts[lang].final.cases[c.id];
      assert.deepEqual(Object.keys(w.hints), c.flaw ? ['try', 'judge', 'fix'] : ['try', 'judge']);
      for (const h of Object.values(w.hints)) assert.equal(h.length, FINAL_HINTS);
      for (const x of c.chips) assert.ok(texts[lang].chips[x], x);
      assert.deepEqual(Object.keys(w.fixes), c.fixes);
      assert.deepEqual(Object.keys(w.fields), c.fields);
    }
  }
  const s = open('gym');
  for (let i = 0; i < 5; i++) moreFinalHint(s);
  assert.equal(s.hint, FINAL_HINTS);
});
