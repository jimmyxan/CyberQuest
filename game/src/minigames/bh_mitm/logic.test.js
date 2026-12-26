import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SCORE, HINT2_AFTER, newGame, step, score, stagesOf, place, view,
  tapNet, pickLine, choose, power, swap, tryWay, openPacket, toggleDefence, tryDefence, confirm, verify, next, requestHint, hasSolution, canSolve,
  startQuiz, question, answer, nextQuestion,
} from './logic.js';
import { STEPS, BUILT, LEVELS, OPTIONS, PAIRS, MULTI, TRIES, CLEAR, FORM, ACCOUNTS, RECEIPT, RECEIPT_PICKS, NETWORKS, WIFI, INTRO, QUIZ, PHONES } from './data.js';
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
  if (s.kind === 'action') return s.id === 'power' ? power(g) : swap(g);
  if (s.kind === 'pair' || s.kind === 'multi') {
    for (const id of (PAIRS[s.id] ?? MULTI[s.id]).right) toggleDefence(g, id);
    return confirm(g);
  }
  if (s.kind === 'tries') { let r; for (const id of TRIES) r = tryWay(g, id); return r; }
  if (s.kind === 'packet') return openPacket(g, FORM);
  verify(g); return verify(g);
}

test('i passi del livello 1 sono quelli della specifica, nell\'ordine delle quattro fasi', () => {
  assert.deepEqual(STEPS.filter(s => s.level === 1).map(s => s.id), ['connected', 'receipt', 'name', 'password', 'place', 'guessPower', 'power', 'defence', 'guessVerify', 'verify']);
  assert.deepEqual(stagesOf(1), ['observe', 'attack', 'fix', 'verify']);
  assert.equal(BUILT, 2);
  assert.equal(LEVELS, 2);
  assert.deepEqual(STEPS.filter(s => s.level === 2).map(s => s.id), ['visit', 'tries', 'packet', 'guessSwap', 'swap', 'defence2', 'guessVerify2', 'verify2']);
  assert.deepEqual(stagesOf(2), ['observe', 'attack', 'fix', 'verify']);
  assert.deepEqual(INTRO, [2, 2, 4]);
  const g = game();
  assert.deepEqual(place(g), { n: 1, total: 2 });
  goTo(g, 'power');
  assert.deepEqual(place(g), { n: 5, total: 5 });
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
  for (const id of RECEIPT.filter(x => !RECEIPT_PICKS.includes(x))) assert.deepEqual(pickLine(g, id), { out: 'wrong', why: id });
  assert.equal(g.tally[1].errors, 4);
  assert.deepEqual(pickLine(g, 'password'), { out: 'info', why: 'half' });
  assert.equal(pickLine(g, 'password'), null, 'una riga trovata non si conta due volte');
  assert.deepEqual(pickLine(g, 'wifi'), { out: 'right', why: null });
  assert.ok(g.done);
});

