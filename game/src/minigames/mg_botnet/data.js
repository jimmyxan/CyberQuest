// Dati dell'attività mg_botnet: id, valori e risposte giuste. I testi stanno in texts.js, con le stesse chiavi.
// Indirizzi IP solo della rete privata 10.0.0.0/8 (RFC 1918), come nella specifica: nessun sistema reale raggiungibile.

// Tempi e soglie, da regolare senza toccare il codice (MANUALE.md §4).
export const TUNE = {
  infectEvery: 450,     // ms tra un dispositivo infetto e il successivo (fase 1)
  spreadMs: 5200,       // ms per arrivare a tutti i dispositivi della botnet (fase 2)
  botnetSize: 10000,    // dispositivi infetti alla fine della fase 2
  bots: 14,             // bot che volano verso il server (massimo visibile, sempre gli stessi elementi)
  anomaly: 100,         // richieste al secondo oltre cui un dispositivo è anomalo (fase 3)
  stepMs: 170,          // ms per fare un passo di una casella (circa 6 caselle al secondo)
};

// Gli 8 dispositivi della casa, nell'ordine in cui compaiono. Tutti vulnerabili.
export const DEVICES = ['router', 'webcam', 'tv', 'fridge', 'babymonitor', 'printer', 'phone', 'bulb'];

// Fase 1: oggetti della casa che NON si possono infettare (risposta giusta: No). Spiegazione in texts.devices[id].safe.
export const SAFE = ['stove'];
// Fase 1: tutto ciò che si esamina nella casa, nell'ordine in cui compare.
export const ITEMS = [...DEVICES, ...SAFE];

// Fase 4: indice della contromisura giusta tra le 3 di texts.devices[id].fixes.
// Fase 4: solo 4 dispositivi, uno per tipo di contromisura (password, accesso remoto, app, aggiornamento),
// per vederle tutte senza ripetere. Gli altri 4 ne usano una delle stesse (lo dice il testo finale p4.others).
export const FIX_DEVICES = ['router', 'fridge', 'phone', 'webcam'];
export const FIX_OK = { router: 1, webcam: 0, tv: 2, fridge: 0, babymonitor: 1, printer: 2, phone: 0, bulb: 1 };

// Fase 2: case del villaggio, nell'ordine in cui si infettano. 'home' è la casa della fase 1.
export const HOUSES = ['home', 'student', 'townhall', 'shop', 'school', 'hospital', 'office'];

// Fase 3: il server attaccato, cioè il server centrale della centrale (docs/malwaregroove_botnet.md).
// Partecipa all'attacco chi gli manda troppe richieste.
export const TARGET = '10.0.0.1';
// Gli altri server della centrale stanno anch'essi in 10.0.0.x; ogni casa del villaggio ha la sua zona di indirizzi,
// 10.<posizione in HOUSES + 1>.x.x (la casa di prima 10.1.x.x, Studente 10.2.x.x…): si vede che l'attacco arriva da più parti.
export const zoneOf = house => `10.${HOUSES.indexOf(house) + 1}.`;

// Fase 3, postazione 1: traffico verso i server della centrale, in richieste al secondo.
// I 4 attaccanti vanno tutti verso TARGET; i normali verso altri server. Il 10.3.0.120 (640 richieste/s) è l'esca:
// tante richieste, ma verso il server del censimento del Comune (10.0.0.5), non verso il server centrale.
export const TRAFFIC = [
  { src: '10.2.0.14', dst: '10.0.0.25', proto: 'HTTPS', rps: 3 },
  { src: '10.1.0.27', dst: TARGET, proto: 'HTTP', rps: 812 },
  { src: '10.6.0.31', dst: '10.0.0.53', proto: 'DNS', rps: 11 },
  { src: '10.1.0.42', dst: TARGET, proto: 'HTTP', rps: 988 },
  { src: '10.7.0.58', dst: '10.0.0.12', proto: 'HTTPS', rps: 7 },
  { src: '10.4.0.63', dst: TARGET, proto: 'HTTP', rps: 905 },
  { src: '10.2.0.77', dst: '10.0.0.12', proto: 'HTTPS', rps: 16 },
  { src: '10.5.0.85', dst: TARGET, proto: 'HTTP', rps: 731 },
  { src: '10.6.0.96', dst: '10.0.0.40', proto: 'HTTPS', rps: 5 },
  { src: '10.3.0.120', dst: '10.0.0.5', proto: 'HTTPS', rps: 640 },
];

