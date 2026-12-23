// Regole dell'attività bh_ssh, senza DOM e senza testi.
// È la "macchina a stati" della specifica (spec §5): ogni comando del giocatore passa da run(),
// che restituisce le righe da mostrare e gli effetti (avanzamento, richiesta di password, vittoria).
//
// Una riga è { raw: 'testo tecnico' } oppure { msg: 'chiave di texts.js', vars: {...} }, più tone:
// 'out' (output normale), 'ok' (successo), 'err' (errore), 'info' (spiegazione).
import * as D from './data.js';

export const STEPS = ['scan', 'ports', 'user', 'manual', 'wordlist', 'hydra', 'login', 'read'];
const S = Object.fromEntries(STEPS.map((id, i) => [id, i]));

export const HINT2_AFTER = 2;        // comandi falliti sullo stesso obiettivo prima del suggerimento completo
export const MAX_PW_TRIES = 3;       // password sbagliate prima che il server chiuda la connessione
export const MAX_WORD = 32;          // lunghezza massima di una parola aggiunta alla lista
export const SCORE = { start: 100, hint: 10, fail: 2, min: 40 };

// Forma con i vuoti di ogni comando (spec §7 livello 1, §8 argomento mancante).
export const FORMS = {
  nmap: 'nmap -sn ____   |   nmap ____',
  ssh: 'ssh ____@____',
  hydra: 'hydra -l ____ -P ____ ssh://____',
  cat: 'cat ____',
  wc: 'wc -l ____',
  echo: 'echo ____ >> ____',
};
const STEP_FORM = {
  scan: 'nmap -sn ____', ports: 'nmap ____', user: 'ssh ____', manual: 'ssh ____@____',
  wordlist: 'echo ____ >> wordlist.txt', hydra: FORMS.hydra, login: 'ssh ____@____', read: 'cat ____',
};
const STEP_FULL = {
  scan: `nmap -sn ${D.NETWORK}`,
  ports: `nmap ${D.TARGET}`,
  user: `ssh ${D.TARGET}`,
  manual: `ssh ${D.USER}@${D.TARGET}`,
  wordlist: `echo ${D.SECRET} >> ${D.WORDLIST_FILE}`,
  hydra: `hydra -l ${D.USER} -P ${D.WORDLIST_FILE} ssh://${D.TARGET}`,
  login: `ssh ${D.USER}@${D.TARGET}`,
  read: `cat ${D.REMOTE_FILE}`,
};

// Comandi mostrati da help a ogni passo (spec §6): chiavi di texts.help.
const HELP = {
  scan: ['nmapSn'],
  ports: ['nmapSn', 'nmapIp', 'nmapSv'],
  user: ['nmapIp', 'sshIp'],
  manual: ['sshIp', 'sshUser'],
  wordlist: ['ls', 'cat', 'wc', 'echo', 'hydra'],
  hydra: ['cat', 'echo', 'hydra'],
  login: ['sshUser'],
  inside: ['whoami', 'ls', 'cat', 'exit'],
};

export function newGame() {
  return {
    step: 0,
    fails: STEPS.map(() => 0),   // comandi falliti per obiettivo
    failTotal: 0,
    hints2: 0,                   // suggerimenti completi usati
    hint: 0,                     // livello di suggerimento mostrato per l'obiettivo corrente
    words: [...D.WORDLIST],      // la wordlist del giocatore (solo in memoria)
    pw: null,                    // { tries } mentre il server chiede la password
    inside: false,               // collegato al server
    won: false,
    // Cose scoperte, per il taccuino del bersaglio e i pulsanti delle scoperte.
    found: { hosts: false, server: false, user: false, clues: false, password: false },
  };
}

export const stepId = g => STEPS[g.step];
export const isPasswordPrompt = g => g.pw !== null;
export const score = g => Math.max(SCORE.min, SCORE.start - SCORE.hint * g.hints2 - SCORE.fail * g.failTotal);
export const helpFor = g => [...(g.inside ? HELP.inside : HELP[stepId(g)]), 'help', 'clear'];
export const prompt = g => (g.inside ? `${D.USER}@${D.REMOTE_HOST}:~$` : 'trainee@cyberquest:~$');
export const canFullHint = g => g.fails[g.step] >= HINT2_AFTER;

