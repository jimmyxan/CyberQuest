// Oggetti animati delle mappe (CLAUDE.md §8.3; tipi in MAP_ANIMS, config/animations.config.js). Se l'immagine non si è
// caricata non si fa niente: resta il disegno fermo della mappa.
import { TILE } from '../config/assets.config.js';
import { MAP_ANIMS, TILE_ANIMS, FX } from '../config/animations.config.js';
import { LAYER_DEPTH, charDepth } from '../config/game.config.js';
import { objectLayer, prop } from '../logic/tiled.js';
import { snapshot } from './doors.js';

const DARK = 0x0b0d1c;
export const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Disegni animati usati da una mappa (oggetti e uccelli): si caricano solo le loro immagini.
export const animSheets = mapData => [...new Set(objectLayer(mapData, 'objects').map(o => MAP_ANIMS[prop(o, 'kind')] ?? FX[prop(o, 'kind')]))].filter(a => a?.image);

// Mette il disegno animato al posto delle tile del rettangolo r (px). Ritorna lo sprite, fermo sul primo fotogramma, o null.
// Sta in profondità come i personaggi: chi è più in basso gli passa davanti, chi è più in alto dietro.
export function addObject(scene, kind, r) {
  const { image, w, h, dx, base, frames } = MAP_ANIMS[kind];
  if (!scene.textures.exists(image)) return null;
  const tx = Math.round(r.x / TILE), ty = Math.round(r.y / TILE), tw = Math.round(r.w / TILE), th = Math.round(r.h / TILE);
  // Le tile restano nei dati (minimappa, tile rotte e ridisegnate), ma non si vedono.
  const hide = (layer, x, y, cols, rows) => scene.layers[layer]?.forEachTile(t => { if (t.index >= 0) t.setVisible(false); }, null, x, y, cols, rows);
  hide('above', tx, ty, tw, th - base.h);
  hide('decor', tx + base.x, ty + th - base.h, base.w, base.h);
  return scene.add.sprite(r.x + dx + w / 2, r.y + r.h, image, frames[0]).setOrigin(0.5, 1).setDepth(charDepth(r.y + r.h, scene.H));
}

// Oggetto `anim`: si muove sempre, partendo da un punto a caso; fermo con «riduci movimento».
export function addAnim(scene, kind, r) {
  const s = addObject(scene, kind, r), { image, frames, frameRate } = MAP_ANIMS[kind];
  if (!s || calm.matches) return;
  if (!scene.anims.exists(image)) scene.anims.create({ key: image, frames: scene.anims.generateFrameNumbers(image, { frames }), frameRate, repeat: -1 });
  s.play({ key: image, startFrame: Math.floor(Math.random() * frames.length) });
}

// Oggetto `anim` senza immagine (TILE_ANIMS): si muovono copie delle sue tile, o le scuriscono a ritmo lento. Con «riduci movimento» resta com'è.
export function addTileAnim(scene, kind, r) {
  if (calm.matches) return;
  const { hover, dim, ms, layers = ['decor', 'walls', 'furniture', 'above'] } = TILE_ANIMS[kind], half = ms / 2 * (0.85 + Math.random() * 0.3);
  const sway = { duration: half, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: Math.random() * half };
  for (const layer of layers) {
    if (!scene.layers[layer]) continue;
    const tiles = scene.map.getTilesWithin(r.x / TILE, r.y / TILE, r.w / TILE, r.h / TILE, { isNotEmpty: true }, layer) ?? [];
    if (!tiles.length) continue;
    const key = `tiles_${layer}_${r.x}_${r.y}`, tex = snapshot(scene, r, key, l => l === layer);
    if (dim) onlyBright(tex, r);
    const img = scene.add.image(r.x, r.y, key).setOrigin(0).setDepth(LAYER_DEPTH[layer] + 0.5);
    if (dim) scene.tweens.add({ targets: img.setTintFill(DARK).setAlpha(0), alpha: dim, ...sway });
    else {
      tiles.forEach(t => t.setVisible(false));
      scene.tweens.add({ targets: img, y: r.y - hover, ...sway });
      scene.tweens.add({ targets: img, x: r.x + hover, ...sway, duration: half * 1.7 });
    }
  }
}

// Lascia solo i colori accesi: così pulsa la scritta al neon e non il muro dietro.
function onlyBright(tex, { w, h }) {
  const g = tex.getContext(), im = g.getImageData(0, 0, w, h), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    const max = Math.max(d[i], d[i + 1], d[i + 2]);
    if (max < 150 || max - Math.min(d[i], d[i + 1], d[i + 2]) < 50) d[i + 3] = 0;
  }
  g.putImageData(im, 0, 0);
  tex.refresh();
}

// Sbarra (`gate` con `kind`): un passo verso aperta o chiusa. g = { s, kind, pos }, pos = posizione in `frames`. true se è alzata almeno a metà.
export function moveBarrier(g, open, dt) {
  const { frames, frameRate } = MAP_ANIMS[g.kind], last = frames.length - 1, step = calm.matches ? last : dt / 1000 * frameRate;
  g.pos = Math.max(0, Math.min(last, g.pos + (open ? step : -step)));
  g.s.setFrame(frames[Math.round(g.pos)]);
  return g.pos >= last / 2;
}
