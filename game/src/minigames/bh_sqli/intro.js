// Storia iniziale: 3 schermate, 8 momenti. La racconta Iris; i disegni sono in scene.js, i testi in texts.js.
import { INTRO } from './data.js';
import { scene, vignetteList, vignetteMail } from './scene.js';

// ui: attrezzi della finestra (index.js). onEnd = dopo l'ultimo momento; onSkip = salta, solo se l'attività è già completata.
export function intro({ root, t, nick, signal, reduced, ui: { el, button, show, fill, avatar }, onEnd, onSkip }) {
  const x = t.intro;
  let screen = 0, beat = 0, run = 0;

  // ----- la scena: disegno sotto, pagina del sito e domanda sopra -----
  const stage = el('div', { class: 'stage' });
  stage.innerHTML = scene({ sign: x.sign });
  const q = id => stage.querySelector(`#sqli-${id}`);
  const over = (cls, ...children) => { const e = el('div', { class: cls }, ...children); stage.append(e); return e; };
  const typed = el('span', { class: 'typed' });
  const rows = el('ul', { class: 'found' });
  const site = over('iwin isite',
    el('div', { class: 'url' }, 'boreale.example'), el('b', { class: 'brand' }, x.brand),
    el('div', { class: 'search' }, typed, el('span', { class: 'go' }, x.search)), rows);
  const question = el('p');
  const quest = over('iwin iquest', el('b', { class: 'cap' }, x.question), question);
  const bubble = over('bub', el('small', {}, x.types), el('span'));
  const answer = over('tag');
  const label = over('tag dbname show');
  label.textContent = x.database;
  const vignette = (html, clock, cap) => el('div', {},
    Object.assign(el('div', { class: 'vg' }), { innerHTML: html }), el('span', { class: 'clock' }, clock), el('span', { class: 'cap' }, cap));
  const vign = over('vign',
    vignette(vignetteList(), x.clock1, x.v1), vignette(vignetteMail({ from: x.mailFrom, text: x.mailText }), x.clock2, x.v2));
  const paper = over('paper', el('div', {},
    el('h4', {}, x.permit), el('p', {}, x.permitText), el('p', { class: 'sign' }, 'Iris')),
  el('div', {}, el('h4', {}, x.mission), el('ol', {}, ...x.goals.map(g => el('li', {}, g)))));

  // ----- cornice -----
  const chapN = el('b'), chapT = el('h3');
  const dots = el('span', { class: 'dots', 'aria-hidden': 'true' }, ...INTRO.map(() => el('i')));
  const say = el('p', { class: 'say', 'aria-live': 'polite' });
  const backBtn = button('', () => move(-1), { 'data-k': 'back' });
  const nextBtn = button('', () => move(1), { class: 'primary', 'data-k': 'next' });
  const story = el('div', { class: 'story' },
    el('div', { class: 'chap' }, chapN, chapT, dots),
    el('div', { class: 'stagewrap' }, stage),
    el('div', { class: 'talk' }, avatar(), el('div', {}, el('p', { class: 'who' }, t.mentor), say),
      el('div', { class: 'actions' }, ...(onSkip ? [button(t.skip, onSkip, { 'data-k': 'skip' })] : []), backBtn, nextBtn)));
  show(story);
  story.parentElement.classList.add('intro');
  root.addEventListener('keydown', e => {
    if (!story.isConnected || e.repeat) return;
    if (e.code === 'ArrowRight') move(1);
    if (e.code === 'ArrowLeft') move(-1);
  }, { signal });

  const isLast = () => screen === INTRO.length - 1 && beat === INTRO[screen] - 1;
  function move(d) {
    if (d > 0 && isLast()) { run++; onEnd(); return; }
    if (d > 0) { if (beat < INTRO[screen] - 1) beat++; else { screen++; beat = 0; } }
    else if (beat > 0) beat--;
    else if (screen > 0) { screen--; beat = INTRO[screen] - 1; }
    render();
  }

  // ----- animazioni: ogni momento parte da uno stato fisso; un cambio di momento ferma quella in corso -----
  const on = (node, yes = true) => node.classList.toggle('show', yes);
  const vis = (id, yes = true) => q(id).classList.toggle('hid', !yes);
  const evilRoad = (id, yes) => q(id).setAttribute('stroke', yes ? '#fb7185' : '#38bdf8');
  const wait = ms => new Promise(ok => { if (reduced) ok(); else setTimeout(ok, ms); });
  // La busta percorre una strada. Con "riduci movimento" compare già all'arrivo.
  function travel(id, ms = 1100) {
    const my = run, road = q(id), env = q('env'), length = road.getTotalLength();
    const put = k => { const p = road.getPointAtLength(length * k); env.setAttribute('transform', `translate(${p.x} ${p.y})`); };
    vis(id); vis('env'); put(reduced ? 1 : 0);
    return new Promise(ok => {
      if (reduced) { ok(); return; }
      const from = performance.now();
      const go = now => {
        if (my !== run || signal.aborted) return;
        const k = Math.min(1, Math.max(0, (now - from) / ms));
        put(k);
        if (k < 1) requestAnimationFrame(go); else ok();
      };
      requestAnimationFrame(go);
    });
  }

  const showRows = list => rows.replaceChildren(...list.map(([text, evil]) => el('li', evil ? { class: 'evil' } : {}, text)));
  const TITLES = x.titles.map(text => [text]);
  const LEAK = [[x.titles.join(' · ')], ...x.leak.map(text => [text, true])];
  // La domanda: parte fissa del sito, poi il testo dell'utente. Il pezzo in più è un ordine.
  const part = (cls, text, name) => el('span', { class: `part ${cls}` }, text, el('small', {}, name));
  const ask = (...parts) => question.replaceChildren(x.asked, ' ', ...parts);
  const askData = () => ask(part('data', x.word, x.data));
  const askEvil = () => ask(part('data', x.word, x.data), ' ', part('cmd', x.order, x.command));
  const type = text => { typed.textContent = text; };
  const says = text => { bubble.lastChild.textContent = text; on(bubble); };
  const tell = (text, evil) => { answer.textContent = text; answer.classList.toggle('evil', !!evil); on(answer); };

  function base(evil) {
    [quest, bubble, answer, vign, paper].forEach(n => on(n, false));
    on(site);
    site.classList.remove('big');
    bubble.classList.toggle('evil', evil);
    ['env', 'p-db', 'p-back', 'dbred'].forEach(id => vis(id, false));
    vis('attacker', evil); vis('p-evil', evil); vis('p-lena', !evil);
    evilRoad('p-db', evil); evilRoad('p-back', evil);
    type(''); showRows([]); askData();
  }

  async function animate() {
    const my = ++run;
    const alive = () => my === run && !signal.aborted;
    const evil = `${x.word}. ${x.order}`;
    base(screen > 0);
    const scenes = [
      [async () => {
        says(x.word);
        await travel('p-lena'); if (!alive()) return;
        type(x.word);
      }, async () => {
        type(x.word); on(quest);
        await wait(700); if (!alive()) return;
        await travel('p-db'); if (!alive()) return;
        tell(x.two);
        await wait(500); if (!alive()) return;
        await travel('p-back'); if (!alive()) return;
        showRows(TITLES);
      }],
      [async () => {
        says(evil);
        await travel('p-evil', 1400); if (!alive()) return;
        type(evil);
      }, async () => {
        type(evil); on(quest);
        await wait(900); if (!alive()) return;
        askEvil();
      }, async () => {
        type(evil); askEvil(); on(quest);
        await wait(400); if (!alive()) return;
        await travel('p-db'); if (!alive()) return;
        vis('dbred'); tell(x.obeys, true);
      }],
      [async () => {
        type(evil); vis('dbred'); site.classList.add('big'); tell(x.obeys, true);
        await travel('p-back'); if (!alive()) return;
        showRows(LEAK);
      }, async () => on(vign), async () => on(paper)],
    ];
    await scenes[screen][beat]();
  }

  function render() {
    chapN.textContent = fill(x.screen, { n: screen + 1, total: INTRO.length });
    chapT.textContent = x.chapters[screen];
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i <= screen));
    say.textContent = fill(x.beats[screen][beat], { nick });
    nextBtn.textContent = isLast() ? t.begin : t.next;
    backBtn.textContent = screen === 0 && beat === 0 ? x.replay : t.back;
    animate();
  }
  render();
}