// Pulsante Suggerimento (spec §7): primo livello la forma, secondo il comando completo,
// disponibile solo dopo HINT2_AFTER comandi falliti sullo stesso obiettivo.
export function requestHint(g) {
  if (g.hint === 0) g.hint = 1;
  else if (g.hint === 1 && canFullHint(g)) { g.hint = 2; g.hints2++; }
  return hintInfo(g);
}

// Suggerimento attuale, senza cambiare livello (per ridisegnarlo dopo un comando).
export function hintInfo(g) {
  const id = stepId(g);
  return { level: Math.max(g.hint, 1), step: id, form: STEP_FORM[id], full: g.hint === 2 ? STEP_FULL[id] : null, canFull: canFullHint(g) };
}

// ---------- esecuzione di un comando ----------
const raw = (text, tone = 'out') => ({ raw: text, tone });
const msg = (key, vars = {}, tone = 'info') => ({ msg: key, vars, tone });

export function run(g, input) {
  const out = { lines: [], prompt: null, animate: false, clear: false, progress: false, win: false };
  if (g.won) return out;
  if (g.pw) { password(g, input, out); return out; }
  const words = tokenize(input);
  if (!words.length) return out;
  const [cmd, ...args] = words;
  const name = cmd.toLowerCase();
  if (name === 'help') { out.lines.push(msg('helpTitle'), ...helpFor(g).map(k => msg(`help.${k}`, {}, 'out'))); return out; }
  if (name === 'clear') { out.clear = true; return out; }
  if (g.inside) remote(g, name, args, out);
  else {
    const fn = LOCAL[name];
    if (fn) fn(g, args, out);
    else fail(g, out, msg('notFound', { cmd }, 'err'));
  }
  return out;
}

