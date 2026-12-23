// Passi della dimostrazione. I testi sono in texts.js, i disegni in story.js. Tempi in secondi.
//
// Ogni passo mostra la sua animazione da "from" a "stop", poi la storia si ferma lì finché il giocatore non preme Avanti.
//   chapter  capitolo a cui appartiene (indice di chapters in texts.js)
//   say      quando compare la frase del passo (stesso ordine di scene.captions in texts.js)
//   server   da "stop" in poi il server continua a lavorare: arriva fino al secondo istante e riparte dal primo.
//            In quel tratto la situazione deve essere stabile. Serve solo dove il server si vede.
export const STEPS = [
  { chapter: 0, from: 0, say: 3.4, stop: 5.4 },
  { chapter: 0, from: 5.5, say: 8.6, stop: 12, server: [12, 20] },
  { chapter: 1, from: 14, say: 15, stop: 17.4 },
  { chapter: 1, from: 17.4, say: 17.4, stop: 19.85 },
  { chapter: 1, from: 19.85, say: 20.2, stop: 28.5 },
  { chapter: 1, from: 28.5, say: 28.5, stop: 30 },
  { chapter: 2, from: 31, say: 31.2, stop: 34, server: [34, 54] },
  { chapter: 2, from: 37, say: 37, stop: 39, server: [39, 54] },
  { chapter: 3, from: 42, say: 42.4, stop: 46.3 },
  { chapter: 3, from: 46.3, say: 46.5, stop: 52.6 },
  { chapter: 4, from: 54.6, say: 58.6, stop: 63, server: [63, 75.8] },
  { chapter: 4, from: 65, say: 65, stop: 67.5, server: [67.5, 75.8] },
  { chapter: 5, from: 73, say: 77, stop: 78.9, server: [82, 94.8] },
  { chapter: 5, from: 79.4, say: 79.7, stop: 82, server: [82, 94.8] },
  { chapter: 6, from: 86.6, say: 86.9, stop: 92.4 },
  { chapter: 7, from: 92.9, say: 93.2, stop: 95, server: [82, 94.8] },
  { chapter: 7, from: 95, say: 95.2, stop: 102.6, server: [109, 124.5] },
  { chapter: 8, from: 103, say: 103.2, stop: 108.6, server: [109, 124.5] },
  { chapter: 9, from: 109, say: 109.4, stop: 116 },
  { chapter: 10, from: 117.5, say: 118, stop: 121.5 },
];

// Istanti della storia: le tre richieste di Marco, inizio dell'attacco, firewall, riepilogo.
export const EVENTS = { m1: 22.1, m2: 76.2, m3: 103.6, atk: 56.6, fw: 95, summary: 118 };
export const SERVER_END = 125;   // il server è simulato fino a qui

export const TYPING = 70;        // caratteri al secondo delle frasi
export const FADE = 0.35;        // s: passaggio da un'immagine all'altra quando si salta
export const FPS = 30;           // fotogrammi al secondo al massimo: se il dispositivo non ce la fa, ne disegna meno
