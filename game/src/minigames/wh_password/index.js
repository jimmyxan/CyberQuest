// Finestra dell'attività wh_password (Password). Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// Specifica: docs/whitehat_attivita.md §1. La password digitata resta solo nel campo: mai salvata, inviata o scritta in console.
import texts from './texts.js';
import { estimate, showPassphrase, crackProgress, MAX_LEN } from './logic.js';

const ID = new URL('.', import.meta.url).pathname.split('/').at(-2);   // nome della cartella

// ---------- non modificare ----------
export async function play({ lang, done, nick }) {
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
      try { start({ root, t: texts[lang], done, nick, finish, signal: end.signal }); } catch (e) { reject(e); }
    });
  } finally {
    end.abort();
    root.remove();
    css.remove();
  }
}

// ---------- aiuti comuni alle attività White Hat (copiati in ogni cartella: la guida vieta di condividerli) ----------
// el('button', { class: 'x', onclick, html: '<b>testo</b>' }, figlio, …). Attributi false o null: omessi.
function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k === 'html') e.innerHTML = v;                 // solo testi di texts.js (fidati)
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter(k => k != null && k !== false));
  return e;
}
const fill = (s, v = {}) => s.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const btn = (text, onclick, cls) => el('button', { type: 'button', class: cls, onclick }, text);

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
const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="12" rx="2" fill="#7dd3fc"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#8bf5a6" stroke-width="2.4"/><circle cx="12" cy="16" r="2" fill="#07090b"/></svg>';
const MARK = { weak: '✗', medium: '~', strong: '✓' };   // il livello non è detto solo dal colore

// Numero grande, in stile terminale: 12.345 oppure 1,2×10^15
function bigNumber(n, locale) {
  if (n < 1e6) return Math.round(n).toLocaleString(locale);
  const e = Math.floor(Math.log10(n));
  return `${(n / 10 ** e).toLocaleString(locale, { maximumFractionDigits: 1 })}×10^${e}`;
}

