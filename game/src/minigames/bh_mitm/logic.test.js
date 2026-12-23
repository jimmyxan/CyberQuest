import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SCORE, HINT2_AFTER, newGame, step, score, stagesOf, place, drawOrder, view,
  tapNet, pickLine, choose, power, toggleDefence, confirm, verify, next, requestHint, hasSolution, canSolve,
} from './logic.js';
import { STEPS, BUILT, OPTIONS, PAIRS, RECEIPT, RECEIPT_PICKS, NETWORKS, WIFI, INTRO } from './data.js';
import texts from './texts.js';

const fixed = () => 0.5;   // ordine delle scelte sempre uguale
const game = () => newGame({ random: fixed });
const goTo = (g, id) => { while (step(g).id !== id) { solve(g); next(g); } return g; };
// Risolve il passo corrente nel modo giusto.
function solve(g) {
  const s = step(g);
  if (s.kind === 'net') return tapNet(g, 'databar');
  if (s.kind === 'pick') { pickLine(g, 'wifi'); return pickLine(g, 'password'); }
  if (s.kind === 'choose') return choose(g, OPTIONS[s.id].find(o => o.right).id);
  if (s.kind === 'action') return power(g);
  if (s.kind === 'pair') { toggleDefence(g, 'autojoin'); toggleDefence(g, 'mobile'); return confirm(g); }
  verify(g); return verify(g);
}

test('i passi del livello 1 sono quelli della specifica, nell\'ordine delle quattro fasi', () => {
  assert.deepEqual(STEPS.filter(s => s.level === 1).map(s => s.id), ['connected', 'receipt', 'name', 'password', 'place', 'power', 'defence', 'verify']);
  assert.deepEqual(stagesOf(1), ['observe', 'attack', 'fix', 'verify']);
  assert.equal(BUILT, 1);
  assert.deepEqual(INTRO, [3, 3, 5]);
  const g = game();
  assert.deepEqual(place(g), { n: 1, total: 2 });
  goTo(g, 'power');
  assert.deepEqual(place(g), { n: 4, total: 4 });
});

test('osserva 1: solo la rete collegata è giusta, le altre spiegano perché', () => {
  for (const n of NETWORKS.filter(x => x.id !== 'databar')) {
    const g = game();
    assert.deepEqual(tapNet(g, n.id), { out: 'wrong', why: n.id });
    assert.equal(tapNet(g, n.id), null, 'la stessa scelta sbagliata non conta due volte');
    assert.equal(g.tally[1].errors, 1);
    assert.deepEqual(tapNet(g, 'databar'), { out: 'right', why: 'databar' });
    assert.equal(tapNet(g, 'levante'), null, 'dopo la risposta giusta non si tocca più');
  }
  assert.equal(tapNet(game(), 'inesistente'), null);
});

test('osserva 2: servono le due righe del Wi-Fi; le altre righe sono errori', () => {
  const g = goTo(game(), 'receipt');
  assert.deepEqual(drawOrder(step(g), Math.random), RECEIPT, 'lo scontrino resta nel suo ordine');
  for (const id of RECEIPT.filter(x => !RECEIPT_PICKS.includes(x))) assert.deepEqual(pickLine(g, id), { out: 'wrong', why: id });
  assert.equal(g.tally[1].errors, 4);
  assert.deepEqual(pickLine(g, 'password'), { out: 'info', why: 'half' });
  assert.equal(pickLine(g, 'password'), null, 'una riga trovata non si conta due volte');
  assert.deepEqual(pickLine(g, 'wifi'), { out: 'right', why: null });
  assert.ok(g.done);
});

test('attacca 1–3: ogni riga delle tabelle 7.2; gli errori in questa fase non tolgono punti', () => {
  for (const key of ['name', 'password', 'place']) {
    for (const o of OPTIONS[key]) {
      const g = goTo(game(), key);
      const r = choose(g, o.id);
      assert.equal(r.out, o.right ? 'right' : 'wrong', `${key}/${o.id}`);
      assert.equal(r.why, o.id);
      assert.equal(g.config[key], o.id, 'la scelta resta scritta nella scheda');
      assert.equal(score(g), 100);
    }
  }
  assert.equal(OPTIONS.name.find(o => o.right).value, WIFI.name);
  assert.equal(OPTIONS.password.find(o => o.right).value, WIFI.password);
  assert.equal(choose(goTo(game(), 'name'), 'tables'), null, 'una scelta di un altro passo non vale');
});

