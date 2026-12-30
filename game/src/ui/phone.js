// Telefono simulato (CLAUDE.md §1): sale dal basso con T o con l'icona.
// App: Ada (chat, ui/chat.js), Enciclopedia (capitoli per villaggio + Phishing), Mappa, Impostazioni.
// Le notifiche aprono l'Enciclopedia sulla voce o sul capitolo a cui si riferiscono (openNotif).
// Eccezione: un'attività con una domanda (PROMPTS, es. wh_2fa) è una sorpresa (evento `surprise` di ui/quest.js): niente banner né
// squillo, il telefono si apre da solo sulla domanda. Finché non si risponde non si chiude; la risposta avvia il minigioco.
import { ctx } from '../context.js';
import * as Ency from '../logic/encyclopedia.js';
import * as Notif from '../logic/notifications.js';
import { villageOf } from '../logic/progress.js';
import { LANGS, CONTROL_MODES, MINIMAP_SIZES, MOVE_MODES, HANDS } from '../logic/save.js';
import { startActivity, isPlayable, isBroken, PROMPTS } from '../minigames/index.js';
import { applyMode, haptic, input } from './input.js';
import { tourStep } from '../scenes/tutorial.js';
import { openMap } from './minimap.js';
import { canGoFull, goFull } from './screen.js';
import { chatView } from './chat.js';
import { play } from './audio.js';
import { $, el, fillTexts, pixelIcon } from './dom.js';
import ICONS from '../data/icons.js';

const stack = [];               // schermate aperte: [{ view, arg }]
const BANNER_MS = 5000;         // un banner di notifica sparisce dopo questo tempo (tranne quelli con un'attività)
const ASK_MS = 1200;            // dopo una risposta sbagliata, attesa prima che la domanda torni
let returnTo = null;            // elemento del minigioco a cui torna il focus chiudendo la chat
let modal = false;              // sullo schermo c'è una domanda: il telefono non si chiude
const t = (k, v) => ctx.t(k, v);

export function notifText(n) {
  switch (n.key) {
    case 'tour': return t('notif.tour', { nick: ctx.save.nick });
    case 'ency': return t('notif.ency', { title: t(`ency.${n.ref}.title`) });
    case 'debug': case 'debugact': return t(`notif.${n.key}`, { n: n.ref });
    default: return t(`notif.${n.key}.${n.ref}`, { nick: ctx.save.nick });
  }
}

const isOpen = () => ctx.overlays.has('phone');
const pending = n => Notif.isPending(ctx.save, n, isPlayable);     // notifica che avvia un'attività da fare e giocabile
const asking = n => pending(n) && !!PROMPTS[n.action];              // ...che comincia con una domanda nel telefono
const badge = n => (n ? el('span', { class: 'badge', 'aria-label': t('phone.unread', { n }) }, String(n)) : null);
const newTag = () => el('span', { class: 'tag' }, t('badge.new'));
const time = at => new Date(at).toLocaleTimeString(ctx.language, { hour: '2-digit', minute: '2-digit' });

