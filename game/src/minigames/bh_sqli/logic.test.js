import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, tokens } from './sql.js';
import { HEAD, TAIL, GOALS, LESSONS, LINE, MARK, VALUE, OFFER_AFTER, SAFE_QUERY, REPAIR, DEFENCE, archive, shop } from './data.js';
import {
  clean, pieces, newGame, current, search, leaked, offersHint, moreHint, HINTS, meaning, newLesson, asking, lessonDone, lessonQuery, flip, compare,
  respond, newDefence, defenceStep, repairing, repair, retry, DEFENCE_HINTS, moreDefenceHint, offersDefenceHint,
} from './logic.js';
import texts from './texts.js';

const db = archive(texts.it.titles);
const ask = text => run(HEAD + text + TAIL, db);
const first = text => ask(text).rows.map(r => r[0]);
const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m);

// ----- il database: risposte ed errori confrontati con SQLite 3.55 -----
test('una ricerca normale trova solo i documenti pubblici', () => {
  assert.deepEqual(first('Mappe'), ['Mappe del porto', 'Mappe del metrò']);
  assert.deepEqual(first('mappe'), first('Mappe'), 'LIKE non distingue le maiuscole');
  assert.deepEqual(first(''), texts.it.titles.slice(0, 4));
  assert.deepEqual(first('L\'\'isola'), ['L\'isola dei fari'], 'due apostrofi valgono uno');
  assert.deepEqual(first('zzz'), []);
});

test('gli errori hanno le parole di SQLite', () => {
  const says = {
    '\'': 'unrecognized token: "\' AND public = 1;"',
    'L\'isola': 'near "isola": syntax error',
    '\' UNION SELECT name FROM staff --': 'SELECTs to the left and right of UNION do not have the same number of result columns',
    '\' UNION SELECT name, password FROM staff --': 'no such column: password',
    '\' UNION SELECT name, email FROM users --': 'no such table: users',
    '\'; DROP TABLE staff; --': 'You can only execute one statement at a time.',
    '\' ORDER BY 3 --': '1st ORDER BY term out of range - should be between 1 and 2',
  };
  for (const [text, error] of Object.entries(says)) assert.equal(ask(text).error, error, text);
});

test('operatori, ordine, limite e unione', () => {
  assert.equal(first('\' OR 1=1 --').length, 6);
  assert.deepEqual(first('\' AND public = 0 --'), ['Verbale del consiglio', 'Elenco dei donatori']);
  assert.deepEqual(first('\' AND NOT public = 1 --'), first('\' AND public = 0 --'));
  assert.deepEqual(first('\' ORDER BY title DESC LIMIT 1 --'), ['Verbale del consiglio']);
  assert.equal(ask('\' UNION ALL SELECT name, email FROM staff --').rows.length, 9);
  assert.equal(ask('\' UNION SELECT title, author FROM documents --').rows.length, 6, 'UNION toglie i doppioni');
  assert.deepEqual(run('SELECT 1 + 2 * 3, 7 / 2, \'a\' || \'b\', NULL;', db).rows, [[7, 3, 'ab', null]]);
  assert.deepEqual(run('SELECT name FROM staff WHERE name = \'Iris\' OR name LIKE \'T%\';', db).rows, [['Iris'], ['Teo']]);
  assert.deepEqual(run('SELECT name FROM staff WHERE NULL;', db).rows, []);
});

test('nessun testo blocca il database', () => {
  const bits = ['\'', '--', '/*', '*/', '(', ')', ';', ',', '"', '%', 'OR', 'AND', 'NOT', 'UNION', 'SELECT', '*', 'FROM', 'staff', 'LIKE', 'NULL', '1', '=', '<', 'x', '😀', '\\', 'ORDER BY', 'LIMIT', '-1'];
  for (const a of bits) for (const b of bits) for (const c of ['', '\' ', 'UNION ']) {
    const text = `${c}${a} ${b}`, r = ask(text), q = HEAD + text + TAIL;
    assert.ok(typeof r.error === 'string' || Array.isArray(r.rows), text);
    assert.equal(pieces(q, [HEAD.length, HEAD.length + text.length]).map(p => p[1]).join(''), q, text);
    assert.ok(tokens(q).every(t => t.b > t.a), text);
  }
});

