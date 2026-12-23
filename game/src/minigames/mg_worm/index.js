// Finestra dell'attività. Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// Attività mg_worm (Worm: simulazione della propagazione in rete). Specifica: docs/malwaregroove_worm.md
// A tutto schermo, quattro fasi (barra in alto):
//   1. Il tuo ufficio (simulazione, si cammina): raccogli una chiavetta USB, la inserisci e il worm si copia da solo
//      in tutto l'ufficio, senza che nessuno se ne accorga; poi invii il report mensile per mail.
//   2. Il contagio (animazione): la mail infetta gli uffici del quartiere e il worm punta al server dati; poi
//      "Tanto tempo dopo…" e lo stesso quartiere in rovina.
//   3. Il server dati, oggi (si cammina): il tecnico manda alla postazione libera, dove si giocano i tre livelli
//      della specifica (tutorial, livelli, simulazione a turni).
//   4. Il recupero (si cammina): l'ufficio della fase 1, distrutto. Si isola, si formatta e si aggiorna il proprio
//      computer, con una domanda per ogni passo; poi i riquadri riassuntivi e la conclusione.
// Regole in logic.js, dati e mappe in data.js, testi in texts.js.
import texts from './texts.js';
import { TUNE, OFFICE, COLLEAGUES, seatOf, DISTRICT, DATACENTER, RECOVERY } from './data.js';
import {
  LEVELS, MAX_STARS, linkId, newRun, status, linksOf, checkPatch, checkCut, playTurn, starsFor,
  isUnlocked, progress, keepBest, isRight, shuffledOrder,
  infectionWaves, newRecovery, cutCable, completeStep, cablesOf, makeGrid, isFree, touches, findPath, nearTarget, faceTo,
} from './logic.js';

const ID = new URL('.', import.meta.url).pathname.split('/').at(-2);   // nome della cartella

// ---------- non modificare ----------
export async function play({ lang, done, nick }) {
  const root = document.createElement('section');
  root.id = `mg-${ID}`;
  root.tabIndex = -1;
  root.hidden = true;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  // I tasti premuti qui dentro non devono arrivare al motore. Esc = esci.
  root.addEventListener('keydown', e => { e.stopPropagation(); if (e.code === 'Escape') finish(false); });
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('./style.css', import.meta.url).href;
  const end = new AbortController();
  let finish = () => {};
  try {
    await new Promise((ok, ko) => {
      css.onload = ok;
      css.onerror = () => ko(new Error('style.css non caricato'));
      document.head.append(css);
      document.body.append(root);
    });
    root.hidden = false;
    root.focus();
    return await new Promise((resolve, reject) => {
      finish = resolve;
      try { start({ root, t: texts[lang], done, nick, finish, signal: end.signal }); } catch (e) { reject(e); }
    });
  } finally {
    end.abort();
    root.remove();
    css.remove();
  }
}

// ---------- aiuti (copiati da mg_botnet: la guida vieta di condividerli) ----------
// el('button', { class: 'x', onclick, html: '<svg…>' }, figlio, …). Attributi e figli false o null: omessi.
const kids = list => list.flat().filter(k => k != null && k !== false);
function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k === 'html') e.innerHTML = v;                 // solo disegni SVG di questo file
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids(children));
  return e;
}
const set = (node, ...children) => node.replaceChildren(...kids(children));
const fill = (text, values = {}) => text.replace(/\{(\w+)\}/g, (m, k) => (k in values ? values[k] : m));
const btn = (text, onclick, cls, attrs = {}) => el('button', { type: 'button', class: cls, onclick, ...attrs }, text);
const rich = s => s.split('*').map((x, i) => (i % 2 ? el('em', {}, x) : x));   // *parola* = evidenziata
const ART = (inner, box = '0 0 24 24') => `<svg viewBox="${box}" aria-hidden="true">${inner}</svg>`;
const pic = (inner, cls = 'ic') => el('span', { class: cls, html: inner });
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';
// Elemento SVG con il contenuto scritto come testo (disegni dei mondi).
function sv(tag, attrs = {}, html = '') {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
  if (html) e.innerHTML = html;
  return e;
}
// Elemento SVG costruito pezzo per pezzo (schema della rete dei livelli).
function svg(tag, attrs = {}, ...children) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...children);
  return e;
}

// ======================================================================================================
// Disegni dello schema della rete (livelli). Nessun testo da tradurre.
// ======================================================================================================
const LETTERS = 'ABCD';

// Icone degli stati (il colore non è l'unico segnale, CLAUDE.md §6.8).
const ICONS = {
  patched: ['M10 2 L17 5 V10 C17 14 14 17 10 18 C6 17 3 14 3 10 V5 Z'],                       // scudo
  vulnerable: ['M3 10 H14 V18 H3 Z', 'M5.5 10 V5.5 A3.5 3.5 0 0 1 12.5 5.5 V6.5'],                  // lucchetto aperto: un lato dell'arco staccato
  infected: ['M2 14 Q5 7 8 12 T14 11', 'M14 11 A2.6 2.6 0 1 0 14.01 11'],                        // verme
  nopatch: ['M3 4 H17 V13 H3 Z', 'M8 13 V16 H12 V13', 'M6 17 H14', 'M5 6 L15 11'],              // vecchio monitor barrato
  cut: ['M3 5 L15 15', 'M3 15 L15 5', 'M15 5 A2.5 2.5 0 1 0 15.01 5', 'M15 15 A2.5 2.5 0 1 0 15.01 15'], // forbice
};
const icon = kind => svg('svg', { class: `icon icon-${kind}`, viewBox: '0 0 20 20', 'aria-hidden': 'true' },
  ...ICONS[kind].map(d => svg('path', { d })));

// Disegno: ogni cella della griglia di un livello misura CELL_W × CELL_H unità dello schema.
const CELL_W = 100, CELL_H = 90;

// Volto del tecnico accanto alle sue battute.
const MOUTH = { worried: 'M14 27 Q18 24 22 27', relieved: 'M14 25 Q18 30 22 25' };

// Numeri pseudo-casuali ripetibili: il cortile di un livello è sempre uguale.
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

// Cortile degli uffici come nella mappa di Malware Groove: lastre crepate, muschio, chiazze tossiche,
// ciuffi d'erba, funghi turchesi, rampicanti sui bordi. Solo decorazione, sotto cavi e terminali.
let uid = 0;
function courtyard(W, H, seed) {
  const r = rng(seed);
  const n = k => Math.round((W * H) / k);
  const id = `mg-worm-slabs-${++uid}`;
  const S = 30;
  const out = [
    svg('defs', {}, svg('pattern', { id, width: S, height: S, patternUnits: 'userSpaceOnUse' },
      svg('rect', { class: 'slab', width: S, height: S }),
      svg('path', { class: 'joint', d: `M0 .5 H${S} M.5 0 V${S}` }))),
    svg('rect', { width: W, height: H, fill: `url(#${id})` }),
  ];
  for (let k = 0; k < n(5000); k++) {                                    // crepe
    let x = r() * W, y = r() * H, d = `M${x | 0} ${y | 0}`;
    for (let j = 0; j < 3; j++) { x += (r() - 0.5) * 44; y += (r() - 0.5) * 30; d += ` L${x | 0} ${y | 0}`; }
    out.push(svg('path', { class: 'crack', d }));
  }
  for (let k = 0; k < n(2600); k++) {                                    // muschio, a volte tossico
    out.push(svg('ellipse', {
      class: r() < 0.18 ? 'moss toxic' : 'moss', cx: (r() * W) | 0, cy: (r() * H) | 0,
      rx: (8 + r() * 24) | 0, ry: (5 + r() * 12) | 0,
    }));
  }
  for (let k = 0; k < n(2600); k++) {                                    // ciuffi d'erba
    const x = (r() * W) | 0, y = (r() * H) | 0;
    out.push(svg('path', { class: 'tuft', d: `M${x} ${y} l-4 -8 M${x} ${y} l0 -10 M${x} ${y} l4 -7` }));
  }
  for (let k = 0; k < n(7000); k++) {                                    // funghi
    const x = (r() * W) | 0, y = (r() * H) | 0;
    out.push(svg('g', { class: 'shroom' }, svg('rect', { x: x - 1, y, width: 2, height: 5 }),
      svg('ellipse', { cx: x, cy: y, rx: 4, ry: 3 })));
  }
  // rampicanti che entrano dagli angoli
  const vine = (d, leaves) => svg('g', { class: 'vine' }, svg('path', { d }),
    ...leaves.map(([x, y, a]) => svg('ellipse', { cx: x, cy: y, rx: 6, ry: 3, transform: `rotate(${a} ${x} ${y})` })));
  out.push(
    vine('M0 18 C30 10 40 34 70 24 S110 6 130 16', [[22, 14, -20], [48, 28, 30], [78, 22, -30], [108, 10, 20]]),
    vine(`M${W} ${H - 16} C${W - 30} ${H - 6} ${W - 45} ${H - 32} ${W - 80} ${H - 22}`, [[W - 22, H - 12, 20], [W - 58, H - 26, -25]]),
    vine(`M${W - 14} 0 C${W - 6} 30 ${W - 30} 40 ${W - 20} 70`, [[W - 10, 20, 60], [W - 24, 52, -50]]));
  return out;
}

// ======================================================================================================
// Disegni dei mondi esplorabili (ufficio e server dati) e del quartiere. Nessun testo da tradurre.
// ======================================================================================================
const T = 48;   // lato di una casella nei disegni dei mondi (unità SVG, non pixel)
const WORM = '<path d="M3 15 Q6 7 9.5 12.5 T16 11" fill="none" stroke="#dc2626" stroke-width="2.8" stroke-linecap="round"/><circle cx="17" cy="10.6" r="2.8" fill="#dc2626"/><circle cx="17.7" cy="9.9" r=".9" fill="#fff"/>';
const ICON = {
  good: ART('<circle cx="12" cy="12" r="10.5" fill="#15803d"/><path d="m6.5 12.5 3.8 3.8L17.5 8.5" fill="none" stroke="#fff" stroke-width="2.8"/>'),
  warn: ART('<path d="M12 2 23 21.5H1z" fill="#facc15" stroke="#713f12"/><path d="M12 9v6M12 17v2" stroke="#1f1300" stroke-width="2.6"/>'),
  worm: ART(`<circle cx="12" cy="12" r="11" fill="#fff" stroke="#991b1b" stroke-width="1.5"/>${WORM}`),
  file: ART('<path d="M5 2h10l4 4v16H5z" fill="#dcfce7" stroke="#14532d" stroke-width="1.6"/><path d="M15 2v4h4" fill="none" stroke="#14532d" stroke-width="1.6"/><path d="M8 11h8M8 14h8M8 17h5" stroke="#15803d" stroke-width="1.6"/>'),
};
const USB = '<rect x="14" y="14" width="20" height="28" rx="3" fill="#2563eb" stroke="#0f172a" stroke-width="2.5"/><rect x="18" y="4" width="12" height="11" fill="#cbd5e1" stroke="#0f172a" stroke-width="2"/><rect x="20.5" y="7" width="3" height="3" fill="#0f172a"/><rect x="25" y="7" width="3" height="3" fill="#0f172a"/><rect x="17" y="22" width="14" height="11" rx="1" fill="#fef3c7"/><path d="M19 26h10M19 29.5h7" stroke="#92400e" stroke-width="1.4"/>';
const MAIL = '<rect x="4" y="10" width="40" height="28" rx="3" fill="#fff" stroke="#0f172a" stroke-width="2.5"/><path d="M4 12l20 15 20-15" fill="none" stroke="#0f172a" stroke-width="2.5"/>';
// Personaggio visto dall'alto (48 × 64, piedi in fondo). Quattro facce: style.css mostra quella della direzione.
const PERSON = (shirt, hair, hat = '', mouth = 'M21 27q3 2 6 0') => `<ellipse cx="24" cy="59" rx="13" ry="4" fill="rgba(0,0,0,.3)"/><g class="bob">
  <rect x="16" y="45" width="7" height="12" rx="3" fill="#24324d"/><rect x="25" y="45" width="7" height="12" rx="3" fill="#24324d"/>
  <rect x="12" y="29" width="24" height="20" rx="8" fill="${shirt}" stroke="#14202f" stroke-width="2"/>
  <rect x="7" y="31" width="6" height="14" rx="3" fill="#f0bf95" stroke="#14202f" stroke-width="1.5"/><rect x="35" y="31" width="6" height="14" rx="3" fill="#f0bf95" stroke="#14202f" stroke-width="1.5"/>
  <circle cx="24" cy="19" r="14" fill="#f0bf95" stroke="#14202f" stroke-width="2"/>
  <g class="f f-down"><path d="M10 18c0-10 6-15 14-15s14 5 14 15c-4-5-9-6-14-6s-10 1-14 6z" fill="${hair}"/><circle cx="19" cy="21" r="2.2" fill="#14202f"/><circle cx="29" cy="21" r="2.2" fill="#14202f"/><path d="${mouth}" stroke="#14202f" stroke-width="1.6" fill="none"/></g>
  <g class="f f-up"><path d="M10 20c0-11 6-17 14-17s14 6 14 17c0 3-1 5-2 6-3-2-7-3-12-3s-9 1-12 3c-1-1-2-3-2-6z" fill="${hair}"/></g>
  <g class="f f-left"><path d="M12 17c0-9 6-14 13-14s13 6 13 16c-3-3-5-4-8-4-6 0-11 1-18 2z" fill="${hair}"/><circle cx="16" cy="21" r="2.2" fill="#14202f"/></g>
  <g class="f f-right"><path d="M36 17c0-9-6-14-13-14S10 9 10 19c3-3 5-4 8-4 6 0 11 1 18 2z" fill="${hair}"/><circle cx="32" cy="21" r="2.2" fill="#14202f"/></g>${hat}</g>`;
