import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseFilter, shown, dissect, hexdump, frameBytes, followText, STEPS, isCorrect, nudge, markWhy, decrypted, FIX_FILTER } from './logic.js';
import { capture, SUSPECT, HOSTS } from './capture.js';
import texts from './texts.js';

const P = capture(texts.it.payload);
const view = (filter, extra = {}) => shown(P, { fn: parseFilter(filter).fn, keys: false, ...extra }).map(k => k.no);
const state = extra => ({ fn: null, sort: null, keys: false, marked: new Set(), followed: null, ...extra });

test('la cattura ha 45 pacchetti e il 33 è l\'invio verso l\'attaccante', () => {
  assert.equal(P.length, 45);
  const k = P[SUSPECT - 1];
  assert.equal(k.src, HOSTS.lena);
  assert.equal(k.dst, HOSTS.evil);
  assert.equal(k.len, 1414);
  assert.equal(k.dp, 8443);
});

test('filtri validi', () => {
  assert.deepEqual(view('dns'), P.filter(k => k.dns).map(k => k.no));
  assert.deepEqual(view('udp.port == 53'), view('dns'));
  assert.deepEqual(view('frame.len > 1400 && ip.src == 192.168.10.15'), [SUSPECT]);
  assert.deepEqual(view('frame.number eq 33'), [SUSPECT]);
  assert.deepEqual(view('dns.qry.name contains "ve1"'), [24, 25]);
  assert.deepEqual(view('!(arp or tcp or udp)'), []);
  assert.equal(parseFilter('').fn, null);
});

test('ip.addr vale per sorgente e destinazione', () => {
  const v = view('ip.addr == 203.0.113.66');
  assert.ok(v.includes(SUSPECT) && v.includes(34));
  assert.deepEqual(view('ip.src == 203.0.113.66 || ip.dst == 203.0.113.66'), v);
  assert.ok(!view('ip.src == 203.0.113.66').includes(SUSPECT));
});

test('precedenza: and prima di or', () => {
  assert.deepEqual(view('arp || dns && frame.len > 100'), view('arp || (dns && frame.len > 100)'));
  assert.notDeepEqual(view('arp || dns && frame.len > 100'), view('(arp || dns) && frame.len > 100'));
});

test('filtri non validi danno un errore con chiave di testo', () => {
  const err = t => parseFilter(t).error?.key;
  assert.equal(err('pippo'), 'unknown');
  assert.equal(parseFilter('pippo').error.arg, 'pippo');
  assert.equal(err('ip.addr =='), 'noValue');
  assert.equal(err('(dns'), 'noParen');
  assert.equal(err('dns &&'), 'incomplete');
  assert.equal(err('dns == 3'), 'protoCompare');
  assert.equal(err('dns dns'), 'unexpected');
  assert.equal(err('dns $'), 'badChar');
  for (const key of ['unknown', 'noValue', 'noParen', 'incomplete', 'protoCompare', 'unexpected', 'badChar']) assert.ok(texts.it.filterErr[key]);
});

test('ordinamento per lunghezza', () => {
  const v = shown(P, { fn: parseFilter(FIX_FILTER).fn, sort: { col: 'len', dir: -1 } });
  assert.equal(v[0].no, SUSPECT);
});

test('TLS si legge solo con le chiavi, e solo per il flusso del PC di Lena', () => {
  const k = P[SUSPECT - 1];
  assert.equal(decrypted(k, false), null);
  assert.match(decrypted(k, true), /^POST \/raccolta/);
  assert.equal(decrypted(P[9], true), null);                                 // posta di Marco: chiavi di un altro PC
  assert.ok(!dissect(k, false).some(n => n.key === 'http'));
  assert.ok(dissect(k, true).some(n => n.key === 'http' && n.dec));
  assert.ok(view('http', { keys: true }).includes(SUSPECT));
  assert.ok(!view('http').includes(SUSPECT));
  assert.deepEqual(followText(P, 'tls', 3, false), []);
  assert.match(followText(P, 'tls', 3, true).map(p => p.text).join(''), /cliente;email;iban/);
});

test('dettagli: il campo Address della risposta DNS si può usare come filtro', () => {
  const flat = ns => ns.flatMap(n => [n, ...flat(n.children ?? [])]);
  const addr = flat(dissect(P[24], false)).find(n => n.field === 'dns.a');
  assert.equal(addr.value, HOSTS.evil);
});

