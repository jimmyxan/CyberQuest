import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allAnswered, countFalseSafe, countFalseRisk, spread, isRight, isAnomalous, isGuilty, checkSelection, checkMatch, checkFix, isComplete,
  makeGrid, isFree, touches, findPath, nearTarget, faceTo } from './logic.js';
import { TUNE, DEVICES, SAFE, ITEMS, FIX_DEVICES, FIX_OK, HOUSES, TARGET, zoneOf, TRAFFIC, ANALYSIS, QUIZ, TOOLS, FUNCTIONS, HOUSE, CONTROL, TOWN } from './data.js';
import texts from './texts.js';

const all = v => Object.fromEntries(ITEMS.map(d => [d, v]));

test('fase 1: si scopre solo quando tutti gli oggetti hanno una risposta; ogni "no" a un dispositivo è un falso sicuro', () => {
  assert.ok(!allAnswered({}));
  assert.ok(!allAnswered({ ...all('yes'), bulb: undefined }));
  assert.ok(!allAnswered({ ...all('yes'), bulb: 'forse' }));
  assert.ok(!allAnswered({ ...all('yes'), stove: undefined }), 'serve anche la risposta sui fornelli');
  assert.ok(allAnswered(all('no')));
  assert.equal(countFalseSafe(all('yes')), 0);
  assert.equal(countFalseSafe(all('no')), DEVICES.length, 'il "no" ai fornelli non è un falso sicuro');
  assert.equal(countFalseSafe({ ...all('yes'), fridge: 'no', bulb: 'no', printer: 'no' }), 3);
  assert.equal(countFalseSafe({}), 0);
});

test('fase 1: i fornelli non si infettano, la risposta giusta è No', () => {
  assert.deepEqual(SAFE, ['stove']);
  assert.ok(SAFE.every(d => !DEVICES.includes(d) && !FIX_DEVICES.includes(d)));
  assert.equal(countFalseRisk({ ...all('yes'), stove: 'no' }), 0);
  assert.equal(countFalseRisk(all('yes')), 1);
  assert.equal(countFalseRisk({}), 0);
  for (const l of ['it', 'en']) assert.ok(texts[l].devices.stove.safe.length > 20, l);
  assert.equal(texts.it.devices.stove.name, 'Fornelli da cucina');
});

test('fase 2: la botnet cresce fino al totale e accende le case in ordine', () => {
  assert.deepEqual(spread(0, 1000, 10000, 7), { count: 0, lit: 0 });
  assert.equal(spread(1, 1000, 10000, 7).lit, 1, 'la casa della fase 1 si accende per prima');
  assert.deepEqual(spread(1000, 1000, 10000, 7), { count: 10000, lit: 7 });
  assert.deepEqual(spread(5000, 1000, 10000, 7), { count: 10000, lit: 7 });
  assert.deepEqual(spread(-5, 1000, 10000, 7), { count: 0, lit: 0 });
  let prev = { count: -1, lit: -1 };
  for (let ms = 0; ms <= 1000; ms += 50) {
    const s = spread(ms, 1000, 10000, 7);
    assert.ok(s.count >= prev.count && s.lit >= prev.lit && s.lit <= 7);
    prev = s;
  }
  assert.equal(HOUSES[0], 'home');
});

test('fase 3, analisi: selezione completa, vuota, parziale, con dispositivi normali e con l\'esca', () => {
  const bad = ANALYSIS.filter(isGuilty).map(a => a.id);
  const good = ANALYSIS.filter(a => !isAnomalous(a.rps)).map(a => a.id);
  const bait = ANALYSIS.filter(a => isAnomalous(a.rps) && !isGuilty(a)).map(a => a.id);
  assert.deepEqual(checkSelection(bad), { right: bad, missed: [], wrong: [], decoy: [], ok: true });
  assert.deepEqual(checkSelection([]), { right: [], missed: bad, wrong: [], decoy: [], ok: false });
  const part = checkSelection(bad.slice(1));
  assert.deepEqual([part.missed, part.ok], [[bad[0]], false]);
  const extra = checkSelection([...bad, good[0]]);
  assert.deepEqual([extra.wrong, extra.missed, extra.ok], [[good[0]], [], false]);
  const fooled = checkSelection([...bad, ...bait]);
  assert.deepEqual([fooled.decoy, fooled.wrong, fooled.ok], [bait, [], false], 'scegliere l\'esca fa fallire');
  assert.ok(!checkSelection(ANALYSIS.filter(a => isAnomalous(a.rps)).map(a => a.id)).ok, 'tutti gli anomali non basta');
  assert.ok(!checkSelection(ANALYSIS.map(a => a.id)).ok, 'selezionare tutto non basta');
  assert.deepEqual(checkSelection(new Set(bad)).ok, true);
});

