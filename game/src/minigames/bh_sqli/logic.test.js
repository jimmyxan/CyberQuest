import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  HINT2_AFTER, SCORE, PICKS, newGame, step, place, score, played, tally, stagesOf, choose, send, pick, assign, toggleTile, submit, toggleDefence, confirm,
  setAsk, askCode, next, canSolve, requestHint, query, sqlText, passes, database, site, evaluate,
} from './logic.js';
import { STEPS, LEVELS, OPTIONS, RIGHT_SLOTS, ROWS, COMPOSE, PAIRS, CODE_MAX, MAX_ASKS, ALARM_AFTER } from './data.js';
import texts from './texts.js';

const right = id => OPTIONS[id].find(o => o.right).id;
const half = g => Math.floor((g.lo + g.hi - 1) / 2);
const compose = (g, ids) => { [...g.tiles].forEach(id => toggleTile(g, id)); ids.forEach(id => toggleTile(g, id)); return submit(g); };
// Completa il passo attuale nel modo giusto.
const SOLVE = {
  choose: g => choose(g, right(step(g).id)),
  send,
  pick: g => PICKS.forEach(p => pick(g, p)),
  bind: g => RIGHT_SLOTS.forEach(f => assign(g, f)),
  compose: g => compose(g, COMPOSE[step(g).id].solution),
  pair: g => { PAIRS[step(g).id].right.forEach(d => toggleDefence(g, d)); confirm(g); },
  guess: g => { while (!g.done) { setAsk(g, half(g) - g.ask); askCode(g); } },
};
const solve = g => SOLVE[step(g).kind](g);
const at = (id, opts) => { const g = newGame(opts); while (step(g).id !== id) { solve(g); next(g); } return g; };
const names = g => ROWS.filter((r, i) => database(g).rows[i]).map(r => r.name);
const from = (g, table) => database(g).rows.filter(r => r.from === table).length;

// ----- tutta l'attività -----
test('la soluzione passa per tutti i passi e vince a punteggio pieno', () => {
  const g = newGame();
  const seen = [];
  while (!g.won) { seen.push(step(g).id); solve(g); assert.ok(g.done, step(g).id); next(g); }
  assert.deepEqual(seen, STEPS.map(s => s.id));
  assert.equal(score(g), SCORE.start);
});

