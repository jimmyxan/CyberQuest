// Finestra dell'attività. Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// bh_mitm è una dimostrazione animata, dal video "Man in the middle": ogni scena si ferma sulla sua frase e va avanti quando lo decide il giocatore.
// Qui ci sono solo la finestra e i comandi; le regole dei passi sono in logic.js. I disegni sono in story.js.
import texts from './texts.js';
import { FPS, STEPS } from './data.js';
import { advance, back, forward, forwardStill, isOver, isWaiting, newShow, replay, restart, saying } from './logic.js';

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

// ---------- la dimostrazione ----------
const W = 480, H = 270;          // risoluzione dei disegni: si ingrandiscono a pixel interi
const MAX_STEP = 0.25;           // se un fotogramma tarda (scheda in secondo piano), la storia non salta
const CLOSE_GUARD = 700;         // ms in cui "Torna al gioco" ignora i clic, per chi sta premendo Avanti in fretta

function start({ root, t, finish, signal }) {
  const button = (cls, onclick, text) => el('button', { type: 'button', class: cls, onclick }, text);
  const canvas = el('canvas', { role: 'img', 'aria-label': t.canvas });
  const message = el('p', { class: 'message', role: 'status' }, t.loading);
  const spoken = el('p', { class: 'spoken', 'aria-live': 'polite' });
  const chapter = el('p', { class: 'chapter' });
  const fill = el('i');
  const prev = button('', () => jump(back(show)), t.prev);
  const redo = button('', () => jump(replay(show)), t.replay);
  const next = button('next', () => ahead(), t.next);
  const again = button('', () => jump(still ? { ...newShow(), time: STEPS[0].stop } : restart(show)), t.again);
  const close = button('primary', () => { if (performance.now() - overAt > CLOSE_GUARD) finish(true); }, t.close);
  const controls = el('footer', {}, chapter, el('div', { class: 'progress', 'aria-hidden': 'true' }, fill), el('div', { class: 'buttons' }, prev, redo, again, next, close));
  const stage = el('div', { class: 'stage' }, canvas, message, spoken);
  controls.hidden = canvas.hidden = true;
  root.append(
    el('header', {}, el('div', {}, el('small', {}, t.place), el('h2', {}, t.title)), button('exit', () => finish(false), t.exit)),
    stage, controls);

  // Con "riduci movimento" niente animazione: solo l'immagine finale di ogni passo.
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let show = still ? { ...newShow(), time: STEPS[0].stop } : newShow();
  let story, last = 0, overAt = 0, told = -1, request = 0;
  const small = el('canvas', { width: W, height: H });
  const pen = small.getContext('2d');
  const image = pen.createImageData(W, H);
  const pixels = new Uint32Array(image.data.buffer);

  function paint() {
    const colours = story.render(still ? { ...show, cut: Infinity } : show);
    for (let i = 0; i < pixels.length; i++) {
      const c = colours[i];
      pixels[i] = 0xff000000 | ((c & 255) << 16) | (c & 0xff00) | (c >> 16);
    }
    pen.putImageData(image, 0, 0);
    const big = canvas.getContext('2d');
    big.imageSmoothingEnabled = false;
    big.drawImage(small, 0, 0, canvas.width, canvas.height);
  }

  // Ingrandimento intero, poi il CSS riduce alla misura giusta: i pixel restano tutti uguali.
  function resize() {
    const box = stage.getBoundingClientRect();
    const scale = Math.min(box.width / W, box.height / H) * devicePixelRatio;
    const k = Math.max(1, Math.min(6, Math.ceil(scale)));
    if (canvas.width !== W * k) { canvas.width = W * k; canvas.height = H * k; }
    if (story) paint();
  }

  function update() {
    const over = isOver(show);
    const ended = over && !overAt;
    if (ended) overAt = performance.now();
    if (!over) overAt = 0;
    chapter.textContent = `${show.step + 1}/${STEPS.length} · ${t.chapters[STEPS[show.step].chapter]}`;
    fill.style.width = `${((show.step + 1) / STEPS.length) * 100}%`;
    prev.disabled = show.step === 0;
    redo.hidden = still || over;
    next.hidden = over;
    next.classList.toggle('primary', isWaiting(show));   // si accende quando la scena aspetta il giocatore
    again.hidden = close.hidden = !over;
    if (show.step !== told && saying(show) >= 0) {
      told = show.step;
      const lines = [...(told === STEPS.length - 1 ? t.scene.summary.flat() : []), ...t.scene.captions[told]];
      spoken.textContent = lines.join(' ');
    }
    // Un pulsante che sparisce o si spegne perde il focus: va ripreso, o i tasti arriverebbero al motore.
    // Se invece è in un'altra finestra (la chat di aiuto), va lasciato lì.
    const active = document.activeElement;
    // Alla fine il focus va su "Torna al gioco", così basta Invio.
    if (ended || active === document.body || (root.contains(active) && (active.hidden || active.disabled))) (over ? close : root).focus();
  }

  function jump(to) {
    if (!story) return;
    show = to;
    paint();
    update();
  }
  const ahead = () => jump(still ? forwardStill(show) : forward(show));

  function tick(now) {
    request = requestAnimationFrame(tick);
    const dt = (now - last) / 1000;
    if (dt < 1 / FPS - 0.004) return;
    last = now;
    show = advance(show, Math.min(dt, MAX_STEP));
    paint();
    update();
  }

  canvas.addEventListener('click', ahead);
  root.addEventListener('keydown', e => {
    const onButton = e.target.tagName === 'BUTTON';
    if (e.code === 'ArrowRight' || (!onButton && ['Space', 'Enter', 'KeyE'].includes(e.code))) { if (!e.repeat) ahead(); }
    else if (e.code === 'ArrowLeft') { if (!e.repeat) jump(back(show)); }
    else return;
    e.preventDefault();
  });
  addEventListener('resize', resize, { signal });
  signal.addEventListener('abort', () => cancelAnimationFrame(request));

  // I disegni si caricano solo quando l'attività parte: la preparazione dura una frazione di secondo.
  import('./story.js').then(({ creaStoria }) => {
    if (signal.aborted) return;
    story = creaStoria(t.scene);
    message.hidden = true;
    canvas.hidden = controls.hidden = false;
    resize();
    update();
    if (!still) { last = performance.now(); request = requestAnimationFrame(tick); }
  }).catch(error => {
    if (signal.aborted) return;
    console.error(error);
    message.textContent = t.failed;
  });
}
