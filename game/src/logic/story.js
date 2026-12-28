// Trama (docs/storia.md): a che punto è la storia e dove si può andare con il Varco. Niente Phaser, niente DOM.
// save.story = '<villaggio>:<fase>' oppure 'end'. In ogni villaggio le fasi sono tre:
//   meet = bisogna ancora parlare con chi lo guida (Ada, Trevor, Joel, Price)
//   tasks = le sfide; fatte quelle richieste (progress.js, UNLOCK_SHARE) si torna da lui
//   go = il Varco è pronto a partire
import { VILLAGES, ACTIVITIES, isEnough, villageOf } from './progress.js';

export const STAGES = [...VILLAGES.flatMap(v => ['meet', 'tasks', 'go'].map(p => `${v}:${p}`)), 'end'];

export const isFree = save => save.story === 'end';                 // storia finita: si viaggia avanti e indietro
export const storyVillage = save => (isFree(save) ? null : save.story.split(':')[0]);
export const phase = save => (isFree(save) ? null : save.story.split(':')[1]);
const reached = save => (isFree(save) ? VILLAGES.length : VILLAGES.indexOf(storyVillage(save)));

// La storia va solo avanti.
export function advance(save, stage) {
  if (STAGES.indexOf(stage) > STAGES.indexOf(save.story)) save.story = stage;
}

// Bisogna tornare da chi guida il villaggio?
export const reportBack = save => phase(save) === 'tasks' && isEnough(save, storyVillage(save));

// Le sfide di un villaggio si segnano sulla mappa solo dopo che qualcuno le ha affidate.
export const isBriefed = (save, village) => reached(save) > VILLAGES.indexOf(village) || (storyVillage(save) === village && phase(save) !== 'meet');

// Villaggi in cui il Varco può portare da `village`: { prev, next }, null dove non si può.
// Durante la storia solo avanti, e solo quando è il momento; finita la storia, avanti e indietro.
export function trips(save, village) {
  const i = VILLAGES.indexOf(village), next = VILLAGES[i + 1] ?? null, prev = VILLAGES[i - 1] ?? null;
  if (isFree(save)) return { prev, next };
  return { prev: null, next: reached(save) > i || (storyVillage(save) === village && phase(save) === 'go') ? next : null };
}

// Salvataggi di prima della storia: si riprende dal villaggio più avanti fra quelli in cui si è giocato.
export function storyFrom(save, map = '') {
  if (ACTIVITIES.redhat.every(id => save.act[id])) return 'end';
  const i = Math.max(0, VILLAGES.indexOf(map), ...Object.keys(save.act).map(id => VILLAGES.indexOf(villageOf(id))));
  return `${VILLAGES[i]}:${i === 0 && (save.tour || Object.keys(save.act).length) ? 'tasks' : 'meet'}`;
}
