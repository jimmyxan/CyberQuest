// Regole dell'attività mg_botnet, senza DOM e senza testi.
import { DEVICES, ANSWERS, TECHNIQUES } from './data.js';

export const STAGES = ['intro', 'traffic', 'devices', 'defense', 'match', 'cleanup', 'end'];

export const BOTS = DEVICES.filter(d => d.kind === 'bot').map(d => d.id);

export const isTrafficCorrect = i => i === ANSWERS.traffic;
export const isDefenseCorrect = i => i === ANSWERS.defense;
export const isCleanupCorrect = i => i === ANSWERS.cleanup;

// Valuta i dispositivi selezionati nella postazione 2.
// result: 'library' (falso positivo), 'regular' (dispositivo normale), 'missing' (manca un bot), 'correct'.
// device: il primo dispositivo che ha causato l'errore, o null.
export function evaluateSelection(selected) {
  const chosen = DEVICES.filter(d => selected.includes(d.id));
  const backup = chosen.find(d => d.kind === 'backup');
  if (backup) return { result: 'library', device: backup.id };
  const human = chosen.find(d => d.kind === 'human');
  if (human) return { result: 'regular', device: human.id };
  const missing = BOTS.find(id => !selected.includes(id));
  if (missing) return { result: 'missing', device: missing };
  return { result: 'correct', device: null };
}

// Associazione della postazione 3: giusta se tecnica e funzione hanno lo stesso id.
export const matches = (technique, fn) => TECHNIQUES.includes(technique) && technique === fn;

export const allMatched = matched => TECHNIQUES.every(id => matched.includes(id));

// Quartieri da cui parte l'attacco: le loro linee sulla mappa a muro pulsano più veloci.
export const isHotZone = zone => DEVICES.some(d => d.zone === zone && d.kind === 'bot');

// Stato della stanza a ogni fase: spie del rack, monitor che lampeggia, linee dei quartieri, espressione dell'NPC.
export function sceneFor(stage) {
  const i = STAGES.indexOf(stage);
  if (i < 0) throw new Error(`fase sconosciuta: ${stage}`);
  const at = name => i >= STAGES.indexOf(name);
  return {
    rack: at('cleanup') ? 'green' : at('match') ? 'yellow' : 'red',
    alarm: !at('cleanup'),
    hot: !at('end'),
    npc: at('end') ? 'relieved' : 'worried',
  };
}

// Ordine casuale delle risposte (Fisher–Yates): order[posizione] = indice originale della risposta.
// random si può passare per i test; di default è Math.random.
export function shuffledOrder(n, random = Math.random) {
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

// Punti del grafico: x da 0 a width, y da height (valore 0) a 0 (valore massimo).
export function chartPoints(values, width, height) {
  const max = Math.max(...values);
  const step = values.length > 1 ? width / (values.length - 1) : 0;
  return values.map((v, i) => ({ x: i * step, y: height - (max ? (v / max) * height : 0) }));
}
