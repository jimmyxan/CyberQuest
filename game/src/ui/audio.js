// Audio del gioco (CLAUDE.md §6.7): la musica del villaggio (o dell'allarme), gli effetti e le notine di chi parla (logic/sound.js).
// I browser lo permettono solo dopo un clic, un tocco o un tasto: fino ad allora, e se qualcosa non va, il gioco resta muto senza errori.
// Volumi: i file della musica sono già tutti uguali (tools/gen_music.py), effetti pure; quanto sta sotto la musica lo dice AUDIO, e il
// giocatore regola musica ed effetti dal telefono (`music` e `sound` nel salvataggio, da 0 a 1).
import { ctx } from '../context.js';
import { ASSETS } from '../config/assets.config.js';
import { AUDIO } from '../config/game.config.js';
import { RATE, effect, pitchOf } from '../logic/sound.js';

let ac = null, music = null, fx = null, el = null;      // contesto, volume della musica e degli effetti, <audio> della musica
let village = null, alarm = false;
let want = null, track = null, timer = 0;        // brano voluto adesso (null = silenzio), brano caricato in el
const buffers = {};

// Slider -> volume: al quadrato, così a metà corsa si sente circa la metà.
const heard = (v = 1) => v * v;

// ---------- effetti e voci ----------
const canPlay = () => ac?.state === 'running' && ctx.save?.sound !== 0;

// name: una chiave di EFFECTS (logic/sound.js).
export function play(name) {
  if (!canPlay()) return;
  if (!buffers[name]) {
    const x = effect(name);
    (buffers[name] = ac.createBuffer(1, x.length, RATE)).getChannelData(0).set(x);
  }
  const s = ac.createBufferSource();
  s.buffer = buffers[name];
  s.connect(fx);
  s.start();
}

// Una notina morbida di chi parla: { g: 'f' | 'm' | 'n', id: nome }. Ogni volta un po' diversa, così non è un suono solo ripetuto.
export function bip({ g, id }) {
  if (!canPlay()) return;
  const o = ac.createOscillator(), gain = ac.createGain(), t = ac.currentTime;
  o.type = 'triangle';
  o.frequency.value = pitchOf(g, id) * (.94 + .12 * Math.random());
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(AUDIO.bip, t + .006);
  gain.gain.exponentialRampToValueAtTime(.001, t + .07);
  o.connect(gain).connect(fx);
  o.start();
  o.stop(t + .08);
}

// ---------- musica ----------
// Nei minigiochi continua, un po' più bassa (AUDIO.inGame).
const wanted = () => (!ac || !village || ctx.save?.music === 0 || document.hidden ? null : alarm ? 'alarm' : village);
const level = () => AUDIO.music * heard(ctx.save?.music) * (ctx.overlays.has('minigame') ? AUDIO.inGame : 1);
const fade = v => music.gain.setTargetAtTime(v, ac.currentTime, AUDIO.fadeMs / 4000);

function sync() {
  const next = wanted();
  fx.gain.value = heard(ctx.save?.sound);
  if (next === want) { if (next && next === track && !el.paused) fade(level()); return; }
  want = next;
  clearTimeout(timer);
  if (!el.paused) fade(0);
  timer = setTimeout(start, el.paused ? 0 : AUDIO.fadeMs);
}

// Lo stesso brano riprende da dov'era. Il file si scarica intero (2–4 MB) e si suona dalla memoria: così il ripetersi non dipende dalla rete.
// ponytail: `loop` di <audio> lascia una pausa di pochi centesimi di secondo fra una ripetizione e l'altra; per toglierla servirebbe decodificare tutto il brano, 100 MB di memoria su uno smartphone.
async function start() {
  el.pause();
  const name = want;
  if (!name) return;
  try {
    if (track !== name) {
      const r = await fetch(ASSETS[`music_${name}`]);
      if (!r.ok) throw new Error(`musica ${name}: ${r.status}`);
      const file = await r.blob();
      if (want !== name) return;
      if (track) URL.revokeObjectURL(el.src);
      el.src = URL.createObjectURL(file);
      track = name;
    }
    await el.play();
    if (want === name) fade(level());
  } catch (e) {
    if (want !== name) return;
    console.warn('musica non disponibile, riprovo:', e.message);
    timer = setTimeout(() => { want = null; sync(); }, AUDIO.retryMs);
  }
}

export function setVillage(v) { village = v; if (ac) sync(); }
export function setAlarm(on) { alarm = on; if (ac) sync(); }

function unlock() {
  if (!ac) {
    const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    music = ac.createGain();
    music.gain.value = 0;
    fx = ac.createGain();
    fx.connect(ac.destination);
    el = new Audio();
    el.loop = true;
    ac.createMediaElementSource(el).connect(music).connect(ac.destination);     // così il volume si regola anche su iPhone
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
  sync();
}

export function initAudio() {
  for (const type of ['pointerup', 'keydown', 'click']) addEventListener(type, unlock, true);     // capture: i minigiochi fermano i keydown
  for (const e of ['overlays', 'audio']) ctx.on(e, () => ac && sync());
  // scheda nascosta o telefono bloccato: silenzio subito
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (!document.hidden) { ac.resume().catch(() => {}); return sync(); }
    clearTimeout(timer);
    want = null;
    el.pause();
    ac.suspend().catch(() => {});
  });
}
