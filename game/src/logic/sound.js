// Effetti del gioco calcolati campione per campione, senza file, e ritmo del testo che compare parlando (CLAUDE.md §6.7). Niente Web Audio
// qui: lo usa ui/audio.js. Ogni effetto esce da level() con lo stesso volume percepito, quindi un effetto nuovo non può essere più forte o più debole degli altri.
export const RATE = 22050;
export const LOUD = 0.1;                 // volume percepito di ogni suono (loudness), 1 = massimo
const PEAK = 0.9;

// Un pezzo di un effetto: [forma, da Hz, a Hz, inizio s, durata s, forza]. noise: rumore; gli Hz sono il taglio del filtro (basso = tonfo, alto = foglie).
export const EFFECTS = {
  notif: [['tri', 880, 880, 0, .16, 1], ['tri', 1175, 1175, .12, .35, 1]],
  ency: [['tri', 523, 523, 0, .2, 1], ['tri', 659, 659, .09, .2, 1], ['tri', 784, 784, .18, .2, 1], ['tri', 1047, 1047, .27, .6, 1], ['sine', 2093, 2093, .33, .5, .3]],
  alert: [0, .36].flatMap(t => [['square', 988, 988, t, .13, 1], ['square', 740, 740, t + .15, .16, 1]]),        // la 2FA
  ring: [0, .75].flatMap(t => [0, 1, 2, 3, 4, 5].map(i => ['tri', i % 2 ? 1047 : 1319, i % 2 ? 1047 : 1319, t + i * .08, .1, 1])),
  plant: [['noise', 3500, 1200, 0, .14, 1], ['sine', 170, 80, 0, .12, 1.2]],
  bush: [['noise', 5000, 1500, 0, .3, 1], ['noise', 4000, 2000, .12, .3, .7]],
  fell: [['noise', 6000, 2500, 0, .06, 1.6], ['square', 140, 90, .04, .3, .15], ['noise', 1500, 5000, .1, .45, .5], ['sine', 120, 45, .5, .35, 2], ['noise', 4000, 900, .5, .45, 1]],     // schianto, caduta, tonfo (BREAK.fallMs)
  hit: [['noise', 2500, 500, 0, .1, 1.4], ['square', 230, 80, 0, .12, .6]],
  down: [['square', 420, 90, 0, .4, .5], ['noise', 1800, 400, .38, .2, 1.4], ['sine', 110, 50, .38, .2, 1.5]],
  block: [['sine', 1760, 1740, 0, .22, 1], ['sine', 2637, 2620, 0, .14, .6]],                                   // NPC della storia: non si colpisce
  alarm: [0, .6, 1.2].flatMap(t => [['square', 520, 880, t, .3, 1], ['square', 880, 520, t + .3, .3, 1]]),
  count: [['square', 660, 660, 0, .14, 1]],
  trip: [['sine', 110, 1760, 0, 1, 1], ['tri', 220, 2640, .1, .9, .4], ['noise', 400, 6000, 0, 1.1, .7]],
};

const WAVES = { sine: p => Math.sin(2 * Math.PI * p), tri: p => 1 - 4 * Math.abs((p % 1) - .5), square: p => (p % 1 < .5 ? .6 : -.6) };
// rumore sempre uguale: un effetto si può confrontare con sé stesso nei test
const noise = () => { let s = 1; return () => { s = Math.imul(s, 48271) % 0x7fffffff; return s / 0x7fffffff; }; };

export function effect(name) {
  const parts = EFFECTS[name], out = new Float32Array(Math.ceil(Math.max(...parts.map(p => p[3] + p[4])) * RATE));
  for (const [wave, from, to, at, dur, gain] of parts) {
    const n = Math.floor(dur * RATE), start = Math.floor(at * RATE), rnd = noise();
    let phase = 0, low = 0;
    for (let i = 0; i < n && start + i < out.length; i++) {
      const u = i / n, hz = from * (to / from) ** u, env = Math.min(1, i / (RATE * .004)) * (1 - u) ** 1.7;
      phase += hz / RATE;
      if (wave === 'noise') low += (1 - Math.exp(-2 * Math.PI * hz / RATE)) * (rnd() - low);
      out[start + i] += gain * env * (wave === 'noise' ? low * 1.6 : WAVES[wave](phase));
    }
  }
  return level(out);
}

// Volume percepito: la parte più forte del suono (125 ms, come i fonometri: un colpo breve sembra più debole di uno lungo), senza i bassi profondi, che gli altoparlanti di un telefono non fanno sentire.
export function loudness(x) {
  const win = Math.floor(RATE * .125), k = 1 - Math.exp(-2 * Math.PI * 150 / RATE), e = new Float32Array(x.length);
  let low = 0, sum = 0, max = 0;
  for (let i = 0; i < x.length; i++) {
    low += k * (x[i] - low);
    e[i] = (x[i] - low) ** 2;
    sum += e[i] - (i >= win ? e[i - win] : 0);
    max = Math.max(max, sum);
  }
  return Math.sqrt(max / win);
}

function level(x) {
  const k = LOUD / loudness(x);
  return x.map(v => Math.max(-PEAK, Math.min(PEAK, v * k)));
}

// ---------- farfuglio ----------
// Due letture vere rimescolate (tools/gen_voices.py): f donna, m uomo; n è il giocatore, di cui non si sa: la voce f più bassa.
// hz = altezza media della registrazione; rate = velocità a cui si suona.
export const VOICES = { f: { file: 'f', hz: 190, rate: 1 }, m: { file: 'm', hz: 97, rate: 1 }, n: { file: 'f', hz: 190, rate: .85 } };

// Ognuno ha la sua voce, un po' più alta o più bassa: sempre la stessa per lo stesso nome.
export function rateOf(voice, name = '') {
  let h = 7;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 1009;
  return VOICES[voice].rate * (.93 + .16 * h / 1008);
}

// ---------- testo che compare parlando ----------
// Una battuta lettera per lettera: [{ t: ms dall'inizio, n: caratteri visibili, talk: la voce si sente }]. La punteggiatura fa una pausa; alla
// fine di una frase tace anche la voce.
const CHAR_MS = 20, COMMA_MS = 90, STOP_MS = 220;
const STOP = /[.!?…]/;
export function speech(text) {
  const out = [], chars = [...text];
  let t = 0, n = 0;
  for (const [i, c] of chars.entries()) {
    n += c.length;
    out.push({ t, n, talk: !STOP.test(c) });
    t += CHAR_MS + (STOP.test(c) ? (STOP.test(chars[i + 1] ?? '') ? 0 : STOP_MS) : /[,;:]/.test(c) ? COMMA_MS : 0);      // «...» è una pausa sola
  }
  return out;
}
