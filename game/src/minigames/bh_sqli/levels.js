// Che cosa mostrano il sito, la query e il database in ogni passo. Senza DOM e senza testi.
import {
  SITES, USER, FIRST_PASSWORD, ROWS, OPTIONS, OPEN_QUOTE_ERROR, NOT_CLOSED_ERROR, SYNTAX_ERROR, COMPOSE, PARCELS, TABLES, FIRST_SEARCH, LAST_SEARCH, REFUSED_SEARCH, REFUSED_USER,
  CARD, MAX_ASKS, ALARM_AFTER, CODE_MAX, REVIEW,
} from './data.js';
import { step, isAfter } from './state.js';

const option = (id, choice) => OPTIONS[id].find(o => o.id === choice);
const rightOf = id => OPTIONS[id].find(o => o.right);

// ----- pezzi di query: { id, k, text, role, glue } -----
//   k = chiave della spiegazione al tocco; glue = attaccato al pezzo precedente
//   role: code (scritto dal programmatore), data, command, ignored, slot (?)
const code = (id, k, text) => ({ id, k, text, role: 'code' });
const quote = (id, glue, role = 'code') => ({ id, text: '\'', role, glue });
const slot = n => ({ id: `slot${n}`, k: 'slot', text: '?', role: 'slot', n });
const semi = (role = 'code', glue = true) => ({ id: 'end', text: ';', role, glue });
const value = (id, text) => ({ id, k: 'data', text, role: 'data', glue: true });

const join = parts => parts.map((p, i) => (i && !p.glue ? ' ' : '') + p.text).join('');

// Le tessere come le legge il database: dato fino alla virgoletta, poi comando, e dopo -- più nulla.
// glued = subito dopo c'è la virgoletta del sito: due virgolette di fila ne valgono una, quindi se la tua
// è l'ultima tessera il testo non è ancora chiuso.
function readTiles(list, glued = false) {
  let role = 'data';
  const parts = list.map((o, i) => {
    const first = role === 'data' && o.k === 'quote';
    if (first && !(glued && i === list.length - 1)) role = 'command';
    const part = { id: `t${i}`, k: o.k, text: o.text, role, glue: i === 0 || first };
    if (role === 'command' && o.k === 'comment') role = 'ignored';
    return part;
  });
  return { parts, cut: role === 'ignored' };
}
const typed = list => join(readTiles(list).parts);   // il testo scritto nel campo
// Mette le tessere in fondo a una riga che finisce con una virgoletta; tail = quello che segue nel sito.
function paste(line, list, tail) {
  const { parts, cut } = readTiles(list, tail[0].text === '\'');
  const rest = cut ? tail.map((p, i) => ({ ...p, role: 'ignored', glue: i ? p.glue : false })) : tail;
  return [...line, ...parts, ...rest];
}

// ----- confronti riga per riga -----
// AND vale prima di OR, come in SQL.
export function passes(conds, row) {
  const groups = [[]];
  for (const c of conds) { if (c.op === 'OR') groups.push([]); groups.at(-1).push(c); }
  return groups.some(list => list.every(c => c.test(row)));
}
// status: idle (nessuna query), waiting (query pronta, dati da collegare), refused (testo rifiutato dal sito), error,
//   pending (non ancora valida: anteprima), ready (valida, non inviata), ok
const truth = (data, status, conds = [], error = null) => ({
  type: 'truth', status, error, data, cols: Object.keys(data[0]),
  conds: conds.map(c => ({ op: c.op, text: c.text, values: data.map(c.test) })),
  rows: data.map(r => (['idle', 'waiting', 'refused'].includes(status) ? false : passes(conds, r))),
});

// Che cosa succede sul sito dopo una correzione, in ordine.
//   key: passed o blocked (attacco ripetuto), works o broken (uso normale); out = che cosa mostra il sito.
const after = (d, ...checks) => ({ ...d, checks: checks.map(([key, out]) => ({ key, out })) });

