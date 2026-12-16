// Test della logica di mg_worm: le tabelle della specifica (docs/malwaregroove_worm.md) diventano controlli.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LEVELS, MAX_STARS, newRun, status, linksOf, threatened, checkPatch, checkCut, playTurn, starsFor,
  isUnlocked, progress, keepBest, isSummaryRight, isQuizRight, shuffledOrder,
} from './logic.js';
import texts from './texts.js';

const [L1, L2, L3] = LEVELS;
const patch = id => ({ type: 'patch', id });
const cut = id => ({ type: 'cut', id });

// Gioca le azioni in ordine (null = Avanza turno), poi avanza senza intervenire fino alla fine.
// Restituisce la partita finale e i nuovi infetti di ogni turno.
function simulate(level, actions = []) {
  let run = newRun(level);
  const turns = [];
  for (const a of actions) {
    run = playTurn(level, run, a);
    turns.push(run.newly);
    if (run.over) return { run, turns };
  }
  while (!run.over) {
    run = playTurn(level, run);
    turns.push(run.newly);
    assert.ok(turns.length < 20, 'la simulazione non finisce');
  }
  return { run, turns };
}
const sorted = a => [...a].sort();

// ---------- stato iniziale ----------
test('stato iniziale dei tre livelli', () => {
  assert.deepEqual(newRun(L1).infected, ['A']);
  assert.deepEqual(newRun(L2).infected, ['A', 'B']);
  assert.deepEqual(newRun(L3).infected, ['A', 'B']);
  for (const l of LEVELS) assert.equal(status(l, newRun(l), 'D'), 'patched');
  assert.equal(status(L3, newRun(L3), 'switch'), 'nopatch');
  assert.equal(status(L1, newRun(L1), 'B'), 'vulnerable');
  assert.deepEqual(LEVELS.map(l => l.budget), [2, 2, 3]);
  assert.deepEqual(linksOf(L1, 'B'), ['A-B', 'B-C', 'B-E']);
  assert.deepEqual(linksOf(L3, 'switch'), ['C-switch', 'E-switch', 'F-switch', 'switch-G', 'switch-H']);
  assert.throws(() => status(L1, newRun(L1), 'Z'), /nodo sconosciuto/);
});

// ---------- propagazione senza interventi ----------
test('livello 1 senza interventi: B, poi C ed E, poi il Server', () => {
  const { run, turns } = simulate(L1);
  assert.deepEqual(turns, [['B'], ['C', 'E'], ['server']]);
  assert.ok(run.lost);
  assert.equal(starsFor(L1, run), 0);
});

test('livello 2 senza interventi: C ed E, poi F e il Server', () => {
  const { run, turns } = simulate(L2);
  assert.deepEqual(turns, [['C', 'E'], ['F', 'server']]);
  assert.ok(run.lost);
});

test('livello 3 senza interventi: C, E; F, Switch; G, H; Server', () => {
  const { run, turns } = simulate(L3);
  assert.deepEqual(turns, [['C', 'E'], ['F', 'switch'], ['G', 'H'], ['server']]);
  assert.ok(run.lost);
});

// ---------- soluzioni e stelle ----------
test('livello 1: patch su B o isolamento di A–B al primo turno = 3 stelle, il Worm resta in A', () => {
  for (const a of [patch('B'), cut('A-B')]) {
    const { run, turns } = simulate(L1, [a]);
    assert.deepEqual(turns, [[]]);
    assert.deepEqual(run.infected, ['A']);
    assert.equal(starsFor(L1, run), 3);
  }
});

test('livello 1: 2 stelle con al massimo 3 infetti, 1 stella con il Server salvo', () => {
  // turno 1 libero (B), poi isolo B–C: il Worm prende solo E → infetti A, B, E → 2 stelle
  let r = simulate(L1, [null, cut('B-C')]).run;
  assert.deepEqual(sorted(r.infected), ['A', 'B', 'E']);
  assert.equal(starsFor(L1, r), 2);
  // B e C infetti, poi isolo C–Server: infetti A, B, C, E = 4 → 1 stella
  r = simulate(L1, [null, null, cut('C-server')]).run;
  assert.deepEqual(sorted(r.infected), ['A', 'B', 'C', 'E']);
  assert.ok(!r.lost);
  assert.equal(starsFor(L1, r), 1);
});

test('livello 2: patch su E, poi patch su F o isolamento di C–F = 3 stelle (A, B, C)', () => {
  for (const second of [patch('F'), cut('C-F')]) {
    const { run, turns } = simulate(L2, [patch('E'), second]);
    assert.deepEqual(turns[0], ['C']);
    assert.deepEqual(sorted(run.infected), ['A', 'B', 'C']);
    assert.equal(starsFor(L2, run), 3);
  }
});

