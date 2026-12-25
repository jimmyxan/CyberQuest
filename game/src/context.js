// Stato condiviso: salvataggio, lingua, testi, notifiche, finestre aperte.
// Nessun import dall'interfaccia: chi deve reagire ascolta gli eventi (ctx.on).
import it from './data/it.js';
import en from './data/en.js';
import mapEn from './data/maptext.en.js';
import { format } from './logic/i18n.js';
import { store } from './logic/save.js';
import { push } from './logic/notifications.js';

const STRINGS = { it, en };
const events = new EventTarget();

export const ctx = {
  save: null,
  lang: 'it',                // lingua prima che esista un salvataggio (schermate iniziali)
  overlays: new Set(),       // finestre HTML aperte: 'dialog', 'phone', 'wardrobe', 'minigame', 'map'
  activity: null,            // id dell'attività aperta (minigames/index.js)
  saved: true,               // l'ultimo salvataggio è riuscito
  scene: null,               // scena della mappa attiva (WorldScene)

  get language() { return this.save?.lang ?? this.lang; },

  t(key, vars) {
    const s = STRINGS[this.language][key];
    if (s === undefined) console.warn('testo mancante:', key);
    return format(s ?? key, vars);
  },

  // Testo scritto in una mappa (sempre in italiano).
  mt(text) { return this.language === 'en' ? (mapEn[text] ?? text) : text; },

  // Se non riesce avvisa, una volta sola finché non torna a riuscire.
  persist() {
    if (!this.save) return;
    const ok = store(localStorage, this.save);
    if (!ok && this.saved) this.emit('saveError');
    this.saved = ok;
  },

  emit(name, detail) { events.dispatchEvent(new CustomEvent(name, { detail })); },
  on(name, fn) { events.addEventListener(name, e => fn(e.detail)); },

  // Nuova notifica sul telefono (se non è già arrivata). key/ref: vedi logic/notifications.js.
  notify(n) {
    const id = push(this.save, n);
    if (!id) return;
    this.persist();
    this.emit('notif', { id, ...this.save.notif[id] });
  },

  busy() { return this.overlays.size > 0; },
  open(name) { this.overlays.add(name); this.emit('overlays'); },
  close(name) { this.overlays.delete(name); this.emit('overlays'); },
};
