// Mirtilla e la sfida di phishing del villaggio (CLAUDE.md §6.7, docs/phishing_mirtilla.md).
// Arriva correndo da fuori schermo dopo un po' di esplorazione libera, segue il giocatore finché non le parla e gli apre
// la sua posta. Chi esce dalla sfida la ritrova dove l'ha lasciata; superata la sfida resta nel villaggio per ripassare.
// Nessun campo nel salvataggio, oltre all'attività completata: dopo una ricarica arriva di nuovo.
import { ctx } from '../context.js';
import { TILE, PHISHING_NPC } from '../config/assets.config.js';
import { MIRTILLA, REACH, charDepth } from '../config/game.config.js';
import { prop, typeOf, objectLayer } from '../logic/tiled.js';
import { splitLines } from '../logic/i18n.js';
import { phishingOf } from '../logic/progress.js';
import { routeGrid, findRoute } from '../logic/route.js';
import { approachTile, nearTile, delay } from '../logic/mirtilla.js';
import { startActivity, isPlayable } from '../minigames/index.js';
import { alarmOn } from '../ui/alarm.js';
import { say } from '../ui/dialog.js';
import { tourStep } from './tutorial.js';
import { objective } from '../ui/hud.js';

const wait = {};                 // villaggio -> ms di esplorazione libera prima che arrivi, conservati tra una mappa e l'altra
let hurry = false;
export const hurryMirtilla = () => { hurry = true; };

export const tileOf = s => ({ x: Math.floor(s.x / TILE), y: Math.floor((s.y - 1) / TILE) });
export const feet = t => ({ x: (t.x + 0.5) * TILE, y: (t.y + 0.85) * TILE });
const same = (a, b) => a && a.x === b.x && a.y === b.y;

export class Mirtilla {
  constructor(scene) {
    this.scene = scene;
    this.village = scene.village;
    this.id = phishingOf(this.village);
    this.state = 'away';                                       // away, coming, waiting (uscito dalla sfida), done
    this.outdoor = scene.mapName === this.village;             // negli interni non entra
    wait[this.village] ??= hurry ? 1000 : delay(MIRTILLA.firstMs);
    objective(null);
    if (this.outdoor && ctx.save.act[this.id]) { this.state = 'done'; this.appear(this.home()); }
    scene.events.once('shutdown', () => objective(null));
  }

  get grid() { return (this._grid ??= routeGrid(this.scene.mapData, 1)); }

  // Dove sta a sfida superata: il punto `phishingNpc` della mappa, o qualche passo dentro l'ingresso.
  home() {
    const spawns = objectLayer(this.scene.mapData, 'spawn');
    const point = spawns.find(o => typeOf(o) === 'point' && o.name === 'phishingNpc');
    if (point) return { x: point.x, y: point.y };
    const at = id => spawns.find(o => typeOf(o) === 'player' && prop(o, 'id') === id);
    return feet(nearTile(this.grid, tileOf(at('entrance') ?? at('default')), MIRTILLA.homeTiles));
  }

  appear({ x, y }) {
    this.npc = this.scene.addNpc({ key: 'phishingNpc', name: ctx.t('mirtilla.name'), sprite: PHISHING_NPC.sprite, x, y,
      p: { gender: PHISHING_NPC.gender, story: true }, mirtilla: true });
    this.path = [];
    this.goal = null;
  }

  // Per la mappa: dov'è, finché ha bisogno del giocatore.
  marker() { return this.npc && this.state !== 'done' ? { x: this.npc.s.x, y: this.npc.s.y, name: this.npc.name } : null; }

  update(dt) {
    if (!this.outdoor || !this.village) return;
    const s = this.npc?.s;
    if (this.state === 'done' || this.state === 'waiting') this.stand();
    if (this.state === 'done') return;
    if (alarmOn()) return this.leave();                        // l'allarme ha la precedenza: torna dopo
    if (ctx.busy()) { if (s) this.stand(); return; }
    if (this.state === 'coming') return this.follow(dt);
    if (this.state === 'away' && !tourStep() && isPlayable(this.id) && (wait[this.village] -= dt) <= 0) this.arrive();
  }

