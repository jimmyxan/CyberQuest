// Regole dell'attività, senza DOM e senza testi.
import { TUNE, THREATS } from './data.js';

// Fasi: popups (prime pubblicità), flood (invasione), killed (processo terminato), clean (minaccia rimossa).
export const infected = phase => phase === 'popups' || phase === 'flood';

// Quante pubblicità aprire dopo un'azione (close | fake | click | idle).
// open = aperte adesso, closed = chiuse finora (questa compresa).
export function respawn({ phase, action, open, closed, cap }) {
  if (!infected(phase)) return 0;
  const wanted = phase === 'flood' ? cap : { close: closed < 2 ? 1 : 2, fake: 2, click: 3, idle: 1 }[action];
  return Math.max(0, Math.min(cap - open, wanted));
}
export const floods = ({ phase, open, closed, cap }) => phase === 'popups' && (closed >= TUNE.closesToFlood || open >= cap / 2);

// Gestione attività: esito di "Termina processo".
export const killOutcome = proc => ({ adware: 'solved', legit: 'wrong', system: 'denied' })[proc.kind];
export const needsHint = errors => errors >= TUNE.hintAfter;

// Carico mostrato: oscilla attorno al valore medio; quello dell'adware cresce con le finestre aperte (share 0–1).
export function load(proc, tick, share = 1) {
  const wave = Math.sin(tick * 1.7 + proc.mem);
  const base = proc.kind === 'adware' ? proc.cpu * (0.65 + share * 0.35) : proc.cpu;
  return { cpu: Math.max(0, Math.round(base + wave * Math.min(4, base / 4))), mem: Math.round(proc.mem * (1 + wave * 0.02)) };
}

// Ordina senza toccare l'originale: dir 1 crescente, -1 decrescente.
export const sortRows = (rows, key, dir) => [...rows].sort((a, b) =>
  dir * (typeof a[key] === 'string' ? a[key].localeCompare(b[key], 'en', { sensitivity: 'base' }) : a[key] - b[key]));

// Antivirus: cosa può fare a fine scansione, e quante minacce ha trovato al punto p (0–1).
export const scanOutcome = phase => (infected(phase) ? 'locked' : phase === 'killed' ? 'removable' : 'clean');
export const foundAt = p => THREATS.filter(x => p >= x.at).length;

// n punti (centri, in frazioni dello schermo) che lo coprono tutto, in ordine sparso.
export function slots(n, cols, rnd = Math.random) {
  const rows = Math.ceil(n / cols), jitter = () => 0.5 + (rnd() - 0.5) * 0.4;
  return Array.from({ length: n }, (_, i) => ({ x: (i % cols + jitter()) / cols, y: (Math.floor(i / cols) + jitter()) / rows, k: rnd() }))
    .sort((a, b) => a.k - b.k);
}

// Posizione ammessa di una finestra. inside: tutta dentro, se ci sta. Altrimenti (trascinamento) può uscire dai lati
// e dal basso, ma resta sempre un pezzo di barra del titolo da riprendere, e in alto non esce mai.
export function clampPos(x, y, size, desk, inside = false) {
  const keep = 90, bar = 44;
  const [minX, maxX, maxY] = inside ? [0, desk.w - size.w, desk.h - size.h] : [keep - size.w, desk.w - keep, desk.h - bar];
  return { x: Math.round(Math.max(Math.min(x, maxX), minX)), y: Math.round(Math.max(Math.min(y, maxY), 0)) };
}
