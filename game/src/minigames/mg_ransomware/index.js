// Finestra dell'attività mg_ransomware. Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// Il computer del sindaco: attacco, emergenza e recupero, difese. Cornice e finestre sono quelle di mg_adware. Le regole stanno in logic.js.
import texts from './texts.js';
import { TUNE, CREDS, URLS, FILES, MAILS, NODES, MOVES, ORDER, PASSWORDS, BOOTS, DISKS, COPIES, LINKS, USERS, REPORTS, EVENTS, PLACES, BUDGET, DEFENSES, ATTACKS } from './data.js';
import { loginOk, spread, emergencyOver, nextStep, canReconnect, toggle, outcomes, stopped, verdict, countdown, shuffle, clampPos } from './logic.js';

const ID = new URL('.', import.meta.url).pathname.split('/').at(-2);   // nome della cartella

// ---------- non modificare ----------
export async function play({ lang, done, nick, wallpaper }) {
  const root = document.createElement('section');
  root.id = `mg-${ID}`;
  root.tabIndex = -1;
  root.hidden = true;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  // I tasti premuti qui dentro non devono arrivare al motore. Esc = esci.
  root.addEventListener('keydown', e => { e.stopPropagation(); if (e.code === 'Escape') finish(false); });
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('./style.css', import.meta.url).href;
  const end = new AbortController();
  let finish = () => {};
  try {
    await new Promise((ok, ko) => {
      css.onload = ok;
      css.onerror = () => ko(new Error('style.css non caricato'));
      document.head.append(css);
      document.body.append(root);
    });
    root.hidden = false;
    root.focus();
    return await new Promise((resolve, reject) => {
      finish = resolve;
      try { start({ root, t: texts[lang], done, nick, wallpaper, finish, signal: end.signal }); } catch (e) { reject(e); }
    });
  } finally {
    end.abort();
    root.remove();
    css.remove();
  }
}

// ---------- aiuti comuni alle attività (copiati in ogni cartella: la guida vieta di condividerli) ----------
// el('button', { class: 'x', onclick, html: '<b>testo</b>' }, figlio, …). Attributi e figli false o null: omessi.
const kids = list => list.flat(Infinity).filter(k => k != null && k !== false);
function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k === 'html') e.innerHTML = v;                 // solo disegni SVG di questo file
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids(children));
  return e;
}
const set = (node, ...children) => node.replaceChildren(...kids(children));
const fill = (s, v = {}) => s.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
const btn = (text, onclick, cls, attrs = {}) => el('button', { type: 'button', class: cls, onclick, ...attrs }, text);
const svg = (inner, box = '0 0 24 24') => `<svg viewBox="${box}" aria-hidden="true">${inner}</svg>`;

// Cornice con titolo, obiettivo ed Esci; show() cambia schermata e porta il focus sul primo elemento [tabindex="-1"].
function shell({ root, t, finish, signal }) {
  const body = el('main', { class: 'body' });
  const goal = el('p', { class: 'goal', role: 'status', hidden: true });
  const app = el('div', { class: 'app' },
    el('div', { class: 'titlebar', html: ICON.lock }, el('h2', {}, t.title), goal, btn(t.exit, () => finish(false), 'exit')), body);
  root.append(app);
  // il focus non esce dalla finestra: i tasti non devono arrivare al motore
  document.addEventListener('focusin', e => { if (!root.contains(e.target)) root.focus(); }, { signal });
  root.addEventListener('keydown', e => {                       // Tab gira dentro la finestra
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return; }   // tasto tenuto premuto: vale una volta
    if (e.key !== 'Tab') return;
    const f = [...root.querySelectorAll('button:not(:disabled), input:not(:disabled), [tabindex="0"]')].filter(x => x.offsetParent && !x.closest('[inert]'));
    const a = document.activeElement, after = x => a.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING;
    const next = e.shiftKey ? f.findLast(x => x !== a && !after(x) && !x.contains(a)) : f.find(after);   // ordine del documento
    e.preventDefault();
    (next ?? f.at(e.shiftKey ? -1 : 0))?.focus();
  });
  // dopo un cambio di schermata i clic ripetuti (doppio clic) non premono il pulsante nuovo nello stesso punto
  let shownAt = 0;
  body.addEventListener('click', e => { if (e.detail && performance.now() - shownAt < 300) { e.stopPropagation(); e.preventDefault(); } }, true);
  const show = (node, desk = false) => {
    shownAt = performance.now();
    app.classList.toggle('on', desk);
    body.replaceChildren(node);
    body.scrollTop = 0;
    (body.querySelector('[tabindex="-1"]') ?? root).focus();
  };
  const setGoal = text => { goal.hidden = !text; if (text) set(goal, el('b', {}, `${t.goalLabel}: `), text); };
  return { show, setGoal };
}

