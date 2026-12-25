// Finestra dell'attività mg_trojan. Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// Un vecchio desktop simulato: browser, sito pirata, statistiche, Gestione attività, antivirus. Le regole stanno in logic.js.
import texts from './texts.js';
import { TUNE, PROCESSES, THREATS, FILES, ADS, SETUP } from './data.js';
import { infected, enoughSymptoms, isAnomaly, allMarked, canKill, killOutcome, needsHint, loads, totals, sortRows, scanOutcome, foundAt, nextHint, clampPos } from './logic.js';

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
const kids = list => list.flat().filter(k => k != null && k !== false);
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
const rich = s => s.split('*').map((x, i) => (i % 2 ? el('em', {}, x) : x));   // *parola* = evidenziata
const svg = (inner, box = '0 0 24 24') => `<svg viewBox="${box}" aria-hidden="true">${inner}</svg>`;

// Cornice con titolo, obiettivo, Suggerimento ed Esci; show() cambia schermata e porta il focus sul primo elemento [tabindex="-1"].
function shell({ root, t, finish, signal, onHint }) {
  const body = el('main', { class: 'body' });
  const goal = el('p', { class: 'goal', role: 'status', hidden: true });
  const hint = el('button', { type: 'button', class: 'hintb', hidden: true, onclick: onHint });
  const app = el('div', { class: 'app' },
    el('div', { class: 'titlebar', html: ICON.game }, el('h2', {}, t.title), goal, hint, btn(t.exit, () => finish(false), 'exit')), body);
  root.append(app);
  // il focus non esce dalla finestra: i tasti non devono arrivare al motore
  document.addEventListener('focusin', e => { if (!root.contains(e.target)) root.focus(); }, { signal });
  // se il focus è caduto sulla pagina (l'elemento che lo aveva è stato tolto), il tasto si ferma qui e il focus torna dentro
  document.addEventListener('keydown', e => {
    if (root.contains(e.target)) return;
    e.stopPropagation();
    if (e.code === 'Escape') finish(false); else root.focus();
  }, { capture: true, signal });
  root.addEventListener('keydown', e => {                       // Tab gira dentro la finestra
    if (e.key !== 'Tab') return;
    const f = [...root.querySelectorAll('button:not(:disabled), [tabindex="0"]')].filter(x => x.offsetParent && !x.closest('[inert]'));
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
  const setGoal = (key, v) => { goal.hidden = !key; if (key) set(goal, el('b', {}, `${t.goalLabel}: `), fill(t.goal[key], v)); };
  return { show, setGoal, hint, app };
}

// ---------- disegni (nessun testo da tradurre) ----------
const blade = (deg, a, b) => `<g transform="rotate(${deg} 12 12)"><path d="M12 12V2.5L17.5 8z" fill="${a}"/><path d="M12 12 17.5 8l.6 4.2z" fill="${b}"/></g>`;
const ICON = {
  game: svg('<path d="M2.5 6.5 12 11.5V23L2.5 18z" fill="#8a5a34"/><path d="M21.5 6.5 12 11.5V23l9.500-5z" fill="#6b4226"/><path d="M5 12.500l2 1v2l-2-1zM8.500 17l2 1v2l-2-1zM4 16l1.500.8v1.500L4 17.500z" fill="#a9744a"/><path d="M18.500 12l-2 1v2l2-1zM15 17.500l-2 1v2l2-1zM20 15.500l-1.500.8v1.500l1.500-.8z" fill="#533019"/><path d="M2.500 6.500 12 11.500v4l-1.900-1v-1.500l-1.900-1v2l-1.900-1v-2.500l-1.900-1v1.500l-1.900-1z" fill="#5da130"/><path d="M21.500 6.500 12 11.500v4l1.900-1v-2l1.900-1v1.500l1.900-1v-1.500l1.900-1v2l1.900-1z" fill="#47831f"/><path d="M12 1.500l9.500 5-9.500 5-9.500-5z" fill="#7cc142"/><path d="M12 3.500l2 1-2 1-2-1zM7.500 6l2 1-2 1-2-1zM15.500 6.500l2 1-2 1-2-1z" fill="#93d65a"/>'),
  browser: svg(blade(0, '#f07a2e', '#b9501a') + blade(90, '#2a8bd6', '#17609c') + blade(180, '#f07a2e', '#b9501a') + blade(270, '#2a8bd6', '#17609c')),
  stats: svg('<rect x="1.5" y="3" width="21" height="15" rx="1.5" fill="#fff" stroke="#334155"/><path d="M5 15.5v-4h3v4zM10.5 15.5v-9h3v9zM16 15.5v-6h3v6z" fill="#2f74d0" stroke="#173f7a" stroke-width=".8"/><path d="M8 21h8" stroke="#334155" stroke-width="2.4"/>'),
  downloads: svg('<path d="M2 6.5 4 4.5h6l2 2.5h10v12.5H2z" fill="#f5c542" stroke="#8a6412"/><path d="M2 9.5h20" stroke="#fff3c4"/><path d="M12 10.5v6.5m-3.200-3.200L12 17l3.200-3.200" fill="none" stroke="#7a4a00" stroke-width="2"/>'),
  task: svg('<rect x="1.5" y="3" width="21" height="15" rx="1.5" fill="#d6dbe6" stroke="#334155"/><rect x="4" y="5.5" width="16" height="10" fill="#052e16"/><path d="M4.5 13l3-3 2.5 2 3-5 3 6 3.5-3" fill="none" stroke="#4ade80" stroke-width="1.5"/><path d="M8 21h8" stroke="#334155" stroke-width="2.4"/>'),
  shield: svg('<path d="M12 1.5 21 5v6.5c0 5.5-4 9-9 11-5-2-9-5.5-9-11V5z" fill="#15803d" stroke="#052e16"/><path d="M12 1.5V22.5c-5-2-9-5.5-9-11V5z" fill="#22c55e"/><path d="m7.5 12 3.2 3.2L17 8.8" fill="none" stroke="#fff" stroke-width="2.4"/>'),
  logo: svg('<circle cx="12" cy="12" r="10.5" fill="#fff"/><circle cx="15.5" cy="8.5" r="3" fill="#f59e0b"/><path d="M2.5 16 9 8.5l4.5 5 2.5-2.5 5.5 5A10.5 10.5 0 0 1 2.5 16z" fill="#15803d"/>'),
  info: svg('<circle cx="12" cy="12" r="10.5" fill="#1d4ed8"/><path d="M12 10.5V18M12 6v2.2" stroke="#fff" stroke-width="2.8"/>'),
  warn: svg('<path d="M12 2 23 21.5H1z" fill="#facc15" stroke="#713f12"/><path d="M12 9v6M12 17v2" stroke="#1f1300" stroke-width="2.6"/>'),
  stop: svg('<circle cx="12" cy="12" r="10.5" fill="#c81e1e"/><path d="m7.5 7.5 9 9m0-9-9 9" stroke="#fff" stroke-width="2.8"/>'),
  good: svg('<circle cx="12" cy="12" r="10.5" fill="#15803d"/><path d="m6.5 12.5 3.8 3.8L17.5 8.5" fill="none" stroke="#fff" stroke-width="2.8"/>'),
  x: svg('<path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="3.2"/>'),
  exe: svg('<rect x="2" y="4" width="20" height="16" rx="1.5" fill="#fff" stroke="#334155"/><path d="M2 5.5h20v3H2z" fill="#1d4ed8"/><path d="M6 12h7M6 15.5h10" stroke="#64748b" stroke-width="1.6"/>'),
  back: svg('<path d="M20 12H5m6-6.500L4.500 12l6.500 6.500" fill="none" stroke="currentColor" stroke-width="2.6"/>'),
  lens: svg('<circle cx="10" cy="10" r="6.500" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="m15 15 6 6" stroke="currentColor" stroke-width="2.8"/>'),
};

// Annunci della pagina pirata. mv = parte che si muove, solo nella finestra in primo piano (style.css)
const ART = {
  scare: '<path d="M10 50c2-9 10-11 22-11s20 2 22 11z" fill="#8b1a1a"/><ellipse cx="32" cy="23" rx="16" ry="20" fill="#f6c9a0" stroke="#5b3216" stroke-width="1.5"/><path d="M15 20C13 3 24 0 33 1s18 4 16 19c-2-8-6-10-10-11-8 2-18 1-24 11z" fill="#d9a441"/><path d="M21 15q4-4 8-1M35 14q4-3 8 1" fill="none" stroke="#5b3216" stroke-width="1.6"/><circle cx="25.5" cy="20" r="4" fill="#fff" stroke="#5b3216"/><circle cx="38.5" cy="20" r="4" fill="#fff" stroke="#5b3216"/><circle cx="25.5" cy="20" r="1.7"/><circle cx="38.5" cy="20" r="1.7"/><ellipse class="mv" cx="32" cy="34" rx="5" ry="7" fill="#5c0d0d" stroke="#5b3216"/><path d="M12 44c-1-9 1-16 5-18 3 4 3 11 1 20zM52 44c1-9-1-16-5-18-3 4-3 11-1 20z" fill="#f6c9a0" stroke="#5b3216" stroke-width="1.5"/>',
  slot: '<rect x="4" y="8" width="56" height="34" rx="4" fill="#facc15" stroke="#422006" stroke-width="2"/><g class="mv"><path d="M9 14h13v22H9zM25.5 14h13v22h-13zM42 14h13v22H42z" fill="#fff" stroke="#422006"/><path d="M11 19h8l-5 13M27.5 19h8l-5 13M44 19h8l-5 13" fill="none" stroke="#b91c1c" stroke-width="3.5"/></g>',
  smileys: '<g class="mv"><circle cx="18" cy="28" r="14" fill="#fde047" stroke="#713f12" stroke-width="2"/><path d="M11 31c3 6 11 6 14 0M13 23v4M23 23v4" fill="none" stroke="#713f12" stroke-width="2.5"/></g><circle cx="47" cy="24" r="14" fill="#f9a8d4" stroke="#831843" stroke-width="2"/><path d="M41 29h12M42 19v4M52 19v4" stroke="#831843" stroke-width="2.5"/>',
  speed: '<path d="M6 4v42h54" fill="none" stroke="#475569" stroke-width="2"/><path d="M11 44V36h8v8zM24 44V30h8v14zM37 44V22h8v22z" fill="#93c5fd" stroke="#1d4ed8"/><path class="mv" d="m10 32 14-8 8 3 18-18-5-2 13-5-2 14-3-4-20 21-9-4-12 7z" fill="#a61212"/>',
  sale: '<g class="mv"><path d="M57.0 25.0L49.5 29.0L54.5 35.8L46.1 36.2L47.6 44.5L39.8 41.2L37.6 49.4L32.0 43.0L26.4 49.4L24.2 41.2L16.4 44.5L17.9 36.2L9.5 35.8L14.5 29.0L7.0 25.0L14.5 21.0L9.5 14.2L17.9 13.8L16.4 5.5L24.2 8.8L26.4 0.6L32.0 7.0L37.6 0.6L39.8 8.8L47.6 5.5L46.1 13.8L54.5 14.2L49.5 21.0z" fill="#facc15" stroke="#7f1d1d" stroke-width="2"/><path d="m22 35 20-20M24 18h1M39 32h1" stroke="#7f1d1d" stroke-width="5" stroke-linecap="round"/></g>',
};
const BURST = svg('<path d="M63.0 32.0L55.2 38.2L58.8 47.5L49.0 49.0L47.5 58.8L38.2 55.2L32.0 63.0L25.8 55.2L16.5 58.8L15.0 49.0L5.2 47.5L8.8 38.2L1.0 32.0L8.8 25.8L5.2 16.5L15.0 15.0L16.5 5.2L25.8 8.8L32.0 1.0L38.2 8.8L47.5 5.2L49.0 15.0L58.8 16.5L55.2 25.8z" fill="#e11d1d" stroke="#fff" stroke-width="2"/><path d="M22 41h6V29h-6zM30 41V30l5-9c4-1 4 3 3 7h7c3 0 3 3 2 5l-3 8z" fill="#fff" stroke="#7f1d1d"/>', '0 0 64 64');
const LIKED = ['winner'];               // annunci con il bollo "Ti piace!"
const WALL = `<svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>
  <linearGradient id="mgt-sky" x2="0" y2="1"><stop stop-color="#2f74d0"/><stop offset="1" stop-color="#b9dcf7"/></linearGradient>
  <linearGradient id="mgt-hill" x2="0" y2="1"><stop stop-color="#8cc63f"/><stop offset="1" stop-color="#3f8a1f"/></linearGradient>
  <linearGradient id="mgt-far" x2="0" y2="1"><stop stop-color="#79b65a"/><stop offset="1" stop-color="#4f9436"/></linearGradient></defs>
  <path fill="url(#mgt-sky)" d="M0 0h1200v600H0z"/>
  <g fill="#fff"><g opacity=".85"><ellipse cx="300" cy="130" rx="120" ry="26"/><ellipse cx="350" cy="108" rx="70" ry="28"/><ellipse cx="255" cy="115" rx="50" ry="20"/></g>
  <g opacity=".75"><ellipse cx="860" cy="200" rx="150" ry="24"/><ellipse cx="820" cy="178" rx="70" ry="28"/><ellipse cx="920" cy="184" rx="56" ry="20"/></g><ellipse cx="1080" cy="80" rx="90" ry="14" opacity=".6"/></g>
  <path fill="url(#mgt-far)" d="M0 400c200-60 420-20 640 10s380-30 560-50v240H0z"/><path fill="url(#mgt-hill)" d="M0 470c240-110 520-120 800-40 160 45 290 50 400 30v140H0z"/></svg>`;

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
    w.z = ++z + (w.top ? 1e5 : 0);                      // top: sempre sopra le pubblicità
    w.node.style.zIndex = w.z;
    setFront(topmost());
  };

  // at: (misure della finestra, misure del desktop) => [x, y]; se manca, al centro. onx: cosa fa la X, se manca chiude.
  function open({ title, icon, body, cls = '', width, layer, top = false, at, onx, onclose }) {
    const w = { top, onclose, z: 0 };
    const x = el('button', { type: 'button', class: 'x', 'aria-label': fill(t.closeWin, { x: title }), html: ICON.x, onclick: () => (onx ? onx(w) : close(w)) });
    const tb = el('div', { class: 'tb', tabindex: '0', role: 'group', 'aria-label': fill(t.moveWin, { x: title }) },
      el('span', { class: 'ic', html: icon }), el('span', { class: 'tt' }, title), cls === 'pop' && el('span', { class: 'deco', 'aria-hidden': 'true' }, el('i'), el('i')), x);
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
  const focusTop = () => ([...all].filter(w => !w.node.closest('[inert]')).sort((a, b) => b.z - a.z)[0]?.node.querySelector('.x') ?? desk).focus();

  window.addEventListener('resize', () => {
    size = { w: desk.clientWidth, h: desk.clientHeight };
    all.forEach(fit);
  }, { signal });
  return { open, close, raise, focusTop, fit };
}

// ---------- l'attività ----------
const KEYS = ['cpu', 'gpu', 'disk', 'down', 'up'];               // riquadri delle statistiche
const APPS = ['browser', 'downloads', 'stats', 'task', 'shield'];  // icone del desktop
const BAR = ['browser', 'stats', 'task', 'shield'];               // programmi nella barra
const LOOK = { browser: 'search slow', downloads: 'install slow', stats: 'stats', task: 'hunt', shield: 'scan' };   // obiettivi in cui il 3° suggerimento li evidenzia

function start({ root, t, done, nick, wallpaper, finish, signal }) {
  // Sfondo del desktop: la collina disegnata, sostituita dalla foto quando è caricata (la passa il gioco, vedi manuale §5).
  const wall = el('div', { class: 'wall', html: WALL });
  if (wallpaper) { const img = el('img', { alt: '', draggable: 'false' }); img.onload = () => wall.replaceChildren(img); img.src = wallpaper; }

  // Suggerimenti: ogni pressione mostra il successivo dell'obiettivo attuale; il terzo evidenzia dove toccare.
  let goalKey = null, hintAt = 0, busy = false, say = () => {};
  const { show, setGoal: showGoal, hint, app } = shell({ root, t, finish, signal, onHint: () => {
    const list = t.hints[goalKey];
    if (!list || busy) return;
    hintAt = nextHint(hintAt);
    paintHint();
    say(list[hintAt - 1]);
    if (hintAt === 3) app.dataset.look = goalKey;
  } });
  function paintHint() {
    const full = fill(t.hint, { i: hintAt });
    hint.setAttribute('aria-label', full);
    set(hint, el('span', { class: 'long' }, full), el('span', { class: 'short' }, fill(t.hintShort, { i: hintAt })));
    hint.disabled = busy || !t.hints[goalKey];
  }
  const setGoal = (key, v) => {
    if (key !== goalKey) { goalKey = key; hintAt = 0; delete app.dataset.look; }
    showGoal(key, v);
    paintHint();
  };

  // timer annullati tutti insieme all'uscita
  const timers = new Set();
  const later = (ms, fn) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };
  signal.addEventListener('abort', () => timers.forEach(clearTimeout));

  function intro() {
    const p = t.intro;
    show(el('div', { class: 'intro' }, el('span', { class: 'logo', html: ICON.game }),
      el('div', { class: 'what' }, el('h3', { tabindex: '-1' }, p.title), p.body.map(x => el('p', {}, fill(x, { nick }))),
        el('p', { class: 'note' }, p.mission), el('p', {}, p.help),
        el('div', { class: 'row end' }, done && btn(t.skip, desktop), btn(t.begin, boot, 'main')))));
  }

  function boot() {
    setGoal('boot');
    show(el('div', { class: 'boot', tabindex: '-1' }, el('span', { html: ICON.logo }), el('p', { class: 'osname' }, t.os),
      el('div', { class: 'load', role: 'img', 'aria-label': t.loading }, el('i'))), true);
    later(TUNE.boot, desktop);
  }

  function desktop() {
    const state = { phase: 'search', seen: new Set(), marked: new Set(), errors: 0, dead: new Set(), told: false, found: false };
    const dl = { p: 0, on: false, done: false };                // il download continua anche a browser chiuso
    const open = {};                                            // finestre aperte, una per programma
    const pending = new Set();                                  // programmi in attesa di aprirsi (rallentamento)
    let installed = false, allowed = false, tick = 0, tipTimer = 0;

    // processi in esecuzione: gpuhelper.exe solo da infetto
    const procs = () => PROCESSES.filter(p => !state.dead.has(p.id) && (p.kind !== 'malware' || infected(state.phase)));

    // ---------- desktop, barra, menu ----------
    const openers = { browser: () => openBrowser(), downloads: () => openDownloads(), stats: () => openStats(), task: () => openTask(), shield: () => openShield(), game: () => openGame() };
    const launcher = (id, cls) => el('button', { type: 'button', class: cls, 'data-app': id, 'data-hint': LOOK[id], 'aria-label': cls === 'tool' ? t.app[id] : null, onclick: () => launch(id) },
      el('span', { class: 'ic', html: ICON[id] }), el('span', { class: 'lb' }, t.app[id]));
    const closeMenu = () => { menu.hidden = true; startBtn.setAttribute('aria-expanded', 'false'); };
    const menu = el('div', { class: 'menu', hidden: true }, el('p', {}, nick), APPS.map(id => launcher(id)));
    const startBtn = el('button', { type: 'button', class: 'start', 'aria-expanded': 'false', onclick: () => { menu.hidden = !menu.hidden; startBtn.setAttribute('aria-expanded', String(!menu.hidden)); } },
      el('span', { class: 'ic', html: ICON.logo }), t.start);
    const now = new Date();
    const bar = el('nav', { class: 'bar', 'aria-label': t.taskbar }, startBtn, menu, BAR.map(id => launcher(id, 'tool')),
      el('time', {}, `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`));
    const icons = el('div', { class: 'icons' });
    const drawIcons = () => set(icons, APPS.map(id => launcher(id)), installed && state.phase !== 'clean' && launcher('game'));
    const wins = el('div', { class: 'wins' }), modals = el('div', { class: 'modals' }), tips = el('div', { class: 'tips', role: 'status' });
    const desk = el('div', { class: 'desk', tabindex: '-1', 'aria-label': t.desktop }, wall, icons, wins, tips, modals);
    drawIcons();
    // la barra viene prima delle finestre nel giro del Tab; a schermo sta in basso (style.css)
    show(el('div', { class: 'pc' }, bar, desk), true);
    desk.addEventListener('pointerdown', closeMenu);
    const wm = windows({ t, desk, signal });
    const front = w => { wm.raise(w); w.node.querySelector('.x').focus(); };

    // Da infetto ogni programma si apre in ritardo: sull'icona compare «Attendi…» e gli altri clic sono ignorati.
    function launch(id) {
      closeMenu();
      if (!infected(state.phase)) return openers[id]();
      if (pending.has(id)) return;
      pending.add(id);
      const mark = on => root.querySelectorAll(`[data-app="${id}"]`).forEach(b => {
        b.classList.toggle('wait', on);
        b.querySelector('.lb').textContent = on ? t.wait : t.app[id];
        if (b.hasAttribute('aria-label')) b.setAttribute('aria-label', on ? t.wait : t.app[id]);
      });
      mark(true);
      later(TUNE.lag, () => {
        pending.delete(id);
        mark(false);
        openers[id]();
        if (['stats', 'task', 'shield'].includes(id)) symptom('other');
      });
    }

    // Fumetto della barra.
    say = text => {
      clearTimeout(tipTimer);
      const hide = () => { const had = tips.contains(document.activeElement); set(tips); if (had) wm.focusTop(); };
      set(tips, el('div', { class: 'balloon' }, el('span', { class: 'ic', html: ICON.info }), el('p', {}, text),
        el('button', { type: 'button', class: 'bx', 'aria-label': fill(t.closeWin, { x: text }), html: ICON.x, onclick: hide })));
      tipTimer = later(TUNE.balloon, hide);
    };

    // Finestra di messaggio: blocca il resto del desktop finché non si sceglie un pulsante. buttons: [testo, azione, principale]
    // Il primo pulsante fa anche da X: va messo per primo quello senza conseguenze.
    function message({ title, icon, body, buttons, cls = '', x = true }) {
      const openedAt = performance.now();
      const layers = [bar, icons, wins, tips];
      const finishWith = fn => () => { if (performance.now() - openedAt < 400) return; wm.close(w); fn?.(); };   // clic a raffica: ignorati
      const cancel = finishWith(buttons[0][1]);
      const w = wm.open({ title, icon, cls: `msg ${cls}`, layer: modals, top: true, onx: cancel,
        body: el('div', { class: 'wb' }, el('div', { class: 'mrow' }, el('span', { class: 'big', html: icon }), el('div', { class: 'mtext' }, body)),
          el('div', { class: 'row end' }, buttons.map(([text, fn, main]) => btn(text, finishWith(fn), main ? 'xp main' : 'xp')))),
        onclose: () => { layers.forEach(l => { l.inert = false; }); modals.classList.remove('busy'); busy = false; paintHint(); } });
      if (!x) w.node.querySelector('.x').remove();
      modals.classList.add('busy');
      busy = true;
      paintHint();
      (w.node.querySelector('.main') ?? w.node.querySelector('.wb button')).focus({ preventScroll: true });   // su smartphone si legge dall'inizio
      layers.forEach(l => { l.inert = true; });
    }
    const ps = list => list.map(x => el('p', {}, rich(x)));
    const refuse = next => message({ title: t.refuse.title, icon: ICON.good, body: ps([t.refuse.body]), buttons: [[t.refuse.go, next, true]] });

    // ---------- sintomi ----------
    function symptom(key) {
      if (!infected(state.phase) || state.seen.has(key)) return;
      state.seen.add(key);
      if (state.phase !== 'slow') return;
      say(t.symptom[key]);
      if (!enoughSymptoms(state.seen) || state.told) return;
      state.told = true;
      later(1500, () => {
        const toStats = () => { if (state.phase === 'slow') { state.phase = 'stats'; setGoal('stats', { n: state.marked.size }); open.stats?.paint(); } };
        set(tips);
        message({ title: t.trojan.title, icon: ICON.warn, body: ps(t.trojan.body), buttons: [[t.ok, toStats], [t.trojan.go, () => { toStats(); openStats(); }, true]] });
      });
    }

    // ---------- cartella Download ----------
    function downloadsBody() {
      return dl.done
        ? el('ul', {}, el('li', {}, btn([el('span', { class: 'ic', html: ICON.exe }), SETUP], openSetup, 'file', { 'data-hint': 'install' })))
        : el('p', {}, t.empty);
    }
    function openDownloads() {
      if (open.downloads) return front(open.downloads.w);
      const wb = el('div', { class: 'wb' }, downloadsBody());
      const w = wm.open({ title: t.app.downloads, icon: ICON.downloads, cls: 'folder', layer: wins, top: true, body: wb, onclose: () => { open.downloads = null; } });
      open.downloads = { w, paint: () => { set(wb, downloadsBody()); wm.fit(w); } };
      w.node.querySelector('.x').focus();
      if (!infected(state.phase)) return;
      const tt = w.node.querySelector('.tt');                   // si apre, ma per un po' non risponde
      tt.textContent = fill(t.notResponding, { x: t.app.downloads });
      w.node.classList.add('hung');
      wb.inert = true;
      later(TUNE.hang, () => { tt.textContent = t.app.downloads; w.node.classList.remove('hung'); wb.inert = false; });
      symptom('downloads');
    }

    // ---------- browser ----------
    function openBrowser() {
      if (open.browser) return front(open.browser.w);
      state.dead.delete('browser');
      const B = t.web, stack = [];
      let cur = 'home', run = 0;
      const tabTitle = el('span', { class: 'tt2' }), addr = el('output', { class: 'addr', 'aria-label': B.address });
      const goBack = () => { if (stack.length) render(stack.pop()); };
      const back = el('button', { type: 'button', class: 'nav', 'aria-label': t.back, html: ICON.back, onclick: goBack });
      const page = el('div', { class: 'page', tabindex: '-1' });
      const dlText = el('span', { class: 'dlp' }), dlFill = el('i');
      const dlOpen = btn(B.open, openSetup, 'xp main', { 'data-hint': 'install' });
      const dlBar = el('div', { class: 'dlbar' }, el('span', { class: 'ic', html: ICON.exe }), el('span', { class: 'dln' }, SETUP), dlText, el('span', { class: 'meter' }, dlFill), dlOpen);
      const w = wm.open({ title: t.app.browser, icon: ICON.browser, cls: 'browser', layer: wins, top: true, at: (s, d) => [d.w - s.w - 8, (d.h - s.h) / 2],   // a destra: le icone restano visibili
        body: el('div', { class: 'wb web' }, el('div', { class: 'tabs' }, el('span', { class: 'tab1' }, el('span', { class: 'ic', html: ICON.browser }), tabTitle)),
          el('div', { class: 'tool' }, back, addr), page, dlBar),
        onclose: () => { run++; open.browser = null; } });
      const paintDl = () => {
        dlBar.hidden = !dl.on && !dl.done;
        dlText.textContent = dl.done ? B.downloaded : fill(B.downloading, { n: Math.round(dl.p * 100) });
        dlFill.style.transform = `scaleX(${dl.p})`;
        dlOpen.hidden = !dl.done;
      };
      open.browser = { w, paintDl };
      paintDl();

      const go = next => { stack.push(cur); render(next); };
      const backBtn = () => btn(t.back, goBack, 'xp');
      const adHit = () => say(B.ad);
      const ad = id => {
        const x = t.ads[id];
        return el('div', { class: `ad ${id}` }, btn('✕', adHit, 'fake', { 'aria-label': t.fakeX }), el('b', { class: 'ah' }, rich(x.head)),
          ART[id] && el('span', { class: 'art', html: svg(ART[id], '0 0 64 50') }), el('span', { class: 'ab' }, rich(x.body)), btn(x.cta, adHit, 'cta'),
          LIKED.includes(id) && el('span', { class: 'liked', 'aria-hidden': 'true' }, el('span', { html: BURST }), el('b', {}, t.liked)));
      };
      // un pulsante di download con sotto scritto dove porta: è l'indizio
      const dlChoice = ([label, where], real, i) => el('div', { class: real ? 'dl real' : `dl fake f${i}` },
        btn(label, real ? askDownload : () => say(B.fake), null, { 'data-hint': real ? 'site' : null }), el('span', { class: 'where' }, where));

      // cambia pagina; se il focus era dentro, resta sulla pagina: Tab porta al primo pulsante
      const setPage = node => {
        const had = page.contains(document.activeElement);
        set(page, node);
        if (had) page.focus();
      };

      function search() {
        const me = ++run;
        setPage(el('div', { class: 'loading' }, el('span', { class: 'spin', 'aria-hidden': 'true' }), el('p', { role: 'status' }, B.loading)));
        later(TUNE.search, () => { if (me !== run) return; go('results'); if (state.phase === 'search') setGoal('site'); });
      }

      function render(next) {
        const me = ++run;
        cur = next;
        back.disabled = !stack.length;
        const R = B.results[next];
        tabTitle.textContent = next === 'home' ? B.newTab : next === 'results' ? fill(B.resultsFor, { q: B.suggestions[0] }) : R.title;
        addr.textContent = next === 'home' ? B.homeUrl : next === 'results' ? B.searchUrl : R.url;
        page.scrollTop = 0;
        if (infected(state.phase)) {                            // da infetto nessuna pagina finisce di caricarsi
          const box = el('div', { class: 'loading' }, el('span', { class: 'spin', 'aria-hidden': 'true' }), el('p', { role: 'status' }, B.loading));
          setPage(box);
          later(TUNE.hang, () => { if (me !== run) return; box.append(el('p', { class: 'stuck' }, B.stuck)); symptom('browser'); });
          return;
        }
        if (next === 'home') {
          const note = el('p', { class: 'wnote', role: 'status', hidden: true }, B.other);
          const sugg = el('ul', { class: 'sugg', hidden: true }, B.suggestions.map((s, i) => el('li', {},
            btn([el('span', { class: 'ic', html: ICON.lens }), s], i ? () => { note.hidden = false; } : search, 'sg', { 'data-hint': i ? null : 'search' }))));
          const field = btn([el('span', { class: 'ic', html: ICON.lens }), B.search], () => {
            sugg.hidden = !sugg.hidden;
            field.setAttribute('aria-expanded', String(!sugg.hidden));
          }, 'field', { 'aria-expanded': 'false', 'data-hint': 'search' });
          setPage(el('div', { class: 'home' }, el('p', { class: 'engine' }, el('span', { class: 'ic', html: ICON.lens }), B.engine), field, sugg, note));
        } else if (next === 'results') {
          setPage(el('div', { class: 'results' }, ['official', 'pirate', 'forum'].map(k => btn(
            [el('span', { class: 'rt' }, B.results[k].title), el('span', { class: 'ru' }, B.results[k].url), el('span', { class: 'rx' }, B.results[k].text)],
            () => go(k), 'res', { 'data-hint': k === 'pirate' ? 'site' : null }))));
        } else if (next === 'official') {
          const O = B.official;
          setPage(el('div', { class: 'official' }, el('span', { class: 'logo', html: ICON.game }),
            el('div', {}, el('h4', {}, O.head), el('p', { class: 'price' }, O.price), btn(O.buy, null, 'buy', { disabled: true })),
            el('p', { class: 'wnote' }, O.note), backBtn()));
        } else if (next === 'forum') {
          setPage(el('div', { class: 'forum' }, el('h4', {}, R.title), el('p', { class: 'quote' }, R.text), el('p', { class: 'wnote' }, B.forum), backBtn()));
        } else {
          const P = B.pirate;
          setPage(el('div', { class: 'pirate' },
            el('div', { class: 'ads' }, ADS.slice(0, 3).map(ad)),
            el('div', { class: 'center' }, el('div', { class: 'phead' }, el('span', { class: 'logo', html: ICON.game }), el('div', {}, el('h4', {}, P.head), el('p', { class: 'sub' }, P.sub))),
              el('div', { class: 'dls' }, dlChoice(P.fakes[0], false, 0), dlChoice(P.fakes[1], false, 1), dlChoice([P.real, P.realNote], true), dlChoice(P.fakes[2], false, 2))),
            el('div', { class: 'ads' }, ADS.slice(3).map(ad))));
        }
      }
      render('home');
      w.node.querySelector('.x').focus();
    }

    // il pulsante vero: avviso del browser, poi il download (uno solo)
    function askDownload() {
      if (dl.on || dl.done) return;
      const W = t.web.warn;
      message({ title: W.title, icon: ICON.warn, body: ps([W.body]), buttons: [[W.discard, () => refuse(download)], [W.keep, download, true]] });
    }
    function download() {
      if (dl.on || dl.done) return;
      dl.on = true;
      const t0 = performance.now();
      (function step() {
        dl.p = Math.min(1, (performance.now() - t0) / TUNE.download);
        if (dl.p >= 1) {
          dl.on = false; dl.done = true;
          if (state.phase === 'search') { state.phase = 'install'; setGoal('install'); }
          open.downloads?.paint();
        } else later(100, step);
        open.browser?.paintDl();
      })();
    }

    // ---------- installazione ----------
    function openSetup() {
      if (open.setup) return front(open.setup.w);
      if (allowed) return install();
      const S = t.setup;
      const allow = () => { allowed = true; install(); };
      message({ title: S.uacTitle, icon: ICON.warn, body: [el('h4', {}, S.uac), el('dl', { class: 'uac' }, el('dt', {}, S.file), el('dd', { class: 'path' }, SETUP),
        el('dt', {}, S.publisher), el('dd', { class: 'vko' }, S.unknown))], buttons: [[S.no, () => refuse(allow)], [S.yes, allow, true]] });
    }
    function install() {
      const S = t.setup, bar = el('i'), head = el('h4', {}, S.installing), step = el('p', { role: 'status' }), foot = el('div', { class: 'row end' });
      const w = wm.open({ title: S.title, icon: ICON.game, cls: 'setup', layer: wins, top: true, onclose: () => { open.setup = null; },
        body: el('div', { class: 'wb' }, el('div', { class: 'mrow' }, el('span', { class: 'big', html: ICON.game }), el('div', { class: 'mtext' }, head, step)),
          el('div', { class: 'meter' }, bar), foot) });
      open.setup = { w };
      w.node.querySelector('.x').focus();
      const t0 = performance.now();
      (function next() {
        if (open.setup?.w !== w) return;                           // chiusa a metà: si ricomincia riaprendo il file
        const p = Math.min(1, (performance.now() - t0) / TUNE.install);
        bar.style.transform = `scaleX(${p})`;
        const s = S.steps[Math.min(S.steps.length - 1, Math.floor(p * S.steps.length))];
        if (step.textContent !== s) step.textContent = s;
        if (p < 1) return later(100, next);
        head.textContent = S.done;
        installed = true;
        drawIcons();
        set(foot, btn(S.play, playGame, 'xp main', { 'data-hint': 'install' }));
        foot.querySelector('button').focus();
      })();
    }
    function playGame() {
      if (open.setup) wm.close(open.setup.w);
      if (state.phase === 'search' || state.phase === 'install') { state.phase = 'slow'; setGoal('slow'); }
      openGame();
    }

    // Il gioco non parte mai: nel file non c'era.
    function openGame() {
      if (open.game) return front(open.game.w);
      const body = el('div', { class: 'wb game' }, el('span', { class: 'logo', html: ICON.game }), el('p', {}, t.gameLoading), el('div', { class: 'gbar' }, el('i')));
      const w = wm.open({ title: t.app.game, icon: ICON.game, cls: 'gamew', layer: wins, top: true, body, onclose: () => { open.game = null; } });
      open.game = { w };
      w.node.querySelector('.x').focus();
      later(TUNE.hang, () => {
        if (open.game?.w !== w) return;
        w.node.querySelector('.tt').textContent = fill(t.notResponding, { x: t.app.game });
        w.node.classList.add('hung');
        body.append(el('div', { class: 'row end' }, btn(t.closeApp, () => wm.close(w), 'xp main')));
        wm.fit(w);
        symptom('game');
      });
    }

    // ---------- statistiche: lo stesso tick per Statistiche e Gestione attività ----------
    const hist = Object.fromEntries(KEYS.map(k => [k, []]));
    const sample = () => {
      const tot = totals(loads(procs(), tick), tick);
      for (const k of KEYS) { hist[k].push(tot[k]); if (hist[k].length > TUNE.history) hist[k].shift(); }
    };
    for (let i = 0; i < TUNE.history; i++) { tick++; sample(); }   // all'apertura il grafico è già pieno
    (function beat() { later(1000, () => { tick++; sample(); open.stats?.paint(); open.task?.paint(); beat(); }); })();

    function openStats() {
      if (open.stats) { front(open.stats.w); open.stats.paint(); return; }
      const S = t.stats, checked = new Set();                   // valori normali già toccati
      const lead = el('p', { class: 'lead' }), why = el('p', { class: 'why', 'aria-live': 'polite', hidden: true });
      const tiles = KEYS.map(k => {
        const val = el('b', { class: 'sv' }), mark = el('span', { class: 'sm' });
        const graph = el('span', { class: 'graph', html: `<svg viewBox="0 0 ${TUNE.history - 1} 100" preserveAspectRatio="none" aria-hidden="true"><polyline/></svg>` });
        const b = el('button', { type: 'button', class: 'tile', 'data-hint': isAnomaly(k) ? 'stats' : null, onclick: () => pick(k) }, el('span', { class: 'sn' }, S[k]), val, graph, mark);
        return { k, b, val, mark, line: graph.querySelector('polyline') };
      });
      function pick(k) {
        if (state.phase !== 'stats') return;                    // nelle altre fasi si guarda soltanto
        if (isAnomaly(k)) { state.marked.add(k); setGoal('stats', { n: state.marked.size }); } else checked.add(k);
        why.hidden = false;
        set(why, el('b', {}, `${S[k]} · ${isAnomaly(k) ? S.flagged : S.normal}: `), S.why[k]);
        paint();
        if (!allMarked(state.marked) || state.found) return;
        state.found = true;
        later(1500, () => {
          const toHunt = () => { if (state.phase === 'stats') { state.phase = 'hunt'; setGoal('hunt'); open.stats?.paint(); open.task?.paint(); } };
          message({ title: t.found.title, icon: ICON.warn, cls: 'found', body: [el('div', { class: 'two' }, t.found.body.map(([h, x]) => el('div', { class: 'card' }, el('b', {}, h), el('p', {}, x)))),
            el('p', {}, el('b', {}, t.found.after))], buttons: [[t.ok, toHunt], [t.found.go, () => { toHunt(); openTask(); }, true]] });
        });
      }
      function paint() {
        const on = state.phase === 'stats' || state.phase === 'hunt';
        lead.textContent = infected(state.phase) ? S.lead : state.phase === 'search' || state.phase === 'install' ? S.calm : S.after;
        if (!on) why.hidden = true;
        for (const { k, b, val, mark, line } of tiles) {
          const max = k === 'up' || k === 'down' ? TUNE.upMax : 100, h = hist[k];
          val.textContent = fill(max === 100 ? S.pct : S.mbit, { n: h.at(-1) });
          line.setAttribute('points', h.map((v, i) => `${i},${100 - Math.min(100, v * 100 / max)}`).join(' '));
          const bad = on && state.marked.has(k), fine = on && checked.has(k);
          b.classList.toggle('bad', bad);
          b.classList.toggle('fine', fine);
          mark.textContent = bad ? S.flagged : fine ? S.normal : '';
        }
      }
      const w = wm.open({ title: t.app.stats, icon: ICON.stats, cls: 'stats', layer: wins, top: true, onclose: () => { open.stats = null; },
        body: el('div', { class: 'wb' }, lead, el('div', { class: 'tiles' }, tiles.map(x => x.b)), why) });
      open.stats = { w, paint };
      paint();
      w.node.querySelector('.x').focus();
    }

    // ---------- Gestione attività ----------
    function openTask() {
      if (open.task) return front(open.task.w);
      const T = t.task, NUM = ['cpu', 'gpu', 'up', 'mem'], UNIT = { cpu: T.pct, gpu: T.pct, up: T.mbit, mem: T.mb };
      let sel = null, sort = { key: 'name', dir: 1 };
      const rows = new Map(), tbody = el('tbody');
      const row = p => {
        const cells = Object.fromEntries(NUM.map(k => [k, el('td', { class: k })]));
        const tr = el('tr', { tabindex: '0', 'aria-selected': 'false', 'data-hint': p.kind === 'malware' ? 'hunt' : null, onclick: () => choose(r),
          onkeydown: e => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(r); }
            const next = { ArrowDown: tr.nextElementSibling, ArrowUp: tr.previousElementSibling }[e.key];
            if (next) { e.preventDefault(); next.focus(); next.click(); }
          } }, el('td', {}, p.name), NUM.map(k => cells[k]));
        const r = { p, name: p.name, tr, cells, cpu: 0, gpu: 0, up: 0, mem: 0 };
        return r;
      };
      const heads = ['name', ...NUM].map(key => {
        const mark = el('i', { 'aria-hidden': 'true' });
        return { key, mark, th: el('th', { class: key }, el('button', { type: 'button', onclick: () => { sort = { key, dir: sort.key === key ? -sort.dir : key === 'name' ? 1 : -1 }; order(); } }, T[key], mark)) };
      });
      const order = () => {
        const a = document.activeElement;
        set(tbody, sortRows([...rows.values()], sort.key, sort.dir).map(r => r.tr));
        if (tbody.contains(a)) a.focus();
        heads.forEach(({ key, th, mark }) => { const on = key === sort.key; th.setAttribute('aria-sort', on ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'); mark.textContent = on ? (sort.dir > 0 ? '▲' : '▼') : ''; });
      };
      const info = el('div', { class: 'info', 'aria-live': 'polite' }, el('p', {}, T.pick));
      const hint = el('p', { class: 'hint', hidden: true }, T.hint);
      const kill = btn(T.kill, () => sel && askKill(sel), 'xp main', { disabled: true, 'data-hint': 'hunt' });
      const wait = el('span', { class: 'waitk' }, T.wait), count = el('span'), total = el('span');

      function choose(r) {
        sel?.tr.setAttribute('aria-selected', 'false');
        sel = r;
        r.tr.setAttribute('aria-selected', 'true');
        kill.disabled = !canKill(state.phase);
        const x = t.proc[r.p.id];
        set(info, el('h4', {}, r.name), el('dl', {}, el('dt', {}, T.desc), el('dd', {}, x.desc),
          el('dt', {}, T.publisher), el('dd', { class: r.p.ok ? 'vok' : 'vko' }, r.p.ok ? fill(T.verified, { x: x.pub }) : T.unverified),
          el('dt', {}, T.path), el('dd', { class: 'path' }, r.p.path)));
      }
      // ogni secondo: entrano i processi nati, escono quelli chiusi, cambia il testo delle celle
      function paint() {
        const live = procs();
        let changed = false;
        for (const p of live) if (!rows.has(p.id)) { rows.set(p.id, row(p)); changed = true; }
        for (const [id, r] of rows) if (!live.includes(r.p)) {
          rows.delete(id); r.tr.remove(); changed = true;
          if (sel === r) { sel = null; set(info, el('p', {}, T.pick)); }
        }
        let sum = 0;
        for (const x of loads(live, tick)) {
          const r = rows.get(x.id);
          Object.assign(r, x);
          sum += x.cpu;
          for (const k of NUM) r.cells[k].textContent = fill(UNIT[k], { n: x[k] });
        }
        if (changed) order();
        count.textContent = fill(T.count, { n: rows.size });
        total.textContent = fill(T.total, { n: sum });
        kill.disabled = !sel || !canKill(state.phase);
        wait.hidden = canKill(state.phase);
        hint.hidden = !infected(state.phase) || !needsHint(state.errors);
      }
      const w = wm.open({ title: t.app.task, icon: ICON.task, cls: 'taskmgr', layer: wins, top: true, onclose: () => { open.task = null; },
        body: el('div', { class: 'wb' }, el('div', { class: 'tab' }, T.tab),
          el('div', { class: 'cols' }, el('div', { class: 'table' }, el('table', {}, el('thead', {}, el('tr', {}, heads.map(h => h.th))), tbody)),
            el('div', { class: 'side' }, info, hint)),
          el('div', { class: 'status' }, count, total, wait, kill)) });
      open.task = { w, paint };
      paint();
      heads[0].th.firstChild.focus();
    }

    function askKill({ p, name }) {
      const T = t.task;
      message({ title: t.app.task, icon: ICON.warn, body: [el('h4', {}, fill(T.confirm, { x: name })), el('p', {}, T.confirmBody)],
        buttons: [[T.no, null], [T.yes, () => killed(p), true]] });
    }
    function killed(p) {
      const T = t.task, why = t.proc[p.id].why, out = killOutcome(p);
      if (out !== 'solved') {
        state.errors++;
        if (out === 'wrong') { state.dead.add(p.id); if (p.id === 'browser' && open.browser) wm.close(open.browser.w); }
        open.task?.paint();
        const help = infected(state.phase) && needsHint(state.errors) && el('p', { class: 'hint' }, T.hint);
        message({ title: out === 'wrong' ? T.wrong : T.denied, icon: out === 'wrong' ? ICON.info : ICON.stop,
          body: [out === 'wrong' && infected(state.phase) && el('p', {}, el('b', {}, fill(T.wrongLead, { x: p.name }))), el('p', {}, why), help], buttons: [[t.ok, null, true]] });
        return;
      }
      state.phase = 'killed';
      open.task?.paint();
      open.shield?.idle();
      set(tips);
      setGoal('scan');
      later(500, () => message({ title: t.solved.title, icon: ICON.good,
        body: [el('p', {}, el('b', {}, fill(t.solved.lead, { x: p.name }))), el('p', {}, why), el('p', {}, t.solved.body)],
        buttons: [[t.ok, null], [t.solved.go, () => { if (open.task) wm.close(open.task.w); openShield(); }, true]] }));
    }

    // ---------- antivirus ----------
    function openShield() {
      if (open.shield) return front(open.shield.w);
      const S = t.shield, body = el('div', { class: 'wb' });
      let run = 0;                                                  // la scansione in corso; chiudere o ricominciare la ferma
      const db = () => (state.phase === 'search' || state.phase === 'install' ? S.old : S.fresh);
      const view = (mood, title, ...nodes) => {
        const had = body.contains(document.activeElement);
        set(body, el('div', { class: `banner ${mood}` }, el('span', { class: 'big', html: { ko: ICON.stop, ok: ICON.good, warn: ICON.warn }[mood] ?? ICON.shield }), el('h4', { role: 'status' }, title)), ...nodes);
        if (open.shield) wm.fit(open.shield.w);
        if (had || document.activeElement === document.body) (body.querySelector('button') ?? w.node.querySelector('.x')).focus();
      };
      const row = (...b) => el('div', { class: 'row end' }, b);
      const scanBtn = () => btn(S.scan, scan, 'xp main', { 'data-hint': 'scan' });
      const idle = () => { run++; if (state.phase === 'killed') setGoal('scan'); view('', db(), el('p', {}, S.idleBody), row(scanBtn())); };

      function scan() {
        const me = ++run, t0 = performance.now(), none = ['stale', 'clean'].includes(scanOutcome(state.phase));
        const fillBar = el('i'), file = el('p', { class: 'path' }), found = el('p');
        view('', S.scanning, el('div', { class: 'meter' }, fillBar), file, found);
        (function step() {
          if (me !== run) return;
          const p = Math.min(1, (performance.now() - t0) / TUNE.scan), n = none ? 0 : foundAt(p);
          fillBar.style.transform = `scaleX(${p})`;
          file.textContent = FILES[Math.min(FILES.length - 1, Math.floor(p * FILES.length))];
          found.textContent = fill(S.found, { n });
          found.className = n ? 'vko' : '';
          if (p < 1) later(90, step); else result();
        })();
      }
      const threats = () => el('ul', { class: 'threats' }, THREATS.map(x => el('li', {}, el('span', { class: 'ic', html: ICON.warn }),
        el('div', {}, el('b', {}, t.threat[x.id][0]), el('span', {}, t.threat[x.id][1]), el('span', { class: 'path' }, x.where)))));

      function result() {
        const out = scanOutcome(state.phase);
        if (out === 'stale') view('warn', S.stale, el('p', { class: 'hint' }, S.staleBody), el('p', {}, db()), row(scanBtn()));
        else if (out === 'locked') view('ko', S.locked, el('p', {}, S.lockedBody), state.phase === 'hunt' && row(btn(t.found.go, () => { wm.close(w); openTask(); }, 'xp main')));
        else if (out === 'clean') view('ok', S.clean);
        else {
          setGoal('remove');
          view('ko', fill(S.result, { n: THREATS.length }), threats(), row(
            btn(S.ignore, () => message({ title: S.ignoreTitle, icon: ICON.warn, body: ps([S.ignoreBody]), buttons: [[t.ok, null, true]] }), 'xp'),
            btn(S.remove, remove, 'xp main', { 'data-hint': 'remove' })));
        }
      }
      function remove() {
        const me = ++run, list = threats();
        view('', S.removing, list);
        [...list.children].forEach((li, i) => later(TUNE.remove * (i + 1), () => {
          if (me !== run) return;
          li.classList.add('gone');
          li.querySelector('.ic').innerHTML = ICON.good;
          li.querySelector('.path').before(el('b', { class: 'vok' }, `✓ ${S.removed}`));
          if (i === list.children.length - 1) { state.phase = 'clean'; setGoal('done'); drawIcons(); later(900, ending); }
        }));
      }
      // chiusa a metà scansione o rimozione, si ricomincia dalla scansione
      const w = wm.open({ title: t.app.shield, icon: ICON.shield, cls: 'shield', layer: wins, top: true, body,
        onclose: () => { run++; open.shield = null; if (state.phase === 'killed') setGoal('scan'); } });
      open.shield = { w, idle };
      idle();
      body.querySelector('button').focus();
    }

    function ending() {
      const E = t.end;
      Object.values(open).forEach(x => x && wm.close(x.w));
      message({ title: E.title, icon: ICON.good, cls: 'end', x: false, body: [el('p', {}, el('b', {}, E.lead)), el('div', { class: 'two' },
        el('div', {}, el('h4', {}, E.nowTitle), el('ol', {}, E.now.map(x => el('li', {}, x)))),
        el('div', {}, el('h4', {}, E.signsTitle), el('ul', { class: 'checks' }, E.signs.map(x => el('li', {}, x)))))],
        buttons: [[E.close, () => finish(true), true]] });
    }

    hint.hidden = false;
    setGoal('search');
  }

  intro();
}
