// Finestra dell'attività. Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// Attività mg_botnet (Botnet e DDoS). Specifica: docs/malwaregroove_botnet.md
import texts from './texts.js';
import { DEVICES, SERVER_IP, CNC_IP, PROTOCOL, NORMAL, ZONES, TRAFFIC_HISTORY, TECHNIQUES, FUNCTION_ORDER } from './data.js';
import {
  isTrafficCorrect, isDefenseCorrect, isCleanupCorrect, evaluateSelection,
  matches, allMatched, isHotZone, sceneFor, chartPoints, shuffledOrder,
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

// Bocca e sopracciglia del responsabile (scena in alto).
const FACE = {
  worried: { mouth: 'M314 60 Q325 52 336 60', brows: 'M312 36 L320 33 M330 33 L338 36' },
  relieved: { mouth: 'M314 54 Q325 65 336 54', brows: 'M312 34 L320 32 M330 32 L338 34' },
};

function start({ root, t, done, nick, finish, signal }) {
  // Ignora i clic che arrivano subito dopo un cambio di schermata (doppio clic, Invio tenuto premuto).
  let shownAt = 0;
  const mark = () => { shownAt = performance.now(); };
  const button = (text, fn, attrs = {}) =>
    el('button', { type: 'button', ...attrs, onclick: e => { if (performance.now() - shownAt >= 300) fn(e); } }, text);

  // ----- intestazione, scena, corpo -----
  const step = el('span', { class: 'step', 'aria-live': 'polite' });
  const body = el('div', { class: 'body' });
  const scene = buildScene();
  root.append(
    el('header', {}, el('div', { class: 'heading' }, el('h2', {}, t.title), step),
      el('button', { type: 'button', onclick: () => finish(false) }, t.exit)),
    scene.node,
    body);

  const show = (stage, ...nodes) => {
    scene.set(stage);
    step.textContent = t.steps[stage];
    body.replaceChildren(...nodes);
    body.scrollTop = 0;
    mark();
    root.focus();
  };

  function buildScene() {
    const leds = [0, 1, 2].map(i => svg('circle', { class: 'led', cx: 30, cy: 24 + i * 16, r: 5 }));
    const center = { x: 215, y: 47 };
    const spots = [[172, 20], [215, 13], [258, 20], [258, 74], [215, 81], [172, 74]];
    const lines = ZONES.map((z, i) => svg('line', {
      class: `link${isHotZone(z) ? ' bot' : ''}`, x1: spots[i][0], y1: spots[i][1], x2: center.x, y2: center.y,
    }));
    const nodes = ZONES.map((z, i) => svg('g', {},
      svg('circle', { class: 'zone', cx: spots[i][0], cy: spots[i][1], r: 8 }),
      svg('text', { x: spots[i][0], y: spots[i][1] + 4, 'text-anchor': 'middle' }, z)));
    const mouth = svg('path', { class: 'mouth' });
    const brows = svg('path', { class: 'brows' });
    const status = el('p', { class: 'status', 'aria-live': 'polite' });
    const picture = svg('svg', { viewBox: '0 0 360 94', role: 'img', 'aria-label': t.sceneLabel },
      // rack del server
      svg('rect', { class: 'rack', x: 14, y: 8, width: 32, height: 76, rx: 3 }),
      ...leds,
      svg('rect', { class: 'slot', x: 20, y: 70, width: 20, height: 4 }),
      // monitor della postazione di traffico
      svg('rect', { class: 'frame', x: 66, y: 16, width: 66, height: 44, rx: 4 }),
      svg('rect', { class: 'screen', x: 71, y: 21, width: 56, height: 34, rx: 2 }),
      svg('polyline', { class: 'trace', points: '75,48 90,47 100,48 108,46 112,28 118,26 123,27' }),
      svg('rect', { class: 'frame', x: 94, y: 60, width: 10, height: 12 }),
      svg('rect', { class: 'frame', x: 82, y: 72, width: 34, height: 5, rx: 2 }),
      // mappa dei quartieri appesa al muro
      svg('rect', { class: 'wallmap', x: 150, y: 3, width: 130, height: 88, rx: 4 }),
      ...lines,
      svg('rect', { class: 'hub', x: center.x - 9, y: center.y - 9, width: 18, height: 18, rx: 3 }),
      ...nodes,
      // responsabile
      svg('circle', { class: 'face', cx: 325, cy: 47, r: 25 }),
      svg('circle', { class: 'eye', cx: 316, cy: 43, r: 3 }),
      svg('circle', { class: 'eye', cx: 334, cy: 43, r: 3 }),
      brows, mouth);
    const node = el('div', { class: 'scene' }, picture, status);
    return {
      node,
      set(stage) {
        const s = sceneFor(stage);
        node.className = `scene rack-${s.rack}${s.alarm ? ' alarm' : ''}${s.hot ? ' hot' : ''}`;
        mouth.setAttribute('d', FACE[s.npc].mouth);
        brows.setAttribute('d', FACE[s.npc].brows);
        status.textContent = t.status[s.rack];
      },
    };
  }

  // Battuta del responsabile.
  const npcSay = text => el('div', { class: 'npc' }, el('strong', {}, t.npcName), el('p', {}, text));

  // Domanda a scelta: ogni risposta mostra la sua spiegazione; la giusta mostra il pulsante per andare avanti.
  // explain(i) → testo da mostrare; onRight() → elementi in più da mostrare dopo la risposta giusta.
  // Le risposte sono mescolate ogni volta che la domanda viene mostrata, cioè a ogni partita:
  // la lettera (A, B, C…) segue la posizione, la risposta giusta resta quella di data.js.
  function quiz({ question, options, isRight, explain, onRight = () => [], nextLabel, next }) {
    const feedback = el('div', { class: 'feedback', 'aria-live': 'polite' });
    const order = shuffledOrder(options.length);
    const buttons = order.map((i, pos) => button(`${LETTERS[pos]}. ${options[i]}`, () => {
      const ok = isRight(i);
      feedback.replaceChildren(el('p', { class: ok ? 'ok' : 'ko' }, `${ok ? '✓' : '✗'} ${explain(i, ok)}`));
      if (!ok) return;
      buttons.forEach(b => { b.disabled = true; });
      buttons[pos].classList.add('chosen');
      const go = button(nextLabel, next, { class: 'primary' });
      feedback.append(...onRight(), go);
      mark();
      go.focus();
    }, { class: 'option' }));
    return [...(question ? [el('h3', {}, question)] : []), el('div', { class: 'options' }, ...buttons), feedback];
  }

  const actions = (...buttons) => el('div', { class: 'actions' }, ...buttons);
  const skip = () => (done ? [button(t.skip, traffic)] : []);

  // ----- Fase 1: tutorial, al massimo 3 schermate -----
  const intro = () => show('intro',
    npcSay(`${fill(t.greeting, { nick })} ${t.intro}`),
    actions(button(t.askBotnet, botnetInfo), button(t.next, ipInfo, { class: 'primary' }), ...skip()));

  // Risposta alla domanda facoltativa: si torna al dialogo iniziale.
  const botnetInfo = () => show('intro',
    npcSay(t.botnet),
    actions(button(t.back, intro, { class: 'primary' }), ...skip()));

  const ipInfo = () => show('intro',
    npcSay(t.ipTerms),
    actions(button(t.toStation1, traffic, { class: 'primary' })));

  // ----- Fase 2: postazione 1, traffico -----
  function chart() {
    const W = 300, H = 96, X = 46, Y = 12;
    const pts = chartPoints(TRAFFIC_HISTORY, W, H).map(p => ({ x: X + p.x, y: Y + p.y }));
    const last = pts.at(-1);
    return el('figure', { class: 'chart' },
      svg('svg', { viewBox: '0 0 360 140', role: 'img', 'aria-label': t.chart.caption },
        svg('line', { class: 'axis', x1: X, y1: Y, x2: X, y2: Y + H }),
        svg('line', { class: 'axis', x1: X, y1: Y + H, x2: X + W, y2: Y + H }),
        svg('text', { x: X - 6, y: Y + 4, 'text-anchor': 'end' }, String(Math.max(...TRAFFIC_HISTORY))),
        svg('text', { x: X - 6, y: Y + H + 4, 'text-anchor': 'end' }, '0'),
        svg('text', { x: X, y: Y + H + 22 }, t.chart.start),
        svg('text', { x: X + W, y: Y + H + 22, 'text-anchor': 'end' }, t.chart.now),
        svg('polyline', { class: 'series', points: pts.map(p => `${p.x},${p.y}`).join(' ') }),
        svg('circle', { class: 'peak', cx: last.x, cy: last.y, r: 4 }),
        svg('text', { class: 'peak-label', x: last.x - 8, y: last.y + 14, 'text-anchor': 'end' }, `▲ ${t.chart.peak}`)),
      el('figcaption', {}, t.chart.caption));
  }

  function traffic() {
    const table = el('table', {},
      el('caption', {}, t.trafficCaption),
      el('thead', {}, el('tr', {}, ...t.trafficCols.map(c => el('th', { scope: 'col' }, c)))),
      el('tbody', {}, ...DEVICES.map(d => el('tr', {},
        el('td', {}, d.ip), el('td', {}, SERVER_IP), el('td', {}, PROTOCOL), el('td', { class: 'num' }, String(d.rps))))));
    show('traffic',
      el('h3', {}, t.trafficTitle),
      chart(),
      el('div', { class: 'table-wrap' }, table),
      el('p', { class: 'note' }, fill(t.normal, NORMAL)),
      ...quiz({
        question: t.trafficQ,
        options: t.trafficOptions,
        isRight: isTrafficCorrect,
        explain: (i, ok) => (ok ? t.trafficRight : t.trafficHint),
        onRight: () => [npcSay(t.trafficNpc)],
        nextLabel: t.toStation2,
        next: devices,
      }));
  }

  // ----- Fase 3: postazione 2, dispositivi -----
  function devices() {
    const selected = new Set();
    const feedback = el('div', { class: 'feedback', 'aria-live': 'polite' });
    const items = DEVICES.map(d => {
      const info = t.devices[d.id];
      const box = el('span', { class: 'check', 'aria-hidden': 'true' }, '☐');
      const state = el('span', { class: 'state' });
      const field = (label, value) => el('div', {}, el('dt', {}, label), el('dd', {}, value));
      const item = button('', () => toggle(d.id), { class: 'device', 'aria-pressed': 'false' });
      item.append(
        el('span', { class: 'device-head' }, box,
          el('span', { class: 'device-name' }, `${info.name} · ${fill(t.zone, { z: d.zone })} · ${d.ip}`), state),
        el('dl', {},
          field(t.deviceCols.rps, String(d.rps)),
          field(t.deviceCols.hours, info.hours),
          field(t.deviceCols.interval, info.interval),
          field(t.deviceCols.links, fill(info.links, { cnc: CNC_IP }))));
      item.update = () => {
        const on = selected.has(d.id);
        item.setAttribute('aria-pressed', String(on));
        box.textContent = on ? '☑' : '☐';
        state.textContent = on ? `· ${t.selected}` : '';
      };
      return item;
    });
    const toggle = id => {
      if (selected.has(id)) selected.delete(id); else selected.add(id);
      items.forEach(i => i.update());
      feedback.replaceChildren();
    };
    const list = el('div', { class: 'devices' }, ...items);
    // Frecce per scorrere, E per selezionare (Spazio e Invio funzionano già sui pulsanti).
    list.addEventListener('keydown', e => {
      const i = items.indexOf(document.activeElement);
      if (i < 0 || items[i].disabled) return;
      if (e.code === 'ArrowDown' || e.code === 'ArrowRight') { e.preventDefault(); items[Math.min(i + 1, items.length - 1)].focus(); }
      else if (e.code === 'ArrowUp' || e.code === 'ArrowLeft') { e.preventDefault(); items[Math.max(i - 1, 0)].focus(); }
      else if (e.code === 'KeyE' && !e.repeat) { e.preventDefault(); toggle(DEVICES[i].id); }
    });
    const verify = button(t.verify, () => {
      const { result, device } = evaluateSelection([...selected]);
      if (result !== 'correct') {
        const who = result === 'regular' ? `${t.devices[device].name} · ${fill(t.zone, { z: DEVICES.find(d => d.id === device).zone })}: ` : '';
        feedback.replaceChildren(el('p', { class: 'ko' }, `✗ ${who}${t.selection[result]}`));
        return;
      }
      items.forEach(i => { i.disabled = true; });
      verify.disabled = true;
      const go = button(t.toStation3, defense, { class: 'primary' });
      feedback.replaceChildren(
        el('p', { class: 'ok' }, `✓ ${t.selection.correct}`),
        npcSay(fill(t.cncNote, { cnc: CNC_IP })),
        go);
      mark();
      go.focus();
    }, { class: 'primary' });
    show('devices', el('h3', {}, t.devicesTitle), el('p', { class: 'note' }, t.devicesHelp), list, actions(verify), feedback);
    items.forEach(i => i.update());
  }

  // ----- Fase 4: postazione 3, contromisure -----
  const defense = () => show('defense',
    el('h3', {}, t.defenseTitle),
    npcSay(t.defenseNpc),
    ...quiz({
      question: t.defenseQ,
      options: t.defenseOptions,
      isRight: isDefenseCorrect,
      explain: i => t.defenseExplain[i],
      onRight: () => { scene.set('match'); return []; },
      nextLabel: t.toMatch,
      next: match,
    }));

  function match() {
    const matched = [];
    let chosen = null;
    const feedback = el('div', { class: 'feedback', 'aria-live': 'polite' });
    const learned = el('ul', { class: 'learned' });
    const tech = Object.fromEntries(TECHNIQUES.map(id => [id, button(t.techniques[id], () => pick(id), { class: 'option', 'aria-pressed': 'false' })]));
    const fns = Object.fromEntries(FUNCTION_ORDER.map(id => [id, button(t.functions[id], () => pair(id), { class: 'option' })]));
    const pick = id => {
      chosen = id;
      for (const [k, b] of Object.entries(tech)) b.setAttribute('aria-pressed', String(k === id));
      feedback.replaceChildren();
    };
    const pair = fn => {
      if (!chosen) { feedback.replaceChildren(el('p', { class: 'ko' }, `✗ ${t.matchPickTech}`)); return; }
      const id = chosen;
      chosen = null;
      tech[id].setAttribute('aria-pressed', 'false');
      if (!matches(id, fn)) { feedback.replaceChildren(el('p', { class: 'ko' }, `✗ ${t.matchHint[id]}`)); return; }
      matched.push(id);
      for (const b of [tech[id], fns[fn]]) { b.disabled = true; b.classList.add('chosen'); b.prepend('✓ '); }
      learned.append(el('li', {}, el('strong', {}, `${t.techniques[id]}: `), t.matchExplain[id]));
      feedback.replaceChildren();
      // Il pulsante appena disattivato perde il focus: lo porto sulla prossima tecnica, così resta nella finestra.
      if (!allMatched(matched)) { tech[TECHNIQUES.find(k => !matched.includes(k))].focus(); return; }
      scene.set('cleanup');
      const go = button(t.toCleanup, cleanup, { class: 'primary' });
      feedback.replaceChildren(el('p', { class: 'ok' }, `✓ ${t.matchDone}`), go);
      mark();
      go.focus();
    };
    show('match',
      el('h3', {}, t.matchTitle),
      el('p', { class: 'note' }, t.matchHelp),
      el('div', { class: 'match' },
        el('div', { class: 'column', role: 'group', 'aria-label': t.techLabel }, el('h4', {}, t.techLabel), ...Object.values(tech)),
        el('div', { class: 'column', role: 'group', 'aria-label': t.fnLabel }, el('h4', {}, t.fnLabel), ...Object.values(fns))),
      learned,
      feedback);
    scene.set('match');
  }

  // ----- Fase 5: bonifica -----
  const cleanup = () => show('cleanup',
    el('h3', {}, t.cleanupTitle),
    npcSay(t.cleanupNpc),
    ...quiz({
      question: '',
      options: t.cleanupOptions,
      isRight: isCleanupCorrect,
      explain: i => t.cleanupExplain[i],
      nextLabel: t.toEnd,
      next: ending,
    }));

  // ----- Conclusione -----
  const ending = () => show('end',
    el('div', { class: 'medal' },
      svg('svg', { viewBox: '0 0 80 100', role: 'img', 'aria-label': t.medalLabel },
        svg('path', { class: 'ribbon', d: 'M22 0 L40 34 L58 0 Z' }),
        svg('circle', { class: 'disc', cx: 40, cy: 62, r: 30 }),
        svg('circle', { class: 'disc-in', cx: 40, cy: 62, r: 22 }),
        svg('path', { class: 'net', d: 'M28 62 L40 50 L52 62 L40 74 Z M28 62 L52 62 M40 50 L40 74' })),
      el('h3', {}, t.medal)),
    npcSay(fill(t.endNpc, { nick })),
    actions(button(t.close, () => finish(true), { class: 'primary' })));

  intro();
}
