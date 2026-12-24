// Prova finale: tre pagine di tre siti diversi. Dati e regole, senza DOM; i testi stanno in texts.js (final).
import { run } from './sql.js';
import { clean, pieces } from './logic.js';

const MEMBERS = [['Bruno', 'bruno@vega.example', '7305'], ['Dario', 'dario@vega.example', '4417'], ['Sara', 'sara@vega.example', '2968']];
const AUTHORS = ['E. Fonti', 'R. Hale', 'M. Oliva', 'C. Dorn'];
const READERS = [['Nadia', 'nadia@levante.example'], ['Oscar', 'oscar@levante.example']];
const PRICES = [[25, 9], [90, 70], [15, 12], [60, 20]];            // prezzo e costo: l'ordine di partenza è diverso da tutti gli altri
const SORTS = ['title', 'price'];
const text = (...names) => names.map(n => [n, 'text']);

// Una pagina. query: pezzi scritti dal sito, { paste } = campo incollato, { bind } = campo mandato a parte (un segnaposto).
// guard: righe aggiunte da una correzione, che possono rifiutare il testo. flaw: riga da trovare, null se la pagina è a posto.
// tests: hit = l'attacco è riuscito, o la pagina ha funzionato.
export const CASES = [
  { id: 'gym', file: 'login.js', post: true, fields: ['email', 'code'],
    chips: ['OR', '\'', 'sara@vega.example', 'UNION', '--'],
    db: () => ({ members: { cols: text('name', 'email', 'code'), rows: MEMBERS } }),
    query: fix => (fix === 'params' ? ['SELECT name FROM members WHERE email = ', { bind: 'email' }, ' AND code = ', { bind: 'code' }, ';']
      : ['SELECT name FROM members WHERE email = \'', { paste: 'email' }, '\' AND code = ', ...(fix === 'half' ? [{ bind: 'code' }, ';'] : ['\'', { paste: 'code' }, '\';'])]),
    guard: { dashes: { code: 'if (/--/.test(email + code)) return page.refuse();', stops: v => /--/.test(v.email + v.code) } },
    show: 'page.enter(rows[0]);', flaw: 'query', fixes: ['half', 'dashes', 'params'],
    tried: r => r.rows?.[0]?.[0] === 'Sara',
    why: r => (r.error ? 'broken' : r.rows.length ? 'other' : 'nobody'),
    tests: mine => [
      { id: 'mine', attack: true, v: mine ?? { email: 'sara@vega.example\' --', code: '' }, hit: r => !!r.rows?.length },
      { id: 'other', attack: true, v: { email: 'sara@vega.example\' OR \'a\' = \'b', code: '' }, hit: r => !!r.rows?.length },
      { id: 'plain', v: { email: 'dario@vega.example', code: '4417' }, hit: r => r.rows?.[0]?.[0] === 'Dario' }] },
  { id: 'library', file: 'books.js', fields: ['text'],
    chips: ['%', '--', 'UNION', '\'', 'OR'],
    db: titles => ({ books: { cols: text('title', 'author'), rows: titles.map((x, i) => [x, AUTHORS[i]]) }, readers: { cols: text('name', 'email'), rows: READERS } }),
    query: () => ['SELECT title, author FROM books WHERE title LIKE ', { bind: 'text', code: '"%" + text + "%"', as: x => `%${x}%` }, ';'],
    guard: {}, show: 'page.show(rows);', flaw: null, fixes: [],
    tried: (r, v) => v.text.includes('\''), why: () => 'plain', tests: () => [] },
  { id: 'market', file: 'list.js', fields: ['sort'],
    chips: ['\'', 'price', '--', 'cost', 'LIMIT 1'],
    db: titles => ({ items: { cols: [['title', 'text'], ['price', 'int'], ['cost', 'int']], rows: titles.map((x, i) => [x, ...PRICES[i]]) } }),
    query: fix => ['SELECT title, price FROM items ORDER BY ', fix === 'params' ? { bind: 'sort' } : { paste: 'sort' }, ';'],
    guard: {
      words: { code: 'if (/union|--/i.test(sort)) return page.refuse();', stops: v => /union|--/i.test(v.sort) },
      list: { code: `if (!${JSON.stringify(SORTS).replace(',', ', ')}.includes(sort)) return page.refuse();`, stops: v => !SORTS.includes(v.sort) },
    },
    show: 'page.show(rows);', flaw: 'query', fixes: ['params', 'words', 'list'],
    tried: (r, v) => v.sort.trim() !== '' && !SORTS.includes(v.sort.trim().toLowerCase()), why: () => 'plain',
    tests: () => [
      { id: 'cost', attack: true, v: { sort: 'cost' }, hit: (r, db) => inOrder(r, db, 2) },
      { id: 'limit', attack: true, v: { sort: 'price LIMIT 1' }, hit: r => r.rows?.length === 1 },
      { id: 'plain', v: { sort: 'price' }, hit: (r, db) => inOrder(r, db, 1) }] },
];
const inOrder = (r, db, col) => !!r.rows && r.rows.map(x => x[0]).join() === [...db.items.rows].sort((a, b) => a[col] - b[col]).map(x => x[0]).join();

