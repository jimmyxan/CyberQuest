import { c, FY, H, hash, rgb, AZ, MG, MG2, AM, CR, INK, tw, cl, lin, mix, back } from '../base.js';
// Sala server, con il server aperto in sezione: ventole | 8 processi | coda da 24 posti | porta di rete a destra.
// stato: sim (istantanea di lib/sim.js: tk, w, q, cpu, fan), panels:[{label,val,frac,hot}] max 3, fw 0..1 (firewall)
import { tok } from '../ui.js';
const GR = c('#b3d67f');
const FERMO = { tk: [], w: [], q: 0, cpu: 0.05, fan: 0 };
export default {
  base: 0,
  afterCable: true,
  mirror: 0.2,
  amb: (s) => {
    const h = cl(((s.sim || FERMO).cpu - 0.7) / 0.3);
    return [0.5 + h * 0.22, 0.46 - h * 0.1, 0.72 - h * 0.16];
  },
  anchors: { porta: [420, 120], firewall: [452, 86] },
  wireR: [
    [420, 120],
    [452, 120],
    [452, 53],
    [470, 53],
  ],
  build(B, o, { rnd, ri, pick }) {
    const DK = c('#171233');
    {
      B.rect(0, 12, 470, FY - 12, c('#4b4796'));
      for (let x = 0; x < 470; x += 47) {
        B.rect(x, 12, 1, FY - 12, c('#37337a'));
        B.rect(x + 1, 12, 1, FY - 12, c('#5c58ac'));
        for (const y of [20, 188]) B.rect(x + 4, y, 2, 2, c('#7460ba'));
      }
      // rack in penombra dietro al server
      for (let x = 2; x < 470; x += 52) {
        B.rect(x, 54, 48, 148, c('#2b2763'));
        B.rect(x, 54, 48, 2, c('#4b4796'));
        B.rect(x + 3, 58, 42, 142, c('#1d1a48'));
        for (let y = 61; y < 196; y += 9) {
          B.rect(x + 5, y, 38, 7, c('#322e70'));
          B.rect(x + 5, y, 38, 1, c('#454088'));
          B.rect(x + 8, y + 3, rnd() < 0.5 ? 14 : 9, 1, c('#1d1a48'));
        }
      }
      // pavimento a griglia
      let y = FY;
      [4, 5, 6, 7].forEach((h, r) => {
        B.rect(0, y, 470, h, r & 1 ? c('#45417f') : c('#4f4b8c'));
        B.rect(0, y, 470, 1, c('#6b66ae'));
        const s = 26 * (1 + r * 0.12);
        for (let i = -10; i < 12; i++) B.rect(Math.round(235 + i * s), y, 1, h, c('#332f68'));
        y += h;
      });
      B.rect(470, 0, 20, H, DK);
      // canalina
      B.rect(0, 50, 424, 3, c('#37337a'));
      // === telaio del server, aperto
      B.rect(20, 56, 396, 150, c('#8d8aa8'));
      B.rect(20, 56, 396, 2, c('#d7d4e2'));
      B.rect(20, 204, 396, 2, c('#57536e'));
      B.rect(20, 56, 2, 150, c('#b8b5cc'));
      B.rect(414, 56, 2, 150, c('#57536e'));
      for (const [x, yy] of [
        [24, 60],
        [410, 60],
        [24, 200],
        [410, 200],
      ])
        B.rect(x - 1, yy - 1, 3, 3, c('#57536e'));
      B.rect(28, 63, 380, 136, c('#12414e'));
      B.box(28, 63, 380, 136, c('#0c2a38'));
      B.rect(29, 64, 378, 1, c('#0c2a38'));
      // piste del circuito
      const tr = c('#1d5f68');
      for (let k = 0; k < 7; k++) {
        B.rect(118, 84 + k * 13, 180, 1, tr);
        B.rect(298, 84 + k * 13, 1, 5, tr);
      }
      for (let k = 0; k < 5; k++) {
        B.rect(140 + k * 34, 70, 1, 112, tr);
      }
      for (let k = 0; k < 26; k++) {
        const x = ri(114, 398),
          yy = ri(68, 192);
        B.rect(x, yy, 2, 2, c('#2f7d80'));
      }
      // vano ventole
      B.rect(34, 68, 74, 126, c('#0c2a38'));
      B.box(34, 68, 74, 126, c('#57536e'));
      B.rect(34, 130, 74, 2, c('#57536e'));
      // vassoio della coda
      B.rect(302, 88, 100, 72, c('#0b2438'));
      B.box(302, 88, 100, 72, c('#2190a2'));
      for (let i = 0; i < 24; i++) B.box(306 + (i >> 2) * 16, 92 + (i & 3) * 17, 14, 13, c('#166179'));
      // zoccoli dei processi
      for (let i = 0; i < 8; i++) {
        const x = 124 + (i & 3) * 42,
          yy = 88 + (i >> 2) * 40;
        for (let k = 0; k < 6; k++) {
          B.rect(x + 3 + k * 5, yy - 2, 2, 2, c('#e29545'));
          B.rect(x + 3 + k * 5, yy + 32, 2, 2, c('#e29545'));
          B.rect(x - 2, yy + 3 + k * 5, 2, 2, c('#e29545'));
          B.rect(x + 32, yy + 3 + k * 5, 2, 2, c('#e29545'));
        }
        B.rect(x, yy, 32, 32, c('#38354e'));
        B.box(x, yy, 32, 32, c('#57536e'));
        B.rect(x + 4, yy + 4, 24, 18, c('#171233'));
        B.rect(x + 4, yy + 25, 24, 3, c('#171233'));
      }
      // uscita: pista larga
      B.rect(112, 182, 292, 5, c('#0b2438'));
      B.rect(112, 182, 292, 1, c('#166179'));
      B.rect(400, 132, 5, 54, c('#0b2438'));
      // porta di rete
      B.rect(406, 112, 14, 26, c('#57536e'));
      B.rect(408, 115, 12, 9, c('#171233'));
      B.rect(408, 126, 12, 9, c('#171233'));
      B.rect(446, 100, 12, 2, c('#8d8aa8'));
      B.rect(445, 70, 14, 2, c('#8d8aa8'));
      for (const x of [40, 396]) B.rect(x, 206, 16, 3, c('#38354e'));
    }
  },
  draw(L, F, X, t, st, x0, xm, o) {
    const s = st.sim || { ...FERMO, fan: t * 1.5 },
      gl = F.gl,
      li = F.li,
      hot = cl((s.cpu - 0.7) / 0.3);

    // ventole
    for (const [fy, ph] of [
      [99, 0],
      [163, 0.6],
    ]) {
      const fx = X(71);
      L.ring(fx, fy, 28, 3, c('#57536e'));
      L.ring(fx, fy, 25, 1, c('#38354e'));
      for (let k = 0; k < 5; k++) {
        const a = s.fan + ph + k * Math.PI * 0.4;
        const q = [];
        for (let i = 0; i <= 5; i++) q.push([fx + Math.cos(a + i * 0.05) * i * 4.6, fy + Math.sin(a + i * 0.05) * i * 4.6]);
        for (let i = 5; i >= 0; i--) q.push([fx + Math.cos(a + 0.55 + i * 0.06) * i * 4.6, fy + Math.sin(a + 0.55 + i * 0.06) * i * 4.6]);
        L.poly(q, k & 1 ? c('#7f7b94') : c('#aaa7ba'));
      }
      L.ell(fx, fy, 6, 6, c('#38354e'));
      L.ell(fx, fy, 3, 3, hot > 0.5 ? MG : AZ, 220);
    }
    // spie dei rack
    for (let x = 2, n = 0; x < 470; x += 52)
      for (let y = 61; y < 196; y += 9, n++) {
        const h = hash(n * 3.3 + Math.floor(t * 2.5 + hash(n) * 7));
        if (x > 416 || y < 54) L.rect(X(x + 36), y + 3, 2, 2, h > 0.75 ? AM : h > 0.35 ? AZ : c('#166179'), h > 0.35 ? 255 : 120);
      }
    // processi
    for (let i = 0; i < 8; i++) {
      const x = X(124 + (i & 3) * 42),
        y = 88 + (i >> 2) * 40,
        w = (s.w || [])[i];
      if (w) {
        const col = w[0] === 'a' ? MG : AZ;
        L.box(x, y, 32, 32, col, 255);
        L.rect(x + 4, y + 25, Math.max(1, Math.round(24 * cl(w[1]))), 3, col, 255);
        gl.push([x + 16, y + 16, 26, rgb(col), 0.2]);
        li.push({ x: x + 16, y: y + 16, r: 44, c: rgb(col), k: 0.5, x0, x1: xm });
      } else L.rect(x + 4, y + 25, 2, 3, c('#33735a'), 255);
    }
    // gettoni
    for (const k of s.tk) {
      if (k.s === 'work' && k.pr > 0.9) k.p = 1;
      const al = k.s === 'drop' || k.s === 'block' ? 1 - lin(k.a, 1, 1.5) : 1;
      if (al < 0.99 && !k.tag && hash(k.x * 7 + k.y) > al) continue;
      const x = X(k.x);
      if (x < x0 - 8 || x > xm + 6) continue;
      tok(L, x, k.y, k.k, k.p, k.s === 'queue' ? null : gl, al);
    }
    // luci della sala
    li.push({ x: X(214), y: 30, r: 240, c: [0.55, 0.7, 1], k: 0.75, x0, x1: xm });
    li.push({ x: X(230), y: 130, r: 150, c: [0.5, 0.95, 1], k: 0.4 * (1 - hot * 0.6), x0, x1: xm });
    if (hot > 0) {
      const p = 0.5 + 0.5 * Math.sin(t * 4.2);
      li.push({ x: X(216), y: 120, r: 230, c: [1.2, 0.22, 0.35], k: hot * (0.5 + 0.3 * p), x0, x1: xm });
      gl.push([X(216), 130, 190, [1, 0.15, 0.3], 0.07 * hot * (0.6 + 0.4 * p), 100]);
      for (let k = 0; k < 10; k++) {
        const q = (t * 0.6 + k * 0.1) % 1;
        gl.push([X(140 + k * 14) + Math.sin(q * 6 + k) * 3, 60 - q * 34, 6 + q * 7, [1, 0.45, 0.5], 0.1 * hot * (1 - q)]);
      }
    }
    // tre indicatori
    const pan = (x, lab, val, fr, hi) => {
      const X0 = X(x);
      L.rect(X0, 14, 126, 34, c('#38354e'));
      L.rect(X0 + 1, 15, 124, 32, INK, 255);
      L.text('body', lab, X0 + 7, 20, hi ? MG2 : c('#c4b6ec'), 255);
      L.text('body', val, X0 + 119 - tw('body', val), 20, hi ? MG : CR, 255);
      L.rect(X0 + 7, 37, 112, 5, c('#2e245f'), 255);
      L.rect(X0 + 7, 37, Math.max(2, Math.round(112 * cl(fr))), 5, hi ? MG : AZ, 255);
      for (let k = 1; k < 8; k++) L.rect(X0 + 7 + k * 14, 37, 1, 5, INK, 255);
      gl.push([X0 + 62, 31, 64, rgb(hi ? MG : AZ), 0.07, 26]);
    };
    (st.panels || []).slice(0, 3).forEach((p, i) => pan(20 + i * 135, p.label, p.val, p.frac, p.hot));
    // firewall
    const fy = st.fw;
    if (fy !== undefined && fy > 0) {
      const y = Math.round(mix(-40, 72, back(cl(fy))));
      const x = X(452);
      L.rect(x - 13, y, 27, 30, c('#d7d4e2'));
      L.rect(x - 13, y + 28, 27, 2, c('#aaa7ba'));
      L.box(x - 13, y, 27, 30, c('#7f7b94'));
      L.rect(x - 10, y + 4, 21, 15, c('#1b4a48'));
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 3; i++)
          L.rect(x - 9 + i * 7 - (j & 1 ? 3 : 0) + (j & 1 && i == 0 ? 3 : 0), y + 5 + j * 5, j & 1 && i == 0 ? 3 : 6, 4, c('#e29545'), 200);
      L.rect(x - 9, y + 22, 3, 3, GR, 255);
      L.rect(x - 4, y + 22, 3, 3, t > 95.3 && ((t * 3) | 0) % 2 ? MG : c('#4a2433'), 255);
      if (fy >= 1) gl.push([x, y + 12, 30, [0.5, 1, 0.6], 0.16]);
    }
  },
};