// ----- esito delle tessere composte liberamente -----
// { why, error, rows, conds }: why è la chiave della spiegazione, 'success' se l'obiettivo è raggiunto.
export function evaluate(id, ids) {
  const list = ids.map(x => COMPOSE[id].tiles.find(o => o.id === x));
  const q = list.findIndex(o => o.k === 'quote');
  const text = typed(q < 0 ? list : list.slice(0, q));
  const rest = q < 0 ? [] : list.slice(q + 1);
  const c = rest.findIndex(o => o.k === 'comment');
  const active = c < 0 ? rest : rest.slice(0, c);
  return { solo: evaluateSolo, union: evaluateUnion, first: evaluateFirst }[id]({ closed: q >= 0, text, active, cut: c >= 0 });
}
function evaluateSolo({ closed, text, active, cut }) {
  const isCode = { text: `code = '${text}'`, test: r => r.code === text };
  const inBari = { op: 'AND', text: 'city = \'Bari\'', test: r => r.city === 'Bari' };
  const out = (why, conds) => ({ why, conds, rows: PARCELS.filter(r => passes(conds, r)) });
  if (!closed) return out(!text ? 'empty' : text === 'A10' ? 'normal' : 'inside', [isCode, inBari]);
  if (!active.length && !cut) return { why: 'escaped', error: SYNTAX_ERROR };
  if (active.some(o => o.k === 'data')) return { why: 'stray', error: SYNTAX_ERROR };
  if (!cut) return { why: 'leftover', error: OPEN_QUOTE_ERROR };
  const r = out('few', [isCode, ...active.map(o => o.cond)]);
  return { ...r, why: r.rows.length === PARCELS.length ? 'success' : 'few' };
}

const docs = test => TABLES.documents.rows.filter(([title]) => test(title)).map(row => ({ row, from: 'documents' }));
function evaluateUnion({ closed, text, active, cut }) {
  if (!closed) return { why: !text ? 'empty' : text === FIRST_SEARCH ? 'normal' : 'inside', rows: docs(x => x.toLowerCase().includes(text.toLowerCase())) };
  if (!cut) return { why: 'leftover', error: OPEN_QUOTE_ERROR };
  const found = docs(x => x.toLowerCase().endsWith(text.toLowerCase()));
  if (!active.length) return { why: 'noUnion', rows: found };
  // Una parola dopo il nome della tabella è un soprannome (alias): in SQL è ammessa.
  const [verb, other, ...rest] = active;
  if (rest.some(o => o.k !== 'data') || active.length < 2 || verb.k !== 'union' || other.k !== 'other') return { why: 'order', error: SYNTAX_ERROR };
  if (other.cols.length !== TABLES.documents.cols.length) return { why: 'columns', error: 'ERROR: SELECTs do not have the same number of columns' };
  return { why: 'success', rows: [...found, ...TABLES[other.table].rows.map(row => ({ row, from: other.table }))] };
}

// Una domanda dopo il numero di tessera. text = tessere rimaste dentro il testo, prima della virgoletta.
function evaluateFirst({ closed, text, active, cut }) {
  const card = { rows: text ? [] : [[CARD]] };
  if (!closed) return { why: text ? 'inside' : 'normal', ...card };
  if (!active.length && !cut) return { why: 'escaped', error: SYNTAX_ERROR };
  if (!cut) return { why: 'leftover', error: OPEN_QUOTE_ERROR };
  if (!active.length) return { why: text ? 'inside' : 'noAsk', ...card };
  const [link, ask, ...rest] = active;
  if (!link.op || !ask || ask.op || rest.length) return { why: 'order', error: SYNTAX_ERROR };
  if (ask.k === 'bare') return { why: 'bare', error: 'ERROR: no such column: code' };
  return link.op === 'OR' ? { why: 'or', ...card } : { why: 'success' };
}

// ===== livelli 1 e 2: la lezione e la porta =====
function tiles1(g) {
  const out = [];
  for (const id of ['close', 'always', 'ignore']) {
    if (isAfter(g, id)) out.push(rightOf(id));
    else if (step(g).id === id && g.choice) out.push(option(id, g.choice));
  }
  return out;
}
const USERS = ROWS.map(({ name }) => ({ name, password: null }));   // null = valore nascosto
const isParam1 = g => isAfter(g, 'defend') || (step(g).id === 'defend' && g.done);
const quotesOff = g => step(g).id === 'defend' && g.choice === 'quotes';   // il sito rifiuta le virgolette
// Testo del campo password; null = la password vera, che non si mostra.
function password(g) {
  if (step(g).id === 'normal') return null;
  return isAfter(g, 'pick') ? typed(tiles1(g)) : FIRST_PASSWORD;
}
const composed = (id, ids) => ids.map(x => COMPOSE[id].tiles.find(o => o.id === x));
const soloFixed = g => step(g).id === 'soloFix' && g.done;
const attackOf = (g, id) => composed(id, g.used[id]);

