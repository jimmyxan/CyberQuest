// Regole dell'attività wh_password, senza DOM e senza testi. Specifica: docs/whitehat_attivita.md §1.
import { COMMON } from './data.js';

export const RATE = 1e10;            // tentativi al secondo dell'attaccante
export const MAX_LEN = 64;           // caratteri ammessi nel campo
export const STRONG_LEN = 12;        // lunghezza minima di una password forte
export const PASSPHRASE_AFTER = 2;   // tentativi non forti dopo cui si suggerisce la passphrase
const DAY = 86400, YEAR = 365 * DAY;
const STRONG_SECONDS = 1000 * YEAR;
const SEQ_PENALTY = 1000;

const COMMON_SET = new Set(COMMON);
const ROWS = ['abcdefghijklmnopqrstuvwxyz', '0123456789', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm', 'qwertzuiop', 'azertyuiop'];
const SEQS = [...ROWS, ...ROWS.map(r => [...r].reverse().join(''))];

const has = { lower: /[a-z]/, upper: /[A-Z]/, digit: /\d/, symbol: /[^a-zA-Z\d]/ };

// Caratteri possibili per ogni posizione: minuscole 26, maiuscole 26, cifre 10, simboli 33.
export function alphabet(pw) {
  return (has.lower.test(pw) ? 26 : 0) + (has.upper.test(pw) ? 26 : 0) + (has.digit.test(pw) ? 10 : 0) + (has.symbol.test(pw) ? 33 : 0);
}

// Sequenza di almeno 4 caratteri (1234, abcd, qwerty, anche al contrario, maiuscole comprese).
export function hasSequence(pw) {
  const s = pw.toLowerCase();
  for (let i = 0; i + 4 <= s.length; i++) if (SEQS.some(q => q.includes(s.slice(i, i + 4)))) return true;
  return false;
}
export const hasRepeat = pw => /(.)\1{3}/u.test(pw);

// Tempo da mostrare: { unit, n }. unit è la chiave del testo (instant, seconds, …, billion).
export function formatTime(s) {
  if (s < 1) return { unit: 'instant' };
  if (s < 60) return { unit: 'seconds', n: Math.floor(s) };
  if (s < 3600) return { unit: 'minutes', n: Math.floor(s / 60) };
  if (s < DAY) return { unit: 'hours', n: Math.floor(s / 3600) };
  if (s < YEAR) return { unit: 'days', n: Math.floor(s / DAY) };
  if (s / YEAR > 1e9) return { unit: 'billion' };
  return { unit: 'years', n: Math.floor(s / YEAR) };
}

export const levelOf = (seconds, length) =>
  seconds < DAY ? 'weak' : seconds >= STRONG_SECONDS && length >= STRONG_LEN ? 'strong' : 'medium';

// Analisi completa. null se la password è vuota.
export function estimate(pw) {
  const length = [...pw].length;
  if (!length) return null;
  const issues = [];
  let effective = length;
  if (COMMON_SET.has(pw.toLowerCase())) issues.push('common');
  else {
    // parola comune con cifre o simboli in fondo: la parola vale un solo carattere
    const m = /^([a-z]+)([^a-z]+)$/i.exec(pw);
    if (m && COMMON_SET.has(m[1].toLowerCase())) { issues.push('commonWord'); effective = 1 + [...m[2]].length; }
  }
  if (hasSequence(pw)) issues.push('sequence');
  if (hasRepeat(pw)) issues.push('repeat');

  let seconds = issues.includes('common') ? 0 : alphabet(pw) ** effective / 2 / RATE;
  if (issues.includes('sequence') || issues.includes('repeat')) seconds /= SEQ_PENALTY;   // una volta sola

  const level = levelOf(seconds, length);
  const advice = [];
  if (level !== 'strong') {
    if (length < STRONG_LEN) advice.push('length');
    if (!has.upper.test(pw)) advice.push('upper');
    if (!has.digit.test(pw)) advice.push('digit');
    if (!has.symbol.test(pw)) advice.push('symbol');
    if (issues.length) advice.push('avoidCommon');
  }
  const charset = alphabet(pw);
  return { length, charset, combos: charset ** length, level, seconds, guesses: seconds * RATE, time: formatTime(seconds), issues, advice };
}

// Barra del tempo per violarla, da 0 a 1 in scala logaritmica: piena a 1000 anni (soglia della password forte).
export const crackProgress = seconds => Math.min(1, Math.log10(1 + seconds) / Math.log10(1 + STRONG_SECONDS));

// Il suggerimento della passphrase compare dopo il secondo tentativo non forte.
export const showPassphrase = weakAttempts => weakAttempts >= PASSPHRASE_AFTER;