// ---------- disegni (nessun testo da tradurre) ----------
const ICON = {
  task: svg('<rect x="1.5" y="3" width="21" height="15" rx="1.5" fill="#d6dbe6" stroke="#334155"/><rect x="4" y="5.5" width="16" height="10" fill="#052e16"/><path d="M4.5 13l3-3 2.5 2 3-5 3 6 3.5-3" fill="none" stroke="#4ade80" stroke-width="1.5"/><path d="M8 21h8" stroke="#334155" stroke-width="2.4"/>'),
  shield: svg('<path d="M12 1.5 21 5v6.5c0 5.5-4 9-9 11-5-2-9-5.5-9-11V5z" fill="#15803d" stroke="#052e16"/><path d="M12 1.5V22.5c-5-2-9-5.5-9-11V5z" fill="#22c55e"/><path d="m7.5 12 3.2 3.2L17 8.8" fill="none" stroke="#fff" stroke-width="2.4"/>'),
  docs: svg('<path d="M2 6.5 4 4.5h6l2 2.5h10v12.5H2z" fill="#f5c542" stroke="#8a6412"/><path d="M2 9.5h20" stroke="#fff3c4"/>'),
  logo: svg('<circle cx="12" cy="12" r="10.5" fill="#fff"/><circle cx="15.5" cy="8.5" r="3" fill="#f59e0b"/><path d="M2.5 16 9 8.5l4.5 5 2.5-2.5 5.5 5A10.5 10.5 0 0 1 2.5 16z" fill="#15803d"/>'),
  info: svg('<circle cx="12" cy="12" r="10.5" fill="#1d4ed8"/><path d="M12 10.5V18M12 6v2.2" stroke="#fff" stroke-width="2.8"/>'),
  warn: svg('<path d="M12 2 23 21.5H1z" fill="#facc15" stroke="#713f12"/><path d="M12 9v6M12 17v2" stroke="#1f1300" stroke-width="2.6"/>'),
  good: svg('<circle cx="12" cy="12" r="10.5" fill="#15803d"/><path d="m6.5 12.5 3.8 3.8L17.5 8.5" fill="none" stroke="#fff" stroke-width="2.8"/>'),
  x: svg('<path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="3.2"/>'),
  file: svg('<path d="M5 2h9l5 5v15H5z" fill="#fff" stroke="#475569"/><path d="M14 2v5h5M8 12h8M8 15.5h8" fill="none" stroke="#475569"/>'),
  lock: svg('<path d="M4 2h11l5 5v15H4z" fill="#e2e8f0" stroke="#475569"/><path d="M8.5 12V9.5a3.5 3.5 0 0 1 7 0V12" fill="none" stroke="#b91c1c" stroke-width="2"/><rect x="6.5" y="11.5" width="11" height="8" rx="1" fill="#b91c1c"/><path d="M12 14v3" stroke="#fff" stroke-width="2"/>'),
  mail: svg('<rect x="1.5" y="4.5" width="21" height="15" rx="1.5" fill="#fff" stroke="#1e3a8a"/><path d="m2 5.5 10 8 10-8" fill="none" stroke="#1d4ed8" stroke-width="1.8"/>'),
  notes: svg('<path d="M4 2.5h16v19H4z" fill="#fff7c2" stroke="#8a6412"/><path d="M4 2.5h16V6H4z" fill="#1d4ed8"/><path d="M7 10h10M7 13.5h10M7 17h6" stroke="#8a6412" stroke-width="1.4"/>'),
  web: svg('<circle cx="12" cy="12" r="9.5" fill="#2f74d0" stroke="#123a80"/><path d="M2.5 12h19M12 2.5c-6 6-6 13 0 19 6-6 6-13 0-19" fill="none" stroke="#fff" stroke-width="1.4"/>'),
  net: svg('<path d="M2.5 10a13.5 13.5 0 0 1 19 0M6 13.8a8.5 8.5 0 0 1 12 0M9.3 17.3a4 4 0 0 1 5.4 0" fill="none" stroke="#86efac" stroke-width="2.4"/><circle cx="12" cy="20" r="1.7" fill="#86efac"/>'),
  netOff: svg('<path d="M2.5 10a13.5 13.5 0 0 1 19 0M6 13.8a8.5 8.5 0 0 1 12 0M9.3 17.3a4 4 0 0 1 5.4 0" fill="none" stroke="#94a3b8" stroke-width="2.4"/><path d="m4 3 16 18" stroke="#fca5a5" stroke-width="3"/>'),
  usb: svg('<rect x="3" y="5" width="18" height="14" rx="2" fill="#cbd5e1" stroke="#334155"/><path d="M6 15h7" stroke="#334155" stroke-width="2"/><circle cx="17.5" cy="15" r="1.5" fill="#15803d"/>'),
  laptop: svg('<rect x="4" y="4" width="16" height="11.5" rx="1" fill="#334155"/><path d="M6 6h12v7.5H6z" fill="#bbf7d0"/><path d="m9 9.5 2.2 2.2L15 7.8" fill="none" stroke="#15803d" stroke-width="1.8"/><path d="M1.5 18.5 4 15.5h16l2.5 3z" fill="#cbd5e1" stroke="#334155"/>'),
  key: svg('<path d="M8 2h8v6H8z" fill="#e2e8f0" stroke="#334155"/><path d="M10 4v2M14 4v2" stroke="#334155" stroke-width="1.5"/><rect x="6" y="8" width="12" height="14" rx="2" fill="#1d4ed8" stroke="#172554"/><path d="M12 11v7m-3-3 3 3 3-3" fill="none" stroke="#fff" stroke-width="1.8"/>'),
  drawer: svg('<path d="M2 11h20v10H2z" fill="#a16207" stroke="#422006"/><path d="M9.5 16h5" stroke="#fde68a" stroke-width="2.2"/><rect x="5" y="3" width="14" height="8" rx="1" fill="#cbd5e1" stroke="#334155"/><circle cx="16" cy="8" r="1.2" fill="#15803d"/>'),
  pc: svg('<rect x="2.5" y="3.5" width="19" height="13" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 20.5h8M12 16.5v4" stroke="currentColor" stroke-width="2"/>'),
  thief: svg('<path d="M3 22c0-6 4-8.5 9-8.5s9 2.5 9 8.5z" fill="#1f2937"/><path d="M5.5 12C5 5 8 1.5 12 1.5S19 5 18.5 12c-1.5 3-4 4-6.5 4s-5-1-6.5-4z" fill="#374151" stroke="#111827"/><path d="M8 8.5h8V12H8z" fill="#f1c9a5"/><path d="M9.3 10.2h1.6M13.1 10.2h1.6" stroke="#111" stroke-width="1.6"/>'),
  user: svg('<circle cx="12" cy="7.5" r="5" fill="#f1c9a5" stroke="#5b3216"/><path d="M2.5 22c0-6 4-8.5 9.5-8.5s9.5 2.5 9.5 8.5z" fill="#1d4ed8" stroke="#172554"/>'),
  bell: svg('<path d="M12 2.5c-4.5 0-6 3.5-6 7.5 0 4-1.5 5.5-3 7h18c-1.5-1.5-3-3-3-7 0-4-1.5-7.5-6-7.5z" fill="#facc15" stroke="#713f12"/><path d="M9.5 19a2.5 2.5 0 0 0 5 0z" fill="#713f12"/>'),
  update: svg('<circle cx="12" cy="12" r="10" fill="#15803d"/><path d="M12 17.5V7m-4 4 4-4 4 4" fill="none" stroke="#fff" stroke-width="2.6"/>'),
};
const CARD_ICONS = [[ICON.lock, ICON.thief, ICON.warn], [ICON.netOff, ICON.drawer, ICON.shield], [ICON.file, ICON.docs, ICON.user]];
const DEF_ICON = { mfa: 'web', patch: 'update', std: 'user', alert: 'bell', train: 'mail', back: 'drawer' };
const WALL = `<svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>
  <linearGradient id="mgr-sky" x2="0" y2="1"><stop stop-color="#2f74d0"/><stop offset="1" stop-color="#b9dcf7"/></linearGradient>
  <linearGradient id="mgr-hill" x2="0" y2="1"><stop stop-color="#8cc63f"/><stop offset="1" stop-color="#3f8a1f"/></linearGradient>
  <linearGradient id="mgr-far" x2="0" y2="1"><stop stop-color="#79b65a"/><stop offset="1" stop-color="#4f9436"/></linearGradient></defs>
  <path fill="url(#mgr-sky)" d="M0 0h1200v600H0z"/>
  <g fill="#fff"><g opacity=".85"><ellipse cx="300" cy="130" rx="120" ry="26"/><ellipse cx="350" cy="108" rx="70" ry="28"/><ellipse cx="255" cy="115" rx="50" ry="20"/></g>
  <g opacity=".75"><ellipse cx="860" cy="200" rx="150" ry="24"/><ellipse cx="820" cy="178" rx="70" ry="28"/><ellipse cx="920" cy="184" rx="56" ry="20"/></g><ellipse cx="1080" cy="80" rx="90" ry="14" opacity=".6"/></g>
  <path fill="url(#mgr-far)" d="M0 400c200-60 420-20 640 10s380-30 560-50v240H0z"/><path fill="url(#mgr-hill)" d="M0 470c240-110 520-120 800-40 160 45 290 50 400 30v140H0z"/></svg>`;


