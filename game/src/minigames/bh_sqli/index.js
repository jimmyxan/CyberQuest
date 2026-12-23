// Finestra dell'attività. Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// Attività bh_sqli (SQL injection). Specifica: docs/blackhat_sqli.md
import texts from './texts.js';
import {
  newGame, step, place, score, scored, played, stagesOf, query, database, site,
  choose, send, verify, pick, assign, toggleTile, submit, toggleDefence, confirm, setAsk, askCode, next, hasSolution, canSolve, requestHint,
} from './logic.js';
import { LEVELS, EXTRA, OPTIONS, FIELDS, COMPOSE, CODE_MAX } from './data.js';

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
const SECOND = 2000;       // ms tra i due esiti di una verifica: l'attacco ripetuto, poi l'uso normale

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
    const all = [...root.querySelectorAll('button:not(:disabled), input:not(:disabled)')].filter(b => b.offsetParent);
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

  const avatar = () => el('span', { class: 'avatar', 'aria-hidden': 'true' }, '◉');
  const says = text => el('p', { class: 'says' }, avatar(), el('span', {}, el('b', {}, 'Iris: '), text));

  // ----- tutorial: 3 schede, saltabile se già completata -----
  const tutorial = i => {
    const page = t.tutorial[i];
    const last = i === t.tutorial.length - 1;
    show(el('div', { class: 'card tut' },
      el('div', { class: 'pic' }, PICTURES[i]()),
      el('div', { class: 'talk' },
        el('p', { class: 'who' }, avatar(), t.mentor),
        el('h3', {}, page.title),
        el('p', {}, fill(page.text, { nick })),
        el('div', { class: 'actions' },
          el('span', { class: 'dots', 'aria-hidden': 'true' }, ...t.tutorial.map((_, j) => el('i', { class: j === i ? 'on' : '' }))),
          button(last ? t.begin : t.next, () => (last ? game(newGame()) : tutorial(i + 1)), { class: 'primary' }),
          ...(done ? [button(t.skip, pickLevel)] : [])))));
  };

  const levelName = level => (level === EXTRA ? t.extra : fill(t.levelName, { level }));
  // Chi ha già completato l'attività può ripartire da un livello qualsiasi, o provare l'extra.
  const pickLevel = () => show(el('div', { class: 'card' },
    el('h3', {}, t.pickLevel),
    el('div', { class: 'levels' }, ...t.levels.map((name, i) => button(
      fill(t.levelNext, { level: levelName(i + 1), name }), () => game(newGame({ level: i + 1 })), { 'data-k': `level-${i + 1}` })))));

  // ----- un livello: dalla posizione di g fino all'ultimo passo del livello -----
  function game(g) {
    const { level } = step(g);
    const phases = stagesOf(level);
    let feedback = null;    // esito dell'ultima mossa: { text, tone }, separato dalla richiesta
    let explained = null;   // pezzo di query di cui si legge la spiegazione

    const bar = (title, ...more) => el('div', { class: 'bar' }, el('span', { class: 'ttl' }, title), ...more);
    const lockIf = no => (no ? { disabled: '' } : {});
    const mark = o => (g.choice !== o.id ? '' : g.done ? 'good' : 'last');
    const lessonLabel = o => el('code', {}, o.parts.map(p => p.text).join(' '));
    // Valori da mettere nei testi: codice, ultima domanda, numero a metà.
    const vars = () => ({ code: g.code, n: g.asks.at(-1)?.n, mid: Math.floor((g.lo + g.hi - 1) / 2), answer: g.asks[0]?.yes ? t.yes : t.no });
    // Le scelte del passo, nell'ordine estratto.
    const choices = s => g.order.map(id => OPTIONS[s.id].find(o => o.id === id));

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
    scorePill.hidden = !scored(level);
    onHint = () => { requestHint(g); render(); };

    // Esegue una mossa e ridisegna. I nodi con data-k ritrovano il focus.
    function act(move) {
      const x = t.steps[step(g).id];
      const r = move();
      if (!r) return;
      const text = r.out === 'right' ? x.ok : x.why?.[r.why];
      const tone = r.out === 'right' || ['half', 'attack'].includes(r.why) ? 'ok' : r.out === 'wrong' ? 'bad' : 'info';
      feedback = text ? { text: fill(text, vars()), tone } : null;
      render();
      if (database(g).checks) pulse();
      if (r.why === 'attack') {
        const wait = setTimeout(() => act(() => verify(g)), SECOND);
        signal.addEventListener('abort', () => clearTimeout(wait));
      }
      if (g.done) ask.querySelector('[data-k="next"]').focus({ preventScroll: true });
    }

    // Il riquadro del database si accende quando l'attacco riparte da solo.
    function pulse() {
      db.classList.remove('ran');
      void db.offsetWidth;
      db.classList.add('ran');
    }

    function advance() {
      next(g);
      if (g.won) { report(g); return; }
      if (step(g).level !== level) { recap(g, level); return; }
      feedback = null;
      explained = null;
      body.scrollTop = 0;
      render();
      root.focus();
    }

    function render() {
      const focus = document.activeElement?.dataset?.k;
      renderAsk(); renderLeft(); renderQuery(); renderDb();
      scorePill.textContent = fill(t.scoreLabel, { level: levelName(level), score: score(g) });
      result.className = `result ${feedback?.tone ?? 'none'}`;
      result.replaceChildren(...(feedback
        ? [el('span', { class: 'gi', 'aria-hidden': 'true' }, { ok: '✓', bad: '✗', info: 'i' }[feedback.tone]), feedback.text] : []));
      if (focus) (root.querySelector(`[data-k="${focus}"]:not(:disabled)`) ?? root).focus({ preventScroll: true });
    }

    // La richiesta resta uguale finché il passo non è completato. Poi, se Iris ha qualcosa da dire, parla al posto della nota.
    function renderAsk() {
      const s = step(g);
      const x = t.steps[s.id];
      const at = phases.indexOf(s.stage);
      const { n, total } = place(g);
      stages.replaceChildren(...phases.map((id, i) => el('li', {
        class: i < at ? 'done' : i === at ? 'now' : 'later', ...(i === at ? { 'aria-current': 'step' } : {}),
      }, el('span', { class: 'ic', 'aria-hidden': 'true' }, i < at ? '✓' : String(i + 1)), t.stages[id])));
      const hint = g.hint ? [el('div', { class: 'hintline' },
        el('p', {}, el('span', { 'aria-hidden': 'true' }, '💡 '), fill(x.hints[g.hint - 1], vars())),
        ...(g.hint === 2 || g.done || !hasSolution(g) ? [] : canSolve(g)
          ? [button(t.hintSolve, () => { requestHint(g); render(); }, { 'data-k': 'solve' })]
          : [el('p', { class: 'muted' }, t.hintLocked)]))] : [];
      ask.classList.toggle('done', g.done);
      ask.replaceChildren(
        el('div', { class: 'what' },
          el('p', { class: 'kicker' }, [
            fill(t.levelLabel, { level: levelName(level), stage: t.stages[s.stage] }),
            ...(total > 1 ? [fill(t.stepLabel, { n, total })] : []),
            ...(s.kind === 'pick' ? [fill(t.found, { n: g.found.length })] : []),
          ].join(' · ')),
          el('h3', {}, x.ask),
          g.done && x.iris ? says(x.iris) : el('p', { class: 'note' }, x.note),
          ...(g.done ? [] : hint)),
        ...(g.done ? [button(t.next, advance, { class: 'primary go', 'data-k': 'next' })] : []));
      hintBtn.disabled = g.done || g.hint === (hasSolution(g) ? 2 : 1);
    }

    // ----- a sinistra: i comandi della lezione, le schede da scegliere o il sito -----
    function renderLeft() {
      const s = step(g);
      left.className = `win left ${s.left}`;
      left.replaceChildren(...{ code: codeList, cards: cardList, site: sitePage }[s.left](s));
    }

    const codeList = s => [bar(t.choicesTitle), el('div', { class: 'page' },
      ...choices(s).map(o => button(lessonLabel(o), () => act(() => choose(g, o.id)),
        { class: `opt ${mark(o)}`, 'data-k': `o-${o.id}`, ...lockIf(g.done) })))];

    function cardList(s) {
      const cards = t.cards[s.id] ?? t.cards.review;
      const face = id => [el('b', {}, cards[id].title), el('span', {}, cards[id].text)];
      const title = bar(t.cardTitles[s.id === 'table' ? 'table' : s.stage === 'review' ? 'review' : 'fix']);
      if (s.kind === 'choose') {
        return [title, el('div', { class: 'page' }, ...choices(s).map(o => button(face(o.id), () => act(() => choose(g, o.id)),
          { class: `opt ${mark(o)}`, 'data-k': `o-${o.id}`, ...lockIf(g.done) })))];
      }
      return [title, el('div', { class: 'page' },
        ...g.order.map(id => {
          const on = g.set.includes(id);
          return button([el('i', { class: 'box', 'aria-hidden': 'true' }, on ? '✓' : ''), ...face(id)], () => act(() => toggleDefence(g, id)),
            { class: `opt check ${on ? 'on' : ''}`, 'aria-pressed': String(on), 'data-k': `d-${id}`, ...lockIf(g.done || (!on && g.set.length === 2)) });
        }),
        button(t.apply, () => act(() => confirm(g)), { class: 'primary', 'data-k': 'apply', ...lockIf(g.done || g.set.length !== 2) }))];
    }

    function sitePage(s) {
      const page = site(g);
      const field = f => el('div', { class: 'row' }, el('span', { class: 'lbl' }, t.fields[f.label]),
        el('div', { class: `fld ${f.active ? 'active' : ''}` }, f.value === '' ? el('span', { class: 'ph' }, t.emptyField) : f.value ?? HIDDEN_PW));
      const out = page.out && el('p', { class: `out ${page.out.ok ? 'ok' : 'bad'}` }, fill(t.outs[page.out.key], page.out));
      const go = (fn, off) => button(t.buttons[page.button], () => act(fn), { class: 'primary', 'data-k': 'send', ...lockIf(off) });
      const foot = {
        send: () => [go(() => send(g), g.done)],
        verify: () => [go(() => verify(g), g.done || g.replayed)],
        compose: () => [go(() => submit(g), g.done || g.sent || !g.tiles.length)],
      }[s.kind]?.() ?? [];
      return [bar(t.siteTitle, el('span', { class: 'url' }, page.url)), el('div', { class: 'page' },
        ...(s.kind === 'compose' ? [] : [el('p', { class: 'brand' }, t.siteName)]),
        ...page.fields.map(field),
        ...(foot.length || out ? [el('div', { class: 'send' }, ...foot, ...(out ? [out] : []))] : []),
        ...({ choose: tileList, compose: freeTiles, bind: fieldList, guess: askBox }[s.kind]?.(s) ?? []))];
    }

    const group = (label, cls, ...nodes) => [el('div', { class: `tiles ${cls}`, role: 'group', 'aria-label': label }, ...nodes)];
    const tileList = s => group(t.tilesLabel, '', ...choices(s).map(o => button(
      [el('code', {}, o.text), el('small', {}, t.tiles[s.id][o.id])], () => act(() => choose(g, o.id)),
      { class: `tile ${mark(o)}`, 'data-k': `o-${o.id}`, ...lockIf(g.done) })));
    const fieldList = () => group(t.fieldsLabel, '', ...FIELDS.map(f => button(t.fields[f], () => act(() => assign(g, f)),
      { class: 'tile', 'data-k': `f-${f}`, ...lockIf(g.done || g.slots.includes(f)) })));
    function freeTiles(s) {
      const { tiles, max } = COMPOSE[s.id];
      return group(t.tilesLabel, 'free', ...tiles.map(o => {
        const at = g.tiles.indexOf(o.id);
        return button([el('code', {}, o.text), ...(at < 0 ? [] : [el('i', { class: 'nth' }, String(at + 1))])], () => act(() => toggleTile(g, o.id)),
          { class: `tile ${at < 0 ? '' : 'on'}`, 'aria-pressed': String(at >= 0), 'data-k': `t-${o.id}`, ...lockIf(g.done || (at < 0 && g.tiles.length === max)) });
      }));
    }
    // Il cursore non si ridisegna mentre lo si trascina: cambiano solo il numero e la query.
    function askBox() {
      const shown = el('output', {}, String(g.ask));
      const slider = el('input', { type: 'range', min: 1, max: CODE_MAX - 1, value: g.ask, 'aria-label': t.askLabel, 'data-k': 'slider', ...lockIf(g.done) });
      const move = value => {
        if (!setAsk(g, value)) return;
        slider.value = g.ask;
        shown.textContent = g.ask;
        left.querySelector('.fld').textContent = site(g).fields[0].value;
        renderQuery();
      };
      slider.addEventListener('input', () => move(Number(slider.value)));
      const nudge = n => button(n > 0 ? '+1' : '−1', () => move(g.ask + n), { class: 'tile', 'data-k': `n${n}`, ...lockIf(g.done) });
      return [el('div', { class: 'asker' },
        el('p', { class: 'lbl' }, `${t.askLabel} `, shown),
        el('div', { class: 'stepper' }, nudge(-1), slider, nudge(1)),
        button(t.askButton, () => act(() => askCode(g)), { class: 'primary', 'data-k': 'ask', ...lockIf(g.done) }))];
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
          const label = [p.insert ? t.inserts[p.insert] : p.text, ...(p.n ? [el('sub', {}, String(p.n))] : [])];
          const node = p.k
            ? button(label, () => (picking ? act(() => pick(g, p.id)) : (explained = p.k, render())),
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
      const values = site(g)?.values ?? [];
      right.replaceChildren(bar(t.queryTitle), el('div', { class: 'page' },
        lines.length ? el('div', { class: `sql ${picking ? 'picking' : ''}` }, ...lines) : el('p', { class: 'muted' }, database(g).status === 'refused' ? t.queryRefused : t.queryEmpty),
        ...(values.length ? [slots(values)] : []),
        ...(picking || !lines.length ? [] : [el('p', { class: `explain ${explained ? 'on' : ''}`, role: 'status' }, explained ? t.explain[explained] : t.explainIdle)])));
    }

    // I dati della query parametrizzata: posto vuoto, campo collegato o valore arrivato.
    const slots = values => el('div', { class: 'slots' }, el('p', { class: 'cap' }, t.dataTitle), ...values.map((v, i) => el('div', { class: 'srow' },
      el('span', { class: 'qm' }, '?', el('sub', {}, String(i + 1))),
      v?.value ? el('span', { class: 'seg data' }, el('span', { class: 'in' }, v.value.text ?? HIDDEN_PW), el('small', {}, t.roles.data))
        : el('span', { class: 'ph' }, v ? t.fields[v.field] : t.slotEmpty))));

    // ----- il database -----
    function renderDb() {
      const d = database(g);
      const n = d.type === 'truth' ? d.rows.filter(Boolean).length : d.rows?.length;
      db.replaceChildren(bar(t.dbTitle), el('div', { class: 'page' },
        el('p', { class: `reply ${d.status} ${d.status === 'ok' && !n ? 'zero' : ''}` }, fill(t.db[d.status], { n, code: g.code })),
        ...(d.checks ?? []).map(c => el('p', { class: `again ${c.key}` }, el('b', {}, `${t.checks[c.key]} `), fill(t.outs[c.out.key], c.out))),
        ...(d.effect ? [el('p', { class: `again ${g.done ? 'works' : 'broken'}` }, el('b', {}, `${g.done ? '✓' : '✗'} ${t.effect} `), t.steps[step(g).id].after[d.effect])] : []),
        ...(d.error ? [el('code', { class: 'err' }, d.error)] : []),
        ...{ truth: truthTable, result: resultTable, asks: askLog, account: rights }[d.type](d)));
    }
    const table = (heads, rows, cls = '') => el('table', { 'aria-label': t.tableLabel, class: cls },
      el('thead', {}, el('tr', {}, ...heads)), el('tbody', {}, ...rows));
    const head = (text, attrs = {}) => el('th', { scope: 'col', ...attrs }, ...[text].flat());

    // La tabella, con ogni condizione vera o falsa riga per riga.
    function truthTable(d) {
      if (d.status === 'refused') return [];
      const live = !['idle', 'waiting', 'error'].includes(d.status);
      const preview = d.status === 'pending';   // un database vero darebbe solo errore
      const cell = v => el('td', { class: v ? 'yes' : 'no' }, `${v ? '✓' : '✗'} `, el('span', {}, v ? t.isTrue : t.isFalse));
      return [...(preview ? [el('p', { class: 'cap' }, t.preview)] : []), table(
        [...d.cols.map(c => head(c)), ...d.conds.map(c => head([...(c.op ? [el('b', {}, `${c.op} `)] : []), c.text.replace('?', '?\u2060')], { class: 'c' })), ...(live ? [head(t.passHead)] : [])],
        d.data.map((r, i) => el('tr', { class: live && !preview ? (d.rows[i] ? 'hit' : 'miss') : '' },
          ...d.cols.map(c => el('td', {}, r[c] ?? HIDDEN_PW)),
          ...d.conds.map(c => cell(c.values[i])),
          ...(live ? [el('td', { class: 'pass' }, d.rows[i] ? t.yes : t.no)] : []))), `${preview ? 'preview' : ''} ${d.conds.length > 2 ? 'many' : ''}`)];
    }

    // Le righe restituite al sito, con la tabella da cui arrivano.
    const resultTable = d => [
      ...(d.rows.length ? [table([head('title'), head('author'), head(t.fromHead)],
        d.rows.map(r => el('tr', { class: r.from === 'documents' ? '' : 'leak' }, ...r.row.map(c => el('td', {}, c)), el('td', { class: 'src' }, r.from))))] : []),
      // Con i dipendenti nei risultati l'elenco delle tabelle non serve più: la tabella è scritta in ogni riga.
      ...(d.rows.some(r => r.from !== 'documents') ? [] : [el('div', { class: 'tables' }, el('p', { class: 'cap' }, t.tablesTitle),
        ...d.tables.map(x => el('p', { class: x.used ? 'used' : '' }, el('code', {}, el('b', {}, x.name), ` (${x.cols.join(', ')})`))))]),
    ];

    // Le domande sì o no: numeri ancora possibili e risposte ricevute.
    function askLog(d) {
      if (!d.asks.length && step(g).kind !== 'guess') return [];
      const at = n => `${((n - 1) / CODE_MAX) * 100}%`;
      return [
        ...(d.alarm ? [el('p', { class: 'alarm' }, `⚠ ${t.alarm}`)] : []),
        el('p', {}, d.lo === d.hi ? fill(t.rangeOne, d) : fill(t.range, d)),
        el('div', { class: 'range', 'aria-hidden': 'true' }, el('i', { style: `left:${at(d.lo)};width:${((d.hi - d.lo + 1) / CODE_MAX) * 100}%` })),
        el('p', { class: 'cap' }, fill(d.max ? t.askedOf : t.asked, { n: d.asks.length, max: d.max })),
        el('ol', { class: 'log' }, ...d.asks.map(a => el('li', { class: a.yes ? 'yes' : 'no' }, el('code', {}, `> ${a.n}`), ` ${a.yes ? t.yes : t.no}`))),
      ];
    }

    // Che cosa può fare l'account della pagina.
    const rights = d => [[t.canRead, d.read], [d.fixed ? t.canUpdate : t.canWrite, d.write]].map(([label, list]) => el('div', { class: `right ${list.includes('*') ? 'wide' : ''}` },
      el('p', { class: 'cap' }, label), el('p', {}, !list.length ? t.noTables : list.includes('*') ? t.allTables : el('code', {}, list.join(', ')))));

    render();
  }

  // ----- tra un livello e l'altro -----
  function recap(g, level) {
    const x = t.recaps[level - 1];
    hintBtn.hidden = true;
    show(el('div', { class: 'card report' },
      el('p', { class: 'kicker' }, fill(t.levelDone, { level: levelName(level) })),
      el('h3', {}, `✓ ${x.title}`),
      ...(x.points ? [el('ul', { class: 'points' }, ...x.points.map(p => el('li', {}, p)))] : [
        el('div', { class: 'two' },
          el('div', { class: 'old' }, el('h4', {}, `✗ ${t.before}`), el('p', {}, x.before)),
          el('div', { class: 'new' }, el('h4', {}, `✓ ${t.after}`), el('p', {}, x.after))),
        el('p', {}, x.note)]),
      says(x.iris),
      el('div', { class: 'foot' }, button(fill(t.levelNext, { level: levelName(level + 1), name: t.levels[level] }), () => game(g), { class: 'primary' }))));
  }

  // ----- rapporto finale -----
  function report(g) {
    const x = t.report;
    const levels = played(g);
    const extra = levels.includes(EXTRA);
    const sum = key => levels.reduce((n, level) => n + g.tally[level][key], 0);
    hintBtn.hidden = true;
    scorePill.hidden = true;
    show(el('div', { class: 'card report' },
      el('p', { class: 'kicker' }, `${x.kicker} · ${extra ? t.extra : fill(x.played, { n: levels.length, total: LEVELS })}`),
      el('h3', {}, `✓ ${x.title}`),
      el('table', {},
        el('thead', {}, el('tr', {}, ...x.heads.map(h => el('th', { scope: 'col' }, h)))),
        el('tbody', {}, ...levels.filter(scored).map(level => el('tr', {}, ...x.rows[level].map(c => el('td', {}, c)),
          el('td', { class: 'score' }, `${score(g, level)}/100`))))),
      says(x.iris),
      ...(extra ? [] : [el('p', { class: 'muted' }, x.more)]),
      el('div', { class: 'foot' },
        el('p', { class: 'muted' }, fill(t.stats, { errors: sum('errors'), hints: sum('hints') })),
        button(t.close, () => finish(true), { class: 'primary' }))));
  }

  tutorial(0);
}
