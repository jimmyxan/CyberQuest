// Dati dell'attività mg_worm (specifica: docs/malwaregroove_worm.md, §2.4 "I tre livelli").
// Niente testi qui: i nomi visibili sono in texts.js.
//
// Ogni livello:
//   cols, rows  griglia su cui sono disposti i nodi (solo per il disegno)
//   budget      interventi disponibili
//   nodes       id, posizione [colonna, riga], stato iniziale: 'infected', 'patched', 'nopatch' (assente = vulnerabile)
//               server: true per il Server Archivio
//   links       [nodo, nodo, via?]: via = punti di passaggio del cavo nel disegno, per non attraversare altri nodi
//   zones       (facoltativo) zone della rete disegnate sullo sfondo: colonne da x a x + w
//   stars       criteri della 2ª e 3ª stella (la 1ª = Server Archivio salvo):
//               maxInfected = al massimo tanti nodi infetti; safe = nessuno di questi nodi infetto
export const LEVELS = [
  {
    cols: 4, rows: 2, budget: 2,
    nodes: [
      { id: 'A', at: [0, 0], start: 'infected' },
      { id: 'B', at: [1, 0] },
      { id: 'C', at: [2, 0] },
      { id: 'server', at: [3, 0], server: true },
      { id: 'D', at: [0, 1], start: 'patched' },
      { id: 'E', at: [1, 1] },
    ],
    links: [['A', 'B'], ['A', 'D'], ['B', 'C'], ['B', 'E'], ['C', 'server']],
    stars: { two: { maxInfected: 3 }, three: { maxInfected: 1 } },
  },
  {
    cols: 3, rows: 3, budget: 2,
    nodes: [
      { id: 'A', at: [0, 0], start: 'infected' },
      { id: 'B', at: [1, 0], start: 'infected' },
      { id: 'C', at: [2, 0] },
      { id: 'D', at: [0, 1], start: 'patched' },
      { id: 'E', at: [1, 1] },
      { id: 'F', at: [2, 1] },
      { id: 'server', at: [1, 2], server: true },
    ],
    links: [['A', 'B'], ['A', 'D'], ['B', 'C'], ['B', 'E'], ['C', 'F'], ['D', 'E'], ['E', 'F'], ['E', 'server']],
    stars: { two: { maxInfected: 4 }, three: { maxInfected: 3 } },
  },
  {
    cols: 6, rows: 3, budget: 3,
    nodes: [
      { id: 'A', at: [0, 0], start: 'infected' },
      { id: 'B', at: [1, 0], start: 'infected' },
      { id: 'C', at: [2, 0] },
      { id: 'D', at: [0, 1], start: 'patched' },
      { id: 'E', at: [1, 1] },
      { id: 'F', at: [2, 1] },
      { id: 'switch', at: [3, 1], start: 'nopatch' },
      { id: 'G', at: [4, 0] },
      { id: 'H', at: [4, 2] },
      { id: 'server', at: [5, 1], server: true },
    ],
    links: [
      ['A', 'B'], ['A', 'D'], ['B', 'C'], ['B', 'E'], ['C', 'F'], ['D', 'E'], ['E', 'F'],
      ['C', 'switch', [[3, 0]]], ['E', 'switch', [[1, 2], [3, 2]]], ['F', 'switch'],
      ['switch', 'G'], ['switch', 'H'], ['G', 'H'], ['G', 'server'], ['H', 'server'],
    ],
    zones: [{ id: 'offices', x: 0, w: 3 }, { id: 'archive', x: 3, w: 3 }],
    stars: {
      two: { safe: ['switch', 'G', 'H', 'server'] },
      three: { safe: ['switch', 'G', 'H', 'server'], maxInfected: 4 },
    },
  },
];

// Stelle per superare l'attività (specifica §2.4, con la precisazione: anche tutti e tre i livelli completati).
export const STARS_NEEDED = 6;

// Domande della fase 4 (texts.js, questions): indice della risposta giusta, prima del mescolamento.
export const ANSWERS = { worm: 0, patch: 2, update: 1 };

