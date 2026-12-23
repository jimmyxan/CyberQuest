// Regole della dimostrazione: a che passo siamo, che cosa si vede, quando si aspetta il giocatore. Niente DOM, niente testi.
import { FADE, STEPS } from './data.js';

// step = passo; time = istante della storia; held = da quanto la storia è ferma ad aspettare;
// live = orologio che non si ferma mai (pioggia, luci, buste); cut = da quanto è cominciato un salto (Infinity = nessuno)
export const newShow = () => ({ step: 0, time: STEPS[0].from, held: 0, live: 0, cut: Infinity });

export const isWaiting = s => s.time >= STEPS[s.step].stop;
export const isLast = s => s.step === STEPS.length - 1;
export const isOver = s => isLast(s) && isWaiting(s);

// Che ora è per il server. Mentre la storia aspetta, il server lavora ancora: alla fine del tratto stabile riparte dal suo inizio.
export function serverTime({ step, time, held }) {
  const { stop, server } = STEPS[step];
  if (time < stop || !server) return time;
  const [from, to] = server;
  const first = Math.max(0, to - stop);
  return held < first ? stop + held : from + (held - first) % (to - from);
}

// Avanza di dt secondi. Se il server riparte dall'inizio del tratto, è un salto: va sfumato.
export function advance(s, dt) {
  const { stop } = STEPS[s.step];
  const rest = Math.max(0, stop - s.time);
  const next = { ...s, time: Math.min(stop, s.time + dt), held: s.held + Math.max(0, dt - rest), live: s.live + dt, cut: s.cut + dt };
  return serverTime(next) < serverTime(s) ? { ...next, cut: 0 } : next;
}

// Passa a un altro passo. Se la storia continua dallo stesso istante non c'è salto e non serve la sfumatura.
function enter(s, step) {
  const from = STEPS[step].from;
  const joined = from === s.time && serverTime(s) === s.time;
  return { ...s, step, time: from, held: 0, cut: joined ? s.cut : 0 };
}
const settle = (s, step) => ({ ...s, step, time: STEPS[step].stop, held: 0, cut: 0 });

// Avanti: se l'animazione è ancora in corso la completa, altrimenti passa al passo dopo.
export function forward(s) {
  if (!isWaiting(s)) return settle(s, s.step);
  return isLast(s) ? s : enter(s, s.step + 1);
}
// Indietro: il passo prima, già completo, per rileggerlo. Rivedi: di nuovo l'animazione di questo passo.
export const back = s => settle(s, Math.max(0, s.step - 1));
export const replay = s => enter(s, s.step);
export const restart = s => enter(s, 0);

// Con "riduci movimento" si vede solo l'immagine finale di ogni passo.
export const forwardStill = s => (isLast(s) ? s : settle(s, s.step + 1));

// Secondi da quando è comparsa la frase del passo; negativo = non ancora.
export const saying = ({ step, time, held }) => time - STEPS[step].say + held;
export const fade = s => Math.min(1, s.cut / FADE);