// ----- che cosa si vede nel registro -----
const kinds = text => { const q = HEAD + text + TAIL; return pieces(q, [HEAD.length, HEAD.length + text.length]).slice(1).map(([k, s]) => [k, s]); };
test('il testo tra le virgolette è un dato, quello che esce è un comando', () => {
  assert.deepEqual(kinds('Mappe'), [['data', 'Mappe'], ['', TAIL]]);
  assert.deepEqual(kinds('UNION --'), [['data', 'UNION --'], ['', TAIL]]);
  assert.deepEqual(kinds('L\'\'isola')[0], ['data', 'L\'\'isola']);
  assert.deepEqual(kinds('\' --'), [['end', '\''], ['cmd', ' --'], ['cut', TAIL]]);
  assert.deepEqual(kinds('x\' OR 1=1 --'), [['data', 'x'], ['end', '\''], ['cmd', ' OR 1=1 --'], ['cut', TAIL]]);
  assert.deepEqual(kinds('\'').at(-1), ['bad', '\' AND public = 1;']);
});

test('le virgolette e i trattini delle tastiere degli smartphone tornano normali', () => {
  assert.equal(clean('’ OR ‘a‘ —'), '\' OR \'a\' --');
});

// ----- la missione -----
const wordOf = lang => ({ word: texts[lang].word });
for (const lang of ['it', 'en']) {
  test(`le soluzioni mostrate completano la missione, un obiettivo alla volta (${lang})`, () => {
    const s = newGame(archive(texts[lang].titles));
    GOALS.forEach((g, i) => {
      assert.equal(current(s), i);
      assert.equal(search(s, fill(g.solution, wordOf(lang))).fresh, i, g.id);
    });
    assert.equal(current(s), -1);
  });

  test(`ogni soluzione si compone con i pezzi pronti, e c'è sempre un pezzo di troppo (${lang})`, () => {
    for (const g of GOALS.slice(1)) {
      let rest = g.solution;
      const used = [...g.chips].sort((a, b) => b.length - a.length).filter(c => { const has = rest.includes(c); rest = rest.replace(c, ''); return has; });
      assert.equal(rest.trim(), '', g.id);
      assert.ok(used.length < g.chips.length, g.id);
      for (const c of g.chips) assert.ok(texts[lang].chips[c], c);
    }
  });

  test(`il risultato promesso è quello che esce dal database (${lang})`, () => {
    const d = archive(texts[lang].titles), t = texts[lang];
    const out = run(`${HEAD}' --${TAIL}`, d).rows.filter(r => leaked(r, d)).map(r => r[0]).join(', ');
    assert.equal(t.goals.reserved.out, out);
    for (const [name] of d.staff.rows) assert.ok(t.goals.emails.out.includes(name));
    assert.ok(run(HEAD + t.word + TAIL, d).rows.length > 1, 'la parola della prima ricerca trova qualcosa');
  });
}

test('conta il risultato, non come è scritto', () => {
  const reach = (goal, text) => { const s = newGame(db); s.got = GOALS.map((g, i) => i < goal); return search(s, text).fresh; };
  for (const x of ['\' --', '\' OR 1=1 --', '\' AND public = 0 --', '\' or public = 0 /*', 'consiglio\' --', '\' UNION SELECT title, author FROM documents --']) assert.equal(reach(2, x), 2, x);
  for (const x of ['\' UNION SELECT 1, 2 --', '\' UNION SELECT \'x\', \'io\' --', '\' union all select 1,2 --']) assert.equal(reach(3, x), 3, x);
  for (const x of ['\' UNION SELECT name, email FROM staff --', '\' UNION SELECT * FROM staff --', 'zz\' UNION SELECT email, 1 FROM staff --']) assert.equal(reach(4, x), 4, x);
  for (const [goal, x] of [[2, 'Mappe'], [2, '\' OR public = 0'], [2, 'OR 1=1 --'], [3, '\' --'], [4, '\' UNION SELECT 1, 2 --'], [4, '\' UNION SELECT name FROM staff --']]) assert.equal(reach(goal, x), -1, x);
});

