import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PHASES, HINT2_AFTER, SCORE, newGame, phaseId, score, valueOf, roles, evaluate, segments, login, pick, toggleTile,
  applyDefence, assign, clearSlot, applyTemplate, relaunch, normalUse, next, hintId, canFullHint, requestHint,
} from './logic.js';
import { TILES, TILE_ORDER, MAX_TILES, SOLUTION, QUERY, ROWS, DEFENCES, RIGHT_DEFENCE, RIGHT_SLOTS } from './data.js';
import texts from './texts.js';

const toAttack = () => { const g = newGame(); login(g); pick(g, 'name'); pick(g, 'password'); next(g); return g; };
const toFix = () => { const g = toAttack(); SOLUTION.forEach(id => toggleTile(g, id)); login(g); next(g); return g; };
const toBuild = () => { const g = toFix(); applyDefence(g, RIGHT_DEFENCE); return g; };
const toRetry = () => { const g = toBuild(); RIGHT_SLOTS.forEach(f => assign(g, f)); applyTemplate(g); next(g); return g; };

test('la soluzione completa passa per tutte le fasi e vince a punteggio pieno', () => {
  const g = toRetry();
  assert.equal(phaseId(g), 'retry');
  relaunch(g); normalUse(g); next(g);
  assert.ok(g.won);
  assert.equal(score(g), SCORE.start);
});

test('non si va avanti se la fase non è completata', () => {
  const g = newGame();
  next(g);
  assert.equal(g.phase, 0);
  assert.equal(pick(g, 'name'), null, 'prima si preme Accedi');
});

test('osserva: solo i pezzi scritti dall\'utente sono giusti', () => {
  for (const p of QUERY.filter(x => !x.user)) {
    const g = newGame(); login(g);
    assert.equal(pick(g, p.id), 'wrong');
    assert.equal(g.errors, 1);
    assert.ok(!g.ready);
  }
  const g = newGame(); login(g);
  assert.equal(pick(g, 'name'), 'right');
  assert.equal(pick(g, 'name'), null, 'lo stesso pezzo conta una volta');
  assert.ok(!g.ready);
});

test('attacca: esito delle combinazioni della specifica', () => {
  const cases = [
    [[], 'plain'], [['word'], 'plain'], [['number'], 'plain'],
    [['always'], 'stillData'], [['comment'], 'stillData'], [['always', 'comment'], 'stillData'],
    [['quote'], 'quoteOnly'], [['word', 'quote'], 'quoteOnly'],
    [['quote', 'always'], 'leftover'], [['quote', 'word'], 'stray'], [['quote', 'always', 'word'], 'stray'],
    [['quote', 'comment'], 'commented'], [['quote', 'comment', 'always'], 'commented'], [['always', 'quote', 'comment'], 'commented'],
    [['quote', 'always', 'comment'], 'success'],
  ];
  for (const [tiles, why] of cases) assert.equal(evaluate(tiles).why, why, tiles.join('+') || 'vuoto');
});

test('attacca: con 3 tessere al massimo la soluzione è una sola', () => {
  const all = [[]];
  for (const list of all) if (list.length < MAX_TILES) for (const id of TILE_ORDER) if (!list.includes(id)) all.push([...list, id]);
  assert.deepEqual(all.filter(l => evaluate(l).why === 'success'), [SOLUTION]);
  for (const l of all) assert.ok(texts.it.why[evaluate(l).why], 'ogni esito ha una spiegazione');
});

test('attacca: i tentativi a vuoto non tolgono punti ma sbloccano il suggerimento', () => {
  const g = toAttack();
  for (let i = 0; i < HINT2_AFTER; i++) login(g);
  assert.equal(score(g), SCORE.start);
  assert.ok(canFullHint(g));
});

test('attacca: le tessere si tolgono e non superano il massimo', () => {
  const g = toAttack();
  TILE_ORDER.forEach(id => toggleTile(g, id));
  assert.equal(g.tiles.length, MAX_TILES);
  toggleTile(g, g.tiles[0]);
  assert.equal(g.tiles.length, MAX_TILES - 1);
});

