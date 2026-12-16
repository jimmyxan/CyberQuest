import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  STEPS, HINT2_AFTER, MAX_PW_TRIES, SCORE, newGame, run, tokenize, stepId, isPasswordPrompt, score,
  helpFor, chipsFor, requestHint, hintInfo, prompt, canFullHint, notes, tokens,
} from './logic.js';
import * as D from './data.js';
import texts from './texts.js';

// Esegue una serie di comandi e restituisce l'ultimo risultato.
const play = (g, ...cmds) => cmds.map(c => run(g, c)).at(-1);
const keys = out => out.lines.filter(l => l.msg).map(l => l.msg);
const raws = out => out.lines.filter(l => 'raw' in l).map(l => l.raw).join('\n');

// Soluzione completa, come nel manuale.
const SOLUTION = [
  `nmap -sn ${D.NETWORK}`, `nmap ${D.TARGET}`, `ssh ${D.TARGET}`,
  `ssh ${D.USER}@${D.TARGET}`, 'a', 'b', 'c',
  `echo ${D.SECRET} >> ${D.WORDLIST_FILE}`, `hydra -l ${D.USER} -P ${D.WORDLIST_FILE} ssh://${D.TARGET}`,
  `ssh ${D.USER}@${D.TARGET}`, D.SECRET, `cat ${D.REMOTE_FILE}`,
];

test('la soluzione completa porta alla vittoria passando per tutti gli obiettivi', () => {
  const g = newGame();
  const seen = [];
  let out;
  for (const c of SOLUTION) { seen.push(stepId(g)); out = run(g, c); }
  assert.ok(out.win);
  assert.ok(g.won);
  assert.deepEqual([...new Set(seen)], STEPS);
  assert.equal(g.failTotal, 0);
  assert.equal(score(g), SCORE.start);
});

test('dopo la vittoria i comandi non fanno più nulla', () => {
  const g = newGame();
  for (const c of SOLUTION) run(g, c);
  assert.deepEqual(run(g, 'ls').lines, []);
});

test('passo 1: la scansione della rete elenca bersaglio e civette', () => {
  const g = newGame();
  const out = run(g, 'nmap -sn 10.0.0.0/24');
  for (const h of D.HOSTS) assert.match(raws(out), new RegExp(h.ip.replaceAll('.', '\\.')));
  assert.ok(D.HOSTS.length >= 3);
  assert.equal(stepId(g), 'ports');
  assert.ok(out.progress);
});

test('passo 1: rete sbagliata o forma sbagliata non avanzano e contano come errore', () => {
  const g = newGame();
  assert.deepEqual(keys(run(g, 'nmap -sn 192.168.1.0/24')), ['wrongNetwork']);
  assert.deepEqual(keys(run(g, 'nmap')), ['form']);
  assert.deepEqual(keys(run(g, 'nmap -x 10.0.0.5')), ['form']);
  assert.equal(stepId(g), 'scan');
  assert.equal(g.fails[0], 3);
});

test('un comando di un passo futuro dà un indizio, non la soluzione', () => {
  const g = newGame();
  assert.deepEqual(keys(run(g, `nmap ${D.TARGET}`)), ['early.scan']);
  assert.deepEqual(keys(run(g, `ssh ${D.TARGET}`)), ['early.scan']);
  assert.deepEqual(keys(run(g, `hydra -l mario -P wordlist.txt ssh://${D.TARGET}`)), ['early.scan']);
  assert.deepEqual(keys(run(g, 'echo x >> wordlist.txt')), ['early.scan']);
  run(g, `nmap -sn ${D.NETWORK}`);
  run(g, `nmap ${D.TARGET}`);
  assert.deepEqual(keys(run(g, `ssh mario@${D.TARGET}`)), ['early.user']);
  assert.equal(stepId(g), 'user');
});

test('passo 2: una civetta non è il server; -sV mostra le versioni', () => {
  const g = newGame();
  run(g, `nmap -sn ${D.NETWORK}`);
  assert.deepEqual(keys(run(g, 'nmap 10.0.0.12')), ['notTarget']);
  assert.deepEqual(keys(run(g, 'nmap 10.0.0.99')), ['unknownHost']);
  assert.equal(stepId(g), 'ports');
  const out = run(g, `nmap -sV ${D.TARGET}`);
  assert.match(raws(out), /22\/tcp\s+open\s+ssh\s+OpenSSH/);
  assert.equal(stepId(g), 'user');
});

