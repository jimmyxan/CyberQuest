// Armadio: cambia l'aspetto del personaggio (campo `skin` del salvataggio).
import { ctx } from '../context.js';
import { CHARACTERS, PLAYER_SKINS } from '../config/assets.config.js';
import { stillFrame } from '../config/animations.config.js';
import { drawFace } from './dialog.js';
import { $, el } from './dom.js';

const PREVIEW_SCALE = 48;

export function openWardrobe() {
  const root = $('wardrobe');
  const list = root.querySelector('.skins');
  list.replaceChildren(...PLAYER_SKINS.map((skin, i) => {
    const canvas = el('canvas', { width: 72, height: 72, 'aria-hidden': 'true' });
    const img = new Image();
    img.onload = () => drawFace(canvas, img, CHARACTERS[skin][PREVIEW_SCALE], stillFrame('down'));
    img.src = CHARACTERS[skin][PREVIEW_SCALE].path;
    const current = skin === ctx.save.skin;
    return el('button', { class: 'skin', 'aria-pressed': String(current), onclick: () => pick(skin) },
      canvas, el('span', {}, ctx.t('wardrobe.skin', { n: i + 1 })), current ? el('span', { class: 'tag' }, ctx.t('wardrobe.current')) : null);
  }));
  root.hidden = false;
  ctx.open('wardrobe');
  list.querySelector('button')?.focus();
}

function pick(skin) {
  ctx.save.skin = skin;
  ctx.persist();
  ctx.scene?.setSkin(skin);
  closeWardrobe();
}

export function closeWardrobe() {
  $('wardrobe').hidden = true;
  document.activeElement?.blur();
  ctx.close('wardrobe');
}

export function initWardrobe() {
  $('wardrobe').querySelector('.close').addEventListener('click', closeWardrobe);
}