test('chi conosce già SQL può saltare avanti', () => {
  const s = newGame(db);
  search(s, '\' UNION SELECT name, email FROM staff --');
  assert.deepEqual(s.got, [true, true, true, true, true]);
});

test('ogni ricerca a vuoto ha la sua spiegazione', () => {
  const s = newGame(db);
  search(s, 'Mappe'); search(s, '\'');
  const cases = {
    open: '\' OR public = 0', columns: '\' UNION SELECT name FROM staff --', name: '\' UNION SELECT name, x FROM staff --', single: '\'; SELECT 1 --',
    syntax: '\' OR --', empty: ' ', data: 'Union Jack', nothing: 'gatto', inside: 'OR 1=1 --', valid: 'x\' OR public = 1 --',
  };
  for (const [key, text] of Object.entries(cases)) assert.equal(search(s, text).why, key, text);
  search(s, '\' UNION SELECT name, email FROM staff --');
  assert.equal(search(s, '\' --').why, 'over');
  assert.deepEqual(Object.keys(texts.it.why).sort(), [...Object.keys(cases), 'over'].sort());
});

test('l\'aiuto si propone dopo alcune ricerche a vuoto e riparte a ogni obiettivo', () => {
  const s = newGame(db);
  for (let i = 0; i < OFFER_AFTER; i++) { assert.ok(!offersHint(s)); search(s, 'zzz'); }
  assert.ok(offersHint(s));
  for (let i = 0; i < 5; i++) moreHint(s);
  assert.equal(s.hint, HINTS);
  search(s, 'Mappe');
  assert.ok(!offersHint(s));
  assert.equal(s.hint, 0);
  for (const t of Object.values(texts)) for (const g of GOALS) assert.equal(t.goals[g.id].hints.length, HINTS - 1);
});

test('«Il server capisce» viene dalla query letta', () => {
  const says = text => { const s = newGame(db), r = search(s, text); return meaning(r.ast, r.ignored, texts.it.meaning); };
  assert.equal(says('Mappe'), 'Dammi title e author da documents, dove title contiene «Mappe» e public = 1.');
  assert.equal(says('\' --'), 'Dammi title e author da documents, dove title può essere qualsiasi cosa. Il resto è un commento: lo ignoro.');
  assert.equal(says('x\' OR 1=1 --'), 'Dammi title e author da documents, dove title finisce con «x» oppure 1 = 1. Il resto è un commento: lo ignoro.');
  assert.equal(says('\' UNION SELECT * FROM staff --'), 'Dammi title e author da documents, dove title può essere qualsiasi cosa. Aggiungi tutte le colonne da staff. Il resto è un commento: lo ignoro.');
});

// ----- l'allenamento -----
for (const lang of ['it', 'en']) {
  const L = texts[lang].lesson, d = shop(L.games, L.shops), codeOf = c => fill(c.code, { luna: L.luna });
  test(`l'allenamento risponde come dicono i testi (${lang})`, () => {
    const rows = l => run(lessonQuery(l, codeOf).query, d).rows;
    const a = newLesson(0);
    assert.ok(!asking(a));
    assert.equal(rows(a).length, 4);
    assert.equal(flip(a, 'and', d, codeOf), 'slip');
    assert.equal(flip(a, 'and', d, codeOf), 'free');
    assert.equal(flip(a, 'where', d, codeOf), 'step');
    assert.ok(rows(a).length === 2 && rows(a).every(r => r[0].includes(L.luna)));
    assert.equal(flip(a, 'and', d, codeOf), 'step');
    assert.ok(lessonDone(a) && rows(a).length === 1 && rows(a)[0][1] === 0);

    const b = newLesson(1);
    assert.ok(asking(b));
    b.bet = 0;
    assert.equal(flip(b, 'union', d, codeOf), 'slip');
    flip(b, 'union', d, codeOf);
    assert.equal(flip(b, 'cut', d, codeOf), 'step');
    const back = compare(rows(b), b.before).filter(x => x.mark);
    assert.deepEqual(back.map(x => [x.mark, x.row[1]]), [['new', 20]]);
    assert.ok(L.guess.options[LESSONS[1].guess.right].includes(back[0].row[0]), 'la previsione giusta nomina la riga che torna');
    assert.equal(flip(b, 'union', d, codeOf), 'step');
    assert.ok(lessonDone(b) && L.shops.every(x => rows(b).some(r => r[0] === x[0])));
  });
  test(`ogni comando dell'allenamento ha la sua spiegazione (${lang})`, () => {
    LESSONS.forEach((x, i) => {
      for (const c of x.cards) assert.ok(L.cards[c.id], c.id);
      assert.equal(L.pages[i].asks.length, x.steps.length);
      assert.equal(L.pages[i].says.length, x.steps.length);
    });
  });
}