// Una schermata = titolo + contenuto.
const VIEWS = {
  home: () => [null, el('div', { class: 'apps' },
    appButton('ada', 0),
    appButton('ency', Ency.unreadCount(ctx.save)),
    appButton('map', 0, () => { closePhone(); openMap(); }),
    appButton('settings', 0))],

  ada: () => ['Ada · AI', chatView(closePhone)],

  ency: () => [t('app.ency'), el('ul', { class: 'list' }, ...Ency.chapters(ctx.save).map(ch =>
    el('li', {}, el('button', { class: 'row', onclick: () => go('chapter', ch.id) },
      el('span', { class: 'grow' }, t(`chapter.${ch.id}`)),
      el('span', { class: 'muted' }, t('ency.count', { n: ch.entries.length })),
      badge(ch.entries.filter(e => !e.read).length)))))],

  chapter: id => {
    const entries = Ency.chapters(ctx.save).find(c => c.id === id).entries;
    if (!entries.length) return [t(`chapter.${id}`), el('p', { class: 'empty' }, t('ency.empty'))];
    return [t(`chapter.${id}`), el('ul', { class: 'list' }, ...entries.map(e =>
      el('li', {}, el('button', { class: 'row', onclick: () => go('entry', e.id) },
        el('span', { class: 'grow' }, t(`ency.${e.id}.title`)), e.read ? null : newTag()))))];
  },

  entry: id => {
    Ency.markRead(ctx.save, id);
    ctx.persist();
    refreshBadge();
    return [t(`ency.${id}.title`), el('article', { class: 'entry' }, el('p', {}, t(`ency.${id}.body`)))];
  },

  // Notifica che non porta all'Enciclopedia: il messaggio di Ada nel tutorial e le attività che partono dal telefono (es. la 2FA).
  message: id => {
    const n = ctx.save.notif[id];
    if (asking(n)) { modal = true; return [null, askCard(id, n)]; }
    if (n.key === 'tour' && tourStep() === 'phone' && input.mode === 'touch') { modal = true; return ['Ada', moveCard()]; }
    return [n.key === 'tour' ? 'Ada' : null, el('article', { class: 'entry' },
      el('p', {}, notifText(n)), el('p', { class: 'muted' }, time(n.at)),
      pending(n) && el('button', { class: 'pill', onclick: () => { closePhone(); startActivity(n.action); } }, t('notif.open')))];
  },

  settings: () => [t('app.settings'), el('div', { class: 'settings' },
    el('p', {}, t('settings.player', { nick: ctx.save.nick })),
    choice('settings.lang', LANGS, ctx.save.lang, l => `lang.${l}`, l => {
      ctx.save.lang = l; ctx.persist(); ctx.emit('lang');
    }),
    choice('settings.ctrl', CONTROL_MODES, ctx.save.ctrl, m => `ctrl.${m}`, m => {
      ctx.save.ctrl = m; ctx.persist(); applyMode(m);
    }),
    input.mode === 'touch' && choice('settings.move', MOVE_MODES, ctx.save.move, m => `move.${m}`, m => {
      ctx.save.move = m; ctx.persist(); applyMode(ctx.save.ctrl);
    }),
    input.mode === 'touch' && choice('settings.hand', HANDS, ctx.save.hand, h => `hand.${h}`, h => {
      ctx.save.hand = h; ctx.persist(); applyMode(ctx.save.ctrl);
    }),
    choice('settings.minimap', MINIMAP_SIZES, ctx.save.minimap, m => `minimap.${m}`, m => {
      ctx.save.minimap = m; ctx.persist(); ctx.emit('minimap');
    }),
    slider('settings.music', 'music'),
    slider('settings.sound', 'sound', () => play('notif')),
    canGoFull() && el('button', { class: 'row', onclick: () => { closePhone(); goFull(); } }, el('span', { class: 'grow' }, t('settings.full')), '⛶'),
    el('button', { class: 'row', onclick: () => go('commands') }, el('span', { class: 'grow' }, t('settings.commands')), '►'),
    el('button', { class: 'row', onclick: () => go('credits') }, el('span', { class: 'grow' }, t('settings.credits')), '►'))],

  // La licenza delle musiche (CC BY) chiede di citare l'autore dentro il gioco: CREDITS.md non viene pubblicato.
  credits: () => [t('settings.credits'), el('article', { class: 'entry' }, ...t('credits.audio').split('|').map(p => el('p', {}, p)))],

  // Comandi della modalità in uso: una riga per comando, «tasto=azione» nei testi.
  commands: () => [t('settings.commands'), el('dl', { class: 'cmds' },
    ...(input.mode === 'touch' ? [`cmd.touch.${ctx.save.move}`, 'cmd.touch'] : ['cmd.keyboard'])
      .flatMap(k => t(k).split('|')).map(row => row.split('=')).map(([k, what]) => el('div', {}, el('dt', {}, k), el('dd', {}, what))))],
};

const BELL = ['....#....', '...###...', '..#####..', '..#####..', '..#####..', '.#######.', '#########', '.........', '...###...'];
const icon = id => pixelIcon(ICONS[id].rows, ICONS[id].colors);

function appButton(id, unread, onclick = () => go(id)) {
  return el('button', { class: 'app', 'data-app': id, onclick }, el('span', { class: 'tile' }, icon(id), badge(unread)), el('span', {}, t(`app.${id}`)));
}

