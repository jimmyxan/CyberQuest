import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advance, captionAt, chapterAt, isOver, nextChapter, prevChapter, stillAt, STILLS } from './logic.js';
import { CAPTIONS, CHAPTERS, DURATION, EVENTS } from './data.js';
import texts from './texts.js';
import { creaStoria } from './story.js';
import { PROBLEMI } from './pixel/base.js';

const LONGEST_NICK = 'WWWWWWWWWWWWWWWW';   // 16 caratteri, i più larghi

test('i sottotitoli sono in ordine, non si sovrappongono e restano abbastanza per leggerli', () => {
  CAPTIONS.forEach(([from, to], i) => {
    assert.ok(from < to && to <= DURATION);
    if (i) assert.ok(from > CAPTIONS[i - 1][1]);
    for (const lang of ['it', 'en']) {
      const letters = texts[lang].scene.captions[i].join(' ').length;
      assert.ok(to - from >= 0.6 + letters / 22, `${lang}: sottotitolo ${i} troppo veloce`);
    }
  });
});

test('ogni capitolo e ogni sottotitolo ha il suo testo', () => {
  for (const lang of ['it', 'en']) {
    assert.equal(texts[lang].chapters.length, CHAPTERS.length);
    assert.equal(texts[lang].scene.captions.length, CAPTIONS.length);
  }
});

test('sottotitolo e capitolo di un istante', () => {
  assert.equal(captionAt(0), -1);
  assert.equal(captionAt(CAPTIONS[2][0]), 2);
  assert.equal(chapterAt(0), 0);
  assert.equal(chapterAt(CHAPTERS[3]), 3);
  assert.equal(chapterAt(DURATION), CHAPTERS.length - 1);
});

test('Avanti va al capitolo dopo e dall\'ultimo alla fine', () => {
  let t = 0, steps = 0;
  while (!isOver(t)) { t = nextChapter(t); steps++; }
  assert.equal(steps, CHAPTERS.length);
  assert.equal(nextChapter(DURATION), DURATION);
});

test('Indietro torna all\'inizio del capitolo, o a quello prima se è appena cominciato', () => {
  assert.equal(prevChapter(CHAPTERS[2] + 5), CHAPTERS[2]);
  assert.equal(prevChapter(CHAPTERS[2] + 0.5), CHAPTERS[1]);
  assert.equal(prevChapter(0.5), 0);
});

test('il tempo si ferma in pausa e non supera la fine', () => {
  assert.equal(advance(10, 0.1, true), 10);
  assert.equal(advance(10, 0.5, false), 10.5);
  assert.equal(advance(DURATION - 0.1, 5, false), DURATION);
});

test('con "riduci movimento" c\'è un\'immagine per ogni sottotitolo e l\'ultima è la fine', () => {
  STILLS.forEach((t, i) => { assert.equal(captionAt(t), i); assert.equal(stillAt(t), i); });
  assert.ok(isOver(STILLS.at(-1)));
  assert.equal(stillAt(0), 0);
});

// Il motore dei disegni segnala da solo scritte fuori posto e caratteri che il font non ha.
for (const lang of ['it', 'en']) {
  test(`${lang}: ogni scritta dei disegni sta nel suo spazio`, () => {
    const { render, W, H } = creaStoria(texts[lang].scene, LONGEST_NICK);
    PROBLEMI.clear();
    for (let t = 0; t <= DURATION; t += 0.5) assert.equal(render(t).length, W * H);
    // le targhette con gli indirizzi IP entrano ed escono dal bordo insieme alle buste: è voluto
    assert.deepEqual([...PROBLEMI].filter(p => !/^testo fuori schermo: "[\d.]+"$/.test(p)), []);
  });
}

test('lo stesso istante dà sempre lo stesso disegno, anche andando avanti e indietro', () => {
  const { render } = creaStoria(texts.it.scene, 'Prova_1');
  const first = render(70).slice();
  render(3);
  render(112);
  assert.deepEqual(render(70), first);
});

test('i lampeggi restano sotto 3 al secondo', () => {
  const { render, W } = creaStoria(texts.it.scene, 'Prova_1');
  const light = c => (0.3 * (c >> 16) + 0.59 * ((c >> 8) & 255) + 0.11 * (c & 255)) / 255;
  // luminosità media di 8 riquadri 120 × 111 (un quarto di larghezza, metà altezza): un lampeggio è una salita e una discesa di almeno il 10%
  const COLS = 4, ROWS = 2;
  const cells = Array.from({ length: COLS * ROWS }, () => ({ low: 1, high: 0, dir: 0, turns: [] }));
  for (let f = 0; f < DURATION * 10; f++) {
    const out = render(f / 10), sum = new Float64Array(COLS * ROWS);
    for (let y = 0; y < ROWS * 111; y += 2) for (let x = 0; x < W; x += 2) sum[Math.floor(y / 111) * COLS + Math.floor(x / 120)] += light(out[y * W + x]);
    cells.forEach((cell, i) => {
      const v = sum[i] / (60 * 55.5);
      cell.low = Math.min(cell.low, v);
      cell.high = Math.max(cell.high, v);
      if (cell.dir >= 0 && v < cell.high - 0.1) { cell.dir = -1; cell.low = v; cell.turns.push(f / 10); }
      else if (cell.dir <= 0 && v > cell.low + 0.1) { cell.dir = 1; cell.high = v; cell.turns.push(f / 10); }
      assert.ok(cell.turns.filter(t => t > f / 10 - 1).length <= 6, `riquadro ${i} a ${f / 10} s`);
    });
  }
});

test('gli eventi della storia cadono dentro la dimostrazione', () => {
  for (const t of Object.values(EVENTS)) assert.ok(t > 0 && t < DURATION);
});

// Da tenere in ogni attività: stesse chiavi, stesse lunghezze, nessun testo vuoto.
test('italiano e inglese hanno gli stessi testi', () => {
  const shape = x => {
    if (typeof x === 'string') { assert.ok(x.trim(), 'testo vuoto'); return 'testo'; }
    return Array.isArray(x) ? x.map(shape) : Object.fromEntries(Object.keys(x).sort().map(k => [k, shape(x[k])]));
  };
  assert.deepEqual(shape(texts.en), shape(texts.it));
});
