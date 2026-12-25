// Finestra dell'attività. Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// Attività bh_sqli (SQL injection): un PC con il sito di prova e il registro del suo server. Specifica: docs/blackhat_sqli.md
import texts from './texts.js';
import { GOALS, LESSONS, FIXES, DEFENCE, FLAW, APOSTROPHE, UNION_TITLE, OFFER_AFTER, archive, shop, source } from './data.js';
import { run } from './sql.js';
import {
  newGame, current, search, leaked, offersHint, moreHint, HINTS, meaning, newLesson, asking, lessonDone, lessonQuery, flip, compare,
  newDefence, defenceStep, moreDefenceHint, offersDefenceHint, pickLine, toggleFix, tests, runTests, checkSearch,
} from './logic.js';
import { CASES, newFinal, nextCase, attempt, openCode, backToPage, judge, chooseFix, caseTests, runCase, listing, moreFinalHint } from './final.js';

const ID = new URL('.', import.meta.url).pathname.split('/').at(-2);   // nome della cartella

// ---------- non modificare ----------
export async function play({ lang, done, nick, part = 0, reach = () => {} }) {   // part, reach: aggiunti dal motore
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
      try { start({ root, t: texts[lang], done, nick, part, reach, finish, signal: end.signal }); } catch (e) { reject(e); }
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
const PACE = { sent: 200, inside: 550, data: 450, out: 850, answer: 300, test: 650 };   // ms: arrivo, testo tra virgolette, lettura, uscita, risposta, prova del collaudo
const COLOR = { data: 'd', end: 'q', cmd: 'c', cut: 'x', bad: 'e' };         // pezzo della query → classe in style.css

function start({ root, t, done, nick, part: saved, reach, finish, signal }) {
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
  // Se invece è in un'altra finestra (la chat di aiuto), va lasciato lì.
  const away = () => document.activeElement !== document.body && !root.contains(document.activeElement);
  const focusOn = e => { if (!away()) (e ?? root).focus(); };
  const keepFocus = () => { if (!root.contains(document.activeElement)) focusOn(); };

  // ----- pezzi comuni -----
  const paint = (line, parts) => line.replaceChildren(...parts.map(([k, s]) => (k ? el('span', { class: COLOR[k] }, s) : s)));
  const lights = () => ['r', 'y', 'g'].map(c => el('i', { class: c, 'aria-hidden': 'true' }));
  const means = r => el('p', { class: 'means' }, el('b', {}, t.server.means), meaning(r.ast, r.ignored, t.meaning));
  const table = (cols, rows) => el('table', {}, el('tr', {}, ...cols.map(c => el('th', {}, c))), ...rows);
  const count = (n, w) => (n === 1 ? w.one : say(w.many, { n }));

  // ----- schermo: sito, server, finestre sopra -----
  const game = newGame(archive(t.titles));
  let def = null, fin = null;         // la difesa e la prova finale, quando cominciano
  const url = el('span', { class: 'url' }, t.host + t.path);
  const input = el('input', {
    'aria-label': t.site.search, placeholder: t.site.search, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', maxlength: '160',
  });
  let box = input;                    // la casella in cui finiscono i pezzi pronti
  const out = el('div', { 'aria-live': 'polite' }, el('p', { class: 'count' }, t.site.welcome));
  const log = el('div', { class: 'log', role: 'log', 'aria-label': t.server.label }, el('p', { class: 'dim' }, t.server.ready));
  const site = el('div', { class: 'win web' }, el('div', { class: 'tb' }, ...lights(), url),
    el('div', { class: 'page' },
      el('div', { class: 'sitehead' }, el('b', {}, t.site.name),
        el('form', { onsubmit: e => { e.preventDefault(); if (def) check(); else send(); } }, input, el('button', {}, t.site.go))),
      out));
  const server = el('div', { class: 'win srv' }, el('div', { class: 'tb' }, ...lights(), el('span', { class: 'name' }, t.server.title),
    el('span', { class: 'leg' }, el('span', { class: 'd' }, t.server.data), el('span', { class: 'c' }, t.server.cmd), el('span', { class: 'x' }, t.server.cut))), log);
  const over = el('div', { class: 'over' });
  const chips = el('div', { class: 'chips' });
  const clock = el('span', { class: 'clock', 'aria-hidden': 'true' });
  const irisBox = el('div', { class: 'box iris', 'aria-live': 'polite' });
  const goals = el('ol', { class: 'goals' });
  const cmdBtn = button(t.commands, () => lessons(true), { class: 'cmds' });
  const helpBtn = button(t.help, () => { if (fin) finalHelp(); else if (def) defenceHelp(); else help(); }, { class: 'help' });
  const taskIcon = el('span', { role: 'img', 'aria-label': t.notes }, '📋');
  const clearBtn = button(t.clear, () => { box.value = ''; if (mouse) box.focus(); }, { class: 'clear' });
  const part = el('h3', {}, t.mission[0]);
  const side = el('div', { class: 'box schema' }, el('h3', {}, t.tables.title),
    el('p', {}, el('code', {}, 'documents'), `: ${t.tables.documents}`), el('p', {}, el('code', {}, 'staff'), `: ${t.tables.staff}`), el('p', {}, t.tables.note));
  const desk = el('div', { class: 'desk' }, site, server, over);
  const main = el('main', {},
    el('section', { class: 'pc', 'aria-label': t.pc }, desk,
      el('div', { class: 'task' }, taskIcon, chips, clearBtn, clock)),
    el('aside', {}, irisBox, el('div', { class: 'box' }, part, goals), side));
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
    for (const w of desk.children) w.inert = !!node && w !== over;
    shownAt = performance.now();
    if (first) first.focus(); else if (mouse) box.focus(); else root.focus();
  }

  // ----- messaggi: di Iris e, nella prova finale, dei tre siti. L'ultimo pulsante è quello che continua -----
  function message(title, nodes, ...buttons) {
    cover(el('div', { class: 'chat' }, el('div', { class: 'win' }, el('div', { class: 'tb' }, ...lights(), title),
      el('div', { class: 'msgs' }, ...nodes, el('div', { class: 'row' }, ...buttons)))), buttons.at(-1));
  }
  const chat = () => message(t.chat.title, t.chat.lines.map(x => el('p', {}, say(x))),
    ...(done ? [button(t.chat.skip, () => cover(null))] : []), ...(done || saved >= 1 ? [button(t.chat.defend, defend)] : []), ...(done || saved >= 2 ? [button(t.chat.final, finale)] : []), button(t.chat.go, () => lessons(false), { class: 'go' }));
  const recap = (w, law, label, fn) => message(t.chat.title, [el('h3', {}, w.title), ...w.lines.map(x => el('p', {}, x)), el('p', { class: 'law' }, say(law))], button(label, fn, { class: 'go' }));

  // Il riquadro di Iris: che cosa è successo, la richiesta (su smartphone la missione non ci sta) e i pulsanti.
  function tell(text, step, act, good) {
    irisBox.className = `box iris${good ? ' good' : ''}`;
    irisBox.replaceChildren(el('div', { class: 'say' }, el('p', {}, el('b', {}, t.iris), say(text)), ...(step ? [el('p', { class: 'next' }, el('b', {}, `▸ ${step[0]} `), step[1])] : [])),
      ...(act.length ? [el('div', { class: 'act' }, ...act)] : []));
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
    const a = box.selectionStart ?? box.value.length, b = box.selectionEnd ?? a, before = box.value.slice(0, a);
    const glued = fin && text === '\'';     // nella prova finale l'apostrofo chiude un indirizzo: uno spazio in mezzo lo cambierebbe
    box.setRangeText((before && !/\s$/.test(before) && !glued ? ' ' : '') + text, a, b, 'end');
    if (mouse) box.focus();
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
    tell(text, g && [`${n + 1}/${GOALS.length}`, hinting ? `${w.text}.` : say(w.how)], act, good);
    chips.replaceChildren(...(g ?? GOALS.at(-1)).chips.map(c => button([el('code', {}, say(c)), el('small', {}, t.chips[c])], () => insert(say(c)))));
    helpBtn.disabled = !g;
    keepFocus();
  }

  // ----- registro del server -----
  function record(title) {
    const entry = el('div', { class: 'ent' }, el('div', { class: 'dim' }, title));
    log.append(entry);
    const follow = () => { log.scrollTop = entry.offsetTop - 6; };
    follow();
    return { entry, follow };
  }
  // Scrive la query: prima il testo tutto tra le virgolette, come vorrebbe il sito; poi si chiude e il resto esce.
  async function writeQuery({ entry, follow }, r, slow) {
    const line = el('div', { class: 'sql' });
    entry.append(line);
    if (slow && !r.asData && !still) {
      paint(line, r.typed);
      follow();
      await pause(PACE.inside);
      line.classList.add('burst');
    }
    paint(line, r.parts);
    line.querySelector('.q')?.setAttribute('data-end', t.server.end);
    for (const v of r.values) entry.append(el('div', { class: 'sql param' }, t.defence.log.value, el('span', { class: 'd' }, v)));
    follow();
  }
  const failed = r => el('div', { class: 'bad' }, say(t.server.error, { x: r.error }));
  const results = r => table(r.cols, r.rows.map(x => el('tr', { class: !fin && leaked(x, game.db) ? 'leak' : '' }, ...x.map(v => el('td', {}, v === null ? 'NULL' : String(v))))));

  // Una richiesta a una pagina, dall'indirizzo in alto alla risposta. page: { url, out, host, inputs, view }, path: indirizzo nel registro.
  async function visit(r, page, path, verb, after) {
    busy = true;
    for (const x of page.inputs) x.value = '';      // le caselle ripartono vuote: ogni volta lo schema si riscrive da capo
    if (mouse) box.focus();
    page.url.textContent = page.host + path;
    page.out.replaceChildren(el('p', { class: 'count' }, t.site.loading));
    const place = record(`${new Date().toTimeString().slice(0, 8)}  ${verb} ${path}`), { entry, follow } = place;
    await pause(PACE.sent);
    await writeQuery(place, r, true);
    await pause(r.asData ? PACE.data : PACE.out);
    if (r.error) entry.append(failed(r));
    else entry.append(means(r), ...(r.rows.length ? [results(r)] : []), el('div', { class: 'ok' }, count(r.rows.length, t.server)));
    follow();
    await pause(PACE.answer);
    page.out.replaceChildren(...(r.error ? [el('p', { class: 'err' }, el('b', {}, t.site.broken), !fin && def?.fixes.includes('hide') ? t.defence.log.oops : say(t.site.said, { x: r.error }))] : page.view(r)));
    hinting = false;
    after(r);
    busy = false;
  }
  const encoded = x => encodeURIComponent(x).replace(/%20/g, '+').replace(/'/g, '%27');
  const found = rows => el('ul', { class: 'res' }, ...rows.map(x => el('li', {}, String(x[0] ?? ''), ...(x.length > 1 ? [el('span', {}, ` · ${x[1] ?? ''}`)] : []))));
  const archivePage = { url, out, host: t.host, inputs: [input],
    view: r => [el('p', { class: 'count' }, count(r.rows.length, t.site) + (r.text ? say(t.site.about, { x: r.text }) : '')), found(r.rows)] };

  // Una ricerca dal sito di Iris. ask: esegue la ricerca con le regole della parte in corso.
  function browse(ask, after) {
    if (busy) return;
    const r = ask(input.value);
    visit(r, archivePage, `${t.path}?q=${encoded(r.text)}`, 'GET', after);
  }
  const send = () => browse(x => search(game, x), r => panel(r.fresh >= 0 ? t.goals[GOALS[r.fresh].id].done : t.why[r.why], r.fresh >= 0));

  const ending = () => recap(t.end, t.end.law, t.end.go, defend);

  // ----- la difesa: il codice della ricerca prende il posto del sito -----
  const D = t.defence;
  const lines = el('ol', { class: 'lines' });
  const codeName = el('span', {}, D.code);
  const code = el('div', { class: 'win code' }, el('div', { class: 'tb' }, ...lights(), codeName), lines);
  const plain = t.titles[UNION_TITLE];
  let tried = null;                   // riga toccata per sbaglio

  // Comincia un'altra parte: PC pulito, titolo della missione nuovo.
  function setOut(n) {
    hinting = false;
    input.value = '';
    part.textContent = t.mission[n];
    main.classList.add('defence');
    side.className = 'box board';
    cmdBtn.remove();                  // l'allenamento riguarda i comandi dell'attacco
    log.replaceChildren(el('p', { class: 'dim' }, t.server.ready));
  }
  // La finestra in alto: un sito o il codice.
  const showTop = w => { if (!w.isConnected) { desk.firstElementChild.replaceWith(w); w.inert = false; } };

  function defend() {
    if (!(saved >= 1)) reach(saved = 1);
    def = newDefence(game);
    setOut(1);
    drawDefence(D.start);
    cover(null);
    (lines.querySelector('button') ?? root).focus();
  }

  // rows: { code, note, kind }. Con pick le righe si possono scegliere.
  function drawLines(rows, pick) {
    lines.replaceChildren(...rows.map((x, i) => {
      const inner = [el('i', { 'aria-hidden': 'true' }, String(i + 1)), el('span', {}, el('code', {}, x.code), ...(x.note ? [el('small', {}, x.note)] : []))];
      return el('li', { class: x.kind ?? '' }, pick ? button(inner, () => {
        const right = pick(i);
        ((right ? chips.querySelector('button') : lines.querySelectorAll('button')[i]) ?? root).focus();
      }) : el('div', {}, ...inner));
    }));
  }
  const marked = (x, note) => ({ code: x.code, note: (x.fixed ? '✓ ' : x.flaw ? '⚠ ' : '') + note, kind: x.fixed ? 'fixed' : x.flaw ? 'flaw' : '' });

  function drawCode(finding) {
    const list = source(def.fixes);
    if (!finding) { drawLines(list.map(x => marked({ ...x, flaw: x.id === FLAW }, (x.fixed ? D.fixedLines : D.lines)[x.id]))); lines.scrollTop = (lines.querySelector('.flaw, .fixed')?.offsetTop ?? 0) - lines.offsetTop - 4; return; }
    drawLines(list.map(x => ({ code: x.code, note: tried === x.id && `✗ ${D.lines[x.id]}` })), i => {
      const { id } = list[i], right = pickLine(def, id);
      tried = right ? null : id;
      hinting = false;
      drawDefence(right ? D.goals.line.done : D.wrong[id], right);
      return right;
    });
  }

  // list: { name, attack, ok }, ok = undefined se la prova non è ancora partita.
  const drawTests = (list, broken = D.broken) => side.replaceChildren(el('h3', {}, D.board), el('ul', {}, ...list.map(x => el('li', { class: x.ok === undefined ? '' : x.ok ? 'yes' : 'no' }, x.name,
    el('b', {}, x.ok === undefined ? D.wait : x.attack ? (x.ok ? D.stopped : D.passes) : x.ok ? D.works : broken)))));
  const drawBoard = () => drawTests(tests(def, plain).map(x => ({ name: D.tests[x.id], attack: x.attack, ok: def.results?.find(y => y.id === x.id)?.ok })));
  // Un pulsante che accende una correzione. w: { name, off }.
  const fixButton = (w, on, fn) => button([el('b', {}, (on ? D.lit : D.unlit) + w.name), el('small', {}, w.off)], fn, { class: `fix${on ? ' on' : ''}`, 'aria-pressed': on });

  // Pulsanti in basso: correzioni e collaudo, oppure la previsione, oppure il pezzo pronto per la ricerca.
  function drawTools(step) {
    const fixing = step === 'close' || step === 'limit' || !step, betting = step === 'check' && def.bet === null;
    taskIcon.hidden = clearBtn.hidden = step !== 'check' || betting;
    if (step === 'line') chips.replaceChildren();
    else if (betting) {
      chips.replaceChildren(...D.guesses.map((x, i) => button(x, () => { def.bet = i; drawDefence(`${D.said}${x}.`); if (mouse) input.focus(); }, { class: 'opt' })));
    } else if (!fixing) chips.replaceChildren(button([el('code', {}, D.search), el('small', {}, t.chips['{word}'])], () => insert(D.search)));
    else {
      chips.replaceChildren(...FIXES.map(f => {
        const on = def.fixes.includes(f);
        return fixButton(D.fixes[f], on, () => {
          if (busy) return;
          toggleFix(def, f);
          hinting = false;
          drawDefence(def.fixes.includes(f) ? D.fixes[f].on : D.off);
          chips.querySelectorAll('button')[FIXES.indexOf(f)].focus();
        });
      }), button(D.run, relaunch, { class: 'go run' }));
    }
  }

  function drawDefence(text, good) {
    const step = defenceStep(def), betting = step === 'check' && def.bet === null, act = [];
    const w = step && D.goals[step], how = w && (betting ? w.guess : w.how);
    goals.replaceChildren(...DEFENCE.map((id, i) => el('li', { class: i < def.step ? 'done' : i === def.step ? 'now' : '' },
      el('i', {}, i < def.step ? '✓' : String(i + 1)), el('span', {}, D.goals[id].text, ...(id === step ? [el('small', { class: 'how' }, how)] : [])))));
    if (hinting && step) {
      text = w.hints[def.hint - 1];
      if (def.hint < w.hints.length) act.push(button(t.hint.more, () => { moreDefenceHint(def); drawDefence(); }, { class: 'use' }));
    } else {
      last = text ?? last;
      text = last;
      if (offersDefenceHint(def)) act.push(button(t.hint.offer, defenceHelp, { class: 'use' }));
    }
    if (!step) act.push(button(D.end.next, () => recap(D.end, D.end.bye, D.end.go, finale), { class: 'go' }));
    tell(text, step && [`${def.step + 1}/${DEFENCE.length}`, hinting ? `${w.text}.` : how], act, good);
    helpBtn.disabled = !step;
    // La ricerca si prova dal sito, il resto si fa sul codice.
    showTop(step === 'check' ? site : code);
    main.classList.toggle('finding', step === 'line');
    if (step !== 'check') drawCode(step === 'line');
    drawBoard();
    drawTools(step);
    keepFocus();
  }
  function defenceHelp() { if (busy || !defenceStep(def)) return; if (!def.hint) moreDefenceHint(def); hinting = true; drawDefence(); }

  // Il collaudo: ogni prova si vede nel registro, con la sua query e il suo esito. Alla fine mostra la prima prova fallita.
  async function replay(list, name, outcome) {
    busy = true;
    chips.querySelectorAll('button').forEach(b => { b.disabled = true; });
    root.focus();
    log.replaceChildren();
    let first = null;
    for (const x of list) {
      const place = record(say(D.log.test, { x: name(x) })), { entry, follow } = place;
      if (x.r.refused) entry.append(el('div', { class: 'sql' }, el('span', { class: 'd' }, x.r.text)), el('div', { class: 'dim' }, D.log.refused));
      else {
        await writeQuery(place, x.r, false);
        entry.append(x.r.error ? failed(x.r) : means(x.r));
      }
      entry.append(el('div', { class: x.ok ? 'ok' : 'bad' }, outcome(x)));
      follow();
      if (!x.ok) first ??= follow;
      await pause(PACE.test);
    }
    first?.();
    hinting = false;
    busy = false;
  }

  async function relaunch() {
    if (busy) return;
    const closing = defenceStep(def) === 'close', verdict = runTests(def, plain), good = verdict === 'closed' || verdict === 'limited';
    await replay(def.results, x => D.tests[x.id], x => {
      const names = [...new Set(x.out.map(row => String(x.id === 'reserved' || x.id === 'other' ? row[0] : row.find(v => /@/.test(v)) ?? row[0])))];
      return x.attack ? (x.ok ? D.log.stopped : say(D.log.passes, { x: names.join(', ') })) : x.ok ? D.log.works : D.log.broken;
    });
    if (good && closing) log.scrollTop = 0;
    drawDefence(good ? D.goals[verdict === 'closed' ? 'close' : 'limit'].done : D.verdicts[verdict], good);
    focusOn(defenceStep(def) ? chips.querySelector(good ? 'button' : '.run') : irisBox.querySelector('.go'));
  }

  const check = () => {
    if (def.bet === null) return;     // prima la previsione
    browse(x => checkSearch(def, x, t.titles[APOSTROPHE]), r => {
      drawDefence(r.found ? (r.guessed ? D.right : D.wrongBet) + D.goals.check.done : D.retry, r.found);
      if (r.found) focusOn(chips.querySelector('button'));
    });
  };

  // ----- la prova finale: tre pagine di altri siti. Si prova la pagina, si dà un verdetto, si corregge -----
  const F = t.final;
  let shopfront = null;               // la pagina del caso in corso

  function finale() {
    if (!(saved >= 2)) reach(saved = 2);
    fin = newFinal(Object.fromEntries(CASES.map(c => [c.id, F.cases[c.id].titles])));
    openCase();
  }
  function openCase() {
    if (!nextCase(fin)) {
      recap({ title: F.end.title, lines: CASES.map(c => F.cases[c.id].lesson) }, F.end.bye, t.end.close, () => finish(true));
      return;
    }
    const w = F.cases[fin.c.id];
    setOut(2);
    tried = null;
    log.replaceChildren(el('p', { class: 'dim' }, say(F.ready, { x: Object.keys(w.tables).join(', ') })));
    codeName.textContent = `${fin.c.file} · ${w.code}`;
    shopfront = casePage(fin.c, w);
    drawFinal(say(w.story.at(-1)));
    message(w.from, [el('h3', {}, w.name), ...w.story.map(x => el('p', {}, say(x)))], button(F.open, () => cover(null), { class: 'go' }));
  }

  // La pagina di un sito: i campi del caso e, se ci sono, i pulsanti che fanno la stessa richiesta.
  function casePage(c, w) {
    const place = el('span', { class: 'url' }, w.host + w.path), answer = el('div', { 'aria-live': 'polite' }, el('p', { class: 'count' }, w.welcome));
    const inputs = c.fields.map(f => el('input', { 'aria-label': w.fields[f], placeholder: w.fields[f], name: f, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', maxlength: '160', onfocus: e => { box = e.target; } }));
    box = inputs[0];
    const page = { url: place, out: answer, host: w.host, inputs, view: r => {
      if (c.post) return [el('p', { class: r.rows.length ? 'count in' : 'count' }, r.rows.length ? say(w.yes, { x: r.rows[0][0] }) : w.no)];
      const n = r.rows.length;
      return [el('p', { class: 'count' }, n === 0 ? w.no : n === 1 ? w.yes : say(w.many, { n })), found(r.rows.map(x => (w.sorts ? [x[0], `${x[1]} €`] : x)))];
    } };
    const ask = typed => {
      if (busy) return;
      const r = attempt(fin, typed), path = c.post ? w.path : w.path + encoded(typed[c.fields[0]]);
      visit(r, page, path, c.post ? 'POST' : 'GET', () => drawFinal(r.ok ? w.tried : say(w.why[r.why], { x: r.rows?.[0]?.[0] }), r.ok));
    };
    page.node = el('div', { class: `win web ${c.id}` }, el('div', { class: 'tb' }, ...lights(), place),
      el('div', { class: 'page' }, el('div', { class: 'sitehead' }, el('b', {}, w.site),
        el('form', { onsubmit: e => { e.preventDefault(); ask(Object.fromEntries(inputs.map(x => [x.name, x.value]))); } },
          ...(w.sorts ? [el('code', {}, w.path.slice(1))] : []), ...inputs, el('button', {}, w.go))),
      ...(w.sorts ? [el('div', { class: 'sorts' }, ...Object.entries(w.sorts).map(([k, name]) => button(name, () => ask({ [c.fields[0]]: k }))))] : []),
      answer));
    return page;
  }

  function drawFinal(text, good) {
    const { c, step } = fin, w = F.cases[c.id], how = { try: w.try, judge: F.judge, fix: F.fix, done: F.solved }[step], act = [];
    const hints = w.hints[step];
    goals.replaceChildren(...CASES.map((x, i) => el('li', { class: i < fin.i || (i === fin.i && step === 'done') ? 'done' : i === fin.i ? 'now' : '' },
      el('i', {}, i < fin.i || (i === fin.i && step === 'done') ? '✓' : String(i + 1)), el('span', {}, F.cases[x.id].name, ...(i === fin.i ? [el('small', { class: 'how' }, how)] : [])))));
    if (hinting && hints) {
      text = hints[fin.hint - 1];
      if (fin.hint < hints.length) act.push(button(t.hint.more, () => { moreFinalHint(fin); drawFinal(); }, { class: 'use' }));
    } else {
      last = text ?? last;
      text = last;
      if (hints && fin.misses >= OFFER_AFTER) act.push(button(t.hint.offer, finalHelp, { class: 'use' }));
    }
    if (step === 'try' && fin.ready) act.push(button(F.code, () => { if (busy) return; openCode(fin); hinting = false; drawFinal(F.judging); lines.querySelector('button').focus(); }, { class: 'go' }));
    if (step === 'done') act.push(button(fin.i === CASES.length - 1 ? F.last : F.next, openCase, { class: 'go' }));
    tell(text, step !== 'done' && [`${fin.i + 1}/${CASES.length}`, hinting ? `${w.name}.` : how], act, good);
    helpBtn.disabled = !hints;
    showTop(step === 'try' ? shopfront.node : code);
    main.classList.remove('finding');
    main.classList.toggle('judging', step === 'judge');
    if (step === 'fix' || (step === 'done' && c.flaw)) drawTests(caseTests(fin).map(x => ({ name: w.tests[x.id].name, attack: x.attack, ok: fin.results?.find(y => y.id === x.id)?.ok })), F.broken);
    else {
      side.replaceChildren(el('h3', {}, t.tables.title), ...Object.entries(w.tables).map(([k, x]) => el('p', { class: 'cols' }, el('code', {}, k), `: ${x}`)), ...(w.note ? [el('p', { class: 'cols' }, w.note)] : []));
    }
    if (step !== 'try') {
      const list = listing(c, fin.fix);
      drawLines(step === 'judge' ? list.map(x => ({ code: x.code, note: tried === x.id && `✗ ${F.lines[x.note]}` })) : list.map(x => marked(x, F.lines[x.note])),
        step === 'judge' && (i => verdict(list[i].id)));
    }
    drawChoices(step, w);
    keepFocus();
  }

  function verdict(id) {
    const right = judge(fin, id), w = F.cases[fin.c.id];
    tried = right ? null : id;
    hinting = false;
    drawFinal(right ? w.found : w.wrong[id], right);
    if (right && fin.step === 'done') irisBox.querySelector('.go').focus();
    return right;
  }

  // In basso: pezzi pronti, verdetto o correzioni.
  function drawChoices(step, w) {
    taskIcon.hidden = clearBtn.hidden = step !== 'try';
    if (step === 'try') chips.replaceChildren(...fin.c.chips.map(x => button([el('code', {}, x), el('small', {}, t.chips[x])], () => insert(x))));
    else if (step === 'judge') {
      chips.replaceChildren(button(F.fine, () => { if (!verdict('fine')) chips.querySelector('button').focus(); }, { class: 'opt fine' }),
        button(F.back, () => { backToPage(fin); tried = null; hinting = false; drawFinal(F.again); if (mouse) box.focus(); }, { class: 'opt' }));
    } else if (step === 'fix') {
      chips.replaceChildren(...fin.c.fixes.map((f, i) => fixButton(w.fixes[f], fin.fix === f, () => {
        if (busy) return;
        chooseFix(fin, f);
        hinting = false;
        drawFinal(fin.fix ? w.fixes[f].on : D.off);
        chips.querySelectorAll('button')[i].focus();
      })), button(D.run, retest, { class: 'go run' }));
    } else chips.replaceChildren();
  }

  async function retest() {
    if (busy) return;
    const w = F.cases[fin.c.id], good = runCase(fin);
    await replay(fin.results, x => w.tests[x.id].name, x => (x.ok ? '✓ ' : '✗ ') + w.tests[x.id][x.hit ? 'hit' : 'miss']);
    drawFinal(good ? w.solved : fin.fix ? w.fixes[fin.fix].bad : F.none, good);
    focusOn(good ? irisBox.querySelector('.go') : chips.querySelector('.run'));
  }
  function finalHelp() { if (busy || !F.cases[fin.c.id].hints[fin.step]) return; if (!fin.hint) moreFinalHint(fin); hinting = true; drawFinal(); }

  panel(t.start);
  chat();
}
