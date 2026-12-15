// Finestra dell'attività. Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// Attività bh_ssh (SSH con attacco a dizionario). Specifica: docs/blackhat_ssh.md
import texts from './texts.js';
import {
  STEPS, newGame, run, stepId, isPasswordPrompt, prompt, chipsFor, requestHint, hintInfo, score,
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
const LINE_DELAY = 90;   // ms tra una riga e l'altra durante l'attacco di hydra

function start({ root, t, done, nick, finish, signal }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Ignora i clic che arrivano subito dopo un cambio di schermata (doppio clic, Invio tenuto premuto).
  let shownAt = 0;
  const button = (text, fn, attrs = {}) =>
    el('button', { type: 'button', ...attrs, onclick: e => { if (performance.now() - shownAt >= 300) fn(e); } }, text);

  const step = el('span', { class: 'step', 'aria-live': 'polite' });
  let onHint = () => {};   // lo imposta il terminale
  const hintBtn = button(t.hint, () => onHint(), { class: 'hint-btn', hidden: '' });
  const body = el('div', { class: 'body' });
  root.append(
    el('header', {},
      el('div', { class: 'heading' }, el('h2', {}, t.title), step),
      el('div', { class: 'actions' }, hintBtn, el('button', { type: 'button', onclick: () => finish(false) }, t.exit))),
    body);

  const show = (...nodes) => {
    body.replaceChildren(...nodes);
    body.scrollTop = 0;
    shownAt = performance.now();
    root.focus();
  };

  // ----- tutorial: 3 schermate, saltabile se già completata -----
  const tutorial = i => {
    const page = t.tutorial[i];
    const last = i === t.tutorial.length - 1;
    step.textContent = `${i + 1} / ${t.tutorial.length}`;
    show(el('div', { class: 'card' },
      el('h3', {}, page.title),
      el('p', {}, fill(page.text, { nick })),
      el('div', { class: 'actions' },
        button(last ? t.begin : t.next, () => (last ? terminal() : tutorial(i + 1)), { class: 'primary' }),
        ...(done && !last ? [button(t.skip, terminal)] : []))));
  };

  // ----- terminale -----
  function terminal() {
    const g = newGame();
    const history = [];
    let back = 0;          // posizione nella cronologia (freccia su/giù)
    let busy = false;      // true mentre hydra scrive le sue righe

    const goal = el('p', { class: 'goal', 'aria-live': 'polite' });
    const goals = el('ol', { class: 'goals', 'aria-hidden': 'true' });
    const log = el('div', { class: 'term', role: 'log', 'aria-live': 'polite', 'aria-label': t.terminalLabel, tabindex: '0' });
    const hintBox = el('div', { class: 'hintbox', hidden: '' });
    const label = el('label', { class: 'prompt', for: `mg-${ID}-cmd` });
    const input = el('input', {
      id: `mg-${ID}-cmd`, type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'send',
    });
    const form = el('form', { class: 'line' }, label, input, el('button', { type: 'submit', class: 'primary' }, t.send));
    const chips = el('div', { class: 'chips', role: 'group', 'aria-label': t.quickLabel });

    form.addEventListener('submit', e => { e.preventDefault(); submit(); });
    input.addEventListener('keydown', e => {
      if (isPasswordPrompt(g) || !history.length) return;
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        back = Math.max(0, Math.min(history.length, back + (e.key === 'ArrowUp' ? 1 : -1)));
        input.value = back ? history[history.length - back] : '';
      }
    });

    hintBtn.hidden = false;
    onHint = () => showHint(true);
    show(el('div', { class: 'game' }, el('div', { class: 'goalbar' }, goal, goals), log, hintBox, form, chips));
    for (const line of t.intro) print(line, 'info');
    refresh();
    input.focus();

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

    function refresh() {
      const id = stepId(g);
      step.textContent = fill(t.stepLabel, { n: g.step + 1, total: STEPS.length });
      goal.replaceChildren(el('strong', {}, `${t.objectiveLabel}: `), t.objectives[id]);
      goals.replaceChildren(...STEPS.map((s, i) => el('li', { class: i < g.step ? 'done' : i === g.step ? 'now' : '' }, i < g.step ? '✓' : String(i + 1))));
      const pw = isPasswordPrompt(g);
      label.textContent = pw ? t.passwordLabel : prompt(g);
      input.type = pw ? 'password' : 'text';
      input.setAttribute('aria-label', pw ? t.passwordLabel : t.inputLabel);
      chips.hidden = pw;
      chips.replaceChildren(...chipsFor(g).map(c => button(c.trim(), () => chip(c), { class: 'chip' })));
      if (!hintBox.hidden) showHint(false);
    }

    function chip(c) {
      if (busy) return;
      if (c.endsWith(' ')) { input.value = c; input.focus(); input.setSelectionRange(c.length, c.length); }
      else { input.value = c; submit(); }
    }

    function submit() {
      if (busy || g.won) return;
      const value = input.value;
      input.value = '';
      back = 0;
      const pw = isPasswordPrompt(g);
      // La password non si mostra, non va in cronologia e non si scrive in console (RNF-6.2).
      if (!pw) {
        if (!value.trim()) return;
        history.push(value);
        print(`${prompt(g)} ${value}`, 'cmd');
      }
      const out = run(g, value);
      if (out.clear) log.replaceChildren();
      const lines = out.lines.flatMap(l => toText(l).map(s => [s, l.tone]));
      const after = () => {
        refresh();
        if (out.win) won();
        else input.focus();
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

    // Pulsante Suggerimento: primo livello la forma, secondo il comando completo (spec §7).
    function showHint(ask) {
      const h = ask ? requestHint(g) : hintInfo(g);
      hintBox.hidden = false;
      const full = h.full;
      hintBox.replaceChildren(
        el('h3', {}, t.hintTitle),
        el('code', {}, h.form),
        el('p', {}, t.hintExplain[h.step]),
        ...(full
          ? [el('p', {}, t.hintFullLabel, ' ', el('code', {}, h.full)),
            button(t.hintUse, () => { input.value = h.full; input.focus(); })]
          : h.canFull
            ? [button(t.hintFull, () => showHint(true))]
            : [el('p', { class: 'muted' }, t.hintLocked)]),
        button(t.hintClose, () => { hintBox.hidden = true; input.focus(); }));
      log.scrollTop = log.scrollHeight;
    }

    function won() {
      input.disabled = true;
      chips.hidden = true;
      form.replaceChildren(button(t.toResult, () => result(g), { class: 'primary' }));
      form.querySelector('button').focus();
    }
  }

  // ----- esito -----
  function result(g) {
    hintBtn.hidden = true;
    step.textContent = '';
    show(el('div', { class: 'card' },
      el('h3', {}, `✓ ${t.winTitle}`),
      el('p', {}, el('strong', {}, fill(t.winPassword, { password: SECRET }))),
      el('p', {}, t.winWhy),
      el('h4', {}, t.winDefenseTitle),
      el('ul', {}, ...t.winDefenses.map(d => el('li', {}, d))),
      el('p', {}, t.winEthics),
      el('p', { class: 'score' }, fill(t.winScore, { score: score(g) })),
      el('p', { class: 'muted' }, fill(t.winStats, { hints: g.hints2, fails: g.failTotal })),
      el('div', { class: 'actions' }, button(t.close, () => finish(true), { class: 'primary' }))));
  }

  tutorial(0);
}
