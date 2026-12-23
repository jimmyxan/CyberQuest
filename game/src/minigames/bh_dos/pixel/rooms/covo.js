import { c, hash, rgb, MG } from '../base.js';
import * as A from '../actors.js';
// Covo dell'attaccante: lui al banco, grande schermo a destra (area utile 266..454 x 44..156).
// stato: schermo(L,X,t) disegna sullo schermo con em=255; potenza 0..1 (luce); hackHx, grin, hackDim
export default {
  base: 0,
  amb: () => [0.46, 0.4, 0.7],
  mirror: 0.25,
  anchors: { portatile: [150, 150], schermo: [274, 52] },
  wireL: [
    [0, 53],
    [14, 64],
    [60, 82],
  ],
  build(B, o, { rnd }) {
    const L = B,
      W = 470,
      r = (x, y, w, h, ...q) => B.rect(x, y, Math.min(w, 470 - x), h, ...q);
    r(0, 12, W, 184, c('#453f86'));
    for (let y = 20, n = 0; y < 196; y += 11, n++)
      for (let x = -(n & 1) * 13; x < W; x += 26) {
        if (x + 26 <= 470) L.box(x, y, 26, 11, c('#38327a'));
        if (hash(x * 1.3 + y) > 0.86) {
          if (x >= 0 && x + 26 <= 470) r(x + 1, y + 1, 24, 9, c('#4e4892'));
        }
      }
    r(0, 196, W, 22, c('#4a3a6e'));
    for (let x = 0; x < W; x += 60) r(x, 196, 1, 22, c('#33264f'));
    r(0, 196, W, 1, c('#6a5894'));
    // tubi
    r(0, 30, W, 5, c('#6b6590'));
    r(0, 30, W, 1, c('#9a94b8'));
    r(60, 30, 5, 166, c('#5c567e'));
    for (const x of [40, 180, 330]) r(x, 28, 7, 9, c('#4a4568'));
    // scaffale con router e scatole
    r(14, 88, 86, 4, c('#7d4240'));
    r(14, 136, 86, 4, c('#7d4240'));
    r(18, 66, 26, 22, c('#b36b52'));
    r(28, 66, 5, 22, c('#dc9c74'));
    r(50, 74, 40, 14, c('#57536e'));
    r(50, 74, 40, 2, c('#7f7b94'));
    r(22, 112, 20, 24, c('#38354e'));
    r(48, 118, 34, 18, c('#b36b52'));
    r(62, 118, 5, 18, c('#dc9c74'));
    // manifesto
    // grande schermo
    r(262, 40, 196, 122, c('#38354e'));
    r(262, 40, 196, 2, c('#7f7b94'));
    r(266, 44, 188, 112, c('#1a0f2e'), 255);
    r(350, 162, 20, 10, c('#38354e'));
    r(330, 172, 60, 4, c('#57536e'));
    // banco
    r(100, 176, 370, 6, c('#a2655f'));
    r(100, 182, 370, 2, c('#5c3650'));
    for (const x of [108, 454]) r(x, 184, 8, 22, c('#5c3650'));
    r(120, 184, 330, 14, c('#33264f'));
  },
  draw(L, F, X, t, s, x0, x1, o) {
    const pw = s.potenza || 0;
    if (s.schermo) s.schermo(L, X, t);
    A.hacker(L, X(178), 180, { t, bob: Math.sin(t * 1.7) * 0.8, hx: s.hackHx || 0, grin: s.grin, dim: s.hackDim });
    L.rect(X(100), 176, 370, 6, c('#a2655f'));
    L.rect(X(100), 182, 370, 2, c('#5c3650'));
    L.rect(X(120), 184, 330, 14, c('#33264f'));
    L.rect(X(120), 198, 330, 8, c('#4a3a6e'));
    A.laptopBack(L, X(178), 177, true);
    for (let i = 0; i < 4; i++) L.rect(X(56 + i * 6), 82, 3, 2, hash(i + Math.floor(t * (3 + pw * 6))) > 0.4 ? MG : c('#4a2433'), 255);
    const xm = Math.min(x1, X(470));
    F.li.push(
      { x: X(360), y: 100, r: 230, c: [1.1, 0.24, 0.42], k: 0.75 + 0.35 * pw, x0, x1: xm },
      { x: X(178), y: 140, r: 90, c: [1.2, 0.25, 0.42], k: 0.6, x0, x1: xm },
      { x: X(178), y: 40, r: 150, c: [0.5, 0.45, 1], k: 0.6, x0, x1: xm },
      { x: X(70), y: 80, r: 80, c: [0.9, 0.3, 0.4], k: 0.35, x0, x1: xm },
    );
    F.gl.push([X(360), 98, 150, rgb(MG), 0.1 + 0.05 * pw, 95]);
  },
};