const door = {
  query(g) {
    const s = step(g);
    if (quotesOff(g)) return [];
    if (s.stage === 'solo') {
      const base = [code('select', 'select', 'SELECT *'), code('from', 'from', 'FROM parcels')];
      const where = [code('where', 'where', 'WHERE'), code('col', 'column', 'code =')];
      const tail = [code('and', 'and', 'AND'), code('city', 'cond', 'city = \'Bari\''), semi()];
      if (soloFixed(g)) return [base, [...where, slot(1), ...tail]];
      const list = s.id === 'solo' ? composed('solo', g.tiles) : attackOf(g, 'solo');
      return [base, paste([...where, quote('q1', false)], list, [quote('q2', true), ...tail])];
    }
    const base = [code('select', 'select', 'SELECT *'), code('from', 'from', 'FROM users')];
    if (s.stage === 'lesson') {
      if (s.id === 'select') return g.choice ? [base] : [];
      const o = g.choice && option(s.id, g.choice);
      return [base, ...(o ? [o.parts.map((p, i) => ({ id: `p${i}`, role: 'code', ...p }))] : [])];
    }
    const where = [code('where', 'where', 'WHERE'), code('colName', 'column', 'name =')];
    const and = [code('and', 'and', 'AND'), code('colPassword', 'column', 'password =')];
    if (isParam1(g)) return [base, [...where, slot(1)], [...and, slot(2), semi()]];
    const line = [...and, quote('q3', false)];
    const tail = [quote('q4', true), semi()];
    return [base, [...where, quote('q1', false), value('name', USER), quote('q2', true)],
      isAfter(g, 'pick') ? paste(line, tiles1(g), tail) : [...line, value('password', FIRST_PASSWORD), ...tail]];
  },

  database(g) {
    const s = step(g);
    if (s.id === 'solo') {
      const r = evaluate('solo', g.tiles);
      return !g.sent ? truth(PARCELS, 'idle') : r.error ? truth(PARCELS, 'error', [], r.error) : truth(PARCELS, 'ok', r.conds);
    }
    if (s.id === 'soloFix') {
      if (g.done) return after(truth(PARCELS, 'ok', [{ text: 'code = ?1', test: () => false }, { op: 'AND', text: 'city = \'Bari\'', test: r => r.city === 'Bari' }]), ['blocked', { key: 'parcels', n: 0 }]);
      const d = truth(PARCELS, 'ok', evaluate('solo', g.used.solo).conds);
      return g.choice ? after(d, ['passed', { key: 'parcels', n: PARCELS.length }]) : d;
    }
    const out = (status, conds, error) => truth(s.stage === 'lesson' ? ROWS : USERS, status, conds, error);
    const idle = out('idle');
    if (s.stage === 'lesson') {
      const o = g.choice && option(s.id, g.choice);
      return !o ? idle : o.error ? out('error', [], o.error) : out('ok', o.conds);
    }
    const isUser = { text: 'name = \'iris\'', test: r => r.name === USER };
    const pw = (text, test = () => false) => ({ op: 'AND', text: `password = ${text}`, test });
    if (s.id === 'send' || s.id === 'pick') return s.id === 'send' && !g.done ? idle : out('ok', [isUser, pw(`'${FIRST_PASSWORD}'`)]);
    const bound = () => out('ok', [{ ...isUser, text: 'name = ?1' }, pw('?2', r => s.id === 'normal' && r.name === USER)]);
    if (s.id === 'normal') return g.done ? bound() : idle;
    // Query parametrizzata: senza dati non parte; appena sono collegati l'attacco riparte da solo.
    if (isParam1(g)) return s.id === 'bind' && g.done ? after(bound(), ['blocked', { key: 'denied' }]) : out('waiting');
    if (quotesOff(g)) return after(out('refused'), ['blocked', { key: 'refused' }], ['broken', { key: 'refusedText', text: REFUSED_USER }]);
    // attacco, e difese sbagliate con l'attacco che passa ancora
    const [first, second, third] = tiles1(g);
    if (!first) return idle;
    if (first.k !== 'quote') return out('ok', [isUser, pw(`'${first.text}'`)]);
    if (!second) return out('error', [], NOT_CLOSED_ERROR);
    const conds = [isUser, pw('\'\''), second.cond];
    if (!third) return out('pending', conds);
    if (third.k !== 'comment') return out('error', [], third.k === 'quote' ? SYNTAX_ERROR : OPEN_QUOTE_ERROR);
    if (s.id === 'defend' && g.choice) return after(out('ok', conds), ['passed', { key: 'welcome', name: USERS[0].name }]);
    return out(s.id === 'ignore' || (s.id === 'enter' && !g.done) ? 'ready' : 'ok', conds);
  },

  site(g) {
    const s = step(g);
    const d = this.database(g);
    if (s.stage === 'solo') {
      const n = d.rows.filter(Boolean).length;
      return {
        url: SITES.parcels, button: 'search', values: soloFixed(g) ? [{ field: 'parcel', value: { text: typed(attackOf(g, 'solo')) } }] : [],
        fields: [{ label: 'parcel', value: typed(composed('solo', g.tiles)), active: true }],
        out: d.status === 'error' ? { key: 'error' } : d.status === 'ok' ? { key: 'parcels', n, ok: g.done } : null,
      };
    }
    const sent = d.status === 'ok' && s.kind !== 'choose';
    const out = s.kind === 'send' && !sent ? null
      : d.status === 'error' ? { key: 'error' }
        : sent && d.rows.includes(true) ? { key: 'welcome', ok: true, name: d.data[d.rows.indexOf(true)].name } : d.status === 'ok' ? { key: 'denied' } : null;
    return {
      url: SITES.login, button: 'login', out,
      fields: [{ label: 'name', value: USER }, { label: 'password', value: password(g), active: s.kind === 'choose' }],
      values: isParam1(g) ? g.slots.map(f => f && { field: f, value: isAfter(g, 'bind') || (s.id === 'bind' && g.done) ? (f === 'name' ? { text: USER } : { text: password(g) }) : null }) : [],
    };
  },
};

