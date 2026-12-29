// Avvisi a schermo: toast, titolo della mappa, obiettivo, suggerimento di interazione, fumetto d'azione.
import { ctx } from '../context.js';
import { $, el, pixelIcon } from './dom.js';

const TOAST_MS = 3500, SAVE_ERROR_MS = 12_000, BANNER_MS = 2500;

export function toast(text, ms = TOAST_MS) {
  const t = el('div', { class: 'toast', role: 'status' }, text);
  $('toasts').append(t);
  setTimeout(() => t.remove(), ms);
}

// Salvataggio non riuscito (memoria piena o bloccata): il giocatore deve saperlo prima di chiudere la pagina.
ctx.on('saveError', () => toast(ctx.t('save.error'), SAVE_ERROR_MS));

// La mappa non si è caricata: finestra con «Riprova».
export function offline(retry) {
  const root = $('offline'), button = root.querySelector('button');
  root.hidden = false;
  ctx.open('offline');
  button.onclick = () => { root.hidden = true; ctx.close('offline'); retry(); };
  button.focus();
}

let bannerTimer;
export function banner(text) {
  const b = $('banner');
  b.textContent = text;
  b.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => b.classList.remove('show'), BANNER_MS);
}

// Obiettivo da seguire, in alto al centro: key = chiave del testo, null = nessuno.
// done: l'obiettivo è raggiunto; resta a schermo con la spunta per DONE_MS, poi sparisce.
// Tre livelli, vince il primo che c'è: activity = attività aperta (sopra la sua finestra), step = tutorial e Mirtilla,
// next = prossima sfida (ui/quest.js).
const DONE_MS = 4000;
// smartphone: sparita la striscia dell'obiettivo (goal-away in index.html) il minigioco è più alto; chi si misura da solo ascolta resize
addEventListener('animationend', e => { if (e.animationName === 'goal-away') dispatchEvent(new Event('resize')); });
const goals = { activity: null, step: null, next: null }, goalTimers = {};
export function objective(key, done = false, level = 'step') {
  clearTimeout(goalTimers[level]);
  if (done && level === 'activity' && goals.step) key = null;      // il tutorial e Mirtilla mostrano già il loro
  goals[level] = key ? { key, done } : null;
  if (key && done) goalTimers[level] = setTimeout(() => objective(null, false, level), DONE_MS);
  paintObjective();
}

function paintObjective() {
  const box = $('objective'), text = box.querySelector('.ot');
  const { key, done } = goals.activity ?? goals.step ?? goals.next ?? { key: null };
  box.hidden = !key;
  document.body.classList.toggle('objective', !!key);
  document.body.classList.toggle('playing', !!goals.activity && !done);
  if (!key) return;
  if (text.dataset.t !== key || box.classList.contains('done') !== done) {      // riavvia l'animazione solo se cambia
    box.classList.remove('in');
    void box.offsetWidth;
    box.classList.add('in');
  }
  box.classList.toggle('done', done);
  box.querySelector('.ol').dataset.t = done ? 'objective.done' : 'objective.label';
  text.dataset.t = key;                                  // data-t: al cambio di lingua lo aggiorna fillTexts
  for (const e of box.querySelectorAll('[data-t]')) e.textContent = ctx.t(e.dataset.t);
}

export function hint(text) {
  const h = $('hint');
  if (!text) { h.hidden = true; return; }
  if (h.textContent !== text) h.textContent = text;
  h.hidden = false;
}

// Icone pixel 9x9 delle azioni touch: fumetto e tasti azione.
const ICONS = {
  npc: ['.........', '.#######.', '#########', '##.#.#.##', '#########', '.#######.', '..##.....', '.#.......', '.........'],
  activity: ['#########', '#.......#', '#.#.....#', '#..#....#', '#.#..##.#', '#.......#', '#########', '...###...', '.#######.'],
  wardrobe: ['.##...##.', '####.####', '#########', '.#######.', '..#####..', '..#####..', '..#####..', '..#####..', '.........'],
  sign: ['.........', '#########', '#.......#', '#.#####.#', '#.......#', '#########', '....#....', '....#....', '....#....'],
  hit: ['.......##', '......###', '.....###.', '#...###..', '.#.###...', '..###....', '..##.....', '.#..#....', '#........'],
};
ICONS.terminal = ICONS.activity;
ICONS.varco = ['..#####..', '.#.....#.', '#..###..#', '#.#...#.#', '#.#.#.#.#', '#.#.###.#', '#..#...#.', '.#......#', '..######.'];

// Fumetto d'azione (solo touch, CLAUDE.md §6.7): sopra la cosa più vicina con cui si interagisce, con la sua icona.
// Toccarlo fa l'azione. kind null = nessuno; x, y = punto dello schermo (px CSS) su cui poggia la punta del fumetto;
// label = cosa fa, per i lettori di schermo.
let bubbleKind = null;
export function bubble(kind, x, y, label) {
  if (!kind && !bubbleKind) return;
  const b = $('bubble');
  b.hidden = !kind;
  if (!kind) { bubbleKind = null; return; }
  b.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
  if (b.getAttribute('aria-label') !== label) b.setAttribute('aria-label', label);
  if (kind === bubbleKind) return;
  bubbleKind = kind;
  b.replaceChildren(pixelIcon(ICONS[kind]));
}

// Tasti azione touch (CLAUDE.md §6.7): compaiono solo quando l'azione è possibile, con icona e nome.
// action = interagisci, hit = colpisci: { kind, text, label } oppure null (tasto nascosto).
let shownActs = '';
export function actions(action, hit) {
  const key = JSON.stringify([action, hit]);
  if (key === shownActs) return;
  shownActs = key;
  for (const [act, a] of [['action', action], ['hit', hit]]) {
    const b = document.querySelector(`#acts [data-act="${act}"]`), appear = b.hidden && a;
    b.hidden = !a;
    if (!a) continue;
    b.querySelector('.ic').replaceChildren(pixelIcon(ICONS[a.kind]));
    b.querySelector('.lb').textContent = a.text;
    b.setAttribute('aria-label', a.label);
    if (appear) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
  }
}

// Il giocatore si sta muovendo: in touch l'icona del telefono si schiarisce (solo estetica, resta premibile).
export const moving = on => document.body.classList.toggle('moving', on);
