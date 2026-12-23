// Disegni a pixel, tutti originali: ritratti, scritte e città. Solo rettangoli SVG, nessuna immagine.
const NS = 'http://www.w3.org/2000/svg';

export function svg(w, h, rects, attrs = {}) {
  const s = document.createElementNS(NS, 'svg');
  const all = { viewBox: `0 0 ${w} ${h}`, 'shape-rendering': 'crispEdges', 'aria-hidden': 'true', ...attrs };
  for (const [k, v] of Object.entries(all)) s.setAttribute(k, v);
  for (const [x, y, rw, rh, fill] of rects) {
    const r = document.createElementNS(NS, 'rect');
    for (const [k, v] of Object.entries({ x, y, width: rw, height: rh, fill })) r.setAttribute(k, v);
    s.append(r);
  }
  return s;
}

// ---------- ritratti, 16 × 16: [x, y, larghezza, altezza, colore] ----------
const head = (skin, shade, clothes, bg) => [
  [0, 0, 16, 16, bg], [2, 13, 12, 3, clothes], [6, 11, 4, 3, shade], [3, 7, 1, 2, shade], [12, 7, 1, 2, shade],
  [4, 3, 8, 9, skin], [6, 7, 1, 1, '#120b26'], [9, 7, 1, 1, '#120b26'], [7, 8, 2, 1, shade], [6, 10, 4, 1, '#7a3b3b'],
];
const FACES = {
  pino: [...head('#f0c39a', '#c98f68', '#3f7d4e', '#1d2b53'),
    [3, 2, 10, 2, '#4f6f52'], [4, 1, 8, 1, '#5f8763'], [2, 4, 12, 1, '#35503a'], [3, 5, 1, 3, '#d5d8e3'], [12, 5, 1, 3, '#d5d8e3'],
    [5, 6, 6, 1, '#e2e5ee'], [5, 9, 6, 1, '#e2e5ee']],
  dalia: [...head('#d99a6c', '#a86a45', '#7c2d5c', '#1b2147'),
    [3, 1, 10, 3, '#ff5fc4'], [3, 4, 1, 9, '#ff5fc4'], [12, 4, 1, 9, '#ff5fc4'], [4, 4, 3, 1, '#ff5fc4'], [4, 13, 8, 3, '#e8ecf4']],
  ivo: [...head('#f3cfae', '#cf9d79', '#475569', '#23204d'),
    [4, 1, 8, 2, '#6b4226'], [3, 2, 1, 4, '#6b4226'], [4, 3, 5, 1, '#6b4226'], [7, 13, 2, 3, '#e11d48'], [6, 6, 1, 1, '#6b4226'], [9, 5, 1, 1, '#6b4226']],
  nora: [...head('#b97a50', '#8a5535', '#0f766e', '#2a1a4d'),
    [6, 0, 4, 1, '#191022'], [3, 1, 10, 3, '#191022'], [3, 4, 1, 4, '#191022'], [12, 4, 1, 4, '#191022'],
    [5, 6, 3, 1, '#facc15'], [8, 6, 3, 1, '#facc15'], [5, 8, 2, 1, '#facc15'], [9, 8, 2, 1, '#facc15']],
  samir: [...head('#c68a5e', '#965f3c', '#1e3a8a', '#13294b'),
    [4, 1, 8, 2, '#1c1424'], [3, 2, 1, 4, '#1c1424'], [12, 2, 1, 4, '#1c1424'], [4, 9, 1, 3, '#1c1424'], [11, 9, 1, 3, '#1c1424'], [5, 11, 6, 1, '#1c1424'],
    [2, 6, 1, 3, '#22d3ee'], [13, 6, 1, 3, '#22d3ee'], [2, 9, 3, 1, '#22d3ee']],
  kern: [...head('#ecd3c4', '#bfa092', '#111827', '#3b0f2f'),
    [3, 1, 10, 2, '#f1f5f9'], [3, 3, 2, 6, '#f1f5f9'], [5, 3, 4, 1, '#f1f5f9'], [12, 3, 1, 2, '#f1f5f9'], [9, 6, 2, 2, '#ef4444'], [9, 7, 1, 1, '#fff1f2'], [7, 13, 2, 3, '#ef4444'], [6, 10, 4, 1, '#9f1239']],
  vera: [...head('#e7bfa6', '#b98a72', '#1a1030', '#4a044e'),
    [3, 1, 10, 3, '#0d0817'], [3, 4, 1, 8, '#0d0817'], [12, 4, 1, 8, '#0d0817'], [10, 1, 2, 3, '#ff2bd6'], [12, 4, 1, 5, '#ff2bd6'],
    [4, 6, 8, 2, '#22d3ee'], [5, 6, 2, 1, '#cffafe'], [6, 10, 4, 1, '#be185d'], [4, 13, 1, 3, '#ff2bd6'], [11, 13, 1, 3, '#ff2bd6']],
  you: [...head('#e8b88f', '#b98560', '#164e63', '#0f2942'),
    [3, 1, 10, 2, '#0e7490'], [2, 2, 2, 11, '#0e7490'], [12, 2, 2, 11, '#0e7490'], [4, 3, 8, 1, '#3b2415'], [4, 4, 3, 1, '#3b2415'], [7, 14, 2, 1, '#67e8f9']],
};
export const portrait = id => svg(16, 16, FACES[id], { class: 'face' });