test('attacca 4: accesa la rete finta, il telefono passa da solo e i dati passano da te', () => {
  const g = goTo(game(), 'power');
  assert.equal(view(g).path, 'normal');
  assert.equal(view(g).connected, 'real');
  assert.deepEqual(power(g), { out: 'right', why: null });
  assert.equal(power(g), null);
  const v = view(g);
  assert.equal(v.path, 'mitm');
  assert.equal(v.connected, 'fake');
  assert.ok(v.passing);
  assert.equal(v.networks.find(n => n.id === 'databar').signal, 3, 'il segnale della rete gemella è più forte');
  assert.equal(v.networks.filter(n => n.name === WIFI.name).length, 1, 'il telefono mostra una rete sola con quel nome');
});

test('correggi: ogni difesa da sola mostra il suo effetto e la sua schermata', () => {
  const expect = {
    daily: { path: 'mitm', screen: 'wifi', password: WIFI.newPassword },
    hide: { path: 'mitm', screen: 'wifi', hidden: true },
    autojoin: { path: 'none', screen: 'details', autojoin: false },
    mobile: { path: 'cell', screen: 'quick', mobile: true },
  };
  for (const [id, want] of Object.entries(expect)) {
    const g = goTo(game(), 'defence');
    assert.equal(view(g).path, 'mitm', 'all\'inizio della fase l\'attacco funziona');
    assert.deepEqual(toggleDefence(g, id), { out: 'info', why: id });
    const v = view(g);
    for (const [k, val] of Object.entries(want)) assert.equal(v[k], val, `${id}: ${k}`);
    assert.deepEqual(toggleDefence(g, id), { out: 'info', why: null }, 'si spegne');
    assert.equal(view(g).path, 'mitm');
    assert.equal(g.tally[1].errors, 0, 'provare non costa punti');
  }
});

test('correggi: tutte e sei le coppie; giusta solo connessione automatica spenta + dati mobili', () => {
  const list = PAIRS.defence.list;
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const g = goTo(game(), 'defence');
    toggleDefence(g, list[i]); toggleDefence(g, list[j]);
    assert.equal(toggleDefence(g, list.find(x => x !== list[i] && x !== list[j])), null, 'al massimo due');
    const r = confirm(g);
    const right = [list[i], list[j]].sort().join() === [...PAIRS.defence.right].sort().join();
    assert.equal(r.out, right ? 'right' : 'wrong', `${list[i]} + ${list[j]}`);
    if (!right) {
      assert.ok(['daily', 'hide'].includes(r.why));
      assert.equal(g.tally[1].errors, 1);
    }
  }
  const g = goTo(game(), 'defence');
  toggleDefence(g, 'autojoin');
  assert.equal(confirm(g), null, 'con una sola difesa non si conferma');
});

test('verifica: prima la rete finta riaccesa, poi l\'uso normale con i dati mobili', () => {
  const g = goTo(game(), 'verify');
  assert.equal(view(g).screen, 'details');
  assert.equal(view(g).autojoin, false);
  assert.deepEqual(verify(g), { out: 'info', why: 'replay' });
  assert.equal(view(g).path, 'none');
  assert.equal(view(g).passing, false);
  assert.deepEqual(verify(g), { out: 'right', why: null });
  assert.equal(view(g).path, 'cell');
  assert.equal(view(g).screen, 'quick');
  assert.equal(verify(g), null);
});

test('fine del livello 1: la partita è vinta (gli altri livelli non sono ancora giocabili)', () => {
  const g = goTo(game(), 'verify');
  solve(g);
  assert.ok(next(g));
  assert.ok(g.won);
  assert.equal(score(g, 1), 100);
  assert.equal(next(newGame()), false, 'senza completare il passo non si va avanti');
});