const HERO = PERSON('#0ea5a4', '#3b2314');
// colleghi dell'ufficio (camicia, capelli), nell'ordine di COLLEAGUES
const LOOKS = [['#f59e0b', '#1f2937'], ['#ec4899', '#7c2d12'], ['#6366f1', '#111827'], ['#10b981', '#a16207'], ['#ef4444', '#3f3f46'], ['#64748b', '#57534e']];
// Tecnico sopravvissuto (come il responsabile di mg_botnet): cappuccio, cuffie, giacca con le toppe.
const SURVIVOR_GEAR = '<path d="M8.5 27C6 12 13 3 24 3s18 9 15.5 24" fill="none" stroke="#56643a" stroke-width="6" stroke-linecap="round"/>'
  + '<path d="M11 17C11 7 17 3.5 24 3.5S37 7 37 17" fill="none" stroke="#1f2937" stroke-width="3"/><rect x="5" y="15" width="7" height="11" rx="3" fill="#334155" stroke="#0f172a" stroke-width="1.5"/><rect x="36" y="15" width="7" height="11" rx="3" fill="#334155" stroke="#0f172a" stroke-width="1.5"/>'
  + '<rect x="14" y="36" width="7" height="6" rx="1" fill="#8a5a2b" stroke="#3b2414" stroke-dasharray="2 1.5"/><rect x="27" y="33" width="6" height="5" rx="1" fill="#6b7c3a" stroke="#2c3518" stroke-dasharray="2 1.5"/><path d="M12 31l24 14" stroke="#3b2414" stroke-width="2.5"/>';
const TECH = PERSON('#5c6b3c', '#3b2a1e', `${SURVIVOR_GEAR}<g class="f f-down"><path d="M16 15.5l5 2M32 15.5l-5 2" stroke="#14202f" stroke-width="1.8"/></g>`, 'M20.5 28.5q3.5-3 7 0');

