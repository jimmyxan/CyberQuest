// Audio del gioco (CLAUDE.md §6.7): la musica del villaggio (o dell'allarme), gli effetti e il farfuglio degli NPC (logic/sound.js).
// I browser lo permettono solo dopo un clic, un tocco o un tasto: fino ad allora, e se qualcosa non va, il gioco resta muto senza errori.
// Volumi: i file della musica sono già tutti uguali (tools/gen_music.py) e gli effetti pure; quanto sta sotto la musica lo dice AUDIO.
import { ctx } from '../context.js';
import { ASSETS } from '../config/assets.config.js';
import { AUDIO } from '../config/game.config.js';
import { RATE, effect, syllable, pitchOf } from '../logic/sound.js';

let ac = null, music = null, el = null;          // contesto, volume della musica, il suo <audio>
let village = null, alarm = false;
let want = null, track = null, timer = 0;        // brano voluto adesso (null = silenzio), brano caricato in el
const buffers = {};

// ---------- effetti e voci ----------
function sound(key, make, rate = 1) {
  if (ac?.state !== 'running' || ctx.save?.sound === false) return;
  if (!buffers[key]) {
    const x = make();
    (buffers[key] = ac.createBuffer(1, x.length, RATE)).getChannelData(0).set(x);
  }
  const s = ac.createBufferSource();
  s.buffer = buffers[key];
  s.playbackRate.value = rate;
  s.connect(ac.destination);
  s.start();
  return s;
}

// name: una chiave di EFFECTS (logic/sound.js).
export const play = name => { sound(name, () => effect(name)); };

// Una sillaba di farfuglio. voice: { g: 'f' | 'm' | 'n', id: nome }. L'intonazione cambia un po' a ogni sillaba. Ritorna la funzione che la ferma.
export function mumble(vowel, { g, id }) {
  const s = sound(`${g}_${vowel}`, () => syllable(vowel, g), pitchOf(id) * (.95 + Math.random() * .1));
  return () => s?.stop();
}

// ---------- musica ----------
// Nei minigiochi tace, tranne quella dell'allarme, che accompagna il countdown.
const wanted = () => (!ac || !village || ctx.save?.music === false || document.hidden ? null
  : alarm ? 'alarm' : ctx.overlays.has('minigame') ? null : village);
const fade = v => music.gain.setTargetAtTime(v, ac.currentTime, AUDIO.fadeMs / 4000);

function sync() {
  const next = wanted();
  if (next === want) return;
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
    if (want === name) fade(AUDIO.music);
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
