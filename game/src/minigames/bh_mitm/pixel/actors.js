import * as _m1 from './engine.js';
const { Layer, hex } = _m1;
const c = hex;
const S = new Layer(160, 150); // sprite temporaneo
const LENA = {
  skin: ['#eab088', '#c47a5c', '#ffd9b0'],
  hair: ['#1f5d63', '#143c48', '#3a8f8f'],
  top: ['#f0ad4a', '#bd6f38', '#ffd98a'],
  leg: ['#4a55a8', '#343c80'],
  shoe: '#fffaf0',
  bob: true,
};
const MARCO = {
  skin: ['#c98a66', '#96584a', '#efbd92'],
  hair: ['#4a2433', '#2f1626', '#7d4240'],
  top: ['#4f9a72', '#2f6a56', '#93cf8c'],
  leg: ['#6b5a86', '#473b62'],
  shoe: '#f4506f',
  beard: true,
};
const HOOD = {
  skin: ['#0f0b24', '#0f0b24', '#0f0b24'],
  hair: ['#4b2a63', '#321a48', '#71418a'],
  top: ['#4b2a63', '#321a48', '#71418a'],
  leg: ['#2d2350', '#1e1738'],
  shoe: '#8a1c52',
  hood: true,
};
function head(L, p, x, y, o = {}) {
  // profilo 3/4 verso destra
  const sk = p.skin.map(c),
    hr = p.hair.map(c);
  if (p.hood) {
    L.blob(
      [
        [x - 11, y + 11],
        [x - 13, y - 1],
        [x - 9, y - 12],
        [x + 1, y - 15],
        [x + 10, y - 10],
        [x + 12, y - 1],
        [x + 9, y + 10],
      ],
      hr[0],
    );
    L.only = hr[0];
    L.blob(
      [
        [x - 14, y + 14],
        [x - 14, y - 4],
        [x - 9, y - 8],
        [x - 5, y + 4],
        [x - 3, y + 14],
      ],
      hr[1],
    );
    L.only = null;
    L.blob(
      [
        [x + 1, y + 7],
        [x - 1, y - 3],
        [x + 4, y - 9],
        [x + 11, y - 7],
        [x + 12, y + 1],
        [x + 8, y + 8],
      ],
      c('#0f0b24'),
    );
    L.rect(x + 5, y - 2, 5, 2, c('#f4506f'), 255);
    L.rect(x + 9, y - 2, 1, 2, c('#ffc7bd'), 255);
    return;
  }
  L.rect(x - 4, y + 6, 8, 9, sk[1]);
  if (p.bob) {
    L.blob(
      [
        [x - 13, y + 9],
        [x - 13, y - 3],
        [x - 9, y - 12],
        [x + 1, y - 15],
        [x + 9, y - 10],
        [x + 7, y + 4],
        [x - 4, y + 13],
      ],
      hr[1],
    );
  }
  L.blob(
    [
      [x - 6, y + 8],
      [x - 7, y - 6],
      [x + 1, y - 11],
      [x + 9, y - 7],
      [x + 10, y - 1],
      [x + 12, y + 2],
      [x + 10, y + 4],
      [x + 9, y + 9],
      [x + 3, y + 12],
    ],
    sk[0],
  );
  L.only = sk[0];
  L.blob(
    [
      [x - 8, y + 4],
      [x - 3, y + 6],
      [x + 4, y + 11],
      [x + 10, y + 14],
      [x - 8, y + 15],
    ],
    sk[1],
  );
  L.rect(x + 3, y + 3, 4, 2, c('#e07f6a'));
  L.only = null;
  // occhi
  if (o.blink) L.rect(x + 5, y - 1, 3, 1, c('#4a2433'));
  else {
    L.rect(x + 5, y - 3, 2, 4, c('#211f33'));
    L.px(x + 6, y - 3, c('#fffaf0'));
  }
  L.rect(x + 4, y - 6 + (o.brow || 0), 4, 1, hr[1]);
  if (o.smile) {
    L.rect(x + 5, y + 6, 4, 1, c('#7d3b34'));
    L.px(x + 4, y + 5, c('#7d3b34'));
  } else if (o.oh) L.rect(x + 6, y + 5, 2, 3, c('#7d3b34'));
  else L.rect(x + 6, y + 6, 3, 1, c('#7d3b34'));
  if (p.beard) {
    L.blob(
      [
        [x - 6, y + 3],
        [x - 2, y + 4],
        [x + 1, y + 8],
        [x + 5, y + 8],
        [x + 10, y + 8],
        [x + 8, y + 13],
        [x + 1, y + 13],
        [x - 5, y + 9],
      ],
      hr[0],
    );
    if (o.smile) L.rect(x + 5, y + 7, 4, 1, c('#ffd9b0'));
    else L.rect(x + 6, y + 7, 3, 1, c('#7d3b34'));
  }
  // capelli
  if (p.bob) {
    L.blob(
      [
        [x - 12, y + 6],
        [x - 13, y - 5],
        [x - 7, y - 14],
        [x + 3, y - 15],
        [x + 10, y - 9],
        [x + 9, y - 6],
        [x + 3, y - 8],
        [x - 1, y - 4],
        [x - 2, y + 5],
        [x - 6, y + 11],
      ],
      hr[0],
    );
    L.only = hr[0];
    L.blob(
      [
        [x - 7, y - 12],
        [x + 1, y - 14],
        [x + 6, y - 11],
        [x - 1, y - 10],
        [x - 7, y - 6],
      ],
      hr[2],
    );
    L.only = null;
    // cuffie
    L.ell(x - 4, y, 3.6, 4.6, c('#f4506f'));
    L.ell(x - 4, y, 2, 3, c('#ff8b8b'));
    for (let a = 0; a < 1; a += 0.04) L.rect(x - 4 + Math.sin(a * 1.2) * 4, y - 4 - a * 12, 2, 2, c('#c92a5f'));
  } else {
    L.blob(
      [
        [x - 9, y + 3],
        [x - 10, y - 7],
        [x - 5, y - 14],
        [x + 4, y - 16],
        [x + 11, y - 11],
        [x + 9, y - 7],
        [x + 2, y - 8],
        [x - 3, y - 5],
        [x - 4, y + 2],
      ],
      hr[0],
    );
    L.only = hr[0];
    L.blob(
      [
        [x - 6, y - 11],
        [x + 2, y - 15],
        [x + 7, y - 12],
        [x - 1, y - 10],
      ],
      hr[2],
    );
    L.only = null;
    L.rect(x - 5, y - 1, 3, 4, sk[1]);
  }
}
const O = [60, 100]; // origine: bacino
// posa: {torso inclinazione, mani [[x,y],[x,y]], ginocchia/piedi}
function person(p, o) {
  S.clear();
  S.ox = O[0];
  S.oy = O[1];
  const t = p.top.map(c),
    l = p.leg.map(c),
    b = o.bob || 0,
    lean = o.lean || 0;
  const sh = [lean * 0.8, -31 + b],
    hd = [3 + lean + (o.hx || 0), -52 + b + (o.hy || 0)];
  const leg = (k, f, col) => {
    S.limb([[0, -1], k, f], 10, col);
    S.blob(
      [
        [f[0] - 4, f[1] + 2],
        [f[0] - 4, f[1] - 3],
        [f[0] + 4, f[1] - 2],
        [f[0] + 10, f[1] + 1],
        [f[0] + 10, f[1] + 5],
        [f[0] - 4, f[1] + 5],
      ],
      c(p.shoe),
    );
  };
  const arm = (h, dark) => {
    const s = [sh[0] + (dark ? 3 : -1), sh[1] + 3],
      dx = h[0] - s[0],
      dy = h[1] - s[1],
      d = Math.min(32.5, Math.hypot(dx, dy)),
      a = Math.atan2(dy, dx),
      q = Math.sqrt(Math.max(0, 17 * 17 - (d * d) / 4)),
      e = [
        s[0] + (Math.cos(a) * d) / 2 - Math.sin(a) * q * (o.elbow || 1),
        s[1] + (Math.sin(a) * d) / 2 + Math.cos(a) * q * (o.elbow || 1),
      ];
    S.limb([s, e, [s[0] + Math.cos(a) * (d - 3), s[1] + Math.sin(a) * (d - 3)]], dark ? 7 : 8, dark ? t[1] : t[0]);
    if (!dark) {
      S.only = t[0];
      S.limb(
        [
          [s[0] - 2, s[1] + 4],
          [e[0], e[1] + 3],
          [h[0], h[1] + 4],
        ],
        3,
        t[1],
      );
      S.only = null;
    }
    S.ell(s[0] + Math.cos(a) * d, s[1] + Math.sin(a) * d, 3.4, 3.2, p.hood ? c('#7d4240') : c(p.skin[dark ? 1 : 0]));
  };
  if (o.hands[1]) arm(o.hands[1], true);
  leg(o.k2, o.f2, l[1]);
  leg(o.k1, o.f1, l[0]);
  S.blob(
    [
      [-11, 3],
      [-13 + lean * 0.3, -14],
      [sh[0] - 11, sh[1] + 4],
      [sh[0] - 3, sh[1] - 5],
      [sh[0] + 8, sh[1] - 2],
      [sh[0] + 11, sh[1] + 10],
      [10 + lean * 0.3, -10],
      [9, 4],
    ],
    t[0],
  );
  S.only = t[0];
  S.blob(
    [
      [-14, 5],
      [-16 + lean * 0.3, -14],
      [sh[0] - 13, sh[1] + 6],
      [sh[0] - 6, sh[1] + 8],
      [-6 + lean * 0.3, -10],
      [2, -1],
      [10, 0],
      [10, 6],
    ],
    t[1],
  );
  S.blob(
    [
      [sh[0] + 2, sh[1] - 1],
      [sh[0] + 8, sh[1]],
      [sh[0] + 9, sh[1] + 8],
      [sh[0] + 5, sh[1] + 6],
    ],
    t[2],
  );
  S.only = null;
  if (p.hood) {
    S.blob(
      [
        [sh[0] - 9, sh[1] + 5],
        [hd[0] - 10, hd[1] + 3],
        [hd[0] + 8, hd[1] + 5],
        [sh[0] + 9, sh[1] + 4],
        [sh[0], sh[1] + 8],
      ],
      t[0],
    );
    S.only = t[0];
    S.blob(
      [
        [sh[0] - 10, sh[1] + 6],
        [hd[0] - 11, hd[1] + 5],
        [hd[0] - 4, hd[1] + 8],
        [sh[0] - 2, sh[1] + 6],
      ],
      t[1],
    );
    S.only = null;
  }
  if (!p.hood) {
    S.rect(Math.min(sh[0], hd[0]) - 2, hd[1] + 8, 8, sh[1] - hd[1] - 6, c(p.skin[1]));
    S.blob(
      [
        [hd[0] - 9, sh[1] + 1],
        [hd[0] - 6, sh[1] - 7],
        [hd[0] + 3, sh[1] - 7],
        [hd[0] + 6, sh[1] + 1],
        [hd[0] - 1, sh[1] + 4],
      ],
      t[1],
    );
  }
  head(S, p, hd[0], hd[1], o);
  if (o.mid) o.mid(S);
  if (o.hands[0]) arm(o.hands[0], false);
  S.ox = S.oy = 0;
  return S;
}
// persona + oggetto rim -> incolla sul layer
function put(L, S, x, y, flip, rims) {
  for (const r of rims || []) S.rim(...r);
  L.blit(S, flip ? x - (S.w - 1 - O[0]) : x - O[0], y - O[1], flip);
}
// attaccante frontale: base del tavolo a y
function hacker(L, x, y, o = {}) {
  S.clear();
  S.ox = 80;
  S.oy = 110;
  const a = c('#4b2a63'),
    d = c('#321a48'),
    h = c('#71418a'),
    b = Math.round(o.bob || 0),
    hx = Math.round(o.hx || 0);
  S.blob(
    [
      [-36, 6],
      [-34, -22 + b],
      [-22, -34 + b],
      [-8, -39 + b],
      [8, -39 + b],
      [22, -34 + b],
      [34, -22 + b],
      [36, 6],
    ],
    a,
  );
  S.only = a;
  S.blob(
    [
      [-38, 8],
      [-36, -20],
      [-27, -24],
      [-22, 8],
    ],
    d,
  );
  S.blob(
    [
      [38, 8],
      [36, -20],
      [27, -24],
      [22, 8],
    ],
    d,
  );
  S.blob(
    [
      [-12, -38],
      [0, -22],
      [12, -38],
      [10, -26],
      [0, -14],
      [-10, -26],
    ],
    d,
  );
  S.only = null;
  const y0 = -58 + b;
  S.blob(
    [
      [hx - 20, y0 + 22],
      [hx - 22, y0 + 2],
      [hx - 15, y0 - 15],
      [hx, y0 - 23],
      [hx + 15, y0 - 15],
      [hx + 22, y0 + 2],
      [hx + 20, y0 + 22],
      [hx, y0 + 28],
    ],
    a,
  );
  S.only = a;
  S.blob(
    [
      [hx - 23, y0 + 24],
      [hx - 25, y0],
      [hx - 17, y0 - 8],
      [hx - 13, y0 + 8],
      [hx - 10, y0 + 26],
    ],
    d,
  );
  S.blob(
    [
      [hx + 4, y0 - 24],
      [hx + 17, y0 - 16],
      [hx + 13, y0 - 10],
      [hx + 2, y0 - 19],
    ],
    h,
  );
  S.only = null;
  S.blob(
    [
      [hx - 12, y0 + 15],
      [hx - 14, y0],
      [hx - 9, y0 - 12],
      [hx, y0 - 16],
      [hx + 9, y0 - 12],
      [hx + 14, y0],
      [hx + 12, y0 + 15],
      [hx, y0 + 21],
    ],
    c('#0f0b24'),
    255,
  );
  // mento e occhiali che riflettono lo schermo
  S.only = c('#0f0b24');
  S.blob(
    [
      [hx - 7, y0 + 10],
      [hx, y0 + 7],
      [hx + 7, y0 + 10],
      [hx + 5, y0 + 18],
      [hx, y0 + 20],
      [hx - 5, y0 + 18],
    ],
    c('#541440'),
    255,
  );
  S.only = null;
  if (o.grin) for (let i = -4; i <= 4; i++) S.px(hx + i, y0 + 13 - (Math.abs(i) > 2 ? 1 : 0), c('#f4506f'), 255);
  const g = o.dim ? c('#8a1c52') : c('#f4506f');
  for (const s of [-9, 2]) {
    S.rr(hx + s, y0 - 3, 8, 6, g, 255, 1);
    if (!o.dim) {
      S.rect(hx + s + 1, y0 - 2 + ((((o.t || 0) * 3) | 0) % 4), 6, 1, c('#ffc7bd'), 255);
    }
  }
  S.rect(hx - 1, y0 - 2, 3, 1, c('#8a1c52'), 255);
  // laccetti
  for (let i = 2; i < 40; i++)
    for (let j = -50; j < 50; j++) {
      const q = (110 + i) * 160 + 80 + j;
      if (q < S.c.length) S.c[q] = -1;
    }
  S.rect(-6, -34 + b, 1, 14, c('#d7d4e2'));
  S.rect(6, -34 + b, 1, 11, c('#d7d4e2'));
  S.ox = S.oy = 0;
  S.rim(-1, 0, c('#4bcbd8'), 130);
  S.rim(1, 0, c('#e29545'), 110);
  for (const q of [-1, 1]) {
    L.limb(
      [
        [x + q * 7, 172],
        [x + q * 13, 176],
        [x + q * 12, 203],
      ],
      10,
      q < 0 ? c('#2d2350') : c('#251c44'),
    );
    L.blob(
      [
        [x + q * 12 - 6, 208],
        [x + q * 12 - 5, 201],
        [x + q * 12 + 5, 201],
        [x + q * 12 + 6, 208],
      ],
      c('#8a1c52'),
    );
  }
  L.rect(x - 20, 170, 40, 4, c('#8a1c52'));
  L.rect(x - 17, 174, 2, 34, c('#38234a'));
  L.rect(x + 15, 174, 2, 34, c('#38234a'));
  L.blit(S, x - 80, y - 110);
}
function laptopSide(L, x, y, scr, dir = 1) {
  // base a sinistra, schermo a destra (dir=1)
  L.rect(dir > 0 ? x : x - 24, y - 3, 25, 3, c('#aaa7ba'));
  L.rect(dir > 0 ? x : x - 24, y - 3, 25, 1, c('#d7d4e2'));
  for (let j = 0; j < 21; j++) {
    const k = x + dir * (24 + j * 0.38);
    L.rect(Math.round(k), y - 3 - j, 2, 1, c('#7f7b94'));
    L.rect(Math.round(k) - dir * (dir > 0 ? 1 : -1), y - 3 - j, 1, 1, scr, 255);
  }
}
function laptopBack(L, x, y, on) {
  L.poly(
    [
      [x - 22, y - 26],
      [x + 22, y - 26],
      [x + 24, y],
      [x - 24, y],
    ],
    c('#57536e'),
  );
  L.poly(
    [
      [x - 20, y - 24],
      [x + 20, y - 24],
      [x + 21, y - 3],
      [x - 21, y - 3],
    ],
    c('#38354e'),
  );
  L.rect(x - 22, y - 26, 44, 1, on ? c('#ff8b8b') : c('#7f7b94'), on ? 255 : 0);
  // adesivo: due nodi e uno in mezzo
  L.rect(x - 10, y - 14, 4, 4, c('#4bcbd8'), 190);
  L.rect(x + 7, y - 14, 4, 4, c('#ffc663'), 190);
  L.rect(x - 6, y - 12, 13, 1, c('#f4506f'), 210);
  L.rect(x - 3, y - 16, 7, 8, c('#f4506f'), 220);
  L.rect(x - 26, y - 2, 52, 3, c('#7f7b94'));
}
function table(L, x, y, w) {
  L.rect(x - w / 2, y, w, 3, c('#e0a47c'));
  L.rect(x - w / 2, y + 3, w, 2, c('#7d4240'));
  L.rect(x - 2, y + 5, 4, 208 - y - 6, c('#4a2b46'));
  L.rect(x - 14, 205, 28, 3, c('#4a2b46'));
}
function chair(L, x, dir) {
  const k = c('#c92a5f'),
    d = c('#8a1c52');
  L.rect(x - 13, 171, 27, 4, k);
  L.rect(x - 13, 175, 27, 1, d);
  L.rect(dir > 0 ? x - 15 : x + 12, 138, 4, 36, k);
  L.rect(dir > 0 ? x - 15 : x + 15, 138, 1, 36, d);
  for (const q of [-11, 10]) L.rect(x + q, 176, 2, 32, c('#38234a'));
}
function router(L, x, y, on, col) {
  L.rect(x - 13, y - 7, 26, 7, c('#d7d4e2'));
  L.rect(x - 13, y - 2, 26, 2, c('#aaa7ba'));
  L.rect(x - 10, y - 20, 2, 13, c('#7f7b94'));
  L.rect(x + 8, y - 20, 2, 13, c('#7f7b94'));
  for (let i = 0; i < 4; i++) L.rect(x - 9 + i * 4, y - 5, 2, 2, on(i) ? col : c('#57536e'), on(i) ? 255 : 0);
}
const WR = 17;
function bike(L, x, y, o = {}) {
  // x = mozzo posteriore, y = terra
  const f = o.f || 0,
    ay = y - WR,
    F = c(o.col || '#4bcbd8'),
    F2 = c('#2190a2'),
    T = c('#211a47'),
    R = c('#aaa7ba');
  for (const wx of [x, x + 46]) {
    L.ring(wx, ay, WR, 3, T);
    L.ring(wx, ay, WR - 3, 1, R);
    for (let k = 0; k < 4; k++) {
      const a = f + (k * Math.PI) / 4;
      L.line(wx - Math.cos(a) * 13, ay - Math.sin(a) * 13, wx + Math.cos(a) * 13, ay + Math.sin(a) * 13, c('#7f7b94'));
    }
    L.rect(wx - 1, ay - 1, 3, 3, R);
  }
  const bb = [x + 19, ay + 2],
    st = [x + 13, ay - 20],
    ht = [x + 39, ay - 21];
  L.line(x, ay, ...bb, F2, 2);
  L.line(x, ay, ...st, F2, 2);
  L.line(...bb, ...st, F, 3);
  L.line(...bb, ht[0], ht[1] + 4, F, 3);
  L.line(st[0] + 1, st[1] + 3, ...ht, F, 3);
  L.line(x + 46, ay, ...ht, R, 2);
  L.line(st[0], st[1], st[0] - 2, st[1] - 6, R, 2);
  L.rr(st[0] - 9, st[1] - 9, 15, 4, c('#7d3b34'), 0, 1);
  L.line(...ht, ht[0] - 2, ht[1] - 7, R, 2);
  L.line(ht[0] - 3, ht[1] - 8, ht[0] + 5, ht[1] - 8, c('#7d3b34'), 2);
  L.rect(ht[0] + 5, ht[1] - 2, 4, 4, c('#ffe9ae'), o.lampOn ? 255 : 60);
  // cestino
  L.rect(x + 44, ay - 26, 14, 10, c('#b36b52'));
  for (let i = 0; i < 14; i += 3) L.rect(x + 44 + i, ay - 26, 1, 10, c('#7d4240'));
  L.ring(...bb, 5, 2, c('#d7d4e2'));
  const a = f;
  for (const s of [1, -1]) L.line(...bb, bb[0] + Math.cos(a) * 7 * s, bb[1] + Math.sin(a) * 7 * s, c('#57536e'), 2);
  return { bb, st, ht };
}
function lock(L, x, y, open) {
  L.box(x - 3, y - 6 - (open ? 2 : 0), 7, 7, c('#d7d4e2'));
  if (open) L.rect(x + 3, y - 4, 1, 3, c('#8a1c52'));
  L.rr(x - 5, y, 11, 9, c('#ffc663'), 70, 1);
  L.rect(x, y + 3, 1, 3, c('#4d2432'));
}
function rider(L, p, x, y, f, rims, o = {}) {
  const ay = y - WR,
    bb = [x + 19, ay + 2],
    hip = [x + 11, ay - 28];
  const sol = (foot) => {
    const dx = foot[0],
      dy = foot[1],
      d = Math.min(39, Math.hypot(dx, dy)),
      a = Math.atan2(dy, dx),
      q = Math.sqrt(Math.max(0, 400 - (d * d) / 4));
    return [(Math.cos(a) * d) / 2 + Math.sin(a) * q, (Math.sin(a) * d) / 2 - Math.cos(a) * q];
  };
  const ft = (s) => [bb[0] + Math.cos(f) * 7 * s - hip[0] - 2, bb[1] + Math.sin(f) * 7 * s - hip[1] - 4];
  const f1 = ft(1),
    f2 = ft(-1);
  const sp = person(p, {
    lean: 9,
    bob: 0,
    hands: [
      [31, -2],
      [30, -3],
    ],
    elbow: 0.6,
    k1: sol(f1),
    f1,
    k2: sol(f2),
    f2,
    ...o,
  });
  put(L, sp, hip[0], hip[1], false, rims);
}
export { LENA, MARCO, HOOD, person, put, hacker, laptopSide, laptopBack, table, chair, router, bike, lock, rider, O };
