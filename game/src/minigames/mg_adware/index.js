// Finestra dell'attività mg_adware. Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// Un vecchio desktop simulato: pubblicità a raffica, Gestione attività, antivirus. Le regole stanno in logic.js.
import texts from './texts.js';
import { TUNE, ADS, PROCESSES, THREATS, FILES, DOCS } from './data.js';
import { infected, respawn, floods, killOutcome, needsHint, load, sortRows, scanOutcome, foundAt, slots, clampPos } from './logic.js';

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

// Cornice con titolo, obiettivo ed Esci; show() cambia schermata e porta il focus sul primo elemento [tabindex="-1"].
function shell({ root, t, finish, signal }) {
  const body = el('main', { class: 'body' });
  const goal = el('p', { class: 'goal', role: 'status', hidden: true });
  const app = el('div', { class: 'app' },
    el('div', { class: 'titlebar', html: ICON.ad }, el('h2', {}, t.title), goal, btn(t.exit, () => finish(false), 'exit')), body);
  root.append(app);
  // il focus non esce dalla finestra: i tasti non devono arrivare al motore
  document.addEventListener('focusin', e => { if (!root.contains(e.target)) root.focus(); }, { signal });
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
  const setGoal = key => { goal.hidden = !key; if (key) set(goal, el('b', {}, `${t.goalLabel}: `), t.goal[key]); };
  return { show, setGoal };
}

// ---------- disegni (nessun testo da tradurre) ----------
const ICON = {
  ad: svg('<rect x="2" y="4" width="20" height="16" rx="2" fill="#fde047" stroke="#07090b" stroke-width="1.5"/><path d="M2 8.5h20" stroke="#07090b" stroke-width="1.5"/><path d="M12 10.5v4.5M12 17v1.4" stroke="#b91c1c" stroke-width="2.6"/>'),
  task: svg('<rect x="1.5" y="3" width="21" height="15" rx="1.5" fill="#d6dbe6" stroke="#334155"/><rect x="4" y="5.5" width="16" height="10" fill="#052e16"/><path d="M4.5 13l3-3 2.5 2 3-5 3 6 3.5-3" fill="none" stroke="#4ade80" stroke-width="1.5"/><path d="M8 21h8" stroke="#334155" stroke-width="2.4"/>'),
  shield: svg('<path d="M12 1.5 21 5v6.5c0 5.5-4 9-9 11-5-2-9-5.5-9-11V5z" fill="#15803d" stroke="#052e16"/><path d="M12 1.5V22.5c-5-2-9-5.5-9-11V5z" fill="#22c55e"/><path d="m7.5 12 3.2 3.2L17 8.8" fill="none" stroke="#fff" stroke-width="2.4"/>'),
  docs: svg('<path d="M2 6.5 4 4.5h6l2 2.5h10v12.5H2z" fill="#f5c542" stroke="#8a6412"/><path d="M2 9.5h20" stroke="#fff3c4"/>'),
  bin: svg('<path d="M5 7h14l-1.5 14h-11z" fill="#cfe6f5" stroke="#33566e"/><path d="M4 4.5h16V7H4zM9.5 3h5v1.5h-5z" fill="#9cc6e0" stroke="#33566e"/><path d="M9 10l.5 8M12 10v8M15 10l-.5 8" stroke="#33566e"/>'),
  logo: svg('<circle cx="12" cy="12" r="10.5" fill="#fff"/><circle cx="15.5" cy="8.5" r="3" fill="#f59e0b"/><path d="M2.5 16 9 8.5l4.5 5 2.5-2.5 5.5 5A10.5 10.5 0 0 1 2.5 16z" fill="#15803d"/>'),
  info: svg('<circle cx="12" cy="12" r="10.5" fill="#1d4ed8"/><path d="M12 10.5V18M12 6v2.2" stroke="#fff" stroke-width="2.8"/>'),
  warn: svg('<path d="M12 2 23 21.5H1z" fill="#facc15" stroke="#713f12"/><path d="M12 9v6M12 17v2" stroke="#1f1300" stroke-width="2.6"/>'),
  stop: svg('<circle cx="12" cy="12" r="10.5" fill="#c81e1e"/><path d="m7.5 7.5 9 9m0-9-9 9" stroke="#fff" stroke-width="2.8"/>'),
  good: svg('<circle cx="12" cy="12" r="10.5" fill="#15803d"/><path d="m6.5 12.5 3.8 3.8L17.5 8.5" fill="none" stroke="#fff" stroke-width="2.8"/>'),
  x: svg('<path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="3.2"/>'),
  exe: svg('<rect x="2" y="4" width="20" height="16" rx="1.5" fill="#fff" stroke="#334155"/><path d="M2 5.5h20v3H2z" fill="#1d4ed8"/><path d="M6 12h7M6 15.5h10" stroke="#64748b" stroke-width="1.6"/>'),
  file: svg('<path d="M5 2h9l5 5v15H5z" fill="#fff" stroke="#475569"/><path d="M14 2v5h5M8 12h8M8 15.5h8" fill="none" stroke="#475569"/>'),
};
const CARD_ICONS = [[ICON.exe, ICON.warn, ICON.ad], [ICON.task, ICON.file, ICON.logo]];

