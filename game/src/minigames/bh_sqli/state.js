// Stato dell'attività bh_sqli, senza DOM e senza testi.
import { STEPS, CODE_MAX, FIRST_ASK } from './data.js';

export const SCORE = { start: 100, hint: 10, error: 2, min: 40 };
export const drawCode = random => 1 + Math.floor(random() * CODE_MAX);

// level = livello da cui partire (1 = dall'inizio). random si può fissare nei test.
export const newGame = ({ level = 1, random = Math.random } = {}) => ({
  random,
  at: STEPS.findIndex(s => s.level === level),
  done: false,         // il passo è completato: si può andare avanti
  won: false,
  choice: null,        // ultima scelta del passo
  fails: 0,            // errori nel passo
  errors: 0,           // errori che tolgono punti
  hint: 0,             // suggerimento mostrato: 0, 1, 2
  hints2: 0,           // soluzioni viste
  found: [],           // osserva, livello 1
  slots: [null, null], // query parametrizzata, livello 1
  tiles: [],           // tessere composte liberamente
  sent: false,         // la query composta è stata inviata
  set: [],             // difese accese
  code: drawCode(random), lo: 1, hi: CODE_MAX, ask: FIRST_ASK, asks: [],   // livello 3
});

export const step = g => STEPS[g.at];
export const isAfter = (g, id) => g.at > STEPS.findIndex(s => s.id === id);
export const score = g => Math.max(SCORE.min, SCORE.start - g.hints2 * SCORE.hint - g.errors * SCORE.error);
export const stagesOf = level => [...new Set(STEPS.filter(s => s.level === level).map(s => s.stage))];
// Posto del passo dentro la sua fase: { n: 2, total: 4 }.
export function place(g) {
  const mates = STEPS.filter(s => s.stage === step(g).stage && s.level === step(g).level);
  return { n: mates.indexOf(step(g)) + 1, total: mates.length };
}