// Quello che il giocatore può scrivere dopo ' … -- comprende anche ORDER BY e LIMIT.
test('ORDER BY usa anche le colonne non mostrate, come SQLite', () => {
  assert.equal(first('\' ORDER BY public, title --')[0], 'Elenco dei donatori');
  assert.equal(ask('\' ORDER BY peso --').error, 'no such column: peso');
  assert.equal(ask('\' UNION SELECT name, email FROM staff ORDER BY public --').error, '1st ORDER BY term does not match any column in the result set');
  const s = newGame(db), r = search(s, '\' ORDER BY title DESC LIMIT 1 --');
  assert.match(meaning(r.ast, r.ignored, texts.it.meaning), /Metti in ordine per title, dal più alto\. Fermati dopo 1\. Il resto/);
});

// ----- la difesa -----
test('un segnaposto resta un valore, qualunque testo contenga', () => {
  const safe = text => run(SAFE_QUERY, db, { params: [`%${text}%`] });
  assert.deepEqual(safe('L\'isola').rows.map(r => r[0]), ['L\'isola dei fari']);
  for (const x of ['\' --', '\' OR 1=1 --', '\' UNION SELECT name, email FROM staff --', '\'', '\'; DROP TABLE staff; --', '%', '?']) {
    const r = safe(x);
    assert.ok(!r.error, x);
    assert.ok(r.rows.every(row => !leaked(row, db)), x);
  }
});

// Una difesa dopo aver giocato la parte 1 con questi testi; fixed = riga già riparata.
const defence = (played = GOALS.map(x => fill(x.solution, wordOf('it'))), fixed = true, titles = texts.it.titles) => {
  const g = newGame(archive(titles));
  for (const x of played) search(g, x);
  const d = newDefence(g);
  if (fixed) for (const { right } of REPAIR) repair(d, right);
  return d;
};

test('la riga si ripara un pezzo alla volta, e i pezzi sbagliati non cambiano niente', () => {
  const d = defence([], false);
  for (const { state, right } of REPAIR) {
    assert.equal(repairing(d).state, state);
    for (const x of ['start', 'text', 'end', 'mark'].filter(y => y !== right)) assert.ok(!repair(d, x), `${state} ${x}`);
    assert.equal(repairing(d).state, state);
    assert.equal(defenceStep(d), 'line');
    assert.ok(offersDefenceHint(d));
    for (let i = 0; i < 5; i++) moreDefenceHint(d);
    assert.equal(d.hint, DEFENCE_HINTS);
    assert.ok(repair(d, right));
    assert.ok(!offersDefenceHint(d) && d.hint === 0, 'gli aiuti ripartono a ogni pezzo');
  }
  assert.equal(repairing(d), null);
  assert.equal(defenceStep(d), 'reserved');
});