// ===== livello 3: il catalogo =====
const has = (g, id) => g.set.includes(id);
const isParam2 = g => isAfter(g, 'defend2') || (step(g).id === 'defend2' && has(g, 'params'));
const catalogue = {
  query(g) {
    const s = step(g);
    const base = [code('selectSome', 'selectSome', 'SELECT title, author'), code('from', 'from', 'FROM documents')];
    const like = [code('where', 'where', 'WHERE'), code('like', 'like', 'title LIKE')];
    if (isParam2(g)) return [base, [...like, slot(1), semi()]];
    const line = [...like, { ...quote('q1', false), text: '\'%' }];
    const tail = [{ ...quote('q2', true), text: '%\'' }, semi()];
    if (s.stage === 'observe') return [base, [...line, value('search', FIRST_SEARCH), ...tail]];
    // Con il filtro l'attacco usa la stessa parola in minuscolo.
    const list = (s.id === 'union' ? composed('union', g.tiles) : attackOf(g, 'union')).map(o => (has(g, 'filter') && o.k === 'union' ? { ...o, text: 'union' } : o));
    return [base, paste(line, list, tail)];
  },
  database(g) {
    const s = step(g);
    const out = (status, rows = [], error = null) => ({
      type: 'result', status, error, rows,
      tables: Object.entries(TABLES).map(([name, x]) => ({ name, cols: x.cols, used: status === 'ok' && rows.some(r => r.from === name) })),
    });
    const like = text => docs(x => x.includes(text));
    if (s.id === 'search') return g.done ? out('ok', like(FIRST_SEARCH)) : out('idle');
    if (s.id === 'table') return out('ok', like(FIRST_SEARCH));
    if (s.id === 'union') {
      const r = evaluate('union', g.tiles);
      return !g.sent ? out('idle') : r.error ? out('error', [], r.error) : out('ok', r.rows);
    }
    if (s.id === 'defend2') {
      const d = has(g, 'params') ? out('ok')
        : has(g, 'least') ? out('error', [], 'ERROR: permission denied for table staff') : out('ok', evaluate('union', g.used.union).rows);
      return has(g, 'filter') ? after(d, ['broken', { key: 'refusedText', text: REFUSED_SEARCH }]) : d;
    }
    const attack = ['blocked', { key: 'results', n: 0 }];
    const found = like(LAST_SEARCH);
    return g.done ? after(out('ok', found), attack, ['works', { key: 'results', n: found.length }]) : g.replayed ? after(out('ok'), attack) : out('idle');
  },
  site(g) {
    const s = step(g);
    const d = this.database(g);
    const text = s.id === 'union' ? typed(composed('union', g.tiles))
      : s.stage === 'observe' ? FIRST_SEARCH : s.id === 'verify2' && g.done ? LAST_SEARCH : typed(attackOf(g, 'union'));
    return {
      url: SITES.catalogue, button: 'search', fields: [{ label: 'search', value: text, active: s.id === 'union' }],
      out: d.status === 'error' ? { key: 'error' } : d.status === 'ok' ? { key: 'results', n: d.rows.length, ok: d.rows.length > 0 } : null,
      values: isParam2(g) ? [{ field: 'search', value: { text } }] : [],
    };
  },
};

