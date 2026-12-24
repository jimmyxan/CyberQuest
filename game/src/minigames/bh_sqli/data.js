// Dati dell'attività: database, query del sito, obiettivi e allenamento. I testi stanno in texts.js.

// ----- il sito di prova -----
// La query vera del sito: quello che scrive il giocatore finisce tra HEAD e TAIL, senza nessun controllo.
export const HEAD = 'SELECT title, author FROM documents WHERE title LIKE \'%';
export const TAIL = '%\' AND public = 1;';
const AUTHORS = ['L. Sasso', 'N. Conti', 'P. Reed', 'A. Riva', 'I. Serra', 'I. Serra'];
const PUBLIC = [1, 1, 1, 1, 0, 0];
const STAFF = ['Iris', 'Marta', 'Teo'];

// I titoli cambiano con la lingua, il resto no.
export const archive = titles => ({
  documents: { cols: [['title', 'text'], ['author', 'text'], ['public', 'int']], rows: titles.map((x, i) => [x, AUTHORS[i], PUBLIC[i]]) },
  staff: { cols: [['name', 'text'], ['email', 'text']], rows: STAFF.map(n => [n, `${n.toLowerCase()}@boreale.example`]) },
});

// ----- la missione -----
// Un obiettivo guarda che cosa è uscito dal database, non come è stato scritto: ogni query che ci arriva va bene.
// r: { text, rows, error, asData }, asData = il testo è rimasto dentro le virgolette.
const listed = (r, db, isPublic) => r.rows?.some(x => db.documents.rows.some(d => d[2] === isPublic && d[0] === x[0] && d[1] === x[1]));
const known = (x, db) => db.documents.rows.some(d => d[0] === x[0] && d[1] === x[1]);
export const GOALS = [
  { id: 'search', chips: ['{word}'], solution: '{word}', ok: (r, db) => r.asData && r.text.trim() !== '' && listed(r, db, 1) },
  { id: 'quote', chips: ['%', '\'', '{word}'], solution: '\'', ok: r => !!r.error?.startsWith('unrecognized token') },
  { id: 'reserved', chips: ['AND', 'OR', '\'', 'LIKE', '--', 'public = 0'], solution: '\' --', ok: (r, db) => !!listed(r, db, 0) },
  { id: 'fake', chips: ['OR', 'SELECT', '1, 2', '\'', 'WHERE', '--', 'UNION'], solution: '\' UNION SELECT 1, 2 --', ok: (r, db) => !!r.rows?.some(x => !known(x, db)) },
  { id: 'emails', chips: ['WHERE', 'SELECT', '\'', 'name, email', 'UNION', '--', 'FROM staff'], solution: '\' UNION SELECT name, email FROM staff --',
    ok: r => !!r.rows?.some(x => x.some(v => /@boreale\.example$/.test(v))) },
];
export const FREE_FROM = 2;       // da questo obiettivo in poi, raggiungerne uno vale anche per i due iniziali
export const OFFER_AFTER = 3;     // ricerche a vuoto prima che Iris proponga un aiuto

// ----- l'allenamento: un negozio di giochi, diverso dal database della missione -----
const PRICES = [20, 0, 0, 15];
export const shop = (games, shops) => ({
  games: { cols: [['title', 'text'], ['price', 'int']], rows: games.map((x, i) => [x, PRICES[i]]) },
  shops: { cols: [['name', 'text'], ['city', 'text']], rows: shops },
});
// sw: il giocatore lo accende e lo spegne. steps: comandi da accendere, uno per passo. guess: previsione prima del primo passo.
export const LESSONS = [
  { cards: [
    { id: 'select', code: 'SELECT title, price' }, { id: 'from', code: 'FROM games' },
    { id: 'where', code: 'WHERE title LIKE \'%{luna}%\'', sw: true }, { id: 'and', code: 'AND price = 0', sw: true }],
  steps: [['where'], ['where', 'and']] },
  { cards: [
    { id: 'select', code: 'SELECT title, price' }, { id: 'from', code: 'FROM games' }, { id: 'where', code: 'WHERE title LIKE \'%{luna}%\'' },
    { id: 'union', code: 'UNION SELECT name, city FROM shops', sw: true }, { id: 'cut', code: '--', sw: true }, { id: 'last', code: 'AND price = 0' }],
  steps: [['cut'], ['cut', 'union']], guess: { right: 0 } },
];

// ----- seconda parte: la difesa -----
// La vecchia pagina del sito cerca per autore, con lo stesso difetto e lo stesso account.
export const OLD_HEAD = 'SELECT title, author FROM documents WHERE author LIKE \'%';
export const SAFE_QUERY = 'SELECT title, author FROM documents WHERE title LIKE ? AND public = 1;';
export const BANNED = /union|--/i;
export const FIXES = ['words', 'params', 'hide', 'rights'];
export const OTHER_ATTACK = '\' OR \'a\' = \'a';       // un attacco senza le parole vietate dal filtro

// Il codice della ricerca, con le correzioni accese. fixed = riga cambiata o aggiunta.
export function source(fixes) {
  const on = f => fixes.includes(f);
  return [
    { id: 'login', code: `const db = login("${on('rights') ? 'catalogue' : 'admin'}");`, fixed: on('rights') },
    { id: 'read', code: 'const text = request.q;' },
    ...(on('words') ? [{ id: 'words', code: `if (${BANNED}.test(text)) return page.refuse();`, fixed: true }] : []),
    { id: 'query', code: on('params') ? `const query = "${SAFE_QUERY}";` : `const query = "${HEAD}" + text + "${TAIL}";`, fixed: on('params') },
    { id: 'run', code: `const rows = db.run(query${on('params') ? ', ["%" + text + "%"]' : ''});`, fixed: on('params') },
    ...(on('hide') ? [{ id: 'hide', code: 'if (rows.error) return page.show("Oops!");', fixed: true }] : []),
    { id: 'show', code: 'page.show(rows);' },
  ];
}
export const FLAW = 'query';       // la riga da trovare
export const DEFENCE = ['line', 'close', 'check', 'limit'];
export const GUESS = 0;            // previsione giusta su «L'isola»
export const APOSTROPHE = 3;       // titoli (texts.js) usati nella difesa: quello con l'apostrofo e quello con la parola «Union»
export const UNION_TITLE = 2;