test('fase 3: il router e la webcam della casa della fase 1 sono tra i colpevoli; l\'esca è il censimento del Comune', () => {
  for (const kind of ['router', 'webcam']) {
    const a = ANALYSIS.find(x => x.kind === kind && x.house === 'home');
    assert.ok(a && isGuilty(a), kind);
  }
  assert.equal(ANALYSIS.find(a => a.kind === 'webcam').rps, 988);
  const bait = ANALYSIS.filter(a => isAnomalous(a.rps) && !isGuilty(a));
  assert.deepEqual(bait.map(a => [a.kind, a.house, a.rps]), [['census', 'townhall', 640]]);
});

test('fase 3, traffico: normali sotto 20 richieste/s, anomali sopra 500; 4 colpevoli verso il portale, l\'esca verso un altro server', () => {
  const anom = TRAFFIC.filter(r => isAnomalous(r.rps));
  assert.ok(anom.every(r => r.rps > 500));
  assert.equal(TRAFFIC.filter(isGuilty).length, 4);
  assert.equal(ANALYSIS.filter(isGuilty).length, 4);
  assert.ok(TRAFFIC.filter(r => !isAnomalous(r.rps)).every(r => r.rps < 20 && r.dst !== TARGET), 'i normali non vanno verso il portale');
  const bait = anom.filter(r => !isGuilty(r));
  assert.equal(bait.length, 1);
  assert.ok(TRAFFIC.every(r => r === bait[0] || r.dst !== bait[0].dst), 'l\'esca ha un destinatario solo suo');
  assert.deepEqual([bait[0].src, bait[0].dst, bait[0].rps], ['10.3.0.120', '10.0.0.5', 640]);
  assert.deepEqual(TRAFFIC.find(r => r.src === '10.1.0.42').rps, 988);
  // indirizzi come nella specifica: server della centrale in 10.0.0.x, mittenti nelle zone 10.1–10.7 delle case
  assert.equal(TARGET, '10.0.0.1');
  assert.ok(TRAFFIC.every(r => r.dst.startsWith('10.0.0.') && /^10\.[1-7]\.\d+\.\d+$/.test(r.src)));
  assert.ok(ANALYSIS.every(a => a.src.startsWith(zoneOf(a.house))), 'ogni dispositivo ha l\'indirizzo della zona della sua casa');
  assert.equal(new Set(TRAFFIC.filter(isGuilty).map(r => r.src.split('.')[1])).size, 3, 'l\'attacco arriva da 3 zone diverse (router e webcam sono della stessa casa)');
  assert.ok(ANALYSIS.every(a => a.rps < 20 || a.rps > 500));
  assert.ok(TUNE.anomaly >= 20 && TUNE.anomaly <= 500);
  // le voci dell'analisi con tante richieste sono righe del traffico: stesso mittente, richieste e destinatario
  for (const a of ANALYSIS.filter(x => isAnomalous(x.rps))) {
    const r = TRAFFIC.find(x => x.src === a.src);
    assert.ok(r && r.rps === a.rps && r.dst === a.dst, a.id);
  }
  assert.ok(ANALYSIS.filter(x => !isAnomalous(x.rps)).every(a => a.dst !== TARGET && !TRAFFIC.some(r => r.src === a.src)));
});

test('fase 3: una sola risposta giusta per domanda', () => {
  for (const k of Object.keys(QUIZ)) {
    const right = [0, 1, 2, 3].filter(i => isRight(k, i));
    assert.deepEqual(right, [QUIZ[k]], k);
  }
  assert.ok(!isRight('monitor', -1));
});

test('fase 3, abbinamento: vuoto, parziale, sbagliato, giusto', () => {
  assert.deepEqual(checkMatch({}), { right: [], wrong: [], ok: false });
  assert.deepEqual(checkMatch({ firewall: 'firewall' }), { right: ['firewall'], wrong: [], ok: false });
  const swapped = checkMatch({ firewall: 'ratelimit', ratelimit: 'firewall', antiddos: 'antiddos', segment: 'segment' });
  assert.deepEqual([swapped.wrong, swapped.ok], [['firewall', 'ratelimit'], false]);
  assert.ok(checkMatch(Object.fromEntries(TOOLS.map(x => [x, x]))).ok);
  assert.deepEqual([...FUNCTIONS].sort(), [...TOOLS].sort());
});

test('fase 4: una sola contromisura giusta per dispositivo; completata solo con tutti protetti', () => {
  for (const d of DEVICES) {
    const right = [0, 1, 2].filter(i => checkFix(d, i));
    assert.equal(right.length, 1, d);
    assert.equal(texts.it.devices[d].fixes.length, 3, d);
    assert.equal(texts.it.devices[d].why.length, 3, d);
    assert.match(texts.it.devices[d].why[FIX_OK[d]], /^Giusto/, d);
    assert.match(texts.en.devices[d].why[FIX_OK[d]], /^Right/, d);
  }
  assert.ok(!checkFix('router', 0) && !checkFix('nessuno', 0));
  assert.ok(!isComplete(new Set()));
  assert.ok(!isComplete(new Set(FIX_DEVICES.slice(1))));
  assert.ok(isComplete(new Set(FIX_DEVICES)));
  // 4 dispositivi, tutti della casa, con 4 contromisure giuste diverse tra loro
  assert.equal(FIX_DEVICES.length, 4);
  assert.ok(FIX_DEVICES.every(d => DEVICES.includes(d)));
  assert.equal(new Set(FIX_DEVICES.map(d => texts.it.devices[d].fixes[FIX_OK[d]])).size, 4);
});

