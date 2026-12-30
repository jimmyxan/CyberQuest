// Finestra dell'attività. Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// Attività bh_ssh (SSH con attacco a dizionario). Specifica: docs/blackhat_ssh.md
import texts from './texts.js';
import {
  STEPS, newGame, run, stepId, isPasswordPrompt, prompt, chipsFor, requestHint, hintInfo, score, notes, tokens,
} from './logic.js';
import { SECRET } from './data.js';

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
const lookup = (t, key) => key.split('.').reduce((o, k) => o?.[k], t);
const LINE_DELAY = 90;     // ms tra una riga e l'altra durante l'attacco di hydra
const TOAST_TIME = 2600;   // ms di visibilità dell'avviso "obiettivo completato"
const NOTES = ['network', 'server', 'service', 'user', 'password'];
const TOKEN_ICON = { net: '🌐', ip: '🖥', user: '👤', file: '📄', op: '', pw: '🔑' };

// Come el, ma per gli elementi SVG (disegni decorativi).
function svg(tag, attrs = {}, ...children) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...children);
  return e;
}

// Rack della server farm ai lati della finestra, con le spie (fisse: nessun lampeggio).
function racks() {
  const g = svg('svg', { class: 'racks', viewBox: '0 0 1280 660', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  for (const x of [6, 38, 1214, 1246]) {
    g.append(svg('rect', { x, y: 20, width: 28, height: 620, rx: 3, class: 'rack' }));
    for (let y = 36; y < 628; y += 22) {
      g.append(svg('rect', { x: x + 4, y, width: 20, height: 14, rx: 2, class: 'slot' }),
        svg('circle', { cx: x + 9, cy: y + 7, r: 2, class: (x + y) % 3 ? 'led c' : 'led m' }),
        svg('circle', { cx: x + 15, cy: y + 7, r: 2, class: (x * y) % 5 ? 'led g' : 'led off' }));
    }
  }
  return g;
}

// Disegni del tutorial: server collegati (SSH), bersaglio, tastiera.
const PICTURES = [
  () => svg('svg', { viewBox: '0 0 220 110', 'aria-hidden': 'true' },
    svg('rect', { x: 10, y: 25, width: 60, height: 60, rx: 6, class: 'p-box' }),
    svg('rect', { x: 18, y: 33, width: 44, height: 30, rx: 2, class: 'p-scr' }),
    svg('text', { x: 24, y: 53, class: 'p-txt' }, '>_'),
    svg('path', { d: 'M75 55 H145', class: 'p-link' }),
    svg('rect', { x: 98, y: 43, width: 24, height: 22, rx: 4, class: 'p-lock' }),
    svg('path', { d: 'M103 43 v-6 a7 7 0 0 1 14 0 v6', class: 'p-shackle' }),
    svg('rect', { x: 150, y: 15, width: 60, height: 80, rx: 5, class: 'p-box' }),
    ...[30, 50, 70].map(y => svg('rect', { x: 158, y, width: 44, height: 12, rx: 2, class: 'p-scr' })),
    ...[36, 56, 76].map(y => svg('circle', { cx: 196, cy: y, r: 3, class: 'p-led' }))),
  () => svg('svg', { viewBox: '0 0 220 110', 'aria-hidden': 'true' },
    ...[44, 32, 20, 8].map((r, i) => svg('circle', { cx: 110, cy: 55, r, class: i % 2 ? 'p-ring2' : 'p-ring' })),
    svg('path', { d: 'M110 5 V25 M110 85 V105 M60 55 H80 M140 55 H160', class: 'p-link' })),
  () => svg('svg', { viewBox: '0 0 220 110', 'aria-hidden': 'true' },
    svg('rect', { x: 20, y: 30, width: 180, height: 70, rx: 8, class: 'p-box' }),
    ...[0, 1, 2].flatMap(r => [...Array(9 - r)].map((_, c) =>
      svg('rect', { x: 32 + c * 18 + r * 9, y: 40 + r * 18, width: 14, height: 14, rx: 2, class: 'p-key' }))),
    svg('circle', { cx: 190, cy: 22, r: 14, class: 'p-bulb' }),
    svg('path', { d: 'M184 38 h12', class: 'p-link' })),
];

function start({ root, t, done, nick, finish, signal }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) root.classList.add('reduced');
  const mouse = matchMedia('(hover: hover)').matches;   // con il tocco il focus sul campo aprirebbe la tastiera sopra il gioco
  // Ignora i clic che arrivano subito dopo un cambio di schermata (doppio clic, Invio tenuto premuto).
  let shownAt = 0;
  const button = (text, fn, attrs = {}) =>
    el('button', { type: 'button', ...attrs, onclick: e => { if (performance.now() - shownAt >= 300) fn(e); } }, text);

  // ----- intestazione -----
  let onHint = () => {};   // le imposta il terminale
  const scorePill = el('div', { class: 'pill', hidden: '' });
  const hintBtn = button(t.hint, () => onHint(), { class: 'hint-btn', hidden: '' });
  const body = el('div', { class: 'body' });
  root.append(
    racks(),
    el('header', {},
      el('div', { class: 'logo', 'aria-hidden': 'true' }, '>_'),
      el('div', { class: 'heading' }, el('small', {}, t.place), el('h2', {}, t.title)),
      el('div', { class: 'actions' }, scorePill, hintBtn,
        el('button', { type: 'button', class: 'exit', onclick: () => finish(false) }, t.exit))),
    body);

  const show = (...nodes) => {
    body.replaceChildren(...nodes);
    body.scrollTop = 0;
    shownAt = performance.now();
    root.focus();
  };

  // ----- tutorial: 3 schede con disegno e istruttrice, saltabile se già completata -----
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
          button(last ? t.begin : t.next, () => (last ? terminal() : tutorial(i + 1)), { class: 'primary' }),
          ...(done && !last ? [button(t.skip, terminal)] : [])))));
  };

  // ----- terminale -----
  function terminal() {
    const g = newGame();
    const history = [];
    let back = 0;          // posizione nella cronologia (freccia su/giù)
    let busy = false;      // true mentre hydra scrive le sue righe
    let toastTimer = 0;

    // monitor
    const log = el('div', { class: 'term', role: 'log', 'aria-live': 'polite', 'aria-label': t.terminalLabel, tabindex: '0' });
    const label = el('label', { class: 'prompt', for: `mg-${ID}-cmd` });
    const input = el('input', {
      id: `mg-${ID}-cmd`, type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'send',
    });
    const form = el('form', { class: 'line' }, label, input, el('button', { type: 'submit', class: 'primary' }, t.send));
    const cmdKeys = el('div', { class: 'grp', role: 'group', 'aria-label': t.commandsLabel });
    const tokKeys = el('div', { class: 'grp', role: 'group', 'aria-label': t.discoveriesLabel });
    const keys = el('div', { class: 'keys' },
      el('span', { class: 'lab', 'aria-hidden': 'true' }, t.commandsLabel), cmdKeys,
      el('span', { class: 'sep', 'aria-hidden': 'true' }),
      el('span', { class: 'lab', 'aria-hidden': 'true' }, t.discoveriesLabel), tokKeys);
    const monitor = el('section', { class: 'mon' },
      el('div', { class: 'bar', 'aria-hidden': 'true' }, el('i', { class: 'd r' }), el('i', { class: 'd y' }), el('i', { class: 'd g' }), el('span', {}, t.monitorTitle)),
      log, form, keys);

    // pannello Missione
    const count = el('b');
    const progress = el('i');
    const goals = el('ol', { class: 'goals' });
    const notesList = el('dl', { class: 'notes' });
    const hintCard = el('div', { class: 'pcard hintc', 'aria-live': 'polite' });
    const panel = el('aside', { class: 'panel', id: `mg-${ID}-panel` },
      el('div', { class: 'pcard' }, el('div', { class: 'ch' }, el('span', {}, t.missionTitle), count), el('div', { class: 'prog' }, progress), goals),
      el('div', { class: 'pcard' }, el('div', { class: 'ch' }, el('span', {}, t.notesTitle)), notesList),
      hintCard);

    // barra dell'obiettivo (solo telefono) e avviso
    const mgoal = el('span', { class: 'g' });
    const missionBtn = button(t.missionBtn, () => togglePanel(), { 'aria-controls': `mg-${ID}-panel`, 'aria-expanded': 'false' });
    const mbar = el('div', { class: 'mbar' }, mgoal, missionBtn);
    const toast = el('div', { class: 'toast', role: 'status', hidden: '' });

    form.addEventListener('submit', e => { e.preventDefault(); submit(); });
    input.addEventListener('keydown', e => {
      if (isPasswordPrompt(g) || !history.length) return;
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        back = Math.max(0, Math.min(history.length, back + (e.key === 'ArrowUp' ? 1 : -1)));
        input.value = back ? history[history.length - back] : '';
      }
    });
    signal.addEventListener('abort', () => clearTimeout(toastTimer));

    hintBtn.hidden = false;
    scorePill.hidden = false;
    onHint = () => {
      requestHint(g);
      refresh();
      if (isNarrow()) togglePanel(true);
      hintCard.scrollIntoView({ block: 'nearest' });
    };
    show(el('div', { class: 'game' }, mbar, monitor, panel, toast));
    for (const line of t.intro) print(line, 'info');
    refresh();
    focusInput();

    function isNarrow() { return getComputedStyle(mbar).display !== 'none'; }
    function togglePanel(open = !root.classList.contains('open')) {
      root.classList.toggle('open', open);
      missionBtn.setAttribute('aria-expanded', String(open));
      if (!open) focusInput();
    }
    // Con il mouse si scrive subito dopo un clic. Con il tocco il campo prende il focus (e apre la tastiera)
    // solo se lo si tocca: se si sta già scrivendo resta lì, altrimenti il focus va alla finestra, non al motore.
    function focusInput() {
      if (mouse) input.focus();
      else if (document.activeElement !== input && !root.contains(document.activeElement)) root.focus();
      if (document.activeElement === input) input.setSelectionRange(input.value.length, input.value.length);
    }

    function print(text, tone = 'out') {
      log.append(el('div', { class: `ln ${tone}` }, text));
      log.scrollTop = log.scrollHeight;
    }
    // Trasforma una riga della logica in testo: { raw } così com'è, { msg } dai testi.
    function toText(line) {
      if ('raw' in line) return [line.raw];
      const v = lookup(t, line.msg);
      return (Array.isArray(v) ? v : [v]).map(s => fill(s, line.vars));
    }

    function refresh(justDone = -1) {
      const id = stepId(g);
      const total = STEPS.length;
      scorePill.replaceChildren(el('span', {}, fill(t.scoreLabel, { score: score(g) })));
      count.textContent = `${g.step} / ${total}`;
      progress.style.width = `${(g.step / total) * 100}%`;
      goals.replaceChildren(...STEPS.map((s, i) => el('li', {
        class: `${i < g.step ? 'done' : i === g.step ? 'now' : 'lock'}${i === justDone ? ' flash' : ''}`,
        ...(i === g.step ? { 'aria-current': 'step' } : {}),
      }, el('span', { class: 'ic', 'aria-hidden': 'true' }, i < g.step ? '✓' : i === g.step ? String(i + 1) : '🔒'), t.objectives[s])));
      mgoal.replaceChildren(el('b', {}, `▶ ${g.step + 1}/${total} `), t.objectives[id]);
      const n = notes(g);
      notesList.replaceChildren(...NOTES.flatMap(k => [el('dt', {}, t.notes[k]), el('dd', { class: n[k] ? '' : 'unknown' }, n[k] ?? t.unknown)]));
      const pw = isPasswordPrompt(g);
      label.textContent = pw ? t.passwordLabel : prompt(g);
      input.type = pw ? 'password' : 'text';
      input.setAttribute('aria-label', pw ? t.passwordLabel : t.inputLabel);
      cmdKeys.replaceChildren(...(pw ? [] : chipsFor(g).map(c => button(c.trim(), () => chip(c), { class: 'k' }))));
      tokKeys.replaceChildren(...tokens(g).map(tok =>
        button(`${TOKEN_ICON[tok.kind] ? TOKEN_ICON[tok.kind] + ' ' : ''}${tok.text}`, () => insert(tok.text), { class: `k f ${tok.kind}` })));
      renderHint();
    }

    function renderHint() {
      const level = g.hint;
      const bars = el('span', { class: 'lv', role: 'img', 'aria-label': fill(t.hintLevel, { n: level }) },
        el('i', { class: level >= 1 ? 'on' : '' }), el('i', { class: level >= 2 ? 'on' : '' }));
      const head = el('div', { class: 'ch' }, el('span', {}, t.hint), bars);
      if (!level) { hintCard.replaceChildren(head, el('p', {}, t.hintIdle)); return; }
      const h = hintInfo(g);
      hintCard.replaceChildren(head,
        el('code', {}, h.form),
        el('p', {}, t.hintExplain[h.step]),
        ...(h.full
          ? [el('p', {}, t.hintFullLabel, ' ', el('code', {}, h.full)), button(t.hintUse, () => { input.value = h.full; togglePanel(false); focusInput(); })]
          : h.canFull
            ? [button(t.hintFull, () => { requestHint(g); refresh(); })]
            : [el('p', { class: 'muted' }, t.hintLocked)]));
    }

    function chip(c) {
      if (busy) return;
      input.value = c;
      if (c.endsWith(' ')) focusInput();
      else submit();
    }
    // Aggiunge un pezzo scoperto alla riga, con uno spazio se serve.
    function insert(text) {
      if (busy) return;
      const v = input.value;
      input.value = isPasswordPrompt(g) ? text : v && !/[\s@/]$/.test(v) ? `${v} ${text}` : v + text;
      focusInput();
    }

    function celebrate(stepDone) {
      toast.replaceChildren(fill(t.toast, { n: stepDone + 1 }), el('span', { class: 'tg' }, fill(t.toastGoal, { goal: t.objectives[STEPS[stepDone]] })));
      toast.hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { toast.hidden = true; }, TOAST_TIME);
    }

    function submit() {
      if (busy || g.won) return;
      const value = input.value;
      input.value = '';
      back = 0;
      // La password non si mostra, non va in cronologia e non si scrive in console (RNF-6.2).
      if (!isPasswordPrompt(g)) {
        if (!value.trim()) return;
        history.push(value);
        print(`${prompt(g)} ${value}`, 'cmd');
      }
      const before = g.step;
      const out = run(g, value);
      if (out.clear) log.replaceChildren();
      const lines = out.lines.flatMap(l => toText(l).map(s => [s, l.tone]));
      const after = () => {
        const advanced = g.step > before;
        refresh(advanced ? before : -1);
        if (advanced || out.win) celebrate(advanced ? before : STEPS.length - 1);
        if (out.win) won();
        else focusInput();
      };
      if (!out.animate || reduced) { for (const [s, tone] of lines) print(s, tone); after(); return; }
      // hydra: le righe arrivano una alla volta, come un attacco vero.
      busy = true;
      input.disabled = true;
      let i = 0;
      const id = setInterval(() => {
        const [s, tone] = lines[i++];
        print(s, tone);
        if (i >= lines.length) { clearInterval(id); busy = false; input.disabled = false; after(); }
      }, LINE_DELAY);
      signal.addEventListener('abort', () => clearInterval(id));
    }

    function won() {
      input.disabled = true;
      keys.hidden = true;
      count.textContent = `${STEPS.length} / ${STEPS.length}`;
      progress.style.width = '100%';
      goals.lastChild.className = 'done flash';
      goals.lastChild.firstChild.textContent = '✓';
      form.replaceChildren(button(t.toResult, () => result(g), { class: 'primary' }));
      form.querySelector('button').focus();
    }
  }

  // ----- esito: il rapporto per Michael -----
  function result(g) {
    hintBtn.hidden = true;
    scorePill.hidden = true;
    root.classList.remove('open');
    show(el('div', { class: 'card report' },
      el('div', { class: 'stamp', 'aria-hidden': 'true' }, t.reportStamp),
      el('p', { class: 'kicker' }, t.reportTitle),
      el('h3', {}, `✓ ${t.winTitle}`),
      el('dl', {},
        el('dt', {}, t.reportTarget), el('dd', {}, t.reportTargetValue),
        el('dt', {}, t.notes.password), el('dd', {}, el('code', {}, SECRET), ' ', t.winWhy)),
      el('h4', {}, t.winDefenseTitle),
      el('ul', {}, ...t.winDefenses.map(d => el('li', {}, d))),
      el('p', { class: 'ethics' }, t.winEthics),
      el('div', { class: 'foot' },
        el('div', {},
          el('p', { class: 'score' }, fill(t.winScore, { score: score(g) })),
          el('p', { class: 'muted' }, fill(t.winStats, { hints: g.hints2, fails: g.failTotal }))),
        button(t.close, () => finish(true), { class: 'primary' }))));
  }

  tutorial(0);
}
