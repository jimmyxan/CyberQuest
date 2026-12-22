// Regole dell'attività bh_sqli (mini lezione e livello 1), senza DOM e senza testi. Specifica: docs/blackhat_sqli.md §5–6.
import {
  USER, FIRST_PASSWORD, ROWS, STEPS, GRADED, OPTIONS, OPEN_QUOTE_ERROR, SYNTAX_ERROR, FIELDS, RIGHT_SLOTS,
} from './data.js';

export const HINT2_AFTER = 2;                                        // errori nel passo prima della soluzione
export const SCORE = { start: 100, hint: 10, error: 2, min: 40 };
export const PICKS = ['name', 'password'];                           // pezzi della query scritti dall'utente

export const newGame = () => ({
  at: 0,
  done: false,         // il passo è completato: si può andare avanti
  won: false,
  choice: null,        // ultima scelta del passo
  fails: 0,            // errori nel passo
  errors: 0,           // errori che tolgono punti
  hint: 0,             // suggerimento mostrato: 0, 1, 2
  hints2: 0,           // soluzioni viste
  found: [],
  slots: [null, null],
});

export const step = g => STEPS[g.at];
export const isAfter = (g, id) => g.at > STEPS.findIndex(s => s.id === id);
export const score = g => Math.max(SCORE.min, SCORE.start - g.hints2 * SCORE.hint - g.errors * SCORE.error);
// Posto del passo dentro la sua fase: { n: 2, total: 4 }.
export function place(g) {
  const mates = STEPS.filter(s => s.stage === step(g).stage);
  return { n: mates.indexOf(step(g)) + 1, total: mates.length };
}
const option = (id, choice) => OPTIONS[id].find(o => o.id === choice);
const rightOf = id => OPTIONS[id].find(o => o.right);

// ----- le mosse: restituiscono 'right', 'wrong' oppure null se la mossa non vale -----
function outcome(g, ok) {
  if (ok) { g.done = true; return 'right'; }
  g.fails++;
  if (GRADED.includes(step(g).id)) g.errors++;
  return 'wrong';
}
export function choose(g, id) {
  if (g.done || step(g).kind !== 'choose' || !option(step(g).id, id) || g.choice === id) return null;
  g.choice = id;
  return outcome(g, !!option(step(g).id, id).right);
}
export function login(g) {
  if (g.done || step(g).kind !== 'login') return null;
  return outcome(g, true);
}
export function pick(g, id) {
  if (g.done || step(g).kind !== 'pick' || g.found.includes(id)) return null;
  if (!PICKS.includes(id)) return outcome(g, false);
  g.found.push(id);
  if (g.found.length === PICKS.length) g.done = true;
  return 'right';
}
// Un campo va nel primo posto libero; con tutti e due i posti pieni si controlla da solo.
export function assign(g, field) {
  if (g.done || step(g).kind !== 'bind' || !FIELDS.includes(field) || g.slots.includes(field)) return null;
  g.slots[g.slots.indexOf(null)] = field;
  if (g.slots.includes(null)) return 'placed';
  if (RIGHT_SLOTS.every((f, i) => g.slots[i] === f)) return outcome(g, true);
  g.slots = [null, null];
  return outcome(g, false);
}
export function next(g) {
  if (!g.done || g.won) return;
  if (g.at === STEPS.length - 1) { g.won = true; return; }
  g.at++;
  Object.assign(g, { done: false, choice: null, fails: 0, hint: 0 });
}

// ----- suggerimenti -----
export const canSolve = g => g.fails >= HINT2_AFTER;
export function requestHint(g) {
  if (!g.hint) g.hint = 1;
  else if (g.hint === 1 && canSolve(g)) { g.hint = 2; g.hints2++; }
}

// ----- il campo password e la query -----

// Tessere nel campo password: quelle giuste dei passi già fatti, più la scelta attuale.
export function tiles(g) {
  const out = [];
  for (const id of ['close', 'always', 'ignore']) {
    if (isAfter(g, id)) out.push(rightOf(id));
    else if (step(g).id === id && g.choice) out.push(option(id, g.choice));
  }
  return out;
}
export const isParam = g => isAfter(g, 'defend') || (step(g).id === 'defend' && g.done);
// Testo del campo password; null = la password vera, che non si mostra.
export function password(g) {
  if (step(g).id === 'normal') return null;
  return isAfter(g, 'pick') ? tiles(g).map(o => o.text).join(' ') : FIRST_PASSWORD;
}

