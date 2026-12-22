import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  HINT2_AFTER, SCORE, PICKS, newGame, step, place, score, choose, login, pick, assign, next, canSolve, requestHint,
  tiles, password, query, sqlText, passes, database,
} from './logic.js';
import { STEPS, STAGES, OPTIONS, GRADED, RIGHT_SLOTS, ROWS } from './data.js';
import texts from './texts.js';

const right = id => OPTIONS[id].find(o => o.right).id;
// Completa il passo attuale nel modo giusto.
function solve(g) {
  const s = step(g);
  if (s.kind === 'choose') choose(g, right(s.id));
  if (s.kind === 'login') login(g);
  if (s.kind === 'pick') PICKS.forEach(p => pick(g, p));
  if (s.kind === 'bind') RIGHT_SLOTS.forEach(f => assign(g, f));
}
const at = id => { const g = newGame(); while (step(g).id !== id) { solve(g); next(g); } return g; };
const names = g => ROWS.filter((r, i) => database(g).rows[i]).map(r => r.name);

test('la soluzione passa per tutti i passi e vince a punteggio pieno', () => {
  const g = newGame();
  const seen = [];
  while (!g.won) { seen.push(step(g).id); solve(g); assert.ok(g.done, step(g).id); next(g); }
  assert.deepEqual(seen, STEPS.map(s => s.id));
  assert.equal(score(g), SCORE.start);
});

test('non si va avanti se il passo non è completato, e un passo completato non cambia più', () => {
  const g = newGame();
  next(g);
  assert.equal(g.at, 0);
  const w = at('where');
  choose(w, 'iris');
  assert.equal(choose(w, 'teo'), null);
  assert.equal(w.choice, 'iris');
});

test('ogni scelta ha una sola risposta giusta e le sbagliate si possono correggere', () => {
  for (const [id, list] of Object.entries(OPTIONS)) {
    assert.equal(list.filter(o => o.right).length, 1, id);
    const g = at(id);
    for (const o of list.filter(x => !x.right)) { assert.equal(choose(g, o.id), 'wrong'); assert.ok(!g.done); }
    assert.equal(choose(g, right(id)), 'right');
  }
});

test('i punti si perdono solo nei passi valutati', () => {
  for (const id of Object.keys(OPTIONS)) {
    const wrong = OPTIONS[id].find(o => !o.right);
    if (!wrong) continue;
    const g = at(id);
    choose(g, wrong.id);
    assert.equal(g.errors, GRADED.includes(id) ? 1 : 0, id);
  }
});

test('lezione: le righe che passano sono quelle giuste', () => {
  const rows = (id, choice) => { const g = at(id); choose(g, choice); return names(g); };
  assert.deepEqual(rows('select', 'all'), ['iris', 'marta', 'teo']);
  assert.deepEqual(rows('where', 'iris'), ['iris']);
  assert.deepEqual(rows('where', 'bari'), ['iris', 'teo']);
  assert.deepEqual(rows('logic', 'and'), ['iris']);
  assert.deepEqual(rows('logic', 'or'), ['iris', 'teo']);
  assert.deepEqual(rows('logic', 'true'), ['iris', 'marta', 'teo']);
  for (const c of ['bare', 'open']) { const g = at('quotes'); choose(g, c); assert.equal(database(g).status, 'error'); }
});

test('AND vale prima di OR', () => {
  const c = (op, v) => ({ op, test: () => v });
  assert.ok(passes([c(null, true), c('AND', false), c('OR', true)], {}));
  assert.ok(!passes([c(null, true), c('AND', false), c('OR', false)], {}));
  assert.ok(passes([], {}));
});

test('osserva: solo i pezzi che arrivano dai campi sono giusti', () => {
  const g = at('pick');
  assert.equal(pick(g, 'where'), 'wrong');
  assert.equal(score(g), SCORE.start - SCORE.error);
  assert.equal(pick(g, 'name'), 'right');
  assert.equal(pick(g, 'name'), null);
  assert.ok(!g.done);
  assert.equal(pick(g, 'password'), 'right');
  assert.ok(g.done);
});

