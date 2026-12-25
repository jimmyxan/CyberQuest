// Finestra di dialogo: nome, volto e battute una alla volta.
import { ctx } from '../context.js';
import { $ } from './dom.js';

let lines = [], index = 0, done = null;

// Disegna il volto di un personaggio: img = immagine del foglio, cfg = CHARACTERS[nome][scala], frame = colonna nella prima riga (stillFrame).
export function drawFace(canvas, img, cfg, frame) {
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.drawImage(img, frame * cfg.frameWidth + cfg.face.x, cfg.face.y, cfg.face.w, cfg.face.h, 0, 0, canvas.width, canvas.height);
}

const show = () => { $('dialog').querySelector('.text').textContent = lines[index]; };

// face: { img, cfg, frame } oppure null. Ritorna una Promise risolta alla fine del dialogo.
export function say({ name = '', lines: l, face = null }) {
  if (done) close();
  const root = $('dialog');
  lines = l.length ? l : [''];
  index = 0;
  root.querySelector('.name').textContent = name;
  root.querySelector('.name').hidden = !name;
  const canvas = root.querySelector('.face');
  canvas.hidden = !face;
  if (face) drawFace(canvas, face.img, face.cfg, face.frame);
  show();
  root.hidden = false;
  ctx.open('dialog');
  return new Promise(r => { done = r; });
}

export function next() {
  if (++index < lines.length) show();
  else close();
}

export function close() {
  $('dialog').hidden = true;
  ctx.close('dialog');
  const r = done;
  done = null;
  r?.();
}

export function initDialog() {
  $('dialog').addEventListener('click', next);
}
