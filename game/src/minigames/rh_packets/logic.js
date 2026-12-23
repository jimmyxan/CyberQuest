// Regole dell'attività rh_packets, senza DOM e senza testi: filtri, scomposizione dei pacchetti, byte, passi dell'indagine.
// Le etichette dei dettagli sono in inglese in entrambe le lingue, come in Wireshark (specifica §4.3).
import { HOSTS, SUSPECT, KEYS_STREAM, MAC } from './capture.js';

const enc = s => new TextEncoder().encode(s);

// Numeri pseudo-casuali da un seme fisso: dump dei byte e chiavi sono sempre uguali.
export function rng(seed) {
  let s = (Math.imul(seed, 2654435761) >>> 0) || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) >>> 24);
}
const hx = (r, n) => Array.from({ length: n }, () => r().toString(16).padStart(2, '0')).join('');

// Testo in chiaro di un pacchetto TLS, solo se le chiavi sono caricate e valgono per il suo flusso.
export const decrypted = (k, keys) => keys && k.stream === KEYS_STREAM && k.tls?.plain ? k.tls.plain : null;
const httpText = (k, keys) => k.http || decrypted(k, keys);

// ---------- byte ----------
export function frameBytes(k) {
  const r = rng(k.no), b = new Uint8Array(k.len).map(() => r());
  const mac = m => m === 'Broadcast' ? [255, 255, 255, 255, 255, 255] : m.split(':').map(x => parseInt(x, 16));
  const ip = a => a.split('.').map(Number);
  if (k.arp) { b.set(mac(k.dst), 0); b.set(mac(k.src), 6); b.set([8, 6], 12); return b; }
  b.set(mac(MAC(k.dst)), 0); b.set(mac(MAC(k.src)), 6); b.set([8, 0, 0x45, 0], 12);
  b.set(ip(k.src), 26); b.set(ip(k.dst), 30);
  const pay = k.http || k.smb?.data;
  if (pay) { const e = enc(pay).slice(0, k.len - 66); b.set(e, k.len - e.length); }
  return b;
}
export function hexdump(bytes) {
  let out = '';
  for (let o = 0; o < bytes.length; o += 16) {
    const row = [...bytes.slice(o, o + 16)], h = row.map(x => x.toString(16).padStart(2, '0'));
    out += o.toString(16).padStart(4, '0') + '   ' + (h.slice(0, 8).join(' ') + '  ' + h.slice(8).join(' ')).padEnd(49)
      + '  ' + row.map(x => x >= 32 && x < 127 ? String.fromCharCode(x) : '.').join('') + '\n';
  }
  return out;
}
export const textBytes = enc;

// ---------- filtri di visualizzazione (sottoinsieme di Wireshark, specifica §6) ----------
const FIELDS = {
  'frame.number': k => [k.no], 'frame.len': k => [k.len],
  'ip.src': k => k.l4 ? [k.src] : [], 'ip.dst': k => k.l4 ? [k.dst] : [], 'ip.addr': k => k.l4 ? [k.src, k.dst] : [],
  'tcp.srcport': k => k.l4 === 'tcp' ? [k.sp] : [], 'tcp.dstport': k => k.l4 === 'tcp' ? [k.dp] : [],
  'tcp.port': k => k.l4 === 'tcp' ? [k.sp, k.dp] : [], 'tcp.stream': k => k.l4 === 'tcp' ? [k.stream] : [],
  'udp.srcport': k => k.l4 === 'udp' ? [k.sp] : [], 'udp.dstport': k => k.l4 === 'udp' ? [k.dp] : [],
  'udp.port': k => k.l4 === 'udp' ? [k.sp, k.dp] : [],
  'dns.qry.name': k => k.dns ? [k.dns.q] : [], 'dns.a': k => k.dns?.a ? [k.dns.a] : [],
  'http.request.method': (k, keys) => { const m = httpText(k, keys)?.match(/^(GET|POST) /); return m ? [m[1]] : []; },
  'tls.handshake.extensions_server_name': k => k.tls?.sni ? [k.tls.sni] : [],
  'smb2.filename': k => k.smb ? [k.smb.file] : [],
};
const PROTOS = { eth: () => true, arp: k => !!k.arp, ip: k => !!k.l4, tcp: k => k.l4 === 'tcp', udp: k => k.l4 === 'udp',
  dns: k => !!k.dns, http: (k, keys) => !!httpText(k, keys), tls: k => !!k.tls, smb2: k => !!k.smb };
