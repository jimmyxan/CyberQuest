// Ante delle porte (oggetti `leaf` delle mappe, CLAUDE.md §8.3): scorrono di lato quando si entra e scoprono l'interno buio.
// Il disegno delle ante si copia dalle tile della mappa: non servono altre immagini.
import { TILE } from '../config/assets.config.js';
import { DOOR_MS, LAYER_DEPTH } from '../config/game.config.js';

const DARK = 0x12141c;

// Le tile sotto il rettangolo r, copiate in una texture grande come lui. only(livello, riga): solo quelle per cui è vero.
export function snapshot(scene, r, key, only) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, r.w, r.h), g = tex.getContext();
  for (const l of [...scene.map.layers].sort((a, b) => a.tilemapLayer.depth - b.tilemapLayer.depth)) {
    for (let y = Math.floor(r.y / TILE); y * TILE < r.y + r.h; y++) {
      if (only && !only(l.name, y)) continue;
      for (let x = Math.floor(r.x / TILE); x * TILE < r.x + r.w; x++) {
        const t = l.data[y]?.[x], src = t && t.index >= 0 && t.tileset?.getTileTextureCoordinates(t.index);
        if (src) g.drawImage(t.tileset.image.getSourceImage(), src.x, src.y, TILE, TILE, Math.round(x * TILE - r.x), Math.round(y * TILE - r.y), TILE, TILE);
      }
    }
  }
  tex.refresh();
  return tex;
}

export class Doors {
  constructor(scene) { this.scene = scene; this.leaves = []; }

  // slide: `both` (due ante), `left` o `right` (un'anta sola, da che parte va).
  add(r, { door, slide = 'both' }) { this.leaves.push({ r, door, slide, k: 0, parts: null }); }

  has(id) { return this.leaves.some(l => l.door === id); }

  // Ingressi di una porta o attività, uno per ogni gruppo di ante vicine: { x, w, y, h } del disegno. Vuoto se non ha ante.
  entrances(id) {
    const out = [];
    for (const { r } of this.leaves.filter(l => l.door === id).sort((a, b) => a.r.x - b.r.x)) {
      const last = out.at(-1);
      if (last && r.x - last.x - last.w < TILE) last.w = r.x + r.w - last.x;
      else out.push({ ...r });
    }
    return out;
  }

  build(l) {
    const { scene } = this, { r } = l, key = `leaf_${this.leaves.indexOf(l)}`, half = Math.round(r.w / 2);
    snapshot(scene, r, key);
    // sopra la facciata ma sotto i personaggi; se l'anta è disegnata in `above`, sopra quel livello
    const high = scene.map.getTilesWithinWorldXY(r.x, r.y, r.w, r.h, { isNotEmpty: true }, null, 'above')?.length > 0;
    const depth = high ? LAYER_DEPTH.above + 0.5 : LAYER_DEPTH.decor + 0.5;
    l.dark = scene.add.rectangle(r.x, r.y, r.w, r.h, DARK).setOrigin(0).setDepth(depth);
    l.high = high;
    l.parts = (l.slide === 'both' ? [[0, half, -1], [half, r.w - half, 1]] : [[0, r.w, l.slide === 'left' ? -1 : 1]])
      .map(([x, w, dir]) => ({ x, w, dir, img: scene.add.image(r.x, r.y, key).setOrigin(0).setDepth(depth + 0.1) }));
    this.draw(l);
  }

  // k: 0 chiusa, 1 aperta. L'anta sparisce dentro il muro.
  draw(l) {
    for (const p of l.parts) {
      const s = Math.round(l.k * p.w);
      p.img.setX(l.r.x + p.dir * s).setCrop(p.dir < 0 ? p.x + s : p.x, 0, p.w - s, l.r.h).setVisible(s < p.w);
    }
  }

  // Apre o chiude le ante di una porta. La Promise si risolve alla fine (subito, se la porta non ha ante).
  move(id, open, ms = DOOR_MS) {
    const own = this.leaves.filter(l => l.door === id);
    this.scene.tweens.killTweensOf(own);             // chi rientra subito trova la porta che si sta ancora chiudendo
    for (const l of own) if (!l.parts) this.build(l);
    return Promise.all(own.map(l => new Promise(end => {
      this.scene.tweens.add({ targets: l, k: open ? 1 : 0, duration: ms, onUpdate: () => this.draw(l), onComplete: () => {
        this.draw(l);
        if (!open) { l.dark.destroy(); l.parts.forEach(p => p.img.destroy()); l.parts = null; }
        end();
      } });
    })));
  }

  // Un'anta disegnata in `above` è aperta: il giocatore va disegnato sopra di lei.
  get raised() { return this.leaves.some(l => l.parts && l.high); }
}
