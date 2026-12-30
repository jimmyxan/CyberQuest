// Tastiera e comandi touch in un solo punto (CLAUDE.md §6.7).
// Le scene leggono input.dir(); le azioni arrivano ai gestori registrati con input.on().
// Touch, a scelta nelle impostazioni: joystick che compare dove si appoggia il pollice (metà sinistra dello schermo,
// destra per i mancini) oppure "tocca e vai" (azione 'tap' con le coordinate del tocco). In più i tasti azione e il
// fumetto d'azione (pulsanti con data-act). Su PC (modalità tastiera) nulla di tutto questo: solo il clic sulla mappa
// manda 'tap', per chi vuole muoversi così (WorldScene non disegna la traccia).
import { KEYS, TOUCH } from '../config/game.config.js';
import { ctx } from '../context.js';
import { stickDir } from '../logic/touch.js';
import { dropLost } from '../logic/keys.js';

const held = new Set();          // codici dei tasti premuti
const stick = { id: null, ox: 0, oy: 0, x: 0, y: 0, run: false };     // dito sul joystick, centro, direzione
const handlers = {};
const ACTIONS = ['action', 'hit', 'phone', 'map', 'back'];
const MOVES = ['up', 'down', 'left', 'right'];
const actionOf = code => [...ACTIONS, ...MOVES].find(a => KEYS[a].includes(code));
const $stick = () => document.getElementById('stick');

export const input = {
  mode: 'keyboard',
  tapMove: false,                // touch con "tocca e vai" al posto del joystick
  dir() {
    if (stick.x || stick.y) return { x: stick.x, y: stick.y };
    const on = d => KEYS[d].some(c => held.has(c));
    return { x: on('right') - on('left'), y: on('down') - on('up') };
  },
  running: () => stick.run || KEYS.run.some(c => held.has(c)),
  on(action, fn) { handlers[action] = fn; },
};

const fire = (a, arg) => handlers[a]?.(arg);

// 'auto' sceglie in base al dispositivo; il risultato decide se mostrare i comandi touch.
export function applyMode(setting) {
  const coarse = matchMedia('(pointer: coarse)').matches;
  input.mode = setting === 'auto' ? (coarse ? 'touch' : 'keyboard') : setting;
  input.tapMove = input.mode === 'touch' && ctx.save?.move === 'tap';
  const b = document.body.classList;
  b.toggle('touch', input.mode === 'touch');
  b.toggle('tapmove', input.tapMove);
  b.toggle('lefty', input.mode === 'touch' && ctx.save?.hand === 'left');
  release();
}

// Vibrazione breve, solo con i comandi touch. Android: navigator.vibrate. Safari su iPhone non ha vibrate: da iOS 18 un
// interruttore <input switch> premuto da script dà un colpetto, ma solo subito dopo un tocco dell'utente. Altrove
// (iOS più vecchi, computer) non succede niente, senza errori.
export function haptic(kind) {
  if (input.mode !== 'touch') return;
  try {
    if (navigator.vibrate) { navigator.vibrate(TOUCH.haptic[kind]); return; }
    const label = document.createElement('label'), sw = document.createElement('input');
    sw.type = 'checkbox';
    sw.setAttribute('switch', '');
    label.setAttribute('aria-hidden', 'true');
    label.style.display = 'none';
    label.append(sw);
    document.head.append(label);
    label.click();
    label.remove();
  } catch { /* nessuna vibrazione */ }
}

// ---------- joystick e tocca e vai ----------
function press(e) {
  if (e.button !== 0 || ctx.busy()) return;           // solo tocco o tasto sinistro
  if (input.mode !== 'touch' || input.tapMove) { fire('tap', { x: e.clientX, y: e.clientY }); return; }
  const left = e.clientX < innerWidth / 2;
  if (stick.id !== null || left === (ctx.save?.hand === 'left')) return;
  const r = TOUCH.stickRadius;
  Object.assign(stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY });
  Object.assign($stick().style, { left: `${e.clientX - r}px`, top: `${e.clientY - r}px`, right: 'auto', bottom: 'auto' });
  $stick().classList.add('on');
}

function drag(e) {
  if (e.pointerId !== stick.id) return;
  const s = stickDir(e.clientX - stick.ox, e.clientY - stick.oy, TOUCH.stickRadius, TOUCH.deadZone);
  if (s.run && !stick.run) haptic('run');
  Object.assign(stick, { x: s.x, y: s.y, run: s.run });
  $stick().classList.toggle('run', s.run);
  $stick().firstElementChild.style.transform = `translate(${s.knob.x}px, ${s.knob.y}px)`;
}

function release(e) {
  if (e && e.pointerId !== stick.id) return;
  Object.assign(stick, { id: null, x: 0, y: 0, run: false });
  const el = $stick();
  if (!el) return;
  el.removeAttribute('style');
  el.classList.remove('on', 'run');
  el.firstElementChild.removeAttribute('style');
}

// Dopo TOUCH.idleMs senza tocchi i tasti touch si schiariscono (solo estetica: restano premibili).
let idleTimer;
function wake() {
  document.body.classList.remove('idle');
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => document.body.classList.add('idle'), TOUCH.idleMs);
}

export function initInput() {
  // Prima di tutti (capture): i minigiochi fermano i keydown.
  for (const type of ['keydown', 'keyup']) addEventListener(type, e => dropLost(held, e, KEYS.run), true);
  addEventListener('contextmenu', () => held.clear(), true);       // il menu del tasto destro si prende i rilasci
  addEventListener('keydown', e => {
    if (e.metaKey || e.altKey) return;                             // scorciatoie del browser e del sistema
    // in uno slider solo ← e → sono suoi: gli altri tasti fanno quello che fanno sempre (su e giù cambiano riga, Esc chiude)
    if (e.target.closest?.('input, textarea, select') && !(e.target.type === 'range' && !['ArrowLeft', 'ArrowRight'].includes(e.code))) return;
    if (KEYS.run.includes(e.code)) { held.add(e.code); return; }
    const a = actionOf(e.code);
    if (!a) return;
    // Telefono, dialogo e Varco: frecce/WASD spostano il focus tra i pulsanti.
    if (['phone', 'dialog', 'varco'].some(o => ctx.overlays.has(o)) && MOVES.includes(a)) { e.preventDefault(); fire('nav', a); return; }
    // A gioco libero i tasti del gioco non devono attivare pulsanti col focus; con una finestra aperta sì.
    // Nel dialogo risponde sempre next(): altrimenti l'Invio che mostra una domanda premerebbe anche il suo primo pulsante.
    if (!ctx.busy() || a === 'phone' || a === 'back' || ctx.overlays.has('dialog')) e.preventDefault();
    if (MOVES.includes(a)) { held.add(e.code); return; }
    if (!e.repeat) fire(a, e.code);
  });
  addEventListener('keyup', e => held.delete(e.code));
  addEventListener('blur', () => { held.clear(); release(); });

  document.documentElement.style.setProperty('--stick-r', `${TOUCH.stickRadius}px`);
  document.getElementById('game').addEventListener('pointerdown', press);
  addEventListener('pointermove', drag);
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  addEventListener('pointerdown', wake, true);
  wake();

  for (const b of document.querySelectorAll('#touch [data-act]')) {
    b.addEventListener('pointerdown', e => { e.preventDefault(); fire(b.dataset.act); });
    b.addEventListener('pointerup', () => haptic('tap'));
  }
  document.addEventListener('contextmenu', e => { if (e.target.closest(input.mode === 'touch' ? '#touch, #game' : '#touch')) e.preventDefault(); });
}