const OPS = { '==': '==', eq: '==', '!=': '!=', ne: '!=', '>': '>', gt: '>', '<': '<', lt: '<', '>=': '>=', ge: '>=', '<=': '<=', le: '<=', contains: 'contains' };
const cmp = (a, op, b) => {
  const na = Number(a), nb = Number(b), num = String(a).trim() !== '' && !isNaN(na) && !isNaN(nb);
  const x = num ? na : String(a), y = num ? nb : String(b);
  return op === '==' ? x === y : op === '!=' ? x !== y : op === '>' ? x > y : op === '<' ? x < y
       : op === '>=' ? x >= y : op === '<=' ? x <= y : String(a).includes(String(b));
};

// parseFilter(text) → { fn } (fn = null se il testo è vuoto) oppure { error: { key, arg } }.
// fn(pacchetto, chiaviCaricate) → true se il pacchetto passa il filtro.
export function parseFilter(text) {
  text = text.trim();
  if (!text) return { fn: null };
  const fail = (key, arg = '') => { throw { key, arg }; };
  try {
    const toks = [], re = /\s*("[^"]*"|&&|\|\||==|!=|>=|<=|[()<>!]|[A-Za-z0-9_.:\-\/]+)\s*/y;
    while (re.lastIndex < text.length) { const m = re.exec(text); if (!m) fail('badChar'); toks.push(m[1]); }
    let i = 0;
    const peek = () => toks[i], next = () => toks[i++];
    const or = () => { let a = and(); while (peek() === '||' || peek() === 'or') { next(); const l = a, r = and(); a = (k, s) => l(k, s) || r(k, s); } return a; };
    const and = () => { let a = not(); while (peek() === '&&' || peek() === 'and') { next(); const l = a, r = not(); a = (k, s) => l(k, s) && r(k, s); } return a; };
    const not = () => { if (peek() === '!' || peek() === 'not') { next(); const a = not(); return (k, s) => !a(k, s); } return prim(); };
    const prim = () => {
      const t = next();
      if (t === undefined) fail('incomplete');
      if (t === '(') { const a = or(); if (next() !== ')') fail('noParen'); return a; }
      if (!FIELDS[t] && !PROTOS[t]) fail('unknown', t);
      if (!OPS[peek()]) return PROTOS[t] ?? ((k, s) => FIELDS[t](k, s).length > 0);
      const op = OPS[next()], v = next();
      if (v === undefined || OPS[v] || ['(', ')', '&&', '||', 'and', 'or'].includes(v)) fail('noValue', op);
      if (!FIELDS[t]) fail('protoCompare', t);
      const val = v.replace(/^"|"$/g, '');
      return (k, s) => FIELDS[t](k, s).some(x => cmp(x, op, val));
    };
    const fn = or();
    if (i < toks.length) fail('unexpected', toks[i]);
    return { fn };
  } catch (error) {
    if (error?.key) return { error };
    throw error;
  }
}

// Pacchetti visualizzati: filtro attivo (s.fn), poi ordinamento (s.sort = { col, dir }).
export function shown(packets, s) {
  const v = packets.filter(k => !s.fn || s.fn(k, s.keys));
  if (s.sort) {
    const { col, dir } = s.sort, num = ['no', 't', 'len'].includes(col);
    v.sort((a, b) => (num ? a[col] - b[col] : String(a[col]).localeCompare(String(b[col]), 'en', { numeric: true })) * dir || a.no - b.no);
  }
  return v;
}

