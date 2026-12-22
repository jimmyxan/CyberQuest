// Dati dell'attività bh_sqli (livello 1). Tutto è inventato: nessun database vero.
export const SITE = 'prova.boreale.example/accesso';
export const USER = 'iris';

// Tessere del campo password. text = quello che finisce nella query.
export const TILES = {
  word: { text: 'pixel', kind: 'text' },
  number: { text: '123456', kind: 'text' },
  quote: { text: '\'', kind: 'quote' },
  always: { text: 'OR 1=1', kind: 'always' },
  comment: { text: '--', kind: 'comment' },
};
export const TILE_ORDER = ['word', 'always', 'comment', 'number', 'quote'];   // ordine sullo schermo
export const MAX_TILES = 3;
export const OBSERVE_TILES = ['word'];                      // password già scritta nella prima fase
export const SOLUTION = ['quote', 'always', 'comment'];

// Query del sito, divisa in pezzi: i pezzi scritti dall'utente sono 'name' e 'password'.
export const QUERY = [
  { id: 'select', text: 'SELECT * FROM users' },
  { id: 'where', text: 'WHERE name = \'', line: true },
  { id: 'name', user: true },
  { id: 'nameEnd', text: '\'' },
  { id: 'and', text: 'AND password = \'', line: true },
  { id: 'password', user: true },
  { id: 'end', text: '\';' },
];
// Query parametrizzata: null = un posto.
export const TEMPLATE = ['SELECT * FROM users', 'WHERE name = ', null, 'AND password = ', null, ';'];

export const ROWS = ['iris', 'marta', 'teo'];               // tabella users: la prima riga è iris
export const DB_ERROR = 'ERROR: syntax error near "\'"';

export const DEFENCES = ['hide', 'longer', 'params'];
export const RIGHT_DEFENCE = 'params';
export const FIELDS = ['password', 'name'];                 // campi da collegare ai posti, in ordine sparso
export const RIGHT_SLOTS = ['name', 'password'];
