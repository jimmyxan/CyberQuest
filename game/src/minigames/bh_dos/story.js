// La storia del Denial of Service: che cosa si vede in ogni istante t (secondi). Niente DOM.
// Il server non è disegnato a mano: coda, processi e scarti vengono dalla simulazione (pixel/sim.js).
import { W, H, FB, c, tw, rgb, hash, cl, lin, ez, ez2, back, mix, seg, AZ, AZ2, MG, MG2, AM, CR, INK, VERDE } from './pixel/base.js';
import { dissolve } from './pixel/engine.js';
import { creaMondo, F, comp } from './pixel/stage.js';
import { U, bubble, label, flag, targa, phone, tok } from './pixel/ui.js';
import { creaSim } from './pixel/sim.js';
import { EVENTS as EV, SERVER_END, TYPING } from './data.js';
import { fade, isLast, isWaiting, saying, serverTime } from './logic.js';

// Server in sezione | strada con il locale | casa di Marco, e il covo a parte.
const M = creaMondo([{ room: 'server' }, { room: 'strada', facade: { sign: 'NEW CLUB', poster: 'Lena' } }, { room: 'casa' }]),
  D = creaMondo([{ room: 'covo' }]);
const P = { cable: M.cavo('server', 'casa'), air: M.curva(M.at('casa', 'router'), [1062, 104], M.at('casa', 'telefono')) };
M.cavi = [P.cable];
// richieste al secondo: ok = visitatori veri, bad = attacco; segnate = le tre richieste di Marco
const S = creaSim({
  dur: SERVER_END,
  cavo: P.cable,
  ok: (t) => (t < 6 ? 0 : t < 20.5 ? 1.7 : t < 30 ? 0.55 : t < 41 ? 3.6 : t < 55 ? 2.4 : t < 95 ? 1.6 : t < 101 ? 3 : t < 106 ? 1.2 : 2.2),
  bad: (t) => (t < EV.atk ? 0 : 24 * lin(t, EV.atk, EV.atk + 3.4)),
  segnate: { m1: { t: EV.m1, passa: true, dura: 1.85 }, m2: { t: EV.m2, scarta: true }, m3: { t: EV.m3, passa: true, dura: 1.1 } },
  filtro: EV.fw,
});
const OK = c('#33735a'),
  GR = VERDE,
  near = M.near;
let T; // testi della lingua scelta (texts.js, voce "scene")
// Tre orologi: t (la storia, si ferma ad aspettare il giocatore), live (non si ferma mai), server (vedi serverTime in logic.js)
let live = 0,
  server = 0;