// ---------- scomposizione del pacchetto (riquadro Dettagli) ----------
// Nodo: { key?, label, field?, value?, explain?, dec?, children? }. field + value servono ad "Applica come filtro";
// explain (o field) è la chiave della spiegazione "Cos'è questo campo?" in texts.js.
function httpNodes(text, dec) {
  const [head, body = ''] = text.split('\r\n\r\n');
  const lines = head.split('\r\n');
  const ch = lines.map((l, i) => ({ label: l + '\\r\\n', ...(i === 0 && /^(GET|POST) /.test(l) ? { field: 'http.request.method', value: l.split(' ')[0] } : {}) }));
  ch.push({ label: '\\r\\n' });
  const out = [{ key: 'http', label: 'Hypertext Transfer Protocol', dec, children: ch }];
  if (body) {
    const type = (head.match(/Content-Type: (\S+)/) || [])[1] || 'text/plain', bl = body.split('\r\n').filter(Boolean);
    out.push({ key: 'text', label: `Line-based text data: ${type} (${bl.length} lines)`, dec, children: bl.map(l => ({ label: l })) });
  }
  return out;
}
export function dissect(k, keys) {
  const bits = k.len * 8;
  const stack = ['eth', 'ethertype', k.arp ? 'arp' : 'ip', k.l4, k.dns && 'dns', k.http && 'http', k.tls && 'tls', k.smb && 'smb2'].filter(Boolean);
  const n = [{ key: 'frame', label: `Frame ${k.no}: ${k.len} bytes on wire (${bits} bits), ${k.len} bytes captured (${bits} bits)`, children: [
    { label: `[Time since reference or first frame: ${k.t.toFixed(6)} seconds]` },
    { label: `Frame Number: ${k.no}`, field: 'frame.number', value: k.no },
    { label: `Frame Length: ${k.len} bytes (${bits} bits)`, field: 'frame.len', value: k.len },
    { label: `[Protocols in frame: ${stack.join(':')}]` }] }];
  const es = k.arp ? k.src : MAC(k.src), ed = k.arp ? k.dst : MAC(k.dst);
  n.push({ key: 'eth', label: `Ethernet II, Src: ${es}, Dst: ${ed}`, children: [
    { label: `Destination: ${ed}` }, { label: `Source: ${es}` }, { label: `Type: ${k.arp ? 'ARP (0x0806)' : 'IPv4 (0x0800)'}` }] });
  if (k.arp) {
    n.push({ key: 'arp', label: `Address Resolution Protocol (${k.arp.op})`, explain: 'arp', children: [
      { label: `Opcode: ${k.arp.op} (${k.arp.op === 'request' ? 1 : 2})` }, { label: `Sender MAC address: ${k.arp.smac}` },
      { label: `Sender IP address: ${k.arp.sip}` }, { label: `Target IP address: ${k.arp.tip}` }] });
    return n;
  }
  const ext = !k.src.startsWith('192.168.');
  n.push({ key: 'ip', label: `Internet Protocol Version 4, Src: ${k.src}, Dst: ${k.dst}`, children: [
    { label: '0100 .... = Version: 4' }, { label: '.... 0101 = Header Length: 20 bytes (5)' },
    { label: `Total Length: ${k.len - 14}` }, { label: `Time to Live: ${ext ? 52 : 64}` },
    { label: `Protocol: ${k.l4 === 'tcp' ? 'TCP (6)' : 'UDP (17)'}` },
    { label: `Source Address: ${k.src}`, field: 'ip.src', value: k.src },
    { label: `Destination Address: ${k.dst}`, field: 'ip.dst', value: k.dst }] });
  if (k.l4 === 'udp') {
    n.push({ key: 'udp', label: `User Datagram Protocol, Src Port: ${k.sp}, Dst Port: ${k.dp}`, children: [
      { label: `Source Port: ${k.sp}`, field: 'udp.srcport', value: k.sp }, { label: `Destination Port: ${k.dp}`, field: 'udp.dstport', value: k.dp },
      { label: `Length: ${k.len - 34}` }] });
  } else {
    const seg = Math.max(0, k.len - 66);
    n.push({ key: 'tcp', label: `Transmission Control Protocol, Src Port: ${k.sp}, Dst Port: ${k.dp}, Len: ${seg}`, children: [
      { label: `Source Port: ${k.sp}`, field: 'tcp.srcport', value: k.sp }, { label: `Destination Port: ${k.dp}`, field: 'tcp.dstport', value: k.dp },
      { label: `[Stream index: ${k.stream}]`, field: 'tcp.stream', value: k.stream }, { label: `[TCP Segment Len: ${seg}]` },
      { label: `Flags: ${k.flags || 'PSH, ACK'}` }] });
  }
  if (k.dns) {
    const d = k.dns, rr = `${d.q}: type A, class IN`;
    const node = { key: 'dns', label: `Domain Name System (${d.a ? 'response' : 'query'})`, children: [
      { label: `Transaction ID: ${d.id}` }, { label: `Flags: ${d.a ? '0x8180 Standard query response, No error' : '0x0100 Standard query'}` },
      { label: 'Questions: 1' }, { label: `Answer RRs: ${d.a ? 1 : 0}` },
      { key: 'dns.q', label: 'Queries', children: [{ key: 'dns.qq', label: rr, children: [
        { label: `Name: ${d.q}`, field: 'dns.qry.name', value: d.q }, { label: 'Type: A (1) (Host Address)' }, { label: 'Class: IN (0x0001)' }] }] }] };
    if (d.a) node.children.push({ key: 'dns.an', label: 'Answers', children: [{ key: 'dns.aa', label: `${rr}, addr ${d.a}`, children: [
      { label: `Name: ${d.q}` }, { label: 'Type: A (1) (Host Address)' }, { label: 'Time to live: 300 (5 minutes)' },
      { label: `Address: ${d.a}`, field: 'dns.a', value: d.a }] }] });
    n.push(node);
  }
  if (k.http) n.push(...httpNodes(k.http));
  if (k.smb) {
    n.push({ key: 'smb', label: 'SMB2 (Server Message Block Protocol version 2)', children: [
      { label: 'SMB2 Header' }, { key: 'smb.c', label: `${k.smb.cmd} (${k.smb.cmd.startsWith('Read') ? '0x08' : '0x05'})`, children: [
        { label: `Filename: ${k.smb.file}`, field: 'smb2.filename', value: k.smb.file },
        ...(k.smb.data ? [{ label: `Data: ${[...enc(k.smb.data).slice(0, 16)].map(x => x.toString(16).padStart(2, '0')).join('')}…` }] : [])] }] });
  }
  if (k.tls) {
    const t = k.tls, dec = decrypted(k, keys);
    let rec;
    if (t.kind === 'hello') rec = { key: 'tls.r', label: 'TLSv1.3 Record Layer: Handshake Protocol: Client Hello', children: [
      { label: 'Content Type: Handshake (22)' }, { label: 'Handshake Type: Client Hello (1)' },
      { key: 'tls.sni', label: `Extension: server_name (len=${t.sni.length + 5}) name=${t.sni}`, children: [
        { label: `Server Name: ${t.sni}`, field: 'tls.handshake.extensions_server_name', value: t.sni }] }] };
    else if (t.kind === 'server') rec = { key: 'tls.r', label: 'TLSv1.3 Record Layer: Handshake Protocol: Server Hello', children: [
      { label: 'Content Type: Handshake (22)' }, { label: 'Handshake Type: Server Hello (2)' }] };
    else rec = { key: 'tls.r', label: `TLSv1.3 Record Layer: Application Data Protocol: ${dec ? 'Hypertext Transfer Protocol' : 'Application Data'}`, children: [
      { label: 'Opaque Type: Application Data (23)' }, { label: 'Version: TLS 1.2 (0x0303)' }, { label: `Length: ${k.len - 71}` },
      { label: `Encrypted Application Data […]: ${hx(rng(k.no * 7), 24)}…`, explain: 'tls.app_data' },
      ...(dec ? [{ label: '[Application Data Protocol: Hypertext Transfer Protocol]' }] : [])] };
    n.push({ key: 'tls', label: 'Transport Layer Security', children: [rec] });
    if (dec) n.push(...httpNodes(dec, true));
  }
  return n;
}