// ---------- gestore di finestre ----------
// Le finestre si spostano solo con transform e si ordinano con z-index: nessun nodo cambia posto nel DOM.
function windows({ t, desk, signal }) {
  const all = new Set();
  let z = 0, front = null, drag = null, frame = 0;
  let size = { w: desk.clientWidth, h: desk.clientHeight };

  const place = (w, x, y, inside) => {
    Object.assign(w, clampPos(x, y, w, size, inside));
    w.node.style.transform = `translate3d(${w.x}px, ${w.y}px, 0)`;
  };
  const setFront = w => { if (front === w) return; front?.node.classList.remove('front'); front = w; w?.node.classList.add('front'); };
  const topmost = () => [...all].reduce((a, b) => (!a || b.z > a.z ? b : a), null);
  const raise = w => {
    if (front === w) return;
    w.z = ++z;
    w.node.style.zIndex = w.z;
    setFront(topmost());
  };

  // at: (misure della finestra, misure del desktop) => [x, y]; se manca, al centro. x: false = senza X. onx: cosa fa la X, se manca chiude.
  function open({ title, icon, body, cls = '', width, layer, x: closable = true, at, onx, onclose }) {
    const w = { onclose, z: 0 };
    const x = closable && el('button', { type: 'button', class: 'x', 'aria-label': fill(t.closeWin, { x: title }), html: ICON.x, onclick: () => (onx ? onx(w) : close(w)) });
    const tb = el('div', { class: 'tb', tabindex: '0', role: 'group', 'aria-label': fill(t.moveWin, { x: title }) },
      el('span', { class: 'ic', html: icon }), el('span', { class: 'tt' }, title), ...(x ? [x] : []));
    tb.addEventListener('keydown', e => {
      const d = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key];
      if (d && e.target === tb) { e.preventDefault(); place(w, w.x + d[0], w.y + d[1]); }
    });
    tb.addEventListener('pointerdown', e => {
      if (e.button || drag || e.target.closest('button')) return;
      drag = { w, tb, id: e.pointerId, dx: w.x - e.clientX, dy: w.y - e.clientY, x: w.x, y: w.y };
      tb.setPointerCapture(e.pointerId);
      w.node.classList.add('drag');
    });
    // una sola scrittura per fotogramma, e nessuna lettura di misure mentre si trascina
    tb.addEventListener('pointermove', e => {
      if (drag?.id !== e.pointerId) return;
      drag.x = e.clientX + drag.dx; drag.y = e.clientY + drag.dy;
      frame ||= requestAnimationFrame(() => { frame = 0; if (drag) place(drag.w, drag.x, drag.y); });
    });
    const drop = e => {
      if (drag?.id !== e.pointerId) return;
      place(w, drag.x, drag.y);
      w.node.classList.remove('drag');
      drag = null;
    };
    tb.addEventListener('pointerup', drop);
    tb.addEventListener('pointercancel', drop);
    w.node = el('section', { class: `win ${cls}`, role: 'dialog', 'aria-label': title, style: width && `width:${width}` }, tb, ...[body].flat());
    w.node.addEventListener('pointerdown', () => raise(w), true);
    w.node.addEventListener('focusin', () => raise(w));
    layer.append(w.node);
    w.w = w.node.offsetWidth; w.h = w.node.offsetHeight;
    const [px, py] = at ? at(w, size) : [(size.w - w.w) / 2, (size.h - w.h) / 2];
    place(w, px, py, true);
    all.add(w);
    raise(w);
    return w;
  }

  function close(w) {
    if (!all.delete(w)) return;
    const hadFocus = w.node.contains(document.activeElement);
    if (drag?.w === w) drag = null;
    w.node.remove();
    if (front === w) setFront(topmost());
    w.onclose?.();
    if (hadFocus) focusTop();                           // il focus non deve mai finire fuori dall'attività
  }
  // il contenuto è cambiato: rimisura la finestra e la riporta tutta dentro
  const fit = w => { w.w = w.node.offsetWidth; w.h = w.node.offsetHeight; place(w, w.x, w.y, true); };
  const focusTop = () => ([...all].filter(w => !w.node.closest('[inert]')).sort((a, b) => b.z - a.z)[0]?.node.querySelector('.x, .wb button:not(:disabled), .tb') ?? desk).focus();

  window.addEventListener('resize', () => {
    size = { w: desk.clientWidth, h: desk.clientHeight };
    all.forEach(fit);
  }, { signal });
  return { open, close, raise, focusTop, fit };
}