const rps = (t) => {
  const j = hash(Math.floor(t * 4));
  const n = 8 + j * 7;
  if (t < 56.8) return n;
  if (t < 60.6) return mix(n, 5000, ez(lin(t, 56.8, 60.4)));
  if (t < 95.4) return 4960 + j * 85;
  return mix(5000, n, ez(lin(t, 95.4, 96.6)));
};
const flood = (dens, ddos) => (L, F, X, t, x0, x1) => {
  // ondata lungo il cavo della strada
  for (let k = 0; k < dens; k++) {
    const u = (hash(k * 3.1) + t * (0.36 + 0.1 * hash(k))) % 1,
      q = P.cable.at(1 - u * 0.93 - 0.03);
    const x = X(q[0]),
      y = q[1] - 3 + (hash(k * 7.7) - 0.5) * 30 * Math.min(1, dens / 50);
    if (q[0] > 946 || q[0] < 492 || x < x0 || x > x1) continue;
    tok(L, x, y, 'a', 0, k % 3 ? null : F.gl);
  }
};
const pannelli = (t) => {
  const s = S.at(t),
    r = rps(t);
  return [
    { label: T.rps, val: T.num(r), frac: r / 5000, hot: r > 900 },
    { label: T.queue, val: s.q + ' / 24', frac: s.q / 24, hot: s.q >= 20 },
    { label: 'CPU', val: Math.min(100, Math.round(s.cpu * 100)) + '%', frac: s.cpu, hot: s.cpu > 0.93 },
  ];
};
const world_ = (cx, s, x0 = 0, x1 = W) => M.draw(cx, live, { sim: S.at(server), panels: pannelli(server), ...s }, x0, x1);
const inside = (a = 1) => {
  if (a < 1) return;
  label(T.processes, 196, 72);
  label(T.queue, 302, 72);
};
const seguita = (tag, X, max = W) => {
  const k = S.segnata(tag, server);
  if (k && X(k.x) <= max) flag(T.marco, X(k.x), k.y);
};
const schermata = (x, y, scr, p) =>
  phone(
    x,
    y,
    T.club,
    ({ X, Y, ww, ct, btn, attesa }) => {
      if (scr === 'home' || scr === 'load') {
        U.rect(X, Y + 20, ww, 74, c('#3a1a4e'));
        for (let k = 0; k < 9; k++) {
          const hh = (6 + Math.abs(Math.sin(live * 2.6 + k * 0.9)) * 18) | 0;
          U.rect(X + 7 + k * 10, Y + 94 - hh, 7, hh, k % 2 ? c('#c92a5f') : c('#7460ba'));
        }
        U.ell(X + 51, Y + 50, 16, 15, c('#1f5d63'));
        U.ell(X + 53, Y + 52, 11, 12, c('#eab088'));
        U.ell(X + 50, Y + 42, 14, 7, c('#1f5d63'));
        U.rect(X + 56, Y + 50, 2, 4, INK);
        U.rect(X + 62 - 14, Y + 50, 2, 4, INK);
        U.rect(X + 50, Y + 59, 6, 1, c('#7d3b34'));
        U.ell(X + 36, Y + 52, 4, 6, MG);
        U.ell(X + 68, Y + 52, 4, 6, MG);
        U.rect(X + 30, Y + 66, 46, 28, c('#e29545'));
        U.rect(X + 30, Y + 66, 46, 2, c('#ffc663'));
        for (let k = 0; k < 9; k++) {
          const hh = (6 + Math.abs(Math.sin(live * 2.6 + k * 0.9)) * 18) | 0;
          U.rect(X + 7 + k * 10, Y + 94 - hh, 7, hh, k % 2 ? c('#c92a5f') : c('#7460ba'));
        }
        ct('body', T.tonight, 102, INK);
        ct('mid', T.dj, 118, c('#8a1c52'));
        if (scr === 'home') btn(T.ticketsBtn, 148, p);
      }
      if (scr === 'load') attesa(158, 8);
      if (scr === 'wait') {
        attesa(86);
        ct('body', T.loading, 116, c('#57536e'));
      }
      if (scr === 'list') {
        ct('mid', T.dj, 30, c('#8a1c52'));
        T.prices.forEach((r, i) => {
          const yy = Y + 56 + i * 30;
          U.box(X + 8, yy, ww - 16, 24, c('#aaa7ba'));
          U.text('body', r[0], X + 14, yy + 7, INK);
          U.text('body', r[1], X + ww - 14 - tw('body', r[1]), yy + 7, c('#166179'));
        });
        btn(T.buy, 148, p);
      }
      if (scr === 'err') {
        U.poly(
          [
            [X + 51, Y + 34],
            [X + 69, Y + 64],
            [X + 33, Y + 64],
          ],
          c('#e29545'),
        );
        U.rect(X + 50, Y + 44, 3, 10, INK);
        U.rect(X + 50, Y + 57, 3, 3, INK);
        ct('body', T.error, 76, INK);
        ct('title', '503', 93, c('#c92a5f'));
        T.unavailable.forEach((l, i) => ct('body', l, 130 + i * 14, INK));
      }
      if (scr === 'ok') {
        U.ell(X + 51, Y + 46, 16, 16, OK);
        U.line(X + 43, Y + 46, X + 49, Y + 52, CR, 3);
        U.line(X + 49, Y + 52, X + 59, Y + 40, CR, 3);
        ct('mid', T.gotIt, 72, INK);
        U.rr(X + 10, Y + 100, ww - 20, 54, AM, 0, 2);
        ct('body', T.dj, 106, INK);
        for (let i = 0; i < 30; i++) if (hash(i * 2.2) > 0.4) U.rect(X + 18 + i * 2, Y + 124, hash(i) > 0.6 ? 2 : 1, 22, INK);
      }
    },
    live,
  );