// ---------- Segui flusso ----------
// → [{ no, cli, text }]: cli = true se il pacchetto parte da un PC dell'ufficio.
// TLS: solo i dati applicativi decifrati (vuoto senza chiavi). TCP: il contenuto in chiaro, oppure i byte come testo.
export function followText(packets, kind, stream, keys) {
  const out = [];
  for (const k of packets.filter(k => k.stream === stream && (kind === 'tcp' ? k.len > 66 : k.tls?.kind === 'app'))) {
    let text = kind === 'tls' ? decrypted(k, keys) : k.http || k.smb?.data || null;
    if (kind === 'tcp' && !text) text = [...frameBytes(k).slice(66, 66 + Math.min(90, k.len - 66))].map(x => x >= 32 && x < 127 ? String.fromCharCode(x) : '.').join('') + '…';
    if (text) out.push({ no: k.no, cli: k.src.startsWith('192.168.'), text });
  }
  return out;
}

// Contenuto finto del key log (righe come quelle vere, valori casuali da seme fisso).
export function keylog(comment) {
  const r = rng(99), client = hx(r, 32);
  return `# ${comment}\n` + ['CLIENT_HANDSHAKE_TRAFFIC_SECRET', 'SERVER_HANDSHAKE_TRAFFIC_SECRET', 'CLIENT_TRAFFIC_SECRET_0', 'SERVER_TRAFFIC_SECRET_0']
    .map(l => `${l} ${client} ${hx(r, 32)}`).join('\n');
}
export const KEYFILE = 0;       // indice del file giusto nell'elenco texts.files.list

