// Finestra dell'attività wh_2fa (Autenticazione a due fattori). Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// Specifica: docs/whitehat_attivita.md §4. Nel gioco la domanda "Sei stato tu?" arriva sul telefono del gioco (prompt(), sotto):
// il motore chiama play con answer = 'yes' | 'no' e la finestra mostra esito e spiegazioni. Senza answer (prova.html)
// la notifica è simulata nella finestra.
import texts from './texts.js';
import { answer, isComplete, demoCode, secondsLeft, periodOf, PERIOD } from './logic.js';

const ID = new URL('.', import.meta.url).pathname.split('/').at(-2);   // nome della cartella

// ---------- non modificare ----------
export async function play({ lang, done, nick, answer }) {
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
      try { start({ root, t: texts[lang], done, nick, answer, finish, signal: end.signal }); } catch (e) { reject(e); }
    });
  } finally {
    end.abort();
    root.remove();
    css.remove();
  }
}

// ---------- aiuti comuni alle attività White Hat (copiati in ogni cartella: la guida vieta di condividerli) ----------
// el('button', { class: 'x', onclick, html: '<b>testo</b>' }, figlio, …). Attributi e figli false o null: omessi.
const kids = list => list.flat().filter(k => k != null && k !== false);
function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k === 'html') e.innerHTML = v;                 // solo testi di texts.js (fidati)
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids(children));
  return e;
}
const set = (node, ...children) => node.replaceChildren(...kids(children));
const fill = (s, v = {}) => s.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
const btn = (text, onclick, cls, attrs = {}) => el('button', { type: 'button', class: cls, onclick, ...attrs }, text);

// Cornice con titolo ed Esci; show() cambia schermata e porta il focus sul primo elemento [tabindex="-1"].
function shell({ root, t, finish, signal, icon }) {
  const body = el('main', { class: 'body' });
  root.append(el('div', { class: 'app' },
    el('div', { class: 'titlebar', html: icon }, el('h2', {}, t.title), btn(t.exit, () => finish(false), 'exit')),
    body));
  // il focus non esce dalla finestra: i tasti non devono arrivare al motore
  document.addEventListener('focusin', e => { if (!root.contains(e.target)) root.focus(); }, { signal });
  root.addEventListener('keydown', e => {                       // Tab gira dentro la finestra
    if (e.key !== 'Tab') return;
    const f = [...root.querySelectorAll('button:not(:disabled), input, [tabindex="0"]')].filter(x => x.offsetParent);
    const a = document.activeElement, after = x => a.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING;
    const next = e.shiftKey ? f.findLast(x => x !== a && !after(x)) : f.find(after);   // ordine del documento
    if (!next) { e.preventDefault(); f.at(e.shiftKey ? -1 : 0)?.focus(); }
  });
  // dopo un cambio di schermata i clic ripetuti (doppio clic) non premono il pulsante nuovo nello stesso punto
  let shownAt = 0;
  body.addEventListener('click', e => { if (e.detail && performance.now() - shownAt < 300) { e.stopPropagation(); e.preventDefault(); } }, true);
  const show = (...nodes) => {
    shownAt = performance.now();
    body.replaceChildren(el('div', { class: 'page' }, ...nodes));
    body.scrollTop = 0;
    (body.querySelector('[tabindex="-1"]') ?? root).focus();
  };
  return { show };
}

// ---------- la tua attività ----------
const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z" fill="#7dd3fc"/><path d="m8 12 3 3 5-6" fill="none" stroke="#07090b" stroke-width="2.4"/></svg>';
// Logo del social inventato Snapmatic: nessun colore o forma di marchi reali.
const APP = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="6" fill="#0f766e"/><circle cx="12" cy="12" r="5" fill="none" stroke="#fde68a" stroke-width="2.2"/><circle cx="18" cy="6" r="1.6" fill="#fde68a"/></svg>';

