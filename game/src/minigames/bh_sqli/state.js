// Stato dell'attività bh_sqli, senza DOM e senza testi.
import { STEPS, LEVELS, EXTRA, LESSON, OPTIONS, PAIRS, CODE_MAX, FIRST_ASK } from './data.js';

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

export const SCORE = { start: 100, hint: 10, error: 2, min: 40 };
// Una copia mescolata.
function shuffle(list, random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
// Ordine delle scelte di un passo, estratto all'inizio del passo. Nella revisione il menu resta fermo.
export function drawOrder(s, random) {
  const ids = OPTIONS[s.id]?.map(o => o.id) ?? PAIRS[s.id]?.list ?? [];
  return s.stage === 'review' ? ids : shuffle(ids, random);
}
export const drawCode = random => 1 + Math.floor(random() * CODE_MAX);

// level = livello da cui partire (1 = dall'inizio). random si può fissare nei test.
export function newGame({ level = 1, random = Math.random } = {}) {
  const at = STEPS.findIndex(s => s.level === level);
  return {
    random,
    first: level,        // primo livello giocato
    at,
    order: drawOrder(STEPS[at], random),   // scelte del passo, nell'ordine di schermo
    done: false,         // il passo è completato: si può andare avanti
    won: false,
    choice: null,        // ultima scelta del passo
    fails: 0,            // errori nel passo
    // per ogni livello: errori che tolgono punti e soluzioni viste
    tally: Object.fromEntries(range(1, EXTRA).map(n => [n, { errors: 0, hints: 0 }])),
    hint: 0,             // suggerimento mostrato: 0, 1, 2
    found: [],           // osserva, livello 2
    slots: [null, null], // query parametrizzata, livello 2
    tiles: [],           // tessere composte liberamente
    sent: false,         // la query composta è stata inviata
    replayed: false,     // verifica: l'attacco è stato ripetuto, manca l'uso normale
    used: {},            // tessere dell'attacco riuscito, per passo: è quello che riparte con le difese
    set: [],             // difese accese
    code: drawCode(random), lo: 1, hi: CODE_MAX, ask: FIRST_ASK, asks: [],   // livello extra
  };
}

export const step = g => STEPS[g.at];
export const isAfter = (g, id) => g.at > STEPS.findIndex(s => s.id === id);
export const tally = g => g.tally[step(g).level];
// Ogni livello ha il suo punteggio.
export function score(g, level = step(g).level) {
  const { errors, hints } = g.tally[level];
  return Math.max(SCORE.min, SCORE.start - hints * SCORE.hint - errors * SCORE.error);
}
// La lezione non ha punteggio.
export const scored = level => level !== LESSON;
export const played = g => range(g.first, step(g).level);
export const stagesOf = level => [...new Set(STEPS.filter(s => s.level === level).map(s => s.stage))];
// Posto del passo dentro la sua fase: { n: 2, total: 4 }.
export function place(g) {
  const mates = STEPS.filter(s => s.stage === step(g).stage && s.level === step(g).level);
  return { n: mates.indexOf(step(g)) + 1, total: mates.length };
}