test('passo 3: ssh senza utente mostra il banner con l\'utente', () => {
  const g = newGame();
  play(g, `nmap -sn ${D.NETWORK}`, `nmap ${D.TARGET}`);
  const out = run(g, `ssh ${D.TARGET}`);
  assert.match(raws(out), new RegExp(`${D.USER}@`));
  assert.ok(keys(out).includes('needUser'));
  assert.equal(stepId(g), 'manual');
});

test('ssh verso un altro host o senza bersaglio è un errore', () => {
  const g = newGame();
  play(g, `nmap -sn ${D.NETWORK}`, `nmap ${D.TARGET}`);
  assert.deepEqual(keys(run(g, 'ssh 10.0.0.12')), ['notTarget']);
  assert.match(raws(run(g, 'ssh 10.9.9.9')), /No route/);
  assert.deepEqual(keys(run(g, 'ssh')), ['form']);
  assert.deepEqual(keys(run(g, `ssh @${D.TARGET}`)), ['form']);
});

test('passo 4: utente sbagliato, poi tre password sbagliate chiudono la connessione', () => {
  const g = newGame();
  play(g, `nmap -sn ${D.NETWORK}`, `nmap ${D.TARGET}`, `ssh ${D.TARGET}`);
  assert.deepEqual(keys(run(g, `ssh admin@${D.TARGET}`)), ['wrongUser']);
  const out = run(g, `ssh -l ${D.USER} ${D.TARGET}`);
  assert.equal(out.prompt, 'password');
  assert.ok(isPasswordPrompt(g));
  for (let i = 1; i < MAX_PW_TRIES; i++) assert.equal(run(g, `tentativo${i}`).prompt, 'password');
  const last = run(g, 'ultimo');
  assert.ok(!isPasswordPrompt(g));
  assert.ok(keys(last).includes('manualFailed'));
  assert.equal(stepId(g), 'wordlist');
});

test('la password digitata non compare mai nell\'output', () => {
  const g = newGame();
  play(g, `nmap -sn ${D.NETWORK}`, `nmap ${D.TARGET}`, `ssh ${D.TARGET}`, `ssh ${D.USER}@${D.TARGET}`);
  const out = run(g, 'segretissima-42');
  assert.ok(!JSON.stringify(out).includes('segretissima-42'));
});

test('passo 5: wordlist, indizi, echo >> e i suoi errori', () => {
  const g = newGame();
  play(g, ...SOLUTION.slice(0, 7));
  assert.equal(stepId(g), 'wordlist');
  assert.equal(raws(run(g, `cat ${D.WORDLIST_FILE}`)).split('\n').length, D.WORDLIST.length);
  assert.deepEqual(keys(run(g, `cat ${D.CLUES_FILE}`)), ['cluesFile']);
  assert.equal(raws(run(g, `wc -l ${D.WORDLIST_FILE}`)), `${D.WORDLIST.length} ${D.WORDLIST_FILE}`);
  assert.equal(raws(run(g, `wc -l ${D.CLUES_FILE}`)), `${D.CLUES_LINES} ${D.CLUES_FILE}`);
  assert.match(raws(run(g, 'ls')), /wordlist\.txt/);
  assert.deepEqual(keys(run(g, 'echo ciao > wordlist.txt')), ['overwrite']);
  assert.deepEqual(keys(run(g, 'echo ciao >> lista.txt')), ['wrongFile']);
  assert.deepEqual(keys(run(g, `echo ${'x'.repeat(40)} >> wordlist.txt`)), ['badWord']);
  assert.deepEqual(keys(run(g, 'echo ciao')), ['echoAppend']);
  assert.deepEqual(keys(run(g, 'echo >> wordlist.txt')), ['form']);
  assert.deepEqual(keys(run(g, 'echo admin >> wordlist.txt')), ['already']);
  assert.deepEqual(keys(run(g, 'echo gatto >> wordlist.txt')), ['added']);
  assert.equal(stepId(g), 'wordlist', 'una parola senza indizi non completa l\'obiettivo');
  assert.deepEqual(keys(run(g, 'echo "Pixel" >> wordlist.txt')), ['added', 'objectiveDone']);
  assert.equal(stepId(g), 'hydra');
  assert.ok(g.words.includes('Pixel'));
});

