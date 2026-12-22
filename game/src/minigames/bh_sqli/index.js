// Finestra dell'attività. Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// Attività bh_sqli (SQL injection), livello 1. Specifica: docs/blackhat_sqli.md
import texts from './texts.js';
import {
  newGame, step, isAfter, place, score, choose, login, pick, assign, next, canSolve, requestHint, tiles, isParam, password, query, database,
} from './logic.js';
import { SITE, USER, ROWS, STAGES, OPTIONS, FIELDS } from './data.js';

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
const GUARD = 300;         // ms in cui si ignorano i clic dopo un cambio di scheda (tutorial, riepilogo)
const HIDDEN_PW = '••••••';

// Come el, ma per gli elementi SVG (disegni decorativi).
function svg(tag, attrs = {}, ...children) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...children);
  return e;
}
const cylinder = (x, y, w, h) => svg('g', {},
  svg('path', { d: `M${x} ${y} v${h} a${w / 2} 9 0 0 0 ${w} 0 v${-h}`, class: 'p-box' }),
  svg('ellipse', { cx: x + w / 2, cy: y, rx: w / 2, ry: 9, class: 'p-top' }),
  ...[1, 2].map(i => svg('path', { d: `M${x} ${y + (h * i) / 3} a${w / 2} 9 0 0 0 ${w} 0`, class: 'p-ring' })));

// Disegni del tutorial: sito e database, autorizzazione, tessere.
const PICTURES = [
  () => svg('svg', { viewBox: '0 0 220 110', 'aria-hidden': 'true' },
    svg('rect', { x: 8, y: 20, width: 74, height: 66, rx: 6, class: 'p-box' }),
    svg('path', { d: 'M8 34 H82', class: 'p-ring' }),
    svg('rect', { x: 18, y: 44, width: 54, height: 10, rx: 2, class: 'p-field' }),
    svg('rect', { x: 18, y: 62, width: 30, height: 12, rx: 3, class: 'p-btn' }),
    svg('path', { d: 'M90 44 H138 l-7 -5 m7 5 l-7 5', class: 'p-go' }),
    svg('path', { d: 'M138 68 H90 l7 -5 m-7 5 l7 5', class: 'p-back' }),
    cylinder(148, 28, 62, 54)),
  () => svg('svg', { viewBox: '0 0 220 110', 'aria-hidden': 'true' },
    svg('rect', { x: 66, y: 6, width: 88, height: 98, rx: 5, class: 'p-box' }),
    ...[24, 36, 48].map((y, i) => svg('path', { d: `M78 ${y} H${[142, 130, 138][i]}`, class: 'p-ring' })),
    svg('circle', { cx: 132, cy: 80, r: 14, class: 'p-seal' }),
    svg('path', { d: 'M125 80 l5 6 l9 -11', class: 'p-tick' }),
    svg('path', { d: 'M78 86 q8 -12 14 0 t16 -4', class: 'p-go' })),
  () => svg('svg', { viewBox: '0 0 220 110', 'aria-hidden': 'true' },
    svg('rect', { x: 20, y: 14, width: 180, height: 34, rx: 6, class: 'p-field' }),
    svg('rect', { x: 28, y: 20, width: 46, height: 22, rx: 4, class: 'p-data' }),
    svg('rect', { x: 80, y: 20, width: 70, height: 22, rx: 4, class: 'p-cmd' }),
    ...[24, 84, 144].map((x, i) => svg('rect', { x, y: 66, width: 52, height: 28, rx: 6, class: i === 1 ? 'p-cmd' : 'p-data' })),
    svg('path', { d: 'M110 62 V50 l-5 6 m5 -6 l5 6', class: 'p-go' })),
];

