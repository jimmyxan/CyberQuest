// La storia del Man in the middle: che cosa si vede in ogni istante t (secondi). Niente DOM.
// Disegni e tempi sono quelli del video "Man in the middle" di claudio; qui la storia si ferma a ogni passo (data.js).
import { W, H, FB, c, tw, rgb, hash, lin, ez, ez2, back, mix, seg, AZ, AZ2, MG, MG2, AM, CR, INK, VERDE } from './pixel/base.js';
import { dissolve } from './pixel/engine.js';
import { creaMondo, F, comp } from './pixel/stage.js';
import { U, bubble, netList, clock, allSchermo, cappuccio } from './pixel/ui.js';
import * as A from './pixel/actors.js';
import { END, SUMMARY, TYPING } from './data.js';
import { fade, isLast, isWaiting, saying } from './logic.js';

let TX; // testi della lingua scelta (texts.js, voce "scene")
// Due orologi: t (la storia, si ferma ad aspettare il giocatore) e live (non si ferma mai: pioggia, onde, luci)
let live = 0;

// persona in piedi o che cammina (walk = fase del passo), con le luci di contorno r
const stand = (L, p, x, y, flip, o, r) => {
  const w = o.walk || 0,
    s = Math.sin(w),
    q = Math.cos(w);
  const sp = A.person(p, {
    lean: o.lean || 0,
    hands: o.hands || [
      [6 - s * 7, -4],
      [4 + s * 7, -4],
    ],
    k1: [3 + Math.max(0, s) * 6 + s * 3, 16],
    f1: [s * 9, 33 - Math.max(0, q) * 3 * (w ? 1 : 0)],
    k2: [3 - Math.min(0, s) * 6 - s * 3, 16],
    f2: [-s * 9, 33 - Math.max(0, -q) * 3 * (w ? 1 : 0)],
    ...o,
  });
  A.put(L, sp, x, y - 38, flip, r);
};
const RS = [
  [1, 0, AM, 110],
  [-1, 0, c('#7460ba'), 110],
];

// Un unico mondo: bar | strada | casa di Marco.
const M = creaMondo([{ room: 'bar' }, { room: 'strada' }, { room: 'casa' }]);
const lap = M.at('bar', 'portatile'),
  rou = M.at('bar', 'router'),
  aIn = M.at('bar', 'antennaIn'),
  aOut = M.at('bar', 'antennaOut');
const P = {
  ok: M.curva(lap, [262, 64], rou),
  toH: M.curva(lap, [176, 92], aIn),
  fromH: M.curva(aOut, [338, 54], rou),
  cable: M.cavo('bar', 'casa'),
  air: M.curva(M.at('casa', 'router'), [1062, 104], M.at('casa', 'telefono')),
};
M.cavi = [P.cable];
// dallo stato della storia (link, link2, evil, lock) alle onde da disegnare
const mondo = (cx, s, t, x0 = 0, x1 = W) => {
  const w = [];
  if (s.link > 0) {
    if (s.evil) {
      w.push({ path: P.toH, u1: s.link, hot: CR });
      if (s.link2 > 0) w.push({ path: P.fromH, col: s.lock ? AZ : MG, u1: s.link2, hot: s.lock ? CR : MG2 });
    } else w.push({ path: P.ok, u1: s.link, broken: s.broken || 0, k: 1 - (s.broken || 0) });
  }
  M.draw(
    cx,
    live,
    { ...s, waves: w, air: s.home, cableCol: s.evil && !s.lock ? MG : AZ, cableOn: s.link >= 1 && (!s.evil || s.link2 >= 1) },
    x0,
    x1,
  );
};
const Q = {
  pan: 5.6,
  bar: 8,
  msg: 16.6,
  back: 25.4,
  flick: 28.6,
  twin: 33,
  snap: 38.6,
  write: 44.5,
  close: 51,
  split: 64,
  st8: 76,
  st10: 83.2,
  def: 89.5,
  warn: 101,
  end: 108,
  fin: 116.5,
};
const OK = c('#33735a'),
  X_ = (x) => x - 478;
