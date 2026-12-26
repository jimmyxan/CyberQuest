// Finestra dell'attività. Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// Attività bh_mitm (man in the middle). Specifica: docs/blackhat_mitm.md
import texts from './texts.js';
import { LEVELS, OPTIONS, MULTI, TRIES, CLEAR, FORM, SITES, TEO, ACCOUNTS, BANK_PACKETS, RECEIPT, PASSING, WIFI, INTRO, QUIZ } from './data.js';
import {
  newGame, step, place, score, stagesOf, view, tapNet, pickLine, choose, power, swap, tryWay, openPacket, toggleDefence, tryDefence, confirm, verify, next,
  startQuiz, question, answer, nextQuestion,
  requestHint, hasSolution, canSolve,
} from './logic.js';
import { scene, vignetteBike, vignetteEmpty } from './scene.js';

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
const GUARD = 300;     // ms in cui si ignorano i clic dopo un cambio di schermata
const SECOND = 2000;   // ms tra i due esiti della verifica

// Come el, ma per le icone SVG del telefono.
function svg(tag, attrs = {}, ...children) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...children);
  return e;
}
// Segnale Wi-Fi: tre archi, accesi secondo il livello; lucchetto se la rete è protetta.
function wifiIcon(level, lock) {
  const arc = r => { const k = 0.707 * r; return `M${9 - k} ${12.5 - k}A${r} ${r} 0 0 1 ${9 + k} ${12.5 - k}`; };
  return svg('svg', { class: 'wf', viewBox: '0 0 20 15', 'aria-hidden': 'true' },
    ...[4, 7.5, 11].map((r, i) => svg('path', { d: arc(r), class: i < level ? 'on' : 'off' })),
    svg('circle', { cx: 9, cy: 12.6, r: 1.5, class: 'dot' }),
    ...(lock ? [svg('rect', { x: 14.2, y: 9.5, width: 5.2, height: 4.6, rx: 1, class: 'lk' }),
      svg('path', { d: 'M15.3 9.6V8.6a1.5 1.5 0 0 1 3 0v1', class: 'lks' })] : []));
}