test('attacca 1–3: ogni riga delle tabelle 7.2; gli errori in questa fase non tolgono punti', () => {
  assert.ok(OPTIONS.name.every(o => o.right || o.value.startsWith('DataBar_')), 'nomi sbagliati credibili');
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
  assert.equal(OPTIONS.password.find(o => o.id === 'old').value, WIFI.oldPassword);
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
    assert.deepEqual(toggleDefence(g, id), { out: 'info', why: null });
    assert.equal(view(g).path, 'mitm', 'spuntare non mostra l\'effetto');
    assert.deepEqual(tryDefence(g, id), { out: 'info', why: id });
    const v = view(g);
    for (const [k, val] of Object.entries(want)) assert.equal(v[k], val, `${id}: ${k}`);
    assert.equal(tryDefence(g, id), null, 'già in prova');
    assert.equal(g.tally[1].tries, 1);
    assert.equal(score(g), 99, 'provare una difesa da sola costa un punto');
    toggleDefence(g, id);
    assert.equal(view(g).path, 'mitm', 'cambiando la scelta la prova si chiude');
    tryDefence(g, id);
    assert.equal(g.tally[1].tries, 1, 'la stessa difesa costa una volta sola');
    assert.equal(g.tally[1].errors, 0);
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

test('fine del livello 1: riepilogo, poi il livello 2 riparte con lo stato pulito', () => {
  const g = goTo(game(), 'verify');
  solve(g);
  assert.ok(next(g));
  assert.equal(g.won, false);
  assert.equal(g.recap, 1);
  assert.equal(step(g).id, 'visit');
  assert.deepEqual(g.set, []);
  assert.equal(g.replay, 0);
  assert.equal(score(g, 1), 100);
  assert.equal(score(g), 100, 'il livello 2 ha il suo punteggio');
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
  choose(a, 'guest'); choose(a, 'zero'); requestHint(a); requestHint(a);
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
    assert.equal(t.levels.length, LEVELS);
    assert.equal(t.recap.levels.length, LEVELS);
    for (const id of MULTI.visit.list) assert.ok(t.steps.visit.items[id], id);
    for (const id of TRIES) assert.ok(t.steps.tries.ways[id] && t.steps.tries.tried[id], id);
    for (const id of CLEAR) assert.ok(t.steps.packet.labels[id] && t.steps.packet.contents[id], id);
    for (const id of CLEAR.filter(x => x !== FORM)) assert.ok(t.steps.packet.why[id], id);
    for (const id of PAIRS.defence2.list) assert.ok(t.steps.defence2.tried[id] && t.defences[id].title, id);
    for (const id of PAIRS.defence2.list.filter(x => !PAIRS.defence2.right.includes(x))) assert.ok(t.steps.defence2.why[id], id);
    for (const s of STEPS.filter(x => x.kind === 'verify')) assert.ok(t.steps[s.id].button && t.steps[s.id].replay, s.id);
  }
});

test('i testi inglesi non contengono parole italiane rimaste', () => {
  const all = JSON.stringify(texts.en);
  for (const w of [' il ', ' della ', ' che ', ' sono ', ' Livello ', 'Avanti', 'Esci']) assert.ok(!all.includes(w), w);
});

// ----- livello 2 -----
test('livello 2, osserva: si vedono nome del sito, ora e quantità di dati; ogni errore indica la voce sbagliata', () => {
  const g = goTo(game(), 'visit');
  assert.equal(view(g).packets, 'bank');
  assert.equal(view(g).screen, 'bank');
  assert.equal(confirm(g), null, 'senza voci spuntate non si conferma');
  toggleDefence(g, 'site'); toggleDefence(g, 'password');
  assert.deepEqual(confirm(g), { out: 'wrong', why: 'password' }, 'la password è dentro la busta');
  toggleDefence(g, 'password');
  assert.deepEqual(confirm(g), { out: 'wrong', why: 'time' }, 'manca l\'ora, che si vede');
  assert.equal(g.tally[2].errors, 2);
  assert.equal(g.tally[1].errors, 0);
  toggleDefence(g, 'time'); toggleDefence(g, 'size');
  assert.deepEqual(confirm(g), { out: 'wrong', why: 'ip' }, 'anche l\'indirizzo del telefono si vede');
  toggleDefence(g, 'ip');
  assert.deepEqual(confirm(g), { out: 'right', why: null });
  assert.equal(score(g), 94);
  const all = goTo(game(), 'visit');
  for (const id of MULTI.visit.list) toggleDefence(all, id);
  assert.equal(all.set.length, 6, 'nella scelta multipla non c\'è il limite di due');
});

test('livello 2, attacca 1: i tre tentativi contro la banca falliscono; il passo finisce con l\'ultimo', () => {
  const g = goTo(game(), 'tries');
  assert.equal(hasSolution(g), false);
  assert.deepEqual(tryWay(g, 'open'), { out: 'info', why: 'open' });
  assert.equal(view(g).screen, 'bankError');
  assert.equal(tryWay(g, 'open'), null, 'un tentativo si prova una volta');
  assert.deepEqual(tryWay(g, 'cert'), { out: 'info', why: 'cert' });
  assert.equal(view(g).screen, 'cert');
  assert.equal(view(g).domain, 'banca-levante.example');
  assert.deepEqual(tryWay(g, 'downgrade'), { out: 'right', why: 'downgrade' });
  assert.equal(view(g).screen, 'bank', 'il browser apre comunque la banca in HTTPS');
  assert.equal(score(g), 100);
});

test('livello 2, attacca 2: solo il modulo d\'accesso contiene la password; i pacchetti aperti restano aperti', () => {
  for (const id of CLEAR.filter(x => x !== FORM)) {
    const g = goTo(game(), 'packet');
    assert.equal(view(g).packets, 'card');
    assert.equal(view(g).secure, false);
    assert.deepEqual(openPacket(g, id), { out: 'wrong', why: id });
    assert.equal(openPacket(g, id), null);
    assert.deepEqual(view(g).opened, [id]);
    assert.deepEqual(openPacket(g, FORM), { out: 'right', why: FORM });
    assert.equal(score(g), 100, 'nella fase Attacca gli errori non tolgono punti');
  }
});

test('livello 2, attacca 3: il conto della ricarica diventa il tuo e i 10 € arrivano a te', () => {
  const g = goTo(game(), 'swap');
  assert.equal(power(g), null, 'accendere la rete è un\'altra mossa');
  assert.ok(view(g).canSwap);
  assert.equal(view(g).recharge, 'bar');
  assert.deepEqual(swap(g), { out: 'right', why: null });
  assert.equal(view(g).recharge, 'you');
  assert.equal(view(g).account, 'you');
  assert.equal(view(g).canSwap, false);
  assert.equal(swap(g), null);
  assert.equal(swap(goTo(game(), 'power')), null);
});

test('livello 2, correggi: ogni difesa da sola e tutte le sei coppie', () => {
  const expect = {
    https: { secure: true, packets: 'card', screen: 'card' },
    warn: { back: true, packets: 'none', screen: 'httpWarn' },
    stars: { secure: false, stars: true, packets: 'card' },
    selfsigned: { secure: false, packets: 'card', screen: 'cert' },
  };
  for (const [id, want] of Object.entries(expect)) {
    const g = goTo(game(), 'defence2');
    assert.equal(view(g).recharge, 'bar', 'nella fase Correggi la ricarica torna quella vera');
    tryDefence(g, id);
    const v = view(g);
    for (const [k, val] of Object.entries(want)) assert.equal(v[k], val, `${id}: ${k}`);
  }
  const list = PAIRS.defence2.list;
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const g = goTo(game(), 'defence2');
    toggleDefence(g, list[i]); toggleDefence(g, list[j]);
    const r = confirm(g);
    const right = [list[i], list[j]].sort().join() === [...PAIRS.defence2.right].sort().join();
    assert.equal(r.out, right ? 'right' : 'wrong', `${list[i]} + ${list[j]}`);
    if (!right) assert.ok(['stars', 'selfsigned'].includes(r.why));
  }
});