test('dati: id unici e ogni chiave ha il suo testo', () => {
  const unique = a => new Set(a).size === a.length;
  assert.ok(unique(DEVICES) && unique(HOUSES) && unique(TOOLS) && unique(ANALYSIS.map(a => a.id)));
  assert.equal(DEVICES.length, 8);
  assert.deepEqual(Object.keys(FIX_OK).sort(), [...DEVICES].sort());
  for (const l of ['it', 'en']) {
    const t = texts[l];
    assert.deepEqual(Object.keys(t.devices).sort(), [...ITEMS].sort(), l);
    assert.deepEqual(Object.keys(t.p2.houses).sort(), [...HOUSES].sort(), l);
    assert.deepEqual(Object.keys(t.p3.tools).sort(), [...TOOLS].sort(), l);
    assert.ok(ANALYSIS.every(a => t.p3.kinds[a.kind] && t.p2.houses[a.house]), l);
    assert.equal(t.tutorial.length, 3, 'tutorial di 3 schermate al massimo');
    assert.equal(t.summary.length, 3);
    for (const k of Object.keys(QUIZ)) assert.equal(t.p3[k].options.length, 4);
    assert.ok(!/mirai/i.test(JSON.stringify(t)), 'niente casi reali');
  }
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
  const r = { x: 4, y: 1, w: 2, h: 1 };
  assert.ok(touches(r, 4, 2) && touches(r, 5, 2) && touches(r, 3, 1) && touches(r, 6, 1));
  assert.ok(!touches(r, 3, 2) && !touches(r, 4, 1) && !touches(r, 7, 1), 'non in diagonale, non dentro');
  const a = { id: 'a', x: 2, y: 1 }, b = { id: 'b', x: 3, y: 2 };
  assert.equal(nearTarget([a, b], 3, 1, [-1, 0]).id, 'a', 'quello davanti');
  assert.equal(nearTarget([a, b], 3, 1, [0, 1]).id, 'b', 'quello davanti');
  assert.equal(nearTarget([a, b], 3, 1, [0, -1]).id, 'a', 'altrimenti uno accanto');
  assert.equal(nearTarget([a, b], 8, 8, [0, 1]), null);
  assert.deepEqual(faceTo(r, 4, 2), [0, -1]);
  assert.deepEqual(faceTo(r, 3, 1), [1, 0]);
  assert.deepEqual(faceTo(r, 6, 1), [-1, 0]);
  assert.deepEqual(faceTo(r, 4, 0), [0, 1]);
});

// Ogni oggetto del mondo si raggiunge a piedi dalla partenza, e la partenza è libera.
for (const [name, map, targets] of [
  ['casa', HOUSE, Object.values(HOUSE.devices)],
  ['centrale', CONTROL, [CONTROL.boss, ...CONTROL.stations]],
  // fase 4: il rifugio ha casse e branda in più; gli oggetti da non usare diventano arredo
  ['rifugio', { ...HOUSE, blocks: [...HOUSE.blocks, ...HOUSE.ruinBlocks, ...ITEMS.filter(d => !FIX_DEVICES.includes(d)).map(d => HOUSE.devices[d])] },
    FIX_DEVICES.map(d => HOUSE.devices[d])],
]) {
  test(`mondo ${name}: partenza libera e ogni oggetto raggiungibile`, () => {
    const g = makeGrid(map.cols, map.rows, [...map.blocks, ...targets]);
    assert.ok(isFree(g, ...map.start));
    for (const r of targets) assert.ok(findPath(g, map.start, (x, y) => touches(r, x, y)), JSON.stringify(r));
    assert.equal(map.door, map.start[0], 'la porta è sotto la partenza');
  });
}

test('mondi: un dispositivo per ogni id, una casa del villaggio per ogni id', () => {
  assert.deepEqual(Object.keys(HOUSE.devices).sort(), [...ITEMS].sort());
  assert.deepEqual(Object.keys(TOWN.houses), HOUSES);
  assert.equal(CONTROL.stations.length, 3);
});

// Da tenere in ogni attività: stesse chiavi, stesse lunghezze, nessun testo vuoto.
test('italiano e inglese hanno gli stessi testi', () => {
  const shape = x => {
    if (typeof x === 'string') { assert.ok(x.trim(), 'testo vuoto'); return 'testo'; }
    return Array.isArray(x) ? x.map(shape) : Object.fromEntries(Object.keys(x).sort().map(k => [k, shape(x[k])]));
  };
  assert.deepEqual(shape(texts.en), shape(texts.it));
});
