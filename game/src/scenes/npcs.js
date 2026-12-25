// Gli NPC delle mappe vivono: passeggiano verso posti veri, si fermano a guardare, usano il telefono, chiacchierano tra loro,
// si accorgono del giocatore e gli lasciano il passo (CLAUDE.md §8.3). Cosa fare lo decide logic/npclife.js; qui si muovono.
import { ctx } from '../context.js';
import { TILE } from '../config/assets.config.js';
import { SPEED, NPC, TOUR, ALARM, LAYER_DEPTH, charDepth } from '../config/game.config.js';
import { EMOTES } from '../config/animations.config.js';
import { traits, keepClear, placesOf, nextAct, nextPlace, naturalPath, steady, asideTile, seatsOf } from '../logic/npclife.js';
import { routeGrid, findRoute } from '../logic/route.js';
import { alarmOn } from '../ui/alarm.js';
import { tileOf, feet } from './mirtilla.js';

const between = ([a, b]) => a + Math.random() * (b - a);
const pick = list => list[Math.floor(Math.random() * list.length)];
const DIRS = ['down', 'left', 'right', 'up'];
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const towards = (a, b) => steady('down', b.x - a.x, b.y - a.y, 1);

export class NpcLife {
  constructor(scene) {
    this.scene = scene;
    this.panic = false;                              // allarme di Red Hat in corso
    this.grid = routeGrid(scene.mapData, NPC.offRoad);
    const clear = keepClear(scene.mapData), seats = seatsOf(scene.mapData);
    for (const n of scene.npcs) {
      n.tr = traits(n.name);
      n.places = n.wander ? placesOf(scene.mapData, this.grid, tileOf(n.home), n.wander / TILE, clear) : null;
      if (n.places && n.p.sit === false) n.places.spots = n.places.spots.filter(p => !p.seat);      // `sit` = false: gira e non si siede mai
      n.last = [];                                   // ultime cose fatte
      n.seen = [];                                   // ultimi posti visti
      n.notice = between(NPC.noticeAgainMs) * Math.random();
      n.mood = between(NPC.moodMs) * Math.random();
      n.facing0 = n.s.facing = n.p.dir ?? pick(DIRS);              // chi sta fermo torna a guardare di qui
      n.act = { kind: 'look', left: Math.random() * 4000 };          // non partono tutti insieme
      if (n.p.dance) n.act = { kind: 'dance', left: Infinity, turn: 0 };
      // `sit`: sta sempre seduto nel posto più vicino
      const seat = n.p.sit && seats.sort((a, b) => gap(a, n.s) - gap(b, n.s))[0];
      if (seat && gap(seat, n.s) < 3 * TILE) this.sitDown(n, seat);
    }
    // Il posto di chi sta sempre seduto non è di nessun altro.
    const own = scene.npcs.filter(n => n.seat).map(n => n.seat);
    for (const n of scene.npcs) if (n.places) n.places.spots = n.places.spots.filter(p => !own.some(o => o.x === p.seat?.x && o.y === p.seat?.y));
    // Quando si arriva qualcuno è già seduto: chi abita più vicino a quel posto.
    for (const seat of seats) {
      if (Math.random() > NPC.seated) continue;
      const spotOf = n => n.places?.spots.find(p => p.seat && p.seat.x === seat.x && p.seat.y === seat.y);
      const n = scene.npcs.filter(m => !m.seat && m.key !== TOUR.npc && spotOf(m)).sort((a, b) => gap(a.s, seat) - gap(b.s, seat))[0];
      if (!n) continue;
      const to = spotOf(n), p = feet(to);
      n.s.setPosition(p.x, p.y);
      n.act = { kind: 'sit', left: Math.random() * NPC.sitMs[1], to };
      this.sitDown(n, seat);
    }
  }

  // Un fotogramma. Con una finestra aperta il tempo si ferma: riprendono da dov'erano.
  update(dt) {
    const busy = ctx.busy();
    this.checkAlarm();
    for (const n of this.scene.npcs) {
      if (n.mirtilla || n.defeated) continue;
      n.s.setDepth(charDepth(n.s.y, this.scene.H));
      if (busy || n.talking) { n.s.setVelocity(0); this.show(n, 'idle'); this.emote(n, null); continue; }
      this.live(n, dt);
    }
  }

  // Comincia o finisce l'allarme: chi c'è lascia quello che faceva, non tutti nello stesso istante.
  checkAlarm() {
    const panic = alarmOn() && this.scene.village === ALARM.village;
    if (panic === this.panic) return;
    this.panic = panic;
    for (const n of this.scene.npcs) {
      if (n.mirtilla || n.defeated || n.talking) continue;
      if (n.wander) this.standUp(n);
      this.emote(n, null);
      n.act = { kind: 'look', left: Math.random() * 1200, turn: 400 };
    }
  }

