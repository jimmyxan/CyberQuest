// Finestra dell'attività. Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// Attività bh_mitm (man in the middle). Specifica: docs/blackhat_mitm.md
import texts from './texts.js';
import { LEVELS, OPTIONS, PAIRS, RECEIPT, PASSING, WIFI, INTRO } from './data.js';
import {
  newGame, step, place, score, stagesOf, view, tapNet, pickLine, choose, power, toggleDefence, confirm, verify, next,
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
    const replyLine = (from, to) => {
      const [a, b] = x.reply.split('{time}');
      return to ? el('span', {}, a, changed(from, to), b) : fill(x.reply, { time: from });
    };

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
        if (b >= 1) bubble(bLena, [x.lenaHello], x.oldApp);
        if (b === 2) {
          await travel('p-blue'); if (!alive()) return;
          bubble(bMarco, [x.marcoHello]);
          await wait(400); if (!alive()) return;
          await travel('p-blue-back');
        }
        return;
      }
      vis('hacker');
      if (s === 1) {
        on(b === 0 ? tWifi : tWifi2);
        if (b === 2) {
          q('p-blue').style.opacity = 0.25; vis('cut'); vis('p-red'); on(inset);
          await travel('p-to-hacker', 900); if (!alive()) return;
          await travel('p-hacker-out', 1500);
        }
        return;
      }
      q('p-blue').style.opacity = 0.25; vis('cut'); vis('p-red');
      if (b >= 3) { on(vign); return; }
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
      if (b === 2) {
        bubble(bMarco, [replyLine('10')]);
        await travel('p-back-to-hacker', 1400); if (!alive()) return;
        msgCard(x.fromMarco, [replyLine('10', '8')]);
        await wait(1300); if (!alive()) return;
        on(card, false);
        await travel('p-hacker-lena', 900); if (!alive()) return;
        bubble(bLena, [replyLine('8')]);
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

  // ===== il livello 1 =====
  function game(g) {
    const phases = stagesOf(1);
    let feedback = null;   // esito dell'ultima mossa: { text, tone }, separato dalla richiesta

    const stages = el('ol', { class: 'stages', 'aria-label': t.stagesLabel });
    stagesSlot.replaceChildren(stages);
    kicker.textContent = fill(t.levelLabel, { level: 1, total: LEVELS, name: t.levels[0] });
    const ask = el('section', { class: 'ask', 'aria-live': 'polite' });
    const phone = el('section', { class: 'win phonewin', 'aria-label': t.phoneTitle });
    const middle = el('section', { class: 'win mid', 'aria-label': t.middleTitle });
    const right = el('section', { class: 'win net', 'aria-label': t.rightTitle });
    const path = el('div', { class: 'path' });
    const result = el('p', { class: 'result', role: 'status' });
    show('play', el('div', { class: 'game' },
      ask, el('div', { class: 'work' }, phone, middle, right), path, result));
    shownAt = -GUARD;
    hintBtn.hidden = false;
    scorePill.hidden = false;
    onHint = () => { requestHint(g); render(); };

    const bar = title => el('div', { class: 'bar' }, el('span', { class: 'ttl' }, title));
    const lockIf = no => (no ? { disabled: '' } : {});
    const mark = id => (g.choice !== id ? '' : g.done ? 'good' : 'last');

    function act(move) {
      const s = step(g), x = t.steps[s.id];
      const r = move();
      if (!r) return;
      let text = null, tone = 'info';
      if (r.out === 'right') { text = x.ok; tone = 'ok'; }
      else if (r.out === 'wrong') { text = x.why?.[r.why]; tone = 'bad'; }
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
      if (g.won) { recap(g); return; }
      feedback = null;
      body.scrollTop = 0;
      render();
      root.focus();
    }

    function render() {
      const focus = document.activeElement?.dataset?.k;
      const v = view(g);
      renderAsk(); renderPhone(v); renderMiddle(v); renderRight(v); renderPath(v);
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
      const status = el('div', { class: 'sb' }, el('span', {}, p.time), el('span', { class: 'ic' },
        svg('svg', { viewBox: '0 0 16 11', class: 'cell' }, ...[0, 1, 2, 3].map(i => svg('rect', { x: i * 4.3, y: 8 - i * 2.6, width: 3, height: 3 + i * 2.6, rx: 0.5 }))),
        v.mobile ? el('b', { class: 'g4' }, '4G') : svg('svg', { viewBox: '0 0 16 12', class: 'wsb' }, svg('path', { d: 'M8 11.5 0.4 3.6a11 11 0 0 1 15.2 0z' })),
        el('span', { class: 'bat' }, el('i'))));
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
      phone.replaceChildren(bar(t.phoneTitle), el('div', { class: 'page' },
        el('div', { class: 'tel', role: 'group', 'aria-label': p.label },
          el('div', { class: `scr ${v.screen === 'quick' ? 'dark' : ''}` }, el('span', { class: 'cam', 'aria-hidden': 'true' }), status, content,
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
          g.powered ? el('p', { class: 'on-air' }, c.powered)
            : button(c.power, () => act(() => power(g)), { class: 'primary', 'data-k': 'power', ...lockIf(s.kind !== 'action' || g.done) }),
          ...(g.powered ? passing() : [])];
      }
      if (s.stage === 'fix') {
        title = t.signTitle;
        nodes = [
          ...g.order.map(id => {
            const on = g.set.includes(id), d = t.defences[id];
            return button([el('i', { class: 'box', 'aria-hidden': 'true' }, on ? '✓' : ''), el('b', {}, d.title), el('span', {}, d.text)],
              () => act(() => toggleDefence(g, id)),
              { class: `opt check ${on ? 'on' : ''}`, 'aria-pressed': String(on), 'data-k': `d-${id}`, ...lockIf(g.done || (!on && g.set.length === 2)) });
          }),
          button(t.apply, () => act(() => confirm(g)), { class: 'primary', 'data-k': 'apply', ...lockIf(g.done || g.set.length !== 2) }),
          ...passing()];
      }
      if (s.stage === 'verify') {
        title = t.verifyTitle;
        const x = t.steps.verify;
        nodes = [button(t.verifyButton, () => act(() => verify(g)), { class: 'primary', 'data-k': 'verify', ...lockIf(g.replay > 0) }),
          el('ol', { class: 'log' }, ...[x.replay, x.ok].slice(0, g.replay).map(line => el('li', {}, `✓ ${line}`))),
          ...(g.replay ? passing() : [])];
      }
      middle.replaceChildren(bar(title), el('div', { class: 'page' }, ...nodes));
    }

    // ----- 3 · la rete e i siti -----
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
        el('div', { class: 'node' }, el('span', { class: 'dot' }), el('span', {}, t.routerName), el('small', {}, t.routerSignal)),
        ...(g.powered ? [el('div', { class: `node evil ${fake ? '' : 'off'}` }, el('span', { class: 'dot' }), el('span', {}, t.fakeRouter), el('small', {}, t.fakeSignal))] : []),
        el('div', { class: `receipt ${picking ? 'picking' : ''}`, role: 'group', 'aria-label': t.receiptTitle },
          el('div', { class: 'rh' }, r.head), ...RECEIPT.map(line), el('div', { class: 'rt' }, r.thanks))));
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

  // ===== fine del livello 1 e, per ora, della prova =====
  function recap(g) {
    const x = t.recap;
    hintBtn.hidden = true;
    scorePill.hidden = true;
    stagesSlot.replaceChildren();
    kicker.textContent = t.kicker;
    const { errors, hints } = g.tally[1];
    show('end', el('div', { class: 'report' },
      el('p', { class: 'kicker' }, `${x.kicker} · ★ ${score(g, 1)}/100`),
      el('h3', {}, `✓ ${x.title}`),
      el('ul', { class: 'points' }, ...x.points.map(p => el('li', {}, p))),
      says(x.bruno),
      el('p', { class: 'building' }, x.building),
      el('div', { class: 'foot' },
        el('p', { class: 'muted' }, fill(x.stats, { errors, hints })),
        button(x.close, () => finish(true), { class: 'primary', 'data-k': 'close' }))));
    root.querySelector('[data-k="close"]').focus();
  }

  intro();
}
