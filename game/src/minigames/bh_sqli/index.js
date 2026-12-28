// Finestra dell'attività. Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// Attività bh_sqli (SQL injection): un PC con il sito di prova e il registro del suo server. Specifica: docs/blackhat_sqli.md
import texts from './texts.js';
import { GOALS, LESSONS, LINE, MARK, VALUE, DEFENCE, archive, shop } from './data.js';
import { run } from './sql.js';
import {
  newGame, current, search, leaked, offersHint, moreHint, HINTS, meaning, newLesson, asking, lessonDone, lessonQuery, flip, compare,
  respond, newDefence, defenceStep, repairing, repair, retry, DEFENCE_HINTS, moreDefenceHint, offersDefenceHint,
} from './logic.js';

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
const PACE = { sent: 200, inside: 550, data: 450, out: 850, answer: 300 };   // ms: arrivo, testo tra virgolette, lettura, uscita, risposta
const COLOR = { data: 'd', end: 'q', cmd: 'c', cut: 'x', bad: 'e' };         // pezzo della query → classe in style.css

function start({ root, t, done, nick, part: saved, reach, finish, signal }) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = matchMedia('(hover: hover)').matches;   // con il tocco il focus aprirebbe la tastiera sopra il gioco
  const words = { nick, word: t.word, luna: t.lesson.luna };
  const say = (text, vars) => fill(text, { ...words, ...vars });
  let shownAt = -GUARD;
  // Il doppio clic vale una volta sola, un pulsante già tolto non vale più; un clic veloce su un altro pulsante funziona subito.
  const button = (content, fn, attrs = {}) => el('button', {
    type: 'button', ...attrs, onclick: e => { if (e.detail < 2 && e.currentTarget.isConnected && performance.now() - shownAt >= GUARD) fn(e); },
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
  const count = (n, w) => (n === 1 ? w.one : say((!n && w.none) || w.many, { n }));

  // ----- schermo: sito, server, finestre sopra -----
  const game = newGame(archive(t.titles));
  let def = null;                     // la difesa, quando comincia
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
        el('form', { onsubmit: e => { e.preventDefault(); if (def) again(); else send(); } }, input, el('button', {}, t.site.go))),
      out));
  const server = el('div', { class: 'win srv' }, el('div', { class: 'tb' }, ...lights(), el('span', { class: 'name' }, t.server.title),
    el('span', { class: 'leg' }, el('span', { class: 'd' }, t.server.data), el('span', { class: 'c' }, t.server.cmd), el('span', { class: 'x' }, t.server.cut))), log);
  const over = el('div', { class: 'over' });
  const chips = el('div', { class: 'chips' });
  const clock = el('span', { class: 'clock', 'aria-hidden': 'true' });
  const irisBox = el('div', { class: 'box iris', 'aria-live': 'polite' });
  const goals = el('ol', { class: 'goals' });
  const cmdBtn = button(t.commands, () => lessons(true), { class: 'cmds' });
  const helpBtn = button(t.help, () => { if (def) defenceHelp(); else help(); }, { class: 'help' });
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

  // ----- messaggi di Franklin. L'ultimo pulsante è quello che continua -----
  function message(title, nodes, ...buttons) {
    cover(el('div', { class: 'chat' }, el('div', { class: 'win' }, el('div', { class: 'tb' }, ...lights(), title),
      el('div', { class: 'msgs' }, ...nodes, el('div', { class: 'row' }, ...buttons)))), buttons.at(-1));
  }
  const chat = () => message(t.chat.title, t.chat.lines.map(x => el('p', {}, say(x))),
    ...(done ? [button(t.chat.skip, () => cover(null))] : []), ...(done || saved >= 1 ? [button(t.chat.defend, defend)] : []), button(t.chat.go, () => lessons(false), { class: 'go' }));
  const recap = (w, law, label, fn) => message(t.chat.title, [el('h3', {}, w.title), ...w.lines.map(x => el('p', {}, x)), el('p', { class: 'law' }, say(law))], button(label, fn, { class: 'go' }));

  // Il riquadro di Franklin: che cosa è successo, la richiesta (su smartphone la missione non ci sta) e i pulsanti.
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
    box.setRangeText((before && !/\s$/.test(before) ? ' ' : '') + text, a, b, 'end');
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
    for (const v of r.values) entry.append(el('div', { class: 'sql param' }, t.defence.value, el('span', { class: 'd' }, v)));
    follow();
  }
  const failed = r => el('div', { class: 'bad' }, say(t.server.error, { x: r.error }));
  const results = r => table(r.cols, r.rows.map(x => el('tr', { class: leaked(x, game.db) ? 'leak' : '' }, ...x.map(v => el('td', {}, v === null ? 'NULL' : String(v))))));
  const reply = r => (r.error ? [failed(r)] : [means(r), ...(r.rows.length ? [results(r)] : []), el('div', { class: 'ok' }, count(r.rows.length, t.server))]);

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
    entry.append(...reply(r));
    follow();
    await pause(PACE.answer);
    page.out.replaceChildren(...(r.error ? [el('p', { class: 'err' }, el('b', {}, t.site.broken), say(t.site.said, { x: r.error }))] : page.view(r)));
    hinting = false;
    after(r);
    busy = false;
  }
  const encoded = x => encodeURIComponent(x).replace(/%20/g, '+').replace(/'/g, '%27');
  const found = rows => el('ul', { class: 'res' }, ...rows.map(x => el('li', {}, String(x[0] ?? ''), ...(x.length > 1 ? [el('span', {}, ` · ${x[1] ?? ''}`)] : []))));
  const archivePage = { url, out, host: t.host, inputs: [input],
    view: r => [el('p', { class: 'count' }, count(r.rows.length, t.site) + (r.text ? say(t.site.about, { x: r.text }) : '')), found(r.rows)] };

  // Una ricerca dal sito di Boreale. ask: esegue la ricerca con le regole della parte in corso.
  function browse(ask, after) {
    if (busy) return;
    const r = ask(input.value);
    visit(r, archivePage, `${t.path}?q=${encoded(r.text)}`, 'GET', after);
  }
  const send = () => browse(x => search(game, x), r => panel(r.fresh >= 0 ? t.goals[GOALS[r.fresh].id].done : t.why[r.why], r.fresh >= 0));

  const ending = () => recap(t.end, t.end.law, t.end.go, defend);

  // ----- la difesa: la riga della ricerca prende il posto del sito, poi si torna sul sito riparato -----
  const D = t.defence;
  const slot = el('div', { class: 'slot' }), apart = el('div', { class: 'slot' });
  const code = el('div', { class: 'win code' }, el('div', { class: 'tb' }, ...lights(), D.code),
    el('div', { class: 'fixer' }, el('h4', {}, D.rows.query), slot, el('h4', {}, D.rows.apart), apart));
  let onSite = false;                 // riparata la riga, si va sul sito con un pulsante: prima la si guarda
  const pieceText = x => fill(x, { text: D.piece });

  function defend() {
    if (!(saved >= 1)) reach(saved = 1);
    def = newDefence(game);
    hinting = false;
    input.value = '';
    url.textContent = t.host + t.path;     // sulla pagina non devono restare i dati usciti con l'attacco
    out.replaceChildren(el('p', { class: 'count' }, t.site.welcome));
    part.textContent = t.mission[1];
    main.classList.add('defence');
    side.hidden = true;
    cmdBtn.remove();                  // l'allenamento riguarda i comandi dell'attacco
    site.replaceWith(code);
    // Nel registro resta l'attacco di prima: è il confronto con quello che succede dopo la riparazione.
    const old = respond(def.used.reserved, def.db), place = record(D.before);
    log.replaceChildren(place.entry);
    writeQuery(place, old, false);
    place.entry.append(...reply(old));
    log.scrollTop = 0;
    drawDefence(D.start);
    cover(null);
    (slot.querySelector('button') ?? root).focus();
  }

  function move(piece) {
    const { state } = repairing(def), right = repair(def, piece);
    hinting = false;
    drawDefence(right ? D.moves[state] : D.wrong[piece], right);
    if (right) focusOn(chips.querySelector('button'));
  }

  // La riga: finché il testo è incollato i tre pezzi si scelgono, poi si riempiono i posti vuoti.
  function drawLine() {
    const { state } = repairing(def) ?? {}, pasted = state === 'pasted';
    const piece = (id, text) => (pasted ? button(text, () => move(id), { class: `piece ${id}` }) : el('span', { class: `piece ${id}` }, text));
    const hole = () => el('span', { class: 'piece hole' }, D.empty);
    slot.replaceChildren(piece('start', LINE.start), pasted ? piece('text', pieceText(LINE.text)) : state === 'empty' ? hole() : el('span', { class: 'piece mark' }, MARK), piece('end', LINE.end));
    apart.replaceChildren(...(state === 'open' ? [D.value, hole()] : state ? [el('span', { class: 'none' }, D.nothing)] : [D.value, el('span', { class: 'piece text' }, pieceText(VALUE))]));
  }

  // I pulsanti in basso: i pezzi per la riga, poi il testo già pronto da cercare.
  function drawTools(step) {
    taskIcon.hidden = clearBtn.hidden = !onSite || !step;
    const ready = { reserved: [def.used.reserved, D.again], emails: [def.used.emails, D.again], isle: [D.search, t.chips['{word}']] }[step];
    const chip = (text, note, fn, cls) => button([el('code', {}, text), el('small', {}, note)], fn, { class: cls });
    if (repairing(def)) chips.replaceChildren(...repairing(def).offer.map(id => chip(id === 'mark' ? MARK : D.piece, D.offer[id], () => move(id), 'pick')));
    else if (!onSite) chips.replaceChildren(button(D.toSite, () => { onSite = true; hinting = false; code.replaceWith(site); site.inert = false; drawDefence(D.ready); if (mouse) input.focus(); else focusOn(); }, { class: 'go' }));
    else chips.replaceChildren(...(ready ? [chip(ready[0], ready[1], () => { input.value = ready[0]; if (mouse) input.focus(); }, 'long')] : []));
  }

  function drawDefence(text, good) {
    const step = defenceStep(def), at = repairing(def)?.state ?? (onSite ? step : 'site'), act = [];
    goals.replaceChildren(...DEFENCE.map(({ id }, i) => {
      const got = def.got[i], now = id === step;
      return el('li', { class: got ? 'done' : now ? 'now' : '' }, el('i', {}, got ? '✓' : String(i + 1)), el('span', {}, D.goals[id],
        ...(got ? [el('small', {}, D.got[id])] : now ? [el('small', { class: 'how' }, D.how[at])] : [])));
    }));
    if (hinting && step) {
      text = D.hints[at][def.hint - 1];
      if (def.hint < DEFENCE_HINTS) act.push(button(t.hint.more, () => { moreDefenceHint(def); drawDefence(); }, { class: 'use' }));
    } else {
      last = text ?? last;
      text = last;
      if (at !== 'site' && offersDefenceHint(def)) act.push(button(t.hint.offer, defenceHelp, { class: 'use' }));
    }
    if (!step) act.push(button(D.end.next, () => recap(D.end, D.end.bye, t.end.close, () => finish(true)), { class: 'go' }));
    tell(text, step && [`${DEFENCE.findIndex(x => x.id === step) + 1}/${DEFENCE.length}`, D.how[at]], act, good);
    helpBtn.disabled = !step || at === 'site';
    drawLine();
    drawTools(step);
    keepFocus();
  }
  function defenceHelp() { if (busy || !defenceStep(def)) return; if (!def.hint) moreDefenceHint(def); hinting = true; drawDefence(); }

  const again = () => browse(x => retry(def, x), r => {
    const got = DEFENCE[r.fresh];
    drawDefence(got ? D.done[got.id] : r.text.trim() ? D.retry : t.why.empty, !!got);
    if (!defenceStep(def)) focusOn(irisBox.querySelector('.go'));
  });

  panel(t.start);
  chat();
}