test('hydra: password comuni, varianti sbagliate, utente sbagliato, poi successo', () => {
  const g = newGame();
  play(g, ...SOLUTION.slice(0, 7));
  const common = run(g, `hydra -l ${D.USER} -P ${D.WORDLIST_FILE} ssh://${D.TARGET}`);
  assert.ok(common.animate);
  assert.ok(keys(common).includes('hydraCommon'));
  run(g, 'echo pixel98 >> wordlist.txt');
  assert.ok(keys(run(g, `hydra -l ${D.USER} -P ${D.WORDLIST_FILE} ssh://${D.TARGET}`)).includes('hydraVariants'));
  run(g, `echo ${D.SECRET} >> wordlist.txt`);
  assert.ok(keys(run(g, `hydra -l root -P ${D.WORDLIST_FILE} ssh://${D.TARGET}`)).includes('hydraUser'));
  assert.match(raws(run(g, `hydra -l ${D.USER} -P altro.txt ssh://${D.TARGET}`)), /not found/);
  assert.ok(keys(run(g, `hydra -l ${D.USER} -P ${D.WORDLIST_FILE} ssh://10.0.0.12`)).includes('notTarget'));
  assert.deepEqual(keys(run(g, `hydra -l ${D.USER} ssh://${D.TARGET}`)), ['form']);
  const ok = run(g, `hydra -V -l ${D.USER} -P ${D.WORDLIST_FILE} ${D.TARGET} ssh`);
  assert.ok(keys(ok).includes('hydraFound'));
  assert.match(raws(ok), new RegExp(`password: ${D.SECRET}`));
  assert.equal(stepId(g), 'login');
});

test('dentro il server: comandi, uscita e rientro', () => {
  const g = newGame();
  play(g, ...SOLUTION.slice(0, 11));
  assert.equal(stepId(g), 'read');
  assert.ok(g.inside);
  assert.equal(prompt(g), `${D.USER}@${D.REMOTE_HOST}:~$`);
  assert.equal(raws(run(g, 'whoami')), D.USER);
  assert.match(raws(run(g, 'pwd')), /home/);
  assert.equal(raws(run(g, 'hostname')), D.REMOTE_HOST);
  assert.match(raws(run(g, 'ls')), new RegExp(D.REMOTE_FILE));
  assert.deepEqual(keys(run(g, 'cat turni_magazzino.ods')), ['binaryFile']);
  assert.match(raws(run(g, 'cat nulla.txt')), /No such file/);
  assert.deepEqual(keys(run(g, 'nmap -sn x')), ['notFoundRemote']);
  run(g, 'exit');
  assert.ok(!g.inside);
  assert.equal(stepId(g), 'login');
  assert.deepEqual(keys(run(g, 'exit')), ['exitLocal']);
  play(g, `ssh ${D.USER}@${D.TARGET}`, 'sbagliata');
  play(g, 'sbagliata', 'sbagliata');
  assert.ok(!isPasswordPrompt(g));
  assert.equal(stepId(g), 'login');
  play(g, `ssh ${D.USER}@${D.TARGET}`, D.SECRET);
  assert.ok(run(g, `cat ${D.REMOTE_FILE}`).win);
});

test('chi indovina la password a mano entra subito', () => {
  const g = newGame();
  play(g, `nmap -sn ${D.NETWORK}`, `nmap ${D.TARGET}`, `ssh ${D.TARGET}`, `ssh ${D.USER}@${D.TARGET}`, D.SECRET);
  assert.ok(g.inside);
  assert.equal(stepId(g), 'read');
});

