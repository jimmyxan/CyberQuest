// Regole dell'attività, senza DOM e senza testi: ricerca, obiettivi, aiuti, allenamento.
import { run, tokens } from './sql.js';
import { HEAD, TAIL, SAFE_QUERY, GOALS, FREE_FROM, OFFER_AFTER, LESSONS, REPAIR, DEFENCE } from './data.js';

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

// Risposta del sito a un testo. safe: con la riga riparata, cioè con il testo mandato a parte.
export function respond(text, db, safe = false) {
  const query = safe ? SAFE_QUERY : HEAD + text + TAIL, values = safe ? [`%${text}%`] : [];
  const r = run(query, db, { params: values });
  const parts = safe ? [['', query]] : pieces(query, [HEAD.length, HEAD.length + text.length]);
  const typed = safe ? parts : [['', HEAD], ['data', text], ['', TAIL]];     // il testo prima di essere letto: tutto dato
  return Object.assign(r, { text, values, typed, parts, asData: !parts.some(([k]) => k === 'cmd' || k === 'end'), ignored: parts.some(([k]) => k === 'cut') });
}

// used: le query con cui il giocatore ha raggiunto ogni obiettivo. Nella difesa si rifanno quelle.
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
// moves: mosse riuscite sulla riga. used: gli attacchi da rifare, quelli scritti dal giocatore (o le soluzioni, se non li ha fatti).
export const newDefence = game => ({
  db: game.db, moves: 0, got: DEFENCE.map(() => false), misses: 0, hint: 0,
  used: Object.fromEntries(DEFENCE.filter(x => x.was).map(({ was }) => [was, game.used[was] ?? GOALS.find(g => g.id === was).solution])),
});
export const defenceStep = d => DEFENCE[d.got.indexOf(false)]?.id ?? null;     // null = difesa finita
export const repairing = d => REPAIR[d.moves] ?? null;                         // null = riga riparata
export const DEFENCE_HINTS = 2;                                               // un indizio, poi la soluzione
export const moreDefenceHint = d => { if (defenceStep(d)) d.hint = Math.min(DEFENCE_HINTS, d.hint + 1); return d.hint; };
export const offersDefenceHint = d => !!defenceStep(d) && d.misses >= OFFER_AFTER;
const onward = d => { d.misses = 0; d.hint = 0; };

// Una mossa sulla riga: piece è 'start', 'text', 'end' o 'mark'. Vero se la porta avanti.
export function repair(d, piece) {
  if (piece !== repairing(d)?.right) { d.misses++; return false; }
  d.moves++;
  onward(d);
  if (!repairing(d)) d.got[0] = true;
  return true;
}

// Una ricerca sul sito riparato, confrontata con quello che succedeva prima. fresh = obiettivo appena raggiunto (il più avanti), o -1.
export function retry(d, typed) {
  const r = respond(clean(typed), d.db, true), before = respond(r.text, d.db);
  const passed = ({ was }) => (was ? GOALS.find(g => g.id === was).ok(before, d.db) && !r.rows.some(x => leaked(x, d.db)) : !!before.error && r.rows.length > 0);
  const hits = DEFENCE.map((g, i) => i > 0 && !d.got[i] && passed(g)), step = defenceStep(d);
  hits.forEach((h, i) => { if (h) d.got[i] = true; });
  r.fresh = hits.lastIndexOf(true);
  if (defenceStep(d) !== step) onward(d); else d.misses++;
  return r;
}