// Fase 3, postazione 2: dispositivi da analizzare. kind e house sono chiavi di texts; src e dst come nella postazione 1
// (gli anomali e l'esca sono le stesse righe del traffico). Colpevoli: tante richieste E destinatario TARGET.
// Il router e la webcam della casa della fase 1 sono tra i colpevoli (criterio di accettazione).
// Ordine mescolato: sullo schermo (2 colonne) colpevoli, normali ed esca non stanno tutti dalla stessa parte.
export const ANALYSIS = [
  { id: 'a1', kind: 'router', house: 'home', src: '10.1.0.27', dst: TARGET, rps: 812 },
  { id: 'a2', kind: 'laptop', house: 'student', src: '10.2.0.105', dst: '10.0.0.12', rps: 12 },
  { id: 'a4', kind: 'webcam', house: 'home', src: '10.1.0.42', dst: TARGET, rps: 988 },
  { id: 'a3', kind: 'camera', house: 'shop', src: '10.4.0.63', dst: TARGET, rps: 905 },
  { id: 'a6', kind: 'printer', house: 'office', src: '10.7.0.134', dst: '10.0.0.40', rps: 9 },
  { id: 'a5', kind: 'census', house: 'townhall', src: '10.3.0.120', dst: '10.0.0.5', rps: 640 },
  { id: 'a7', kind: 'board', house: 'school', src: '10.5.0.85', dst: TARGET, rps: 731 },
  { id: 'a8', kind: 'monitor', house: 'hospital', src: '10.6.0.141', dst: '10.0.0.25', rps: 15 },
];

// Fase 3: indice della risposta giusta nelle domande a scelta (texts.p3.monitor e texts.p3.counter).
export const QUIZ = { monitor: 2, counter: 0 };

// Fase 3, postazione 3: strumenti di difesa. Ogni strumento va con la funzione che ha lo stesso id;
// FUNCTIONS è l'ordine in cui le funzioni compaiono, mescolato a mano.
export const TOOLS = ['firewall', 'ratelimit', 'antiddos', 'segment'];
export const FUNCTIONS = ['segment', 'firewall', 'antiddos', 'ratelimit'];

// ---------- mondi esplorabili (coordinate in caselle; il bordo della mappa è sempre muro) ----------
// rect = { x, y, w, h }. blocks = arredi che bloccano il passaggio; floors e decor sono solo disegno.
// Gli oggetti con cui si interagisce bloccano anche loro: ci si avvicina e si usa il tasto azione.