// ---------- icone della carta d'identità, 8 × 8: due cifre esadecimali per riga ----------
export const ICONS = {
  work: '3c24ff99ff8181ff', waits: 'ff999981818181ff', contact: '3c3c3c187effffff', habit: '3c4291919d81423c', agenda: '24ffff81a581a5ff',
  news: 'ff81bd81bd81b1ff', worry: '18183c24667ee7ff', dislikes: '3c42a58199a5423c', never: '3c42a1918985423c',
};
export function icon(id) {
  const rects = [];
  ICONS[id].match(/../g).forEach((row, y) => {
    for (let x = 0; x < 8; x++) if (parseInt(row, 16) & (128 >> x)) rects.push([x, y, 1, 1, 'currentColor']);
  });
  return svg(8, 8, rects, { class: 'icon' });
}

// ---------- scritte, lettere 5 × 5: ogni cifra in base 32 è una riga ----------
const FONT = {
  A: 'ehvhh', B: 'uhuhu', C: 'fgggf', D: 'uhhhu', E: 'vgugv', F: 'vgugg', G: 'fgjhf', H: 'hhvhh', I: 'e444e', J: '722ic', K: 'hisih',
  L: 'ggggv', M: 'hrlhh', N: 'hpljh', O: 'ehhhe', P: 'uhugg', Q: 'ehlid', R: 'uhuih', S: 'fge1u', T: 'v4444', U: 'hhhhe', V: 'hhha4',
  W: 'hhlrh', X: 'ha4ah', Y: 'ha444', Z: 'v248v', 0: 'ehhhe', 1: '4c44e', 2: 'u1egv', 3: 'u1e1u', 4: 'hhv11', 5: 'vgu1u', 6: 'fguhe',
  7: 'v1244', 8: 'ehehe', 9: 'ehf1u', '/': '1248g', "'": '44000', ' ': '00000',
};
function glyphs(text, x0, y0, color) {
  const out = [];
  [...text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()].forEach((c, i) => {
    [...(FONT[c] ?? FONT[' '])].forEach((row, y) => {
      for (let b = 0; b < 5; b++) if (parseInt(row, 32) & (16 >> b)) out.push([x0 + i * 6 + b, y0 + y, 1, 1, color]);
    });
  });
  return out;
}
// Due toni: metà alta chiara, metà bassa più scura. Niente ombra: riempirebbe i vuoti delle lettere.
export function word(text, color = '#fbe3f8', low = '#ff8ae6') {
  const w = text.length * 6;
  const rects = glyphs(text, 0, 0, color).map(([x, y, rw, rh]) => [x, y, rw, rh, y < 3 ? color : low]);
  return svg(w, 5, rects, { class: 'word', style: `aspect-ratio:${w}/5` });
}

// ---------- la città di notte, con l'insegna della clinica ----------
export function city() {
  let seed = 7;
  const rnd = n => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) >>> 16) % n;
  const r = [[0, 0, 320, 180, '#0d0820'], [0, 60, 320, 120, '#150b30'], [0, 100, 320, 80, '#22103f'], [0, 130, 320, 50, '#34144f']];
  for (let i = 0; i < 40; i++) r.push([rnd(320), rnd(60), 1, 1, '#6d5fa8']);
  const row = (top, spread, body, lights) => {
    for (let x = 0; x < 320;) {
      const w = 16 + rnd(20), y = top + rnd(spread);
      r.push([x, y, w, 180 - y, body], [x + 3, y - 4, 1, 4, body]);
      for (let wy = y + 4; wy < 170; wy += 6) for (let wx = x + 3; wx < x + w - 3; wx += 5) if (rnd(10) < 3) r.push([wx, wy, 2, 2, lights[rnd(lights.length)]]);
      x += w + rnd(4);
    }
  };
  row(48, 40, '#1a1038', ['#3b2a66', '#4c2a7a']);
  row(90, 40, '#110a26', ['#a21caf', '#0e7490', '#6d28d9', '#b45309']);
  r.push([238, 74, 52, 106, '#0b0719'], [236, 72, 56, 3, '#ff2bd6'], [244, 80, 40, 11, '#1a0b2e'], ...glyphs('CLINIC', 246, 83, '#22d3ee'));
  r.push([258, 150, 12, 30, '#22d3ee'], [260, 152, 8, 28, '#0e3a52'], [0, 176, 320, 4, '#07040f']);
  return svg(320, 180, r, { class: 'city', preserveAspectRatio: 'xMidYMax slice' });
}