// ===== livello 4: la pagina muta =====
const isParam3 = g => isAfter(g, 'defend3') || (step(g).id === 'defend3' && has(g, 'params'));
const CARD_TILE = { k: 'data', text: CARD };       // il numero vero, già scritto nel campo
const question = n => `(SELECT code FROM safe) > ${n}`;
const halves = (lo, hi, test) => {
  const list = [];
  while (list.length < ALARM_AFTER) {
    const n = Math.floor((lo + hi - 1) / 2);
    const yes = test(n);
    list.push({ n, yes });
    if (yes) lo = n + 1; else hi = n;
  }
  return { asks: list, lo, hi };
};
// L'attacco rilanciato, sempre di ALARM_AFTER richieste.
//   stopped: la falla è aperta, ma il limite lo ferma. Riparte da zero dimezzando: in 5 domande non trova mai il codice.
//   silent: con i parametri la risposta è sempre no. Prima le domande del giocatore, poi quelle che mancano.
const stopped = g => halves(1, CODE_MAX, n => g.code > n);
function silent(g) {
  const own = g.asks.slice(0, ALARM_AFTER).map(a => a.n);
  const more = halves(1, CODE_MAX, () => false).asks.map(a => a.n).filter(n => !own.includes(n));
  return [...own, ...more].slice(0, ALARM_AFTER).map(n => ({ n, yes: false }));
}
const onlyLimit = g => step(g).id === 'defend3' && has(g, 'limit') && !has(g, 'params');
function shownAsk(g) {
  if (step(g).id === 'guess') return g.done ? g.asks.at(-1).n : g.ask;
  return (isParam3(g) ? silent(g) : onlyLimit(g) ? stopped(g).asks : g.asks).at(-1).n;
}
const mute = {
  query(g) {
    const s = step(g);
    const base = [code('selectSome', 'selectSome', 'SELECT id'), code('from', 'from', 'FROM cards')];
    const where = [code('where', 'where', 'WHERE'), code('column', 'column', 'number =')];
    if (isParam3(g)) return [base, [...where, slot(1), semi()]];
    const line = [...where, quote('q1', false)];
    if (s.stage === 'observe') return [base, [...line, value('card', CARD), quote('q2', true), semi()]];
    if (s.id === 'first') {
      // La domanda va a capo, come in quelle che il gioco scrive dopo. Non se è già ignorata: a capo il commento finirebbe.
      const all = paste(line, [CARD_TILE, ...composed('first', g.tiles)], [quote('q2', true), semi()]);
      const at = all.findIndex(p => p.k === 'ask' && p.role === 'command');
      return at < 0 ? [base, all] : [base, all.slice(0, at), all.slice(at)];
    }
    const cmd = (id, k, text, glue) => ({ id, k, text, role: 'command', glue });
    return [base, [...line, value('card', CARD), cmd('c0', 'quote', '\'', true), cmd('c1', 'and', 'AND')],
      [cmd('c2', 'ask', question(shownAsk(g))), cmd('c3', 'comment', '--'), quote('q2', false, 'ignored'), semi('ignored')]];
  },
  database(g) {
    const s = step(g);
    const out = (status, more = {}) => ({ type: 'asks', status, asks: [], lo: 1, hi: CODE_MAX, max: null, alarm: false, ...more });
    if (s.id === 'check') return g.done ? out('one') : out('idle');
    if (s.id === 'first') {
      const r = evaluate('first', g.tiles);
      if (g.done) return out(g.asks[0].yes ? 'yes' : 'no', { asks: g.asks, lo: g.lo, hi: g.hi, max: MAX_ASKS });
      return !g.sent ? out('idle') : r.error ? out('error', { error: r.error }) : out('ok', { rows: r.rows });
    }
    if (s.id === 'guess') return out(g.done ? 'found' : g.asks.length ? (g.asks.at(-1).yes ? 'yes' : 'no') : 'idle', { asks: g.asks, lo: g.lo, hi: g.hi, max: MAX_ASKS });
    if (s.id === 'verify3') {
      const attack = ['blocked', { key: 'suspended' }];
      if (g.done) return after(out('one'), attack, ['works', { key: 'valid' }]);
      return g.replayed ? after(out('blocked', { asks: silent(g), alarm: true }), attack) : out('idle');
    }
    if (has(g, 'params')) return out('blocked', { asks: silent(g), alarm: has(g, 'limit') });
    if (onlyLimit(g)) return out('slow', { ...stopped(g), alarm: true });
    const found = { asks: g.asks, lo: g.lo, hi: g.hi };
    return out(has(g, 'longer') ? 'foundLong' : has(g, 'same') ? 'foundTime' : 'found', found);
  },
  site(g) {
    const s = step(g);
    const d = this.database(g);
    const plain = s.id === 'check' || (s.id === 'verify3' && g.done);
    const text = plain ? CARD : s.id === 'first' ? typed([CARD_TILE, ...composed('first', g.tiles)]) : `${CARD}' AND ${question(shownAsk(g))} --`;
    const valid = ['one', 'yes'].includes(d.status) || d.rows?.length || (d.status === 'found' && g.asks.at(-1).yes);
    return {
      url: SITES.card, button: 'verify', fields: [{ label: 'card', value: text, active: s.stage === 'attack' }],
      out: d.status === 'idle' ? null : d.status === 'error' ? { key: 'error' } : d.alarm ? { key: 'suspended' } : valid ? { key: 'valid', ok: true } : { key: 'invalid' },
      values: isParam3(g) ? [{ field: 'card', value: { text } }] : [],
    };
  },
};

// ===== livello 5: la revisione =====
const audit = {
  query(g) {
    return REVIEW[step(g).id].lines.map((l, i) => l.map((p, j) => ({
      id: `r${i}${j}`, k: p.insert ? 'insert' : p.k, text: p.text ?? '', insert: p.insert, glue: p.glue, n: p.slot ? 1 : undefined,
      role: p.insert ? 'pasted' : p.slot ? 'slot' : 'code',
    })));
  },
  // effect = il consiglio appena dato: che cosa succede si legge in texts.js (steps, after)
  database(g) {
    const { read, write, fixed } = REVIEW[step(g).id];
    const now = g.done && fixed ? { read: fixed, write: fixed, fixed: true } : { read, write };
    return { type: 'account', status: 'account', ...now, effect: g.choice };
  },
  site: () => null,
};

const LEVEL = { 1: door, 2: door, 3: catalogue, 4: mute, 5: audit };
export const query = g => LEVEL[step(g).level].query(g);
export const database = g => LEVEL[step(g).level].database(g);
export const site = g => LEVEL[step(g).level].site(g);
export const sqlText = g => query(g).map(join).join('\n');
