// Regole dell'attività rh_incident (risposta a un incidente su un server), senza DOM e senza testi.
import { TERMINAL } from './data.js';

export const SECONDS = 600;          // tempo totale quando l'attività gira da sola (senza il timer del motore)
export const PENALTY_MS = 15000;     // ogni azione sbagliata toglie 15 s

// ---------- countdown ----------
// Stesso contratto del timer del motore: { left() → ms (negativo = tempo supplementare), penalize(ms) }.
export function localTimer(seconds = SECONDS, clock = Date.now) {
  let end = clock() + seconds * 1000;
  return { left: () => end - clock(), penalize: ms => { end -= ms; } };
}
// 09:42 oppure −01:05 (tempo supplementare). I secondi positivi si arrotondano per eccesso: 00:00 solo a tempo finito.
export function fmt(ms) {
  const s = ms > 0 ? Math.ceil(ms / 1000) : Math.floor(-ms / 1000);
  const t = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  return ms > 0 || s === 0 ? t : `−${t}`;
}
// TODO(danno economico): contatore in euro accanto al countdown, in tempo reale:
//   danno = minuti trascorsi dall'allarme × costo al minuto del fermo per Hostaria (sito offline, penali verso
//   il cliente, dati esposti), con il totale nel rapporto. Serve il tempo trascorso: aggiungere elapsed() al timer
//   (anche a quello del motore) e una costante COST_PER_MINUTE regolabile.

// ---------- fase 2: righe del terminale ----------
const LINES = Object.fromEntries(TERMINAL.flatMap(c => c.lines.map(l => [l.id, l])));
export const REQUIRED = ['account', 'process', 'connection'];   // indicatori da trovare
// → { ioc: categoria } se la riga è sospetta, { decoy: chiave } se è normale, null se è un'intestazione.
export function markLine(id) {
  const l = LINES[id];
  return l?.ioc ? { ioc: l.ioc } : l?.decoy ? { decoy: l.decoy } : null;
}
export const found = marked => new Set([...marked].map(id => LINES[id]?.ioc).filter(Boolean));

// ---------- fase 3: isolamento ----------
// c = { net: 'prod' | 'quarantine' | 'unplugged', blockIp, blockAll, disableDeploy } → 'ok' o la chiave dell'errore.
export function isolationResult(c) {
  if (c.net === 'unplugged') return 'unplugged';
  if (c.blockAll) return 'blockAll';
  if (c.net !== 'quarantine') return c.blockIp ? 'onlyIp' : 'notIsolated';
  if (!c.blockIp) return 'noBlock';
  if (!c.disableDeploy) return 'account';
  return 'ok';
}

// ---------- fase 4: backup ----------
// Giusto: l'ultimo backup prima dell'intrusione delle 02:14.
const BACKUP_RESULT = { b0: 'old', b1: 'ok', b2: 'after', ev: 'evidence' };
export const backupResult = id => BACKUP_RESULT[id];

// ---------- fase 5: ordine del piano di ricostruzione ----------
// Si controllano solo le precedenze necessarie: valgono anche gli ordini equivalenti.
// → null se l'ordine va bene, altrimenti la chiave della prima regola violata.
export function orderErrors(seq) {
  const at = id => seq.indexOf(id);
  if (seq.length !== 6 || ['rebuild', 'patch', 'creds', 'restore', 'verify', 'online'].some(id => at(id) < 0)) return 'incomplete';
  if (at('rebuild') !== 0) return 'rebuildFirst';
  if (at('online') !== 5) return 'onlineLast';
  if (at('verify') < at('patch') || at('verify') < at('restore')) return 'verifyLate';
  return null;
}

// ---------- passi ----------
// s = stato: { snapshot: 'none' | 'running' | 'done', maintenance, marked (Set), isolated, backup, executed }.
// ok = indice della risposta giusta; qFirst = la domanda viene prima del compito.
export const STEPS = [
  { ok: 2, qFirst: true, done: s => s.snapshot === 'done' && s.maintenance },
  { ok: 0, done: s => REQUIRED.every(c => found(s.marked).has(c)) },
  { done: s => s.isolated },
  { done: s => s.backup === 'b1' },
  { done: s => s.executed },
];
export const isCorrect = (step, i) => STEPS[step].ok === i;
