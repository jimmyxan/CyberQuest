// Finestra dell'attività wh_protocols (Protocolli di rete). Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// Specifica: docs/whitehat_attivita.md §3. Menu con tre animazioni (HTTP/HTTPS, TCP/UDP, DHCP), poi il quiz.
import texts from './texts.js';
import { SECTIONS, PACKETS, LOST, NET, canQuiz, markSeen, isRight, ipFor, arrived, scramble } from './logic.js';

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
const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="3" fill="#7dd3fc"/><circle cx="19" cy="5" r="3" fill="#8bf5a6"/><circle cx="19" cy="19" r="3" fill="#8bf5a6"/><path d="M8 11 16 6M8 13l8 5" stroke="#b6c2d6" stroke-width="2"/></svg>';

// Nodo della scena (posizione in %), con nome e fumetto.
function node(pos, icon, name, cls = '') {
  const bubble = el('p', { class: 'bubble', hidden: true });
  const n = el('div', { class: `node ${cls}`, style: `left:${pos[0]}%;top:${pos[1]}%` },
    el('span', { class: 'ico', 'aria-hidden': 'true' }, icon), el('b', {}, name), bubble);
  return { n, bubble, say(text, c = '') { bubble.textContent = text || ''; bubble.className = `bubble ${c}`; bubble.hidden = !text; } };
}