// ---------- passi dell'indagine (specifica §5.3) ----------
// s = stato: { fn, sort, keys, marked (Set), followed }. ok = indice della risposta giusta.
// qFirst = la domanda viene prima del compito.
const sameSet = (a, b) => a.length === b.length && a.every(k => b.includes(k));
const evilTraffic = k => k.l4 && (k.src === HOSTS.evil || k.dst === HOSTS.evil);
export const STEPS = [
  { ok: 2, done: (s, P) => sameSet(shown(P, s), P.filter(k => k.dns)) },
  { ok: 0, done: (s, P) => { const v = shown(P, s); return v.length > 0 && v.every(evilTraffic) && v.some(k => k.no === SUSPECT); } },
  { done: s => s.marked.has(SUSPECT) },
  { ok: 0, qFirst: true, done: s => s.keys },
  { ok: 0, done: s => s.followed === 'tls:' + KEYS_STREAM },
];
export const isCorrect = (step, i) => STEPS[step].ok === i;

// Passo 2: filtro scritto con l'indirizzo giusto ma il campo sbagliato, o giusto ma non applicato.
// → null | { why: 'apply' } | { why: 'dnsA' | 'ipSrc' | 'other', fix }
export const FIX_FILTER = `ip.addr == ${HOSTS.evil}`;
export function nudge(input, applied) {
  const norm = x => x.trim().replace(/\s*==\s*/g, ' == ').replace(/\s+/g, ' '), t = norm(input);
  if (!t.includes(HOSTS.evil)) return null;
  const good = /^ip\.addr (==|eq) 203\.0\.113\.66$/.test(t);
  if (good) return t !== norm(applied) ? { why: 'apply' } : null;
  return { why: /^dns\.a\b/.test(t) ? 'dnsA' : /^ip\.src\b/.test(t) ? 'ipSrc' : 'other', fix: FIX_FILTER, text: t };
}

// Passo 3: perché un pacchetto segnato non è quello giusto → chiave in texts.markWhy.
export function markWhy(k) {
  if (k.stream === KEYS_STREAM && k.tls?.kind === 'app') return 'beacon';
  if (k.stream === 0 && k.len > 1000) return 'mail';
  if (k.smb) return 'smb';
  return 'other';
}
