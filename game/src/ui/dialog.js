// Finestra di dialogo: nome, volto e battute una alla volta; con `choices`, pulsanti di risposta sull'ultima.
import { ctx } from '../context.js';
import { $, el } from './dom.js';

let lines = [], index = 0, done = null, choices = null;

// Disegna il volto di un personaggio: img = immagine del foglio, cfg = CHARACTERS[nome][scala], frame = colonna nella prima riga (stillFrame).
export function drawFace(canvas, img, cfg, frame) {
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.drawImage(img, frame * cfg.frameWidth + cfg.face.x, cfg.face.y, cfg.face.w, cfg.face.h, 0, 0, canvas.width, canvas.height);
}

function show() {
  const root = $('dialog'), ask = choices && index === lines.length - 1;
  root.querySelector('.text').textContent = lines[index];
  root.querySelector('.next').hidden = !!ask;
  root.querySelector('.choices').replaceChildren(...(ask ? choices.map((c, i) => el('button', { type: 'button', onclick: e => { e.stopPropagation(); close(i); } }, c)) : []));
  if (ask) root.querySelector('.choices button').focus();
}

// face: { img, cfg, frame } oppure null. Ritorna una Promise risolta alla fine del dialogo, con il numero della risposta scelta
// (undefined senza `choices`, o se il dialogo si chiude con Esc).
export function say({ name = '', lines: l, face = null, choices: c = null }) {
  if (done) close();
  const root = $('dialog');
  lines = l.length ? l : [''];
  index = 0;
  choices = c;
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
  if (choices && index === lines.length - 1) { $('dialog').querySelector('.choices button:focus')?.click(); return; }
  if (++index < lines.length) show();
  else close();
}

export function close(picked) {
  $('dialog').hidden = true;
  ctx.close('dialog');
  const r = done;
  done = null;
  r?.(picked);
}

export function initDialog() {
  $('dialog').addEventListener('click', next);
}
