import * as _m1 from '../base.js';
import * as A from '../actors.js';
const { c, FY, FB, H, hash, rgb, mkRnd, win, AZ, AZ2, MG, MG2, AM, CR, INK, tw } = _m1;
const bc2 = ['#33735a', '#c92a5f', '#2190a2', '#e29545', '#7460ba', '#b3d67f', '#f4506f', '#4bcbd8'];
// Strada con lampione, distributore, cavo e pioggia. o.facade={sign,poster}: facciata di un locale; senza, rastrelliera e cartello bici.
// stato: street(L,F,X,t,a,b) per disegnare personaggi e oggetti in primo piano (X accetta le coordinate 490..950)
export default {
  base: 484,
  outdoor: true,
  amb: () => [0.5, 0.47, 0.82],
  anchors: { lampione: [707, 58], rastrelliera: [766, 187], porta: [834, 206] },
  build(B, o, { rnd, ri, pick }) {
    const DK = c('#171233');
    {
      // marciapiede
      B.rect(490, FY, 462, FB - FY, c('#5c598f'));
      B.rect(490, FY, 462, 2, c('#8682bd'));
      for (let x = 478; x < 960; x += 34) B.line(x + 8, FY + 2, x - 4, FB, c('#454279'));
      B.rect(490, FY + 9, 462, 1, c('#454279'));
      // muretto con grata
      B.rect(490, 170, 462, FY - 170, c('#4a3f86'));
      B.rect(490, 168, 462, 3, c('#6f63b4'));
      for (let j = 0; j < 4; j++) for (let x = 490 + (j & 1) * 7; x < 952; x += 14) B.rect(x, 172 + j * 6, 1, 6, c('#3a3070'));
      for (let j = 1; j < 4; j++) B.rect(490, 171 + j * 6, 462, 1, c('#3a3070'));
      // pali e cavo
      // lampione
      B.rect(676, 52, 4, 152, c('#2b2360'));
      B.rect(676, 52, 1, 152, c('#6f63b4'));
      B.rect(673, 196, 10, 10, c('#2b2360'));
      B.rect(678, 50, 34, 3, c('#2b2360'));
      B.rect(700, 53, 16, 4, c('#2b2360'));
      B.rect(701, 57, 14, 2, c('#ffe9ae'), 255);
      if (!o.facade) {
        // rastrelliera
        for (const x of [769, 793]) {
          B.ring(x, 190, 9, 2, c('#9a87d4'));
          B.rect(x - 9, 190, 2, 16, c('#9a87d4'));
          B.rect(x + 7, 190, 2, 16, c('#9a87d4'));
          for (let j = 0; j < 9; j++) for (let i = -6; i < 6; i++);
        }
        B.rect(756, 205, 50, 2, c('#7460ba'));
        // cestino, idrante
        B.rect(852, 184, 16, 22, c('#33735a'));
        B.rect(850, 182, 20, 3, c('#66a567'));
        B.rect(855, 188, 2, 14, c('#1b4a48'));
        B.rect(861, 188, 2, 14, c('#1b4a48'));
        // cartello bici
        B.rect(806, 140, 2, 66, c('#7f7b94'));
        B.rr(796, 122, 22, 22, c('#2190a2'), 60);
        B.ring(803, 136, 4, 1, c('#fffaf0'), 90);
        B.ring(812, 136, 4, 1, c('#fffaf0'), 90);
        B.line(803, 135, 806, 129, c('#fffaf0'), 1, 90);
        B.line(806, 129, 811, 135, c('#fffaf0'), 1, 90);
      } else {
        // New Club
        B.rect(736, 86, 196, 120, c('#5a3a86'));
        B.rect(732, 82, 204, 6, c('#7a4f9e'));
        B.rect(732, 88, 204, 2, c('#3a2460'));
        for (let y = 94; y < 204; y += 9) for (let x = 736 + (((y / 9) | 0) & 1) * 9; x < 930; x += 18) B.rect(x, y, 1, 8, c('#4a2f74'));
        for (let y = 93; y < 204; y += 9) B.rect(736, y, 196, 1, c('#4a2f74'));
        B.rect(760, 94, 148, 34, c('#241246'));
        B.box(760, 94, 148, 34, c('#8a1c52'));
        B.rect(812, 140, 44, 66, c('#241246'));
        B.rect(815, 143, 38, 63, c('#2c0d2e'));
        B.rect(833, 143, 2, 63, c('#241246'));
        B.rect(819, 150, 11, 36, c('#c92a5f'), 150);
        B.rect(838, 150, 11, 36, c('#c92a5f'), 150);
        B.rect(829, 172, 2, 8, c('#ffc663'));
        B.rect(837, 172, 2, 8, c('#ffc663'));
        B.rect(806, 136, 56, 4, c('#7a4f9e'));
        B.rect(754, 140, 36, 50, c('#fffaf0'));
        B.rect(756, 142, 32, 30, c('#c92a5f'));
        B.ell(772, 156, 8, 8, c('#1f5d63'));
        B.ell(774, 158, 5, 6, c('#eab088'));
        B.rect(765, 154, 4, 7, c('#ffc663'));
        {
          const p = o.facade.poster || '';
          B.text('body', p, 772 - Math.round(tw('body', p) / 2), 176, c('#211f33'));
        }
        for (const x of [880, 904]) {
          B.rect(x, 146, 18, 30, c('#241246'));
          B.rect(x + 2, 148, 14, 26, c('#7460ba'), 120);
          B.rect(x + 8, 148, 1, 26, c('#241246'));
        }
      }
      // distributore
      B.rect(560, 140, 38, 66, c('#8a1c52'));
      B.rect(560, 140, 38, 3, c('#f4506f'));
      B.rect(564, 147, 22, 40, c('#0f3f57'), 120);
      for (let j = 0; j < 4; j++) {
        for (let i = 0; i < 4; i++) B.rect(566 + i * 5, 149 + j * 10, 3, 6, c(pick(bc2)), 230);
        B.rect(564, 156 + j * 10, 22, 1, c('#9cf0ee'), 255);
      }
      B.rect(589, 150, 6, 12, c('#9cf0ee'), 255);
      B.rect(589, 166, 6, 3, c('#2c0d2e'));
      B.rect(565, 192, 20, 8, c('#2c0d2e'));
      B.rect(596, 140, 2, 66, c('#541440'));
    }
  },
  draw(L, F, X, t, s, x0, x1, o) {
    const li = F.li,
      gl = F.gl,
      a = Math.max(x0, X(490)),
      b = Math.min(x1, X(952));
    li.push({ x: X(707), y: 58, r: 215, c: [1.25, 0.74, 0.32], k: 1.05, cone: 0.7, x0: a, x1: b });
    gl.push([X(707), 59, 24, [1, 0.55, 0.12], 0.35]);
    F.cones.push([X(707), 60, 148, 8, 92, [1, 0.5, 0.18], 0.16, a, b]);
    li.push({ x: X(578), y: 170, r: 78, c: [0.4, 0.95, 1.05], k: 1.05, x0: a, x1: b });
    gl.push([X(576), 168, 40, rgb(AZ), 0.16]);
    li.push(
      o.facade
        ? { x: X(834), y: 120, r: 120, c: [1.1, 0.3, 0.75], k: 0.75, x0: a, x1: b }
        : { x: X(860), y: 120, r: 130, c: [0.75, 0.35, 0.9], k: 0.55, x0: a, x1: b },
    );
    if (o.facade) {
      const f = hash(Math.floor(t * 10)) > 0.985 ? 0.4 : 1;
      L.text('mid', o.facade.sign, X(834 - tw('mid', o.facade.sign) / 2), 103, f > 0.5 ? MG2 : c('#8a1c52'), 255);
      L.rect(X(766), 122, 136, 1, c('#ff8b8b'), 255);
      F.gl.push([X(834), 110, 90, [1, 0.3, 0.6], 0.3 * f, 34]);
      F.li.push({ x: X(834), y: 112, r: 100, c: [1.2, 0.35, 0.65], k: 0.8 * f, x0: a, x1: b });
      F.gl.push([X(834), 176, 30, [1, 0.25, 0.4], 0.16]);
      for (let k = 0; k < 4; k++) {
        const h = (2 + Math.abs(Math.sin(t * 3 + k * 1.4)) * 9) | 0;
        for (const x of [884, 908]) L.rect(X(x + k * 3), 170 - h, 2, h, c('#ff8b8b'), 230);
      }
    }
    if (s.street) s.street(L, F, X, t, a, b);
  },
};
