// Finestra dell'attività wh_crypto (Crittografia). Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// Specifica: docs/whitehat_attivita.md §2. Tre parti: A. Cesare, B. Vigenère, C. End-to-end.
import texts from './texts.js';
import { normalize, shift, shiftOf, caesar, vigenere, caesarRows, vigRows, randomKey, caesarChallenge, caesarHint,
         vigChallenge, vigRevealed, vigCorrect, scramble, WORD_MAX, KEYWORD_MAX, VIG_TRIES_MAX, E2E_STEPS, AUTO_MS } from './logic.js';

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

// ---------- aiuti comuni alle attività White Hat (copiati in ogni cartella: la guida vieta di condividerli) ----------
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
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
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

// Animazioni annullabili: anim() ferma quella in corso e ne apre una nuova; wait() rispetta "riduci movimento".
function animator(signal) {
  let cur = null;
  signal.addEventListener('abort', () => cur?.abort());
  const anim = () => { cur?.abort(); cur = new AbortController(); return cur.signal; };
  const wait = (ms, s, always = false) => new Promise(ok => {
    if (s.aborted) return;
    const id = setTimeout(ok, always || !reduced() ? ms : 0);
    s.addEventListener('abort', () => clearTimeout(id), { once: true });
  });
  return { anim, wait };
}

// ---------- la tua attività ----------
const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="12" r="5" fill="none" stroke="#7dd3fc" stroke-width="2.6"/><path d="M13 12h9M18 12v4M21 12v3" stroke="#8bf5a6" stroke-width="2.6" stroke-linecap="square"/></svg>';
const ABC = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const sign = s => (s > 0 ? `+${s}` : s < 0 ? `−${-s}` : '0');
const POS = { anna: [16, 26], server: [50, 26], bruno: [84, 26], snoop: [50, 66] };   // scena end-to-end, in %

// Tabella con le etichette delle righe: rows = [[etichetta, cella, cella, …], …]
const grid = (rows, cls = '') => el('div', { class: 'tblwrap' }, el('table', { class: `tbl ${cls}` },
  el('tbody', {}, rows.map(([label, ...cells]) => el('tr', {}, el('th', { scope: 'row' }, label), cells.map((c, j) => el('td', { 'data-col': j }, c)))))));

