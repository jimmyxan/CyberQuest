// Passi della dimostrazione. I testi sono in texts.js, i disegni in story.js. Tempi in secondi, gli stessi del video.
//
// Ogni passo mostra la sua animazione da "from" a "stop", poi la storia si ferma lì finché il giocatore non preme Avanti.
//   chapter  capitolo a cui appartiene (indice di chapters in texts.js)
//   say      quando compare la frase del passo (stesso ordine di scene.captions in texts.js)
// Se "from" è uguale allo "stop" del passo prima, la storia continua senza salti; altrimenti l'immagine sfuma.
export const STEPS = [
  { chapter: 0, from: 0, say: 8, stop: 15.2 },
  { chapter: 0, from: 15.2, say: 16.8, stop: 27.9 },
  { chapter: 1, from: 27.9, say: 30, stop: 33.2 },
  { chapter: 1, from: 33.2, say: 33.6, stop: 37.4 },
  { chapter: 1, from: 37.4, say: 38.8, stop: 43.6 },
  { chapter: 2, from: 43.6, say: 44.7, stop: 48.2 },
  { chapter: 2, from: 48.2, say: 51.3, stop: 57.1 },
  { chapter: 2, from: 57.1, say: 57.6, stop: 62.3 },
  { chapter: 3, from: 64, say: 64.4, stop: 69.6 },
  { chapter: 3, from: 69.6, say: 70.2, stop: 75.2 },
  { chapter: 4, from: 76, say: 76.6, stop: 81.1 },
  { chapter: 4, from: 83.2, say: 83.5, stop: 88.5 },
  { chapter: 5, from: 89.5, say: 90, stop: 95.2 },
  { chapter: 5, from: 95.2, say: 95.6, stop: 98.2 },
  { chapter: 5, from: 98.2, say: 101.3, stop: 104.5 },
  { chapter: 6, from: 104.5, say: 109, stop: 113.3 },
  { chapter: 7, from: 117, say: 117.5, stop: 121 },
];

export const SUMMARY = 117.5;    // il riepilogo comincia a scrivere le sue righe
export const END = 122;          // fine della storia

export const TYPING = 70;        // caratteri al secondo delle frasi
export const FADE = 0.35;        // s: passaggio da un'immagine all'altra quando si salta
export const FPS = 30;           // fotogrammi al secondo al massimo: se il dispositivo non ce la fa, ne disegna meno