test('hexdump: 16 byte per riga, offset e ASCII', () => {
  const rows = hexdump(new TextEncoder().encode('ABCDEFGHIJKLMNOPQ')).trimEnd().split('\n');
  assert.equal(rows.length, 2);
  assert.match(rows[0], /^0000 {3}41 42 43 44 45 46 47 48 {2}49 4a 4b 4c 4d 4e 4f 50 {3}ABCDEFGHIJKLMNOP$/);
  assert.match(rows[1], /^0010 .* Q$/);
  assert.equal(frameBytes(P[0]).length, 42);
  assert.deepEqual(frameBytes(P[32]), frameBytes(P[32]));                     // sempre uguale
});

test('passo 1: solo il DNS', () => {
  assert.ok(STEPS[0].done(state({ fn: parseFilter('dns').fn }), P));
  assert.ok(STEPS[0].done(state({ fn: parseFilter('udp.port == 53').fn }), P));
  assert.ok(!STEPS[0].done(state(), P));
  assert.ok(isCorrect(0, 2) && !isCorrect(0, 0));
});

test('passo 2: tutto il traffico con l\'attaccante', () => {
  assert.ok(STEPS[1].done(state({ fn: parseFilter(FIX_FILTER).fn }), P));
  assert.ok(STEPS[1].done(state({ fn: parseFilter('ip.dst == 203.0.113.66').fn }), P));
  assert.ok(!STEPS[1].done(state({ fn: parseFilter('dns.a == 203.0.113.66').fn }), P));
  assert.ok(!STEPS[1].done(state({ fn: parseFilter('ip.src == 203.0.113.66').fn }), P));
  assert.ok(!STEPS[1].done(state(), P));
});

test('passo 2: la guida spiega il campo sbagliato e ricorda di applicare', () => {
  assert.equal(nudge('dns.a == 203.0.113.66', '').why, 'dnsA');
  assert.equal(nudge('dns.a == 203.0.113.66', '').fix, FIX_FILTER);
  assert.equal(nudge('ip.src==203.0.113.66', '').why, 'ipSrc');
  assert.equal(nudge('frame.len > 1 && ip.dst == 203.0.113.66', '').why, 'other');
  assert.equal(nudge('ip.addr == 203.0.113.66', 'dns').why, 'apply');
  assert.equal(nudge('ip.addr==203.0.113.66', 'ip.addr == 203.0.113.66'), null);
  assert.equal(nudge('dns', ''), null);
});

test('passo 3: basta che il 33 sia segnato, gli altri hanno una spiegazione', () => {
  assert.ok(STEPS[2].done(state({ marked: new Set([31, SUSPECT]) }), P));
  assert.ok(!STEPS[2].done(state({ marked: new Set([31]) }), P));
  assert.equal(markWhy(P[30]), 'beacon');
  assert.equal(markWhy(P[9]), 'mail');
  assert.equal(markWhy(P[22]), 'smb');
  assert.equal(markWhy(P[0]), 'other');
});

test('passi 4 e 5', () => {
  assert.ok(STEPS[3].qFirst && STEPS[3].done(state({ keys: true }), P) && !STEPS[3].done(state(), P));
  assert.ok(STEPS[4].done(state({ followed: 'tls:3' }), P) && !STEPS[4].done(state({ followed: 'tls:0' }), P));
});

test('ogni domanda ha una sola risposta giusta, le altre hanno una spiegazione', () => {
  for (const lang of ['it', 'en']) texts[lang].steps.forEach((s, i) => {
    if (!s.q) return assert.equal(STEPS[i].ok, undefined);
    s.q.opts.forEach((o, j) => assert.equal(!o.why, isCorrect(i, j), `${lang} passo ${i + 1} opzione ${j}`));
  });
});

test('il testo in chiaro segue la lingua', () => {
  const en = capture(texts.en.payload);
  assert.match(decrypted(en[SUSPECT - 1], true), /customer;email;iban/);
  assert.equal(en[SUSPECT - 1].len, 1414);
});

// Da tenere in ogni attività: stesse chiavi, stesse lunghezze, nessun testo vuoto.
test('italiano e inglese hanno gli stessi testi', () => {
  const shape = x => {
    if (typeof x === 'string') { assert.ok(x.trim(), 'testo vuoto'); return 'testo'; }
    return Array.isArray(x) ? x.map(shape) : Object.fromEntries(Object.keys(x).sort().map(k => [k, shape(x[k])]));
  };
  assert.deepEqual(shape(texts.en), shape(texts.it));
});
