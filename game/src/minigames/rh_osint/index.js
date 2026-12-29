// Finestra dell'attività rh_osint (indagine OSINT). Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// Specifica: docs/redhat_osint.md. Il telefono è una copia ingrandita di quello del gioco (ui/phone.js): qui dentro non si tocca il motore.
import texts from './texts.js';
import { CAM, ACCOUNTS, FOLLOWING, POSTS, STORIES, FEED, REELS, ACTIVITY, TRAITS, BY_USER, BY_EMAIL, EMAIL, DANE, NAMES, CHOICES, handleOf } from './data.js';
import { TASKS, STEP_OF, STEPS, unlocked, judge, command, find, egg } from './logic.js';
import { photo, avatar, frame, cctv, icon, SNAP, PERE, BOT, LENS } from './art.js';

const ID = new URL('.', import.meta.url).pathname.split('/').at(-2);   // nome della cartella

// ---------- dal modello; in più: media = { cctv, frame, post_gruppo, … }, percorsi delle foto vere (facoltativo) ----------
export async function play({ lang, done, nick, media = {} }) {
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
      try { start({ root, t: texts[lang], done, nick, media, finish, signal: end.signal }); } catch (e) { reject(e); }
    });
  } finally {
    end.abort();
    root.remove();
    css.remove();
  }
}

// ---------- aiuti (copiati da wh_2fa: la guida vieta di condividerli) ----------
const kids = list => list.flat(Infinity).filter(k => k != null && k !== false);
function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k === 'html') e.innerHTML = v;                 // solo disegni di art.js (fidati)
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids(children));
  return e;
}
const fill = (s, v = {}) => s.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
const btn = (text, onclick, cls, attrs = {}) => el('button', { type: 'button', class: cls, onclick, ...attrs }, text);

// Icona del Fascicolo in pixel, come quelle del telefono del gioco.
const FILE = ['..#####..', '.##...##.', '#########', '#.......#', '#.###...#', '#.......#', '#.#####.#', '#.......#', '#########'];
const FILE_ICON = `<svg viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true">${FILE.flatMap((r, y) => [...r].map((c, x) => (c === '#' ? `<rect x="${x}" y="${y}" width="1" height="1" fill="currentColor"/>` : ''))).join('')}</svg>`;

// Nomi dei file veri (piano §7) per i disegni che hanno un nome diverso; gli altri: avatar_<id>, post_<id>.
const FILES = { group: 'post_gruppo', bday: 'dax_compleanno', blond: 'avatar_sosia1', star: 'avatar_sosia2' };

// Elementi da evidenziare al terzo suggerimento (attributo data-k), dal più vicino alla risposta al più lontano:
// si evidenzia il primo che c'è nella schermata; se non ce n'è nessuno, Home.
const SPOT = {
  traits: ['trait-ok', 'ident', 'app-case'],
  post: ['mark-group', 'post-group', 'tab-tagged', 'acc-bar', 'tab-feed', 'app-snap'],
  account: ['him-dax', 'acc-dax', 'following', 'acc-giada', 'post-group', 'tab-tagged', 'acc-bar', 'tab-feed', 'app-snap'],
  email: ['mail-ok', 'send', 'chat', 'app-pere'],
  handle: ['handle-ok', 'send', 'chat', 'app-pere'],
  proof: ['mark-bday', 'post-bday', 'acc-dax', 'tab-search', 'app-snap'],
  name: ['name-ok', 'report', 'app-case'],
  choice: ['choice-ok', 'report', 'app-case'],
};
const DOUBLE_MS = 300;       // dopo un cambio di schermata i clic ripetuti non premono il pulsante nuovo nello stesso punto
const TYPING_MS = 900;       // attesa della risposta del bot

