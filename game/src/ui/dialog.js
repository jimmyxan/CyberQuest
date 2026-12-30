// Finestra di dialogo: nome, volto e battute una alla volta; con `choices`, pulsanti di risposta sull'ultima.
// Con `voice` chi parla scrive in tempo reale, farfugliando (logic/sound.js): il primo Spazio, Invio, E, clic o tocco mostra subito tutta la
// battuta, il secondo passa alla prossima. Cartelli e racconto, senza `voice`, compaiono interi.
import { ctx } from '../context.js';
import { $, el } from './dom.js';
import { mumble } from './audio.js';
import { speech } from '../logic/sound.js';

let lines = [], index = 0, done = null, choices = null, voice = null;
let typing = 0;                  // requestAnimationFrame della battuta che si sta scrivendo, 0 = battuta intera
let hush = () => {};             // ferma la voce

// Disegna il volto di un personaggio: img = immagine del foglio, cfg = CHARACTERS[nome][scala], frame = colonna nella prima riga (stillFrame).
export function drawFace(canvas, img, cfg, frame) {
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.drawImage(img, frame * cfg.frameWidth + cfg.face.x, cfg.face.y, cfg.face.w, cfg.face.h, 0, 0, canvas.width, canvas.height);
}

// I primi n caratteri della battuta; gli altri occupano già il loro posto, così le parole non saltano da una riga all'altra.
function reveal(n) {
  const [seen, rest] = $('dialog').querySelector('.text').children;
  seen.textContent = lines[index].slice(0, n);
  rest.textContent = lines[index].slice(n);
}

function show() {
  $('dialog').querySelector('.live').textContent = lines[index];        // lettori di schermo: la battuta intera, una volta
  $('dialog').querySelector('.choices').replaceChildren();
  $('dialog').querySelector('.next').hidden = false;
  if (!voice) return finish();
  const steps = speech(lines[index]), t0 = performance.now();
  let i = 0, talking = false;
  reveal(0);
  const tick = now => {
    const from = i;
    while (i < steps.length && steps[i].t <= now - t0) i++;
    if (i > from) {
      const { n, talk } = steps[i - 1];
      reveal(n);
      if (talk !== talking) {
        talking = talk;
        if (talk) hush = mumble(voice);
        else hush(true);
      }
    }
    if (i === steps.length) return finish(true);
    typing = requestAnimationFrame(tick);
  };
  typing = requestAnimationFrame(tick);
}

// soft: la battuta è finita da sola, la voce si spegne piano; altrimenti tace subito.
function stopTyping(soft) {
  cancelAnimationFrame(typing);
  typing = 0;
  hush(soft);
  hush = () => {};
}

// Battuta intera, con le risposte se è l'ultima.
function finish(soft) {
  stopTyping(soft);
  reveal(lines[index].length);
  const root = $('dialog'), ask = choices && index === lines.length - 1;
  root.querySelector('.next').hidden = !!ask;
  if (!ask) return;
  root.querySelector('.choices').replaceChildren(...choices.map((c, i) => el('button', { type: 'button', onclick: e => { e.stopPropagation(); close(i); } }, c)));
  root.querySelector('.choices button').focus();
}

// face: { img, cfg, frame } oppure null. Ritorna una Promise risolta alla fine del dialogo, con il numero della risposta scelta
// (undefined senza `choices`, o se il dialogo si chiude con Esc). voice: { g: 'f' | 'm' | 'n' (il giocatore), id: nome }, null = testo senza voce.
export function say({ name = '', lines: l, face = null, choices: c = null, voice: v = null }) {
  if (done) close();
  const root = $('dialog');
  lines = l.length ? l : [''];
  index = 0;
  choices = c;
  voice = v;
  root.querySelector('.name').textContent = name;
  root.querySelector('.name').hidden = !name;
  const canvas = root.querySelector('.face');
  canvas.hidden = !face;
  if (face) drawFace(canvas, face.img, face.cfg, face.frame);
  root.hidden = false;
  show();                                  // dopo: un pulsante nascosto non prende il focus
  ctx.open('dialog');
  return new Promise(r => { done = r; });
}

export function next() {
  if (typing) return finish();
  if (choices && index === lines.length - 1) { $('dialog').querySelector('.choices button:focus')?.click(); return; }
  if (++index < lines.length) show();
  else close();
}

export function close(picked) {
  stopTyping();
  $('dialog').hidden = true;
  ctx.close('dialog');
  const r = done;
  done = null;
  r?.(picked);
}

export function initDialog() {
  $('dialog').addEventListener('click', next);
}
