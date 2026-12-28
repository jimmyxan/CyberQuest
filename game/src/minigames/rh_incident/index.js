// Finestra dell'attività rh_incident (console Bastione): risposta a un attacco al server web-07.
// Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3, più il parametro facoltativo timer
// ({ left() → ms, penalize(ms) }) con cui il motore passa il countdown dell'allarme partito sulla mappa.
// Senza timer (pagina di prova, attività già completata) il countdown è locale: logic.js, localTimer.
import texts from './texts.js';
import { TERMINAL, BACKUPS, CARDS } from './data.js';
import { STEPS, isCorrect, markLine, found, REQUIRED, isolationResult, backupResult, orderErrors, localTimer, fmt, PENALTY_MS } from './logic.js';

const ID = new URL('.', import.meta.url).pathname.split('/').at(-2);   // nome della cartella

// ---------- dal modello (guida §4); unica aggiunta: il parametro timer passato a start ----------
export async function play({ lang, done, nick, timer }) {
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
      try { start({ root, t: texts[lang], done, nick, finish, signal: end.signal, timer: timer ?? localTimer() }); } catch (e) { reject(e); }
    });
  } finally {
    end.abort();
    root.remove();
    css.remove();
  }
}

// ---------- la tua attività ----------
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
const TABS = ['server', 'term', 'net', 'restore'];
const TAB_OF_STEP = ['server', 'term', 'net', 'restore', 'restore'];
// Elemento contornato al terzo suggerimento di ogni passo.
const SPOT = ['[data-a="snapshot"]:not(:disabled), [data-a="maint"]', '[data-cmd="last"]', '.measures', '[data-bk="b1"]', '.pool'];
const TICK_MS = 250, SNAPSHOT_MS = 3000, EXEC_STEP_MS = 700, PEN_SHOW_MS = 1500;

const layout = t => `
<div class="app siren" tabindex="-1">
  <div class="con">
    <div class="titlebar">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 4 5v6c0 5 3.4 9.3 8 11 4.6-1.7 8-6 8-11V5z" fill="#b91c1c" stroke="#07090b" stroke-width="1.5"/><path d="M8 12l3 3 5-6" fill="none" stroke="#8bf5a6" stroke-width="2.2" stroke-linecap="round"/></svg>
      <span class="name">${esc(t.window)}</span>
      <button type="button" class="gmini" data-a="guide-open">${esc(t.guide)}</button>
      <button type="button" class="exit" data-a="exit">${esc(t.exit)}</button>
    </div>
    <div class="timerbar" role="timer"><span class="ticon" aria-hidden="true">⏱</span><span class="tlabel"></span><span class="tval"></span>
      <span class="pen" hidden>${esc(t.timer.penalty)}</span></div>
    <div class="tabs" role="tablist">${TABS.map(k => `<button type="button" role="tab" data-tab="${k}"></button>`).join('')}</div>
    <section class="panel"></section>
  </div>
  <aside class="guide" aria-live="polite"></aside>
  <div class="scrim dlg" hidden></div>
</div>`;

