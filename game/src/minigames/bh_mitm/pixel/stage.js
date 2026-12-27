import * as B0 from './base.js';
import * as A from './actors.js';
import bar from './rooms/bar.js';
import strada from './rooms/strada.js';
import casa from './rooms/casa.js';
const STANZE = { bar, strada, casa };
// Palcoscenico: un unico mondo in sezione fatto di stanze affiancate (passo SLOT=484), inquadrato da una camera orizzontale.
//   const S=creaMondo([{room:'bar'},{room:'strada'},{room:'casa',who:'MARCO'}]);
//   S.draw(cx,t,stato,x0,x1)   cx = camera; S.cx(i) inquadra la stanza i; x0..x1 = fascia di schermo (inquadrature affiancate)
const { E, W, H, Layer, c, FY, FB, SLOT, AZ, AZ2, AM, CR, MG, rgb, hash, mkRnd, bez, mkPath, tw } = B0;
const mkSky = () => {
  const L = new Layer(W, H);
  const cs = [
    [23, 18, 51],
    [38, 27, 82],
    [63, 42, 120],
    [104, 60, 142],
    [160, 78, 140],
    [214, 104, 120],
  ];
  for (let y = 0; y < H; y++) {
    const t = Math.min(0.999, y / 172) * (cs.length - 1),
      k = Math.floor(t),
      f = t - k;
    const v = [0, 1, 2].map((q) => Math.round(cs[k][q] * (1 - f) + cs[k + 1][q] * f));
    L.rect(0, y, W, 1, (v[0] << 16) | (v[1] << 8) | v[2], 255);
  }
  return L;
};
const mkSkyline = ({ rnd, ri, pick }, w, base, minH, maxH, col, win, dens, cap) => {
  const L = new Layer(w, H);
  L.wid = new Uint16Array(w * H);
  L.wins = [];
  let x = 0;
  while (x < w) {
    const bw = ri(22, 52),
      h = ri(minH, maxH),
      y = base - h;
    L.rect(x, y, bw, H - y, col, 150);
    if (rnd() < 0.5) L.rect(x + ri(3, bw - 10), y - ri(5, 9), 7, 9, col, 150);
    if (rnd() < 0.45) {
      const ax = x + ri(4, bw - 5);
      L.rect(ax, y - ri(10, 18), 1, 18, col, 150);
    }
    if (rnd() < 0.35) L.rect(x + 4, y - 5, bw - 8, 5, col, 150);
    for (let j = y + 5; j < base - 3; j += 6)
      for (let i = x + 4; i < x + bw - 5; i += 6) {
        const on = rnd() < dens;
        if (on) L.rect(i, j, 3, 3, pick(win), 215);
        L.wins.push([i, j]);
        for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) if (i + a < w) L.wid[(j + b) * w + i + a] = L.wins.length;
      }
    L.rect(x + bw - 1, y, 1, H - y, cap, 150);
    x += bw + (rnd() < 0.2 ? ri(3, 9) : 0);
  }
  return L;
};

const F = new E.Frame();
F.gl = [];
F.gl.pt = [];
F.li = [];
F.cones = [];
const comp = new Layer(W, H);
// onda radio lungo un percorso. X = conversione mondo->schermo. o: u0,u1 (tratto visibile), amp, hot, broken 0..1, k (bagliore)
function wave(L, path, X, x0, x1, t, col, o = {}) {
  const n = Math.floor(path.len),
    u0 = o.u0 || 0,
    u1 = o.u1 ?? 1,
    amp = o.amp ?? 2.6;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    if (u < u0 || u > u1) continue;
    const q = path.at(u);
    const env = Math.min(1, u * 9, (1 - u) * 9);
    const w = Math.sin(i * 0.21 - t * 8) * amp * env;
    const x = Math.round(X(q[0] + q[2] * w)),
      y = Math.round(q[1] + q[3] * w);
    if (x < x0 || x >= x1) continue;
    const pul = (((i * 0.012 - t * 0.9) % 1) + 1) % 1;
    const hot = pul > 0.86;
    if (o.broken && hash(i >> 2) < o.broken) continue;
    L.px(x, y, hot ? o.hot || CR : col, 255);
    if (o.thick) L.px(x, y + 1, col, 255);
    if (i % 5 == 0) F.gl.push([x, y, 9, rgb(col), 0.07 * (o.k ?? 1)]);
  }
}
F.wave = wave;
function packet(L, F, x, y, kind, col, x0, x1, t) {
  x = Math.round(x);
  y = Math.round(y);
  if (x < x0 - 10 || x > x1 + 10) return;
  F.gl.push([x, y, 26, rgb(col), 0.55]);
  F.li.push({ x, y, r: 60, c: rgb(col), k: 0.8, x0, x1 });
  if (kind === 'lock') {
    L.rr(x - 8, y - 6, 17, 13, c('#0f3f57'), 255);
    L.box(x - 7, y - 5, 15, 11, AZ2, 255);
    L.box(x - 2, y - 3, 5, 5, CR, 255);
    L.rect(x - 3, y - 1, 7, 5, AM, 255);
    return;
  }
  L.rect(x - 8, y - 6, 17, 12, col, 255);
  L.rect(x - 7, y - 5, 15, 10, CR, 255);
  L.line(x - 7, y - 5, x, y + 1, col, 1, 255);
  L.line(x + 7, y - 5, x, y + 1, col, 1, 255);
}