// ---------- l'attività ----------
function start({ root, t, done, nick, wallpaper, finish, signal }) {
  // Sfondo: la collina disegnata, sostituita dalla foto se il gioco la passa (come mg_adware, manuale §5).
  const wall = el('div', { class: 'wall', html: WALL });
  if (wallpaper) { const img = el('img', { alt: '', draggable: 'false' }); img.onload = () => wall.replaceChildren(img); img.src = wallpaper; }

  const { show, setGoal } = shell({ root, t, finish, signal });

  // timer annullati tutti insieme all'uscita
  const timers = new Set();
  const later = (ms, fn) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };
  signal.addEventListener('abort', () => timers.forEach(clearTimeout));

  function tutorial(i) {
    const p = t.intro[i], last = i === t.intro.length - 1;
    show(el('div', { class: 'intro' },
      el('div', { class: 'row between' }, el('h3', { tabindex: '-1' }, p.title), el('span', { class: 'pager' }, fill(t.page, { n: i + 1, tot: t.intro.length }))),
      el('ul', { class: 'cards' }, p.cards.map(([h, x], k) => el('li', {}, el('span', { html: CARD_ICONS[i][k] }), el('b', {}, h), el('span', {}, x)))),
      p.mission && el('p', { class: 'note' }, fill(p.mission, { nick })),
      el('div', { class: 'row end' },
        done && !last && btn(t.skip, boot),
        i > 0 && btn(t.prev, () => tutorial(i - 1)),
        btn(last ? t.begin : t.next, last ? boot : () => tutorial(i + 1), 'main'))));
  }

  function boot() {
    setGoal(t.goal.boot);
    show(el('div', { class: 'boot', tabindex: '-1' }, el('span', { html: ICON.logo }), el('p', { class: 'osname' }, t.os),
      el('div', { class: 'load', role: 'img', 'aria-label': t.loading }, el('i'))), true);
    later(TUNE.boot, desktop);
  }

  function desktop() {
    // phase: attack, emergency, recovery, protect. files: ok, locked, empty (per ogni cartella). login: 0 pagina falsa, 1 vera, 2 finito.
    const state = {
      phase: 'attack', files: FILES.map(() => 'ok'), disk: 'ok', net: true, mail: 'ok', baitIn: false, login: 0, extra: [],
      hit: 1, moves: new Set(), rec: new Set(), wipe: 0, drawer: 0, restored: 0, saved: null, errors: { emergency: 0, recovery: 0 },
      sel: new Set(), applied: new Set(), best: 0, todo: null,
    };
    const phone = innerHeight < 500 || innerWidth < 900;
    const touch = phone || matchMedia('(pointer: coarse)').matches;
    const apps = new Map();

    // ---------- desktop, barra, menu ----------
    const tools = { mail: openMail, notes: openNotes, net: openNet, usb: openUsb, laptop: openLaptop, key: openKey, drawer: openDrawer };
    const closeMenu = () => { menu.hidden = true; startBtn.setAttribute('aria-expanded', 'false'); };
    const icon = (id, svgText, label, onclick, cls) => el('button', { type: 'button', class: cls, 'data-app': id, onclick: () => { closeMenu(); onclick(); } },
      el('span', { class: 'ic', html: svgText }), el('span', { class: 'lb' }, label));
    const launch = (id, cls) => icon(id, ICON[id], t.app[id], () => tools[id](), cls);
    const menu = el('div', { class: 'menu', hidden: true }, el('p', {}, nick), ['mail', 'notes'].map(id => launch(id)));
    const startBtn = el('button', { type: 'button', class: 'start', 'aria-expanded': 'false', onclick: () => { menu.hidden = !menu.hidden; startBtn.setAttribute('aria-expanded', String(!menu.hidden)); } },
      el('span', { class: 'ic', html: ICON.logo }), t.start);
    const netBtn = launch('net', 'tool'), usbBtn = launch('usb', 'tool'), time = el('time');
    const bar = el('nav', { class: 'bar', 'aria-label': t.taskbar }, startBtn, menu, launch('mail', 'tool'), launch('notes', 'tool'), el('span', { class: 'gap' }), netBtn, usbBtn, time);
    const icons = el('div', { class: 'icons' });
    const wins = el('div', { class: 'wins' }), modals = el('div', { class: 'modals' }), tips = el('div', { class: 'tips', role: 'status' }), todoBox = el('aside', { class: 'todo', hidden: true });
    const desk = el('div', { class: 'desk', tabindex: '-1', 'aria-label': t.desktop }, wall, icons, todoBox, wins, tips, modals);
    // Quando cambia ciò che c'è sotto il puntatore, i clic ripetuti (doppio clic) non premono il pulsante nuovo nello stesso punto.
    let quiet = 0;
    const hush = () => { quiet = performance.now() + 300; };
    // la barra viene prima delle finestre nel giro del Tab; a schermo sta in basso (style.css)
    const pc = el('div', { class: 'pc' }, bar, desk);
    pc.addEventListener('click', e => { if (e.detail && performance.now() < quiet) { e.stopPropagation(); e.preventDefault(); } }, true);
    show(pc, true);
    desk.addEventListener('pointerdown', closeMenu);
    const wm = windows({ t, desk, signal });
    let looking = null;
    const look = id => { looking = id; root.querySelectorAll('.pc [data-app]').forEach(b => b.classList.toggle('look', b.dataset.app === id)); };
    const clock = key => { time.textContent = t.clock[key] ?? key; };
    const goal = key => setGoal(t.goal[key]);

    function render() {
      const had = document.activeElement?.closest?.('.icons') && document.activeElement.dataset.app;
      const file = (id, [name, about], st, pic) => icon(id, st === 'locked' ? ICON.lock : pic, [name.replaceAll('_', '_\u200b'), st === 'locked' && [el('wbr'), t.lockedExt]],
        () => openFile(name, about, st), st === 'locked' ? 'locked' : '');
      set(icons, launch('mail'), launch('notes'), FILES.map((id, i) => file(id, t.files[id], state.files[i], ICON.docs)),
        state.disk !== 'out' && file('disk', t.disk, state.disk, ICON.usb), state.extra.map(id => launch(id)));
      netBtn.querySelector('.ic').innerHTML = state.net ? ICON.net : ICON.netOff;
      netBtn.setAttribute('aria-label', `${t.app.net}. ${state.net ? t.net.on : t.net.off}`);
      usbBtn.hidden = state.disk === 'out';
      look(looking);
      if (had) (icons.querySelector(`[data-app="${had}"]`) ?? desk).focus();
    }

    // Fumetto in basso a destra, con un pulsante che porta dove serve.
    function tip(text, label, fn) {
      const hide = () => { const had = tips.contains(document.activeElement); set(tips); if (had) wm.focusTop(); };
      set(tips, el('div', { class: 'balloon' }, el('span', { class: 'ic', html: ICON.info }), el('div', {}, el('p', {}, text), btn(label, () => { hide(); fn(); }, 'xp')),
        el('button', { type: 'button', class: 'bx', 'aria-label': fill(t.closeWin, { x: text }), html: ICON.x, onclick: hide })));
    }

    // Finestra di messaggio: blocca il resto del desktop finché non si preme un pulsante. buttons: [testo, azione, principale]
    function message({ title, icon: pic, body, buttons, cls = '', x = true }) {
      const openedAt = performance.now(), layers = [bar, icons, wins, tips];
      const finishWith = fn => () => { if (performance.now() - openedAt < 400) return; hush(); wm.close(w); fn?.(); };   // clic a raffica: ignorati
      const w = wm.open({ title, icon: pic, cls: `msg ${cls}`, layer: modals, x, onx: finishWith(buttons[0][1]),
        body: el('div', { class: 'wb' }, el('div', { class: 'mrow' }, el('span', { class: 'big', html: pic }), el('div', { class: 'mtext' }, body)),
          el('div', { class: 'row end' }, buttons.map(([text, fn, main]) => btn(text, finishWith(fn), main ? 'xp main' : 'xp')))),
        onclose: () => { layers.forEach(l => { l.inert = false; }); modals.classList.remove('busy'); } });
      modals.classList.add('busy');
      w.node.querySelector('.main').focus({ preventScroll: true });   // su smartphone si legge dall'inizio
      layers.forEach(l => { l.inert = true; });
    }
    const ps = list => [list].flat().map(x => el('p', {}, x));
    const info = (title, body, pic = ICON.info) => message({ title, icon: pic, body: ps(body), buttons: [[t.ok, null, true]] });

    // Una finestra per app: se è già aperta torna in primo piano. view(...) ne cambia il contenuto.
    function app(id, { title, pic, width, cls = '', x = true, at }, draw) {
      const old = apps.get(id);
      if (old) { wm.raise(old.w); old.focus(); return old; }
      const body = el('div', { class: 'wb' });
      const a = {
        body, live: () => apps.get(id) === a,
        focus: () => (body.querySelector('input, button:not(:disabled)') ?? a.w.node.querySelector('.tb')).focus({ preventScroll: true }),
        view: (...nodes) => { hush(); set(body, ...nodes); body.scrollTop = 0; if (a.w) { wm.fit(a.w); a.focus(); } },
        close: () => wm.close(a.w),
      };
      apps.set(id, a);
      draw(a);
      a.w = wm.open({ title, icon: pic, cls, width, layer: wins, x, at, body, onclose: () => apps.delete(id) });
      a.focus();
      return a;
    }
    const closeAll = () => { [...apps.values()].forEach(a => a.close()); set(tips); };
    const end = (...b) => el('div', { class: 'row end' }, b);
    const feedback = (text = '', ok = null) => { const p = el('p', { class: 'fb', role: 'status' }); setFb(p, text, ok); return p; };
    const setFb = (p, text, ok = null) => { p.className = `fb ${ok === true ? 'ok' : ok === false ? 'ko' : ''}`; p.textContent = `${ok === true ? '✓ ' : ok === false ? '✗ ' : ''}${text}`; if (p.isConnected && ok !== null) p.scrollIntoView({ block: 'nearest' }); };

    // Scelta con una sola risposta giusta: chi sbaglia legge perché e riprova.
    function choose(a, { head, lead, items, texts: x, go = t.next, onko, onok }) {
      const fb = feedback(lead), row = end();
      const cards = items.map(it => {
        const parts = [it.label, ...x[it.id]].filter(Boolean), why = parts.at(-1);
        const b = el('button', { type: 'button', class: 'xp card', onclick: () => {
          b.disabled = true; b.classList.add(it.ok ? 'ok' : 'ko');
          setFb(fb, why, !!it.ok);
          if (!it.ok) { onko?.(); cards.find(c => !c.disabled)?.focus({ preventScroll: true }); return; }
          cards.forEach(c => { c.disabled = true; });
          const next = btn(go, onok, 'xp main');
          set(row, next); wm.fit(a.w); next.focus();
        } }, el('b', {}, parts[0]), el('small', {}, parts[1]));
        return b;
      });
      a.view(el('h4', {}, head), el('div', { class: 'opts' }, cards), fb, row);
    }
    // Barra di avanzamento; se la finestra si chiude, l'operazione si ripete da capo.
    function meter(a, title, then, ms = TUNE.meter) {
      const i = el('i'), t0 = performance.now();
      a.view(el('h4', { role: 'status' }, title), el('div', { class: 'meter' }, i));
      (function step() {
        if (!a.live()) return;
        const p = Math.min(1, (performance.now() - t0) / ms);
        i.style.transform = `scaleX(${p})`;
        if (p < 1) later(60, step); else then();
      })();
    }

    // ---------- file, note, posta ----------
    function openFile(name, about, st) {
      if (st === 'locked') info(t.lockedTitle, t.lockedBody, ICON.lock);
      else info(name, st === 'empty' ? t.emptyFolder : about, ICON.docs);
    }
    function openNotes() {
      set(tips);
      app('notes', { title: t.notes.title, pic: ICON.notes, width: '21em', at: (s, d) => [d.w - s.w - 12, 12] }, a => a.view(el('div', { class: 'paper' },
        el('h4', {}, t.notes.head), el('dl', {}, el('dt', {}, t.notes.mail), el('dd', { class: 'path' }, CREDS.mail), el('dt', {}, t.notes.pass), el('dd', { class: 'path' }, state.rec.has('pass') ? '—' : CREDS.pass)),
        el('p', {}, t.notes.foot))));
    }
    function openMail() {
      set(tips);
      if (state.mail === 'dead') { info(t.app.mail, t.mailDead, ICON.lock); return; }
      look(null);
      app('mail', { title: t.app.mail, pic: ICON.mail, width: '46em', cls: 'mail' }, a => {
        const list = MAILS.filter(m => m.id !== 'bait' || state.baitIn), pane = el('div', { class: 'pane' });
        const tabs = list.map(m => el('button', { type: 'button', 'aria-pressed': 'false', onclick: () => read(m) }, el('b', {}, t.mails[m.id].from), t.mails[m.id].subject));
        const read = m => {
          const x = t.mails[m.id];
          tabs.forEach((b, i) => b.setAttribute('aria-pressed', String(list[i] === m)));
          set(pane, el('h4', {}, x.subject), el('p', { class: 'path' }, `${x.from} <${m.from}>`), ps(x.body),
            m.id === 'bait' && el('div', { class: 'row' }, btn(t.bait, openLogin, 'xp main'), btn(t.report, reported, 'xp')));
          if (m.id === 'bait') goal('choose');
        };
        a.view(el('div', { class: 'inbox' }, tabs), pane);
        read(list[0]);
      });
    }

    // ---------- 1. attacco ----------
    function attack() {
      clock('start'); goal('look');
      later(TUNE.firstMail, () => {
        state.baitIn = true;
        apps.get('mail')?.close();
        goal('mail'); look('mail');
        tip(t.tips.mail, t.tips.openMail, openMail);
      });
    }
    function reported() {
      closeAll();
      message({ title: t.reported.title, icon: ICON.warn, body: ps(t.reported.body), buttons: [[t.reported.go, openLogin, true]] });
    }
    // Il falso login: due pagine, una sola finestra. Le credenziali non escono da questa funzione.
    function openLogin() {
      const L = t.login;
      apps.get('mail')?.close();
      const isNew = !apps.has('login');
      app('login', { title: L.title, pic: ICON.web, width: phone ? '26em' : '28em', cls: 'browser', at: () => [phone ? 6 : 140, 8] }, a => page(a));
      if (isNew) { goal(state.login ? 'retry' : 'login'); look('notes'); tip(t.tips.creds, t.tips.openNotes, openNotes); }

      function page(a, keep = '') {
        const real = state.login === 1;
        const field = (label, attrs) => { const i = el('input', { type: 'text', autocomplete: 'off', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', maxlength: '60', ...attrs }); return [el('label', {}, label, i), i]; };
        const [mailRow, mail] = field(L.mail, { inputmode: 'email' }), [passRow, pass] = field(L.pass, { class: 'secret' });
        mail.value = keep;
        const fb = real ? feedback(L.wrong, false) : feedback(L.only);
        const go = el('button', { type: 'submit', class: 'main' }, L.submit);
        a.view(el('p', { class: 'url', 'aria-label': L.address }, real ? URLS.real : URLS.fake),
          el('form', { onsubmit: e => {
            e.preventDefault();
            if (go.disabled) return;
            if (!loginOk(mail.value, pass.value)) { setFb(fb, L.only, false); pass.value = ''; (mail.value.trim() ? pass : mail).focus(); return; }
            const m = mail.value;
            go.disabled = mail.disabled = pass.disabled = true; go.textContent = L.wait;
            later(TUNE.login, () => {
              if (!a.live()) return;
              if (real) { trapped(); return; }
              state.login = 1; goal('retry'); page(a, m);
            });
          } }, el('b', { class: 'brand' }, L.brand), fb,
          touch && btn(L.paste, () => { mail.value = CREDS.mail; pass.value = CREDS.pass; go.focus({ preventScroll: true }); }, 'xp'), mailRow, passRow, go));
        if (keep) pass.focus({ preventScroll: true });
      }
    }
    function trapped() {
      const T = t.trap;
      state.login = 2; state.baitIn = false;
      look(null); closeAll();
      const mark = (url, i, cls) => { const h = new URL(url).host; return [h.slice(0, i), el('b', { class: cls }, h[i]), h.slice(i + 1)]; };
      message({ title: T.title, icon: ICON.warn, x: false, body: [el('h4', {}, T.head),
        el('dl', { class: 'pages' }, [[URLS.fake, 'vko'], [URLS.real, 'vok']].map(([u, cls], i) => [el('dt', {}, T.rows[i][0]), el('dd', {}, el('span', { class: 'path' }, mark(u, 7, cls)), el('br'), T.rows[i][1])])),
        el('p', { class: 'hint' }, T.note)], buttons: [[T.go, () => behind(0), true]] });
    }
    function behind(i) {
      const B = t.behind, [when, head, bad, you] = B.steps[i], last = i === B.steps.length - 1;
      clock(when); goal('behind');
      message({ title: B.title, icon: ICON.thief, cls: 'wide', x: false, body: [el('p', {}, when), el('h4', {}, head),
        el('div', { class: 'split' }, el('div', { class: 'bad' }, el('b', {}, B.bad), el('p', {}, bad)), el('div', {}, el('b', {}, B.you), el('p', {}, you))),
        el('p', { class: 'track' }, fill(t.page, { n: i + 1, tot: B.steps.length }))], buttons: [[last ? B.last : t.next, () => (last ? encrypt() : behind(i + 1)), true]] });
    }
    function encrypt() {
      closeAll(); clock('locked'); goal('encrypt');
      state.mail = 'dead';
      FILES.forEach((_, i) => later(TUNE.lockFirst + i * TUNE.lockEvery, () => { state.files[i] = 'locked'; render(); }));
      const t1 = TUNE.lockFirst + FILES.length * TUNE.lockEvery;
      later(t1, () => { state.disk = 'locked'; render(); desk.classList.add('hit'); });
      later(t1 + TUNE.note, ransom);
    }
    function ransom() {
      const R = t.ransom, count = el('p', { class: 'timer', 'aria-hidden': 'true' });
      closeAll(); goal('ransom');
      const a = app('ransom', { title: R.title, pic: ICON.lock, width: '34em', cls: 'ransom', x: false }, v => v.view(el('h4', {}, R.head), ps(R.body), count, end(btn(R.go, emergency, 'xp main'))));
      let left = TUNE.ransomSeconds;
      (function beat() { if (!a.live()) return; count.textContent = countdown(left--); later(1000, beat); })();
    }

    // ---------- 2a. emergenza ----------
    let em = null;                                                  // finestra dell'emergenza, mentre è aperta
    function emergency() {
      const E = t.emergency;
      closeAll(); state.phase = 'emergency'; clock('emergency'); goal('emergency');
      const nodes = t.nodes.map(n => el('li', {}, el('span', { class: 'ic', html: ICON.pc }), el('span', {}, n), el('b')));
      const count = el('p', { role: 'status' }), fb = feedback(E.first), row = end();
      const cards = new Map(shuffle(MOVES).map(m => [m.id, el('button', { type: 'button', class: 'xp card', onclick: () => pick(m) }, el('b', {}, t.moves[m.id][0]), el('small', {}))]));
      const draw = () => {
        nodes.forEach((n, i) => { const x = i < state.hit; n.classList.toggle('x', x); n.lastChild.textContent = x ? `✗ ${E.hit}` : `✓ ${E.safe}`; });
        count.textContent = fill(E.count, { n: state.hit, tot: NODES }) + (state.net ? '' : `, ${E.stopped}`);
      };
      const mark = (id, cls, small = '') => { const c = cards.get(id); c.className = `xp card ${cls}`; c.lastChild.textContent = small; if (cls !== 'wait') c.disabled = true; };
      function pick(m) {
        if (m.act && !state.moves.has(m.id)) { mark(m.id, 'wait', E.todo); setFb(fb, t.moves[m.id][2], true); look(m.act); return; }
        if (m.good) { did(m.id); return; }
        state.errors.emergency++; mark(m.id, 'ko'); setFb(fb, t.moves[m.id][1], false);
        focusNext();
      }
      const focusNext = () => (row.querySelector('button') ?? [...cards.values()].find(c => !c.disabled) ?? em.w.node.querySelector('.tb')).focus({ preventScroll: true });
      function did(id) {
        if (state.moves.has(id)) return;
        state.moves.add(id); mark(id, 'ok'); draw();
        if (looking === id) look(null);
        setFb(fb, t.moves[id][1] + (state.net ? ` ${E.still}` : ''), true);
        if (emergencyOver(state.moves)) {
          state.saved = NODES - state.hit;
          cards.forEach(c => { c.disabled = true; });
          goal('emergencyDone'); look(null);
          set(row, btn(E.go, order, 'xp main'));
        }
        wm.fit(em.w); wm.raise(em.w); focusNext();
      }
      draw();
      em = app('emergency', { title: E.title, pic: ICON.warn, width: '54em', cls: 'emergency', x: false, at: (s, d) => [d.w - s.w - 8, 8] }, a => a.view(fb,
        el('div', { class: 'cols' }, el('div', {}, el('h4', {}, E.map), el('ul', { class: 'nodes' }, nodes), count),
          el('div', {}, el('h4', {}, E.ask), el('div', { class: 'opts two' }, [...cards.values()]))), row));
      em.did = did;
      (function beat() { later(TUNE.spread, () => { if (em?.live() && state.net && !emergencyOver(state.moves)) { state.hit = spread(state.hit, state.net); draw(); beat(); } }); })();
    }
    function openNet() {
      const N = t.net;
      app('net', { title: N.title, pic: ICON.net, width: '25em' }, function draw(a) {
        const fb = feedback(state.net ? N.on : N.off);
        a.view(fb, state.net && state.phase !== 'emergency' && el('p', {}, N.normal),
          state.net && state.phase === 'emergency' && end(btn(N.disconnect, () => { state.net = false; render(); a.close(); em.did('net'); }, 'xp main')),
          !state.net && end(btn(N.reconnect, () => {
            if (!canReconnect({ step: nextStep(state.rec), restored: state.restored, files: FILES.length })) { setFb(fb, N.early, false); wm.fit(a.w); return; }
            state.net = true; look(null); render(); a.close(); monitor();
          }, 'xp main')));
      });
    }
    function openUsb() {
      const U = t.usb;
      app('usb', { title: U.title, pic: ICON.usb, width: '25em' }, a => a.view(feedback(state.disk === 'out' ? U.off : U.on),
        state.phase !== 'emergency' && state.disk !== 'out' && el('p', {}, t.disk[1]),
        state.phase === 'emergency' && state.disk !== 'out' && end(btn(U.eject, () => { state.disk = 'out'; render(); a.close(); em.did('usb'); }, 'xp main'))));
    }

    // ---------- 2b. recupero: prima l'ordine, poi i passi sul desktop ----------
    function order() {
      const O = t.order, placed = new Set();
      em = null; closeAll(); state.phase = 'recovery'; clock('recover'); goal('order');
      const fb = feedback(O.first), row = end();
      const cards = shuffle(ORDER).map(id => {
        const b = btn(t.rec[id][0], () => {
          if (nextStep(placed) !== id) { state.errors.recovery++; setFb(fb, O.no, false); return; }
          placed.add(id); b.disabled = true; b.classList.add('ok'); b.textContent = `${placed.size}. ${t.rec[id][0]}`;
          setFb(fb, t.rec[id][1], true);
          if (!nextStep(placed)) { const go = btn(O.go, recovery, 'xp main'); set(row, go); wm.fit(a.w); go.focus(); } else cards.find(c => !c.disabled).focus();
        }, 'xp card');
        return b;
      });
      const a = app('order', { title: O.title, pic: ICON.task, width: '36em', x: false }, v => v.view(el('h4', {}, O.head), el('p', {}, O.lead), el('div', { class: 'opts one' }, cards), fb, row));
    }
    function recovery() {
      closeAll(); state.extra = ['laptop', 'key', 'drawer']; render();
      state.todo = { title: t.todo.rec, items: ORDER, name: id => t.rec[id][0], done: state.rec };
      advance();
    }
    // Lista in alto a destra: nel recupero l'ordine è obbligato, nelle difese no.
    function renderTodo() {
      const T = state.todo;
      todoBox.hidden = !T;
      if (!T) return;
      const now = state.phase === 'recovery' ? nextStep(state.rec) : null;
      set(todoBox, el('b', {}, `${T.title} ${T.items.filter(id => T.done.has(id)).length}/${T.items.length}`),
        el('ol', {}, T.items.map(id => { const ok = T.done.has(id); return el('li', { class: ok ? 'ok' : id === now ? 'now' : '' }, `${ok ? '✓' : id === now ? '▶' : '☐'} ${T.name(id)}`, (ok || id === now) && el('span', { class: 'sr' }, ` (${ok ? t.todo.done : t.todo.now})`)); })));
    }
    const ICON_OF = { pass: 'laptop', wipe: 'key', check: 'drawer', restore: 'drawer' };
    function advance() {
      renderTodo();
      const id = nextStep(state.rec);
      if (id) { setGoal(t.rec[id][2]); look(ICON_OF[id]); }
    }
    const complete = id => { state.rec.add(id); closeAll(); advance(); desk.focus(); };
    // true se è il momento di quel passo, altrimenti lo spiega
    function turn(...ids) {
      const now = nextStep(state.rec);
      if (ids.includes(now)) return true;
      info(t.notYet.title, ids.every(id => state.rec.has(id)) ? t.notYet.already : fill(t.notYet.body, { x: t.rec[now][0] }));
      return false;
    }
    const slip = () => { state.errors.recovery++; };

    function openLaptop() {
      if (!turn('pass')) return;
      app('laptop', { title: t.app.laptop, pic: ICON.laptop, width: '36em', cls: 'laptop' }, a => choose(a, { ...t.laptop, items: PASSWORDS, texts: t.passwords, onko: slip, onok: () => complete('pass') }));
    }
    function openKey() {
      if (!turn('wipe')) return;
      const W = t.wipe;
      app('key', { title: t.app.key, pic: ICON.key, width: '34em' }, a => {
        const disk = () => { state.wipe = 1; choose(a, { head: W.disk, lead: W.diskLead, items: DISKS, texts: t.disks, onko: slip, onok: () => meter(a, W.running, clean) }); };
        const clean = () => {
          state.files = FILES.map(() => 'empty'); state.mail = 'ok'; desk.classList.remove('hit'); render();
          state.wipe = 2; finished();
        };
        const finished = () => a.view(el('h4', {}, W.done), feedback(W.doneBody, true), end(btn(W.go, () => complete('wipe'), 'xp main')));
        [() => choose(a, { head: W.boot, lead: W.bootLead, items: BOOTS, texts: t.boots, onko: slip, onok: disk }), disk, finished][state.wipe]();
      });
    }
    function openDrawer() {
      if (!turn('check', 'restore')) return;
      const D = t.drawer;
      app('drawer', { title: t.app.drawer, pic: ICON.drawer, width: '34em' }, a => {
        const idle = () => a.view(el('p', {}, D.idle), end(btn(D.connect, () => { state.drawer = 1; plugged(); }, 'xp main')));
        const plugged = () => a.view(el('p', {}, D.idle), end(btn(D.scan, () => meter(a, D.scanning, () => { state.drawer = 2; pick(); }), 'xp main')));
        const pick = () => choose(a, { head: D.pick, lead: D.pickLead, items: COPIES, texts: t.copies, go: D.go, onko: slip, onok: () => complete('check') });
        if (nextStep(state.rec) === 'check') [idle, plugged, pick][state.drawer](); else restore(a);
      });
    }
    function restore(a) {
      const D = t.drawer, all = () => state.restored === FILES.length;
      const fb = feedback(D.restoreLead);
      const rows = FILES.map((id, i) => {
        const back = () => state.files[i] === 'ok';
        const b = btn(back() ? `✓ ${D.putDone}` : D.put, () => {
          b.disabled = true; b.textContent = '…';
          later(TUNE.copy, () => {
            if (back()) return;
            state.files[i] = 'ok'; state.restored++; render();
            b.textContent = `✓ ${D.putDone}`;
            if (all()) { goal('reconnect'); look('net'); setFb(fb, D.all, true); if (a.live()) { wm.fit(a.w); a.w.node.querySelector('.x').focus(); } }
          });
          (rows.map(r => r.lastChild).find(x => !x.disabled) ?? a.w.node.querySelector('.x')).focus();
        }, 'xp', { disabled: back(), 'aria-label': `${D.put}: ${t.files[id][0]}` });
        return el('li', {}, el('span', { class: 'ic', html: ICON.docs }), el('span', {}, t.files[id][0]), b);
      });
      if (all()) setFb(fb, D.all, true);
      a.view(el('h4', {}, D.restore), el('ul', { class: 'list' }, rows), fb);
    }
    function monitor() {
      const M = t.monitor;
      closeAll(); goal('monitor');
      app('monitor', { title: M.title, pic: ICON.task, width: '36em', x: false }, a => choose(a, { ...M, items: shuffle(LINKS), texts: t.links, onko: slip, onok: () => {
        complete('restore'); setGoal(t.recovered.title);
        message({ title: t.recovered.title, icon: ICON.good, x: false, body: ps(t.recovered.body), buttons: [[t.recovered.go, () => { state.phase = 'protect'; state.extra = []; clock('protect'); build(); }, true]] });
      } }));
    }

    // ---------- 3. protezione: scegli, applica, prova ----------
    function build() {
      const B = t.build, count = el('span', { role: 'status' });
      closeAll(); state.todo = null; state.extra = []; renderTodo(); render(); look(null); goal('build');
      const go = btn(B.go, apply, 'xp main');
      const cards = DEFENSES.map(id => el('button', { type: 'button', class: 'xp card', onclick: () => { state.sel = toggle(state.sel, id); draw(); } },
        el('b', {}, t.defs[id][0]), el('small', {}, t.defs[id][1] + (state.applied.has(id) ? ` (${B.on})` : ''))));
      const draw = () => {
        cards.forEach((c, i) => { const on = state.sel.has(DEFENSES[i]); c.classList.toggle('ok', on); c.setAttribute('aria-pressed', String(on)); });
        count.textContent = fill(B.count, { n: state.sel.size, tot: BUDGET });
        go.disabled = state.sel.size !== BUDGET;
      };
      draw();
      app('build', { title: B.title, pic: ICON.shield, width: '44em', x: false }, a => a.view(el('h4', {}, B.head), el('p', {}, B.lead), el('div', { class: 'opts two' }, cards), end(count, go)));
    }
    // Le finestre delle difese scelte si aprono da sole, una dopo l'altra. Quelle già attive si saltano.
    function apply() {
      closeAll();
      state.todo = { title: t.todo.def, items: DEFENSES.filter(id => state.sel.has(id)), name: id => t.defs[id][0], done: state.applied };
      goal('apply'); setUp();
    }
    function setUp() {
      renderTodo();
      const left = state.todo.items.filter(id => !state.applied.has(id)), id = left[0];
      if (!id) { test(); return; }
      app('setup', { title: t.defs[id][2], pic: ICON[DEF_ICON[id]], width: '34em', x: false }, a =>
        SETUP[id](a, left.length > 1 ? t.next : t.launch, () => { state.applied.add(id); a.close(); setUp(); }));
    }
    // Un'azione per difesa. go: testo del pulsante che prosegue; next: difesa in funzione, avanti.
    const SETUP = {
      mfa(a, go, next) {
        const M = t.mfa, code = String(Math.floor(1e5 + Math.random() * 9e5)), fb = feedback(M.type);
        const input = el('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: '7', 'aria-label': M.type });
        a.view(el('h4', {}, M.head), el('div', { class: 'cols phone' }, el('div', { class: 'cell' }, el('small', {}, M.phone), el('span', {}, `Posta Civica. ${M.code}:`), el('b', {}, `${code.slice(0, 3)} ${code.slice(3)}`)),
          el('form', { onsubmit: e => { e.preventDefault(); if (input.value.replace(/\s/g, '') === code) running(a, M.ok, go, next); else { setFb(fb, M.bad, false); input.select(); wm.fit(a.w); } } }, fb, input, el('button', { type: 'submit', class: 'xp main' }, M.confirm))));
      },
      patch(a, go, next) {
        const P = t.patch;
        a.view(el('h4', {}, P.head), el('ul', {}, P.list.map(x => el('li', {}, x))), end(btn(P.auto, () => running(a, P.ok, go, next), 'xp main')));
      },
      std(a, go, next) { choose(a, { ...t.std, items: USERS, texts: t.users, go, onok: next }); },
      alert(a, go, next) { choose(a, { ...t.alert, items: EVENTS, texts: t.events, go, onok: next }); },
      train(a, go, next) { choose(a, { ...t.train, items: REPORTS, texts: t.reports, go, onok: next }); },
      back(a, go, next) { choose(a, { ...t.back, items: PLACES, texts: t.places, go, onok: next }); },
    };
    const running = (a, why, go, next) => a.view(el('h4', {}, t.applied), feedback(why, true), end(btn(go, next, 'xp main')));
    function test() {
      const T = t.test, out = outcomes(state.sel), n = stopped(out);
      closeAll(); state.todo = null; renderTodo(); goal('test');
      const MARK = { stopped: ['✓', 'vok'], recovered: ['↺', 'vback'], hit: ['✗', 'vko'] };
      const rows = out.map(({ id }) => el('li', {}, el('b', {}, t.attacks[id].name), el('span', {}, T.running)));
      const head = el('h4', { role: 'status' }, T.title), fb = feedback(), row = end();
      fb.hidden = true;
      const a = app('test', { title: T.title, pic: ICON.shield, width: '38em', x: false }, v => v.view(head, el('ul', { class: 'results' }, rows), fb, row));
      out.forEach(({ id, by, result }, i) => later(TUNE.attack * (i + 1), () => {
        const [m, cls] = MARK[result], why = by ? t.attacks[id].by[by] : result === 'recovered' ? T.recoveredWhy : T.hitWhy;
        rows[i].classList.add(result);
        set(rows[i].lastChild, el('b', { class: cls }, `${m} ${T[result]}`), `: ${why}`);
        if (i < out.length - 1) return;
        state.best = Math.max(state.best, n);
        head.textContent = fill(T.score, { n, tot: out.length });
        setFb(fb, t.verdict[verdict(state.sel)]); fb.hidden = false;
        const close = btn(T.end, ending, 'xp main');
        set(row, btn(T.again, build, 'xp'), close);
        wm.fit(a.w); close.focus();
      }));
    }
    function ending() {
      const E = t.end, of = (n, tot) => fill(E.of, { n, tot });
      closeAll(); goal('done');
      message({ title: E.title, icon: ICON.good, cls: 'end', x: false, body: [el('p', {}, el('b', {}, E.lead)), el('ol', {}, E.lessons.map(x => el('li', {}, x))),
        el('dl', { class: 'score' }, [[E.saved, of(state.saved, NODES)], [E.emergency, state.errors.emergency], [E.recovery, state.errors.recovery], [E.best, of(state.best, ATTACKS.length)]]
          .map(([k, v]) => el('div', {}, el('dt', {}, k), el('dd', {}, String(v)))))], buttons: [[E.close, () => finish(true), true]] });
    }

    render();
    attack();
  }

  tutorial(0);
}