// finish(true) = completata, finish(false) = uscita.
function start({ root, t, done, nick, finish, signal, timer }) {
  root.innerHTML = layout(t);
  const q = s => root.querySelector(s), qa = s => [...root.querySelectorAll(s)];
  const app = q('.app'), panel = q('.panel'), guide = q('.guide'), dlg = q('.dlg');

  const S = { step: 0, phase: 'tut', hint: 0, msg: null, answers: {}, tab: 'server', errors: 0,
              snapshot: 'none', snapP: 0, maintenance: false, ran: [], marked: new Set(),
              net: 'prod', blockIp: false, blockAll: false, disableDeploy: false, isolated: false,
              backup: null, plan: [], exec: -1, executed: false, info: null };

  // timer e ascoltatori fuori da root: tutti fermati alla fine (signal)
  const timers = new Set();
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); };
  const every = (fn, ms) => { const id = setInterval(fn, ms); timers.add(id); return () => { clearInterval(id); timers.delete(id); }; };
  signal.addEventListener('abort', () => timers.forEach(id => { clearTimeout(id); clearInterval(id); }));

  const keepFocus = () => { if (!root.contains(document.activeElement) || document.activeElement === root) app.focus(); };
  const inStep = () => S.phase !== 'tut' && S.phase !== 'report';
  const acting = step => S.step === step && S.phase === 'act';

  // ---------- countdown ----------
  function tick() {
    const left = timer.left(), over = left <= 0;
    q('.tlabel').textContent = over ? t.timer.over : t.timer.left;
    q('.tval').textContent = fmt(left);
    app.classList.toggle('over', over);
  }
  every(tick, TICK_MS);
  function penalize(text) {
    timer.penalize(PENALTY_MS);
    S.errors++;
    S.msg = { no: true, text };
    guide.classList.add('open');
    const pen = q('.pen');
    pen.hidden = false;
    later(() => { pen.hidden = true; }, PEN_SHOW_MS);
    tick();
  }
  const note = text => { S.msg = { no: false, text }; guide.classList.add('open'); };

  // ---------- passi ----------
  // su schermo piccolo la guida si apre da sola a ogni passo nuovo: il compito è scritto lì
  function startStep(i) { Object.assign(S, { step: i, phase: STEPS[i].qFirst ? 'ask' : 'act', hint: 0, msg: null, tab: TAB_OF_STEP[i] }); guide.classList.add('open'); }
  function check() {
    const st = STEPS[S.step];
    // su schermo piccolo la guida si apre da sola quando c'è da rispondere o da leggere
    if (S.phase === 'act' && st.done(S)) { S.phase = t.steps[S.step].q && !st.qFirst ? 'ask' : 'after'; guide.classList.add('open'); }
  }

  // ---------- disegno ----------
  // Dopo un ridisegno il focus torna sull'elemento equivalente (stesso data-*), così tastiera e lettori di schermo non si perdono.
  const KEYS = ['data-a', 'data-cmd', 'data-info', 'data-line', 'data-bk', 'data-card', 'data-rm', 'data-mv', 'data-ans', 'data-opt'];
  const keyOf = el => {
    if (el?.name === 'net') return `[name="net"][value="${el.value}"]`;
    const k = KEYS.find(a => el?.hasAttribute?.(a));
    return k && `[${k}="${el.getAttribute(k)}"]`;
  };
  function render() {
    const fk = keyOf(document.activeElement);
    check();
    qa('[data-tab]').forEach((b, i) => {
      const k = TABS[i], open = !inStep() ? k === 'server' || S.phase === 'report' : i <= Math.min(S.step, 3);
      b.disabled = !open;
      b.setAttribute('aria-selected', String(S.tab === k));
      b.innerHTML = `${esc(t.tabs[k])}${open ? '' : ` <span class="lock">🔒<span> ${esc(fill(t.locked, { i: i + 1 }))}</span></span>`}`;
    });
    panel.innerHTML = { server: serverHTML, term: termHTML, net: netHTML, restore: restoreHTML }[S.tab]();
    renderGuide();
    if (fk && !root.contains(document.activeElement)) (q(fk) ?? q('.pool button'))?.focus();
    keepFocus();
  }

  function serverHTML() {
    const S2 = t.server, state = S.executed ? S2.rebuilt : S.isolated ? S2.isolated : S2.online;
    const can = acting(0);
    return `<div class="alert"><h3>${esc(S2.alertTitle)}</h3><ul>${S2.alert.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
      <p class="state">${esc(S2.status)}: <b>web-07</b> · <span class="${S.executed ? 'good' : 'bad'}">${esc(state)}</span></p>
      <div class="actions">
        <button type="button" class="big" data-a="snapshot" ${can && S.snapshot === 'none' ? '' : 'disabled'}>💾 ${esc(S2.snapshot)}</button>
        ${S.snapshot === 'running' ? `<div class="bar" role="progressbar" aria-valuenow="${S.snapP}" aria-valuemin="0" aria-valuemax="100"><span style="width:${S.snapP}%"></span></div><p>${esc(fill(S2.snapRunning, { p: S.snapP }))}</p>` : ''}
        ${S.snapshot === 'done' ? `<p class="good">${esc(S2.snapDone)}</p>` : ''}
        <button type="button" class="big switch" role="switch" aria-checked="${S.maintenance}" data-a="maint" ${can && !S.maintenance ? '' : 'disabled'}>
          🚧 ${esc(S2.maintenance)}: <b>${esc(S.maintenance ? S2.on : S2.off)}</b></button>
      </div>`;
  }
  function termHTML() {
    const markable = acting(1);
    const T = t.term, info = TERMINAL.find(c => c.id === S.info);
    const cmds = TERMINAL.map(c => `<span class="cmdw"><button type="button" class="cmd" data-cmd="${c.id}" ${S.ran.includes(c.id) ? 'aria-pressed="true"' : ''}>$ ${esc(c.cmd)}</button>`
      + `<button type="button" class="info" data-info="${c.id}" aria-expanded="${S.info === c.id}" aria-label="${esc(fill(T.infoOpen, { c: c.cmd }))}">i</button></span>`).join('');
    const box = info ? `<div class="cinfo" role="note"><p><code>$ ${esc(info.cmd)}</code></p><p><b>${esc(T.what)}:</b> ${esc(T.info[info.id].what)}</p>`
      + `<p><b>${esc(T.why)}:</b> ${esc(T.info[info.id].why)}</p></div>` : '';
    const outs = S.ran.map(id => {
      const c = TERMINAL.find(x => x.id === id);
      return `<div class="out"><div class="prompt">admin@web-07:~$ ${esc(c.cmd)}</div>${c.lines.map(l => {
        const m = S.marked.has(l.id);
        if (!l.ioc && !l.decoy) return `<div class="ln head">${esc(l.text)}</div>`;
        if (!markable) return `<div class="ln${m ? ' marked' : ''}">${m ? '⚑ ' : ''}${esc(l.text)}</div>`;
        return `<button type="button" class="ln${m ? ' marked' : ''}" data-line="${l.id}" aria-pressed="${m}"${m ? ` aria-label="${esc(l.text)} · ${esc(t.term.marked)}"` : ''}>${m ? '⚑ ' : ''}${esc(l.text)}</button>`;
      }).join('')}</div>`;
    }).join('');
    return `<p class="intro">${esc(T.intro)}</p><div class="cmds">${cmds}</div>${box}<div class="screen">${outs}</div>`;
  }
  function netHTML() {
    const N = t.net, lock = S.isolated || !acting(2);
    const where = S.isolated ? 'quarantine' : S.net;
    const wire = cut => `<span class="wire${cut ? ' cut' : ''}" aria-hidden="true">${cut ? '─✕─' : '───'}</span>`;
    const opt = (k, on) => `<label class="opt"><input type="checkbox" data-opt="${k}" ${on ? 'checked' : ''} ${lock ? 'disabled' : ''}> ${esc(N[k])}</label>`;
    return `<p class="intro">${esc(N.intro)}</p>
      <div class="diagram">
        <span class="node">🌐 ${esc(N.internet)}</span>${wire(S.blockAll)}
        <span class="node">🧱 ${esc(N.firewall)}${S.blockIp || S.isolated ? '<small>✕ 203.0.113.77</small>' : ''}</span>${wire(where !== 'prod')}
        <span class="node srv ${where}">🖥 web-07<small>${esc(N[where])}</small></span>${wire(where === 'unplugged')}
        <span class="node">🗄 ${esc(N.db)}</span>
        <span class="node office">👩‍💻 ${esc(N.office)}<small>${where === 'unplugged' ? '✕' : '✓'} → web-07</small></span>
      </div>
      <div class="measures">
        <fieldset><legend>${esc(N.where)}</legend>${['prod', 'quarantine', 'unplugged'].map(k =>
          `<label class="opt"><input type="radio" name="net" value="${k}" ${where === k ? 'checked' : ''} ${lock ? 'disabled' : ''}> ${esc(N[k])}</label>`).join('')}</fieldset>
        <fieldset><legend>${esc(N.rules)}</legend>${opt('blockIp', S.blockIp || S.isolated)}${opt('blockAll', S.blockAll)}${opt('disableDeploy', S.disableDeploy || S.isolated)}</fieldset>
      </div>
      ${S.isolated ? `<p class="good">${esc(N.done)}</p>` : `<div class="row">
        <button type="button" class="big main" data-a="apply" ${lock ? 'disabled' : ''}>${esc(N.apply)}</button>
        <button type="button" class="big" data-a="kill" ${lock ? 'disabled' : ''}>☠ ${esc(N.kill)}</button></div>`}`;
  }
  function restoreHTML() {
    const R = t.restore, chosen = S.backup && BACKUPS.find(b => b.id === S.backup);
    let h = `<h3>${esc(R.backups)}</h3><div class="backups">${BACKUPS.map(b => `<div class="bk${S.backup === b.id ? ' on' : ''}">
      <span><b>${esc(t.backupNames[b.id])}</b> · ${b.when} · ${b.size}</span>
      <button type="button" data-bk="${b.id}" ${acting(3) ? '' : 'disabled'}>${esc(R.use)}</button></div>`).join('')}</div>`;
    if (chosen) h += `<p class="good">${esc(fill(R.chosen, { w: chosen.when }))}</p>`;
    if (S.step < 4 || !inStep()) return h;
    const running = S.exec >= 0 && !S.executed, editable = acting(4) && !running;
    h += `<h3>${esc(R.plan)}</h3>`;
    if (editable) h += `<p class="intro">${esc(R.pool)}</p><div class="pool">${CARDS.filter(c => !S.plan.includes(c))
      .map(c => `<button type="button" class="pcard" data-card="${c}">${esc(t.cards[c])}</button>`).join('')}</div>`;
    const last = S.plan.length - 1;
    h += `<h4>${esc(R.seq)}</h4>` + (S.plan.length ? `<ol class="seq${editable ? ' drag' : ''}">${S.plan.map((c, i) => `<li data-idx="${i}" class="${i < S.exec || S.executed ? 'ok' : ''}">
        ${editable ? '<span class="grip" aria-hidden="true">⠿</span>' : ''}<span class="txt">${i + 1}. ${i < S.exec || S.executed ? '✓ ' : ''}${esc(t.cards[c])}</span>
        ${editable ? `<button type="button" class="mv" data-mv="${c}:-1" ${i ? '' : 'disabled'} aria-label="${esc(R.up)}: ${esc(t.cards[c])}">▲</button>`
          + `<button type="button" class="mv" data-mv="${c}:1" ${i < last ? '' : 'disabled'} aria-label="${esc(R.down)}: ${esc(t.cards[c])}">▼</button>`
          + `<button type="button" class="rm" data-rm="${c}" aria-label="${esc(R.remove)}: ${esc(t.cards[c])}">✕</button>` : ''}</li>`).join('')}</ol>`
      : `<p class="intro">${esc(R.empty)}</p>`);
    if (running) h += `<div class="bar" role="progressbar" aria-valuenow="${S.exec}" aria-valuemin="0" aria-valuemax="6"><span style="width:${S.exec / 6 * 100}%"></span></div><p>${esc(R.running)}</p>`;
    else if (S.executed) h += `<p class="good">${esc(R.done)}</p>`;
    else h += `<button type="button" class="big main" data-a="run" ${editable && S.plan.length === 6 ? '' : 'disabled'}>▶ ${esc(R.run)}</button>`;
    return h;
  }

  function renderGuide() {
    const st = STEPS[S.step], tx = t.steps[S.step], hadFocus = guide.contains(document.activeElement);
    let h = `<div class="who"><div class="face" aria-hidden="true">P</div><div><b>${esc(t.ada.name)}</b><small>${esc(t.ada.role)}</small></div>
      <button type="button" class="gclose" data-a="guide-close" aria-label="${esc(t.guideClose)}">✕</button></div>`;
    h += '<ol class="steps">' + t.steps.map((s, i) => {
      const ok = S.phase === 'report' || i < S.step || (i === S.step && S.phase === 'after'), now = i === S.step && inStep();
      return `<li class="${ok ? 'done' : now ? 'now' : ''}">${ok ? '✓' : now ? '▶' : i + 1 + '.'} ${esc(s.title)}</li>`;
    }).join('') + '</ol>';
    if (S.phase === 'tut') h += `<div class="task"><p>${esc(t.guideTut)}</p></div>`;
    else if (S.phase === 'report') h += `<div class="task"><p>${esc(t.guideReport)}</p></div>`;
    else {
      h += `<div class="task"><h3>${esc(fill(t.stepOf, { i: S.step + 1, n: STEPS.length, title: tx.title }))}</h3>`;
      if (S.phase === 'act') h += `<p>${st.qFirst ? tx.task2 : tx.task}</p>`;
      if (S.step === 1 && S.phase === 'act') h += `<p class="count">${esc(fill(t.term.found, { n: REQUIRED.filter(c => found(S.marked).has(c)).length }))}</p>`;
      if (S.phase === 'ask') {
        if (st.qFirst) h += `<p>${tx.task}</p>`;
        h += `<p><b>${esc(tx.q.text)}</b></p>` + tx.q.opts.map((o, i) => `<button type="button" class="opt" data-ans="${i}">${esc(o.text)}</button>`).join('');
      }
      if (S.msg) h += `<p class="fb ${S.msg.no ? 'no' : 'yes'}" role="alert">${S.msg.no ? `✕ ${esc(t.timer.penalty)} · ` : '✓ '}${esc(S.msg.text)}</p>`;
      if (S.phase === 'after') h += `<p class="fb yes">✓ ${tx.after}</p><button type="button" class="gbtn main" data-a="next">${esc(S.step < STEPS.length - 1 ? t.next : t.toReport)}</button>`;
      if (S.phase === 'act') {
        h += `<button type="button" class="gbtn" data-a="hint" ${S.hint >= 3 ? 'disabled' : ''}>${esc(fill(t.hint, { i: S.hint }))}</button>`;
        h += '<div class="hints">' + tx.hints.slice(0, S.hint).map(x => `<p>${esc(x)}</p>`).join('') + '</div>';
      }
      h += '</div>';
    }
    guide.innerHTML = h;
    if (hadFocus) ['.gbtn.main', '.opt', '[data-a="hint"]:not(:disabled)', '.gclose'].map(x => guide.querySelector(x)).find(Boolean)?.focus();
    qa('.spot').forEach(e => e.classList.remove('spot'));
    if (S.phase === 'act' && S.hint >= 3) {
      if (S.tab !== TAB_OF_STEP[S.step]) q(`[data-tab="${TAB_OF_STEP[S.step]}"]`).classList.add('spot');
      else qa(SPOT[S.step]).slice(0, 1).forEach(e => e.classList.add('spot'));
    }
    q('.gmini').textContent = inStep() ? fill(t.guideStep, { i: S.step + 1, n: STEPS.length }) : t.guide;
  }

  // ---------- azioni ----------
  function act(a) {
    switch (a) {
      case 'snapshot': {
        S.snapshot = 'running'; S.snapP = 0;
        const t0 = Date.now(), stop = every(() => {
          S.snapP = Math.min(100, Math.round((Date.now() - t0) / SNAPSHOT_MS * 100));
          if (S.snapP >= 100) { stop(); S.snapshot = 'done'; }
          if (S.tab === 'server' || S.snapshot === 'done') render();
        }, 150);
        return render();
      }
      case 'maint': S.maintenance = true; return render();
      case 'apply': {
        const r = isolationResult(S);
        if (r === 'ok') S.isolated = true; else penalize(t.isolation[r]);
        return render();
      }
      case 'kill': penalize(t.isolation.kill); return render();
      case 'run': {
        const err = orderErrors(S.plan);
        if (err) { penalize(t.order[err]); return render(); }
        S.exec = 0;
        const stop = every(() => {
          S.exec++;
          if (S.exec >= 6) { stop(); S.executed = true; }
          render();
        }, EXEC_STEP_MS);
        return render();
      }
      case 'hint': S.hint = Math.min(3, S.hint + 1); return render();
      case 'next': if (S.step < STEPS.length - 1) startStep(S.step + 1); else report(); return render();
      case 'exit': return confirmExit();
      case 'guide-open': guide.classList.add('open'); guide.querySelector('.gclose').focus(); return;
      case 'guide-close': guide.classList.remove('open'); q('.gmini').focus(); return;
    }
  }

  // ---------- finestre ----------
  let back = null;
  function win(html) {
    back = document.activeElement;
    dlg.innerHTML = html; dlg.hidden = false;
    (dlg.querySelector('button.main') ?? dlg.querySelector('button'))?.focus({ preventScroll: true });
  }
  function closeWin() {
    dlg.hidden = true; dlg.innerHTML = '';
    if (back?.isConnected) back.focus();
    keepFocus();
  }
  function report() {
    S.phase = 'report';
    const R = t.report, left = timer.left();
    const time = left >= 0 ? fill(R.inTime, { t: fmt(left) }) : fill(R.late, { t: fmt(-left) });
    win(`<div class="card report" role="dialog" aria-modal="true"><h2>${esc(R.title)}</h2>
      <dl><dt>${esc(R.time)}</dt><dd>${esc(time)}${S.errors ? ` · ${esc(fill(R.errors, { n: S.errors, s: S.errors * PENALTY_MS / 1000 }))}` : ''}</dd>
        <dt>${esc(R.entry)}</dt><dd>${esc(R.entryVal)}</dd>
        <dt>${esc(R.attacker)}</dt><dd>${esc(R.attackerVal)}</dd>
        <dt>${esc(R.response)}</dt><dd>${esc(R.responseVal)}</dd></dl>
      <p><b>${esc(R.lessons)}</b></p><ul>${R.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <div class="nav"><button type="button" class="main" data-wa="done">${esc(R.close)}</button></div></div>`);
  }
  function confirmExit() {
    const E = t.exitAsk;
    win(`<div class="card" role="dialog" aria-modal="true"><h2>${esc(E.title)}</h2><p>${esc(E.body)}</p>
      <div class="nav"><button type="button" data-close>${esc(E.stay)}</button><button type="button" class="main" data-wa="bye">${esc(E.exit)}</button></div></div>`);
  }
  function tutorial(i) {
    const T = t.tut, page = T.pages[i], last = i === T.pages.length - 1;
    win(`<div class="card" role="dialog" aria-modal="true"><p class="dots">${esc(fill(T.of, { i: i + 1 }))}</p><h2>${esc(page.title)}</h2>${fill(page.body, { nick: esc(nick) })}
      <div class="nav">${done ? `<button type="button" data-wa="tut-skip">${esc(T.skip)}</button>` : ''}
        ${i ? `<button type="button" data-wa="tut" data-i="${i - 1}">${esc(T.back)}</button>` : ''}
        <button type="button" class="main" data-wa="tut" data-i="${i + 1}">${esc(last ? T.start : T.next)}</button></div></div>`);
  }
  const beginSteps = () => { closeWin(); startStep(0); render(); };

  // ---------- eventi ----------
  app.addEventListener('click', e => {
    const el = e.target;
    const a = el.closest('[data-a]');
    if (a && !a.disabled) return act(a.dataset.a);
    const tab = el.closest('[data-tab]');
    if (tab && !tab.disabled) { S.tab = tab.dataset.tab; return render(); }
    const ans = el.closest('[data-ans]');
    if (ans) {
      const st = STEPS[S.step], i = +ans.dataset.ans, opt = t.steps[S.step].q.opts[i];
      if (isCorrect(S.step, i)) { S.answers[S.step] = opt.text; S.msg = null; S.phase = st.qFirst ? 'act' : 'after'; }
      else penalize(opt.why);
      return render();
    }
    const inf = el.closest('[data-info]');
    if (inf) { S.info = S.info === inf.dataset.info ? null : inf.dataset.info; return render(); }
    const cmd = el.closest('[data-cmd]');
    if (cmd) { if (!S.ran.includes(cmd.dataset.cmd)) S.ran.push(cmd.dataset.cmd); render(); return q(`.out:last-child`)?.scrollIntoView({ block: 'nearest' }); }
    const line = el.closest('[data-line]');
    if (line && acting(1)) {
      const r = markLine(line.dataset.line);
      if (r?.decoy) penalize(t.decoy[r.decoy]);
      else if (r?.ioc) { S.marked.add(line.dataset.line); note(t.ioc[r.ioc]); }
      return render();
    }
    const bk = el.closest('[data-bk]');
    if (bk && acting(3)) {
      const r = backupResult(bk.dataset.bk);
      if (r === 'ok') S.backup = bk.dataset.bk; else penalize(t.backup[r]);
      return render();
    }
    const card = el.closest('[data-card]');
    if (card) { S.plan.push(card.dataset.card); return render(); }
    const rm = el.closest('[data-rm]');
    if (rm) { S.plan = S.plan.filter(c => c !== rm.dataset.rm); return render(); }
    const mv = el.closest('[data-mv]');
    if (mv && !mv.disabled) { const [c, d] = mv.dataset.mv.split(':'), i = S.plan.indexOf(c); swap(i, i + +d); return render(); }
    // pulsanti delle finestre
    if (el.closest('.dlg [data-close]')) return closeWin();
    const w = el.closest('[data-wa]'), wa = w?.dataset.wa;
    if (wa === 'tut') { const i = +w.dataset.i; return i < t.tut.pages.length ? tutorial(i) : beginSteps(); }
    if (wa === 'tut-skip') return beginSteps();
    if (wa === 'done') return finish(true);
    if (wa === 'bye') return finish(false);
  });
  app.addEventListener('change', e => {
    const el = e.target;
    if (!acting(2) || S.isolated) return;
    if (el.name === 'net') S.net = el.value;
    else if (el.dataset.opt) S[el.dataset.opt] = el.checked;
    render();
  });
  // ---------- piano: si trascina una scheda sopra un'altra e le due si scambiano (mouse e tocco) ----------
  function swap(i, j) { if (i >= 0 && j >= 0 && i < S.plan.length && j < S.plan.length) [S.plan[i], S.plan[j]] = [S.plan[j], S.plan[i]]; }
  let drag = null;
  const dropOn = e => root.ownerDocument.elementFromPoint(e.clientX, e.clientY)?.closest('ol.seq.drag li[data-idx]');
  function endDrag(e, ok) {
    if (!drag) return;
    const d = drag, to = ok && d.on && dropOn(e);
    drag = null;
    if (to && +to.dataset.idx !== d.from) swap(d.from, +to.dataset.idx);
    if (d.on) render();
  }
  panel.addEventListener('pointerdown', e => {
    const li = e.target.closest('ol.seq.drag li[data-idx]');
    if (!li || e.button > 0 || e.target.closest('button')) return;
    drag = { li, from: +li.dataset.idx, x: e.clientX, y: e.clientY, id: e.pointerId, on: false };
  });
  panel.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.hypot(dx, dy) < 6) return;
      drag.on = true; drag.li.classList.add('dragging'); panel.setPointerCapture(e.pointerId);
    }
    e.preventDefault();
    drag.li.style.transform = `translate(${dx}px, ${dy}px)`;
    const to = dropOn(e);
    qa('ol.seq li.over').forEach(x => x !== to && x.classList.remove('over'));
    if (to && to !== drag.li) to.classList.add('over');
  });
  panel.addEventListener('pointerup', e => endDrag(e, true));
  panel.addEventListener('pointercancel', e => endDrag(e, false));

  // Tab resta dentro la finestra (e dentro la finestrella aperta): fuori ci sono il gioco e il motore.
  function trapTab(e) {
    const scope = !dlg.hidden ? dlg : app;
    const list = [...scope.querySelectorAll('button:not(:disabled), input:not(:disabled), [tabindex="0"]')]
      .filter(x => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden');
    const cur = document.activeElement, first = list[0], last = list.at(-1);
    if (!first) { e.preventDefault(); return scope.focus(); }
    if (!scope.contains(cur) || (e.shiftKey ? cur === first : cur === last)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
  }
  app.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      // Esc chiude prima la finestrella aperta; se non c'è niente da chiudere arriva alla radice ed esce.
      if (!dlg.hidden && inStep()) { closeWin(); e.stopPropagation(); }
      return;
    }
    if (e.key === 'Tab') trapTab(e);
  });

  tick();
  tutorial(0);
  render();
  app.focus();
  dlg.querySelector('button.main')?.focus({ preventScroll: true });
}