test('livello 2: la trappola dell\'anello (B–E isolato, poi nulla) perde al quarto turno', () => {
  const { run, turns } = simulate(L2, [cut('B-E')]);
  assert.deepEqual(turns, [['C'], ['F'], ['E'], ['server']]);
  assert.ok(run.lost);
});

test('livello 2: 2 stelle con 4 infetti', () => {
  // patch su E, poi Avanza (C e F), poi nulla da raggiungere: E aggiornato, Server dietro E
  const { run } = simulate(L2, [patch('E'), null]);
  assert.deepEqual(sorted(run.infected), ['A', 'B', 'C', 'F']);
  assert.equal(starsFor(L2, run), 2);
});

test('livello 3: le due soluzioni da 3 stelle', () => {
  let { run } = simulate(L3, [patch('E'), cut('C-switch'), cut('F-switch')]);
  assert.deepEqual(sorted(run.infected), ['A', 'B', 'C', 'F']);
  assert.equal(starsFor(L3, run), 3);
  ({ run } = simulate(L3, [patch('C'), cut('E-switch'), cut('F-switch')]));
  assert.deepEqual(sorted(run.infected), ['A', 'B', 'E', 'F']);
  assert.equal(starsFor(L3, run), 3);
});

test('livello 3: segmentazione (i tre collegamenti verso lo Switch) = 2 stelle con 5 uffici infetti', () => {
  const { run } = simulate(L3, [cut('C-switch'), cut('E-switch'), cut('F-switch')]);
  assert.deepEqual(sorted(run.infected), ['A', 'B', 'C', 'E', 'F']);
  assert.equal(starsFor(L3, run), 2);
});

test('livello 3: la trappola (B–E isolato) fa raggiungere la Zona Archivio', () => {
  const { run } = simulate(L3, [cut('B-E'), cut('C-switch'), cut('F-switch')]);
  assert.ok(run.infected.includes('switch'));
  assert.ok(run.lost);
});

test('livello 3: 1 stella se lo Switch cade ma il Server resta salvo', () => {
  // Switch infetto al turno 2; poi patch su G e H in tempo: il Server non è più raggiungibile
  const { run } = simulate(L3, [null, patch('G'), patch('H')]);
  assert.ok(run.infected.includes('switch'));
  assert.ok(!run.lost);
  assert.equal(starsFor(L3, run), 1);
});

test('livello 3: nessuna soluzione con meno di 4 infetti (ricerca su tutte le partite)', () => {
  let best = Infinity;
  const explore = run => {
    if (run.over) { if (!run.lost) best = Math.min(best, run.infected.length); return; }
    const moves = [null,
      ...L3.nodes.map(n => patch(n.id)).filter(a => checkPatch(L3, run, a.id) === 'ok'),
      ...L3.links.map(l => cut(`${l[0]}-${l[1]}`)).filter(a => checkCut(L3, run, a.id) === 'ok')];
    for (const a of moves) explore(playTurn(L3, run, a));
  };
  explore(newRun(L3));
  assert.equal(best, 4);
});

// ---------- limiti degli strumenti ----------
test('patch rifiutata su infetti, Switch, nodi già aggiornati; interventi finiti', () => {
  const run = newRun(L3);
  assert.equal(checkPatch(L3, run, 'A'), 'infected');
  assert.equal(checkPatch(L3, run, 'switch'), 'nopatch');
  assert.equal(checkPatch(L3, run, 'D'), 'patched');
  assert.equal(checkPatch(L3, run, 'C'), 'ok');
  assert.throws(() => playTurn(L3, run, patch('A')), /non permesso: infected/);
  assert.throws(() => playTurn(L3, run, { type: 'boh', id: 'A' }), /azione sconosciuta/);

  let r = playTurn(L1, newRun(L1), cut('B-C'));       // B infetto
  r = playTurn(L1, r, cut('B-E'));                     // interventi finiti, il Worm è chiuso in B
  assert.ok(r.over);
  assert.equal(checkCut(L1, r, 'C-server'), 'over');
  assert.throws(() => playTurn(L1, r), /già finita/);

  // tre interventi sprecati nel livello 3: finiti gli interventi, ma il Worm ha ancora strada
  r = playTurn(L3, newRun(L3), cut('A-D'));
  assert.equal(checkCut(L3, r, 'A-D'), 'cut');
  r = playTurn(L3, playTurn(L3, r, cut('A-B')), cut('B-C'));
  assert.equal(r.used, 3);
  assert.ok(!r.over);
  assert.equal(checkPatch(L3, r, 'server'), 'noBudget');
  assert.equal(checkCut(L3, r, 'G-server'), 'noBudget');
  assert.throws(() => checkCut(L3, r, 'A-Z'), /collegamento sconosciuto/);
});

