// Audio del gioco (CLAUDE.md §6.7): la musica del villaggio (o dell'allarme), gli effetti e il farfuglio degli NPC (logic/sound.js).
// I browser lo permettono solo dopo un clic, un tocco o un tasto: fino ad allora, e se qualcosa non va, il gioco resta muto senza errori.
// Volumi: i file della musica sono già tutti uguali (tools/gen_music.py), effetti e voci pure; quanto sta sotto la musica lo dice AUDIO, e il
// giocatore regola musica ed effetti dal telefono (`music` e `sound` nel salvataggio, da 0 a 1).
import { ctx } from '../context.js';
import { ASSETS } from '../config/assets.config.js';
import { AUDIO } from '../config/game.config.js';
import { RATE, VOICES, effect, rateOf } from '../logic/sound.js';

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

// Farfuglio: SLOTS frasi da SLOT secondi, una dopo l'altra, in un file per voce (tools/gen_voices.py). Si comincia da una a caso.
// voice: { g: 'f' | 'm' | 'n', id: nome }. Ritorna la funzione che la ferma: stop() subito, stop(true) lasciando finire almeno una sillaba.
const SLOT = 3, SLOTS = 10, MIN_S = .3;
async function loadVoice(file) {
  try {
    const data = await (await fetch(ASSETS[`voice_${file}`])).arrayBuffer();
    buffers[`voice_${file}`] = await new Promise((ok, ko) => ac.decodeAudioData(data, ok, ko));      // con le funzioni: i Safari vecchi non danno una Promise
  } catch (e) { console.warn('voce non disponibile:', e?.message); }
}

export function mumble({ g, id }) {
  const buffer = buffers[`voice_${VOICES[g].file}`];
  if (!buffer || !canPlay()) return () => {};
  const s = ac.createBufferSource(), gain = ac.createGain(), t0 = ac.currentTime;
  s.buffer = buffer;
  s.loop = true;
  s.playbackRate.value = rateOf(g, id);
  s.connect(gain).connect(fx);
  s.start(t0, Math.floor(Math.random() * SLOTS) * SLOT);
  return soft => {
    const end = soft ? Math.max(ac.currentTime, t0 + MIN_S) : ac.currentTime, len = soft ? .09 : .02;
    gain.gain.setValueAtTime(1, end);
    gain.gain.linearRampToValueAtTime(0, end + len);
    s.stop(end + len);
  };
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
    for (const v of new Set(Object.values(VOICES).map(x => x.file))) loadVoice(v);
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