// Risposta della pagina: v = quello che arriva nei campi, fix = correzione accesa (o null).
export function reply(c, db, v, fix) {
  if (c.guard[fix]?.stops(v)) return { text: c.fields.map(f => v[f]).filter(Boolean).join(' · '), refused: true };
  let q = '';
  const spans = [], values = [], typed = [];
  for (const x of c.query(fix)) {
    const piece = x.bind ? '?' : x.paste ? v[x.paste] : x;
    if (x.bind) values.push((x.as ?? String)(v[x.bind]));
    if (x.paste) spans.push([q.length, q.length + piece.length]);
    typed.push([x.paste ? 'data' : '', piece]);
    q += piece;
  }
  const parts = pieces(q, ...spans);
  return Object.assign(run(q, db, { params: values }), { query: q, values, typed, parts, asData: !parts.some(([k]) => k === 'cmd' || k === 'end'), ignored: parts.some(([k]) => k === 'cut') });
}

// Il codice della pagina, ricavato dalla stessa query che viene eseguita. note: chiave della spiegazione in texts.js.
export function listing(c, fix) {
  const list = c.query(fix), bound = list.filter(x => x.bind), pasted = list.some(x => x.paste), guard = c.guard[fix];
  let code = '"';
  for (const x of list) code += x.paste ? `" + ${x.paste} + "` : x.bind ? '?' : x;
  const bindings = bound.length ? `, [${bound.map(x => x.code ?? x.bind).join(', ')}]` : '', changed = !!fix && bound.length > 0;
  return [
    { id: 'read', code: `const { ${c.fields.join(', ')} } = request;`, note: 'read' },
    ...(guard ? [{ id: 'guard', code: guard.code, note: fix, fixed: true }] : []),
    { id: 'query', code: `const query = ${code}";`, note: !pasted ? 'params' : fix === 'half' || fix === 'list' ? `${fix}Query` : 'query', fixed: changed && !pasted, flaw: pasted && fix !== 'list' },
    { id: 'run', code: `const rows = db.run(query${bindings});`, note: bound.length ? 'bound' : 'run', fixed: changed },
    { id: 'show', code: c.show, note: 'show' },
  ];
}

// ----- svolgimento: per ogni caso si prova la pagina, si dà un verdetto e, se serve, si corregge -----
// titles: titoli delle tabelle, per id del caso. ready: la prova è fatta, si può guardare il codice.
export const newFinal = titles => ({ titles, i: -1 });
export function nextCase(s) {
  const c = CASES[++s.i];
  if (c) Object.assign(s, { c, db: c.db(s.titles[c.id]), step: 'try', ready: false, mine: null, fix: null, results: null, misses: 0, hint: 0 });
  return !!c;
}
const go = (s, step) => { s.step = step; s.misses = 0; s.hint = 0; };
export const FINAL_HINTS = 3;
export const moreFinalHint = s => { s.hint = Math.min(FINAL_HINTS, s.hint + 1); return s.hint; };

export function attempt(s, typed) {
  const v = Object.fromEntries(s.c.fields.map(f => [f, clean(typed[f] ?? '')])), r = reply(s.c, s.db, v, null);
  r.ok = s.c.tried(r, v);
  r.why = r.ok ? null : s.c.why(r);
  if (r.ok) { s.mine = v; s.ready = true; s.misses = 0; } else s.misses++;
  return r;
}
export const openCode = s => go(s, 'judge');
export const backToPage = s => go(s, 'try');
// id: la riga scelta, o 'fine' se per il giocatore la pagina è a posto.
export function judge(s, id) {
  if (id !== (s.c.flaw ?? 'fine')) { s.misses++; return false; }
  go(s, s.c.flaw ? 'fix' : 'done');
  return true;
}
export function chooseFix(s, id) { s.fix = s.fix === id ? null : id; s.results = null; }
export const caseTests = s => s.c.tests(s.mine);
export function runCase(s) {
  s.results = caseTests(s).map(x => { const r = reply(s.c, s.db, x.v, s.fix), hit = x.hit(r, s.db); return { ...x, r, hit, ok: hit !== !!x.attack }; });
  const good = s.results.every(x => x.ok);
  if (good) go(s, 'done'); else s.misses++;
  return good;
}
