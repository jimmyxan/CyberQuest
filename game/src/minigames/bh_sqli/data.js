// Dati dell'attività bh_sqli. Tutto è inventato: nessun database vero.
export const SITES = {
  login: 'prova.boreale.example/accesso',
  parcels: 'prova.boreale.example/pacchi',
  catalogue: 'prova.boreale.example/catalogo',
  card: 'prova.boreale.example/tessera',
};
export const USER = 'iris';
export const FIRST_PASSWORD = 'pixel';                       // già scritta nel sito nella fase "osserva"

// Tabella users. La password vera non compare mai.
// Marta è la prima: l'attacco fa entrare con il suo account, non con quello scritto nel campo Nome.
export const ROWS = [{ name: 'marta', city: 'Roma' }, { name: 'iris', city: 'Bari' }, { name: 'teo', city: 'Bari' }];

// I passi, in ordine.
//   stage = fase mostrata in alto; kind = mossa richiesta; left = riquadro di sinistra (code, cards, site)
//   graded = un errore toglie punti
//   verify = un solo pulsante, due esiti in sequenza: l'attacco ripetuto, poi l'uso normale
export const STEPS = [
  { id: 'select', level: 1, stage: 'lesson', kind: 'choose', left: 'code' },
  { id: 'where', level: 1, stage: 'lesson', kind: 'choose', left: 'code' },
  { id: 'quotes', level: 1, stage: 'lesson', kind: 'choose', left: 'code' },
  { id: 'logic', level: 1, stage: 'lesson', kind: 'choose', left: 'code' },

  { id: 'send', level: 2, stage: 'observe', kind: 'send', left: 'site' },
  { id: 'pick', level: 2, stage: 'observe', kind: 'pick', left: 'site', graded: true },
  { id: 'close', level: 2, stage: 'attack', kind: 'choose', left: 'site' },
  { id: 'always', level: 2, stage: 'attack', kind: 'choose', left: 'site' },
  { id: 'ignore', level: 2, stage: 'attack', kind: 'choose', left: 'site' },
  { id: 'enter', level: 2, stage: 'attack', kind: 'send', left: 'site' },
  { id: 'defend', level: 2, stage: 'fix', kind: 'choose', left: 'cards', graded: true },
  { id: 'bind', level: 2, stage: 'fix', kind: 'bind', left: 'site', graded: true },
  { id: 'normal', level: 2, stage: 'retry', kind: 'send', left: 'site' },
  { id: 'solo', level: 2, stage: 'solo', kind: 'compose', left: 'site' },
  { id: 'soloFix', level: 2, stage: 'solo', kind: 'choose', left: 'cards', graded: true },

  { id: 'search', level: 3, stage: 'observe', kind: 'send', left: 'site' },
  { id: 'table', level: 3, stage: 'observe', kind: 'choose', left: 'cards', graded: true },
  { id: 'union', level: 3, stage: 'attack', kind: 'compose', left: 'site' },
  { id: 'defend2', level: 3, stage: 'fix', kind: 'pair', left: 'cards', graded: true },
  { id: 'verify2', level: 3, stage: 'retry', kind: 'verify', left: 'site' },

  { id: 'check', level: 4, stage: 'observe', kind: 'send', left: 'site' },
  { id: 'first', level: 4, stage: 'attack', kind: 'compose', left: 'site' },
  { id: 'guess', level: 4, stage: 'attack', kind: 'guess', left: 'site' },
  { id: 'defend3', level: 4, stage: 'fix', kind: 'pair', left: 'cards', graded: true },
  { id: 'verify3', level: 4, stage: 'retry', kind: 'verify', left: 'site' },

  { id: 'recover', level: 5, stage: 'review', kind: 'choose', left: 'cards', graded: true },
  { id: 'books', level: 5, stage: 'review', kind: 'choose', left: 'cards', graded: true },
  { id: 'sort', level: 5, stage: 'review', kind: 'choose', left: 'cards', graded: true },
  { id: 'saved', level: 5, stage: 'review', kind: 'choose', left: 'cards', graded: true },
  { id: 'counter', level: 5, stage: 'review', kind: 'choose', left: 'cards', graded: true },
];
export const LEVELS = 5;
export const LESSON = 1;            // il livello di sola lezione: niente punti e niente soluzione

// Pezzi di query: k = chiave della spiegazione al tocco (texts.js, explain).
const NAME_IRIS = { k: 'cond', text: 'name = \'iris\'' };
const WHERE = { k: 'where', text: 'WHERE' };
const isIris = r => r.name === 'iris';
const inBari = r => r.city === 'Bari';
const C_IRIS = { text: 'name = \'iris\'', test: isIris };

