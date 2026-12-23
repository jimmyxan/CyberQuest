// Finestra dell'attività. Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// bh_dos è una dimostrazione animata, senza parti da giocare: qui c'è solo il lettore. I disegni sono in story.js.
import texts from './texts.js';
import { DURATION, FPS } from './data.js';
import { advance, captionAt, chapterAt, isOver, nextChapter, prevChapter, stillAt, STILLS } from './logic.js';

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

function start({ root, t, nick, finish, signal }) {
  const button = (cls, onclick, text) => el('button', { type: 'button', class: cls, onclick }, text);
  const canvas = el('canvas', { role: 'img', 'aria-label': t.canvas });
  const message = el('p', { class: 'message', role: 'status' }, t.loading);
  const spoken = el('p', { class: 'spoken', 'aria-live': 'polite' });
  const chapter = el('p', { class: 'chapter' });
  const fill = el('i');
  const prev = button('', () => go(-1), t.prev);
  const pause = button('', () => toggle(), t.pause);
  const next = button('primary', () => go(1), t.next);
  const again = button('', () => jump(0), t.again);
  const close = button('primary', () => { if (performance.now() - overAt > CLOSE_GUARD) finish(true); }, t.close);
  const controls = el('footer', {}, chapter, el('div', { class: 'progress', 'aria-hidden': 'true' }, fill), el('div', { class: 'buttons' }, prev, pause, next, again, close));
  const stage = el('div', { class: 'stage' }, canvas, message, spoken);
  controls.hidden = canvas.hidden = true;
  root.append(
    el('header', {}, el('div', {}, el('small', {}, t.place), el('h2', {}, t.title)), button('exit', () => finish(false), t.exit)),
    stage, controls);

  // Con "riduci movimento" niente animazione: un'immagine ferma per ogni sottotitolo.
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let story, time = still ? STILLS[0] : 0, paused = still, last = 0, overAt = 0, caption = -1, request = 0;
  const small = el('canvas', { width: W, height: H });
  const pen = small.getContext('2d');
  const image = pen.createImageData(W, H);
  const pixels = new Uint32Array(image.data.buffer);

  function paint() {
    const colours = story.render(time, !still);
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
    const over = isOver(time);
    if (over && !overAt) overAt = performance.now();
    if (!over) overAt = 0;
    const i = chapterAt(time);
    chapter.textContent = `${i + 1}/${t.chapters.length} · ${t.chapters[i]}`;
    fill.style.width = `${(time / DURATION) * 100}%`;
    pause.textContent = paused ? t.resume : t.pause;
    pause.hidden = still || over;
    next.hidden = over;
    again.hidden = close.hidden = !over;
    const k = captionAt(time);
    if (k !== caption) {
      caption = k;
      const lines = k < 0 ? [] : [...(k === t.scene.captions.length - 1 ? t.scene.summary.flat() : []), ...t.scene.captions[k]];
      if (lines.length) spoken.textContent = lines.join(' ').replace('{nick}', nick);
    }
    // Un pulsante che sparisce perde il focus: va ripreso, o i tasti arriverebbero al motore.
    if (!root.contains(document.activeElement) || document.activeElement.hidden) (over ? close : root).focus();
  }

  function jump(to) {
    if (!story) return;
    time = to;
    if (!still) paused = false;
    paint();
    update();
  }
  function go(step) {
    if (still) jump(STILLS[Math.max(0, Math.min(STILLS.length - 1, stillAt(time) + step))]);
    else jump(step > 0 ? nextChapter(time) : prevChapter(time));
  }
  function toggle() {
    if (!story || still || isOver(time)) return;
    paused = !paused;
    update();
  }

  function tick(now) {
    request = requestAnimationFrame(tick);
    const dt = (now - last) / 1000;
    if (dt < 1 / FPS - 0.004) return;
    last = now;
    if (paused || isOver(time)) return;
    time = advance(time, Math.min(dt, MAX_STEP), paused);
    paint();
    update();
  }

  canvas.addEventListener('click', toggle);
  root.addEventListener('keydown', e => {
    if (e.code === 'ArrowRight') { if (!isOver(time)) go(1); }
    else if (e.code === 'ArrowLeft') go(-1);
    else if (e.code === 'Space' && !e.repeat && e.target.tagName !== 'BUTTON') toggle();
    else return;
    e.preventDefault();
  });
  addEventListener('resize', resize, { signal });
  signal.addEventListener('abort', () => cancelAnimationFrame(request));

  // I disegni si caricano solo quando l'attività parte: la preparazione dura una frazione di secondo.
  import('./story.js').then(({ creaStoria }) => {
    if (signal.aborted) return;
    story = creaStoria(t.scene, nick);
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
