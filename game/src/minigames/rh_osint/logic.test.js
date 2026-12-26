import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TASKS, STEP_OF, STEPS, UNLOCK, unlocked, judge, command, find, egg } from './logic.js';
import { TRAITS, POSTS, STORIES, FOLLOWING, FEED, REELS, ACTIVITY, ACCOUNTS, BY_USER, BY_EMAIL, NAMES, CHOICES, EMAIL, DANE } from './data.js';
import texts from './texts.js';

const right = (task, all) => all.filter(x => judge[task](x) === true);

test('i compiti coprono i 6 passi in ordine e le app si sbloccano quando servono', () => {
  assert.equal(TASKS.length, STEP_OF.length);
  assert.deepEqual([...new Set(STEP_OF)], [...Array(STEPS).keys()]);
  assert.deepEqual(Object.keys(UNLOCK).map(k => unlocked(k, 0)), [true, false, false, false]);
  assert.ok(unlocked('pere', TASKS.indexOf('email')) && !unlocked('pere', TASKS.indexOf('account')));
});

test('identikit: servono i tre tratti della persona, non quelli della scena', () => {
  assert.equal(judge.traits(['hair', 'mole', 'earring']), true);
  assert.equal(judge.traits(['hair', 'mole']), 'few');
  assert.equal(judge.traits([]), 'few');
  assert.equal(judge.traits(['hair', 'jacket', 'earring']), 'jacket');       // i vestiti cambiano
});

test('post: solo la foto di gruppo della sera giusta', () => {
  assert.deepEqual(right('post', [...Object.keys(POSTS), ...Object.keys(STORIES)]), ['group']);
  assert.equal(judge.post('old'), 'date');
  assert.equal(judge.post('open'), 'late');
  assert.equal(judge.post('selfie'), 'absent');
  assert.equal(judge.post('s_sign'), 'absent');
});

test('la pagina del bar ha 9 post e 3 storie; Giada segue 12 account', () => {
  assert.equal(Object.values(POSTS).filter(p => p.bar).length, 9);
  assert.equal(Object.values(STORIES).filter(x => x.by === 'bar').length, 3);
  assert.equal(new Set(FOLLOWING).size, 12);
  assert.equal(ACCOUNTS.giada[2], FOLLOWING.length);
});

test('Snapmatic: la foto giusta è tra i tag del bar, mai nella home; i post hanno un autore', () => {
  assert.notEqual(POSTS.group.by, 'bar');
  for (const id of [...FEED, ...REELS]) assert.ok(POSTS[id] && !POSTS[id].him, id);
  for (const p of [...Object.values(POSTS), ...Object.values(STORIES)]) assert.ok(ACCOUNTS[p.by] && !ACCOUNTS[p.by][3], `${p.by}: pubblica ma è privato`);
});

test('Snapmatic: ricerca e sorprese', () => {
  const A = texts.it.accounts, all = Object.keys(ACCOUNTS);
  assert.deepEqual(find('@Nottambulo', all, A), ['dax']);
  assert.deepEqual(find(' pinuccia ', all, A), ['aunt']);
  assert.deepEqual(find('zzz', all, A), []);
  assert.equal(find('', FOLLOWING, A).length, 12);
  for (const q of ['67', '6-7', 'six seven', 'Sei Sette']) assert.equal(egg(q), 'six', q);
  assert.equal(egg('hunter2'), 'hunter2');
  assert.equal(egg('Buongiornissimo!'), 'hello');
  assert.equal(egg('giada'), null);
});

test('account, email, username e conferma: una sola risposta giusta', () => {
  assert.deepEqual(right('account', FOLLOWING), ['dax']);
  assert.equal(judge.account('blond'), 'blond');
  assert.equal(judge.account('cat'), 'other');
  assert.deepEqual(right('email', [EMAIL, DANE]), [EMAIL]);
  assert.equal(BY_USER.length, 6);
  assert.equal(BY_USER.filter(s => s.mail === EMAIL).length, 4);
  assert.equal(right('handle', BY_EMAIL.map(s => s.user)).length, 1);
  assert.deepEqual(right('proof', Object.keys(POSTS)), ['bday']);
  assert.deepEqual(right('choice', CHOICES), ['police']);
});

test('nome: qualunque ordine, maiuscole, accenti e spazi', () => {
  for (const s of ['Dario Velmonti', 'velmonti  DARIO', ' dàrio, velmonti ', 'dario.velmonti14']) assert.equal(judge.name(s), true, s);
  assert.equal(judge.name(' '), 'empty');
  assert.equal(judge.name('Dario'), 'half');
  assert.equal(judge.name('Mads Holm'), 'wrong');
  assert.deepEqual(right('name', NAMES), ['Dario Velmonti']);
});

test('comandi del bot', () => {
  const type = s => command(s).type;
  assert.equal(type('/search user nottambulo_dax'), 'user');
  assert.equal(type('  /SEARCH  user  Nottambulo_Dax '), 'user');
  assert.equal(type('/search user @nottambulo_dax'), 'at');
  assert.equal(type(`/search user ${EMAIL}`), 'swap');
  assert.equal(type('/search user giada.fuoricampo'), 'none');
  assert.equal(type(`/search email ${EMAIL}`), 'email');
  assert.equal(type(`/search email ${DANE}`), 'dane');
  assert.equal(type('/search email nottambulo_dax'), 'swap');
  assert.equal(type('/search email a@b.example'), 'none');
  for (const s of ['', '/', 'ciao', '/search', '/search user', 'nottambulo_dax']) assert.equal(type(s), 'syntax', s);
  assert.equal(type('/help'), 'help');
});

// Da tenere in ogni attività: stesse chiavi, stesse lunghezze, nessun testo vuoto.
test('italiano e inglese hanno gli stessi testi', () => {
  const shape = x => {
    if (typeof x === 'string') { assert.ok(x.trim(), 'testo vuoto'); return 'testo'; }
    return Array.isArray(x) ? x.map(shape) : Object.fromEntries(Object.keys(x).sort().map(k => [k, shape(x[k])]));
  };
  assert.deepEqual(shape(texts.en), shape(texts.it));
});

test('ogni dato e ogni errore ha il suo testo', () => {
  const t = texts.it;
  const has = (obj, keys, what) => { for (const k of keys) assert.ok(obj[k], `${what}: manca ${k}`); };
  has(t.posts, [...Object.keys(POSTS), ...Object.keys(STORIES)], 'posts');
  has(t.accounts, Object.keys(ACCOUNTS), 'accounts');
  has(t.snap.news, ACTIVITY, 'snap.news');
  has(t.snap.eggs, ['six', 'hunter2', 'hello'], 'snap.eggs');
  has(t.traits, TRAITS.map(x => x.id), 'traits');
  has(t.sites, [...BY_USER, ...BY_EMAIL].map(s => s.site), 'sites');
  has(t.choices, CHOICES, 'choices');
  for (const task of TASKS) { assert.equal(t.tasks[task].hints.length, 3, task); has(t.tasks[task], ['title', 'task', 'after', 'clue'], task); }
  has(t.tasks.traits.why, ['few', ...TRAITS.filter(x => !x.ok).map(x => x.id)], 'traits.why');
  has(t.tasks.post.why, ['date', 'late', 'absent'], 'post.why');
  has(t.tasks.account.why, ['blond', 'star', 'other'], 'account.why');
  has(t.tasks.name.why, ['empty', 'half', 'wrong'], 'name.why');
  has(t.tasks.choice.why, ['post', 'write'], 'choice.why');
  has(t.bot.ada, ['syntax', 'at', 'swap', 'none', 'dane'], 'bot.ada');
});