const MSG = (h, hc) => [
  [TX.bike],
  [TX.lock, { t: '4071', c: c('#8a1c52') }],
  [TX.come, hc ? { t: h, c: CR, bg: hc } : { t: h, c: c('#8a1c52') }],
];
const bikeScene = (o) => (L, Fr, X, t, a, b) => {
  const G = 208;
  if (o.bike !== false) {
    const x = X(o.bx ?? 722);
    A.bike(L, x, G, { f: o.f || 0 });
    if (o.lock !== undefined) A.lock(L, x + 44, G - 20, o.lock);
  }
  if (o.after) o.after(L, Fr, X, t, a, b);
};
function title(t, t0) {
  // "in the" si infila tra "Man" e "middle"
  const a = seg(t, t0, t0 + 0.5);
  if (a <= 0) return;
  const push = ez2(lin(t, t0 + 1.5, t0 + 2.3));
  const wM = tw('title', 'Man'),
    wI = tw('title', 'in the'),
    wD = tw('title', 'middle'),
    g = 11;
  const tot = mix(wM + g + wD, wM + g + wI + g + wD, push),
    x = Math.round((W - tot) / 2),
    y = 19 + Math.round((1 - a) * -10);
  const sh = (s, xx, yy, col) => {
    U.text('title', s, xx + 2, yy + 2, INK);
    U.text('title', s, xx, yy, col);
  };
  sh('Man', x, y, CR);
  sh('middle', Math.round(x + tot - wD), y, CR);
  if (push > 0) {
    const d = lin(t, t0 + 2.02, t0 + 2.55);
    if (d > 0) sh('in the', x + wM + g + Math.round((1 - push) * -2), Math.round(mix(-34, y, back(d))), MG);
  }
}
const scr = ['x9#fQ2z!', 'k%7Lw@0r', 'Zp8&vT1+', 'e3?Yb$Mn'];
function apertura(t) {
  let s = { link: 1, packets: [] },
    cx = 0;
  const world_ = (cx, s, x0, x1) => mondo(cx, s, t, x0, x1); // titolo + arrivo al bar + connessione
  cx = mix(478, 0, ez2(lin(t, Q.pan, Q.bar + 0.3)));
  s.link = seg(t, 12.1, 13.8);
  s.street = bikeScene({ lock: false });
  s.lenaSmile = t > 13.6;
  s.typing = t > 10 && t < 11.8;
  world_(cx, s, 0, W);
  if (t < Q.pan + 1.2) {
    const out = lin(t, Q.pan, Q.pan + 0.6);
    if (out < 1) title(t, 1.3);
    if (out > 0) {
    }
  }
  const a = Math.min(lin(t, 9.6, 9.9), 1 - lin(t, 14.8, 15));
  netList(96, 64, a, [{ name: 'DataBar_WiFi', n: 3, sel: t > 11.4 ? c('#166179') : 0 }]);
}
function normale(t) {
  let s = { link: 1, packets: [] },
    cx = 0;
  const world_ = (cx, s, x0, x1) => mondo(cx, s, t, x0, x1); // messaggio normale: la camera segue il pacchetto
  const go = t < 21.3;
  let u = 0,
    x = 0;
  const pk = (a, b, path, rev) => {
    const v = lin(t, a, b);
    if (v > 0 && v < 1) {
      s.packets.push({ path, u: rev ? 1 - ez(v) : ez(v), col: AZ });
      return path.at(rev ? 1 - ez(v) : ez(v))[0];
    }
    return null;
  };
  s.street = bikeScene({ lock: false });
  pk(18.2, 19, P.ok);
  pk(19, 20.9, P.cable);
  pk(20.9, 21.4, P.air);
  pk(24, 24.5, P.air, 1);
  pk(24.5, 26.4, P.cable, 1);
  pk(26.4, 27.2, P.ok, 1);
  cx = mix(0, 960, ez(lin(t, 18.9, 21.1))) - mix(0, 960, ez(lin(t, 24.3, 26.7)));
  s.lenaSmile = t < 18 || t > 27;
  s.marcoSmile = t > 21.8;
  s.typing = t > 16.9 && t < 18;
  world_(cx, s, 0, W);
  if (cx < 30) bubble(92, 72, [TX.askHome], { a: Math.min(lin(t, 17, 17.3), 1 - lin(t, 18.5, 18.7)) });
  if (cx < 30 && t > 27) bubble(92, 72, [TX.replyHome], { a: Math.min(lin(t, 27.2, 27.5), 1 - lin(t, 28.3, 28.5)), bg: AZ2 });
  if (cx > 930) {
    const x = 1062 - 960;
    bubble(x, 76, [TX.askHome], { a: Math.min(lin(t, 21.4, 21.7), 1 - lin(t, 22.6, 22.8)), tail: 44 });
    bubble(x - 4, 76, [TX.replyHome], { a: Math.min(lin(t, 22.8, 23.1), 1 - lin(t, 24.1, 24.3)), bg: AZ2, tail: 48 });
  }
}
function attacco(t) {
  let s = { link: 1, packets: [] },
    cx = 0;
  const world_ = (cx, s, x0, x1) => mondo(cx, s, t, x0, x1);
  // la lampada sfarfalla e lui è seduto lì
  const f = t - Q.flick;
  const pat = [1, 0.2, 1, 1, 0, 0.6, 0, 0, 0, 0, 0, 0, 0, 0.3, 0, 1, 0.4, 1];
  s.lampMid = f < 1.5 ? pat[Math.min(17, Math.floor(f * 12))] : 1;
  s.dark = s.lampMid < 0.5 ? 0.8 : 1;
  s.hacker = f > 0.75;
  s.hackHx = t < 31.6 ? 0 : t < 32.6 ? -4 : 0;
  s.beacon = t > 33.6 && t < 39 ? lin(t, 33.6, 34.2) : 0;
  s.hackDim = t < 33.4;
  const sn = t - Q.snap;
  if (sn < 0) {
    s.link = 1;
    s.broken = lin(t, 37.6, 38.6) * 0.9;
  } else if (sn < 0.5) {
    s.link = 0;
  } else {
    s.evil = true;
    s.link = seg(t, Q.snap + 0.5, Q.snap + 1.3);
    s.link2 = seg(t, Q.snap + 1.9, Q.snap + 2.8);
  }
  s.grin = sn > 2.6 && t < 44.4;
  s.typing = t > 45 && t < 47.4;
  s.lenaSmile = t > 47.6;
  const v = lin(t, 48.4, 49.7);
  if (v > 0 && v < 1) s.packets.push({ path: P.toH, u: ez(v), col: AZ });
  const zoomish = 0;
  world_(0, s, 0, W);
  netList(96, 50, Math.min(lin(t, 34.4, 34.7), 1 - lin(t, 40.4, 40.6)), [
    { name: 'DataBar_WiFi', n: 2 - (t > 36 ? 1 : 0), sel: sn < 0.3 ? c('#166179') : 0 },
    { name: 'DataBar_WiFi', n: 4, sel: sn >= 0.3 ? c('#8a1c52') : 0, col: c('#c92a5f') },
  ]);
  if (t > 45) {
    const m = [[TX.bike], [TX.lock + '4071'], [TX.come + '8']];
    const n = Math.floor((t - 45.2) * 19);
    let k = 0;
    const ls = m.map((q) => {
      const r = q[0].slice(0, Math.max(0, n - k));
      k += q[0].length;
      return r;
    });
    bubble(92, 46, ls, { w: 118, a: Math.min(lin(t, 45, 45.3), 1 - lin(t, 48.4, 48.6)) });
  }
}
function primoPiano(t) {
  let s = { link: 1, packets: [] },
    cx = 0;
  const world_ = (cx, s, x0, x1) => mondo(cx, s, t, x0, x1);
  allSchermo(F, live);
  // finestra del messaggio
  const inn = back(lin(t, 51.5, 52)),
    out = ez(lin(t, 62.6, 63.3));
  const x = Math.round(64 + out * 460),
    y = Math.round(mix(-120, 38, inn));
  U.text('micro', TX.network, 50, 23, MG);
  U.rect(50, 31, 380, 1, c('#8a1c52'));
  U.rr(x + 3, y + 3, 206, 132, c('#0f0b24'), 0, 3);
  U.rr(x, y, 206, 132, CR, 0, 3);
  U.rr(x, y, 206, 19, c('#166179'), 0, 3);
  U.rect(x, y + 10, 206, 9, c('#166179'));
  U.text('body', TX.from, x + 10, y + 5, CR);
  const op = lin(t, 52.2, 53);
  const f = 'mid';
  const L1 = TX.bike,
    L2 = TX.lock,
    L3 = TX.come;
  if (op >= 0) {
    const n = 99;
    U.text(f, L1, x + 12, y + 31, INK);
    let q = U.text(f, L2, x + 12, y + 54, INK);
    const hi = lin(t, 53.6, 54.1);
    if (hi > 0) U.rect(q - 2, y + 51, Math.round((tw(f, '4071') + 3) * hi), 21, AM);
    U.text(f, '4071', q, y + 54, INK);
    const q0 = q;
    q = U.text(f, L3, x + 12, y + 77, INK);
    const del = t > 58.8,
      n2 = t > 60.0 ? 2 : t > 59.6 ? 1 : 0;
    const hr = del ? '10'.slice(0, n2) : '8';
    const sel = t > 58.1 && t < 58.8;
    if (sel) U.rect(q - 2, y + 74, tw(f, '8') + 3, 21, MG);
    const e = U.text(f, hr, q, y + 77, sel ? CR : del ? c('#c92a5f') : INK);
    if (t > 57.8 && t < 61.2 && ((t * 3) | 0) % 2 == 0) U.rect(e + 1, y + 75, 2, 19, c('#c92a5f'));
    // pulsante
    const pr = t > 61.9 && t < 62.2;
    U.rr(x + 12, y + 106 + (pr ? 1 : 0), 86, 18, t > 61.4 ? c('#c92a5f') : c('#57536e'), 0, 2);
    U.text('body', TX.resend, x + 20, y + 110 + (pr ? 1 : 0), CR);
    // appunto che vola
    const fl = ez(lin(t, 54.8, 55.5));
    if (t > 54.8) {
      const nx = mix(q0, 318, fl),
        ny = mix(y + 54, 52, fl) - Math.sin(fl * 3.14) * 16;
      if (fl >= 1) {
        U.rr(300, 38, 104, 46, AM, 0, 2);
        U.text('body', TX.note, 308, 44, INK);
        U.text(f, '4071', 308, 61, c('#8a1c52'));
      } else {
        U.rect(Math.round(nx) - 3, Math.round(ny) - 4, 38, 22, AM);
        U.text(f, '4071', Math.round(nx), Math.round(ny), c('#8a1c52'));
      }
    }
    // puntatore
    const cur = (() => {
      const pts = [
        [51, 280, 150],
        [53.3, 178, 100],
        [53.6, q0, y + 68],
        [54.1, q0 + 34, y + 68],
        [54.8, q0 + 20, y + 62],
        [55.5, 330, 76],
        [57.4, 330, 90],
        [58.0, q + 6, y + 88],
        [61.2, q + 8, y + 92],
        [61.8, x + 70, y + 118],
        [99, x + 70, y + 118],
      ];
      let i = 1;
      while (pts[i][0] < t) i++;
      const a = pts[i - 1],
        b = pts[i],
        k = ez(lin(t, a[0], b[0]));
      return [mix(a[1], b[1], k) | 0, mix(a[2], b[2], k) | 0];
    })();
    const M = ['X', 'XX', 'XoX', 'XooX', 'XoooX', 'XooooX', 'XoooooX', 'XooXXXX', 'XoX', 'XX'];
    if (out < 0.05) M.forEach((r, j) => [...r].forEach((ch, i) => U.px(cur[0] + i, cur[1] + j, ch == 'X' ? INK : CR)));
  }
  cappuccio();
}
function tre(t) {
  let s = { link: 1, packets: [] },
    cx = 0;
  const world_ = (cx, s, x0, x1) => mondo(cx, s, t, x0, x1); // tre inquadrature affiancate dello stesso mondo
  const a = 170,
    b = 310;
  s = { evil: true, link: 1, link2: 1, hacker: true, grin: true, packets: [] };
  const L = Object.assign({}, s, { typing: false, lenaSmile: true }),
    M = Object.assign({}, s, { marcoSmile: t > 69 });
  world_(0, L, 0, a);
  world_(Math.round(250 - 240), Object.assign({}, s, { hackHx: Math.sin(live * 1.2) * 5 }), a, b);
  world_(980 - 240 + 0 + (1130 - 980) - (395 - 240), M, b, W);
  // linea unica che attraversa le tre finestre e messaggio che cambia passando nel mezzo
  const fly = (t0, rev, L1, L2) => {
    const v = lin(t, t0, t0 + 3.4);
    if (v <= 0) return;
    const w = 118,
      xs = [18, 181, 344];
    const p = v < 0.4 ? ez(v / 0.4) * 0.5 : v < 0.6 ? 0.5 : 0.5 + ez((v - 0.6) / 0.4) * 0.5;
    let x = mix(xs[0], xs[2], rev ? 1 - p : p);
    const mid = v > 0.5;
    const sc = v > 0.4 && v < 0.6;
    const ls =
      sc && ((t * 14) | 0) % 2
        ? L1.map((q, r) => {
            let s = '';
            const full = q.map((z) => z.t ?? z).join('');
            for (let i = 0; i < full.length; i++) {
              const ch = full[i] == ' ' ? ' ' : '#%&$?'[(hash(((t * 9) | 0) * 31 + i * 7 + r * 13) * 5) | 0];
              if (tw('body', s + ch) > 100) break;
              s += ch;
            }
            return [{ t: s, c: MG }];
          })
        : mid
          ? L2
          : L1;
    bubble(Math.round(x), rev ? Math.round(72 - 44 * Math.sin(Math.PI * p) ** 0.8) : 16, ls, {
      w,
      a: lin(t, t0 - 0.3, t0),
      bg: rev ? AZ2 : CR,
      tail: rev ? (v >= 1 || v < 0.02 ? 60 : false) : v >= 1 || v < 0.02 ? 60 : false,
    });
  };
  const n1 = t < 70.2;
  if (n1) fly(64.9, false, MSG('8'), MSG('10', c('#c92a5f')));
  else {
    fly(70.6, true, [[TX.okAt + '10!']], [[TX.okAt, { t: '8!', c: CR, bg: c('#c92a5f') }]]);
  }
  if (!n1) {
    bubble(18, 16, MSG('8'), { w: 118, tail: false });
    bubble(344, 16, MSG('10', c('#c92a5f')), { w: 118, tail: false });
  }
  for (const x of [a, b]) {
    U.rect(x - 2, 0, 4, FB, INK);
  }
  U.text('body', TX.lena, 12, FB - 15, CR);
  U.text('body', TX.marco, W - 12 - tw('body', TX.marco), FB - 15, CR);
}
function furto(t) {
  let s = { link: 1, packets: [] },
    cx = 0;
  const world_ = (cx, s, x0, x1) => mondo(cx, s, t, x0, x1); // strada: il furto, poi Marco
  cx = 478;
  const n = t < Q.st10;
  s.home = false;
  s.evil = true;
  s.link2 = 1;
  const RH = [
    [1, 0, c('#f4506f'), 140],
    [0, -1, c('#ffc663'), 110],
    [-1, 0, c('#7460ba'), 120],
  ];
  if (n) {
    const w = lin(t, 76.2, 77.9),
      hx = mix(610, 742, w),
      op = t > 79.4,
      ride = t > 80.2,
      k = t - 80.2,
      dx = ride ? 26 * k + 48 * k * k : 0;
    s.street = bikeScene({
      bike: false,
      after: (L, Fr, X, tt) => {
        const f = dx / 17;
        A.bike(L, X(722) + dx, 208, { f, lampOn: ride });
        if (!ride) {
          A.lock(L, X(766), 187, op);
          stand(
            L,
            A.HOOD,
            X(hx),
            208,
            false,
            {
              walk: w < 1 ? t * 9 : 0,
              hands:
                w < 1
                  ? 0
                  : [
                      [20, -14 + Math.sin(t * 14) * (op ? 0 : 1)],
                      [22, -12],
                    ],
              lean: w < 1 ? 1 : 4,
            },
            RH,
          );
        } else {
          A.lock(L, X(766), 201, true);
          A.rider(L, A.HOOD, X(722) + dx, 208, f, RH);
          Fr.li.push({ x: X(790) + dx, y: 180, r: 60, c: [1, 0.85, 0.5], k: 0.7, x0: 0, x1: Math.min(W, X(952)) });
        }
      },
    });
    world_(cx, s, 0, W);
    clock(24, 24, '20:00', 1);
    if (t > 78 && t < 80.1) {
      const d = '4071'.slice(0, Math.floor((t - 78) * 3.6) + 0);
      const x = X_(760);
      bubble(262, 62, [d || ' '], { f: 'mid', lh: 19, w: 56, a: lin(t, 77.9, 78.1), bg: op ? c('#b3d67f') : AM, tail: 20 });
    }
  } else {
    const w = lin(t, 83.4, 85.4),
      hx = mix(520, 700, w);
    s.street = bikeScene({
      bike: false,
      after: (L, Fr, X) => {
        A.lock(L, X(766), 201, true);
        stand(
          L,
          A.MARCO,
          X(hx),
          208,
          false,
          {
            walk: w < 1 ? t * 8.5 : 0,
            oh: t > 86,
            brow: t > 86 ? -2 : 0,
            hands:
              t > 86.4
                ? [
                    [9, -40],
                    [7, -4],
                  ]
                : 0,
            elbow: t > 86.4 ? 1 : 1,
          },
          RS,
        );
      },
    });
    world_(cx, s, 0, W);
    clock(24, 24, '22:00', 1);
    if (t > 86.4) bubble(212, 74, [TX.where], { a: lin(t, 86.4, 86.7), tail: 12 });
  }
}
function difesa(t) {
  let s = { link: 1, packets: [] },
    cx = 0;
  const world_ = (cx, s, x0, x1) => mondo(cx, s, t, x0, x1); // difesa
  s = { evil: true, link: 1, link2: 1, lock: true, hacker: true, packets: [], lenaSmile: t < 101, typing: t < 91.5, hackDim: t > 96 };
  const v = lin(t, 92.6, 94.2),
    v2 = lin(t, 97.4, 98.8),
    v3 = lin(t, 98.8, 100.4);
  const wn = t > Q.warn;
  if (wn) {
    s.lock = false;
    s.lenaOh = t < 105.4;
    s.link = t > 105.2 ? 1 - lin(t, 105.2, 105.6) : 1;
    s.link2 = s.link;
    s.lenaSmile = t > 105.6;
  }
  if (v > 0 && v < 1) s.packets.push({ path: P.toH, u: ez(v), kind: 'lock', col: AZ });
  if (v2 > 0 && v2 < 1) s.packets.push({ path: P.fromH, u: ez(v2), kind: 'lock', col: AZ });
  if (v3 > 0 && v3 < 1) s.packets.push({ path: P.cable, u: v3 * 0.1, kind: 'lock', col: AZ });
  world_(0, s, 0, W);
  bubble(92, 56, [TX.lock + '4071', TX.come + '8'], { a: Math.min(lin(t, 90.4, 90.7), 1 - lin(t, 92.4, 92.6)) });
  if (t > 94.2 && t < 97.6) {
    const j = (t * 8) | 0;
    bubble(300, 64, [scr[(j >> 1) % 4], scr[((j >> 1) + 1) % 4]], {
      w: 84,
      a: Math.min(lin(t, 94.2, 94.5), 1 - lin(t, 97.2, 97.4)),
      bg: c('#2c0d2e'),
      fg: MG,
      tail: 4,
    });
  }
  if (wn) {
    const a = Math.min(lin(t, 101.6, 101.9), 1 - lin(t, 105.3, 105.5));
    if (a > 0.2) {
      const x = 90,
        y = 28;
      const pr = t > 104.7;
      U.rr(x + 2, y + 2, 132, 70, INK, 0, 3);
      U.rr(x, y, 132, 70, CR, 0, 3);
      for (let j = 0; j < 6; j++) U.rect(x + 22, y + 70 + j, 6 - j, 1, CR);
      U.poly(
        [
          [x + 18, y + 8],
          [x + 29, y + 28],
          [x + 7, y + 28],
        ],
        c('#e29545'),
      );
      U.rect(x + 17, y + 15, 2, 7, INK);
      U.rect(x + 17, y + 24, 2, 2, INK);
      U.text('body', TX.cert[0], x + 36, y + 8, INK);
      U.text('body', TX.cert[1], x + 36, y + 22, INK);
      U.rr(x + 8, y + 45, 44, 18, pr ? c('#1b4a48') : OK, 0, 2);
      U.text('body', TX.leave, x + 18, y + 49, CR);
      U.box(x + 57, y + 45, 68, 18, c('#aaa7ba'));
      U.text('body', TX.goOn, x + 65, y + 49, c('#57536e'));
    }
  }
}
function chiusura(t) {
  let s = { link: 1, packets: [] },
    cx = 0;
  const world_ = (cx, s, x0, x1) => mondo(cx, s, t, x0, x1); //: stessa strada, stessa ora
  cx = 478;
  const w = lin(t, 108.3, 110),
    k = t - 111.6,
    ride = k > 0,
    dx = ride ? 22 * k + 22 * k * k : 0,
    hx = mix(610, 742, w),
    f = dx / 17;
  s.home = false;
  s.street = bikeScene({
    bike: false,
    after: (L, Fr, X) => {
      A.bike(L, X(722) + dx, 208, { f, lampOn: ride });
      if (!ride) {
        A.lock(L, X(766), 187, t > 110.9);
        stand(
          L,
          A.MARCO,
          X(hx),
          208,
          false,
          {
            walk: w < 1 ? t * 9 : 0,
            smile: true,
            hands:
              w < 1
                ? 0
                : [
                    [20, -14],
                    [22, -12],
                  ],
            lean: w < 1 ? 1 : 4,
          },
          RS,
        );
      } else {
        A.rider(L, A.MARCO, X(722) + dx, 208, f, RS, { smile: true });
        Fr.li.push({ x: X(790) + dx, y: 180, r: 60, c: [1, 0.85, 0.5], k: 0.7, x0: 0, x1: Math.min(W, X(952)) });
      }
    },
  });
  world_(cx, s, 0, W);
  clock(24, 24, '20:00', 1);
}