test('livello 2, verifica e fine: modulo cifrato, poi la ricarica arriva al bar; l\'attività è completata', () => {
  const g = goTo(game(), 'verify2');
  assert.equal(view(g).secure, true);
  assert.equal(view(g).account, null);
  assert.deepEqual(verify(g), { out: 'info', why: 'replay' });
  assert.deepEqual(verify(g), { out: 'right', why: null });
  assert.equal(view(g).account, 'bar');
  assert.ok(next(g));
  assert.ok(g.won);
  assert.equal(g.recap, 2);
  assert.equal(ACCOUNTS.amount, 10);
});

test('previsioni: una risposta giusta, le sbagliate costano 2 punti e hanno la loro spiegazione', () => {
  for (const id of ['guessPower', 'guessVerify', 'guessSwap', 'guessVerify2']) {
    const g = goTo(game(), id);
    const s = step(g);
    assert.ok(s.predict && s.graded, id);
    const wrong = OPTIONS[id].filter(o => !o.right);
    assert.equal(wrong.length, 2);
    assert.deepEqual(choose(g, wrong[0].id), { out: 'wrong', why: wrong[0].id });
    assert.equal(score(g), 98, `${id}: una previsione sbagliata costa`);
    assert.equal(choose(g, OPTIONS[id].find(o => o.right).id).out, 'right');
    for (const lang of ['it', 'en']) {
      const x = texts[lang].steps[id];
      for (const o of OPTIONS[id]) assert.ok(x.options[o.id], `${lang}/${id}/${o.id}`);
      for (const o of wrong) assert.ok(x.why[o.id], `${lang}/${id}/${o.id}`);
    }
  }
});