// Effetto "decodifica": i caratteri girano a caso e si fermano da sinistra a destra sul valore nuovo.
const GLYPHS = '0123456789abcdef#$%&*@';
function decode(node, text, signal) {
  if (node.dataset.v === text) return;
  node.dataset.v = text;
  if (reduced()) { node.textContent = text; return; }
  const t0 = performance.now(), ms = 380;
  node.job = t0;
  const step = now => {
    if (node.job !== t0 || signal.aborted) return;
    const k = Math.min(1, (now - t0) / ms), n = Math.floor(text.length * k);
    node.textContent = text.slice(0, n) + [...text.slice(n)].map(c => (c === ' ' ? c : GLYPHS[Math.random() * GLYPHS.length | 0])).join('');
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// Elenco che aggiunge e toglie solo le voci cambiate: le nuove compaiono "battute a macchina".
function syncList(ul, keys, dict) {
  const have = new Map([...ul.children].map(li => [li.dataset.k, li]));
  for (const [k, li] of have) if (!keys.includes(k)) li.remove();
  keys.forEach((k, i) => {
    const li = have.get(k) ?? el('li', { 'data-k': k, class: 'in', html: dict[k] });
    if (ul.children[i] !== li) ul.insertBefore(li, ul.children[i] ?? null);
  });
  ul.parentElement.hidden = !keys.length;
}

function meter(t, level) {
  return el('div', { class: 'meter', 'data-level': level ?? 'none' },
    el('span', { class: 'bar', 'aria-hidden': 'true' }, el('i'), el('i'), el('i')),
    el('span', { class: 'word' }, `${t.level}: `, el('b', {}, level ? `${MARK[level]} ${t.levels[level]}` : '—')));
}

// finish(true) = completata, finish(false) = uscita.
function start({ root, t, done, nick, finish, signal }) {
  const { show } = shell({ root, t, finish, signal, icon: ICON });
  let weak = 0;

  const tutorial = i => {
    const last = i === t.tutorial.length - 1;
    show(
      el('div', { class: 'card tut' },
        el('p', { class: 'pager' }, fill(t.page, { n: i + 1, tot: t.tutorial.length })),
        el('p', { tabindex: '-1', html: t.tutorial[i] }),
        last && el('p', { class: 'note ko' }, `⚠ ${t.realWarning}`)),
      el('div', { class: 'row end' },
        done && btn(t.skip, form),
        i > 0 && btn(t.prev, () => tutorial(i - 1)),
        btn(last ? t.start : t.next, () => (last ? form() : tutorial(i + 1)), 'main')));
  };

  // Il pannello a destra analizza mentre si scrive. Una password "conta come tentativo" (per il suggerimento
  // della passphrase) quando si smette di scrivere per SETTLE_MS; solo allora si aggiorna anche il lettore di schermo.
  function form() {
    const SETTLE_MS = 900;
    const pid = `${root.id}-pw`, uid = `${root.id}-user`;
    const input = el('input', { id: pid, type: 'password', maxlength: MAX_LEN, autocomplete: 'off', autocapitalize: 'off',
      spellcheck: 'false', 'data-lpignore': 'true', 'data-1p-ignore': 'true' });
    const toggle = el('button', { type: 'button', class: 'eye', 'aria-pressed': 'false', 'aria-controls': pid }, t.show);
    const cells = Object.fromEntries(Object.keys(t.stats).map(k => [k, el('span', { class: 'v' })]));
    const bar = el('i');
    const level = el('div');
    const issues = el('ul'), tips = el('ul');
    const status = el('p', { class: 'sr', role: 'status' });
    const finishRow = el('div', { class: 'row end', hidden: true }, btn(t.finish, () => finish(true), 'main'));
    const winBox = el('div', { class: 'note ok win', hidden: true }, el('p', { class: 'good' }, `✓ ${t.win}`), el('p', {}, t.summary));
    let timer = 0, dirty = false;
    signal.addEventListener('abort', () => { input.value = ''; clearTimeout(timer); });   // all'uscita il campo si svuota

    toggle.addEventListener('click', () => {
      const on = input.type === 'password';
      input.type = on ? 'text' : 'password';
      toggle.setAttribute('aria-pressed', String(on));
      toggle.textContent = on ? t.hide : t.show;
    });
    input.addEventListener('input', () => {
      dirty = true;
      update();
      clearTimeout(timer);
      timer = setTimeout(settle, SETTLE_MS);
    });

    const timeText = r => fill(t.time[r.time.unit], { n: r.time.n?.toLocaleString(t.locale) });

    function update() {
      const r = estimate(input.value);
      const v = r ? {
        length: fill(t.chars, { n: r.length }),
        charset: fill(t.symbols, { n: r.charset }),
        combos: `${r.charset}^${r.length} = ${bigNumber(r.combos, t.locale)}`,
        guesses: r.guesses >= 1 ? bigNumber(r.guesses, t.locale) : '< 1',
        time: timeText(r),
      } : {};
      for (const k in cells) decode(cells[k], v[k] ?? '—', signal);
      bar.style.width = `${(r ? crackProgress(r.seconds) : 0) * 100}%`;
      bar.parentElement.dataset.level = r?.level ?? 'none';
      level.replaceChildren(meter(t, r?.level));
      const strong = r?.level === 'strong';
      syncList(issues, r?.issues ?? [], t.issues);
      syncList(tips, r && !strong ? [...r.advice, ...(showPassphrase(weak) ? ['passphrase'] : [])] : [], t.advice);
      winBox.hidden = !strong;
      if (strong && finishRow.hidden) {                    // resta, una volta raggiunta
        finishRow.hidden = false;
        finishRow.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
      }
      return r;
    }

    function settle() {
      if (!dirty) return;
      dirty = false;
      const r = estimate(input.value);
      if (r && r.level !== 'strong') weak++;
      update();
      status.textContent = r ? `${t.level}: ${t.levels[r.level]}. ${t.timeLabel} ${timeText(r)}.${r.level === 'strong' ? ` ${t.win}` : ''}` : '';
    }

    // a sinistra login, poi problemi, consigli e riepilogo; a destra il terminale: le colonne crescono insieme
    show(
      el('div', { class: 'split' },
        el('div', { class: 'grid1' },
          el('div', { class: 'card login' },
            el('p', { class: 'brand', tabindex: '-1', html: ICON }, el('span', {}, t.title)),
            el('div', { class: 'fields' },                       // etichette a sinistra: più basso
              el('label', { for: uid }, t.user),
              el('input', { id: uid, value: nick, readonly: true }),
              el('label', { for: pid }, t.pass),
              el('div', { class: 'pwrow' }, input, toggle)),
            el('p', { class: 'small warn' }, `⚠ ${t.realWarning}`)),
          el('div', { class: 'notes', hidden: true }, el('p', { class: 'bad' }, t.issuesTitle), issues),
          el('div', { class: 'notes', hidden: true }, el('p', { class: 'warn' }, t.adviceTitle), tips),
          winBox, finishRow),
        el('div', { class: 'card term' },
          el('p', { class: 'cmd', 'aria-hidden': 'true' }, el('span', { class: 'ps' }, '$ '), fill(t.cmd, { user: nick }), el('span', { class: 'cursor' })),
          el('dl', { 'aria-hidden': 'true' }, Object.keys(cells).flatMap(k => [el('dt', {}, t.stats[k]), el('dd', {}, cells[k])])),
          el('div', { class: 'tbar', 'aria-hidden': 'true' }, bar),
          level,
          status)));
    update();
    input.focus();
  }

  tutorial(0);
}
