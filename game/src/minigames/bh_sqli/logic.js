// Mosse dell'attività bh_sqli, senza DOM e senza testi. Specifica: docs/blackhat_sqli.md
import { STEPS, LEVELS, OPTIONS, FIELDS, RIGHT_SLOTS, COMPOSE, PAIRS, CODE_MAX, MAX_ASKS, FIRST_ASK } from './data.js';
import { step, tally, scored, drawCode, drawOrder } from './state.js';
import { evaluate } from './levels.js';

export * from './state.js';
export { query, database, site, sqlText, evaluate, passes } from './levels.js';

export const HINT2_AFTER = 2;                                        // errori nel passo prima della soluzione
export const PICKS = ['name', 'password'];                           // pezzi della query scritti dall'utente

// Ogni mossa restituisce { out, why }: out = 'right', 'wrong' o 'info'; why = chiave della spiegazione.
// null = la mossa non vale.
function outcome(g, ok, why = null) {
  if (ok) { g.done = true; return { out: 'right', why }; }
  g.fails++;
  if (step(g).graded) tally(g).errors++;
  return { out: 'wrong', why };
}
const can = (g, kind) => !g.done && step(g).kind === kind;

// Una scelta sola.
export function choose(g, id) {
  if (!can(g, 'choose') || g.choice === id) return null;
  const o = OPTIONS[step(g).id].find(x => x.id === id);
  if (!o) return null;
  g.choice = id;
  return outcome(g, !!o.right, id);
}
// Il pulsante del sito.
export const send = g => (can(g, 'send') ? outcome(g, true) : null);
// Verifica della correzione: la prima chiamata ripete l'attacco, la seconda prova l'uso normale.
export function verify(g) {
  if (!can(g, 'verify')) return null;
  if (g.replayed) return outcome(g, true);
  g.replayed = true;
  return { out: 'info', why: 'attack' };
}
// I pezzi della query che arrivano dai campi.
export function pick(g, id) {
  if (!can(g, 'pick') || g.found.includes(id)) return null;
  if (!PICKS.includes(id)) return outcome(g, false, 'wrong');
  g.found.push(id);
  return g.found.length === PICKS.length ? outcome(g, true) : { out: 'info', why: 'half' };
}
// Un campo va nel primo posto libero; con tutti e due i posti pieni si controlla da solo.
export function assign(g, field) {
  if (!can(g, 'bind') || !FIELDS.includes(field) || g.slots.includes(field)) return null;
  g.slots[g.slots.indexOf(null)] = field;
  if (g.slots.includes(null)) return { out: 'info', why: 'half' };
  if (RIGHT_SLOTS.every((f, i) => g.slots[i] === f)) return outcome(g, true);
  g.slots = [null, null];
  return outcome(g, false, 'wrong');
}

// Tessere libere: si mettono e si tolgono, poi si invia.
export function toggleTile(g, id) {
  if (!can(g, 'compose')) return null;
  const { tiles, max } = COMPOSE[step(g).id];
  if (g.tiles.includes(id)) g.tiles = g.tiles.filter(x => x !== id);
  else if (g.tiles.length < max && tiles.some(x => x.id === id)) g.tiles = [...g.tiles, id];
  else return null;
  g.sent = false;
  return { out: 'info', why: null };
}
export function submit(g) {
  if (!can(g, 'compose') || g.sent) return null;
  g.sent = true;
  const { why } = evaluate(step(g).id, g.tiles);
  if (why === 'success') g.used[step(g).id] = g.tiles;
  if (why === 'success' && step(g).id === 'first') record(g, FIRST_ASK);
  return outcome(g, why === 'success', why);
}

// Difese a coppie: si accendono e si spengono per vedere l'effetto, poi si conferma.
export function toggleDefence(g, id) {
  if (!can(g, 'pair') || !PAIRS[step(g).id].list.includes(id)) return null;
  if (g.set.includes(id)) { g.set = g.set.filter(x => x !== id); return { out: 'info', why: null }; }
  if (g.set.length === 2) return null;
  g.set = [...g.set, id];
  return { out: 'info', why: id };
}
export function confirm(g) {
  if (!can(g, 'pair') || g.set.length !== 2) return null;
  const { right } = PAIRS[step(g).id];
  const ok = right.every(id => g.set.includes(id));
  return outcome(g, ok, ok ? null : g.set.includes('params') ? 'onlyParams' : 'noParams');
}

// Domande sì o no sul codice.
export function setAsk(g, value) {
  if (!can(g, 'guess')) return null;
  const n = Math.min(CODE_MAX - 1, Math.max(1, value));
  if (n === g.ask) return null;
  g.ask = n;
  return { out: 'info', why: null };
}
function record(g, n) {
  const yes = g.code > n;
  g.asks.push({ n, yes });
  if (yes) g.lo = n + 1; else g.hi = n;
  return yes;
}
export function askCode(g) {
  if (!can(g, 'guess')) return null;
  // Una domanda di cui si sa già la risposta non si consuma.
  if (g.ask < g.lo || g.ask >= g.hi) return { out: 'info', why: 'useless' };
  const yes = record(g, g.ask);
  if (g.lo === g.hi) return outcome(g, true);
  if (g.asks.length < MAX_ASKS) return { out: 'info', why: yes ? 'yes' : 'no' };
  Object.assign(g, { code: drawCode(g.random), lo: 1, hi: CODE_MAX, ask: FIRST_ASK, asks: [] });
  return outcome(g, false, 'over');
}

export function next(g) {
  if (!g.done || g.won) return;
  const after = STEPS[g.at + 1]?.level;
  // Il percorso finisce con l'ultimo livello: l'extra si gioca solo se lo si sceglie.
  if (!after || (step(g).level === LEVELS && after > LEVELS)) { g.won = true; return; }
  g.at++;
  Object.assign(g, { done: false, choice: null, fails: 0, hint: 0, tiles: [], sent: false, replayed: false, set: [], order: drawOrder(step(g), g.random) });
}

// ----- suggerimenti -----
// Nella lezione bastano il suggerimento e le spiegazioni: la soluzione non c'è.
export const hasSolution = g => scored(step(g).level);
export const canSolve = g => hasSolution(g) && g.fails >= HINT2_AFTER;
export function requestHint(g) {
  if (!g.hint) g.hint = 1;
  else if (g.hint === 1 && canSolve(g)) { g.hint = 2; tally(g).hints++; }
}