  live(n, dt) {
    const { act, s } = n, { player } = this.scene, near = gap(s, player);
    n.notice -= dt;
    act.left -= dt;
    // Gli si sta addosso: dopo un attimo si sposta.
    n.pressed = near < TILE * 0.9 && player.body.velocity.lengthSq() > 0 ? (n.pressed ?? 0) + dt : 0;
    if (n.pressed > NPC.asideMs && n.wander && !['walk', 'sit'].includes(act.kind)) return this.stepAside(n);
    // Si accorge del giocatore: si ferma e lo guarda, poi riprende quello che faceva.
    if (n.notice <= 0 && near < NPC.noticeTiles * TILE && ['walk', 'look'].includes(act.kind) && !act.flee) {
      n.notice = between(NPC.noticeAgainMs);
      if (Math.random() < 0.3 + n.tr.curious * 0.7) { n.act = { kind: 'notice', left: 700 + Math.random() * 1600, then: act }; return this.stop(n); }
    }
    // `emote`: il suo fumetto ogni tanto, mentre cammina o si guarda attorno (es. le note di chi suona).
    if (n.p.emote && !this.panic && (n.mood -= dt) < 0 && ['walk', 'look', 'dance'].includes(act.kind)) { n.mood = between(NPC.moodMs); this.emote(n, n.p.emote, NPC.moodShowMs); }
    this[act.kind](n, act, dt);
  }

  // ---------- cosa fare ----------
  choose(n) {
    if (this.panic) return this.dash(n);
    if (n.p.dance) { n.act = { kind: 'dance', left: Infinity, turn: 0 }; return; }
    const mates = this.scene.npcs.filter(m => m !== n && this.available(m) && gap(m.s, n.s) < (n.places ? NPC.chatTiles : NPC.nextTo) * TILE);   // chi sta fermo parla solo con chi ha accanto
    const kind = nextAct(n.tr, n.last, { walk: !!n.places?.tiles.length, chat: mates.length > 0 });
    n.last = [...n.last, kind].slice(-3);
    if (kind === 'walk') return this.goSomewhere(n);
    if (kind === 'chat') return this.goChat(n, pick(mates));
    n.act = { kind, left: between({ phone: NPC.phoneMs, read: NPC.readMs }[kind] ?? NPC.lookMs), turn: Math.random() * 1500 };
  }

  available(m) { return !m.mirtilla && !m.defeated && !m.talking && m.key !== TOUR.npc && ['look', 'phone', 'read'].includes(m.act.kind); }

  nextFor(n) {
    const taken = this.scene.npcs.filter(m => m !== n && !m.mirtilla && !m.defeated).map(m => m.act.to ?? tileOf(m.s));
    return nextPlace(n.places, tileOf(n.s), n.seen, taken);
  }

  goSomewhere(n) {
    const to = this.nextFor(n);
    if (!to) { n.act = { kind: 'look', left: 1500, turn: 0 }; return; }
    n.seen = [...n.seen, to].slice(-5);
    if (to.seat) { this.walkTo(n, to, { kind: 'sit', left: between(NPC.sitMs), to }); return; }
    // arrivato davanti a qualcosa resta a guardarla; altrimenti si vede sul momento
    this.walkTo(n, to, to.kind ? { kind: 'look', left: between(NPC.spotMs), dir: to.look, turn: Infinity } : null);
  }

  walkTo(n, to, then, extra) {
    const tiles = findRoute(this.grid, tileOf(n.s), { x: to.x, y: to.y }, 1);
    if (!tiles || tiles.length < 2) { n.act = { kind: 'look', left: 1200, turn: 0 }; return false; }
    n.act = { kind: 'walk', to, then, path: naturalPath(this.grid, tiles).map(p => ({ x: p.x * TILE, y: p.y * TILE })),
      speed: SPEED.npc * n.tr.pace * (0.85 + Math.random() * 0.3), now: 0, stuck: 0, pause: 1500 + Math.random() * 9000, ...extra };
    return true;
  }

  // Va accanto a qualcuno di fermo e, se quando arriva è ancora lì, chiacchierano.
  goChat(n, m) {
    if (gap(m.s, n.s) < NPC.nextTo * TILE) return this.startChat(n, m);
    const t = tileOf(m.s), side = [-1, 1].map(dx => ({ x: t.x + dx, y: t.y }))
      .filter(p => this.grid.cost[p.y * this.grid.w + p.x] < Infinity).sort((a, b) => gap(a, tileOf(n.s)) - gap(b, tileOf(n.s)))[0];
    if (!side) return this.goSomewhere(n);
    if (this.walkTo(n, side, { kind: 'meet', left: 500, mate: m })) m.act = { ...m.act, left: Math.max(m.act.left, 7000) };
  }

