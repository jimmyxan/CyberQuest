// Scena unica per tutte le mappe (villaggi e interni). Legge la mappa solo tramite nomi dei livelli,
// tipi degli oggetti e proprietà (CLAUDE.md §8): una mappa nuova funziona senza toccare questo file.
import { ctx } from '../context.js';
import COMPACT from '../data/compact.js';
import { LIGHT, ASSETS, TILED_TILESETS, CHARACTERS, MAPS, TILE, DEFAULT_CHAR_SCALE, PHISHING_NPC, mapPath, charKey } from '../config/assets.config.js';
import { registerCharAnims, charAnimKeys, animKey, stillFrame, isCharTexture, MAP_ANIMS, TILE_ANIMS, FX } from '../config/animations.config.js';
import { LAYER_DEPTH, WIDTH, HEIGHT, MIN_VIEW, SPEED, RUN, PHONE_SHIFT, DOOR_MS, DOOR_PAUSE_MS, DOOR_SLACK, EXIT_SLACK, REACH, HIT_REACH, GATE_REACH, BREAK, FADE_MS, ALARM, TOUCH, charDepth } from '../config/game.config.js';
import { prop, props, typeOf, objectLayer, openDoors, atExit, compactTiles, plantParts } from '../logic/tiled.js';
import { npcLines, splitLines } from '../logic/i18n.js';
import { hit, canHit, inFront, distToRect, DIR_VEC } from '../logic/combat.js';
import { isEnough, TERMINAL_ACTIVITY } from '../logic/progress.js';
import { startActivity, isPlayable } from '../minigames/index.js';
import { findRoute } from '../logic/route.js';
import { viewSize } from '../logic/touch.js';
import { input, haptic } from '../ui/input.js';
import { say } from '../ui/dialog.js';
import { play, setVillage } from '../ui/audio.js';
import { toast, banner, hint, bubble, actions, moving, offline } from '../ui/hud.js';
import { mapReady, redrawTiles, drawMaps } from '../ui/minimap.js';
import { openWardrobe } from '../ui/wardrobe.js';
import { startAlarm, alarmOn, tooEarly } from '../ui/alarm.js';
import { refreshQuest, questUpdate } from '../ui/quest.js';
import { Mirtilla, tileOf, feet } from './mirtilla.js';
import { NpcLife } from './npcs.js';
import { Doors } from './doors.js';
import { Pins } from './pins.js';
import { animSheets, addAnim, addTileAnim, addObject, moveBarrier } from './objects.js';
import { shakePlant, fellPlant, fallOver } from './effects.js';
import { Birds } from './birds.js';
import { tourReady, tourUpdate } from './tutorial.js';
import { storyReady, storyTalk, gateClosed, useVarco } from './story.js';
import { storyVillage, phase } from '../logic/story.js';

// Davanti a una porta: margine ai lati e sotto. Chi passa lungo il muro non entra: bisogna andare verso l'alto.
const atDoor = ({ x, y, w, h }, p) => p.body.velocity.y < 0 && inRect({ x: x - DOOR_SLACK, y, w: w + DOOR_SLACK * 2, h: h + DOOR_SLACK }, p.x, p.y);
const inRect = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
const rectOf = o => ({ x: o.x, y: o.y, w: o.width ?? 0, h: o.height ?? 0 });
const facingTo = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
const TILESET_KEYS = new Set(Object.values(TILED_TILESETS)), OBJECT_KEYS = new Set(Object.values({ ...MAP_ANIMS, ...FX }).map(a => a.image).filter(Boolean));

// La storia va avanti: il cancello del Varco si chiude o si apre.
ctx.on('story', () => ctx.scene?.updateGates());

export class WorldScene extends Phaser.Scene {
  constructor() { super('world'); }

  init(data) {
    this.mapName = data.map;
    this.spawnId = data.spawn ?? 'default';
    this.mapKey = this.keyOf(data.map);
    this.failed = false;
  }

  keyOf(map) { return `map_${map}`; }

  // ---------- caricamento ----------
  preload() {
    // Un file che non si carica ferma l'ingresso nella mappa, tranne i dati degli interni (servono solo ai segni sulle porte)
    // e gli oggetti animati (resta il disegno fermo).
    this.load.on('loaderror', f => { if (!OBJECT_KEYS.has(f.key) && (f.type !== 'tilemapJSON' || f.key === this.mapKey)) this.failed = true; });
    const deps = () => this.queueDeps(this.cache.tilemap.get(this.mapKey).data);
    if (this.cache.tilemap.exists(this.mapKey)) deps();
    else {
      this.load.tilemapTiledJSON(this.mapKey, mapPath(this.mapName));
      this.load.once(`filecomplete-tilemapJSON-${this.mapKey}`, deps);
    }
  }