const CHAIR = '<rect x="10" y="4" width="28" height="12" rx="5" fill="#374151" stroke="#111827" stroke-width="2"/><rect x="12" y="14" width="24" height="18" rx="6" fill="#4b5563" stroke="#111827" stroke-width="2"/><path d="M24 32v6M14 44l10-6 10 6" stroke="#111827" stroke-width="3" fill="none"/>';
// Arredi (w, h in unità SVG). .scr = schermo dei computer, .led = spia che pulsa piano (style.css).
const FURN = {
  desk: (w, mine) => `<rect x="2" y="16" width="${w - 4}" height="28" rx="3" fill="#9a7b5a" stroke="#3f2d1c" stroke-width="2"/><rect x="2" y="16" width="${w - 4}" height="6" rx="3" fill="#b08f6b"/>
    <rect x="${w / 2 - 24}" y="-4" width="48" height="30" rx="3" fill="#1f2937" stroke="#0b1220" stroke-width="2"/><rect class="scr" x="${w / 2 - 20}" y="0" width="40" height="21" fill="#3b82f6"/><path d="M${w / 2 - 16} 5h22M${w / 2 - 16} 10h30M${w / 2 - 16} 15h18" stroke="#bfdbfe" stroke-width="2"/><rect x="${w / 2 - 4}" y="26" width="8" height="5" fill="#374151"/>
    <rect x="${w / 2 - 18}" y="32" width="36" height="8" rx="2" fill="#e5e7eb" stroke="#4b5563"/><rect class="port" x="${w / 2 + 26}" y="22" width="8" height="10" rx="1" fill="#1f2937"/>
    ${mine ? `<circle cx="14" cy="31" r="6" fill="#fff" stroke="#94a3b8" stroke-width="1.5"/><circle cx="14" cy="31" r="3.5" fill="#7c4a24"/>` : `<rect x="8" y="24" width="16" height="13" rx="1" fill="#f8fafc" stroke="#94a3b8" transform="rotate(-8 16 30)"/>`}`,
  colleague: k => `${CHAIR}<svg y="-22" width="48" height="64" viewBox="0 0 48 64" class="f-up">${PERSON(...LOOKS[k])}</svg>`,
  chair: () => CHAIR,
  netbox: (w, h) => `<rect x="4" y="2" width="${w - 8}" height="${h - 6}" rx="4" fill="#334155" stroke="#0f172a" stroke-width="2.5"/><rect x="4" y="2" width="${w - 8}" height="7" rx="3" fill="#475569"/>
    ${Array.from({ length: 5 }, (_, i) => `<rect x="12" y="${16 + i * 14}" width="${w - 24}" height="9" rx="1" fill="#0f172a"/>${Array.from({ length: 6 }, (_, k) => `<rect x="${16 + k * 11}" y="${18 + i * 14}" width="6" height="5" fill="#64748b"/>`).join('')}<circle class="led" cx="${w - 18}" cy="${20.5 + i * 14}" r="2.4" fill="#4ade80"/>`).join('')}
    <path d="M14 ${h - 4}q6 8 16 6M${w - 20} ${h - 4}q-4 8-12 6" stroke="#8473e6" stroke-width="4" fill="none"/>`,
  usb: () => `<ellipse cx="24" cy="43" rx="15" ry="4" fill="rgba(0,0,0,.25)"/><path d="M19 28v14M29 28v14" stroke="#4a2f17" stroke-width="3"/><ellipse cx="24" cy="26" rx="21" ry="12" fill="#b08055" stroke="#4a2f17" stroke-width="2"/><ellipse cx="24" cy="24" rx="17" ry="8" fill="#c08f62"/><g class="usbstick"><svg x="12" y="8" width="24" height="24" viewBox="0 0 48 48">${USB}</svg></g>`,
  plant: () => '<ellipse cx="24" cy="44" rx="13" ry="3" fill="rgba(0,0,0,.25)"/><path d="M14 30h20l-3 15H17z" fill="#c2662d" stroke="#4a2f17" stroke-width="2"/><rect x="12" y="28" width="24" height="5" rx="2" fill="#d9773a" stroke="#4a2f17" stroke-width="1.5"/><circle cx="24" cy="16" r="11" fill="#16a34a" stroke="#14532d" stroke-width="2"/><circle cx="14" cy="23" r="7" fill="#22c55e" stroke="#14532d" stroke-width="2"/><circle cx="34" cy="23" r="7" fill="#22c55e" stroke="#14532d" stroke-width="2"/><circle cx="20" cy="12" r="3.5" fill="#4ade80"/>',
  coffee: () => '<rect x="8" y="4" width="32" height="40" rx="3" fill="#1f2937" stroke="#000" stroke-width="2"/><rect x="12" y="8" width="24" height="10" rx="2" fill="#0ea5e9"/><path d="M15 13h12" stroke="#e0f2fe" stroke-width="2"/><rect x="15" y="22" width="18" height="14" fill="#111827"/><rect x="20" y="29" width="8" height="7" rx="1" fill="#fff"/><circle cx="35" cy="26" r="2" fill="#22c55e"/>',
  printer: () => '<path d="M14 5h20v13H14z" fill="#fff" stroke="#0f172a" stroke-width="2"/><rect x="6" y="18" width="36" height="16" rx="2" fill="#cbd5e1" stroke="#0f172a" stroke-width="2"/><path d="M14 30h20v13H14z" fill="#fff" stroke="#0f172a" stroke-width="2"/><path d="M18 35h12M18 39h8" stroke="#64748b" stroke-width="1.6"/><circle cx="36" cy="23" r="2" fill="#22c55e"/>',
  cooler: () => '<rect x="14" y="20" width="20" height="26" rx="2" fill="#e5e7eb" stroke="#334155" stroke-width="2"/><path d="M16 2h16l-2 18H18z" fill="#93c5fd" stroke="#1e3a8a" stroke-width="2"/><rect x="20" y="28" width="8" height="4" fill="#3b82f6"/>',
  // server dati: armadio rack arrugginito con il muschio; le spie (.rled) sono rosse e pulsano piano
  rack: (w, h) => `<rect x="4" y="2" width="${w - 8}" height="${h - 4}" rx="3" fill="#3a2c22" stroke="#120c08" stroke-width="2"/><rect x="4" y="2" width="${w - 8}" height="6" fill="#7c4a26"/><path d="M6 ${h * 0.3}q4 10 0 22M${w - 7} ${h * 0.55}q-3 8 0 16" stroke="#8a4f22" stroke-width="3" opacity=".8"/>${Array.from({ length: Math.floor(h / 16) - 1 }, (_, i) => `<rect x="9" y="${12 + i * 16}" width="${w - 18}" height="10" rx="1" fill="#241b15"/><circle class="rled" cx="15" cy="${17 + i * 16}" r="2.6"/><path d="M21 ${17 + i * 16}h${w - 34}" stroke="#4a3a2e" stroke-width="2"/>`).join('')}<ellipse cx="${w / 2}" cy="${h - 3}" rx="${w / 2}" ry="6" fill="#4d7c2f" opacity=".85"/><circle cx="8" cy="${h - 8}" r="5" fill="#5f9a3a"/>`,
  // rack rovesciato a terra, con lo sportello staccato
  rackdown: (w, h) => `<rect x="2" y="8" width="${w - 4}" height="${h - 12}" rx="3" fill="#3a2c22" stroke="#120c08" stroke-width="2"/>${Array.from({ length: Math.floor(w / 16) - 1 }, (_, i) => `<rect x="${10 + i * 16}" y="13" width="10" height="${h - 22}" rx="1" fill="#241b15"/>`).join('')}<path d="M${w * 0.35} 6l10 -6h22l-6 8" fill="#5a4636" stroke="#120c08" stroke-width="2"/><ellipse cx="${w * 0.7}" cy="${h - 6}" rx="16" ry="5" fill="#4d7c2f" opacity=".85"/><path d="M8 ${h - 4}q10-8 22-2" stroke="#3f7d2c" stroke-width="3" fill="none"/>`,
  crates: w => `<rect x="3" y="14" width="${w - 6}" height="30" rx="2" fill="#a4723f" stroke="#4a2f17" stroke-width="2"/><path d="M3 29h${w - 6}M${w / 2} 14v30M6 17l${w - 12} 24" stroke="#6e4823" stroke-width="2"/><rect x="9" y="0" width="${w - 20}" height="16" rx="2" fill="#b98550" stroke="#4a2f17" stroke-width="2"/><path d="M9 8h${w - 20}" stroke="#6e4823" stroke-width="2"/>`,
  // postazione libera: l'unico schermo ancora acceso, con lo schema di una rete
  console: w => `<rect x="2" y="12" width="${w - 4}" height="32" rx="5" fill="#334155" stroke="#0f172a" stroke-width="2"/><rect x="2" y="12" width="${w - 4}" height="6" rx="3" fill="#475569"/>
    <rect x="${w / 2 - 38}" y="-8" width="76" height="40" rx="3" fill="#0b1220" stroke="#000" stroke-width="2"/><rect class="glowscr" x="${w / 2 - 34}" y="-4" width="68" height="32" fill="#0f2a1c"/>
    <path d="M${w / 2 - 22} 4L${w / 2} 14L${w / 2 + 22} 4M${w / 2} 14v8" stroke="#8473e6" stroke-width="2.5" fill="none"/>
    ${[[-22, 4, '#dc2626'], [0, 14, '#facc15'], [22, 4, '#38bdf8'], [0, 22, '#64748b']].map(([x, y, c]) => `<rect x="${w / 2 + x - 5}" y="${y - 4}" width="10" height="8" rx="1" fill="${c}" stroke="#000"/>`).join('')}
    <rect x="${w / 2 - 30}" y="34" width="60" height="7" rx="2" fill="#cbd5e1"/><path d="M12 40q-8 4-6 10M${w - 12} 40q8 6 4 10" stroke="#3f7d2c" stroke-width="3" fill="none"/>`,
  // ufficio in rovina (fase 4): scrivania col muschio e il monitor crepato; il colore dello schermo dipende dallo stato (style.css)
  ruindesk: (w, mine) => `<rect x="2" y="16" width="${w - 4}" height="28" rx="3" fill="#6b5a44" stroke="#2c2015" stroke-width="2"/><rect x="2" y="16" width="${w - 4}" height="6" rx="3" fill="#7d6b50"/><path d="M${w * 0.7} 22l-6 9 8 12" stroke="#2c2015" stroke-width="2" fill="none"/>
    <g transform="rotate(${mine ? 0 : -5} ${w / 2} 20)"><rect x="${w / 2 - 24}" y="-4" width="48" height="30" rx="3" fill="#2a2f2a" stroke="#0b1220" stroke-width="2"/><rect class="oldscr" x="${w / 2 - 20}" y="0" width="40" height="21"/><path d="M${w / 2 + 6} 0l-5 8 9 5-4 8" stroke="#0b1220" stroke-width="1.6" fill="none"/></g>
    <rect x="${w / 2 - 18}" y="32" width="36" height="8" rx="2" fill="#a8a593" stroke="#4b5563"/>
    <ellipse cx="12" cy="42" rx="14" ry="5" fill="#4d7c2f"/><ellipse cx="${w - 14}" cy="18" rx="12" ry="4" fill="#5f9a3a"/><path d="M${w - 10} 18q8 12 0 24" stroke="#3f7d2c" stroke-width="3" fill="none"/>`,
  // cavo da tagliare: forbici sul cavo; dopo il taglio, i due capi staccati
  cut: ({ w, vertical }) => `<g transform="translate(${w * T / 2} ${vertical ? T / 2 : 4})${vertical ? ' rotate(90)' : ''}"><g class="uncut"><circle r="17" fill="#f5d76e" stroke="#1c1830" stroke-width="3"/><g transform="translate(-10 -10)" fill="none" stroke="#1c1830" stroke-width="2.4" stroke-linecap="round">${ICONS.cut.map(d => `<path d="${d}"/>`).join('')}</g></g>
    <g class="wascut"><rect x="-13" y="-7" width="26" height="14" rx="3" fill="#39422f"/><path d="M-13 0l-6-5M-13 0l-7 0M-13 0l-6 5M13 0l6-5M13 0l7 0M13 0l6 5" stroke="#f0a35e" stroke-width="2.4" stroke-linecap="round"/></g></g>`,
  bush: () => '<ellipse cx="24" cy="44" rx="20" ry="4" fill="rgba(0,0,0,.3)"/><circle cx="14" cy="30" r="13" fill="#2e6b2a" stroke="#173d16" stroke-width="2"/><circle cx="34" cy="30" r="13" fill="#28602a" stroke="#173d16" stroke-width="2"/><circle cx="24" cy="18" r="15" fill="#3a7d33" stroke="#173d16" stroke-width="2"/><circle cx="19" cy="13" r="5" fill="#5fa84a"/><path d="M38 44v-7" stroke="#ccfbf1" stroke-width="3"/><ellipse cx="38" cy="36" rx="7" ry="4" fill="#2dd4bf" stroke="#0f766e"/>',
  // pezzo di soffitto caduto
  beam: w => `<path d="M4 38L${w - 14} 8l10 9L12 46z" fill="#7a7568" stroke="#2f2c25" stroke-width="2.5"/><path d="M${w * 0.4} 23l8 10M${w * 0.65} 14l7 9" stroke="#4d493f" stroke-width="2"/><path d="M${w - 12} 9l12-6M${w - 6} 14l10-1" stroke="#8a4f22" stroke-width="2.5"/><circle cx="16" cy="22" r="6" fill="#8a8377"/><circle cx="${w - 24}" cy="38" r="8" fill="#6f695e"/><ellipse cx="${w * 0.5}" cy="42" rx="18" ry="5" fill="#4d7c2f"/>`,
  // solo disegno, a terra
  puddle: () => '<ellipse cx="24" cy="28" rx="30" ry="12" fill="#1d3b3a" opacity=".85"/><ellipse cx="18" cy="25" rx="10" ry="3" fill="#5eead4" opacity=".35"/>',
  debris: () => '<circle cx="14" cy="30" r="5" fill="#8a8377"/><circle cx="22" cy="34" r="4" fill="#6f695e"/><circle cx="30" cy="28" r="3.5" fill="#9a9387"/><path d="M6 38l14-6 8 4" stroke="#5a5448" stroke-width="3" fill="none"/>',
  cables: () => '<path d="M0 30q12-14 24 0t24 0" stroke="#8473e6" stroke-width="4" fill="none"/><path d="M4 40q14-6 30 4" stroke="#3f7d2c" stroke-width="3" fill="none"/>',
};
// Pavimenti, muri, luci. Gli id cominciano con mgw-: c'è un solo mondo alla volta nella pagina.
const DEFS = `<defs>
  <filter id="mgw-sh" x="-25%" y="-25%" width="150%" height="170%"><feDropShadow dx="0" dy="5" stdDeviation="3" flood-color="#1a0f08" flood-opacity=".35"/></filter>
  <pattern id="mgw-carpet" width="48" height="48" patternUnits="userSpaceOnUse"><rect width="48" height="48" fill="#8a96a8"/><rect width="24" height="24" fill="#8290a3"/><rect x="24" y="24" width="24" height="24" fill="#8290a3"/><path d="M0 .5h48M.5 0v48" stroke="#76839a"/></pattern>
  <pattern id="mgw-aisle" width="48" height="48" patternUnits="userSpaceOnUse"><rect width="48" height="48" fill="#c9ced4"/><path d="M0 .5h48M.5 0v48" stroke="#b3bac3"/></pattern>
  <pattern id="mgw-metal" width="96" height="96" patternUnits="userSpaceOnUse"><rect width="96" height="96" fill="#4a4f47"/><rect width="48" height="48" fill="#50554c"/><rect x="48" y="48" width="48" height="48" fill="#50554c"/><path d="M0 47.5h96M47.5 0v96M0 95.5h96M95.5 0v96" stroke="#3a3e37" stroke-width="2"/><path d="M10 14l9 7 4-3 10 9M62 60l8 5 2 9M70 20l-6 8" stroke="#33362f" stroke-width="1.6" fill="none"/><ellipse cx="44" cy="46" rx="11" ry="6" fill="#4f7a2e" opacity=".75"/><ellipse cx="90" cy="88" rx="8" ry="5" fill="#5c8a34" opacity=".7"/><circle cx="20" cy="78" r="4" fill="#5c8a34" opacity=".6"/></pattern>
  <radialGradient id="mgw-sun"><stop offset="0" stop-color="#fff6d5" stop-opacity=".45"/><stop offset="1" stop-color="#fff6d5" stop-opacity="0"/></radialGradient>
  <radialGradient id="mgw-green"><stop offset="0" stop-color="#4ade80" stop-opacity=".2"/><stop offset="1" stop-color="#4ade80" stop-opacity="0"/></radialGradient>
  <radialGradient id="mgw-vig" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient>
</defs>`;
// Rampicante: da (x, y) scende di len, ondeggiando, con qualche foglia.
const vine = (x, y, len, color = '#3f7d2c', k = 0) => {
  const d = Array.from({ length: Math.ceil(len / 24) }, (_, n) => `q${n % 2 ? -10 : 10} 12 0 24`).join('');
  const leaves = Array.from({ length: Math.ceil(len / 36) }, (_, n) => `<ellipse cx="${x + (n % 2 ? -6 : 6)}" cy="${y + 14 + n * 36}" rx="6" ry="3.5" fill="#5f9a3a" transform="rotate(${(n + k) % 2 ? -30 : 30} ${x} ${y + 14 + n * 36})"/>`).join('');
  return `<path d="M${x} ${y}${d}" stroke="${color}" stroke-width="4" fill="none" stroke-linecap="round"/>${leaves}`;
};
const at = ({ x, y }, art) => `<g transform="translate(${x * T} ${y * T})">${art}</g>`;
// Stanza: pavimenti, decorazioni a terra, muro di fondo, muri laterali, porta.
// Ufficio: muro chiaro con finestre e lavagna; tanto tempo dopo (ruin = 'office') lo stesso muro sporco, con i vetri rotti. Server dati (ruin): cemento crepato, muschio, finestra sbarrata, rampicanti.
function roomArt(map) {
  const W = map.cols * T, H = map.rows * T, ruin = !!map.ruin;
  const [frame, cap] = ruin ? ['#0e120c', '#5f7a3a'] : ['#3b4350', '#6b7787'];
  const floors = map.floors.map(({ kind, x, y, w, h }) => `<rect x="${x * T}" y="${y * T}" width="${w * T}" height="${h * T}" fill="url(#mgw-${kind})"/>`).join('');
  const decor = (map.decor ?? []).map(d => at(d, FURN[d.kind](T, T))).join('');
  const top = ruin && map.ruin === 'office'
    ? `<rect x="${T}" width="${W - 2 * T}" height="${T}" fill="#959a8b"/>
       ${[[4.6, 0.7], [9, 1], [14.6, 1.5]].map(([x, w]) => `<path d="M${x * T} 2h${w * T}l-8 14 6 12-10 10H${x * T + 6}l6-12-8-10z" fill="#8a5038"/><path d="M${x * T + 4} 12h${w * T - 14}M${x * T + 6} 24h${w * T - 18}" stroke="#5f3321" stroke-width="2"/>`).join('')}
       ${[2.2, 10.2].map(c => `<rect x="${c * T}" y="6" width="${T * 2.2}" height="28" rx="2" fill="#1c2a22" stroke="#4a4f45" stroke-width="3"/><path d="M${c * T + 2} 8h26l-14 9 6 8-18 7zM${c * T + T * 2.2 - 2} 32h-30l16-9-5-7 19-6z" fill="#9fc3c9" opacity=".75"/><path d="M${c * T + T * 1.1} 6v28" stroke="#4a4f45" stroke-width="2"/><rect x="${c * T - 6}" y="15" width="${T * 2.2 + 12}" height="7" fill="#7a5c3c" stroke="#3f2d1c" stroke-width="2" transform="rotate(-5 ${(c + 1.1) * T} 18)"/>`).join('')}
       <g transform="rotate(7 ${T * 5.6} 8)"><rect x="${T * 5.4}" y="5" width="${T * 3.2}" height="28" rx="2" fill="#c9cbbd" stroke="#4a4f45" stroke-width="3"/><path d="M${T * 5.7} 14h${T * 1.4}M${T * 5.7} 22h${T * 2.2}" stroke="#6b7f9c" stroke-width="2"/></g>
       <circle cx="${T * 13.2}" cy="20" r="12" fill="#c9cbbd" stroke="#4a4f45" stroke-width="3"/><path d="M${T * 13.2} 20v-7M${T * 13.2} 20h5M${T * 13.2 - 8} 12l10 14" stroke="#1f2937" stroke-width="2"/>
       <rect x="${T}" y="${T - 8}" width="${W - 2 * T}" height="8" fill="#3f6b2a"/>
       ${[[1.8, 1.2], [8.4, 1], [15.4, 1.8]].map(([x, w]) => `<ellipse cx="${x * T}" cy="${T - 8}" rx="${w * T / 2}" ry="10" fill="#4d7c2f" opacity=".9"/>`).join('')}
       ${[1.4, 4.9, 9.6, 12.8, 16.4].map((x, k) => vine(x * T, 0, 40 + (k % 3) * 20, k % 2 ? '#2f6b28' : '#3f7d2c', k)).join('')}`
    : ruin
    ? `<rect x="${T}" width="${W - 2 * T}" height="${T}" fill="#5a5d52"/><path d="M${T} 12h${W - 2 * T}M${T} 26h${W - 2 * T}" stroke="#4a4d44" stroke-width="1.5"/>
       <path d="M${T * 6} 0l-10 20 14 12-8 16M${T * 12.5} 0l8 18-12 10" stroke="#2f312b" stroke-width="2.5" fill="none"/>
       <rect x="${T * 9}" y="6" width="${T * 1.6}" height="28" fill="#1c2a22" stroke="#4a4d44" stroke-width="3"/>
       ${[0, 1].map(k => `<rect x="${T * 9 - 6}" y="${10 + k * 14}" width="${T * 1.6 + 12}" height="7" fill="#7a5c3c" stroke="#3f2d1c" stroke-width="2" transform="rotate(${k ? 5 : -6} ${T * 9.8} ${14 + k * 14})"/>`).join('')}
       <rect x="${T}" y="${T - 7}" width="${W - 2 * T}" height="7" fill="#3f6b2a"/>
       ${[[2, 1.2], [8, 0.8], [13.6, 1.6]].map(([x, w]) => `<ellipse cx="${x * T}" cy="${T - 8}" rx="${w * T / 2}" ry="10" fill="#4d7c2f" opacity=".9"/>`).join('')}
       ${[3.3, 6.6, 12.2, 14.3].map((x, k) => vine(x * T, 0, 36 + (k % 3) * 22, k % 2 ? '#6b3fa0' : '#3f7d2c', k)).join('')}`
    : `<rect x="${T}" width="${W - 2 * T}" height="${T}" fill="#d9dee4"/>
       ${[2.2, 10.2].map(c => `<rect x="${c * T}" y="6" width="${T * 2.2}" height="28" rx="2" fill="#bfe3f7" stroke="#64748b" stroke-width="3"/><path d="M${c * T + T * 1.1} 6v28" stroke="#64748b" stroke-width="2"/><path d="M${c * T + 8} 11l14 18" stroke="#fff" stroke-width="3" opacity=".7"/>`).join('')}
       <rect x="${T * 5.4}" y="5" width="${T * 3.2}" height="30" rx="2" fill="#f8fafc" stroke="#64748b" stroke-width="3"/><path d="M${T * 5.7} 14h${T * 1.4}M${T * 5.7} 22h${T * 2.2}M${T * 7.4} 12l12 10-12 6" stroke="#2563eb" stroke-width="2" fill="none"/>
       <circle cx="${T * 13.2}" cy="20" r="12" fill="#fff" stroke="#475569" stroke-width="3"/><path d="M${T * 13.2} 20v-7M${T * 13.2} 20h5" stroke="#1f2937" stroke-width="2"/>
       <rect x="${T}" y="${T - 8}" width="${W - 2 * T}" height="8" fill="#aab3bf"/>`;
  const light = ruin
    ? `<rect x="${T}" y="${T}" width="${W - 2 * T}" height="${H - 2 * T}" fill="#14200c" opacity=".25"/>
       ${[[1.3, 3.6, 40], [16.6, 9.5, 46], [7.5, 9.6, 34], [12.6, 4.5, 30], [4.2, 4.8, 26]].map(([x, y, r]) => `<ellipse cx="${x * T}" cy="${y * T}" rx="${r}" ry="${r * 0.6}" fill="#4d7c2f" opacity=".8"/><ellipse cx="${x * T + r * 0.3}" cy="${y * T - r * 0.15}" rx="${r * 0.45}" ry="${r * 0.3}" fill="#6aa33f" opacity=".8"/>`).join('')}
       <ellipse cx="${W * 0.7}" cy="${T * 3}" rx="${T * 6}" ry="${T * 3}" fill="url(#mgw-green)"/>
       ${[[T + 6, 60], [W - T - 8, 40]].map(([x, y], k) => vine(x, T + 8, H - 3 * T - y, '#6b3fa0', k)).join('')}`
    : [2.2, 10.2].map(c => `<path d="M${c * T} ${T} h${T * 2.2} l${T * 0.9} ${T * 2.6} h-${T * 4}z" fill="url(#mgw-sun)"/>`).join('');
  return `${DEFS}<rect width="${W}" height="${H}" fill="${frame}"/>${floors}${light}${decor}${top}
    <rect width="${W}" height="6" fill="${frame}"/><rect x="${T - 7}" y="${T}" width="7" height="${H - 2 * T}" fill="${cap}" opacity=".8"/><rect x="${W - T}" y="${T}" width="7" height="${H - 2 * T}" fill="${cap}" opacity=".8"/>
    <rect x="${T - 7}" y="${H - T}" width="${W - 2 * T + 14}" height="7" fill="${cap}" opacity=".8"/>
    <rect x="${map.door * T}" y="${H - T}" width="${T}" height="${T}" fill="${ruin ? '#334155' : '#475569'}"/><rect x="${map.door * T + 5}" y="${H - T + 4}" width="${T - 10}" height="${T - 4}" rx="3" fill="${ruin ? '#1e293b' : '#64748b'}"/><circle cx="${map.door * T + T - 13}" cy="${H - T + 24}" r="3" fill="${ruin ? '#4ade80' : '#facc15'}"/>`;
}
const blockArt = b => `<g filter="url(#mgw-sh)" transform="translate(${b.x * T} ${b.y * T})">${b.art ?? FURN[b.kind]((b.w ?? 1) * T, (b.h ?? 1) * T)}</g>`;
const MARK = '<g class="mark"><path d="M-14 -40h28L0 -20z" fill="#facc15" stroke="#1f2937" stroke-width="3" stroke-linejoin="round"/></g>';
const BADGE = {
  safe: `<svg x="-16" y="-16" width="32" height="32" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#fff" stroke="#075985" stroke-width="1.5"/><path d="M12 4.5l6 2.2v5c0 4-2.6 6.4-6 7.8-3.4-1.4-6-3.8-6-7.8v-5z" fill="#0284c7"/><path d="m9 12 2.2 2.2L15.2 9.8" fill="none" stroke="#fff" stroke-width="1.8"/></svg>`,
  worm: `<svg x="-16" y="-16" width="32" height="32" viewBox="0 0 24 24">${ICON.worm.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`,
};

