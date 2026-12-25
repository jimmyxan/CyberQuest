// Tutorial iniziale: la chiamata di Ada (CLAUDE.md §6.7, docs/tutorial_iniziale.md).
// Un passo alla volta, ognuno completato facendo davvero la cosa. Si vede una volta sola per salvataggio; il passo in
// corso sta solo in memoria, quindi chi ricarica a metà ricomincia dall'inizio (logic/save.js, needsTour).
import { ctx } from '../context.js';
import { TOUR, REACH } from '../config/game.config.js';
import { needsTour } from '../logic/save.js';
import { splitLines } from '../logic/i18n.js';
import { input } from '../ui/input.js';
import { say } from '../ui/dialog.js';
import { objective } from '../ui/hud.js';
import { $ } from '../ui/dom.js';

const RING_MS = 2000;            // dall'ingresso nel villaggio allo squillo
const NEXT_MS = 1200;            // quanto resta la spunta prima dell'obiettivo successivo
const NOTIF = 'tour:';           // id della notifica con il messaggio di Ada
const BY_MODE = ['phone', 'talk', 'map', 'settings', 'ada', 'ency'];       // passi con testi diversi per tastiera e touch

let step = null;                 // phone, go, talk, map, settings, ada, activity, ency; null = nessun tutorial
let seen = false;                // la cosa da guardare è stata aperta: il passo si completa quando la finestra si chiude
let timer = 0;

// Fuori dal villaggio del tutorial (es. Black Hat) è in pausa; nei suoi edifici valgono solo i passi della sfida, che è lì dentro.
const inVillage = () => ctx.scene?.village === TOUR.village;
export const tourStep = () => (ctx.scene?.mapName === TOUR.village || (inVillage() && ['activity', 'ency'].includes(step)) ? step : null);

const key = s => `tour.${s}${BY_MODE.includes(s) ? `.${input.mode}` : ''}`;
const ada = () => ctx.scene.npcs.find(n => n.key === TOUR.npc);
const adaSays = k => say({ name: TOUR.npc, lines: splitLines(ctx.t(k, { nick: ctx.save.nick })), face: ada() && ctx.scene.face(ada().s.charName) });     // negli edifici Ada non c'è: solo il nome

function show() {
  if (!tourStep()) { delete document.body.dataset.tour; return; }
  document.body.dataset.tour = step === 'map' && seen ? 'mapdone' : step;     // il CSS mette in evidenza l'elemento da usare
  objective(key(step));
}

function to(next) {
  objective(key(step), true);
  step = next;
  seen = false;
  document.body.dataset.tour = step;
  clearTimeout(timer);
  timer = setTimeout(show, NEXT_MS);
}

function finish() {
  step = null;
  clearTimeout(timer);
  delete document.body.dataset.tour;
  ctx.save.tour = true;
  ctx.persist();
  ctx.emit('tour');
}

// Chiamata dalla scena quando una mappa è pronta: avvia il tutorial o ne rimette a schermo l'obiettivo.
export function tourReady(scene) {
  clearTimeout(timer);
  if (step || scene.mapName !== TOUR.village || !needsTour(ctx.save)) return show();
  step = 'phone';
  delete ctx.save.notif[NOTIF];                         // ricominciato dopo una ricarica: il telefono squilla di nuovo
  timer = setTimeout(() => { ctx.notify({ key: 'tour' }); show(); }, RING_MS);
}

// Chiamata dalla scena a ogni frame: Ada raggiunta?
export function tourUpdate({ player }) {
  if (tourStep() !== 'go') return;
  const { s } = ada();
  if (Math.hypot(s.x - player.x, s.y - player.y) <= REACH) to('talk');
}

// Dialogo con Ada durante il tutorial; false = nessun tutorial, vale il dialogo della mappa.
export async function tourTalk() {
  if (!tourStep()) return false;
  if (step !== 'go' && step !== 'talk') { await say({ name: TOUR.npc, lines: [ctx.t(key(step))], face: ctx.scene.face(ada().s.charName) }); return true; }
  await adaSays('tour.say.intro');
  if (step === 'go' || step === 'talk') to('map');      // non se nel frattempo è stato saltato
  return true;
}

// Meta del percorso sulla minimappa (px), o null. markers = attività della mappa, anche dietro le porte (activityMarkers).
export function tourTarget(markers) {
  const s = tourStep();
  if (s === 'go' || s === 'talk') return ada().s;
  return s === 'activity' ? markers.find(m => m.id === TOUR.activity) ?? null : null;
}

// Segnaposto di Ada finché il giocatore deve raggiungerla.
export const tourMarker = () => (['go', 'talk'].includes(tourStep()) ? { x: ada().s.x, y: ada().s.y, name: TOUR.npc } : null);

// ---------- cosa completa i passi ----------
ctx.on('view', ({ view, arg }) => {                     // schermata del telefono aperta
  const s = tourStep();
  if ((s === 'phone' && view === 'notifItem' && arg === NOTIF) || (s === 'settings' && view === 'settings') || (s === 'ency' && view === 'entry')) seen = true;
});
ctx.on('chat', () => { if (tourStep() === 'ada') seen = true; });      // fatta una domanda ad Ada
ctx.on('mapzoom', () => {
  if (tourStep() !== 'map') return;
  seen = true;
  document.body.dataset.tour = 'mapdone';               // il suggerimento nella mappa diventa «chiudi»
});
ctx.on('overlays', async () => {
  if (!seen || ctx.busy() || !tourStep()) return;
  seen = false;
  if (step === 'phone') to('go');
  else if (step === 'map') { to('settings'); adaSays('tour.say.settings'); }
  else if (step === 'settings') { to('ada'); adaSays('tour.say.ada'); }
  else if (step === 'ada') { to('activity'); adaSays('tour.say.activity'); }
  else if (step === 'ency') {
    objective(key('ency'), true);
    await adaSays('tour.say.end');
    if (step) finish();
  }
});
// Prima attività completata, qualunque sia: resta da vedere la sua voce nell'Enciclopedia.
ctx.on('activity', () => {
  if (!step) return;
  if (inVillage()) { if (step !== 'ency') to('ency'); } else finish();
});

export function initTour() {
  $('objective').querySelector('.oskip').addEventListener('click', () => { if (step) finish(); objective(null); });
}