// Scelte di ogni passo: a ogni partita si mescolano (state.js, order). Una sola è right.
//   lezione: parts = pezzi aggiunti alla query, conds = condizioni mostrate nella tabella, error = errore del database
//   attacco: text = quello che finisce nel campo password
// revisione: le quattro risposte sono sempre nello stesso ordine, come in un menu
const review = right => ['fine', 'params', 'list', 'least'].map(id => ({ id, right: id === right }));
export const OPTIONS = {
  select: [{ id: 'all', right: true, parts: [], conds: [] }],
  where: [
    { id: 'teo', parts: [WHERE, { k: 'cond', text: 'name = \'teo\'' }], conds: [{ text: 'name = \'teo\'', test: r => r.name === 'teo' }] },
    { id: 'iris', right: true, parts: [WHERE, NAME_IRIS], conds: [C_IRIS] },
    { id: 'bari', parts: [WHERE, { k: 'cond', text: 'city = \'Bari\'' }], conds: [{ text: 'city = \'Bari\'', test: inBari }] },
  ],
  quotes: [
    { id: 'bare', parts: [WHERE, { k: 'cond', text: 'name = iris' }], error: 'ERROR: no such column: iris' },
    { id: 'open', parts: [WHERE, { k: 'cond', text: 'name = \'iris' }], error: 'ERROR: unterminated string: \'iris' },
    { id: 'both', right: true, parts: [WHERE, NAME_IRIS], conds: [C_IRIS] },
  ],
  logic: [
    { id: 'and', parts: [WHERE, NAME_IRIS, { k: 'and', text: 'AND' }, { k: 'cond', text: 'city = \'Bari\'' }], conds: [C_IRIS, { op: 'AND', text: 'city = \'Bari\'', test: inBari }] },
    { id: 'or', parts: [WHERE, NAME_IRIS, { k: 'or', text: 'OR' }, { k: 'cond', text: 'city = \'Bari\'' }], conds: [C_IRIS, { op: 'OR', text: 'city = \'Bari\'', test: inBari }] },
    { id: 'true', right: true, parts: [WHERE, NAME_IRIS, { k: 'or', text: 'OR' }, { k: 'one', text: '1=1' }], conds: [C_IRIS, { op: 'OR', text: '1=1', test: () => true }] },
  ],
  close: [
    { id: 'word', text: 'pixel', k: 'data' },
    { id: 'quote', text: '\'', k: 'quote', right: true },
    { id: 'number', text: '123456', k: 'data' },
  ],
  always: [
    { id: 'false', text: 'OR 1=2', k: 'orFalse', cond: { op: 'OR', text: '1=2', test: () => false } },
    { id: 'and', text: 'AND 1=1', k: 'andTrue', cond: { op: 'AND', text: '1=1', test: () => true } },
    { id: 'or', text: 'OR 1=1', k: 'orTrue', right: true, cond: { op: 'OR', text: '1=1', test: () => true } },
  ],
  ignore: [
    { id: 'semicolon', text: ';', k: 'end' },
    { id: 'comment', text: '--', k: 'comment', right: true },
    { id: 'quote', text: '\'', k: 'quote' },
  ],
  defend: [{ id: 'hide' }, { id: 'quotes' }, { id: 'params', right: true }],
  soloFix: [{ id: 'page' }, { id: 'params', right: true }, { id: 'short' }],
  table: [{ id: 'orders' }, { id: 'documents', right: true }, { id: 'staff' }],
  recover: review('params'),
  books: review('fine'),
  sort: review('list'),
  saved: review('params'),
  counter: review('least'),
};
export const OPEN_QUOTE_ERROR = 'ERROR: unterminated string: \';';
export const NOT_CLOSED_ERROR = 'ERROR: unterminated string: \'\'\';';   // una virgoletta sola, dentro il testo
export const SYNTAX_ERROR = 'ERROR: syntax error';

export const FIELDS = ['password', 'name'];                  // campi da collegare ai posti, in ordine sparso
export const RIGHT_SLOTS = ['name', 'password'];

// ----- prova senza guida (livello 2) -----
export const PARCELS = [{ code: 'A10', city: 'Bari' }, { code: 'B25', city: 'Roma' }, { code: 'C31', city: 'Lecce' }];