function choice(labelKey, values, current, keyOf, onPick) {
  return el('fieldset', {}, el('legend', {}, t(labelKey)), el('div', { class: 'choices' }, ...values.map(v =>
    el('button', { class: 'pill', 'aria-pressed': String(v === current), onclick: () => { onPick(v); render(); } }, t(keyOf(v))))));
}

// Volume da 0 a 100: si sente mentre si trascina, si salva quando si lascia.
function slider(labelKey, field, onDone) {
  const shown = el('output', {}, `${Math.round(ctx.save[field] * 100)}%`);
  const bar = el('input', { type: 'range', min: 0, max: 100, step: 5, value: Math.round(ctx.save[field] * 100), 'aria-label': t(labelKey),
    oninput: () => { ctx.save[field] = bar.value / 100; shown.textContent = `${bar.value}%`; bar.style.setProperty('--v', `${bar.value}%`); ctx.emit('audio'); },
    onchange: () => { ctx.persist(); onDone?.(); } });
  bar.style.setProperty('--v', `${bar.value}%`);
  return el('fieldset', {}, el('legend', {}, t(labelKey)), el('div', { class: 'slider' }, bar, shown));
}

// Messaggio di Ada nel tutorial (touch): chiede come muoversi. Come le altre domande, il telefono non si chiude finché non si risponde.
function moveCard() {
  return el('article', { class: 'ask' }, el('p', { class: 'ask-title' }, t('tour.move')),
    ...MOVE_MODES.map(m => el('button', { class: 'pill movepick', onclick: () => {
      ctx.save.move = m; ctx.persist(); applyMode(ctx.save.ctrl); closePhone(true);
    } }, el('b', {}, t(`move.${m}`)), el('span', {}, t(`tour.move.${m}`)))),
    el('p', { class: 'muted' }, t('tour.move.later')));
}

// Domanda di un'attività (es. «Sei stato tu?» della 2FA): notifica dell'app con due risposte.
function askCard(id, n) {
  const P = PROMPTS[n.action](ctx.language);
  const icon = el('span', { class: 'ask-icon', 'aria-hidden': 'true' });
  icon.innerHTML = P.icon;                                   // SVG del modulo dell'attività
  return el('article', { class: 'ask', role: 'alertdialog', 'aria-labelledby': 'ph-ask-t', 'aria-describedby': 'ph-ask-b' },
    el('p', { class: 'ask-app' }, icon, el('b', { class: 'grow' }, P.app), el('span', { class: 'muted' }, time(n.at))),
    el('p', { class: 'ask-title', id: 'ph-ask-t' }, P.title),
    el('p', { id: 'ph-ask-b' }, P.body),
    el('div', { class: 'choices' },
      el('button', { class: 'pill', onclick: () => answer(id, 'yes') }, P.yes),
      el('button', { class: 'pill', onclick: () => answer(id, 'no') }, P.no)));
}

// Risposta: il telefono si chiude e parte il minigioco. Se l'attività non risulta completata
// (risposta sbagliata, Esci), la domanda torna sul telefono.
async function answer(id, choice) {
  const n = ctx.save.notif[id];
  closePhone(true);
  const done = await startActivity(n.action, { answer: choice });
  if (!done) setTimeout(ask, ASK_MS, id);
}

let toAsk = null;
function ask(id) { toAsk = id; tryAsk(); }
// Apre la domanda appena il giocatore è libero (con il solo telefono aperto, la sostituisce alla schermata corrente).
function tryAsk() {
  if (!toAsk || [...ctx.overlays].some(o => o !== 'phone')) return;
  const id = toAsk;
  toAsk = null;
  if (!asking(ctx.save.notif[id])) return;
  play('alert');
  openPhone('message', id);
}

function render() {
  const { view, arg } = stack.at(-1);
  modal = false;
  const [title, body] = VIEWS[view](arg);
  const root = $('phone');
  root.querySelector('.ph-title').textContent = title ?? '';
  root.querySelector('.ph-back').hidden = stack.length < 2 || modal;
  root.querySelector('.ph-close').hidden = modal;
  root.querySelector('.ph-view').replaceChildren(body);
  root.querySelector('.ph-nick').textContent = ctx.save.nick;
  updateClock();
  ctx.emit('view', { view, arg });
}

