// Tutte le animazioni (CLAUDE.md §6.1). Stessi indici per le versioni 48 e 32 (§7.2).
import { CHARACTERS, TILE, charKey } from './assets.config.js';

// Foglio LimeZu completo: 57 colonne; quello degli NPC ha solo alcuni fotogrammi (NPC_SHEET). Nelle righe animate 6 frame per direzione, direzioni in quest'ordine.
export const CHAR_SHEET = { perDir: 6, dirs: ['right', 'up', 'left', 'down'] };

// riga 0 = pose ferme (un frame per direzione), le altre righe = animazioni.
export const CHAR_ANIMS = {
  idle: { row: 1, frameRate: 6, repeat: -1 },
  walk: { row: 2, frameRate: 10, repeat: -1 },
  hit: { row: 14, frameRate: 18, repeat: 0 },
  phoneOut: { row: 6, frames: 3, frameRate: 8, repeat: 0, dirs: ['down'] },   // tira fuori il telefono
  phone: { row: 6, from: 3, frameRate: 5, repeat: -1, dirs: ['down'] },     // guarda il telefono: solo di fronte
  sit: { row: 4, frameRate: 5, repeat: -1, dirs: ['right', 'left', 'down'] },   // solo NPC
  read: { row: 7, frameRate: 4, repeat: -1, dirs: ['down'] },                   // solo NPC
  sitRead: { row: 5, frameRate: 4, repeat: -1, dirs: ['down'] },                // solo NPC
};

export const stillFrame = dir => CHAR_SHEET.dirs.indexOf(dir);
export const animKey = (name, anim, dir, scale) => `${name}_${anim}_${dir}_${scale}`;   // es. scout1_walk_down_48

export function charAnimKeys(name, scale) {
  return Object.keys(CHAR_ANIMS).flatMap(a => CHAR_SHEET.dirs.map(d => animKey(name, a, d, scale)));
}

// Numero nel foglio del fotogramma (riga, colonna) del foglio completo; -1 se in un foglio ridotto non c'è.
export function sheetFrame({ cols, pack }, row, col) {
  if (!pack) return row * cols + col;
  let at = 0;
  for (const [r, from, n] of pack) {
    if (r === row && col >= from && col < from + n) return at + col - from;
    at += n;
  }
  return -1;
}

// Registra le animazioni di un personaggio quando la sua texture è caricata (le texture si caricano per mappa, §7.4).
export function registerCharAnims(anims, name, scale) {
  const tex = charKey(name, scale), sheet = CHARACTERS[name];
  for (const [a, cfg] of Object.entries(CHAR_ANIMS)) {
    (cfg.dirs ?? CHAR_SHEET.dirs).forEach((d, i) => {
      const key = animKey(name, a, d, scale);
      const start = sheetFrame(sheet, cfg.row, (cfg.from ?? 0) + i * CHAR_SHEET.perDir);
      if (start < 0 || anims.exists(key)) return;    // i fogli degli NPC non hanno tutte le animazioni
      anims.create({ key, frameRate: cfg.frameRate, repeat: cfg.repeat,
        frames: anims.generateFrameNumbers(tex, { start, end: start + (cfg.frames ?? CHAR_SHEET.perDir) - 1 }) });
    });
  }
}

export const isCharTexture = key => Object.keys(CHARACTERS).some(n => key === charKey(n, 48) || key === charKey(n, 32));

