// Test della logica di mg_worm: le tabelle della specifica (docs/malwaregroove_worm.md) diventano controlli.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LEVELS, MAX_STARS, newRun, status, linksOf, threatened, checkPatch, checkCut, playTurn, starsFor,
  isUnlocked, progress, keepBest, isRight, shuffledOrder,
  RECOVERY_STEPS, cablesOf, newRecovery, cutCable, completeStep,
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

test('recupero dell\'ufficio: si apre con almeno 6 stelle e tutti e tre i livelli completati', () => {
  assert.equal(MAX_STARS, 9);
  const open = best => progress(best).recoveryOpen;
  // esempi della specifica
  assert.ok(!open([1, 1, 1]));
  assert.ok(!open([2, 2, 1]));
  assert.ok(open([2, 2, 2]));
  assert.ok(open([3, 2, 1]));
  // precisazione: 6 stelle non bastano se manca un livello
  assert.ok(!open([3, 3, 0]));
  assert.deepEqual(progress([3, 3, 0]), { total: 6, missingLevels: [2], missingStars: 0, recoveryOpen: false });
  assert.deepEqual(progress([1, 1, 1]), { total: 3, missingLevels: [], missingStars: 3, recoveryOpen: false });
  assert.deepEqual(progress([0, 0, 0]).missingLevels, [0, 1, 2]);
});

test('rigiocare un livello non fa perdere stelle', () => {
  assert.deepEqual(keepBest([2, 1, 0], 0, 1), [2, 1, 0]);
  assert.deepEqual(keepBest([2, 1, 0], 1, 3), [2, 3, 0]);
  assert.deepEqual(keepBest([2, 1, 0], 2, 0), [2, 1, 0]);
});

// ---------- domande ----------
test('risposte giuste delle domande della fase 4', () => {
  assert.deepEqual(sorted(Object.keys(texts.it.questions)), ['patch', 'update', 'worm']);
  for (const lang of ['it', 'en']) {
    for (const [key, q] of Object.entries(texts[lang].questions)) {
      assert.equal(q.options.length, 4);
      assert.equal(q.explain.length, 4);
      assert.equal(q.options.filter((_, i) => isRight(key, i)).length, 1, key);
    }
  }
  const right = key => texts.it.questions[key].options.find((_, i) => isRight(key, i));
  assert.match(right('worm'), /autonomamente/);
  assert.match(right('patch'), /isolare e ripulire/);
  assert.match(right('update'), /correggere vulnerabilità/);
});

