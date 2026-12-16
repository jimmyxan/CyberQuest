// Finestra dell'attività. Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// Attività mg_worm (Worm: simulazione della propagazione in rete). Specifica: docs/malwaregroove_worm.md
import texts from './texts.js';
import {
  LEVELS, MAX_STARS, linkId, newRun, status, linksOf, checkPatch, checkCut, playTurn, starsFor,
  isUnlocked, progress, keepBest, isSummaryRight, isQuizRight, shuffledOrder,
} from './logic.js';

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
// Come el, ma per gli elementi SVG.
function svg(tag, attrs = {}, ...children) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...children);
  return e;
}

const LETTERS = 'ABCD';
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (m, k) => (k in values ? values[k] : m));

// Icone degli stati (il colore non è l'unico segnale, CLAUDE.md §6.8).
const ICONS = {
  patched: ['M10 2 L17 5 V10 C17 14 14 17 10 18 C6 17 3 14 3 10 V5 Z'],                       // scudo
  vulnerable: ['M3 10 H14 V18 H3 Z', 'M5.5 10 V5.5 A3.5 3.5 0 0 1 12.5 5.5 V6.5'],                  // lucchetto aperto: un lato dell'arco staccato
  infected: ['M2 14 Q5 7 8 12 T14 11', 'M14 11 A2.6 2.6 0 1 0 14.01 11'],                        // verme
  nopatch: ['M3 4 H17 V13 H3 Z', 'M8 13 V16 H12 V13', 'M6 17 H14', 'M5 6 L15 11'],              // vecchio monitor barrato
  cut: ['M3 5 L15 15', 'M3 15 L15 5', 'M15 5 A2.5 2.5 0 1 0 15.01 5', 'M15 15 A2.5 2.5 0 1 0 15.01 15'], // forbice
};
const icon = kind => svg('svg', { class: `icon icon-${kind}`, viewBox: '0 0 20 20', 'aria-hidden': 'true' },
  ...ICONS[kind].map(d => svg('path', { d })));

// Disegno: ogni cella della griglia di un livello misura CELL_W × CELL_H unità dello schema.
const CELL_W = 100, CELL_H = 90;

// Volto del tecnico accanto alle sue battute.
const MOUTH = { worried: 'M14 27 Q18 24 22 27', relieved: 'M14 25 Q18 30 22 25' };

// Numeri pseudo-casuali ripetibili: il cortile di un livello è sempre uguale.
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

// Cortile degli uffici come nella mappa di Malware Groove: lastre crepate, muschio, chiazze tossiche,
// ciuffi d'erba, funghi turchesi, rampicanti sui bordi. Solo decorazione, sotto cavi e terminali.
let uid = 0;
function courtyard(W, H, seed) {
  const r = rng(seed);
  const n = k => Math.round((W * H) / k);
  const id = `mg-worm-slabs-${++uid}`;
  const S = 30;
  const out = [
    svg('defs', {}, svg('pattern', { id, width: S, height: S, patternUnits: 'userSpaceOnUse' },
      svg('rect', { class: 'slab', width: S, height: S }),
      svg('path', { class: 'joint', d: `M0 .5 H${S} M.5 0 V${S}` }))),
    svg('rect', { width: W, height: H, fill: `url(#${id})` }),
  ];
  for (let k = 0; k < n(5000); k++) {                                    // crepe
    let x = r() * W, y = r() * H, d = `M${x | 0} ${y | 0}`;
    for (let j = 0; j < 3; j++) { x += (r() - 0.5) * 44; y += (r() - 0.5) * 30; d += ` L${x | 0} ${y | 0}`; }
    out.push(svg('path', { class: 'crack', d }));
  }
  for (let k = 0; k < n(2600); k++) {                                    // muschio, a volte tossico
    out.push(svg('ellipse', {
      class: r() < 0.18 ? 'moss toxic' : 'moss', cx: (r() * W) | 0, cy: (r() * H) | 0,
      rx: (8 + r() * 24) | 0, ry: (5 + r() * 12) | 0,
    }));
  }
  for (let k = 0; k < n(2600); k++) {                                    // ciuffi d'erba
    const x = (r() * W) | 0, y = (r() * H) | 0;
    out.push(svg('path', { class: 'tuft', d: `M${x} ${y} l-4 -8 M${x} ${y} l0 -10 M${x} ${y} l4 -7` }));
  }
  for (let k = 0; k < n(7000); k++) {                                    // funghi
    const x = (r() * W) | 0, y = (r() * H) | 0;
    out.push(svg('g', { class: 'shroom' }, svg('rect', { x: x - 1, y, width: 2, height: 5 }),
      svg('ellipse', { cx: x, cy: y, rx: 4, ry: 3 })));
  }
  // rampicanti che entrano dagli angoli
  const vine = (d, leaves) => svg('g', { class: 'vine' }, svg('path', { d }),
    ...leaves.map(([x, y, a]) => svg('ellipse', { cx: x, cy: y, rx: 6, ry: 3, transform: `rotate(${a} ${x} ${y})` })));
  out.push(
    vine('M0 18 C30 10 40 34 70 24 S110 6 130 16', [[22, 14, -20], [48, 28, 30], [78, 22, -30], [108, 10, 20]]),
    vine(`M${W} ${H - 16} C${W - 30} ${H - 6} ${W - 45} ${H - 32} ${W - 80} ${H - 22}`, [[W - 22, H - 12, 20], [W - 58, H - 26, -25]]),
    vine(`M${W - 14} 0 C${W - 6} 30 ${W - 30} 40 ${W - 20} 70`, [[W - 10, 20, 60], [W - 24, 52, -50]]));
  return out;
}

