import * as E from './engine.js';
// Costanti e funzioni comuni a tutte le stanze e alle storie
const { PROBLEMI, W, H, Layer, tw, hex } = E;
const c = hex;
const FY = 196,
  FB = 218,
  SLOT = 484; // inizio pavimento, bordo della sezione, passo tra due stanze
const AZ = c('#4bcbd8'),
  AZ2 = c('#9cf0ee'),
  MG = c('#f4506f'),
  MG2 = c('#ffc7bd'),
  AM = c('#ffc663'),
  CR = c('#fffaf0'),
  INK = c('#171233'),
  VERDE = c('#b3d67f');
const rgb = (v) => [(v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  lin = (t, a, b) => cl((t - a) / (b - a)),
  ez = (v) => v * v * (3 - 2 * v),
  ez2 = (v) => (v < 0.5 ? 8 * v ** 4 : 1 - 8 * (1 - v) ** 4),
  back = (v) => 1 + 2.2 * (v - 1) ** 3 + 1.2 * (v - 1) ** 2,
  mix = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b, e = ez) => e(lin(t, a, b));
const hash = (n) => {
  const s = Math.sin(n * 127.1 + 3.7) * 43758.5453;
  return s - Math.floor(s);
};
const mkRnd = (seed) => {
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  return { rnd, ri: (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick: (a) => a[Math.floor(rnd() * a.length)] };
};
// finestra: buca lo sfondo, dietro si vede la citta' con la pioggia
const win = (B, ...q) => {
  const win = (x, y, w, h, n, fr) => {
    B.rect(x - 4, y - 4, w + 8, h + 8, c('#3a2450'));
    B.rect(x - 3, y - 3, w + 6, 1, fr);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) B.hole(x + i, y + j);
    for (let k = 1; k < n; k++) B.rect(x + Math.round((w * k) / n) - 1, y, 3, h, c('#3a2450'));
    B.rect(x, y + Math.round(h * 0.3), w, 2, c('#3a2450'));
    B.rect(x - 7, y + h + 3, w + 14, 4, c('#b07a72'));
    B.rect(x - 7, y + h + 7, w + 14, 1, c('#5c3650'));
  };
  win(...q);
};
// --- percorsi: linee spezzate e curve con lunghezza, .at(u) -> [x,y,nx,ny]
const bez = (a, k, b, n = 60) => {
  const o = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      u = 1 - t;
    o.push([u * u * a[0] + 2 * u * t * k[0] + t * t * b[0], u * u * a[1] + 2 * u * t * k[1] + t * t * b[1]]);
  }
  return o;
};
const mkPath = (pts) => {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const T = L[L.length - 1];
  return {
    len: T,
    at(u) {
      const d = cl(u) * T;
      let i = 1;
      while (i < L.length - 1 && L[i] < d) i++;
      const k = (d - L[i - 1]) / Math.max(0.001, L[i] - L[i - 1]);
      const a = pts[i - 1],
        b = pts[i];
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        m = Math.hypot(dx, dy) || 1;
      return [a[0] + dx * k, a[1] + dy * k, -dy / m, dx / m];
    },
  };
};
// testo dentro un pannello largo max: se non ci sta, controlla.js lo segnala. L = U o il layer della scena
const scritta = (L, f, s, x, y, max, col = INK, e = 255) => {
  if (tw(f, s) > max) E.PROBLEMI.add(`testo piu' largo del suo pannello (${tw(f, s)}/${max} px): "${s}"`);
  return L.text(f, s, Math.round(x), Math.round(y), col, e);
};
export {
  scritta,
  E,
  PROBLEMI,
  W,
  H,
  Layer,
  tw,
  c,
  FY,
  FB,
  SLOT,
  AZ,
  AZ2,
  MG,
  MG2,
  AM,
  CR,
  INK,
  VERDE,
  rgb,
  cl,
  lin,
  ez,
  ez2,
  back,
  mix,
  seg,
  hash,
  mkRnd,
  win,
  bez,
  mkPath,
};
