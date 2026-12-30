// Avvio: salvataggio, schermate iniziali, interfaccia, poi Phaser.
// Parametri di debug (CLAUDE.md §6.9): ?reset, ?lang=it|en, ?map=<nome>, ?debug, ?alarm, ?mirtilla.
import { ctx } from './context.js';
import { MAPS, PLAYER_SKINS } from './config/assets.config.js';
import { createGame, STORY } from './config/game.config.js';
import { load, newSave, LANGS, SAVE_KEY } from './logic/save.js';
import { WorldScene } from './scenes/WorldScene.js';
import { input, initInput, applyMode } from './ui/input.js';
import { fillTexts } from './ui/dom.js';
import { initDialog, next as dialogNext, close as dialogClose } from './ui/dialog.js';
import { initPhone, togglePhone, closePhone, phoneNav, openNewestBanner } from './ui/phone.js';
import { initWardrobe, closeWardrobe } from './ui/wardrobe.js';
import { initMap, toggleMap, closeMap } from './ui/minimap.js';
import { cancelVarco } from './ui/varco.js';
import { initAudio } from './ui/audio.js';
import { runStart } from './ui/start.js';
import { MINIGAMES } from './minigames/index.js';
import { initScreen } from './ui/screen.js';
import { startAlarm } from './ui/alarm.js';
import { initTour } from './scenes/tutorial.js';
import { hurryMirtilla } from './scenes/mirtilla.js';

const q = new URLSearchParams(location.search);
if (q.has('reset')) {
  localStorage.removeItem(SAVE_KEY);
  q.delete('reset');                       // una volta sola: ricaricando la pagina i progressi restano
  history.replaceState(null, '', `?${q}`);
}
const qLang = LANGS.includes(q.get('lang')) ? q.get('lang') : null;
if (qLang) ctx.lang = qLang;

fillTexts();
initInput();
initScreen();
initAudio();
applyMode('auto');

let { save, corrupt } = load(localStorage);
if (!save) {
  const { lang, nick } = await runStart({ corrupt, skipLang: !!qLang });
  save = newSave({ lang, nick, skin: PLAYER_SKINS[0] });
}
if (qLang) save.lang = qLang;
if (!PLAYER_SKINS.includes(save.skin)) save.skin = PLAYER_SKINS[0];
ctx.save = save;
ctx.persist();

fillTexts();
applyMode(save.ctrl);
initDialog();
initPhone();
initWardrobe();
initMap();
initTour();

// Tasti e pulsanti touch -> chi deve rispondere.
input.on('action', code => {
  if (ctx.overlays.has('dialog')) dialogNext();
  else if (ctx.overlays.has('varco')) { if (code === 'KeyE') document.activeElement.click(); }     // Invio e Spazio premono da soli il pulsante
  else if (code === 'Space' && !ctx.busy() && openNewestBanner()) return;     // Spazio apre la notifica a schermo
  else if (!ctx.busy()) ctx.scene?.interact();
});
input.on('tap', ({ x, y }) => { if (!ctx.busy()) ctx.scene?.tapAt(x, y); });    // tocca e vai
input.on('hit', () => { if (!ctx.busy()) ctx.scene?.attack(); });
input.on('phone', togglePhone);
input.on('map', toggleMap);
input.on('nav', dir => phoneNav(dir, document.getElementById(['dialog', 'varco'].find(o => ctx.overlays.has(o)) ?? 'phone')));
input.on('back', () => {
  if (ctx.overlays.has('dialog')) dialogClose();
  else if (ctx.overlays.has('varco')) cancelVarco();
  else if (ctx.overlays.has('wardrobe')) closeWardrobe();
  else if (ctx.overlays.has('map')) closeMap();
  else if (ctx.overlays.has('phone')) closePhone();
});

// ?debug: N manda una notifica di prova; Shift+N una che avvia un'attività di prova (resta a schermo, come la 2FA);
// Alt+N una che avvia un'attività che va in errore, per provare il recupero (minigames/index.js).
if (q.has('debug')) {
  const legend = document.getElementById('legend');
  legend.dataset.t = 'legend.debug';
  legend.textContent = ctx.t('legend.debug');
  MINIGAMES.debug_test = async c => confirm(c.t('debug.confirm'));
  MINIGAMES.debug_fail = async () => { throw new Error('errore di prova'); };
  addEventListener('keydown', e => {
    if (e.code !== 'KeyN' || e.repeat || e.target.closest?.('input')) return;
    const n = String(Object.keys(ctx.save.notif).filter(k => k.startsWith('debug')).length + 1);
    const action = e.altKey ? 'debug_fail' : e.shiftKey ? 'debug_test' : null;
    ctx.notify(action ? { key: 'debugact', ref: n, action } : { key: 'debug', ref: n });
  });
}

let map = q.get('map');
if (map && !MAPS.includes(map)) { console.warn(`?map=${map}: mappa non in MAPS`); map = null; }
let spawn = 'default';
if (!map && MAPS.includes(save.place.map)) ({ map, spawn } = save.place);      // si riprende da dove si era
if (!map) ({ map, spawn } = STORY.start);                                      // partita nuova

const game = createGame('game');
if (q.has('alarm')) startAlarm(true);        // ?alarm: fa partire subito l'allarme di Red Hat
if (q.has('mirtilla')) hurryMirtilla();      // ?mirtilla: Mirtilla (a Red Hat Ghost) arriva dopo un secondo
game.scene.add('world', WorldScene, true, { map, spawn });