  queueDeps(data) {
    if (LIGHT) compactTiles(data, this.mapName, COMPACT[this.mapName]);
    this.charScale = prop(data, 'charScale', DEFAULT_CHAR_SCALE);
    const tiles = data.tilesets.map(ts => TILED_TILESETS[ts.name] ?? console.warn('tileset senza chiave:', ts.name)).filter(Boolean);
    this.chars = new Set([ctx.save.skin]);
    const guest = PHISHING_NPC[prop(data, 'village')];
    if (guest) this.chars.add(guest.sprite);
    for (const o of objectLayer(data, 'spawn')) if (typeOf(o) === 'npc') this.chars.add(this.spriteOf(o));
    const objects = animSheets(data);
    const needed = new Set([...tiles, ...objects.map(a => a.image), ...[...this.chars].map(c => charKey(c, this.charScale))]);

    // §7.4: via dalla memoria le texture che questa mappa non usa (gli smartphone hanno poca memoria video).
    for (const key of this.textures.getTextureKeys()) {
      if (needed.has(key) || !(TILESET_KEYS.has(key) || OBJECT_KEYS.has(key) || isCharTexture(key))) continue;
      for (const a of [key, `${key}_fly`]) this.anims.remove(a);   // animazioni di un oggetto: hanno il nome della sua immagine
      for (const name of Object.keys(CHARACTERS))
        for (const s of [32, 48]) if (charKey(name, s) === key) charAnimKeys(name, s).forEach(a => this.anims.remove(a));
      this.textures.remove(key);
    }
    for (const k of tiles) if (!this.textures.exists(k)) this.load.image(k, ASSETS[k]);
    for (const a of objects) if (!this.textures.exists(a.image)) this.load.spritesheet(a.image, ASSETS[a.image], { frameWidth: a.w, frameHeight: a.h });
    for (const c of this.chars) this.loadChar(c);
    // Dati (senza immagini) degli interni: la minimappa segna sulle porte le attività che ci sono dentro.
    for (const o of objectLayer(data, 'interactive')) {
      const m = prop(o, 'targetMap');
      if (typeOf(o) === 'door' && MAPS.includes(m) && !this.cache.tilemap.exists(this.keyOf(m))) this.load.tilemapTiledJSON(this.keyOf(m), mapPath(m));
    }
  }

  loadChar(name) {
    const key = charKey(name, this.charScale), cfg = CHARACTERS[name][this.charScale];
    if (!this.textures.exists(key)) this.load.spritesheet(key, cfg.path, { frameWidth: cfg.frameWidth, frameHeight: cfg.frameHeight });
  }

  spriteOf(o) {
    const s = prop(o, 'sprite');
    if (CHARACTERS[s]) return s;
    console.warn(`NPC ${o.name}: sprite "${s}" non è in CHARACTERS`);
    return ctx.save.skin;
  }

