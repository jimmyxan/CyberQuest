// Prossima sfida: l'obiettivo che resta a schermo quando non ce n'è uno più urgente (CLAUDE.md §6.7).
import { ctx } from '../context.js';
import { VILLAGES, missing, villageOf } from '../logic/progress.js';
import { isPlayable } from '../minigames/index.js';
import { tourStep } from '../scenes/tutorial.js';
import { objective } from './hud.js';

const todo = id => !ctx.save.act[id] && isPlayable(id);
// Dentro un edificio: la sfida che è lì, se è ancora da fare.
const here = () => (ctx.scene && ctx.scene.mapName !== ctx.scene.village ? ctx.scene.points?.find(p => p.type === 'activity' && todo(p.id))?.id : undefined);

// Sfida da fare adesso: quella dell'edificio in cui si è, poi quelle del villaggio, poi degli altri villaggi in ordine.
export const nextUp = () => here() ?? [ctx.scene?.village, ...VILLAGES].filter(Boolean).flatMap(v => missing(ctx.save, v)).find(isPlayable);

// Chiamata dalla scena quando una mappa è pronta, e quando cambia ciò che resta da fare.
export function refreshQuest() {
  const id = ctx.scene && !tourStep() && nextUp();
  if (!id) return objective(null, false, 'next');
  if (id === here()) return objective(`goal.${id}`, false, 'next');
  const village = villageOf(id);
  objective(village === ctx.scene.village ? `quest.${id}` : `quest.travel.${village}`, false, 'next');
}
for (const e of ['activity', 'activityError', 'tour']) ctx.on(e, refreshQuest);