// Oggetti animati delle mappe (`anim`, e `gate` con `kind`; CLAUDE.md §8.3, scenes/objects.js). Nella mappa resta il disegno
// fermo, fatto di tile: il gioco lo nasconde e al suo posto mette questo. image: chiave in ASSETS; w, h: fotogramma in px;
// dx: spostamento in px del fotogramma dal bordo sinistro del rettangolo; base: tile del disegno nel livello `decor`, dentro
// il rettangolo (in tile, dal basso), le altre sono in `above`. frames: quelli usati, in ordine; per un `gate`, da chiuso ad aperto.
export const MAP_ANIMS = {
  turbine: { image: 'anim_turbine', w: 336, h: 480, dx: -45, base: { x: 2, w: 1, h: 2 }, frames: [0, 1, 2, 3, 4, 5, 6, 7], frameRate: 7 },
  fountain: { image: 'anim_fountain', w: 192, h: 240, dx: 0, base: { x: 0, w: 4, h: 3 }, frames: [0, 1, 2, 3, 4, 5], frameRate: 8 },
  flag: { image: 'anim_flag', w: 144, h: 432, dx: 0, base: { x: 0, w: 3, h: 2 }, frames: [0, 1, 2, 3, 4, 5, 6, 7], frameRate: 7 },
  windmill: { image: 'anim_windmill', w: 192, h: 384, dx: 0, base: { x: 0, w: 4, h: 2 }, frames: [0, 1, 2, 3], frameRate: 6 },
  campfire: { image: 'anim_campfire', w: 96, h: 96, dx: 0, base: { x: 0, w: 2, h: 1 }, frames: [0, 1, 2, 3, 4, 5], frameRate: 8 },
  brazier: { image: 'anim_brazier', w: 48, h: 48, dx: 0, base: { x: 0, w: 0, h: 0 }, frames: [0, 1, 2, 3, 4, 5], frameRate: 9 },   // solo la fiamma, in `above`
  barrier: { image: 'anim_barrier', w: 240, h: 240, dx: 0, base: { x: 0, w: 2, h: 1 }, frames: [7, 6, 5, 4, 3, 2, 1, 0], frameRate: 14 },
};
// Oggetti `anim` senza immagine: il gioco copia le tile del rettangolo. hover: fluttua di tanti px; dim: i colori accesi si
// attenuano fino a questa parte e tornano pieni. ms: durata di un'oscillazione intera, ogni oggetto con un po' di scarto; sempre lenta (RNF-9.1).
export const TILE_ANIMS = {
  drone: { hover: 6, ms: 2600 },
  holo: { dim: 0.45, ms: 2400 },
  neon: { dim: 0.5, ms: 3600 },
  dancefloor: { dim: 0.6, ms: 1800, layers: ['floor'] },      // piastrelle luminose della pista da ballo
};
export const GATE_TILES = 5;      // una sbarra sbloccata si apre quando il giocatore è entro queste tile

// Fumetti degli NPC (scenes/npcs.js), a pixel grandi come quelli del personaggio.
export const EMOTES = {
  palette: { 0: '#3a3a50', 1: '#ffffff', 2: '#c2334d', 3: '#facc15', 4: '#3b82f6' },
  talk: ['.000000000.', '01111111110', '01111111110', '01101010110', '01111111110', '01111111110', '.000010000.', '....010....', '.....0.....'],
  alert: ['.0000000.', '011111110', '011121110', '011121110', '011121110', '011111110', '011121110', '.0001000.', '....0....'],
  heart: ['.000000000.', '01122122110', '01222222210', '01222222210', '01122222110', '01112221110', '01111211110', '.000010000.', '....010....', '.....0.....'],
  drop: ['.000000000.', '01111411110', '01114441110', '01144444110', '01144444110', '01114441110', '01111111110', '.000010000.', '....010....', '.....0.....'],   // imbarazzo
  music: ['.000000000.', '01111000010', '01111011010', '01111011010', '01110010010', '01110010010', '01111111110', '.000010000.', '....010....', '.....0.....'],
  sleep: ['.00000000000.', '0111111111110', '0100000111110', '0111101111110', '0111011000110', '0110111101110', '0100000000110', '0111111111110', '.00000100000.', '.....010.....', '......0......'],
  // attività da fare (scenes/pins.js)
  todo: ['..0000000..', '.033333330.', '03330003330', '03330003330', '03330003330', '03330003330', '03333333330', '03330003330', '.033000330.', '.033333330.', '..0333330..', '...03330...', '....030....', '.....0.....'],
};

// Uccelli (`fx` pigeons e crows; scenes/birds.js, logic/birds.js), distanze in px: count = quanti nell'area; scare = da quanto vicino
// scappano; far = quanto volano prima di sparire; awayMs = dopo quanto tornano, se il giocatore è oltre `calm`; speed in px/s.
// turn: true se il disegno in volo è di profilo, verso sinistra; false se è dall'alto, con la testa in su.
const BIRDS = { scare: 2.6 * TILE, far: 17 * TILE, calm: 7 * TILE, awayMs: [15_000, 35_000], speed: 7 * TILE };

// Effetti `fx` delle mappe (proprietà `kind`). Nessun effetto lampeggia più di 3 volte al secondo (RNF-9.1).
export const FX = {
  sparkle: { per100Tiles: 6, size: 3, color: 0xffffff, duration: 900 },
  pigeons: { ...BIRDS, image: 'anim_pigeon', w: 72, h: 48, count: 5, idle: [0, 5], fly: [6, 7, 8, 7], flyRate: 14, turn: false },
  crows: { ...BIRDS, image: 'anim_crow', w: 64, h: 64, count: 4, idle: [0, 5], fly: [6, 7, 8, 9, 10, 11], flyRate: 14, turn: true },
};