  // ---------- costruzione della mappa ----------
  create() {
    if (this.failed) { offline(() => this.scene.restart({ map: this.mapName, spawn: this.spawnId })); return; }
    const data = this.cache.tilemap.get(this.mapKey).data;
    openDoors(data);
    this.mapData = data;
    this.village = prop(data, 'village');
    setVillage(this.village);
    if (this.village === ALARM.village) startAlarm();   // dopo una ricarica l'allarme riparte entrando nel villaggio
    this.leaving = false;
    this.attacking = false;
    this.armed = false;          // le porte si attivano solo dopo esserne usciti una volta
    this.autoArmed = true;       // l'attività dell'allarme parte da sola una volta per ogni arrivo sul punto
    this.walk = null;            // tocca e vai: percorso in corso
    this.moving = null;
    this.bumped = false;
    for (const c of this.chars) registerCharAnims(this.anims, c, this.charScale);

    const map = this.make.tilemap({ key: this.mapKey });
    this.map = map;
    this.W = map.widthInPixels;
    this.H = map.heightInPixels;
    const tilesets = data.tilesets.map(ts => map.addTilesetImage(ts.name, TILED_TILESETS[ts.name]));
    this.layers = {};
    for (const l of map.layers) this.layers[l.name] = map.createLayer(l.name, tilesets).setDepth(LAYER_DEPTH[l.name] ?? LAYER_DEPTH.decor);

    this.walls = this.physics.add.staticGroup();
    this.wallList = [];
    for (const o of objectLayer(data, 'collisions')) this.addWall(rectOf(o));

    const spawns = objectLayer(data, 'spawn');
    const players = spawns.filter(o => typeOf(o) === 'player');
    const sp = players.find(o => prop(o, 'id') === this.spawnId) ?? players.find(o => prop(o, 'id') === 'default')
      ?? { x: this.W / 2, y: this.H / 2 };
    this.player = this.makeChar(ctx.save.skin, sp.x, sp.y);
    this.player.setCollideWorldBounds(true);
    this.safe = { x: sp.x, y: sp.y };

    this.npcs = [];
    for (const o of spawns) {
      if (typeOf(o) === 'npc') this.addNpc({ key: o.name, name: prop(o, 'label') ?? o.name, sprite: this.spriteOf(o), x: o.x, y: o.y, p: props(o) });
    }
    const npcSprites = this.npcs.map(n => n.s);
    this.physics.add.collider(this.player, this.walls);
    this.physics.add.collider(this.player, npcSprites);
    this.physics.add.collider(npcSprites, this.walls);
    this.life = new NpcLife(this);

    this.mirtilla = new Mirtilla(this);      // dopo i collider: non blocca il giocatore

    this.points = [];
    this.transitions = [];
    for (const o of objectLayer(data, 'interactive')) {
      const type = typeOf(o), r = rectOf(o);
      const it = { type, id: prop(o, 'id'), p: props(o) };
      if (['door', 'exit'].includes(type)) this.transitions.push({ ...it, rect: r });
      else this.points.push({ ...it, x: r.x + r.w / 2, y: r.y + r.h });     // punto, o base di un rettangolo
    }

    this.breakables = [];
    this.gates = [];
    this.barriers = [];
    this.doors = new Doors(this);
    this.birds = new Birds(this);
    for (const o of objectLayer(data, 'objects')) {
      const type = typeOf(o), p = props(o), r = rectOf(o);
      if (type === 'breakable') this.addBreakable(o.name, r, p);
      else if (type === 'gate' && p.kind) this.addBarrier(p.kind, r);
      else if (type === 'gate') this.gates.push({ wall: this.addWall(r),
        tiles: p.layers.split(',').flatMap(l => map.getTilesWithin(r.x / TILE, r.y / TILE, r.w / TILE, r.h / TILE, { isNotEmpty: true }, l)) });
      else if (type === 'leaf') this.doors.add(r, p);
      else if (type === 'seat') continue;            // posti a sedere: scenes/npcs.js
      else if (type === 'fx' && FX[p.kind]?.image) this.birds.add(p.kind, r);
      else if (type === 'fx' && FX[p.kind]) this.addFx(p.kind, r);
      else if (type === 'anim' && MAP_ANIMS[p.kind]) addAnim(this, p.kind, r);
      else if (type === 'anim' && TILE_ANIMS[p.kind]) addTileAnim(this, p.kind, r);
      else console.warn(`oggetto ${type} "${p.kind ?? o.name}" non gestito`);
    }

    this.physics.world.setBounds(0, 0, this.W, this.H);
    this.fitted = null;
    this.fitView();
    this.cameras.main.startFollow(this.player, true);
    this.cameras.main.fadeIn(FADE_MS);

    this.pins = new Pins(this);
    // Si esce da un edificio: la porta si richiude alle spalle.
    const from = this.transitions.find(t => t.type === 'door' && this.spawnId === `from_${t.p.targetMap}`);
    if (from) this.doors.move(from.id, true, 0).then(() => this.time.delayedCall(FADE_MS, () => this.leaving || this.doors.move(from.id, false)));

    ctx.scene = this;
    ctx.save.place = { map: this.mapName, spawn: this.spawnId };
    ctx.persist();
    mapReady(this);
    this.updateGates();
    const title = prop(data, 'title');
    if (title) banner(ctx.mt(title));
    this.walkDots = this.add.graphics().setDepth(LAYER_DEPTH.decor + 1);   // sopra la mappa, sotto i personaggi
    tourReady();
    storyReady(this);
    refreshQuest();
    this.events.once('shutdown', () => { hint(null); bubble(null); actions(null, null); moving(false); if (ctx.scene === this) ctx.scene = null; });
  }

  // Visuale della mappa: cambia la risoluzione interna, lo zoom resta 1 (§7.1). Da tastiera 16:9; in touch riempie lo schermo, e si rifà
  // quando lo schermo cambia (schermo intero, rotazione, barre del browser).
  fitView() {
    const { scale } = this, { clientWidth, clientHeight } = scale.parent, touch = input.mode === 'touch', key = `${touch} ${clientWidth} ${clientHeight}`;
    if (key === this.fitted) return;
    this.fitted = key;
    const base = prop(this.mapData, 'viewHeight', HEIGHT);
    const { w, h } = touch ? viewSize(base, MIN_VIEW, this.W, this.H, clientWidth, clientHeight) : { w: Math.round(base * WIDTH / HEIGHT), h: base };
    scale.getParentBounds();
    scale.setGameSize(w, h);
    // Mappe più piccole dello schermo (interni): centrate.
    this.cameras.main.setBounds(Math.min(0, (this.W - w) / 2), Math.min(0, (this.H - h) / 2), Math.max(this.W, w), Math.max(this.H, h));
  }

  addWall(r) {
    const z = this.add.zone(r.x + r.w / 2, r.y + r.h / 2, r.w, r.h);
    this.walls.add(z);
    const w = { z, ...r };
    this.wallList.push(w);
    return w;
  }

  makeChar(name, x, y) {
    const cfg = CHARACTERS[name][this.charScale];
    const s = this.physics.add.sprite(x, y, charKey(name, this.charScale), stillFrame('down')).setOrigin(0.5, 1);
    s.body.setSize(cfg.body.w, cfg.body.h).setOffset(cfg.body.x, cfg.body.y);
    s.charName = name;
    s.facing = 'down';
    s.setDepth(charDepth(y, this.H));
    return s;
  }

