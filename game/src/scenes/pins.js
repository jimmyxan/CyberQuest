// Segnaposto «!» nel mondo di gioco sopra le attività da fare (CLAUDE.md §6.7), come nella minimappa. Completata l'attività
// il segnaposto sparisce: la spunta resta solo nella minimappa e nella mappa.
import { ctx } from '../context.js';
import { MAPS } from '../config/assets.config.js';
import { EMOTES } from '../config/animations.config.js';
import { LAYER_DEPTH, REACH } from '../config/game.config.js';
import { activityMarkers } from '../logic/minimap.js';
import { isBriefed } from '../logic/story.js';
import { storyMarker } from './story.js';
import { tooEarly } from '../ui/alarm.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const BOB = 6, BOB_MS = 1500;                        // px e durata di un'oscillazione (RNF-9.1)
const OVER_DOOR = 10;                                // px della punta dentro la porta, così si capisce quale indica

export class Pins {
  constructor(scene) {
    this.scene = scene;
    const px = scene.charScale / 16, tall = scene.player.displayHeight;
    this.tex = `emote_todo_${px}`;
    if (!scene.textures.exists(this.tex)) scene.textures.generate(this.tex, { data: EMOTES.todo, pixelWidth: px, palette: EMOTES.palette });
    const inside = name => (MAPS.includes(name) ? scene.cache.tilemap.get(scene.keyOf(name))?.data : undefined);
    this.list = activityMarkers(scene.mapData, inside).map(m => {
      const door = scene.transitions.find(t => t.type === 'door' && m.x >= t.rect.x && m.x <= t.rect.x + t.rect.w && m.y >= t.rect.y && m.y <= t.rect.y + t.rect.h);
      // la punta tocca la porta disegnata; se l'edificio ha più porte, quella più vicina al giocatore
      const doors = door ? scene.transitions.filter(t => t.type === 'door' && t.p.targetMap === door.p.targetMap).flatMap(t => scene.doors.entrances(t.id)) : scene.doors.entrances(m.id);
      if (door && !doors.length) doors.push(door.rect);
      const at = doors.length ? doors.map(r => ({ x: r.x + r.w / 2, y: r.y + OVER_DOOR })) : [{ x: m.x, y: m.y - tall * 0.85 }];
      return { id: m.id, at, img: this.image(m.x) };
    });
    this.guest = this.image(0);                      // chi aspetta il giocatore (Mirtilla, chi guida il villaggio) o il Varco
  }

  image(x) { return this.scene.add.image(x, 0, this.tex).setOrigin(0.5, 1).setDepth(LAYER_DEPTH.above + 2); }

  // hidden: id dell'attività che ha già il fumetto d'azione (touch).
  update(hidden) {
    const { scene } = this, up = calm.matches ? 0 : Math.round((1 - Math.cos(scene.time.now / BOB_MS * Math.PI * 2)) * BOB / 2);
    const { player } = scene, far = a => Math.abs(a.x - player.x);
    const briefed = isBriefed(ctx.save, scene.village);
    for (const p of this.list) {
      const a = p.at.reduce((m, n) => (far(n) < far(m) ? n : m));
      p.img.setPosition(a.x, a.y - up).setVisible(briefed && !ctx.save.act[p.id] && !tooEarly(p.id) && p.id !== hidden);
    }
    const g = scene.mirtilla?.marker() ?? storyMarker();
    this.guest.setVisible(!!g && Math.hypot(g.x - player.x, g.y - player.y) > REACH);
    if (g) this.guest.setPosition(g.x, g.y - player.displayHeight * 0.85 - up);
  }
}
