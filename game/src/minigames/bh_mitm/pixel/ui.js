import * as _m1 from './base.js';
import * as _m2 from './stage.js';
// Interfaccia disegnata sopra la scena (layer U): sottotitoli, fumetti, telefono, orologio, etichette
const { E, W, H, Layer, tw, c, FB, AZ, AZ2, MG, MG2, AM, CR, INK, rgb, cl, lin, back, hash } = _m1;
const { PROBLEMI } = E;
const T_ = (l) => (Array.isArray(l) ? l.map((p) => p.t ?? p).join('') : l);
const bw = (lines, f = 'body') => Math.max(...lines.map((l) => tw(f, T_(l)))) + 16;
const U = new Layer(W, H);
U.guard = true;
function bubble(x, y, lines, o = {}) {
  const f = o.f || 'body',
    lh = o.lh || 14,
    w = o.w || bw(lines, f),
    h = lines.length * lh + 10,
    a = o.a ?? 1;
  if (a <= 0) return;
  const k = back(cl(a)),
    yy = Math.round(y + (1 - k) * 8);
  if (a < 0.25) return;
  U.rr(x + 2, yy + 2, w, h, INK, 255, 3);
  U.rr(x, yy, w, h, o.bg ?? CR, 255, 3);
  const tx = x + (o.tail ?? 14);
  if (o.tail !== false && !o.up) for (let j = 0; j < 6; j++) U.rect(tx, yy + h + j, 6 - j, 1, o.bg ?? CR);
  lines.forEach((l, i) => {
    let xx = x + 8;
    if (tw(f, T_(l)) + 12 > w) PROBLEMI.add(`fumetto troppo stretto: "${T_(l)}"`);
    const parts = Array.isArray(l) ? l : [l];
    for (const p of parts) {
      const s = p.t ?? p;
      if (p.bg) U.rect(xx - 1, yy + 6 + i * lh - 1, tw(f, s) + 1, 13, p.bg);
      xx = U.text(f, s, xx, yy + 6 + i * lh + 1, p.c ?? o.fg ?? INK);
    }
  });
  return { w, h, y: yy };
}
function wrap(s, w) {
  const o = [];
  let l = '';
  for (const p of s.split(' ')) {
    const n = l ? l + ' ' + p : p;
    if (tw('body', n) > w) {
      o.push(l);
      l = p;
    } else l = n;
  }
  o.push(l);
  return o;
}
// scritta con ombra; etichetta a bandierina sopra un punto (chi e' chi); targhetta (IP, comandi)
const label = (s, x, y, col = CR, f = 'body') => {
  U.text(f, s, Math.round(x) + 1, y + 1, INK);
  U.text(f, s, Math.round(x), y, col);
};
const flag = (s, x, y, col = AM) => {
  const w = tw('body', s) + 9;
  x = Math.round(x);
  y = Math.round(y);
  U.rr(x - (w >> 1), y - 24, w, 15, col, 255, 2);
  for (let j = 0; j < 4; j++) U.rect(x - 3 + j, y - 9 + j, 7 - 2 * j, 1, col);
  U.text('body', s, x - (w >> 1) + 5, y - 21, INK);
};
const targa = (s, x, y, bg = c('#8a1c52'), fg = CR) => {
  const w = tw('body', s) + 14;
  U.rr(Math.round(x - w / 2), Math.round(y), w, 16, bg, 255, 2);
  U.text('body', s, Math.round(x - w / 2) + 7, Math.round(y) + 3, fg);
};
function sig(x, y, n, col) {
  for (let i = 0; i < 4; i++) U.rect(x + i * 4, y + 8 - (i * 2 + 2), 3, i * 2 + 2, i < n ? col : c('#c4b6ec'));
}
function netList(x, y, a, rows) {
  if (a <= 0.2) return;
  const w = 132,
    h = rows.length * 17 + 8;
  const k = back(cl(a));
  y = Math.round(y + (1 - k) * 8);
  U.rr(x + 2, y + 2, w, h, INK, 255, 3);
  U.rr(x, y, w, h, CR, 255, 3);
  for (let j = 0; j < 6; j++) U.rect(x + 18, y + h + j, 6 - j, 1, CR);
  rows.forEach((r, i) => {
    const yy = y + 4 + i * 17;
    if (r.sel) U.rr(x + 3, yy, w - 6, 16, r.sel, 255, 1);
    U.text('body', r.name, x + 9, yy + 3, r.sel ? CR : INK);
    sig(x + w - 27, yy + 4, r.n, r.sel ? CR : r.col || c('#2190a2'));
  });
}
function clock(x, y, s, a) {
  if (a <= 0) return;
  const w = tw('title', s);
  U.rr(x - 10, y - 9, w + 18, 43, INK, 255, 3);
  U.rr(x - 8, y - 7, w + 14, 39, c('#2c0d2e'), 255, 2);
  U.text('title', s, x, y, AM);
}
// telefono 112x192: contenuto(ui) riceve X,Y,ww (area utile) e i widget ct (testo centrato), btn, attesa
function phone(x, y, titolo, contenuto, t = 0) {
  const w = 112,
    h = 192;
  U.rr(x + 3, y + 3, w, h, INK, 0, 5);
  U.rr(x, y, w, h, c('#38354e'), 0, 5);
  U.rr(x + 1, y + 1, w - 2, h - 2, c('#57536e'), 0, 5);
  U.rr(x + 5, y + 7, w - 10, h - 14, CR, 0, 2);
  U.rect(x + 48, y + 3, 16, 2, INK);
  const X = x + 5,
    Y = y + 7,
    ww = w - 10;
  const ct = (f, s, dy, col = INK) => {
    if (tw(f, s) > ww - 4) PROBLEMI.add(`testo troppo largo nel telefono: "${s}"`);
    U.text(f, s, X + Math.round((ww - tw(f, s)) / 2), Y + dy, col);
  };
  U.rect(X, Y, ww, 20, c('#8a1c52'));
  ct('body', titolo, 5, CR);
  const btn = (s, dy = 148, pr = false, col = c('#166179')) => {
    const yy = Y + dy + (pr ? 1 : 0);
    U.rr(X + 8, yy, ww - 16, 20, pr ? INK : col, 0, 2);
    ct('body', s, dy + 5 + (pr ? 1 : 0), CR);
  };
  const riga = (a, b, dy) => {
    if (tw('body', a) + tw('body', b) > ww - 32) PROBLEMI.add(`riga del telefono troppo piena: "${a} ${b}"`);
    U.box(X + 8, Y + dy, ww - 16, 24, c('#aaa7ba'));
    U.text('body', a, X + 14, Y + dy + 7, INK);
    U.text('body', b, X + ww - 14 - tw('body', b), Y + dy + 7, c('#166179'));
  };
  const attesa = (dy = 86, r = 14) => {
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4,
        d = ((((t * 8) | 0) % 8) - k + 8) % 8;
      U.rect(
        X + ww / 2 - 2 + Math.round(Math.cos(a) * r),
        Y + dy - 1 + Math.round(Math.sin(a) * r),
        4,
        4,
        d < 2 ? c('#166179') : d < 4 ? c('#4bcbd8') : c('#d7d4e2'),
      );
    }
  };
  const avviso = (dy = 34) => {
    U.poly(
      [
        [X + 51, Y + dy],
        [X + 69, Y + dy + 30],
        [X + 33, Y + dy + 30],
      ],
      c('#e29545'),
    );
    U.rect(X + 50, Y + dy + 10, 3, 10, INK);
    U.rect(X + 50, Y + dy + 23, 3, 3, INK);
  };
  const spunta = (dy = 46) => {
    U.ell(X + 51, Y + dy, 16, 16, c('#33735a'));
    U.line(X + 43, Y + dy, X + 49, Y + dy + 6, CR, 3);
    U.line(X + 49, Y + dy + 6, X + 59, Y + dy - 6, CR, 3);
  };
  contenuto({ X, Y, ww, ct, btn, riga, attesa, avviso, spunta, U });
}
// busta piccola (k 'u' vera / 'a' attacco) o pagina di risposta
function tok(L, x, y, k, page, gl, al = 1) {
  x = Math.round(x);
  y = Math.round(y);
  const a = k === 'a',
    col = a ? MG : AZ;
  if (page) {
    const cc = a ? c('#ff8b8b') : CR;
    L.rect(x - 4, y - 5, 9, 11, a ? c('#8a1c52') : c('#166179'), 255);
    L.rect(x - 3, y - 4, 7, 9, cc, 255);
    L.rect(x - 3, y - 4, 7, 2, col, 255);
    L.rect(x - 2, y, 5, 1, c('#7f7b94'), 255);
    L.rect(x - 2, y + 2, 4, 1, c('#7f7b94'), 255);
  } else {
    L.rect(x - 6, y - 5, 13, 10, a ? c('#c92a5f') : c('#2190a2'), 255);
    L.rect(x - 5, y - 4, 11, 8, a ? MG2 : CR, 255);
    L.line(x - 5, y - 4, x, y, col, 1, 255);
    L.line(x + 5, y - 4, x, y, col, 1, 255);
  }
  if (gl && al > 0.3) gl.push([x, y, 11, rgb(col), 0.16 * al]);
}
const fmt = (n) => (n >= 1000 ? Math.floor(n / 1000) + '.' + String(Math.floor(n % 1000)).padStart(3, '0') : String(Math.floor(n)));
const cursore = (x, y) =>
  ['X', 'XX', 'XoX', 'XooX', 'XoooX', 'XooooX', 'XoooooX', 'XooXXXX', 'XoX', 'XX'].forEach((r, j) =>
    [...r].forEach((ch, i) => U.px((x | 0) + i, (y | 0) + j, ch == 'X' ? INK : CR)),
  );