function go(view, arg) { stack.push({ view, arg }); render(); focusFirst(); }
function back() { if (stack.length > 1) { stack.pop(); render(); focusFirst(); } }
const focusFirst = () => {
  const root = $('phone');
  (root.querySelector('.ph-view button') ?? root.querySelector('.ph-back:not([hidden])') ?? root.querySelector('.ph-close'))?.focus();
};

function updateClock() {
  $('phone').querySelector('.ph-time').textContent = time(Date.now());
}

const chapterOf = id => Ency.chapters(ctx.save).find(c => c.entries.some(e => e.id === id))?.id;

// Dove porta una notifica: la voce nuova, il capitolo del villaggio di cui parla, oppure il suo messaggio (vedi VIEWS.message).
function openNotif(id) {
  const n = ctx.save.notif[id], chapter = villageOf(n.ref) ?? n.ref;
  Notif.markRead(ctx.save, id);
  ctx.persist();
  if (n.key === 'tour' || pending(n)) openPhone('message', id);
  else if (n.key === 'ency' && chapterOf(n.ref)) openPhone('entry', n.ref);
  else if (Ency.CHAPTERS.includes(chapter)) openPhone('chapter', chapter);
  else openPhone('ency');
}

// Sopra un minigioco si apre solo la chat con Ada, senza le altre app.
export function openPhone(view = 'home', arg) {
  const over = ctx.overlays.has('minigame');
  if (ctx.overlays.has('offline') || ctx.overlays.has('dialog') || (over && view !== 'ada') || ctx.overlays.has('wardrobe') || ctx.overlays.has('map')) return;
  stack.length = 0;
  if (!over) stack.push({ view: 'home' });
  if (view === 'entry' || view === 'chapter') stack.push({ view: 'ency' });      // «indietro» risale l'Enciclopedia
  if (view === 'entry') stack.push({ view: 'chapter', arg: chapterOf(arg) });
  if (view !== 'home') stack.push({ view, arg });
  render();
  returnTo = over ? document.activeElement : null;
  const root = $('phone');
  root.classList.toggle('over', over);
  root.classList.add('open');
  root.setAttribute('aria-hidden', 'false');
  root.inert = false;
  ctx.open('phone');
  focusFirst();
}

// force: chiude anche con una domanda a schermo (solo chi risponde).
export function closePhone(force = false) {
  if (modal && !force) return;
  modal = false;
  const root = $('phone');
  root.classList.remove('open');
  root.setAttribute('aria-hidden', 'true');
  root.inert = true;
  document.activeElement?.blur();
  ctx.close('phone');
  returnTo?.focus();
  returnTo = null;
}

// Navigazione con le frecce: il focus va al pulsante più vicino in quella direzione.
export function phoneNav(dir, root = $('phone')) {
  const items = [...root.querySelectorAll('button:not([hidden]), input[type="range"]')];
  const cur = document.activeElement;
  if (!items.includes(cur)) { root.id === 'phone' ? focusFirst() : items[0]?.focus(); return; }
  const c = cur.getBoundingClientRect(), cx = c.x + c.width / 2, cy = c.y + c.height / 2;
  const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
  let best = null, bestScore = Infinity;
  for (const it of items) {
    if (it === cur) continue;
    const r = it.getBoundingClientRect(), vx = r.x + r.width / 2 - cx, vy = r.y + r.height / 2 - cy;
    const along = vx * dx + vy * dy, across = Math.abs(vx * dy - vy * dx);
    if (along <= 1) continue;
    const score = along + across * 2;           // preferisce chi sta dritto in quella direzione
    if (score < bestScore) { best = it; bestScore = score; }
  }
  best?.focus();
  best?.scrollIntoView({ block: 'nearest' });
}

// Durante lo squillo del tutorial il telefono si apre sul messaggio di Ada.
export function togglePhone() {
  if (isOpen()) closePhone();
  else if (tourStep() === 'phone' && ctx.save.notif['tour:']) { $('banners').querySelector('[data-id="tour:"]')?.remove(); openNotif('tour:'); }
  else openPhone();
}