  // Gli NPC si muovono con scenes/npcs.js; driven: li muove qualcun altro (scenes/mirtilla.js, scenes/story.js)
  addNpc({ key, name, sprite, x, y, p, driven = false }) {
    const s = this.makeChar(sprite, x, y);
    s.body.pushable = false;     // il giocatore non lo sposta, i muri sì
    const npc = { s, key, name, p, driven, home: { x, y }, wander: Number(p.wander) || 0,
      story: p.story === true || p.story === 'true', hp: Number(p.hp) || 0,
      hit: false, defeated: false, talking: false };
    this.npcs.push(npc);
    return npc;
  }

  // Area rompibile (solo vegetazione, §8.3). La collisione cx,cy,cw,ch: quella uguale del livello
  // `collisions` se c'è, altrimenti una nuova.
  addBreakable(name, rect, p) {
    const cr = { x: p.cx, y: p.cy, w: p.cw, h: p.ch };
    const wall = p.cw > 0
      ? (this.wallList.find(w => Math.abs(w.x - cr.x) < 1 && Math.abs(w.y - cr.y) < 1 && Math.abs(w.w - cr.w) < 1 && Math.abs(w.h - cr.h) < 1)
        ?? this.addWall(cr))
      : null;
    this.breakables.push({ name, rect, p, wall, hp: Number(p.hp) || 1, story: false, broken: false });
  }

  addFx(kind, r) {
    const cfg = FX[kind];
    const n = Math.max(1, Math.round((r.w * r.h) / (TILE * TILE) / 100 * cfg.per100Tiles));
    for (let i = 0; i < n; i++) {
      const dot = this.add.rectangle(r.x + Math.random() * r.w, r.y + Math.random() * r.h, cfg.size, cfg.size, cfg.color)
        .setAngle(45).setAlpha(0).setDepth(LAYER_DEPTH.water + 0.5);
      // un ciclo dura almeno cfg.duration: molto meno di 3 lampi al secondo (RNF-9.1)
      this.tweens.add({ targets: dot, alpha: 0.9, duration: cfg.duration / 2, yoyo: true, repeat: -1,
        delay: Math.random() * cfg.duration * 2, repeatDelay: cfg.duration * (1 + Math.random() * 2) });
    }
  }

  // ---------- ciclo di gioco ----------
  update(time, dt) {
    if (this.leaving || this.failed) return;
    this.fitView();
    const p = this.player;
    if (ctx.busy() || this.attacking) {
      this.stopWalk();
      p.setVelocity(0);
      if (!this.attacking) this.playPhone(p) || this.play(p, 'idle');
    } else {
      let { x, y } = input.dir(), run = input.running();
      if (x || y) this.stopWalk();
      else if (this.walk) ({ x, y, run } = this.walkStep(dt));
      const v = new Phaser.Math.Vector2(x, y).normalize().scale(SPEED.player * (run ? RUN : 1));
      p.setVelocity(v.x, v.y);
      if (x || y) p.facing = Math.abs(x) >= Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up');
      this.play(p, x || y ? 'walk' : 'idle');
      // urto contro un muro o un personaggio: una vibrazione all'inizio dell'urto
      const bump = !!(x || y) && (!p.body.blocked.none || !p.body.touching.none);
      if (bump && !this.bumped) haptic('bump');
      this.bumped = bump;
    }
    const isMoving = p.body.velocity.x !== 0 || p.body.velocity.y !== 0;
    if (isMoving !== this.moving) moving(this.moving = isMoving);
    p.setDepth(this.doors.raised ? LAYER_DEPTH.above + 0.9 : charDepth(p.y, this.H));
    this.life.update(dt);
    this.moveBarriers(dt);
    this.birds.update(dt);
    this.mirtilla.update(dt);
    questUpdate(dt);
    tourUpdate(this);
    this.shiftView(dt);
    this.checkTransitions();
    this.checkAutoStart();
    this.updateHint();
    this.pins.update(input.mode === 'touch' && !ctx.busy() ? this.nearest()?.pt?.id : null);
    drawMaps(this, dt);
  }

  play(s, anim) { s.anims.play(animKey(s.charName, anim, s.facing, this.charScale), true); }

  onPhone() { return ctx.overlays.has('phone') && !ctx.overlays.has('minigame'); }

  // Il telefono sta al centro dello schermo: finché è aperto il giocatore si vede alla sua sinistra.
  shiftView(dt) {
    const o = this.cameras.main.followOffset, to = this.onPhone() ? -Math.round(this.scale.width * PHONE_SHIFT) : 0;
    o.x = Math.abs(to - o.x) < 1 ? to : o.x + (to - o.x) * Math.min(1, dt / 90);
  }

  // Con il telefono aperto (ma non sopra un minigioco) lo tira fuori e lo guarda.
  playPhone(p) {
    if (!this.onPhone()) return false;
    p.facing = 'down';
    const key = a => animKey(p.charName, a, 'down', this.charScale), now = p.anims.currentAnim?.key;
    if (now !== key('phone') && now !== key('phoneOut')) p.anims.play(key('phoneOut')).chain(key('phone'));
    return true;
  }

