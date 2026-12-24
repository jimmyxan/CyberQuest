// Regole dell'attività, senza DOM e senza testi: ricerca, obiettivi, aiuti, allenamento.
import { run, tokens } from './sql.js';
import { HEAD, TAIL, OLD_HEAD, SAFE_QUERY, BANNED, GOALS, FREE_FROM, OFFER_AFTER, LESSONS, FIXES, FLAW, DEFENCE, GUESS, OTHER_ATTACK } from './data.js';

// ----- la ricerca nel sito -----
// Le tastiere degli smartphone trasformano ' in ’ e -- in —: qui tornano come si scrivono in SQL.
export const clean = text => text.replace(/[‘’]/g, '\'').replace(/—/g, '--');

// Divide la query in pezzi [tipo, testo], con la stessa lettura che fa il database.
// '' = del sito, data = testo, end = la virgoletta con cui il giocatore chiude il testo, cmd = comando, cut = ignorato, bad = illeggibile.
// spans: dove comincia e dove finisce ogni testo del giocatore.
export function pieces(q, ...spans) {
  const list = tokens(q), out = [];
  const closing = spans.map(([a, b]) => list.find(x => x.t === 'str' && x.a < a && x.b > a && x.b <= b)).filter(Boolean);
  for (let i = 0; i < q.length; i++) {
    const x = list.find(y => i >= y.a && i < y.b), mine = spans.find(([a, b]) => i >= a && i < b);
    let kind = 'cmd';
    if (closing.some(c => i === c.b - 1)) kind = 'end';
    else if (x?.t === 'comment' && (!mine || i >= x.a + 2)) kind = 'cut';
    else if (!mine) kind = x?.t === 'illegal' ? 'bad' : '';
    else if (x && x.a < mine[0] && x.t !== 'illegal') kind = 'data';
    if (out.length && out.at(-1)[0] === kind) out.at(-1)[1] += q[i]; else out.push([kind, q[i]]);
  }
  return out;
}

// Risposta del sito a un testo, con le correzioni accese. page: 'search' (la ricerca) o 'old' (la vecchia pagina, dove vale solo l'account).
export function respond(text, db, fixes = [], page = 'search') {
  const on = f => fixes.includes(f) && (page === 'search' || f === 'rights');
  if (on('words') && BANNED.test(text)) return { text, refused: true, parts: [], asData: true, ignored: false };
  const head = page === 'old' ? OLD_HEAD : HEAD, value = on('params') ? `%${text}%` : null;
  const query = value === null ? head + text + TAIL : SAFE_QUERY;
  const r = run(query, db, { params: [value], allow: on('rights') ? ['documents'] : undefined });
  const parts = value === null ? pieces(query, [head.length, head.length + text.length]) : [['', query]];
  const typed = value === null ? [['', head], ['data', text], ['', TAIL]] : parts;     // il testo prima di essere letto: tutto dato
  return Object.assign(r, { text, values: value === null ? [] : [value], typed, parts, asData: !parts.some(([k]) => k === 'cmd' || k === 'end'), ignored: parts.some(([k]) => k === 'cut') });
}

// used: le query con cui il giocatore ha raggiunto ogni obiettivo. Nella difesa si rilanciano quelle.
export const newGame = db => ({ db, got: GOALS.map(() => false), used: {}, misses: 0, hint: 0 });
export const current = s => s.got.indexOf(false);          // -1 = missione finita

// Esegue la ricerca e aggiorna la missione. fresh = obiettivo appena raggiunto (il più avanti), o -1.
export function search(s, typed) {
  const r = respond(clean(typed), s.db);
  const was = current(s), hits = GOALS.map((g, i) => !s.got[i] && !!g.ok(r, s.db));
  r.fresh = hits.lastIndexOf(true);
  hits.forEach((h, i) => { if (h || (r.fresh >= FREE_FROM && i < FREE_FROM)) s.got[i] = true; if (h) s.used[GOALS[i].id] = r.text; });
  if (current(s) !== was) { s.misses = 0; s.hint = 0; } else s.misses++;
  r.why = r.fresh < 0 ? why(r, current(s) < 0) : null;
  return r;
}

// Righe che il sito non doveva mostrare.
export const leaked = (row, db) => !db.documents.rows.some(d => d[2] === 1 && d[0] === row[0] && d[1] === row[1]);