// covo: schermo con il contatore, e le richieste che partono verso il cavo a sinistra
function den(t) {
  const n =
    t < 44.6 ? 0 : t < 46.4 ? 10 * ez(lin(t, 44.6, 45.2)) : t < 48.6 ? mix(10, 500, ez(lin(t, 46.4, 48))) : mix(500, 5000, ez(lin(t, 48.6, 51.4)));
  const righe = Math.floor(t < 44.6 ? 0 : t < 46.4 ? (t - 44.6) * 3 : t < 48.6 ? 5.4 + (t - 46.4) * 9 : 25 + (t - 48.6) * 24);
  const schermo = (L, X) => {
    L.text('body', T.perSecondTitle, X(274), 52, c('#ff8b8b'), 255);
    L.text('title', T.num(n), X(274), 70, n > 4900 ? CR : MG, 255);
    L.rect(X(274), 102, 172, 1, c('#541440'), 255);
    for (let i = 0; i < 4; i++) {
      if (righe - i <= 0) continue;
      L.text('body', T.request, X(274), (142 - i * 12.5) | 0, i ? c('#8a1c52') : MG, 255);
      L.text('body', '×' + (n < 11 ? 1 : n < 501 ? 50 : 250), X(404), (142 - i * 12.5) | 0, i ? c('#8a1c52') : MG, 255);
    }
  };
  D.draw(0, live, {
    schermo,
    potenza: lin(n, 0, 5000),
    hackHx: t > 47.8 && t < 51.6 ? 5 : 0,
    grin: t > 51.4,
    hackDim: t < 43.4,
    over: (L, F) => {
      const k0 = n < 1 ? 0 : n < 11 ? 2 : n < 501 ? 9 : 34;
      for (let k = 0; k < k0; k++) {
        const u = (hash(k * 3.3) + live * (0.5 + 0.25 * hash(k))) % 1;
        const x = mix(150, -14, u),
          y = mix(150, 52, ez(u)) + (hash(k * 5.1) - 0.5) * Math.min(34, k0 * 1.4) * (1 - 0.3 * u);
        tok(L, x, y, 'a', 0, F.gl);
      }
    },
  });
}
function log(t) {
  const L = comp;
  L.only = null;
  L.c.fill(c('#241c50'));
  L.e.fill(0);
  for (let x = 0; x < W; x += 52) L.rect(x, 0, 48, FB, c('#1d1a48'));
  L.rr(30, 8, 420, 202, c('#57536e'), 0, 4);
  L.rect(38, 16, 404, 186, INK, 255);
  F.light(L, () => [0.6, 0.55, 0.85], [{ x: 240, y: 110, r: 320, c: [0.9, 0.3, 0.5], k: 0.6 }]);
  F.glow(240, 110, 300, rgb(MG), 0.05, 0, W, 150);
  U.text('body', T.log, 50, 24, c('#c4b6ec'));
  const x = [50, 150, 300];
  U.text('body', T.logCols[0], x[0], 42, c('#9a87d4'));
  U.text('body', T.logCols[1], x[1], 42, c('#9a87d4'));
  U.text('body', T.logCols[2], x[2], 42, c('#9a87d4'));
  U.rect(50, 55, 380, 1, c('#3f327c'));
  const sp = t < 88.6 ? 14 : mix(14, 0, ez(lin(t, 88.6, 89.4)));
  const off = t < 88.6 ? (t - 86) * 14 : 36.4 + 14 * (lin(t, 88.6, 89.4) * 0.8 - 0.8 * 0.8 * 0 + 0) * 0.5;
  const n0 = Math.floor(off);
  const hl = lin(t, 89.3, 90);
  for (let i = 0; i < 8; i++) {
    const id = n0 + i,
      good = t >= 88.6 ? i === 5 : id % 13 === 7;
    const y = 62 + i * 14;
    const s = Math.floor(id / 9);
    const ip = good ? '198.51.100.24' : '203.0.113.66';
    if (!good && hl > 0) U.rect(147, y - 2, Math.round(84 * cl(hl * 1.6 - i * 0.07)), 13, c('#8a1c52'));
    U.text('body', '19:42:' + String(10 + (s % 50)).padStart(2, '0'), x[0], y, good ? AZ2 : c('#ff8b8b'));
    U.text('body', ip, x[1], y, good ? AZ2 : hl > 0 ? CR : c('#ff8b8b'));
    U.text('body', T.request, x[2], y, good ? AZ2 : c('#ff8b8b'));
  }
  const b = ez(lin(t, 90, 91.2));
  if (t > 90) {
    U.rect(50, 177, 380, 1, c('#3f327c'));
    U.text('body', '203.0.113.66', 50, 184, CR);
    U.rect(140, 184, Math.round(170 * b), 10, MG);
    U.text('body', T.num(4988 * b) + ' ' + T.perSecond, Math.round(140 + 170 * b) + 8, 184, CR);
  }
}
function title(t) {
  const a = seg(t, 0.9, 1.3);
  if (a <= 0) return;
  const [s1, s2] = T.title,
    g = 11,
    w1 = tw('title', s1),
    w2 = tw('title', s2),
    x = Math.round((W - w1 - g - w2) / 2),
    y = 19;
  const p = lin(t, 2.5, 2.95),
    off = t > 2.95;
  const sh = (s, xx, yy, col) => {
    U.text('title', s, xx + 2, yy + 2, INK);
    U.text('title', s, xx, yy, col);
  };
  const flick = off && t < 3.9 ? hash(Math.floor(t * 6)) > 0.5 : false;
  const sx = Math.round(mix((W - w2) / 2, x + w1 + g, ez2(lin(t, 2.1, 2.7))));
  sh(s2, sx, y + Math.round((1 - a) * -8) + (off && t < 3.1 ? 1 : 0), off && !flick ? c('#7460ba') : AZ2);
  if (p > 0) sh(s1, Math.round(mix(-w1 - 10, x, 1 - (1 - p) ** 3)), y, CR);
}
function apertura(t) {
  let cx = 0;
  cx = mix(478, 0, ez2(lin(t, 5.6, 8.4)));
  world_(cx, {});
  if (t < 6.4) title(t);
  if (t > 8.4 && t < 13.9) {
    const a = Math.min(lin(t, 9.4, 9.7), 1 - lin(t, 13.5, 13.8));
    bubble(150, 162, [T.serverTag], { a, tail: 40, up: true });
  }
}
function andata(t) {
  let cx = 0; // la richiesta di Marco, andata e ritorno
  const m1out = 24.9;
  cx = t < 20 ? mix(0, 960, ez(lin(t, 14, 16))) : t < 25.6 ? mix(960, 0, ez(lin(t, 20.5, 22.3))) : mix(0, 960, ez(lin(t, 25.75, 27.6)));
  const pk = [];
  const v = lin(t, 19.9, 20.6),
    v2 = lin(t, 20.6, 22.1),
    r1 = lin(t, 25.9, 27.5),
    r2 = lin(t, 27.5, 28);
  if (v > 0 && v < 1) pk.push({ path: P.air, u: 1 - v, col: AZ });
  if (v2 > 0 && v2 < 1) pk.push({ path: P.cable, u: mix(1, S.uw, v2), col: AZ });
  if (r1 > 0 && r1 < 1 && t > 26.1) pk.push({ path: P.cable, u: mix(S.uw, 1, lin(t, 26.1, 27.5)), col: AZ });
  if (r2 > 0 && r2 < 1) pk.push({ path: P.air, u: r2, col: AZ });
  world_(cx, { packets: pk, marcoSmile: t > 28.3 || t < 17 });
  if (t > 22 && t < 26.2) {
    seguita('m1', (x) => x - cx);
  }
  if (t > 20.6 && t < 22.2) {
    const q = P.cable.at(mix(1, S.uw, v2));
    const x = q[0] - cx;
    targa(T.request, x, q[1] + 12, CR, INK);
  }
  const pa = Math.min(lin(t, 16, 16.4), 1 - lin(t, 20.4, 20.6)),
    pb = lin(t, 27.6, 27.9);
  const pp = t < 21 ? pa : pb;
  if (pp > 0 && cx > 900) {
    const y = Math.round(mix(230, 13, back(pp)));
    schermata(300, y, t < 19.7 ? 'home' : t < 21 ? 'load' : t < 28.1 ? 'load' : 'list', t > 19.3 && t < 19.7);
    if (t > 17.6 && t < 19.8) {
      const k = ez(lin(t, 17.6, 19));
      const fx = mix(430, 356, k),
        fy = mix(200, y + 168, k);
      U.ell(fx, fy, t > 19.3 && t < 19.7 ? 6 : 7, t > 19.3 && t < 19.7 ? 6 : 7, c('#c98a66'));
      U.ring(fx, fy, 8, 1, INK);
    }
  }
}
function coda(t) {
  let cx = 0;
  world_(0, {});
  inside(lin(t, 31.3, 31.4));
}
function covo(t) {
  den(t);
}
function ondata(t) {
  let cx = 0;
  cx = mix(478, 0, ez2(lin(t, 55.9, 57.6)));
  world_(cx, { over: flood(Math.round(110 * lin(t, 54.6, 55.8))) });
  if (cx > 300)
    for (const [k, o] of [
      [0, 0],
      [1, 0.33],
      [2, 0.66],
    ]) {
      const u = (live * 0.4 + o) % 1,
        q = P.cable.at(1 - u * 0.93 - 0.03);
      if (q[0] < 930 && q[0] > 500) {
        const x = Math.round(q[0] - cx) - 38,
          y = Math.round(q[1]) - 34;
        U.rr(x, y, 86, 16, c('#8a1c52'), 0, 2);
        U.text('body', '203.0.113.66', x + 7, y + 3, CR);
      }
    }
}
function piena(t) {
  let cx = 0;
  world_(0, {});
  inside();
}
function scarto(t) {
  let cx = 0; // server a sinistra, Marco a destra
  const sp = 306;
  world_(162, {}, 0, sp);
  const pk = [],
    v = lin(t, 75, 75.7);
  if (v > 0 && v < 1) pk.push({ path: P.air, u: 1 - v, col: AZ });
  world_(1142 - 393, { packets: pk, marcoOh: t > 79.6, marcoSmile: t < 75 }, sp, W);
  const v2 = lin(t, 75.7, 76.25);
  if (t > 76.1) seguita('m2', (x) => x - 162, 284);
  U.rect(sp - 2, 0, 4, FB, INK);
  label(T.queue, 302 - 162, 72);
  if (t < 78.6) {
    if (t > 73.6 && t < 75) bubble(338, 72, [T.marcoSays], { a: Math.min(lin(t, 73.6, 73.9), 1 - lin(t, 74.7, 75)), tail: 52 });
  }
  const pp = lin(t, 77.4, 77.8);
  if (pp > 0) schermata(337, Math.round(mix(230, 14, back(pp))), t < 79.4 ? 'wait' : 'err');
}
function registro(t) {
  log(t);
}
function firewall(t) {
  let cx = 0;
  world_(0, { fw: lin(t, 93.6, 94.3) });
  inside();
  if (t > 94.4) {
    const w = tw('body', T.firewall);
    U.rr(462 - w - 5, 53, w + 9, 16, INK, 255, 2);
    U.text('body', T.firewall, 462 - w, 56, GR);
  }
}
function riprova(t) {
  let cx = 0; // Marco riprova: andata nel riquadro sinistro, telefono a destra
  const sp = 306,
    pk = [];
  const r = lin(t, 107.0, 107.6);
  if (r > 0 && r < 1) pk.push({ path: P.air, u: r, col: AZ });
  const v = lin(t, 103.1, 103.5);
  if (v > 0 && v < 1) pk.push({ path: P.air, u: 1 - v, col: AZ });
  const lc = Math.round(mix(162, 95, ez(lin(t, 104.4, 105.2))) - mix(0, -67, ez(lin(t, 106.5, 107))));
  world_(lc, { fw: 1 }, 0, sp);
  world_(1142 - 393, { packets: pk, marcoSmile: true }, sp, W);
  seguita('m3', (x) => x - lc, 284);
  U.rect(sp - 2, 0, 4, FB, INK);
  const pp = lin(t, 107.5, 107.8);
  if (pp > 0) schermata(337, Math.round(mix(230, 14, back(pp))), 'ok');
}
function ddos(t) {
  let cx = 0; // DDoS: la citta' si accende
  cx = 478;
  const inf = ez(lin(t, 110.2, 114)) * 0.9;
  world_(
    cx,
    {
      infect: inf,
      over: (L, F, X, tt) => {
        const f2 = Math.floor(cx * 0.3) + 60;
        const ws = near.wins;
        for (let k = 0; k < 150 * inf; k++) {
          const w = ws[Math.floor(hash(k * 4.7) * ws.length)];
          const x = (((w[0] - f2) % 1100) + 1100) % 1100;
          if (x > 470 || x < 14) continue;
          const u = (tt * 0.45 + hash(k * 2.9)) % 1;
          if (t - u / 0.45 < 110.3) continue;
          const q = P.cable.at(mix(S.uw + 0.02, 0.8, cl(x / 470)));
          const tx = mix(x, q[0] - cx - 20, ez(u)),
            ty = mix(w[1], q[1] - 2, ez(u));
          F.gl.push([tx, ty, 5, rgb(MG), 0.35]);
          L.rect(tx | 0, ty | 0, 2, 2, MG2, 255);
        }
        flood(Math.round(90 * inf))(L, F, X, tt, 0, W);
      },
    },
  );
  if (t > 111.6)
    ['198.51.100.7', '203.0.113.140', '192.0.2.33', '198.51.100.212'].forEach((ip, k) => {
      const u = (live * 0.4 + k * 0.25) % 1,
        q = P.cable.at(1 - u * 0.93 - 0.03);
      if (q[0] < 925 && q[0] > 505) {
        const w = tw('body', ip) + 14,
          x = Math.round(q[0] - cx - w / 2),
          y = Math.round(q[1]) - 34 - (k & 1) * 12;
        U.rr(x, y, w, 16, c('#8a1c52'), 0, 2);
        U.text('body', ip, x + 7, y + 3, CR);
      }
    });
}