// finish(true) = completata, finish(false) = uscita.
function start({ root, t, done, nick, media, finish, signal }) {
  const S = { i: 0, phase: 'act', hint: 0, fb: null, traits: new Set(), stack: [{ view: 'home' }], chat: [{ text: t.bot.hello }], draft: '', name: '', typing: false, saved: new Set(), seen: new Set() };
  const task = () => TASKS[S.i], T = () => t.tasks[task()];
  const past = id => S.i > TASKS.indexOf(id) || (task() === id && S.phase === 'after');      // compito già risolto
  const when = (iso, o) => new Date(iso).toLocaleString(t.locale, o);
  const dateTime = iso => when(iso, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  let typing = 0;
  signal.addEventListener('abort', () => clearTimeout(typing));

  // ---------- immagini: la foto vera se c'è, altrimenti (o se non si carica) il disegno ----------
  function pic(key, drawing, alt) {
    const box = el('span', { class: 'pic' });
    if (!media[key]) box.innerHTML = drawing;
    else box.append(el('img', { src: media[key], alt, onerror: () => { box.innerHTML = drawing; } }));
    return box;
  }
  const postPic = (id, alt = t.posts[id].alt) => pic(FILES[id] ?? `post_${id}`, photo(id, alt), alt);
  const face = (id, alt = t.accounts[id].alt) => pic(FILES[id] ?? `avatar_${id}`, avatar(id, alt), alt);
  const still = () => pic('frame', frame(t.frameAlt), t.frameAlt);
  // Video della telecamera, con scritte in sovrimpressione e Rivedi.
  function camera() {
    const alt = t.tut.pages[0].body.join(' '), box = el('div', { class: 'cambox' }), clock = el('span', { class: 'mono' });
    let t0 = 0;
    const tick = setInterval(() => {
      if (!box.isConnected && t0) { clearInterval(tick); return; }
      const s = CAM.from + Math.min(10, Math.floor((performance.now() - t0) / 1000));
      clock.textContent = `${CAM.date} ${[s / 3600, s / 60 % 60, s % 60].map(x => String(Math.floor(x)).padStart(2, '0')).join(':')}`;
    }, 250);
    signal.addEventListener('abort', () => clearInterval(tick));
    const run = () => {
      t0 = performance.now();
      const draw = () => { box.querySelector('.reel').innerHTML = cctv(alt); };
      const reel = el('div', { class: 'reel' });
      box.replaceChildren(reel, el('div', { class: 'osd', 'aria-hidden': 'true' }, el('span', { class: 'mono' }, CAM.label), clock));
      if (media.cctv) reel.append(el('video', { src: media.cctv, muted: true, playsinline: true, autoplay: true, 'aria-label': alt, onerror: draw }));
      else draw();
      const v = reel.querySelector('video');
      if (v) { v.muted = true; v.play().catch(() => {}); }      // l'attributo muted non basta per l'avvio automatico
    };
    run();
    return el('div', { class: 'camera' }, box, btn(`↻ ${t.replay}`, run, 'replay'));
  }

  // ---------- cornice ----------
  const desk = el('div', { class: 'desk' });
  const guideBtn = btn(t.guide, () => openGuide(true), 'gmini', { hidden: true });
  const app = el('div', { class: 'app' },
    el('div', { class: 'titlebar', html: LENS }, el('h2', {}, t.title), guideBtn, btn(t.exit, askExit, 'exit')), desk);
  root.append(app);
  // il focus non esce dalla finestra: i tasti non devono arrivare al motore
  const focusables = () => [...(app.querySelector('.scrim') ?? root).querySelectorAll('button:not(:disabled), input')].filter(x => x.checkVisibility({ visibilityProperty: true }));
  document.addEventListener('focusin', e => { if (!root.contains(e.target)) root.focus(); }, { signal });
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape') {                                    // prima si chiude la foto aperta, poi l'attività
      const over = app.querySelector('.scrim');
      if (over) { e.stopImmediatePropagation(); over.remove(); keep(); } else if (['post', 'story'].includes(top().view)) { e.stopImmediatePropagation(); back(); }
      return;
    }
    if (e.key !== 'Tab') return;                                 // Tab gira dentro la finestra, nell'ordine del documento
    const f = focusables(), a = document.activeElement, after = x => a.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING;
    const next = e.shiftKey ? f.findLast(x => x !== a && !after(x)) : f.find(after);
    e.preventDefault();
    (next ?? f.at(e.shiftKey ? -1 : 0))?.focus();
  }, true);
  let changed = 0;
  const changing = () => { changed = performance.now(); };
  root.addEventListener('click', e => { if (e.detail && performance.now() - changed < DOUBLE_MS) { e.stopPropagation(); e.preventDefault(); } }, true);
  // elemento con il focus ridisegnato: il focus torna nella finestra
  const keep = () => { if (!root.contains(document.activeElement)) root.focus(); };

  function askExit() {
    if (!desk.contains(phone)) return finish(false);             // tutorial o rapporto finale: niente da perdere
    changing();
    const box = el('div', { class: 'scrim' }, el('div', { class: 'card small', role: 'alertdialog', 'aria-labelledby': `${root.id}-ask` },
      el('h3', { id: `${root.id}-ask` }, t.exitAsk.title), el('p', {}, t.exitAsk.body),
      el('div', { class: 'row end' }, btn(t.exitAsk.leave, () => finish(false)), btn(t.exitAsk.stay, () => { box.remove(); app.querySelector('.exit').focus(); }, 'main'))));
    app.append(box);
    box.querySelector('.main').focus();
  }

  // ---------- tutorial: 3 schede ----------
  function tutorial(n) {
    changing();
    const page = t.tut.pages[n], last = n === t.tut.pages.length - 1;
    desk.replaceChildren(el('div', { class: `card tut p${n}` },
      el('p', { class: 'muted' }, fill(t.tut.of, { i: n + 1 })), el('h3', { tabindex: '-1' }, page.title),
      el('div', { class: 'cols' },
        n === 0 ? postPic('open') : n === 1 ? camera() : el('div', { class: 'who big' }, el('span', { class: 'face', 'aria-hidden': 'true' }, t.ada.name[0]), el('span', {}, el('b', {}, t.ada.name), el('small', {}, t.ada.role))),
        el('div', { class: 'txt' }, page.body.map(p => el('p', {}, fill(p, { nick }))), page.rules && el('ul', {}, page.rules.map(r => el('li', {}, r))))),
      el('div', { class: 'row end' }, done && btn(t.tut.skip, begin), n > 0 && btn(t.tut.back, () => tutorial(n - 1)),
        btn(last ? t.tut.start : t.tut.next, last ? begin : () => tutorial(n + 1), 'main'))));
    desk.querySelector('h3').focus();
  }

  // ---------- telefono ----------
  const view = el('div', { class: 'view' }), head = el('div', { class: 'head' }), tabs = el('nav', { class: 'tabs', 'aria-label': t.apps.snap }), clockEl = el('span', { class: 'mono' });
  const phone = el('div', { class: 'phone', role: 'group', 'aria-label': t.phoneLabel },
    el('div', { class: 'status' }, clockEl, el('span', { class: 'grille', 'aria-hidden': 'true' }), el('span', {}, nick)),
    el('div', { class: 'screen' }, head, tabs, view));      // la barra di Snapmatic viene prima del contenuto anche per Tab; in basso la mette lo stile
  const screen = phone.querySelector('.screen');
  screen.addEventListener('animationend', e => { if (e.target === screen) screen.classList.remove('sixseven'); });
  const guide = el('aside', { class: 'guide', 'aria-label': t.guide });
  const top = () => S.stack.at(-1);
  const go = (name, arg) => { top().y = view.scrollTop; S.stack.push({ view: name, arg }); drawPhone(); };      // tornando indietro si ritrova il punto
  const back = () => { if (S.stack.length > 1) S.stack.pop(); drawPhone(); };
  const home = () => { S.stack = [{ view: 'home' }]; drawPhone(); };
  // apre qualcosa che forse è ancora bloccato: in quel caso Ada spiega cosa manca
  const openIf = (what, name) => { if (unlocked(what, S.i)) go(name); else say(t.locked[what]); };

  const row = (label, onclick, attrs = {}, extra) => el('button', { type: 'button', class: 'rowbtn', onclick, ...attrs }, el('span', { class: 'grow' }, label), extra ?? '▸');
  // ---------- Snapmatic: pezzi comuni ----------
  const hands = () => say(t.snap.hands);                          // like, follow e messaggi avvertirebbero la persona
  const num = n => n.toLocaleString(t.locale);
  const ic = (id, label, onclick, attrs = {}) => el('button', { type: 'button', class: 'ic', 'aria-label': label, title: label, html: icon(id), onclick, ...attrs });
  const meFace = () => el('span', { class: 'ava me', 'aria-hidden': 'true' }, nick[0].toUpperCase());
  const accButton = (id, sub = t.accounts[id].name) => el('button', { type: 'button', class: 'acc', 'data-k': `acc-${id}`, onclick: () => go('profile', id) },
    el('span', { class: 'ava' }, face(id, '')), el('span', { class: 'grow' }, el('b', {}, handleOf(id)), el('small', {}, sub)));
  const accRow = id => el('div', { class: 'accrow' }, accButton(id), btn(t.snap.follow, hands, 'grey'));
  const grid = ids => el('div', { class: 'grid' }, ids.map(id => el('button', { type: 'button', class: 'thumb', 'data-k': `post-${id}`, onclick: () => go('post', id) }, postPic(id))));
  const markButton = id => (task() === 'post' && btn(t.snap.mark, () => verdict('post', judge.post(id)), 'cta mark', { 'data-k': `mark-${id}` }))
    || (task() === 'proof' && POSTS[id]?.by === 'dax' && btn(t.snap.proof, () => verdict('proof', judge.proof(id)), 'cta mark', { 'data-k': `mark-${id}` }));
  const profTop = (pic, stats, name, bio) => el('div', { class: 'prof' }, pic, el('div', { class: 'stats' }, stats), el('p', { class: 'bio' }, el('b', {}, name), el('br'), bio));
  const stat = (n, what, onclick, attrs) => el(onclick ? 'button' : 'span', { type: onclick && 'button', class: 'stat', onclick, ...attrs }, el('b', {}, num(n)), ` ${what}`);
  const circle = (label, pic, onclick, cls = '', attrs = {}) => el('button', { type: 'button', class: `storybtn ${cls}`, onclick, ...attrs }, el('span', { class: 'ring' }, pic), el('small', {}, label));
  const actions = (id, vertical) => el('div', { class: vertical ? 'side' : 'acts' }, ic('like', t.snap.like, hands), ic('comment', t.snap.comments, () => go('post', id)), ic('share', t.snap.share, hands),
    ic('save', t.snap.save, e => { if (!S.saved.delete(id)) S.saved.add(id); e.currentTarget.setAttribute('aria-pressed', S.saved.has(id)); }, { 'aria-pressed': String(S.saved.has(id)) }));

  // Un post: nella home (feed) o aperto, con commenti, tag e ora esatta.
  function postCard(id, open) {
    const p = POSTS[id], tx = t.posts[id], ad = p.by === 'ad';
    return el('article', { class: open ? 'pc open' : 'pc' }, accButton(p.by, ad ? t.snap.sponsored : undefined), el('div', { class: 'ph', ondblclick: hands }, postPic(id)),
      el('div', { class: 'body' }, ad && btn(`${t.snap.learn} ›`, () => say(t.snap.ad), 'grey wide'), actions(id),
        el('p', {}, el('b', {}, fill(t.snap.likes, { n: num(p.likes) }))), el('p', {}, el('b', {}, handleOf(p.by)), ` ${tx.text}`),
        open ? [el('p', { class: 'meta' }, p.tags ? `${t.snap.tags}: ${p.tags.map(handleOf).join(', ')}` : t.snap.noTags), tx.comments.map(([who, text]) => el('p', {}, el('b', {}, who), ` ${text}`)), btn(t.snap.addComment, hands, 'grey wide')]
          : tx.comments.length > 0 && btn(fill(t.snap.allComments, { n: tx.comments.length }), () => go('post', id), 'more'),
        el('p', { class: 'date' }, open ? dateTime(p.at) : when(p.at, { day: 'numeric', month: 'long' }))));
  }

  function profile(id) {
    const own = Object.keys(POSTS).filter(p => POSTS[p].by === id).sort((a, b) => POSTS[b].at.localeCompare(POSTS[a].at));
    const [, followers, following, hidden] = ACCOUNTS[id], tab = top().tab ?? 'grid';
    const lists = { grid: own, reels: own.filter(p => REELS.includes(p)), tagged: Object.keys(POSTS).filter(p => (id === 'bar' ? POSTS[p].bar && POSTS[p].by !== 'bar' : POSTS[p].tags?.includes(id))) };
    const compare = task() === 'account' && FOLLOWING.includes(id) && id !== 'bar';
    return el('div', {}, profTop(el('span', { class: 'ava xl' }, face(id)), [stat(hidden ?? own.length, t.snap.posts), stat(followers, t.snap.followers),
        stat(following, t.snap.following, id === 'giada' && (() => go('following')), { 'data-k': id === 'giada' && 'following' })], t.accounts[id].name, t.accounts[id].bio),
      compare && el('div', { class: 'compare' },
        el('figure', {}, still(), el('figcaption', {}, t.snap.video)), el('figure', {}, face(id), el('figcaption', {}, t.snap.profile)),
        btn(t.snap.him, () => verdict('account', judge.account(id)), 'cta', { 'data-k': `him-${id}` })),
      el('div', { class: 'two' }, btn(t.snap.follow, hands, compare ? 'grey' : 'cta'), btn(t.snap.message, hands, 'grey')),
      id === 'bar' && el('div', { class: 'stories' }, circle(t.snap.highlight, postPic('s_sign', ''), () => go('story', 's_music'), 'seen')),
      hidden ? el('p', { class: 'empty' }, `🔒 ${t.snap.locked}`) : [
        el('div', { class: 'ptabs' }, Object.keys(lists).map(k => ic(k, t.snap.ptabs[k], () => { top().tab = k; top().y = view.scrollTop; drawPhone(); const bar = view.querySelector('.ptabs'); view.scrollTop += bar.getBoundingClientRect().top - view.getBoundingClientRect().top; bar.querySelector('[aria-pressed="true"]').focus({ preventScroll: true }); },
          { 'data-k': k === 'tagged' && lists.tagged.includes('group') && 'tab-tagged', 'aria-pressed': String(k === tab) }))),
        lists[tab].length ? grid(lists[tab]) : el('p', { class: 'empty' }, t.snap.empty)]);
  }

  // Storie a schermo intero: avanzano da sole; ferme con il puntatore sopra, da tastiera, con la guida aperta (style.css) e con riduci movimento.
  function storyView(id) {
    const by = STORIES[id].by, group = Object.keys(STORIES).filter(k => (by === 'bar') === (STORIES[k].by === 'bar')), same = group.filter(k => STORIES[k].by === by);
    S.seen.add(id);
    const step = d => { const n = group[group.indexOf(id) + d]; if (!n) return back(); top().arg = n; drawPhone(); };
    return el('div', { class: 'sv' }, postPic(id),
      el('div', { class: 'svtop' }, el('div', { class: 'bars', 'aria-hidden': 'true' }, same.map(k => el('i', { class: k === id ? 'run' : same.indexOf(k) < same.indexOf(id) && 'full', onanimationend: () => step(1) }))),
        el('div', { class: 'svhead' }, el('span', { class: 'ava' }, face(by, '')), el('span', { class: 'grow' }, el('b', {}, handleOf(by)), el('small', {}, dateTime(STORIES[id].at))), btn('✕', back, 'ic', { 'aria-label': t.snap.close, 'data-k': 'close' }))),
      btn('‹', () => step(-1), 'ic prev', { 'aria-label': t.snap.prev }), btn('›', () => step(1), 'ic nextst', { 'aria-label': t.snap.next }),
      el('div', { class: 'svend' }, el('p', {}, t.posts[id].text), markButton(id)));
  }

  function searchView() {
    const out = el('div', { 'aria-live': 'polite' });
    const input = el('input', { type: 'search', 'aria-label': t.snap.tabs.search, placeholder: t.snap.tabs.search, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', oninput: draw });
    function draw() {
      const q = input.value, e = egg(q), hits = q.trim() ? find(q, Object.keys(ACCOUNTS), t.accounts) : [];
      out.replaceChildren(...kids(!q.trim()
        ? [past('account') && el('div', { class: 'list' }, el('p', { class: 'lbl' }, t.snap.recent), accRow('dax'), accRow('giada')),
          el('div', { class: 'grid explore' }, el('button', { type: 'button', class: 'thumb tall', onclick: () => go('reels', 'meow') }, postPic('meow')), [...grid(FEED.filter(id => id !== 'meow')).children])]
        : [e && el('p', { class: 'empty' }, t.snap.eggs[e]), el('div', { class: 'list' }, (e === 'six' ? ['six'] : hits).map(accRow)), !e && !hits.length && el('p', { class: 'empty' }, fill(t.snap.none, { q: q.trim() }))]));
      if (e === 'six') screen.classList.add('sixseven');
      spot();
    }
    draw();
    return el('div', { class: 'search' }, input, out);
  }
  function followingView() {
    const list = el('div', { class: 'list' }), draw = q => { list.replaceChildren(...find(q, FOLLOWING, t.accounts).map(accRow)); spot(); };
    draw('');
    return el('div', { class: 'search' }, el('p', { class: 'ftabs' }, el('span', {}, `${num(ACCOUNTS.giada[1])} ${t.snap.followers}`), el('b', {}, `${ACCOUNTS.giada[2]} ${t.snap.following}`)),
      el('input', { type: 'search', 'aria-label': t.snap.tabs.search, placeholder: t.snap.tabs.search, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', oninput: e => draw(e.target.value) }), list);
  }
  const reel = id => el('div', { class: 'rl', 'data-r': id }, postPic(id), actions(id, true),
    el('div', { class: 'rlend' }, accButton(POSTS[id].by, `♫ ${t.snap.audio}`), el('p', {}, t.posts[id].text)));

  // Una schermata = [app, titolo, contenuto].
  const VIEWS = {
    home: () => ['os', null, el('div', { class: 'apps' }, [['case', FILE_ICON, 'file'], ['snap', SNAP, 'feed'], ['pere', PERE, 'chats']].map(([id, icon, to]) =>
      el('button', { type: 'button', class: 'appbtn', 'data-k': `app-${id}`, onclick: () => openIf(id, to) },
        el('span', { class: 'ico', html: icon }), el('span', { class: 'grow' }, t.apps[id]), !unlocked(id, S.i) && el('small', {}, `🔒 ${t.lockedTag}`))))],

    // --- Fascicolo ---
    file: () => ['os', t.apps.case, el('div', { class: 'apps' },
      row(t.file.video, () => go('video')),
      row(t.file.ident, () => go('ident'), { 'data-k': 'ident' }, past('traits') ? '✓' : undefined),
      row(t.file.report, () => openIf('report', 'report'), { 'data-k': 'report' }, unlocked('report', S.i) ? undefined : `🔒 ${t.lockedTag}`))],
    video: () => ['os', t.file.video, camera()],
    ident: () => ['os', t.file.ident, el('div', { class: 'ident' }, still(), el('div', { class: 'stackd' },
      el('p', {}, past('traits') ? t.file.identDone : t.file.identAsk),
      TRAITS.filter(x => !past('traits') || x.ok).map(x => btn(t.traits[x.id], e => {
        if (past('traits')) return;
        if (!S.traits.delete(x.id)) S.traits.add(x.id);
        e.currentTarget.setAttribute('aria-pressed', S.traits.has(x.id));
      }, 'pill', { 'aria-pressed': String(S.traits.has(x.id)), 'data-k': x.ok && 'trait-ok' })),
      !past('traits') && btn(t.file.confirm, () => { verdict('traits', judge.traits([...S.traits])); if (past('traits')) drawPhone(); }, 'cta')))],
    report: () => ['os', t.file.report, el('div', { class: 'stackd' }, reportBody())],

    // --- Snapmatic ---
    feed: () => ['snap', '', el('div', {}, el('div', { class: 'stories' }, circle(t.snap.yourStory, meFace(), () => say(t.snap.noPost), 'mine'),
      Object.keys(STORIES).filter(id => STORIES[id].by !== 'bar').map(id => circle(handleOf(STORIES[id].by), face(STORIES[id].by, ''), () => go('story', id), S.seen.has(id) ? 'seen' : ''))), FEED.map(id => postCard(id)))],
    search: () => ['snap', t.snap.tabs.search, searchView()],
    reels: () => ['snap', t.snap.tabs.reels, el('div', { class: 'reels' }, REELS.map(reel))],
    me: () => ['snap', nick, el('div', {}, profTop(meFace(), [stat(0, t.snap.posts), stat(67, t.snap.followers), stat(FEED.length, t.snap.following)], nick, t.snap.meBio), el('p', { class: 'empty' }, t.snap.empty))],
    activity: () => ['snap', t.snap.activity, el('div', { class: 'list' }, ACTIVITY.map(id => accButton(id, t.snap.news[id])))],
    post: id => ['snap', t.snap.post, el('div', {}, postCard(id, true), markButton(id))],
    story: id => ['snap', '', storyView(id)],
    profile: id => ['snap', handleOf(id), profile(id)],
    following: () => ['snap', handleOf('giada'), followingView()],

    // --- Peregram ---
    chats: () => ['pere', t.bot.chats, el('div', { class: 'list' }, el('button', { type: 'button', class: 'acc', 'data-k': 'chat', onclick: () => go('chat') },
      el('span', { class: 'ava', html: BOT }), el('span', { class: 'grow' }, el('b', {}, `${t.bot.name} · ${t.bot.role}`), el('small', {}, t.bot.preview))))],
    chat: () => ['pere', `${t.bot.name} · ${t.bot.role}`, chatView()],
  };

  function reportBody() {
    if (!past('proof')) return el('p', {}, t.file.proofFirst);
    if (!past('name')) {
      const input = el('input', { 'aria-label': t.file.ask, placeholder: t.file.placeholder, autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', oninput: e => { S.name = e.target.value; } });
      input.value = S.name;
      const answer = text => { verdict('name', judge.name(text)); if (past('name')) drawPhone(); };
      return [el('p', {}, t.file.ask),
        el('form', { class: 'row', onsubmit: e => { e.preventDefault(); answer(S.name); } }, input, el('button', { class: 'cta' }, t.file.send)),
        task() === 'name' && S.hint >= 3 && [el('p', {}, t.file.pick), NAMES.map(n => btn(n, () => answer(n), 'pill', { 'data-k': judge.name(n) === true && 'name-ok' }))]];
    }
    return [el('p', { class: 'note' }, `✓ ${t.file.named}`), past('choice') ? el('p', { class: 'note' }, `✓ ${t.file.sent}`)
      : task() === 'choice' && [el('p', {}, t.file.choice), CHOICES.map(c => btn(t.choices[c], () => { verdict('choice', judge.choice(c)); if (past('choice')) drawPhone(); }, 'pill', { 'data-k': judge.choice(c) === true && 'choice-ok' }))]];
  }

  // ---------- chat con il bot ----------
  function bubble(m) {
    const list = m.sites && el('div', { class: 'sites' }, m.sites.map(s => {
      const [name, what] = t.sites[s.site];
      const pick = s.user ? btn(s.user, () => verdict('handle', judge.handle(s.user)), 'data', { 'data-k': judge.handle(s.user) === true && 'handle-ok' })
        : s.mail ? btn(s.mail, () => verdict('email', judge.email(s.mail)), 'data', { 'data-k': judge.email(s.mail) === true && 'mail-ok' })
          : el('span', { class: 'none' }, t.bot.noMail);
      return el('div', { class: 'site' }, el('span', {}, el('b', {}, name), ` · ${what}`), pick);
    }));
    return el('div', { class: `msg ${m.me ? 'me' : 'bot'}` }, el('p', {}, m.text), list);
  }
  function chatView() {
    const log = el('div', { class: 'log', role: 'log' }, S.chat.map(bubble), S.typing && el('p', { class: 'typing' }, t.bot.typing));
    const input = el('input', { 'aria-label': t.bot.input, placeholder: '/search user …', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', oninput: e => { S.draft = e.target.value; menu(); } });
    input.value = S.draft;
    const chips = el('div', { class: 'chips' });
    const put = text => { S.draft = input.value = text; menu(); (chips.querySelector('button') ?? form.querySelector('.send')).focus(); };
    // menu dei comandi, poi i valori già trovati: il comando si compone anche solo toccando
    function menu() {
      const d = S.draft, cmd = Object.keys(t.bot.commands).find(c => d === `${c} `);
      const known = cmd === '/search user' ? [handleOf('giada'), handleOf('dax')] : cmd === '/search email' && past('email') ? [DANE, EMAIL] : [];
      chips.replaceChildren(...(known.length ? known.map(v => btn(v, () => put(cmd + ' ' + v), 'chip'))
        : d.startsWith('/') && !cmd ? Object.entries(t.bot.commands).filter(([c]) => c.startsWith(d.trim())).map(([c, what]) => btn(`${c} – ${what}`, () => put(c === '/help' ? c : `${c} `), 'chip')) : []));
    }
    const form = el('form', { class: 'row', onsubmit: e => { e.preventDefault(); send(); } },
      btn('/', () => put('/'), 'slash', { 'aria-label': t.bot.menu }), input, el('button', { class: 'cta send', 'data-k': 'send' }, t.bot.send));
    menu();
    return el('div', { class: 'chat' }, log, chips, form);
  }
  function send() {
    const text = S.draft.trim();
    if (!text || S.typing) return;
    S.draft = '';
    S.typing = true;
    S.chat.push({ me: true, text });
    redrawChat();
    typing = setTimeout(() => {
      const r = command(text), B = t.bot;
      S.typing = false;
      S.chat.push(r.type === 'user' ? { text: fill(B.foundUser, r), sites: BY_USER } : r.type === 'email' ? { text: fill(B.foundEmail, r), sites: BY_EMAIL }
        : { text: r.type === 'help' ? B.help : ['syntax', 'at', 'swap'].includes(r.type) ? B.syntax : fill(B.none, r) });
      redrawChat();
      if (B.ada[r.type] && S.phase === 'act') say(B.ada[r.type]);
    }, TYPING_MS);
  }
  function redrawChat() {
    if (top().view !== 'chat') return;
    const typed = view.contains(document.activeElement);
    view.replaceChildren(chatView());
    const log = view.querySelector('.log'), last = log.querySelector('.msg:last-of-type');
    log.scrollTop = last?.querySelector('.sites') ? last.offsetTop - log.offsetTop : log.scrollHeight;     // elenco lungo: si parte dall'inizio
    if (typed) (small.matches ? root : view.querySelector('input')).focus();       // su smartphone la tastiera si chiude: si vede la risposta
    spot();
  }

  function drawPhone() {
    changing();
    const { view: name, arg } = top(), [skin, title, body] = VIEWS[name](arg), deep = S.stack.length > 1;
    phone.dataset.skin = skin;
    clockEl.textContent = new Date().toLocaleTimeString(t.locale, { hour: '2-digit', minute: '2-digit' });
    const toOs = deep && el('button', { type: 'button', class: 'nav', 'aria-label': t.allApps, title: t.allApps, 'data-k': 'home', html: icon('apps'), onclick: home });
    const isFeed = name === 'feed';
    head.hidden = tabs.hidden = name === 'story';
    head.replaceChildren(...kids(isFeed ? [el('h3', { class: 'logo' }, t.apps.snap), ic('like', t.snap.activity, () => go('activity')), ic('share', t.snap.message, hands), toOs]
      : [deep && btn(skin === 'snap' ? '‹' : '◂', back, 'nav', { 'aria-label': t.back }), el('h3', {}, title ?? t.home), toOs]));
    tabs.hidden ||= skin !== 'snap';
    tabs.replaceChildren(...(tabs.hidden ? [] : ['feed', 'search', 'add', 'reels', 'me']).map(id => {
      const b = ic(id === 'me' ? 'feed' : id, t.snap.tabs[id], () => { if (id === 'add') return say(t.snap.noPost); S.stack = [{ view: 'home' }, { view: id }]; drawPhone(); }, { 'data-k': `tab-${id}`, 'aria-current': name === id && 'page' });
      if (id === 'me') b.replaceChildren(meFace());
      return b;
    }));
    view.className = `view v-${name}`;
    view.replaceChildren(body);
    view.scrollTop = top().y ?? 0;
    if (name === 'reels' && arg) view.querySelector('.reels').scrollTop = view.querySelector(`[data-r="${arg}"]`).offsetTop;
    const log = view.querySelector('.log');
    if (log) log.scrollTop = log.scrollHeight;
    (view.querySelector('button') ?? head.querySelector('button') ?? root).focus({ preventScroll: true });
    spot();
  }

  // ---------- guida di Ada ----------
  const small = matchMedia('(max-width: 899px), (max-height: 499px)');       // come in style.css: guida a scomparsa
  function openGuide(on) {
    guide.classList.toggle('open', on);
    phone.inert = on && small.matches;
    if (on) guide.querySelector('.task .main, .gclose')?.focus(); else view.querySelector('button, input')?.focus({ preventScroll: true });
    keep();
  }
  // su smartphone, con la guida aperta, il telefono è fermo e i tocchi arrivano a desk: toccarlo chiude la guida
  desk.addEventListener('click', e => { if (e.target === desk && small.matches && guide.classList.contains('open')) openGuide(false); }, { signal });
  small.addEventListener('change', () => { phone.inert = small.matches && guide.classList.contains('open'); }, { signal });

  function say(text) { S.fb = text; drawGuide(); if (small.matches) openGuide(true); }
  // esito di una scelta: true = giusto; altrimenti la chiave della spiegazione
  function verdict(id, v) {
    if (S.phase !== 'act' || past(id)) return;
    if (id !== task()) return say(t.early);
    if (v !== true) return say(t.tasks[id].why[v]);
    S.phase = 'after';
    S.fb = null;
    changing();
    drawGuide();
    spot();
    openGuide(true);
  }
  function next() {
    if (S.i === TASKS.length - 1) return report();
    Object.assign(S, { i: S.i + 1, phase: 'act', hint: 0, fb: null });
    drawPhone();                                                  // stessa schermata, con i pulsanti del nuovo compito
    drawGuide();
    guide.scrollTop = 0;
    if (small.matches) openGuide(true);
  }
  function hint() {
    S.hint = Math.min(3, S.hint + 1);
    S.fb = null;
    if (S.hint === 3) {
      if (task() === 'email') S.draft = `/search user ${handleOf('dax')}`;
      if (task() === 'handle') S.draft = `/search email ${EMAIL}`;
      if (top().view === 'chat') redrawChat();
      if (top().view === 'report') drawPhone();
    }
    drawGuide();
    (guide.querySelector('.hint:not(:disabled)') ?? guide.querySelector('.gclose')).focus();
    keep();
  }
  function drawGuide() {
    const step = STEP_OF[S.i], after = S.phase === 'after', tx = T(), last = S.i === TASKS.length - 1;
    const got = TASKS.slice(0, S.i + (after ? 1 : 0)).map(id => t.tasks[id].clue);
    guide.replaceChildren(...kids([
      el('div', { class: 'who' }, el('span', { class: 'face', 'aria-hidden': 'true' }, t.ada.name[0]), el('span', { class: 'grow' }, el('b', {}, t.ada.name), el('small', {}, t.ada.role)),
        btn(t.toPhone, () => openGuide(false), 'gclose')),
      el('ol', { class: 'steps' }, t.steps.map((name, i) => {
        const st = i < step || (i === step && after && (last || STEP_OF[S.i + 1] > i)) ? 'done' : i === step ? 'now' : 'todo';
        return el('li', { class: st, 'aria-label': `${i + 1}. ${name}: ${t.stepState[st]}` }, st === 'done' ? '✓' : String(i + 1));
      })),
      el('div', { class: 'task', 'aria-live': 'polite' },
        el('p', { class: 'muted' }, fill(t.stepOf, { i: step + 1, n: STEPS })), el('h3', {}, tx.title),
        after ? el('p', { class: 'fb yes' }, `✓ ${tx.after}`) : el('p', {}, tx.task),
        S.fb && el('p', { class: 'fb no' }, `✕ ${S.fb}`),
        !after && !S.fb && S.hint > 0 && el('p', { class: 'fb tip' }, `➜ ${tx.hints[S.hint - 1]}`),
        after ? btn(last ? t.toReport : t.next, next, 'main') : btn(fill(t.hint, { i: S.hint }), hint, 'hint', { disabled: S.hint >= 3 })),
      el('div', { class: 'clues' }, el('p', { class: 'lbl' }, t.clues), el('div', { class: 'cluebox' }, still(),
        got.length ? el('ol', {}, got.map(c => el('li', {}, c))) : el('p', { class: 'muted' }, t.noClues)))]));
    guideBtn.textContent = `${t.guide} ${step + 1}/${STEPS}`;
    spot();
    keep();
  }
  // terzo suggerimento: bordo fisso sull'elemento da usare, nessun lampeggio
  function spot() {
    app.querySelectorAll('.spot').forEach(e => e.classList.remove('spot'));
    if (S.phase !== 'act' || S.hint < 3) return;
    const key = [...SPOT[task()], 'home'].find(k => phone.querySelector(`[data-k="${k}"]`)) ?? 'close';
    phone.querySelectorAll(`[data-k="${key}"]`).forEach(e => e.classList.add('spot'));
  }

  function begin() {
    guideBtn.hidden = false;
    desk.replaceChildren(phone, guide);
    drawPhone();
    drawGuide();
    if (small.matches) openGuide(true);
  }

  // ---------- rapporto finale ----------
  function report() {
    changing();
    const E = t.end;
    desk.replaceChildren(el('div', { class: 'card end' }, el('h3', { tabindex: '-1' }, `✓ ${E.title}`),
      el('div', { class: 'cols' },
        el('div', { class: 'txt' }, el('p', { class: 'lbl' }, E.chainTitle), el('ol', {}, E.chain.map(c => el('li', {}, c))), el('blockquote', {}, E.quote, el('footer', {}, E.who))),
        el('div', { class: 'txt' }, el('p', { class: 'lbl' }, E.tipsTitle), el('ul', {}, E.tips.map(c => el('li', {}, c))), el('p', { class: 'note' }, E.note))),
      el('div', { class: 'row end' }, btn(E.close, () => finish(true), 'main'))));
    guideBtn.hidden = true;
    desk.querySelector('h3').focus();
  }

  tutorial(0);
}
