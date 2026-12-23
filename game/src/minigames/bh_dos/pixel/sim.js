// Simulazione a eventi di un server: coda di 24 posti, 8 processi. Deterministica (stesso risultato in ogni processo di render).
// creaSim({dur, cavo, ok:t=>richieste/s vere, bad:t=>richieste/s d'attacco, segnate:{nome:{t,scarta,passa,dura}}, filtro:t})
//  cavo = percorso che parte dalla porta del server; segnate = richieste seguite per nome; filtro = istante in cui il firewall ferma quelle d'attacco
// ritorna {at(t) istantanea per la stanza 'server', ev [[tipo,t,chi]] per l'audio, quando(nome,stato), uw (punto del cavo sul muro)}
import { hash } from './base.js';
function creaSim({ dur, cavo, ok, bad = () => 0, segnate = {}, filtro = 1e9, fps: FPS = 30 }) {
  const NF = Math.round(dur * FPS),
    QN = 24,
    WN = 8,
    cl = (v) => Math.max(0, Math.min(1, v)),
    L = cavo.len,
    rateU = ok,
    rateA = bad,
    ev = [];
  let uw = 0;
  while (cavo.at(uw)[0] < 470 && uw < 1) uw += 0.0005;
  const IN = uw * L;
  const slot = (i) => {
      const r = Math.floor(i / 6),
        k = i % 6;
      return [313 + (r & 1 ? 5 - k : k) * 16, 98 + r * 17];
    },
    work = (i) => [140 + (i & 3) * 42, 101 + (i >> 2) * 40];
  const frames = [];
  let toks = [],
    q = [],
    w = Array(WN).fill(null),
    au = 0,
    aa = 0,
    id = 0,
    fan = 0,
    cpu = 0.05,
    dropT = 0,
    seed = 1;
  const rnd = () => hash(seed++ * 1.37);
  const S = { drops: 0 };
  for (let f = 0; f < NF; f++) {
    const t = f / FPS,
      dt = 1 / FPS;
    const spawn = (k) =>
      toks.push({ id: id++, k, st: 'cable', d: IN, x: 470, y: 53, v: 150 + (k == 'a' ? 40 : 0), j: (rnd() - 0.5) * (k == 'a' ? 9 : 3) });
    au += rateU(t) * dt * (0.5 + rnd());
    if (au > 1) {
      au -= 1;
      spawn('u');
    }
    aa += rateA(t) * dt;
    while (aa > 1) {
      aa -= 1;
      spawn('a');
    }
    for (const m in segnate)
      if (f === Math.round(segnate[m].t * FPS)) {
        spawn('m');
        Object.assign(toks[toks.length - 1], { tag: m, seg: segnate[m] });
      }
    for (const k of toks) {
      if (k.st === 'cable') {
        k.d -= k.v * dt;
        const p = cavo.at(Math.max(0, k.d) / L);
        k.x = p[0] + (k.d > 70 ? 0 : 0) + (p[2] ? p[2] * k.j * 0.5 : 0);
        k.y = p[1] + p[3] * k.j * 0.4;
        if (k.k === 'a' && t > filtro + 0.25 && k.d < IN - 52 && k.d > IN - 75) {
          k.st = 'block';
          k.t0 = t;
          ev.push(['b', t, k.k]);
          k.vx = 40 + rnd() * 50;
          k.vy = -50 - rnd() * 50;
          continue;
        }
        if (k.d <= 0) {
          const full = q.length >= QN;
          if ((full && !(k.seg && k.seg.passa)) || (k.seg && k.seg.scarta)) {
            k.st = 'drop';
            k.t0 = t;
            ev.push(['d', t, k.k]);
            k.vx = -14 + rnd() * 52;
            k.vy = -70 - rnd() * 50;
            S.drops++;
          } else {
            k.st = 'queue';
            k.t0 = t;
            q.push(k);
          }
        }
      } else if (k.st === 'drop' || k.st === 'block') {
        k.vy += 330 * dt;
        k.x += k.vx * dt;
        k.y += k.vy * dt;
        const fl = 211 + (k.id % 6);
        if (k.y > fl) {
          k.y = fl;
          k.vx *= 0.5;
          k.vy = -Math.abs(k.vy) * 0.28;
        }
        if (k.x > 462) {
          k.x = 462;
          k.vx *= -0.4;
        }
        if (t - k.t0 > (k.tag ? 3.2 : 1.5)) k.dead = 1;
      } else if (k.st === 'out') {
        k.o += (k.tag ? 300 : 170) * dt;
        let o = k.o;
        const [wx, wy] = k.w;
        const legs = [
          [wx, wy],
          [wx + (k.wi & 3 ? -21 : -21), wy],
          [wx - 21, 184],
          [402, 184],
          [402, 130],
          [420, 130],
        ];
        let p = null;
        for (let i = 1; i < legs.length; i++) {
          const a = legs[i - 1],
            b = legs[i],
            l = Math.hypot(b[0] - a[0], b[1] - a[1]);
          if (o < l) {
            p = [a[0] + ((b[0] - a[0]) * o) / l, a[1] + ((b[1] - a[1]) * o) / l];
            break;
          }
          o -= l;
        }
        if (!p) {
          const u = o / L;
          if (u > uw * 1.02) {
            k.dead = 1;
            continue;
          }
          const e = cavo.at(u);
          p = [e[0] + e[2] * -9, e[1] + e[3] * 9 + (u < 0.02 ? 1 : 0)];
        }
        k.x = p[0];
        k.y = p[1];
      }
    }
    // chi serve chi
    for (let i = 0; i < WN; i++) {
      const k = w[i];
      if (k && t >= k.te) {
        w[i] = null;
        k.st = 'out';
        k.o = 0;
        ev.push(['o', t, k.k]);
        k.w = [k.x, k.y];
        k.wi = i;
        k.page = 1;
      }
    }
    const pref = [0, 5, 2, 7, 1, 4, 3, 6];
    for (const i of pref)
      if (!w[i] && q.length && t - q[0].t0 > 0.12) {
        const k = q.shift();
        w[i] = k;
        k.st = 'work';
        k.wi = i;
        k.ts = t;
        k.te = t + ((k.seg && k.seg.dura) || 1.15 + rnd() * 0.7);
        ev.push(['w', t, k.k]);
      }
    q.forEach((k, i) => {
      const s = slot(i);
      k.x += (s[0] - k.x) * 0.34;
      k.y += (s[1] - k.y) * 0.34;
    });
    w.forEach((k, i) => {
      if (k) {
        const s = work(i);
        k.x += (s[0] - k.x) * 0.25;
        k.y += (s[1] - k.y) * 0.25;
      }
    });
    toks = toks.filter((k) => !k.dead);
    const busy = w.filter(Boolean).length;
    cpu += (0.06 + 0.94 * Math.min(1, (busy / WN) * (q.length > 16 ? 1.05 : 0.82)) - cpu) * 0.035;
    fan += (1.5 + cpu * cpu * 15) * dt;
    frames.push({
      tk: toks.map((k) => ({
        x: k.x,
        y: k.y,
        k: k.k,
        s: k.st,
        a: k.t0 !== undefined ? t - k.t0 : 0,
        tag: k.tag,
        p: k.page,
        pr: k.st === 'work' ? (t - k.ts) / (k.te - k.ts) : 0,
        wi: k.wi,
      })),
      q: q.length,
      cpu,
      fan,
      w: w.map((k) => (k ? [k.k, (t - k.ts) / (k.te - k.ts)] : 0)),
    });
  }
  const at = (t) => frames[Math.max(0, Math.min(NF - 1, Math.round(t * FPS)))];
  const quando = (tag, stato) => {
    for (let f = 0; f < NF; f++) if (frames[f].tk.some((z) => z.tag === tag && z.s === stato)) return f / FPS;
    return -1;
  };
  const segnata = (tag, t) => at(t).tk.find((z) => z.tag === tag);
  return { at, ev, uw, quando, segnata, frames };
}
export { creaSim };
