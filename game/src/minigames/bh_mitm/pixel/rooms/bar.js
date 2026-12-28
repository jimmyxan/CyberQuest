import * as _m1 from '../base.js';
import * as A from '../actors.js';
const { c, FY, FB, H, hash, rgb, mkRnd, win, AZ, AZ2, MG, MG2, AM, CR, INK, tw } = _m1;
const bc2 = ['#33735a', '#c92a5f', '#2190a2', '#e29545', '#7460ba', '#b3d67f', '#f4506f', '#4bcbd8'];
// Bar: tavolo a sinistra (who), tavolo al centro (vuoto o attaccante), bancone con robot e router a destra.
// stato: lampMid 0..1, hacker, hackHx, hackDim, grin, typing, lenaSmile, lenaOh, evil, lock
export default {
  base: 0,
  amb: (s) => [0.42 * (s.dark ?? 1), 0.38 * (s.dark ?? 1), 0.66 * (s.dark ?? 1)],
  mirror: 0.13,
  anchors: { portatile: [135, 131], router: [420, 45], antennaIn: [216, 124], antennaOut: [284, 124], testa: [92, 72] },
  wireR: [
    [432, 63],
    [446, 63],
    [470, 53],
  ],
  build(B, o, { rnd, ri, pick }) {
    const DK = c('#171233');
    {
      const wA = c('#5a55b0'),
        wB = c('#4e4aa0'),
        wC = c('#6a66c2');
      B.rect(0, 12, 470, FY - 12, wA);
      for (let x = 0; x < 470; x += 30) {
        B.rect(x, 12, 1, 136, wB);
      }
      B.rect(0, 14, 470, 3, wB);
      B.rect(0, 17, 470, 1, wC);
      // boiserie
      B.rect(0, 148, 470, FY - 148, c('#7a4a5e'));
      for (let x = 0; x < 470; x += 13) {
        B.rect(x, 151, 1, FY - 154, c('#5c3650'));
        B.rect(x + 1, 151, 1, FY - 154, c('#8d5a68'));
      }
      B.rect(0, 146, 470, 2, c('#b07a72'));
      B.rect(0, 148, 470, 2, c('#5c3650'));
      B.rect(0, FY - 4, 470, 4, c('#4a2b46'));
      // pavimento a scacchi in prospettiva
      let y = FY;
      const rows = [4, 5, 6, 7];
      rows.forEach((h, r) => {
        const s = 1 + r * 0.12,
          w = 22 * s;
        for (let i = -14; i < 34; i++) {
          const x = 235 + i * w;
          B.rect(Math.round(x), y, Math.round(w) + 1, h, (i + r) & 1 ? c('#8f8ac4') : c('#5d58a0'));
        }
        y += h;
      });
      B.rect(470, 0, 20, H, DK);
      // finestra
      win(B, 24, 36, 132, 98, 3, c('#7a6bd0'));
      // insegna: lettera per lettera sul muro
      B.rect(188, 18, 112, 27, c('#37317c'));
      B.box(188, 18, 112, 27, c('#2b2566'));
      // scaffali
      for (const y of [66, 96, 126]) {
        B.rect(322, y, 134, 4, c('#a2655f'));
        B.rect(322, y + 4, 134, 1, c('#5c3650'));
      }
      B.rect(318, 40, 3, 108, c('#6b3f58'));
      B.rect(457, 40, 3, 108, c('#6b3f58'));
      const bc = ['#33735a', '#c92a5f', '#2190a2', '#e29545', '#9a87d4', '#b3d67f', '#8a1c52', '#4bcbd8'];
      for (const y of [96, 126])
        for (let x = 327; x < 450; ) {
          const w = pick([4, 5, 6]),
            h = ri(11, 19),
            k = c(pick(bc));
          if (rnd() < 0.14) {
            x += ri(5, 9);
            continue;
          }
          B.rect(x, y - h, w, h, k);
          B.rect(x + 1, y - h - 5, w - 2, 5, k);
          B.rect(x + 1, y - h - 6, w - 2, 2, c('#d7d4e2'));
          B.rect(x + 1, y - h + 2, 1, h - 4, c('#fffaf0'));
          if (h > 14) B.rect(x, y - h + 6, w, 4, c('#ffe9ae'));
          x += w + ri(2, 4);
        }
      for (let x = 330; x < 384; x += 11) {
        B.rect(x, 58, 8, 8, c('#d7d4e2'));
        B.rect(x + 8, 60, 2, 4, c('#d7d4e2'));
        B.rect(x + 6, 58, 2, 8, c('#aaa7ba'));
      }
      // manifesti e lavagna
      B.rect(168, 84, 34, 44, c('#fffaf0'));
      B.rect(170, 86, 30, 26, c('#2190a2'));
      for (let k = 0; k < 3; k++) {
        for (let a = -1; a <= 1; a += 0.05)
          B.px(185 + Math.sin(a * 0.8) * (5 + k * 5), 106 - Math.cos(a * 0.8) * (5 + k * 5), c('#e4fffa'));
      }
      B.rect(184, 105, 3, 3, c('#e4fffa'));
      B.text('micro', 'WI-FI', 174, 115, c('#8a1c52'));
      B.text('micro', 'GRATIS', 173, 121, c('#211f33'));
      B.rect(262, 86, 28, 36, c('#6b3f58'));
      B.rect(264, 88, 24, 32, c('#1b4a48'));
      for (let k = 0; k < 5; k++) {
        B.rect(267, 92 + k * 5, ri(8, 13), 1, c('#b3d67f'));
        B.rect(283, 92 + k * 5, 3, 1, c('#ffc663'));
      }
      // bancone
      B.rect(316, 150, 154, 5, c('#dc9c74'));
      B.rect(316, 155, 154, 2, c('#7d4240'));
      B.rect(320, 157, 150, 45, c('#37317c'));
      for (let x = 326; x < 466; x += 24) {
        B.rect(x, 163, 18, 32, c('#443d92'));
        B.box(x, 163, 18, 32, c('#2b2566'));
      }
      B.rect(320, 158, 150, 2, c('#9cf0ee'), 255);
      B.rect(320, 199, 150, 4, c('#211a47'));
      // macchina del caffè
      B.rect(420, 126, 34, 24, c('#aaa7ba'));
      B.rect(420, 126, 34, 4, c('#d7d4e2'));
      B.rect(424, 133, 26, 10, c('#38354e'));
      B.rect(428, 138, 3, 5, c('#d7d4e2'));
      B.rect(440, 138, 3, 5, c('#d7d4e2'));
      B.rect(422, 146, 30, 4, c('#57536e'));
      B.rect(446, 128, 2, 1, c('#ff8b8b'), 255);
      for (const x of [340, 372]) {
        B.rect(x - 8, 176, 17, 4, c('#c92a5f'));
        B.rect(x - 8, 176, 17, 1, c('#ff8b8b'));
        B.rect(x - 1, 180, 3, 26, c('#57536e'));
        B.rect(x - 6, 205, 13, 2, c('#38354e'));
      }
      // pianta
      B.poly(
        [
          [168, 190],
          [186, 190],
          [183, 209],
          [171, 209],
        ],
        c('#b5613a'),
      );
      B.rect(167, 188, 20, 4, c('#e29545'));
      for (let k = 0; k < 13; k++) {
        const a = -Math.PI / 2 + (k - 6) * 0.2,
          l = ri(20, 36);
        for (let s = 0; s < l; s++) {
          const f = s / l,
            x = 177 + Math.cos(a) * s,
            y = 188 + Math.sin(a) * s + f * f * 9,
            ww = Math.round(3.4 * Math.sin(Math.PI * Math.min(1, f * 0.9 + 0.1)));
          B.rect(x - ww / 2, y, ww + 1, 1, k % 3 ? c('#33735a') : c('#66a567'));
        }
      }
    }
  },
  draw(L, F, X, t, s, x0, x1, o) {
    const li = F.li,
      gl = F.gl,
      sign = o.sign || 'DATA BAR',
      who = o.who === undefined ? 'LENA' : o.who;
    const m = s.lampMid ?? 1;
    // luci
    const sw = Math.sin(t * 0.9) * 1.2;
    for (const [lx, k, yy] of [
      [96, 1, 38],
      [250, m, 54],
      [350, 1, 38],
    ]) {
      const xx = X(lx) + Math.round(lx == 250 ? sw : 0);
      L.line(X(lx), 12, xx, yy, c('#211a47'), 1);
      L.poly(
        [
          [xx - 5, yy],
          [xx + 5, yy],
          [xx + 13, yy + 9],
          [xx - 13, yy + 9],
        ],
        c('#1b4a48'),
      );
      L.poly(
        [
          [xx - 5, yy],
          [xx - 1, yy],
          [xx - 7, yy + 9],
          [xx - 13, yy + 9],
        ],
        c('#33735a'),
      );
      L.rect(xx - 12, yy + 9, 25, 2, k > 0.3 ? c('#ffe9ae') : c('#4a2433'), k > 0.3 ? 255 : 0);
      if (k > 0.02) {
        li.push({ x: xx, y: yy + 6, r: 200, c: [1.25, 0.7, 0.22], k: 1.0 * k, cone: 0.6, x0, x1: Math.min(x1, X(470)) });
        gl.push([xx, yy + 10, 20, [1, 0.55, 0.12], 0.3 * k]);
        F.cones.push([xx, yy + 11, 206 - yy - 11, 12, (206 - yy) * 0.52, [1, 0.5, 0.16], 0.13 * k]);
      }
    }
    // insegna
    const fk = hash(Math.floor(t * 12)) > 0.985 ? 0.3 : 1;
    L.text('mid', sign, X(245 - tw('mid', sign) / 2), 23, fk > 0.5 ? AZ2 : c('#166179'), 255);
    L.rect(X(196), 41, 97, 1, AZ, 255);
    gl.push([X(245), 31, 72, rgb(AZ), 0.3 * fk, 26]);
    li.push({ x: X(245), y: 34, r: 110, c: [0.2, 0.8, 0.95], k: 0.7 * fk, x0, x1: Math.min(x1, X(470)) });
    li.push({ x: X(395), y: 160, r: 95, c: [0.3, 0.85, 0.9], k: 0.55, x0, x1: Math.min(x1, X(470)) });
    for (let q = 324; q < 470; q += 16) gl.push([X(q), 159, 12, rgb(AZ), 0.2]);
    li.push({ x: X(90), y: 85, r: 120, c: [0.45, 0.35, 0.8], k: 0.5, x0, x1: Math.min(x1, X(470)) });
    // router del bar
    A.router(L, X(420), 66, (i) => ((t * 5 + i * 1.7) | 0) % 3 > 0, AZ);
    gl.push([X(420), 58, 26, rgb(AZ), 0.28]);
    li.push({ x: X(420), y: 52, r: 46, c: [0.7, 0.95, 1], k: 1.1, x0, x1: Math.min(x1, X(470)) });
    // robot barista
    {
      const bx = X(388 + Math.sin(t * 0.5) * 14),
        by = 150;
      L.rr(bx - 12, by - 30, 24, 30, c('#aaa7ba'), 0, 3);
      L.rect(bx - 12, by - 30, 5, 30, c('#7f7b94'));
      L.rect(bx - 6, by - 20, 12, 8, c('#38354e'));
      L.rect(bx - 4, by - 17, 3 + (((t * 2) | 0) % 5), 2, AZ, 255);
      L.rect(bx - 3, by - 34, 6, 4, c('#57536e'));
      L.rr(bx - 10, by - 50, 20, 16, c('#d7d4e2'), 0, 3);
      L.rr(bx - 8, by - 46, 17, 8, INK, 255);
      const bl = hash(Math.floor(t * 4)) > 0.93;
      L.rect(bx - 5, by - 44 + (bl ? 2 : 0), 3, bl ? 1 : 4, AZ2, 255);
      L.rect(bx + 3, by - 44 + (bl ? 2 : 0), 3, bl ? 1 : 4, AZ2, 255);
      L.rect(bx, by - 55, 1, 5, c('#7f7b94'));
      L.rect(bx - 1, by - 57, 3, 3, MG, 255);
      L.limb(
        [
          [bx + 12, by - 24],
          [bx + 19, by - 14],
          [bx + 13 + Math.sin(t * 5) * 2, by - 6],
        ],
        4,
        c('#7f7b94'),
      );
      L.rr(bx + 6 + Math.sin(t * 5) * 2, by - 9, 9, 9, CR, 0, 1);
      L.rect(X(316), 150, 154, 5, c('#dc9c74'));
      L.rect(X(316), 155, 154, 2, c('#7d4240'));
    }
    for (let k = 0; k < 5; k++) {
      const p = (t * 0.5 + k * 0.2) % 1;
      gl.push([X(438) + Math.sin(p * 7 + k) * 3, 124 - p * 26, 5 + p * 5, [0.9, 0.85, 1], 0.13 * (1 - p)]);
    }
    // Lena
    if (who) {
      A.chair(L, X(84), 1);
      const ty = s.typing ? Math.round(Math.sin(t * 22)) : 0,
        ty2 = s.typing ? Math.round(Math.cos(t * 19)) : 0;
      const LL = A.person(A[who], {
        lean: 3,
        bob: Math.round(Math.sin(t * 1.9) * 0.6),
        blink: t % 3.4 < 0.12,
        smile: s.lenaSmile,
        oh: s.lenaOh,
        brow: s.lenaOh ? -1 : 0,
        hands: [
          [29, -15 + ty],
          [32, -14 + ty2],
        ],
        k1: [20, 1],
        f1: [19, 33],
        k2: [17, 3],
        f2: [27, 33],
      });
      A.put(L, LL, X(82), 170, false, [
        [1, 0, s.evil && !s.lock ? c('#7fd6dc') : c('#8fe6e6'), 150, 30, 85],
        [0, -1, c('#ffd98a'), 110],
      ]);
    } else A.chair(L, X(84), 1);
    A.table(L, X(119), 158, 62);
    A.laptopSide(L, X(107), 158, AZ2);
    L.rr(X(142), 150, 7, 8, CR, 0, 1);
    L.rect(X(142), 152, 7, 2, MG);
    li.push({ x: X(126), y: 138, r: 46, c: [0.2, 0.75, 0.8], k: 0.6, x0, x1 });
    gl.push([X(131), 142, 22, rgb(AZ), 0.22]);
    // tavolo centrale
    if (s.hacker) {
      A.hacker(L, X(250), 162, { t, bob: Math.sin(t * 1.7) * 0.8, hx: s.hackHx || 0, grin: s.grin, dim: s.hackDim });
    } else {
      A.chair(L, X(228), 1);
    }
    A.table(L, X(250), 158, 84);
    if (s.hacker) {
      A.laptopBack(L, X(250), 158, true);
      for (const [q, cc] of [
        [216, AZ],
        [284, s.lock ? AZ : MG],
      ]) {
        L.rect(X(q) - 7, 154, 15, 4, c('#38354e'));
        L.rect(X(q) - 1, 126, 2, 28, c('#d7d4e2'));
        L.rect(X(q) - 2, 122, 4, 5, cc, 255);
      }
      gl.push([X(216), 124, 14, rgb(AZ), 0.35]);
      li.push({ x: X(250), y: 120, r: 64, c: [1.25, 0.22, 0.42], k: s.hackDim ? 0.4 : 0.72, x0, x1: Math.min(x1, X(470)) });
      gl.push([X(284), 124, 16 + Math.sin(t * 6) * 3, rgb(MG), 0.45]);
      gl.push([X(250), 130, 40, rgb(MG), 0.18]);
    } else {
      L.rect(X(236), 151, 7, 7, c('#ffe9ae'));
      L.rect(X(262), 149, 2, 9, c('#33735a'));
      L.ell(X(263), 148, 3, 3, c('#c92a5f'));
    }
    if (s.beacon) {
      for (let k = 0; k < 3; k++) {
        const r = ((t * 0.6 + k / 3) % 1) * 70 * s.beacon;
        const cc = rgb(MG);
        for (let a = 0; a < 6.28; a += 1 / (r + 4)) {
          const x = X(284) + Math.cos(a) * r,
            y = 124 + Math.sin(a) * r * 0.8;
          if (x > x0 && x < Math.min(x1, X(470)) && y < FB) gl.pt.push([x | 0, y | 0, cc, 0.75 * (1 - r / 75)]);
        }
      }
    }
  },
};