// ---------- primo piano: lo schermo dell'attaccante visto da dietro il cappuccio.
// allSchermo(F,t) prima dei testi, cappuccio() dopo. Area utile dello schermo 42..438 x 17..187; il cappuccio copre x>300, y>90
const HB = new Layer(W, H);
function allSchermo(F, t) {
  const { comp } = _m2;
  const L = comp;
  allSchermo.t = t;
  L.only = null;
  F.gl = [];
  F.gl.pt = [];
  F.li = [];
  L.c.fill(c('#2a1a48'));
  L.e.fill(0);
  for (let x = 0; x < W; x += 40) L.rect(x, 0, 1, FB, c('#211a47'));
  // schermo
  L.rr(34, 10, 412, 186, c('#38354e'), 0, 4);
  L.rr(36, 12, 408, 182, c('#57536e'), 0, 4);
  L.rect(42, 17, 396, 170, c('#24123a'), 255);
  for (let y = 17; y < 187; y += 2) L.rect(42, y, 396, 1, c('#2c163f'), 255);
  F.light(L, () => [0.5, 0.36, 0.7], [{ x: 240, y: 150, r: 300, c: [1, 0.25, 0.5], k: 0.9 }]);
  F.glow(240, 100, 300, rgb(MG), 0.1, 0, W, 150);
  // spalle e cappuccio in controluce
  if (!allSchermo.h) {
    const S = HB;
    S.clear();
    const a = c('#1c1238'),
      d = c('#120c28');
    S.blob(
      [
        [262, H],
        [268, 206],
        [300, 180],
        [330, 168],
        [392, 168],
        [424, 180],
        [456, 206],
        [464, H],
      ],
      a,
    );
    S.blob(
      [
        [318, 190],
        [313, 146],
        [324, 112],
        [346, 95],
        [376, 95],
        [398, 112],
        [409, 146],
        [404, 190],
        [361, 202],
      ],
      a,
    );
    S.only = a;
    S.blob(
      [
        [330, 120],
        [322, 150],
        [324, 178],
        [340, 196],
        [330, 204],
        [312, 190],
        [308, 150],
      ],
      c('#2a1a4c'),
    );
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < 50; i++) {
        const u = i / 50;
        S.rect(328 + u * 66, 184 + k * 7 + Math.sin(u * 3.14) * (9 + k * 3), 2, 2, d);
      }
    }
    for (let i = 0; i < 78; i++) S.px(361 + Math.sin((i / 78) * 3.1) * 3, 96 + i, d);
    S.blob(
      [
        [392, 118],
        [404, 150],
        [400, 184],
        [412, 186],
        [416, 150],
      ],
      d,
    );
    S.only = null;
    S.rim(0, -1, MG, 255, 0, 216);
    S.rim(0, -1, MG, 255, 0, 216);
    S.rim(-1, 0, c('#c92a5f'), 255, 0, 216);
    S.rim(1, 0, c('#7460ba'), 255, 0, 216);
    allSchermo.h = 1;
  }
}
function cappuccio() {
  const b = Math.round(Math.sin(allSchermo.t * 1.7) * 1 + 1);
  for (let y = 0; y < FB; y++)
    for (let x = 0; x < W; x++) {
      const sy = y - b - 0;
      if (sy < 0 || sy >= H) continue;
      const v = HB.c[sy * W + x];
      if (v >= 0) U.c[y * W + x] = v;
    }
}

export { U, bubble, bw, wrap, label, flag, targa, netList, clock, phone, tok, fmt, cursore, allSchermo, cappuccio };
