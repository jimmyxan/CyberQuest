import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advance, back, fade, forward, forwardStill, isLast, isOver, isWaiting, newShow, replay, restart, saying, serverTime } from './logic.js';
import { EVENTS, FADE, SERVER_END, STEPS, TYPING } from './data.js';
import texts from './texts.js';
import { creaStoria } from './story.js';
import { PROBLEMI } from './pixel/base.js';

const LONGEST_NICK = 'WWWWWWWWWWWWWWWW';   // 16 caratteri, i più larghi
const at = (step, time = STEPS[step].stop, held = 0) => ({ step, time, held, live: time + held, cut: Infinity });
// tutta la dimostrazione, con il giocatore che aspetta "pause" secondi su ogni frase
function* watch(dt, pause) {
  let s = newShow();
  for (;;) {
    yield s;
    if (s.held < pause) s = advance(s, dt);
    else if (isLast(s)) return;
    else s = forward(s);
  }
}

test('ogni passo ha la sua frase e il suo capitolo, in ordine', () => {
  for (const lang of ['it', 'en']) {
    assert.equal(texts[lang].scene.captions.length, STEPS.length);
    assert.equal(texts[lang].chapters.length, STEPS.at(-1).chapter + 1);
  }
  STEPS.forEach((s, i) => {
    assert.ok(s.from <= s.say && s.say < s.stop, `passo ${i}`);
    if (i) assert.ok(s.from >= STEPS[i - 1].stop && [0, 1].includes(s.chapter - STEPS[i - 1].chapter), `passo ${i}`);
    if (s.server) assert.ok(s.server[0] < s.server[1] && s.server[1] <= SERVER_END, `passo ${i}`);
  });
});

test('quando la storia si ferma la frase è già scritta per intero', () => {
  for (const lang of ['it', 'en']) STEPS.forEach((s, i) => {
    assert.ok(saying(at(i)) * TYPING >= texts[lang].scene.captions[i].join('').length, `${lang}: passo ${i}`);
  });
});

test('la storia si ferma a ogni passo finché il giocatore non va avanti', () => {
  let s = newShow();
  for (let i = 0; i < 6000; i++) s = advance(s, 0.1);   // 10 minuti
  assert.equal(s.step, 0);
  assert.equal(s.time, STEPS[0].stop);
  assert.ok(s.held > 500 && s.live > 500);
});

test('Avanti completa l\'animazione in corso, poi passa al passo dopo', () => {
  let s = forward(newShow());
  assert.deepEqual([s.step, s.time], [0, STEPS[0].stop]);
  s = forward(s);
  assert.deepEqual([s.step, s.time], [1, STEPS[1].from]);
  for (let i = 0; i < 100; i++) s = forward(s);
  assert.ok(isOver(s));
  assert.equal(forward(s), s);
});

test('Indietro mostra il passo prima già completo; Rivedi e Ricomincia ripartono dall\'inizio', () => {
  const s = at(4);
  assert.deepEqual([back(s).step, isWaiting(back(s))], [3, true]);
  assert.equal(back(at(0)).step, 0);
  assert.deepEqual([replay(s).step, replay(s).time], [4, STEPS[4].from]);
  assert.deepEqual([restart(s).step, restart(s).time], [0, 0]);
});

test('con "riduci movimento" ogni passo è già alla fine', () => {
  let s = at(0);
  while (!isLast(s)) { s = forwardStill(s); assert.ok(isWaiting(s)); }
  assert.equal(forwardStill(s), s);
});

test('mentre la storia aspetta, il server lavora nel suo tratto stabile', () => {
  const i = STEPS.findIndex(s => s.server), { stop, server: [from, to] } = STEPS[i];
  assert.equal(serverTime(at(i, stop - 1)), stop - 1);
  assert.equal(serverTime(at(i, stop, 1)), stop + 1);
  for (let held = to - stop; held < 200; held += 0.7) {
    const t = serverTime(at(i, stop, held));
    assert.ok(t >= from && t < to);
  }
  const plain = STEPS.findIndex(s => !s.server);
  assert.equal(serverTime(at(plain, STEPS[plain].stop, 50)), STEPS[plain].stop);
});

