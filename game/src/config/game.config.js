// Impostazioni del motore (CLAUDE.md §7.1).
import { TILE } from './assets.config.js';

export const WIDTH = 1280, HEIGHT = 720;      // visuale normale; una mappa può averne una più bassa (proprietà viewHeight)
export const MIN_VIEW = 7 * TILE;             // touch: altezza minima della visuale negli interni (viewSize in logic/touch.js)

// Profondità dei livelli di tile (§8.2); i personaggi stanno tra 3 e 1000.
export const LAYER_DEPTH = { ground: 0, path: 1, water: 2, decor: 3, above: 1000, floor: 0, rugs: 1, walls: 2, furniture: 3 };
export const charDepth = (y, mapHeightPx) => 10 + y / mapHeightPx;

export const SPEED = { player: 4 * TILE, npc: 1.5 * TILE };     // px/s, da tile/s
export const RUN = 2;                   // moltiplicatore della velocità con Shift
export const PHONE_SHIFT = 0.27;        // telefono aperto: la visuale si sposta di questa parte della larghezza, così non copre il giocatore
export const DOOR_MS = 260;              // apertura delle ante di una porta
export const DOOR_SLACK = TILE / 2;      // margine attorno a una porta entro cui si entra, andando verso l'alto
export const DOOR_PAUSE_MS = 12_000;    // porta che avvia un'attività (proprietà `activity`): quanto resta chiusa dopo che se ne esce
export const EXIT_SLACK = TILE;          // margine ai lati di un'uscita entro cui si esce, andando verso il basso (sopra e sotto la metà)
export const REACH = 1.3 * TILE;        // distanza per interagire (dai piedi)
export const HIT_REACH = 1.1 * TILE;    // distanza per colpire, davanti al giocatore
export const GATE_REACH = 2.5 * TILE;   // una sbarra si alza quando qualcuno è entro questa distanza dal braccio
// Piante e personaggi colpiti (scenes/effects.js): bit = lato in px di foglie e nuvolette, bits e hitBits = quante, sway = gradi del
// tremolio, fallMs = durata della caduta, lieMs = quanto resta a terra un personaggio.
export const BREAK = { bit: 7, bits: 20, hitBits: 8, sway: 2.5, fallMs: 500, lieMs: 500 };
export const FADE_MS = 300;

// Vita degli NPC (CLAUDE.md §8.3, scenes/npcs.js). Durate in ms, minimo e massimo; distanze in tile.
// nap = chi, da seduto senza libro, si addormenta; moodMs = ogni quanto si vede il fumetto di chi ha `emote`; feel = quante battute delle
// chiacchiere hanno un cuore o una goccia al posto dei puntini. seated = posti a sedere già occupati quando si entra in una mappa; sitRead = chi, da seduto, legge.
export const NPC = {
  seated: 0.6, sitRead: 0.7, nap: 0.6, moodMs: [5000, 14_000], moodShowMs: 2500, feel: 0.3,
  lookMs: [1200, 5000], spotMs: [3500, 9000], phoneMs: [4000, 11_000], readMs: [7000, 18_000], sitMs: [40_000, 90_000], chatMs: [6000, 15_000],   // guardarsi attorno, davanti a qualcosa, telefono, libro, seduto, chiacchiere
  chatTiles: 9, nextTo: 1.8,                           // quanto lontano va a cercare qualcuno con cui parlare; vicini abbastanza per farlo
  noticeTiles: 2.6, noticeAgainMs: [12_000, 40_000],   // si accorge del giocatore: da quanto vicino, dopo quanto può rifarlo
  asideMs: 350, stuckMs: 500,                          // giocatore addosso prima di spostarsi; strada bloccata prima di cambiare idea
  flee: 2.3, alertMs: 1500,                            // colpito: quanto più veloce scappa, quanto resta il fumetto «!»
  offRoad: 1.8,                                        // preferenza per strade e sentieri: costo degli altri terreni
};

// Storia e Varco (CLAUDE.md §1, logic/story.js, scenes/story.js, docs/storia.md). Quante sfide servono: UNLOCK_SHARE in logic/progress.js.
// year = anno di ogni villaggio; varco = mappa in cui sta la sua macchina del tempo (arrivo: spawn `varco`); host = NPC che lo guida, nella
// stessa mappa; comes = dove è lui a raggiungere il giocatore; start = dove comincia una partita nuova.
export const STORY = {
  year: { whitehat: 2026, blackhat: 2077, malwaregroove: 2177, redhat: 2126 },
  varco: { whitehat: 'house_wh_lab', blackhat: 'house_bh_base', malwaregroove: 'malwaregroove', redhat: 'redhat' },
  host: { whitehat: 'Ada', blackhat: 'Trevor', malwaregroove: 'Joel Miller', redhat: 'Capitano Price' },
  comes: ['blackhat', 'redhat'], comesMs: 1400, comesSpeed: 6,        // dopo quanto si muove, tile/s
  countMs: 900, tripMs: 1100,                                         // conto alla rovescia (per numero) e viaggio
  start: { map: 'house_wh_home', spawn: 'bed' },
};