  startChat(n, m) {
    const left = between(NPC.chatMs);
    for (const [a, b] of [[n, m], [m, n]]) {
      a.s.facing = towards(a.s, b.s);
      a.last = [...a.last, 'chat'].slice(-3);
      a.act = { kind: 'chat', mate: b, left, speaks: a === n, turn: 900 + Math.random() * 1200 };
    }
  }

  stepAside(n) {
    n.pressed = 0;
    const to = asideTile(this.grid, tileOf(n.s), tileOf(this.scene.player));
    if (!to) return;
    this.emote(n, null);
    const p = feet(to);
    n.act = { kind: 'walk', to, then: { kind: 'notice', left: 900 }, path: [p], speed: SPEED.npc * 1.5, now: SPEED.npc, stuck: 0, pause: Infinity };
  }

  // Allarme: corre da un posto all'altro con il «!»; chi non gira si guarda attorno sul posto.
  dash(n) {
    this.emote(n, 'alert');
    const to = n.places?.tiles.length && this.nextFor(n);
    if (!to) { n.act = { kind: 'look', left: 2500 + Math.random() * 3000, turn: 400 }; return; }
    n.seen = [...n.seen, to].slice(-5);
    this.walkTo(n, to, { kind: 'look', left: 400 + Math.random() * 800, turn: 300 }, { speed: SPEED.npc * NPC.flee * n.tr.pace, pause: Infinity, flee: true });
  }

  // Colpito: scappa lontano dal giocatore.
  flee(n) {
    this.emote(n, 'alert', NPC.alertMs);
    if (n.wander) this.standUp(n);
    if (!n.places?.tiles.length) { n.act = { kind: 'notice', left: 2000 }; return; }
    const p = tileOf(this.scene.player), to = Array.from({ length: 12 }, () => pick(n.places.tiles)).sort((a, b) => gap(b, p) - gap(a, p))[0];
    this.walkTo(n, to, { kind: 'look', left: 2500, turn: 400 }, { speed: SPEED.npc * NPC.flee, pause: Infinity, flee: true });
  }

  // ---------- un fotogramma di ogni cosa ----------
  walk(n, act, dt) {
    const { s } = n, sec = dt / 1000;
    // Qualcuno o qualcosa in mezzo: aspetta un attimo, poi cambia idea.
    act.stuck = act.moved && gap(s, act.moved) < act.now * sec * 0.3 ? act.stuck + dt : 0;
    act.moved = { x: s.x, y: s.y };
    if (act.stuck > NPC.stuckMs) { this.stop(n); n.act = { kind: 'look', left: 600 + Math.random() * 1200, turn: 300 }; return; }
    // Ogni tanto si ferma a metà strada e si guarda attorno.
    if ((act.pause -= dt) < 0) {
      act.pause = 5000 + Math.random() * 12_000;
      n.act = { kind: 'look', left: 700 + Math.random() * 1800, turn: 250, then: act };
      return this.stop(n);
    }
    while (act.path.length && gap(act.path[0], s) <= Math.max(3, act.now * sec)) act.path.shift();
    const to = act.path[0];
    if (!to) { this.stop(n); n.act = act.then ?? { kind: 'look', left: between(NPC.lookMs) * 0.5, turn: 500 }; return; }
    const dx = to.x - s.x, dy = to.y - s.y, d = Math.hypot(dx, dy);
    // Parte e si ferma con gradualità.
    const goal = act.path.length === 1 && !act.flee ? act.speed * Math.min(1, 0.4 + d / TILE) : act.speed;
    act.now += (goal - act.now) * Math.min(1, sec * 6);
    s.setVelocity(dx / d * act.now, dy / d * act.now);
    s.facing = steady(s.facing, dx, dy);
    this.show(n, 'walk', Math.max(0.5, act.now / SPEED.player));
  }

  look(n, act, dt) {
    if (act.dir) n.s.facing = act.dir;
    if ((act.turn -= dt) < 0) {                       // si gira, ma chi sta fermo torna a guardare dove guardava
      act.turn = 900 + Math.random() * 2600;
      n.s.facing = !n.wander && Math.random() < 0.6 ? n.facing0 : pick(DIRS);
    }
    this.show(n, 'idle');
    if (act.left < 0) act.then ? this.resume(n, act.then) : this.choose(n);
  }