test('recupero: prima si tagliano i 3 cavi, poi si formatta, poi si aggiorna, con le domande al loro posto', () => {
  let s = newRecovery(OFFICE.net, 'mine');
  assert.deepEqual(sorted(s.left), ['davide', 'giulia', 'netbox']);
  assert.throws(() => completeStep(s, 'cut'), /fuori ordine/, 'i cavi si concludono solo tagliandoli');
  assert.throws(() => completeStep(s, 'format'), /fuori ordine/, 'non si formatta un computer collegato');
  s = cutCable(s, 'davide');
  assert.equal(cutCable(s, 'davide'), s, 'un cavo già tagliato non cambia niente');
  s = cutCable(s, 'netbox');
  assert.equal(s.step, 'cut');
  s = cutCable(s, 'giulia');
  const order = ['askWorm', 'askPatch', 'format', 'stick', 'patch', 'askUpdate'];
  assert.deepEqual(RECOVERY_STEPS, ['cut', ...order, 'done']);
  for (const step of order) {
    assert.equal(s.step, step);
    s = completeStep(s, step);
  }
  assert.equal(s.step, 'done');
  assert.throws(() => completeStep(s, 'done'), /fuori ordine/);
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

// ---------- storia: ufficio, quartiere, server dati ----------
import { infectionWaves, makeGrid, isFree, touches, findPath, nearTarget, faceTo } from './logic.js';
import { OFFICE, COLLEAGUES, seatOf, DISTRICT, DATACENTER, RECOVERY, TUNE } from './data.js';

test('contagio nell\'ufficio: parte dalla tua postazione e raggiunge, ondata dopo ondata, tutto ciò che è collegato', () => {
  const waves = infectionWaves(OFFICE.net, 'mine');
  assert.deepEqual(waves[0], ['mine']);
  const all = waves.flat();
  assert.equal(new Set(all).size, all.length, 'ogni nodo si infetta una volta sola');
  assert.deepEqual(sorted(all), sorted([...Object.keys(OFFICE.desks), 'netbox']), 'tutte le postazioni e l\'armadio di rete');
  assert.ok(waves.length >= 3, 'il worm si vede passare in più ondate');
  // ogni nodo di un'ondata è collegato da un cavo a un nodo dell'ondata precedente
  for (let k = 1; k < waves.length; k++) {
    for (const id of waves[k]) {
      assert.ok(OFFICE.net.some(([a, b]) => (a === id && waves[k - 1].includes(b)) || (b === id && waves[k - 1].includes(a))), id);
    }
  }
  assert.deepEqual(infectionWaves([['a', 'b']], 'c'), [['c']], 'un nodo senza cavi resta solo');
});

test('movimento: griglia con bordo di muro, percorsi più brevi, nessun percorso se chiuso', () => {
  const g = makeGrid(6, 5, [{ x: 2, y: 1, w: 1, h: 2 }]);
  assert.ok(!isFree(g, 0, 0) && !isFree(g, 5, 2) && !isFree(g, 2, 2) && isFree(g, 1, 1) && !isFree(g, 9, 9));
  assert.deepEqual(findPath(g, [1, 1], (x, y) => x === 1 && y === 1), []);
  const p = findPath(g, [1, 1], (x, y) => x === 3 && y === 1);
  assert.equal(p.length, 6, 'gira intorno al blocco');
  assert.deepEqual(p.at(-1), [3, 1]);
  for (let i = 0; i < p.length; i++) {
    const [ax, ay] = i ? p[i - 1] : [1, 1];
    assert.equal(Math.abs(p[i][0] - ax) + Math.abs(p[i][1] - ay), 1, 'un passo alla volta');
    assert.ok(isFree(g, ...p[i]));
  }
  const closed = makeGrid(6, 5, [{ x: 2, y: 1, w: 1, h: 3 }]);
  assert.equal(findPath(closed, [1, 1], (x, y) => x === 4 && y === 1), null);
});

test('movimento: accanto, davanti e direzione verso un oggetto', () => {
  const r = { x: 3, y: 3, w: 2, h: 1 };
  assert.ok(touches(r, 3, 2) && touches(r, 4, 4) && touches(r, 2, 3) && touches(r, 5, 3));
  assert.ok(!touches(r, 2, 2) && !touches(r, 3, 3) && !touches(r, 6, 3));
  assert.deepEqual(faceTo(r, 4, 2), [0, 1]);
  assert.deepEqual(faceTo(r, 3, 4), [0, -1]);
  assert.deepEqual(faceTo(r, 2, 3), [1, 0]);
  assert.deepEqual(faceTo(r, 5, 3), [-1, 0]);
  const a = { id: 'a', x: 1, y: 1 }, b = { id: 'b', x: 3, y: 2 };
  assert.equal(nearTarget([a, b], 2, 2, [1, 0]).id, 'b', 'prima quello davanti');
  assert.equal(nearTarget([a, b], 2, 2, [0, 1]).id, 'b', 'poi uno qualsiasi accanto');
  assert.equal(nearTarget([a, b], 2, 1, [-1, 0]).id, 'a');
  assert.equal(nearTarget([a, b], 5, 5, [0, 1]), null);
});

// Ogni oggetto si raggiunge a piedi dalla porta; i blocchi non si sovrappongono a oggetti e partenze.
const office = {
  ...OFFICE, blocks: [...OFFICE.blocks, ...COLLEAGUES.map(seatOf)],
  targets: [...Object.values(OFFICE.desks), OFFICE.netbox, OFFICE.usb],
};
const datacenter = { ...DATACENTER, targets: [DATACENTER.tech, DATACENTER.station] };
const recovery = {
  ...RECOVERY, targets: [...Object.values(RECOVERY.desks), RECOVERY.netbox, ...Object.values(RECOVERY.cuts), RECOVERY.tech],
};
for (const [label, map] of [['ufficio', office], ['server dati', datacenter], ['ufficio in rovina', recovery]]) {
  test(`mappa ${label}: tutto raggiungibile dalla porta, niente sovrapposizioni`, () => {
    const g = makeGrid(map.cols, map.rows, [...map.blocks, ...map.targets]);
    assert.ok(isFree(g, ...map.start));
    if (map.back) assert.ok(isFree(g, ...map.back) && findPath(g, map.start, (x, y) => x === map.back[0] && y === map.back[1]));
    for (const r of map.targets) assert.ok(findPath(g, map.start, (x, y) => touches(r, x, y)), JSON.stringify(r));
    assert.equal(map.door, map.start[0], 'la porta è sotto la partenza');
    const cells = new Set();
    for (const r of [...map.blocks, ...map.targets]) {
      for (let y = r.y; y < r.y + (r.h ?? 1); y++) {
        for (let x = r.x; x < r.x + (r.w ?? 1); x++) {
          assert.ok(!cells.has(`${x},${y}`), `casella ${x},${y} usata due volte`);
          assert.ok(x > 0 && y > 0 && x < map.cols - 1 && y < map.rows - 1, `casella ${x},${y} sul muro`);
          cells.add(`${x},${y}`);
        }
      }
    }
  });
}

test('ufficio: la tua sedia è libera (ci si siede davanti al computer), i colleghi siedono alle loro scrivanie', () => {
  assert.ok(!COLLEAGUES.includes('mine'));
  assert.equal(COLLEAGUES.length, Object.keys(OFFICE.desks).length - 1);
  const g = makeGrid(office.cols, office.rows, [...office.blocks, ...office.targets]);
  const mine = OFFICE.desks.mine;
  assert.ok(isFree(g, mine.x, mine.y + 1));
  for (const id of COLLEAGUES) assert.ok(touches(OFFICE.desks[id], seatOf(id).x, seatOf(id).y), id);
});

test('ufficio in rovina: un punto di taglio per ogni cavo della tua postazione, sopra il suo cavo', () => {
  assert.deepEqual(sorted(Object.keys(RECOVERY.cuts)), sorted(cablesOf(OFFICE.net, 'mine')));
  // il cavo (world in index.js) scende dalla tua scrivania in verticale fino all'altezza dell'altro capo, poi va in orizzontale
  const plug = r => [r.x + r.w / 2, r.y + r.h];
  const [mx, my] = plug(OFFICE.desks.mine);
  for (const [id, c] of Object.entries(RECOVERY.cuts)) {
    const [ox, oy] = plug(OFFICE.desks[id] ?? OFFICE[id]);
    if (c.vertical) {
      assert.equal(c.x + c.w / 2, mx, id);
      assert.ok(c.y >= Math.min(my, oy) && c.y < Math.max(my, oy), id);
    } else {
      assert.equal(c.y, oy, id);
      assert.ok(c.x + 0.5 > Math.min(mx, ox) && c.x + 0.5 < Math.max(mx, ox), id);
    }
    assert.ok(texts.it.rec.cuts[id] && texts.en.rec.cuts[id], id);
  }
});

test('quartiere e tempi: tre stabilimenti con le finestre, tempi positivi', () => {
  assert.deepEqual(Object.keys(DISTRICT).filter(k => k !== 'trees'), ['office', 'offices', 'datacenter']);
  for (const b of ['office', 'offices']) assert.ok(DISTRICT[b].floors > 0 && DISTRICT[b].w > 0 && DISTRICT[b].d > 0);
  for (const [k, v] of Object.entries(TUNE)) assert.ok(v > 0, k);
});

test('storia: ogni postazione, collega e stabilimento ha i suoi testi', () => {
  for (const lang of ['it', 'en']) {
    const t = texts[lang];
    for (const id of [...Object.keys(OFFICE.desks), 'netbox', 'usb']) assert.ok(t.office.names[id], `${lang}: ${id}`);
    for (const id of COLLEAGUES) assert.equal(t.office.talk[id].length, 2, `${lang}: battute di ${id}`);
    for (const b of ['office', 'offices', 'datacenter']) assert.ok(t.district.names[b], `${lang}: ${b}`);
    for (const k of ['desk', 'mine', 'usb', 'netbox', 'tech', 'station', 'cut']) assert.ok(t.verbs[k], `${lang}: verbo ${k}`);
    assert.equal(t.phases.length, 4);
    assert.ok(t.tutorial.length + 1 <= 3, 'spiegazione iniziale + tutorial della postazione: al massimo 3 schermate');
    assert.match(t.office.mail.fromAddr, /\.example$/);
    assert.match(t.office.mail.toAddr, /\.example$/);
  }
});
