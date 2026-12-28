// Finestra dell'attività rh_packets (PacketScope). Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// Specifica: docs/redhat_analisi_pacchetti.md. Interfaccia e percorso ripresi dal mockup docs/mockup/rh_packets.html.
import texts from './texts.js';
import { capture, HOSTS, SUSPECT, KEYS_STREAM } from './capture.js';
import { parseFilter, shown, dissect, frameBytes, hexdump, textBytes, decrypted, followText, keylog, KEYFILE,
         STEPS, isCorrect, nudge, markWhy } from './logic.js';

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

// ---------- la tua attività ----------
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
const fmt = v => /^[\d.]+$/.test(String(v)) ? v : `"${v}"`;
const COLS = ['no', 't', 'src', 'dst', 'proto', 'len', 'info'];
const BOOK = ['r', 'fs', 'lena', 'marco', 'posta', 'meteo', 'evil'].map(h => HOSTS[h]);
// Elemento contornato al terzo suggerimento di ogni passo.
const SPOT = ['[data-f="dns"]', '.fwrap', 'th[data-col="len"]', '[data-menu="edit"]', `tr[data-no="${SUSPECT}"]`];
// Colore delle righe per protocollo (come le regole di colorazione di Wireshark, in tinte scure).
const rowClass = k => k.arp ? 'arp' : k.flags && /SYN|FIN/.test(k.flags) ? 'syn' : k.http ? 'http'
  : k.smb ? 'smb' : k.l4 === 'udp' ? 'udp' : 'tcp';

const layout = t => `
<div class="app" tabindex="-1">
  <div class="ws">
    <div class="titlebar">
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="13" height="16" rx="2" fill="#b91c1c"/><path d="M5 8h7M5 11h7M5 14h4" stroke="#fff" stroke-width="1.6"/><circle cx="16" cy="13" r="5" fill="none" stroke="#8bf5a6" stroke-width="2.2"/><path d="M19.5 16.5 23 20" stroke="#8bf5a6" stroke-width="2.6" stroke-linecap="round"/></svg>
      <span class="name">${esc(t.window)}</span>
      <button type="button" class="gmini" data-a="guide-open">${esc(t.guide)}</button>
      <button type="button" class="exit" data-a="exit">${esc(t.exit)}</button>
    </div>
    <nav class="menubar">
      <div><button type="button" aria-expanded="false" data-menu="edit">${esc(t.menu.edit)}</button>
        <div class="menu" data-for="edit" hidden>
          <button type="button" data-a="mark">${esc(t.items.mark)} <span class="kbd">Ctrl+M</span></button>
          <hr><button type="button" data-a="prefs">${esc(t.items.prefs)}</button>
        </div></div>
      <div><button type="button" aria-expanded="false" data-menu="an">${esc(t.menu.analyze)}</button>
        <div class="menu" data-for="an" hidden>
          <button type="button" data-a="apply">${esc(t.items.apply)}</button>
          <button type="button" data-a="prepare">${esc(t.items.prepare)}</button>
          <hr><button type="button" data-a="follow-tcp">${esc(t.items.followTcp)}</button>
          <button type="button" data-a="follow-tls">${esc(t.items.followTls)}</button>
        </div></div>
    </nav>
    <div class="fbar">
      <span class="bm" aria-hidden="true">🔖</span>
      <div class="fwrap">
        <input class="filter" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${esc(t.filter.label)}" placeholder="${esc(t.filter.placeholder)}">
        <span class="ficon" aria-hidden="true"></span>
      </div>
      <button type="button" class="ib" data-a="fapply" aria-label="${esc(t.filter.apply)}">→</button>
      <button type="button" class="ib" data-a="fclear" aria-label="${esc(t.filter.clear)}">✕</button>
      <div class="fbtns" role="group" aria-label="${esc(t.filter.buttons)}">
        <button type="button" data-f="dns">DNS</button><button type="button" data-f="http">HTTP</button><button type="button" data-f="tls">TLS</button>
      </div>
    </div>
    <div class="ptabs" role="tablist">
      <button type="button" role="tab" data-pane="pl">${esc(t.tabs.list)}</button>
      <button type="button" role="tab" data-pane="pd">${esc(t.tabs.details)}</button>
      <button type="button" role="tab" data-pane="pb">${esc(t.tabs.bytes)}</button>
    </div>
    <div class="panes">
      <section class="pl" aria-label="${esc(t.tabs.list)}">
        <table>
          <colgroup><col class="c-no"><col class="c-t"><col class="c-ip"><col class="c-ip"><col class="c-p"><col class="c-len"><col></colgroup>
          <thead><tr>${COLS.map((c, i) => `<th data-col="${c}" tabindex="0" class="${c === 't' ? 'c-t' : ''}">${esc(t.cols[i])}</th>`).join('')}</tr></thead>
          <tbody class="rows" tabindex="0"></tbody>
        </table>
      </section>
      <section class="pd tree" aria-label="${esc(t.tabs.details)}" tabindex="0"></section>
      <section class="pb" aria-label="${esc(t.tabs.bytes)}">
        <div class="bytes"><pre class="hex"></pre><div class="btabs"></div></div>
      </section>
    </div>
    <div class="status" aria-live="polite"></div>
  </div>
  <aside class="guide" aria-live="polite"></aside>
  <div class="scrim dlg" hidden></div>
  <div class="scrim dlg2" hidden></div>
  <div class="menu ctx" hidden></div>
</div>`;