  // ---------- porte e passaggi ----------
  // Cancelli (`gate`): chiusi, le loro tile si vedono e bloccano.
  updateGates() {
    for (const g of this.gates ?? []) {
      g.wall.z.body.enable = gateClosed();
      g.tiles.forEach(t => t.setVisible(gateClosed()));
    }
  }

  // Sbarra: a bloccare è la collisione della mappa che sta tutta dentro il rettangolo, cioè il braccio. Per chi cerca un percorso è
  // aperta. Senza l'immagine resta il disegno fermo, chiuso.
  addBarrier(kind, r) {
    const wall = this.wallList.find(w => w.x >= r.x && w.y >= r.y && w.x + w.w <= r.x + r.w && w.y + w.h <= r.y + r.h), s = wall && addObject(this, kind, r);
    if (!s) return;
    this.barriers.push({ s, kind, wall, pos: 0 });
    const { cost, w } = this.mirtilla.grid;
    for (let y = wall.y / TILE; y < (wall.y + wall.h) / TILE; y++) for (let x = wall.x / TILE; x < (wall.x + wall.w) / TILE; x++) cost[y * w + x] = 1;
  }

  // Le sbarre si alzano per il giocatore e per chi lo raggiunge (Mirtilla), e si riabbassano quando sono passati.
  moveBarriers(dt) {
    for (const g of this.barriers) {
      const near = [this.player, ...this.npcs.filter(n => n.driven).map(n => n.s)].some(s => distToRect(s.x, s.y, g.wall) <= GATE_REACH);
      g.wall.z.body.enable = !moveBarrier(g, near, dt);
    }
  }

  // Cancella un rettangolo di tile (in tile) dai livelli elencati, separati da virgole.
  clearTiles(layers, tx, ty, tw, th) {
    for (const name of String(layers ?? '').split(',').map(s => s.trim()).filter(n => this.layers[n]))
      for (let y = ty; y < ty + th; y++)
        for (let x = tx; x < tx + tw; x++) this.map.removeTileAt(x, y, true, true, name);
    redrawTiles(tx, ty, tw, th);
  }

  checkTransitions() {
    const p = this.player;
    const tr = this.transitions.find(t => (t.type === 'door' ? atDoor(t.rect, p) : t.type === 'exit' ? atExit(t.rect, p.x, p.y, p.body.velocity.y, EXIT_SLACK, this.walk?.path.at(-1)) : inRect(t.rect, p.x, p.y)));
    if (!tr) { this.armed = true; this.safe = { x: p.x, y: p.y }; return; }
    if (!this.armed) return;
    const { targetMap, targetSpawn } = tr.p;
    if (this.time.now < tr.openAt) { this.armed = false; toast(ctx.t('door.wait')); return; }     // appena usciti dalla sua attività
    if (tr.type === 'door' && this.stops(this.activitiesIn(tr))) { this.armed = false; return; }
    if (tr.type === 'door') this.enter(tr);
    else this.goTo(targetMap, targetSpawn);
  }

  // Sfide che non si possono cominciare adesso: prima viene quella di Mirtilla o Ghost, o l'allarme non è ancora suonato.
  stops(ids) {
    if (this.mirtilla.stops(ids)) return true;
    if (!ids.some(tooEarly)) return false;
    toast(ctx.t('activity.locked'));
    return true;
  }

  // Attività dentro l'edificio di una porta.
  activitiesIn(tr) {
    const inside = this.cache.tilemap.get(this.keyOf(tr.p.targetMap))?.data;
    return inside ? objectLayer(inside, 'interactive').filter(o => typeOf(o) === 'activity').map(o => prop(o, 'id')) : [];
  }

  // Entra in un edificio: le ante si aprono, il giocatore fa un passo dentro e svanisce nel buio.
  async enter(tr) {
    const p = this.player;
    this.leaving = true;
    p.setVelocity(0);
    p.body.enable = false;
    p.facing = 'up';
    this.play(p, 'idle');
    hint(null);
    await this.doors.move(tr.id, true);
    this.play(p, 'walk');
    if (this.doors.raised) p.setDepth(LAYER_DEPTH.above + 0.9);
    const r = this.doors.entrances(tr.id)[0] ?? tr.rect;      // dentro il varco
    this.tweens.add({ targets: p, x: r.x + r.w / 2, y: Math.min(p.y, r.y + r.h - 6), alpha: 0, duration: DOOR_MS, onComplete: () => (isPlayable(tr.p.activity) ? this.playInside(tr) : this.goTo(tr.p.targetMap, tr.p.targetSpawn)) });
  }

  // Porta con `activity`: al posto dell'interno parte l'attività. Dietro la finestra il giocatore è già di nuovo fuori,
  // davanti alla porta, che resta chiusa per un po': chi tiene premuto il tasto non rientra subito.
  playInside(tr) {
    const cam = this.cameras.main, p = this.player, spawn = `from_${tr.p.targetMap}`;
    cam.fadeOut(FADE_MS);
    cam.once('camerafadeoutcomplete', async () => {
      const at = objectLayer(this.mapData, 'spawn').find(o => prop(o, 'id') === spawn);
      p.body.enable = true;
      p.body.reset(at.x, at.y);
      p.setAlpha(1);
      p.facing = 'down';
      this.doors.move(tr.id, false, 0);
      ctx.save.place = { map: this.mapName, spawn };
      ctx.persist();
      this.leaving = false;
      await startActivity(tr.p.activity);
      tr.openAt = this.time.now + DOOR_PAUSE_MS;
      cam.fadeIn(FADE_MS);
    });
  }