// Chiave della spiegazione di una ricerca che non ha raggiunto nulla.
function why(r, over) {
  if (r.error) {
    if (r.error.startsWith('unrecognized token')) return 'open';
    if (r.error.startsWith('SELECTs')) return 'columns';
    if (r.error.startsWith('no such')) return 'name';
    if (r.error.startsWith('You can only')) return 'single';
    return 'syntax';
  }
  if (!r.text.trim()) return 'empty';
  if (r.asData) return r.rows.length ? 'data' : /--|\b(union|select|or|and)\b/i.test(r.text) ? 'inside' : 'nothing';
  return over ? 'over' : 'valid';
}

// ----- aiuti: due indizi, poi la soluzione -----
export const offersHint = s => current(s) >= 0 && s.misses >= OFFER_AFTER;
export const HINTS = 3;
export const moreHint = s => { if (current(s) >= 0) s.hint = Math.min(HINTS, s.hint + 1); return s.hint; };

// ----- che cosa capisce il server: dalla query letta, con le parole di w (texts.js) -----
export function meaning(ast, ignored, w) {
  const fill = (text, v) => text.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
  const join = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} ${w.and} ${a.at(-1)}`);
  const value = e => {
    if (e.k === 'val') return e.v === null ? 'NULL' : typeof e.v === 'string' ? fill(w.quoted, { x: e.v }) : String(e.v);
    if (e.k === 'col') return e.name;
    if (e.k === 'neg') return `-${value(e.e)}`;
    if (e.k === 'cat' || e.k === 'math') return `${value(e.l)} ${e.o ?? '||'} ${value(e.r)}`;
    return `(${condition(e)})`;
  };
  const condition = e => {
    if (e.k === 'and' || e.k === 'or') {
      return [e.l, e.r].map(x => (e.k === 'and' && x.k === 'or' ? `(${condition(x)})` : condition(x))).join(` ${e.k === 'and' ? w.and : w.or} `);
    }
    if (e.k === 'not') return fill(w.not, { x: condition(e.e) });
    if (e.k === 'null') return fill(e.no ? w.notNull : w.isNull, { a: value(e.e) });
    if (e.k === 'cmp' && e.o === '=' && e.r.k === 'val' && e.r.v === '') return fill(w.blank, { a: value(e.l) });
    if (e.k === 'cmp') return `${value(e.l)} ${e.o} ${value(e.r)}`;
    if (e.k !== 'like') return value(e);
    const a = value(e.l);
    if (e.r.k !== 'val' || e.r.v === null) return fill(w.like, { a, x: value(e.r) });
    const p = String(e.r.v), x = p.replace(/^%+|%+$/g, '');
    if (!x) return fill(p ? w.anything : w.blank, { a });
    return fill(p.startsWith('%') ? (p.endsWith('%') ? w.contains : w.ends) : p.endsWith('%') ? w.starts : w.is, { a, x });
  };
  const text = ast.parts.map((s, i) => fill(i ? w.add : w.give, { cols: join(s.items.map(x => (x.k === 'star' ? w.all : value(x)))) })
    + (s.from ? fill(w.from, { table: s.from }) : '') + (s.where ? fill(w.where, { x: condition(s.where) }) : '') + '.').join(' ');
  const more = [...(ast.order.length ? [fill(w.order, { x: join(ast.order.map(o => (o.down ? fill(w.down, { x: value(o.e) }) : value(o.e)))) })] : []),
    ...(ast.limit ? [fill(w.limit, { n: value(ast.limit) })] : []), ...(ignored ? [w.ignored] : [])];
  return [text, ...more].join(' ');
}

// ----- allenamento -----
export const newLesson = page => ({ page, on: LESSONS[page].cards.filter(c => !c.sw).map(c => c.id), step: 0, bet: null, before: null });
export const asking = l => !!LESSONS[l.page].guess && l.bet === null;            // la previsione va data prima di accendere
export const lessonDone = l => l.step === LESSONS[l.page].steps.length;
export function lessonQuery(l, codeOf) {
  const query = `${LESSONS[l.page].cards.filter(c => l.on.includes(c.id)).map(codeOf).join(' ')};`, at = query.indexOf('--');
  return { query, cut: at >= 0, parts: pieces(query, [at, at < 0 ? at : at + 2]) };
}
// Accende o spegne un comando. Esito: 'step' (passo riuscito), 'slip' (AND senza il suo WHERE), 'free'.
export function flip(l, id, db, codeOf) {
  const { cards, steps } = LESSONS[l.page];
  l.before = run(lessonQuery(l, codeOf).query, db).rows ?? l.before;
  l.on = l.on.includes(id) ? l.on.filter(x => x !== id) : [...l.on, id];
  const lit = cards.filter(c => c.sw && l.on.includes(c.id)).map(c => c.id);
  const want = steps[l.step];
  if (want && want.length === lit.length && want.every(x => lit.includes(x))) { l.step++; return 'step'; }
  return run(lessonQuery(l, codeOf).query, db).error ? 'slip' : 'free';
}
// Righe con il confronto: mark = 'new' (appena arrivata), 'gone' (appena uscita) o ''.
export function compare(rows, before) {
  const key = x => x.join('|'), has = (list, x) => list.some(y => key(y) === key(x));
  return [...rows.map(row => ({ row, mark: before && !has(before, row) ? 'new' : '' })),
    ...(before ?? []).filter(x => !has(rows, x)).map(row => ({ row, mark: 'gone' }))];
}

// ----- la difesa -----
export const newDefence = game => ({
  db: game.db, step: 0, fixes: [], bet: null, results: null, misses: 0, hint: 0,
  used: Object.fromEntries(['reserved', 'emails'].map(id => [id, game.used[id] ?? GOALS.find(g => g.id === id).solution])),
});
export const defenceStep = d => DEFENCE[d.step] ?? null;           // null = difesa finita
const advance = d => { d.step++; d.misses = 0; d.hint = 0; };
const miss = d => { d.misses++; return false; };
export const moreDefenceHint = d => { if (defenceStep(d)) d.hint = Math.min(HINTS, d.hint + 1); return d.hint; };
export const offersDefenceHint = d => !!defenceStep(d) && d.misses >= OFFER_AFTER;

export function pickLine(d, id) { if (id !== FLAW) return miss(d); advance(d); return true; }
export function toggleFix(d, id) { d.fixes = FIXES.filter(f => (f === id ? !d.fixes.includes(f) : d.fixes.includes(f))); d.results = null; }

// Il collaudo: gli attacchi del giocatore, uno nuovo, una ricerca normale e, alla fine, la vecchia pagina.
// plain: titolo con una parola che il filtro scambia per un comando.
export function tests(d, plain) {
  return [
    { id: 'reserved', text: d.used.reserved, attack: true }, { id: 'emails', text: d.used.emails, attack: true },
    { id: 'other', text: OTHER_ATTACK, attack: true }, { id: 'plain', text: plain },
    ...(DEFENCE.indexOf('limit') <= d.step ? [{ id: 'old', text: d.used.emails, attack: true, page: 'old' }] : []),
  ];
}
const isEmail = row => row.some(v => /@boreale\.example$/.test(v));
export function runTests(d, plain) {
  d.results = tests(d, plain).map(x => {
    const r = respond(x.text, d.db, d.fixes, x.page);
    // Dalla vecchia pagina devono smettere di uscire le email: i permessi non chiudono il buco.
    const out = x.attack ? (r.rows ?? []).filter(row => (x.page === 'old' ? isEmail(row) : leaked(row, d.db))) : [];
    return { ...x, r, out, ok: x.attack ? !out.length : !!r.rows?.some(row => row[0] === plain) };
  });
  const fails = id => d.results.some(x => x.id === id && !x.ok), open = ['reserved', 'emails', 'other'].some(fails), closed = !open && !fails('plain');
  if (defenceStep(d) === 'close') {
    if (closed) { advance(d); return 'closed'; }
    miss(d);
    if (!d.fixes.length) return 'untouched';
    if (!open) return 'strict';
    if (d.fixes.includes('words')) return 'filter';
    return d.fixes.includes('rights') ? 'partial' : 'hidden';
  }
  if (!closed) { miss(d); return 'reopened'; }
  if (fails('old')) { miss(d); return 'old'; }
  if (defenceStep(d) === 'limit') advance(d);
  return 'limited';
}

// La ricerca con l'apostrofo, sul sito corretto. title: il documento da ritrovare.
export function checkSearch(d, typed, title) {
  const r = respond(clean(typed), d.db, d.fixes);
  r.found = !!r.rows?.some(row => row[0] === title) && r.text.includes('\'');
  r.guessed = d.bet === GUESS;
  if (r.found && defenceStep(d) === 'check') advance(d); else miss(d);
  return r;
}