// finish(true) = completata, finish(false) = uscita.
function start({ root, t, done, finish, signal }) {
  const { show } = shell({ root, t, finish, signal, icon: ICON });
  const { anim, wait } = animator(signal);
  let reached = done ? 2 : 0;            // parti raggiungibili dall'indicatore
  const PARTS = [aIntro, bIntro, () => e2e(0)];
  const goPart = i => { reached = Math.max(reached, i); anim(); PARTS[i](); };

  const stepper = part => el('ol', { class: 'steps', 'aria-label': t.title }, t.parts.map((name, i) => {
    const label = `${i < reached && i !== part ? '✓ ' : ''}${name}`;
    return el('li', {}, i === part ? el('span', { 'aria-current': 'step' }, label)
      : i <= reached ? btn(label, () => goPart(i)) : el('span', {}, label));
  }));
  const head = (part, title) => [stepper(part), el('h3', { tabindex: '-1' }, title)];
  const nav = (...b) => el('div', { class: 'row end nav' }, ...b);

  // selettore della chiave di Cesare: − valore +, e facoltativo "casuale"
  function keyPicker(get, put, random) {
    const out = el('output', { class: 'kval mono', 'aria-live': 'polite' }, String(get()));
    const to = v => { put(((v - 1 + 25) % 25) + 1); out.textContent = String(get()); };
    return el('div', { class: 'row keypick', role: 'group', 'aria-label': t.key },
      el('span', { class: 'lbl' }, t.key),
      btn('−', () => to(get() - 1), '', { 'aria-label': t.minus }), out,
      btn('+', () => to(get() + 1), '', { 'aria-label': t.plus }),
      random && btn(`🎲 ${t.randomKey}`, () => to(randomKey())));
  }
  const textInput = (id, value, max, label, rule) => {
    const input = el('input', { id, value, maxlength: max, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', class: 'mono' });
    input.addEventListener('input', () => { const v = normalize(input.value).slice(0, max); if (v !== input.value) input.value = v; });
    return [el('label', { for: id }, label, ' ', el('span', { class: 'muted small' }, `(${rule})`)), input];
  };

  // ---------- A. Cesare ----------
  function aIntro() {
    const word = t.exCaesar, k = 3;
    const top = ABC.map(c => el('span', {}, c)), bot = ABC.map(c => el('span', {}, c));
    const lab = el('p', { class: 'lab' }, fill(t.abcCipher, { k: 0 }));
    const out = el('p', { class: 'exout mono', 'aria-live': 'polite' });
    async function run() {
      const s = anim();
      out.textContent = '';
      for (let i = 0; i <= k; i++) {                     // l'alfabeto sotto scorre di k posizioni
        bot.forEach((c, j) => { c.textContent = shift(ABC[j], i); });
        lab.textContent = fill(t.abcCipher, { k: i });
        if (i < k) { await wait(500, s); }
      }
      const cipher = caesar(word, k);
      for (let n = 1; n <= word.length; n++) {           // lettera per lettera
        const j = shiftOf(word[n - 1]);
        [...top, ...bot].forEach((c, x) => c.classList.toggle('hl', x % 26 === j));
        out.textContent = `${word.slice(0, n)} → ${cipher.slice(0, n)}`;
        await wait(900, s);
      }
      [...top, ...bot].forEach(c => c.classList.remove('hl'));
    }
    show(...head(0, t.parts[0]),
      el('p', { html: t.caesarIntro }),
      el('div', { class: 'card abc' },
        el('div', { 'aria-hidden': 'true', class: 'abcbox' },
          el('p', { class: 'lab' }, t.abcPlain), el('div', { class: 'abcrow' }, top), lab, el('div', { class: 'abcrow bot' }, bot)),
        out,
        el('div', { class: 'row' }, btn(`↻ ${t.play}`, run))),
      nav(done && btn(t.skip, aOffer), btn(t.next, aTry, 'main')));
    run();
  }

  function aTry() {
    let k = randomKey();
    const id = `${root.id}-cw`;
    const [lab, input] = textInput(id, t.exCaesar, WORD_MAX, t.word, t.wordRule);
    const table = el('div', { 'aria-live': 'polite' });
    const draw = () => {
      const w = normalize(input.value);
      if (!w) return set(table, el('p', { class: 'muted' }, t.wordRule));
      const r = caesarRows(w, k);
      set(table, grid([[t.rowMsg, ...r.map(x => x.p)], [t.rowShift, ...r.map(x => sign(x.s))], [t.rowOut, ...r.map(x => x.c)]]));
    };
    input.addEventListener('input', draw);
    show(...head(0, t.parts[0]),
      el('p', {}, t.caesarTry),
      el('div', { class: 'card' }, lab, input, keyPicker(() => k, v => { k = v; draw(); }, true), table),
      nav(btn(t.prev, aIntro), btn(t.next, aOffer, 'main')));
    draw();
  }

  function offer(part, question, yes, no) {
    show(...head(part, t.parts[part]), el('p', { class: 'note' }, question),
      nav(btn(t.no, no), btn(t.yes, yes, 'main')));
  }
  const aOffer = () => offer(0, t.offerCaesar, () => aChallenge(), () => goPart(1));

  function aChallenge(prev) {
    const c = caesarChallenge(t.words, Math.random, prev);
    let k = 1, errors = 0;
    const tries = el('ul', { class: 'tries mono', 'aria-label': t.attempts });
    const msg = el('div', { role: 'status' });
    const out = el('div', { class: 'grid1' });              // tabella del risultato, a destra sopra i tentativi
    const play = el('div', { class: 'card' },
      keyPicker(() => k, v => { k = v; }),
      el('div', { class: 'row' }, btn(t.tryBtn, attempt, 'main'), btn(t.giveUp, () => over(false))),
      msg);
    const tried = new Set();
    function attempt() {
      if (k === c.key) return over(true);
      if (tried.has(k)) return;                          // la stessa chiave non conta due volte
      tried.add(k);
      errors++;
      tries.prepend(el('li', {}, `✗ ${fill(t.attemptLine, { k, w: caesar(c.cipher, -k) })}`));
      set(msg, el('p', { class: 'bad' }, `✗ ${t.wrongKey}`), caesarHint(errors) && el('p', { class: 'note' }, `💡 ${t.caesarHint}`));
    }
    function over(win) {
      const r = caesarRows(c.cipher, c.key, -1);           // lo spostamento all'indietro
      set(play,
        el('p', { class: `note ${win ? 'ok' : 'ko'}`, tabindex: '-1' }, win ? `✓ ${t.caesarWin}` : fill(t.gaveUp, { k: c.key, w: c.word })),
        el('div', { class: 'row end' }, btn(t.another, () => aChallenge(c.word)), btn(t.goOn, () => goPart(1), 'main')));
      set(out, grid([[t.cipherWord, ...r.map(x => x.p)], [t.rowShift, ...r.map(x => sign(x.s))], [t.rowOut, ...r.map(x => x.c)]]));
      play.querySelector('[tabindex="-1"]').focus();
    }
    show(stepper(0),
      el('div', { class: 'split duel' },
        el('div', { class: 'grid1' }, el('h3', { tabindex: '-1' }, t.challengeCaesar), el('p', { class: 'cipher mono', 'aria-label': `${t.cipherWord}: ${c.cipher}` }, c.cipher), play),
        el('div', { class: 'card' }, out, el('p', { class: 'lbl' }, t.attempts), tries)));
  }

  // ---------- B. Vigenère ----------
  function bIntro() {
    const [word, key] = t.exVig;
    const r = vigRows(word, key);
    const table = grid([[t.rowMsg, ...r.map(x => x.p)], [t.rowKey, ...r.map(x => x.k)], [t.rowShift, ...r.map(x => sign(x.s))], [t.rowOut, ...r.map(x => x.c)]], 'anim');
    async function run() {
      const s = anim();
      const cols = j => table.querySelectorAll(`td[data-col="${j}"]`);
      table.querySelectorAll('td').forEach(td => td.classList.add('off'));
      for (let j = 0; j < word.length; j++) {             // colonna per colonna
        await wait(j ? 700 : 300, s);
        cols(j).forEach(td => td.classList.remove('off'));
      }
    }
    show(...head(1, t.parts[1]),
      el('div', { class: 'split' },
        el('div', { class: 'card' }, table, el('div', { class: 'row' }, btn(`↻ ${t.play}`, run))),
        el('div', { class: 'grid1' },
          el('p', { html: t.vigIntro }),
          el('p', { class: 'note' }, t.vigMillions),
          nav(done && btn(t.skip, bOffer), btn(t.prev, () => goPart(0)), btn(t.next, bTry, 'main')))));
    run();
  }

  function bTry() {
    const [lw, iw] = textInput(`${root.id}-vw`, t.exVig[0], WORD_MAX, t.word, t.wordRule);
    const [lk, ik] = textInput(`${root.id}-vk`, t.exVig[1], KEYWORD_MAX, t.keyword, t.keywordRule);
    const table = el('div', { 'aria-live': 'polite' });
    const draw = () => {
      const w = normalize(iw.value), k = normalize(ik.value);
      if (!w) return set(table, el('p', { class: 'muted' }, t.wordRule));
      if (k.length < 2) return set(table, el('p', { class: 'muted' }, t.keywordRule));
      const r = vigRows(w, k);
      set(table, grid([[t.rowMsg, ...r.map(x => x.p)], [t.rowKey, ...r.map(x => x.k)], [t.rowShift, ...r.map(x => sign(x.s))], [t.rowOut, ...r.map(x => x.c)]]));
    };
    iw.addEventListener('input', draw);
    ik.addEventListener('input', draw);
    show(...head(1, t.parts[1]),
      el('p', {}, t.vigTry),
      el('div', { class: 'card' }, el('div', { class: 'fields' }, el('div', {}, lw, iw), el('div', {}, lk, ik)), table),
      nav(btn(t.prev, bIntro), btn(t.next, bOffer, 'main')));
    draw();
  }

  const bOffer = () => offer(1, t.offerVig, () => bChallenge(), () => goPart(2));

  function bChallenge(prev) {
    const v = vigChallenge(t.pairs, Math.random, prev);
    let errors = 0;
    const tried = new Set();
    const id = `${root.id}-vg`;
    const input = el('input', { id, maxlength: v.key.length, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', class: 'mono' });
    input.addEventListener('input', () => { const g = normalize(input.value).slice(0, v.key.length); if (g !== input.value) input.value = g; });
    input.addEventListener('keydown', e => { if (e.key === 'Enter') attempt(); });
    const tries = el('ul', { class: 'tries mono', 'aria-label': t.attempts });
    const reveal = el('p', { class: 'warn', 'aria-live': 'polite' });
    const msg = el('div', { role: 'status' });
    const out = el('div', { class: 'grid1' });              // tabella dell'ultimo tentativo, a destra sopra i tentativi
    const play = el('div', { class: 'card' },
      el('label', { for: id }, t.keyword),
      el('div', { class: 'row guess' }, input, btn(t.tryBtn, attempt, 'main'), btn(t.giveUp, () => over(false))),
      msg);
    const table = g => {
      const r = vigRows(v.cipher, g, -1);
      return grid([[t.cipherWord, ...r.map(x => x.p)], [t.rowKey, ...r.map(x => x.k)], [t.rowShift, ...r.map(x => sign(x.s))], [t.rowOut, ...r.map(x => x.c)]]);
    };
    function attempt() {
      const g = normalize(input.value);
      if (!g) return input.focus();
      if (vigCorrect(v.key, g)) return over(true);
      if (tried.has(g)) return;
      tried.add(g);
      errors++;
      tries.prepend(el('li', {}, `✗ ${fill(t.attemptLine, { k: g, w: vigenere(v.cipher, g, -1) })}`));
      if (tries.children.length > VIG_TRIES_MAX) tries.lastChild.remove();
      const rv = vigRevealed(v.key, errors);
      reveal.textContent = rv ? `💡 ${fill(t.revealed, { k: rv })}` : '';
      set(msg, el('p', { class: 'bad' }, `✗ ${t.wrongKey}`));
      set(out, table(g));
    }
    function over(win) {
      set(play,
        el('p', { class: `note ${win ? 'ok' : 'ko'}`, tabindex: '-1' }, win ? `✓ ${t.vigWin}` : fill(t.gaveUp, { k: v.key, w: v.word })),
        el('div', { class: 'row end' }, btn(t.another, () => bChallenge(v.src)), btn(t.goOn, () => goPart(2), 'main')));
      set(out, table(v.key));
      play.querySelector('[tabindex="-1"]').focus();
    }
    show(stepper(1),
      el('div', { class: 'split duel' },
        el('div', { class: 'grid1' },
          el('h3', { tabindex: '-1' }, t.challengeVig),
          el('p', { class: 'cipher mono', 'aria-label': `${t.cipherWord}: ${v.cipher}` }, v.cipher),
          el('dl', { class: 'facts' },
            el('dt', {}, t.keyLength), el('dd', { class: 'mono' }, String(v.key.length)),
            el('dt', {}, t.hint), el('dd', {}, v.hint)),
          reveal, play),
        el('div', { class: 'card' }, out, el('p', { class: 'lbl' }, t.attempts), tries)));
  }

  // ---------- C. End-to-end ----------
  let auto = false;
  function e2e(i) {
    const E = t.e2e, last = i === E2E_STEPS - 1;
    const X = scramble(E.message), BOX = '📦🔒';
    const node = (who, icon, name) => {
      const bubble = el('p', { class: 'bubble' });
      const n = el('div', { class: `node ${who}`, style: `left:${POS[who][0]}%;top:${POS[who][1]}%` },
        el('span', { class: 'ico', 'aria-hidden': 'true' }, icon), el('b', {}, name),
        (who === 'anna' || who === 'bruno') && el('span', { class: 'keys', 'aria-hidden': 'true' }, '🔓🔑'), bubble);
      return { n, bubble };
    };
    const N = { anna: node('anna', '📱', E.anna), server: node('server', '🖥️', E.server), bruno: node('bruno', '📱', E.bruno), snoop: node('snoop', '🕵️', E.curious) };
    const pad = el('span', { class: 'chip' }, `🔓 ${E.bruno}`);
    const tok = el('span', { class: 'tok', 'aria-hidden': 'true' });
    const scene = el('div', { class: `scene s${i}` }, el('div', { class: 'wire' }), N.anna.n, N.server.n, N.bruno.n, N.snoop.n, tok,
      el('p', { class: 'legend' }, `🔓 ${E.pub} · 🔑 ${E.priv}`));

    // stato a fine passo n
    const paint = n => {
      const say = { anna: n === 2 ? `${BOX} ${X}` : '', server: n >= 3 ? X : '', snoop: n >= 3 ? X : '',
                    bruno: n === 3 ? `${BOX} ${X}` : n >= 4 ? `🔓 ${E.message}` : '' };
      for (const w of Object.keys(N)) { N[w].bubble.textContent = say[w]; N[w].bubble.hidden = !say[w]; }
      N.bruno.bubble.classList.toggle('plain', n >= 4);
      if (n === 1) N.anna.bubble.before(pad); else pad.remove();
      tok.hidden = true;
    };
    const to = who => { tok.style.left = `${POS[who][0]}%`; tok.style.top = `${POS[who][1]}%`; };
    const fly = async (s, icon, ...path) => {
      tok.textContent = icon;
      tok.style.transition = 'none'; to(path[0]); tok.hidden = false;
      tok.getBoundingClientRect(); tok.style.transition = '';     // riparte dal primo punto senza scivolare
      for (const w of path.slice(1)) { await wait(60, s); to(w); await wait(900, s); }
    };

    async function run(forward) {
      const s = anim();
      paint(forward ? i - 1 : i);
      if (forward) {
        if (i === 1) await fly(s, '🔓', 'bruno', 'server', 'anna');
        if (i === 2) { N.anna.bubble.hidden = false; N.anna.bubble.textContent = `✉️ ${E.message}`; await wait(1500, s); }
        if (i === 3) { N.anna.bubble.hidden = true; await fly(s, BOX, 'anna', 'server'); paint(3); N.bruno.bubble.hidden = true; await fly(s, BOX, 'server', 'bruno'); }
        if (i === 4) { await wait(900, s); }
        paint(i);
      }
      if (auto && !last) { await wait(AUTO_MS, s, true); go(i + 1); }
    }
    const go = n => { reached = 2; e2e(n); };
    const autoBtn = btn(auto ? E.pause : E.auto, () => {
      auto = !auto;
      autoBtn.textContent = auto ? E.pause : E.auto;
      autoBtn.setAttribute('aria-pressed', String(auto));
      if (auto && !last) run(false); else anim();
    }, '', { 'aria-pressed': String(auto) });

    show(...head(2, `${E.steps[i].title}`),
      el('div', { class: 'split e2e' },
        scene,
        el('div', { class: 'grid1' },
          el('p', { class: 'pager' }, fill(E.step, { n: i + 1, tot: E2E_STEPS })),
          el('p', { html: E.steps[i].text, 'aria-live': 'polite' }),
          el('div', { class: 'row end nav' },
            i > 0 ? btn(t.prev, () => { e2e(i - 1); }) : btn(t.prev, () => goPart(1)),
            !last && autoBtn,
            btn(last ? E.end : t.next, () => (last ? win() : e2e(i + 1)), 'main')))));
    paint(i);
    run(i > 0 && !reduced());
  }

  function win() {
    auto = false;
    anim();
    show(el('h3', { tabindex: '-1', class: 'good' }, `✓ ${t.win}`),
      el('p', { class: 'note ok' }, t.summary),
      el('div', { class: 'row end' }, btn(t.finish, () => finish(true), 'main')));
  }

  aIntro();
}
