// Regia della storia (docs/storia.md): chi guida ogni villaggio, i dialoghi, il cancello di Trevor, i viaggi con il Varco e il finale.
// A che punto è la storia lo decide logic/story.js; persone, mappe e anni sono in STORY (game.config.js); i testi sono `story.*`.
import { ctx } from '../context.js';
import { TILE } from '../config/assets.config.js';
import { STORY, FADE_MS, charDepth } from '../config/game.config.js';
import { splitLines } from '../logic/i18n.js';
import { advance, isFree, phase, reportBack, storyVillage, trips } from '../logic/story.js';
import { missing, required, doneCount } from '../logic/progress.js';
import { findRoute } from '../logic/route.js';
import { varcoMarker } from '../logic/minimap.js';
import { say } from '../ui/dialog.js';
import { banner } from '../ui/hud.js';
import { alarmOn } from '../ui/alarm.js';
import { askTrip, askEnd, countdown, hideVarco } from '../ui/varco.js';
import { tileOf, feet } from './mirtilla.js';
import { tourStep } from './tutorial.js';

const hostName = village => ctx.t(`story.host.${village}`);
const hostOf = scene => scene.npcs.find(n => n.key === STORY.host[scene.village]);

function to(stage) {
  advance(ctx.save, stage);
  ctx.persist();
  ctx.emit('story');
}

// Il gioco resta fermo per tutta la scena, anche tra una battuta e l'altra.
async function act(fn) {
  ctx.open('story');
  try { return await fn(); } finally { ctx.close('story'); }
}

// Recita un testo: una battuta per «|». «>» = parla il giocatore, «*» = racconto, senza nome; le altre sono di host.
async function play(key, host, choices) {
  const { scene, save } = ctx, lines = splitLines(ctx.t(key, { nick: save.nick }));
  let picked;
  for (const [i, l] of lines.entries()) {
    const who = l[0] === '>' ? { name: save.nick, face: scene.face(save.skin), voice: { g: 'n', id: save.nick } } : l[0] === '*' ? {}
      : { name: hostName(scene.village), face: host && scene.face(host.s.charName), voice: { g: host?.p.gender ?? 'n', id: STORY.host[scene.village] } };
    picked = await say({ ...who, lines: [l.replace(/^[>*]\s*/, '')], choices: i === lines.length - 1 ? choices : undefined });
  }
  return picked;
}

// Chi guida il villaggio raggiunge il giocatore, lungo un percorso libero, e si ferma a un passo.
async function comeTo(scene, n) {
  const path = findRoute(scene.mirtilla.grid, tileOf(n.s), tileOf(scene.player), 1)?.slice(1, -1) ?? [];
  n.driven = true;
  for (const t of path) {
    const p = feet(t), dx = p.x - n.s.x, dy = p.y - n.s.y;
    n.s.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    scene.play(n.s, 'walk');
    await new Promise(r => scene.tweens.add({ targets: n.s, ...p, duration: Math.hypot(dx, dy) / TILE / STORY.comesSpeed * 1000, onUpdate: () => n.s.setDepth(charDepth(n.s.y, scene.H)), onComplete: r }));
  }
  n.driven = false;
  scene.greet(n);
}

// ---------- chiamate dalla scena ----------
export function storyReady(scene) {
  const v = scene.village;
  if (scene.spawnId === 'varco') banner(ctx.t(`varco.arrive.${v}`));
  if (storyVillage(ctx.save) !== v || phase(ctx.save) !== 'meet' || !STORY.comes.includes(v) || scene.mapName !== STORY.varco[v]) return;
  act(async () => {
    await new Promise(r => scene.time.delayedCall(STORY.comesMs, r));
    const n = hostOf(scene);
    await comeTo(scene, n);
    await talk(n);
  });
}

// Il cancello di Trevor è chiuso finché la macchina è sotto sequestro.
export const gateClosed = () => ctx.save.story === 'blackhat:tasks';

// Parlare con chi guida il villaggio. false = vale il dialogo della mappa.
export async function storyTalk(n) {
  if (n.key !== STORY.host[ctx.scene.village] || storyVillage(ctx.save) !== ctx.scene.village) return false;
  if (phase(ctx.save) !== 'meet' && !reportBack(ctx.save)) return false;
  await act(() => talk(n));
  return true;
}