test('i salti sfumano, i passi che continuano dallo stesso istante no', () => {
  const joined = STEPS.findIndex((s, i) => i && s.from === STEPS[i - 1].stop && !STEPS[i - 1].server);
  assert.equal(fade(forward(at(joined - 1))), 1);
  const cut = STEPS.findIndex((s, i) => i && s.from !== STEPS[i - 1].stop);
  assert.equal(fade(forward(at(cut - 1))), 0);
  assert.equal(fade(advance(forward(at(cut - 1)), FADE)), 1);
  // il server che riparte dall'inizio del tratto
  const i = STEPS.findIndex(s => s.server), { stop, server } = STEPS[i];
  assert.equal(advance(at(i, stop, server[1] - stop - 0.05), 0.1).cut, 0);
});

// Il motore dei disegni segnala da solo scritte fuori posto e caratteri che il font non ha.
for (const lang of ['it', 'en']) {
  test(`${lang}: ogni scritta dei disegni sta nel suo spazio`, () => {
    const { render, W, H } = creaStoria(texts[lang].scene, LONGEST_NICK);
    PROBLEMI.clear();
    for (const s of watch(0.5, 2)) assert.equal(render(s).length, W * H);
    // le targhette con gli indirizzi IP entrano ed escono dal bordo insieme alle buste: è voluto
    assert.deepEqual([...PROBLEMI].filter(p => !/^testo fuori schermo: "[\d.]+"$/.test(p)), []);
  });
}

test('lo stesso stato dà sempre lo stesso disegno, anche andando avanti e indietro', () => {
  const { render } = creaStoria(texts.it.scene, 'Prova_1');
  const first = render(at(11, 66, 0)).slice();
  render(at(1));
  render(at(18));
  assert.deepEqual(render(at(11, 66, 0)), first);
});

test('i lampeggi restano sotto 3 al secondo', () => {
  const { render, W } = creaStoria(texts.it.scene, 'Prova_1');
  const light = c => (0.3 * (c >> 16) + 0.59 * ((c >> 8) & 255) + 0.11 * (c & 255)) / 255;
  // luminosità media di 8 riquadri 120 × 111 (un quarto di larghezza, metà altezza): un lampeggio è una salita e una discesa di almeno il 10%
  const COLS = 4, ROWS = 2;
  const cells = Array.from({ length: COLS * ROWS }, () => ({ low: 1, high: 0, dir: 0, turns: [] }));
  let f = 0;
  for (const s of watch(0.1, 3)) {
    const out = render(s), sum = new Float64Array(COLS * ROWS);
    for (let y = 0; y < ROWS * 111; y += 2) for (let x = 0; x < W; x += 2) sum[Math.floor(y / 111) * COLS + Math.floor(x / 120)] += light(out[y * W + x]);
    cells.forEach((cell, i) => {
      const v = sum[i] / (60 * 55.5);
      cell.low = Math.min(cell.low, v);
      cell.high = Math.max(cell.high, v);
      if (cell.dir >= 0 && v < cell.high - 0.1) { cell.dir = -1; cell.low = v; cell.turns.push(f / 10); }
      else if (cell.dir <= 0 && v > cell.low + 0.1) { cell.dir = 1; cell.high = v; cell.turns.push(f / 10); }
      assert.ok(cell.turns.filter(t => t > f / 10 - 1).length <= 6, `riquadro ${i}, passo ${s.step}`);
    });
    f++;
  }
});

test('gli eventi della storia cadono dentro la dimostrazione', () => {
  for (const t of Object.values(EVENTS)) assert.ok(t > 0 && t < SERVER_END);
});

// Da tenere in ogni attività: stesse chiavi, stesse lunghezze, nessun testo vuoto.
test('italiano e inglese hanno gli stessi testi', () => {
  const shape = x => {
    if (typeof x === 'string') { assert.ok(x.trim(), 'testo vuoto'); return 'testo'; }
    return Array.isArray(x) ? x.map(shape) : Object.fromEntries(Object.keys(x).sort().map(k => [k, shape(x[k])]));
  };
  assert.deepEqual(shape(texts.en), shape(texts.it));
});
