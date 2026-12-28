// Finestra della sfida di phishing: Mirtilla a White Hat, il Capitano Ghost a Red Hat (attività `ph_<villaggio>`, modulo unico).
// Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3, più il parametro `village`. Specifica: docs/phishing_mirtilla.md.
import texts from './texts.js';
import mails from './mails.js';
import { evaluate, passed, hintFor, cluesOf, MIN_CLUES } from './logic.js';

const ID = new URL('.', import.meta.url).pathname.split('/').at(-2);   // nome della cartella

// ---------- non modificare ----------
export async function play({ lang, village = 'whitehat' }) {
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
      try { start({ root, t: texts[lang], lang, village, finish, signal: end.signal }); } catch (e) { reject(e); }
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

// ---------- la sfida ----------
const svg = (inner, box = 24) => `<svg viewBox="0 0 ${box} ${box}" aria-hidden="true">${inner}</svg>`;
const ICON = svg('<rect x="2" y="5" width="20" height="14" rx="2" fill="#7dd3fc"/><path d="m3 7 9 7 9-7" fill="none" stroke="#07090b" stroke-width="2"/>');
const ALERT = svg('<path d="M12 3 22 20H2z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M12 9v5M12 16.5v1.5" stroke="currentColor" stroke-width="2.4"/>');
const CHECK = svg('<path d="m4 12 6 6L20 6" fill="none" stroke="currentColor" stroke-width="3"/>');
const FILE_COLOR = { exe: '#475569', docm: '#1d4ed8', pdf: '#b91c1c' };
const fileIcon = type => svg(`<path d="M6 2h14l8 8v20H6z" fill="#fff" stroke="#64748b" stroke-width="1.5"/><path d="M20 2v8h8" fill="#e2e8f0" stroke="#64748b" stroke-width="1.5"/>
  <rect x="2" y="16" width="22" height="10" rx="2" fill="${FILE_COLOR[type]}"/><text x="13" y="24" font-size="7.5" font-weight="700" text-anchor="middle" fill="#fff" font-family="system-ui, sans-serif">${type.toUpperCase()}</text>`, 32);
const AVATARS = ['#7c3aed', '#be185d', '#0369a1'];

function start({ root, t, lang, village, finish, signal }) {
  const owner = t.owner[village];                        // di chi è la posta
  const { show } = shell({ root, t: { ...t, title: owner.title }, finish, signal, icon: ICON });
  const L = lang === 'en' ? 1 : 0, tx = pair => pair[L];
  // stato di ogni messaggio: parti segnate, errori fatti, esito dell'ultimo giudizio
  const state = mails[village].map(mail => ({ mail, marked: new Set(), errors: 0, out: null, open: false }));
  const isDone = s => !!s.out && passed(s.out.result);

  const avatar = (mail, i) => el('span', { class: 'avatar', 'aria-hidden': 'true', style: `background:${mail.brand?.color ?? AVATARS[i % AVATARS.length]}` },
    mail.brand?.mark ?? tx(mail.from)[0]);

  function tutorial() {
    const T = t.tutorial;
    const samples = [
      el('span', { class: 'sample paper-bit' }, el('mark', {}, T.sampleMark)),
      el('span', { class: 'sample status' }, 'http://…'),
      el('span', { class: 'sample' }, el('span', { class: 'dot ko', html: ALERT }), el('span', { class: 'dot ok', html: CHECK })),
    ];
    show(el('div', { class: 'intro' },
      el('h3', { tabindex: '-1' }, T.title),
      el('p', {}, T.intro[village]),
      el('ol', { class: 'how' }, T.steps.map(([h, p], i) => el('li', {}, samples[i], el('b', {}, h), el('span', {}, fill(p, { min: MIN_CLUES }))))),
      el('div', { class: 'row end' }, btn(T.start, () => open(0), 'main'))));
  }

  function open(i) {
    const s = state[i], { mail } = s, over = isDone(s);
    const clues = cluesOf(mail);
    const status = el('p', { class: 'status', role: 'status' }, t.status.idle);
    const info = part => {
      status.textContent = part.href ? fill(t.status.link, { x: part.href }) : part.type ? fill(t.status.file, { x: t.types[part.type] }) : t.status.idle;
      status.classList.toggle('on', !!(part.href || part.type));
    };

    // Parte che si può segnare. A messaggio superato mostra invece il numero del suo indizio.
    function part(x, cls = '', ...extra) {
      const n = over && x.clue ? clues.indexOf(x.clue) + 1 : 0;
      const toggle = () => {
        info(x);
        if (over) return;
        if (!s.marked.delete(x)) s.marked.add(x);
        node.setAttribute('aria-pressed', String(s.marked.has(x)));
        count.textContent = fill(t.ask.count, { n: s.marked.size });
        clear.disabled = !s.marked.size;
      };
      const node = el('span', { class: `part ${cls} ${n ? 'clue' : ''}`, role: over ? null : 'button', tabindex: over && !x.href && !x.type ? null : '0',
        'aria-pressed': over ? null : String(s.marked.has(x)),
        onclick: toggle, onmouseenter: () => info(x), onfocus: () => info(x),
        onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) toggle(); } } },
        extra.length ? extra : tx(x.text), n ? el('sup', { class: 'num' }, String(n)) : null);
      return node;
    }
    const block = b => (b.kind === 'text' ? el('p', {}, b.parts.flatMap(x => [part(x), ' ']))
      : b.kind === 'link' ? el('p', {}, part(b.part, 'link'))
      : b.kind === 'button' ? el('p', {}, part(b.part, 'cta'))
      : el('div', { class: 'files' }, part(b.part, 'file', el('span', { class: 'fico', html: fileIcon(b.part.type) }),
        el('span', { class: 'fname' }, el('b', {}, tx(b.part.text)), el('small', {}, b.part.size)))));

    // ---------- elenco ----------
    const list = el('nav', { class: 'list', 'aria-label': t.inbox }, el('p', { class: 'folder' }, t.inbox, el('span', { class: 'pillnum' }, String(state.filter(x => !isDone(x)).length))),
      state.map((x, j) => {
        const ok = isDone(x), kind = x.out?.result === 'great' ? 'phish' : 'ok';
        return el('button', { type: 'button', class: `item ${ok ? `seen ${kind}` : ''}`, 'aria-current': j === i ? 'true' : null, onclick: () => open(j) },
          avatar(x.mail, j),
          el('span', { class: 'it' }, el('span', { class: 'ifrom' }, el('b', {}, tx(x.mail.from)), el('time', {}, x.mail.time)),
            el('span', { class: 'isub' }, tx(x.mail.subject.text)),
            el('span', { class: 'istate' }, ok ? `${kind === 'phish' ? '⚠' : '✓'} ${t.checked[kind]}` : `● ${t.unread}`)));
      }));

    // ---------- messaggio ----------
    const rows = [['from', part(mail.address, 'addr')], ['to', owner.mail], ...(mail.headers ?? []).map(h => [h.label, part(h.value)])];
    const details = mail.headers && el('dl', { class: 'details', hidden: !(s.open || over) }, rows.slice(2).flatMap(([k, v]) => [el('dt', {}, t.headers[k]), el('dd', {}, v)]));
    const toggle = mail.headers && !over && btn(`${t.details} ${s.open ? '▴' : '▾'}`, e => {
      s.open = !s.open;
      details.hidden = !s.open;
      e.currentTarget.textContent = `${t.details} ${s.open ? '▴' : '▾'}`;
      e.currentTarget.setAttribute('aria-expanded', String(s.open));
    }, 'det', { 'aria-expanded': String(s.open) });
    const paper = el('article', { class: 'paper' },
      el('h3', { class: 'subject' }, part(mail.subject)),
      el('header', { class: 'mhead' }, avatar(mail, i),
        el('div', { class: 'who' }, el('p', {}, el('b', {}, tx(mail.from)), ' ', el('span', { class: 'addr' }, '<', rows[0][1], '>')), el('p', { class: 'to' }, `${t.to} ${owner.mail}`)),
        el('time', {}, mail.time), toggle),
      details,
      el('div', { class: 'mbody' }, mail.brand && el('p', { class: 'brand', style: `--brand:${mail.brand.color}` }, el('span', { 'aria-hidden': 'true' }, mail.brand.mark), mail.brand.name),
        mail.body.map(block)));

    // ---------- colonna di chi chiede aiuto ----------
    const count = el('p', { class: 'count', 'aria-live': 'polite' }, fill(t.ask.count, { n: s.marked.size }));
    const clear = btn(t.ask.clear, () => { s.marked.clear(); open(i); }, 'clear', { disabled: !s.marked.size });
    const says = (...c) => el('div', { class: 'says' }, el('span', { class: 'avatar me', 'aria-hidden': 'true' }, owner.initial), el('div', {}, el('p', { class: 'speaker' }, owner.name), c));
    const judge = verdict => {
      s.out = evaluate(mail, verdict, s.marked);
      if (!passed(s.out.result)) s.errors++;
      open(i);
      root.querySelector('.side [tabindex="-1"]')?.focus();
    };

    function askSide() {
      const hint = hintFor(clues.filter(c => ![...s.marked].some(x => x.clue === c)), s.errors);
      return [says(el('p', { tabindex: '-1' }, el('b', {}, t.ask.title), ' ', t.ask.mark)),
        hint && el('p', { class: 'note' }, el('b', {}, `${t.ask.hint}: `), t.hints[hint]),
        el('div', { class: 'row between' }, count, clear),
        el('div', { class: 'verdict' },
          btn([el('span', { html: ALERT }), t.ask.phish], () => judge('phish'), 'v ko'),
          btn([el('span', { html: CHECK }), t.ask.ok], () => judge('ok'), 'v ok'))];
    }

    function resultSide() {
      const { result, found, missed, wrong } = s.out, [title, body] = t.result[result];
      const v = { n: found.length, tot: clues.length, min: MIN_CLUES, wrong };
      const good = passed(result), todo = state.findIndex(x => !isDone(x));
      return [el('h3', { tabindex: '-1', class: good ? 'good' : 'bad' }, `${good ? '✓' : '✗'} ${title}`),
        body && el('p', {}, fill(body, v)),
        result === 'great' && el('ol', { class: 'clues' }, clues.map((c, k) => el('li', { class: missed.includes(c) ? 'missed' : 'found' },
          el('span', { class: 'num', 'aria-hidden': 'true' }, String(k + 1)),
          el('span', {}, el('b', {}, missed.includes(c) ? `○ ${t.missed}. ` : '✓ '), tx(mail.clues[c]))))),
        (good || result === 'false') && el('p', { class: `note ${result === 'great' ? 'ko' : 'ok'}` }, el('b', {}, `${result === 'great' ? t.risk : t.whyOk}. `), tx(mail.why)),
        result === 'danger' && el('p', { class: 'note ko' }, el('b', {}, `${t.risk}. `), tx(mail.why)),
        el('div', { class: 'row end' },
          !good ? btn(t.retry, () => { s.out = null; open(i); }, 'main')
            : todo >= 0 ? btn(t.next, () => open(todo), 'main') : btn(t.finish, () => finish(true), 'main'))];
    }

    show(el('div', { class: `mail ${s.out ? 'judged' : ''} ${over && clues.length ? 'wide' : ''}` },
      list, el('div', { class: 'reader' }, paper, status),
      el('aside', { class: 'side' }, s.out ? resultSide() : askSide())));
  }

  tutorial();
}
