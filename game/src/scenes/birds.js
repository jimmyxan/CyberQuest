// Disegna gli uccelli delle mappe (`fx` pigeons e crows): cosa fanno lo decide logic/birds.js.
import { TILE } from '../config/assets.config.js';
import { FX } from '../config/animations.config.js';
import { LAYER_DEPTH, charDepth } from '../config/game.config.js';
import { newBird, stepFlock } from '../logic/birds.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');

export class Birds {
  constructor(scene) { this.scene = scene; this.flocks = []; }

  // Sparsi sulle tile libere del rettangolo r. Senza l'immagine non ci sono.
  add(kind, r) {
    const { scene } = this, cfg = FX[kind], key = cfg.image, grid = scene.life.grid;
    if (!scene.textures.exists(key)) return;
    if (!scene.anims.exists(key)) {
      const [start, end] = cfg.idle;
      scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(key, { start, end }), frameRate: 5, repeat: -1 });
      scene.anims.create({ key: `${key}_fly`, frames: scene.anims.generateFrameNumbers(key, { frames: cfg.fly }), frameRate: cfg.flyRate, repeat: -1 });
    }
    const free = [];
    for (let y = Math.floor(r.y / TILE); y * TILE < r.y + r.h; y++)
      for (let x = Math.floor(r.x / TILE); x * TILE < r.x + r.w; x++) if (grid.cost[y * grid.w + x] < Infinity) free.push({ x, y });
    const birds = Phaser.Utils.Array.Shuffle(free).slice(0, cfg.count)
      .map(t => newBird((t.x + 0.3 + Math.random() * 0.4) * TILE, (t.y + 0.6 + Math.random() * 0.3) * TILE));
    for (const b of birds) {
      b.s = scene.add.sprite(b.x, b.y, key, cfg.idle[0]).setOrigin(0.5, 1).setFlipX(Math.random() < 0.5);
      if (!calm.matches) b.s.play({ key, startFrame: Math.floor(Math.random() * 6) });
    }
    // «riduci movimento»: niente volo, spariscono e più tardi ricompaiono
    this.flocks.push({ birds, cfg: calm.matches ? { ...cfg, far: 0 } : cfg });
  }

  update(dt) {
    for (const { birds, cfg } of this.flocks) {
      stepFlock(birds, dt, this.scene.player, cfg);
      for (const b of birds) this.draw(b, cfg);
    }
  }

  draw(b, cfg) {
    const { s } = b, flying = b.state === 'up' || b.state === 'down';
    s.setPosition(b.x, b.y).setVisible(b.state !== 'away').setDepth(flying ? LAYER_DEPTH.above + 1 : charDepth(b.y, this.scene.H));
    if (b.shown === b.state) return;
    b.shown = b.state;
    if (!calm.matches) s.play(flying ? `${cfg.image}_fly` : cfg.image, true);
    if (flying && cfg.turn) s.setFlipX(b.vx > 0);
    s.setFlipY(b.state === 'down' && !cfg.turn);
  }
}