async function talk(n) {
  const v = ctx.scene.village;
  if (phase(ctx.save) === 'meet') {
    await play(`story.${v}.meet`, n);
    to(`${v}:tasks`);
    if (v !== 'whitehat') ctx.notify({ key: 'tasks', ref: v });          // a White Hat lo spiega il tutorial
    return;
  }
  // Ada chiede se te la senti: con «No» si può tornare quando si vuole
  const ask = v === 'whitehat' ? [ctx.t('story.yes'), ctx.t('story.no')] : undefined;
  const picked = await play(`story.${v}.back`, n, ask);
  if (ask) await play(picked === 0 ? 'story.whitehat.yes' : 'story.whitehat.no', n);
  if (!ask || picked === 0) to(`${v}:go`);
}

// Dove andare per la storia, in px: chi guida il villaggio, il Varco o la porta dell'edificio in cui si trovano. null = si fanno le sfide.
export function storyMarker(scene = ctx.scene) {
  const { save } = ctx, v = scene?.village;
  if (!v || storyVillage(save) !== v || alarmOn() || tourStep() === 'phone') return null;
  const go = phase(save) === 'go';
  if (!go && phase(save) !== 'meet' && !reportBack(save)) return null;
  const name = go ? ctx.t('varco.name') : hostName(v), home = STORY.varco[v];
  if (scene.mapName === home && !go) { const { s } = hostOf(scene); return { x: s.x, y: s.y, name }; }
  const at = scene.mapName === home || scene.mapName === v ? varcoMarker(scene.mapData, home) : null;
  return at && { ...at, name };
}

// Obiettivo della storia, o null quando si fanno le sfide (ui/quest.js).
export function storyGoal() {
  const { save } = ctx;
  if (isFree(save)) return null;
  const p = reportBack(save) ? 'back' : phase(save);
  return p === 'tasks' ? null : `quest.story.${storyVillage(save)}.${p}`;
}

// ---------- il Varco ----------
export async function useVarco(scene) {
  const { save } = ctx, v = scene.village, where = trips(save, v);
  if (save.story === 'redhat:go' && v === 'redhat') return act(() => ending(scene));
  if (!where.prev && !where.next) return say({ lines: [whyOff(v)] });
  const home = !isFree(save) && where.next === 'redhat';      // il giocatore crede di tornare nel presente
  const target = await askTrip({ now: STORY.year[v], trips: where, year: u => STORY.year[home ? 'whitehat' : u], label: home ? 'varco.home' : undefined });
  if (target) await act(() => travel(scene, target));
}

function whyOff(v) {
  const { save } = ctx, host = hostName(storyVillage(save));
  if (phase(save) === 'meet' || reportBack(save) || storyVillage(save) !== v) return ctx.t('varco.off.host', { host });
  return `${ctx.t('varco.off.tasks', { n: required(v) - doneCount(save, v) })}\n${missing(save, v).map(id => `• ${ctx.t(`act.${id}`)}`).join('\n')}`;
}

async function travel(scene, target) {
  const first = !isFree(ctx.save), year = STORY.year[target];
  if (first && target === 'malwaregroove') await play('story.trip.malwaregroove');
  // il giocatore imposta il presente, ma la macchina sbaglia di cento anni
  await countdown({ ...(first && target === 'redhat' ? { year: STORY.year.whitehat, error: year } : { year }), countMs: STORY.countMs, tripMs: STORY.tripMs });
  if (first) advance(ctx.save, `${target}:meet`);          // si salva all'arrivo, insieme alla mappa (WorldScene.create)
  scene.goTo(STORY.varco[target], 'varco');
  await new Promise(r => setTimeout(r, FADE_MS));
  hideVarco();
}

// Il telefono torna indietro da solo, il giocatore resta. Poi si gioca liberamente.
async function ending(scene) {
  const n = hostOf(scene);
  await play('story.end.phone', n);
  await countdown({ year: STORY.year.whitehat, countMs: STORY.countMs, tripMs: STORY.tripMs });
  hideVarco();
  await play('story.end.gone', n);
  await comeTo(scene, n);
  await play('story.end.price', n);
  to('end');
  await askEnd();
}