// Minimappa e mappa intera.
export const MINIMAP = {
  tilesWide: 40,        // tile visibili in larghezza nella minimappa (lo schermo ne mostra circa 27)
  bitmapTile: 16,       // px per tile dell'immagine ridotta della mappa
  maxZoom: TILE, meZoom: TILE / 2,   // mappa intera, px per tile: zoom massimo e zoom di "dove sono"
  zoomStep: 1.4, panSpeed: 700,      // passo dei pulsanti + e −; px/s con le frecce
  sonar: { village: 'redhat', everyMs: 2500, travelMs: 1800 },   // onda radar della minimappa, solo estetica: ogni quanto parte, quanto dura
};

// Pause fra una missione e l'altra (CLAUDE.md §6.7, logic/pace.js, ui/quest.js), minimo e massimo in ms di esplorazione libera:
// next = dalla fine di una missione all'obiettivo di quella dopo; surprise = dalla fine di una missione a un evento a sorpresa (la 2FA).
export const PACE = { next: [10_000, 15_000], surprise: [10_000, 20_000] };

// Allarme di Red Hat (CLAUDE.md §6.7): parte `delaySeconds` secondi dopo che le attività di `after` sono completate
// (tutte le altre del villaggio: è l'ultima missione; se c'è una finestra aperta, appena si chiude), con un countdown di `seconds` secondi che continua dentro `activity`;
// si spegne quando `activity` è completata. Durante l'allarme minimappa e mappa intera mostrano il percorso verso
// `activity` (strade del livello `path`; gli altri terreni costano `offRoad` volte di più, ogni svolta `turn`) e l'attività parte
// da sola quando il giocatore arriva sul suo punto (`autoStart`).
export const ALARM = { activity: 'rh_incident', village: 'redhat', after: ['rh_osint', 'rh_packets', 'ph_redhat'], seconds: 600,
  delaySeconds: 20, autoStart: true, route: { color: '#ff2bd6', offRoad: 5, turn: 4, curve: 3 } };   // curve: raggio delle curve disegnate, in tile

// Mirtilla e la sfida di phishing del villaggio (CLAUDE.md §6.7, scenes/mirtilla.js). Dopo GUEST_AFTER sfide (logic/progress.js)
// arriva entro `firstMs` (minimo e massimo, a caso) di esplorazione libera in una mappa di villaggio, o subito se si prova un'altra sfida: il tempo non scorre con finestre aperte o con l'allarme.
// Se il giocatore cambia mappa prima di ascoltarla, torna dopo `againMs`. Velocità in tile/s: `far` quando è lontana.
export const MIRTILLA = { firstMs: [20_000, 60_000], againMs: [3000, 6000], speed: 5, far: 8, farTiles: 8, lostTiles: 40, vanishMs: 900 };

// Tutorial iniziale (CLAUDE.md §6.7, scenes/tutorial.js): in `village`, fino ad `activity`.
// `route`: colore del percorso sulla minimappa.
export const TOUR = { village: 'whitehat', activity: 'wh_password', route: '#facc15' };

// Comandi touch (CLAUDE.md §6.7). Joystick: raggio e zona morta in px; il dito oltre il raggio fa correre.
// Tocca e vai: si corre se il percorso supera `tapRunTiles`; il tocco sceglie un bersaglio entro `tapPick` px; la camminata
// si ferma se il prossimo punto non arriva entro il tempo di una tile più `stuckMs`; `dot` = puntini del percorso. `idleMs` senza tocchi: i tasti si schiariscono.
// Vibrazioni in ms (Android; su iPhone un colpetto solo dentro un tocco, vedi ui/input.js).
export const TOUCH = { stickRadius: 56, deadZone: 10, tapRunTiles: 8, tapPick: TILE, stuckMs: 400, idleMs: 4000,
  dot: { color: 0xffffff, edge: 0x07090b, size: 6, goal: 12 },
  haptic: { tap: 10, bump: 15, run: 10, hit: 30, notif: [20, 60, 20] } };

// Audio (CLAUDE.md §6.7, ui/audio.js). music = volume della musica: i brani e gli effetti hanno già tutti lo stesso, qui si decide solo quanto
// la musica sta sotto voci ed effetti; inGame = quanto ne resta durante un minigioco; bip = le notine di chi parla. fadeMs = dissolvenza fra un brano e l'altro; retryMs = dopo quanto si riprova se un brano non si carica.
export const AUDIO = { music: 0.4, bip: 0.2, inGame: 0.8, fadeMs: 600, retryMs: 10_000 };

// Tasti (KeyboardEvent.code), CLAUDE.md §6.7.
export const KEYS = {
  up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'],
  run: ['ShiftLeft', 'ShiftRight'],
  action: ['KeyE', 'Space', 'Enter'], hit: ['KeyF'], phone: ['KeyT'], map: ['KeyM'], back: ['Escape'],
  zoomIn: ['NumpadAdd', 'Equal', 'BracketRight'], zoomOut: ['NumpadSubtract', 'Minus', 'Slash'],   // mappa intera: + e −, tastiere US e IT
};

export function createGame(parent) {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: WIDTH, height: HEIGHT,
    backgroundColor: '#000000',
    pixelArt: true, roundPixels: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: 'arcade', arcade: { debug: false } },
    audio: { noAudio: true },            // l'audio è in ui/audio.js
    input: { keyboard: false },          // la tastiera la legge ui/input.js, insieme al touch
  });
}