// riepilogo sulla console di Nadia: quattro righe, una alla volta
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
  U.text('mid', T.summaryTitle, 50, 23, AZ2);
  U.rect(50, 42, 380, 1, c('#3f327c'));
  const colori = [AM, GR, MG, CR];
  T.summary.forEach((righe, i) => {
    const a = lin(t, EV.summary + i * 0.8, EV.summary + i * 0.8 + 0.4);
    if (a <= 0.2) return;
    const y = 50 + i * 38 + Math.round((1 - back(a)) * 6);
    U.rr(50, y, 18, 18, colori[i], 255, 2);
    U.text('body', String(i + 1), 50 + Math.round((18 - tw('body', String(i + 1))) / 2), y + 4, INK);
    righe.forEach((l, k) => U.text('body', l, 78, y + k * 14, k ? c('#c4b6ec') : CR));
  });
}

// [da, a, disegna, dissolvenza da nero, dissolvenza a nero]
const SCENE = [
  [0, 14, apertura, 1, 0],
  [14, 31, andata, 0, 0.35],
  [31, 42, coda, 0.35, 0.35],
  [42, 54.6, covo, 0.35, 0.35],
  [54.6, 57.6, ondata, 0.25, 0],
  [57.6, 73, piena, 0, 0.35],
  [73, 86.6, scarto, 0.35, 0.35],
  [86.6, 92.9, registro, 0.35, 0.35],
  [92.9, 103, firewall, 0.35, 0.35],
  [103, 109, riprova, 0.3, 0.35],
  [109, 117.5, ddos, 0.35, 1],
  [117.5, SERVER_END, riepilogo, 0.35, 0],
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
  server = serverTime(show);
  U.clear();
  const s = SCENE.find((q) => t >= q[0] && t < q[1]);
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
  const righe = T.captions[show.step];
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
function creaStoria(texts, nick) {
  T = {
    ...texts,
    num: (n) => String(Math.floor(n)).replace(/\B(?=(\d{3})+$)/g, texts.thousands),
    captions: texts.captions.map((ls) => ls.map((l) => l.replace('{nick}', nick))),
  };
  lastCut = Infinity;
  return { render, W, H };
}
export { creaStoria };
