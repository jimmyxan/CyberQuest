// Un piccolo database in memoria: esegue davvero una SELECT, con le risposte e gli errori di SQLite.
// Database: { tabella: { cols: [[nome, 'text' | 'int'], …], rows: [[…], …] } }. Senza DOM e senza testi del gioco.
export const KEYWORDS = ['SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'LIKE', 'UNION', 'ALL', 'ORDER', 'BY', 'LIMIT', 'IS', 'NULL', 'AS', 'ASC', 'DESC', 'DISTINCT'];
class SqlError extends Error {}
const fail = m => { throw new SqlError(m); };

// ----- pezzi della query: { t: tipo, v: valore, a: inizio, b: fine } -----
export function tokens(q) {
  const out = [];
  let i = 0;
  while (i < q.length) {
    const a = i, c = q[i];
    const add = (t, b, v = q.slice(a, b)) => { out.push({ t, v, a, b }); i = b; };
    if (/\s/.test(c)) { i++; continue; }
    if (q.startsWith('--', i)) { const n = q.indexOf('\n', i); add('comment', n < 0 ? q.length : n); continue; }
    if (q.startsWith('/*', i)) { const n = q.indexOf('*/', i + 2); add('comment', n < 0 ? q.length : n + 2); continue; }
    if (c === '\'' || c === '"') {
      let j = i + 1, v = '';
      for (;;) {
        if (j >= q.length) { add('illegal', q.length); break; }
        if (q[j] === c) { if (q[j + 1] === c) { v += c; j += 2; continue; } add(c === '"' ? 'dq' : 'str', j + 1, v); break; }
        v += q[j++];
      }
      continue;
    }
    let m = /^(\d+\.?\d*|\.\d+)/.exec(q.slice(i));
    if (m) { const w = /^[\w.$\u0080-\uffff]+/.exec(q.slice(i))[0]; if (w.length > m[0].length) add('illegal', a + w.length); else add('num', a + m[0].length, Number(m[0])); continue; }
    m = /^[xX]'[^']*('|$)/.exec(q.slice(i));   // x'…' è un dato binario: qui non serve, e SQLite rifiuta quello scritto male
    if (m) { add('illegal', a + m[0].length); continue; }
    m = /^[A-Za-z_\u0080-\uffff][\w$\u0080-\uffff]*/.exec(q.slice(i));
    if (m) { const up = m[0].toUpperCase(); if (KEYWORDS.includes(up)) add('kw', a + m[0].length, up); else add('id', a + m[0].length); continue; }
    m = /^(<>|!=|<=|>=|==|\|\||[=<>+\-*/%(),;?])/.exec(q.slice(i));
    if (m) add('op', a + m[0].length); else add('illegal', a + 1);
  }
  return out;
}

// ----- lettura -----
function parse(q, params) {
  let bound = 0;
  const list = tokens(q).filter(t => t.t !== 'comment');
  let i = 0;
  const peek = () => { const t = list[i]; if (t?.t === 'illegal') fail(`unrecognized token: "${q.slice(t.a, t.b)}"`); return t; };
  const bad = () => { const t = peek(); fail(t ? `near "${q.slice(t.a, t.b)}": syntax error` : 'incomplete input'); };
  const is = (...v) => { const t = peek(); return !!t && (t.t === 'kw' || t.t === 'op') && v.includes(t.v); };
  const take = (...v) => (is(...v) ? list[i++].v : null);
  const need = v => take(v) ?? bad();
  const levels = [
    next => { let e = next(); while (take('OR')) e = { k: 'or', l: e, r: next() }; return e; },
    next => { let e = next(); while (take('AND')) e = { k: 'and', l: e, r: next() }; return e; },
    (next, self) => (take('NOT') ? { k: 'not', e: self() } : next()),
    next => {
      let e = next();
      for (;;) {
        const o = take('=', '==', '<>', '!=');
        if (o) { e = { k: 'cmp', o: o === '==' ? '=' : o === '!=' ? '<>' : o, l: e, r: next() }; continue; }
        if (take('LIKE')) { e = { k: 'like', l: e, r: next() }; continue; }
        if (take('IS')) { const no = !!take('NOT'); need('NULL'); e = { k: 'null', e, no }; continue; }
        if (is('NOT')) { i++; if (take('NULL')) { e = { k: 'null', e, no: true }; continue; } need('LIKE'); e = { k: 'not', e: { k: 'like', l: e, r: next() } }; continue; }
        return e;
      }
    },
    next => { let e = next(), o; while ((o = take('<', '>', '<=', '>='))) e = { k: 'cmp', o, l: e, r: next() }; return e; },
    next => { let e = next(), o; while ((o = take('+', '-'))) e = { k: 'math', o, l: e, r: next() }; return e; },
    next => { let e = next(), o; while ((o = take('*', '/', '%'))) e = { k: 'math', o, l: e, r: next() }; return e; },
    next => { let e = next(); while (take('||')) e = { k: 'cat', l: e, r: next() }; return e; },
  ];
  const level = n => (n === levels.length ? unary() : levels[n](() => level(n + 1), () => level(n)));
  const expr = () => level(0);
  function unary() {
    if (take('-')) return { k: 'neg', e: unary() };
    if (take('+')) return unary();
    if (take('(')) { const e = expr(); need(')'); return e; }
    if (take('?')) return { k: 'val', v: params[bound++] ?? null, bound: true };   // segnaposto: il valore arriva a parte e resta un valore
    const t = peek();
    if (!t) bad();
    if (t.t === 'num' || t.t === 'str') { i++; return { k: 'val', v: t.v }; }
    if (t.t === 'kw' && t.v === 'NULL') { i++; return { k: 'val', v: null }; }
    if (t.t === 'id' || t.t === 'dq') {
      i++;
      if (t.t === 'id' && is('(')) { i++; if (!is(')')) { if (!take('*')) { expr(); while (take(',')) expr(); } } need(')'); return { k: 'fn', name: t.v }; }
      return { k: 'col', name: t.v, dq: t.t === 'dq' };
    }
    return bad();
  }
  function select() {
    need('SELECT');
    const distinct = !!take('DISTINCT') || (take('ALL'), false);
    const items = [];
    do {
      if (take('*')) { items.push({ k: 'star' }); continue; }
      const e = expr();
      const from = list[i - 1];
      if (take('AS')) { const t = peek(); if (!t || !['id', 'str', 'dq'].includes(t.t)) bad(); i++; e.as = t.v; } else if (['id', 'str', 'dq'].includes(peek()?.t)) e.as = list[i++].v;
      e.end = from.b;
      items.push(e);
    } while (take(','));
    const s = { items, distinct, from: null, where: null };
    if (take('FROM')) {
      const t = peek();
      if (!t || !['id', 'str', 'dq'].includes(t.t)) bad();
      i++; s.from = t.v;
    }
    if (take('WHERE')) s.where = expr();
    return s;
  }
  if (!peek()) return null;
  const parts = [{ ...select(), all: false }];
  while (take('UNION')) { const all = !!take('ALL'); parts.push({ ...select(), all }); }
  const out = { parts, order: [], limit: null };
  if (take('ORDER')) { need('BY'); do { const e = expr(); out.order.push({ e, down: take('ASC', 'DESC') === 'DESC' }); } while (take(',')); }
  if (take('LIMIT')) out.limit = expr();
  if (peek() && !is(';')) bad();
  while (take(';'));
  if (list[i]) fail('You can only execute one statement at a time.');
  return out;
}

// ----- esecuzione -----
const num = v => { if (typeof v === 'number') return v; const m = /^\s*[-+]?(\d+\.?\d*|\.\d+)/.exec(v); return m ? Number(m[0]) : 0; };
const rank = v => (v === null ? 0 : typeof v === 'number' ? 1 : 2);
const bytes = s => new TextEncoder().encode(s);
function order(a, b) {
  if (rank(a) !== rank(b)) return rank(a) - rank(b);
  if (typeof a !== 'string') return a === null ? 0 : a - b;
  const x = bytes(a), y = bytes(b);
  for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return x[i] - y[i];
  return x.length - y.length;
}
const lower = s => s.replace(/[A-Z]/g, c => c.toLowerCase());
const like = (text, pattern) => new RegExp(`^${[...lower(pattern)].map(c => (c === '%' ? '[^]*' : c === '_' ? '[^]' : c.replace(/[.*+?^${}()|[\]\\/]/, '\\$&'))).join('')}$`, 'u').test(lower(text));
const bool = v => (v === null ? null : num(v) !== 0);
const bit = b => (b === null ? null : b ? 1 : 0);

function compile(e, table) {
  const go = x => compile(x, table);
  const kind = x => (x.k === 'col' ? table?.cols.find(c => c[0] === lower(x.name))?.[1] : null);
  switch (e.k) {
    case 'val': return () => e.v;
    case 'col': {
      const at = table ? table.cols.findIndex(c => c[0] === lower(e.name)) : -1;
      if (at < 0) { if (e.dq) return () => e.name; fail(`no such column: ${e.name}`); }
      if (table.denied) fail(`access to ${table.denied}.${table.cols[at][0]} is prohibited`);
      return r => r[at];
    }
    case 'fn': return fail(`no such function: ${e.name}`);
    case 'neg': { const f = go(e.e); return r => { const v = f(r); return v === null ? null : -num(v); }; }
    case 'not': { const f = go(e.e); return r => { const v = bool(f(r)); return v === null ? null : bit(!v); }; }
    case 'null': { const f = go(e.e); return r => bit((f(r) === null) !== e.no); }
    default: {
      const l = go(e.l), r = go(e.r), kl = kind(e.l), kr = kind(e.r);
      const fit = (v, mine, other) => {
        if (other === 'int' && mine !== 'int' && typeof v === 'string' && /^\s*[-+]?(\d+\.?\d*|\.\d+)\s*$/.test(v)) return Number(v);
        if (other === 'text' && !mine && typeof v === 'number') return String(v);
        return v;
      };
      return row => {
        let a = l(row), b = r(row);
        if (e.k === 'and') { a = bool(a); b = bool(b); return a === false || b === false ? 0 : a === null || b === null ? null : 1; }
        if (e.k === 'or') { a = bool(a); b = bool(b); return a || b ? 1 : a === null || b === null ? null : 0; }
        if (a === null || b === null) return null;
        if (e.k === 'cat') return String(a) + String(b);
        if (e.k === 'like') return bit(like(String(a), String(b)));
        if (e.k === 'math') {
          a = num(a); b = num(b);
          if (e.o === '+') return a + b;
          if (e.o === '-') return a - b;
          if (e.o === '*') return a * b;
          if (e.o === '%') { a = Math.trunc(a); b = Math.trunc(b); return b ? a % b : null; }
          return b ? (Number.isInteger(a) && Number.isInteger(b) ? Math.trunc(a / b) : a / b) : null;
        }
        const c = order(fit(a, kl, kr), fit(b, kr, kl));
        return bit({ '=': c === 0, '<>': c !== 0, '<': c < 0, '>': c > 0, '<=': c <= 0, '>=': c >= 0 }[e.o]);
      };
    }
  }
}

// Esegue la query: { cols, rows, ast } oppure { error }.
// params: valori dei segnaposto ?. allow: tabelle che l'account può leggere (se manca, tutte).
export function run(q, db, { params = [], allow } = {}) {
  try {
    const ast = parse(q, params);
    if (!ast) return { cols: [], rows: [], ast };
    const parts = ast.parts.map(s => {
      const name = s.from && Object.keys(db).find(n => n === lower(s.from));
      if (s.from && !name) fail(`no such table: ${s.from}`);
      const table = name ? { ...db[name], denied: allow && !allow.includes(name) ? name : null } : null;
      const cols = [], get = [];
      for (const e of s.items) {
        if (e.k === 'star') { if (!table) fail('no tables specified'); if (table.denied) fail(`access to ${table.denied}.${table.cols[0][0]} is prohibited`); table.cols.forEach((c, i) => { cols.push(c[0]); get.push(r => r[i]); }); continue; }
        get.push(compile(e, table));
        cols.push(e.as ?? (e.k === 'col' ? e.name : String(e.v ?? '?')));
      }
      const where = s.where && compile(s.where, table);
      return { cols, table, pick: () => (table ? table.rows : [[]]).filter(r => !where || bool(where(r))), row: r => get.map(g => g(r)), all: s.all, distinct: s.distinct, denied: table?.denied };
    });
    const n = parts[0].cols.length;
    const uniq = rows => rows.filter((r, i) => rows.findIndex(x => x.every((v, j) => order(v, r[j]) === 0)) === i);
    const sorted = rows => [...rows].sort((a, b) => { for (let i = 0; i < n; i++) { const c = order(a[i], b[i]); if (c) return c; } return 0; });
    parts.forEach((p, i) => { if (i && p.cols.length !== n) fail(`SELECTs to the left and right of UNION${p.all ? ' ALL' : ''} do not have the same number of result columns`); });
    if (parts.some(p => p.denied)) fail('not authorized');
    const single = parts.length === 1, from = new Map();          // riga uscita → riga della tabella: ORDER BY può usare anche colonne non mostrate
    let rows = null;
    for (const p of parts) {
      const all = p.pick().map(r => { const x = p.row(r); from.set(x, r); return x; }), more = p.distinct ? uniq(all) : all;
      rows = !rows ? more : p.all ? [...rows, ...more] : sorted(uniq([...rows, ...more]));
    }
    if (ast.order.length) {
      const nth = i => `${i}${['th', 'st', 'nd', 'rd'][i % 10 > 3 || (i % 100 > 10 && i % 100 < 14) ? 0 : i % 10]}`;
      const keys = ast.order.map(({ e, down }, i) => {
        const x = e.k === 'neg' ? { ...e.e, v: -e.e.v } : e, place = x.k === 'val' && !x.bound && Number.isInteger(x.v);
        const at = place ? x.v - 1 : e.k === 'col' ? parts.map(p => p.cols.findIndex(c => lower(c) === lower(e.name))).find(k => k >= 0) ?? -1 : -1;
        if (place && (at < 0 || at >= n)) fail(`${nth(i + 1)} ORDER BY term out of range - should be between 1 and ${n}`);
        if (at >= 0) return { key: r => r[at], down };
        if (!single) fail(`${nth(i + 1)} ORDER BY term does not match any column in the result set`);
        const f = compile(e, parts[0].table);
        return { key: r => f(from.get(r)), down };
      });
      rows = [...rows].sort((a, b) => { for (const { key, down } of keys) { const c = order(key(a), key(b)); if (c) return down ? -c : c; } return 0; });
    }
    if (ast.limit) { const l = compile(ast.limit, null)([]); if (typeof l !== 'number') fail('datatype mismatch'); if (l >= 0) rows = rows.slice(0, l); }
    return { cols: parts[0].cols, rows, ast };
  } catch (e) {
    if (e instanceof SqlError) return { error: e.message };
    throw e;
  }
}