  // Attività dietro una porta (edifici senza interno): le ante si aprono, poi parte; alla fine si richiudono.
  async startAt(id) {
    if (this.stops([id])) return;
    if (!this.doors.has(id) || !isPlayable(id)) return startActivity(id);
    this.attacking = true;                               // fermo finché la porta si apre
    this.stopWalk();
    this.player.setVelocity(0);
    this.player.facing = 'up';
    this.play(this.player, 'idle');
    await this.doors.move(id, true);
    this.attacking = false;
    await startActivity(id);
    if (ctx.scene === this) this.doors.move(id, false);
  }

  goTo(map, spawn) {
    if (!MAPS.includes(map)) { console.warn(`mappa ${map} non in MAPS`); return; }
    this.leaving = true;
    this.player.setVelocity(0);
    hint(null);
    this.cameras.main.fadeOut(FADE_MS);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.restart({ map, spawn }));
  }

  // Durante l'allarme la sua attività parte da sola quando il giocatore arriva sul punto (ALARM.autoStart).
  // Se esce dall'attività senza completarla, riparte solo dopo essersi allontanato (o con il tasto azione).
  checkAutoStart() {
    if (!ALARM.autoStart || !alarmOn()) return;
    const pt = this.points.find(p => p.type === 'activity' && p.id === ALARM.activity);
    if (!pt) return;
    if (Math.hypot(pt.x - this.player.x, pt.y - this.player.y) > REACH) { this.autoArmed = true; return; }
    if (!this.autoArmed || ctx.busy() || this.attacking || !isPlayable(pt.id)) return;
    this.autoArmed = false;
    startActivity(pt.id);
  }

  // ---------- interazione ----------
  // Ciò con cui si interagisce: x, y = piedi o punto; top = dove poggia il fumetto d'azione (sopra la testa).
  candidates() {
    const points = this.points.filter(pt => !tooEarly(pt.id));
    return [
      ...this.npcs.filter(n => !n.defeated).map(n => ({ kind: 'npc', n, x: n.s.x, y: n.s.y, top: n.s.y - n.s.displayHeight * 0.75 })),
      ...points.map(pt => ({ kind: pt.type, pt, x: pt.x, y: pt.y, top: pt.y - TILE })),
      // un'attività parte anche da davanti a ognuna delle sue porte
      ...points.filter(pt => pt.type === 'activity').flatMap(pt => this.doors.entrances(pt.id)
        .map(r => ({ kind: pt.type, pt, x: r.x + r.w / 2, y: r.y + r.h + TILE / 4, top: r.y + r.h - TILE }))),
    ];
  }

  // Il candidato più vicino al punto (x, y) entro max px, misurando da metà altezza (dove si tocca un personaggio).
  closest(x, y, max, mid = 0, list = this.candidates()) {
    let best = null, bestD = max;
    for (const c of list) {
      const d = Math.hypot(c.x - x, (c.y + c.top) / 2 * mid + c.y * (1 - mid) - y);
      if (d <= bestD) { best = c; bestD = d; }
    }
    return best;
  }

  // Si arriva sempre davanti al Varco: Mirtilla o Ghost, se ci raggiungono lì, hanno la precedenza.
  nearest() {
    const { x, y } = this.player, c = this.closest(x, y, REACH), guest = this.mirtilla.npc;
    return (c?.kind === 'varco' && guest && this.closest(x, y, REACH, 0, this.candidates().filter(o => o.n === guest))) || c;
  }

  // Tastiera: suggerimento di testo. Touch: fumetto sopra l'oggetto e tasti azione solo per le azioni possibili.
  updateHint() {
    const busy = ctx.busy();
    let c = busy ? null : this.nearest();
    if (c?.kind === 'sign' && !c.pt.p.text) c = null;
    const what = c && ctx.t(`hint.${c.kind}`, { name: c.n?.name });
    if (input.mode !== 'touch') { hint(what && ctx.t('hint.format', { key: ctx.t('key.action'), what })); bubble(null); return; }
    hint(null);
    const hitText = ctx.t('btn.hit');
    actions(c && { kind: c.kind, text: ctx.t(`btn.${c.kind}`), label: what },
      !busy && this.hitTarget() ? { kind: 'hit', text: hitText, label: hitText } : null);
    if (!c) return bubble(null);
    const p = this.player, s = this.screenOf(c.x, Math.min(c.top, p.y - p.displayHeight * 0.75));   // sopra entrambe le teste
    bubble(c.kind, s.x, s.y, what);
  }

  // Da coordinate del mondo a px CSS dello schermo, e viceversa (il canvas è scalato con Scale.FIT).
  screenOf(x, y) {
    const r = this.game.canvas.getBoundingClientRect(), k = r.width / this.scale.width, v = this.cameras.main.worldView;
    return { x: r.left + (x - v.x) * k, y: r.top + (y - v.y) * k };
  }

  worldOf(x, y) {
    const r = this.game.canvas.getBoundingClientRect(), k = r.width / this.scale.width, v = this.cameras.main.worldView;
    return { x: v.x + (x - r.left) / k, y: v.y + (y - r.top) / k };
  }

  // ---------- tocca e vai (CLAUDE.md §6.7) ----------
  // Cammina fino al punto toccato, a passi orizzontali e verticali, lungo il percorso di logic/route.js. Se il tocco è su
  // un personaggio o un oggetto con cui si interagisce, ci va e interagisce appena è abbastanza vicino.
  tapAt(cx, cy) {
    if (this.leaving || this.attacking) return;
    const at = this.worldOf(cx, cy), target = this.closest(at.x, at.y, TOUCH.tapPick, 1);
    const grid = this.mirtilla.grid, path = findRoute(grid, tileOf(this.player), tileOf(target ?? at));
    if (!path) return;
    // toccato un ostacolo (albero, edificio, il computer di un'attività): ci si ferma davanti, senza sbatterci contro
    while (path.length > 1 && grid.cost[path.at(-1).y * grid.w + path.at(-1).x] === Infinity) path.pop();
    haptic('tap');
    this.walk = { path: path.map(feet), target, run: path.length > TOUCH.tapRunTiles, since: 0 };
    this.drawWalk();
  }

  // Direzione di questo fotogramma verso il prossimo punto del percorso; { x: 0, y: 0 } quando è finito.
  walkStep(dt) {
    const w = this.walk, p = this.player, stop = { x: 0, y: 0, run: false }, speed = SPEED.player * (w.run ? RUN : 1);
    // Arrivato su un punto se è entro lo spostamento di un passo di fisica (a passo fisso, world.fps al secondo) o di questo
    // fotogramma. Con il solo fotogramma, sugli schermi a 90–120 Hz il passo di fisica è più lungo: il personaggio supera il
    // punto, torna indietro e lo risupera all'infinito, e la visuale trema.
    const arrive = speed * Math.max(dt / 1000, 1 / this.physics.world.fps);
    let shifted = false;
    while (w.path.length && Math.hypot(w.path[0].x - p.x, w.path[0].y - p.y) <= arrive) {
      p.body.reset(w.path[0].x, w.path[0].y);
      w.path.shift();
      shifted = true;
      w.since = 0;
    }
    const t = w.target && (w.target.n ? w.target.n.s : w.target);
    if (t && Math.hypot(t.x - p.x, t.y - p.y) <= REACH) { this.stopWalk(); this.interact(w.target); return stop; }
    // fine del percorso, o il prossimo punto non arriva (ostacolo, personaggio in mezzo): ci si ferma
    w.since += dt;
    if (!w.path.length || w.since > TOUCH.stuckMs + TILE / speed * 1000) { this.stopWalk(); return stop; }
    if (shifted) this.drawWalk();
    return { x: w.path[0].x - p.x, y: w.path[0].y - p.y, run: w.run };
  }

  stopWalk() {
    if (!this.walk) return;
    this.walk = null;
    this.walkDots.clear();
  }

  // Puntini del percorso, un quadratino per tile; più grande sull'arrivo. Solo in touch: su PC il clic sposta e basta.
  drawWalk() {
    if (input.mode !== 'touch') return;
    const g = this.walkDots.clear(), { color, edge, size, goal } = TOUCH.dot, path = this.walk.path;
    path.forEach((pt, i) => {
      const s = i === path.length - 1 ? goal : size;
      g.fillStyle(edge).fillRect(pt.x - s / 2 - 2, pt.y - s / 2 - 2, s + 4, s + 4);
      g.fillStyle(color).fillRect(pt.x - s / 2, pt.y - s / 2, s, s);
    });
  }

  interact(c = this.nearest()) {
    if (this.leaving || this.attacking) return;
    if (!c) return;
    if (c.kind === 'npc') return this.talk(c.n);
    if (c.kind === 'activity') return this.startAt(c.pt.id);
    if (c.kind === 'terminal') return startActivity(TERMINAL_ACTIVITY);
    if (c.kind === 'wardrobe') return openWardrobe();
    if (c.kind === 'varco') return useVarco(this);
    if (c.kind === 'sign' && c.pt.p.text) return say({ lines: splitLines(ctx.mt(c.pt.p.text)) });
  }

  face(name) {
    return { img: this.textures.get(charKey(name, this.charScale)).getSourceImage(),
      cfg: CHARACTERS[name][this.charScale], frame: stillFrame('down') };
  }

  // Il giocatore e l'NPC si guardano; da qui in poi risulta "ci hai già parlato".
  greet(n) {
    const s = n.s;
    s.setVelocity(0);
    s.facing = facingTo(this.player.x - s.x, this.player.y - s.y);
    this.player.facing = facingTo(s.x - this.player.x, s.y - this.player.y);
    ctx.save.talked[`${this.mapName}:${n.key}`] = true;
    ctx.persist();
  }

  async talk(n) {
    if (n === this.mirtilla.npc) return this.mirtilla.talk();
    n.talking = true;
    this.greet(n);
    if (!await storyTalk(n)) {
      // `tasks`: battute mentre si fanno le sfide del villaggio; `done`: quando bastano
      const busy = n.p.tasks && storyVillage(ctx.save) === this.village && phase(ctx.save) === 'tasks';
      const lines = npcLines(busy ? { ...n.p, lines: n.p.tasks } : n.p, { hit: n.hit, villageDone: isEnough(ctx.save, this.village) }).map(l => ctx.mt(l));
      await say({ name: n.name, lines, face: this.face(n.s.charName), voice: { g: n.p.gender, id: n.key } });
    }
    n.talking = false;
  }

  // ---------- combattimento ----------
  // Il bersaglio più vicino entro HIT_REACH in qualunque direzione: NPC che si possono colpire o vegetazione.
  // x, y = suo punto più vicino al giocatore. null se non c'è (in touch il tasto Colpisci non compare).
  hitTarget() {
    const p = this.player, Clamp = Phaser.Math.Clamp;
    let best = null, bestD = HIT_REACH;
    const consider = t => { const d = Math.hypot(t.x - p.x, t.y - p.y); if (d <= bestD) { best = t; bestD = d; } };
    for (const n of this.npcs) if (!n.defeated && !n.driven && canHit(n)) consider({ npc: n, x: n.s.x, y: n.s.y });
    for (const b of this.breakables) if (!b.broken) {
      const r = b.rect;
      consider({ b, x: Clamp(p.x, r.x, r.x + r.w), y: Clamp(p.y, r.y, r.y + r.h) });
    }
    return best;
  }

  // Touch: colpisce il bersaglio a portata, girandosi verso di lui. Altrimenti, e sempre da tastiera, quello davanti
  // (es. NPC della storia: avviso).
  attack() {
    if (this.leaving || this.attacking) return;
    const p = this.player, t = input.mode === 'touch' ? this.hitTarget() : null;
    this.stopWalk();
    if (t) p.facing = facingTo(t.x - p.x, t.y - p.y);
    this.attacking = true;
    p.setVelocity(0);
    p.anims.play(animKey(p.charName, 'hit', p.facing, this.charScale));
    p.once('animationcomplete', () => { this.attacking = false; });
    if (t) return t.npc ? this.hitNpc(t.npc) : this.hitBreakable(t.b);

    const npc = this.npcs.find(n => !n.defeated && inFront(p.x, p.y, p.facing, n.s.x, n.s.y, HIT_REACH));
    if (npc) return this.hitNpc(npc);
    const [dx, dy] = DIR_VEC[p.facing];
    const fx = p.x + dx * TILE * 0.6, fy = p.y + dy * TILE * 0.6;
    const b = this.breakables.find(b => !b.broken && distToRect(fx, fy, b.rect) <= TILE * 0.5);
    if (b) this.hitBreakable(b);
  }

  hitNpc(n) {
    const r = hit(n);
    if (r === 'immune') { play('block'); toast(ctx.t('hit.story', { name: n.name })); return; }
    haptic('hit');
    play(r === 'defeated' ? 'down' : 'hit');
    n.hit = true;
    n.s.setTint(0xff8080);
    this.time.delayedCall(200, () => n.s.clearTint());
    if (r !== 'defeated') return this.life.flee(n);
    n.defeated = true;
    n.balloon?.destroy();
    n.s.body.enable = false;
    fallOver(this, n.s, this.player.x);
    const lines = [ctx.t('npc.defeated', { name: n.name, gender: n.p.gender })];
    if (n.p.tip) lines.push(ctx.mt(n.p.tip));
    const face = this.face(n.s.charName);
    this.time.delayedCall(BREAK.fallMs, () => say({ name: n.name, lines, face }));      // prima si vede la caduta
  }

  hitBreakable(b) {
    const r = hit(b);
    haptic('hit');
    play(r !== 'defeated' ? 'plant' : b.p.th === 1 ? 'bush' : 'fell');
    this.cameras.main.shake(80, 0.002);
    if (r !== 'defeated') return shakePlant(this, b);
    b.broken = true;
    fellPlant(this, b, this.player.x);
    for (const { layer, y, h } of plantParts(b.p)) this.clearTiles(layer, b.p.tx, y, b.p.tw, h);
    if (b.wall) { this.walls.remove(b.wall.z, true, true); this.wallList.splice(this.wallList.indexOf(b.wall), 1); }
  }

  // ---------- armadio ----------
  setSkin(name) {
    const key = charKey(name, this.charScale);
    const apply = () => {
      registerCharAnims(this.anims, name, this.charScale);
      this.player.charName = name;
      this.player.setTexture(key, stillFrame(this.player.facing));
    };
    if (this.textures.exists(key)) return apply();
    this.loadChar(name);
    this.load.once('complete', apply);
    this.load.start();
  }
}