test('suggerimenti: il primo è gratis, la soluzione dopo 2 errori costa 10 punti', () => {
  const g = game();
  assert.ok(hasSolution(g));
  assert.ok(requestHint(g));
  assert.equal(g.hint, 1);
  assert.equal(requestHint(g), false, 'la soluzione è ancora bloccata');
  tapNet(g, 'levante'); tapNet(g, 'printer');
  assert.equal(g.fails, HINT2_AFTER);
  assert.ok(canSolve(g));
  assert.ok(requestHint(g));
  assert.equal(g.tally[1].hints, 1);
  assert.equal(score(g), SCORE.start - SCORE.hint - 2 * SCORE.error);
  const p = goTo(game(), 'power');
  assert.equal(hasSolution(p), false, 'accendere non ha una soluzione da mostrare');
  const a = goTo(game(), 'name');
  choose(a, 'test'); choose(a, 'free'); requestHint(a); requestHint(a);
  assert.equal(a.hint, 2);
  assert.equal(score(a), 100, 'nella fase Attacca anche la soluzione non toglie punti');
});

test('il punteggio non scende sotto il minimo', () => {
  const g = goTo(game(), 'receipt');
  g.tally[1].errors = 100;
  assert.equal(score(g), SCORE.min);
});

test('l\'ordine delle scelte si mescola all\'inizio del passo e resta fermo', () => {
  const g = goTo(newGame({ random: () => 0 }), 'name');
  const before = [...g.order];
  choose(g, 'test');
  assert.deepEqual(g.order, before);
  assert.deepEqual([...before].sort(), OPTIONS.name.map(o => o.id).sort());
});

// ----- testi -----
const shape = v => (Array.isArray(v) ? v.map(shape) : v && typeof v === 'object'
  ? Object.fromEntries(Object.keys(v).sort().map(k => [k, shape(v[k])])) : typeof v);

test('italiano e inglese hanno le stesse chiavi e nessun testo vuoto', () => {
  assert.deepEqual(shape(texts.en), shape(texts.it));
  const walk = (v, path) => {
    if (typeof v === 'string') assert.ok(v.trim().length > 0, path);
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`);
  };
  walk(texts.it, 'it'); walk(texts.en, 'en');
});

test('ogni passo ha richiesta, nota, esito e suggerimenti; ogni scelta sbagliata ha la sua spiegazione', () => {
  for (const lang of ['it', 'en']) {
    const t = texts[lang];
    for (const s of STEPS) {
      const x = t.steps[s.id];
      assert.ok(x.ask && x.note && x.ok && x.hints.length >= 1, `${lang}/${s.id}`);
      if (hasSolution({ at: STEPS.indexOf(s) })) assert.equal(x.hints.length, 2, `${lang}/${s.id}: serve la soluzione`);
    }
    for (const n of NETWORKS.filter(x => x.id !== 'databar')) assert.ok(t.steps.connected.why[n.id], n.id);
    for (const id of RECEIPT.filter(x => !RECEIPT_PICKS.includes(x))) assert.ok(t.steps.receipt.why[id], id);
    for (const key of ['name', 'password', 'place']) for (const o of OPTIONS[key].filter(x => !x.right)) assert.ok(t.steps[key].why[o.id], `${key}/${o.id}`);
    for (const id of PAIRS.defence.list) assert.ok(t.steps.defence.tried[id] && t.defences[id].title, id);
    for (const id of PAIRS.defence.list.filter(x => !PAIRS.defence.right.includes(x))) assert.ok(t.steps.defence.why[id], id);
    for (const p of ['normal', 'mitm', 'none', 'cell']) assert.ok(t.path[p], p);
    assert.deepEqual(t.intro.beats.map(b => b.length), INTRO);
    assert.equal(t.levels.length, 5);
  }
});

test('i testi inglesi non contengono parole italiane rimaste', () => {
  const all = JSON.stringify(texts.en);
  for (const w of [' il ', ' della ', ' che ', ' sono ', ' Livello ', 'Avanti', 'Esci']) assert.ok(!all.includes(w), w);
});
