// Telefono simulato (CLAUDE.md §1): sale dal basso con T o con l'icona.
// App: Ada (chat, ui/chat.js), Enciclopedia (capitoli per villaggio + Phishing), Notifiche, Mappa, Impostazioni.
// Le notifiche di un'attività con una domanda (PROMPTS, es. wh_2fa) aprono il telefono da sole sulla domanda:
// finché non si risponde il telefono non si chiude; la risposta avvia il minigioco.
import { ctx } from '../context.js';
import * as Ency from '../logic/encyclopedia.js';
import * as Notif from '../logic/notifications.js';
import { LANGS, CONTROL_MODES, MINIMAP_SIZES, MOVE_MODES, HANDS } from '../logic/save.js';
import { startActivity, isPlayable, isBroken, PROMPTS } from '../minigames/index.js';
import { applyMode, haptic, input } from './input.js';
import { tourStep } from '../scenes/tutorial.js';
import { openMap } from './minimap.js';
import { chatView } from './chat.js';
import { $, el, fillTexts, pixelIcon } from './dom.js';

const stack = [];               // schermate aperte: [{ view, arg }]
const BANNER_MS = 5000;         // un banner di notifica sparisce dopo questo tempo (tranne quelli con un'attività)
const ASK_MS = 1200;            // attesa prima che il telefono si apra da solo su una domanda
let returnTo = null;            // elemento del minigioco a cui torna il focus chiudendo la chat
let modal = false;              // sullo schermo c'è una domanda: il telefono non si chiude
const t = (k, v) => ctx.t(k, v);

export function notifText(n) {
  switch (n.key) {
    case 'welcome': return t('notif.welcome', { nick: ctx.save.nick });
    case 'tour': return t('notif.tour', { nick: ctx.save.nick });
    case 'ency': return t('notif.ency', { title: t(`ency.${n.ref}.title`) });
    case 'village': return t('notif.village', { village: t(`village.${n.ref}`) });
    case 'debug': case 'debugact': return t(`notif.${n.key}`, { n: n.ref });
    default: return t(`notif.${n.key}.${n.ref}`);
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
    appButton('notif', Notif.unreadCount(ctx.save)),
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

  notif: () => {
    const items = Notif.list(ctx.save);
    if (!items.length) return [t('app.notif'), el('p', { class: 'empty' }, t('notif.empty'))];
    return [t('app.notif'), el('ul', { class: 'list' }, ...items.map(n =>
      el('li', {}, el('button', { class: 'row notif', onclick: () => go('notifItem', n.id) },
        el('span', { class: 'grow' }, el('span', { class: 'nt' }, notifText(n)), el('span', { class: 'muted' }, time(n.at))),
        n.read ? null : newTag()))))];
  },

  // Una notifica aperta: testo completo e, se ha un'attività non ancora fatta, il pulsante per avviarla.
  notifItem: id => {
    const n = ctx.save.notif[id];
    if (!n) return [t('app.notif'), el('p', { class: 'empty' }, t('notif.empty'))];
    Notif.markRead(ctx.save, id);
    ctx.persist();
    refreshBadge();
    if (asking(n)) { modal = true; return [t('app.notif'), askCard(id, n)]; }
    if (n.key === 'tour' && tourStep() === 'phone' && input.mode === 'touch') { modal = true; return [t('app.notif'), moveCard()]; }
    return [t('app.notif'), el('article', { class: 'entry' },
      el('p', {}, notifText(n)), el('p', { class: 'muted' }, time(n.at)),
      pending(n) ? el('button', { class: 'pill', onclick: () => { closePhone(); startActivity(n.action); } }, t('notif.open'))
        : n.action && !ctx.save.act[n.action]
          ? el('p', { class: 'muted' }, t(isBroken(n.action) ? 'activity.error' : 'activity.unavailable')) : null)];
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
    el('button', { class: 'row', onclick: () => go('commands') }, el('span', { class: 'grow' }, t('settings.commands')), '►'))],

  // Comandi della modalità in uso: una riga per comando, «tasto=azione» nei testi.
  commands: () => [t('settings.commands'), el('dl', { class: 'cmds' },
    ...(input.mode === 'touch' ? [`cmd.touch.${ctx.save.move}`, 'cmd.touch'] : ['cmd.keyboard'])
      .flatMap(k => t(k).split('|')).map(row => row.split('=')).map(([k, what]) => el('div', {}, el('dt', {}, k), el('dd', {}, what))))],
};

// Icone pixel 9x9 ('#' = pixel acceso), coerenti con la grafica del gioco.
const ICONS = {
  ada: ['....#....', '....#....', '.#######.', '.#.....#.', '##.#.#.##', '##.....##', '.#.###.#.', '.#.....#.', '.#######.'],
  ency: ['.###.###.', '#...#...#', '#.#.#.#.#', '#...#...#', '#.#.#.#.#', '#...#...#', '#.#.#.#.#', '#########', '....#....'],
  notif: ['....#....', '...###...', '..#####..', '..#####..', '..#####..', '.#######.', '#########', '.........', '...###...'],
  map: ['..#####..', '.##...##.', '.#.....#.', '.##...##.', '..#####..', '...###...', '...###...', '....#....', '....#....'],
  settings: ['....#....', '.#.###.#.', '..#####..', '.###.###.', '###...###', '.###.###.', '..#####..', '.#.###.#.', '....#....'],
};

