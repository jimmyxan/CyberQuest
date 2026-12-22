// Finestra dell'attività. Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// Attività bh_sqli (SQL injection), livello 1. Specifica: docs/blackhat_sqli.md
import texts from './texts.js';
import {
  PHASES, newGame, phaseId, score, segments, valueOf, login, pick, toggleTile, applyDefence, assign, clearSlot,
  applyTemplate, relaunch, normalUse, next, hintId, canFullHint, requestHint,
} from './logic.js';
import {
  SITE, USER, TILES, TILE_ORDER, MAX_TILES, OBSERVE_TILES, SOLUTION, TEMPLATE, DB_ERROR, DEFENCES, FIELDS,
} from './data.js';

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
const TOAST_TIME = 2600;   // ms di visibilità dell'avviso "fase completata"
const GUARD = 300;         // ms in cui si ignorano i clic dopo un cambio di schermata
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
  // Ignora i clic che arrivano subito dopo un cambio di schermata (doppio clic, Invio tenuto premuto).
  let shownAt = 0;
  const button = (content, fn, attrs = {}) => el('button', {
    type: 'button', ...attrs, onclick: e => { if (performance.now() - shownAt >= GUARD) fn(e); },
  }, ...[content].flat());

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

  // ----- livello 1 -----
  function game() {
    const g = newGame();
    let msg = { text: t.observeStart, tone: 'info' };   // riga di guida sopra i comandi
    let toastTimer = 0;
    signal.addEventListener('abort', () => clearTimeout(toastTimer));

    const site = el('section', { class: 'win site', 'aria-label': t.siteTitle });
    const query = el('section', { class: 'win query', 'aria-label': t.queryTitle });
    const guide = el('p', { class: 'guide', role: 'status' });
    const controls = el('div', { class: 'controls' });
    const panel = el('aside', { class: 'panel', id: `mg-${ID}-panel` });
    const mgoal = el('span', { class: 'g' });
    const missionBtn = button(t.missionBtn, () => togglePanel(), { 'aria-controls': `mg-${ID}-panel`, 'aria-expanded': 'false' });
    const toast = el('div', { class: 'toast', role: 'status', hidden: '' });
    show(el('div', { class: 'game' },
      el('div', { class: 'mbar' }, mgoal, missionBtn),
      el('div', { class: 'work' }, site, query),
      el('section', { class: 'dock' }, guide, controls),
      panel, toast));
    body.classList.add('play');
    hintBtn.hidden = false;
    scorePill.hidden = false;
    onHint = () => { requestHint(g); render(); if (isNarrow()) togglePanel(true); };
    render();

    function isNarrow() { return getComputedStyle(missionBtn.parentNode).display !== 'none'; }
    function togglePanel(open = !root.classList.contains('open')) {
      root.classList.toggle('open', open);
      missionBtn.setAttribute('aria-expanded', String(open));
    }

    // Esegue una mossa, aggiorna la guida e ridisegna. I nodi con data-k ritrovano il focus.
    function act(fn) {
      const wasReady = g.ready;
      fn();
      if (g.ready && !wasReady) celebrate();
      render();
      if (g.ready && !wasReady) controls.querySelector('[data-k="next"]')?.focus();
    }
    const say = (text, tone = 'info') => { msg = { text, tone }; };
    function celebrate() {
      shownAt = performance.now();   // il pulsante Avanti non deve prendere un doppio clic
      toast.textContent = fill(t.toast, { phase: t.phases[phaseId(g)] });
      toast.hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { toast.hidden = true; }, TOAST_TIME);
    }

    function render() {
      const focus = document.activeElement?.dataset?.k;
      renderSite(); renderQuery(); renderControls(); renderPanel();
      scorePill.textContent = fill(t.scoreLabel, { score: score(g) });
      guide.className = `guide ${msg.tone}`;
      guide.replaceChildren(el('span', { class: 'gi', 'aria-hidden': 'true' }, { info: 'ℹ', ok: '✓', bad: '✗' }[msg.tone]), msg.text);
      if (focus) {
        const again = root.querySelector(`[data-k="${focus}"]:not(:disabled)`);
        (again ?? root).focus({ preventScroll: true });
      }
    }

    // Tessere che si trovano ora nel campo password.
    function current() {
      const id = phaseId(g);
      return id === 'observe' ? OBSERVE_TILES : id === 'attack' ? g.tiles : SOLUTION;
    }

    function renderSite() {
      const id = phaseId(g);
      const canLogin = (id === 'observe' && !g.tried) || (id === 'attack' && !g.ready);
      const normal = g.result?.why === 'normal';
      const field = id === 'attack' && !g.ready
        ? el('div', { class: 'fld tiles' }, ...(g.tiles.length
          ? g.tiles.map(x => button(TILES[x].text, () => act(() => toggleTile(g, x)), {
            class: 'chip', 'data-k': `in-${x}`, 'aria-label': fill(t.removeTile, { tile: `${TILES[x].text}, ${t.tileNames[x]}` }) }))
          : [el('span', { class: 'ph' }, t.emptyField)]))
        : el('div', { class: 'fld' }, normal ? HIDDEN_PW : valueOf(current()));
      const r = g.result;
      const out = !r ? null
        : r.error ? el('p', { class: 'out bad' }, t.siteError)
          : r.rows.length ? el('p', { class: 'out ok' }, t.welcome) : el('p', { class: 'out bad' }, t.denied);
      site.replaceChildren(
        el('div', { class: 'bar' }, el('span', { class: 'ttl' }, t.siteTitle), el('span', { class: 'url' }, SITE)),
        el('div', { class: 'page' },
          el('p', { class: 'brand' }, t.siteName),
          el('div', { class: 'row' }, el('span', { class: 'lbl' }, t.fieldName), el('div', { class: 'fld' }, USER)),
          el('div', { class: 'row' }, el('span', { class: 'lbl' }, t.fieldPassword), field),
          el('div', { class: 'row end' },
            button(t.login, doLogin, { class: 'primary', 'data-k': 'login', ...(canLogin ? {} : { disabled: '' }) }),
            ...(out ? [out] : []))));
    }

    function doLogin() {
      act(() => {
        const r = login(g);
        if (!r) return;
        if (phaseId(g) === 'observe') say(t.observeAsk);
        else say(t.why[r.why], r.why === 'success' ? 'ok' : 'bad');
      });
    }

    // Un pezzo di query con la sua etichetta (il colore da solo non basta).
    const seg = (role, text) => el('span', { class: `seg ${role}` }, el('b', {}, text), el('small', {}, t.roles[role]));

    function renderQuery() {
      const id = phaseId(g);
      const template = id === 'retry' || g.building;
      const picking = id === 'observe' && g.tried && !g.ready;
      const lines = [[]];
      if (template) {
        let n = 0;
        TEMPLATE.forEach((part, i) => {
          if (part && i && part !== ';') lines.push([]);
          lines.at(-1).push(part ? el('span', { class: 'seg code' }, part) : el('span', { class: 'qm' }, '?', el('sub', {}, String(++n))));
        });
      } else {
        for (const s of segments(current())) {
          if (s.line) lines.push([]);
          const user = id === 'observe' && g.found.includes(s.id);
          let node;
          if (picking && !user) node = button(s.text, () => doPick(s.id), { class: 'seg pick', 'data-k': `q-${s.id}` });
          else if (s.role === 'code' || (id === 'observe' && !user)) node = el('span', { class: 'seg code' }, s.text);
          else node = seg(s.role, s.text);
          lines.at(-1).push(node);
        }
      }
      const sql = el('div', { class: 'sql' }, ...lines.map(l => el('div', { class: 'l' }, ...l)));
      const r = g.result;
      query.replaceChildren(
        el('div', { class: 'bar' }, el('span', { class: 'ttl' }, t.queryTitle), el('span', { class: 'url' }, t.querySub)),
        el('div', { class: `page ${template ? 'tpl' : ''}` },
          ...(template ? [el('p', { class: 'cap' }, t.templateTitle)] : []),
          sql,
          ...(template ? [el('p', { class: 'cap dt' }, t.dataTitle), slots()] : []),
          el('div', { class: `reply ${r?.error ? 'err' : ''}` },
            el('span', { class: 'cap' }, t.replyTitle),
            r?.error ? el('code', {}, DB_ERROR)
              : r ? el('span', {}, fill(t.replyRows, { n: r.rows.length }), ...(r.rows.length ? [' ', el('code', {}, r.rows.join(', '))] : []))
                : el('span', { class: 'muted' }, t.replyNone))));
    }

    function slots() {
      const retry = phaseId(g) === 'retry';
      const values = { name: USER, password: g.result?.why === 'normal' ? HIDDEN_PW : valueOf(SOLUTION) };
      return el('div', { class: 'slots' }, ...g.slots.map((f, i) => el('div', { class: 'slot' },
        el('span', { class: 'qm' }, '?', el('sub', {}, String(i + 1)), el('span', { class: 'sr' }, fill(t.slot, { n: i + 1 }))),
        retry || (g.ready && f) ? seg('data', values[f])
          : f ? button(`${t.fields[f]} ✕`, () => act(() => clearSlot(g, i)), { class: 'chip', 'data-k': `s-${f}` })
            : el('span', { class: 'ph' }, t.slotEmpty))));
    }

    function doPick(id) {
      act(() => {
        const r = pick(g, id);
        if (r === 'wrong') say(t.observeWrong, 'bad');
        else if (r) say(g.ready ? t.observeDone : t.observeRight, 'ok');
      });
    }

    function renderControls() {
      const id = phaseId(g);
      let nodes = [];
      if (g.ready) nodes = [button(t.next, advance, { class: 'primary', 'data-k': 'next' })];
      if (id === 'attack' && !g.ready) {
        nodes = TILE_ORDER.map(x => {
          const on = g.tiles.includes(x);
          return button([el('code', {}, TILES[x].text), el('small', {}, t.tileNames[x])], () => act(() => { toggleTile(g, x); say(t.attackStart); }), {
            class: 'tile', 'data-k': `t-${x}`, 'aria-pressed': String(on), ...(!on && g.tiles.length >= MAX_TILES ? { disabled: '' } : {}) });
        });
      } else if (id === 'fix' && !g.building) {
        nodes = DEFENCES.map(d => button(
          [el('b', {}, t.defences[d].title), el('span', {}, t.defences[d].text)],
          () => act(() => {
            const r = applyDefence(g, d);
            if (r) say(r === 'right' ? t.buildStart : t.defences[d].wrong, r === 'right' ? 'ok' : 'bad');
          }), { class: `def${g.defence === d ? ' last' : ''}`, 'data-k': `d-${d}` }));
      } else if (g.building && id === 'fix' && !g.ready) {
        nodes = [
          ...FIELDS.map(f => button(t.fields[f], () => act(() => assign(g, f)), {
            class: 'tile', 'data-k': `f-${f}`, ...(g.slots.includes(f) ? { disabled: '' } : {}) })),
          button(t.buildApply, () => act(() => {
            const r = applyTemplate(g);
            if (r) say(r === 'right' ? t.buildDone : t.buildWrong, r === 'right' ? 'ok' : 'bad');
          }), { class: 'primary', 'data-k': 'apply', ...(g.slots.includes(null) ? { disabled: '' } : {}) }),
        ];
      } else if (id === 'retry') {
        nodes = [
          button(t.relaunch, () => act(() => { relaunch(g); say(t.why.blocked, 'ok'); }), { class: g.relaunched ? '' : 'primary', 'data-k': 'relaunch' }),
          button(t.normalUse, () => act(() => { normalUse(g); say(t.why.normal, 'ok'); }), {
            class: g.relaunched && !g.ready ? 'primary' : '', 'data-k': 'normal', ...(g.relaunched ? {} : { disabled: '' }) }),
          ...nodes,
        ];
      }
      controls.className = `controls ${id === 'fix' && !g.building ? 'defs' : ''}`;
      controls.setAttribute('aria-label', id === 'attack' ? t.tilesLabel : t.phases[id]);
      controls.setAttribute('role', 'group');
      controls.replaceChildren(...nodes);
    }

    function advance() {
      next(g);
      if (g.won) { lesson(g); return; }
      say({ attack: t.attackStart, fix: t.fixStart, retry: t.retryStart }[phaseId(g)]);
      shownAt = performance.now();
      toast.hidden = true;
      render();
      root.focus();
    }

    function renderPanel() {
      const id = hintId(g);
      mgoal.replaceChildren(el('b', {}, `${g.phase + 1}/${PHASES.length} ${t.phases[phaseId(g)]}: `), t.goals[id]);
      const bars = el('span', { class: 'lv', role: 'img', 'aria-label': fill(t.hintLevel, { n: g.hint }) },
        el('i', { class: g.hint >= 1 ? 'on' : '' }), el('i', { class: g.hint >= 2 ? 'on' : '' }));
      panel.replaceChildren(
        el('div', { class: 'pcard' },
          el('div', { class: 'ch' }, el('span', {}, t.level)),
          el('ol', { class: 'goals', 'aria-label': t.phasesTitle }, ...PHASES.map((p, i) => {
            const st = i < g.phase || (i === g.phase && g.ready) ? 'done' : i === g.phase ? 'now' : 'lock';
            return el('li', { class: st, ...(i === g.phase ? { 'aria-current': 'step' } : {}) },
              el('span', { class: 'ic', 'aria-hidden': 'true' }, st === 'done' ? '✓' : st === 'now' ? String(i + 1) : '🔒'), t.phases[p]);
          }))),
        el('div', { class: 'pcard' }, el('div', { class: 'ch' }, el('span', {}, t.goalTitle)), el('p', {}, t.goals[id])),
        el('div', { class: 'pcard hintc' },
          el('div', { class: 'ch' }, el('span', {}, t.hint), bars),
          ...(g.hint ? t.hints[id].slice(0, g.hint).map(h => el('p', {}, h)) : [el('p', {}, t.hintIdle)]),
          ...(g.hint !== 1 ? [] : canFullHint(g)
            ? [button(t.hintMore, () => { requestHint(g); render(); }, { 'data-k': 'more' })]
            : [el('p', { class: 'muted' }, t.hintLocked)])));
    }
  }

  // ----- fine del livello -----
  function lesson(g) {
    hintBtn.hidden = true;
    scorePill.hidden = true;
    root.classList.remove('open');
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
