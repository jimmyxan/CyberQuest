// Smartphone e tablet: si gioca in orizzontale e a schermo intero (CLAUDE.md §6.7). Finché manca una delle due cose #gate copre tutto,
// con un'animazione pixel che mostra cosa fare. Dove il browser lo permette (Android, iPad) c'è il pulsante. Safari su iPhone non dà lo
// schermo intero alle pagine: lì il gioco si apre senza barre dalla schermata Home (manifest.json), e #gate spiega come.
import { ctx } from '../context.js';
import { SAVE_KEY } from '../logic/save.js';
import { $, pixelIcon } from './dom.js';

const page = document.documentElement;
const coarse = matchMedia('(pointer: coarse)'), portrait = matchMedia('(orientation: portrait)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const request = page.requestFullscreen ?? page.webkitRequestFullscreen;
const canFull = !!request && !!(document.fullscreenEnabled ?? document.webkitFullscreenEnabled);
const ios = !canFull && /iP(hone|od|ad)/.test(navigator.userAgent);
const isApp = () => !!navigator.standalone || ['standalone', 'fullscreen'].some(m => matchMedia(`(display-mode: ${m})`).matches);
const isFull = () => !!(document.fullscreenElement ?? document.webkitFullscreenElement) || isApp();
let skipped = false;                       // «Continua così»: vale fino alla prossima apertura

// Si sta scrivendo in un campo di testo (nickname, chat con Ada, minigiochi)? Su iPad Safari non lascia scrivere a schermo intero:
// appena si tocca il campo e sale la tastiera esce dallo schermo intero. Mentre si scrive #gate non compare, altrimenti coprirebbe
// il campo; torna quando il campo perde il focus o sparisce (si chiude la finestra che lo contiene).
const TEXT_TYPES = /^(text|search|email|url|tel|password|number)$/;
function typing() {
  const e = document.activeElement;
  if (!e?.getClientRects().length || e.readOnly || e.disabled) return false;
  return e.isContentEditable || e.tagName === 'TEXTAREA' || (e.tagName === 'INPUT' && TEXT_TYPES.test(e.type));
}

// Per le impostazioni del telefono: c'è un modo di andare a schermo intero, e non ci siamo già?
export const canGoFull = () => (canFull || ios) && !isFull();
export async function goFull() {
  if (!canFull) { skipped = false; return update(); }                       // iPhone: di nuovo le istruzioni
  try {
    await request.call(page, { navigationUI: 'hide' });
    if (coarse.matches) await screen.orientation?.lock?.('landscape').catch(() => {});       // Android si gira da solo; altrove si ruota a mano
  } catch { skipped = true; }                                               // rifiutato dal browser: si gioca lo stesso
  update();
}

function update() {
  const gate = $('gate'), turn = portrait.matches, full = !skipped && canGoFull(), show = coarse.matches && (turn || full) && !typing();
  gate.dataset.need = turn && full ? 'both' : turn ? 'turn' : 'full';
  page.classList.toggle('notch-left', window.orientation === 90);            // da che parte sta la fotocamera (index.html, --safe-l e --safe-r)
  page.classList.toggle('notch-right', window.orientation === -90);
  gate.dataset.how = ios ? 'home' : 'button';
  const title = gate.querySelector('h2');
  title.dataset.t = `gate.${gate.dataset.need}`;
  title.textContent = ctx.t(title.dataset.t);
  if (show === !gate.hidden) return;
  gate.hidden = !show;
  if (show) { ctx.open('gate'); requestAnimationFrame(draw); } else ctx.close('gate');
}

const STEP_ICONS = [
  ['.....#.....', '....###....', '...#.#.#...', '.....#.....', '.###.#.###.', '.#...#...#.', '.#...#...#.', '.#.......#.', '.#.......#.', '.#########.', '...........'],
  ['...........', '.#########.', '.#.......#.', '.#...#...#.', '.#...#...#.', '.#.#####.#.', '.#...#...#.', '.#...#...#.', '.#.......#.', '.#########.', '...........'],
  ['.....#.....', '....###....', '...#####...', '..#######..', '.#########.', '..#######..', '..###.###..', '..##...##..', '..##...##..', '..##...##..', '...........'],
];

export function initScreen() {
  const gate = $('gate');
  gate.querySelectorAll('li .ic').forEach((e, i) => e.append(pixelIcon(STEP_ICONS[i])));
  gate.querySelector('.g-new').hidden = !localStorage.getItem(SAVE_KEY);    // l'app della schermata Home ha una memoria sua
  gate.querySelector('.g-go').addEventListener('click', goFull);
  gate.querySelector('.g-skip').addEventListener('click', () => { skipped = true; update(); });
  addEventListener('orientationchange', update);
  for (const m of [portrait, coarse]) m.addEventListener('change', update);
  for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, update);
  let later = 0;                                                            // finito di scrivere: si aspetta che la tastiera scenda
  document.addEventListener('focusin', () => clearTimeout(later));          // e che il focus non sia passato a un altro campo
  document.addEventListener('focusout', () => { clearTimeout(later); later = setTimeout(update, 400); });
  ctx.on('overlays', update);                                               // finestra chiusa con il focus ancora nel suo campo
  update();
}