test('la query mostrata è quella che riceve il database', () => {
  const text = segments(SOLUTION).map(s => (s.line ? ' ' : '') + s.text).join('');
  assert.equal(text, 'SELECT * FROM users WHERE name = \'iris\' AND password = \'\' OR 1=1 --\';');
  assert.equal(valueOf(['word', 'quote']), 'pixel\'');
});

test('etichette: dato, comando, ignorato', () => {
  assert.deepEqual(roles(SOLUTION), ['command', 'command', 'command']);
  assert.deepEqual(roles(['always']), ['data']);
  assert.deepEqual(roles(['word', 'quote', 'always']), ['data', 'command', 'command']);
  assert.deepEqual(roles(['quote', 'comment', 'always']), ['command', 'command', 'ignored']);
  assert.equal(segments(SOLUTION).at(-1).role, 'ignored');
  assert.equal(segments(['quote', 'always']).at(-1).role, 'code');
  assert.equal(segments(['comment']).at(-1).role, 'code', 'tra virgolette -- è solo testo');
});

test('correggi: con le difese sbagliate l\'attacco passa ancora', () => {
  for (const id of DEFENCES.filter(d => d !== RIGHT_DEFENCE)) {
    const g = toFix();
    assert.equal(applyDefence(g, id), 'wrong');
    assert.deepEqual(g.result.rows, ROWS);
    assert.equal(g.errors, 1);
    assert.ok(!g.ready);
    assert.equal(applyDefence(g, RIGHT_DEFENCE), 'right', 'si può riprovare');
  }
});

test('correggi: i campi vanno collegati nell\'ordine dei posti', () => {
  const g = toBuild();
  assert.equal(applyTemplate(g), null, 'posti vuoti');
  assign(g, 'password'); assign(g, 'password'); assign(g, 'name');
  assert.deepEqual(g.slots, ['password', 'name']);
  assert.equal(applyTemplate(g), 'wrong');
  assert.deepEqual(g.slots, [null, null]);
  assign(g, 'name'); clearSlot(g, 0); assign(g, 'name'); assign(g, 'password');
  assert.equal(applyTemplate(g), 'right');
  assert.ok(g.ready);
});

test('riprova: prima l\'attacco, che fallisce, poi l\'uso normale', () => {
  const g = toRetry();
  normalUse(g);
  assert.ok(!g.ready);
  relaunch(g);
  assert.deepEqual(g.result.rows, []);
  normalUse(g);
  assert.equal(g.result.rows.length, 1);
  assert.ok(g.ready);
});

test('suggerimenti: il secondo livello si sblocca con gli errori e toglie punti', () => {
  const g = toFix();
  requestHint(g); requestHint(g);
  assert.equal(g.hint, 1);
  applyDefence(g, 'hide'); applyDefence(g, 'longer');
  requestHint(g);
  assert.equal(g.hint, 2);
  assert.equal(score(g), SCORE.start - SCORE.hint - 2 * SCORE.error);
  applyDefence(g, RIGHT_DEFENCE);
  assert.equal(hintId(g), 'build');
  assert.equal(g.hint, 0);
  g.errors = 1000;
  assert.equal(score(g), SCORE.min);
});

test('ogni fase, tessera e difesa ha i suoi testi', () => {
  for (const t of Object.values(texts)) {
    for (const p of PHASES) assert.ok(t.phases[p] && t.goals[p] && t.hints[p].length === 2, p);
    assert.ok(t.goals.build && t.hints.build.length === 2);
    for (const id of TILE_ORDER) assert.ok(TILES[id] && t.tileNames[id], id);
    for (const id of DEFENCES) assert.ok(t.defences[id].title, id);
  }
});

test('italiano e inglese hanno gli stessi testi', () => {
  const shape = x => {
    if (typeof x === 'string') { assert.ok(x.trim(), 'testo vuoto'); return 'testo'; }
    return Array.isArray(x) ? x.map(shape) : Object.fromEntries(Object.keys(x).sort().map(k => [k, shape(x[k])]));
  };
  assert.deepEqual(shape(texts.en), shape(texts.it));
});