  // `dance`: balla sul posto, girandosi a tempo.
  dance(n, act, dt) {
    if ((act.turn -= dt) < 0) { act.turn = 480 * pick([1, 1, 2]); n.s.facing = pick(DIRS.filter(d => d !== n.s.facing)); }
    this.show(n, 'walk', 1.2);
    n.s.setVelocity(0);
  }

  notice(n, act) {
    n.s.facing = towards(n.s, this.scene.player);
    this.show(n, 'idle');
    if (act.left < 0) act.then ? this.resume(n, act.then) : this.choose(n);
  }

  phone(n, act) {
    n.s.facing = 'down';
    this.show(n, 'phone');
    if (act.left < 0) this.choose(n);
  }

  read(n, act) {
    n.s.facing = 'down';
    this.show(n, 'read');
    if (act.left < 0) this.choose(n);
  }

  sit(n, act) {
    if (!n.seat) this.sitDown(n, act.to.seat);
    this.show(n, n.reads ? 'sitRead' : 'sit');
    this.emote(n, n.naps ? 'sleep' : null);
    if (act.left < 0) { this.standUp(n); this.emote(n, null); this.choose(n); }
  }

  // Seduto non ha corpo: la panchina lo spingerebbe via, e a fermare il giocatore basta lei.
  sitDown(n, seat) {
    n.up = { x: n.s.x, y: n.s.y };
    n.seat = seat;
    n.reads = seat.dir === 'down' && Math.random() < NPC.sitRead;      // di lato la posa con il libro non c'è
    n.naps = !n.reads && Math.random() < NPC.nap;
    n.s.setVelocity(0);
    n.s.body.enable = false;
    n.s.setPosition(seat.x, seat.y);
  }

  standUp(n) {
    if (!n.seat) return;
    n.seat = null;
    n.s.body.enable = true;
    n.s.body.reset(n.up.x, n.up.y);
  }

  meet(n, act) {
    this.show(n, 'idle');
    if (this.available(act.mate) && gap(n.s, act.mate.s) < NPC.nextTo * TILE) this.startChat(n, act.mate); else this.choose(n);
  }

  // Parlano a turno: il fumetto sta sopra chi parla, di solito con i puntini, a volte con un cuore o una goccia.
  chat(n, act, dt) {
    const mate = act.mate;
    if (act.left < 0 || mate.defeated || mate.talking || mate.act.mate !== n) { this.emote(n, null); return this.choose(n); }
    n.s.facing = towards(n.s, mate.s);
    if (act.speaks && (act.turn -= dt) < 0) {
      act.speaks = false;
      mate.act.speaks = true;
      mate.act.turn = 900 + Math.random() * 2200;
      mate.act.says = Math.random() < NPC.feel ? pick(['heart', 'drop']) : 'talk';
    }
    this.emote(n, act.speaks ? act.says ?? 'talk' : null);
    this.show(n, 'idle');
  }

  resume(n, act) { n.act = act; act.now = 0; act.stuck = 0; act.moved = null; }

  // ---------- aspetto ----------
  stop(n) { n.s.setVelocity(0); this.show(n, 'idle'); }

  show(n, anim, rate = 1) {
    if (n.seat) { if (anim !== 'sitRead') anim = 'sit'; n.s.facing = n.seat.dir; }
    if (anim !== 'walk') n.s.setVelocity(0);
    n.s.anims.timeScale = rate;
    this.scene.play(n.s, anim);
    if (n.balloon) {
      n.balloon.setPosition(n.s.x, n.s.y - n.s.displayHeight * 0.76);
      if (n.balloonLeft && this.scene.time.now > n.balloonLeft) this.emote(n, null);
    }
  }

  // Fumetto sopra la testa: kind in EMOTES, null = via. ms: quanto resta, altrimenti finché non cambia.
  emote(n, kind, ms) {
    if (n.balloonKind === kind || (!kind && !n.balloon)) return;
    if (!kind && n.balloonLeft && this.scene.time.now < n.balloonLeft) return;
    n.balloon?.destroy();
    n.balloon = null;
    n.balloonKind = kind;
    n.balloonLeft = kind && ms ? this.scene.time.now + ms : 0;
    if (!kind) return;
    const { textures } = this.scene, px = this.scene.charScale / 16, tex = `emote_${kind}_${px}`;
    if (!textures.exists(tex)) textures.generate(tex, { data: EMOTES[kind], pixelWidth: px, palette: EMOTES.palette });
    n.balloon = this.scene.add.image(n.s.x, n.s.y - n.s.displayHeight * 0.76, tex).setOrigin(0.5, 1).setDepth(LAYER_DEPTH.above + 1);
  }
}
