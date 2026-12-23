// Tempi della dimostrazione, in secondi. I testi sono in texts.js, i disegni in story.js.
export const DURATION = 125;

// Quando compare e quando sparisce ogni sottotitolo (stesso ordine di scene.captions in texts.js).
export const CAPTIONS = [
  [8.6, 13.8], [14.7, 19.9], [20.2, 26], [28.2, 30.8], [31.2, 36.4], [36.6, 41.8], [42.4, 47.6], [47.8, 54.3], [58.6, 65],
  [65.2, 72.8], [73.4, 79.4], [79.7, 86.3], [86.9, 92.7], [93.2, 98], [98.2, 102.7], [103.2, 108.8], [109.3, 116.2], [118, DURATION],
];

// Inizio di ogni capitolo (stesso ordine di chapters in texts.js): Avanti e Indietro si spostano qui.
export const CHAPTERS = [0, 14, 31, 42, 54.6, 73, 86.6, 92.9, 103, 109, 117.5];

// Istanti della storia: le tre richieste di Marco, inizio dell'attacco, firewall, riepilogo.
export const EVENTS = { m1: 22.1, m2: 76.2, m3: 103.6, atk: 56.6, fw: 95, summary: 118 };

export const TYPING = 70;        // caratteri al secondo dei sottotitoli
export const FPS = 30;           // fotogrammi al secondo al massimo: se il dispositivo non ce la fa, ne disegna meno
export const RESTART = 1.5;      // Indietro entro questi secondi dall'inizio di un capitolo va a quello prima