// ---------- quartiere degli uffici (fase 2): un'isola vista di tre quarti, in unità su 1600 × 900 ----------
// Caselle 10 × 10: i va in basso a destra, j in basso a sinistra, z in alto. Si disegna dal fondo verso chi guarda.
const ISO = { a: 72, x: 800, y: 70, n: 10 };
const iso = (i, j, z = 0) => [ISO.x + (i - j) * ISO.a, ISO.y + (i + j) * ISO.a / 2 - z];
const pts = q => q.map(p => iso(...p).map(v => Math.round(v * 10) / 10).join(',')).join(' ');
const EDGE = ' stroke="#2b2118" stroke-width="2" stroke-linejoin="round"';
const poly = (fill, q, more = '') => `<polygon points="${pts(q)}" fill="${fill}"${more}/>`;
// scatola: si vedono la faccia sinistra (j = j1), la destra (i = i1) e, se c'è il colore, quella sopra
const box = (i0, j0, i1, j1, z0, h, [l, r, top]) =>
  poly(l, [[i0, j1, z0], [i1, j1, z0], [i1, j1, z0 + h], [i0, j1, z0 + h]], EDGE)
  + poly(r, [[i1, j0, z0], [i1, j1, z0], [i1, j1, z0 + h], [i1, j0, z0 + h]], EDGE)
  + (top ? poly(top, [[i0, j0, z0 + h], [i1, j0, z0 + h], [i1, j1, z0 + h], [i0, j1, z0 + h]], EDGE) : '');
const onLeft = (j, i0, i1, z0, z1, fill, more = '') => poly(fill, [[i0, j, z0], [i1, j, z0], [i1, j, z1], [i0, j, z1]], `${EDGE}${more}`);
const onRight = (i, j0, j1, z0, z1, fill, more = '') => poly(fill, [[i, j0, z0], [i, j1, z0], [i, j1, z1], [i, j0, z1]], `${EDGE}${more}`);
// palazzo di uffici: una finestra (.win) per postazione su due facciate, porta, tetto piano con il condizionatore.
// ruin = lo stesso palazzo "tanto tempo dopo": muri crollati in alto, finestre buie, muschio e rampicanti.
// Restituisce il disegno, il punto sopra il tetto e il punto davanti alla porta.
const FLOOR_H = 34;
function isoOffice({ at: [ci, cj], w, d, floors }, walls, ruin = false) {
  const i0 = ci - w / 2, i1 = ci + w / 2, j0 = cj - d / 2, j1 = cj + d / 2, h = 34 + floors * FLOOR_H + 6;
  const nl = Math.round(w / 0.42), nr = Math.round(d / 0.42);
  // altezza dei muri crollati, da 0 a 1 lungo la facciata: a scalini, più bassa verso l'angolo davanti
  const broken = [0.95, 0.98, 0.8, 0.84, 0.62, 0.66, 0.5];
  const wallH = f => h * (ruin ? broken[Math.min(broken.length - 1, Math.floor(f * broken.length))] : 1);
  const glass = ruin ? '#17221c' : '#a5d8f3';
  const wins = [];
  const pane = (on, f, z1, ...args) => { if (!ruin || z1 < wallH(f) - 6) wins.push(on(...args, glass, ` class="win" data-k="${wins.length}"`)); };
  for (let f = 0; f < floors; f++) {
    const z0 = 38 + f * FLOOR_H, z1 = z0 + 20;
    for (let c = 0; c < nl; c++) {
      const a = i0 + 0.1 + c * (w - 0.2) / nl;
      pane(onLeft, (c + 1) / nl, z1, j1, a + 0.05, a + (w - 0.2) / nl - 0.07, z0, z1);
    }
    for (let c = 0; c < nr; c++) {
      const a = j0 + 0.1 + c * (d - 0.2) / nr;
      pane(onRight, (c + 1) / nr, z1, i1, a + 0.05, a + (d - 0.2) / nr - 0.07, z0, z1);
    }
  }
  const shadow = poly('rgba(20,40,10,.25)', [[i0 + 0.08, j0 + 0.12, 0], [i1 + 0.3, j0 + 0.12, 0], [i1 + 0.3, j1 + 0.3, 0], [i0 + 0.08, j1 + 0.3, 0]]);
  const door = onLeft(j1, ci - 0.25, ci + 0.25, 0, 30, ruin ? '#120d08' : '#334155') + (ruin ? '' : onLeft(j1, ci - 0.25, ci + 0.25, 26, 32, '#64748b'));
  const info = { top: iso(ci, cj, h + 40), door: [ci, j1 + 0.25], count: wins.length };
  if (!ruin) {
    return { ...info, art: shadow + box(i0, j0, i1, j1, 0, h, walls) + door + wins.join('')
      + box(i0 + 0.25, j0 + 0.25, i0 + 0.75, j0 + 0.65, h, 14, ['#94a3b8', '#64748b', '#cbd5e1']) };
  }
  // profilo a scalini del muro: at(f, z) = punto della facciata
  const steps = at => broken.flatMap((b, k) => [at(k / broken.length, h * b), at((k + 1) / broken.length, h * b)]);
  const left = (f, z) => [i0 + w * f, j1, z], right = (f, z) => [i1, j0 + d * f, z];
  const moss = (i, j, z, r) => { const [x, y] = iso(i, j, z); return `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.45}" fill="#4d7c2f"/><ellipse cx="${x + 3}" cy="${y - 2}" rx="${r * 0.5}" ry="${r * 0.22}" fill="#6aa33f"/>`; };
  const creeper = (at, f, z) => `<polyline points="${pts([0, 1, 2, 3, 4, 5].map(n => at(f + (n % 2 ? 0.03 : -0.03), z * (1 - n / 5))))}" stroke="#3f7d2c" stroke-width="5" fill="none" stroke-linejoin="round"/>`;
  const [tx, ty] = iso(ci - w * 0.1, cj - d * 0.1, h * 0.55);
  return { ...info, art: shadow
    // interno: muri di fondo e solaio crollato, con un albero che cresce dentro
    + poly('#4d4a3e', [[i0, j0, 0], [i1, j0, 0], [i1, j0, h * 0.95], [i0, j0, h]], EDGE) + poly('#3e3c32', [[i0, j0, 0], [i0, j1, 0], [i0, j1, h * 0.95], [i0, j0, h]], EDGE)
    + poly('#26241c', [[i0, j0, h * 0.45], [i1, j0, h * 0.45], [i1, j1, h * 0.45], [i0, j1, h * 0.45]])
    + `<path d="M${tx} ${ty + 24}v-50" stroke="#5a4022" stroke-width="8"/><circle cx="${tx}" cy="${ty - 42}" r="32" fill="#2e6b2a" stroke="#173d16" stroke-width="2.5"/><circle cx="${tx + 20}" cy="${ty - 26}" r="19" fill="#28602a" stroke="#173d16" stroke-width="2"/><circle cx="${tx - 12}" cy="${ty - 54}" r="12" fill="#3f8a35"/>`
    + poly(walls[0], [[i0, j1, 0], ...steps(left), [i1, j1, 0]], EDGE) + poly(walls[1], [[i1, j0, 0], ...steps(right), [i1, j1, 0]], EDGE)
    + door + wins.join('')
    + `<polyline points="${pts([left(0.3, h * 0.6), left(0.38, h * 0.42), left(0.33, h * 0.3), left(0.42, h * 0.12)])}" stroke="#2f2c25" stroke-width="2.5" fill="none"/>`
    + creeper(left, 0.1, h * 0.95) + creeper(left, 0.86, h * 0.5) + creeper(right, 0.22, h * 0.95) + creeper(right, 0.7, h * 0.62)
    + moss(i0 + 0.15, j1, h * 0.95, 16) + moss(i0 + w * 0.5, j1, h * 0.84, 13) + moss(i1, j0 + 0.2, h * 0.96, 15)
    + moss(i0 + 0.2, j1 + 0.08, 0, 26) + moss(i1 + 0.08, j1 - 0.3, 0, 24)
    // calcinacci davanti all'angolo crollato
    + [[0.25, 0.3, 9], [0.42, 0.05, 7], [0.1, 0.45, 6], [-0.3, 0.35, 7]].map(([a, b, r]) => { const [x, y] = iso(i1 + a, j1 + b); return `<path d="M${x - r} ${y + r * 0.5}l${r * 0.6} ${-r}h${r}l${r * 0.6} ${r}z" fill="${walls[2]}" stroke="#2b2118" stroke-width="1.5"/>`; }).join('') };
}
// server dati: scatola scura con le prese d'aria, il simbolo del database e le spie; l'antenna con la luce rossa
// ruin = tanto tempo dopo: ancora in piedi, con il muschio alla base e un rampicante
function isoDatacenter({ at: [ci, cj], w, d }, ruin = false) {
  const i0 = ci - w / 2, i1 = ci + w / 2, j0 = cj - d / 2, j1 = cj + d / 2, h = 130;
  const [gx, gy] = iso(ci, j1, 78);
  return {
    art: poly('rgba(20,40,10,.25)', [[i0 + 0.08, j0 + 0.12, 0], [i1 + 0.3, j0 + 0.12, 0], [i1 + 0.3, j1 + 0.3, 0], [i0 + 0.08, j1 + 0.3, 0]])
      + box(i0, j0, i1, j1, 0, h, ['#52627a', '#3a475c', '#6b7c96'])
      + [0, 1, 2, 3].map(k => onLeft(j1, i0 + 0.15, i0 + 0.55, 20 + k * 16, 28 + k * 16, '#1e293b')).join('')
      + [0, 1, 2, 3].map(k => onRight(i1, j0 + 0.2, j1 - 0.2, 24 + k * 24, 38 + k * 24, '#1e293b')
        + `<circle class="led" cx="${iso(i1, j0 + 0.35, 31 + k * 24)[0]}" cy="${iso(i1, j0 + 0.35, 31 + k * 24)[1]}" r="4.5" fill="#4ade80"/>`).join('')
      + `<g transform="translate(${gx} ${gy})"><ellipse cy="-20" rx="22" ry="8" fill="#38bdf8" stroke="#0c4a6e" stroke-width="2.5"/><path d="M-22 -20v30a22 8 0 0 0 44 0v-30" fill="#0ea5e9" stroke="#0c4a6e" stroke-width="2.5"/><path d="M-22 -5a22 8 0 0 0 44 0" fill="none" stroke="#0c4a6e" stroke-width="2.5"/></g>`
      + onLeft(j1, ci + 0.25, ci + 0.7, 0, 34, '#1e293b')
      + `<path d="M${iso(ci, cj, h).join(' ')}v-56" stroke="#0b1020" stroke-width="5"/><circle cx="${iso(ci, cj, h)[0]}" cy="${iso(ci, cj, h + 56)[1]}" r="8" fill="#ef4444" stroke="#0b1020" stroke-width="2"/>`
      + (ruin ? `<polyline points="${pts([[i0 + 0.05, j1, 0], [i0 + 0.12, j1, 40], [i0 + 0.03, j1, 80], [i0 + 0.12, j1, 118]])}" stroke="#3f7d2c" stroke-width="5" fill="none"/><polyline points="${pts([[ci - 0.1, j1, 128], [ci, j1, 112], [ci - 0.05, j1, 104]])}" stroke="#141a24" stroke-width="2.5" fill="none"/>`
        + [[i0 + 0.25, j1 + 0.1, 30], [i1 + 0.08, j0 + 0.5, 26], [i1 + 0.08, j1 - 0.2, 22]].map(([i, j, r]) => `<ellipse cx="${iso(i, j)[0]}" cy="${iso(i, j)[1]}" rx="${r}" ry="${r * 0.45}" fill="#4d7c2f"/>`).join('') : ''),
    top: iso(ci, cj, h + 90),
    door: [ci + 0.5, j1 + 0.25],
  };
}
// albero: nel quartiere (ruin = false) chioma tonda o abete; tanto tempo dopo, palme e alberi della giungla con un fungo luminoso
function isoTree([ci, cj], k, ruin = false) {
  const shadow = `<ellipse cx="${iso(ci + 0.15, cj + 0.1)[0]}" cy="${iso(ci + 0.15, cj + 0.1)[1]}" rx="30" ry="14" fill="rgba(20,40,10,.25)"/>`;
  const trunk = box(ci - 0.05, cj - 0.05, ci + 0.05, cj + 0.05, 0, 22, ['#8b5e34', '#6b4429']);
  const [x, y] = iso(ci, cj, 22);
  if (ruin) {
    const [mx, my] = iso(ci + 0.35, cj - 0.25);
    const shroom = `<circle class="spore" cx="${mx}" cy="${my - 8}" r="16" fill="#2dd4bf" opacity=".25"/><path d="M${mx - 1.5} ${my}v-8h3v8z" fill="#ccfbf1"/><ellipse cx="${mx}" cy="${my - 9}" rx="9" ry="5" fill="#2dd4bf" stroke="#0f766e" stroke-width="1.5"/>`;
    if (k % 2) {
      // palma: tronco curvo e foglie a raggiera
      const [tx, ty] = [x + 10, y - 54];
      return shadow + `<path d="M${x} ${y + 22}q-6-40 10-76" stroke="#7a5a32" stroke-width="9" fill="none" stroke-linecap="round"/>`
        + [-150, -110, -70, -30, 10, 200].map(a => `<path d="M${tx} ${ty}q${Math.cos(a * Math.PI / 180) * 26} ${Math.sin(a * Math.PI / 180) * 26 - 12} ${Math.cos(a * Math.PI / 180) * 46} ${Math.sin(a * Math.PI / 180) * 46 + 10}" stroke="#2f7d3a" stroke-width="9" fill="none" stroke-linecap="round"/>`).join('')
        + `<circle cx="${tx}" cy="${ty}" r="6" fill="#5a4022"/>` + shroom;
    }
    return shadow + trunk + `<circle cx="${x}" cy="${y - 26}" r="34" fill="#2e6b2a" stroke="#173d16" stroke-width="2.5"/><circle cx="${x + 16}" cy="${y - 12}" r="20" fill="#28602a" stroke="#173d16" stroke-width="2"/><circle cx="${x - 12}" cy="${y - 38}" r="13" fill="#3f8a35"/>`
      + `<path d="M${x - 22} ${y - 12}q-4 18 2 30M${x + 26} ${y - 4}q4 14-2 24" stroke="#3f7d2c" stroke-width="3" fill="none"/>` + shroom;
  }
  if (k % 3 === 2) return shadow + trunk + [0, 1, 2].map(n => `<path d="M${x - 30 + n * 6} ${y + 6 - n * 22}L${x} ${y - 34 - n * 22}L${x + 30 - n * 6} ${y + 6 - n * 22}z" fill="${['#2f7a3a', '#358a42', '#3d9a4a'][n]}" stroke="#1d4a24" stroke-width="2" stroke-linejoin="round"/>`).join('');
  return shadow + trunk + `<circle cx="${x}" cy="${y - 22}" r="28" fill="#3f8f3a" stroke="#24541f" stroke-width="2.5"/><circle cx="${x + 12}" cy="${y - 12}" r="16" fill="#367f33" stroke="#24541f" stroke-width="2"/><circle cx="${x - 9}" cy="${y - 32}" r="11" fill="#5fb34f"/>`;
}
// l'isola del quartiere, con le due strade che si incrociano (j = 4 e i = 4).
// ruin = tanto tempo dopo: erba scura a chiazze, asfalto crepato invaso dall'erba, strisce sbiadite
function isoIsland(ruin = false) {
  const { n } = ISO;
  const grass = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const fill = ruin ? ((i * 7 + j * 3) % 5 === 0 ? '#4a7536' : (i + j) % 2 ? '#5d8f43' : '#55863d') : (i + j) % 2 ? '#86c56f' : '#7dbd67';
    grass.push(poly(fill, [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]));
  }
  const cells = [];
  for (let k = 0; k < n; k++) { cells.push([k, 4]); if (k !== 4) cells.push([4, k]); }
  const roads = cells.map(([i, j]) => poly(ruin ? '#5f6466' : '#9aa1ab', [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], ` stroke="${ruin ? '#4a4e50' : '#7d848e'}" stroke-width="1.5"`));
  const decay = ruin ? cells.map(([i, j], k) => (k % 2
    ? `<polyline points="${pts([[i + 0.15, j + 0.3], [i + 0.45, j + 0.5], [i + 0.55, j + 0.35], [i + 0.85, j + 0.7]])}" stroke="#2f3335" stroke-width="2" fill="none"/>`
    : `<ellipse cx="${iso(i + 0.5, j + 0.5)[0]}" cy="${iso(i + 0.5, j + 0.5)[1]}" rx="${18 + (k % 3) * 6}" ry="${8 + (k % 3) * 3}" fill="#4f8a3a"/>`)).join('') : '';
  const line = q => `<polyline points="${pts(q)}" stroke="#f8fafc" stroke-width="3" stroke-dasharray="16 14" fill="none"${ruin ? ' opacity=".2"' : ''}/>`;
  return poly('#7a4a2e', [[0, n, 0], [n, n, 0], [n, n, -60], [0, n, -60]], EDGE) + poly('#5e3822', [[n, 0, 0], [n, n, 0], [n, n, -60], [n, 0, -60]], EDGE)
    + poly(ruin ? '#3f6b30' : '#5f9e4c', [[0, n, 0], [n, n, 0], [n, n, -9], [0, n, -9]]) + poly(ruin ? '#355c28' : '#4f8a3e', [[n, 0, 0], [n, n, 0], [n, n, -9], [n, 0, -9]])
    + grass.join('') + roads.join('') + line([[0, 4.5], [n, 4.5]]) + line([[4.5, 0], [4.5, n]]) + decay;
}