function appButton(id, unread, onclick = () => go(id)) {
  return el('button', { class: 'app', 'data-app': id, onclick }, pixelIcon(ICONS[id]), el('span', {}, t(`app.${id}`)), badge(unread));
}

function choice(labelKey, values, current, keyOf, onPick) {
  return el('fieldset', {}, el('legend', {}, t(labelKey)), el('div', { class: 'choices' }, ...values.map(v =>
    el('button', { class: 'pill', 'aria-pressed': String(v === current), onclick: () => { onPick(v); render(); } }, t(keyOf(v))))));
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
  if (!done) askLater(id);
}

let toAsk = null;
function askLater(id) { toAsk = id; setTimeout(tryAsk, ASK_MS); }
// Apre la domanda appena il giocatore è libero (con il solo telefono aperto, la sostituisce alla schermata corrente).
function tryAsk() {
  if (!toAsk || tourStep() === 'ency' || [...ctx.overlays].some(o => o !== 'phone')) return;
  const id = toAsk;
  toAsk = null;
  if (asking(ctx.save.notif[id])) openPhone('notifItem', id);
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

// Sopra un minigioco si apre solo la chat con Ada, senza le altre app.
export function openPhone(view = 'home', arg) {
  const over = ctx.overlays.has('minigame');
  if (ctx.overlays.has('offline') || ctx.overlays.has('dialog') || (over && view !== 'ada') || ctx.overlays.has('wardrobe') || ctx.overlays.has('map')) return;
  stack.length = 0;
  if (!over) stack.push({ view: 'home' });
  if (view === 'notifItem') stack.push({ view: 'notif' });      // «indietro» porta alla lista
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
export function phoneNav(dir) {
  const items = [...$('phone').querySelectorAll('button:not([hidden])')];
  const cur = document.activeElement;
  if (!items.includes(cur)) { focusFirst(); return; }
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
  else if (tourStep() === 'phone' && ctx.save.notif['tour:']) { $('banners').querySelector('[data-id="tour:"]')?.remove(); openPhone('notifItem', 'tour:'); }
  else openPhone();
}

// ---------- banner delle notifiche ----------
// Compare in alto a destra. Clic, tocco o Spazio (su computer) apre il telefono su quella notifica.
// Se nessuno lo apre sparisce dopo BANNER_MS e la notifica resta nell'app Notifiche, tranne quelle che avviano
// un'attività (es. 2FA): restano finché l'attività non è completata.
function showBanner(id) {
  const n = ctx.save.notif[id];
  const box = $('banners');
  if (!n || box.querySelector(`[data-id="${CSS.escape(id)}"]`)) return;
  const b = el('button', { type: 'button', class: 'nbanner', 'data-id': id, onclick: () => openBanner(id) },
    pixelIcon(ICONS.notif),
    el('span', { class: 'grow' }, notifText(n)),
    el('span', { class: 'nb-key' }, el('kbd', {}, `␣ ${t('key.space')}`), el('span', {}, t('banner.open'))));
  box.prepend(b);
  if (n.action && !pending(n) && !ctx.save.act[n.action]) console.warn(`notifica ${id}: l'attività ${n.action} non si può giocare, il banner non resta a schermo`);
  if (!pending(n)) setTimeout(() => b.remove(), BANNER_MS);
}

function openBanner(id) {
  const b = $('banners').querySelector(`[data-id="${CSS.escape(id)}"]`);
  if (b && !pending(ctx.save.notif[id])) b.remove();
  b?.blur();
  openPhone('notifItem', id);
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
  const n = Notif.unreadCount(ctx.save) + Ency.unreadCount(ctx.save);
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
  $('phone-btn').addEventListener('click', e => { e.currentTarget.blur(); togglePhone(); });
  setInterval(() => isOpen() && updateClock(), 30_000);

  ctx.on('notif', n => {
    if (!(asking(n) && tourStep() === 'ency')) showBanner(n.id);     // nel tutorial la 2FA aspetta l'Enciclopedia
    haptic('notif');
    if (asking(n)) askLater(n.id);
    refreshBadge();
    const b = $('phone-btn');
    b.classList.remove('ring');
    void b.offsetWidth;            // riavvia l'animazione
    b.classList.add('ring');
    if (isOpen()) render();
  });
  ctx.on('lang', () => { fillTexts(); refreshBadge(); if (isOpen()) render(); });
  // fine del tutorial: arriva la domanda rimasta in attesa
  ctx.on('tour', () => { if (toAsk) { showBanner(toAsk); askLater(toAsk); } });
  // attività completata: via il suo banner fisso
  ctx.on('activity', id => {
    for (const b of $('banners').children) if (ctx.save.notif[b.dataset.id]?.action === id) b.remove();
  });
  // attività andata in errore: il suo banner non resta più a schermo (la notifica resta nell'app)
  ctx.on('activityError', id => {
    for (const b of $('banners').children) if (ctx.save.notif[b.dataset.id]?.action === id) b.remove();
  });
  // con telefono, dialogo o minigioco aperti i banner si nascondono (restano in coda)
  ctx.on('overlays', () => { $('banners').hidden = ctx.busy(); tryAsk(); });
  refreshBadge();
  // all'avvio tornano i banner fissi delle attività ancora da fare
  for (const n of Notif.list(ctx.save).reverse()) if (pending(n)) showBanner(n.id);
  // ...e una domanda rimasta senza risposta si ripropone
  const q = Notif.list(ctx.save).find(asking);
  if (q) askLater(q.id);
}