function start({ root, t, done, finish, signal }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) root.classList.add('reduced');

  // Timer e animazioni si fermano quando l'attività finisce.
  const timers = new Set();
  let frame = 0;
  signal.addEventListener('abort', () => { timers.forEach(clearTimeout); cancelAnimationFrame(frame); });
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); };

  // Il doppio clic e l'Invio tenuto premuto valgono una volta sola.
  let shownAt = -GUARD;
  const button = (content, fn, attrs = {}) => el('button', {
    type: 'button', ...attrs, onclick: e => { if (e.detail < 2 && performance.now() - shownAt >= GUARD) fn(e); },
  }, ...[content].flat());
  const lockIf = no => (no ? { disabled: '' } : {});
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
  const kicker = el('small', {}, t.kicker);
  const stagesSlot = el('div', { class: 'hstages' });
  const hintBtn = button(t.hint, () => onHint(), { class: 'hint-btn', hidden: '' });
  const body = el('div', { class: 'body' });
  root.append(
    el('header', {},
      el('div', { class: 'logo', 'aria-hidden': 'true' }, 'BH'),
      el('div', { class: 'heading' }, kicker, el('h2', {}, t.title)),
      stagesSlot,
      el('div', { class: 'actions' }, scorePill, hintBtn,
        el('button', { type: 'button', class: 'exit', onclick: () => finish(false) }, t.exit))),
    body);
  const show = (cls, ...nodes) => {
    body.replaceChildren(...nodes);
    body.className = `body ${cls}`;
    body.scrollTop = 0;
    shownAt = performance.now();
    root.focus();
  };
  const avatar = () => el('span', { class: 'avatar', 'aria-hidden': 'true' },
    svg('svg', { viewBox: '0 0 60 60' },
      svg('rect', { width: 60, height: 60, class: 'av-bg' }), svg('path', { d: 'M8 60q22-22 44 0z', class: 'av-shirt' }),
      svg('path', { d: 'M18 60l12-16 12 16z', class: 'av-apron' }), svg('circle', { cx: 30, cy: 27, r: 14, class: 'av-skin' }),
      svg('path', { d: 'M17 24q2-14 13-14t13 14q-4-6-13-6t-13 6z', class: 'av-hair' }),
      svg('path', { d: 'M22 33q8 5 16 0', class: 'av-mou' })));
  const says = text => el('p', { class: 'says' }, avatar(), el('span', {}, el('b', {}, `${t.mentor.split(' · ')[0]}: `), text));

  // ===== storia iniziale: 3 schermate, saltabile se l'attività è già completata =====
  function intro() {
    const x = t.intro;
    let screen = 0, beat = 0, run = 0;
    const stage = el('div', { class: 'stage' });
    stage.innerHTML = scene({ sign: x.sign, wifi: x.wifiSign });
    const q = id => stage.querySelector(`#mitm-${id}`);
    const over = (cls, style) => { const e = el('div', { class: cls, style }); stage.append(e); return e; };
    const tWifi = over('tag', 'left:9%;top:52%');
    const tWifi2 = over('tag evil', 'left:9%;top:52%');
    const tRouter = over('tag', 'left:44%;top:3%');
    const bLena = over('bub', 'left:3%;top:24%');
    const bMarco = over('bub r', 'right:3%;top:24%');
    const tNote = over('tag note', 'left:26%;top:50%');
    const inset = over('inset', '');
    const card = over('card', '');
    const vign = el('div', { class: 'vign' },
      el('div', {}, Object.assign(el('div', { class: 'vg' }), { innerHTML: vignetteBike() }), el('span', { class: 'clock' }, x.clock1), el('span', { class: 'cap' }, x.v1)),
      el('div', {}, Object.assign(el('div', { class: 'vg' }), { innerHTML: vignetteEmpty({ where: x.where }) }), el('span', { class: 'clock' }, x.clock2), el('span', { class: 'cap' }, x.v2)));
    stage.append(vign);
    tWifi.textContent = `📶 ${WIFI.name} ▂▄▆`;
    tWifi2.textContent = `📶 ${WIFI.name} ▂▄▆█`;
    tRouter.textContent = `📶 ${x.router}`;
    tNote.textContent = x.note;
    inset.textContent = x.inset;

    const chapN = el('b', {});
    const chapT = el('h3', {});
    const dots = el('span', { class: 'dots', 'aria-hidden': 'true' }, ...INTRO.map(() => el('i', {})));
    const say = el('p', { class: 'say', 'aria-live': 'polite' });
    const backBtn = button('', () => move(-1), { 'data-k': 'back' });
    const nextBtn = button('', () => move(1), { class: 'primary', 'data-k': 'next' });
    const skip = done ? [button(t.skipIntro, () => game(newGame()), { 'data-k': 'skip' })] : [];
    show('intro', el('div', { class: 'story' },
      el('div', { class: 'chap' }, chapN, chapT, dots),
      el('div', { class: 'stagewrap' }, stage),
      el('div', { class: 'talk' }, avatar(), el('div', {}, el('p', { class: 'who' }, t.mentor), say),
        el('div', { class: 'actions' }, ...skip, backBtn, nextBtn))));
    root.addEventListener('keydown', e => {
      if (!body.classList.contains('intro')) return;
      if (e.code === 'ArrowRight') move(1);
      if (e.code === 'ArrowLeft') move(-1);
    }, { signal });

    function move(d) {
      const last = screen === INTRO.length - 1 && beat === INTRO[screen] - 1;
      if (d > 0 && last) { game(newGame()); return; }
      if (d > 0) { if (beat < INTRO[screen] - 1) beat++; else { screen++; beat = 0; } }
      else if (beat > 0) beat--;
      else if (screen > 0) { screen--; beat = INTRO[screen] - 1; }
      render();
    }

    // Busta che viaggia lungo un percorso. Con riduci movimento compare direttamente all'arrivo.
    function travel(pathId, ms = 1600) {
      const my = run, p = q(pathId), env = q('env1'), len = p.getTotalLength();
      env.classList.remove('hid');
      const put = k => { const e = p.getPointAtLength(len * k); env.setAttribute('transform', `translate(${e.x} ${e.y})`); };
      return new Promise(ok => {
        if (reduced) { put(1); ok(); return; }
        const t0 = performance.now();
        const go = now => {
          if (my !== run || signal.aborted) return;
          const k = Math.min(1, (now - t0) / ms);
          put(k);
          if (k < 1) frame = requestAnimationFrame(go); else ok();
        };
        frame = requestAnimationFrame(go);
      });
    }
    const wait = ms => new Promise(ok => (reduced ? ok() : later(ok, ms)));
    const on = (node, yes = true) => node.classList.toggle('show', yes);
    const vis = (id, yes = true) => q(id).classList.toggle('hid', !yes);
    const bubble = (node, lines, small) => { node.replaceChildren(...(small ? [el('small', {}, small)] : []), ...lines.flatMap((l, i) => (i ? [el('br'), l] : [l]))); on(node); };
    const msgCard = (head, rows) => { card.replaceChildren(el('div', { class: 'ch' }, head), el('div', { class: 'cb' }, ...rows.flatMap((r, i) => (i ? [el('br'), r] : [r])))); on(card); };
    const changed = (before, after) => el('span', {}, el('s', {}, before), ' ', el('ins', {}, after));
    const marked = text => el('mark', {}, text);
    const lockLine = hi => (hi ? el('span', {}, fill(x.lock, { code: '' }), marked('4071')) : fill(x.lock, { code: '4071' }));
    const timeLine = (from, to) => (to ? el('span', {}, fill(x.time, { time: '' }), changed(from, to)) : fill(x.time, { time: from }));

    function base() {
      [tWifi, tWifi2, bLena, bMarco, tNote, inset, card, vign].forEach(n => on(n, false));
      vis('hacker', false); vis('cut', false); vis('p-red', false); vis('env1', false);
      q('p-blue').style.opacity = 1;
      on(tRouter);
    }
    // Stato fisso all'inizio di ogni momento, poi la sua animazione.
    async function animate() {
      const my = ++run, s = screen, b = beat;
      const alive = () => my === run && !signal.aborted;
      base();
      if (s === 0) {
        on(tWifi);
        bubble(bLena, [x.lenaHello], x.oldApp);
        if (b === 1) {
          await travel('p-blue'); if (!alive()) return;
          bubble(bMarco, [x.marcoHello]);
          await wait(400); if (!alive()) return;
          await travel('p-blue-back');
        }
        return;
      }
      vis('hacker');
      if (s === 1) {
        on(tWifi2);
        if (b === 1) {
          q('p-blue').style.opacity = 0.25; vis('cut'); vis('p-red'); on(inset);
          await travel('p-to-hacker', 900); if (!alive()) return;
          await travel('p-hacker-out', 1500);
        }
        return;
      }
      q('p-blue').style.opacity = 0.25; vis('cut'); vis('p-red');
      if (b >= 2) { on(vign); return; }
      on(tNote, b > 0);
      if (b === 0) {
        await travel('p-to-hacker', 1000); if (!alive()) return;
        msgCard(x.from, [x.bike, lockLine(true), timeLine('8')]);
        await wait(700); if (!alive()) return;
        on(tNote);
      }
      if (b === 1) {
        msgCard(x.from, [x.bike, lockLine(true), timeLine('8', '10')]);
        await wait(1300); if (!alive()) return;
        on(card, false);
        await travel('p-hacker-out', 1500); if (!alive()) return;
        bubble(bMarco, [x.bike, lockLine(false), timeLine('10')]);
      }
    }

    function render() {
      const last = screen === INTRO.length - 1 && beat === INTRO[screen] - 1;
      chapN.textContent = fill(x.screen, { n: screen + 1 });
      chapT.textContent = x.chapters[screen];
      [...dots.children].forEach((d, i) => d.classList.toggle('on', i <= screen));
      say.textContent = x.beats[screen][beat];
      nextBtn.textContent = last ? t.startLevel : t.next;
      backBtn.textContent = screen === 0 && beat === 0 ? t.replayIntro : t.back;
      animate();
    }
    render();
  }

  // ===== un livello: richiesta in alto, tre riquadri, percorso dei dati, esito =====
  function game(g) {
    const level = step(g).level;
    const phases = stagesOf(level);
    let feedback = null;   // esito dell'ultima mossa: { text, tone }, separato dalla richiesta

    const stages = el('ol', { class: 'stages', 'aria-label': t.stagesLabel });
    stagesSlot.replaceChildren(stages);
    kicker.textContent = fill(t.levelLabel, { level, total: LEVELS, name: t.levels[level - 1] });
    const ask = el('section', { class: 'ask', 'aria-live': 'polite' });
    const phone = el('section', { class: 'win phonewin', 'aria-label': t.phoneTitle });
    const middle = el('section', { class: 'win mid', 'aria-label': t.middleTitle });
    const right = el('section', { class: 'win net', 'aria-label': t.rightTitle });
    const path = el('div', { class: 'path' });
    const result = el('p', { class: 'result', role: 'status' });
    const work = el('div', { class: 'work' }, phone, middle, right);
    show('play', el('div', { class: 'game' }, ask, work, path, result));
    shownAt = -GUARD;
    hintBtn.hidden = false;
    scorePill.hidden = false;
    onHint = () => { requestHint(g); render(); };

    const bar = title => el('div', { class: 'bar' }, el('span', { class: 'ttl' }, title));
    const mark = id => (g.choice !== id ? '' : g.done ? 'good' : 'last');
    // Domanda di previsione: che cosa succederà, prima di vederlo.
    const predictCard = () => {
      const s = step(g), x = t.steps[s.id];
      return el('div', { class: 'predict', role: 'group', 'aria-label': x.ask }, el('p', { class: 'cap' }, `🔮 ${t.predictTitle}`),
        ...g.order.map(id => button(x.options[id], () => act(() => choose(g, id)), { class: `opt ${mark(id)}`, 'data-k': `o-${id}`, ...lockIf(g.done) })));
    };
    // Difese della fase Correggi: si spuntano (gratis) o si provano da sole (−1 punto).
    const defenceRows = () => g.order.map(id => {
      const on = g.set.includes(id), d = t.defences[id], trying = g.preview === id;
      return el('div', { class: 'drow' },
        button([el('i', { class: 'box', 'aria-hidden': 'true' }, on ? '✓' : ''), el('b', {}, d.title), el('span', {}, d.text)],
          () => act(() => toggleDefence(g, id)),
          { class: `opt check ${on ? 'on' : ''}`, 'aria-pressed': String(on), 'data-k': `d-${id}`, ...lockIf(g.done || (!on && g.set.length === 2)) }),
        button(trying ? t.trying : t.tryOne, () => act(() => tryDefence(g, id)),
          { class: `tryone ${trying ? 'on' : ''}`, 'aria-pressed': String(trying), 'aria-label': `${t.tryOne}: ${d.title}`, 'data-k': `y-${id}`, ...lockIf(g.done) }));
    });

    function act(move) {
      const s = step(g), x = t.steps[s.id];
      const r = move();
      if (!r) return;
      let text = null, tone = 'info';
      if (r.out === 'right') { text = s.kind === 'tries' ? `${x.tried[r.why]} ${x.ok}` : x.ok; tone = 'ok'; }
      else if (r.out === 'wrong' && s.kind === 'multi') {
        text = fill(x.why[MULTI[s.id].right.includes(r.why) ? 'outside' : 'inside'], { item: x.items[r.why] });
        tone = 'bad';
      }
      else if (r.out === 'wrong') { text = x.why?.[r.why]; tone = 'bad'; }
      else if (r.why && s.kind === 'tries') { text = x.tried[r.why]; }
      else if (r.why === 'half') { text = x.half; tone = 'ok'; }
      else if (r.why === 'replay') { text = x.replay; tone = 'ok'; }
      else if (r.why && x.tried?.[r.why]) { text = `${t.alone} ${x.tried[r.why]}`; }
      feedback = text ? { text, tone } : null;
      render();
      if (r.why === 'replay') later(() => act(() => verify(g)), SECOND);
      // Sugli schermi bassi l'esito può essere fuori vista: lo si porta dentro.
      if (feedback) result.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
      if (g.done) ask.querySelector('[data-k="next"]')?.focus({ preventScroll: true });
    }

    function advance() {
      next(g);
      if (g.recap) { recap(g); return; }
      feedback = null;
      body.scrollTop = 0;
      render();
      root.focus();
    }

    function render() {
      const focus = document.activeElement?.dataset?.k;
      const v = view(g);
      work.className = `work ${step(g).stage}`;               // in Correggi la colonna centrale è più larga
      renderAsk();
      if (level === 1) { renderPhone(v); renderMiddle(v); renderRight(v); }
      else { renderPhone2(v); renderMiddle2(v); renderRight2(v); }
      renderPath(v);
      scorePill.textContent = fill(t.scoreLabel, { score: score(g) });
      result.className = `result ${feedback?.tone ?? 'none'}`;
      result.replaceChildren(...(feedback
        ? [el('span', { class: 'gi', 'aria-hidden': 'true' }, { ok: '✓', bad: '✗', info: 'i' }[feedback.tone]), feedback.text] : []));
      if (focus) (root.querySelector(`[data-k="${focus}"]:not(:disabled)`) ?? root).focus({ preventScroll: true });
    }

    // La richiesta resta uguale finché il passo non è completato. Poi, se Bruno ha qualcosa da dire, parla al posto della nota.
    function renderAsk() {
      const s = step(g), x = t.steps[s.id];
      const at = phases.indexOf(s.stage);
      const { n, total } = place(g);
      stages.replaceChildren(...phases.map((id, i) => el('li', {
        class: i < at ? 'done' : i === at ? 'now' : 'later', ...(i === at ? { 'aria-current': 'step' } : {}),
      }, el('span', { class: 'ic', 'aria-hidden': 'true' }, i < at ? '✓' : String(i + 1)), t.stages[id])));
      const hint = g.hint ? [el('div', { class: 'hintline' },
        el('p', {}, el('span', { 'aria-hidden': 'true' }, '💡 '), x.hints[g.hint - 1]),
        ...(g.hint === 2 || g.done || !hasSolution(g) ? [] : canSolve(g)
          ? [button(t.hintSolve, () => { requestHint(g); render(); }, { 'data-k': 'solve' })]
          : [el('p', { class: 'muted' }, t.hintLocked)]))] : [];
      ask.classList.toggle('done', g.done);
      ask.replaceChildren(
        el('div', { class: 'what' },
          el('p', { class: 'kicker' }, fill(t.stepLabel, { stage: t.stages[s.stage], n, total })),
          el('h3', {}, x.ask),
          g.done && x.bruno ? says(x.bruno) : el('p', { class: 'note' }, x.note),
          ...(g.done ? [] : hint)),
        ...(g.done ? [button(t.next, advance, { class: 'primary go', 'data-k': 'next' })] : []));
      hintBtn.disabled = g.done || g.hint === (hasSolution(g) ? 2 : 1);
    }

    // ----- 1 · il telefono di Teo -----
    function renderPhone(v) {
      const p = t.phone;
      const tapping = step(g).kind === 'net' && !g.done;
      const toggle = (on, label) => el('span', { class: `tg ${on ? 'on' : ''}`, role: 'img', 'aria-label': `${label}: ${on ? p.on : p.off}` });
      const row = (cls, ...kids) => el('div', { class: `row ${cls}` }, ...kids);
      const netRow = n => {
        const kids = [el('span', { class: 'ck', 'aria-hidden': 'true' }, n.connected ? '✓' : ''),
          el('span', { class: 't' }, n.connected ? el('b', {}, n.name) : n.name,
            ...(n.connected ? [el('small', {}, p.connected)] : !n.lock ? [el('small', {}, p.open)] : n.id === 'databar' ? [el('small', {}, p.tapToJoin)] : [])),
          wifiIcon(n.signal, n.lock), el('span', { class: 'i', 'aria-hidden': 'true' }, 'i')];
        return tapping
          ? button(kids, () => act(() => tapNet(g, n.id)), { class: `row net ${n.connected ? 'sel' : ''} ${mark(n.id)}`, 'data-k': `n-${n.id}` })
          : row(`net ${n.connected ? 'sel' : ''}`, ...kids);
      };
      let content;
      if (v.screen === 'quick') {
        const tile = (name, state, on) => el('div', { class: `tile ${on ? 'on' : ''}` }, el('b', {}, name), el('small', {}, state));
        content = el('div', { class: 'qs' }, el('div', { class: 'clock' }, p.time), el('div', { class: 'tiles' },
          tile(p.tiles.wifi, p.off, false), tile(p.tiles.data, p.dataOn, true), tile(p.tiles.bt, p.off, false),
          tile(p.tiles.hotspot, p.off, false), tile(p.tiles.vpn, p.vpnOff, false), tile(p.tiles.torch, p.off, false)));
      } else if (v.screen === 'details') {
        content = el('div', { class: 'pbody' }, el('div', { class: 'nav' }, p.backWifi), el('div', { class: 'ptitle small' }, WIFI.name),
          el('div', { class: 'grp' }, row('', el('span', { class: 't' }, p.autojoin), toggle(v.autojoin, p.autojoin)),
            row('', el('span', { class: 't red' }, p.forget))),
          el('div', { class: 'grp' }, row('', el('span', { class: 't' }, p.security), el('span', { class: 'muted' }, 'WPA2')),
            row('', el('span', { class: 't' }, p.signal), el('span', { class: 'muted' }, g.powered ? p.signalTop : p.signalGood)),
            row('', el('span', { class: 't' }, p.ip), el('span', { class: 'muted' }, '192.168.4.23'))),
          ...(g.powered ? [el('p', { class: 'pnote' }, p.detailsNote)] : []));
      } else {
        const mine = v.networks.filter(n => n.connected);
        const others = v.networks.filter(n => !n.connected);
        content = el('div', { class: 'pbody' }, el('div', { class: 'nav' }, p.settings), el('div', { class: 'ptitle' }, p.wifi),
          el('div', { class: 'grp' }, row('', el('span', { class: 't' }, el('b', {}, p.wifi)), toggle(true, p.wifi)), ...mine.map(netRow)),
          el('p', { class: 'gh' }, p.otherNets),
          el('div', { class: 'grp' }, ...others.map(netRow)),
          el('div', { class: 'grp' }, row('', el('span', { class: 't' }, p.askFirst, el('small', {}, p.askFirstSub)), toggle(!v.autojoin, p.askFirst))),
          ...(v.hidden ? [el('p', { class: 'pnote' }, p.hidden)] : v.connected === 'fake' ? [el('p', { class: 'pnote' }, p.sameName)] : []));
      }
      telFrame(content, { dark: v.screen === 'quick', mobile: v.mobile });
    }

    // Cornice del telefono, uguale nei due livelli: barra di stato, contenuto, barra in basso.
    function telFrame(content, { dark = false, mobile = false } = {}) {
      const p = t.phone;
      const status = el('div', { class: 'sb' }, el('span', {}, p.time), el('span', { class: 'ic' },
        svg('svg', { viewBox: '0 0 16 11', class: 'cell' }, ...[0, 1, 2, 3].map(i => svg('rect', { x: i * 4.3, y: 8 - i * 2.6, width: 3, height: 3 + i * 2.6, rx: 0.5 }))),
        mobile ? el('b', { class: 'g4' }, '4G') : svg('svg', { viewBox: '0 0 16 12', class: 'wsb' }, svg('path', { d: 'M8 11.5 0.4 3.6a11 11 0 0 1 15.2 0z' })),
        el('span', { class: 'bat' }, el('i'))));
      phone.replaceChildren(bar(t.phoneTitle), el('div', { class: 'page' },
        el('div', { class: 'tel', role: 'group', 'aria-label': p.label },
          el('div', { class: `scr ${dark ? 'dark' : ''}` }, el('span', { class: 'cam', 'aria-hidden': 'true' }), status, content,
            el('div', { class: 'home', 'aria-hidden': 'true' }, el('i'))))));
    }

    // ----- 2 · in mezzo: tu -----
    function renderMiddle(v) {
      const s = step(g);
      const passing = () => (v.passing
        ? [el('div', { class: 'passing' }, el('p', { class: 'cap' }, t.passing), el('div', { class: 'chips' }, ...PASSING.map(d => el('span', { class: 'chip' }, `🔒 ${d}`))), el('p', { class: 'muted' }, t.passingNote))]
        : [el('div', { class: 'empty' }, el('span', { class: 'big', 'aria-hidden': 'true' }, '∅'),
          el('p', {}, v.path === 'cell' ? t.nothingCell : v.path === 'none' ? t.nothingNone : t.nothing))]);
      let title = t.middleTitle, nodes;
      if (s.stage === 'observe') nodes = passing();
      if (s.stage === 'attack') {
        title = t.fakeTitle;
        const c = t.config;
        const label = (key, id) => {
          if (!id) return el('span', { class: 'ph' }, c.empty);
          if (key === 'place') return c.places[id];
          const value = OPTIONS[key].find(o => o.id === id).value;
          return value ? el('code', {}, value) : c.noPassword;
        };
        const rows = ['name', 'password', 'place'].map(key => {
          const id = g.config[key];
          const ok = id && OPTIONS[key].find(o => o.id === id).right;
          const current = s.id === key && !g.done;
          return el('div', { class: `cfg ${current ? 'now' : ''} ${ok ? 'ok' : id ? 'ko' : ''}` },
            el('div', { class: 'cl' }, el('span', { class: 'box', 'aria-hidden': 'true' }, ok ? '✓' : id ? '✗' : ''),
              el('span', {}, `${c[key]}: `), label(key, id)),
            ...(current ? [el('div', { class: 'opts', role: 'group', 'aria-label': c[key] }, ...g.order.map(oid => button(label(key, oid),
              () => act(() => choose(g, oid)), { class: `opt ${mark(oid)}`, 'data-k': `o-${oid}` })))] : []));
        });
        nodes = [...rows,
          ...(s.predict ? [predictCard()] : []),
          g.powered ? el('p', { class: 'on-air' }, c.powered)
            : button(c.power, () => act(() => power(g)), { class: 'primary', 'data-k': 'power', ...lockIf(s.kind !== 'action' || g.done) }),
          ...(g.powered ? passing() : [])];
      }
      if (s.stage === 'fix') {
        title = t.signTitle;
        nodes = [
          ...defenceRows(),
          button(t.apply, () => act(() => confirm(g)), { class: 'primary', 'data-k': 'apply', ...lockIf(g.done || g.set.length !== 2) }),
          ...passing()];
      }
      if (s.stage === 'verify') {
        title = t.verifyTitle;
        const x = t.steps.verify;
        nodes = [...(s.predict ? [predictCard()] : []),
          button(x.button, () => act(() => verify(g)), { class: 'primary', 'data-k': 'verify', ...lockIf(g.replay > 0 || s.kind !== 'verify') }),
          el('ol', { class: 'log' }, ...[x.replay, x.ok].slice(0, g.replay).map(line => el('li', {}, `✓ ${line}`))),
          ...(g.replay ? passing() : [])];
      }
      middle.replaceChildren(bar(title), el('div', { class: 'page' }, ...nodes));
    }

    // ----- 3 · la rete e i siti -----
    const phonesText = n => (n === 1 ? t.phonesOne : fill(t.phones, { n }));
    function renderRight(v) {
      const r = t.receipt;
      const picking = step(g).kind === 'pick' && !g.done;
      const lineText = id => fill(r[id], { name: WIFI.name, password: v.password });
      const line = id => {
        const found = g.found.includes(id);
        const cls = `rl ${found ? 'found' : ''} ${!found && g.choice === id ? 'last' : ''} ${id === 'total' ? 'sum' : ''}`;
        return picking && !found
          ? button(lineText(id), () => act(() => pickLine(g, id)), { class: cls, 'data-k': `r-${id}` })
          : el('div', { class: cls }, lineText(id));
      };
      const fake = g.powered && v.path === 'mitm';
      right.replaceChildren(bar(t.rightTitle), el('div', { class: 'page' },
        el('div', { class: 'node site' }, el('span', { class: 'dot' }), el('span', { class: 'nm' }, t.routerName),
          el('small', {}, `${t.routerSignal} · ${phonesText(v.phones.bar)}`)),
        ...(g.powered ? [el('div', { class: `node site evil ${fake ? '' : 'off'}` }, el('span', { class: 'dot' }), el('span', { class: 'nm' }, t.fakeRouter),
          el('small', {}, `${t.fakeSignal} · ${phonesText(v.phones.fake)}`))] : []),
        el('div', { class: `receipt ${picking ? 'picking' : ''}`, role: 'group', 'aria-label': t.receiptTitle },
          el('div', { class: 'rh' }, r.head), ...RECEIPT.map(line), el('div', { class: 'rt' }, r.thanks))));
    }


    // ===== livello 2: cosa vede chi sta in mezzo =====
    const lockIcon = () => svg('svg', { class: 'lock', viewBox: '0 0 11 13', 'aria-hidden': 'true' },
      svg('rect', { x: 1, y: 5.5, width: 9, height: 7, rx: 1.5 }), svg('path', { d: 'M3 5.5V4a2.5 2.5 0 0 1 5 0v1.5' }));
    // Barra dell'indirizzo del browser: lucchetto e nome, oppure «Non sicuro» con http://
    const address = (domain, secure) => el('div', { class: `addr ${secure ? '' : 'warn'}` },
      ...(secure ? [lockIcon()] : [el('b', { class: 'red' }, t.phone.notSecure)]),
      el('span', { class: 'dom' }, ...(secure ? [] : [el('em', {}, 'http://')]), domain));

    // ----- 1 · il telefono di Teo: banca, avvisi, sito della tessera -----
    function renderPhone2(v) {
      const p = t.phone;
      let content;
      if (v.screen === 'bank') {
        content = el('div', { class: 'pbody' }, address(SITES.bank, true),
          el('div', { class: 'brand' }, el('span', { class: 'lg', 'aria-hidden': 'true' }, 'BL'), p.bankName),
          el('div', { class: 'bank' }, el('small', {}, p.bankAccount), el('b', {}, p.bankBalance), el('small', {}, 'IT·· ···· 4821')),
          el('div', { class: 'grp' }, ...p.bankRows.map(r => el('div', { class: 'row' }, el('span', { class: 't' }, r), el('span', { 'aria-hidden': 'true' }, '›')))),
          ...(g.last === 'downgrade' ? [el('p', { class: 'pnote' }, p.downgrade)] : []));
      } else if (v.screen === 'bankError') {
        content = el('div', { class: 'pbody' }, address(SITES.bank, true),
          el('div', { class: 'err' }, el('span', { class: 'big', 'aria-hidden': 'true' }, '☹'), el('b', {}, p.errorTitle), el('span', {}, p.errorText)));
      } else if (v.screen === 'cert') {
        const bank = v.domain === SITES.bank;
        content = el('div', { class: 'alert' }, el('span', { class: 'big', 'aria-hidden': 'true' }, '!'), el('b', { class: 'h' }, p.certTitle),
          el('p', {}, fill(p.certText, { domain: v.domain })),
          ...(bank ? [el('p', {}, p.certNoGo), el('span', { class: 'btn' }, p.back)]
            : [el('span', { class: 'btn' }, p.back), el('span', { class: 'btn ghost' }, p.goOn), el('p', { class: 'teo' }, p.teoGoOn)]));
      } else if (v.screen === 'httpWarn') {
        content = el('div', { class: 'pbody' }, address(SITES.card, false), el('div', { class: 'alert amber' },
          el('span', { class: 'big', 'aria-hidden': 'true' }, '⚠'), el('b', { class: 'h' }, p.httpTitle),
          el('p', {}, fill(p.httpText, { domain: SITES.card })),
          el('span', { class: `btn ${v.back ? 'picked' : ''}` }, p.back), el('span', { class: 'btn ghost' }, p.goOn),
          el('p', { class: 'teo' }, v.back ? p.teoBack : p.teoGoOn)));
      } else {
        const account = ACCOUNTS[v.recharge];
        content = el('div', { class: 'pbody' }, address(SITES.card, v.secure),
          el('div', { class: 'brand' }, el('span', { class: 'lg card', 'aria-hidden': 'true' }, 'DB'), p.cardName),
          el('p', {}, el('b', {}, fill(p.hello, { user: TEO.user })), ` · ${fill(p.points, { points: TEO.points })}`),
          el('div', { class: 'fld' }, el('small', {}, p.password), el('span', {}, '••••••••')),
          el('div', { class: `rc ${v.recharge === 'you' ? 'evil' : ''}` }, fill(p.recharge, { amount: ACCOUNTS.amount, account }), el('span', { class: 'btn' }, p.rechargeBtn)),
          ...(step(g).id === 'packet' ? [el('p', { class: 'pnote' }, p.teoGoOn)] : []));
      }
      telFrame(content, { dark: v.screen === 'cert' });
    }

    // Elenco dei pacchetti che passano dal giocatore. compact: una riga ciascuno, si legge solo il contenuto del modulo d'accesso.
    function packetList(v, { tappable = false, compact = false } = {}) {
      const x = t.steps.packet;
      if (v.packets === 'none') return [el('div', { class: 'empty' }, el('span', { class: 'big', 'aria-hidden': 'true' }, '∅'), el('p', {}, t.packetsNone))];
      if (v.packets === 'bank') {
        return [el('p', { class: 'cap' }, t.packetsTitle), el('ul', { class: 'pk' }, ...BANK_PACKETS.map(b => el('li', { class: 'pkt enc' },
          el('span', { class: 'ptag' }, `🔒 ${t.enc}`), el('code', {}, `${SITES.bank} · ${b.time} · ${b.size}`),
          el('code', { class: 'pc' }, g.tried.includes('open') ? t.noise : t.hiddenContent))))];
      }
      const vars = { site: SITES.card, points: TEO.points, user: TEO.user, password: TEO.password };
      const items = CLEAR.map(id => {
        const open = !v.secure && v.opened.includes(id);
        const kids = [el('span', { class: 'ptag' }, v.secure ? `🔒 ${t.enc}` : `⚠ ${t.clear}`), el('b', {}, x.labels[id]),
          ...(compact && (v.secure || id !== FORM) ? []
            : [el('code', { class: `pc ${open && id === FORM ? 'secret' : ''}` }, v.secure ? t.hiddenContent : open ? fill(x.contents[id], vars) : t.tapToOpen)])];
        const cls = `pkt ${v.secure ? 'enc' : 'clr'} ${open ? (id === FORM ? 'good' : 'last') : ''}`;
        return tappable && !open
          ? el('li', {}, button(kids, () => act(() => openPacket(g, id)), { class: cls, 'data-k': `p-${id}` }))
          : el('li', { class: cls }, ...kids);
      });
      return [el('p', { class: 'cap' }, `${t.packetsTitle} · ${SITES.card}`), el('ul', { class: 'pk' }, ...items)];
    }

    // ----- 2 · in mezzo: tu -----
    function renderMiddle2(v) {
      const s = step(g), x = t.steps[s.id];
      let title = t.middleTitle, nodes = [];
      const checks = (list, label, lockAll, max) => list.map(id => {
        const on = g.set.includes(id);
        return button([el('i', { class: 'box', 'aria-hidden': 'true' }, on ? '✓' : ''), el('b', {}, label(id).title), ...(label(id).text ? [el('span', {}, label(id).text)] : [])],
          () => act(() => toggleDefence(g, id)),
          { class: `opt check ${on ? 'on' : ''}`, 'aria-pressed': String(on), 'data-k': `d-${id}`, ...lockIf(lockAll || (!on && max && g.set.length === max)) });
      });
      if (s.id === 'visit') {
        title = t.visitTitle;
        nodes = [...packetList(v), el('div', { class: 'grid2' }, ...checks(g.order, id => ({ title: x.items[id] }), g.done)),
          button(t.confirm, () => act(() => confirm(g)), { class: 'primary', 'data-k': 'confirm', ...lockIf(g.done || !g.set.length) })];
      }
      if (s.id === 'tries') {
        title = t.triesTitle;
        nodes = [...TRIES.map(id => {
          const tried = g.tried.includes(id);
          return button([el('i', { class: 'box', 'aria-hidden': 'true' }, tried ? '✗' : ''), el('b', {}, x.ways[id]), ...(tried ? [el('span', {}, t.failed)] : [])],
            () => act(() => tryWay(g, id)), { class: `opt check ${tried ? 'tried' : ''}`, 'data-k': `t-${id}`, ...lockIf(tried || g.done) });
        }), ...packetList(v)];
      }
      if (s.id === 'packet') { title = t.packetTitle; nodes = packetList(v, { tappable: !g.done }); }
      if (s.id === 'swap' || s.id === 'guessSwap') {
        title = t.swapTitle;
        const account = ACCOUNTS[g.swapped ? 'you' : 'bar'];
        nodes = [...(s.predict ? [predictCard()] : []),
          el('div', { class: `swapcard ${g.swapped ? 'done' : ''}` }, el('p', { class: 'cap' }, `⚠ ${t.clear} · ${t.swapCard}`),
            el('code', {}, fill(t.phone.recharge, { amount: ACCOUNTS.amount, account })),
            g.swapped ? el('p', { class: 'on-air' }, fill(t.swapped, { account: ACCOUNTS.you }))
              : button(fill(t.swapButton, { account: ACCOUNTS.you }), () => act(() => swap(g)), { class: 'primary', 'data-k': 'swap', ...lockIf(s.id !== 'swap') }))];
      }
      if (s.stage === 'fix') {
        title = t.fixTitle;
        nodes = [...defenceRows(),
          button(t.apply, () => act(() => confirm(g)), { class: 'primary', 'data-k': 'apply', ...lockIf(g.done || g.set.length !== 2) })];     // i pacchetti sono nel riquadro 3
      }
      if (s.stage === 'verify') {
        title = t.verifyTitle;
        const xv = t.steps.verify2;
        nodes = [...(s.predict ? [predictCard()] : []),
          button(xv.button, () => act(() => verify(g)), { class: 'primary', 'data-k': 'verify', ...lockIf(g.replay > 0 || s.kind !== 'verify') }),
          el('ol', { class: 'log' }, ...[xv.replay, xv.ok].slice(0, g.replay).map(line => el('li', {}, `✓ ${line}`))),
          ...(g.replay ? packetList(v, { compact: true }) : [])];
      }
      middle.replaceChildren(bar(title), el('div', { class: 'page' }, ...nodes));
    }

    // ----- 3 · la rete e i siti -----
    function renderRight2(v) {
      const site = (name, secure) => el('div', { class: `node site ${secure ? '' : 'evil'}` }, el('span', { class: 'dot' }),
        el('span', { class: 'nm' }, `${secure ? '🔒' : '⚠'} ${name}`), el('small', {}, secure ? t.https : t.http));
      const acc = (who, label) => el('div', { class: `acc ${v.account === who ? 'got' : ''}` }, el('span', {}, label), el('code', {}, ACCOUNTS[who]),
        el('b', {}, v.account === who ? fill(t.received, { amount: ACCOUNTS.amount }) : t.nothingYet));
      const showCard = step(g).id !== 'visit' && step(g).id !== 'tries';
      const lootRow = id => el('li', { class: `lt ${v.loot[id] === true ? 'yes' : v.loot[id] === false ? 'no' : ''}` },
        el('span', {}, t.loot[id]), el('b', {}, v.loot[id] === true ? t.yes : v.loot[id] === false ? t.no : t.notYet));
      right.replaceChildren(bar(t.rightTitle), el('div', { class: 'page' },
        el('p', { class: 'cap' }, t.lootTitle), el('ul', { class: 'loot' }, ...['bank', 'card', 'money'].map(lootRow)),
        el('p', { class: 'cap' }, t.sitesTitle), site(SITES.bank, true), ...(showCard ? [site(SITES.card, v.secure)] : []),
        // in Correggi non c'è nessuna ricarica: al posto dei conti si vedono i pacchetti
        ...(step(g).stage === 'fix' ? packetList(v, { compact: true })
          : showCard ? [el('p', { class: 'cap' }, t.accountsTitle), acc('bar', t.accountBar), acc('you', t.accountYou)] : [])));
    }

    // ----- percorso dei dati -----
    function renderPath(v) {
      const p = t.path;
      const node = (icon, label, cls = '') => el('span', { class: `st ${cls}` }, el('span', { 'aria-hidden': 'true' }, icon), ` ${label}`);
      const arrow = (broken = false) => el('span', { class: `ar ${broken ? 'broken' : ''}`, 'aria-hidden': 'true' }, broken ? '─ ✕ ─' : '──▶');
      const chain = {
        normal: [node('📱', p.phone), arrow(), node('📶', p.router), arrow(), node('🌐', p.internet)],
        mitm: [node('📱', p.phone), arrow(), node('😈', p.you, 'me'), arrow(), node('📶', p.router), arrow(), node('🌐', p.internet)],
        none: [node('📱', p.phone), arrow(true), node('📶', p.router, 'dim'), arrow(), node('🌐', p.internet, 'dim')],
        cell: [node('📱', p.phone), arrow(), node('📡', p.antenna, 'cellnode'), arrow(), node('🌐', p.internet)],
      }[v.path];
      path.className = `path ${v.path}`;
      path.replaceChildren(el('div', { class: 'chain' }, ...chain), el('p', { class: 'txt' }, p[v.path]));
    }

    render();
  }

  // ===== fine di un livello: riepilogo. Dopo l'ultimo si passa alla prova finale =====
  function recap(g) {
    const x = t.recap, level = g.recap, last = g.won;
    hintBtn.hidden = true;
    scorePill.hidden = true;
    stagesSlot.replaceChildren();
    kicker.textContent = t.kicker;
    const { errors, hints, tries } = g.tally[level];
    const { points, bruno } = x.levels[level - 1];
    const go = last
      ? button(x.quiz, () => { startQuiz(g); quiz(g); }, { class: 'primary', 'data-k': 'close' })
      : button(fill(x.next, { level: level + 1 }), () => { g.recap = 0; game(g); }, { class: 'primary', 'data-k': 'close' });
    show('end', el('div', { class: 'report' },
      el('p', { class: 'kicker' }, fill(x.kicker, { level })),
      el('h3', {}, `✓ ${t.levels[level - 1]}`),
      el('ul', { class: 'points' }, ...points.map(p => el('li', {}, p))),
      says(bruno),
      el('div', { class: 'foot' },
        el('p', { class: 'muted' }, `★ ${score(g, level)}/100 · ${fill(x.stats, { errors, hints, tries })}`), go)));
    root.querySelector('[data-k="close"]').focus();
  }

  // ===== prova finale: tre situazioni nuove, una alla volta =====
  function quiz(g) {
    const x = t.quiz;
    kicker.textContent = x.title;
    let feedback = null;
    const card = el('div', { class: 'report quiz' });
    show('end', card);
    function render() {
      const focus = document.activeElement?.dataset?.k;
      const q = question(g), qx = x.questions[q.id], qz = g.quiz;
      const lastQ = qz.at === QUIZ.length - 1;
      card.replaceChildren(
        el('p', { class: 'kicker' }, `${x.title} · ${fill(x.count, { n: qz.at + 1, total: QUIZ.length })}`),
        ...(qz.at === 0 ? [el('p', { class: 'muted' }, x.intro)] : []),
        el('h3', {}, qx.text),
        el('div', { class: 'qopts', role: 'group', 'aria-label': qx.text }, ...qz.order.map(id => button(qx.options[id],
          () => { const r = answer(g, id); if (!r) return; feedback = { text: qx.why[id], tone: r.out === 'right' ? 'ok' : 'bad' }; render(); },
          { class: `opt ${qz.choice === id ? (qz.done ? 'good' : 'last') : ''}`, 'data-k': `q-${id}`, ...lockIf(qz.done) }))),
        el('p', { class: `result ${feedback?.tone ?? 'none'}`, role: 'status' },
          ...(feedback ? [el('span', { class: 'gi', 'aria-hidden': 'true' }, feedback.tone === 'ok' ? '✓' : '✗'), feedback.text] : [])),
        el('div', { class: 'foot' }, el('span'), button(lastQ ? x.result : x.next, () => {
          if (nextQuestion(g)) { feedback = null; shownAt = performance.now(); render(); root.focus(); } else final(g);
        }, { class: 'primary', 'data-k': 'qnext', ...lockIf(!qz.done) })));
      const target = qz.done ? '[data-k="qnext"]' : focus ? `[data-k="${focus}"]:not(:disabled)` : null;
      if (target) (root.querySelector(target) ?? root).focus({ preventScroll: true });
    }
    render();
  }

  // ===== fine dell'attività =====
  function final(g) {
    const x = t.final;
    kicker.textContent = t.kicker;
    const scores = Array.from({ length: LEVELS }, (_, i) => el('li', {},
      fill(t.recap.score, { level: i + 1, name: t.levels[i], score: score(g, i + 1) })));
    show('end', el('div', { class: 'report' },
      el('p', { class: 'kicker' }, x.kicker),
      el('h3', {}, `✓ ${t.title}`),
      el('ul', { class: 'scores' }, ...scores, el('li', {}, fill(x.quiz, { first: g.quiz.first, total: QUIZ.length }))),
      says(x.bruno),
      el('div', { class: 'foot' }, el('span'), button(t.recap.close, () => finish(true), { class: 'primary', 'data-k': 'close' }))));
    root.querySelector('[data-k="close"]').focus();
  }

  intro();
}