// finish(true) = completata, finish(false) = uscita.
function start({ root, t, done, nick, finish, signal }) {
  const PK = capture(t.payload);
  root.innerHTML = layout(t);
  const q = s => root.querySelector(s), qa = s => [...root.querySelectorAll(s)];
  const app = q('.app'), filterIn = q('.filter'), dlg = q('.dlg'), dlg2 = q('.dlg2'), ctxMenu = q('.ctx'), guide = q('.guide');

  const S = { err: null, sel: null, nodeId: null, field: null, filter: '', fn: null, sort: null, marked: new Set(), keys: false,
              keyfile: '', followed: null, step: 0, phase: 'tut', hint: 0, fb: null, answers: {}, open: new Set(), btab: 'frame', pane: 'pl' };
  const view = () => shown(PK, S);
  const pkt = no => PK[no - 1];
  const ferr = e => fill(t.filterErr[e.key], { x: e.arg });
  // Se il focus finisce fuori dalla finestra (elemento ridisegnato), torna dentro: i tasti non devono arrivare al motore.
  const keepFocus = () => { if (!root.contains(document.activeElement) || document.activeElement === root) app.focus(); };

  function startStep(i) { Object.assign(S, { step: i, phase: STEPS[i].qFirst ? 'ask' : 'act', hint: 0, fb: null }); }
  function check() {
    const st = STEPS[S.step];
    // su schermo piccolo la guida si apre da sola quando c'è da rispondere o da leggere
    if (S.phase === 'act' && st.done(S, PK)) { S.phase = t.steps[S.step].q && !st.qFirst ? 'ask' : 'after'; S.fb = null; guide.classList.add('open'); }
  }

  // ---------- disegno ----------
  function render() {
    check();
    const v = view();
    q('.rows').innerHTML = v.map(k => {
      const m = S.marked.has(k.no);
      return `<tr data-no="${k.no}" class="${rowClass(k)}${k.no === S.sel ? ' sel' : ''}${m ? ' marked' : ''}">
        <td class="r">${m ? '🔖 ' : ''}${k.no}</td><td class="c-t">${k.t.toFixed(6)}</td><td>${esc(k.src)}</td><td>${esc(k.dst)}</td>
        <td>${k.proto}</td><td class="r">${k.len}</td><td>${esc(k.info)}</td></tr>`;
    }).join('');
    qa('th[data-col]').forEach((th, i) => {
      const on = S.sort?.col === th.dataset.col;
      th.textContent = t.cols[i] + (on ? (S.sort.dir > 0 ? ' ▲' : ' ▼') : '');
      th.setAttribute('aria-sort', on ? (S.sort.dir > 0 ? 'ascending' : 'descending') : 'none');
    });
    renderDetails(); renderBytes();
    q('.status').innerHTML = `${S.err ? `<span class="err">✕ ${esc(S.err)}</span>` : ''}<span class="sp"></span>
      <span>${fill(t.status.total, { n: PK.length })}</span><span>${fill(t.status.shown, { n: v.length, p: (v.length / PK.length * 100).toFixed(1) })}</span>
      <span>${fill(t.status.marked, { n: S.marked.size })}</span>`;
    qa('.ptabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.pane === S.pane)));
    qa('.panes > section').forEach(s => s.classList.toggle('on', s.classList.contains(S.pane)));
    renderGuide();
    keepFocus();
  }
  function treeHTML(nodes, path = '') {
    return '<ul>' + nodes.map((n, i) => {
      const id = path + i, has = !!n.children, open = has && S.open.has(n.key);
      return `<li><div class="node${S.nodeId === id ? ' sel' : ''}${n.dec ? ' dec' : ''}" data-id="${id}"${has ? ` data-key="${n.key}" aria-expanded="${open}"` : ''}`
        + `${n.field ? ` data-field="${n.field}" data-value="${esc(n.value)}"` : ''}${n.explain ? ` data-explain="${n.explain}"` : ''}>`
        + `<span class="tw" aria-hidden="true">${has ? (open ? '▾' : '▸') : ''}</span>${esc(n.label)}</div>${open ? treeHTML(n.children, id + '.') : ''}</li>`;
    }).join('') + '</ul>';
  }
  function renderDetails() {
    const k = pkt(S.sel);
    q('.tree').innerHTML = k ? treeHTML(dissect(k, S.keys)) : `<p class="empty">${esc(t.empty)}</p>`;
  }
  function renderBytes() {
    const k = pkt(S.sel), dec = k && decrypted(k, S.keys);
    if (!dec) S.btab = 'frame';
    q('.btabs').innerHTML = !k ? '' : `<button type="button" data-btab="frame" aria-selected="${S.btab === 'frame'}">${fill(t.bytesFrame, { n: k.len })}</button>`
      + (dec ? `<button type="button" data-btab="dec" aria-selected="${S.btab === 'dec'}">${fill(t.bytesDec, { n: textBytes(dec).length })}</button>` : '');
    q('.hex').textContent = !k ? '' : hexdump(S.btab === 'dec' ? textBytes(dec) : frameBytes(k));
  }
  function renderGuide() {
    const st = STEPS[S.step], tx = t.steps[S.step], hadFocus = guide.contains(document.activeElement);
    const inStep = S.phase !== 'tut' && S.phase !== 'report';
    let h = `<div class="who"><div class="face" aria-hidden="true">P</div><div><b>${esc(t.ada.name)}</b><small>${esc(t.ada.role)}</small></div>
      <button type="button" class="gclose" data-a="guide-close" aria-label="${esc(t.guideClose)}">✕</button></div>`;
    h += '<ol class="steps">' + t.steps.map((s, i) => {
      const ok = S.phase === 'report' || i < S.step || (i === S.step && S.phase === 'after'), now = i === S.step && inStep;
      return `<li class="${ok ? 'done' : now ? 'now' : ''}">${ok ? '✓' : now ? '▶' : i + 1 + '.'} ${esc(s.title)}</li>`;
    }).join('') + '</ol>';
    if (S.phase === 'tut') h += `<div class="task"><p>${esc(t.guideTut)}</p></div>`;
    else if (S.phase === 'report') h += `<div class="task"><p>${esc(t.guideReport)}</p></div>`;
    else {
      h += `<div class="task"><h3>${esc(fill(t.stepOf, { i: S.step + 1, n: STEPS.length, title: tx.title }))}</h3>`;
      if (S.phase === 'act') h += `<p>${st.qFirst ? tx.task2 : tx.task}</p>`;
      if (S.phase === 'ask') {
        if (st.qFirst) h += `<p>${tx.task}</p>`;
        h += `<p><b>${esc(tx.q.text)}</b></p>` + tx.q.opts.map((o, i) => `<button type="button" class="opt" data-ans="${i}">${esc(o.text)}</button>`).join('');
      }
      if (S.fb) h += `<p class="fb no" role="alert">✕ ${esc(S.fb)}</p>`;
      const n = S.phase === 'act' && S.step === 1 && nudge(filterIn.value, S.filter);
      if (n) h += `<p class="fb no" role="alert">➜ ${n.why === 'apply' ? t.nudge.apply : fill(t.nudge.almost, { f: esc(n.text), why: t.nudge[n.why] })}</p>`
        + (n.fix ? `<button type="button" class="gbtn" data-a="fix" data-fix="${n.fix}">${esc(t.fixTo)} <code>${n.fix}</code></button>` : '');
      if (S.phase === 'after') h += `<p class="fb yes">✓ ${tx.after}</p><button type="button" class="gbtn main" data-a="next">${esc(S.step < STEPS.length - 1 ? t.next : t.toReport)}</button>`;
      if (S.phase === 'act') {
        h += `<button type="button" class="gbtn" data-a="hint" ${S.hint >= 3 ? 'disabled' : ''}>${esc(fill(t.hint, { i: S.hint }))}</button>`;
        h += '<div class="hints">' + tx.hints.slice(0, S.hint).map(x => `<p>${esc(x)}</p>`).join('') + '</div>';
      }
      h += '</div>';
    }
    h += `<details class="book"><summary>${esc(t.book.title)}</summary><table>${BOOK.map((a, i) => `<tr><td>${a}</td><td>${esc(t.book.names[i])}</td></tr>`).join('')}</table></details>`;
    const bookOpen = guide.querySelector('details.book')?.open;
    guide.innerHTML = h;
    if (bookOpen) guide.querySelector('details.book').open = true;
    if (hadFocus) ['.gbtn.main', '.opt', '[data-a="hint"]:not(:disabled)', '.gbtn', '.gclose'].map(x => guide.querySelector(x)).find(Boolean)?.focus();
    qa('.spot').forEach(e => e.classList.remove('spot'));
    if (S.phase === 'act' && S.hint >= 3) qa(SPOT[S.step]).forEach(e => e.classList.add('spot'));
    if (S.phase === 'act' && S.step === 1 && nudge(filterIn.value, S.filter)) q('.fwrap').classList.add('spot');
    q('.gmini').textContent = inStep ? fill(t.guideStep, { i: S.step + 1, n: STEPS.length }) : t.guide;
  }

  // ---------- azioni ----------
  function validate() {
    const r = parseFilter(filterIn.value);
    const ok = filterIn.value.trim() ? !r.error : null;
    S.err = r.error ? ferr(r.error) : null;
    q('.fwrap').className = 'fwrap' + (ok === true ? ' ok' : ok === false ? ' bad' : '');
    q('.ficon').textContent = ok === true ? '✓' : ok === false ? '✕' : '';
  }
  function applyFilter(text) {
    filterIn.value = text;
    const r = parseFilter(text);
    if (!r.error) { S.fn = r.fn; S.filter = text; }
    validate();
    render();
  }
  function select(no) { if (S.sel !== no) { S.sel = no; S.nodeId = null; S.field = null; } }
  function selectNode(node) {
    S.nodeId = node.dataset.id;
    S.field = node.dataset.field ? { f: node.dataset.field, v: node.dataset.value } : null;
  }
  function toggleMark() {
    if (!S.sel) return;
    if (S.marked.has(S.sel)) S.marked.delete(S.sel);
    else {
      S.marked.add(S.sel);
      if (S.phase === 'act' && S.step === 2 && S.sel !== SUSPECT) { S.fb = `${t.markWhy[markWhy(pkt(S.sel))]} ${t.keepMarked}`; guide.classList.add('open'); }
    }
    render();
  }
  function act(a, el) {
    closeMenus();
    const k = pkt(S.sel);
    switch (a) {
      case 'mark': return toggleMark();
      case 'apply': if (S.field) applyFilter(`${S.field.f} == ${fmt(S.field.v)}`); return;
      case 'prepare': if (S.field) { filterIn.value = `${S.field.f} == ${fmt(S.field.v)}`; validate(); render(); filterIn.focus(); } return;
      case 'explain': return explain(el.dataset.key);
      case 'follow-tls': case 'follow-tcp': if (k?.l4 === 'tcp') follow(a === 'follow-tls' ? 'tls' : 'tcp', k.stream); return;
      case 'prefs': return prefs();
      case 'fapply': return applyFilter(filterIn.value);
      case 'fclear': return applyFilter('');
      case 'fix': return applyFilter(el.dataset.fix);
      case 'hint': S.hint = Math.min(3, S.hint + 1); return render();
      case 'next': if (S.step < STEPS.length - 1) startStep(S.step + 1); else report(); return render();
      case 'exit': return confirmExit();
      case 'guide-open': guide.classList.add('open'); guide.querySelector('.gclose').focus(); return;
      case 'guide-close': guide.classList.remove('open'); q('.gmini').focus(); return;
    }
  }

  // ---------- menu e menu contestuale (clic destro, tocco lungo, tasto Menu o Maiusc+F10) ----------
  const menuOpen = () => !ctxMenu.hidden || qa('.menubar .menu').some(m => !m.hidden);
  function closeMenus() {
    qa('.menubar .menu').forEach(m => m.hidden = true);
    qa('[data-menu]').forEach(b => b.setAttribute('aria-expanded', 'false'));
    ctxMenu.hidden = true;
  }
  function openCtx(target, x, y) {
    closeMenus();
    const items = [];
    if (target.matches('tr[data-no]')) {
      select(+target.dataset.no); render();
      const k = pkt(S.sel);
      items.push(['mark', S.marked.has(S.sel) ? t.items.unmarkOne : t.items.markOne, 'Ctrl+M']);
      if (k.l4 === 'tcp') items.push('-', ['follow-tcp', t.items.followTcp], ['follow-tls', t.items.followTls, '', !k.tls]);
    } else {
      selectNode(target); render();
      const ex = target.dataset.field || target.dataset.explain;
      items.push(['apply', t.items.apply, '', !S.field], ['prepare', t.items.prepare, '', !S.field], '-',
                 ['explain', t.items.explain, '', !t.explain.fields[ex], ex]);
    }
    ctxMenu.innerHTML = items.map(it => it === '-' ? '<hr>'
      : `<button type="button" data-a="${it[0]}" ${it[3] ? 'disabled' : ''} ${it[4] ? `data-key="${it[4]}"` : ''}>${esc(it[1])} <span class="kbd">${it[2] || ''}</span></button>`).join('');
    ctxMenu.hidden = false;
    const r = ctxMenu.getBoundingClientRect();
    ctxMenu.style.left = Math.max(4, Math.min(x, innerWidth - r.width - 4)) + 'px';
    ctxMenu.style.top = Math.max(4, Math.min(y, innerHeight - r.height - 4)) + 'px';
    ctxMenu.querySelector('button:not(:disabled)')?.focus();
  }

  // ---------- finestre ----------
  let back = null;     // elemento da rimettere a fuoco alla chiusura della finestra
  function win(html, layer = dlg) {
    if (layer === dlg) back = document.activeElement;
    layer.innerHTML = html; layer.hidden = false;
    (layer.querySelector('button.def') ?? layer.querySelector('button.main') ?? layer.querySelector('button'))?.focus({ preventScroll: true });
    return layer;
  }
  function closeWin(layer = dlg) {
    layer.hidden = true; layer.innerHTML = '';
    if (layer === dlg2) q('.dlg [data-wa="browse"]')?.focus();
    else if (back?.isConnected) back.focus();
    keepFocus();
  }
  function explain(key) {
    win(`<div class="card" role="dialog" aria-modal="true"><h2>${esc(t.explain.title)}</h2><p><code>${esc(key)}</code></p><p>${esc(t.explain.fields[key])}</p>
      <div class="nav"><button type="button" class="main" data-close>${esc(t.explain.ok)}</button></div></div>`);
  }
  function follow(kind, stream) {
    const parts = followText(PK, kind, stream, S.keys);
    if (kind === 'tls' && parts.length) S.followed = `tls:${stream}`;
    const bytes = parts.reduce((n, p) => n + textBytes(p.text).length, 0), filt = `tcp.stream eq ${stream}`;
    const body = parts.map(p => `<span class="${p.cli ? 'cli' : 'srv'}"><span class="lab">${esc(p.cli ? t.follow.cli : t.follow.srv)} · ${esc(fill(t.follow.pkt, { n: p.no }))}</span>${esc(p.text)}</span>`).join('');
    win(`<div class="win wide" role="dialog" aria-modal="true"><header>${esc(fill(t.follow.title, { k: kind.toUpperCase(), f: filt }))}</header>
      <div class="body"><p class="legend"><span class="cli">${esc(t.follow.cli)}</span> <span class="srv">${esc(t.follow.srv)}</span></p>
        <div class="follow">${body || (kind === 'tls' ? esc(t.follow.none) : '')}</div></div>
      <footer><span class="msg">${body ? esc(fill(t.follow.total, { n: bytes })) : ''}</span>
        <button type="button" data-wa="filt" data-filter="${filt}">${esc(t.follow.filter)}</button><button type="button" class="def" data-close>${esc(t.follow.close)}</button></footer></div>`);
    render();
  }
  function prefs() {
    win(`<div class="win" role="dialog" aria-modal="true"><header>${esc(t.prefs.title)}</header>
      <div class="body prefs">
        <div class="ptree" aria-hidden="true"><div class="off">▸ ${esc(t.prefs.appearance)}</div><div>▾ ${esc(t.prefs.protocols)}</div><div class="on">TLS</div></div>
        <div><b>${esc(t.prefs.tls)}</b>
          <label for="mg-rh_packets-kf">${esc(t.prefs.label)}</label>
          <div class="row"><input id="mg-rh_packets-kf" class="kf" readonly value="${esc(S.keyfile)}"><button type="button" data-wa="browse">${esc(t.prefs.browse)}</button></div>
          <p class="note">${esc(t.prefs.note)}</p>
        </div></div>
      <footer><button type="button" data-close>${esc(t.prefs.cancel)}</button><button type="button" class="def" data-wa="prefs-ok">${esc(t.prefs.ok)}</button></footer></div>`);
    q('.dlg [data-wa="browse"]').focus();
  }
  function browse() {
    const F = t.files, icon = n => /\.(log|txt)$/.test(n) ? '📄' : '🗂';
    let pick = null;
    const d = win(`<div class="win narrow" role="dialog" aria-modal="true"><header>${esc(F.title)}</header>
      <div class="body"><p class="folder">${esc(F.folder)}</p>
        <table class="files">${F.list.map((f, i) => `<tr data-file="${i}" tabindex="0"><td>${icon(f.name)} ${esc(f.name)}</td><td class="r">${esc(f.size)}</td></tr>`).join('')}</table>
        <div class="preview">${esc(F.pick)}</div></div>
      <footer><span class="msg err-line" role="alert"></span><button type="button" data-close2>${esc(F.cancel)}</button><button type="button" class="def" data-wa="file-ok">${esc(F.open)}</button></footer></div>`, dlg2);
    d.onclick = e => {
      const tr = e.target.closest('tr[data-file]');
      if (tr) {
        const i = +tr.dataset.file;
        pick = i;
        d.querySelectorAll('tr').forEach(x => x.classList.toggle('sel', x === tr));
        d.querySelector('.preview').textContent = i === KEYFILE ? keylog(F.keylog) : F.list[i].prev ?? F.binary;
        d.querySelector('.err-line').textContent = '';
      }
      if (e.target.closest('[data-close2]')) closeWin(dlg2);
      if (e.target.closest('[data-wa="file-ok"]') && pick !== null) {
        if (pick !== KEYFILE) { d.querySelector('.err-line').textContent = '✕ ' + F.list[pick].why; return; }
        S.keyfile = F.path + F.list[pick].name;
        q('.dlg .kf').value = S.keyfile;
        closeWin(dlg2);
      }
    };
  }
  function report() {
    S.phase = 'report';
    const a = S.answers, R = t.report;
    win(`<div class="card report" role="dialog" aria-modal="true"><h2>${esc(R.title)}</h2>
      <dl><dt>${esc(R.pc)}</dt><dd>${esc(a[1])}</dd>
        <dt>${esc(R.server)}</dt><dd>${esc(fill(R.serverVal, { d: a[0] }))}</dd>
        <dt>${esc(R.pkt)}</dt><dd>${esc(R.pktVal)}</dd>
        <dt>${esc(R.data)}</dt><dd>${esc(fill(R.dataVal, { a: a[4] }))}</dd></dl>
      <p><b>${esc(R.todo)}</b></p><ul>${R.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <div class="nav"><button type="button" class="main" data-wa="done">${esc(R.close)}</button></div></div>`);
  }
  function confirmExit() {
    const E = t.exitAsk;
    win(`<div class="card" role="dialog" aria-modal="true"><h2>${esc(E.title)}</h2><p>${esc(E.body)}</p>
      <div class="nav"><button type="button" data-close>${esc(E.stay)}</button><button type="button" class="main" data-wa="bye">${esc(E.exit)}</button></div></div>`);
  }
  function tutorial(i) {
    const T = t.tut, page = T.pages[i];
    win(`<div class="card" role="dialog" aria-modal="true"><p class="dots">${esc(fill(T.of, { i: i + 1 }))}</p><h2>${esc(page.title)}</h2>${fill(page.body, { nick: esc(nick) })}
      <div class="nav">${done ? `<button type="button" data-wa="tut-skip">${esc(T.skip)}</button>` : ''}
        ${i ? `<button type="button" data-wa="tut" data-i="${i - 1}">${esc(T.back)}</button>` : ''}
        <button type="button" class="main" data-wa="tut" data-i="${i + 1}">${esc(i < 2 ? T.next : T.start)}</button></div></div>`);
  }
  const beginSteps = () => { closeWin(); startStep(0); render(); };

  // ---------- eventi ----------
  let lp = null, lpFired = false;
  signal.addEventListener('abort', () => clearTimeout(lp));
  app.addEventListener('click', e => {
    const el = e.target;
    if (lpFired) { lpFired = false; e.preventDefault(); return; }
    const menuBtn = el.closest('[data-menu]');
    if (menuBtn) {
      const m = q(`.menu[data-for="${menuBtn.dataset.menu}"]`), was = !m.hidden;
      closeMenus(); m.hidden = was; menuBtn.setAttribute('aria-expanded', String(!was));
      if (!was) m.querySelector('button')?.focus();
      return;
    }
    const a = el.closest('[data-a]');
    if (a && !a.disabled) return act(a.dataset.a, a);
    if (!el.closest('.menu')) closeMenus();
    const ans = el.closest('[data-ans]');
    if (ans) {
      const st = STEPS[S.step], i = +ans.dataset.ans, opt = t.steps[S.step].q.opts[i];
      if (isCorrect(S.step, i)) { S.answers[S.step] = opt.text; S.fb = null; S.phase = st.qFirst ? 'act' : 'after'; }
      else S.fb = opt.why;
      return render();
    }
    const f = el.closest('.fbtns [data-f]');
    if (f) return applyFilter(f.dataset.f);
    const th = el.closest('th[data-col]');
    if (th) {
      const c = th.dataset.col;
      S.sort = S.sort?.col !== c ? { col: c, dir: 1 } : S.sort.dir > 0 ? { col: c, dir: -1 } : null;
      render();
      return th.isConnected && th.focus();
    }
    const tr = el.closest('.rows tr[data-no]');
    if (tr) { select(+tr.dataset.no); render(); return q('.rows').focus(); }
    const node = el.closest('.node');
    if (node) {
      selectNode(node);
      if (node.dataset.key) S.open.has(node.dataset.key) ? S.open.delete(node.dataset.key) : S.open.add(node.dataset.key);
      render();
      return q('.tree').focus();
    }
    const bt = el.closest('[data-btab]');
    if (bt) { S.btab = bt.dataset.btab; return render(); }
    const pt = el.closest('[data-pane]');
    if (pt) { S.pane = pt.dataset.pane; return render(); }
    // pulsanti delle finestre
    if (el.closest('.dlg [data-close]')) return closeWin();
    const w = el.closest('[data-wa]'), wa = w?.dataset.wa;
    if (wa === 'browse') return browse();
    if (wa === 'prefs-ok') { if (S.keyfile) S.keys = true; closeWin(); return render(); }
    if (wa === 'filt') { closeWin(); return applyFilter(w.dataset.filter); }
    if (wa === 'tut') { const i = +w.dataset.i; return i < 3 ? tutorial(i) : beginSteps(); }
    if (wa === 'tut-skip') return beginSteps();
    if (wa === 'done') return finish(true);
    if (wa === 'bye') return finish(false);
  });

  app.addEventListener('pointerdown', e => {
    const el = e.target.closest('tr[data-no], .node');
    lpFired = false;
    if (!el || e.pointerType === 'mouse') return;
    lp = setTimeout(() => { lpFired = true; openCtx(el, e.clientX, e.clientY); }, 500);
  });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) app.addEventListener(ev, () => clearTimeout(lp));
  app.addEventListener('contextmenu', e => {
    let el = e.target.closest('tr[data-no], .node');
    // da tastiera (tasto Menu, Maiusc+F10) il bersaglio è il riquadro: si usa la riga o il campo selezionato
    if (!el && e.target.matches('.rows')) el = q('.rows tr.sel');
    if (!el && e.target.matches('.tree')) el = q('.tree .node.sel');
    if (!el) return;
    e.preventDefault();
    if (lpFired) return;
    const r = el.getBoundingClientRect();
    openCtx(el, e.clientX || r.left + 24, e.clientY || r.bottom);
  });

  // Tab resta dentro la finestra (e dentro la finestrella aperta): fuori ci sono il gioco e il motore.
  function trapTab(e) {
    const scope = !dlg2.hidden ? dlg2 : !dlg.hidden ? dlg : app;
    const list = [...scope.querySelectorAll('button:not(:disabled), input, [tabindex="0"], summary')]
      .filter(x => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden');
    const cur = document.activeElement, first = list[0], last = list.at(-1);
    if (!first) { e.preventDefault(); return scope.focus(); }
    if (!scope.contains(cur) || (e.shiftKey ? cur === first : cur === last)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
  }
  filterIn.addEventListener('input', () => { validate(); render(); });
  filterIn.addEventListener('keydown', e => { if (e.key === 'Enter') applyFilter(filterIn.value); });
  app.addEventListener('keydown', e => {
    const mod = e.ctrlKey || e.metaKey;
    if (e.key === 'Escape') {
      // Esc chiude prima menu e finestre; se non c'è niente da chiudere arriva alla radice ed esce.
      if (menuOpen()) { closeMenus(); keepFocus(); e.stopPropagation(); }
      else if (!dlg2.hidden) { closeWin(dlg2); e.stopPropagation(); }
      else if (!dlg.hidden && S.phase !== 'tut' && S.phase !== 'report') { closeWin(); e.stopPropagation(); }
      return;
    }
    if (e.key === 'Tab') return trapTab(e);
    if ((e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) && e.target.matches('.rows, .tree')) {
      e.preventDefault();
      const el = q(e.target.matches('.rows') ? '.rows tr.sel' : '.tree .node.sel');
      if (el) { const r = el.getBoundingClientRect(); openCtx(el, r.left + 24, r.bottom); }
      return;
    }
    if (mod && e.key.toLowerCase() === 'm') { e.preventDefault(); return toggleMark(); }
    if (mod && e.key === '/') { e.preventDefault(); return filterIn.focus(); }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('th[data-col], tr[data-file]')) { e.preventDefault(); return e.target.click(); }
    if (e.target.matches('.rows') && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      const v = view(), i = v.findIndex(k => k.no === S.sel);
      const n = v[Math.max(0, Math.min(v.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))];
      if (n) { select(n.no); render(); q(`tr[data-no="${n.no}"]`)?.scrollIntoView({ block: 'nearest' }); }
      return;
    }
    if (e.target.matches('.tree') && ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      const nodes = qa('.tree .node'), i = nodes.findIndex(n => n.dataset.id === S.nodeId), cur = nodes[i];
      const key = cur?.dataset.key;
      if (e.key === 'ArrowRight' && key && !S.open.has(key)) S.open.add(key);
      else if (e.key === 'ArrowLeft' && key && S.open.has(key)) S.open.delete(key);
      else {
        const n = nodes[Math.max(0, Math.min(nodes.length - 1, i + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : i < 0 ? 1 : -1)))];
        if (n) selectNode(n);
      }
      render();
      q('.tree .node.sel')?.scrollIntoView({ block: 'nearest' });
    }
  });

  tutorial(0);
  render();
  app.focus();
  dlg.querySelector('button.main')?.focus({ preventScroll: true });
}
