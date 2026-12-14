import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  STAGES, BOTS, isTrafficCorrect, isDefenseCorrect, isCleanupCorrect, evaluateSelection,
  matches, allMatched, isHotZone, sceneFor, chartPoints, shuffledOrder,
} from './logic.js';
import { DEVICES, ANSWERS, TECHNIQUES, FUNCTION_ORDER, ZONES, NORMAL } from './data.js';
import texts from './texts.js';

test('domande a scelta: solo la risposta della specifica è giusta (B)', () => {
  for (const check of [isTrafficCorrect, isDefenseCorrect, isCleanupCorrect]) {
    assert.ok(check(1));
    for (const i of [0, 2, 3, -1]) assert.ok(!check(i));
  }
});

test('i bot sono telecamera, router e termostato', () => {
  assert.deepEqual([...BOTS].sort(), ['camera', 'router', 'thermostat']);
});

test('selezione giusta: i tre bot, in qualsiasi ordine', () => {
  assert.deepEqual(evaluateSelection(['thermostat', 'camera', 'router']), { result: 'correct', device: null });
});

test('la Biblioteca selezionata è il falso positivo, anche insieme ai bot', () => {
  assert.equal(evaluateSelection(['library']).result, 'library');
  assert.equal(evaluateSelection(['camera', 'router', 'thermostat', 'library']).result, 'library');
});

test('un dispositivo regolare selezionato viene indicato', () => {
  assert.deepEqual(evaluateSelection(['camera', 'router', 'thermostat', 'pcF']), { result: 'regular', device: 'pcF' });
  assert.deepEqual(evaluateSelection(['tabletB']), { result: 'regular', device: 'tabletB' });
});

test('se manca un bot lo si segnala', () => {
  assert.deepEqual(evaluateSelection(['camera', 'router']), { result: 'missing', device: 'thermostat' });
  assert.equal(evaluateSelection([]).result, 'missing');
});

test('id sconosciuti nella selezione vengono ignorati', () => {
  assert.equal(evaluateSelection(['camera', 'router', 'thermostat', 'boh']).result, 'correct');
});

test('associazione: ogni tecnica solo con la sua funzione', () => {
  for (const a of TECHNIQUES) for (const b of TECHNIQUES) assert.equal(matches(a, b), a === b);
  assert.ok(!matches('boh', 'boh'));
  assert.ok(!allMatched(['firewall', 'rateLimit', 'antiDdos']));
  assert.ok(allMatched(['segmentation', 'antiDdos', 'rateLimit', 'firewall']));
});

test('le funzioni sono mostrate tutte, in un ordine diverso dalle tecniche', () => {
  assert.deepEqual([...FUNCTION_ORDER].sort(), [...TECHNIQUES].sort());
  assert.ok(FUNCTION_ORDER.some((id, i) => TECHNIQUES[i] !== id));
});

test('le linee calde della mappa sono quelle dei quartieri dei bot (C, D, E)', () => {
  assert.deepEqual(ZONES.filter(isHotZone), ['C', 'D', 'E']);
});

test('scena: rosso durante l\'attacco, giallo col filtro, verde dopo le difese, NPC sollevato solo alla fine', () => {
  assert.deepEqual(sceneFor('intro'), { rack: 'red', alarm: true, hot: true, npc: 'worried' });
  assert.deepEqual(sceneFor('defense'), { rack: 'red', alarm: true, hot: true, npc: 'worried' });
  assert.deepEqual(sceneFor('match'), { rack: 'yellow', alarm: true, hot: true, npc: 'worried' });
  assert.deepEqual(sceneFor('cleanup'), { rack: 'green', alarm: false, hot: true, npc: 'worried' });
  assert.deepEqual(sceneFor('end'), { rack: 'green', alarm: false, hot: false, npc: 'relieved' });
  assert.throws(() => sceneFor('boh'));
  assert.equal(STAGES.length, 7);
});

test('risposte mescolate: sempre una permutazione completa', () => {
  for (let k = 0; k < 200; k++) {
    const order = shuffledOrder(4);
    assert.deepEqual([...order].sort(), [0, 1, 2, 3]);
  }
  assert.deepEqual(shuffledOrder(0), []);
  assert.deepEqual(shuffledOrder(1), [0]);
});

test('risposte mescolate: la risposta giusta finisce in ogni posizione', () => {
  const seen = new Set();
  for (let k = 0; k < 400; k++) seen.add(shuffledOrder(4).indexOf(ANSWERS.traffic));
  assert.deepEqual([...seen].sort(), [0, 1, 2, 3]);
});

test('risposte mescolate: con un generatore fisso il risultato è prevedibile', () => {
  assert.deepEqual(shuffledOrder(4, () => 0), [1, 2, 3, 0]);
  assert.deepEqual(shuffledOrder(4, () => 0.999), [0, 1, 2, 3]);
});

test('grafico: punti nell\'area, il massimo in alto', () => {
  const pts = chartPoints([0, 50, 100], 200, 80);
  assert.deepEqual(pts, [{ x: 0, y: 80 }, { x: 100, y: 40 }, { x: 200, y: 0 }]);
  assert.deepEqual(chartPoints([0, 0], 10, 10), [{ x: 0, y: 10 }, { x: 10, y: 10 }]);
});

test('dati coerenti con la specifica', () => {
  assert.equal(DEVICES.length, 7);
  for (const d of DEVICES) {
    if (d.kind === 'human') assert.ok(d.rps <= NORMAL.max);
    else assert.ok(d.rps > NORMAL.max);
  }
  assert.equal(new Set(DEVICES.map(d => d.ip)).size, DEVICES.length);
});

test('ogni dato ha il suo testo e il numero di opzioni torna', () => {
  for (const lang of ['it', 'en']) {
    const t = texts[lang];
    for (const d of DEVICES) assert.ok(t.devices[d.id], `${lang}: manca ${d.id}`);
    for (const id of TECHNIQUES) {
      for (const k of ['techniques', 'functions', 'matchExplain', 'matchHint']) assert.ok(t[k][id], `${lang}: manca ${k}.${id}`);
    }
    for (const stage of STAGES) assert.ok(t.steps[stage], `${lang}: manca steps.${stage}`);
    assert.ok(ANSWERS.traffic < t.trafficOptions.length);
    assert.equal(t.defenseOptions.length, t.defenseExplain.length);
    assert.equal(t.cleanupOptions.length, t.cleanupExplain.length);
  }
});

// Da tenere in ogni attività: stesse chiavi, stesse lunghezze, nessun testo vuoto.
test('italiano e inglese hanno gli stessi testi', () => {
  const shape = x => {
    if (typeof x === 'string') { assert.ok(x.trim(), 'testo vuoto'); return 'testo'; }
    return Array.isArray(x) ? x.map(shape) : Object.fromEntries(Object.keys(x).sort().map(k => [k, shape(x[k])]));
  };
  assert.deepEqual(shape(texts.en), shape(texts.it));
});
