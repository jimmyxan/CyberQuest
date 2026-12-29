// Cosa si vede quando si colpisce qualcosa: l'albero trema, poi cade; il cespuglio va in foglie; il personaggio sconfitto
// finisce a terra e svanisce. I pack non hanno questi disegni: si copiano le tile della mappa e i loro colori.
import { TILE } from '../config/assets.config.js';
import { LAYER_DEPTH, BREAK, charDepth } from '../config/game.config.js';
import { plantParts } from '../logic/tiled.js';
import { snapshot } from './doors.js';
import { calm } from './objects.js';

const rand = (a, b) => a + Math.random() * (b - a);
const light = c => Math.min(255, Math.round(c * 1.3));         // foglie un po' più chiare: sul prato si devono vedere

// Quadratini che volano via e svaniscono: [{ x, y, color }].
function scatter(scene, points) {
  for (const { x, y, color } of points) {
    const bit = scene.add.rectangle(x, y, BREAK.bit, BREAK.bit, color).setDepth(LAYER_DEPTH.above + 0.6);
    scene.tweens.add({ targets: bit, x: x + rand(-TILE, TILE), y: y + rand(-0.4, 0.9) * TILE, angle: rand(-180, 180),
      duration: rand(600, 1100), ease: 'Quad.easeOut', alpha: { value: 0, ease: 'Cubic.easeIn' }, onComplete: () => bit.destroy() });
  }
}

// Copia della pianta b (`breakable`), da muovere al posto delle sue tile. bits(n, side): n punti presi dal disegno, con il loro
// colore (non i contorni scuri); side: 0 in piedi, 1 caduta a destra, -1 a sinistra.
function copyOf(scene, { p }) {
  const r = { x: p.tx * TILE, y: p.ty * TILE, w: p.tw * TILE, h: p.th * TILE }, key = `plant_${p.tx}_${p.ty}`;
  const tex = snapshot(scene, r, key, (l, y) => plantParts(p).some(q => q.layer === l && y >= q.y && y < q.y + q.h)), px = tex.getContext().getImageData(0, 0, r.w, r.h).data;
  const rootX = (p.cw > 0 ? p.cx + p.cw / 2 : r.x + r.w / 2) - r.x, x = r.x + rootX, y = r.y + r.h;
  const img = scene.add.image(x, y, key).setOrigin(rootX / r.w, 1).setDepth(charDepth(y, scene.H));
  const bits = (n, side = 0) => {
    const out = [];
    for (let i = 0; i < n * 20 && out.length < n; i++) {
      const u = Math.floor(rand(0, r.w)), v = Math.floor(rand(0, r.h)), k = (v * r.w + u) * 4, dx = u - rootX, dy = v - r.h;
      if (px[k + 3] > 200 && px[k + 1] > 90) out.push({ x: x + (side ? -dy * side : dx), y: y + (side ? dx * side : dy), color: light(px[k]) << 16 | light(px[k + 1]) << 8 | light(px[k + 2]) });
    }
    return out;
  };
  return { img, bits, x, remove: () => { img.destroy(); scene.textures.remove(key); } };
}

// Colpita ma ancora in piedi: trema e perde qualche foglia.
export function shakePlant(scene, b) {
  if (calm.matches) return;
  const { p } = b, copy = copyOf(scene, b);
  const show = on => plantParts(p).forEach(q => scene.layers[q.layer]?.forEachTile(t => { if (t.index >= 0) t.setVisible(on); }, null, p.tx, q.y, p.tw, q.h));
  show(false);
  scatter(scene, copy.bits(BREAK.hitBits));
  scene.tweens.add({ targets: copy.img, angle: { from: -BREAK.sway, to: BREAK.sway }, duration: 50, yoyo: true, repeat: 1,
    onComplete: () => { copy.remove(); show(true); } });
}

// Distrutta: un albero cade dalla parte opposta a chi colpisce (fromX), un cespuglio va subito in foglie. Va chiamata prima di
// cancellare le tile.
export function fellPlant(scene, b, fromX) {
  const copy = copyOf(scene, b), side = fromX > copy.x ? -1 : 1;
  const fade = delay => scene.tweens.add({ targets: copy.img, alpha: 0, delay, duration: 300, onComplete: copy.remove });
  if (calm.matches) return void fade(0);
  if (b.p.th === 1) { scatter(scene, copy.bits(BREAK.bits)); copy.remove(); return; }
  scene.tweens.add({ targets: copy.img, angle: 90 * side, duration: BREAK.fallMs, ease: 'Quad.easeIn', onComplete: () => {
    scene.cameras.main.shake(120, 0.003);
    scatter(scene, copy.bits(BREAK.bits * 2, side));
    fade(150);
  } });
}

// Personaggio sconfitto: cade dalla parte opposta a chi colpisce, resta a terra un momento e svanisce in una nuvoletta.
export function fallOver(scene, s, fromX) {
  const side = fromX > s.x ? -1 : 1, still = calm.matches;
  s.anims.stop();
  if (!still) scene.tweens.add({ targets: s, angle: 90 * side, x: s.x + side * TILE * 0.3, duration: BREAK.fallMs, ease: 'Bounce.easeOut' });
  scene.tweens.add({ targets: s, alpha: 0, delay: still ? 0 : BREAK.fallMs + BREAK.lieMs, duration: 400,
    onStart: () => still || scatter(scene, Array.from({ length: BREAK.bits }, (_, i) => ({ x: s.x + side * rand(0, s.displayHeight * 0.7), y: s.y + rand(-0.3, 0.3) * TILE, color: i % 2 ? 0xffffff : 0xc9cede }))),
    onComplete: () => s.destroy() });
}
