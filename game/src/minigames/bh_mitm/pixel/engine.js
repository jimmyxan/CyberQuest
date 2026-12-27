// Motore pixel art: niente antialias, luci per pixel, dithering di Bayer e palette fissa
import FONT from './font.js';
const W = 480,
  H = 270,
  VIS = 223; // righe della scena: sotto ci sono solo i sottotitoli
const hex = (h) => parseInt(h.slice(1), 16);
const PAL = [
  '#0f0b24',
  '#171233',
  '#211a47',
  '#2e245f',
  '#3f327c',
  '#56459c',
  '#7460ba',
  '#9a87d4',
  '#c4b6ec',
  '#0b2438',
  '#0f3f57',
  '#166179',
  '#2190a2',
  '#4bcbd8',
  '#9cf0ee',
  '#e4fffa',
  '#2c0d2e',
  '#541440',
  '#8a1c52',
  '#c92a5f',
  '#f4506f',
  '#ff8b8b',
  '#ffc7bd',
  '#2a1528',
  '#4d2432',
  '#7d3b34',
  '#b5613a',
  '#e29545',
  '#ffc663',
  '#ffe9ae',
  '#0f2a30',
  '#1b4a48',
  '#33735a',
  '#66a567',
  '#b3d67f',
  '#4a2433',
  '#7d4240',
  '#b36b52',
  '#dc9c74',
  '#f8cfa4',
  '#9c6a50',
  '#c68f62',
  '#e6b880',
  '#7a4a86',
  '#a3648e',
  '#cf8792',
  '#eeb39a',
  '#5e3a78',
  '#211f33',
  '#38354e',
  '#57536e',
  '#7f7b94',
  '#aaa7ba',
  '#d7d4e2',
  '#fffaf0',
];
const pr = PAL.map((h) => {
  const v = hex(h);
  return [v >> 16, (v >> 8) & 255, v & 255];
});
const LUT = new Uint32Array(32768);
for (let i = 0; i < 32768; i++) {
  const r = ((i >> 10) & 31) * 8.226,
    g = ((i >> 5) & 31) * 8.226,
    b = (i & 31) * 8.226;
  let bd = 1e9,
    bi = 0;
  for (let k = 0; k < pr.length; k++) {
    const dr = r - pr[k][0],
      dg = g - pr[k][1],
      db = b - pr[k][2],
      rm = (r + pr[k][0]) / 2 / 256;
    const d = (2 + rm) * dr * dr + 4 * dg * dg + (3 - rm) * db * db;
    if (d < bd) {
      bd = d;
      bi = k;
    }
  }
  LUT[i] = hex(PAL[bi]);
}
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47);
const PROBLEMI = new Set();
const tw = (f, s) => {
  let w = 0;
  for (const c of s) w += (FONT[f].g[c] || FONT[f].g['?'])[0];
  return w;
};