// ---------- animazione: il telefono si gira, la barra del browser sparisce, il gioco riempie lo schermo ----------
// Ogni pixel si calcola ruotando il disegno, così restano quadretti anche a metà giro. Tempi in ms.
const W = 72, H = 56, FRAME = 80, TURN = 700, FLAT = 1350, SLIDE = 1900, CLEAN = 2220, LOOP = 4600;
const HERO = ['.gggg.', 'gggggg', '.ssss.', '.sksk.', '.bbbb.', 'sbbbbs', '.nnnn.', '.n..n.'];
const TREE = ['..ttt..', '.ttttt.', 'ttutttt', 'tttttut', '.ttttt.', '...w...', '...w...'];
const PIN = ['yyy', 'yky', 'yyy', '.y.'];
const COLORS = { g: '#5d7f3c', s: '#f0c39a', k: '#2b1b12', b: '#8a5a34', n: '#33415f', t: '#2f8f46', u: '#56b765', w: '#7a4e2c', y: '#facc15' };
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const RGB = Object.fromEntries(Object.entries({ ...COLORS, ink: '#07090b', case: '#5a626e', light: '#8a93a1', lens: '#8bf5a6', grass: '#3f9f50', tuft: '#378c47',
  road: '#d9cfae', edge: '#b9ad88', bar: '#dfe4ec', url: '#aab3c2', arrow: '#8bf5a6' }).map(([k, c]) => [k, rgb(c)]));
const at = (rows, x, y) => { const c = rows[y]?.[x]; return c && c !== '.' ? RGB[c] : null; };

function game(x, y, walk, bar) {            // schermo del telefono: 41 × 21 pixel
  if (y < bar) return x > 9 && x < 31 && y > bar - 5 && y < bar - 1 ? RGB.url : RGB.bar;
  const hero = at(HERO, x - 4 - walk, y - 8 - (walk % 2));
  return hero ?? at(PIN, x - 33, y - 1) ?? at(TREE, x - 31, y - 5) ?? at(TREE, x - 14, y + 1)
    ?? (y > 12 && y < 18 ? RGB.road : y === 12 || y === 18 ? RGB.edge : (x * 7 + y * 5) % 13 ? RGB.grass : RGB.tuft);
}

function phone(u, v, lit, walk, bar) {      // u lungo il lato lungo, v lungo quello corto, dal centro
  const a = Math.abs(u), b = Math.abs(v);
  if (a > 25 || b > 13 || a + b > 36) return null;
  if (a > 24 || b > 12 || a + b > 35) return RGB.ink;
  if (a <= 20 && b <= 10) { const c = game(u + 20, v + 10, walk, bar); return lit ? c : c.map(n => n * .5); }
  if (a <= 21 && b <= 11) return RGB.ink;
  return u === -23 && b <= 1 ? RGB.lens : v === -12 || u === -24 ? RGB.light : RGB.case;
}

// Due frecce curve attorno al telefono, nel verso in cui si gira.
function arrow(x, y) {
  if (x < 0) { x = -x; y = -y; }
  const r = Math.hypot(x, y), deg = Math.atan2(-y, x) * 180 / Math.PI;
  return (Math.abs(r - 25) < 1.3 && deg > 12 && deg < 50) || (deg >= 48 && deg < 62 && Math.abs(r - 25) < (62 - deg) / 2.6);
}

let start = 0, last = -1;
function draw(now) {
  const gate = $('gate');
  if (gate.hidden) { start = 0; return; }
  start ||= now;
  const turn = gate.dataset.need !== 'full', from = turn ? 0 : FLAT, frame = Math.floor((now - start) / FRAME);
  requestAnimationFrame(draw);
  if (frame === last) return;
  last = frame;
  const t = calm.matches ? (turn ? 0 : LOOP) : from + (frame * FRAME) % (LOOP - from);
  const k = Math.min(1, Math.max(0, (t - TURN) / (FLAT - TURN - 150))), th = (1 - k * k * (3 - 2 * k)) * Math.PI / 2, cos = Math.cos(th), sin = Math.sin(th);
  const bar = gate.dataset.need === 'turn' ? 0 : Math.round(7 * (1 - Math.min(1, Math.max(0, (t - SLIDE) / (CLEAN - SLIDE)))));
  const walk = Math.max(0, Math.min(20, Math.floor((t - CLEAN) / 100)));
  const g = gate.querySelector('canvas').getContext('2d'), img = g.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = x - W / 2, dy = y - H / 2;
    const c = phone(Math.round(dx * cos + dy * sin), Math.round(dy * cos - dx * sin), k === 1, walk, bar) ?? (k < .6 && arrow(dx, dy) ? RGB.arrow : null);
    if (c) img.data.set([...c, 255], (y * W + x) * 4);
  }
  g.putImageData(img, 0, 0);
}