// ---------- storia: simulazione nell'ufficio, contagio del quartiere, server dati ----------
// Tempi, da regolare senza toccare il codice (MANUALE.md §4).
export const TUNE = {
  stepMs: 170,          // ms per un passo di una casella nei mondi esplorabili (circa 6 caselle al secondo)
  infectEvery: 750,     // ms tra un'ondata del worm e la successiva nell'ufficio (fase 1)
  mailMs: 2600,         // ms del volo della mail verso il secondo stabilimento (fase 2)
  windowEvery: 260,     // ms tra una finestra infetta e la successiva nel secondo stabilimento (fase 2)
  workMs: 3000,         // ms della formattazione e dell'installazione della patch (fase 4)
};

// Mondi esplorabili: coordinate in caselle, il bordo della mappa è sempre muro.
// rect = { x, y, w, h }. blocks = arredi che bloccano il passaggio; decor = solo disegno.
// Gli oggetti con cui si interagisce bloccano anche loro: ci si avvicina e si usa il tasto azione.

// Fase 1: il tuo ufficio, ancora pulito. Sette postazioni (desks): la tua (mine) e quelle di sei colleghi,
// seduti sotto la scrivania. netbox = armadio di rete, usb = tavolino con la chiavetta.
// net = cavi di rete: il worm passa da un capo all'altro (ordine del contagio: infectionWaves in logic.js).
export const OFFICE = {
  cols: 18, rows: 11, start: [8, 9], door: 8,
  floors: [{ kind: 'carpet', x: 1, y: 1, w: 16, h: 9 }, { kind: 'aisle', x: 1, y: 4, w: 16, h: 2 }, { kind: 'aisle', x: 1, y: 8, w: 16, h: 2 }],
  desks: {
    luca: { x: 2, y: 2, w: 2, h: 1 },
    marta: { x: 6, y: 2, w: 2, h: 1 },
    sara: { x: 10, y: 2, w: 2, h: 1 },
    davide: { x: 2, y: 6, w: 2, h: 1 },
    mine: { x: 6, y: 6, w: 2, h: 1 },
    giulia: { x: 10, y: 6, w: 2, h: 1 },
    paolo: { x: 14, y: 6, w: 2, h: 1 },
  },
  netbox: { x: 15, y: 1, w: 2, h: 2 },
  usb: { x: 13, y: 9, w: 1, h: 1 },
  blocks: [
    { kind: 'plant', x: 1, y: 1 },
    { kind: 'plant', x: 9, y: 1 },
    { kind: 'coffee', x: 13, y: 1 },
    { kind: 'printer', x: 16, y: 4 },
    { kind: 'cooler', x: 1, y: 9 },
    { kind: 'plant', x: 16, y: 9 },
  ],
  decor: [{ kind: 'chair', x: 6, y: 7 }],
  net: [['mine', 'netbox'], ['mine', 'davide'], ['mine', 'giulia'], ['netbox', 'paolo'], ['netbox', 'sara'], ['sara', 'marta'], ['marta', 'luca']],
};
// I colleghi siedono sotto la propria scrivania, sulla casella di sinistra (la tua sedia resta vuota).
export const COLLEAGUES = Object.keys(OFFICE.desks).filter(id => id !== 'mine');
export const seatOf = id => ({ x: OFFICE.desks[id].x, y: OFFICE.desks[id].y + 1, w: 1, h: 1 });

// Fase 2: il quartiere degli uffici visto dall'alto (isola isometrica di 10 × 10 caselle, come la città di mg_botnet).
// I tre stabilimenti: il tuo ufficio, gli uffici del quartiere (dove arriva la mail) e il server dati.
// rows × cols = finestre di ogni facciata; ognuna è una postazione che il worm può infettare.
export const DISTRICT = {
  office: { at: [2.0, 1.8], w: 2.0, d: 1.5, floors: 2 },
  offices: { at: [2.0, 7.2], w: 2.4, d: 1.7, floors: 3 },
  datacenter: { at: [7.3, 7.0], w: 2.0, d: 2.0 },
  trees: [[0.5, 0.5], [3.4, 0.4], [0.4, 3.3], [3.4, 3.3], [6.0, 0.6], [8.6, 0.8], [9.4, 2.6], [6.2, 2.9], [0.5, 9.3], [3.6, 9.4], [5.6, 9.4], [9.4, 9.3], [9.5, 5.6], [6.0, 5.6], [8.8, 3.6]],
};