class Layer {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.c = new Int32Array(w * h).fill(-1);
    this.e = new Uint8Array(w * h);
    this.only = null;
    this.ox = 0;
    this.oy = 0;
  }
  clear() {
    this.c.fill(-1);
    this.e.fill(0);
    this.only = null;
    return this;
  }
  px(x, y, c, e = 0) {
    x = Math.floor(x + this.ox);
    y = Math.floor(y + this.oy);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    if (this.only !== null && !(Array.isArray(this.only) ? this.only.includes(this.c[i]) : this.c[i] === this.only)) return;
    this.c[i] = c;
    this.e[i] = e;
  }
  hole(x, y) {
    x += this.ox;
    y += this.oy;
    if (x >= 0 && x < this.w && y >= 0 && y < this.h) this.c[y * this.w + x] = -1;
  }
  rect(x, y, w, h, c, e = 0) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c, e);
  }
  box(x, y, w, h, c, e = 0) {
    this.rect(x, y, w, 1, c, e);
    this.rect(x, y + h - 1, w, 1, c, e);
    this.rect(x, y, 1, h, c, e);
    this.rect(x + w - 1, y, 1, h, c, e);
  }
  rr(x, y, w, h, c, e = 0, r = 2) {
    for (let j = 0; j < h; j++) {
      const d = Math.min(j, h - 1 - j),
        k = d < r ? r - d - (d > 0 && r > 2 ? 1 : 0) : 0;
      this.rect(x + k, y + j, w - 2 * k, 1, c, e);
    }
  }
  ell(cx, cy, rx, ry, c, e = 0) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const a = (x + 0.5 - cx) / rx,
          b = (y + 0.5 - cy) / ry;
        if (a * a + b * b <= 1) this.px(x, y, c, e);
      }
  }
  ring(cx, cy, r, w, c, e = 0) {
    for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++)
      for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (d <= r && d > r - w) this.px(x, y, c, e);
      }
  }
  poly(p, c, e = 0) {
    let y0 = 1e9,
      y1 = -1e9;
    for (const q of p) {
      y0 = Math.min(y0, q[1]);
      y1 = Math.max(y1, q[1]);
    }
    for (let y = Math.floor(y0); y <= y1; y++) {
      const yy = y + 0.5,
        xs = [];
      for (let i = 0; i < p.length; i++) {
        const a = p[i],
          b = p[(i + 1) % p.length];
        if (a[1] <= yy !== b[1] <= yy) xs.push(a[0] + ((yy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) this.px(x, y, c, e);
    }
  }
  blob(p, c, e = 0) {
    const o = [],
      n = p.length;
    for (let i = 0; i < n; i++) {
      const a = p[(i + n - 1) % n],
        b = p[i],
        d = p[(i + 1) % n],
        f = p[(i + 2) % n];
      for (let k = 0; k < 6; k++) {
        const t = k / 6,
          t2 = t * t,
          t3 = t2 * t;
        o.push(
          [0, 1].map(
            (q) =>
              0.5 *
              (2 * b[q] + (d[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * d[q] - f[q]) * t2 + (3 * b[q] - a[q] - 3 * d[q] + f[q]) * t3),
          ),
        );
      }
    }
    this.poly(o, c, e);
  }
  line(x0, y0, x1, y1, c, w = 1, e = 0) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n,
        y = y0 + ((y1 - y0) * i) / n;
      if (w <= 1) this.px(Math.round(x), Math.round(y), c, e);
      else if (w < 3) this.rect(Math.round(x - w / 2), Math.round(y - w / 2), w, w, c, e);
      else this.ell(x, y, w / 2, w / 2, c, e);
    }
  }
  limb(pts, w, c) {
    for (let i = 0; i + 1 < pts.length; i++) this.line(...pts[i], ...pts[i + 1], c, w);
  }
  text(f, s, x, y, c, e = 0) {
    const xi = x + this.ox,
      wi = tw(f, s);
    if (this.w === W && s.trim() && this.guard && (xi < 0 || xi + wi > W + 1)) PROBLEMI.add(`testo fuori schermo: "${s}"`);
    for (const ch of s) {
      if (!FONT[f].g[ch]) PROBLEMI.add(`carattere assente nel font ${f}: "${ch}" (in "${s}")`);
      const g = FONT[f].g[ch] || FONT[f].g['?'];
      for (let i = 0; i < g[1].length; i += 2) this.px(x + g[1][i], y + g[1][i + 1], c, e);
      x += g[0];
    }
    return x;
  }
  blit(s, x, y, flip = false) {
    x = Math.round(x);
    y = Math.round(y);
    for (let j = 0; j < s.h; j++) {
      const Y = y + j;
      if (Y < 0 || Y >= this.h) continue;
      for (let i = 0; i < s.w; i++) {
        const v = s.c[j * s.w + i];
        if (v < 0) continue;
        const X = x + (flip ? s.w - 1 - i : i);
        if (X < 0 || X >= this.w) continue;
        this.c[Y * this.w + X] = v;
        this.e[Y * this.w + X] = s.e[j * s.w + i];
      }
    }
  }
  // luce di taglio: colora i pixel di bordo rivolti verso (dx,dy)
  rim(dx, dy, c, e = 120, y0 = 0, y1 = 1e9) {
    const src = this.c.slice();
    for (let y = Math.max(0, y0); y < Math.min(this.h, y1); y++)
      for (let x = 0; x < this.w; x++) {
        const i = y * this.w + x;
        if (src[i] < 0 || this.e[i] > 200) continue;
        const X = x + dx,
          Y = y + dy;
        if (X < 0 || Y < 0 || X >= this.w || Y >= this.h || src[Y * this.w + X] < 0) {
          this.c[i] = c;
          this.e[i] = e;
        }
      }
  }
}
class Frame {
  // buffer finale in RGB float
  constructor() {
    this.r = new Float32Array(W * H);
    this.g = new Float32Array(W * H);
    this.b = new Float32Array(W * H);
    this.out = new Uint32Array(W * H);
    this.lr = new Float32Array(W * H);
    this.lg = new Float32Array(W * H);
    this.lb = new Float32Array(W * H);
  }
  // comp: layer di schermo -> colore illuminato
  light(L, amb, lights, x0 = 0, x1 = W) {
    // matrici riusate a ogni fotogramma; amb è uguale per tutta la colonna; sotto VIS ci sono solo i sottotitoli
    const { lr, lg, lb } = this;
    for (let x = x0; x < x1; x++) {
      const [ar, ag, ab] = amb(x);
      for (let i = x; i < W * VIS; i += W) {
        lr[i] = ar;
        lg[i] = ag;
        lb[i] = ab;
      }
    }
    for (const l of lights) {
      const ax = Math.max(x0, Math.floor(l.x - l.r), l.x0 ?? 0),
        bx = Math.min(x1, Math.ceil(l.x + l.r), l.x1 ?? W),
        lx = l.x,
        rr = l.r * l.r,
        lk = l.k,
        cone = l.cone || 0,
        [cr, cg, cb] = l.c,
        yEnd = Math.min(VIS, l.y + l.r);
      for (let y = Math.max(0, Math.floor(l.y - l.r)); y < yEnd; y++) {
        const dy = y - l.y;
        for (let x = ax; x < bx; x++) {
          const dx = x - lx,
            d = (dx * dx + dy * dy) / rr;
          if (d >= 1) continue;
          let k = (1 - d) * (1 - d) * lk;
          if (cone) {
            if (dy <= 0) k *= 0.12;
            else {
              const q = Math.abs(dx) / (dy * cone + 6);
              k *= q < 0.75 ? 1 : q > 1.2 ? 0.12 : 1 - ((q - 0.75) / 0.45) * 0.88;
            }
          }
          const i = y * W + x;
          lr[i] += cr * k;
          lg[i] += cg * k;
          lb[i] += cb * k;
        }
      }
    }
    const { r, g, b } = this,
      col = L.c,
      em = L.e;
    for (let y = 0; y < VIS; y++)
      for (let i = y * W + x0, end = y * W + x1; i < end; i++) {
        const c = Math.max(0, col[i]),
          e = em[i] / 255;
        r[i] = (c >> 16) * (lr[i] * (1 - e) + e);
        g[i] = ((c >> 8) & 255) * (lg[i] * (1 - e) + e);
        b[i] = (c & 255) * (lb[i] * (1 - e) + e);
      }
  }
  glow(x, y, r, c, k, x0 = 0, x1 = W, ry = r) {
    for (let j = Math.max(0, Math.floor(y - ry)); j < Math.min(H, y + ry); j++)
      for (let i = Math.max(x0, Math.floor(x - r)); i < Math.min(x1, x + r); i++) {
        const d = ((i - x) / r) ** 2 + ((j - y) / ry) ** 2;
        if (d >= 1) continue;
        const q = (1 - d) ** 2 * k * 255,
          n = j * W + i;
        this.r[n] += c[0] * q;
        this.g[n] += c[1] * q;
        this.b[n] += c[2] * q;
      }
  }
  cone(x, y, h, w0, w1, c, k, x0 = 0, x1 = W) {
    for (let j = 0; j < h; j++) {
      const w = w0 + ((w1 - w0) * j) / h,
        a = k * (1 - j / h) ** 1.2 * 255;
      for (let i = Math.max(x0, Math.floor(x - w)); i < Math.min(x1, x + w); i++) {
        const q = a * (1 - (Math.abs(i - x) / w) ** 3),
          n = (y + j) * W + i;
        if (n < 0 || n >= W * H) continue;
        this.r[n] += c[0] * q;
        this.g[n] += c[1] * q;
        this.b[n] += c[2] * q;
      }
    }
  }
  add(x, y, c, k) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const n = y * W + x;
    this.r[n] += c[0] * k * 255;
    this.g[n] += c[1] * k * 255;
    this.b[n] += c[2] * k * 255;
  }
  mirror(y0, y1, k, x0, x1, t, wob = 1) {
    for (let y = y0; y < y1; y++) {
      const sy = y0 - 1 - Math.floor((y - y0) * 2.2);
      if (sy < 0) break;
      const o = Math.round(Math.sin(y * 1.7 + t * 3) * wob);
      for (let x = x0; x < x1; x++) {
        const s = sy * W + Math.max(x0, Math.min(x1 - 1, x + o)),
          n = y * W + x;
        this.r[n] += this.r[s] * k;
        this.g[n] += this.g[s] * k;
        this.b[n] += this.b[s] * k;
      }
    }
  }
  finish(mul = 1) {
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (y >= VIS) {
          this.out[y * W + x] = 0x171233;
          continue;
        }
        const i = y * W + x,
          d = BAY[(y & 3) * 4 + (x & 3)] * 13,
          q = (v) => {
            v = v * mul + d;
            return v < 0 ? 0 : v > 255 ? 31 : v >> 3;
          };
        this.out[i] = LUT[(q(this.r[i]) << 10) | (q(this.g[i]) << 5) | q(this.b[i])];
      }
  }
}
// passaggio a retino da old a out: k = 0 solo old, 1 solo out
function dissolve(out, old, k) {
  if (k >= 1) return;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (BAY[(y & 3) * 4 + (x & 3)] + 0.47 >= k) out[y * W + x] = old[y * W + x];
}
export { dissolve, PROBLEMI, W, H, Layer, Frame, FONT, tw, hex, PAL, LUT };
