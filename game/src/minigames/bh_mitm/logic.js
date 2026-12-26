// Regole dell'attività bh_mitm, senza DOM e senza testi. Specifica: docs/blackhat_mitm.md
import { STEPS, BUILT, OPTIONS, PAIRS, MULTI, TRIES, CLEAR, FORM, SITES, RECEIPT, RECEIPT_PICKS, NETWORKS, CONNECTED, WIFI, PHONES, QUIZ } from './data.js';

export const SCORE = { start: 100, hint: 10, error: 2, tryAlone: 1, min: 40 };
export const HINT2_AFTER = 2;   // errori nel passo prima che si possa vedere la soluzione

function shuffle(list, random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
// Ordine delle scelte di un passo: si mescola all'inizio del passo e resta fermo.
export function drawOrder(s, random) {
  const ids = OPTIONS[s.id]?.map(o => o.id) ?? PAIRS[s.id]?.list ?? MULTI[s.id]?.list ?? [];
  return shuffle(ids, random);   // scontrino, tentativi e pacchetti restano nel loro ordine: non passano di qui
}

// random si può fissare nei test.
export function newGame({ random = Math.random } = {}) {
  return {
    random,
    at: 0,
    order: drawOrder(STEPS[0], random),
    done: false,       // il passo è completato: si può andare avanti
    won: false,        // finiti i livelli giocabili
    choice: null,      // ultima scelta del passo
    fails: 0,          // errori nel passo
    hint: 0,           // suggerimento mostrato: 0, 1, 2
    tally: Object.fromEntries([...new Set(STEPS.map(s => s.level))].map(l => [l, { errors: 0, hints: 0, tries: 0 }])),
    found: [],         // righe dello scontrino trovate
    config: {},        // rete finta: name, password, place
    powered: false,    // la rete finta è accesa
    set: [],           // difese accese (o voci spuntate nella scelta multipla)
    last: null,        // ultima difesa accesa o ultimo tentativo: decide quale schermata mostra il telefono
    fixed: false,      // la coppia di difese giusta è confermata
    replay: 0,         // verifica: 0 da fare, 1 attacco ripetuto, 2 uso normale
    tried: [],         // livello 2: tentativi provati contro la banca
    opened: [],        // livello 2: pacchetti in chiaro aperti
    swapped: false,    // livello 2: conto della ricarica sostituito
    recap: 0,          // livello appena finito: si mostra il suo riepilogo prima di continuare
    alone: [],         // difese provate da sole nel passo (ognuna costa SCORE.tryAlone una volta)
    preview: null,     // difesa provata da sola che si sta guardando
    applied: null,     // coppia applicata con Applica
    quiz: null,        // prova finale: { at, order, choice, done, fails, first }
  };
}

export const step = g => STEPS[g.at];
export const tally = g => g.tally[step(g).level];
export function score(g, level = step(g).level) {
  const { errors, hints, tries } = g.tally[level];
  return Math.max(SCORE.min, SCORE.start - hints * SCORE.hint - errors * SCORE.error - tries * SCORE.tryAlone);
}
export const stagesOf = level => [...new Set(STEPS.filter(s => s.level === level).map(s => s.stage))];
export function place(g) {
  const mates = STEPS.filter(s => s.stage === step(g).stage && s.level === step(g).level);
  return { n: mates.indexOf(step(g)) + 1, total: mates.length };
}

// Ogni mossa restituisce { out, why }: out = 'right', 'wrong' o 'info'; why = chiave della spiegazione.
// null = la mossa non vale (passo sbagliato, già completato, doppio clic).
function outcome(g, ok, why = null) {
  if (ok) { g.done = true; return { out: 'right', why }; }
  g.fails++;
  if (step(g).graded) tally(g).errors++;
  return { out: 'wrong', why };
}
const can = (g, kind) => !g.done && step(g).kind === kind;

// Osserva 1: la rete a cui è collegato il telefono.
export function tapNet(g, id) {
  if (!can(g, 'net') || g.choice === id || !NETWORKS.some(n => n.id === id)) return null;
  g.choice = id;
  return outcome(g, id === CONNECTED, id);
}
// Osserva 2: nome e password del Wi-Fi sullo scontrino.
export function pickLine(g, id) {
  if (!can(g, 'pick') || g.found.includes(id) || !RECEIPT.includes(id)) return null;
  if (!RECEIPT_PICKS.includes(id)) { g.choice = id; return outcome(g, false, id); }
  g.found.push(id);
  return g.found.length === RECEIPT_PICKS.length ? outcome(g, true) : { out: 'info', why: 'half' };
}
// Attacca 1–3: una scelta per la rete finta. La scelta resta scritta nella scheda.
export function choose(g, id) {
  if (!can(g, 'choose') || g.choice === id) return null;
  const o = OPTIONS[step(g).id].find(x => x.id === id);
  if (!o) return null;
  g.choice = id;
  g.config[step(g).id] = id;
  return outcome(g, !!o.right, id);
}
// Attacca, livello 1: accendere la rete finta.
export function power(g) {
  if (!can(g, 'action') || step(g).id !== 'power') return null;
  g.powered = true;
  return outcome(g, true);
}
// Attacca, livello 2: sostituire il conto nella pagina di ricarica.
export function swap(g) {
  if (!can(g, 'action') || step(g).id !== 'swap') return null;
  g.swapped = true;
  return outcome(g, true);
}
// Attacca, livello 2: i tre tentativi contro la banca. Si provano tutti; il passo finisce con l'ultimo.
export function tryWay(g, id) {
  if (!can(g, 'tries') || !TRIES.includes(id) || g.tried.includes(id)) return null;
  g.tried = [...g.tried, id];
  g.last = id;
  return g.tried.length === TRIES.length ? outcome(g, true, id) : { out: 'info', why: id };
}
// Attacca, livello 2: aprire un pacchetto in chiaro. Quelli aperti restano aperti.
export function openPacket(g, id) {
  if (!can(g, 'packet') || !CLEAR.includes(id) || g.opened.includes(id)) return null;
  g.opened = [...g.opened, id];
  return outcome(g, id === FORM, id);
}
// Correggi: si spunta o si toglie una difesa, al massimo due. Spuntare non mostra niente: l'effetto si vede
// con Applica (la coppia) o con Prova (una difesa da sola, che costa un punto).
// Vale anche per la scelta multipla dell'Osserva del livello 2, senza limite.
export function toggleDefence(g, id) {
  const kind = step(g).kind;
  const group = PAIRS[step(g).id] ?? MULTI[step(g).id];
  if (g.done || !['pair', 'multi'].includes(kind) || !group.list.includes(id)) return null;
  if (g.set.includes(id)) g.set = g.set.filter(x => x !== id);
  else if (kind === 'pair' && g.set.length === 2) return null;
  else g.set = [...g.set, id];
  if (kind === 'pair') Object.assign(g, { preview: null, applied: null });
  return { out: 'info', why: null };
}
// Correggi: prova una difesa da sola e guarda il suo effetto. La prima prova di ogni difesa costa SCORE.tryAlone.
export function tryDefence(g, id) {
  if (!can(g, 'pair') || !PAIRS[step(g).id].list.includes(id) || g.preview === id) return null;
  if (!g.alone.includes(id)) { g.alone = [...g.alone, id]; tally(g).tries++; }
  Object.assign(g, { preview: id, applied: null });
  return { out: 'info', why: id };
}
// Correggi: conferma della coppia. Con una difesa sbagliata si legge la sua spiegazione.
// Nella scelta multipla l'errore indica la prima voce sbagliata: spuntata ma nascosta, oppure visibile ma non spuntata.
export function confirm(g) {
  if (can(g, 'multi')) {
    const { list, right } = MULTI[step(g).id];
    const bad = list.find(id => g.set.includes(id) && !right.includes(id)) ?? list.find(id => !g.set.includes(id) && right.includes(id));
    if (!g.set.length) return null;
    if (bad) return outcome(g, false, bad);
    return outcome(g, true);
  }
  const pair = PAIRS[step(g).id];
  if (!can(g, 'pair') || g.set.length !== 2) return null;
  const bad = g.set.find(id => !pair.right.includes(id));
  Object.assign(g, { preview: null, applied: [...g.set] });   // la coppia applicata si vede sul telefono e nei riquadri
  if (bad) return outcome(g, false, bad);
  g.fixed = true;
  return outcome(g, true);
}
// Verifica: la prima chiamata riaccende la rete finta, la seconda prova l'uso normale.
export function verify(g) {
  if (!can(g, 'verify')) return null;
  if (g.replay === 0) { g.replay = 1; return { out: 'info', why: 'replay' }; }
  g.replay = 2;
  return outcome(g, true);
}

// Suggerimenti: il primo orienta, il secondo è la soluzione e arriva dopo HINT2_AFTER errori.
export const hasSolution = g => !['action', 'verify', 'tries'].includes(step(g).kind);
export const canSolve = g => hasSolution(g) && g.hint === 1 && g.fails >= HINT2_AFTER;
export function requestHint(g) {
  if (g.done) return false;
  if (g.hint === 0) { g.hint = 1; return true; }
  if (!canSolve(g)) return false;
  g.hint = 2;
  if (step(g).graded) tally(g).hints++;
  return true;
}

// Passo successivo. Dopo l'ultimo livello giocabile la partita è vinta.
export function next(g) {
  if (!g.done) return false;
  const at = g.at + 1;
  const level = step(g).level;
  if (at >= STEPS.length || STEPS[at].level > BUILT) { g.won = true; g.recap = level; return true; }
  Object.assign(g, { at, order: drawOrder(STEPS[at], g.random), done: false, choice: null, fails: 0, hint: 0 });
  if (['pair', 'multi'].includes(STEPS[at].kind)) Object.assign(g, { set: [], last: null, alone: [], preview: null, applied: null });
  if (STEPS[at].level !== level) Object.assign(g, { recap: level, last: null, replay: 0 });
  return true;
}

// ----- prova finale: tre situazioni nuove, dopo l'ultimo livello -----
export function startQuiz(g) {
  if (!g.won || g.quiz) return false;
  g.quiz = { at: 0, order: shuffle(QUIZ[0].options, g.random), choice: null, done: false, fails: 0, first: 0 };
  return true;
}
export const question = g => QUIZ[g.quiz.at];
// Risposta: giusta → { out: 'right' }; sbagliata → { out: 'wrong', why: id }. Conta le risposte giuste al primo tentativo.
export function answer(g, id) {
  const q = g.quiz;
  if (!q || q.done || q.choice === id || !question(g).options.includes(id)) return null;
  q.choice = id;
  if (id === question(g).right) { q.done = true; if (!q.fails) q.first++; return { out: 'right', why: id }; }
  q.fails++;
  return { out: 'wrong', why: id };
}
// Domanda successiva; false dopo l'ultima.
export function nextQuestion(g) {
  const q = g.quiz;
  if (!q?.done) return false;
  if (q.at === QUIZ.length - 1) { q.over = true; return false; }
  Object.assign(q, { at: q.at + 1, choice: null, done: false, fails: 0 });
  q.order = shuffle(question(g).options, g.random);
  return true;
}

// ----- che cosa mostrano telefono, percorso e riquadri -----
// path: 'normal' (telefono → router), 'mitm' (telefono → tu → router), 'none' (telefono non collegato), 'cell' (dati mobili).
// screen: schermata del telefono: 'wifi', 'details' (dettagli della rete), 'quick' (impostazioni rapide).
const SCREEN = { daily: 'wifi', hide: 'wifi', autojoin: 'details', mobile: 'quick' };
// Difese che hanno effetto nella fase Correggi: quella provata da sola, oppure la coppia applicata.
const active = g => (g.preview ? [g.preview] : g.applied ?? []);
export const view = g => (step(g).level === 1 ? view1(g) : view2(g));
function view1(g) {
  const s = step(g);
  const defs = s.stage === 'verify' ? PAIRS.defence.right : active(g);
  const autojoinOff = defs.includes('autojoin');
  const mobile = defs.includes('mobile');
  let path = g.powered ? 'mitm' : 'normal';
  let screen = 'wifi';
  if (s.stage === 'fix') {
    if (autojoinOff) path = 'none';
    if (mobile) path = 'cell';
    screen = SCREEN[active(g).at(-1)] ?? 'wifi';
  }
  if (s.stage === 'verify') {
    path = g.replay === 2 ? 'cell' : 'none';
    screen = g.replay === 2 ? 'quick' : g.replay === 1 ? 'wifi' : 'details';
  }
  const connected = path === 'normal' ? 'real' : path === 'mitm' ? 'fake' : null;
  const networks = NETWORKS.map(n => ({
    ...n,
    signal: n.id === CONNECTED && (connected === 'fake' || (g.powered && !connected)) ? 3 : n.signal,
    connected: n.id === CONNECTED && !!connected,
  }));
  return {
    path,
    screen,
    networks,
    connected,
    // telefoni collegati al router del bar e al tuo (riquadro 3)
    phones: { bar: PHONES - (path === 'normal' ? 0 : 1), fake: path === 'mitm' ? 1 : 0 },
    autojoin: !autojoinOff,
    mobile: path === 'cell',
    passing: path === 'mitm',
    // la password nuova compare sullo scontrino quando si prova a cambiarla ogni giorno
    password: s.stage === 'fix' && defs.includes('daily') ? WIFI.newPassword : WIFI.password,
    hidden: s.stage === 'fix' && defs.includes('hide'),
  };
}

// Livello 2. screen: 'bank' (banca in HTTPS), 'bankError' (pagina non caricata), 'cert' (avviso del certificato),
// 'httpWarn' (avviso «sito non sicuro»), 'card' (sito della tessera). packets: 'bank' (cifrati della banca), 'card' (della tessera), 'none'.
const SCREEN2 = { https: 'card', warn: 'httpWarn', stars: 'card', selfsigned: 'cert' };
function view2(g) {
  const s = step(g);
  const defs = s.stage === 'verify' ? PAIRS.defence2.right : s.stage === 'fix' ? active(g) : [];
  const secure = defs.includes('https');
  const back = defs.includes('warn') && !secure;                 // Teo torna indietro: non manda niente
  let screen = 'card', packets = 'card', domain = SITES.card;
  if (s.stage === 'observe') { screen = 'bank'; packets = 'bank'; domain = SITES.bank; }
  if (s.id === 'tries') {
    packets = 'bank'; domain = SITES.bank;
    screen = { open: 'bankError', cert: 'cert' }[g.last] ?? 'bank';
  }
  if (s.stage === 'fix') screen = SCREEN2[active(g).at(-1)] ?? 'card';
  if (back) packets = 'none';
  const account = s.id === 'swap' && g.swapped ? 'you' : s.id === 'verify2' && g.replay === 2 ? 'bar' : null;
  // Che cosa ottiene chi sta in mezzo: true sì, false no, null non ancora provato.
  const after = id => STEPS.indexOf(s) > STEPS.findIndex(x => x.id === id);
  let loot = { bank: after('visit') ? false : null, card: null, money: null };
  if (s.stage === 'attack') {
    loot.card = g.opened.includes(FORM) || after('packet') ? true : null;
    loot.money = g.swapped || after('swap') ? true : null;
  }
  if (s.stage === 'fix' || s.stage === 'verify') {
    const open = !secure && !back;
    loot = { bank: false, card: open, money: open };
  }
  if (s.id === 'guessVerify2' && !g.done) loot.card = loot.money = null;   // non svela la risposta della previsione
  return {
    path: 'mitm',
    screen,
    domain,
    packets,
    secure,                                                     // il sito della tessera è in HTTPS
    back,
    stars: defs.includes('stars'),
    // conto scritto nella pagina di ricarica che arriva a Teo
    recharge: g.swapped && s.stage === 'attack' ? 'you' : 'bar',
    account,                                                    // chi riceve i 10 € (null = nessuna ricarica)
    canSwap: s.id === 'swap' && !g.swapped,
    loot,
    // pacchetti in chiaro che si leggono: tutti aperti dopo il passo dei pacchetti
    opened: s.id === 'packet' ? g.opened : CLEAR,
  };
}