// finish(true) = completata, finish(false) = uscita.
function start({ root, t, done, nick, finish, signal }) {
  const { show } = shell({ root, t, finish, signal, icon: ICON });
  const { anim, wait } = animator(signal);
  let seen = done ? new Set(SECTIONS) : new Set();

  // busta che vola da un punto all'altro della scena
  function token(scene) {
    const tok = el('span', { class: 'tok', hidden: true, 'aria-hidden': 'true' });
    scene.append(tok);
    const at = p => { tok.style.left = `${p[0]}%`; tok.style.top = `${p[1]}%`; };
    return {
      async fly(s, label, from, to, ms = 900) {
        tok.textContent = label;
        tok.style.transition = 'none'; at(from); tok.hidden = false;
        tok.getBoundingClientRect();
        tok.style.transition = `left ${ms}ms ease-in-out, top ${ms}ms ease-in-out`;
        await wait(30, s); at(to); await wait(ms, s);
      },
      hide() { tok.hidden = true; },
    };
  }
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

  const tabsBar = cur => el('ol', { class: 'steps', 'aria-label': t.menu },
    SECTIONS.map((k, j) => el('li', {}, btn(`${seen.has(k) ? '✓ ' : ''}${t.tabs[j]}`, () => section(k, 0), '',
      { 'aria-current': cur === k ? 'step' : null, 'aria-label': seen.has(k) ? `${t.tabs[j]}, ${t.seen}` : null }))),
    el('li', {}, btn(`${canQuiz(seen) ? '' : '🔒 '}${t.tabs[3]}`, () => quiz(0), '',
      { disabled: !canQuiz(seen), 'aria-current': cur === 'quiz' ? 'step' : null })));

  function menu() {
    anim();
    const ready = canQuiz(seen);
    show(tabsBar(null),
      el('p', { tabindex: '-1', class: 'lead' }, t.intro),
      el('p', { class: `note ${ready ? 'ok' : ''}` }, ready ? `✓ ${t.quizReady}` : `🔒 ${t.quizLocked}`),
      ready && el('div', { class: 'row end' }, btn(t.tabs[3], () => quiz(0), 'main')));
  }

  // ---------- animazioni ----------
  function section(key, i) {
    const steps = t[key].steps, last = i === steps.length - 1;
    seen = markSeen(seen, key, i, steps.length);
    const sc = SCENES[key]();
    show(tabsBar(key),
      el('h3', { tabindex: '-1' }, steps[i].title),
      el('div', { class: 'split' },
        el('div', { class: 'grid1' }, sc.view),
        // a destra testo, comandi e dettagli (pacchetti, schede): la scena resta intera senza scorrere
        el('div', { class: 'grid1' },
          el('p', { class: 'pager' }, fill(t.step, { n: i + 1, tot: steps.length })),
          el('p', { html: steps[i].text, 'aria-live': 'polite' }),
          sc.controls?.(i), sc.side,
          el('div', { class: 'row end' },
            btn(t.menu, menu),
            i > 0 && btn(t.prev, () => section(key, i - 1)),
            !last ? btn(t.next, () => section(key, i + 1), 'main') : onward(key)))));
    sc.enter(i);
  }

  // Ultimo passo: avanti alla categoria successiva (o alla prima non vista), poi al quiz.
  function onward(key) {
    if (canQuiz(seen)) return btn(t.tabs[3], () => quiz(0), 'main');
    const j = SECTIONS.indexOf(key), k = [...SECTIONS.slice(j + 1), ...SECTIONS].find(x => !seen.has(x));
    return btn(fill(t.goTo, { name: t.tabs[SECTIONS.indexOf(k)] }), () => section(k, 0), 'main');
  }

  let httpMode = 'http';
  const SCENES = {
    http() {
      const H = t.http;
      const P = { laptop: [14, 28], wifi: [38, 28], internet: [62, 28], server: [86, 28], snoop: [38, 72] };
      const N = { laptop: node(P.laptop, '💻', H.laptop), wifi: node(P.wifi, '📶', H.wifi), internet: node(P.internet, '🌐', H.internet),
                  server: node(P.server, '🖥️', H.server), snoop: node(P.snoop, '🕵️', H.curious, 'snoop') };
      const scene = el('div', { class: 'scene' }, el('div', { class: 'wire', style: 'left:14%;right:14%;top:28%' }), Object.values(N).map(x => x.n));
      const tok = token(scene);
      const addr = el('p', { class: 'addr mono' });
      const modeBtns = H.proto.map((label, j) => btn(label, () => setMode(j ? 'https' : 'http'), '', { 'aria-pressed': 'false' }));
      const sendBtn = btn(H.send, () => send(), 'main');
      function setMode(m) {
        httpMode = m;
        modeBtns.forEach((b, j) => b.setAttribute('aria-pressed', String((j === 1) === (m === 'https'))));
        addr.textContent = `${m === 'https' ? '🔒 https://' : '⚠ http://'}${H.url}`;
        addr.className = `addr mono ${m}`;
        anim(); tok.hide(); Object.values(N).forEach(x => x.say(''));
      }
      async function send() {
        const s = anim(), sec = httpMode === 'https', data = fill(H.payload, { nick });
        Object.values(N).forEach(x => x.say(''));
        const env = sec ? '✉️🔒' : '✉️';
        await tok.fly(s, env, P.laptop, P.wifi);
        N.snoop.say(`${H.sees} ${sec ? `🔒 ${scramble(data)}` : `⚠ ${data}`}`, sec ? 'safe' : 'leak');
        await tok.fly(s, env, P.wifi, P.internet);
        await tok.fly(s, env, P.internet, P.server);
        tok.hide();
        N.server.say(H.received, 'ok');
      }
      setMode(httpMode);
      return {
        view: el('div', { class: 'grid1' }, addr, scene),
        controls: () => el('div', { class: 'row' }, el('div', { class: 'row seg', role: 'group', 'aria-label': t.tabs[0] }, modeBtns), sendBtn),
        enter(i) { if (i === 1 || i === 2) { setMode(i === 1 ? 'http' : 'https'); send(); } },
      };
    },

    tcp() {
      const T = t.tcp, lanes = ['tcp', 'udp'];
      const Y = { tcp: 30, udp: 74 }, SX = 12, RX = 86;
      const P = (lane, x) => [x, Y[lane]];
      const parts = lanes.flatMap((l, j) => [
        el('div', { class: 'wire', style: `left:${SX}%;right:${100 - RX}%;top:${Y[l]}%` }),
        el('p', { class: 'lane', style: `top:${Y[l] - 20}%` }, T.lanes[j]),
        node(P(l, SX), '💻', T.sender).n, node(P(l, RX), '🖥️', T.receiver).n]);
      const scene = el('div', { class: 'scene' }, parts);
      const tok = { tcp: token(scene), udp: token(scene), ack: token(scene) };
      const slots = {}, status = {};
      const rows = lanes.map((l, j) => {
        slots[l] = Array.from({ length: PACKETS }, () => el('span', { class: 'slot' }));
        status[l] = el('span', { class: 'status' });
        return el('div', { class: 'lanerow' }, el('b', { class: 'mono' }, T.lanes[j]), el('span', { class: 'slots' }, slots[l]), status[l]);
      });
      const slot = (l, n, st) => {
        const s = slots[l][n - 1];
        s.dataset.st = st;
        s.textContent = `${n}${st === 'ok' ? '✓' : st === 'lost' ? '✗' : ''}`;
        s.setAttribute('aria-label', fill(st === 'ok' ? T.slotOk : st === 'lost' ? T.slotLost : T.slotWait, { n }));
      };
      const reset = st => lanes.forEach(l => { for (let n = 1; n <= PACKETS; n++) slot(l, n, st); });
      const say = (l, text, c = '') => { status[l].textContent = text; status[l].className = `status ${c}`; };
      async function handshake() {
        const s = anim();
        reset('wait'); say('tcp', ''); say('udp', T.noHandshake);
        for (const [k, label] of T.hs.entries()) {
          const fwd = k !== 1;
          await tok.tcp.fly(s, label, P('tcp', fwd ? SX : RX), P('tcp', fwd ? RX : SX), 800);
        }
        tok.tcp.hide();
        say('tcp', T.connected, 'ok');
      }
      async function send(lose) {
        const s = anim();
        reset('wait'); say('tcp', T.connected, 'ok'); say('udp', T.noHandshake);
        const udp = arrived('udp', lose);
        for (let n = 1; n <= PACKETS; n++) {
          const gone = lose && n === LOST;
          const to = l => (gone ? mid(P(l, SX), P(l, RX)) : P(l, RX));
          await Promise.all(lanes.map(l => tok[l].fly(s, `📦${n}`, P(l, SX), to(l), gone ? 450 : 700)));
          lanes.forEach(l => (gone ? tok[l].hide() : slot(l, n, 'ok')));
          if (gone) { lanes.forEach(l => slot(l, n, 'lost')); continue; }
          await tok.ack.fly(s, T.ack, P('tcp', RX), P('tcp', SX), 450);
          tok.ack.hide();
        }
        lanes.forEach(l => tok[l].hide());
        if (!lose) return;
        say('udp', `✗ ${T.lostUdp}`, 'bad');
        say('tcp', `↻ ${T.resend}`, 'warn');
        await tok.tcp.fly(s, `📦${LOST}`, P('tcp', SX), P('tcp', RX), 700);
        tok.tcp.hide();
        slot('tcp', LOST, 'ok');
        await tok.ack.fly(s, T.ack, P('tcp', RX), P('tcp', SX), 450);
        tok.ack.hide();
        say('tcp', T.connected, 'ok');
        udp.forEach((ok, k) => slot('udp', k + 1, ok ? 'ok' : 'lost'));
      }
      return {
        view: scene,
        side: el('div', { class: 'lanes' }, rows),
        controls: i => i > 0 && el('div', { class: 'row' }, btn(`✗ ${T.lose}`, () => send(true))),
        enter(i) {
          if (i === 0) handshake();
          else if (i === 1) send(false);
          else { reset('ok'); say('tcp', T.connected, 'ok'); say('udp', T.noHandshake); }
        },
      };
    },

    dhcp() {
      const D = t.dhcp;
      const P = { phone: [16, 24], router: [80, 46], laptop: [16, 74] };
      const N = { phone: node(P.phone, '📱', D.phone), router: node(P.router, '📡', D.router), laptop: node(P.laptop, '💻', D.laptop) };
      N.laptop.n.hidden = true;
      const scene = el('div', { class: 'scene' },
        el('div', { class: 'wire diag', style: 'left:16%;right:20%;top:24%' }), Object.values(N).map(x => x.n));
      const tok = token(scene);
      const cards = el('div', { class: 'cards' });
      const card = (name, n) => el('dl', { class: 'netcard' },
        el('dt', { class: 'head' }, `${name} · ${D.card}`), el('dd', { class: 'head' }),
        el('dt', {}, D.ip), el('dd', { class: 'mono' }, ipFor(n)),
        el('dt', {}, D.gateway), el('dd', { class: 'mono' }, NET.gateway),
        el('dt', {}, D.dns), el('dd', { class: 'mono' }, NET.dns),
        el('dt', {}, D.lease), el('dd', {}, D.leaseVal));
      // messaggio j dello scambio DORA per il dispositivo dev (n = suo numero)
      async function dora(s, dev, n, j, ms) {
        const up = j % 2 === 0, from = up ? dev : 'router', to = up ? 'router' : dev;
        N[dev].say(''); N.router.say('');
        N[from].say(fill(D.say[j], { ip: ipFor(n) }));
        await tok.fly(s, `✉️ ${D.msgs[j]}`, P[from], P[to], ms);
        tok.hide();
      }
      let anotherBtn;
      async function another() {
        anotherBtn.disabled = true;
        const s = anim();
        N.laptop.n.hidden = false;
        N.phone.say('');
        for (let j = 0; j < 4; j++) { await dora(s, 'laptop', 1, j, 650); await wait(500, s); }
        N.laptop.say(''); N.router.say('');
        cards.append(card(D.laptop, 1));
      }
      return {
        view: scene,
        side: cards,
        controls: i => i === 4 && el('div', { class: 'row' }, anotherBtn = btn(`➕ ${D.another}`, another)),
        enter(i) {
          if (i < 4) dora(anim(), 'phone', 0, i, 1000);
          else cards.append(card(D.phone, 0));
        },
      };
    },
  };

  // ---------- quiz ----------
  function quiz(n) {
    anim();
    const Q = t.quiz[n], last = n === t.quiz.length - 1;
    const fb = el('div', { class: 'grid1' });
    const opts = Q.options.map((o, j) => btn(o.t, () => answer(j), 'opt'));
    function answer(j) {
      const o = Q.options[j];
      if (isRight(Q, j)) {
        opts.forEach(b => { b.disabled = true; });
        opts[j].classList.add('right'); opts[j].textContent = `✓ ${o.t}`;
        set(fb, el('p', { class: 'note ok', role: 'status' }, el('b', {}, `✓ ${t.right} `), o.why),
          el('div', { class: 'row end' }, btn(last ? t.finishQuiz : t.next, () => (last ? win() : quiz(n + 1)), 'main')));
        fb.querySelector('.main').focus();
      } else {
        opts[j].disabled = true; opts[j].textContent = `✗ ${o.t}`;
        set(fb, el('p', { class: 'note ko', role: 'status', tabindex: '-1' }, el('b', {}, `✗ ${t.wrong} `), o.why));
        fb.firstChild.focus();
      }
    }
    show(tabsBar('quiz'),
      el('p', { class: 'pager' }, fill(t.question, { n: n + 1, tot: t.quiz.length })),
      el('h3', { tabindex: '-1' }, Q.q),
      el('div', { class: 'opts' }, opts),
      fb);
  }

  function win() {
    show(el('h3', { tabindex: '-1', class: 'good' }, `✓ ${t.win}`),
      el('p', { class: 'note ok' }, t.summary),
      el('div', { class: 'row end' }, btn(t.finish, () => finish(true), 'main')));
  }

  menu();
}