// La query in righe di pezzi { id, k, text, role, glue }.
//   role: code (scritto dal programmatore), data, command, ignored, slot (?)
//   glue: true = attaccato al pezzo precedente, senza spazio
export function query(g) {
  const s = step(g);
  const base = [{ id: 'select', k: 'select', text: 'SELECT *', role: 'code' }, { id: 'from', k: 'from', text: 'FROM users', role: 'code' }];
  if (s.stage === 'lesson') {
    if (s.id === 'select') return g.choice ? [base] : [];
    const o = g.choice && option(s.id, g.choice);
    return [base, ...(o ? [o.parts.map((p, i) => ({ id: `p${i}`, role: 'code', ...p }))] : [])];
  }
  const where = [{ id: 'where', k: 'where', text: 'WHERE', role: 'code' }, { id: 'colName', k: 'column', text: 'name =', role: 'code' }];
  const and = [{ id: 'and', k: 'and', text: 'AND', role: 'code' }, { id: 'colPassword', k: 'column', text: 'password =', role: 'code' }];
  const semi = { id: 'end', text: ';', role: 'code', glue: true };
  if (isParam(g)) {
    const slot = n => ({ id: `slot${n}`, k: 'slot', text: '?', role: 'slot', n });
    return [base, [...where, slot(1)], [...and, slot(2), semi]];
  }
  const quote = (id, glue, role = 'code') => ({ id, text: '\'', role, glue });
  const line = [...and, quote('q3', false)];
  const list = tiles(g);
  let cut = false;
  if (isAfter(g, 'pick')) {
    let role = 'data';
    for (const [i, o] of list.entries()) {
      if (o.k === 'quote') role = 'command';
      line.push({ id: `t${i}`, k: o.k, text: o.text, role, glue: i === 0 });
      cut ||= role === 'command' && o.k === 'comment';
    }
  } else line.push({ id: 'password', k: 'data', text: FIRST_PASSWORD, role: 'data', glue: true });
  // Dopo il commento il database non legge più nulla; serve uno spazio perché -- valga come commento.
  line.push({ ...quote('q4', !cut), role: cut ? 'ignored' : 'code' }, { ...semi, role: cut ? 'ignored' : 'code' });
  return [base, [...where, quote('q1', false), { id: 'name', k: 'data', text: USER, role: 'data', glue: true }, quote('q2', true)], line];
}
export const sqlText = g => query(g).map(l => l.map((p, i) => (i && !p.glue ? ' ' : '') + p.text).join('')).join('\n');

// ----- la risposta del database -----

// Quali righe passano: AND vale prima di OR, come in SQL.
export function passes(conds, row) {
  const groups = [[]];
  for (const c of conds) { if (c.op === 'OR') groups.push([]); groups.at(-1).push(c); }
  return groups.some(list => list.every(c => c.test(row)));
}
// { status, conds, rows, error }. status: idle (nessuna query), error, pending (non ancora valida), ready (valida, non inviata), ok
export function database(g) {
  const s = step(g);
  const out = (status, conds = [], error = null) => ({
    status, error, conds: conds.map(c => ({ op: c.op, text: c.text, values: ROWS.map(c.test) })),
    rows: ROWS.map(r => passes(conds, r)),
  });
  const idle = { status: 'idle', error: null, conds: [], rows: ROWS.map(() => false) };
  const isUser = { text: 'name = \'iris\'', test: r => r.name === USER };
  const pw = (text, test = () => false) => ({ op: 'AND', text: `password = ${text}`, test });

  if (s.stage === 'lesson') {
    const o = g.choice && option(s.id, g.choice);
    return !o ? idle : o.error ? out('error', [], o.error) : out('ok', o.conds);
  }
  if (s.id === 'send' || s.id === 'pick') return s.id === 'send' && !g.done ? idle : out('ok', [isUser, pw(`'${FIRST_PASSWORD}'`)]);
  if (s.id === 'block') return g.done ? out('ok', [{ ...isUser, text: 'name = ?1' }, pw('?2')]) : idle;
  if (s.id === 'normal') return g.done ? out('ok', [{ ...isUser, text: 'name = ?1' }, pw('?2', r => r.name === USER)]) : idle;
  if (isParam(g)) return idle;

  // attacco, e difese sbagliate con l'attacco che passa ancora
  const [first, second, third] = tiles(g);
  if (!first) return idle;
  if (first.k !== 'quote') return out('ok', [isUser, pw(`'${first.text}'`)]);
  if (!second) return out('error', [], OPEN_QUOTE_ERROR);
  const conds = [isUser, pw('\'\''), second.cond];
  if (!third) return out('pending', conds);
  if (third.k !== 'comment') return out('error', [], third.k === 'quote' ? SYNTAX_ERROR : OPEN_QUOTE_ERROR);
  return out(s.id === 'ignore' || (s.id === 'enter' && !g.done) ? 'ready' : 'ok', conds);
}