// ======================================================================================================
// Cornice: titolo, fasi ed Esci in alto; sotto, la scena a tutto schermo. show() cambia scena, ferma timer
// e animazioni della precedente, porta il focus sul primo elemento [tabindex="-1"] e restituisce il segnale della scena.
// ======================================================================================================
function shell({ root, t, finish, signal }) {
  const body = el('main', { class: 'body' });
  const bar = el('ol', { class: 'phases', hidden: true });
  root.append(el('div', { class: 'app' },
    el('header', { class: 'top' }, pic(ART(WORM), 'logo'), el('h2', {}, t.title), bar, btn(t.exit, () => finish(false), 'exit')), body));
  // il focus non esce dalla finestra: i tasti non devono arrivare al motore
  document.addEventListener('focusin', e => { if (!root.contains(e.target)) root.focus(); }, { signal });
  // Tab gira tra i comandi visibili; con un pannello aperto, solo dentro il pannello. Esci è sempre l'ultimo del giro.
  root.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const scope = root.querySelector('.sheet') ?? root;
    const exit = root.querySelector('.exit');
    const f = [...scope.querySelectorAll('button:not(:disabled), [tabindex="0"]')].filter(x => x !== exit).concat(exit)
      .filter(x => x.getClientRects().length && !x.closest('[hidden]'));
    const i = f.indexOf(document.activeElement);
    e.preventDefault();
    f.at(i < 0 ? (e.shiftKey ? -1 : 0) : (i + (e.shiftKey ? -1 : 1)) % f.length)?.focus();
  });
  // dopo un cambio di scena i clic ripetuti (doppio clic) non premono il pulsante nuovo nello stesso punto
  let shownAt = 0;
  body.addEventListener('click', e => { if (e.detail && performance.now() - shownAt < 300) { e.stopPropagation(); e.preventDefault(); } }, true);
  let scene = new AbortController();
  signal.addEventListener('abort', () => scene.abort());
  const show = (...nodes) => {
    scene.abort();
    scene = new AbortController();
    shownAt = performance.now();
    set(body, nodes);
    (body.querySelector('[tabindex="-1"]') ?? root).focus();
    return scene.signal;
  };
  const wait = (ms, fn) => { const s = scene.signal, id = setTimeout(fn, ms); s.addEventListener('abort', () => clearTimeout(id)); };
  const phase = n => {
    bar.hidden = !n;
    set(bar, t.phases.map((name, i) => el('li', { class: i + 1 < n ? 'done' : i + 1 === n ? 'now' : null, 'aria-current': i + 1 === n ? 'step' : null },
      el('b', { 'aria-hidden': 'true' }, i + 1 < n ? '✓' : String(i + 1)),
      el('span', {}, name),
      el('span', { class: 'sr' }, i + 1 < n ? ` (${t.doneMark})` : i + 1 === n ? ` (${t.nowMark}, ${fill(t.phaseLabel, { n })})` : ''))));
  };
  return { show, wait, phase };
}

