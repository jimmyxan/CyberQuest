// Dati dell'attività bh_sqli (mini lezione e livello 1). Tutto è inventato: nessun database vero.
export const SITE = 'prova.boreale.example/accesso';
export const USER = 'iris';
export const FIRST_PASSWORD = 'pixel';                       // già scritta nel sito nella fase "osserva"

// Tabella users. La password vera non compare mai.
export const ROWS = [{ name: 'iris', city: 'Bari' }, { name: 'marta', city: 'Roma' }, { name: 'teo', city: 'Bari' }];

// I passi, in ordine. stage = fase mostrata in alto.
export const STEPS = [
  { id: 'select', stage: 'lesson', kind: 'choose' },
  { id: 'where', stage: 'lesson', kind: 'choose' },
  { id: 'quotes', stage: 'lesson', kind: 'choose' },
  { id: 'logic', stage: 'lesson', kind: 'choose' },
  { id: 'send', stage: 'observe', kind: 'login' },
  { id: 'pick', stage: 'observe', kind: 'pick' },
  { id: 'close', stage: 'attack', kind: 'choose' },
  { id: 'always', stage: 'attack', kind: 'choose' },
  { id: 'ignore', stage: 'attack', kind: 'choose' },
  { id: 'enter', stage: 'attack', kind: 'login' },
  { id: 'defend', stage: 'fix', kind: 'choose' },
  { id: 'bind', stage: 'fix', kind: 'bind' },
  { id: 'block', stage: 'retry', kind: 'login' },
  { id: 'normal', stage: 'retry', kind: 'login' },
];
export const STAGES = [...new Set(STEPS.map(s => s.stage))];
export const GRADED = ['pick', 'defend', 'bind'];            // solo qui un errore toglie punti

// Pezzi di query: k = chiave della spiegazione al tocco (texts.js, explain).
const NAME_IRIS = { k: 'cond', text: 'name = \'iris\'' };
const WHERE = { k: 'where', text: 'WHERE' };
const isIris = r => r.name === 'iris';
const inBari = r => r.city === 'Bari';
const C_IRIS = { text: 'name = \'iris\'', test: isIris };

// Scelte di ogni passo, in ordine di schermo. Una sola è right.
//   lezione: parts = pezzi aggiunti alla query, conds = condizioni mostrate nella tabella, error = errore del database
//   attacco: text = quello che finisce nel campo password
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
  defend: [{ id: 'hide' }, { id: 'longer' }, { id: 'params', right: true }],
};
export const OPEN_QUOTE_ERROR = 'ERROR: unterminated string: \';';
export const SYNTAX_ERROR = 'ERROR: syntax error near "\'\'"';

export const FIELDS = ['password', 'name'];                  // campi da collegare ai posti, in ordine sparso
export const RIGHT_SLOTS = ['name', 'password'];
