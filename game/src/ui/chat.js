// Chat con Ada, l'assistente AI (docs/chatbot_ada.md): app del telefono, pulsante «Chiedi ad Ada» dei minigiochi e Ada a White Hat.
// I pulsanti danno aiuti già scritti (data/hints.js): subito, gratis, anche senza rete. Le domande scritte vanno all'AI
// (POST /api/chat); se non risponde, Ada lo dice e i pulsanti restano. La conversazione sta solo in memoria.
import { ctx } from '../context.js';
import { HINTS } from '../data/hints.js';
import { el, fillTexts } from './dom.js';
import { nextUp } from './quest.js';
import { storyGoal } from '../scenes/story.js';

const MAX_LEN = 500;             // come MAX.question in api/chat.mjs
const HISTORY = 7;               // messaggi mandati all'AI, domanda compresa
const TIMEOUT_MS = 15_000;
const messages = [];             // { role: 'user' | 'ada', text, activity, local: true = avviso }; all'AI vanno solo quelli della sfida in corso
const given = {};                // id attività -> indizi già dati
let draft = '', waiting = false;
let log, quick;                  // elementi della schermata aperta
const t = (k, v) => ctx.t(k, v);

const bubble = m => el('div', { class: `msg ${m.role}` }, el('b', { class: 'who' }, m.role === 'ada' ? t('ada.name') : ctx.save.nick), m.text);
function add(role, text, local = false) {
  const m = { role, text, local, activity: ctx.activity };
  messages.push(m);
  show(bubble(m));
}
function show(node) {
  log.append(node);
  log.scrollTop = log.scrollHeight;
}

// Domanda con risposta già scritta.
function ask(question, answer) {
  if (waiting) return;
  add('user', question);
  add('ada', answer);
  ctx.emit('chat');
}

function questions() {
  const id = ctx.activity, H = HINTS[id]?.[ctx.language];
  if (!H) {
    const goal = storyGoal(), next = nextUp();
    return [
      ['ada.q.next', () => (goal ? t('ada.story', { goal: t(goal) }) : next ? t('ada.next', { title: t(`act.${next}`), where: HINTS[next]?.[ctx.language][0] ?? '' }) : t('ada.none'))],
      ['ada.q.game', () => t('ada.game')],
    ];
  }
  const n = given[id] ?? 0;
  return [
    ['ada.q.goal', () => H[1]],
    n < 2 && ['ada.q.hint', () => { given[id] = n + 1; return H[2 + n]; }],
    n > 0 && ['ada.q.solution', () => H[4]],               // la soluzione solo dopo un indizio
  ].filter(Boolean);
}

function fillQuick() {
  quick.replaceChildren(...questions().map(([key, answer]) => el('button', { type: 'button', class: 'pill', onclick: () => {
    if (waiting) return;
    ask(t(key), answer());
    fillQuick();
    quick.querySelector('button').focus();
  } }, t(key))));
}

async function send(text) {
  add('user', text);
  ctx.emit('chat');
  waiting = true;
  const dots = el('div', { class: 'msg ada wait' }, t('ada.wait'));
  show(dots);
  const { answer, error } = await fetchAnswer();
  waiting = false;
  dots.remove();
  document.querySelector('#phone .msg.wait')?.remove();     // schermata ridisegnata nel frattempo
  if (answer) add('ada', answer); else add('ada', t(error === 'limit' ? 'ada.limit' : 'ada.off'), true);
}

async function fetchAnswer() {
  try {
    const r = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(TIMEOUT_MS),
      body: JSON.stringify({ lang: ctx.language, activity: ctx.activity, village: ctx.scene?.village, done: Object.keys(ctx.save.act).filter(id => ctx.save.act[id]),
        messages: messages.filter(m => !m.local && m.activity === ctx.activity).slice(-HISTORY).map(({ role, text }) => ({ role, text })) }) });
    const d = await r.json();
    return { answer: typeof d.text === 'string' ? d.text : null, error: d.error };
  } catch { return {}; }                                    // senza rete, o in locale con serve.py
}

// Schermata del telefono (ui/phone.js, VIEWS). close: chiude il telefono con Esc anche mentre si scrive.
export function chatView(close) {
  const input = el('input', { type: 'text', maxlength: MAX_LEN, autocomplete: 'off', enterkeyhint: 'send', 'data-t-aria': 'ada.write', placeholder: t('ada.write'),
    oninput: e => { draft = e.target.value; }, onkeydown: e => { if (e.key === 'Escape') close(); } });
  input.value = draft;
  log = el('div', { class: 'log', role: 'log', tabindex: '0', 'aria-label': t('ada.name') },
    el('p', { class: 'ainote' }, el('span', { class: 'tag' }, 'AI'), ` ${t('ada.note')}`),
    bubble({ role: 'ada', text: t(ctx.activity ? 'ada.hello.activity' : 'ada.hello', { title: ctx.activity ? t(`act.${ctx.activity}`) : '' }) }),
    ...messages.map(bubble), waiting && el('div', { class: 'msg ada wait' }, t('ada.wait')));
  quick = el('div', { class: 'choices' });
  fillQuick();
  const view = el('div', { class: 'chat' }, log, quick, el('form', { onsubmit: e => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text || waiting) return;
    input.value = draft = '';
    send(text);
  } }, input, el('button', { class: 'pill', 'data-t-aria': 'ada.send' }, '➤')));
  fillTexts(view);
  requestAnimationFrame(() => { log.scrollTop = messages.length ? log.scrollHeight : 0; });
  return view;
}