// ---------- mondo esplorabile (come in mg_botnet) ----------
// map: { cols, rows, start, door, floors, blocks, decor, net }; targets: [{ id, x, y, w, h, kind, label, art }].
// Movimento a caselle (come nel gioco): frecce/WASD, oppure tocco o clic su una casella o su un oggetto
// (il personaggio ci va da solo e, se è un oggetto, lo usa). onNear(target | null) quando cambia l'oggetto a portata.
// net = cavi di rete tra gli oggetti, disegnati a terra (hot(a, b): il worm ci è passato).
function world({ map, targets, signal, onUse, onNear, onMove }) {
  const grid = makeGrid(map.cols, map.rows, [...map.blocks, ...targets]);
  const W = map.cols * T, H = map.rows * T;
  const rect = id => targets.find(r => r.id === id);
  const plug = r => [(r.x + r.w / 2) * T, (r.y + r.h) * T + 4];
  const cables = (map.net ?? []).map(([a, b]) => {
    const [ax, ay] = plug(rect(a)), [bx, by] = plug(rect(b));
    const d = `M${ax} ${ay}V${by}H${bx}`;
    return `<g class="cable" data-k="${a}-${b}"><path d="${d}" class="casing"/><path d="${d}" class="core"/></g>`;
  }).join('');
  const root = sv('svg', { class: 'world', viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMid meet' },
    roomArt(map) + cables + map.blocks.filter(b => !b.front).map(blockArt).join(''));
  const byId = new Map();
  for (const r of [...targets].sort((a, b) => (a.y + a.h) - (b.y + b.h))) {
    const g = sv('g', { class: `target t-${r.kind}`, tabindex: '0', role: 'button', 'aria-label': r.label, 'data-id': r.id, transform: `translate(${r.x * T} ${r.y * T})` },
      `<rect class="ring" x="-4" y="-4" width="${r.w * T + 8}" height="${r.h * T + 8}" rx="10"/><g filter="url(#mgw-sh)">${r.art}</g>`);
    const badge = sv('g', { class: 'badge', transform: `translate(${r.w * T / 2} -6)` });
    g.append(badge);
    root.append(g);
    byId.set(r.id, { ...r, g, badge });
  }
  // i colleghi (blocchi con l'arte) stanno davanti alle scrivanie: si ridisegnano sopra gli oggetti
  for (const b of map.blocks.filter(x => x.front)) root.insertAdjacentHTML('beforeend', blockArt(b));
  const hero = sv('g', { class: 'hero f-up' }, `<svg x="0" y="-16" width="48" height="64" viewBox="0 0 48 64">${HERO}</svg>`);
  const vig = sv('rect', { width: W, height: H, fill: 'url(#mgw-vig)', 'pointer-events': 'none' });
  root.append(hero, vig);

  let pos = [...map.start], from = pos, to = pos, t = 0, moving = false, dir = [0, -1];
  let path = [], pending = null, paused = false, near = null;
  const held = [];
  const KEYS = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
  const face = () => hero.setAttribute('class', `hero f-${dir[1] < 0 ? 'up' : dir[1] > 0 ? 'down' : dir[0] < 0 ? 'left' : 'right'}${moving ? ' walk' : ''}`);
  const updateNear = () => {
    const id = nearTarget(targets, ...pos, dir)?.id ?? null;
    if (id === near) return;
    if (near) byId.get(near).g.classList.remove('near');
    near = id;
    if (near) byId.get(near).g.classList.add('near');
    onNear(near && byId.get(near));
  };
  // profondità: gli oggetti più in basso del personaggio gli stanno davanti
  const layer = () => {
    const row = Math.max(from[1], to[1]);
    root.insertBefore(hero, [...byId.values()].find(r => r.y + r.h - 1 > row)?.g ?? vig);
  };
  const use = r => { dir = faceTo(r, ...pos); face(); updateNear(); onUse(r.id); };
  const begin = ([nx, ny]) => {
    dir = [nx - pos[0], ny - pos[1]];
    if (!isFree(grid, nx, ny)) { path = []; face(); updateNear(); return; }
    from = pos; to = [nx, ny]; t = 0; moving = true; face(); layer();
    onMove?.();
  };
  const arrived = () => {
    pos = to;
    moving = false;
    if (!path.length && pending) {
      const r = byId.get(pending);
      pending = null;
      if (touches(r, ...pos)) return use(r);
    }
    updateNear();
  };
  const next = () => {
    if (path.length) return begin(path.shift());
    const k = held.at(-1);
    if (k) begin([pos[0] + KEYS[k][0], pos[1] + KEYS[k][1]]);
  };
  // dove andare: verso una casella libera, o accanto a un oggetto (poi lo usa)
  const plan = goal => findPath(grid, moving ? to : pos, goal);
  const go = id => {
    const r = byId.get(id);
    if (!moving && touches(r, ...pos)) return use(r);
    const p = plan((x, y) => touches(r, x, y));
    if (p) { path = p; pending = id; }
  };
  const walkTo = (x, y) => {
    const p = isFree(grid, x, y) && plan((a, b) => a === x && b === y);
    if (p) { path = p; pending = null; }
  };
  root.addEventListener('click', e => {
    if (paused) return;
    const g = e.target.closest('.target');
    if (g) return go(g.dataset.id);
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(root.getScreenCTM().inverse());
    walkTo(Math.floor(p.x / T), Math.floor(p.y / T));
  });

  let last = performance.now(), raf = 0;
  const draw = () => {
    const k = moving ? t : 1;
    hero.setAttribute('transform', `translate(${(from[0] + (to[0] - from[0]) * k) * T} ${(from[1] + (to[1] - from[1]) * k) * T})`);
  };
  const frame = now => {
    const dt = Math.min(50, now - last);
    last = now;
    if (!paused) {
      if (moving) {
        t += dt / TUNE.stepMs;
        if (t >= 1) { arrived(); if (!paused) next(); if (!moving) face(); }
      } else next();
    }
    draw();
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  signal.addEventListener('abort', () => cancelAnimationFrame(raf));
  draw();
  layer();
  updateNear();

  return {
    el: root,
    get: id => byId.get(id),
    // tasti premuti o rilasciati: true se li usa il mondo
    key(e, down) {
      if (KEYS[e.code]) {
        const i = held.indexOf(e.code);
        if (i >= 0) held.splice(i, 1);
        if (down && !paused) { held.push(e.code); path = []; pending = null; }
        return true;
      }
      if (!down || paused || !['KeyE', 'Space', 'Enter', 'NumpadEnter'].includes(e.code)) return false;
      // E usa sempre l'oggetto vicino (quello scritto sul pulsante azione); Invio e Spazio quello scelto con Tab, se c'è
      const g = e.code !== 'KeyE' && e.target.closest?.('.target');
      if (g) { go(g.dataset.id); return true; }
      if (near && !moving) { use(byId.get(near)); return true; }
      return false;
    },
    act() { if (near && !paused) use(byId.get(near)); },
    pause(p) { paused = p; held.length = 0; path = []; pending = null; },
    // segnalino sopra un oggetto; se non cambia non si ridisegna, così non rifà l'animazione
    badge(id, kind) {
      const { badge } = byId.get(id);
      if ((badge.dataset.kind ?? '') === (kind ?? '')) return;
      badge.dataset.kind = kind ?? '';
      badge.innerHTML = kind ? BADGE[kind] : '';
    },
    // freccia gialla sopra uno o più oggetti (null = nessuno)
    mark(ids) { root.querySelectorAll('.mark').forEach(m => m.remove()); for (const id of [ids ?? []].flat()) byId.get(id).badge.insertAdjacentHTML('beforeend', MARK); },
    cls(id, name, on) { byId.get(id).g.classList.toggle(name, on); },
    // stato di un cavo: 'hot' = ci è passato il worm, 'cut' = tagliato
    cable(a, b, state) { root.querySelector(`.cable[data-k="${a}-${b}"], .cable[data-k="${b}-${a}"]`)?.setAttribute('class', `cable ${state}`); },
  };
}

// ======================================================================================================
// Attività
// ======================================================================================================
function start({ root, t, done, nick, finish, signal }) {
  const { show, wait, phase } = shell({ root, t, finish, signal });
  const O = t.office;
  const title = text => el('h3', { tabindex: '-1' }, text);
  const msg = (kind, ...text) => el('p', { class: `msg ${kind}`, role: 'status' }, pic(ICON[kind]), el('span', {}, ...text));
  const actions = (...buttons) => el('div', { class: 'actions' }, ...buttons);
  const head = (art, text) => el('div', { class: 'devhead' }, pic(art, 'art'), title(text));
  let hinted = false;                                   // la riga dei comandi sparisce dopo il primo passo

  // Scena con un mondo esplorabile: barra (luogo, obiettivo), comandi, pulsante azione e pannelli sopra il mondo.
  const explore = ({ map, targets, place, onUse }) => {
    const goal = el('p', { class: 'goal', role: 'status' });
    const hint = el('p', { class: 'hint', hidden: hinted }, t.controls);
    const action = btn('', () => w.act(), 'action', { hidden: true });
    const bar = el('div', { class: 'chips' }, el('span', { class: 'place' }, place), goal);
    const hud = el('div', { class: 'hud' }, hint, action);
    const stage = el('div', { class: `stage${map.ruin ? ' ruin' : ''}` });
    const sig = show(el('h3', { class: 'sr', tabindex: '-1' }, place), stage);
    const w = world({
      map, targets, signal: sig, onUse,
      onNear: r => {
        action.hidden = !r;
        if (r) set(action, el('kbd', { 'aria-hidden': 'true' }, 'E'), `${t.verbs[r.kind]}: ${r.label}`);
      },
      onMove: () => { if (!hinted) { hinted = true; hint.hidden = true; } },
    });
    stage.append(bar, w.el, hud);
    root.addEventListener('keydown', e => {
      // con un pannello aperto i tasti sono del pannello; Invio e Spazio su un pulsante lo premono
      if (root.querySelector('.sheet') || (e.target.closest('button') && /Enter|Space/.test(e.code))) return;
      // camminando con i tasti, l'oggetto scelto con Tab non è più quello di cui si parla
      if (/^Arrow|^Key[WASD]$/.test(e.code) && e.target.closest('.target')) root.focus();
      if (w.key(e, true)) e.preventDefault();
    }, { signal: sig });
    root.addEventListener('keyup', e => w.key(e, false), { signal: sig });
    // pannello sopra il mondo: il mondo si ferma finché è aperto; close() riporta il focus sull'oggetto
    const sheet = (opts, ...nodes) => {
      w.pause(true);
      action.hidden = true;
      const box = el('section', { class: `sheet${opts.wide ? ' wide' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': opts.label }, nodes);
      const veil = el('div', { class: 'veil' }, box);
      stage.append(veil);
      (box.querySelector('[tabindex="-1"]') ?? box.querySelector('button'))?.focus();
      return () => {
        veil.remove();
        w.pause(false);
        (opts.from ? w.get(opts.from).g : root).focus();
      };
    };
    const setGoal = (...text) => set(goal, el('b', {}, `${t.objective}: `), ...text);
    return { w, hud, sheet, setGoal };
  };

  // ----- spiegazione iniziale: 1 schermata (la postazione ne ha altre 2) -----
  const intro = () => {
    phase(0);
    show(el('div', { class: 'cover' }, el('div', { class: 'intro' },
      el('div', { class: 'what' }, pic(ART(TECH, '0 0 48 64'), 'bigart f-down'),
        el('div', {}, title(t.intro.h), el('p', {}, rich(fill(t.intro.p, { nick }))))),
      el('div', { class: 'actions end' },
        done && btn(t.intro.skip, () => datacenter()),
        btn(t.intro.begin, office, 'primary')))));
  };

  // ----- fase 1: il tuo ufficio (simulazione) -----
  // step: 0 = chiavetta da raccogliere, 1 = da inserire, 2 = contagio in corso, 3 = mail da inviare
  let step = 0;
  const waves = infectionWaves(OFFICE.net, 'mine');
  const deskIds = Object.keys(OFFICE.desks);
  const office = () => {
    phase(1);
    const targets = [
      ...deskIds.map(id => ({ id, ...OFFICE.desks[id], kind: id === 'mine' ? 'mine' : 'desk', label: O.names[id], art: FURN.desk(OFFICE.desks[id].w * T, id === 'mine') })),
      { id: 'netbox', ...OFFICE.netbox, kind: 'netbox', label: O.names.netbox, art: FURN.netbox(OFFICE.netbox.w * T, OFFICE.netbox.h * T) },
      { id: 'usb', ...OFFICE.usb, kind: 'usb', label: O.names.usb, art: FURN.usb() },
    ];
    const seats = COLLEAGUES.map((id, k) => ({ ...seatOf(id), front: true, art: FURN.colleague(k) }));
    const s = explore({
      map: { ...OFFICE, blocks: [...OFFICE.blocks, ...seats] }, targets, place: t.places.office,
      onUse: id => {
        const simple = (art, text) => {
          const close = s.sheet({ label: O.names[id], from: id }, head(art, O.names[id]), el('p', {}, rich(text)),
            actions(btn(t.closePanel, () => close(), 'primary')));
        };
        if (COLLEAGUES.includes(id)) return simple(ART(PERSON(...LOOKS[COLLEAGUES.indexOf(id)]), '0 0 48 64'), O.talk[id][step > 2 ? 1 : 0]);
        if (id === 'netbox') return simple(ART(FURN.netbox(96, 96), '0 0 96 96'), O.netbox);
        if (id === 'usb') {
          if (step) return simple(ART(FURN.usb(), '0 0 48 48'), O.usbGone);
          const close = s.sheet({ label: O.names.usb, from: id }, head(ART(USB, '0 0 48 48'), O.names.usb), el('p', {}, rich(O.usbFound)),
            actions(btn(t.closePanel, () => close(), 'ghost'), btn(O.take, () => { step = 1; close(); refresh(); }, 'primary')));
          return;
        }
        // la tua postazione
        if (step === 0) return simple(ART(FURN.desk(96, true), '0 -8 96 56'), O.mineIdle);
        if (step === 1) {
          const close = s.sheet({ label: O.names.mine, from: id }, head(ART(USB, '0 0 48 48'), O.names.mine), el('p', {}, O.insertAsk),
            actions(btn(t.closePanel, () => close(), 'ghost'), btn(O.insert, () => { close(); spreadWorm(s); }, 'primary')));
          return;
        }
        if (step === 3) mailSheet(s);
      },
    });
    const refresh = () => {
      s.setGoal(O.goals[step]);
      s.w.mark(step === 0 ? 'usb' : step === 1 || step === 3 ? 'mine' : null);
      s.w.cls('usb', 'taken', step > 0);
      if (step > 2) {
        waves.flat().forEach(id => { s.w.badge(id, 'worm'); s.w.cls(id, 'inf', true); });
        OFFICE.net.forEach(([a, b]) => s.w.cable(a, b, 'hot'));
        if (!s.hud.querySelector('.xray')) s.hud.append(el('p', { class: 'xray' }, pic(ICON.worm), O.xray));
      }
    };
    s.refresh = refresh;
    refresh();
  };

  // Il worm parte dalla tua postazione e si copia lungo i cavi, un'ondata alla volta. Nessun allarme: i computer funzionano.
  const spreadWorm = s => {
    step = 2;
    s.refresh();
    s.w.pause(true);
    s.hud.append(el('p', { class: 'xray' }, pic(ICON.worm), O.xray));
    const seen = new Set();
    const wave = k => {
      if (k === waves.length) return results(s);
      for (const id of waves[k]) {
        s.w.badge(id, 'worm');
        s.w.cls(id, 'inf', true);
        for (const [a, b] of OFFICE.net) if ((a === id && seen.has(b)) || (b === id && seen.has(a))) s.w.cable(a, b, 'hot');
      }
      waves[k].forEach(id => seen.add(id));
      if (still()) wave(k + 1); else wait(TUNE.infectEvery, () => wave(k + 1));
    };
    wave(0);
  };
  const results = s => {
    const close = s.sheet({ label: O.resultTitle, wide: true },
      title(O.resultTitle),
      el('p', {}, rich(fill(O.result, { n: deskIds.length }))),
      msg('warn', O.quiet),
      msg('good', O.lesson),
      el('div', { class: 'actions end' }, btn(t.goOn, () => { step = 3; close(); s.refresh(); }, 'primary')));
  };
  // mail simulata: indirizzi inventati (.example)
  const mailSheet = s => {
    const M = O.mail;
    const close = s.sheet({ label: M.title, from: 'mine' },
      head(ART(MAIL, '0 0 48 48'), M.title),
      el('p', {}, M.ask),
      el('dl', { class: 'mail' },
        el('dt', {}, M.from), el('dd', {}, fill(M.fromAddr, { nick })),
        el('dt', {}, M.to), el('dd', {}, M.toAddr),
        el('dt', {}, M.subject), el('dd', {}, M.subjectText),
        el('dt', {}, M.attach), el('dd', {}, pic(ICON.file), M.file)),
      el('p', { class: 'mailbody' }, M.body),
      el('div', { class: 'actions end' }, btn(t.closePanel, () => close(), 'ghost'), btn(M.send, () => { close(); district(0); }, 'primary')));
  };

  // ----- fase 2: il contagio del quartiere (solo animato) -----
  // 0: la mail vola dal tuo ufficio agli uffici del quartiere, che si infettano finestra dopo finestra;
  // 1: il worm striscia lungo il cavo verso il server dati, in pericolo;
  // poi later() ("Tanto tempo dopo…") e 2: lo stesso quartiere in rovina, con il worm ancora attivo.
  const district = k => {
    phase(2);
    const D = t.district, ruin = k === 2;
    const b1 = isoOffice(DISTRICT.office, ruin ? ['#a99e86', '#867c66', '#8d8674'] : ['#e3d5bf', '#c4b398', '#a89a82'], ruin);
    const b2 = isoOffice(DISTRICT.offices, ruin ? ['#949a94', '#747b76', '#868b84'] : ['#c9cfd6', '#a7afb9', '#8d96a1'], ruin);
    const b3 = isoDatacenter(DISTRICT.datacenter, ruin);
    const things = [
      ...DISTRICT.trees.map((c, n) => [c[0] + c[1], isoTree(c, n, ruin)]),
      [DISTRICT.office.at[0] + DISTRICT.office.at[1], `<g class="bld b1">${b1.art}</g>`],
      [DISTRICT.offices.at[0] + DISTRICT.offices.at[1], `<g class="bld b2">${b2.art}</g>`],
      [DISTRICT.datacenter.at[0] + DISTRICT.datacenter.at[1], `<g class="bld b3${k ? ' danger' : ''}"><g class="shake">${b3.art}</g></g>`],
    ].sort((a, b) => a[0] - b[0]).map(x => x[1]).join('');
    // cavi a terra tra gli stabilimenti, lungo la strada e davanti alle porte; tra il secondo e il server dati il worm avanza (.creep)
    const ground = (q, cls) => `<polyline class="gcable ${cls}" points="${pts(q)}"/>`;
    const side = DISTRICT.offices.at[0] + DISTRICT.offices.w / 2 + 0.3;     // accanto al secondo stabilimento, verso la sua porta
    const toOffices = [b1.door, [b1.door[0], 4.5], [side, 4.5], [side, b2.door[1]], b2.door];
    const warn = `<g transform="translate(${b3.top[0]} ${b3.top[1]})"><path d="M0 -30 32 26H-32z" fill="#facc15" stroke="#1f1300" stroke-width="4" stroke-linejoin="round"/><path d="M0 -10v18M0 14v4" stroke="#1f1300" stroke-width="6" stroke-linecap="round"/></g>`;
    const [ex, ey] = b2.top, [sx, sy] = b1.top;
    const mail = k === 0 && !still()
      ? `<g class="flymail"><svg x="-36" y="-36" width="72" height="72" viewBox="0 0 48 48">${MAIL}</svg><animateMotion dur="${TUNE.mailMs / 1000}s" fill="freeze" path="M${sx} ${sy} Q${(sx + ex) / 2} ${Math.min(sy, ey) - 60} ${ex} ${ey}"/></g>` : '';
    const crawl = k && !still() ? [0, 1, 2].map(n => {
      const [p, q] = [b2.door, b3.door].map(c => iso(...c).join(' '));
      return `<g>${BADGE.worm}<animateMotion dur="3.6s" begin="${n * 1.2}s" repeatCount="indefinite" path="M${p} L${q}"/></g>`;
    }).join('') : '';
    const scene = sv('svg', { class: 'town', viewBox: '100 36 1480 830', preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true' },
      `${isoIsland(ruin)}${ground(toOffices, 'hot')}${ground([b2.door, b3.door], k ? 'creep' : '')}${things}${crawl}${mail}${k ? warn : ''}`);
    const wins = [...scene.querySelectorAll('.b2 .win')].sort((a, b) => a.dataset.k - b.dataset.k);
    if (!ruin) scene.querySelectorAll('.b1 .win').forEach(w => w.classList.add('inf'));
    // finestre del secondo stabilimento in ordine sparso, ma sempre lo stesso
    const order = wins.map((_, n) => n).sort((a, b) => ((a * 7) % wins.length) - ((b * 7) % wins.length));

    const counter = el('p', { class: 'counter', role: 'status' });
    const rows = ['office', 'offices', 'datacenter'].map((b, n) => el('li', {}, el('b', { class: 'n' }, String(n + 1)), el('span', { class: 'name' }, D.names[b]), el('span', { class: 'st' })));
    const state = (n, key) => { rows[n].className = key; set(rows[n].querySelector('.st'), key === 'infected' ? [pic(ICON.worm), D.state.infected] : ['danger', 'ruined'].includes(key) ? `⚠ ${D.state[key]}` : `○ ${D.state[key]}`); };
    state(0, ruin ? 'ruined' : 'infected');
    state(2, k ? 'danger' : 'safe');
    let lit = 0;
    const update = n => {
      lit = n;
      order.slice(0, n).forEach(i => wins[i].classList.add('inf'));
      counter.textContent = fill(D.counter, { n, tot: wins.length });
      state(1, n ? 'infected' : 'clean');
    };
    show(el('h3', { class: 'sr', tabindex: '-1' }, t.phases[1]), el('div', { class: `stage town-stage${ruin ? ' ruin' : ''}` },
      el('div', { class: 'chips' }, el('span', { class: 'place' }, ruin ? t.places.later : t.places.district), counter),
      el('div', { class: 'townrow' }, scene, el('aside', { class: 'dlegend' }, el('ol', {}, rows))),
      el('div', { class: 'caption' }, el('p', {}, rich(D.steps[k])),
        el('div', { class: 'actions end' }, btn(t.back, [office, () => district(0), later][k]), btn(ruin ? D.toPresent : t.goOn, [() => district(1), later, () => datacenter()][k], 'primary')))));
    if (ruin) {
      state(1, 'ruined');
      counter.textContent = D.ruinCounter;
    } else if (k || still()) update(wins.length);
    else {
      update(0);
      const more = () => { update(lit + 1); if (lit < wins.length) wait(TUNE.windowEvery, more); };
      wait(TUNE.mailMs, () => { scene.querySelector('.flymail')?.remove(); more(); });
    }
  };

  // passaggio di tempo tra il contagio e il quartiere in rovina
  const later = () => {
    phase(2);
    show(el('div', { class: 'cover later' }, el('div', { class: 'intro' },
      title(t.district.later), el('p', {}, t.district.laterText),
      el('div', { class: 'actions end' }, btn(t.back, () => district(1)), btn(t.goOn, () => district(2), 'primary')))));
  };

  // ----- fase 3: il server dati, oggi. Si parla con il tecnico, poi la postazione libera -----
  let talked = false, tutored = false;
  const datacenter = from => {
    phase(3);
    const { recoveryOpen } = progress(best);
    const targets = [
      { id: 'tech', ...DATACENTER.tech, kind: 'tech', label: t.techName, art: `<svg y="-16" width="48" height="64" viewBox="0 0 48 64" class="f-down">${TECH}</svg>` },
      { id: 'station', ...DATACENTER.station, kind: 'station', label: t.dc.station, art: FURN.console(DATACENTER.station.w * T) },
    ];
    const s = explore({
      map: { ...DATACENTER, ruin: true, start: from === 'station' ? DATACENTER.back : DATACENTER.start }, targets, place: t.places.datacenter,
      onUse: id => {
        if (id === 'tech') {
          const line = !talked ? `${fill(t.greeting, { nick })} ${t.dc.talk[0]}` : t.dc.talk[recoveryOpen ? 2 : 1];
          const close = s.sheet({ label: t.techName, from: id }, head(ART(TECH, '0 0 48 64'), t.techName),
            el('p', { class: 'sr' }, t.techFace.worried), el('p', {}, line),
            recoveryOpen
              ? el('div', { class: 'actions end' }, btn(t.closePanel, () => close(), 'ghost'), btn(t.toRecovery, recovery, 'primary'))
              : el('div', { class: 'actions end' }, btn(t.goOn, () => { talked = true; close(); refresh(); }, 'primary')));
          return;
        }
        if (!talked) {
          const close = s.sheet({ label: t.dc.station, from: id }, msg('warn', t.dc.techFirst), el('div', { class: 'actions end' }, btn(t.goOn, () => close(), 'primary')));
          return;
        }
        if (tutored) levels(); else tutorial(0);
      },
    });
    const refresh = () => {
      s.setGoal(t.dc.goals[!talked ? 0 : recoveryOpen ? 2 : 1]);
      s.w.mark(!talked || recoveryOpen ? 'tech' : 'station');
    };
    refresh();
  };

  // ======================================================================================================
  // Postazione: i livelli della specifica (fase 3 della barra)
  // ======================================================================================================
  // Ignora i clic che arrivano subito dopo un cambio di schermata o un turno (doppio clic, Invio tenuto premuto).
  let shownAt = 0;
  const mark = () => { shownAt = performance.now(); };
  const button = (text, fn, attrs = {}) =>
    el('button', { type: 'button', ...attrs, onclick: e => { if (performance.now() - shownAt >= 300) fn(e); } }, text);

  let best = LEVELS.map(() => 0);          // stelle migliori di ogni livello, solo per questa partita

  // Schermata della postazione: barra con il nome della postazione, la tappa e "Lascia la postazione".
  let stepEl = el('span');
  const screen = (stage, ...nodes) => {
    phase(3);
    stepEl = el('span', { class: 'step', 'aria-live': 'polite' }, t.steps[stage]);
    show(el('div', { class: 'terminal' },
      el('div', { class: 'termbar' }, title(t.dc.terminal), stepEl, button(t.dc.leave, () => datacenter('station'), { class: 'leave' })),
      ...nodes));
    mark();
  };
  const name = id => t.nodes[id].name;
  const short = id => t.nodes[id].short;
  const linkLabel = (level, id) => {
    const l = level.links.find(x => linkId(x) === id);
    return `${short(l[0])}–${short(l[1])}`;
  };
  const starText = n => `${'★'.repeat(n)}${'☆'.repeat(3 - n)}`;
  const stars = n => el('span', { class: 'stars' },
    el('span', { 'aria-hidden': 'true' }, starText(n)), el('span', { class: 'sr' }, fill(t.starsOf, { n })));

  // Battuta del tecnico, con il volto preoccupato o sollevato.
  const techSay = (text, mood = 'worried') => el('div', { class: 'npc' },
    svg('svg', { class: 'face', viewBox: '0 0 36 36', role: 'img', 'aria-label': t.techFace[mood] },
      svg('path', { class: 'hood', d: 'M3 36 C1 18 6 4 18 3 C30 4 35 18 33 36 Z' }),
      svg('ellipse', { class: 'skin', cx: 18, cy: 20, rx: 10, ry: 11 }),
      svg('path', { class: 'smudge', d: 'M10 24 q2 -1 3 1' }),
      svg('circle', { class: 'eye', cx: 14, cy: 19, r: 1.6 }),
      svg('circle', { class: 'eye', cx: 22, cy: 19, r: 1.6 }),
      svg('path', { class: 'mouth', d: MOUTH[mood] }),
      svg('path', { class: 'headset', d: 'M7 20 C7 8 29 8 29 20' }),
      svg('rect', { class: 'cup', x: 4, y: 17, width: 5, height: 8, rx: 2 }),
      svg('rect', { class: 'cup', x: 27, y: 17, width: 5, height: 8, rx: 2 }),
      svg('path', { class: 'headset', d: 'M6 25 Q8 31 14 30' })),
    el('div', {}, el('strong', {}, t.techName), el('p', {}, text)));

  const legend = () => el('ul', { class: 'legend', 'aria-label': t.legendTitle },
    ...['infected', 'vulnerable', 'patched', 'nopatch'].map(s =>
      el('li', {}, el('span', { class: `chip ${s}` }, icon(s)), t.legend[s])),
    el('li', {}, el('span', { class: 'chip cut' }, icon('cut')), t.legend.cut));

  // Domanda a scelta: ogni risposta mostra la sua spiegazione; la giusta mostra il pulsante per andare avanti.
  // Le risposte sono mescolate ogni volta che la domanda viene mostrata; la lettera segue la posizione.
  function quiz({ question, options, explain, isRight, nextLabel, next }) {
    const feedback = el('div', { class: 'feedback', 'aria-live': 'polite' });
    const order = shuffledOrder(options.length);
    const buttons = order.map((i, pos) => button(`${LETTERS[pos]}. ${options[i]}`, () => {
      const ok = isRight(i);
      feedback.replaceChildren(el('p', { class: ok ? 'ok' : 'ko' }, `${ok ? '✓' : '✗'} ${explain[i]}`));
      if (!ok) return;
      buttons.forEach(b => { b.disabled = true; });
      buttons[pos].classList.add('chosen');
      const go = button(nextLabel, next, { class: 'primary' });
      feedback.append(go);
      mark();
      go.focus();
    }, { class: 'option' }));
    return [el('h4', {}, question), el('div', { class: 'options' }, ...buttons), feedback];
  }

  // ----- schema della rete -----
  // Pulsanti HTML (uno per nodo) sopra un disegno SVG dei collegamenti.
  // onSelect(id) quando si sceglie un nodo; senza onSelect i nodi non si possono premere (schermata del risultato).
  function buildBoard(level, onSelect) {
    const W = level.cols * CELL_W, H = level.rows * CELL_H;
    const center = ([c, r]) => [(c + 0.5) * CELL_W, (r + 0.5) * CELL_H];
    const nodeAt = id => level.nodes.find(n => n.id === id).at;
    const links = level.links.map(l => {
      const p = [nodeAt(l[0]), ...(l[2] ?? []), nodeAt(l[1])].map(center);
      // forbice a metà del tratto centrale del cavo
      const k = Math.floor((p.length - 1) / 2);
      const mid = [(p[k][0] + p[k + 1][0]) / 2, (p[k][1] + p[k + 1][1]) / 2];
      const points = p.map(q => q.join(',')).join(' ');
      const line = svg('g', { class: 'link' }, svg('polyline', { class: 'casing', points }), svg('polyline', { class: 'core', points }));
      const scissors = svg('g', { class: 'scissors', transform: `translate(${mid[0] - 12} ${mid[1] - 12})` },
        svg('circle', { cx: 12, cy: 12, r: 12 }),
        svg('g', { transform: 'translate(2 2)' }, ...ICONS.cut.map(d => svg('path', { d }))));
      return { id: linkId(l), line, scissors };
    });
    const zones = (level.zones ?? []).map(z => svg('rect', {
      class: `zone zone-${z.id}`, x: z.x * CELL_W + 4, y: 4, width: z.w * CELL_W - 8, height: H - 8, rx: 10,
    }));
    const zoneLabels = (level.zones ?? []).map(z => el('span', {
      class: 'zone-label', style: `left:${(z.x / level.cols) * 100}%`,
    }, t.zones[z.id]));
    const seed = level.cols * 97 + level.rows * 31 + level.links.length;
    const drawing = svg('svg', { viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' },
      ...courtyard(W, H, seed), ...zones, ...links.map(l => l.line), ...links.map(l => l.scissors));
    const nodes = level.nodes.map(n => {
      const [x, y] = center(n.at);
      const label = el('span', { class: 'label' }, short(n.id));
      const b = el('button', {
        type: 'button', class: `node${n.server ? ' server' : ''}`,
        style: `left:${(x / W) * 100}%;top:${(y / H) * 100}%`,
      });
      if (onSelect) b.addEventListener('click', () => onSelect(n.id));
      else b.disabled = true;
      b.append(el('span', { class: 'ico' }), label);
      return { id: n.id, b, nopatch: n.start === 'nopatch' };
    });
    const tags = nodes.filter(n => n.nopatch).map(n => el('span', {
      class: 'tag', style: `left:${n.b.style.left};top:calc(${n.b.style.top} + 32px)`,
    }, t.state.nopatch));
    const node = el('div', {
      class: 'board', role: 'group', 'aria-label': t.boardLabel,
      style: `aspect-ratio:${W} / ${H};--ratio:${W / H}`,
    }, drawing, ...zoneLabels, ...nodes.map(n => n.b), ...tags);
    return {
      node,
      button: id => nodes.find(n => n.id === id).b,
      update(run, selected) {
        for (const n of nodes) {
          const s = status(level, run, n.id);
          n.b.className = `node ${s}${level.nodes.find(x => x.id === n.id).server ? ' server' : ''}`
            + `${run.newly.includes(n.id) ? ' fresh' : ''}`;
          n.b.querySelector('.ico').replaceChildren(icon(s));
          n.b.setAttribute('aria-label', `${name(n.id)}: ${t.state[s]}`);
          if (onSelect) n.b.setAttribute('aria-pressed', String(n.id === selected));
        }
        for (const l of links) {
          const isCut = run.cut.includes(l.id);
          l.line.setAttribute('class', `link${isCut ? ' cut' : ''}`);
          l.scissors.setAttribute('class', `scissors${isCut ? ' on' : ''}`);
        }
      },
    };
  }

  // ----- tutorial della postazione: 2 schermate (con la spiegazione iniziale fanno 3) -----
  const last = t.tutorial.length - 1;
  const toLevels = () => { tutored = true; levels(); };
  const tutorial = page => screen('tutorial',
    techSay(t.tutorial[page]),
    ...(page === last ? [legend()] : []),
    actions(page < last ? button(t.next, () => tutorial(page + 1), { class: 'primary' })
      : button(t.toLevels, toLevels, { class: 'primary' }), ...(page < last && done ? [button(t.skip, toLevels)] : [])));

  // ----- scelta del livello -----
  function levels() {
    const p = progress(best);
    const cards = LEVELS.map((level, i) => {
      const lt = t.levels[i];
      const open = isUnlocked(i, best, done);
      return el('div', { class: `card${open ? '' : ' locked'}` },
        el('h4', {}, fill(t.levelName, { n: i + 1, name: lt.name })),
        stars(best[i]),
        el('p', { class: 'note' }, lt.concept),
        open ? button(best[i] ? t.replay : t.play, () => runLevel(i), { class: best[i] ? '' : 'primary' })
          : el('p', { class: 'note' }, fill(t.locked, { n: i })));
    });
    let advice;
    if (p.recoveryOpen) advice = techSay(t.recoveryReady, 'relieved');
    else if (p.total === 0) advice = null;
    else {
      const parts = [];
      if (p.missingStars) parts.push(fill(t.needStars, { n: p.missingStars }));
      if (p.missingLevels.length) {
        parts.push(fill(t.needLevels, { levels: p.missingLevels.map(i => fill(t.levelName, { n: i + 1, name: t.levels[i].name })).join(', ') }));
      }
      advice = techSay(parts.join(' '));
    }
    screen('levels',
      el('h4', {}, t.levelsTitle),
      el('p', { class: 'total' }, fill(t.total, { n: p.total, max: MAX_STARS })),
      el('div', { class: 'cards' }, ...cards),
      ...(advice ? [advice] : []),
      ...(p.recoveryOpen ? [actions(button(t.toRecovery, recovery, { class: 'primary' }))] : []));
  }

  // ----- analisi della rete, simulazione, interventi -----
  function runLevel(i) {
    const level = LEVELS[i];
    const lt = t.levels[i];
    let run = newRun(level);
    let started = false;
    let selected = null;
    let message = null;                    // testo del rifiuto di un intervento
    const log = [];
    const board = buildBoard(level, id => { selected = id; message = null; render(); board.button(id).focus(); });
    const panel = el('div', { class: 'panel' });
    const logList = el('ol', { class: 'log', 'aria-live': 'polite' });

    const act = action => {
      run = playTurn(level, run, action);
      const did = !action ? fill(t.did.none, { n: run.turn })
        : action.type === 'patch' ? fill(t.did.patch, { n: run.turn, node: name(action.id) })
          : fill(t.did.cut, { n: run.turn, link: linkLabel(level, action.id) });
      const spread = run.newly.length ? fill(t.spread, { nodes: run.newly.map(name).join(', ') }) : t.noSpread;
      log.push(`${did} ${spread}`);
      message = null;
      render();
      mark();
      // il focus resta nella finestra: sul pulsante principale del pannello, o sul nodo scelto
      (panel.querySelector('.primary') ?? (selected ? board.button(selected) : root)).focus();
    };
    // Intervento rifiutato: messaggio della specifica, il focus torna sul nodo scelto.
    const refuse = why => { message = t.reject[why]; render(); board.button(selected).focus(); };
    const tryPatch = id => {
      const why = checkPatch(level, run, id);
      if (why === 'ok') act({ type: 'patch', id }); else refuse(why);
    };
    const tryCut = id => {
      const why = checkCut(level, run, id);
      if (why === 'ok') act({ type: 'cut', id }); else refuse(why);
    };

    function render() {
      board.update(run, selected);
      const left = level.budget - run.used;
      const top = started
        ? [el('p', { class: 'turn' }, `${fill(t.turn, { n: run.turn + 1 })} · ${fill(t.budget, { n: left, max: level.budget })}`)]
        : [el('h4', {}, t.observeTitle),
          el('p', { class: 'note' }, fill(t.observeInfo, {
            infected: level.nodes.filter(n => n.start === 'infected').map(n => name(n.id)).join(', '),
            budget: level.budget,
          }))];
      let detail;
      if (!selected) detail = [el('p', { class: 'note' }, t.selectHelp)];
      else {
        const s = status(level, run, selected);
        const canAct = started && !run.over;
        detail = [
          el('h4', { class: 'selected' }, el('span', { class: `chip ${s}` }, icon(s)), `${name(selected)}: ${t.state[s]}`),
          ...(canAct ? [button(t.patch, () => tryPatch(selected), { class: 'tool' })] : []),
          el('p', { class: 'note' }, fill(t.linksTitle, { node: name(selected) })),
          el('ul', { class: 'links' }, ...linksOf(level, selected).map(id => {
            const isCut = run.cut.includes(id);
            return el('li', {},
              el('span', {}, `${linkLabel(level, id)} · ${isCut ? '✂ ' : ''}${t.linkState[isCut ? 'cut' : 'active']}`),
              ...(canAct && !isCut ? [button(fill(t.isolate, { link: linkLabel(level, id) }), () => tryCut(id), { class: 'tool' })] : []));
          })),
        ];
      }
      const guide = lt.guide && (!started ? lt.guide.observe : run.turn === 0 ? lt.guide.play : run.over ? null : lt.guide.afterTurn);
      let footer;
      if (!started) {
        footer = [actions(button(t.start, () => { started = true; stepEl.textContent = t.steps.play; render(); mark(); panel.querySelector('.primary')?.focus(); }, { class: 'primary' }),
          button(t.backToLevels, levels))];
      } else if (run.over) {
        footer = [el('p', { class: run.lost ? 'ko' : 'ok' }, `${run.lost ? '✗' : '✓'} ${run.lost ? t.lost : t.won}`),
          actions(button(t.steps.result, () => result(i, run), { class: 'primary' }))];
      } else {
        footer = [
          ...(left === 0 ? [el('p', { class: 'note' }, t.noBudget)] : []),
          actions(button(t.advance, () => act(null), { class: 'primary' })),
        ];
      }
      logList.replaceChildren(...log.map(line => el('li', {}, line)));
      // il pulsante principale (Avvia, Avanza turno, Risultato) subito in alto: sullo smartphone non si deve scorrere
      panel.replaceChildren(
        ...top,
        ...footer,
        ...(message ? [el('p', { class: 'ko', role: 'alert' }, `✗ ${message}`)] : []),
        ...(guide ? [techSay(guide)] : []),
        el('div', { class: 'detail' }, ...detail),
        ...(log.length ? [logList] : []));
      logList.scrollTop = logList.scrollHeight;   // si vede sempre l'ultimo turno
    }

    screen('observe',
      el('h4', {}, fill(t.levelName, { n: i + 1, name: lt.name })),
      el('p', { class: 'note' }, lt.concept),
      el('div', { class: 'play' }, el('div', { class: 'board-wrap' }, board.node, legend()), panel));
    render();
  }

  // ----- risultato del livello -----
  function result(i, run) {
    const level = LEVELS[i];
    const lt = t.levels[i];
    const got = starsFor(level, run);
    const record = got > best[i];
    best = keepBest(best, i, got);
    const board = buildBoard(level);
    board.update({ ...run, newly: [] }, null);
    if (run.lost) {
      screen('result',
        el('h4', {}, fill(t.levelName, { n: i + 1, name: lt.name })),
        el('p', { class: 'ko' }, `✗ ${t.lost}`),
        techSay(lt.hint),
        el('div', { class: 'board-small' }, board.node),
        actions(button(t.retry, () => runLevel(i), { class: 'primary' }), button(t.backToLevels, levels)));
      return;
    }
    screen('result',
      el('h4', {}, fill(t.levelName, { n: i + 1, name: lt.name })),
      el('p', { class: 'ok' }, `✓ ${t.won}`),
      el('p', { class: 'big' }, stars(got)),
      ...(record ? [el('p', { class: 'ok' }, t.newBest)] : []),
      el('ul', { class: 'criteria' }, ...lt.criteria.map((c, k) =>
        el('li', { class: k < got ? 'ok' : 'miss' }, `${k < got ? '★' : '☆'} ${c}`))),
      el('p', { class: 'note' }, fill(t.infectedCount, { n: run.infected.length })),
      el('div', { class: 'board-small' }, board.node),
      actions(button(t.backToLevels, levels, { class: 'primary' }), button(t.retry, () => runLevel(i))));
  }

  // ----- fase 4: il recupero. L'ufficio della fase 1, in rovina: si isola, si formatta e si aggiorna il proprio computer -----
  // L'ordine dei passi è in logic.js (RECOVERY_STEPS): ogni passo concluso passa al successivo.
  const recovery = () => {
    phase(4);
    const R = t.rec;
    let state = newRecovery(OFFICE.net, 'mine');
    const max = state.left.length;
    const cutId = id => `cut-${id}`;
    const targets = [
      ...deskIds.map(id => ({ id, ...RECOVERY.desks[id], kind: id === 'mine' ? 'mine' : 'desk', label: O.names[id], art: FURN.ruindesk(RECOVERY.desks[id].w * T, id === 'mine') })),
      { id: 'netbox', ...RECOVERY.netbox, kind: 'netbox', label: O.names.netbox, art: FURN.rack(RECOVERY.netbox.w * T, RECOVERY.netbox.h * T) },
      ...cablesOf(OFFICE.net, 'mine').map(id => ({ id: cutId(id), ...RECOVERY.cuts[id], kind: 'cut', label: R.cuts[id], art: FURN.cut(RECOVERY.cuts[id]) })),
      { id: 'tech', ...RECOVERY.tech, kind: 'tech', label: t.techName, art: `<svg y="-16" width="48" height="64" viewBox="0 0 48 64" class="f-down">${TECH}</svg>` },
    ];
    const s = explore({ map: { ...RECOVERY, ruin: 'office' }, targets, place: t.places.recovery, onUse: id => use(id) });
    const OLD_PC = ART(FURN.ruindesk(96, true), '0 -8 96 56'), TECH_ART = ART(TECH, '0 0 48 64');

    // Un pannello alla volta: open() chiude il precedente. I pulsanti sono button(): ignorano i doppi clic.
    let close = null;
    const shut = () => { close?.(); close = null; };
    const open = (from, label, art, ...nodes) => {
      shut();
      close = s.sheet({ label, from }, head(art, label), ...nodes);
      mark();
    };
    const end = (...buttons) => el('div', { class: 'actions end' }, ...buttons);
    const go = (text, fn) => button(text, fn, { class: 'primary' });
    const note = (id, label, art, text) => open(id, label, art, el('p', {}, rich(text)), end(go(t.goOn, shut)));
    const done = step => { state = completeStep(state, step); refresh(); };
    const ask = (step, key, next) => open('mine', R.question, TECH_ART, ...quiz({
      question: t.questions[key].q, options: t.questions[key].options, explain: t.questions[key].explain,
      isRight: i => isRight(key, i), nextLabel: t.goOn, next: () => { done(step); next(); },
    }));
    // formattazione e patch: barra di avanzamento, poi il risultato e Continua
    const work = (label, during, after, step, next) => {
      const fillBar = el('span', {});
      const bar = el('div', { class: 'work', role: 'progressbar', 'aria-label': during, 'aria-valuemin': '0', 'aria-valuemax': '100' }, fillBar);
      const text = el('p', { role: 'status' }, during), pct = el('b', { 'aria-hidden': 'true' });
      const foot = end();
      open('mine', label, OLD_PC, text, el('div', { class: 'workrow' }, bar, pct), foot);
      const tick = n => {
        bar.setAttribute('aria-valuenow', String(n));
        fillBar.style.width = pct.textContent = `${n}%`;
        if (n < 100) { wait(TUNE.workMs / 20, () => tick(n + 5)); return; }
        text.replaceWith(msg('good', after));
        done(step);
        const b = go(t.goOn, next);
        foot.append(b);
        mark();
        b.focus();
      };
      tick(still() ? 100 : 0);
    };

    const isolated = () => open('mine', R.isolatedTitle, ART(`<g transform="translate(24 24)">${FURN.cut({ w: 0, vertical: false })}</g>`, '0 4 48 48'),
      msg('good', R.isolated), end(go(t.goOn, () => ask('askWorm', 'worm', shut))));
    const formatSheet = () => open('mine', R.formatTitle, OLD_PC, el('p', {}, rich(R.formatWhy)), msg('warn', ...rich(R.formatWarn)),
      end(button(t.closePanel, shut, { class: 'ghost' }), go(R.format, () => work(R.formatTitle, R.formatting, R.formatted, 'format', shut))));
    const patchSheet = () => open('mine', R.patchTitle, ART(USB, '0 0 48 48'), el('p', {}, rich(R.patchWhy)),
      end(button(t.closePanel, shut, { class: 'ghost' }), go(R.patch, () => work(R.patchTitle, R.patching, R.patched, 'patch', () => ask('askUpdate', 'update', notice)))));
    // avviso: la stessa operazione per ogni dispositivo infetto
    const notice = () => open('mine', R.noticeTitle, ART(BADGE.safe, '-16 -16 32 32'), el('p', {}, rich(R.notice)),
      el('ol', { class: 'steps3' }, R.noticeSteps.map((x, i) => el('li', {}, el('b', { 'aria-hidden': 'true' }, String(i + 1)), x))),
      msg('warn', R.noticeWarn), end(go(t.goOn, recap)));

    const use = id => {
      const { step } = state;
      if (id.startsWith('cut-')) {
        const other = id.slice(4);
        if (!state.left.includes(other)) return note(id, t.linkState.cut, ART(FURN.cut({ w: 1, vertical: true }), '0 0 48 48'), R.cutDone);
        state = cutCable(state, other);
        refresh();
        if (state.step === 'askWorm') isolated();
        return;
      }
      if (id === 'tech') {
        if (step !== 'stick') return note(id, t.techName, TECH_ART, R.talk[step === 'cut' ? 'cut' : step === 'patch' ? 'patch' : 'mine']);
        open(id, R.stickTitle, TECH_ART, el('p', {}, rich(R.stick)), end(go(R.takeStick, () => { done('stick'); shut(); })));
        return;
      }
      if (id === 'netbox') return note(id, O.names.netbox, ART(FURN.rack(96, 96), '0 0 96 96'), R.netbox);
      if (id !== 'mine') return note(id, O.names[id], ART(FURN.ruindesk(96, false), '0 -8 96 56'), R.infected);
      if (step === 'cut') return note(id, O.names.mine, OLD_PC, R.notYet);
      if (step === 'stick') return note(id, O.names.mine, OLD_PC, R.empty);
      if (step === 'askWorm') return isolated();
      if (step === 'askPatch') return ask('askPatch', 'patch', formatSheet);
      if (step === 'format') return formatSheet();
      if (step === 'patch') return patchSheet();
      return step === 'askUpdate' ? ask('askUpdate', 'update', notice) : notice();
    };

    const goalOf = { cut: 'cut', askWorm: 'mine', askPatch: 'mine', format: 'mine', stick: 'stick', patch: 'patch', askUpdate: 'patch', done: 'done' };
    const refresh = () => {
      const { step, left } = state;
      s.setGoal(fill(R.goals[goalOf[step]], { n: max - left.length, max }));
      for (const [a, b] of OFFICE.net) {
        const other = a === 'mine' ? b : b === 'mine' ? a : null;
        s.w.cable(a, b, other && !left.includes(other) ? 'cut' : 'hot');
        if (other) s.w.cls(cutId(other), 'gone', !left.includes(other));
      }
      const clean = ['stick', 'patch', 'askUpdate', 'done'].includes(step), safe = ['askUpdate', 'done'].includes(step);
      for (const id of [...deskIds, 'netbox']) {
        const mine = id === 'mine';
        s.w.badge(id, !mine || !clean ? 'worm' : safe ? 'safe' : null);
        s.w.cls(id, 'inf', !mine || !clean);
      }
      s.w.cls('mine', 'clean', clean);
      s.w.cls('mine', 'safe', safe);
      s.w.mark(step === 'cut' ? left.map(cutId) : step === 'stick' ? 'tech' : 'mine');
    };
    refresh();
    open(null, R.introTitle, TECH_ART, el('p', {}, rich(R.intro)), el('p', {}, rich(R.introFirst)), end(go(R.begin, shut)));
  };

  // ----- riquadri riassuntivi -----
  const recap = () => {
    phase(4);
    show(el('div', { class: 'cover' }, el('div', { class: 'intro' }, title(t.recapTitle),
      el('ol', { class: 'recap' }, t.recap.map((c, i) => el('li', {}, pic([ICON.worm, ART(BADGE.safe, '-16 -16 32 32'), ICON.good][i], 'art'),
        el('h4', {}, c.h), c.p.map(x => el('p', {}, rich(x)))))),
      el('div', { class: 'actions end' }, btn(t.finish, ending, 'primary')))));
  };

  // ----- conclusione -----
  const ending = () => show(el('div', { class: 'cover' }, el('div', { class: 'intro' },
    el('div', { class: 'medal' },
      svg('svg', { viewBox: '0 0 80 100', role: 'img', 'aria-label': t.medalLabel },
        svg('path', { class: 'ribbon', d: 'M22 0 L40 34 L58 0 Z' }),
        svg('circle', { class: 'disc', cx: 40, cy: 62, r: 30 }),
        svg('circle', { class: 'disc-in', cx: 40, cy: 62, r: 22 }),
        svg('path', { class: 'shield', d: 'M40 46 L52 51 V61 C52 69 47 74 40 77 C33 74 28 69 28 61 V51 Z' })),
      title(t.medal)),
    techSay(t.endNpc, 'relieved'),
    el('p', { class: 'note' }, t.yourStars),
    el('ul', { class: 'criteria' }, ...LEVELS.map((_, i) =>
      el('li', {}, `${fill(t.levelName, { n: i + 1, name: t.levels[i].name })}: `, stars(best[i])))),
    el('div', { class: 'actions end' }, btn(t.close, () => finish(true), 'primary')))));

  intro();
}