// Fase 3: il server dati, oggi. Già colpito dal malware: rack spenti o rovesciati, casse, muschio.
// tech = il tecnico, station = la postazione libera da cui si giocano i livelli.
// back = dove si torna lasciando la postazione (davanti a lei).
export const DATACENTER = {
  cols: 18, rows: 11, start: [8, 9], door: 8, back: [12, 3],
  floors: [{ kind: 'metal', x: 1, y: 1, w: 16, h: 9 }],
  blocks: [
    { kind: 'rack', x: 1, y: 1, w: 1, h: 2 },
    { kind: 'rack', x: 2, y: 1, w: 1, h: 2 },
    { kind: 'rack', x: 4, y: 1, w: 1, h: 2 },
    { kind: 'rack', x: 15, y: 1, w: 1, h: 2 },
    { kind: 'rack', x: 16, y: 1, w: 1, h: 2 },
    { kind: 'rackdown', x: 2, y: 5, w: 2, h: 1 },
    { kind: 'rackdown', x: 13, y: 6, w: 2, h: 1 },
    { kind: 'crates', x: 1, y: 8 },
    { kind: 'crates', x: 16, y: 7 },
    { kind: 'crates', x: 5, y: 7 },
  ],
  decor: [{ kind: 'puddle', x: 9, y: 7 }, { kind: 'debris', x: 6, y: 3 }, { kind: 'debris', x: 11, y: 8 }, { kind: 'cables', x: 7, y: 1 }],
  tech: { x: 8, y: 5, w: 1, h: 1 },
  station: { x: 11, y: 2, w: 3, h: 1 },
};

// Fase 4: l'ufficio della fase 1, tanto tempo dopo. Stesse scrivanie e stessi cavi, ma in rovina e senza colleghi.
// cuts = punti in cui si tagliano i cavi della tua postazione: la chiave è l'altro capo del cavo (OFFICE.net).
//        vertical = il cavo passa in verticale, a metà del rettangolo; altrimenti in orizzontale, sul bordo alto.
// tech = il tecnico, che dà la chiavetta verificata con la patch.
export const RECOVERY = {
  cols: OFFICE.cols, rows: OFFICE.rows, start: OFFICE.start, door: OFFICE.door, floors: OFFICE.floors, net: OFFICE.net,
  desks: OFFICE.desks, netbox: OFFICE.netbox,
  cuts: {
    netbox: { x: 6, y: 4, w: 2, h: 1, vertical: true },
    davide: { x: 4, y: 7, w: 1, h: 1 },
    giulia: { x: 9, y: 7, w: 1, h: 1 },
  },
  tech: { x: 11, y: 9, w: 1, h: 1 },
  blocks: [
    { kind: 'bush', x: 1, y: 1 },
    { kind: 'bush', x: 9, y: 1 },
    { kind: 'crates', x: 13, y: 1 },
    { kind: 'printer', x: 16, y: 4 },
    { kind: 'bush', x: 1, y: 9 },
    { kind: 'bush', x: 16, y: 9 },
    { kind: 'beam', x: 2, y: 4, w: 2, h: 1 },
    { kind: 'beam', x: 12, y: 4, w: 2, h: 1 },
    { kind: 'crates', x: 14, y: 9 },
  ],
  decor: [{ kind: 'debris', x: 5, y: 5 }, { kind: 'debris', x: 10, y: 4 }, { kind: 'debris', x: 3, y: 8 }, { kind: 'puddle', x: 13, y: 8 }],
};