test('la patch non guarisce: un nodo infetto resta infetto, lo Switch si infetta come un vulnerabile', () => {
  const r = playTurn(L3, playTurn(L3, newRun(L3)), null);
  assert.equal(status(L3, r, 'switch'), 'infected');
  assert.equal(checkPatch(L3, r, 'switch'), 'infected');
  assert.deepEqual(threatened(L3, r), ['G', 'H']);
});

test('le stelle si calcolano solo a simulazione finita', () => {
  assert.throws(() => starsFor(L1, newRun(L1)), /non finita/);
});

// ---------- progressione ----------
test('livelli sbloccati con almeno una stella nel precedente, tutti se già completata', () => {
  assert.ok(isUnlocked(0, [0, 0, 0], false));
  assert.ok(!isUnlocked(1, [0, 0, 0], false));
  assert.ok(isUnlocked(1, [1, 0, 0], false));
  assert.ok(!isUnlocked(2, [3, 0, 0], false));
  assert.ok(isUnlocked(2, [0, 0, 0], true));
});

test('verifica finale: almeno 6 stelle e tutti e tre i livelli completati', () => {
  assert.equal(MAX_STARS, 9);
  const open = best => progress(best).quizOpen;
  // esempi della specifica
  assert.ok(!open([1, 1, 1]));
  assert.ok(!open([2, 2, 1]));
  assert.ok(open([2, 2, 2]));
  assert.ok(open([3, 2, 1]));
  // precisazione: 6 stelle non bastano se manca un livello
  assert.ok(!open([3, 3, 0]));
  assert.deepEqual(progress([3, 3, 0]), { total: 6, missingLevels: [2], missingStars: 0, quizOpen: false });
  assert.deepEqual(progress([1, 1, 1]), { total: 3, missingLevels: [], missingStars: 3, quizOpen: false });
  assert.deepEqual(progress([0, 0, 0]).missingLevels, [0, 1, 2]);
});

test('rigiocare un livello non fa perdere stelle', () => {
  assert.deepEqual(keepBest([2, 1, 0], 0, 1), [2, 1, 0]);
  assert.deepEqual(keepBest([2, 1, 0], 1, 3), [2, 3, 0]);
  assert.deepEqual(keepBest([2, 1, 0], 2, 0), [2, 1, 0]);
});

// ---------- domande ----------
test('risposte giuste delle domande di riepilogo e della verifica finale', () => {
  const it = texts.it;
  const right = (lvl, i) => it.levels[lvl].summary.options[i];
  assert.equal(right(0, [0, 1, 2, 3].find(i => isSummaryRight(0, i))), 'A–B');
  assert.match(right(1, [0, 1, 2, 3].find(i => isSummaryRight(1, i))), /E/);
  assert.equal(right(2, [0, 1, 2, 3].find(i => isSummaryRight(2, i))), '3');
  it.levels.forEach((l, lvl) => assert.equal(l.summary.options.filter((_, i) => isSummaryRight(lvl, i)).length, 1));
  it.quiz.forEach((q, n) => {
    assert.equal(q.options.length, 4);
    assert.equal(q.options.filter((_, i) => isQuizRight(n, i)).length, 1);
  });
  assert.match(it.quiz[0].options.find((_, i) => isQuizRight(0, i)), /autonomamente/);
  assert.match(it.quiz[3].options.find((_, i) => isQuizRight(3, i)), /separare/);
});

test('ordine casuale delle risposte: una permutazione, che cambia con il caso', () => {
  for (let k = 0; k < 50; k++) assert.deepEqual(sorted(shuffledOrder(4)), [0, 1, 2, 3]);
  assert.deepEqual(shuffledOrder(4, () => 0.999), [0, 1, 2, 3]);
  assert.deepEqual(shuffledOrder(4, () => 0), [1, 2, 3, 0]);
});

// Da tenere in ogni attività: stesse chiavi, stesse lunghezze, nessun testo vuoto.
test('italiano e inglese hanno gli stessi testi', () => {
  const shape = x => {
    if (typeof x === 'string') { assert.ok(x.trim(), 'testo vuoto'); return 'testo'; }
    return Array.isArray(x) ? x.map(shape) : Object.fromEntries(Object.keys(x).sort().map(k => [k, shape(x[k])]));
  };
  assert.deepEqual(shape(texts.en), shape(texts.it));
});

test('ogni nodo e ogni zona dei dati ha un nome nei testi', () => {
  for (const lang of ['it', 'en']) {
    for (const l of LEVELS) {
      for (const n of l.nodes) assert.ok(texts[lang].nodes[n.id], `${lang}: nome mancante per ${n.id}`);
      for (const z of l.zones ?? []) assert.ok(texts[lang].zones[z.id], `${lang}: zona ${z.id}`);
    }
    assert.equal(texts[lang].levels.length, LEVELS.length);
  }
});