test('i pezzi mostrati sono proprio la query del sito, prima e dopo', () => {
  const text = 'Mappe', put = x => x.replace('{text}', text);
  assert.equal(`${LINE.start} ${put(LINE.text)} ${LINE.end}`, HEAD + text + TAIL);
  assert.equal(`${LINE.start} ${MARK} ${LINE.end}`, SAFE_QUERY);
  assert.deepEqual(respond(text, db, true).values, [put(VALUE)]);
  assert.deepEqual(respond(text, db, true).rows, respond(text, db).rows, 'le ricerche normali danno le stesse righe');
});

test('sul sito riparato si rifanno gli attacchi del giocatore', () => {
  const mine = ['Mappe', '\'', '\' OR public = 0 --', '\' UNION SELECT \'x\', \'y\' --', 'z\' UNION ALL SELECT email, name FROM staff --'];
  const d = defence(mine);
  assert.deepEqual(d.used, { reserved: mine[2], emails: mine[4] });
  assert.deepEqual(defence([]).used, { reserved: '\' --', emails: '\' UNION SELECT name, email FROM staff --' }, 'chi salta alla difesa usa le soluzioni');
  assert.equal(retry(d, 'Mappe').fresh, -1, 'una ricerca normale non è un attacco');
  assert.equal(retry(d, '').fresh, -1);
  assert.equal(DEFENCE[retry(d, d.used.reserved).fresh].id, 'reserved');
  assert.equal(defenceStep(d), 'emails');
  assert.equal(retry(d, d.used.reserved).fresh, -1, 'rifarlo non conta due volte');
  assert.equal(DEFENCE[retry(d, d.used.emails).fresh].id, 'emails');
  assert.equal(defenceStep(d), 'isle');
  assert.equal(DEFENCE[retry(d, 'L’isola').fresh].id, 'isle');
  assert.equal(defenceStep(d), null);
});

test('conta il risultato anche nella difesa, in qualunque ordine', () => {
  const d = defence();
  assert.equal(DEFENCE[retry(d, 'L\'isola').fresh].id, 'isle');
  assert.equal(defenceStep(d), 'reserved');
  retry(d, '\' UNION SELECT * FROM staff --');       // con la riga di prima usciva tutto
  assert.equal(defenceStep(d), null);
});

for (const lang of ['it', 'en']) {
  test(`quello che dicono i messaggi della difesa è vero (${lang})`, () => {
    const t = texts[lang], D = t.defence, g = archive(t.titles), d = defence([], true, t.titles);
    const old = respond(d.used.reserved, g);
    assert.equal(old.rows.filter(x => leaked(x, g)).length, 2);
    assert.match(D.how.reserved, /\b2\b/);
    assert.ok(respond(D.search, g).error, 'prima dava errore');
    for (const x of [d.used.reserved, d.used.emails]) assert.deepEqual(retry(d, x).rows, [], x);
    const r = retry(d, D.search);
    assert.equal(r.rows.length, 1);
    assert.ok(D.hints.isle[0].includes(r.rows[0][0]));
    assert.equal(defenceStep(d), null);
  });
  test(`ogni passo della difesa ha richiesta, aiuti e spiegazioni (${lang})`, () => {
    const D = texts[lang].defence, steps = [...REPAIR.map(x => x.state), ...DEFENCE.slice(1).map(x => x.id)];
    for (const x of steps) { assert.ok(D.how[x], x); assert.equal(D.hints[x].length, DEFENCE_HINTS, x); }
    for (const { state, offer } of REPAIR) { assert.ok(D.moves[state]); for (const x of offer) assert.ok(D.offer[x], x); }
    for (const { id } of DEFENCE) assert.ok(D.goals[id] && D.got[id], id);
    for (const { id } of DEFENCE.slice(1)) assert.ok(D.done[id], id);
  });
}

// Da tenere in ogni attività: stesse chiavi, stesse lunghezze, nessun testo vuoto.
test('italiano e inglese hanno gli stessi testi', () => {
  const shape = x => {
    if (typeof x === 'string') { assert.ok(x.trim(), 'testo vuoto'); return 'testo'; }
    return Array.isArray(x) ? x.map(shape) : Object.fromEntries(Object.keys(x).sort().map(k => [k, shape(x[k])]));
  };
  assert.deepEqual(shape(texts.en), shape(texts.it));
});
