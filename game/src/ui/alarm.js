// Allarme di Red Hat sulla mappa: bordo rosso che pulsa (sirena) e countdown in alto al centro (CLAUDE.md §6.7).
// Parte ALARM.delaySeconds dopo il completamento delle attività di ALARM.after, o entrando nel villaggio se dovrebbe
// già suonare; si spegne al completamento di ALARM.activity, che riceve lo stesso countdown (alarmTimer).
import { ctx } from '../context.js';
import { ALARM, STORY } from '../config/game.config.js';
import * as A from '../logic/alarm.js';
import { $ } from './dom.js';
import { say } from './dialog.js';
import { toast } from './hud.js';
import { setAlarm } from './audio.js';

const TICK_MS = 250, RETRY_MS = 1000;
let alarm = null, interval = 0, lastMin = null, pending = 0;

// Timer da passare al minigioco, o undefined se l'allarme non suona (il minigioco usa allora il suo).
export const alarmTimer = () => (alarm ? A.timer(alarm) : undefined);
export const alarmOn = () => !!alarm;
export const alarmPending = () => !!pending;      // sta per partire
// La sfida dell'allarme prima che suoni: non si avvia, non si segna sulla mappa e il suo edificio è chiuso. Completata, si può rigiocare.
export const tooEarly = id => id === ALARM.activity && !alarm && !ctx.save.act[id];

function tick() {
  const ms = A.left(alarm, Date.now()), over = ms <= 0, label = ctx.t(over ? 'alarm.over' : 'alarm.left');
  const box = $('countdown');
  box.classList.toggle('over', over);
  box.querySelector('.tl').textContent = label;
  box.querySelector('.tv').textContent = A.fmt(ms);
  // ai lettori di schermo una volta al minuto, non ogni secondo
  const min = Math.ceil(ms / 60000);
  if (min !== lastMin) { lastMin = min; $('alarm-live').textContent = `${label} ${A.fmt(ms)}`; }
}

// force: solo per ?alarm (debug), parte anche se le condizioni non ci sono.
// Mentre aspetta il ritardo (pending) non parte nemmeno entrando nel villaggio.
export function startAlarm(force = false) {
  if (force) { clearTimeout(pending); pending = 0; }
  if (alarm || pending || !(force || A.shouldStart(ctx.save, ALARM))) return;
  alarm = A.start(Date.now(), ALARM.seconds);
  document.body.classList.add('alarm');
  $('alarm').hidden = $('countdown').hidden = false;
  setAlarm(true);
  tick();
  interval = setInterval(tick, TICK_MS);
  ctx.emit('alarm');                                      // l'obiettivo cambia (ui/quest.js)
  ctx.notify({ key: 'alarm', ref: ALARM.activity });
  say({ name: ctx.t('alarm.who'), lines: ctx.t('alarm.lines').split('|'), voice: { g: 'm', id: STORY.host[ALARM.village] } });
}

// Ritardo dopo le attività di ALARM.after; se allo scadere c'è una finestra aperta, riprova appena si chiude.
function schedule() {
  if (alarm || pending) return;
  const fire = () => {
    if (ctx.busy()) { pending = setTimeout(fire, RETRY_MS); return; }
    pending = 0;
    startAlarm();
  };
  pending = setTimeout(fire, ALARM.delaySeconds * 1000);
}

function stopAlarm() {
  clearTimeout(pending);
  pending = 0;
  if (!alarm) return;
  clearInterval(interval);
  alarm = lastMin = null;
  setAlarm(false);
  document.body.classList.remove('alarm');
  $('alarm').hidden = $('countdown').hidden = true;
  $('alarm-live').textContent = '';
  toast(ctx.t('alarm.end'));
}

ctx.on('activity', id => {
  if (id === ALARM.activity) stopAlarm();
  else if (ALARM.after.includes(id) && A.shouldStart(ctx.save, ALARM)) schedule();
});