test('attacco: la query e la risposta a ogni passo', () => {
  const state = (id, choice) => { const g = at(id); if (choice) choose(g, choice); return [sqlText(g).split('\n')[2], database(g).status, names(g).length]; };
  assert.deepEqual(state('close', 'word'), ['AND password = \'pixel\';', 'ok', 0]);
  assert.deepEqual(state('close', 'quote'), ['AND password = \'\'\';', 'error', 3]);
  assert.deepEqual(state('always', 'or'), ['AND password = \'\' OR 1=1\';', 'pending', 3]);
  assert.deepEqual(state('always', 'false'), ['AND password = \'\' OR 1=2\';', 'pending', 0]);
  assert.deepEqual(state('always', 'and'), ['AND password = \'\' AND 1=1\';', 'pending', 0]);
  assert.deepEqual(state('ignore', 'semicolon').slice(0, 2), ['AND password = \'\' OR 1=1 ;\';', 'error']);
  assert.deepEqual(state('ignore', 'comment'), ['AND password = \'\' OR 1=1 -- \';', 'ready', 3]);
  const g = at('enter');
  assert.equal(database(g).status, 'ready');
  login(g);
  assert.equal(database(g).status, 'ok');
});

test('etichette: dato, comando, ignorato', () => {
  const role = (g, id) => query(g).flat().find(p => p.id === id).role;
  const word = at('close'); choose(word, 'word');
  assert.equal(role(word, 't0'), 'data');
  const g = at('enter');
  assert.deepEqual(['t0', 't1', 't2', 'q4', 'end', 'name'].map(id => role(g, id)), ['command', 'command', 'command', 'ignored', 'ignored', 'data']);
  assert.equal(tiles(g).length, 3);
});

test('difese sbagliate: l\'attacco passa ancora', () => {
  for (const id of ['hide', 'longer']) { const g = at('defend'); choose(g, id); assert.equal(names(g).length, 3); }
});

test('segnaposto: ordine sbagliato si rifà, ordine giusto completa', () => {
  const g = at('bind');
  assert.equal(assign(g, 'password'), 'placed');
  assert.equal(assign(g, 'password'), null);
  assert.equal(assign(g, 'name'), 'wrong');
  assert.deepEqual(g.slots, [null, null]);
  assign(g, 'name');
  assert.equal(assign(g, 'password'), 'right');
});

test('riprova: attacco bloccato, uso normale funziona, password vera mai mostrata', () => {
  const b = at('block'); login(b);
  assert.deepEqual(names(b), []);
  assert.equal(password(b), '\' OR 1=1 --');
  const n = at('normal'); login(n);
  assert.deepEqual(names(n), ['iris']);
  assert.equal(password(n), null);
});

test('suggerimenti: la soluzione si sblocca con gli errori e costa punti', () => {
  const g = at('always');
  requestHint(g); requestHint(g);
  assert.equal(g.hint, 1);
  choose(g, 'and');
  assert.equal(choose(g, 'and'), null, 'la stessa scelta ripetuta non conta');
  assert.equal(g.fails, 1);
  choose(g, 'false');
  assert.equal(g.fails, HINT2_AFTER);
  assert.ok(canSolve(g));
  requestHint(g);
  assert.equal(g.hint, 2);
  assert.equal(score(g), SCORE.start - SCORE.hint);
  g.errors = 1000;
  assert.equal(score(g), SCORE.min);
});

test('il passo sa il suo posto nella fase', () => {
  assert.deepEqual(place(at('ignore')), { n: 3, total: 4 });
});

test('ogni passo, scelta, errore e pezzo di query ha i suoi testi', () => {
  for (const t of Object.values(texts)) {
    for (const s of STAGES) assert.ok(t.stages[s], s);
    for (const s of STEPS) {
      const x = t.steps[s.id];
      assert.ok(x.ask && x.note && x.ok && x.hints.length === 2, s.id);
      for (const o of OPTIONS[s.id] ?? []) if (!o.right) assert.ok(x.why[o.id], `${s.id}.${o.id}`);
      if (s.stage === 'attack' && s.kind === 'choose') for (const o of OPTIONS[s.id]) assert.ok(t.tiles[s.id][o.id]);
      for (const o of OPTIONS[s.id] ?? [{}]) {
        const g = at(s.id);
        if (o.id) choose(g, o.id); else solve(g);
        for (const p of query(g).flat()) if (p.k) assert.ok(t.explain[p.k], `${s.id}: ${p.k}`);
      }
    }
  }
});

test('italiano e inglese hanno gli stessi testi', () => {
  const shape = x => {
    if (typeof x === 'string') { assert.ok(x.trim(), 'testo vuoto'); return 'testo'; }
    return Array.isArray(x) ? x.map(shape) : Object.fromEntries(Object.keys(x).sort().map(k => [k, shape(x[k])]));
  };
  assert.deepEqual(shape(texts.en), shape(texts.it));
});
