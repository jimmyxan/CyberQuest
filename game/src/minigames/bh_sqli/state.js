// Stato dell'attività bh_sqli, senza DOM e senza testi.
import { STEPS, LEVELS, CODE_MAX, FIRST_ASK } from './data.js';

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

export const SCORE = { start: 100, hint: 10, error: 2, min: 40 };
export const drawCode = random => 1 + Math.floor(random() * CODE_MAX);

// level = livello da cui partire (1 = dall'inizio). random si può fissare nei test.
export const newGame = ({ level = 1, random = Math.random } = {}) => ({
  random,
  first: level,        // primo livello giocato
  at: STEPS.findIndex(s => s.level === level),
  done: false,         // il passo è completato: si può andare avanti
  won: false,
  choice: null,        // ultima scelta del passo
  fails: 0,            // errori nel passo
  // per ogni livello: errori che tolgono punti e soluzioni viste
  tally: Object.fromEntries(range(1, LEVELS).map(n => [n, { errors: 0, hints: 0 }])),
  hint: 0,             // suggerimento mostrato: 0, 1, 2
  found: [],           // osserva, livello 1
  slots: [null, null], // query parametrizzata, livello 1
  tiles: [],           // tessere composte liberamente
  sent: false,         // la query composta è stata inviata
  used: {},            // tessere dell'attacco riuscito, per passo: è quello che riparte con le difese
  set: [],             // difese accese
  code: drawCode(random), lo: 1, hi: CODE_MAX, ask: FIRST_ASK, asks: [],   // livello 3
});

export const step = g => STEPS[g.at];
export const isAfter = (g, id) => g.at > STEPS.findIndex(s => s.id === id);
export const tally = g => g.tally[step(g).level];
// Ogni livello ha il suo punteggio.
export function score(g, level = step(g).level) {
  const { errors, hints } = g.tally[level];
  return Math.max(SCORE.min, SCORE.start - hints * SCORE.hint - errors * SCORE.error);
}
export const played = g => range(g.first, step(g).level);
export const stagesOf = level => [...new Set(STEPS.filter(s => s.level === level).map(s => s.stage))];
// Posto del passo dentro la sua fase: { n: 2, total: 4 }.
export function place(g) {
  const mates = STEPS.filter(s => s.stage === step(g).stage && s.level === step(g).level);
  return { n: mates.indexOf(step(g)) + 1, total: mates.length };
}
