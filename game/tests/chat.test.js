// Chat con Ada: funzione api/chat.mjs (rete finta), conoscenza generata e aiuti già scritti.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { POST, parse, systemPrompt, LIMITS, MAX } from '../../api/chat.mjs';
import { build, OUT } from '../../tools/gen_chat_knowledge.mjs';
import { HINTS } from '../src/data/hints.js';

test('la conoscenza di Ada è aggiornata (se no: node tools/gen_chat_knowledge.mjs)', () => {
  assert.equal(readFileSync(new URL(`../../${OUT}`, import.meta.url), 'utf8'), build().js);
});

test('aiuti: cinque testi in italiano e inglese per ogni scheda', () => {
  for (const id of Object.keys(build().sheets)) for (const l of ['it', 'en']) {
    assert.equal(HINTS[id][l].length, 5, `${id} ${l}`);
    assert.ok(HINTS[id][l].every(x => x.trim()), `${id} ${l}`);
  }
});

const Q = { lang: 'it', activity: 'wh_crypto', village: 'whitehat', done: ['wh_password', 'x'], messages: [{ role: 'user', text: 'Aiuto' }] };

test('parse tiene solo ciò che riconosce', () => {
  assert.deepEqual(parse(Q), { ...Q, done: ['wh_password'] });
  for (const bad of [null, {}, { messages: [] }, { messages: [{ role: 'ada', text: 'x' }] }, { messages: [{ role: 'system', text: 'x' }] },
    { messages: [{ role: 'user', text: ' ' }] }, { messages: [{ role: 'user', text: 'x'.repeat(MAX.question + 1) }] }]) assert.equal(parse(bad), null);
  const p = parse({ ...Q, activity: '__proto__', village: 'x', lang: 'x', messages: Array(20).fill({ role: 'user', text: 'x' }) });
  assert.equal(p.activity, null); assert.equal(p.village, 'whitehat'); assert.equal(p.lang, 'it'); assert.equal(p.messages.length, MAX.history + 1);
});

test('il prompt ha solo la scheda della sfida aperta, o quelle del villaggio', () => {
  const one = systemPrompt(parse(Q)), all = systemPrompt(parse({ ...Q, activity: null }));
  assert.ok(one.includes('# Crittografia') && !one.includes('# Password sicure') && !one.includes('svcupdate'));
  assert.ok(all.includes('# Password sicure') && !all.includes('svcupdate'));
});

const realFetch = globalThis.fetch;
let counts, calls, redisOk, modelOk;
beforeEach(() => {
  counts = {}; calls = []; redisOk = modelOk = true;
  Object.assign(process.env, { UPSTASH_REDIS_REST_URL: 'https://redis.test', UPSTASH_REDIS_REST_TOKEN: 'segreto' });
  console.log = console.error = () => {};
  globalThis.fetch = async (url, o) => {
    if (String(url).startsWith('https://redis.test')) {
      if (!redisOk) return new Response('', { status: 500 });
      return Response.json(JSON.parse(o.body).map(([c, k]) => ({ result: c === 'INCR' ? (counts[k] = (counts[k] ?? 0) + 1) : 1 })));
    }
    calls.push(JSON.parse(o.body));
    return modelOk ? Response.json({ choices: [{ message: { content: ' Ciao! ' } }] }) : new Response('', { status: 402 });
  };
});
const log = console.log, err = console.error;
afterEach(() => {
  globalThis.fetch = realFetch; console.log = log; console.error = err;
  for (const k of ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'CHAT_ENABLED']) delete process.env[k];
});
const post = (headers = {}, body = JSON.stringify(Q)) => POST(new Request('https://gioco.test/api/chat', { method: 'POST', body,
  headers: { host: 'gioco.test', origin: 'https://gioco.test', 'content-type': 'application/json', 'x-vercel-oidc-token': 'tok', 'x-forwarded-for': '1.2.3.4', ...headers } }));

test('risposta del modello, cookie protetto, IP mai in chiaro', async () => {
  const r = await post();
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { text: 'Ciao!' });
  assert.match(r.headers.get('set-cookie'), /^cq_chat=[0-9a-f-]{36}; .*HttpOnly; Secure; SameSite=Strict/);
  assert.equal(calls[0].max_tokens, MAX.tokens);
  assert.ok(!Object.keys(counts).some(k => k.includes('1.2.3.4')));
});

test('limite per giocatore: il modello non si chiama e il totale di tutti non cresce', async () => {
  const cookie = 'cq_chat=00000000-0000-4000-8000-000000000000';
  for (let i = 0; i < LIMITS.userMin[0]; i++) await post({ cookie });
  const r = await post({ cookie });
  assert.equal(r.status, 429); assert.equal((await r.json()).error, 'limit');
  assert.equal(calls.length, LIMITS.userMin[0]);
  assert.equal(Object.entries(counts).find(([k]) => k.includes('allDay'))[1], LIMITS.userMin[0]);
});

test('chi cancella i cookie si ferma al limite per IP', async () => {
  let last;
  for (let i = 0; i <= LIMITS.ipDay[0]; i++) last = await post();
  assert.equal(last.status, 429); assert.equal(calls.length, LIMITS.ipDay[0]);
});

test('senza contatori, con Redis in errore o spento il modello non si chiama', async () => {
  redisOk = false;
  assert.equal((await post()).status, 502);
  redisOk = true; process.env.CHAT_ENABLED = '0';
  assert.equal((await post()).status, 503);
  delete process.env.CHAT_ENABLED; delete process.env.UPSTASH_REDIS_REST_URL;
  assert.equal((await post()).status, 503);
  assert.equal(calls.length, 0);
});

test('altra origine, corpo non valido, modello in errore', async () => {
  assert.equal((await post({ origin: 'https://altro.test' })).status, 403);
  assert.equal((await post({}, '{')).status, 400);
  assert.equal((await post({}, `"${'x'.repeat(MAX.body)}"`)).status, 400);
  assert.equal(calls.length, 0);
  modelOk = false;
  assert.deepEqual(await (await post()).json(), { error: 'off' });
});
