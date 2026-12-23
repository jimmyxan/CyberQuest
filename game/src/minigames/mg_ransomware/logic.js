// Regole dell'attività, senza DOM e senza testi.
import { CREDS, NODES, MOVES, ORDER, BUDGET, ATTACKS } from './data.js';

// Falso login: accetta solo le credenziali inventate, così nessuno usa una password vera.
export const loginOk = (mail, pass) => mail.trim().toLowerCase() === CREDS.mail && pass.trim() === CREDS.pass;

// Contagio: un computer in più a ogni passo, finché la rete è accesa.
export const spread = (hit, netOn) => (netOn ? Math.min(NODES, hit + 1) : hit);
export const GOOD_MOVES = MOVES.filter(m => m.good).map(m => m.id);
export const emergencyOver = done => GOOD_MOVES.every(id => done.has(id));

// Recupero: il passo giusto è sempre il primo che manca.
export const nextStep = done => ORDER.find(id => !done.has(id)) ?? null;

// La rete si riaccende solo a dati ripristinati su un sistema pulito.
export const canReconnect = ({ step, restored, files }) => step === 'restore' && restored === files;

// Difese scelte: al massimo BUDGET.
export function toggle(sel, id) {
  const s = new Set(sel);
  if (!s.delete(id) && s.size < BUDGET) s.add(id);
  return s;
}
// Prova finale: per ogni attacco stopped (e da quale difesa), recovered o hit.
export const outcomes = sel => ATTACKS.map(({ id, by }) => {
  const d = by.find(x => sel.has(x));
  return { id, by: d ?? null, result: d ? 'stopped' : sel.has('back') ? 'recovered' : 'hit' };
});
export const stopped = list => list.filter(x => x.result === 'stopped').length;
export function verdict(sel) {
  const all = stopped(outcomes(sel)) === ATTACKS.length, back = sel.has('back');
  return all ? (back ? 'full' : 'noBackup') : back ? 'onlyBackup' : 'gap';
}

export const countdown = s => [s / 3600 | 0, (s / 60 | 0) % 60, s % 60].map(x => String(x).padStart(2, '0')).join(':');
export function shuffle(list, rnd = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// Posizione ammessa di una finestra (come mg_adware). inside: tutta dentro, se ci sta; altrimenti resta sempre afferrabile.
export function clampPos(x, y, size, desk, inside = false) {
  const keep = 90, bar = 44;
  const [minX, maxX, maxY] = inside ? [0, desk.w - size.w, desk.h - size.h] : [keep - size.w, desk.w - keep, desk.h - bar];
  return { x: Math.round(Math.max(Math.min(x, maxX), minX)), y: Math.round(Math.max(Math.min(y, maxY), 0)) };
}
