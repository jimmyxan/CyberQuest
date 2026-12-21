// Regole dell'attività mg_botnet, senza DOM e senza testi.
import { DEVICES, SAFE, ITEMS, FIX_DEVICES, FIX_OK, ANALYSIS, TARGET, TOOLS, TUNE, QUIZ } from './data.js';

// Fase 1: risposte { id: 'yes' | 'no' } per ogni oggetto di ITEMS.
// I dispositivi sono tutti vulnerabili: ogni "no" è un falso sicuro. Gli oggetti di SAFE non si infettano: ogni "sì" è un falso allarme.
export const allAnswered = answers => ITEMS.every(d => answers[d] === 'yes' || answers[d] === 'no');
export const countFalseSafe = answers => DEVICES.filter(d => answers[d] === 'no').length;
export const countFalseRisk = answers => SAFE.filter(d => answers[d] === 'yes').length;

// Fase 2: a elapsed ms su duration, quanti dispositivi sono infetti e quante case sono accese.
// La crescita è lenta all'inizio e poi accelera; la prima casa (quella della fase 1) si accende subito.
export function spread(elapsed, duration, total, houses) {
  const k = Math.min(1, Math.max(0, elapsed / duration));
  return { count: Math.round(total * k * k), lit: k <= 0 ? 0 : Math.min(houses, Math.floor(k * houses) + 1) };
}

// Fase 3: risposte a scelta.
export const isRight = (quiz, i) => QUIZ[quiz] === i;

// Fase 3, analisi. Anomalo = troppe richieste al secondo. Colpevole = anomalo E diretto al server attaccato (TARGET):
// un dispositivo con tante richieste verso un altro server (l'esca del censimento) non partecipa all'attacco.
export const isAnomalous = rps => rps > TUNE.anomaly;
export const isGuilty = ({ rps, dst }) => isAnomalous(rps) && dst === TARGET;
// selected = id scelti. right = colpevoli trovati, missed = colpevoli non scelti,
// wrong = normali scelti, decoy = anomali ma non colpevoli, scelti.
export function checkSelection(selected, items = ANALYSIS) {
  const s = new Set(selected);
  const right = [], missed = [], wrong = [], decoy = [];
  for (const it of items) {
    if (isGuilty(it)) (s.has(it.id) ? right : missed).push(it.id);
    else if (s.has(it.id)) (isAnomalous(it.rps) ? decoy : wrong).push(it.id);
  }
  return { right, missed, wrong, decoy, ok: !missed.length && !wrong.length && !decoy.length };
}

// Fase 3, abbinamento: pairs = { strumento: funzione }. Ogni strumento va con la funzione dello stesso id.
export function checkMatch(pairs, tools = TOOLS) {
  const right = tools.filter(t => pairs[t] === t);
  const wrong = tools.filter(t => pairs[t] != null && pairs[t] !== t);
  return { right, wrong, ok: right.length === tools.length };
}

// Fase 4: choice = indice della contromisura scelta.
export const checkFix = (device, choice) => FIX_OK[device] === choice;

// Completata quando tutti i dispositivi della casa sono protetti.
export const isComplete = safe => FIX_DEVICES.every(d => safe.has(d));

// ---------- movimento nei mondi esplorabili (caselle) ----------
// Griglia: g[y][x] = true se la casella è bloccata. Il bordo è sempre muro.
export function makeGrid(cols, rows, rects) {
  const g = Array.from({ length: rows }, (_, y) => Array.from({ length: cols }, (_, x) => x === 0 || y === 0 || x === cols - 1 || y === rows - 1));
  for (const r of rects) {
    for (let y = r.y; y < r.y + (r.h ?? 1); y++) for (let x = r.x; x < r.x + (r.w ?? 1); x++) if (g[y]?.[x] !== undefined) g[y][x] = true;
  }
  return g;
}
export const isFree = (g, x, y) => g[y]?.[x] === false;
export const inside = (r, x, y) => x >= r.x && x < r.x + (r.w ?? 1) && y >= r.y && y < r.y + (r.h ?? 1);

// (x, y) è accanto al rettangolo, in orizzontale o in verticale (non in diagonale).
export function touches(r, x, y) {
  const w = r.w ?? 1, h = r.h ?? 1;
  const inX = x >= r.x && x < r.x + w, inY = y >= r.y && y < r.y + h;
  return (inX && (y === r.y - 1 || y === r.y + h)) || (inY && (x === r.x - 1 || x === r.x + w));
}

// Percorso più breve (in caselle libere) dalla casella from a una che soddisfa goal(x, y).
// Ritorna i passi senza la partenza: [] se si è già arrivati, null se non si può arrivare.
const STEPS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export function findPath(g, [sx, sy], goal) {
  if (goal(sx, sy)) return [];
  const prev = new Map([[`${sx},${sy}`, null]]);
  const queue = [[sx, sy]];
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i];
    for (const [dx, dy] of STEPS) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (!isFree(g, nx, ny) || prev.has(k)) continue;
      prev.set(k, `${x},${y}`);
      if (goal(nx, ny)) {
        const path = [];
        for (let c = k; c !== `${sx},${sy}`; c = prev.get(c)) path.unshift(c.split(',').map(Number));
        return path;
      }
      queue.push([nx, ny]);
    }
  }
  return null;
}

// L'oggetto con cui si può interagire da (x, y): prima quello verso cui si guarda, poi uno qualsiasi accanto.
export function nearTarget(targets, x, y, [dx, dy]) {
  const near = targets.filter(r => touches(r, x, y));
  return near.find(r => inside(r, x + dx, y + dy)) ?? near[0] ?? null;
}

// Direzione in cui guardare per avere davanti il rettangolo r, stando in (x, y) accanto a lui.
export function faceTo(r, x, y) {
  if (y < r.y) return [0, 1];
  if (y >= r.y + (r.h ?? 1)) return [0, -1];
  return x < r.x ? [1, 0] : [-1, 0];
}