test('help, clear, comandi sconosciuti e righe vuote', () => {
  const g = newGame();
  const help = run(g, 'help');
  assert.deepEqual(keys(help), ['helpTitle', 'help.nmapSn', 'help.help', 'help.clear']);
  assert.ok(run(g, 'clear').clear);
  assert.deepEqual(keys(run(g, 'sudo rm -rf /')), ['notFound']);
  assert.deepEqual(run(g, '   ').lines, []);
  assert.deepEqual(keys(run(g, 'cat')), ['form']);
  assert.match(raws(run(g, 'cat x.txt')), /No such file/);
  assert.deepEqual(keys(run(g, 'wc wordlist.txt')), ['form']);
  assert.match(raws(run(g, 'wc -l x.txt')), /No such file/);
  assert.equal(raws(run(g, 'whoami')), 'trainee');
});

test('tokenize toglie spazi e virgolette', () => {
  assert.deepEqual(tokenize('  echo  "pixel1998"  >>  wordlist.txt '), ['echo', 'pixel1998', '>>', 'wordlist.txt']);
  assert.deepEqual(tokenize(''), []);
});

test('help e comandi rapidi cambiano con l\'obiettivo', () => {
  const g = newGame();
  const first = helpFor(g);
  run(g, `nmap -sn ${D.NETWORK}`);
  assert.notDeepEqual(helpFor(g), first);
  assert.ok(chipsFor(g).includes('nmap '));
  assert.equal(new Set(chipsFor(g)).size, chipsFor(g).length);
});

test('suggerimento: forma, poi comando completo solo dopo qualche errore', () => {
  const g = newGame();
  let h = requestHint(g);
  assert.equal(h.level, 1);
  assert.equal(h.full, null);
  assert.match(h.form, /____/);
  h = requestHint(g);
  assert.equal(h.level, 1, 'senza errori il livello 2 non si sblocca');
  for (let i = 0; i < HINT2_AFTER; i++) run(g, 'boh');
  assert.ok(canFullHint(g));
  h = requestHint(g);
  assert.equal(h.level, 2);
  assert.equal(h.full, `nmap -sn ${D.NETWORK}`);
  assert.equal(g.hints2, 1);
  assert.equal(requestHint(g).level, 2);
  assert.equal(g.hints2, 1, 'chiederlo di nuovo non conta due volte');
  assert.deepEqual(hintInfo(g), requestHint(g));
  run(g, h.full);
  assert.equal(g.hint, 0, 'nuovo obiettivo, suggerimento da capo');
});

test('il suggerimento completo di ogni passo è il comando giusto', () => {
  const g = newGame();
  while (!g.won) {
    g.fails[g.step] = HINT2_AFTER;
    g.hint = 1;
    const { full } = requestHint(g);
    const before = g.step;
    if (stepId(g) === 'manual') play(g, full, 'a', 'b', 'c');
    else if (stepId(g) === 'login') play(g, full, D.SECRET);
    else run(g, full);
    assert.ok(g.step > before || g.won, `il suggerimento di ${STEPS[before]} non fa avanzare`);
  }
});

test('punteggio: cala con suggerimenti ed errori, mai sotto il minimo', () => {
  const g = newGame();
  g.hints2 = 2;
  g.failTotal = 5;
  assert.equal(score(g), SCORE.start - 2 * SCORE.hint - 5 * SCORE.fail);
  g.failTotal = 1000;
  assert.equal(score(g), SCORE.min);
});

test('ogni chiave usata dalla logica esiste nei testi', () => {
  const g = newGame();
  const used = new Set();
  const collect = out => out.lines.forEach(l => l.msg && used.add(l.msg));
  for (const c of ['help', 'boh', 'nmap', 'nmap 1.2.3.4', ...SOLUTION]) collect(run(g, c));
  for (const id of STEPS) used.add(`early.${id}`);
  for (const k of ['wrongNetwork', 'unknownHost', 'notTarget', 'wrongUser', 'manualFailed', 'wrongPassword', 'echoAppend',
    'overwrite', 'wrongFile', 'badWord', 'already', 'hydraUser', 'hydraCommon', 'hydraVariants', 'exitLocal',
    'binaryFile', 'notFoundRemote', 'cluesFile', 'secretFile']) used.add(k);
  for (const lang of ['it', 'en']) {
    for (const k of used) assert.ok(k.split('.').reduce((o, p) => o?.[p], texts[lang]) !== undefined, `${lang}: manca ${k}`);
    for (const id of STEPS) {
      assert.ok(texts[lang].objectives[id], `${lang}: obiettivo ${id}`);
      assert.ok(texts[lang].hintExplain[id], `${lang}: suggerimento ${id}`);
    }
    for (const k of Object.keys(texts.it.help)) assert.ok(texts[lang].help[k]);
  }
});

