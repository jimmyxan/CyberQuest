// Salvataggio: un solo oggetto JSON in localStorage (CLAUDE.md §6.5). Niente Phaser, niente DOM:
// lo storage arriva come parametro (localStorage nel gioco, un oggetto finto nei test).

import { STAGES, storyFrom } from './story.js';

export const SAVE_KEY = 'cyberquest_save';
export const SAVE_VERSION = 1;
export const LANGS = ['it', 'en'];
export const CONTROL_MODES = ['auto', 'touch', 'keyboard'];
export const MINIMAP_SIZES = ['off', 'small', 'medium', 'large'];
export const MOVE_MODES = ['stick', 'tap'];
export const VOLUMES = [0, 0.25, 0.5, 0.75, 1];
export const HANDS = ['right', 'left'];
export const NICK_RE = /^[A-Za-z0-9_]{3,16}$/;

export const isValidNick = nick => typeof nick === 'string' && NICK_RE.test(nick);

export function newSave({ lang, nick, skin }) {
  return {
    v: SAVE_VERSION,
    lang, nick, skin,
    ctrl: 'auto',              // modalità dei controlli: auto, touch, keyboard
    minimap: 'medium',         // minimappa: off (nascosta), small, medium, large
    move: 'stick',             // movimento touch: stick (joystick), tap (tocca e vai)
    hand: 'right',             // comandi touch: right (joystick a sinistra), left (mancini, scambiati)
    music: 1,                  // volume della musica, uno di VOLUMES (0 = spenta)
    sound: 1,                  // volume di effetti e voci degli NPC
    place: { map: '', spawn: '' },   // ultima mappa e punto di arrivo: da lì riprende la partita
    tour: false,               // tutorial iniziale finito o saltato
    story: STAGES[0],          // punto della storia: '<villaggio>:meet|tasks|go' o 'end' (logic/story.js)
    act: {},                   // id attività -> true se completata
    sqli: {},                  // SQL injection: { part: 1 } = difesa raggiunta (2 nei salvataggi del 25–27/12/2026: vale come 1)
    bhEthics: false,           // avviso etico del Black Hat già visto. #TODO: l'avviso non esiste ancora
    talked: {},                // "<mappa>:<nome NPC>" -> true
    ency: { unlocked: [], read: [] },   // id delle voci dell'Enciclopedia
    notif: {},                 // id notifica -> { at, read, key, ref, action? }
  };
}

// Il tutorial iniziale si mostra una volta sola, a chi non l'ha finito né saltato e non ha ancora completato attività.
export const needsTour = save => !save.tour && !Object.keys(save.act).length;

const isObj = x => x !== null && typeof x === 'object' && !Array.isArray(x);

// Porta un salvataggio letto da una versione precedente a SAVE_VERSION. null = non riconosciuto.
export function migrate(raw) {
  if (!isObj(raw) || !Number.isInteger(raw.v) || raw.v < 1 || raw.v > SAVE_VERSION) return null;
  const s = raw;
  // Esempio per la prossima versione: if (s.v === 1) { s.nuovoCampo = ...; s.v = 2; }
  if (!LANGS.includes(s.lang) || !isValidNick(s.nick)) return null;
  const base = newSave(s), known = STAGES.includes(s.story);
  for (const k of Object.keys(base)) {
    if (s[k] === undefined || typeof s[k] !== typeof base[k] || isObj(base[k]) !== isObj(s[k])) s[k] = base[k];
  }
  if (!known) s.story = storyFrom(s, s.place.map);
  if (!Array.isArray(s.ency.unlocked) || !Array.isArray(s.ency.read)) s.ency = base.ency;
  if (!CONTROL_MODES.includes(s.ctrl)) s.ctrl = 'auto';
  if (!MINIMAP_SIZES.includes(s.minimap)) s.minimap = base.minimap;
  if (!MOVE_MODES.includes(s.move)) s.move = base.move;
  if (!HANDS.includes(s.hand)) s.hand = base.hand;
  for (const k of ['music', 'sound']) if (!VOLUMES.includes(s[k])) s[k] = base[k];
  return s;
}

// { save, corrupt }: save null se non c'è o non è valido; corrupt true se c'era qualcosa di illeggibile (RNF-5.4).
export function load(storage) {
  let text;
  try { text = storage.getItem(SAVE_KEY); } catch { return { save: null, corrupt: false }; }
  if (text == null) return { save: null, corrupt: false };
  let save = null;
  try { save = migrate(JSON.parse(text)); } catch { /* JSON non valido */ }
  return { save, corrupt: !save };
}

export function store(storage, save) {
  try { storage.setItem(SAVE_KEY, JSON.stringify(save)); return true; } catch { return false; }
}
