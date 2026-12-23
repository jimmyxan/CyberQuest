// Regole dell'attività, senza DOM e senza testi.
import { TARGETS } from './data.js';

export const target = id => TARGETS.find(t => t.id === id);

export const newGame = () => ({ won: new Set() });
export const canFinish = g => g.won.size > 0;      // basta una mail riuscita

export function shuffle(list, random = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Un tentativo su un profilo: risposte scelte, ordine delle risposte.
export function newAttempt(id, random) {
  const t = target(id);
  return { id, picks: {}, order: orders(t, random) };
}
const orders = (t, random) => Object.fromEntries(t.slots.map(s => [s.id, shuffle(s.options, random)]));

export function pick(a, slotId, option) {
  const slot = target(a.id).slots.find(s => s.id === slotId);
  if (!slot?.options.includes(option)) return false;
  a.picks[slotId] = option;
  return true;
}

// Primo spazio vuoto dopo quello indicato (poi si riparte dall'inizio); null se la mail è completa.
export function nextEmpty(a, from) {
  const ids = target(a.id).slots.map(s => s.id);
  const start = ids.indexOf(from) + 1;
  return [...ids.slice(start), ...ids.slice(0, start)].find(id => !a.picks[id]) ?? null;
}
export const isReady = a => nextEmpty(a) === null;

// La persona legge la mail pezzo per pezzo e si ferma al primo che non la convince.
export function send(g, a) {
  if (!isReady(a)) return null;
  const steps = [];
  for (const s of target(a.id).slots) {
    const ok = a.picks[s.id] === s.right;
    steps.push({ slot: s.id, option: a.picks[s.id], ok });
    if (!ok) return { fooled: false, steps };
  }
  g.won.add(a.id);
  return { fooled: true, steps };
}

// Dopo un rifiuto: si toglie il pezzo sospetto, le risposte cambiano posto.
export function retry(a, result, random) {
  const bad = result.steps.find(s => !s.ok);
  if (bad) delete a.picks[bad.slot];
  a.order = orders(target(a.id), random);
  return bad?.slot ?? null;
}