function start({ root, t, done, nick, finish, signal }) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) root.classList.add('reduced');
  // Il doppio clic e l'Invio tenuto premuto valgono una volta sola. Durante il gioco non c'è nessuna attesa:
  // un clic veloce su un altro pulsante funziona subito.
  let shownAt = -GUARD;
  const button = (content, fn, attrs = {}) => el('button', {
    type: 'button', ...attrs, onclick: e => { if (e.detail < 2 && performance.now() - shownAt >= GUARD) fn(e); },
  }, ...[content].flat());
  root.addEventListener('keydown', e => { if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); });

  // Il Tab gira dentro la finestra: fuori, i tasti arriverebbero al motore.
  root.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const all = [...root.querySelectorAll('button:not(:disabled)')].filter(b => b.offsetParent);
    const at = all.indexOf(document.activeElement);
    if (e.shiftKey ? at <= 0 : at === all.length - 1) { e.preventDefault(); all.at(e.shiftKey ? -1 : 0)?.focus(); }
  });

  // ----- intestazione -----
  let onHint = () => {};
  const scorePill = el('div', { class: 'pill', hidden: '' });
  const hintBtn = button(t.hint, () => onHint(), { class: 'hint-btn', hidden: '' });
  const body = el('div', { class: 'body' });
  root.append(
    el('header', {},
      el('div', { class: 'logo', 'aria-hidden': 'true' }, 'DB'),
      el('div', { class: 'heading' }, el('small', {}, t.place), el('h2', {}, t.title)),
      el('div', { class: 'actions' }, scorePill, hintBtn,
        el('button', { type: 'button', class: 'exit', onclick: () => finish(false) }, t.exit))),
    body);

  const show = (...nodes) => {
    body.replaceChildren(...nodes);
    body.classList.remove('play');
    body.scrollTop = 0;
    shownAt = performance.now();
    root.focus();
  };

  // ----- tutorial: 3 schede, saltabile se già completata -----
  const tutorial = i => {
    const page = t.tutorial[i];
    const last = i === t.tutorial.length - 1;
    show(el('div', { class: 'card tut' },
      el('div', { class: 'pic' }, PICTURES[i]()),
      el('div', { class: 'talk' },
        el('p', { class: 'who' }, el('span', { class: 'avatar', 'aria-hidden': 'true' }, '◉'), t.mentor),
        el('h3', {}, page.title),
        el('p', {}, fill(page.text, { nick })),
        el('div', { class: 'actions' },
          el('span', { class: 'dots', 'aria-hidden': 'true' }, ...t.tutorial.map((_, j) => el('i', { class: j === i ? 'on' : '' }))),
          button(last ? t.begin : t.next, () => (last ? game() : tutorial(i + 1)), { class: 'primary' }),
          ...(done && !last ? [button(t.skip, game)] : [])))));
  };

  // ----- mini lezione e livello 1 -----
  function game() {
    const g = newGame();
    let feedback = null;    // esito dell'ultima mossa: { text, tone }, separato dalla richiesta
    let explained = null;   // pezzo di query di cui si legge la spiegazione

    const bar = title => el('div', { class: 'bar' }, el('span', { class: 'ttl' }, title));
    const lockIf = no => (no ? { disabled: '' } : {});
    const mark = o => (g.choice !== o.id ? '' : g.done ? 'good' : 'last');
    const fieldName = f => (f === 'name' ? t.fieldName : t.fieldPassword);
    const lessonLabel = (id, o) => el('code', {}, id === 'select' ? 'SELECT * FROM users' : o.parts.map(p => p.text).join(' '));

    const stages = el('ol', { class: 'stages', 'aria-label': t.stagesLabel });
    const ask = el('section', { class: 'ask', 'aria-live': 'polite' });
    const left = el('section', { class: 'win left' });
    const right = el('section', { class: 'win query', 'aria-label': t.queryTitle });
    const db = el('section', { class: 'win db', 'aria-label': t.dbTitle });
    const result = el('p', { class: 'result', role: 'status' });
    show(el('div', { class: 'game' }, stages, ask, el('div', { class: 'work' }, left, right, db), result));
    body.classList.add('play');
    shownAt = -GUARD;
    hintBtn.hidden = false;
    scorePill.hidden = false;
    onHint = () => { requestHint(g); render(); };
    render();

    // Esegue una mossa e ridisegna. I nodi con data-k ritrovano il focus.
    function act(move, texts) {
      const s = t.steps[step(g).id];
      const out = move();
      if (!out) return;
      if (g.done) feedback = { text: s.ok, tone: 'ok' };
      else feedback = { text: out === 'wrong' ? texts : s.half, tone: out === 'wrong' ? 'bad' : 'ok' };
      render();
      if (g.done) ask.querySelector('[data-k="next"]').focus({ preventScroll: true });
    }

    function advance() {
      next(g);
      if (g.won) { lesson(g); return; }
      feedback = null;
      explained = null;
      body.scrollTop = 0;
      render();
      root.focus();
    }

    function render() {
      const focus = document.activeElement?.dataset?.k;
      renderAsk(); renderLeft(); renderQuery(); renderDb();
      scorePill.textContent = fill(t.scoreLabel, { score: score(g) });
      result.className = `result ${feedback?.tone ?? 'none'}`;
      result.replaceChildren(...(feedback
        ? [el('span', { class: 'gi', 'aria-hidden': 'true' }, feedback.tone === 'ok' ? '✓' : '✗'), feedback.text] : []));
      if (focus) (root.querySelector(`[data-k="${focus}"]:not(:disabled)`) ?? root).focus({ preventScroll: true });
    }

    // La richiesta resta uguale finché il passo non è completato.
    function renderAsk() {
      const s = step(g);
      const x = t.steps[s.id];
      const at = STAGES.indexOf(s.stage);
      stages.replaceChildren(...STAGES.map((id, i) => el('li', {
        class: i < at ? 'done' : i === at ? 'now' : 'later', ...(i === at ? { 'aria-current': 'step' } : {}),
      }, el('span', { class: 'ic', 'aria-hidden': 'true' }, i < at ? '✓' : String(i + 1)), t.stages[id])));
      const hint = g.hint ? [el('div', { class: 'hintline' },
        el('p', {}, el('span', { 'aria-hidden': 'true' }, '💡 '), x.hints[g.hint - 1]),
        ...(g.hint === 2 || g.done ? [] : canSolve(g)
          ? [button(t.hintSolve, () => { requestHint(g); render(); }, { 'data-k': 'solve' })]
          : [el('p', { class: 'muted' }, t.hintLocked)]))] : [];
      ask.classList.toggle('done', g.done);
      ask.replaceChildren(
        el('div', { class: 'what' },
          el('p', { class: 'kicker' }, fill(t.stepLabel, { stage: t.stages[s.stage], ...place(g) }),
            ...(s.kind === 'pick' ? [' · ', fill(t.found, { n: g.found.length })] : [])),
          el('h3', {}, x.ask),
          el('p', { class: 'note' }, x.note),
          ...hint),
        ...(g.done ? [button(t.next, advance, { class: 'primary go', 'data-k': 'next' })] : []));
      hintBtn.disabled = g.done || g.hint === 2;
    }

    // ----- a sinistra: i comandi della lezione, il sito, le difese -----
    function renderLeft() {
      const s = step(g);
      const site = s.stage !== 'lesson' && s.id !== 'defend';
      left.className = `win left ${site ? 'site' : ''}`;
      if (!site) {
        const defend = s.id === 'defend';
        left.replaceChildren(bar(defend ? t.defendTitle : t.choicesTitle), el('div', { class: 'page' },
          ...OPTIONS[s.id].map(o => button(
            defend ? [el('b', {}, t.defences[o.id].title), el('span', {}, t.defences[o.id].text)] : lessonLabel(s.id, o),
            () => act(() => choose(g, o.id), t.steps[s.id].why?.[o.id]),
            { class: `opt ${mark(o)}`, 'data-k': `o-${o.id}`, ...lockIf(g.done) }))));
        return;
      }
      const pw = password(g);
      const d = database(g);
      const sent = d.status === 'ok' && !['close', 'always', 'ignore'].includes(s.id);
      const out = s.kind === 'login' && !sent ? null
        : d.status === 'error' ? el('p', { class: 'out bad' }, t.siteError)
          : sent && d.rows.includes(true) ? el('p', { class: 'out ok' }, t.welcome)
            : d.status === 'ok' ? el('p', { class: 'out bad' }, t.denied) : null;
      const row = (label, value, cls = '') => el('div', { class: 'row' }, el('span', { class: 'lbl' }, label),
        el('div', { class: `fld ${cls}` }, value));
      left.replaceChildren(bar(t.siteTitle), el('div', { class: 'page' },
        el('div', {}, el('p', { class: 'brand' }, t.siteName), el('p', { class: 'url' }, SITE)),
        row(t.fieldName, USER),
        row(t.fieldPassword, pw === '' ? el('span', { class: 'ph' }, t.emptyField) : pw ?? HIDDEN_PW, s.kind === 'choose' ? 'active' : ''),
        ...(s.kind === 'login' ? [button(t.login, () => act(() => login(g)), { class: 'primary', 'data-k': 'login', ...lockIf(g.done) })] : []),
        ...(out ? [out] : []),
        ...(s.kind === 'choose' ? [el('div', { class: 'tiles', role: 'group', 'aria-label': t.tilesLabel }, ...OPTIONS[s.id].map(o => button(
          [el('code', {}, o.text), el('small', {}, t.tiles[s.id][o.id])],
          () => act(() => choose(g, o.id), t.steps[s.id].why?.[o.id]),
          { class: `tile ${mark(o)}`, 'data-k': `o-${o.id}`, ...lockIf(g.done) })))] : []),
        ...(s.kind === 'bind' ? [el('div', { class: 'tiles', role: 'group', 'aria-label': t.fieldsLabel }, ...FIELDS.map(f => button(
          fieldName(f), () => act(() => assign(g, f), t.steps.bind.wrong),
          { class: 'tile', 'data-k': `f-${f}`, ...lockIf(g.done || g.slots.includes(f)) })))] : [])));
    }

    // ----- la query: ogni pezzo si può toccare per sapere che cosa fa -----
    function renderQuery() {
      const s = step(g);
      const picking = s.kind === 'pick' && !g.done;
      const lines = query(g).map(l => {
        const row = el('div', { class: 'l' });
        let box = null;   // pezzi vicini con lo stesso ruolo: una sola etichetta
        for (const p of l) {
          const tagged = p.role !== 'code' && p.role !== 'slot' && (s.kind !== 'pick' || g.found.includes(p.id));
          const label = [p.text, ...(p.n ? [el('sub', {}, String(p.n))] : [])];
          const node = p.k
            ? button(label, () => (picking ? act(() => pick(g, p.id), t.steps.pick.wrong) : (explained = p.k, render())),
              { class: `tok ${p.role === 'slot' ? 'slot' : ''} ${p.glue ? 'glue' : ''}`, 'data-k': `q-${p.id}` })
            : el('span', { class: `sym ${p.glue ? 'glue' : ''}` }, ...label);
          if (!tagged) { box = null; row.append(node); continue; }
          if (box?.role !== p.role) {
            box = { role: p.role, in: el('span', { class: 'in' }) };
            row.append(el('span', { class: `seg ${p.role} ${p.glue ? 'glue' : ''}` }, box.in, el('small', {}, t.roles[p.role])));
          }
          box.in.append(node);
        }
        return row;
      });
      right.replaceChildren(bar(t.queryTitle), el('div', { class: 'page' },
        lines.length ? el('div', { class: `sql ${picking ? 'picking' : ''}` }, ...lines) : el('p', { class: 'muted' }, t.queryEmpty),
        ...(isParam(g) ? [slots()] : []),
        ...(picking || !lines.length ? [] : [el('p', { class: `explain ${explained ? 'on' : ''}`, role: 'status' }, explained ? t.explain[explained] : t.explainIdle)])));
    }

    function slots() {
      const shown = isAfter(g, 'bind') || (step(g).id === 'bind' && g.done);
      const value = f => (f === 'name' ? USER : password(g) ?? HIDDEN_PW);
      return el('div', { class: 'slots' }, el('p', { class: 'cap' }, t.dataTitle), ...g.slots.map((f, i) => el('div', { class: 'srow' },
        el('span', { class: 'qm' }, '?', el('sub', {}, String(i + 1))),
        shown ? el('span', { class: 'seg data' }, el('span', { class: 'in' }, value(f)), el('small', {}, t.roles.data))
          : el('span', { class: 'ph' }, f ? fieldName(f) : t.slotEmpty))));
    }

    // ----- il database: la tabella, con ogni condizione vera o falsa riga per riga -----
    function renderDb() {
      const d = database(g);
      const n = d.rows.filter(Boolean).length;
      const live = d.status !== 'idle' && d.status !== 'error';
      const lesson = step(g).stage === 'lesson';
      const cols = lesson ? ['name', 'city'] : ['name'];
      const cell = v => el('td', { class: v ? 'yes' : 'no' }, `${v ? '✓' : '✗'} ${v ? t.isTrue : t.isFalse}`);
      db.replaceChildren(bar(t.dbTitle), el('div', { class: 'page' },
        el('p', { class: `reply ${d.status} ${d.status === 'ok' && !n ? 'zero' : ''}` }, fill(t.db[d.status], { n })),
        ...(d.error ? [el('code', { class: 'err' }, d.error)] : []),
        el('table', { 'aria-label': t.tableLabel },
          el('thead', {}, el('tr', {},
            ...cols.map(c => el('th', { scope: 'col' }, c)),
            ...d.conds.map(c => el('th', { scope: 'col', class: 'c' }, ...(c.op ? [el('b', {}, `${c.op} `)] : []), c.text)),
            ...(live ? [el('th', { scope: 'col' }, t.passHead)] : []))),
          el('tbody', {}, ...ROWS.map((r, i) => el('tr', { class: live ? (d.rows[i] ? 'hit' : 'miss') : '' },
            ...cols.map(c => el('td', {}, r[c])),
            ...d.conds.map(c => cell(c.values[i])),
            ...(live ? [el('td', { class: 'pass' }, d.rows[i] ? t.yes : t.no)] : [])))))));
    }
  }

  // ----- fine del livello -----
  function lesson(g) {
    hintBtn.hidden = true;
    scorePill.hidden = true;
    show(el('div', { class: 'card report' },
      el('p', { class: 'kicker' }, t.lessonKicker),
      el('h3', {}, `✓ ${t.lessonTitle}`),
      el('div', { class: 'two' },
        el('div', { class: 'old' }, el('h4', {}, `✗ ${t.lessonBefore}`), el('p', {}, t.lessonBeforeText)),
        el('div', { class: 'new' }, el('h4', {}, `✓ ${t.lessonAfter}`), el('p', {}, t.lessonAfterText))),
      el('p', {}, t.lessonNote),
      el('p', { class: 'draft' }, t.draft),
      el('div', { class: 'foot' },
        el('div', {},
          el('p', { class: 'score' }, fill(t.scoreLabel, { score: score(g) })),
          el('p', { class: 'muted' }, fill(t.lessonStats, { errors: g.errors, hints: g.hints2 }))),
        button(t.close, () => finish(true), { class: 'primary' }))));
  }

  tutorial(0);
}
