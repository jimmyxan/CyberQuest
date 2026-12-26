// Disegni SVG dell'attività: persone, foto dei social, video della telecamera, loghi. Sostituiti dalle foto vere
// quando play riceve media (piano §7). Nessun testo da tradurre: le descrizioni arrivano da texts.js.

const svg = (inner, alt, box = '0 0 100 100', cls = '') =>
  `<svg class="art ${cls}" viewBox="${box}" preserveAspectRatio="xMidYMid slice" ${alt ? `role="img" aria-label="${alt.replaceAll('"', '&quot;')}"` : 'aria-hidden="true"'}>${inner}</svg>`;

// ---------- persone (busto in 100 × 100) ----------
const CAP = 'M31 42C27 20 40 13 52 14 66 14 73 24 69 42 67 34 63 30 56 31 47 33 38 30 34 34Z';
const HAIR = {
  short: c => `<path d="${CAP}" fill="${c}"/>`,
  // ossigenati: ricrescita scura all'attaccatura, ciuffi chiari sopra
  bleached: () => `<path d="${CAP}" fill="#4a3322"/><path d="M30 34C29 17 41 9 47 13 52 7 60 9 61 13 69 13 73 23 70 35 67 27 62 26 58 27 50 29 41 25 36 28Z" fill="#f4dc7f"/><path d="M40 22l5-7M50 22l4-9M60 22l4-6" stroke="#d3b04e" stroke-width="1.6" stroke-linecap="round"/>`,
  long: c => `<path d="${CAP}" fill="${c}"/>`,
  bun: c => `<circle cx="50" cy="11" r="8" fill="${c}"/><path d="${CAP}" fill="${c}"/>`,
  tail: c => `<path d="M68 26C86 26 84 50 76 58 76 46 72 40 66 36Z" fill="${c}"/><path d="${CAP}" fill="${c}"/>`,
};
const PATCH = {
  bolt: '<circle cx="70" cy="86" r="8" fill="#1f2937"/><path d="M72 78l-7 9h4l-2 8 8-10h-4z" fill="#facc15"/>',
  star: '<circle cx="70" cy="86" r="8" fill="#1f2937"/><path d="M70 79.5l2 4.4 4.7.5-3.5 3.2 1 4.7-4.2-2.4-4.2 2.4 1-4.7-3.5-3.2 4.7-.5z" fill="#f8fafc"/>',
};
function bust({ hair, hc = '#3b2a1e', skin = '#eebf98', top, shirt = '#e5e7eb', bomber, patch, ring, glasses, beard, mole, hood, grin }) {
  return (hair === 'long' ? `<path d="M29 44C24 10 76 10 71 44L76 78H24Z" fill="${hc}"/>` : '')
    + `<path d="M10 100C10 78 28 72 41 68H59C72 72 90 78 90 100Z" fill="${top}"/><path d="M41 68L50 86 59 68Z" fill="${shirt}"/>`
    + (bomber ? '<path d="M50 86V100" stroke="#cbd5e1" stroke-width="1.6"/><path d="M41 67L35 73 49 90 50 86ZM59 67L65 73 51 90 50 86Z" fill="#33401f"/>' : '')
    + (hood ? '<path d="M22 80C24 60 36 55 50 55s26 5 28 25L59 71H41Z" fill="#000" opacity=".28"/><path d="M43 74v14M57 74v14" stroke="#f1f5f9" stroke-width="1.6"/>' : '')
    + `<rect x="43" y="54" width="14" height="17" rx="6" fill="${skin}"/><path d="M43 62Q50 68 57 62V66Q50 72 43 66Z" fill="#000" opacity=".12"/>`
    + `<circle cx="32" cy="44" r="4" fill="${skin}"/><circle cx="68" cy="44" r="4" fill="${skin}"/><ellipse cx="50" cy="41" rx="18" ry="21" fill="${skin}"/>`
    + (beard ? `<path d="M32 44C32 70 68 70 68 44 66 54 60 53 50 53 40 53 34 54 32 44Z" fill="${beard}"/>` : '')
    + `<circle cx="43" cy="42" r="2" fill="#1f2937"/><circle cx="57" cy="42" r="2" fill="#1f2937"/><path d="M39 37h7M54 37h7" stroke="#3b2a1e" stroke-width="1.8" stroke-linecap="round"/>`
    + '<path d="M50 43v5h-2" stroke="#000" stroke-opacity=".25" stroke-width="1.4" fill="none"/>'
    + (grin ? '<path d="M42 52Q50 63 58 52Z" fill="#fff" stroke="#7f3b2f" stroke-width="1.6" stroke-linejoin="round"/>' : '<path d="M44 54Q50 58 56 54" stroke="#7f3b2f" stroke-width="2" fill="none" stroke-linecap="round"/>')
    + (mole ? '<circle cx="38" cy="49.5" r="2.1" fill="#4a2413"/>' : '')
    + (glasses ? '<g fill="none" stroke="#111827" stroke-width="1.6"><circle cx="43" cy="42" r="5.5"/><circle cx="57" cy="42" r="5.5"/><path d="M48.5 42h3"/></g>' : '')
    + HAIR[hair](hc) + (ring ? '<circle cx="69" cy="51" r="3.6" fill="none" stroke="#111827" stroke-width="3"/><circle cx="69" cy="51" r="3.6" fill="none" stroke="#f1f5f9" stroke-width="1.7"/>' : '')
    + (patch ? PATCH[patch] : '');
}
const OLIVE = '#66753a';
// Il ragazzo: capelli, orecchino e neo restano, i vestiti cambiano a ogni foto. Il bomber c'è solo nel video e nella foto della serata.
const HIM = { hair: 'bleached', ring: true, mole: true };
const PEOPLE = {
  dax: { ...HIM, top: OLIVE, shirt: '#111827', bomber: true, patch: 'bolt' },
  dax_face: { ...HIM, top: '#9f2a3f', shirt: '#9f2a3f', hood: true, grin: true },
  dax_gig: { ...HIM, top: '#2f5d8a', shirt: '#facc15' },
  dax_bday: { ...HIM, top: '#f1f5f9', shirt: '#eebf98', grin: true },
  blond: { hair: 'bleached', skin: '#e0a878', top: '#7b8391', shirt: '#7b8391', ring: true },
  star: { hair: 'short', hc: '#1c1714', skin: '#d79f72', top: OLIVE, bomber: true, patch: 'star' },
  giada: { hair: 'long', hc: '#b4431f', skin: '#f6d2b3', top: '#0f766e' },
  leo: { hair: 'short', hc: '#6b4226', top: '#7c2d3a', beard: '#6b4226' },
  marti: { hair: 'bun', hc: '#17131a', skin: '#c98f63', top: '#d6a21e', glasses: true },
  aunt: { hair: 'short', hc: '#b9bec7', skin: '#f3cfb4', top: '#7e4fa3', glasses: true },
  run: { hair: 'tail', hc: '#5a3a22', top: '#ea7a22', shirt: '#eebf98' },
  prof: { hair: 'short', hc: '#8d939c', skin: '#e5b48c', top: '#334155', beard: '#a3a8b0' },
};
const at = (id, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${bust(PEOPLE[id])}</g>`;
const bg = (a, b) => `<rect width="100" height="100" fill="${a}"/><rect y="58" width="100" height="42" fill="${b}"/>`;

// ---------- sfondi e oggetti ----------
const glasses = (x, y, n) => Array.from({ length: n }, (_, i) => `<path d="M${x + i * 9} ${y}h6l-1 8h-4z" fill="#bfe3ee" opacity=".85"/>`).join('');
const BAR = '<rect width="100" height="100" fill="#3a2130"/><path d="M8 24h84M8 42h84" stroke="#8a5a38" stroke-width="3"/>' + glasses(12, 14.5, 9) + glasses(12, 32.5, 9)
  + '<circle cx="20" cy="4" r="9" fill="#fbbf24" opacity=".35"/><circle cx="52" cy="4" r="9" fill="#fbbf24" opacity=".35"/><circle cx="84" cy="4" r="9" fill="#fbbf24" opacity=".35"/>';
const SUN = (x, y, k, c = '#facc15') => `<g transform="translate(${x} ${y}) scale(${k})" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"><path d="M-14 6a14 14 0 0 1 28 0zM0 6L8-4M0-14v-6M-12-8l-5-5M12-8l5-5M-20 0h-5M20 0h5"/></g>`;
const cup = (x, y, k, c) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-14-12h28l-3 22h-22z" fill="${c}"/><path d="M13-7c11-2 10 13-2 12" fill="none" stroke="${c}" stroke-width="4"/><ellipse cy="-12" rx="14" ry="4" fill="#4a2a18"/></g>`;
const CAKE = '<g transform="translate(50 84)"><rect x="-24" y="-8" width="48" height="20" rx="3" fill="#f9a8d4"/><path d="M-24-4q6 7 12 0t12 0 12 0 12 0v-5h-48z" fill="#fff"/><path d="M-10-8v-10M0-8v-10M10-8v-10" stroke="#7dd3fc" stroke-width="3"/><g fill="#facc15"><circle cx="-10" cy="-21" r="2.6"/><circle cy="-21" r="2.6"/><circle cx="10" cy="-21" r="2.6"/></g></g>';
const table = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0v20M-9 22h18" stroke="#1f2937" stroke-width="3"/><ellipse rx="16" ry="5" fill="#c08457"/><path d="M-24-6v26M-24 6h8v14M24-6v26M24 6h-8v14" stroke="#0f766e" stroke-width="3" fill="none"/></g>`;
const BAND = '<rect width="100" height="100" fill="#1e1436"/><path d="M20 0L0 100h50zM80 0L50 100h50z" fill="#a78bfa" opacity=".25"/><path d="M74 100V40M74 40l-10-6" stroke="#94a3b8" stroke-width="3"/><circle cx="62" cy="32" r="6" fill="#cbd5e1"/><g transform="rotate(35 38 62)"><rect x="35" y="14" width="6" height="40" fill="#5b3a1e"/><circle cx="38" cy="58" r="12" fill="#d97706"/><circle cx="38" cy="76" r="16" fill="#d97706"/><circle cx="38" cy="66" r="5" fill="#3b1d0a"/></g>';

const PICS = {
  open: '<rect width="100" height="100" fill="#475569"/><rect x="14" y="16" width="72" height="60" fill="#334155"/>' + Array.from({ length: 8 }, (_, i) => `<path d="M14 ${22 + i * 7}h72" stroke="#64748b" stroke-width="2"/>`).join('') + '<path d="M10 92l8-9 5 9zM30 94l5-12 9 11zM54 93l9-8 3 9zM74 95l5-11 8 10z" fill="#bfe3ee"/>',
  group: BAR + at('leo', -10, 42, .6) + at('giada', 11, 47, .6) + at('marti', 32, 44, .6) + at('dax', 47, 40, .6),
  selfie: BAR + at('marti', -6, 28, .72) + at('star', 34, 28, .72),
  band: BAND,
  cocktail: BAR + '<rect y="74" width="100" height="26" fill="#7a4a2a"/><path d="M34 34h32L53 58v18h8v3H39v-3h8V58z" fill="#e0f2fe" opacity=".75"/><path d="M39 42h22l-9 15h-4z" fill="#fb923c"/><circle cx="66" cy="34" r="7" fill="#fdba74" stroke="#ea580c" stroke-width="2"/>',
  counter: BAR + '<rect y="60" width="100" height="6" fill="#c08457"/><rect y="66" width="100" height="34" fill="#7a4a2a"/><path d="M20 66v34M50 66v34M80 66v34" stroke="#5b3520" stroke-width="2"/>' + glasses(30, 52, 4),
  coffee: bg('#64748b', '#8a5a38') + '<path d="M44 30q-6-7 0-14M54 30q-6-7 0-14" stroke="#f1f5f9" stroke-width="3" fill="none" opacity=".7"/>' + cup(50, 58, 1.4, '#f8fafc'),
  old: BAR + at('blond', -4, 30, .7) + at('leo', 34, 30, .7),
  tables: bg('#93c5fd', '#d6c3a1') + table(28, 58, .9) + table(72, 66, 1),
  sea: '<rect width="100" height="100" fill="#fb923c"/><rect y="28" width="100" height="32" fill="#fdba74"/><circle cx="50" cy="58" r="17" fill="#fef08a"/><rect y="58" width="100" height="42" fill="#1d4e89"/><path d="M38 66h24M32 76h36M42 86h16" stroke="#fef08a" stroke-width="3" stroke-linecap="round"/>',
  plate: '<rect width="100" height="100" fill="#b45309"/><circle cx="50" cy="50" r="32" fill="#f8fafc"/><circle cx="50" cy="50" r="21" fill="#e2e8f0"/><path d="M40 52q8-7 14 1M52 60l6-3" stroke="#b91c1c" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M9 26v48M91 26v48" stroke="#cbd5e1" stroke-width="4"/>',
  night: '<rect width="100" height="100" fill="#0b1535"/><circle cx="76" cy="20" r="9" fill="#fef9c3"/><path d="M0 40h22v44H0zM26 28h20v56H26zM66 46h34v38H66z" fill="#1e293b"/><g fill="#facc15"><path d="M6 48h5v5H6zM32 38h5v5h-5zM38 54h5v5h-5zM74 56h5v5h-5zM88 66h5v5h-5z"/></g><path d="M0 84h100v16H0z" fill="#334155"/><path d="M8 92h16M42 92h16M76 92h16" stroke="#e2e8f0" stroke-width="2"/>',
  skate: '<rect width="100" height="100" fill="#7dd3fc"/><path d="M0 88Q60 88 92 28H100V100H0z" fill="#94a3b8"/><g transform="rotate(-32 56 52)"><path d="M28 44q4 7 10 7h36q6 0 10-7" stroke="#dc2626" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="42" cy="59" r="5" fill="#f8fafc"/><circle cx="70" cy="59" r="5" fill="#f8fafc"/></g>',
  bday: '<rect width="100" height="100" fill="#4c1d95"/><g fill="#facc15"><circle cx="12" cy="18" r="3"/><circle cx="86" cy="26" r="3"/><circle cx="24" cy="38" r="2"/><circle cx="78" cy="10" r="2"/></g>' + at('dax_bday', 12, 2, .78) + CAKE,
  gig: '<rect width="100" height="100" fill="#172554"/><path d="M14 0L-8 100h44zM86 0L64 100h44z" fill="#f472b6" opacity=".3"/><path d="M50 0L34 100h32z" fill="#facc15" opacity=".22"/><path d="M0 74q6-10 12 0t12 0 12 0M64 74q6-10 12 0t12 0 12 0V100H0V74" fill="#0b1020"/>' + at('dax_gig', 10, 20, .8),
  jacket: bg('#d6c3a1', '#c4ad86') + '<path d="M50 16a4 4 0 1 1 4 4q-4 1-4 5L26 36h48L50 25" fill="none" stroke="#475569" stroke-width="2.500"/><path d="M34 32L18 44 12 78l12 3 4-20v29h44V61l4 20 12-3-6-34-16-12-16 8z" fill="' + OLIVE + '"/><path d="M50 40v50" stroke="#cbd5e1" stroke-width="1.600"/><path d="M34 32l16 8 16-8 4 4-20 12-20-12zM28 86h44v5H28z" fill="#33401f"/><g transform="translate(-9 -28)">' + PATCH.bolt + '</g>',
  km: '<rect width="100" height="100" fill="#dbe7cf"/><path d="M0 18h100M0 84h100M14 0v100M52 0v100M90 0v100M0 50L100 40" stroke="#fff" stroke-width="5"/><path d="M60 100q10-22 40-24v24z" fill="#93c5fd"/><path d="M40 24C22 34 18 60 24 70 32 80 46 74 44 60 42 48 28 50 23 62M58 26H84L66 76" fill="none" stroke="#ea580c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="40" cy="24" r="4" fill="#16a34a"/><circle cx="66" cy="76" r="4" fill="#b91c1c"/>',
  ad: '<rect width="100" height="100" fill="#facc15"/><path d="M50 50L0 20V0h20zM50 50L80 0h20v20zM50 50L100 80v20H80zM50 50L20 100H0V80z" fill="#fde68a"/><rect x="24" y="46" width="52" height="38" fill="#dc2626"/><rect x="20" y="36" width="60" height="13" fill="#b91c1c"/><path d="M45 36h10v48H45z" fill="#fff"/><path d="M50 36C30 34 30 16 42 20q6 3 8 16 2-13 8-16c12-4 12 14-8 16z" fill="#fff"/>',
  morning: '<rect width="100" height="100" fill="#f9a8d4"/><circle cx="50" cy="34" r="20" fill="#fde047"/><path d="M50 2v8M22 12l6 6M78 12l-6 6M14 36h10M76 36h10" stroke="#fde047" stroke-width="4" stroke-linecap="round"/>' + cup(50, 66, 1.3, '#fff') + [[16, 80], [84, 80], [12, 60], [88, 58]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M0 4v14" stroke="#15803d" stroke-width="3"/><circle r="8" fill="#be123c"/><path d="M-4 0a4 4 0 1 1 5 4" fill="none" stroke="#fda4af" stroke-width="2"/></g>`).join(''),
  crooked: '<rect width="100" height="100" fill="#e7d8bd"/><rect y="74" width="100" height="26" fill="#a16207"/><g class="k-tilt"><g transform="rotate(-11 50 74)">' + cup(48, 58, 1.7, '#0f766e') + '</g></g>',
  sunset: '<rect width="100" height="100" fill="#f97316"/><rect width="100" height="34" fill="#7c3aed" opacity=".45"/><circle cx="56" cy="52" r="15" fill="#fef08a"/><path d="M0 70l22-24 18 18 20-28 40 36v28H0z" fill="#4c1d95"/><path d="M0 84l30-14 26 10 44-16v36H0z" fill="#2e1065"/>',
  s_music: BAND,
  s_crowd: bg('#3a2130', '#5b3a2a') + table(22, 52, .7) + table(60, 48, .7) + table(82, 66, .9) + table(38, 72, 1),
  s_sign: '<rect width="100" height="100" fill="#1f1326"/><rect x="12" y="22" width="76" height="56" rx="8" fill="#2d1b38" stroke="#f472b6" stroke-width="3"/>' + SUN(50, 52, 1.2),
};
// il gesto del 6-7: le mani salgono e scendono, una alla volta
const hand = (cls, x, n, to) => `<g class="${cls}"><path d="M${to} 80L${x} 70" stroke="#e11d74" stroke-width="9" stroke-linecap="round"/><ellipse cx="${x}" cy="66" rx="10" ry="5" fill="#eebf98"/><text x="${x}" y="56" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="900" font-size="34" fill="#4c1d95">${n}</text></g>`;
PICS.six = '<rect width="100" height="100" fill="#a5f3fc"/><path d="M32 100V84q0-12 18-12t18 12v16z" fill="#e11d74"/><circle cx="50" cy="52" r="16" fill="#eebf98"/><path d="M33 52c-3-24 37-24 34 0-4-10-12-12-17-10-6 2-12 1-17 10z" fill="#3b2a1e"/><circle cx="44" cy="53" r="2" fill="#1f2937"/><circle cx="56" cy="53" r="2" fill="#1f2937"/><path d="M43 59q7 9 14 0z" fill="#7f1d1d"/>' + hand('k-six', 17, 6, 36) + hand('k-seven', 83, 7, 64);
const FACES = {
  six: '<rect width="100" height="100" fill="#4c1d95"/><text x="50" y="69" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="900" font-size="54" fill="#fde047">67</text>',
  ad: '<rect width="100" height="100" fill="#dc2626"/><path d="M50 14l10 24 26 2-20 17 6 26-22-14-22 14 6-26-20-17 26-2z" fill="#fde047"/>',
  bar: '<rect width="100" height="100" fill="#3a2130"/>' + SUN(50, 56, 1.6),
  table: '<rect width="100" height="100" fill="#6d28d9"/><path d="M32 28H68L46 78" fill="none" stroke="#fff" stroke-width="10"/>',
  clay: '<rect width="100" height="100" fill="#d6c3a1"/><g transform="rotate(-9 50 50)">' + cup(48, 54, 1.8, '#0f766e') + '</g>',
  cat: '<rect width="100" height="100" fill="#a7f3d0"/><g class="k-tilt"><path d="M24 24l16 12h20l16-12v36c0 34-52 34-52 0z" fill="#f59e0b"/><circle cx="40" cy="54" r="4"/><circle cx="60" cy="54" r="4"/><path d="M46 64h8l-4 5zM24 62h14M62 62h14" fill="#7c2d12" stroke="#7c2d12" stroke-width="2"/></g>',
  vinyl: '<rect width="100" height="100" fill="#e11d48"/><circle cx="50" cy="50" r="38" fill="#111827"/><g fill="none" stroke="#374151" stroke-width="2"><circle cx="50" cy="50" r="30"/><circle cx="50" cy="50" r="23"/></g><g class="k-spin"><path d="M50 12a38 38 0 0 1 27 11L50 50zM50 88a38 38 0 0 1-27-11L50 50z" fill="#fff" opacity=".14"/><circle cx="50" cy="50" r="13" fill="#facc15"/><path d="M44 44h12" stroke="#b45309" stroke-width="3"/></g><circle cx="50" cy="50" r="3" fill="#111827"/>',
};
Object.assign(PICS, { meow: FACES.cat, record: FACES.vinyl, s_six: PICS.six, s_cat: FACES.cat, s_vinyl: FACES.vinyl, s_aunt: PICS.morning });
const FACE_BG = { dax: '#38507a', blond: '#8b5e83', star: '#94a3b8', giada: '#fcd9a8', leo: '#cbd5e1', marti: '#99b8a5', aunt: '#fbcfe8', run: '#bae6fd', prof: '#fdba74' };

export const photo = (id, alt) => svg(PICS[id], alt);
export const avatar = (id, alt) => svg(FACES[id] ?? `<rect width="100" height="100" fill="${FACE_BG[id]}"/>${bust(PEOPLE[`${id}_face`] ?? PEOPLE[id])}`, alt);

// ---------- telecamera ----------
// Fotogramma con il volto: è anche l'ultima immagine del video.
const CLOSE = '<rect width="160" height="90" fill="#33303c"/><path d="M0 22h160M0 44h160" stroke="#5c4636" stroke-width="3"/><path d="M8 60l10-8 4 9zM136 34l8-9 6 10z" fill="#9fc3cd"/><g transform="translate(34 -4) scale(.94)">' + bust(PEOPLE.dax) + '</g>';
export const frame = alt => svg(CLOSE, alt, '0 0 160 90', 'cam');

// La scena: entra, sale sul bancone, cade lo scaffale, via l'insegna, scappa, si gira. Movimenti in style.css (.k-*);
// senza animazione (riduci movimento) resta l'ultima immagine.
const GUY = '<ellipse cx="0" cy="1" rx="7" ry="2" opacity=".3"/><path d="M-3-14L-4 0M3-14L4 0" stroke="#1f2937" stroke-width="4"/><rect x="-6" y="-30" width="12" height="17" rx="3" fill="' + OLIVE + '"/><path d="M-5-27L-10-17M5-27L11-34" stroke="' + OLIVE + '" stroke-width="4" stroke-linecap="round"/><circle cx="0" cy="-35" r="5" fill="#eebf98"/><path d="M-5-36a5 5 0 0 1 10 0z" fill="#f4dc7f"/><circle cx="3" cy="-25" r="1.6" fill="#facc15"/>';
export const cctv = alt => svg(
  '<rect width="160" height="90" fill="#3b3745"/><path d="M0 60h160v30H0z" fill="#57505c"/><path d="M0 70h160M0 80h160M30 60L10 90M80 60v30M130 60l20 30" stroke="#4a444f" stroke-width="1"/>'
  + `<g class="k-shelf"><path d="M84 20h52M84 32h52" stroke="#8a5a38" stroke-width="3"/>${glasses(87, 11, 5)}${glasses(87, 23, 5)}</g>`
  + `<g class="k-sign"><rect x="22" y="8" width="40" height="17" rx="3" fill="#2d1b38" stroke="#f472b6" stroke-width="1.5"/>${SUN(42, 17, .35)}</g>`
  + '<path d="M66 44h78l6 6H60z" fill="#c08457"/><path d="M60 50h90v18H60z" fill="#7a4a2a"/>'
  + '<g class="k-glass" fill="#bfe3ee"><path d="M72 74l5-5 2 6zM88 80l4-7 5 6zM104 75l6-4 1 6zM120 82l4-7 4 7zM134 74l6-3-1 6z"/></g>'
  + `<g class="k-guy">${GUY}</g><g class="k-close">${CLOSE}</g>`, alt, '0 0 160 90', 'cam');

// ---------- loghi e icone ----------
// icone di Snapmatic, a tratto (24 × 24)
const ICONS = {
  feed: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M16 16l5 5"/>', add: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 8v8M8 12h8"/>',
  reels: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M10 9l5 3-5 3z" fill="currentColor"/>', like: '<path d="M12 20C5 15 3 12 3 8.500 3 4 9 2.500 12 7c3-4.500 9-3 9 1.500 0 3.500-2 6.500-9 11.500z"/>',
  comment: '<path d="M20 17a9 9 0 1 0-4 3l5 1z"/>', share: '<path d="M21 3L3 9l7 4 4 7zM21 3L10 13"/>', save: '<path d="M6 3h12v18l-6-5-6 5z"/>',
  grid: '<path d="M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18"/>', tagged: '<path d="M4 5h4l4-3 4 3h4v16H4z"/><circle cx="12" cy="11" r="2.500"/><path d="M7.500 18c1-4 8-4 9 0"/>',
  apps: '<g fill="currentColor" stroke="none"><circle cx="5" cy="5" r="2"/><circle cx="12" cy="5" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="12" cy="19" r="2"/><circle cx="19" cy="19" r="2"/></g>',
};
export const icon = id => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${ICONS[id]}</svg>`;
export const SNAP = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="6" fill="#0f766e"/><circle cx="12" cy="12" r="5" fill="none" stroke="#fde68a" stroke-width="2.2"/><circle cx="18" cy="6" r="1.6" fill="#fde68a"/></svg>';
export const PERE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#2a9fdc"/><path d="M12 7.2c2.2 0 2.7 2 3.2 3.7.5 1.5 1.9 2.4 1.9 4.4 0 2.6-2.3 4-5.1 4s-5.1-1.4-5.1-4c0-2 1.4-2.9 1.9-4.4.5-1.7 1-3.7 3.2-3.7z" fill="#fff"/><path d="M12 7.4c-.1-1.5.2-2.6 1-3.6M12.8 5.6c1.2-1.4 2.6-1.4 3.6-1-.6 1.3-2 1.9-3.6 1z" stroke="#fff" stroke-width="1" fill="#fff"/></svg>';
export const BOT = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#7c5a2c"/><path d="M4.5 13c1-5 4-7 7.500-7s6.500 2 7.500 7c-4 1.500-11 1.500-15 0z" fill="#e7cf9f"/><path d="M7.500 9.500h9M11.900 6v7.800" stroke="#9c7a45" stroke-width="1"/><circle cx="14" cy="17" r="2.600" fill="none" stroke="#fff" stroke-width="1.300"/><path d="M16 19l2 2" stroke="#fff" stroke-width="1.500"/></svg>';
export const LENS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.500" fill="none" stroke="#8bf5a6" stroke-width="2.600"/><path d="M15 15l6 6" stroke="#8bf5a6" stroke-width="3" stroke-linecap="round"/><circle cx="10" cy="8.600" r="1.900" fill="#facc15"/><path d="M6.600 13.500c.8-3.200 6-3.200 6.800 0" fill="#facc15"/></svg>';