function start({ root, t, done, nick, finish }) {
  // Ignora i clic che arrivano subito dopo un cambio di schermata o un turno (doppio clic, Invio tenuto premuto).
  let shownAt = 0;
  const mark = () => { shownAt = performance.now(); };
  const button = (text, fn, attrs = {}) =>
    el('button', { type: 'button', ...attrs, onclick: e => { if (performance.now() - shownAt >= 300) fn(e); } }, text);

  let best = LEVELS.map(() => 0);          // stelle migliori di ogni livello, solo per questa partita

  // Tab e Shift+Tab girano dentro la finestra: il focus non esce mai verso la pagina (e il motore) dietro.
  root.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const all = [...root.querySelectorAll('button:not(:disabled)')].filter(b => b.offsetParent !== null);
    if (!all.length) return;
    const first = all[0], last = all.at(-1), here = document.activeElement;
    if (e.shiftKey && (here === first || here === root)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (here === last || !root.contains(here))) { e.preventDefault(); first.focus(); }
  });

  // ----- intestazione e corpo -----
  const step = el('span', { class: 'step', 'aria-live': 'polite' });
  const body = el('div', { class: 'body' });
  root.append(
    el('header', {}, el('div', { class: 'heading' }, el('h2', {}, t.title), step),
      el('button', { type: 'button', onclick: () => finish(false) }, t.exit)),
    body);

  const show = (stage, ...nodes) => {
    step.textContent = t.steps[stage];
    body.replaceChildren(...nodes);
    body.scrollTop = 0;
    mark();
    root.focus();
  };
  const actions = (...buttons) => el('div', { class: 'actions' }, ...buttons);
  const name = id => t.nodes[id].name;
  const short = id => t.nodes[id].short;
  const linkLabel = (level, id) => {
    const l = level.links.find(x => linkId(x) === id);
    return `${short(l[0])}–${short(l[1])}`;
  };
  const starText = n => `${'★'.repeat(n)}${'☆'.repeat(3 - n)}`;
  const stars = n => el('span', { class: 'stars' },
    el('span', { 'aria-hidden': 'true' }, starText(n)), el('span', { class: 'sr' }, fill(t.starsOf, { n })));

  // Battuta del tecnico, con il volto preoccupato o sollevato.
  const techSay = (text, mood = 'worried') => el('div', { class: 'npc' },
    svg('svg', { class: 'face', viewBox: '0 0 36 36', role: 'img', 'aria-label': t.techFace[mood] },
      svg('path', { class: 'hood', d: 'M3 36 C1 18 6 4 18 3 C30 4 35 18 33 36 Z' }),
      svg('ellipse', { class: 'skin', cx: 18, cy: 20, rx: 10, ry: 11 }),
      svg('path', { class: 'smudge', d: 'M10 24 q2 -1 3 1' }),
      svg('circle', { class: 'eye', cx: 14, cy: 19, r: 1.6 }),
      svg('circle', { class: 'eye', cx: 22, cy: 19, r: 1.6 }),
      svg('path', { class: 'mouth', d: MOUTH[mood] }),
      svg('path', { class: 'headset', d: 'M7 20 C7 8 29 8 29 20' }),
      svg('rect', { class: 'cup', x: 4, y: 17, width: 5, height: 8, rx: 2 }),
      svg('rect', { class: 'cup', x: 27, y: 17, width: 5, height: 8, rx: 2 }),
      svg('path', { class: 'headset', d: 'M6 25 Q8 31 14 30' })),
    el('div', {}, el('strong', {}, t.techName), el('p', {}, text)));

  const legend = () => el('ul', { class: 'legend', 'aria-label': t.legendTitle },
    ...['infected', 'vulnerable', 'patched', 'nopatch'].map(s =>
      el('li', {}, el('span', { class: `chip ${s}` }, icon(s)), t.legend[s])),
    el('li', {}, el('span', { class: 'chip cut' }, icon('cut')), t.legend.cut));

  // Domanda a scelta: ogni risposta mostra la sua spiegazione; la giusta mostra il pulsante per andare avanti.
  // Le risposte sono mescolate ogni volta che la domanda viene mostrata; la lettera segue la posizione.
  function quiz({ question, options, explain, isRight, nextLabel, next }) {
    const feedback = el('div', { class: 'feedback', 'aria-live': 'polite' });
    const order = shuffledOrder(options.length);
    const buttons = order.map((i, pos) => button(`${LETTERS[pos]}. ${options[i]}`, () => {
      const ok = isRight(i);
      feedback.replaceChildren(el('p', { class: ok ? 'ok' : 'ko' }, `${ok ? '✓' : '✗'} ${explain[i]}`));
      if (!ok) return;
      buttons.forEach(b => { b.disabled = true; });
      buttons[pos].classList.add('chosen');
      const go = button(nextLabel, next, { class: 'primary' });
      feedback.append(go);
      mark();
      go.focus();
    }, { class: 'option' }));
    return [el('h3', {}, question), el('div', { class: 'options' }, ...buttons), feedback];
  }

  // ----- schema della rete -----
  // Pulsanti HTML (uno per nodo) sopra un disegno SVG dei collegamenti.
  // onSelect(id) quando si sceglie un nodo; senza onSelect i nodi non si possono premere (schermata del risultato).
  function buildBoard(level, onSelect) {
    const W = level.cols * CELL_W, H = level.rows * CELL_H;
    const center = ([c, r]) => [(c + 0.5) * CELL_W, (r + 0.5) * CELL_H];
    const at = id => level.nodes.find(n => n.id === id).at;
    const links = level.links.map(l => {
      const pts = [at(l[0]), ...(l[2] ?? []), at(l[1])].map(center);
      // forbice a metà del tratto centrale del cavo
      const k = Math.floor((pts.length - 1) / 2);
      const mid = [(pts[k][0] + pts[k + 1][0]) / 2, (pts[k][1] + pts[k + 1][1]) / 2];
      const points = pts.map(p => p.join(',')).join(' ');
      const line = svg('g', { class: 'link' }, svg('polyline', { class: 'casing', points }), svg('polyline', { class: 'core', points }));
      const scissors = svg('g', { class: 'scissors', transform: `translate(${mid[0] - 12} ${mid[1] - 12})` },
        svg('circle', { cx: 12, cy: 12, r: 12 }),
        svg('g', { transform: 'translate(2 2)' }, ...ICONS.cut.map(d => svg('path', { d }))));
      return { id: linkId(l), line, scissors };
    });
    const zones = (level.zones ?? []).map(z => svg('rect', {
      class: `zone zone-${z.id}`, x: z.x * CELL_W + 4, y: 4, width: z.w * CELL_W - 8, height: H - 8, rx: 10,
    }));
    const zoneLabels = (level.zones ?? []).map(z => el('span', {
      class: 'zone-label', style: `left:${(z.x / level.cols) * 100}%`,
    }, t.zones[z.id]));
    const seed = level.cols * 97 + level.rows * 31 + level.links.length;
    const drawing = svg('svg', { viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' },
      ...courtyard(W, H, seed), ...zones, ...links.map(l => l.line), ...links.map(l => l.scissors));
    const nodes = level.nodes.map(n => {
      const [x, y] = center(n.at);
      const label = el('span', { class: 'label' }, short(n.id));
      const b = el('button', {
        type: 'button', class: `node${n.server ? ' server' : ''}`,
        style: `left:${(x / W) * 100}%;top:${(y / H) * 100}%`,
      });
      if (onSelect) b.addEventListener('click', () => onSelect(n.id));
      else b.disabled = true;
      b.append(el('span', { class: 'ico' }), label);
      return { id: n.id, b, nopatch: n.start === 'nopatch' };
    });
    const tags = nodes.filter(n => n.nopatch).map(n => el('span', {
      class: 'tag', style: `left:${n.b.style.left};top:calc(${n.b.style.top} + 32px)`,
    }, t.state.nopatch));
    const node = el('div', {
      class: 'board', role: 'group', 'aria-label': t.boardLabel,
      style: `aspect-ratio:${W} / ${H};--ratio:${W / H}`,
    }, drawing, ...zoneLabels, ...nodes.map(n => n.b), ...tags);
    return {
      node,
      button: id => nodes.find(n => n.id === id).b,
      update(run, selected) {
        for (const n of nodes) {
          const s = status(level, run, n.id);
          n.b.className = `node ${s}${level.nodes.find(x => x.id === n.id).server ? ' server' : ''}`
            + `${run.newly.includes(n.id) ? ' fresh' : ''}`;
          n.b.querySelector('.ico').replaceChildren(icon(s));
          n.b.setAttribute('aria-label', `${name(n.id)}: ${t.state[s]}`);
          if (onSelect) n.b.setAttribute('aria-pressed', String(n.id === selected));
        }
        for (const l of links) {
          const isCut = run.cut.includes(l.id);
          l.line.setAttribute('class', `link${isCut ? ' cut' : ''}`);
          l.scissors.setAttribute('class', `scissors${isCut ? ' on' : ''}`);
        }
      },
    };
  }

  // ----- Fase 1: tutorial, al massimo 3 schermate -----
  const skip = () => (done ? [button(t.skip, levels)] : []);
  const tutorial = page => show('tutorial',
    techSay(page === 0 ? `${fill(t.greeting, { nick })} ${t.tutorial[0]}` : t.tutorial[page]),
    ...(page === 2 ? [legend()] : []),
    actions(page < 2 ? button(t.next, () => tutorial(page + 1), { class: 'primary' })
      : button(t.toLevels, levels, { class: 'primary' }), ...(page < 2 ? skip() : [])));

  // ----- scelta del livello -----
  function levels() {
    const p = progress(best);
    const cards = LEVELS.map((level, i) => {
      const lt = t.levels[i];
      const open = isUnlocked(i, best, done);
      return el('div', { class: `card${open ? '' : ' locked'}` },
        el('h3', {}, fill(t.levelName, { n: i + 1, name: lt.name })),
        stars(best[i]),
        el('p', { class: 'note' }, lt.concept),
        open ? button(best[i] ? t.replay : t.play, () => runLevel(i), { class: best[i] ? '' : 'primary' })
          : el('p', { class: 'note' }, fill(t.locked, { n: i })));
    });
    let advice;
    if (p.quizOpen) advice = techSay(t.quizReady, 'relieved');
    else if (p.total === 0) advice = null;
    else {
      const parts = [];
      if (p.missingStars) parts.push(fill(t.needStars, { n: p.missingStars }));
      if (p.missingLevels.length) {
        parts.push(fill(t.needLevels, { levels: p.missingLevels.map(i => fill(t.levelName, { n: i + 1, name: t.levels[i].name })).join(', ') }));
      }
      advice = techSay(parts.join(' '));
    }
    show('levels',
      el('h3', {}, t.levelsTitle),
      el('p', { class: 'total' }, fill(t.total, { n: p.total, max: MAX_STARS })),
      el('div', { class: 'cards' }, ...cards),
      ...(advice ? [advice] : []),
      ...(p.quizOpen ? [actions(button(t.toQuiz, () => finalQuiz(0), { class: 'primary' }))] : []));
  }

  // ----- Fasi 2, 3 e 4: analisi della rete, simulazione, interventi -----
  function runLevel(i) {
    const level = LEVELS[i];
    const lt = t.levels[i];
    let run = newRun(level);
    let started = false;
    let selected = null;
    let message = null;                    // { ok, text }: rifiuto di un intervento
    const log = [];
    const board = buildBoard(level, id => { selected = id; message = null; render(); board.button(id).focus(); });
    const panel = el('div', { class: 'panel' });
    const logList = el('ol', { class: 'log', 'aria-live': 'polite' });

    const act = action => {
      run = playTurn(level, run, action);
      const did = !action ? fill(t.did.none, { n: run.turn })
        : action.type === 'patch' ? fill(t.did.patch, { n: run.turn, node: name(action.id) })
          : fill(t.did.cut, { n: run.turn, link: linkLabel(level, action.id) });
      const spread = run.newly.length ? fill(t.spread, { nodes: run.newly.map(name).join(', ') }) : t.noSpread;
      log.push(`${did} ${spread}`);
      message = null;
      render();
      mark();
      // il focus resta nella finestra: sul nodo scelto, o sul pulsante principale del pannello
      (panel.querySelector('.primary') ?? (selected ? board.button(selected) : root)).focus();
    };
    // Intervento rifiutato: messaggio della specifica, il focus torna sul nodo scelto.
    const refuse = why => { message = t.reject[why]; render(); board.button(selected).focus(); };
    const tryPatch = id => {
      const why = checkPatch(level, run, id);
      if (why === 'ok') act({ type: 'patch', id }); else refuse(why);
    };
    const tryCut = id => {
      const why = checkCut(level, run, id);
      if (why === 'ok') act({ type: 'cut', id }); else refuse(why);
    };

    function render() {
      board.update(run, selected);
      const left = level.budget - run.used;
      const head = started
        ? [el('p', { class: 'turn' }, `${fill(t.turn, { n: run.turn + 1 })} · ${fill(t.budget, { n: left, max: level.budget })}`)]
        : [el('h4', {}, t.observeTitle),
          el('p', { class: 'note' }, fill(t.observeInfo, {
            infected: level.nodes.filter(n => n.start === 'infected').map(n => name(n.id)).join(', '),
            budget: level.budget,
          }))];
      let detail;
      if (!selected) detail = [el('p', { class: 'note' }, t.selectHelp)];
      else {
        const s = status(level, run, selected);
        const canAct = started && !run.over;
        detail = [
          el('h4', { class: 'selected' }, el('span', { class: `chip ${s}` }, icon(s)), `${name(selected)}: ${t.state[s]}`),
          ...(canAct ? [button(t.patch, () => tryPatch(selected), { class: 'tool' })] : []),
          el('p', { class: 'note' }, fill(t.linksTitle, { node: name(selected) })),
          el('ul', { class: 'links' }, ...linksOf(level, selected).map(id => {
            const isCut = run.cut.includes(id);
            return el('li', {},
              el('span', {}, `${linkLabel(level, id)} · ${isCut ? '✂ ' : ''}${t.linkState[isCut ? 'cut' : 'active']}`),
              ...(canAct && !isCut ? [button(fill(t.isolate, { link: linkLabel(level, id) }), () => tryCut(id), { class: 'tool' })] : []));
          })),
        ];
      }
      const guide = lt.guide && (!started ? lt.guide.observe : run.turn === 0 ? lt.guide.play : run.over ? null : lt.guide.afterTurn);
      let footer;
      if (!started) {
        footer = [actions(button(t.start, () => { started = true; step.textContent = t.steps.play; render(); mark(); panel.querySelector('.primary')?.focus(); }, { class: 'primary' }),
          button(t.backToLevels, levels))];
      } else if (run.over) {
        footer = [el('p', { class: run.lost ? 'ko' : 'ok' }, `${run.lost ? '✗' : '✓'} ${run.lost ? t.lost : t.won}`),
          actions(button(t.steps.result, () => result(i, run), { class: 'primary' }))];
      } else {
        footer = [
          ...(left === 0 ? [el('p', { class: 'note' }, t.noBudget)] : []),
          actions(button(t.advance, () => act(null), { class: 'primary' })),
        ];
      }
      logList.replaceChildren(...log.map(line => el('li', {}, line)));
      // il pulsante principale (Avvia, Avanza turno, Risultato) subito in alto: sullo smartphone non si deve scorrere
      panel.replaceChildren(
        ...head,
        ...footer,
        ...(message ? [el('p', { class: 'ko', role: 'alert' }, `✗ ${message}`)] : []),
        ...(guide ? [techSay(guide)] : []),
        el('div', { class: 'detail' }, ...detail),
        ...(log.length ? [logList] : []));
    }

    show('observe',
      el('h3', {}, fill(t.levelName, { n: i + 1, name: lt.name })),
      el('p', { class: 'note' }, lt.concept),
      el('div', { class: 'play' }, el('div', { class: 'board-wrap' }, board.node, legend()), panel));
    render();
  }

  // ----- risultato del livello -----
  function result(i, run) {
    const level = LEVELS[i];
    const lt = t.levels[i];
    const got = starsFor(level, run);
    const record = got > best[i];
    best = keepBest(best, i, got);
    const board = buildBoard(level);
    board.update({ ...run, newly: [] }, null);
    if (run.lost) {
      show('result',
        el('h3', {}, fill(t.levelName, { n: i + 1, name: lt.name })),
        el('p', { class: 'ko' }, `✗ ${t.lost}`),
        techSay(lt.hint),
        el('div', { class: 'board-small' }, board.node),
        actions(button(t.retry, () => runLevel(i), { class: 'primary' }), button(t.backToLevels, levels)));
      return;
    }
    show('result',
      el('h3', {}, fill(t.levelName, { n: i + 1, name: lt.name })),
      el('p', { class: 'ok' }, `✓ ${t.won}`),
      el('p', { class: 'big' }, stars(got)),
      ...(record ? [el('p', { class: 'ok' }, t.newBest)] : []),
      el('ul', { class: 'criteria' }, ...lt.criteria.map((c, k) =>
        el('li', { class: k < got ? 'ok' : 'miss' }, `${k < got ? '★' : '☆'} ${c}`))),
      el('p', { class: 'note' }, fill(t.infectedCount, { n: run.infected.length })),
      el('div', { class: 'board-small' }, board.node),
      actions(button(t.toSummary, () => summary(i), { class: 'primary' }), button(t.retry, () => runLevel(i))));
  }

  // ----- domanda di riepilogo del livello -----
  const summary = i => show('summary',
    el('h3', {}, fill(t.levelName, { n: i + 1, name: t.levels[i].name })),
    ...quiz({
      question: t.levels[i].summary.q,
      options: t.levels[i].summary.options,
      explain: t.levels[i].summary.explain,
      isRight: k => isSummaryRight(i, k),
      nextLabel: t.backToLevels,
      next: levels,
    }));

  // ----- Fase 5: verifica finale -----
  const finalQuiz = n => show('quiz',
    el('p', { class: 'note' }, fill(t.quizCount, { n: n + 1, max: t.quiz.length })),
    ...quiz({
      question: t.quiz[n].q,
      options: t.quiz[n].options,
      explain: t.quiz[n].explain,
      isRight: k => isQuizRight(n, k),
      nextLabel: n + 1 < t.quiz.length ? t.nextQuestion : t.toEnd,
      next: () => (n + 1 < t.quiz.length ? finalQuiz(n + 1) : ending()),
    }));

  // ----- conclusione -----
  const ending = () => show('end',
    el('div', { class: 'medal' },
      svg('svg', { viewBox: '0 0 80 100', role: 'img', 'aria-label': t.medalLabel },
        svg('path', { class: 'ribbon', d: 'M22 0 L40 34 L58 0 Z' }),
        svg('circle', { class: 'disc', cx: 40, cy: 62, r: 30 }),
        svg('circle', { class: 'disc-in', cx: 40, cy: 62, r: 22 }),
        svg('path', { class: 'shield', d: 'M40 46 L52 51 V61 C52 69 47 74 40 77 C33 74 28 69 28 61 V51 Z' })),
      el('h3', {}, t.medal)),
    techSay(t.endNpc, 'relieved'),
    el('p', { class: 'note' }, t.yourStars),
    el('ul', { class: 'criteria' }, ...LEVELS.map((_, i) =>
      el('li', {}, `${fill(t.levelName, { n: i + 1, name: t.levels[i].name })}: `, stars(best[i])))),
    actions(button(t.close, () => finish(true), { class: 'primary' })));

  tutorial(0);
}