// finish(true) = completata, finish(false) = uscita.
function start({ root, t, done, answer: given, finish, signal }) {
  const { show } = shell({ root, t, finish, signal, icon: ICON });
  const N = t.notifications, F = t.tfa;
  let tick = 0;
  const stopTick = () => clearInterval(tick);
  signal.addEventListener('abort', stopTick);

  const clock = () => new Date().toLocaleTimeString(t.locale, { hour: '2-digit', minute: '2-digit' });
  const phone = (...content) => el('div', { class: 'phone' },
    el('div', { class: 'statusbar', 'aria-hidden': 'true' }, el('span', {}, clock()), el('span', {}, '📶 🔋')),
    el('div', { class: 'screen' }, ...content));
  const frame = given ? (...c) => el('div', { class: 'solo' }, ...c) : phone;   // il telefono vero è quello del gioco
  let uid = 0;
  // notifica del social; con i pulsanti è modale (si chiude solo rispondendo)
  function card(n, cls, buttons) {
    const tid = `${root.id}-n${++uid}`, bid = `${tid}b`;
    return el('div', { class: `notif ${cls}`, role: buttons ? 'alertdialog' : 'status', 'aria-labelledby': tid, 'aria-describedby': bid },
      el('div', { class: 'apphead' }, el('span', { class: 'appicon', html: APP }), el('b', {}, n.app), el('span', { class: 'when' }, t.now)),
      el('p', { class: 'ntitle', id: tid, tabindex: '-1' }, n.title),
      el('p', { id: bid }, n.body),
      buttons && el('div', { class: 'row answers' }, buttons));
  }
  const dialog = (page, text, extra, next) => el('div', { class: 'dialog' },
    page && el('p', { class: 'pager' }, page),
    el('p', { class: 'speaker' }, F.name),
    el('p', { tabindex: '-1' }, text),
    extra,
    el('div', { class: 'row end' }, next));

  function ask() {
    stopTick();
    const B = N.wh_2fa.buttons;
    show(el('div', { class: 'center' }, phone(card(N.wh_2fa, 'enter', [btn(B.yes, breached), btn(B.no, () => blocked(0))]))));
  }

  function breached() {
    show(el('div', { class: 'split' },
      frame(card(N.wh_2fa_bad, 'bad')),
      // dal telefono del gioco: si chiude e il telefono ripropone la domanda; in prova la ripropone la finestra
      dialog(null, F.bad[0], null, btn(t.next, given ? () => finish(false) : ask, 'main'))));
    root.querySelector('.dialog [tabindex="-1"]').focus({ preventScroll: true });
  }

  function blocked(i) {
    stopTick();
    const pages = F.ok.length;
    if (isComplete(answer('no'), i, pages)) return win();
    show(el('div', { class: 'split' },
      frame(card(N.wh_2fa_ok, 'ok')),
      dialog(fill(t.page, { n: i + 1, tot: pages }), F.ok[i], i === 1 && codeDemo(), btn(t.next, () => blocked(i + 1), 'main'))));
    root.querySelector('.dialog [tabindex="-1"]').focus({ preventScroll: true });
  }

  // codice di esempio che cambia ogni 30 secondi, con il conto alla rovescia (testo + anello)
  function codeDemo() {
    const code = el('b', { class: 'code mono' });
    const secs = el('span', { class: 'secs mono' });
    const ring = el('span', { class: 'ring', 'aria-hidden': 'true',
      html: '<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" class="bg"/><circle cx="18" cy="18" r="15" class="arc" pathLength="100"/></svg>' });
    const arc = ring.querySelector('.arc');
    let period = -1;
    const update = () => {
      const now = Date.now();
      if (periodOf(now) !== period) { period = periodOf(now); const c = demoCode(); code.textContent = `${c.slice(0, 3)} ${c.slice(3)}`; }
      const left = secondsLeft(now);
      secs.textContent = fill(F.seconds, { n: left });
      arc.style.strokeDashoffset = String(100 - (left / PERIOD) * 100);
    };
    update();
    tick = setInterval(update, 1000);
    return el('div', { class: 'codebox' }, el('p', { class: 'lbl' }, F.codeLabel), el('div', { class: 'row' }, code, ring, secs));
  }

  function win() {
    show(el('h3', { tabindex: '-1', class: 'good' }, `✓ ${t.win}`),
      el('p', { class: 'note ok' }, t.summary),
      el('div', { class: 'row end' }, btn(t.finish, () => finish(true), 'main')));
  }

  if (given) (answer(given) === 'blocked' ? blocked(0) : breached());
  else ask();
}

// Domanda da mostrare nel telefono del gioco (minigames/index.js, PROMPTS): testi della notifica e logo di Snapmatic.
export function prompt(lang) {
  const n = texts[lang].notifications.wh_2fa;
  return { app: n.app, title: n.title, body: n.body, yes: n.buttons.yes, no: n.buttons.no, icon: APP };
}
