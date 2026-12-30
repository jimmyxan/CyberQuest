// Mirtilla (White Hat) e Capitano Ghost (Red Hat) con la loro sfida di phishing: CLAUDE.md §6.7, docs/phishing_mirtilla.md. Chi è lo dice PHISHING_NPC.
// Fatte GUEST_AFTER sfide del villaggio, le altre aspettano la sua: arriva correndo da fuori schermo dopo un po' di esplorazione
// libera, o subito se il giocatore prova un'altra sfida, segue il giocatore finché non le parla e gli apre
// la sua posta. Chi esce dalla sfida la ritrova dove l'ha lasciata; superata la sfida ringrazia e scompare.
// Nessun campo nel salvataggio, oltre all'attività completata: dopo una ricarica arriva di nuovo.
import { ctx } from '../context.js';
import { TILE, PHISHING_NPC } from '../config/assets.config.js';
import { MIRTILLA, PACE, REACH, charDepth } from '../config/game.config.js';
import { splitLines } from '../logic/i18n.js';
import { isGuestTime, phishingOf } from '../logic/progress.js';
import { isBriefed } from '../logic/story.js';
import { routeGrid, findRoute } from '../logic/route.js';
import { approachTile, delay } from '../logic/mirtilla.js';
import { startActivity, isPlayable } from '../minigames/index.js';
import { alarmOn } from '../ui/alarm.js';
import { say } from '../ui/dialog.js';
import { tourStep } from './tutorial.js';
import { objective, toast } from '../ui/hud.js';
import { resting } from '../ui/quest.js';

const wait = {};                 // villaggio -> ms di esplorazione libera prima che arrivi, conservati tra una mappa e l'altra
let hurry = false;
export const hurryMirtilla = () => { hurry = true; };

// È il momento della sua sfida: finché non è fatta, nel villaggio non se ne cominciano altre.
export const guestDue = village => isPlayable(phishingOf(village)) && !ctx.save.act[phishingOf(village)] && !alarmOn() && !tourStep()
  && isBriefed(ctx.save, village) && (hurry || isGuestTime(ctx.save, village));

export const tileOf = s => ({ x: Math.floor(s.x / TILE), y: Math.floor((s.y - 1) / TILE) });
export const feet = t => ({ x: (t.x + 0.5) * TILE, y: (t.y + 0.85) * TILE });
const same = (a, b) => a && a.x === b.x && a.y === b.y;

export class Mirtilla {
  constructor(scene) {
    this.scene = scene;
    this.village = scene.village;
    this.id = phishingOf(this.village);
    this.who = PHISHING_NPC[this.village];                     // undefined dove non c'è nessuno
    this.state = 'away';                                       // away, coming, waiting (uscito dalla sfida), done (se n'è andata)
    this.outdoor = scene.mapName === this.village;             // negli interni non entra
    wait[this.village] ??= hurry ? 1000 : delay(MIRTILLA.firstMs);
    objective(null);
    if (ctx.save.act[this.id]) this.state = 'done';
    scene.events.once('shutdown', () => objective(null));
  }

  goalKey(k) { return `objective.${this.who.key}.${k}`; }

  get grid() { return (this._grid ??= routeGrid(this.scene.mapData, 1)); }

  appear({ x, y }) {
    this.npc = this.scene.addNpc({ key: 'phishingNpc', name: ctx.t(`${this.who.key}.name`), sprite: this.who.sprite, x, y,
      p: { gender: this.who.gender, story: true }, driven: true });
    this.path = [];
    this.goal = null;
  }

  // Per la mappa: dov'è, finché ha bisogno del giocatore.
  marker() { return this.npc ? { x: this.npc.s.x, y: this.npc.s.y, name: this.npc.name } : null; }

  update(dt) {
    if (!this.outdoor || !this.who || this.state === 'done') return;
    const s = this.npc?.s;
    if (this.state === 'waiting') this.stand();
    if (alarmOn()) return this.leave();                        // l'allarme ha la precedenza: torna dopo
    if (ctx.busy()) { if (s) this.stand(); return; }
    if (this.state === 'coming') return this.follow(dt);
    if (resting() && wait[this.village] > 0) { wait[this.village] = Math.max(wait[this.village], PACE.next[0]); return; }      // appena finita una missione: più tardi, se non l'ha chiamata stops()
    if (this.state === 'away' && guestDue(this.village) && (wait[this.village] -= dt) <= 0) this.arrive();
  }

  // Il giocatore prova a cominciare una di queste sfide: se è il momento della sua la ferma, e arriva subito.
  stops(ids) {
    if (!guestDue(this.village) || !ids.some(id => !ctx.save.act[id])) return false;
    wait[this.village] = 0;
    toast(ctx.t(this.state === 'waiting' ? this.goalKey('back') : this.near ? this.goalKey('listen') : this.outdoor ? 'guest.coming' : 'guest.outside'));
    return true;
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
    objective(this.goalKey('coming'));
  }

  // Svanisce sul posto. Fuori da scene.npcs, durante la dissolvenza non le si può più parlare.
  vanish(duration) {
    const { npc, scene } = this;
    scene.npcs.splice(scene.npcs.indexOf(npc), 1);
    scene.tweens.add({ targets: npc.s, alpha: 0, duration, onComplete: () => npc.s.destroy() });
    this.npc = null;
  }

  leave() {
    if (!this.npc) return;
    this.vanish(300);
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
      if (!this.near) objective(this.goalKey('listen'));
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
    const { scene, npc } = this, k = this.who.key;
    const speak = (key, vars) => say({ name: npc.name, lines: splitLines(ctx.t(key, vars)), face: scene.face(npc.s.charName), voice: { g: npc.p.gender, id: npc.name } });
    const nick = ctx.save.nick;
    ctx.open('quest');
    try {
      scene.greet(npc);
      objective(this.goalKey('listen'));
      await speak(`${k}.ask`, { nick });
      objective(this.goalKey('help'));
      const ok = await startActivity(this.id);
      if (!ok) {
        this.state = 'waiting';
        await speak(`${k}.wait`);
        objective(this.goalKey('back'));
        return;
      }
      this.state = 'done';
      objective(this.goalKey('help'), true);
      await speak(`${k}.thanks`);
      this.vanish(MIRTILLA.vanishMs);
    } finally { ctx.close('quest'); }
  }
}