// La casa (fasi 1 e 4). base = mobile disegnato sotto il dispositivo.
export const HOUSE = {
  cols: 18, rows: 11, start: [8, 9], door: 8,
  floors: [
    { kind: 'wood', x: 1, y: 1, w: 16, h: 9 },
    { kind: 'tiles', x: 12, y: 1, w: 5, h: 5 },
    { kind: 'carpet', x: 1, y: 7, w: 4, h: 3 },
    { kind: 'study', x: 12, y: 7, w: 5, h: 3 },
    { kind: 'rug', x: 2, y: 2, w: 6, h: 3 },
  ],
  blocks: [
    { kind: 'wall', x: 11, y: 1, w: 1, h: 3 },
    { kind: 'counter', x: 12, y: 1, w: 3, h: 1 },
    { kind: 'table', x: 13, y: 4, w: 2, h: 1 },
    { kind: 'plant', x: 3, y: 1, w: 1, h: 1 },
    { kind: 'plant', x: 6, y: 1, w: 1, h: 1 },
    { kind: 'shelf', x: 8, y: 1, w: 1, h: 1 },
    { kind: 'coffee', x: 4, y: 3, w: 2, h: 1 },
    { kind: 'sofa', x: 3, y: 5, w: 4, h: 1 },
    { kind: 'armchair', x: 8, y: 6, w: 1, h: 1 },
    { kind: 'crib', x: 1, y: 8, w: 2, h: 2 },
    { kind: 'desk', x: 13, y: 8, w: 3, h: 1 },
    { kind: 'plant', x: 1, y: 5, w: 1, h: 1 },
    { kind: 'plant', x: 16, y: 5, w: 1, h: 1 },
  ],
  // solo nella fase 4, quando la casa è diventata il rifugio dei sopravvissuti: casse e una branda in più
  ruinBlocks: [
    { kind: 'crates', x: 10, y: 1, w: 1, h: 1 },
    { kind: 'crates', x: 16, y: 6, w: 1, h: 1 },
    { kind: 'cot', x: 5, y: 8, w: 2, h: 1 },
  ],
  devices: {
    router: { x: 9, y: 1, w: 1, h: 1, base: 'shelf' },
    webcam: { x: 1, y: 1, w: 1, h: 1, base: 'shelf' },
    tv: { x: 4, y: 1, w: 2, h: 1, base: 'stand' },
    fridge: { x: 16, y: 1, w: 1, h: 2, base: 'none' },
    babymonitor: { x: 3, y: 9, w: 1, h: 1, base: 'side' },
    printer: { x: 16, y: 8, w: 1, h: 1, base: 'side' },
    phone: { x: 9, y: 6, w: 1, h: 1, base: 'side' },
    bulb: { x: 7, y: 5, w: 1, h: 1, base: 'none' },
    stove: { x: 15, y: 1, w: 1, h: 1, base: 'none' },
  },
};

// La centrale (fase 3): il responsabile e le tre postazioni, in ordine.
export const CONTROL = {
  cols: 18, rows: 11, start: [8, 9], door: 8,
  floors: [{ kind: 'metal', x: 1, y: 1, w: 16, h: 9 }, { kind: 'stripe', x: 6, y: 6, w: 6, h: 3 }],
  blocks: [
    { kind: 'rack', x: 1, y: 6, w: 1, h: 3 },
    { kind: 'rack', x: 16, y: 6, w: 1, h: 3 },
    { kind: 'plant', x: 7, y: 1, w: 1, h: 1 },
    { kind: 'plant', x: 10, y: 1, w: 1, h: 1 },
  ],
  boss: { x: 9, y: 7, w: 1, h: 1 },
  stations: [
    { kind: 'screens', x: 2, y: 1, w: 4, h: 1 },
    { kind: 'analysis', x: 7, y: 3, w: 4, h: 1 },
    { kind: 'console', x: 12, y: 1, w: 4, h: 1 },
  ],
};

// Fase 2: il villaggio visto dall'alto (unità del disegno: 1600 × 900). Stesso ordine di HOUSES.
// Villaggio isometrico della fase 2: centri delle case su un'isola di 10 × 10 caselle (i in basso a destra,
// j in basso a sinistra). Strade sulle righe i = 4 e j = 4, piazza della centrale in i 6–8, j 0–2.
export const TOWN = {
  houses: { home: [1.5, 1.5], student: [1.5, 6.5], townhall: [6.5, 5.6], shop: [3.4, 1.6], school: [3.2, 8.5], hospital: [8.6, 7.6], office: [6.4, 8.5] },
  deco: [[1.4, 3.4], [0.6, 8.7], [8.6, 5.5], [6.5, 3.4], [9.1, 9.2]],
  trees: [[0.5, 0.4], [2.7, 0.4], [5.5, 0.6], [5.5, 2.6], [9.4, 0.5], [9.4, 3.3], [0.4, 5.4], [2.9, 5.6], [2.4, 9.5], [5.5, 9.4], [7.6, 9.5], [9.5, 6.4], [0.5, 2.7], [7.6, 6.9], [3.4, 3.4], [5.6, 5.6]],
  server: [7.5, 1.5],
};
