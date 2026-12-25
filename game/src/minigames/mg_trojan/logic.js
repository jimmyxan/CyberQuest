// Regole dell'attività, senza DOM e senza testi.
import { TUNE, THREATS } from './data.js';

// Fasi, in ordine: search (cerca e scarica), install, slow (sintomi), stats (statistiche), hunt (caccia al processo),
// killed (processo terminato), clean (minacce rimosse).
export const PHASES = ['search', 'install', 'slow', 'stats', 'hunt', 'killed', 'clean'];
// Da infetto gpuhelper.exe è in esecuzione: rallenta tutto, compare in Gestione attività e pesa sulle statistiche.
export const infected = phase => ['slow', 'stats', 'hunt'].includes(phase);

// Sintomi: il gioco che non parte, più almeno un altro.
export const enoughSymptoms = seen => seen.has('game') && seen.size >= TUNE.symptoms;

// Statistiche: i tre valori anomali da segnare.
export const ANOMALIES = ['cpu', 'gpu', 'up'];
export const isAnomaly = id => ANOMALIES.includes(id);
export const allMarked = marked => ANOMALIES.every(id => marked.has(id));

// Gestione attività: prima di «hunt» si guarda e basta.
export const canKill = phase => ['hunt', 'killed', 'clean'].includes(phase);
export const killOutcome = proc => ({ malware: 'solved', legit: 'wrong', system: 'denied' })[proc.kind];
export const needsHint = errors => errors >= TUNE.hintAfter;

// Carico di ogni processo a un dato istante. Il malware prende tutta la CPU e la GPU libere: il totale resta al 99–100%.
const wave = (v, seed, tick) => Math.max(0, Math.round(v + Math.sin(tick * 1.7 + seed) * Math.min(4, v / 4)));
const sum = (rows, key) => rows.reduce((n, r) => n + r[key], 0);
export function loads(procs, tick) {
  const rows = procs.map(p => ({ id: p.id, cpu: wave(p.cpu, p.mem, tick), gpu: wave(p.gpu, p.mem, tick), up: wave(p.up, p.mem, tick),
    mem: Math.round(p.mem * (1 + Math.sin(tick * 1.7 + p.mem) * 0.02)) }));
  const bad = rows[procs.findIndex(p => p.kind === 'malware')];
  if (bad) for (const key of ['cpu', 'gpu']) bad[key] = (tick % 3 ? 100 : 99) - (sum(rows, key) - bad[key]);
  return rows;
}
// Statistiche di sistema: le stesse righe, sommate. Disco e download restano normali.
export const totals = (rows, tick) => ({ cpu: sum(rows, 'cpu'), gpu: sum(rows, 'gpu'), disk: wave(18, 5, tick), down: wave(2, 9, tick), up: sum(rows, 'up') });

// Ordina senza toccare l'originale: dir 1 crescente, -1 decrescente.
export const sortRows = (rows, key, dir) => [...rows].sort((a, b) =>
  dir * (typeof a[key] === 'string' ? a[key].localeCompare(b[key], 'en', { sensitivity: 'base' }) : a[key] - b[key]));

// Antivirus. stale = non trova nulla perché il suo archivio è vecchio; locked = file in uso.
export const scanOutcome = phase => (infected(phase) ? 'locked' : { killed: 'removable', clean: 'clean' }[phase] ?? 'stale');
export const foundAt = p => THREATS.filter(x => p >= x.at).length;

// Suggerimenti: il prossimo livello (1–3); dopo il terzo resta il terzo.
export const nextHint = i => Math.min(3, i + 1);

// Posizione ammessa di una finestra. inside: tutta dentro, se ci sta. Altrimenti (trascinamento) può uscire dai lati
// e dal basso, ma resta sempre un pezzo di barra del titolo da riprendere, e in alto non esce mai.
export function clampPos(x, y, size, desk, inside = false) {
  const keep = 90, bar = 44;
  const [minX, maxX, maxY] = inside ? [0, desk.w - size.w, desk.h - size.h] : [keep - size.w, desk.w - keep, desk.h - bar];
  return { x: Math.round(Math.max(Math.min(x, maxX), minX)), y: Math.round(Math.max(Math.min(y, maxY), 0)) };
}
