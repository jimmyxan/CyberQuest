// Regole dell'indagine, senza DOM e senza testi. Ogni verdetto è true oppure la chiave della spiegazione (texts.tasks.<compito>.why).
import { TRAITS, POSTS, STORIES, EMAIL, DANE, REAL, NAMES, handleOf } from './data.js';

// I compiti in ordine e il passo (0-5) a cui appartengono: l'ultimo passo ne ha tre.
export const TASKS = ['traits', 'post', 'account', 'email', 'handle', 'proof', 'name', 'choice'];
export const STEP_OF = [0, 1, 2, 3, 4, 5, 5, 5];
export const STEPS = 6;

// App (e rapporto) che si aprono solo da un certo compito in poi.
export const UNLOCK = { case: 'traits', snap: 'post', pere: 'email', report: 'proof' };
export const unlocked = (what, i) => i >= TASKS.indexOf(UNLOCK[what]);

export const CRIME = '2026-12-12T23:41';        // ora del danno

export const judge = {
  traits(picked) {
    const wrong = TRAITS.find(x => picked.includes(x.id) && !x.ok);
    return wrong ? wrong.id : picked.length < TRAITS.filter(x => x.ok).length ? 'few' : true;
  },
  post(id) {
    const p = POSTS[id] ?? STORIES[id];
    if (p.at.slice(0, 10) !== CRIME.slice(0, 10)) return p.at > CRIME ? 'late' : 'date';
    return p.at > CRIME ? 'late' : p.him ? true : 'absent';
  },
  account: id => (id === 'dax' ? true : ['blond', 'star'].includes(id) ? id : 'other'),
  email: mail => (mail === EMAIL ? true : 'dane'),
  handle: user => (user === REAL ? true : 'nick'),
  proof: id => (id === 'bday' ? true : 'nothing'),
  name(text) {
    const words = clean(text);
    if (words.join(' ') === clean(REAL_NAME).join(' ')) return true;
    return !words.length ? 'empty' : words.length < 2 ? 'half' : 'wrong';
  },
  choice: id => (id === 'police' ? true : id),
};

const REAL_NAME = NAMES[1];
// Parole di un nome, in qualunque ordine, senza accenti, maiuscole, punti o cifre.
const clean = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^a-z]+/).filter(Boolean).sort();

// Ricerca di Snapmatic: per nome utente o nome, con o senza @.
export const find = (q, ids, accounts) => {
  const n = q.trim().replace(/^@/, '').toLowerCase();
  return ids.filter(id => handleOf(id).includes(n) || accounts[id].name.toLowerCase().includes(n));
};
// Sorprese nella ricerca -> chiave del testo in texts.snap.eggs.
export function egg(q) {
  const n = q.toLowerCase().replace(/[^a-z0-9]/g, '');
  return ['67', 'sixseven', 'seisette'].includes(n) ? 'six' : n === 'hunter2' ? 'hunter2' : /^(buongiorn|goodmorning)/.test(n) ? 'hello' : null;
}

// Comando scritto al bot -> { type, arg }: user e email = trovati; none = nessun risultato;
// at = username con la @; swap = email cercata come username o viceversa; syntax = comando incompleto o sconosciuto.
export function command(text) {
  const [cmd = '', kind = '', ...rest] = text.trim().toLowerCase().split(/\s+/);
  const arg = rest.join(' ');
  if (cmd === '/help' || cmd === '/start') return { type: 'help' };
  if (cmd !== '/search' || !['user', 'email'].includes(kind) || !arg) return { type: 'syntax' };
  if (kind === 'user') {
    if (arg.startsWith('@')) return { type: 'at', arg };
    if (arg.includes('@')) return { type: 'swap', arg };
    return { type: arg === handleOf('dax') ? 'user' : 'none', arg };
  }
  if (!arg.includes('@')) return { type: 'swap', arg };
  return { type: arg === EMAIL ? 'email' : arg === DANE ? 'dane' : 'none', arg };
}