// Spezza la riga in parole e toglie le virgolette: echo "pixel1998" >> wordlist.txt
export function tokenize(input) {
  return String(input).trim().split(/\s+/).filter(Boolean).map(w => w.replace(/^["']|["']$/g, ''));
}

function fail(g, out, ...lines) {
  g.fails[g.step]++;
  g.failTotal++;
  out.lines.push(...lines);
}

function advance(g, out, to) {
  if (to <= g.step) return;
  g.step = to;
  g.hint = 0;
  out.progress = true;
  out.lines.push(msg('objectiveDone', {}, 'ok'));
}

// Comando valido ma di un passo futuro: un indizio, non la soluzione (spec §8).
function early(g, needed, out) {
  if (g.step >= needed) return false;
  fail(g, out, msg(`early.${STEPS[g.step]}`, {}, 'err'));
  return true;
}

const host = ip => D.HOSTS.find(h => h.ip === ip);

const LOCAL = {
  nmap(g, args, out) {
    const flags = args.filter(a => a.startsWith('-'));
    const targets = args.filter(a => !a.startsWith('-'));
    if (targets.length !== 1 || flags.some(f => !['-sn', '-sV'].includes(f))) return fail(g, out, msg('form', { form: FORMS.nmap }, 'err'));
    const [target] = targets;
    out.lines.push(raw('Starting Nmap (simulated)'));
    if (flags.includes('-sn')) {
      if (target !== D.NETWORK) return fail(g, out, raw(`Nmap done: 0 hosts up`), msg('wrongNetwork', { network: D.NETWORK }, 'err'));
      for (const h of D.HOSTS) out.lines.push(raw(`Nmap scan report for ${h.name} (${h.ip})`), raw('Host is up.'));
      out.lines.push(raw(`Nmap done: 256 IP addresses (${D.HOSTS.length} hosts up)`));
      g.found.hosts = true;
      if (g.step === S.scan) advance(g, out, S.ports);
      return;
    }
    if (early(g, S.ports, out)) return;
    const h = host(target);
    if (!h) return fail(g, out, raw('Note: Host seems down.'), msg('unknownHost', {}, 'err'));
    const sv = flags.includes('-sV');
    out.lines.push(raw(`Nmap scan report for ${h.name} (${h.ip})`), raw(sv ? 'PORT     STATE SERVICE  VERSION' : 'PORT     STATE SERVICE'));
    for (const [port, state, service, version] of h.ports) {
      out.lines.push(raw(`${port.padEnd(9)}${state.padEnd(6)}${sv ? service.padEnd(9) + version : service}`));
    }
    if (h.ip !== D.TARGET) {
      if (g.step === S.ports) fail(g, out, msg('notTarget', {}, 'err'));
      return;
    }
    g.found.server = true;
    if (g.step === S.ports) advance(g, out, S.user);
  },

  ssh(g, args, out) {
    let user = null;
    let target = null;
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '-l') user = args[++i] ?? '';
      else if (!args[i].startsWith('-')) target = args[i];
    }
    if (target?.includes('@')) [user, target] = target.split('@');
    if (!target || user === '') return fail(g, out, msg('form', { form: FORMS.ssh }, 'err'));
    if (target !== D.TARGET) {
      return fail(g, out, raw(host(target)
        ? `ssh: connect to host ${target} port 22: Connection refused`
        : `ssh: connect to host ${target} port 22: No route to host`, 'err'), msg('notTarget', {}, 'err'));
    }
    if (early(g, user ? S.manual : S.user, out)) return;
    out.lines.push(...D.BANNER.map(l => raw(l)));
    if (!user) {
      out.lines.push(raw(`trainee@${D.TARGET}: Permission denied (publickey,password).`, 'err'), msg('needUser', { ip: D.TARGET }));
      g.found.user = true;
      if (g.step === S.user) advance(g, out, S.manual);
      return;
    }
    if (user !== D.USER) return fail(g, out, raw(`${user}@${D.TARGET}: Permission denied (publickey,password).`, 'err'), msg('wrongUser', {}, 'err'));
    g.pw = { tries: 0 };
    out.prompt = 'password';
    out.lines.push(raw(`${D.USER}@${D.TARGET}'s password:`));
  },

  ls(g, args, out) { out.lines.push(raw(D.LOCAL_FILES.join('    '))); },

  cat(g, args, out) {
    if (args.length !== 1) return fail(g, out, msg('form', { form: FORMS.cat }, 'err'));
    if (args[0] === D.WORDLIST_FILE) out.lines.push(...g.words.map(w => raw(w)));
    else if (args[0] === D.CLUES_FILE) { out.lines.push(msg('cluesFile', {}, 'out')); g.found.clues = true; }
    else fail(g, out, raw(`cat: ${args[0]}: No such file or directory`, 'err'));
  },

  wc(g, args, out) {
    if (args.length !== 2 || args[0] !== '-l') return fail(g, out, msg('form', { form: FORMS.wc }, 'err'));
    if (args[1] !== D.WORDLIST_FILE && args[1] !== D.CLUES_FILE) return fail(g, out, raw(`wc: ${args[1]}: No such file or directory`, 'err'));
    out.lines.push(raw(`${args[1] === D.WORDLIST_FILE ? g.words.length : D.CLUES_LINES} ${args[1]}`));
  },

  echo(g, args, out) {
    const redirect = args.findIndex(a => a === '>>' || a === '>');
    if (redirect === -1) {
      out.lines.push(raw(args.join(' ')));
      if (g.step >= S.wordlist) out.lines.push(msg('echoAppend'));
      return;
    }
    const word = args.slice(0, redirect).join(' ');
    const file = args[redirect + 1];
    if (!word || !file || args.length !== redirect + 2) return fail(g, out, msg('form', { form: FORMS.echo }, 'err'));
    if (early(g, S.wordlist, out)) return;
    if (args[redirect] === '>') return fail(g, out, msg('overwrite', {}, 'err'));
    if (file !== D.WORDLIST_FILE) return fail(g, out, msg('wrongFile', { file: D.WORDLIST_FILE }, 'err'));
    if (/\s/.test(word) || word.length > MAX_WORD) return fail(g, out, msg('badWord', { max: MAX_WORD }, 'err'));
    if (g.words.includes(word)) { out.lines.push(msg('already', { word })); return; }
    g.words.push(word);
    out.lines.push(msg('added', { word }, 'ok'));
    if (g.step === S.wordlist && D.CLUE_WORDS.some(c => word.toLowerCase().includes(c))) advance(g, out, S.hydra);
  },

  hydra(g, args, out) {
    const opt = {};
    const rest = [];
    for (let i = 0; i < args.length; i++) {
      if (['-l', '-P'].includes(args[i])) opt[args[i]] = args[++i];
      else if (args[i] === '-V' || args[i] === '-f') continue;
      else rest.push(args[i]);
    }
    let target = null;
    if (rest.length === 1 && rest[0].startsWith('ssh://')) target = rest[0].slice(6);
    else if (rest.length === 2 && rest[1] === 'ssh') target = rest[0];
    if (!opt['-l'] || !opt['-P'] || !target) return fail(g, out, msg('form', { form: FORMS.hydra }, 'err'));
    if (early(g, S.wordlist, out)) return;
    if (opt['-P'] !== D.WORDLIST_FILE) return fail(g, out, raw(`[ERROR] File for passwords not found: ${opt['-P']}`, 'err'));
    if (target !== D.TARGET) return fail(g, out, raw(`[ERROR] could not connect to ssh://${target}:22`, 'err'), msg('notTarget', {}, 'err'));
    const user = opt['-l'];
    const n = g.words.length;
    out.animate = true;
    out.lines.push(raw('Hydra (simulated) - authorized training only'),
      raw(`[DATA] ${n} login tries (l:1/p:${n}), ssh://${D.TARGET}:22`));
    let found = false;
    for (const [i, w] of g.words.entries()) {
      out.lines.push(raw(`[ATTEMPT] target ${D.TARGET} - login "${user}" - pass "${w}" - ${i + 1} of ${n}`));
      if (user === D.USER && w === D.SECRET) { found = true; break; }
    }
    if (!found) {
      return fail(g, out, raw('1 of 1 target completed, 0 valid password found', 'err'),
        msg(user !== D.USER ? 'hydraUser' : g.step <= S.wordlist ? 'hydraCommon' : 'hydraVariants', {}, 'err'));
    }
    out.lines.push(raw(`[22][ssh] host: ${D.TARGET}   login: ${D.USER}   password: ${D.SECRET}`, 'ok'),
      raw('1 of 1 target successfully completed, 1 valid password found', 'ok'),
      msg('hydraFound', { password: D.SECRET }, 'ok'));
    g.found.password = true;
    if (g.step <= S.hydra) advance(g, out, S.login);
  },

  whoami(g, args, out) { out.lines.push(raw('trainee')); },

  exit(g, args, out) { out.lines.push(msg('exitLocal')); },
};

// Password digitata: si confronta e si dimentica (RNF-6.2). Non finisce mai nelle righe mostrate.
function password(g, input, out) {
  if (input === D.SECRET) {
    g.pw = null;
    g.inside = true;
    g.found.password = true;
    out.lines.push(raw(`Welcome to ${D.REMOTE_HOST} (simulated)`), raw('Last login: today from 10.0.0.42'), msg('loggedIn', {}, 'ok'));
    advance(g, out, S.read);
    return;
  }
  g.pw.tries++;
  if (g.pw.tries < MAX_PW_TRIES) {
    out.prompt = 'password';
    out.lines.push(raw('Permission denied, please try again.', 'err'), raw(`${D.USER}@${D.TARGET}'s password:`));
    return;
  }
  g.pw = null;
  out.lines.push(raw(`${D.USER}@${D.TARGET}: Permission denied (publickey,password).`, 'err'));
  if (g.step === S.manual) {
    out.lines.push(msg('manualFailed'));
    advance(g, out, S.wordlist);
  } else {
    fail(g, out, msg('wrongPassword', {}, 'err'));
  }
}

function remote(g, name, args, out) {
  if (name === 'whoami') out.lines.push(raw(D.USER));
  else if (name === 'pwd') out.lines.push(raw(`/home/${D.USER}`));
  else if (name === 'hostname') out.lines.push(raw(D.REMOTE_HOST));
  else if (name === 'ls') out.lines.push(raw(D.REMOTE_FILES.join('    ')));
  else if (name === 'cat') {
    if (args.length !== 1) return fail(g, out, msg('form', { form: FORMS.cat }, 'err'));
    if (args[0] === D.REMOTE_FILE) {
      out.lines.push(msg('secretFile', {}, 'ok'));
      g.won = true;
      out.win = true;
    } else if (D.REMOTE_FILES.includes(args[0])) out.lines.push(msg('binaryFile', {}, 'out'));
    else fail(g, out, raw(`cat: ${args[0]}: No such file or directory`, 'err'));
  } else if (name === 'exit' || name === 'logout') {
    g.inside = false;
    out.lines.push(raw('logout'), raw(`Connection to ${D.TARGET} closed.`));
    if (g.step === S.read) { g.step = S.login; g.hint = 0; out.progress = true; }
  } else fail(g, out, msg('notFoundRemote', { cmd: name }, 'err'));
}

// Pulsanti dei comandi rapidi (touch, CLAUDE.md §6.7): scrivono l'inizio del comando nella riga.
// Quelli senza spazio finale sono comandi completi e partono subito.
export const CHIPS = {
  nmapSn: 'nmap -sn ', nmapIp: 'nmap ', nmapSv: 'nmap -sV ', sshIp: 'ssh ', sshUser: 'ssh ',
  ls: 'ls', cat: 'cat ', wc: 'wc -l ', echo: 'echo ', hydra: 'hydra -l ',
  whoami: 'whoami', exit: 'exit', help: 'help', clear: 'clear',
};
export const chipsFor = g => [...new Set(helpFor(g).map(k => CHIPS[k]))];

// Taccuino del bersaglio: ciò che il giocatore ha scoperto finora (null = non ancora).
export function notes(g) {
  const ssh = D.HOSTS.find(h => h.ip === D.TARGET).ports.find(p => p[2] === 'ssh');
  return {
    network: D.NETWORK,
    server: g.found.server ? `${D.TARGET} ${D.REMOTE_HOST}` : null,
    service: g.found.server ? `${ssh[0]} ${ssh[2]}` : null,
    user: g.found.user ? D.USER : null,
    password: g.found.password ? D.SECRET : null,
  };
}

// Pulsanti delle scoperte: pezzi di comando già noti, da inserire con un tocco.
// kind: 'net' rete, 'ip' indirizzo, 'user' utente, 'file' file, 'op' operatore o opzione, 'pw' password.
export function tokens(g) {
  if (g.pw) return g.found.password ? [{ text: D.SECRET, kind: 'pw' }] : [];
  if (g.inside) return [{ text: D.REMOTE_FILE, kind: 'file' }];
  const list = [];
  const add = (text, kind) => list.push({ text, kind });
  const step = g.step;
  if (step <= S.ports) add(D.NETWORK, 'net');
  if (g.found.server) add(D.TARGET, 'ip');
  else if (g.found.hosts) D.HOSTS.forEach(h => add(h.ip, 'ip'));
  if (g.found.user) add(`${D.USER}@${D.TARGET}`, 'user');
  if (step >= S.wordlist) {
    add(D.USER, 'user');
    add(D.CLUES_FILE, 'file');
    add(D.WORDLIST_FILE, 'file');
    add('>>', 'op');
    add('-P', 'op');
    add(`ssh://${D.TARGET}`, 'ip');
  }
  return list;
}