// mv = parte che si muove, solo nella finestra in primo piano (style.css)
const ART = {
  scare: '<path d="M10 50c2-9 10-11 22-11s20 2 22 11z" fill="#8b1a1a"/><ellipse cx="32" cy="23" rx="16" ry="20" fill="#f6c9a0" stroke="#5b3216" stroke-width="1.5"/><path d="M15 20C13 3 24 0 33 1s18 4 16 19c-2-8-6-10-10-11-8 2-18 1-24 11z" fill="#d9a441"/><path d="M21 15q4-4 8-1M35 14q4-3 8 1" fill="none" stroke="#5b3216" stroke-width="1.6"/><circle cx="25.5" cy="20" r="4" fill="#fff" stroke="#5b3216"/><circle cx="38.5" cy="20" r="4" fill="#fff" stroke="#5b3216"/><circle cx="25.5" cy="20" r="1.7"/><circle cx="38.5" cy="20" r="1.7"/><ellipse class="mv" cx="32" cy="34" rx="5" ry="7" fill="#5c0d0d" stroke="#5b3216"/><path d="M12 44c-1-9 1-16 5-18 3 4 3 11 1 20zM52 44c1-9-1-16-5-18-3 4-3 11-1 20z" fill="#f6c9a0" stroke="#5b3216" stroke-width="1.5"/>',
  dvd: '<g class="mv"><circle cx="32" cy="25" r="23" fill="#dbe4ee" stroke="#475569"/><path d="M32 25 14 11a23 23 0 0 1 12-8z" fill="#f9a8d4"/><path d="M32 25 26 3a23 23 0 0 1 12 0z" fill="#fde68a"/><path d="M32 25 50 39a23 23 0 0 1-12 8z" fill="#86efac"/><path d="M32 25 38 47a23 23 0 0 1-12 0z" fill="#93c5fd"/><circle cx="32" cy="25" r="7" fill="#f8fafc" stroke="#475569"/><circle cx="32" cy="25" r="3" fill="#1565c0"/></g>',
  plan: '<path d="M2 50c0-13 4-17 9-17s9 4 9 17z" fill="#fde047"/><circle cx="11" cy="24" r="7" fill="#f0b98d" stroke="#4a2c17"/><path d="M4 23c0-11 14-11 14 0-3-4-11-4-14 0z" fill="#6b3f1d"/><path d="M8 27q3 3 6 0" fill="none" stroke="#4a2c17" stroke-width="1.3"/><circle cx="11" cy="42" r="3.6" fill="#f0b98d" stroke="#4a2c17"/><circle cx="11" cy="41" r="1.2" fill="#4a2c17" opacity=".35"/><path d="M17 50c0-13 4-17 9-17s9 4 9 17z" fill="#d1d5db"/><circle cx="26" cy="24" r="7" fill="#f7cfa8" stroke="#4a2c17"/><path d="M19 23c0-11 14-11 14 0-3-4-11-4-14 0z" fill="#2b1a10"/><path d="M23 27q3 3 6 0" fill="none" stroke="#4a2c17" stroke-width="1.3"/><circle cx="26" cy="42" r="3.6" fill="#f7cfa8" stroke="#4a2c17"/><circle cx="26" cy="41" r="1.2" fill="#4a2c17" opacity=".35"/><path d="M32 50c0-13 4-17 9-17s9 4 9 17z" fill="#f59e0b"/><circle cx="41" cy="24" r="7" fill="#eeb48a" stroke="#4a2c17"/><path d="M34 23c0-11 14-11 14 0-3-4-11-4-14 0z" fill="#9a3412"/><path d="M38 27q3 3 6 0" fill="none" stroke="#4a2c17" stroke-width="1.3"/><circle cx="41" cy="42" r="3.6" fill="#eeb48a" stroke="#4a2c17"/><circle cx="41" cy="41" r="1.2" fill="#4a2c17" opacity=".35"/><path d="M45 50c0-13 4-17 9-17s9 4 9 17z" fill="#3b82f6"/><circle cx="54" cy="24" r="7" fill="#c98a5e" stroke="#4a2c17"/><path d="M47 23c0-11 14-11 14 0-3-4-11-4-14 0z" fill="#1c1917"/><path d="M51 27q3 3 6 0" fill="none" stroke="#4a2c17" stroke-width="1.3"/><circle cx="54" cy="42" r="3.6" fill="#c98a5e" stroke="#4a2c17"/><circle cx="54" cy="41" r="1.2" fill="#4a2c17" opacity=".35"/>',
  stop: '<g class="mv"><path d="M22 1h20l14 14v20L42 49H22L8 35V15z" fill="#fff" stroke="#7f1d1d"/><path d="M23 3.5h18l12.5 12.5v18L41 46.5H23L10.5 34V16z" fill="#d11a1a"/><path d="M25 37V20.5a2 2 0 0 1 4 0V15a2 2 0 0 1 4 0v-1.5a2 2 0 0 1 4 0V17a2 2 0 0 1 4 0v12c0 7-3 10-8 10-4 0-6-1-8-5l-4-6c-1-2 2-4 4-1z" fill="#fff"/></g>',
  tin: '<path d="M4 18v20c0 6 12 11 28 11s28-5 28-11V18z" fill="#cbd5e1"/><path d="M4 18v20c0 4 5 7 12 9V20zM44 47c9-2 16-5 16-9V18L44 22z" fill="#7c8797"/><path d="M20 24v24h6V24z" fill="#fff" opacity=".8"/><ellipse cx="32" cy="17" rx="28" ry="12" fill="#e2e8f0" stroke="#475569"/><ellipse cx="32" cy="16" rx="25" ry="10" fill="#d11a1a" stroke="#7f1d1d"/><g class="mv"><path d="M23 17c-3-5 3-9 7-7 3-3 10-1 10 3 4 1 3 7-2 7H27c-2 0-4-1-4-3z" fill="#fff"/><path d="M31 10v9M27 14h4M31 15h5" stroke="#d11a1a" stroke-width="1.3"/></g>',
  news: '<path class="mv" d="M57.0 25.0L48.3 29.8L53.0 38.5L43.1 37.8L42.4 47.7L34.4 41.8L28.4 49.7L24.9 40.5L15.6 43.9L17.7 34.2L8.0 32.0L15.0 25.0L8.0 18.0L17.7 15.8L15.6 6.1L24.9 9.5L28.4 0.3L34.4 8.2L42.4 2.3L43.1 12.2L53.0 11.5L48.3 20.2z" fill="#a3157a" stroke="#f5d0fe" stroke-width="2"/><path d="M19 16h26v19H19z" fill="#fff" stroke="#3b0764"/><path d="M22 20h12M22 24h20M22 28h20M22 32h14" stroke="#3b0764" stroke-width="2"/><path d="m36 13-5 8 5 4-6 12" fill="none" stroke="#a3157a" stroke-width="3"/>',
  sign: '<path d="M6 4h44v42H6z" fill="#fff" stroke="#0f172a"/><path d="M12 12h30M12 18h30M12 24h20" stroke="#94a3b8" stroke-width="2"/><path d="M12 37c5-8 8 5 12-1s5 3 9-1" fill="none" stroke="#1d4ed8" stroke-width="2"/><path d="M0 0h64v8H0z" fill="#facc15"/><path d="M4 0h8L6 8H0V5zM20 0h8l-6 8h-8zM36 0h8l-6 8h-8zM52 0h8l-6 8h-8z" fill="#111"/><path class="mv" d="M42 46c-3-5-7-8-5-10s5 1 6 2l-4-13c-1-3 3-4 4-1l4 9c5-2 12 0 13 4l2 9z" fill="#fff" stroke="#111" stroke-width="1.5"/>',
  slot: '<rect x="4" y="8" width="56" height="34" rx="4" fill="#facc15" stroke="#422006" stroke-width="2"/><g class="mv"><path d="M9 14h13v22H9zM25.5 14h13v22h-13zM42 14h13v22H42z" fill="#fff" stroke="#422006"/><path d="M11 19h8l-5 13M27.5 19h8l-5 13M44 19h8l-5 13" fill="none" stroke="#b91c1c" stroke-width="3.5"/></g>',
  smileys: '<g class="mv"><circle cx="18" cy="28" r="14" fill="#fde047" stroke="#713f12" stroke-width="2"/><path d="M11 31c3 6 11 6 14 0M13 23v4M23 23v4" fill="none" stroke="#713f12" stroke-width="2.5"/></g><circle cx="47" cy="24" r="14" fill="#f9a8d4" stroke="#831843" stroke-width="2"/><path d="M41 29h12M42 19v4M52 19v4" stroke="#831843" stroke-width="2.5"/>',
  reality: '<path d="M0 34h64M0 41h64M0 48h64M32 30v20M20 30 4 50M44 30l16 20" stroke="#f5d0fe" stroke-width="1.2"/><g class="mv"><rect x="12" y="8" width="40" height="20" rx="7" fill="#1e1b4b" stroke="#fff" stroke-width="2"/><path d="M17 13h12v9H17zM35 13h12v9H35z" fill="#67e8f9"/></g>',
  speed: '<path d="M6 4v42h54" fill="none" stroke="#475569" stroke-width="2"/><path d="M11 44V36h8v8zM24 44V30h8v14zM37 44V22h8v22z" fill="#93c5fd" stroke="#1d4ed8"/><path class="mv" d="m10 32 14-8 8 3 18-18-5-2 13-5-2 14-3-4-20 21-9-4-12 7z" fill="#a61212"/>',
  sale: '<g class="mv"><path d="M57.0 25.0L49.5 29.0L54.5 35.8L46.1 36.2L47.6 44.5L39.8 41.2L37.6 49.4L32.0 43.0L26.4 49.4L24.2 41.2L16.4 44.5L17.9 36.2L9.5 35.8L14.5 29.0L7.0 25.0L14.5 21.0L9.5 14.2L17.9 13.8L16.4 5.5L24.2 8.8L26.4 0.6L32.0 7.0L37.6 0.6L39.8 8.8L47.6 5.5L46.1 13.8L54.5 14.2L49.5 21.0z" fill="#facc15" stroke="#7f1d1d" stroke-width="2"/><path d="m22 35 20-20M24 18h1M39 32h1" stroke="#7f1d1d" stroke-width="5" stroke-linecap="round"/></g>',
};
const BURST = svg('<path d="M63.0 32.0L55.2 38.2L58.8 47.5L49.0 49.0L47.5 58.8L38.2 55.2L32.0 63.0L25.8 55.2L16.5 58.8L15.0 49.0L5.2 47.5L8.8 38.2L1.0 32.0L8.8 25.8L5.2 16.5L15.0 15.0L16.5 5.2L25.8 8.8L32.0 1.0L38.2 8.8L47.5 5.2L49.0 15.0L58.8 16.5L55.2 25.8z" fill="#e11d1d" stroke="#fff" stroke-width="2"/><path d="M22 41h6V29h-6zM30 41V30l5-9c4-1 4 3 3 7h7c3 0 3 3 2 5l-3 8z" fill="#fff" stroke="#7f1d1d"/>', '0 0 64 64');
const GLOBE = svg('<circle cx="12" cy="12" r="9.5" fill="#2f74d0" stroke="#123a80"/><path d="M6 7c4-3 6 1 4 4s1 5-3 5-5-6-1-9zM14 5c4 0 6 4 6 7-3 1-6-1-6-3s-2-3 0-4z" fill="#5fb336"/>');
const LIKED = ['winner', 'plan'];       // annunci con il bollo "Ti piace!"
const WALL = `<svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>
  <linearGradient id="mga-sky" x2="0" y2="1"><stop stop-color="#2f74d0"/><stop offset="1" stop-color="#b9dcf7"/></linearGradient>
  <linearGradient id="mga-hill" x2="0" y2="1"><stop stop-color="#8cc63f"/><stop offset="1" stop-color="#3f8a1f"/></linearGradient>
  <linearGradient id="mga-far" x2="0" y2="1"><stop stop-color="#79b65a"/><stop offset="1" stop-color="#4f9436"/></linearGradient></defs>
  <path fill="url(#mga-sky)" d="M0 0h1200v600H0z"/>
  <g fill="#fff"><g opacity=".85"><ellipse cx="300" cy="130" rx="120" ry="26"/><ellipse cx="350" cy="108" rx="70" ry="28"/><ellipse cx="255" cy="115" rx="50" ry="20"/></g>
  <g opacity=".75"><ellipse cx="860" cy="200" rx="150" ry="24"/><ellipse cx="820" cy="178" rx="70" ry="28"/><ellipse cx="920" cy="184" rx="56" ry="20"/></g><ellipse cx="1080" cy="80" rx="90" ry="14" opacity=".6"/></g>
  <path fill="url(#mga-far)" d="M0 400c200-60 420-20 640 10s380-30 560-50v240H0z"/><path fill="url(#mga-hill)" d="M0 470c240-110 520-120 800-40 160 45 290 50 400 30v140H0z"/></svg>`;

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
function start({ root, t, done, nick, wallpaper, finish, signal }) {
  // Sfondo del desktop: la collina disegnata, sostituita dalla foto quando è caricata (la passa il gioco, vedi manuale §5).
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
      p.body && el('div', { class: 'what' }, el('div', { class: 'mini', 'aria-hidden': 'true' }, ['sale', 'slot', 'plan'].map(id => el('div', { class: `ad ${id}`, html: svg(ART[id], '0 0 64 50') }))),
        el('div', {}, p.body.map(x => el('p', {}, x)))),
      p.lead && el('p', {}, p.lead),
      p.cards && el('ul', { class: 'cards' }, p.cards.map(([h, x], k) => el('li', {}, el('span', { html: CARD_ICONS[i - 1][k] }), el('b', {}, h), el('span', {}, x)))),
      p.mission && el('p', { class: 'note' }, fill(p.mission, { nick })),
      el('div', { class: 'row end' },
        done && !last && btn(t.skip, boot),
        i > 0 && btn(t.back, () => tutorial(i - 1)),
        btn(last ? t.begin : t.next, last ? boot : () => tutorial(i + 1), 'main'))));
  }

  function boot() {
    setGoal('boot');
    show(el('div', { class: 'boot', tabindex: '-1' }, el('span', { html: ICON.logo }), el('p', { class: 'osname' }, t.os),
      el('div', { class: 'load', role: 'img', 'aria-label': t.loading }, el('i'))), true);
    later(TUNE.boot, desktop);
  }

  function desktop() {
    const state = { phase: 'popups', closed: 0, errors: 0, dead: new Set() };
    const phone = innerHeight < 500 || innerWidth < 900;
    const cap = phone ? TUNE.capPhone : TUNE.capDesktop;
    const ads = new Set(), spots = slots(cap, phone ? 5 : 6);
    const mid = s => Math.hypot(s.x - 0.5, s.y - 0.4);           // la prima pubblicità arriva verso il centro
    spots.unshift(...spots.splice(spots.indexOf(spots.reduce((a, b) => (mid(b) < mid(a) ? b : a))), 1));
    let adCount = 0, filling = false, task = null, shield = null, tipTimer = 0;
    const tipsSeen = new Set();

    // ---------- desktop, barra, menu ----------
    const tools = { task: () => openTask(), shield: () => openShield(), docs: () => folder('docs'), bin: () => folder('bin') };
    const launch = (id, label, cls) => el('button', { type: 'button', class: cls, 'data-app': id, onclick: () => { menu.hidden = true; startBtn.setAttribute('aria-expanded', 'false'); tools[id](); } },
      el('span', { class: 'ic', html: ICON[id] }), el('span', {}, label));
    const menu = el('div', { class: 'menu', hidden: true }, el('p', {}, nick), Object.keys(tools).map(id => launch(id, t.app[id])));
    const startBtn = el('button', { type: 'button', class: 'start', 'aria-expanded': 'false', onclick: () => { menu.hidden = !menu.hidden; startBtn.setAttribute('aria-expanded', String(!menu.hidden)); } },
      el('span', { class: 'ic', html: ICON.logo }), t.start);
    const counter = el('span', { class: 'count', hidden: true });
    const now = new Date();
    const bar = el('nav', { class: 'bar', 'aria-label': t.taskbar }, startBtn, menu, launch('task', t.app.task, 'tool'), launch('shield', t.app.shield, 'tool'),
      counter, el('time', {}, `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`));
    const icons = el('div', { class: 'icons' }, Object.keys(tools).map(id => launch(id, t.app[id])));
    const wins = el('div', { class: 'wins' }), modals = el('div', { class: 'modals' }), tips = el('div', { class: 'tips', role: 'status' });
    const desk = el('div', { class: 'desk', tabindex: '-1', 'aria-label': t.desktop }, wall, icons, wins, tips, modals);
    // la barra viene prima delle finestre nel giro del Tab; a schermo sta in basso (style.css)
    show(el('div', { class: 'pc' }, bar, desk), true);
    desk.addEventListener('pointerdown', () => { menu.hidden = true; startBtn.setAttribute('aria-expanded', 'false'); });
    const wm = windows({ t, desk, signal });
    const look = id => bar.querySelectorAll('.tool').forEach(b => b.classList.toggle('look', b.dataset.app === id));

    // Fumetto della barra: spiega una cosa, una volta sola.
    function tip(key) {
      if (tipsSeen.has(key)) return;
      tipsSeen.add(key);
      clearTimeout(tipTimer);
      const hide = () => { const had = tips.contains(document.activeElement); set(tips); if (had) wm.focusTop(); };
      set(tips, el('div', { class: 'balloon' }, el('span', { class: 'ic', html: ICON.info }), el('p', {}, t.tips[key]),
        el('button', { type: 'button', class: 'bx', 'aria-label': fill(t.closeWin, { x: t.tips[key] }), html: ICON.x, onclick: hide })));
      tipTimer = later(TUNE.balloon, hide);
    }

    // Finestra di messaggio: blocca il resto del desktop finché non si sceglie un pulsante. buttons: [testo, azione, principale]
    function message({ title, icon, body, buttons, cls = '', x = true }) {
      const openedAt = performance.now();
      const layers = [bar, icons, wins, tips];
      const finishWith = fn => () => { if (performance.now() - openedAt < 400) return; wm.close(w); fn?.(); };   // clic a raffica: ignorati
      const cancel = finishWith(buttons[0][1]);
      const w = wm.open({ title, icon: icon, cls: `msg ${cls}`, layer: modals, top: true, onx: cancel,
        body: el('div', { class: 'wb' }, el('div', { class: 'mrow' }, el('span', { class: 'big', html: icon }), el('div', { class: 'mtext' }, body)),
          el('div', { class: 'row end' }, buttons.map(([text, fn, main]) => btn(text, finishWith(fn), main ? 'xp main' : 'xp')))),
        onclose: () => { layers.forEach(l => { l.inert = false; }); modals.classList.remove('busy'); } });
      if (!x) w.node.querySelector('.x').remove();
      modals.classList.add('busy');
      w.node.querySelector('.main').focus({ preventScroll: true });   // su smartphone si legge dall'inizio
      layers.forEach(l => { l.inert = true; });
    }
    const ps = list => list.map(x => el('p', {}, x));

    function folder(id) {
      const files = id === 'docs' ? DOCS : [];
      wm.open({ title: t.app[id], icon: ICON[id], cls: 'folder', layer: wins, top: true,
        body: el('div', { class: 'wb' }, files.length ? [el('ul', {}, files.map(f => el('li', {}, el('span', { class: 'ic', html: f.endsWith('.exe') ? ICON.exe : ICON.file }), f))), el('p', { class: 'hint' }, t.docsNote)] : el('p', {}, t.empty)) })
        .node.querySelector('.x').focus();
    }

    // ---------- pubblicità ----------
    const share = () => ads.size / cap;
    const showCount = () => { counter.hidden = !ads.size; counter.textContent = fill(t.adsOpen, { n: ads.size }); };

    function spawn() {
      if (!infected(state.phase) || ads.size >= cap) return;
      const ad = ADS[adCount++ % ADS.length], x = t.ads[ad.id];
      const spot = spots.find(s => !s.used) ?? spots[0];
      spot.used = true;
      const w = wm.open({ title: x.title, icon: ICON.ad, cls: 'pop', layer: wins, width: `${ad.w}em`,
        at: (s, d) => [spot.x * d.w - s.w / 2, spot.y * d.h - s.h / 2],
        onx: () => act('close', w), onclose: () => { spot.used = false; ads.delete(w); showCount(); },
        body: ad.dialog ? fakeDialog(x) : [
          el('div', { class: `ad ${ad.id} ${ad.side ? 'l-side' : ''}` },
            ad.fake && el('button', { type: 'button', class: 'fake', onclick: () => act('fake') }, `✕ ${t.fakeX}`),
            el('b', { class: 'ah' }, rich(x.head)), ART[ad.id] && el('span', { class: 'art', html: svg(ART[ad.id], '0 0 64 50') }), el('span', { class: 'ab' }, rich(fill(x.body, { nick }))),
            el('button', { type: 'button', class: 'cta', onclick: () => act('click') }, x.cta),
            LIKED.includes(ad.id) && el('span', { class: 'liked', 'aria-hidden': 'true' }, el('span', { html: BURST }), el('b', {}, t.liked))),
          el('div', { class: 'ie', 'aria-hidden': 'true' }, el('span', { class: 'ic', html: GLOBE }), t.browser[0], el('span', {}, t.browser[1]))] });
      ads.add(w);
      showCount();
      if (tipsSeen.size === 0) { setGoal('close'); tip('first'); }
    }

    // Annuncio che si finge un messaggio del sistema: i due pulsanti fanno la stessa cosa.
    const fakeDialog = x => el('div', { class: 'wb error' }, el('div', { class: 'mrow' }, el('span', { class: 'big', html: ICON.stop }), el('div', { class: 'mtext' }, el('b', {}, x.head), el('p', {}, x.body))),
      el('div', { class: 'row center' }, [x.cta, x.alt].map(label => btn(label, () => act('click', null, 'dialog'), 'xp'))));

    // Il giocatore ha chiuso una pubblicità (w) o ci ha cliccato sopra: ne arrivano altre.
    function act(action, w, why = action) {
      if (w) { state.closed++; wm.close(w); }
      if (action !== 'close') tip(why);
      else if (state.closed === 2) tip('again');
      const n = respawn({ phase: state.phase, action, open: ads.size, closed: state.closed, cap });
      if (state.phase === 'flood') { if (!filling) later(TUNE.respawn, fillUp); return; }
      for (let i = 0; i < n; i++) later(TUNE.respawn * (i + 1), () => { spawn(); checkFlood(); });
    }
    function idle() {
      if (state.phase !== 'popups') return;
      spawn(); checkFlood();
      later(TUNE.idleAd, idle);
    }
    function fillUp() {
      filling = infected(state.phase) && ads.size < cap;
      if (filling) { spawn(); later(TUNE.floodEvery, fillUp); }
    }
    function checkFlood() {
      if (!floods({ ...state, open: ads.size, cap })) return;
      state.phase = 'flood';
      fillUp();
      later(TUNE.floodEvery * cap + 500, () => {
        if (state.phase !== 'flood' || task) return;                // chi ha già aperto Gestione attività sa cosa fare
        set(tips);
        message({ title: t.flood.title, icon: ICON.warn, body: ps(t.flood.body), buttons: [[t.ok, () => { if (!task) { setGoal('flood'); look('task'); } }, true]] });
      });
    }

    // ---------- Gestione attività ----------
    function openTask() {
      if (task) { wm.raise(task.w); task.w.node.querySelector('.x').focus(); return; }
      if (infected(state.phase)) { setGoal('find'); look(null); }
      const T = t.task;
      let sel = null, sort = { key: 'name', dir: 1 }, tick = 0;
      const rows = PROCESSES.filter(p => !state.dead.has(p.id)).map(p => {
        const cpu = el('td'), mem = el('td');
        const tr = el('tr', { tabindex: '0', 'aria-selected': 'false', onclick: () => choose(r),
          onkeydown: e => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(r); }
            const next = { ArrowDown: tr.nextElementSibling, ArrowUp: tr.previousElementSibling }[e.key];
            if (next) { e.preventDefault(); next.focus(); next.click(); }
          } }, el('td', {}, p.name), cpu, mem);
        const r = { p, name: p.name, tr, cells: { cpu, mem }, cpu: 0, mem: 0 };
        return r;
      });
      const tbody = el('tbody');
      const order = () => {
        const a = document.activeElement;
        set(tbody, sortRows(rows, sort.key, sort.dir).map(r => r.tr));
        if (tbody.contains(a)) a.focus();
        heads.forEach(({ key, th, mark }) => { const on = key === sort.key; th.setAttribute('aria-sort', on ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'); mark.textContent = on ? (sort.dir > 0 ? '▲' : '▼') : ''; });
      };
      const heads = ['name', 'cpu', 'mem'].map(key => {
        const mark = el('i', { 'aria-hidden': 'true' });
        return { key, mark, th: el('th', {}, el('button', { type: 'button', onclick: () => { sort = { key, dir: sort.key === key ? -sort.dir : key === 'name' ? 1 : -1 }; order(); } }, T[key], mark)) };
      });
      const info = el('div', { class: 'info', 'aria-live': 'polite' }, el('p', {}, T.pick));
      const hint = el('p', { class: 'hint', hidden: !needsHint(state.errors) }, T.hint);
      const kill = btn(T.kill, () => askKill(sel), 'xp main', { disabled: true });
      const count = el('span'), total = el('span');

      function choose(r) {
        sel?.tr.setAttribute('aria-selected', 'false');
        sel = r;
        r.tr.setAttribute('aria-selected', 'true');
        kill.disabled = false;
        const x = t.proc[r.p.id];
        set(info, el('h4', {}, r.name), el('dl', {}, el('dt', {}, T.desc), el('dd', {}, x.desc),
          el('dt', {}, T.publisher), el('dd', { class: r.p.ok ? 'vok' : 'vko' }, r.p.ok ? fill(T.verified, { x: x.pub }) : T.unverified),
          el('dt', {}, T.path), el('dd', { class: 'path' }, r.p.path)));
      }
      // ogni secondo cambia solo il testo delle celle
      function refresh() {
        tick++;
        let sum = 0;
        for (const r of rows) {
          Object.assign(r, load(r.p, tick, infected(state.phase) ? share() : 0));
          sum += r.cpu;
          r.cells.cpu.textContent = `${r.cpu}%`;
          r.cells.mem.textContent = fill(T.mb, { n: r.mem });
        }
        count.textContent = fill(T.count, { n: rows.length });
        total.textContent = fill(T.total, { n: sum });
      }
      const drop = p => {                                           // processo terminato: via la riga
        const i = rows.findIndex(r => r.p === p);
        rows[i].tr.remove(); rows.splice(i, 1);
        sel = null; kill.disabled = true;
        set(info, el('p', {}, T.pick));
        hint.hidden = !infected(state.phase) || !needsHint(state.errors);
        count.textContent = fill(T.count, { n: rows.length });
      };
      order();
      refresh();
      const w = wm.open({ title: t.app.task, icon: ICON.task, cls: 'taskmgr', layer: wins, top: true, onclose: () => { task = null; if (infected(state.phase)) { setGoal('flood'); look('task'); } },
        body: el('div', { class: 'wb' }, el('div', { class: 'tab' }, T.tab),
          el('div', { class: 'cols' }, el('div', { class: 'table' }, el('table', {}, el('thead', {}, el('tr', {}, heads.map(h => h.th))), tbody)),
            el('div', { class: 'side' }, info, hint)),
          el('div', { class: 'status' }, count, total, kill)) });
      task = { w, drop, hint };
      (function beat() { later(1000, () => { if (task?.w === w) { refresh(); beat(); } }); })();
      heads[0].th.firstChild.focus();
    }

    function askKill({ p, name }) {
      const T = t.task;
      message({ title: t.app.task, icon: ICON.warn, body: [el('h4', {}, fill(T.confirm, { x: name })), el('p', {}, T.confirmBody)],
        buttons: [[t.no, null], [t.yes, () => killed(p), true]] });
    }
    function killed(p) {
      const T = t.task, why = t.proc[p.id].why, out = killOutcome(p);
      if (out !== 'solved') {
        state.errors++;
        if (out === 'wrong') { state.dead.add(p.id); task?.drop(p); }
        if (task) task.hint.hidden = !infected(state.phase) || !needsHint(state.errors);
        const help = infected(state.phase) && needsHint(state.errors) && el('p', { class: 'hint' }, T.hint);
        message({ title: out === 'wrong' ? T.wrong : T.denied, icon: out === 'wrong' ? ICON.info : ICON.stop,
          body: [out === 'wrong' && infected(state.phase) && el('p', {}, el('b', {}, fill(T.wrongLead, { x: p.name }))), el('p', {}, why), help], buttons: [[t.ok, null, true]] });
        return;
      }
      state.phase = 'killed';
      state.dead.add(p.id);
      task?.drop(p);
      shield?.idle();
      set(tips);
      const list = [...ads];
      list.forEach((w, i) => later(i * 45, () => wm.close(w)));     // le finestre spariscono una dopo l'altra
      setGoal('scan'); look('shield');
      later(list.length * 45 + 500, () => message({ title: t.solved.title, icon: ICON.good,
        body: [el('p', {}, el('b', {}, fill(t.solved.lead, { x: p.name }))), el('p', {}, why), el('p', {}, t.solved.body)],
        buttons: [[t.ok, null], [t.openShield, () => { if (task) wm.close(task.w); openShield(); }, true]] }));
    }

    // ---------- antivirus ----------
    function openShield() {
      if (shield) { wm.raise(shield.w); shield.w.node.querySelector('.x').focus(); return; }
      const S = t.shield, body = el('div', { class: 'wb' });
      let run = 0;                                                  // la scansione in corso; chiudere o ricominciare la ferma
      const view = (mood, title, ...nodes) => {
        const had = body.contains(document.activeElement);
        set(body, el('div', { class: `banner ${mood}` }, el('span', { class: 'big', html: { ko: ICON.stop, ok: ICON.good }[mood] ?? ICON.shield }), el('h4', { role: 'status' }, title)), ...nodes);
        if (shield) wm.fit(shield.w);
        if (had || document.activeElement === document.body) (body.querySelector('button') ?? w.node.querySelector('.x')).focus();
      };
      const idle = () => { run++; if (state.phase === 'killed') setGoal('scan'); view('', S.idle, el('p', {}, S.idleBody), el('div', { class: 'row end' }, btn(S.scan, scan, 'xp main'))); };

      function scan() {
        const me = ++run, t0 = performance.now();
        const fillBar = el('i'), file = el('p', { class: 'path' }), found = el('p');
        view('', S.scanning, el('div', { class: 'meter' }, fillBar), file, found);
        (function step() {
          if (me !== run) return;
          const p = Math.min(1, (performance.now() - t0) / TUNE.scan), n = foundAt(p);
          fillBar.style.transform = `scaleX(${p})`;
          file.textContent = FILES[Math.min(FILES.length - 1, Math.floor(p * FILES.length))];
          found.textContent = fill(S.found, { n: state.phase === 'clean' ? 0 : n });
          found.className = n && state.phase !== 'clean' ? 'vko' : '';
          if (p < 1) later(90, step); else result();
        })();
      }
      const threats = () => el('ul', { class: 'threats' }, THREATS.map(x => el('li', {}, el('span', { class: 'ic', html: ICON.warn }),
        el('div', {}, el('b', {}, t.threat[x.id][0]), el('span', {}, t.threat[x.id][1]), el('span', { class: 'path' }, x.where)))));

      function result() {
        const out = scanOutcome(state.phase);
        if (out === 'locked') {
          view('ko', S.locked, el('p', {}, fill(S.lockedBody, { x: PROCESSES.find(p => p.kind === 'adware').name })),
            el('div', { class: 'row end' }, btn(t.openTask, () => { wm.close(w); openTask(); }, 'xp main')));
        } else if (out === 'removable') {
          setGoal('remove');
          view('ko', fill(S.result, { n: THREATS.length }), threats(), el('div', { class: 'row end' },
            btn(S.ignore, () => message({ title: S.ignoreTitle, icon: ICON.warn, body: ps([S.ignoreBody]), buttons: [[t.ok, null, true]] }), 'xp'),
            btn(S.remove, remove, 'xp main')));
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
          if (i === list.children.length - 1) { state.phase = 'clean'; setGoal('done'); later(900, ending); }
        }));
      }
      // chiusa a metà scansione o rimozione, si ricomincia dalla scansione
      const w = wm.open({ title: t.app.shield, icon: ICON.shield, cls: 'shield', layer: wins, top: true, body,
        onclose: () => { run++; shield = null; if (state.phase === 'killed') { setGoal('scan'); look('shield'); } } });
      shield = { w, idle };
      look(null);
      idle();
      body.querySelector('button').focus();
    }

    function ending() {
      const E = t.end;
      [task, shield].forEach(x => x && wm.close(x.w));
      message({ title: E.title, icon: ICON.good, cls: 'end', x: false, body: [el('p', {}, el('b', {}, E.lead)), el('ul', { class: 'checks' }, E.steps.map(x => el('li', {}, x))),
        el('h4', {}, E.tipsTitle), el('ol', {}, E.tips.map(x => el('li', {}, x)))], buttons: [[E.close, () => finish(true), true]] });
    }

    setGoal('look');
    later(TUNE.firstAd, idle);
  }

  tutorial(0);
}