// ---------- banner delle notifiche ----------
// Compare in alto a destra. Clic, tocco o Spazio (su computer) lo apre (openNotif).
// Se nessuno lo apre sparisce dopo BANNER_MS, contati solo quando si vede; quelli che avviano
// un'attività (es. 2FA) restano finché l'attività non è completata.
function showBanner(id) {
  const n = ctx.save.notif[id];
  const box = $('banners');
  if (!n || box.querySelector(`[data-id="${CSS.escape(id)}"]`)) return;
  const b = el('button', { type: 'button', class: 'nbanner', 'data-id': id, onclick: () => openBanner(id) },
    pixelIcon(BELL),
    el('span', { class: 'grow' }, notifText(n)),
    el('span', { class: 'nb-key' }, el('kbd', {}, `␣ ${t('key.space')}`), el('span', {}, t('banner.open'))));
  box.prepend(b);
  if (n.action && !pending(n) && !ctx.save.act[n.action]) console.warn(`notifica ${id}: l'attività ${n.action} non si può giocare, il banner non resta a schermo`);
  const expire = () => (box.hidden ? setTimeout(expire, BANNER_MS) : b.remove());
  if (!pending(n)) setTimeout(expire, BANNER_MS);
}

function openBanner(id) {
  const b = $('banners').querySelector(`[data-id="${CSS.escape(id)}"]`);
  if (b && !pending(ctx.save.notif[id])) b.remove();
  b?.blur();
  openNotif(id);
}

// Spazio: apre il banner più recente. Ritorna false se non ce n'è nessuno.
export function openNewestBanner() {
  const b = $('banners').firstElementChild;
  if (!b || $('banners').hidden) return false;
  // il rilascio dello stesso Spazio non deve premere il pulsante che riceve il focus nel telefono
  addEventListener('keyup', e => { if (e.code === 'Space') e.preventDefault(); }, { once: true, capture: true });
  openBanner(b.dataset.id);
  return true;
}

function refreshBadge() {
  const n = Ency.unreadCount(ctx.save);
  const b = $('phone-btn').querySelector('.badge');
  b.hidden = !n;
  b.textContent = String(n);
  b.setAttribute('aria-label', t('phone.unread', { n }));
}

export function initPhone() {
  const root = $('phone');
  root.inert = true;
  // i minigiochi riportano a sé il focus che esce dalla loro finestra: con la chat aperta sopra non devono accorgersene
  root.addEventListener('focusin', e => e.stopPropagation());
  ctx.on('help', () => openPhone('ada'));
  root.querySelector('.ph-close').addEventListener('click', () => closePhone());
  root.querySelector('.ph-back').addEventListener('click', back);
  $('phone-btn').querySelector('svg').replaceWith(icon('phone'));
  $('phone-btn').addEventListener('click', e => { e.currentTarget.blur(); togglePhone(); });
  setInterval(() => isOpen() && updateClock(), 30_000);

  ctx.on('notif', n => {
    haptic('notif');
    if (asking(n)) return;         // la apre `surprise`
    play({ ency: 'ency', tour: 'ring', alarm: 'alarm' }[n.key] ?? 'notif');
    showBanner(n.id);
    refreshBadge();
    const b = $('phone-btn');
    b.classList.remove('ring');
    void b.offsetWidth;            // riavvia l'animazione
    b.classList.add('ring');
    if (isOpen()) render();
  });
  ctx.on('lang', () => { fillTexts(); refreshBadge(); if (isOpen()) render(); });
  // evento a sorpresa: la domanda si apre subito, anche se era già arrivata prima di una ricarica
  ctx.on('surprise', n => { ctx.notify(n); ask(Notif.notifId(n.key, n.ref)); });
  // attività completata: via il suo banner fisso
  ctx.on('activity', id => {
    for (const b of $('banners').children) if (ctx.save.notif[b.dataset.id]?.action === id) b.remove();
  });
  // attività andata in errore: il suo banner non resta più a schermo
  ctx.on('activityError', id => {
    for (const b of $('banners').children) if (ctx.save.notif[b.dataset.id]?.action === id) b.remove();
  });
  // con telefono, dialogo o minigioco aperti i banner si nascondono (restano in coda)
  ctx.on('overlays', () => { $('banners').hidden = ctx.busy(); tryAsk(); });
  refreshBadge();
  // all'avvio tornano i banner fissi delle attività ancora da fare
  for (const n of Notif.list(ctx.save).reverse()) if (pending(n) && !asking(n)) showBanner(n.id);
}