// riepilogo su uno schermo: quattro righe, una alla volta
function riepilogo(t) {
  const L = comp;
  L.only = null;
  L.c.fill(c('#241c50'));
  L.e.fill(0);
  for (let x = 0; x < W; x += 52) L.rect(x, 0, 48, FB, c('#1d1a48'));
  L.rr(30, 8, 420, 202, c('#57536e'), 0, 4);
  L.rect(38, 16, 404, 186, INK, 255);
  F.light(L, () => [0.6, 0.55, 0.85], [{ x: 240, y: 110, r: 320, c: [0.3, 0.8, 0.9], k: 0.5 }]);
  F.glow(240, 110, 300, rgb(AZ), 0.05, 0, W, 150);
  U.text('mid', TX.summaryTitle, 50, 23, AZ2);
  U.rect(50, 42, 380, 1, c('#3f327c'));
  const colori = [MG, AM, AZ, VERDE];
  TX.summary.forEach((righe, i) => {
    const a = lin(t, SUMMARY + i * 0.8, SUMMARY + i * 0.8 + 0.4);
    if (a <= 0.2) return;
    const y = 50 + i * 38 + Math.round((1 - back(a)) * 6);
    U.rr(50, y, 18, 18, colori[i], 255, 2);
    U.text('body', String(i + 1), 50 + Math.round((18 - tw('body', String(i + 1))) / 2), y + 4, INK);
    righe.forEach((l, k) => U.text('body', l, 78, y + k * 14, k ? c('#c4b6ec') : CR));
  });
}

