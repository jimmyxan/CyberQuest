// Prossimo passo della storia o prossima sfida: l'obiettivo che resta a schermo quando non ce n'è uno più urgente (CLAUDE.md §6.7).
import { ctx } from '../context.js';
import { VILLAGES, SURPRISES, dueSurprise, missing, phishingOf, villageOf } from '../logic/progress.js';
import { phase, reportBack, storyVillage } from '../logic/story.js';
import { newPace, pause, tick } from '../logic/pace.js';
import { isPlayable } from '../minigames/index.js';
import { tourStep } from '../scenes/tutorial.js';
import { guestDue } from '../scenes/mirtilla.js';
import { storyGoal } from '../scenes/story.js';
import { objective } from './hud.js';
import { alarmOn, alarmPending, tooEarly } from './alarm.js';
import { ALARM, PACE } from '../config/game.config.js';

const todo = id => !ctx.save.act[id] && isPlayable(id);
// Dentro un edificio: la sfida che è lì, se è ancora da fare.
const here = () => (ctx.scene && ctx.scene.mapName !== ctx.scene.village ? ctx.scene.points?.find(p => p.type === 'activity' && todo(p.id) && !tooEarly(p.id))?.id : undefined);

// Aspettando l'allarme non c'è niente da fare: null, non le sfide degli altri villaggi.
const after = id => (id && tooEarly(id) ? null : id);
// Sfida da fare adesso: con l'allarme di Red Hat quella che lo spegne; poi Mirtilla o Ghost, se è il loro momento; altrimenti quella dell'edificio in cui si è, poi quelle del villaggio, poi degli altri villaggi in ordine.
export const nextUp = () => (alarmOn() && todo(ALARM.activity) ? ALARM.activity : null) ?? (guestDue(ctx.scene?.village) ? phishingOf(ctx.scene.village) : null) ?? here()
  ?? after([ctx.scene?.village, ...VILLAGES].filter(Boolean).flatMap(v => missing(ctx.save, v)).find(id => isPlayable(id) && !SURPRISES[id]));

// Fra una missione e l'altra si respira: finita una, l'obiettivo della prossima compare dopo una pausa (PACE).
const pace = newPace();
export const resting = () => pace.rest > 0;

// Chiamata dalla scena a ogni frame. Il tempo passa solo esplorando liberamente.
export function questUpdate(dt) {
  if (ctx.busy() || tourStep() || alarmOn() || ctx.scene?.mirtilla.state === 'coming') return;
  const due = dueSurprise(ctx.save, isPlayable);
  if (due && !resting() && pace.surprise === Infinity) pause(pace, due, PACE);      // partita ricaricata prima che l'evento finisse
  const now = tick(pace, dt);
  if (now === 'surprise' && due) ctx.emit('surprise', due.notif);
  if (now) refreshQuest();
}

// Chiamata dalla scena quando una mappa è pronta, e quando cambia ciò che resta da fare.
export function refreshQuest() {
  if ((resting() || alarmPending()) && !alarmOn()) return objective(null, false, 'next');
  // sfide sufficienti: chi guida il villaggio richiama il giocatore (una volta sola: ctx.notify non ripete)
  if (ctx.scene && reportBack(ctx.save)) ctx.notify({ key: 'back', ref: storyVillage(ctx.save) });
  const step = ctx.scene && !tourStep() && !alarmOn() && storyGoal();
  if (step) return objective(step, false, 'next');
  const id = ctx.scene && !tourStep() && nextUp();
  if (!id) return objective(null, false, 'next');
  if (id === here()) return objective(`goal.${id}`, false, 'next');
  const village = villageOf(id);
  objective(village === ctx.scene.village ? `quest.${id}` : `quest.travel.${village}`, false, 'next');
}
ctx.on('activity', () => pause(pace, dueSurprise(ctx.save, isPlayable), PACE));
ctx.on('activityError', () => { pace.rest = 0; });
// Ricevute le sfide si respira; «vai al Varco» invece è la stessa missione, e si vede subito.
ctx.on('story', () => { if (tourStep()) return; if (phase(ctx.save) === 'tasks') pause(pace, dueSurprise(ctx.save, isPlayable), PACE); else pace.rest = 0; });
for (const e of ['alarm', 'activity', 'activityError', 'tour', 'story']) ctx.on(e, refreshQuest);
