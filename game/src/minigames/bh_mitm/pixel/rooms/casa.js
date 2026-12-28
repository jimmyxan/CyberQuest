import * as _m1 from '../base.js';
import * as _m2 from '../base.js';
import * as A from '../actors.js';
const { c, FY, FB, H, hash, rgb, mkRnd, win, AZ, AZ2, MG, MG2, AM, CR, INK, tw } = _m1;
const bc2 = ['#33735a', '#c92a5f', '#2190a2', '#e29545', '#7460ba', '#b3d67f', '#f4506f', '#4bcbd8'];
// Casa: router sul mobile, poltrona (who), lampada, finestra, gatto.
// stato: marcoSmile, marcoOh, air:false per spegnere il Wi-Fi di casa
const { bez, mkPath } = _m2;
const aria = mkPath(bez([1018, 140], [1062, 104], [1106, 136]));
export default {
  base: 968,
  amb: () => [0.56, 0.42, 0.46],
  anchors: { router: [1018, 140], telefono: [1106, 136], testa: [1145, 103] },
  wireL: [
    [968, 53],
    [975, 57],
    [975, 157],
    [1004, 157],
  ],
  build(B, o, { rnd, ri, pick }) {
    {
      const x0 = 968;
      B.rect(x0, 12, 472, FY - 12, c('#b08468'));
      for (let x = x0; x < 1440; x += 16) {
        B.rect(x, 12, 7, FY - 12, c('#b88c70'));
      }
      B.rect(x0, 14, 472, 3, c('#8d5a58'));
      B.rect(x0, FY - 7, 472, 7, c('#8d5a58'));
      B.rect(x0, FY - 7, 472, 1, c('#dca888'));
      for (let j = 0, y = FY; j < 3; j++) {
        const h = [6, 7, 9][j];
        B.rect(x0, y, 472, h, j & 1 ? c('#a3685a') : c('#af7462'));
        B.rect(x0, y, 472, 1, c('#8d5a58'));
        for (let x = x0 + j * 31; x < 1440; x += 74) B.rect(x, y, 1, h, c('#8d5a58'));
        y += h;
      }
      win(B, 1200, 36, 96, 84, 2, c('#ffc7bd'));
      // tende
      for (const [a, b] of [
        [1186, 1204],
        [1290, 1310],
      ]) {
        for (let x = a; x < b; x++) B.rect(x, 32, 1, 104 + ((x >> 1) & 1), (x - a) % 6 < 2 ? c('#8a1c52') : c('#c92a5f'));
      }
      B.rect(1180, 29, 136, 3, c('#4a2b46'));
      // mobile basso con router
      B.rect(986, 164, 66, 40, c('#7d4240'));
      B.rect(984, 161, 70, 4, c('#dc9c74'));
      for (const x of [989, 1021]) {
        B.rect(x, 169, 28, 30, c('#b36b52'));
        B.box(x, 169, 28, 30, c('#5c3650'));
        B.rect(x + (x < 1000 ? 23 : 3), 182, 2, 4, c('#ffe9ae'));
      }
      B.rect(988, 204, 4, 4, c('#4a2b46'));
      B.rect(1046, 204, 4, 4, c('#4a2b46'));
      // quadro e mensola
      B.rect(996, 56, 50, 38, c('#4a2b46'));
      B.rect(999, 59, 44, 32, c('#ffe9ae'));
      B.ell(1021, 78, 13, 13, c('#f4506f'));
      B.rect(999, 79, 44, 12, c('#2190a2'));
      for (let k = 0; k < 4; k++) B.rect(1012 + k * 2, 81 + k * 3, 18 - k * 4, 1, c('#ffc7bd'));
      B.rect(1090, 62, 74, 3, c('#7d4240'));
      for (let x = 1093; x < 1140; ) {
        const w = ri(4, 7),
          h = ri(14, 22);
        B.rect(x, 62 - h, w, h, c(pick(bc2)));
        B.rect(x, 62 - h + 3, w, 2, c('#ffe9ae'));
        x += w + (rnd() < 0.2 ? 3 : 0);
      }
      B.rect(1146, 54, 12, 8, c('#fffaf0'));
      for (let k = 0; k < 7; k++) B.line(1152, 54, 1144 + k * 3, 40 + Math.abs(k - 3) * 3, c('#33735a'), 2);
      // tappeto
      B.ell(1140, 209, 92, 7, c('#8a1c52'));
      B.ell(1140, 209, 84, 5.4, c('#c92a5f'));
      B.ell(1140, 209, 60, 3.4, c('#8a1c52'));
      // lampada da terra
      B.rect(1206, 110, 2, 96, c('#4a2b46'));
      B.rect(1198, 205, 18, 3, c('#4a2b46'));
      B.poly(
        [
          [1196, 112],
          [1218, 112],
          [1226, 132],
          [1188, 132],
        ],
        c('#ffe9ae'),
        235,
      );
      B.rect(1188, 131, 38, 2, c('#ffc663'), 255);
      // comò + tv a destra
      B.rect(1326, 150, 90, 54, c('#7d4240'));
      B.rect(1322, 147, 98, 4, c('#dc9c74'));
      for (let k = 0; k < 2; k++)
        for (let j = 0; j < 2; j++) {
          B.rect(1331 + k * 42, 156 + j * 22, 38, 19, c('#b36b52'));
          B.box(1331 + k * 42, 156 + j * 22, 38, 19, c('#5c3650'));
        }
      B.rect(1342, 132, 14, 15, c('#2190a2'));
      for (let k = 0; k < 9; k++) B.line(1349, 132, 1336 + k * 3, 112 + Math.abs(k - 4) * 3, k & 1 ? c('#66a567') : c('#33735a'), 2);
    }
  },
  draw(L, F, X, t, s, x0, x1, o) {
    const li = F.li,
      gl = F.gl,
      a = Math.max(x0, X(968)),
      who = o.who === undefined ? 'MARCO' : o.who;
    li.push({ x: X(1207), y: 122, r: 190, c: [1.1, 0.78, 0.46], k: 0.72, x0: a, x1 });
    gl.push([X(1207), 122, 42, [1, 0.55, 0.15], 0.25]);
    li.push({ x: X(1040), y: 60, r: 150, c: [0.9, 0.55, 0.45], k: 0.45, x0: a, x1 });
    A.router(L, X(1018), 161, (i) => ((t * 5 + i * 1.3) | 0) % 3 > 0, AZ);
    gl.push([X(1018), 156, 20, rgb(AZ), 0.3]);
    // poltrona
    const q = c('#2190a2'),
      qd = c('#166179'),
      qh = c('#4bcbd8');
    const ax = X(1148);
    L.blob(
      [
        [ax - 12, 176],
        [ax - 10, 130],
        [ax + 4, 112],
        [ax + 24, 114],
        [ax + 32, 134],
        [ax + 30, 200],
        [ax - 8, 202],
      ],
      qd,
    );
    L.blob(
      [
        [ax - 14, 176],
        [ax - 12, 132],
        [ax + 2, 115],
        [ax + 20, 117],
        [ax + 25, 136],
        [ax + 22, 196],
      ],
      q,
    );
    L.rr(ax - 34, 172, 58, 28, q, 0, 4);
    L.rect(ax - 32, 172, 50, 1, qh);
    L.rect(ax - 32, 190, 54, 10, qd);
    for (const z of [-30, 18]) L.rect(ax + z, 200, 4, 8, c('#4a2b46'));
    if (who) {
      const M = A.person(A[who], {
        lean: 1,
        bob: Math.round(Math.sin(t * 1.6 + 1) * 0.6),
        blink: (t + 1.3) % 3.9 < 0.12,
        smile: s.marcoSmile,
        oh: s.marcoOh,
        hands: [
          [25, -28],
          [20, -25],
        ],
        k1: [21, 2],
        f1: [21, 33],
        k2: [18, 3],
        f2: [30, 33],
        mid: (S) => {
          S.rect(25, -38, 3, 13, c('#38354e'));
          S.rect(24, -37, 1, 11, AZ2, 255);
        },
      });
      A.put(L, M, X(1142), 170, true, [
        [1, 0, c('#9cf0ee'), 120, 30, 80],
        [-1, 0, c('#ffd98a'), 110],
        [0, -1, c('#ffe9ae'), 90],
      ]);
    }
    L.rr(ax - 22, 162, 40, 11, q, 0, 4);
    L.rect(ax - 18, 162, 33, 1, qh);
    L.rect(ax - 20, 171, 38, 2, qd);
    li.push({ x: X(1112), y: 140, r: 40, c: [0.3, 0.7, 0.8], k: 0.4, x0: a, x1 });
    // gatto sul comò
    {
      const gx = X(1384),
        gy = 147,
        k = c('#4a2b46'),
        br = Math.sin(t * 1.4) > 0.2 ? 1 : 0;
      L.ell(gx, gy - 6 - br * 0.5, 15, 7 + br * 0.5, k);
      L.ell(gx - 13, gy - 8, 6.5, 6, k);
      L.poly(
        [
          [gx - 19, gy - 12],
          [gx - 17, gy - 18],
          [gx - 14, gy - 13],
        ],
        k,
      );
      L.poly(
        [
          [gx - 12, gy - 13],
          [gx - 9, gy - 18],
          [gx - 7, gy - 11],
        ],
        k,
      );
      L.rect(gx - 17, gy - 8, 3, 1, AM, 160);
      L.rect(gx - 11, gy - 8, 3, 1, AM, 160);
      const tl = Math.sin(t * 1.1) * 5;
      L.limb(
        [
          [gx + 13, gy - 4],
          [gx + 21, gy + 3],
          [gx + 22 + tl * 0.4, gy + 13 + tl * 0.3],
        ],
        4,
        k,
      );
    }
    if (s.air !== false) F.wave(L, aria, X, x0, x1, t, AZ, {});
  },
};