// [da, a, disegna, dissolvenza da nero, dissolvenza a nero]: come nel video, più il riepilogo
const SCENE = [
  [0, Q.msg, apertura, 1.2, 0],
  [Q.msg, Q.flick, normale, 0, 0],
  [Q.flick, Q.close, attacco, 0, 0.4],
  [Q.close, Q.split, primoPiano, 0.4, 0.4],
  [Q.split, Q.st8, tre, 0.4, 0.5],
  [Q.st8, Q.st10, furto, 0.5, 0.4],
  [Q.st10, Q.def, furto, 0.4, 0.4],
  [Q.def, Q.end, difesa, 0.5, 0.4],
  [Q.end, Q.fin, chiusura, 0.5, 1.1],
  [Q.fin, END, riepilogo, 0.4, 0],
];

const old = new Uint32Array(W * H);
let lastCut = Infinity;

// Disegna lo stato della dimostrazione (vedi newShow in logic.js) e ritorna W × H colori 0xRRGGBB.
function render(show) {
  const out = F.out,
    t = show.time;
  if (show.cut < lastCut) old.set(out); // un salto: l'immagine di prima sfuma in quella nuova
  lastCut = show.cut;
  live = show.live;
  U.clear();
  const s = SCENE.find((q) => t >= q[0] && t < q[1]) ?? SCENE.at(-1);
  const m = Math.min(s[3] ? lin(t, s[0], s[0] + s[3]) : 1, s[4] ? 1 - lin(t, s[1] - s[4], s[1]) : 1);
  s[2](t);
  F.finish(m);
  const y0 = W * (FB + 4);
  for (let i = 0; i < y0; i++)
    if (U.c[i] >= 0) {
      const v = U.c[i];
      out[i] = m >= 1 ? v : (((v >> 16) * m) << 16) | ((((v >> 8) & 255) * m) << 8) | ((v & 255) * m);
    }
  for (let i = y0; i < W * H; i++) U.c[i] = -1;
  const righe = TX.captions[show.step];
  let n = Math.floor(saying(show) * TYPING);
  righe.forEach((l, i) => {
    U.text('body', l.slice(0, Math.max(0, n)), 24, righe.length > 1 ? 231 + i * 17 : 239, CR);
    n -= l.length;
  });
  // freccia "tocca a te": compare quando la storia aspetta il giocatore
  if (isWaiting(show) && !isLast(show)) {
    const y = 252 + (Math.sin(live * 5) > 0 ? 1 : 0);
    for (let j = 0; j < 5; j++) U.rect(452 + j, y + j, 9 - 2 * j, 1, AZ2);
  }
  for (let i = y0; i < W * H; i++) if (U.c[i] >= 0) out[i] = U.c[i];
  dissolve(out, old, fade(show));
  return out;
}

// texts = voce "scene" di texts.js, nella lingua scelta
function creaStoria(texts) {
  TX = texts;
  lastCut = Infinity;
  return { render, W, H };
}
export { creaStoria };
