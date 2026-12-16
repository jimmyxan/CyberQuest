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

// Indice della risposta giusta nelle opzioni di texts.js.
export const SUMMARY_ANSWERS = [0, 2, 2];     // domanda di riepilogo di ogni livello: A–B, E, 3
export const QUIZ_ANSWERS = [0, 1, 2, 3];     // verifica finale, domande 1–4 (specifica, Fase 5)