test('riquadro 3: telefoni collegati al router del bar e al tuo', () => {
  const g = goTo(game(), 'power');
  assert.deepEqual(view(g).phones, { bar: PHONES, fake: 0 });
  power(g);
  assert.deepEqual(view(g).phones, { bar: PHONES - 1, fake: 1 });
  const v = goTo(game(), 'verify');
  assert.deepEqual(view(v).phones, { bar: PHONES - 1, fake: 0 });
});

test('riquadro 3 del livello 2: che cosa ottiene chi sta in mezzo, passo per passo', () => {
  const g = goTo(game(), 'visit');
  assert.deepEqual(view(g).loot, { bank: null, card: null, money: null });
  goTo(g, 'packet');
  assert.deepEqual(view(g).loot, { bank: false, card: null, money: null });
  openPacket(g, FORM);
  assert.equal(view(g).loot.card, true);
  goTo(g, 'swap');
  assert.equal(view(g).loot.money, null);
  swap(g);
  assert.equal(view(g).loot.money, true);
  goTo(g, 'defence2');
  assert.deepEqual(view(g).loot, { bank: false, card: true, money: true }, 'senza difese l\'attacco riesce');
  tryDefence(g, 'https');
  assert.deepEqual(view(g).loot, { bank: false, card: false, money: false });
  tryDefence(g, 'stars');
  assert.equal(view(g).loot.card, true);
  goTo(g, 'guessVerify2');
  assert.deepEqual(view(g).loot, { bank: false, card: null, money: null }, 'la previsione non è già svelata');
  choose(g, 'nothing');
  assert.deepEqual(view(g).loot, { bank: false, card: false, money: false });
});

test('prova finale: tre situazioni nuove, si conta chi risponde giusto al primo tentativo', () => {
  const g = goTo(game(), 'verify2');
  assert.equal(startQuiz(g), false, 'solo dopo l\'ultimo livello');
  solve(g); next(g);
  assert.ok(startQuiz(g));
  assert.equal(startQuiz(g), false);
  assert.equal(nextQuestion(g), false, 'senza risposta non si va avanti');
  for (let i = 0; i < QUIZ.length; i++) {
    const q = question(g);
    assert.equal(q, QUIZ[i]);
    assert.deepEqual([...g.quiz.order].sort(), [...q.options].sort());
    if (i === 0) {
      const wrong = q.options.find(o => o !== q.right);
      assert.deepEqual(answer(g, wrong), { out: 'wrong', why: wrong });
      assert.equal(answer(g, wrong), null);
    }
    assert.equal(answer(g, q.right).out, 'right');
    assert.equal(answer(g, q.right), null);
    assert.equal(nextQuestion(g), i < QUIZ.length - 1);
  }
  assert.equal(g.quiz.first, QUIZ.length - 1);
  assert.ok(g.quiz.over);
  for (const lang of ['it', 'en']) for (const q of QUIZ) {
    const x = texts[lang].quiz.questions[q.id];
    assert.ok(x.text, `${lang}/${q.id}`);
    for (const o of q.options) assert.ok(x.options[o] && x.why[o], `${lang}/${q.id}/${o}`);
  }
});