function creaMondo(defs, opt = {}) {
  const g = mkRnd(opt.seed || 7),
    sky = mkSky(),
    far = mkSkyline(g, 760, 196, 50, 112, c('#4a3486'), [c('#7460ba'), c('#9a87d4')], 0.28, c('#56459c')),
    near = mkSkyline(g, 1100, 204, 26, 78, c('#241c50'), [c('#ffc663'), c('#e29545'), c('#4bcbd8'), c('#ffe9ae')], 0.26, c('#2e245f'));
  const WW = defs.length * SLOT,
    B = new Layer(WW, H),
    DK = c('#171233');
  const rooms = defs.map((o, i) => {
    const m = STANZE[o.room];
    return { o, m, i, x: i * SLOT };
  });
  for (const r of rooms) {
    B.ox = r.x - r.m.base;
    r.m.build(B, r.o, mkRnd((opt.seed || 7) * 31 + r.i * 7 + 1));
    B.ox = 0;
    if (!r.m.outdoor) {
      B.rect(r.x, 0, SLOT, 12, DK);
      B.rect(r.x, 11, 470, 1, c(r.o.room === 'casa' ? '#8d5a58' : '#56459c'));
    }
    B.rect(r.x + 468 + (r.m.outdoor ? 0 : 2), 0, SLOT - 468 - (r.m.outdoor ? 0 : 2), H, DK);
  }
  B.rect(0, FB, WW, 1, c('#7460ba'), 110);
  B.rect(0, FB + 1, WW, 4, c('#211a47'), 255);
  B.rect(0, FB + 5, WW, H, DK, 255);
  for (const r of rooms) if (r.i < rooms.length - 1 && (r.m.wireR || r.m.outdoor)) B.rect(r.x + 470, 50, 14, 7, c('#56459c'), 160);
  const by = (k) => (typeof k === 'number' ? rooms[k] : rooms.find((r) => r.o.id === k) || rooms.find((r) => r.o.room === k));
  const at = (k, name) => {
    const r = by(k),
      p = typeof name === 'string' ? r.m.anchors[name] : name;
    return [p[0] - r.m.base + r.x, p[1]];
  };
  // cavo tra due stanze: prese a muro, attraversa quelle in mezzo (in strada fa la pancia)
  const cavo = (a, b) => {
    const ra = by(a),
      rb = by(b),
      sh = (r, p) => p.map((q) => [q[0] - r.m.base + r.x, q[1]]);
    let p = sh(ra, ra.m.wireR);
    for (let i = ra.i + 1; i < rb.i; i++) {
      const x = rooms[i].x;
      p = p.concat(
        rooms[i].m.outdoor
          ? bez([x, 53], [x + 234, 96], [x + 470, 53])
          : [
              [x, 53],
              [x + 470, 53],
            ],
      );
    }
    return mkPath(p.concat(sh(rb, rb.m.wireL)));
  };
  const curva = (a, k, b) => mkPath(bez(a, k, b));
  const M = { rooms, B, at, cavo, curva, near, cavi: [], WW, cx: (k) => by(k).x - (by(k).m.outdoor ? 6 : 0) };
  M.draw = (cx, t, s = {}, x0 = 0, x1 = W) => {
    cx = Math.round(cx);
    F.gl = [];
    F.gl.pt = [];
    F.li = [];
    F.cones = [];
    const L = comp,
      X = (x) => x - cx;
    L.only = null;
    const gl = F.gl;
    const f1 = Math.floor(cx * 0.12) + 90,
      f2 = Math.floor(cx * 0.3) + 60,
      md = (a, b) => ((a % b) + b) % b;
    for (let y = 0; y < H; y++)
      for (let x = x0; x < x1; x++) {
        const i = y * W + x,
          bx = x + cx;
        if (bx >= 0 && bx < WW) {
          const v = B.c[y * WW + bx];
          if (v >= 0) {
            L.c[i] = v;
            L.e[i] = B.e[y * WW + bx];
            continue;
          }
        } else {
          L.c[i] = DK;
          L.e[i] = 255;
          continue;
        }
        const kn = y * 1100 + md(x + f2, 1100),
          kf = y * 760 + md(x + f1, 760);
        let v = near.c[kn],
          e = near.e[kn];
        if (v < 0) {
          v = far.c[kf];
          e = far.e[kf];
        } else if (s.infect && near.wid[kn] && hash(near.wid[kn] * 1.3) < s.infect) {
          v = MG;
          e = 255;
        }
        if (v < 0) {
          v = sky.c[y * W];
          e = 255;
        }
        L.c[i] = v;
        L.e[i] = e;
      }
    const inRoom = (bx) => rooms[Math.floor(bx / SLOT)];
    const vis = rooms.filter((r) => X(r.x) < x1 && X(r.x + SLOT) > x0);
    const drawRoom = (r) => {
      const Xr = (x) => x - r.m.base + r.x - cx;
      r.m.draw(L, F, Xr, t, Object.assign({}, s, s[r.o.id || r.o.room]), x0, x1, r.o);
    };
    for (const r of vis) if (!r.m.afterCable) drawRoom(r);
    for (const w of s.waves || []) wave(L, w.path, X, x0, x1, t, w.col ?? AZ, w);
    for (const p of M.cavi) {
      const col = s.cableCol ?? AZ,
        on = s.cableOn !== false,
        n = Math.floor(p.len);
      for (let i = 0; i <= n; i++) {
        const q = p.at(i / n),
          x = Math.round(q[0] - cx),
          y = Math.round(q[1]);
        if (x < x0 || x >= x1) continue;
        const h = on && (((i * 0.006 - t * 0.8) % 1) + 1) % 1 > 0.94;
        L.px(x, y, h ? col : c('#2b2360'), h ? 255 : 90);
        L.px(x, y + 1, c('#211a47'), 90);
        if (h && i % 9 == 0) gl.push([x, y, 8, rgb(col), 0.16]);
      }
    }
    for (const r of vis) if (r.m.afterCable) drawRoom(r);
    if (s.over) s.over(L, F, X, t, x0, x1);
    for (const p of s.packets || []) {
      const q = p.path.at(p.u);
      packet(L, F, X(q[0]), q[1] + Math.sin(t * 6), p.kind, p.col ?? AZ, x0, x1, t);
    }
    // ogni luce resta nella sua stanza
    F.light(
      L,
      (x) => {
        const r = inRoom(Math.max(0, Math.min(WW - 1, x + cx)));
        return r.m.amb(Object.assign({}, s, s[r.o.id || r.o.room]));
      },
      F.li,
      x0,
      x1,
    );
    for (const q of F.cones) {
      const r = inRoom(Math.max(0, Math.min(WW - 1, Math.round(q[0] + cx))));
      F.cone(...q.slice(0, 7), Math.max(x0, X(r.x)), Math.min(x1, X(r.x + (r.m.outdoor ? 468 : 470))));
    }
    for (const g of gl) F.glow(g[0], g[1], g[2], g[3], g[4], x0, x1, g[5] ?? g[2]);
    for (const g of gl.pt) F.add(g[0], g[1], g[2], g[3]);
    // pioggia: all'aperto e dietro le finestre
    for (let k = 0; k < 230; k++) {
      const n = (4 + hash(k + 0.5) * 5) | 0,
        yy = (hash(k * 1.7) * 260 + t * (210 + hash(k) * 120)) % 260,
        xx = md(hash(k * 2.3) * 560 - yy * 0.18 - cx * (0.7 + 0.3 * hash(k)), 520) - 20;
      for (let j = 0; j < n; j++) {
        const x = (xx | 0) - ((j * 0.18) | 0),
          y = (yy | 0) + j,
          bx = x + cx;
        if (x < x0 || x >= x1 || y >= FY + 14 || bx < 0 || bx >= WW) continue;
        const r = inRoom(bx);
        if (B.c[y * WW + bx] < 0 || (r.m.outdoor && bx - r.x > 6 && bx - r.x < 466)) F.add(x, y, [0.62, 0.66, 1], 0.13 + 0.12 * hash(k));
      }
    }
    for (const r of vis) {
      const a = Math.max(x0, X(r.x + (r.m.outdoor ? 6 : 0))),
        b = Math.min(x1, X(r.x + (r.m.outdoor ? 468 : 470)));
      if (b <= a) continue;
      if (r.m.outdoor) {
        F.mirror(FY + 3, FB, 0.42, a, b, t, 1.6);
        for (let k = 0; k < 26; k++) {
          const T = t * 3 + hash(k) * 9,
            n = Math.floor(T),
            p = T - n,
            x = a + hash(n * 7.3 + k) * (b - a),
            y = FY + 3 + hash(n * 3.1 + k) * 17;
          if (p < 0.4) {
            F.add(x - 1 - p * 5, y - p * 3, [0.7, 0.8, 1], 0.5);
            F.add(x + 1 + p * 5, y - p * 3, [0.7, 0.8, 1], 0.5);
          }
        }
      } else if (r.m.mirror) F.mirror(FY + 2, FB, r.m.mirror, a, b, t, 0);
    }
  };
  return M;
}
export { creaMondo, F, comp, wave, packet };
