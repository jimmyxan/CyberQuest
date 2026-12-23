// Finestra dell'attività. Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
import texts from './texts.js';
import { TARGETS } from './data.js';
import * as L from './logic.js';
import { portrait, icon, word, city } from './pixel.js';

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
const GUARD = 300;        // ms: dopo un cambio di schermata i clic vengono ignorati (doppi clic)
const READ_STEP = 1300;   // ms tra una reazione e la successiva

const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m);

function start({ root, t, done, nick, finish, signal }) {
  const g = L.newGame();
  let shownAt = -Infinity;
  let timer = 0;
  signal.addEventListener('abort', () => clearInterval(timer));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Doppio clic: il secondo cadrebbe su un pulsante della schermata nuova. Esci funziona sempre.
  root.addEventListener('click', e => {
    if (performance.now() - shownAt < GUARD && !e.target.closest('.exit')) { e.stopPropagation(); e.preventDefault(); }
  }, true);

  // Tab resta dentro la finestra: dall'ultimo pulsante si torna al primo e viceversa.
  root.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const all = [...root.querySelectorAll('button:not(:disabled)')];
    const now = document.activeElement;
    if (e.shiftKey ? now === all[0] || now === root : now === all.at(-1)) {
      e.preventDefault();
      all.at(e.shiftKey ? -1 : 0).focus();
    }
  });

  const body = el('div', { class: 'body' });
  root.setAttribute('aria-label', t.title);
  root.append(
    city(), el('div', { class: 'rain', 'aria-hidden': 'true' }),
    el('header', {},
      el('div', { class: 'heading' }, el('small', {}, t.place), title('h2', t.title)),
      el('button', { type: 'button', class: 'exit', onclick: () => finish(false) }, t.exit)),
    body);

  const show = (name, ...nodes) => {
    clearInterval(timer);
    body.className = `body ${name}`;
    body.replaceChildren(...nodes);
    body.scrollTop = 0;
    shownAt = performance.now();
    root.focus({ preventScroll: true });
  };

  // ---------- pezzi comuni ----------
  // Titolo a pixel: il disegno per chi guarda, il testo per i lettori di schermo.
  function title(tag, text, color, low) {
    return el(tag, { class: 'px' }, word(text, color, low), el('span', { class: 'sr' }, text));
  }
  const btn = (text, onclick, cls = '', attrs = {}) => el('button', { type: 'button', class: cls, onclick, ...attrs }, text);
  const levelRow = n => el('p', { class: 'level' }, el('span', {}, fill(t.board.level, { n })),
    el('span', { class: 'cells', 'aria-hidden': 'true' }, ...Array.from({ length: 6 }, (_, i) => el('i', { class: i < n ? 'on' : '' }))));
  const talk = lines => el('div', { class: 'talk' }, ...lines.map(({ who, text }) => (who === 'none'
    ? el('p', { class: 'narr' }, text)
    : el('div', { class: `line ${who}` }, portrait(who), el('p', {}, el('b', {}, who === 'you' ? nick : t.vera), text)))));

  // ---------- introduzione ----------
  const intro = i => {
    const s = t.intro[i];
    const last = i === t.intro.length - 1;
    show('intro', el('section', { class: 'win' },
      title('h3', s.title), talk(s.lines),
      el('div', { class: 'actions' },
        el('span', { class: 'dots' }, `${i + 1}/${t.intro.length}`),
        ...(i ? [btn(t.back, () => intro(i - 1))] : []),
        ...(done && !last ? [btn(t.skip, board)] : []),
        btn(last ? t.begin : t.next, () => (last ? board() : intro(i + 1)), 'primary'))));
  };

  // ---------- bacheca ----------
  const board = () => {
    const x = t.board;
    const cards = TARGETS.map(p => {
      const who = t.targets[p.id], won = g.won.has(p.id);
      return el('article', { class: `card${won ? ' won' : ''}` },
        portrait(p.id),
        el('div', { class: 'who' }, title('h4', who.name), levelRow(p.level), el('p', { class: 'job' }, who.job), el('p', {}, who.teaser),
          won ? el('p', { class: 'tag' }, `✓ ${x.fooled}`) : ''),
        btn(won ? x.again : x.study, () => study(L.newAttempt(p.id)), won ? '' : 'primary', { 'aria-label': `${won ? x.again : x.study}: ${who.name}` }));
    });
    show('board',
      el('div', { class: 'win top' },
        el('div', {}, title('h3', x.title), el('p', {}, x.hint)),
        ...(L.canFinish(g) ? [btn(x.finish, end, 'primary')] : [])),
      el('div', { class: 'cards' }, ...cards));
  };

  // ---------- carta d'identità ----------
  // Grande nella schermata del profilo, compatta accanto alla mail.
  const idCard = (id, cls = '') => {
    const p = L.target(id), who = t.targets[id];
    return el('section', { class: `idcard ${cls}` },
      el('small', { class: 'strip' }, t.card.kicker),
      el('div', { class: 'id' }, portrait(id), el('div', {}, title('h3', who.name, '#3b0764', '#a21caf'), el('p', {}, el('b', {}, who.full)), el('p', {}, who.job), levelRow(p.level))),
      el('dl', { class: 'facts' }, ...p.facts.map(f => el('div', { class: f }, icon(f), el('dt', {}, t.card.facts[f]), el('dd', {}, who.facts[f])))));
  };

  const study = a => show('study', idCard(a.id),
    el('div', { class: 'actions' }, btn(t.card.board, board), btn(t.card.compose, () => compose(a, L.nextEmpty(a)), 'primary')));

  // ---------- mail guidata ----------
  // Mette nel testo della mail un elemento al posto di ogni {spazio}.
  const parts = (text, gap) => text.split(/(\{\w+\})/).filter(Boolean).map(s => (/^\{\w+\}$/.test(s) ? gap(s.slice(1, -1)) : s));
  const mailView = (who, gap) => el('div', { class: 'mail' },
    el('dl', {},
      el('dt', {}, t.compose.from), el('dd', {}, ...parts(who.mail.from, gap)),
      el('dt', {}, t.compose.to), el('dd', {}, who.mail.to),
      el('dt', {}, t.compose.subject), el('dd', {}, ...parts(who.mail.subject, gap))),
    ...who.mail.body.map(line => el('p', {}, ...parts(line, gap))),
    el('div', { class: 'cta' }, ...parts(who.mail.button, gap)));

  const compose = (a, slotId) => {
    const p = L.target(a.id), who = t.targets[a.id], x = t.compose;
    const left = el('section', { class: 'win write' });
    const right = el('section', { class: 'win ask' });
    const draw = (id, focus) => {
      const filled = Object.keys(a.picks).length;
      const gap = s => el('button', { type: 'button', class: `gap${a.picks[s] ? ' full' : ''}`, 'data-k': s, 'aria-pressed': String(s === id), onclick: () => { draw(s, `[data-k="${s}"]`); right.scrollIntoView({ block: 'nearest' }); } },
        a.picks[s] ? who.slots[s].options[a.picks[s]][0] : `▢ ${x.gap}`);
      left.replaceChildren(title('h3', x.title), mailView(who, gap), el('p', { class: 'tip' }, x.hint));
      right.replaceChildren(
        el('small', {}, fill(x.progress, { n: filled, max: p.slots.length })),
        el('h4', {}, who.slots[id].q),
        el('div', { class: 'options' }, ...a.order[id].map(o => btn(`${a.picks[id] === o ? '▣' : '▢'} ${who.slots[id].options[o][0]}`, e => {
          // Il secondo clic di un doppio clic cadrebbe sulla domanda successiva.
          if (e.detail > 1) return;
          L.pick(a, id, o);
          draw(L.nextEmpty(a, id) ?? id, L.isReady(a) ? '.send' : '.options button');
        }, 'option', { 'aria-pressed': String(a.picks[id] === o) }))),
        el('div', { class: 'actions' }, btn(t.card.board, board),
          btn(x.send, () => read(a), 'primary send', L.isReady(a) ? {} : { disabled: '' })));
      if (focus) root.querySelector(focus)?.focus({ preventScroll: true });
    };
    draw(slotId);
    show('compose', idCard(a.id, 'compact'), left, right);
  };

  // ---------- la persona legge ----------
  const read = a => {
    const who = t.targets[a.id], x = t.read;
    const result = L.send(g, a);
    if (!result) return;
    const log = el('div', { class: 'log', role: 'log' });
    const foot = el('div', { class: 'actions' });
    let i = 0;
    const step = () => {
      const s = result.steps[i++];
      log.append(el('div', { class: `react ${s.ok ? 'ok' : 'bad'}` },
        el('q', {}, who.slots[s.slot].options[s.option][0]),
        el('p', {}, el('b', {}, s.ok ? '✓ ' : '✗ '), who.slots[s.slot].options[s.option][1])));
      log.lastChild.scrollIntoView({ block: 'nearest' });
      if (i === result.steps.length) over();
    };
    const over = () => {
      clearInterval(timer);
      log.append(el('p', { class: `verdict ${result.fooled ? 'ok' : 'bad'}` }, fill(result.fooled ? x.clicked : x.binned, { name: who.name })));
      const next = result.fooled
        ? btn(x.go, () => trap(a), 'primary')
        : btn(x.retry, () => compose(a, L.retry(a, result)), 'primary');
      foot.replaceChildren(next);
      shownAt = performance.now();
      next.focus({ preventScroll: true });
      next.scrollIntoView({ block: 'nearest' });
    };
    const all = () => { while (i < result.steps.length) step(); };
    show('read', el('section', { class: 'win' },
      el('div', { class: 'id' }, portrait(a.id), title('h3', fill(x.title, { name: who.name }))), log, foot));
    if (calm) return all();
    foot.append(btn(x.all, all));
    step();
    if (i < result.steps.length) timer = setInterval(step, READ_STEP);
  };

  // ---------- pagina finta e lezione ----------
  const trap = a => {
    const { trap: s } = t.targets[a.id], x = t.trap;
    show('trap', el('section', { class: 'win' },
      title('h3', x.title),
      el('div', { class: 'cols' },
        el('div', { class: 'page' },
          el('div', { class: 'url' }, el('b', {}, `⚠ ${x.warn}`), s.url),
          el('div', { class: 'form' }, el('strong', {}, s.site),
            el('span', {}, x.user), el('code', {}, s.user), el('span', {}, x.pass), el('code', {}, '••••••••')),
          el('p', { class: 'sent' }, `→ ${x.sent}`)),
        talk(s.lines)),
      el('div', { class: 'actions' }, btn(x.next, () => lesson(a), 'primary'))));
  };

  const lesson = a => {
    const { lesson: s } = t.targets[a.id], x = t.lesson;
    show('lesson', el('section', { class: 'win' },
      title('h3', x.title, '#cffafe', '#22d3ee'),
      el('h4', {}, x.signs), el('ul', {}, ...s.signs.map(v => el('li', {}, v))),
      el('h4', {}, x.defence), el('p', {}, s.defence),
      el('div', { class: 'actions' }, btn(x.other, board), btn(t.board.finish, end, 'primary'))));
  };

  const end = () => show('end', el('section', { class: 'win' },
    title('h3', t.end.title), talk(t.end.lines),
    el('ul', {}, ...t.end.recap.map(v => el('li', {}, v))),
    el('div', { class: 'actions' }, btn(t.end.close, () => finish(true), 'primary'))));

  intro(0);
}
