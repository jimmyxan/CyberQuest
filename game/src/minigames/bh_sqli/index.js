// Finestra dell'attività. Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// Attività bh_sqli (SQL injection): un PC con il sito di prova e il registro del suo server. Specifica: docs/blackhat_sqli.md
import texts from './texts.js';
import { GOALS, LESSONS, archive, shop, HEAD, TAIL } from './data.js';
import { run } from './sql.js';
import {
  newGame, current, search, leaked, offersHint, moreHint, HINTS, meaning, newLesson, asking, lessonDone, lessonQuery, flip, compare,
} from './logic.js';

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

// Crea un elemento: el('button', { class: 'x', onclick }, 'testo', altroElemento)
function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  e.append(...children);
  return e;
}

// ---------- la tua attività ----------
const fill = (text, vars = {}) => text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
const GUARD = 300;                                                // ms in cui si ignorano i clic dopo un cambio di schermata
const PACE = { sent: 200, inside: 550, data: 450, out: 850, answer: 300 };   // ms: arrivo, testo tra virgolette, lettura, uscita, risposta
const COLOR = { data: 'd', end: 'q', cmd: 'c', cut: 'x', bad: 'e' };         // pezzo della query → classe in style.css

function start({ root, t, done, nick, finish, signal }) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = matchMedia('(hover: hover)').matches;   // con il tocco il focus aprirebbe la tastiera sopra il gioco
  const words = { nick, word: t.word, luna: t.lesson.luna };
  const say = (text, vars) => fill(text, { ...words, ...vars });
  let shownAt = -GUARD;
  // Il doppio clic vale una volta sola; un clic veloce su un altro pulsante funziona subito.
  const button = (content, fn, attrs = {}) => el('button', {
    type: 'button', ...attrs, onclick: e => { if (e.detail < 2 && performance.now() - shownAt >= GUARD) fn(e); },
  }, ...[content].flat());
  const pause = ms => new Promise(ok => {
    if (still) { ok(); return; }
    const id = setTimeout(ok, ms);
    signal.addEventListener('abort', () => clearTimeout(id), { once: true });
  });

  root.addEventListener('keydown', e => {
    if (e.repeat && e.key === 'Enter') e.preventDefault();
    // Il Tab gira dentro la finestra: fuori, i tasti arriverebbero al motore.
    if (e.key !== 'Tab') return;
    const all = [...root.querySelectorAll('button:not(:disabled), input:not(:disabled)')].filter(b => b.offsetParent && !b.closest('[inert]'));
    const at = all.indexOf(document.activeElement);
    if (e.shiftKey ? at <= 0 : at === all.length - 1) { e.preventDefault(); all.at(e.shiftKey ? -1 : 0)?.focus(); }
  });
  // Un pulsante appena tolto si porta via il focus: lo riprende la finestra.
  const keepFocus = () => { if (!root.contains(document.activeElement)) root.focus(); };

  // ----- pezzi comuni -----
  const paint = (line, parts) => line.replaceChildren(...parts.map(([k, s]) => (k ? el('span', { class: COLOR[k] }, s) : s)));
  const lights = () => ['r', 'y', 'g'].map(c => el('i', { class: c, 'aria-hidden': 'true' }));
  const means = r => el('p', { class: 'means' }, el('b', {}, t.server.means), meaning(r.ast, r.ignored, t.meaning));
  const table = (cols, rows) => el('table', {}, el('tr', {}, ...cols.map(c => el('th', {}, c))), ...rows);
  const count = (n, w) => (n === 1 ? w.one : say(w.many, { n }));

  // ----- schermo: sito, server, finestre sopra -----
  const game = newGame(archive(t.titles));
  const url = el('span', { class: 'url' }, t.host + t.path);
  const input = el('input', {
    'aria-label': t.site.search, placeholder: t.site.search, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', maxlength: '160',
  });
  const out = el('div', { 'aria-live': 'polite' }, el('p', { class: 'count' }, t.site.welcome));
  const log = el('div', { class: 'log', role: 'log', 'aria-label': t.server.label }, el('p', { class: 'dim' }, t.server.ready));
  const site = el('div', { class: 'win web' }, el('div', { class: 'tb' }, ...lights(), url),
    el('div', { class: 'page' },
      el('div', { class: 'sitehead' }, el('b', {}, t.site.name),
        el('form', { onsubmit: e => { e.preventDefault(); send(); } }, input, el('button', {}, t.site.go))),
      out));
  const server = el('div', { class: 'win srv' }, el('div', { class: 'tb' }, ...lights(), el('span', { class: 'name' }, t.server.title),
    el('span', { class: 'leg' }, el('span', { class: 'd' }, t.server.data), el('span', { class: 'c' }, t.server.cmd), el('span', { class: 'x' }, t.server.cut))), log);
  const over = el('div', { class: 'over' });
  const chips = el('div', { class: 'chips' });
  const clock = el('span', { class: 'clock', 'aria-hidden': 'true' });
  const irisBox = el('div', { class: 'box iris', 'aria-live': 'polite' });
  const goals = el('ol', { class: 'goals' });
  const cmdBtn = button(t.commands, () => lessons(true), { class: 'cmds' });
  const helpBtn = button(t.help, () => help(), { class: 'help' });
  const main = el('main', {},
    el('section', { class: 'pc', 'aria-label': t.pc }, el('div', { class: 'desk' }, site, server, over),
      el('div', { class: 'task' }, el('span', { role: 'img', 'aria-label': t.notes }, '📋'), chips,
        button(t.clear, () => { input.value = ''; if (mouse) input.focus(); }, { class: 'clear' }), clock)),
    el('aside', {}, irisBox, el('div', { class: 'box' }, el('h3', {}, t.mission), goals),
      el('div', { class: 'box schema' }, el('h3', {}, t.tables.title),
        el('p', {}, el('code', {}, 'documents'), `: ${t.tables.documents}`), el('p', {}, el('code', {}, 'staff'), `: ${t.tables.staff}`), el('p', {}, t.tables.note))));
  root.append(
    el('header', {}, el('div', { class: 'logo', 'aria-hidden': 'true' }, 'DB'), el('div', { class: 'heading' }, el('small', {}, t.place), el('h2', {}, t.title)),
      cmdBtn, helpBtn, el('button', { type: 'button', class: 'exit', onclick: () => finish(false) }, t.exit)),
    main);
  const tick = () => { clock.textContent = new Date().toTimeString().slice(0, 5); };
  tick();
  const ticking = setInterval(tick, 5000);
  signal.addEventListener('abort', () => clearInterval(ticking));

  // Mostra una finestra sopra sito e server; senza finestra si gioca la missione.
  function cover(node, first) {
    over.replaceChildren(...(node ? [node] : []));
    root.classList.toggle('learn', !!node);
    site.inert = server.inert = !!node;
    shownAt = performance.now();
    if (first) first.focus(); else if (mouse) input.focus(); else root.focus();
  }

  // ----- messaggi di Iris -----
  function chat() {
    const go = button(t.chat.go, () => lessons(false), { class: 'go' });
    cover(el('div', { class: 'chat' }, el('div', { class: 'win' }, el('div', { class: 'tb' }, ...lights(), t.chat.title),
      el('div', { class: 'msgs' }, ...t.chat.lines.map(x => el('p', {}, say(x))),
        el('div', { class: 'row' }, ...(done ? [button(t.chat.skip, () => cover(null))] : []), go)))), go);
  }

  // ----- allenamento: i comandi si accendono e si spengono, il database risponde davvero -----
  const shopDb = shop(t.lesson.games, t.lesson.shops);
  const passed = new Set();
  const codeOf = c => say(c.code);
  function lessons(again) {
    const L = t.lesson;
    let l, told;
    const title = el('span'), cards = el('div', { class: 'cards' }), answer = el('div', { class: 'answer log', 'aria-live': 'polite' });
    const text = el('div', { class: 'text', 'aria-live': 'polite' }), nav = el('div', { class: 'nav' });
    const box = el('div', { class: 'lesson' }, el('div', { class: 'win' }, el('div', { class: 'tb' }, ...lights(), title),
      el('div', { class: 'lbody' }, cards, answer, el('div', { class: 'side' }, text, nav))));
    const open = page => { l = newLesson(page); told = ''; shownAt = performance.now(); if (passed.has(page)) l.bet = LESSONS[page].guess?.right ?? null; draw(); };

    function toggle(id) {
      const p = L.pages[l.page], first = l.step === 0 && LESSONS[l.page].guess && !passed.has(l.page);
      const result = flip(l, id, shopDb, codeOf);
      told = result === 'slip' ? p.slip : '';
      if (result === 'step') told = (first ? (l.bet === LESSONS[l.page].guess.right ? L.right : L.wrong) : '') + p.says[l.step - 1];
      if (lessonDone(l)) passed.add(l.page);
      draw(id);
    }
    function draw(focus) {
      const p = L.pages[l.page], last = l.page === LESSONS.length - 1, wait = asking(l), { query, cut, parts } = lessonQuery(l, codeOf);
      const r = Object.assign(run(query, shopDb), { ignored: cut });
      title.textContent = say(L.head, { n: l.page + 1, all: LESSONS.length, title: p.title });
      const cutAt = LESSONS[l.page].cards.findIndex(c => c.id === 'cut');
      const nodes = LESSONS[l.page].cards.map((c, i) => {
        const on = l.on.includes(c.id), ignored = cut && i > cutAt;
        const inner = [el('code', {}, codeOf(c)), el('span', {}, ignored ? L.after : L.cards[c.id])];
        if (!c.sw) return el('div', { class: `card${ignored ? ' cut' : ''}` }, ...inner);
        return button([...inner, el('em', {}, on ? L.on : L.off)], () => toggle(c.id), { class: `card sw${on ? ' on' : ''}`, 'aria-pressed': on, ...(wait ? { disabled: '' } : {}) });
      });
      cards.replaceChildren(...nodes);
      const line = el('div', { class: 'sql' });
      paint(line, parts);
      answer.replaceChildren(line, ...(r.error ? [el('div', { class: 'bad' }, say(t.server.error, { x: r.error }))]
        : [means(r), table([...r.cols, ''], compare(r.rows, l.before).map(({ row, mark }) =>
          el('tr', { class: mark }, ...row.map(v => el('td', {}, String(v))), el('td', { class: 'mark' }, mark === 'new' ? L.fresh : mark === 'gone' ? L.gone : ''))))]));
      box.classList.toggle('asking', wait);
      if (wait) {
        text.replaceChildren(el('p', { class: 'ask' }, `▸ ${L.guess.ask}`),
          ...L.guess.options.map((x, i) => button(x, () => { l.bet = i; told = say(L.bet, { x }); draw(); }, { class: 'opt' })));
      } else {
        text.replaceChildren(el('p', {}, el('b', {}, t.iris), told || (l.step ? p.says[l.step - 1] : p.hello)),
          el('p', { class: 'ask' }, lessonDone(l) ? L.free : `▸ ${p.asks[l.step]}`), el('p', { class: 'note' }, p.note));
      }
      nav.replaceChildren(...(l.page ? [button(L.back, () => open(l.page - 1))] : []), ...(again ? [button(L.leave, () => cover(null))] : []));
      if (!(again && last)) {
        nav.append(button(last ? L.begin : L.next, () => (last ? cover(null) : open(l.page + 1)),
          { class: 'go', ...(passed.has(l.page) || again ? {} : { disabled: '' }) }));
      }
      const at = focus ? nodes[LESSONS[l.page].cards.findIndex(c => c.id === focus)] : wait ? text.querySelector('.opt') : cards.querySelector('.sw');
      if (box.isConnected) at.focus();
    }
    open(0);
    cover(box, cards.querySelector('.sw'));
  }

  // ----- missione -----
  let busy = false, last = '', hinting = false;
  const insert = text => {
    const a = input.selectionStart ?? input.value.length, b = input.selectionEnd ?? a, before = input.value.slice(0, a);
    input.setRangeText((before && !/\s$/.test(before) ? ' ' : '') + text, a, b, 'end');
    if (mouse) input.focus();
  };
  function help() { if (current(game) >= 0) { if (!game.hint) moreHint(game); hinting = true; panel(); } }

  function panel(text, good) {
    const n = current(game), g = GOALS[n], w = g && t.goals[g.id], act = [];
    goals.replaceChildren(...GOALS.map((x, i) => {
      const y = t.goals[x.id], got = game.got[i];
      return el('li', { class: got ? 'done' : i === n ? 'now' : '' }, el('i', {}, got ? '✓' : String(i + 1)), el('span', {}, y.text,
        ...(i === n ? [el('small', { class: 'how' }, say(y.how))] : got && y.out ? [el('small', {}, say(t.got, { x: y.out }))] : [])));
    }));
    if (hinting && g) {
      const h = game.hint, answer = say(g.solution);
      text = w.hints[Math.min(h, w.hints.length) - 1];
      act.push(h >= HINTS ? button(say(t.hint.use, { x: answer }), () => { input.value = answer; input.focus(); }, { class: 'use' })
        : button(h === HINTS - 1 ? t.hint.show : t.hint.more, () => { moreHint(game); panel(); }, { class: 'use' }));
    } else {
      last = text ?? last;
      text = last;
      if (offersHint(game)) act.push(button(t.hint.offer, help, { class: 'use' }));
    }
    if (n < 0) act.push(button(t.end.next, ending, { class: 'go' }));
    irisBox.className = `box iris${good ? ' good' : ''}`;
    irisBox.replaceChildren(el('div', { class: 'say' }, el('p', {}, el('b', {}, t.iris), say(text)),
      // Su smartphone la missione non ci sta: la richiesta sta qui.
      ...(g ? [el('p', { class: 'next' }, el('b', {}, `▸ ${n + 1}/${GOALS.length} `), hinting ? `${w.text}.` : say(w.how))] : [])),
      ...(act.length ? [el('div', { class: 'act' }, ...act)] : []));
    chips.replaceChildren(...(g ?? GOALS.at(-1)).chips.map(c => button([el('code', {}, say(c)), el('small', {}, t.chips[c])], () => insert(say(c)))));
    helpBtn.disabled = !g;
    keepFocus();
  }

  async function send() {
    if (busy) return;
    busy = true;
    const r = search(game, input.value);
    input.value = '';                 // la casella riparte vuota: ogni volta lo schema si riscrive da capo
    if (mouse) input.focus();
    const path = `${t.path}?q=${encodeURIComponent(r.text).replace(/%20/g, '+').replace(/'/g, '%27')}`;
    url.textContent = t.host + path;
    out.replaceChildren(el('p', { class: 'count' }, t.site.loading));
    const line = el('div', { class: 'sql' });
    const entry = el('div', { class: 'ent' }, el('div', { class: 'dim' }, `${new Date().toTimeString().slice(0, 8)}  GET ${path}`));
    const follow = () => { log.scrollTop = entry.offsetTop - 6; };
    log.append(entry);
    follow();
    await pause(PACE.sent);
    entry.append(line);
    if (!r.asData && !still) {        // prima tutto tra le virgolette, come vorrebbe il sito; poi il testo si chiude e il resto esce
      paint(line, [['', HEAD], ['data', r.text], ['', TAIL]]);
      follow();
      await pause(PACE.inside);
      line.classList.add('burst');
    }
    paint(line, r.parts);
    line.querySelector('.q')?.setAttribute('data-end', t.server.end);
    follow();
    await pause(r.asData ? PACE.data : PACE.out);
    if (r.error) entry.append(el('div', { class: 'bad' }, say(t.server.error, { x: r.error })));
    else {
      entry.append(means(r));
      if (r.rows.length) entry.append(table(r.cols, r.rows.map(x => el('tr', { class: leaked(x, game.db) ? 'leak' : '' }, ...x.map(v => el('td', {}, v === null ? 'NULL' : String(v)))))));
      entry.append(el('div', { class: 'ok' }, count(r.rows.length, t.server)));
    }
    follow();
    await pause(PACE.answer);
    out.replaceChildren(...(r.error ? [el('p', { class: 'err' }, el('b', {}, t.site.broken), say(t.site.said, { x: r.error }))]
      : [el('p', { class: 'count' }, count(r.rows.length, t.site) + (r.text ? say(t.site.about, { x: r.text }) : '')),
        el('ul', { class: 'res' }, ...r.rows.map(x => el('li', {}, String(x[0] ?? ''), ...(x.length > 1 ? [el('span', {}, ` · ${x[1] ?? ''}`)] : []))))]));
    hinting = false;
    panel(r.fresh >= 0 ? t.goals[GOALS[r.fresh].id].done : t.why[r.why], r.fresh >= 0);
    busy = false;
  }

  function ending() {
    const close = button(t.end.close, () => finish(true), { class: 'go' });
    cover(el('div', { class: 'chat' }, el('div', { class: 'win' }, el('div', { class: 'tb' }, ...lights(), t.chat.title),
      el('div', { class: 'msgs' }, el('h3', {}, t.end.title), ...t.end.lines.map(x => el('p', {}, x)), el('p', { class: 'law' }, t.end.law), el('div', { class: 'row' }, close)))), close);
  }

  panel(t.start);
  chat();
}