test('si può partire da ogni livello', () => {
  for (let level = 1; level <= LEVELS; level++) {
    const g = newGame({ level });
    assert.equal(step(g).level, level);
    while (!g.won) { solve(g); next(g); }
  }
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

test('una mossa di un altro tipo non vale', () => {
  const g = at('union');
  for (const r of [choose(g, 'staff'), send(g), pick(g, 'name'), assign(g, 'name'), toggleDefence(g, 'params'), confirm(g), setAsk(g, 1), askCode(g)]) assert.equal(r, null);
});

test('ogni scelta ha una sola risposta giusta, le sbagliate si correggono e tolgono punti solo nei passi valutati', () => {
  for (const [id, list] of Object.entries(OPTIONS)) {
    assert.equal(list.filter(o => o.right).length, 1, id);
    const g = at(id);
    const wrong = list.filter(x => !x.right);
    for (const o of wrong) { assert.equal(choose(g, o.id).out, 'wrong'); assert.ok(!g.done); }
    assert.equal(tally(g).errors, step(g).graded ? wrong.length : 0, id);
    assert.equal(choose(g, right(id)).out, 'right');
  }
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
  tally(g).errors = 1000;
  assert.equal(score(g), SCORE.min);
});

test('fasi di ogni livello e posto del passo', () => {
  assert.deepEqual(place(at('ignore')), { n: 3, total: 4 });
  assert.deepEqual(place(at('normal2')), { n: 2, total: 2 });
  assert.deepEqual(stagesOf(1), ['lesson', 'observe', 'attack', 'fix', 'retry', 'solo']);
  assert.deepEqual(stagesOf(3), ['observe', 'attack', 'fix', 'retry']);
});

// ----- livello 1 -----
test('lezione: le righe che passano sono quelle giuste', () => {
  const rows = (id, choice) => { const g = at(id); choose(g, choice); return names(g); };
  assert.deepEqual(rows('select', 'all'), ['marta', 'iris', 'teo']);
  assert.deepEqual(rows('where', 'iris'), ['iris']);
  assert.deepEqual(rows('where', 'bari'), ['iris', 'teo']);
  assert.deepEqual(rows('logic', 'and'), ['iris']);
  assert.deepEqual(rows('logic', 'or'), ['iris', 'teo']);
  assert.deepEqual(rows('logic', 'true'), ['marta', 'iris', 'teo']);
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
  assert.equal(pick(g, 'where').out, 'wrong');
  assert.equal(score(g), SCORE.start - SCORE.error);
  assert.equal(pick(g, 'name').why, 'half');
  assert.equal(pick(g, 'name'), null);
  assert.ok(!g.done);
  assert.equal(pick(g, 'password').out, 'right');
});

test('attacco: la query e la risposta a ogni passo', () => {
  const state = (id, choice) => { const g = at(id); choose(g, choice); return [sqlText(g).split('\n')[2], database(g).status, names(g).length]; };
  assert.deepEqual(state('close', 'word'), ['AND password = \'pixel\';', 'ok', 0]);
  assert.deepEqual(state('close', 'quote').slice(0, 2), ['AND password = \'\'\';', 'error']);
  assert.deepEqual(state('always', 'or'), ['AND password = \'\' OR 1=1\';', 'pending', 3]);
  assert.deepEqual(state('always', 'false'), ['AND password = \'\' OR 1=2\';', 'pending', 0]);
  assert.deepEqual(state('always', 'and'), ['AND password = \'\' AND 1=1\';', 'pending', 0]);
  assert.deepEqual(state('ignore', 'semicolon').slice(0, 2), ['AND password = \'\' OR 1=1 ;\';', 'error']);
  assert.deepEqual(state('ignore', 'comment'), ['AND password = \'\' OR 1=1 -- \';', 'ready', 3]);
  const g = at('enter');
  assert.equal(site(g).out, null);
  send(g);
  assert.deepEqual(site(g).out, { key: 'welcome', ok: true, name: 'marta' });
});

test('etichette: dato, comando, ignorato', () => {
  const role = (g, id) => query(g).flat().find(p => p.id === id).role;
  const word = at('close'); choose(word, 'word');
  assert.equal(role(word, 't0'), 'data');
  const alone = at('close'); choose(alone, 'quote');
  assert.equal(role(alone, 't0'), 'data', 'da sola la virgoletta non chiude ancora il testo');
  const two = at('always'); choose(two, 'or');
  assert.equal(role(two, 't0'), 'command');
  const g = at('enter');
  assert.deepEqual(['t0', 't1', 't2', 'q4', 'end', 'name'].map(id => role(g, id)), ['command', 'command', 'command', 'ignored', 'ignored', 'data']);
});

test('difese sbagliate: l\'attacco passa ancora', () => {
  for (const id of ['hide', 'longer']) { const g = at('defend'); choose(g, id); assert.equal(names(g).length, 3); }
  for (const id of ['double', 'short']) { const g = at('soloFix'); choose(g, id); assert.deepEqual(database(g).rows, [true, true, true]); }
  const g = at('soloFix'); choose(g, 'params');
  assert.deepEqual(database(g).rows, [false, false, false]);
});

test('difese del livello 1: l\'attacco riparte e si vede', () => {
  const g = at('defend');
  assert.equal(database(g).replay, undefined);
  choose(g, 'hide');
  assert.deepEqual(database(g).replay, { key: 'passed', out: { key: 'welcome', name: 'marta' } });
  choose(g, 'params');
  assert.equal(database(g).status, 'waiting');
  next(g);
  assert.equal(database(g).status, 'waiting');
  solve(g);
  assert.equal(database(g).replay.key, 'blocked');
  assert.equal(site(g).out.key, 'denied');
});

test('le difese rilanciano l\'attacco del giocatore, e il campo più corto lo contiene sempre', () => {
  const s = at('solo'); compose(s, ['word', 'quote', 'or', 'comment']); next(s);
  assert.match(sqlText(s), /'A10' OR 1=1 --/);
  const u = at('union'); compose(u, ['word', 'quote', 'union', 'staff2', 'comment']);
  assert.deepEqual([from(u, 'documents'), from(u, 'staff')], [0, 3]);
  next(u);
  assert.match(sqlText(u), /%Mappe' UNION/);
  const { tiles, max } = COMPOSE.solo;
  const all = [[]];
  for (const l of all) if (l.length < max) for (const o of tiles) if (!l.includes(o.id)) all.push([...l, o.id]);
  for (const l of all.filter(x => evaluate('solo', x).why === 'success')) {
    const g = at('solo'); compose(g, l);
    assert.ok(site(g).fields[0].value.length <= 20, site(g).fields[0].value);
  }
});

test('punteggio per livello, e livelli giocati', () => {
  const g = newGame({ level: 2 });
  while (!g.won) { if (step(g).id === 'table') choose(g, 'staff'); solve(g); next(g); }
  assert.deepEqual(played(g), [2, 3, 4]);
  assert.deepEqual(played(g).map(n => score(g, n)), [SCORE.start - SCORE.error, SCORE.start, SCORE.start]);
  const last = newGame({ level: LEVELS });
  while (!last.won) { solve(last); next(last); }
  assert.deepEqual(played(last), [LEVELS]);
});

test('segnaposto: ordine sbagliato si rifà, ordine giusto completa', () => {
  const g = at('bind');
  assert.equal(assign(g, 'password').why, 'half');
  assert.equal(assign(g, 'password'), null);
  assert.equal(assign(g, 'name').out, 'wrong');
  assert.deepEqual(g.slots, [null, null]);
  assign(g, 'name');
  assert.equal(assign(g, 'password').out, 'right');
});

test('riprova: attacco bloccato, uso normale funziona, password vera mai mostrata', () => {
  const b = at('block'); send(b);
  assert.deepEqual(names(b), []);
  assert.equal(site(b).fields[1].value, '\' OR 1=1 --');
  const n = at('normal'); send(n);
  assert.deepEqual(names(n), ['iris']);
  assert.equal(site(n).out.name, 'iris');
  assert.equal(site(n).fields[1].value, null);
  assert.ok(database(n).data.every(r => r.password === null));
});

test('prova senza guida: gli esiti delle tessere', () => {
  const why = (...ids) => evaluate('solo', ids).why;
  assert.equal(why(), 'empty');
  assert.equal(why('word'), 'normal');
  assert.equal(why('or'), 'inside');
  assert.equal(why('quote', 'word', 'comment'), 'stray');
  assert.equal(why('quote', 'or'), 'leftover');
  assert.equal(why('quote'), 'escaped');
  assert.equal(why('word', 'quote'), 'escaped');
  assert.equal(why('quote', 'comment'), 'few');
  assert.equal(why('word', 'quote', 'comment'), 'few');
  assert.equal(why('quote', 'false', 'comment'), 'few');
  assert.equal(why('quote', 'or', 'comment'), 'success');
  assert.equal(why('word', 'quote', 'or', 'comment'), 'success');
});

// ----- tessere libere -----
test('le tessere si mettono, si tolgono e hanno un massimo', () => {
  const g = at('solo');
  const { max, tiles } = COMPOSE.solo;
  tiles.slice(0, max).forEach(o => assert.ok(toggleTile(g, o.id)));
  assert.equal(toggleTile(g, tiles[max].id), null);
  assert.ok(toggleTile(g, tiles[0].id));
  assert.equal(g.tiles.length, max - 1);
  assert.equal(submit(g).out, 'wrong');
  assert.equal(submit(g), null, 'la stessa query inviata due volte non conta');
  assert.equal(tally(g).errors, 0, 'in attacco non si perdono punti');
});

test('si vince solo se l\'obiettivo è raggiunto davvero', () => {
  for (const [id, { tiles, max }] of Object.entries(COMPOSE)) {
    const all = [[]];
    for (const l of all) if (l.length < max) for (const o of tiles) if (!l.includes(o.id)) all.push([...l, o.id]);
    for (const l of all) {
      const r = evaluate(id, l);
      const goal = !r.error && (id === 'solo' ? r.rows.length === 3 : r.rows.some(x => x.from === 'staff'));
      assert.equal(r.why === 'success', goal, `${id}: ${l}`);
      for (const t of Object.values(texts)) assert.ok(r.why === 'success' || t.steps[id].why[r.why], r.why);
    }
  }
});

// ----- livello 2 -----
test('catalogo: esiti dell\'attacco', () => {
  const why = (...ids) => evaluate('union', ids).why;
  assert.equal(why('union', 'staff2'), 'inside');
  assert.equal(why('quote', 'union', 'orders', 'comment'), 'columns');
  assert.equal(why('quote', 'union', 'staff1', 'comment'), 'columns');
  assert.equal(why('quote', 'union', 'staff2'), 'leftover');
  assert.equal(why('quote', 'staff2', 'union', 'comment'), 'order');
  assert.equal(why('quote', 'comment'), 'noUnion');
  assert.equal(why('word', 'quote', 'union', 'staff2', 'comment'), 'success');
  assert.equal(why('quote', 'union', 'staff2', 'word', 'comment'), 'success', 'Mappe è un alias di staff');
  const g = at('union'); solve(g);
  assert.equal(from(g, 'staff'), 3);
});

test('catalogo: effetto di ogni difesa e coppia giusta', () => {
  const g = at('defend2');
  assert.equal(from(g, 'staff'), 3);
  assert.equal(toggleDefence(g, 'filter').why, 'filter');
  assert.equal(from(g, 'staff'), 3);
  assert.match(sqlText(g), / union SELECT/);
  assert.equal(confirm(g), null, 'ne servono due');
  toggleDefence(g, 'least');
  assert.equal(toggleDefence(g, 'params'), null, 'non più di due');
  assert.equal(database(g).status, 'error');
  assert.equal(confirm(g).why, 'noParams');
  toggleDefence(g, 'least'); toggleDefence(g, 'params');
  assert.equal(confirm(g).why, 'onlyParams');
  toggleDefence(g, 'filter'); toggleDefence(g, 'least');
  assert.equal(confirm(g).out, 'right');
  assert.equal(tally(g).errors, 2);
  const b = at('block2'); send(b);
  assert.equal(database(b).rows.length, 0);
  const n = at('normal2'); send(n);
  assert.deepEqual(database(n).rows.map(r => r.row[0]), ['L\'isola dei fari']);
});

// ----- livello 3 -----
test('il codice si trova sempre in 7 domande dimezzando, per ogni valore', () => {
  for (let code = 1; code <= CODE_MAX; code++) {
    const g = newGame({ level: 3, random: () => (code - 0.5) / CODE_MAX });
    assert.equal(g.code, code);
    send(g); next(g); solve(g);
    assert.equal(g.lo, code);
    assert.ok(g.asks.length <= 7, `${code}: ${g.asks.length}`);
  }
});

test('domande inutili non si consumano; finite le domande si ricomincia', () => {
  const g = at('guess', { random: () => 0.995 });
  assert.equal(setAsk(g, -1000).out, 'info');
  assert.equal(g.ask, 1);
  for (let i = 1; i <= MAX_ASKS; i++) {
    const r = askCode(g);
    if (i === 1) { assert.equal(r.why, 'yes'); assert.equal(askCode(g).why, 'useless'); assert.equal(g.asks.length, 1); }
    if (i === MAX_ASKS) assert.deepEqual(r, { out: 'wrong', why: 'over' });
    setAsk(g, 1);
  }
  assert.deepEqual([g.asks.length, g.lo, g.hi, g.fails, tally(g).errors], [0, 1, CODE_MAX, 1, 0]);
});

test('pagina muta: effetto di ogni difesa', () => {
  const state = (...ids) => { const g = at('defend3'); ids.forEach(d => toggleDefence(g, d)); const d = database(g); return [d.status, d.alarm]; };
  assert.deepEqual(state(), ['found', false]);
  assert.deepEqual(state('same'), ['foundTime', false]);
  assert.deepEqual(state('longer'), ['foundLong', false]);
  assert.deepEqual(state('limit'), ['slow', true]);
  assert.deepEqual(state('params'), ['blocked', false]);
  assert.deepEqual(state('params', 'limit'), ['blocked', true]);
  const g = at('block3'); send(g);
  const d = database(g);
  assert.ok(d.alarm && d.asks.length === ALARM_AFTER && d.asks.every(a => !a.yes));
  const n = at('normal3'); send(n);
  assert.equal(site(n).out.key, 'valid');
});

test('il limite ferma l\'attacco prima del codice, e la replica ha sempre 5 richieste diverse', () => {
  for (let code = 1; code <= CODE_MAX; code++) {
    const g = newGame({ level: 3, random: () => (code - 0.5) / CODE_MAX });
    send(g); next(g);
    // Fortuna massima: una o due domande bastano.
    for (const n of [code - 1, code]) if (n > 0 && n < CODE_MAX) { setAsk(g, n - g.ask); askCode(g); }
    assert.ok(g.done && g.asks.length <= 2);
    next(g);
    toggleDefence(g, 'limit');
    const d = database(g);
    assert.equal(d.asks.length, ALARM_AFTER);
    assert.ok(d.lo < d.hi && d.lo <= code && code <= d.hi, String(code));
    toggleDefence(g, 'params');
    assert.equal(new Set(database(g).asks.map(a => a.n)).size, ALARM_AFTER);
    assert.deepEqual(database(g).asks.slice(0, g.asks.length).map(a => a.n), g.asks.map(a => a.n));
  }
});

// ----- livello 4 -----
test('revisione: consiglio giusto e permessi dell\'account per ogni pagina', () => {
  assert.deepEqual(STEPS.filter(s => s.level === 4).map(s => right(s.id)), ['params', 'fine', 'list', 'params', 'least']);
  for (const s of STEPS.filter(x => x.level === 4)) {
    const g = at(s.id);
    const pasted = query(g).flat().some(p => p.role === 'pasted');
    assert.equal(pasted, ['params', 'list'].includes(right(s.id)), s.id);
    assert.equal(database(g).write.includes('*'), right(s.id) === 'least', s.id);
  }
});

// ----- testi -----
test('ogni passo, scelta, errore e pezzo di query ha i suoi testi', () => {
  for (const t of Object.values(texts)) {
    assert.equal(t.levels.length, LEVELS);
    assert.equal(t.recaps.length, LEVELS - 1);
    const check = (g, id) => {
      for (const p of query(g).flat()) { if (p.k) assert.ok(t.explain[p.k], `${id}: ${p.k}`); if (p.role !== 'code' && p.role !== 'slot') assert.ok(t.roles[p.role]); if (p.insert) assert.ok(t.inserts[p.insert]); }
      const d = database(g);
      assert.ok(t.db[d.status], `${id}: ${d.status}`);
      if (d.replay) assert.ok(t.replay[d.replay.key] && t.outs[d.replay.out.key]);
      const page = site(g);
      if (!page) return;
      assert.ok(t.buttons[page.button] && page.fields.every(f => t.fields[f.label]), id);
      if (page.out) assert.ok(t.outs[page.out.key], page.out.key);
    };
    for (const s of STEPS) {
      const x = t.steps[s.id];
      assert.ok(t.stages[s.stage], s.stage);
      assert.ok(x.ask && x.note && x.ok && x.hints.length === 2, s.id);
      const cards = t.cards[s.id] ?? t.cards.review;
      for (const o of OPTIONS[s.id] ?? []) {
        if (!o.right) assert.ok(x.why[o.id], `${s.id}.${o.id}`);
        if (s.left === 'cards') assert.ok(cards[o.id].title && cards[o.id].text);
        if (s.left === 'site') assert.ok(t.tiles[s.id][o.id]);
        const g = at(s.id); choose(g, o.id); check(g, s.id);
      }
      for (const d of PAIRS[s.id]?.list ?? []) {
        assert.ok(cards[d].title && x.why[d], d);
        const g = at(s.id); toggleDefence(g, d); check(g, s.id);
      }
      if (s.kind === 'pair') assert.ok(x.why.onlyParams && x.why.noParams);
      if (s.kind === 'guess') for (const k of ['yes', 'no', 'useless', 'over']) assert.ok(x.why[k]);
      if (s.kind === 'pick' || s.kind === 'bind') assert.ok(x.why.half && x.why.wrong);
      const g = at(s.id); check(g, s.id); solve(g); check(g, s.id);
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