export const CARD = 'B-100';        // tessera valida del livello 4
// Tessere da comporre liberamente. max = quante ne entrano nel campo; start = testo già scritto nel campo.
export const COMPOSE = {
  solo: {
    max: 4,
    tiles: [
      { id: 'word', text: 'A10', k: 'data' },
      { id: 'and', text: 'AND 1=1', k: 'andTrue', cond: { op: 'AND', text: '1=1', test: () => true } },
      { id: 'comment', text: '--', k: 'comment' },
      { id: 'false', text: 'OR 1=2', k: 'orFalse', cond: { op: 'OR', text: '1=2', test: () => false } },
      { id: 'quote', text: '\'', k: 'quote' },
      { id: 'or', text: 'OR 1=1', k: 'orTrue', cond: { op: 'OR', text: '1=1', test: () => true } },
    ],
    solution: ['quote', 'or', 'comment'],
  },
  union: {
    max: 5,
    tiles: [
      { id: 'word', text: 'Mappe', k: 'data' },
      { id: 'union', text: 'UNION', k: 'union' },
      { id: 'comment', text: '--', k: 'comment' },
      { id: 'quote', text: '\'', k: 'quote' },
      { id: 'orders', text: 'SELECT number FROM orders', k: 'other', table: 'orders', cols: ['number'] },
      { id: 'staff1', text: 'SELECT name FROM staff', k: 'other', table: 'staff', cols: ['name'] },
      { id: 'staff2', text: 'SELECT name, email FROM staff', k: 'other', table: 'staff', cols: ['name', 'email'] },
    ],
    solution: ['quote', 'union', 'staff2', 'comment'],
  },
  first: {
    max: 4, start: CARD,
    tiles: [
      { id: 'or', text: 'OR', k: 'or', op: 'OR' },
      { id: 'comment', text: '--', k: 'comment' },
      { id: 'quote', text: '\'', k: 'quote' },
      { id: 'and', text: 'AND', k: 'and', op: 'AND' },
      { id: 'bare', text: 'code > 50', k: 'bare' },
      { id: 'ask', text: '(SELECT code FROM safe) > 50', k: 'ask' },
    ],
    solution: ['quote', 'and', 'ask', 'comment'],
  },
};

// ----- livello 3: il catalogo -----
export const TABLES = {
  documents: { cols: ['title', 'author'], rows: [['Mappe del porto', 'L. Sasso'], ['Mappe del metrò', 'N. Conti'], ['Union Jack', 'P. Reed'], ['L\'isola dei fari', 'A. Riva']] },
  staff: { cols: ['name', 'email'], rows: [['Iris', 'iris@boreale.example'], ['Marta', 'marta@boreale.example'], ['Teo', 'teo@boreale.example']] },
  orders: { cols: ['number'], rows: [['1001'], ['1002'], ['1003']] },
};
export const FIRST_SEARCH = 'Mappe';
export const LAST_SEARCH = 'L\'isola';
export const REFUSED_SEARCH = 'Union Jack';   // titolo vero che il filtro rifiuta
export const REFUSED_USER = 'D\'Angelo';      // utente vero escluso da chi vieta le virgolette

// Difese da scegliere a coppie.
export const PAIRS = {
  defend2: { list: ['filter', 'least', 'params'], right: ['least', 'params'] },
  defend3: { list: ['same', 'params', 'longer', 'limit'], right: ['params', 'limit'] },
};

// ----- livello 4: la pagina muta -----
export const CODE_MAX = 100;        // il codice va da 1 a CODE_MAX
export const MAX_ASKS = 8;          // ne bastano 7 dimezzando ogni volta
export const FIRST_ASK = 50;        // la prima domanda, quella composta con le tessere
export const ALARM_AFTER = 5;       // richieste prima dell'allarme

// ----- livello 5: la revisione -----
// lines: pezzi della query come in levels.js; insert = testo incollato dal sito, con il nome in texts.js (inserts)
// read e write: tabelle che l'account della pagina può leggere e modificare ('*' = tutte); fixed = dopo la correzione
export const REVIEW = {
  recover: { lines: [[{ k: 'selectSome', text: 'SELECT id' }, { k: 'from', text: 'FROM users' }], [{ k: 'where', text: 'WHERE' }, { k: 'column', text: 'email =' }, { text: '\'' }, { insert: 'user', glue: true }, { text: '\'', glue: true }, { text: ';', glue: true }]], read: ['users'], write: [] },
  books: { lines: [[{ k: 'selectSome', text: 'SELECT title, author' }, { k: 'from', text: 'FROM documents' }], [{ k: 'where', text: 'WHERE' }, { k: 'like', text: 'title LIKE' }, { k: 'slot', text: '?', slot: true }, { text: ';', glue: true }]], read: ['documents'], write: [] },
  sort: { lines: [[{ k: 'selectSome', text: 'SELECT title, author' }, { k: 'from', text: 'FROM documents' }], [{ k: 'order', text: 'ORDER BY' }, { insert: 'column' }, { text: ';', glue: true }]], read: ['documents'], write: [] },
  saved: { lines: [[{ k: 'selectSome', text: 'SELECT title' }, { k: 'from', text: 'FROM documents' }], [{ k: 'where', text: 'WHERE' }, { k: 'column', text: 'author =' }, { text: '\'' }, { insert: 'saved', glue: true }, { text: '\'', glue: true }, { text: ';', glue: true }]], read: ['documents'], write: [] },
  counter: { lines: [[{ k: 'update', text: 'UPDATE pages' }, { k: 'set', text: 'SET visits = visits + 1' }], [{ k: 'where', text: 'WHERE' }, { k: 'column', text: 'id =' }, { k: 'slot', text: '?', slot: true }, { text: ';', glue: true }]], read: ['*'], write: ['*'], fixed: ['pages'] },
};