test('indizi.txt ha il numero di righe dichiarato e contiene gli indizi', () => {
  for (const lang of ['it', 'en']) {
    assert.equal(texts[lang].cluesFile.length, D.CLUES_LINES);
    const all = texts[lang].cluesFile.join(' ').toLowerCase();
    assert.ok(all.includes('pixel') && all.includes('1998'));
  }
});

test('taccuino: si riempie solo con quello che il giocatore scopre', () => {
  const g = newGame();
  assert.deepEqual(notes(g), { network: D.NETWORK, server: null, service: null, user: null, password: null });
  play(g, `nmap -sn ${D.NETWORK}`, 'nmap 10.0.0.12');
  assert.equal(notes(g).server, null, 'una civetta non riempie il taccuino');
  run(g, `nmap ${D.TARGET}`);
  assert.equal(notes(g).server, `${D.TARGET} ${D.REMOTE_HOST}`);
  assert.equal(notes(g).service, '22/tcp ssh');
  run(g, `ssh ${D.TARGET}`);
  assert.equal(notes(g).user, D.USER);
  assert.equal(notes(g).password, null);
  play(g, `ssh ${D.USER}@${D.TARGET}`, 'a', 'b', 'c', `cat ${D.CLUES_FILE}`);
  assert.ok(g.found.clues);
  play(g, `echo ${D.SECRET} >> ${D.WORDLIST_FILE}`, `hydra -l ${D.USER} -P ${D.WORDLIST_FILE} ssh://${D.TARGET}`);
  assert.equal(notes(g).password, D.SECRET);
});

test('scoperte: mai la risposta prima del tempo', () => {
  const g = newGame();
  const texts = () => tokens(g).map(x => x.text);
  assert.deepEqual(texts(), [D.NETWORK]);
  run(g, `nmap -sn ${D.NETWORK}`);
  for (const h of D.HOSTS) assert.ok(texts().includes(h.ip), 'dopo la scansione tutti gli host, non solo il bersaglio');
  run(g, `nmap ${D.TARGET}`);
  assert.ok(!texts().includes('10.0.0.12'));
  assert.ok(!texts().some(x => x.includes('@')), 'l\'utente non si conosce ancora');
  run(g, `ssh ${D.TARGET}`);
  assert.ok(texts().includes(`${D.USER}@${D.TARGET}`));
  run(g, `ssh ${D.USER}@${D.TARGET}`);
  assert.deepEqual(tokens(g), [], 'alla richiesta di password nessuna scoperta finché non si conosce la password');
  play(g, 'a', 'b', 'c');
  assert.ok(texts().includes(D.WORDLIST_FILE) && texts().includes('>>'));
  assert.ok(!texts().includes(D.SECRET));
  play(g, `echo ${D.SECRET} >> ${D.WORDLIST_FILE}`, `hydra -l ${D.USER} -P ${D.WORDLIST_FILE} ssh://${D.TARGET}`, `ssh ${D.USER}@${D.TARGET}`);
  assert.deepEqual(tokens(g), [{ text: D.SECRET, kind: 'pw' }]);
  run(g, D.SECRET);
  assert.deepEqual(texts(), [D.REMOTE_FILE]);
});

test('tutorial di al massimo 3 schermate', () => {
  assert.ok(texts.it.tutorial.length <= 3);
});

// Da tenere in ogni attività: stesse chiavi, stesse lunghezze, nessun testo vuoto.
test('italiano e inglese hanno gli stessi testi', () => {
  const shape = x => {
    if (typeof x === 'string') { assert.ok(x.trim(), 'testo vuoto'); return 'testo'; }
    return Array.isArray(x) ? x.map(shape) : Object.fromEntries(Object.keys(x).sort().map(k => [k, shape(x[k])]));
  };
  assert.deepEqual(shape(texts.en), shape(texts.it));
});