  entry() {
    const v = this.scene.cameras.main.worldView, m = TILE;     // una tile di margine: compare davvero fuori dallo schermo
    const t = approachTile(this.grid, tileOf(this.scene.player),
      (x, y) => (x + 1) * TILE > v.x - m && x * TILE < v.right + m && (y + 1) * TILE > v.y - m && (y - 1) * TILE < v.bottom + m);
    return t && feet(t);
  }

  arrive() {
    const from = this.entry();
    if (!from) { wait[this.village] = 1000; return; }          // giocatore chiuso in un angolo: riprova tra poco
    wait[this.village] = delay(MIRTILLA.againMs);              // se cambia mappa senza ascoltarla, torna presto
    this.state = 'coming';
    this.appear(from);
    objective('objective.mirtilla.coming');
  }

  leave() {
    if (!this.npc) return;
    const { npc, scene } = this;
    scene.npcs.splice(scene.npcs.indexOf(npc), 1);
    scene.tweens.add({ targets: npc.s, alpha: 0, duration: 300, onComplete: () => npc.s.destroy() });
    this.npc = null;
    this.state = 'away';
    objective(null);
  }

  stand() {
    const { s } = this.npc, p = this.scene.player, dx = p.x - s.x, dy = p.y - s.y;
    if (Math.hypot(dx, dy) < REACH * 3) s.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    this.scene.play(s, 'idle');
  }

  // Cammina lungo il percorso verso il giocatore, ricalcolato quando lui cambia tile. Non usa i collider: le tile del
  // percorso sono già libere. Si ferma a un passo da lui e riparte se si allontana.
  follow(dt) {
    const { s } = this.npc, { scene } = this, p = scene.player;
    const gap = Math.hypot(p.x - s.x, p.y - s.y);
    if (gap <= TILE || (this.near && gap <= REACH)) {
      if (!this.near) objective('objective.mirtilla.listen');
      this.near = true;
      return this.stand();
    }
    this.near = false;
    const goal = tileOf(p);
    if (!same(this.goal, goal)) {
      this.goal = goal;
      this.path = findRoute(this.grid, tileOf(s), goal, 1)?.slice(1) ?? [];
      if (this.path.length > MIRTILLA.lostTiles) {             // rimasta troppo indietro: rientra da più vicino
        const from = this.entry();
        if (from) { s.setPosition(from.x, from.y); this.goal = null; return; }
      }
    }
    let step = (this.path.length > MIRTILLA.farTiles ? MIRTILLA.far : MIRTILLA.speed) * TILE * dt / 1000;
    while (step > 0) {
      // ultimo tratto, o nessun percorso (es. vegetazione appena rotta): dritta verso il giocatore
      const last = this.path.length <= 1, to = last ? { x: p.x, y: p.y } : feet(this.path[0]);
      const dx = to.x - s.x, dy = to.y - s.y, d = Math.hypot(dx, dy);
      if (d > 1) s.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      if (d > step || last) { const k = Math.min(1, step / (d || 1)); s.setPosition(s.x + dx * k, s.y + dy * k); break; }
      s.setPosition(to.x, to.y);
      this.path.shift();
      step -= d;
    }
    s.setDepth(charDepth(s.y, scene.H));
    scene.play(s, 'walk');
  }

  // Dialogo, sfida, ringraziamenti. 'quest' tiene occupato il gioco anche tra una finestra e l'altra.
  async talk() {
    const { scene, npc } = this, first = !ctx.save.act[this.id];
    const speak = (key, vars) => say({ name: npc.name, lines: splitLines(ctx.t(key, vars)), face: scene.face(npc.s.charName) });
    const nick = ctx.save.nick;
    ctx.open('quest');
    try {
      scene.greet(npc);
      if (first) objective('objective.mirtilla.listen');
      await speak(first ? `mirtilla.ask.${this.village}` : 'mirtilla.again', { nick });
      if (first) objective('objective.mirtilla.help');
      const ok = await startActivity(this.id);
      if (!first) return;
      if (!ok) {
        this.state = 'waiting';
        await speak('mirtilla.wait');
        objective('objective.mirtilla.back');
        return;
      }
      this.state = 'done';
      objective('objective.mirtilla.help', true);
      await speak(`mirtilla.thanks.${this.village}`);
    } finally { ctx.close('quest'); }
  }
}
