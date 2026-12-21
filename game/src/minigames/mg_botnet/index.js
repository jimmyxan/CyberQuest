// Finestra dell'attività mg_botnet. Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
// A tutto schermo: il giocatore si muove nella casa e nella centrale (mondi a caselle disegnati in SVG)
// e interagisce con dispositivi e postazioni. Quattro fasi: casa connessa, la botnet cresce, la centrale,
// rimettere in sicurezza la casa. Regole in logic.js, dati e mappe in data.js, testi in texts.js.
import texts from './texts.js';
import { TUNE, DEVICES, SAFE, ITEMS, FIX_DEVICES, HOUSES, TRAFFIC, ANALYSIS, TOOLS, FUNCTIONS, HOUSE, CONTROL, TOWN } from './data.js';
import { allAnswered, countFalseSafe, countFalseRisk, spread, isRight, isAnomalous, checkSelection, checkMatch, checkFix, isComplete,
  makeGrid, isFree, touches, findPath, nearTarget, faceTo } from './logic.js';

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

// ---------- aiuti comuni alle attività (copiati da mg_adware: la guida vieta di condividerli) ----------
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
const fill = (s, v = {}) => s.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
const btn = (text, onclick, cls, attrs = {}) => el('button', { type: 'button', class: cls, onclick, ...attrs }, text);
const rich = s => s.split('*').map((x, i) => (i % 2 ? el('em', {}, x) : x));   // *parola* = evidenziata
const svg = (inner, box = '0 0 24 24') => `<svg viewBox="${box}" aria-hidden="true">${inner}</svg>`;
const pic = (inner, cls = 'ic') => el('span', { class: cls, html: inner });
const num = (n, lang) => n.toLocaleString(lang === 'en' ? 'en-GB' : 'it-IT');
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);   // testi dentro i disegni SVG
const NS = 'http://www.w3.org/2000/svg';
function sv(tag, attrs = {}, html = '') {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
  if (html) e.innerHTML = html;
  return e;
}

// ---------- disegni (nessun testo da tradurre) ----------
const T = 48;   // lato di una casella nei disegni dei mondi (unità SVG, non pixel)
const ICON = {
  net: svg('<path d="M5 12 12 5l7 7-7 7zM5 12h14M12 5v14" fill="none" stroke="#fca5a5" stroke-width="1.6"/><circle cx="12" cy="12" r="2.6" fill="#ef4444" stroke="#07090b"/><circle cx="5" cy="12" r="2.4" fill="#8bf5a6"/><circle cx="19" cy="12" r="2.4" fill="#8bf5a6"/><circle cx="12" cy="5" r="2.4" fill="#8bf5a6"/><circle cx="12" cy="19" r="2.4" fill="#8bf5a6"/>'),
  good: svg('<circle cx="12" cy="12" r="10.5" fill="#15803d"/><path d="m6.5 12.5 3.8 3.8L17.5 8.5" fill="none" stroke="#fff" stroke-width="2.8"/>'),
  bad: svg('<circle cx="12" cy="12" r="10.5" fill="#b91c1c"/><path d="m7.5 7.5 9 9m0-9-9 9" stroke="#fff" stroke-width="2.8"/>'),
  warn: svg('<path d="M12 2 23 21.5H1z" fill="#facc15" stroke="#713f12"/><path d="M12 9v6M12 17v2" stroke="#1f1300" stroke-width="2.6"/>'),
  shield: svg('<path d="M12 1.5 21 5v6.5c0 5.5-4 9-9 11-5-2-9-5.5-9-11V5z" fill="#15803d" stroke="#052e16"/><path d="M12 1.5V22.5c-5-2-9-5.5-9-11V5z" fill="#22c55e"/><path d="m7.5 12 3.2 3.2L17 8.8" fill="none" stroke="#fff" stroke-width="2.4"/>'),
  bell: svg('<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4z" fill="#fde68a" stroke="#1f2937" stroke-width="1.5"/><path d="M10 21h4" stroke="#1f2937" stroke-width="2"/>'),
};
const BUG = '<path d="M12 7V4M8 9 5 6M16 9l3-3M6 13H3M18 13h3M7 17l-3 3M17 17l3 3" stroke="#450a0a" stroke-width="2"/><ellipse cx="12" cy="13.5" rx="6" ry="6.5" fill="#ef4444" stroke="#450a0a" stroke-width="1.5"/><path d="M12 8v12M7 13h10" stroke="#450a0a" stroke-width="1.2"/>';
// I dispositivi della casa. .mv = parte che si muove piano: il dispositivo "funziona" (style.css).
const DEV = {
  router: '<rect x="6" y="26" width="36" height="12" rx="2" fill="#e2e8f0" stroke="#0f172a" stroke-width="2"/><path d="M12 26 9 9M36 26l3-17" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round"/><circle class="mv" cx="14" cy="32" r="2.2" fill="#22c55e"/><circle cx="21" cy="32" r="2.2" fill="#22c55e"/><circle cx="28" cy="32" r="2.2" fill="#f59e0b"/>',
  webcam: '<circle cx="24" cy="18" r="12" fill="#f8fafc" stroke="#0f172a" stroke-width="2"/><circle cx="24" cy="18" r="6" fill="#1e293b"/><circle cx="26" cy="16" r="2" fill="#7dd3fc"/><circle class="mv" cx="35" cy="9" r="2" fill="#ef4444"/><path d="M24 30v6" stroke="#0f172a" stroke-width="2.5"/><path d="M14 43h20l-3-7H17z" fill="#94a3b8" stroke="#0f172a" stroke-width="2"/>',
  tv: '<rect x="4" y="8" width="40" height="26" rx="2" fill="#0f172a"/><rect class="mv tvs" x="7" y="11" width="34" height="20" fill="#38bdf8"/><path d="M7 26l9-7 6 5 7-8 12 10v5H7z" fill="#22c55e"/><circle cx="34" cy="16" r="3" fill="#fde047"/><path d="M17 41h14M24 34v7" stroke="#0f172a" stroke-width="2.5"/>',
  fridge: '<rect x="12" y="4" width="24" height="40" rx="3" fill="#f1f5f9" stroke="#0f172a" stroke-width="2"/><path d="M12 18h24M16 9v6M16 22v10" stroke="#0f172a" stroke-width="2"/><rect x="23" y="22" width="10" height="7" rx="1" fill="#0f172a"/><path class="mv" d="M25 25.5h6" stroke="#22c55e" stroke-width="2"/>',
  babymonitor: '<path d="M29 13l4-9" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round"/><rect x="12" y="12" width="24" height="31" rx="5" fill="#fde68a" stroke="#0f172a" stroke-width="2"/><rect x="16" y="16" width="16" height="12" rx="1" fill="#0f172a"/><circle class="mv" cx="24" cy="22" r="3.2" fill="#fef3c7"/><path d="M18 34h12M18 38h12" stroke="#92400e" stroke-width="2"/>',
  printer: '<path d="M14 5h20v13H14z" fill="#fff" stroke="#0f172a" stroke-width="2"/><rect x="6" y="18" width="36" height="16" rx="2" fill="#cbd5e1" stroke="#0f172a" stroke-width="2"/><g class="mv"><path d="M14 30h20v13H14z" fill="#fff" stroke="#0f172a" stroke-width="2"/><path d="M18 35h12M18 39h8" stroke="#64748b" stroke-width="1.6"/></g><circle cx="36" cy="23" r="2" fill="#22c55e"/>',
  phone: '<rect x="14" y="4" width="20" height="40" rx="3" fill="#1e293b"/><rect x="16" y="8" width="16" height="30" fill="#7dd3fc"/><rect class="mv" x="18" y="11" width="12" height="7" rx="1" fill="#fff"/><path d="M19 23h10M19 27h8M19 31h9" stroke="#0c4a6e" stroke-width="1.6"/>',
  bulb: '<circle class="mv glow" cx="24" cy="18" r="17" fill="#fde047" opacity=".35"/><path d="M24 6a11 11 0 0 0-6 20c1 1 2 3 2 5h8c0-2 1-4 2-5A11 11 0 0 0 24 6z" fill="#fde047" stroke="#0f172a" stroke-width="2"/><path d="M20 35h8M20 39h8M22 43h4" stroke="#0f172a" stroke-width="2.4"/>',
  // fornelli: non è un dispositivo connesso (data.js, SAFE). Piano cottura nero con 4 fuochi, una fiamma accesa e le manopole.
  stove: '<rect x="4" y="6" width="40" height="38" rx="3" fill="#e2e8f0" stroke="#0f172a" stroke-width="2"/><rect x="6" y="8" width="36" height="25" rx="2" fill="#1f2937"/>'
    + [[15, 15], [33, 15], [15, 26], [33, 26]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#475569" stroke="#0b1220" stroke-width="1.5"/>`).join('')
    + '<circle class="mv" cx="15" cy="15" r="3.4" fill="none" stroke="#60a5fa" stroke-width="2"/>'
    + [11, 19, 29, 37].map(x => `<circle cx="${x}" cy="38.5" r="2.6" fill="#334155" stroke="#0f172a"/>`).join(''),
};
// Nel mondo alcuni dispositivi hanno forma diversa: TV larga 2 caselle, frigorifero alto 2, lampada a stelo.
const WORLD_DEV = {
  tv: ['0 0 96 48', '<rect x="6" y="2" width="84" height="40" rx="3" fill="#0f172a"/><rect class="mv tvs" x="10" y="6" width="76" height="30" fill="#38bdf8"/><path d="M10 30l18-12 12 8 16-14 30 22v2H10z" fill="#22c55e"/><circle cx="72" cy="14" r="5" fill="#fde047"/>'],
  fridge: ['0 0 48 96', '<rect x="5" y="2" width="38" height="90" rx="5" fill="#f1f5f9" stroke="#0f172a" stroke-width="2.5"/><path d="M5 34h38M11 12v14M11 42v22" stroke="#0f172a" stroke-width="2.5"/><rect x="22" y="44" width="16" height="11" rx="2" fill="#0f172a"/><path class="mv" d="M25 49.5h10" stroke="#22c55e" stroke-width="2.4"/>'],
  bulb: ['0 0 48 48', '<circle class="mv glow" cx="24" cy="12" r="20" fill="#fde047" opacity=".4"/><path d="M14 18 24 2l10 16z" fill="#fef3c7" stroke="#0f172a" stroke-width="2"/><circle cx="24" cy="16" r="4" fill="#fde047"/><path d="M24 18v24" stroke="#0f172a" stroke-width="3"/><ellipse cx="24" cy="43" rx="9" ry="3.5" fill="#334155"/>'],
};
const BASE = {
  shelf: (w, h) => `<rect x="2" y="${h - 14}" width="${w - 4}" height="8" rx="2" fill="#8b5e34" stroke="#4a2f17" stroke-width="2"/>`,
  stand: (w, h) => `<rect x="2" y="${h - 12}" width="${w - 4}" height="12" rx="3" fill="#7a4f2c" stroke="#3f2614" stroke-width="2"/>`,
  side: (w, h) => `<ellipse cx="${w / 2}" cy="${h - 10}" rx="${w / 2 - 4}" ry="9" fill="#9a6a3e" stroke="#4a2f17" stroke-width="2"/>`,
  none: () => '',
};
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
// Responsabile sopravvissuto (come il tecnico di mg_worm): cappuccio, cuffie, giacca con le toppe.
// Volto preoccupato (sopracciglia in giù, bocca all'ingiù) finché c'è l'attacco, sollevato alla fine.
const SURVIVOR_GEAR = '<path d="M8.5 27C6 12 13 3 24 3s18 9 15.5 24" fill="none" stroke="#56643a" stroke-width="6" stroke-linecap="round"/>'
  + '<path d="M11 17C11 7 17 3.5 24 3.5S37 7 37 17" fill="none" stroke="#1f2937" stroke-width="3"/><rect x="5" y="15" width="7" height="11" rx="3" fill="#334155" stroke="#0f172a" stroke-width="1.5"/><rect x="36" y="15" width="7" height="11" rx="3" fill="#334155" stroke="#0f172a" stroke-width="1.5"/>'
  + '<rect x="14" y="36" width="7" height="6" rx="1" fill="#8a5a2b" stroke="#3b2414" stroke-dasharray="2 1.5"/><rect x="27" y="33" width="6" height="5" rx="1" fill="#6b7c3a" stroke="#2c3518" stroke-dasharray="2 1.5"/><path d="M12 31l24 14" stroke="#3b2414" stroke-width="2.5"/>';
const BROWS = { worried: '<g class="f f-down"><path d="M16 15.5l5 2M32 15.5l-5 2" stroke="#14202f" stroke-width="1.8"/></g>', relieved: '<g class="f f-down"><path d="M16 16.5q3-2 5 0M27 16.5q2-2 5 0" stroke="#14202f" stroke-width="1.6" fill="none"/></g>' };
const BOSS_MOOD = {
  worried: PERSON('#5c6b3c', '#3b2a1e', SURVIVOR_GEAR + BROWS.worried, 'M20.5 28.5q3.5-3 7 0'),
  relieved: PERSON('#5c6b3c', '#3b2a1e', SURVIVOR_GEAR + BROWS.relieved, 'M20.5 26.5q3.5 3.5 7 0'),
};
const BOSS = BOSS_MOOD.worried;
// Arredi (w, h in unità SVG).
const FURN = {
  wall: (w, h) => `<rect width="${w}" height="${h}" fill="#4a3728"/><rect x="5" width="${w - 10}" height="${h - 22}" fill="#6b5040"/><rect x="5" y="${h - 22}" width="${w - 10}" height="14" fill="url(#mgb-paper)"/><rect x="5" y="${h - 10}" width="${w - 10}" height="5" fill="#a88f72"/>`,
  counter: w => `<rect y="2" width="${w}" height="42" rx="3" fill="#dfe6ea" stroke="#64748b" stroke-width="2"/><rect y="36" width="${w}" height="8" rx="2" fill="#b8c4cc"/><rect x="10" y="9" width="40" height="24" rx="6" fill="#94a3b8" stroke="#475569" stroke-width="2"/><path d="M30 9v-6" stroke="#475569" stroke-width="3"/><rect x="62" y="12" width="30" height="20" rx="3" fill="#d4a373" stroke="#8b5e34" stroke-width="2"/><circle cx="72" cy="22" r="4" fill="#ef4444"/><circle cx="82" cy="20" r="4" fill="#84cc16"/>`,
  table: w => `${[[-2, 10], [w - 10, 10]].map(([x, y]) => `<rect x="${x}" y="${y}" width="12" height="28" rx="4" fill="#c08457" stroke="#4a2f17" stroke-width="2"/>`).join('')}<rect x="8" y="6" width="${w - 16}" height="36" rx="8" fill="#9a6a3e" stroke="#4a2f17" stroke-width="2"/><rect x="14" y="10" width="${w - 28}" height="6" rx="3" fill="#b58050"/><circle cx="${w / 2 - 16}" cy="25" r="7" fill="#fff" stroke="#94a3b8"/><circle cx="${w / 2 + 16}" cy="25" r="7" fill="#fff" stroke="#94a3b8"/><circle cx="${w / 2}" cy="24" r="5" fill="#f59e0b"/>`,
  plant: () => '<ellipse cx="24" cy="44" rx="13" ry="3" fill="rgba(0,0,0,.25)"/><path d="M14 30h20l-3 15H17z" fill="#c2662d" stroke="#4a2f17" stroke-width="2"/><rect x="12" y="28" width="24" height="5" rx="2" fill="#d9773a" stroke="#4a2f17" stroke-width="1.5"/><circle cx="24" cy="16" r="11" fill="#16a34a" stroke="#14532d" stroke-width="2"/><circle cx="14" cy="23" r="7" fill="#22c55e" stroke="#14532d" stroke-width="2"/><circle cx="34" cy="23" r="7" fill="#22c55e" stroke="#14532d" stroke-width="2"/><circle cx="20" cy="12" r="3.5" fill="#4ade80"/>',
  shelf: () => '<rect x="2" y="30" width="44" height="8" rx="2" fill="#8b5e34" stroke="#4a2f17" stroke-width="2"/><rect x="6" y="12" width="7" height="18" fill="#ef4444" stroke="#7f1d1d"/><rect x="14" y="9" width="7" height="21" fill="#3b82f6" stroke="#1e3a8a"/><rect x="22" y="14" width="7" height="16" fill="#f59e0b" stroke="#78350f"/><rect x="32" y="15" width="10" height="13" rx="1" fill="#fef3c7" stroke="#8b5e34" stroke-width="2"/><circle cx="37" cy="21" r="3" fill="#60a5fa"/>',
  coffee: w => `<rect x="6" y="8" width="${w - 12}" height="32" rx="10" fill="#7a4f2c" stroke="#3f2614" stroke-width="2"/><rect x="12" y="12" width="${w - 24}" height="6" rx="3" fill="#94623a"/><rect x="${w / 2 - 24}" y="17" width="22" height="15" rx="2" fill="#fef3c7" stroke="#d6c39a" transform="rotate(-8 ${w / 2} 23)"/><circle cx="${w / 2 + 16}" cy="25" r="7" fill="#fff" stroke="#94a3b8" stroke-width="2"/><circle cx="${w / 2 + 16}" cy="25" r="4" fill="#7c4a24"/>`,
  sofa: w => `<rect x="2" y="4" width="${w - 4}" height="42" rx="12" fill="#4f6bd8" stroke="#1e2a6b" stroke-width="2.5"/><rect x="18" y="8" width="${w / 2 - 20}" height="20" rx="7" fill="#6782e6"/><rect x="${w / 2 + 2}" y="8" width="${w / 2 - 20}" height="20" rx="7" fill="#6782e6"/><rect x="2" y="30" width="${w - 4}" height="16" rx="8" fill="#3b54b8" stroke="#1e2a6b" stroke-width="2"/><rect x="2" y="4" width="14" height="42" rx="7" fill="#3b54b8" stroke="#1e2a6b" stroke-width="2"/><rect x="${w - 16}" y="4" width="14" height="42" rx="7" fill="#3b54b8" stroke="#1e2a6b" stroke-width="2"/><rect x="26" y="12" width="18" height="14" rx="4" fill="#facc15" stroke="#a16207" transform="rotate(-10 35 19)"/>`,
  armchair: () => '<rect x="3" y="6" width="42" height="40" rx="12" fill="#b45f8a" stroke="#5b1d3f" stroke-width="2.5"/><rect x="3" y="30" width="42" height="16" rx="8" fill="#9b4a74"/><path d="M14 40c0-10 4-14 10-14s10 4 10 14z" fill="#7c3aed" stroke="#3b0764" stroke-width="1.5"/><path d="M17 38h14" stroke="#c4b5fd" stroke-width="2" stroke-dasharray="3 2"/><circle cx="24" cy="18" r="9" fill="#f0c4a0" stroke="#5b3a29" stroke-width="1.5"/><path d="M15 16c0-7 4-10 9-10s9 3 9 10c-2-3-5-4-9-4s-7 1-9 4z" fill="#d1d5db" stroke="#6b7280"/><circle cx="24" cy="6" r="4" fill="#d1d5db" stroke="#6b7280"/><circle cx="20" cy="19" r="2.6" fill="none" stroke="#1f2937" stroke-width="1.2"/><circle cx="28" cy="19" r="2.6" fill="none" stroke="#1f2937" stroke-width="1.2"/><path d="M21.5 23q2.5 1.5 5 0" stroke="#5b3a29" stroke-width="1.2" fill="none"/>',
  crib: w => `<rect x="4" y="4" width="${w - 8}" height="${w - 8}" rx="6" fill="#fff" stroke="#94a3b8" stroke-width="3"/><rect x="12" y="12" width="${w - 24}" height="${w - 24}" rx="6" fill="#fbcfe8"/><path d="M12 ${w / 2}h${w - 24}M12 ${w / 2 + 14}h${w - 24}" stroke="#f9a8d4" stroke-width="4"/><circle cx="${w / 2}" cy="26" r="9" fill="#fde68a" stroke="#ca8a04" stroke-width="1.5"/><path d="M${w / 2 - 24} 8h48" stroke="#94a3b8" stroke-width="2"/>${[-18, 0, 18].map(d => `<path d="M${w / 2 + d} 8v6" stroke="#94a3b8"/><circle cx="${w / 2 + d}" cy="17" r="4" fill="${['#f87171', '#60a5fa', '#facc15'][(d + 18) / 18]}"/>`).join('')}`,
  desk: w => `<rect x="2" y="4" width="${w - 4}" height="34" rx="4" fill="#8b6b4a" stroke="#4a2f17" stroke-width="2"/><rect x="${w / 2 - 22}" y="8" width="44" height="22" rx="2" fill="#cbd5e1" stroke="#334155" stroke-width="2"/><rect x="${w / 2 - 18}" y="11" width="36" height="14" fill="#1e3a8a"/><path d="M${w / 2 - 14} 15h20M${w / 2 - 14} 20h14" stroke="#93c5fd" stroke-width="2"/><circle cx="${w - 22}" cy="20" r="6" fill="#fff" stroke="#94a3b8"/><path d="M16 26 24 12l4 2" stroke="#334155" stroke-width="3" fill="none"/><circle cx="28" cy="14" r="5" fill="#fde047" stroke="#334155"/><rect x="${w / 2 - 12}" y="38" width="24" height="10" rx="5" fill="#475569" stroke="#0f172a" stroke-width="2"/>`,
  // rifugio (fase 4): casse di legno impilate e una branda da campo con la coperta
  crates: w => `<rect x="3" y="14" width="${w - 6}" height="30" rx="2" fill="#a4723f" stroke="#4a2f17" stroke-width="2"/><path d="M3 29h${w - 6}M${w / 2} 14v30M6 17l${w - 12} 24" stroke="#6e4823" stroke-width="2"/><rect x="9" y="0" width="${w - 20}" height="16" rx="2" fill="#b98550" stroke="#4a2f17" stroke-width="2"/><path d="M9 8h${w - 20}" stroke="#6e4823" stroke-width="2"/>`,
  cot: w => `<rect x="4" y="10" width="${w - 8}" height="28" rx="4" fill="#5c6b3c" stroke="#2c3518" stroke-width="2"/><rect x="8" y="13" width="26" height="22" rx="6" fill="#d6d3c4" stroke="#8a8677"/><path d="M40 12h${w - 50}v24H40z" fill="#8a5a2b" opacity=".85"/><path d="M48 14v20M60 14v20M72 14v20" stroke="#6e4823" stroke-width="2"/><path d="M8 40v6M${w - 8} 40v6" stroke="#2c3518" stroke-width="3"/>`,
  // armadio rack arrugginito, con muschio alla base. Le spie (.rled) cambiano colore con lo stato della centrale (style.css):
  // rosse durante l'attacco, gialle dopo l'analisi, verdi a contromisure attive.
  rack: (w, h) => `<rect x="4" y="2" width="${w - 8}" height="${h - 4}" rx="3" fill="#3a2c22" stroke="#120c08" stroke-width="2"/><rect x="4" y="2" width="${w - 8}" height="6" fill="#7c4a26"/><path d="M6 ${h * 0.3}q4 10 0 22M${w - 7} ${h * 0.55}q-3 8 0 16" stroke="#8a4f22" stroke-width="3" opacity=".8"/>${Array.from({ length: Math.floor(h / 16) - 1 }, (_, i) => `<rect x="9" y="${12 + i * 16}" width="${w - 18}" height="10" rx="1" fill="#241b15"/><circle class="rled" cx="15" cy="${17 + i * 16}" r="2.6"/><path d="M21 ${17 + i * 16}h${w - 34}" stroke="#4a3a2e" stroke-width="2"/>`).join('')}<ellipse cx="${w / 2}" cy="${h - 3}" rx="${w / 2}" ry="6" fill="#4d7c2f" opacity=".85"/><circle cx="8" cy="${h - 8}" r="5" fill="#5f9a3a"/>`,
  // postazione 1: .alarm lampeggia di rosso finché l'attacco è in corso (style.css, massimo 1 volta al secondo)
  screens: w => `<rect x="-4" y="-2" width="${w + 8}" height="48" rx="6" fill="#22d3ee" opacity=".12"/><rect x="2" y="2" width="${w - 4}" height="40" rx="3" fill="#0b1220" stroke="#000" stroke-width="2"/>${[0, 1, 2, 3].map(i => `<rect x="${8 + i * (w - 12) / 4}" y="8" width="${(w - 12) / 4 - 6}" height="28" fill="#0f2a3d"/><polyline class="${i === 2 ? 'mv' : ''}" points="${[0, 1, 2, 3, 4, 5].map(k => `${12 + i * (w - 12) / 4 + k * 7},${30 - ((i * 7 + k * 5) % 17)}`).join(' ')}" fill="none" stroke="${i === 2 ? '#f87171' : '#4ade80'}" stroke-width="2"/>`).join('')}<rect class="alarm" x="6" y="6" width="${w - 12}" height="32" rx="2"/>`,
  analysis: w => `<rect x="2" y="10" width="${w - 4}" height="32" rx="4" fill="#475569" stroke="#0f172a" stroke-width="2"/><rect x="2" y="10" width="${w - 4}" height="6" rx="3" fill="#64748b"/>${[0, 1].map(i => `<rect x="${w / 4 + i * w / 2 - 26}" y="0" width="52" height="30" rx="2" fill="#0f172a"/><rect x="${w / 4 + i * w / 2 - 22}" y="4" width="44" height="22" fill="#164e63"/><path d="M${w / 4 + i * w / 2 - 18} 10h30M${w / 4 + i * w / 2 - 18} 16h22M${w / 4 + i * w / 2 - 18} 22h26" stroke="#67e8f9" stroke-width="2"/><rect x="${w / 4 + i * w / 2 - 16}" y="33" width="32" height="7" rx="2" fill="#cbd5e1"/>`).join('')}`,
  console: w => `<rect x="2" y="4" width="${w - 4}" height="40" rx="6" fill="#334155" stroke="#0f172a" stroke-width="2"/><rect x="2" y="4" width="${w - 4}" height="6" rx="3" fill="#475569"/><rect x="10" y="12" width="${w / 2 - 20}" height="24" rx="3" fill="#052e16" stroke="#16a34a"/><path d="M${w / 4 - 8} 24l6 6 12-12" stroke="#4ade80" stroke-width="3" fill="none"/>${[0, 1, 2, 3].map(i => `<circle cx="${w / 2 + 14 + i * 20}" cy="18" r="6" fill="${['#ef4444', '#f59e0b', '#22c55e', '#38bdf8'][i]}" stroke="#0f172a"/><rect x="${w / 2 + 10 + i * 20}" y="28" width="8" height="10" rx="2" fill="#cbd5e1"/>`).join('')}`,
};
// Pavimenti, muri, luci. Gli id cominciano con mgb-: c'è un solo mondo alla volta nella pagina.
const DEFS = `<defs>
  <filter id="mgb-sh" x="-25%" y="-25%" width="150%" height="170%"><feDropShadow dx="0" dy="5" stdDeviation="3" flood-color="#1a0f08" flood-opacity=".35"/></filter>
  <pattern id="mgb-wood" width="96" height="24" patternUnits="userSpaceOnUse"><rect width="96" height="24" fill="#c98f55"/><rect y="12" width="96" height="12" fill="#c18750"/><path d="M0 11.5h96M0 23.5h96M30 0v12M78 0v12M8 12v12M56 12v12" stroke="#9c6634" stroke-width="1.5"/><path d="M40 5q6 2 12 0M64 17q6 2 12 0" stroke="#b07743" fill="none"/></pattern>
  <pattern id="mgb-tiles" width="48" height="48" patternUnits="userSpaceOnUse"><rect width="48" height="48" fill="#eef2f5"/><rect width="24" height="24" fill="#d3dee6"/><rect x="24" y="24" width="24" height="24" fill="#d3dee6"/><path d="M0 .5h48M.5 0v48M0 24.5h48M24.5 0v48" stroke="#b9c7d1"/></pattern>
  <pattern id="mgb-carpet" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#a7d3c2"/><circle cx="6" cy="6" r="1.4" fill="#8fc0ad"/></pattern>
  <pattern id="mgb-study" width="48" height="48" patternUnits="userSpaceOnUse"><rect width="48" height="48" fill="#bdb6cc"/><path d="M0 47.5h48M47.5 0v48" stroke="#a49dba"/><path d="M0 23.5h48" stroke="#b2abc3"/></pattern>
  <pattern id="mgb-paper" width="24" height="48" patternUnits="userSpaceOnUse"><rect width="24" height="48" fill="#f1e6d4"/><rect width="9" height="48" fill="#e8d9c2"/><circle cx="16" cy="12" r="1.6" fill="#d9c3a3"/><circle cx="16" cy="36" r="1.6" fill="#d9c3a3"/></pattern>
  <pattern id="mgb-splash" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#ffffff"/><path d="M0 .5h16M.5 0v16" stroke="#cbd5e1"/></pattern>
  <pattern id="mgb-metal" width="96" height="96" patternUnits="userSpaceOnUse"><rect width="96" height="96" fill="#4a4f47"/><rect width="48" height="48" fill="#50554c"/><rect x="48" y="48" width="48" height="48" fill="#50554c"/><path d="M0 47.5h96M47.5 0v96M0 95.5h96M95.5 0v96" stroke="#3a3e37" stroke-width="2"/><path d="M10 14l9 7 4-3 10 9M62 60l8 5 2 9M70 20l-6 8" stroke="#33362f" stroke-width="1.6" fill="none"/><ellipse cx="44" cy="46" rx="11" ry="6" fill="#4f7a2e" opacity=".75"/><ellipse cx="90" cy="88" rx="8" ry="5" fill="#5c8a34" opacity=".7"/><circle cx="20" cy="78" r="4" fill="#5c8a34" opacity=".6"/></pattern>
  <pattern id="mgb-stripe" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="24" height="24" fill="#4a4f47"/><rect width="10" height="24" fill="#7a6a2c" opacity=".75"/></pattern>
  <radialGradient id="mgb-sun"><stop offset="0" stop-color="#fff6d5" stop-opacity=".5"/><stop offset="1" stop-color="#fff6d5" stop-opacity="0"/></radialGradient>
  <radialGradient id="mgb-cyan"><stop offset="0" stop-color="#22d3ee" stop-opacity=".22"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></radialGradient>
  <radialGradient id="mgb-vig" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient>
</defs>`;
const floorArt = ({ kind, x, y, w, h }) => kind === 'rug'
  ? `<rect x="${x * T + 6}" y="${y * T + 6}" width="${w * T - 12}" height="${h * T - 12}" rx="14" fill="#b4533a"/><rect x="${x * T + 14}" y="${y * T + 14}" width="${w * T - 28}" height="${h * T - 28}" rx="10" fill="none" stroke="#f2c27a" stroke-width="3" stroke-dasharray="10 6"/><rect x="${x * T + 30}" y="${y * T + 30}" width="${w * T - 60}" height="${h * T - 60}" rx="8" fill="none" stroke="#e08a5a" stroke-width="2"/>`
  : `<rect x="${x * T}" y="${y * T}" width="${w * T}" height="${h * T}" fill="url(#mgb-${kind})"/>`;
// Mappa dei quartieri appesa al muro della centrale: un pallino per casa (posizioni di TOWN), linee verso la centrale.
// Le linee (.qline) pulsano veloci durante l'attacco e calme alla fine (style.css, stato della centrale).
function wallMap(x0, y0, w, h) {
  const at = ([i, j]) => [x0 + 14 + (i - j + 10) / 20 * (w - 28), y0 + 6 + (i + j) / 20 * (h - 12)];
  const [cx, cy] = at(TOWN.server);
  return `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="3" fill="#d9cfae" stroke="#5a4630" stroke-width="3"/><path d="M${x0 + w * 0.62} ${y0}l-6 ${h * 0.4}M${x0 + 8} ${y0 + h - 4}l18 -8" stroke="#a8996f" stroke-width="2"/>
    ${HOUSES.map(hs => { const [x, y] = at(TOWN.houses[hs]); return `<path class="qline" d="M${x} ${y}L${cx} ${cy}" stroke="#b91c1c" stroke-width="2.5" fill="none"/>`; }).join('')}
    ${HOUSES.map(hs => { const [x, y] = at(TOWN.houses[hs]); return `<circle cx="${x}" cy="${y}" r="4" fill="#7c2d12" stroke="#2b1408"/>`; }).join('')}
    <rect x="${cx - 6}" y="${cy - 6}" width="12" height="12" fill="#1e3a5f" stroke="#0b1220" stroke-width="2"/><circle class="rled" cx="${cx}" cy="${cy}" r="2.5"/>
    <circle cx="${x0 + 6}" cy="${y0 + 6}" r="2.5" fill="#6b4f3a"/><circle cx="${x0 + w - 6}" cy="${y0 + 6}" r="2.5" fill="#6b4f3a"/>`;
}
// Rampicante (anche i cavi della centrale lo sembrano): da (x, y) scende di len, ondeggiando, con qualche foglia.
const vine = (x, y, len, color = '#3f7d2c', k = 0) => {
  const d = Array.from({ length: Math.ceil(len / 24) }, (_, n) => `q${n % 2 ? -10 : 10} 12 0 24`).join('');
  const leaves = Array.from({ length: Math.ceil(len / 36) }, (_, n) => `<ellipse cx="${x + (n % 2 ? -6 : 6)}" cy="${y + 14 + n * 36}" rx="6" ry="3.5" fill="#5f9a3a" transform="rotate(${(n + k) % 2 ? -30 : 30} ${x} ${y + 14 + n * 36})"/>`).join('');
  return `<path d="M${x} ${y}${d}" stroke="${color}" stroke-width="4" fill="none" stroke-linecap="round"/>${leaves}`;
};
// La casa "dopo il disastro" (fase 4, map.ruin): crepe, assi mancanti, muschio, calcinacci sopra il pavimento.
function ruinFloor(map) {
  const W = map.cols * T, H = map.rows * T;
  const holes = [[3, 6], [10, 3], [6, 9], [15, 6], [11, 8]];
  const moss = [[1.3, 1.6, 40], [16.6, 9.5, 46], [1.2, 6.5, 30], [10.5, 9.6, 34], [16.6, 3.6, 30], [7.5, 2.2, 22]];
  const cracks = ['M96 300l40 18 22-10 40 26', 'M520 150l-30 40 12 30', 'M640 380l50-20 30 24 40-6', 'M300 420l26-30 40 8', 'M760 230l-30 30'];
  return `<rect x="${T}" y="${T}" width="${W - 2 * T}" height="${H - 2 * T}" fill="#14200c" opacity=".3"/>
    ${holes.map(([x, y]) => `<rect x="${x * T + 6}" y="${y * T + 14}" width="${T - 10}" height="11" fill="#2a1a0e"/><rect x="${x * T + 6}" y="${y * T + 14}" width="${T - 10}" height="3" fill="#120a05"/>`).join('')}
    ${cracks.map(d => `<path d="${d}" stroke="#3a2614" stroke-width="2.5" fill="none" stroke-linejoin="round"/>`).join('')}
    ${moss.map(([x, y, r]) => `<ellipse cx="${x * T}" cy="${y * T}" rx="${r}" ry="${r * 0.6}" fill="#4d7c2f" opacity=".8"/><ellipse cx="${x * T + r * 0.3}" cy="${y * T - r * 0.15}" rx="${r * 0.45}" ry="${r * 0.3}" fill="#6aa33f" opacity=".8"/>`).join('')}
    ${[[5.2, 4.6], [12.4, 6.3], [9.6, 8.4], [2.4, 3.3]].map(([x, y]) => `<circle cx="${x * T}" cy="${y * T}" r="4" fill="#8a8377"/><circle cx="${x * T + 7}" cy="${y * T + 3}" r="3" fill="#6f695e"/><circle cx="${x * T - 5}" cy="${y * T + 4}" r="2.5" fill="#9a9387"/>`).join('')}`;
}
// Muro di fondo del rifugio: carta strappata con i mattoni sotto, finestre sbarrate, rampicanti.
function ruinWall(W) {
  const torn = [[1.4, 1.4], [5.8, 1.1], [9.6, 0.9], [12.6, 1.6]];
  return `${torn.map(([x, w]) => `<path d="M${x * T} 2h${w * T}l-8 14 6 12-10 10H${x * T + 6}l6-12-8-10z" fill="#9a5a3c"/><path d="M${x * T + 4} 10h${w * T - 14}M${x * T + 4} 22h${w * T - 16}M${x * T + 12} 2v8M${x * T + 30} 10v12" stroke="#6e3b24" stroke-width="2"/>`).join('')}
    ${[2.2, 7.2, 14.2].map(c => `<g transform="rotate(-6 ${c * T + T * 0.8} 18)"><rect x="${c * T - 6}" y="9" width="${T * 1.6 + 12}" height="8" fill="#8b6b4a" stroke="#4a2f17" stroke-width="2"/></g><g transform="rotate(5 ${c * T + T * 0.8} 24)"><rect x="${c * T - 6}" y="21" width="${T * 1.6 + 12}" height="8" fill="#7a5c3c" stroke="#4a2f17" stroke-width="2"/></g>`).join('')}
    ${[1.3, 4.1, 9.2, 13.1, 16.6].map((x, k) => vine(x * T, 0, 40 + (k % 3) * 22, '#3f7d2c', k)).join('')}`;
}
// Muro di fondo con finestre e quadri (casa), con la mappa dei quartieri (centrale) o sbarrato (rifugio); muri laterali con lo spessore visibile.
function roomArt(map, dark) {
  const W = map.cols * T, H = map.rows * T;
  const [frame, cap] = dark ? ['#0e120c', '#5f7a3a'] : ['#4a3728', '#7a5c45'];
  const top = dark
    ? `<rect x="${T}" width="${W - 2 * T}" height="${T}" fill="#5a5d52"/><path d="M${T} 12h${W - 2 * T}M${T} 26h${W - 2 * T}" stroke="#4a4d44" stroke-width="1.5"/><rect x="${T}" y="${T - 7}" width="${W - 2 * T}" height="7" fill="#3f6b2a"/>
       ${[[2, 1.2], [13.6, 1.6], [15.8, 0.8]].map(([x, w]) => `<ellipse cx="${x * T}" cy="${T - 8}" rx="${w * T / 2}" ry="10" fill="#4d7c2f" opacity=".9"/>`).join('')}
       ${wallMap(T * 5, 3, T * 8, T - 10)}`
    : `<rect x="${T}" width="${W - 2 * T}" height="${T}" fill="url(#mgb-paper)"/><rect x="${T * 12}" width="${W - 13 * T}" height="${T}" fill="url(#mgb-splash)"/>
       <rect x="${T}" y="${T - 9}" width="${W - 2 * T}" height="9" fill="#a88f72"/><rect x="${T}" y="${T - 9}" width="${W - 2 * T}" height="2" fill="#c9b79c"/>
       ${[2.2, 7.2, 14.2].map(c => `<rect x="${c * T}" y="5" width="${T * 1.6}" height="28" rx="3" fill="#bfe3f7" stroke="#8b6b4a" stroke-width="3"/><path d="M${c * T + 6} 10l14 18" stroke="#fff" stroke-width="3" opacity=".7"/><path d="M${c * T + T * 0.8} 5v28" stroke="#8b6b4a" stroke-width="2"/><path d="M${c * T - 6} 3h${T * 1.6 + 12}" stroke="#6b4f3a" stroke-width="3" stroke-linecap="round"/><path d="M${c * T - 4} 4q6 18 0 32h10q-4-16 0-32zM${c * T + T * 1.6 + 4} 4q-6 18 0 32h-10q4-16 0-32z" fill="#e8a0a0" stroke="#b46a6a"/><rect x="${c * T - 3}" y="33" width="${T * 1.6 + 6}" height="4" fill="#d6c3a5"/>`).join('')}
       <rect x="${T * 4.55}" y="8" width="${T * 0.9}" height="24" rx="2" fill="#fef3c7" stroke="#8b5e34" stroke-width="3"/><path d="M${T * 4.65} 28l10-10 8 6 10-12" stroke="#16a34a" stroke-width="3" fill="none"/>
       <rect x="${T * 5.6}" y="12" width="${T * 0.5}" height="16" rx="2" fill="#dbeafe" stroke="#8b5e34" stroke-width="3"/>
       <circle cx="${T * 10.2}" cy="20" r="12" fill="#fff" stroke="#6b4f3a" stroke-width="3"/><path d="M${T * 10.2} 20v-7M${T * 10.2} 20h5" stroke="#1f2937" stroke-width="2"/>`;
  // centrale: luce verdastra, cavi che corrono sui muri laterali come rampicanti (viola, come i tubi della mappa)
  const light = dark
    ? `<ellipse cx="${W / 2}" cy="${T * 3}" rx="${T * 7}" ry="${T * 3}" fill="url(#mgb-cyan)" opacity=".6"/>
       <path d="M${T * 1.5} ${T * 5.5}H${W - T * 1.5}" stroke="#7a6a2c" stroke-width="3" stroke-dasharray="18 14" opacity=".35"/>
       ${[[T + 6, 60], [W - T - 8, 40]].map(([x, y], k) => `${vine(x, T + 8, H - 3 * T - y, '#6b3fa0', k)}${vine(x + (k ? -10 : 10), T + 30, (H - 3 * T) / 2, '#3f7d2c', k + 1)}`).join('')}`
    : map.ruin ? '' : [2.2, 7.2, 14.2].map(c => `<path d="M${c * T} ${T} h${T * 1.6} l${T * 0.9} ${T * 2.6} h-${T * 3.4}z" fill="url(#mgb-sun)"/>`).join('');
  const mat = dark || map.ruin ? '' : `<rect x="${map.door * T + 6}" y="${(map.rows - 2) * T + 12}" width="${T - 12}" height="${T - 18}" rx="4" fill="#7c5a3a" stroke="#4a2f17" stroke-width="2"/><path d="M${map.door * T + 12} ${(map.rows - 2) * T + 20}h${T - 24}M${map.door * T + 12} ${(map.rows - 2) * T + 28}h${T - 24}" stroke="#a37b52" stroke-width="2"/>`;
  return `${DEFS}<rect width="${W}" height="${H}" fill="${frame}"/>${map.floors.map(floorArt).join('')}${map.ruin ? ruinFloor(map) : ''}${light}${mat}${top}${map.ruin ? ruinWall(W) : ''}
    <rect width="${W}" height="6" fill="${frame}"/><rect x="${T - 7}" y="${T}" width="7" height="${H - 2 * T}" fill="${cap}" opacity=".8"/><rect x="${W - T}" y="${T}" width="7" height="${H - 2 * T}" fill="${cap}" opacity=".8"/>
    <rect x="${T - 7}" y="${H - T}" width="${W - 2 * T + 14}" height="7" fill="${cap}" opacity=".8"/>
    <rect x="${map.door * T}" y="${H - T}" width="${T}" height="${T}" fill="${dark ? '#334155' : '#6b4429'}"/><rect x="${map.door * T + 5}" y="${H - T + 4}" width="${T - 10}" height="${T - 4}" rx="3" fill="${dark ? '#1e293b' : '#8b5e34'}"/><circle cx="${map.door * T + T - 13}" cy="${H - T + 24}" r="3" fill="${dark ? '#22d3ee' : '#facc15'}"/>`;
}
const blockArt = b => b.art || FURN[b.kind] ? `<g filter="url(#mgb-sh)" transform="translate(${b.x * T} ${b.y * T})">${b.art ?? FURN[b.kind]((b.w ?? 1) * T, (b.h ?? 1) * T)}</g>` : '';
const MARK = '<g class="mark"><path d="M-14 -40h28L0 -20z" fill="#facc15" stroke="#1f2937" stroke-width="3" stroke-linejoin="round"/></g>';
const BADGE = {
  ask: () => '<circle r="14" fill="#fff" stroke="#1f2937" stroke-width="2.5"/><text y="6" text-anchor="middle" font-size="19" font-weight="800" fill="#1f2937">?</text>',
  bug: () => `<circle r="15" fill="#fff" stroke="#991b1b" stroke-width="2.5"/><svg x="-12" y="-12" width="24" height="24" viewBox="0 0 24 24">${BUG}</svg>`,
  shield: () => `<svg x="-15" y="-16" width="30" height="32" viewBox="0 0 24 24">${ICON.shield.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`,
  said: text => `<rect x="-30" y="-16" width="60" height="32" rx="16" fill="#1f2937" stroke="#fff" stroke-width="2"/><text y="7" text-anchor="middle" font-size="20" font-weight="700" fill="#fff">${esc(text)}</text>`,
  num: n => `<circle r="14" fill="#facc15" stroke="#1f2937" stroke-width="2.5"/><text y="6" text-anchor="middle" font-size="17" font-weight="800" fill="#1f2937">${n}</text>`,
};
// Disegno di un dispositivo nel mondo, con la sua base (mensola, mobile, tavolino).
function devArt(id) {
  const r = HOUSE.devices[id];
  const [box, inner] = WORLD_DEV[id] ?? ['0 0 48 48', DEV[id]];
  return `${BASE[r.base](r.w * T, r.h * T)}<svg width="${r.w * T}" height="${r.h * T}" viewBox="${box}">${inner}</svg>`;
}

// ---------- villaggio isometrico (fase 2): un'isola vista di tre quarti, in unità su 1600 × 900 ----------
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
const onLeft = (j, i0, i1, z0, z1, fill, cls = '') => poly(fill, [[i0, j, z0], [i1, j, z0], [i1, j, z1], [i0, j, z1]], `${EDGE}${cls && ` class="${cls}"`}`);
const onRight = (i, j0, j1, z0, z1, fill, cls = '') => poly(fill, [[i, j0, z0], [i, j1, z0], [i, j1, z1], [i, j0, z1]], `${EDGE}${cls && ` class="${cls}"`}`);
// colori dei tetti, nell'ordine di HOUSES (il Comune ha un tetto ardesia da edificio pubblico)
const ROOFS = [['#e0703f', '#b4532a'], ['#7b68d8', '#5a49b0'], ['#6d5a7e', '#4d3f5b'], ['#e6a93c', '#bd8422'], ['#d64b5e', '#a83446'], ['#4583cf', '#2f63a8'], ['#8796a5', '#65737f']];
// mescola due colori #rrggbb (k = 0: il primo, k = 1: il secondo): le case diroccate prendono i colori di prima, sbiaditi
const mix = (a, b, k) => `#${[1, 3, 5].map(p => Math.round(parseInt(a.slice(p, p + 2), 16) * (1 - k) + parseInt(b.slice(p, p + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;
// casa con tetto a capanna; restituisce il disegno e il punto sopra il tetto (per segnalini e bot).
// ruin = la stessa casa "tanto tempo dopo": colori sbiaditi, finestre buie, tetto sfondato, muschio e rampicanti.
function isoHouse([ci, cj], s, [roof, roofBack], walls = ['#f6ecd9', '#dccbaa'], ruin = false) {
  if (ruin) {
    [roof, roofBack] = [mix(roof, '#4a3f30', 0.55), mix(roofBack, '#3a3125', 0.55)];
    walls = ['#a99e86', '#867c66'];
  }
  const glass = ruin ? '#1c2a22' : '#a5d8f3';
  const i0 = ci - 0.5 * s, i1 = ci + 0.5 * s, j0 = cj - 0.42 * s, j1 = cj + 0.42 * s, h = 46 * s, r = 36 * s, e = 0.1 * s;
  const tiles = [1, 2].map(k => { const f = k / 3, j = j1 + e - (j1 + e - cj) * f, z = h + r * f; return `<polyline points="${pts([[i0 - e, j, z], [i1 + e, j, z]])}" stroke="${roofBack}" stroke-width="3" fill="none"/>`; }).join('');
  let art = poly('rgba(20,40,10,.25)', [[i0 + 0.08, j0 + 0.12, 0], [i1 + 0.28, j0 + 0.12, 0], [i1 + 0.28, j1 + 0.28, 0], [i0 + 0.08, j1 + 0.28, 0]])
    + box(i0, j0, i1, j1, 0, h, walls)
    + onLeft(j1, i0 + 0.1 * s, i0 + 0.3 * s, 18 * s, 34 * s, glass, 'win') + onLeft(j1, i0 + 0.38 * s, i0 + 0.58 * s, 18 * s, 34 * s, glass, 'win')
    + onLeft(j1, i1 - 0.3 * s, i1 - 0.1 * s, 0, 30 * s, ruin ? '#3b2a1a' : '#8b5e34')
    + onRight(i1, j0 + 0.24 * s, j0 + 0.6 * s, 18 * s, 34 * s, glass, 'win')
    + poly(walls[1], [[i1, j0, h], [i1, j1, h], [i1, cj, h + r]], EDGE)
    + box(i0 + 0.16 * s, cj - 0.3 * s, i0 + 0.32 * s, cj - 0.16 * s, h + r * 0.35, ruin ? r * 0.55 : r * 0.95, ['#a26a53', '#7f4f3c', '#5a3a2e'])
    + poly(roofBack, [[i0 - e, j0 - e, h], [i1 + e, j0 - e, h], [i1 + e, cj, h + r], [i0 - e, cj, h + r]], EDGE)
    + poly(roof, [[i0 - e, j1 + e, h], [i1 + e, j1 + e, h], [i1 + e, cj, h + r], [i0 - e, cj, h + r]], EDGE) + tiles;
  if (ruin) {
    // punto sulla falda davanti: fi lungo la casa (0–1), fs dalla grondaia al colmo (0–1)
    const onRoof = (fi, fs) => [i0 - e + (i1 - i0 + 2 * e) * fi, j1 + e - (j1 + e - cj) * fs, h + r * fs];
    const hole = [onRoof(0.22, 0.2), onRoof(0.5, 0.15), onRoof(0.56, 0.62), onRoof(0.3, 0.7)];
    art += `<polygon points="${pts(hole)}" fill="#1d140c" stroke="#120c06" stroke-width="2"/>`
      + `<polyline points="${pts([onRoof(0.3, 0.1), onRoof(0.42, 0.72)])}" stroke="#5a3a22" stroke-width="4"/>`
      + [[0.75, 0.35, 16], [0.12, 0.75, 12], [0.85, 0.85, 10]].map(([fi, fs, rr]) => { const [x, y] = iso(...onRoof(fi, fs)); return `<ellipse cx="${x}" cy="${y}" rx="${rr * s}" ry="${rr * s * 0.6}" fill="#4d7c2f"/><ellipse cx="${x + 3}" cy="${y - 2}" rx="${rr * s * 0.5}" ry="${rr * s * 0.3}" fill="#6aa33f"/>`; }).join('')
      // rampicanti giù per la parete sinistra e una crepa
      + [0.12, 0.72].map(f => `<polyline points="${pts([0, 1, 2, 3, 4].map(n => [i0 + (i1 - i0) * f + (n % 2 ? 0.04 : -0.04), j1, h - n * h * 0.2]))}" stroke="#3f7d2c" stroke-width="${4 * s}" fill="none" stroke-linejoin="round"/>`).join('')
      + `<polyline points="${pts([[i0 + 0.45 * s, j1, h * 0.95], [i0 + 0.52 * s, j1, h * 0.7], [i0 + 0.47 * s, j1, h * 0.5]])}" stroke="#4a4436" stroke-width="2" fill="none"/>`
      + `<ellipse cx="${iso(i0 + 0.2, j1 + 0.05)[0]}" cy="${iso(i0 + 0.2, j1 + 0.05)[1]}" rx="${22 * s}" ry="${9 * s}" fill="#4d7c2f" opacity=".9"/>`;
  }
  return { art, top: iso(ci, cj, h + r + 18 * s) };
}
// albero: in città (ruin = false) chioma tonda o abete; tanto tempo dopo, palme e alberi della giungla con un fungo luminoso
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
// la centrale con il server centrale. ruin = tanto tempo dopo: resiste, con le parabole e il muschio alla base
function isoServer([ci, cj], ruin = false) {
  const i0 = ci - 0.8, i1 = ci + 0.8, j0 = cj - 0.8, j1 = cj + 0.8, h = 170;
  const [gx, gy] = iso(ci, j1, 128);
  const dish = (i, j, z, k) => { const [x, y] = iso(i, j, z); return `<path d="M${x} ${y}v-18" stroke="#334155" stroke-width="4"/><ellipse cx="${x}" cy="${y - 26}" rx="22" ry="13" fill="#cbd5e1" stroke="#475569" stroke-width="2.5" transform="rotate(${k ? 25 : -25} ${x} ${y - 26})"/><circle cx="${x}" cy="${y - 26}" r="3" fill="#475569"/>`; };
  return box(ci - 1, cj - 1, ci + 1, cj + 1, 0, 10, ruin ? ['#8e8a7c', '#6f6b5f', '#a39f90'] : ['#cbd5e1', '#94a3b8', '#e2e8f0'])
    + box(i0, j0, i1, j1, 10, h, ['#52627a', '#3a475c', '#6b7c96'])
    + onLeft(j1, i0 + 0.18, i1 - 0.18, 100, 158, '#0f2a3d')
    + `<ellipse cx="${gx}" cy="${gy}" rx="24" ry="22" fill="#2f74d0" stroke="#7dd3fc" stroke-width="3"/><path d="M${gx - 12} ${gy - 8}c8-6 14 2 8 8s2 10-7 9-9-12-1-17zM${gx + 4} ${gy - 16}c9 0 13 8 13 15-6 2-12-2-12-6s-5-6-1-9z" fill="#5fb336"/>`
    + [0, 1, 2].map(k => onRight(i1, j0 + 0.18, j1 - 0.18, 24 + k * 26, 40 + k * 26, '#1e293b')
      + `<circle class="led" cx="${iso(i1, j0 + 0.32, 32 + k * 26)[0]}" cy="${iso(i1, j0 + 0.32, 32 + k * 26)[1]}" r="4.5" fill="#4ade80"/>`).join('')
    + `<path d="M${iso(ci, cj, h + 10).join(' ')}v-56" stroke="#0b1020" stroke-width="5"/><circle cx="${iso(ci, cj, h + 10)[0]}" cy="${iso(ci, cj, h + 66)[1]}" r="8" fill="#ef4444" stroke="#0b1020" stroke-width="2"/>`
    + (ruin ? dish(ci - 0.45, cj + 0.3, h + 10, 0) + dish(ci + 0.4, cj - 0.4, h + 10, 1)
      + `<polyline points="${pts([[i0, j1, 10], [i0 + 0.3, j1, 60], [i0 + 0.1, j1, 110]])}" stroke="#3f7d2c" stroke-width="5" fill="none"/>`
      + [[i0 + 0.2, j1 + 0.15, 30], [i1 + 0.12, j0 + 0.5, 26], [i1 + 0.1, j1 - 0.2, 22]].map(([i, j, rr]) => `<ellipse cx="${iso(i, j, 8)[0]}" cy="${iso(i, j, 8)[1]}" rx="${rr}" ry="${rr * 0.45}" fill="#4d7c2f"/>`).join('') : '');
}
// l'isola con strade e piazza. ruin = tanto tempo dopo: erba scura a chiazze, asfalto crepato invaso dall'erba, strisce sbiadite
function isoIsland(ruin = false) {
  const { n } = ISO;
  const grass = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const fill = ruin ? ((i * 7 + j * 3) % 5 === 0 ? '#4a7536' : (i + j) % 2 ? '#5d8f43' : '#55863d') : (i + j) % 2 ? '#86c56f' : '#7dbd67';
    grass.push(poly(fill, [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]));
  }
  const road = (q, k) => poly(k === 'plaza' ? (ruin ? '#9c9686' : '#ddd5c4') : (ruin ? '#5f6466' : '#9aa1ab'), q, ` stroke="${k === 'plaza' ? (ruin ? '#7d7768' : '#bfb5a0') : (ruin ? '#4a4e50' : '#7d848e')}" stroke-width="1.5"`);
  const roads = [];
  const cells = [];
  for (let k = 0; k < n; k++) { cells.push([k, 4]); if (k !== 4) cells.push([4, k]); }
  for (const [i, j] of cells) roads.push(road([[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]));
  for (let i = 6; i < 9; i++) for (let j = 0; j < 3; j++) roads.push(road([[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], 'plaza'));
  // crepe e ciuffi d'erba sull'asfalto, solo tanto tempo dopo
  const decay = ruin ? cells.map(([i, j], k) => (k % 2
    ? `<polyline points="${pts([[i + 0.15, j + 0.3], [i + 0.45, j + 0.5], [i + 0.55, j + 0.35], [i + 0.85, j + 0.7]])}" stroke="#2f3335" stroke-width="2" fill="none"/>`
    : `<ellipse cx="${iso(i + 0.5, j + 0.5)[0]}" cy="${iso(i + 0.5, j + 0.5)[1]}" rx="${18 + (k % 3) * 6}" ry="${8 + (k % 3) * 3}" fill="#4f8a3a"/>`)).join('') : '';
  const lines = `<polyline points="${pts([[0, 4.5], [n, 4.5]])}" stroke="#f8fafc" stroke-width="3" stroke-dasharray="16 14" fill="none"${ruin ? ' opacity=".2"' : ''}/><polyline points="${pts([[4.5, 0], [4.5, n]])}" stroke="#f8fafc" stroke-width="3" stroke-dasharray="16 14" fill="none"${ruin ? ' opacity=".2"' : ''}/>`;
  return poly('#7a4a2e', [[0, n, 0], [n, n, 0], [n, n, -60], [0, n, -60]], EDGE) + poly('#5e3822', [[n, 0, 0], [n, n, 0], [n, n, -60], [n, 0, -60]], EDGE)
    + poly(ruin ? '#3f6b30' : '#5f9e4c', [[0, n, 0], [n, n, 0], [n, n, -9], [0, n, -9]]) + poly(ruin ? '#355c28' : '#4f8a3e', [[n, 0, 0], [n, n, 0], [n, n, -9], [n, 0, -9]])
    + grass.join('') + roads.join('') + lines + decay;
}
// server di comando (C&C) dei criminali, accanto all'attaccante (coordinate della scena). Spento: fumo, croce e scritta.
function ccServer(x, y, offline) {
  return `<g class="cc" transform="translate(${x} ${y}) scale(.8)"><ellipse cy="58" rx="46" ry="12" fill="rgba(0,0,0,.35)"/>
    <rect x="-34" y="-58" width="68" height="114" rx="6" fill="#1f1b2e" stroke="#000" stroke-width="3"/>
    ${[0, 1, 2, 3].map(k => `<rect x="-26" y="${-48 + k * 26}" width="52" height="18" rx="2" fill="#2d2840"/><circle class="ccled" cx="-16" cy="${-39 + k * 26}" r="4"/><path d="M-6 ${-39 + k * 26}h24" stroke="#4b4466" stroke-width="3"/>`).join('')}
    <path d="M0 -58v-22" stroke="#000" stroke-width="4"/><circle class="ccled" cy="-84" r="6"/>
    <g class="ccdown"><g class="ccsmoke">${[[-10, -96, 16], [8, -118, 20], [-4, -144, 24]].map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#57534e" opacity=".75"/>`).join('')}</g>
      <path d="M-40 -64 40 60M40 -64-40 60" stroke="#ef4444" stroke-width="8" stroke-linecap="round" opacity=".9"/>
      <rect x="-58" y="62" width="116" height="34" rx="8" fill="#7f1d1d" stroke="#fecaca" stroke-width="3"/><text y="87" text-anchor="middle" font-size="24" font-weight="800" fill="#fff">${esc(offline)}</text></g></g>`;
}
const BOT = '<circle r="17" fill="rgba(239,68,68,.25)"/><path d="M0 -9V-15" stroke="#450a0a" stroke-width="2.4"/><circle cy="-16" r="3" fill="#ef4444"/><rect x="-12" y="-9" width="24" height="18" rx="5" fill="#fca5a5" stroke="#450a0a" stroke-width="2.4"/><circle cx="-5" cy="0" r="3" fill="#450a0a"/><circle cx="5" cy="0" r="3" fill="#450a0a"/>';
const HACKER = '<ellipse cx="0" cy="52" rx="40" ry="8" fill="rgba(0,0,0,.3)"/><path d="M-36 52c0-26 16-38 36-38s36 12 36 38z" fill="#111827" stroke="#000" stroke-width="3"/><path d="M-30 18C-34-20-16-36 0-36s34 16 30 54c-8-6-16-8-30-8s-22 2-30 8z" fill="#1f2937" stroke="#000" stroke-width="3"/><ellipse cx="0" cy="2" rx="18" ry="20" fill="#05070b"/><path d="M-11 0h7M4 0h7" stroke="#ef4444" stroke-width="4"/>';
// Difese dell'abbinamento: ognuna con colore e forma propri (il colore non è l'unico segnale).
const SHAPE = {
  firewall: ['#fb923c', '<rect x="4" y="4" width="16" height="16" rx="2"/>'],
  ratelimit: ['#c084fc', '<path d="M12 2.5 22 20.5H2z"/>'],
  antiddos: ['#22d3ee', '<circle cx="12" cy="12" r="9"/>'],
  segment: ['#facc15', '<path d="M12 1.5 22.5 12 12 22.5 1.5 12z"/>'],
};
const sym = x => pic(svg(`<g fill="${SHAPE[x][0]}" stroke="#07090b" stroke-width="2" stroke-linejoin="round">${SHAPE[x][1]}</g>`), 'sym');

// ---------- cornice ----------
// Titolo, fasi ed Esci in alto; sotto, la scena a tutto schermo. show() cambia scena, ferma timer e animazioni
// della precedente, porta il focus sul primo elemento [tabindex="-1"] e restituisce il segnale della scena.
function shell({ root, t, finish, signal }) {
  const body = el('main', { class: 'body' });
  const bar = el('ol', { class: 'phases', hidden: true });
  root.append(el('div', { class: 'app' },
    el('header', { class: 'top' }, pic(ICON.net, 'logo'), el('h2', {}, t.title), bar, btn(t.exit, () => finish(false), 'exit')), body));
  // il focus non esce dalla finestra: i tasti non devono arrivare al motore
  document.addEventListener('focusin', e => { if (!root.contains(e.target)) root.focus(); }, { signal });
  // Tab gira tra i comandi visibili; con un pannello aperto, solo dentro il pannello (più Esci)
  root.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const scope = root.querySelector('.sheet') ?? root;
    const f = [...scope.querySelectorAll('button:not(:disabled), [tabindex="0"]'), root.querySelector('.exit')]
      .filter((x, i, a) => x && a.indexOf(x) === i && x.getClientRects().length && !x.closest('[hidden]'));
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
  const every = (ms, fn) => { const s = scene.signal, id = setInterval(fn, ms); s.addEventListener('abort', () => clearInterval(id)); };
  const phase = n => {
    bar.hidden = !n;
    set(bar, t.phases.map((name, i) => el('li', { class: i + 1 < n ? 'done' : i + 1 === n ? 'now' : null, 'aria-current': i + 1 === n ? 'step' : null },
      el('b', { 'aria-hidden': 'true' }, i + 1 < n ? '✓' : String(i + 1)),
      el('span', {}, name),
      el('span', { class: 'sr' }, i + 1 < n ? ` (${t.doneMark})` : i + 1 === n ? ` (${t.nowMark}, ${fill(t.phaseLabel, { n })})` : ''))));
  };
  return { show, wait, every, phase };
}

// ---------- mondo esplorabile ----------
// map: { cols, rows, start, door, floors, blocks }; targets: [{ id, x, y, w, h, kind, name, label, art }].
// Movimento a caselle (come nel gioco): frecce/WASD, oppure tocco o clic su una casella o su un oggetto
// (il personaggio ci va da solo e, se è un oggetto, lo usa). onNear(target | null) quando cambia l'oggetto a portata.
function world({ map, targets, dark, signal, onUse, onNear, onMove }) {
  const grid = makeGrid(map.cols, map.rows, [...map.blocks, ...targets]);
  const W = map.cols * T, H = map.rows * T;
  const root = sv('svg', { class: 'world', viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMid meet' },
    roomArt(map, dark) + map.blocks.map(blockArt).join(''));
  const byId = new Map();
  for (const r of [...targets].sort((a, b) => (a.y + a.h) - (b.y + b.h))) {
    const g = sv('g', { class: `target t-${r.kind}`, tabindex: '0', role: 'button', 'aria-label': r.label, 'data-id': r.id, transform: `translate(${r.x * T} ${r.y * T})` },
      `<rect class="ring" x="-4" y="-4" width="${r.w * T + 8}" height="${r.h * T + 8}" rx="10"/><g filter="url(#mgb-sh)">${r.art}</g>`);
    const badge = sv('g', { class: 'badge', transform: `translate(${r.w * T / 2} -6)` });
    g.append(badge);
    root.append(g);
    byId.set(r.id, { ...r, g, badge });
  }
  const hero = sv('g', { class: 'hero f-up' }, `<svg x="0" y="-16" width="48" height="64" viewBox="0 0 48 64">${HERO}</svg>`);
  const vig = sv('rect', { width: W, height: H, fill: 'url(#mgb-vig)', 'pointer-events': 'none' });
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
    badge(id, kind, arg) { byId.get(id).badge.innerHTML = kind ? BADGE[kind](arg) : ''; },
    mark(id) { root.querySelectorAll('.mark').forEach(m => m.remove()); if (id) byId.get(id).badge.insertAdjacentHTML('beforeend', MARK); },
    cls(id, name, on) { byId.get(id).g.classList.toggle(name, on); },
  };
}

// ---------- attività ----------
function start({ root, t, done, nick, finish, signal }) {
  const { show, wait, every, phase } = shell({ root, t, finish, signal });
  const lang = t === texts.en ? 'en' : 'it';
  const D = t.devices;
  const title = text => el('h3', { tabindex: '-1' }, text);
  const note = (kind, ...text) => el('p', { class: `note ${kind}`, role: 'status' }, pic(ICON[kind]), el('span', {}, ...text));
  const actions = (...b) => el('div', { class: 'row end' }, b);
  const head = (art, text) => el('div', { class: 'devhead' }, pic(art, 'art f-down'), title(text));
  let hinted = false;                                   // la riga dei comandi sparisce dopo il primo passo

  // Scena con un mondo esplorabile: HUD (luogo, obiettivo, comandi, pulsante azione) e pannelli sopra il mondo.
  const explore = ({ map, targets, dark, place, onUse }) => {
    const goal = el('p', { class: 'goal', role: 'status' });
    const hint = el('p', { class: 'hint', hidden: hinted }, t.controls);
    const action = btn('', () => w.act(), 'action', { hidden: true });
    const bar = el('div', { class: 'chips' }, el('span', { class: 'place' }, place), goal);
    const hud = el('div', { class: 'hud' }, hint, action);
    const stage = el('div', { class: `stage${dark ? ' dark' : ''}` });
    const sig = show(el('h3', { class: 'sr', tabindex: '-1' }, place), stage);
    const w = world({
      map, targets, dark, signal: sig, onUse,
      onNear: r => {
        action.hidden = !r;
        if (r) set(action, el('kbd', { 'aria-hidden': 'true' }, 'E'), `${t.verbs[r.kind]}: ${r.name}`);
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
    return { w, stage, hud, goal, sheet, setGoal };
  };

  const deviceTargets = (ids = ITEMS) => ids.map(id => ({ id, ...HOUSE.devices[id], kind: 'device', name: D[id].name, label: D[id].name, art: devArt(id) }));

  // ----- spiegazione: 3 schermate, saltabile se già completata -----
  const tutorial = (i = 0) => {
    phase(0);
    const s = t.tutorial[i], last = i === t.tutorial.length - 1;
    const art = [svg(BOT, '-24 -24 48 48'), svg(HERO, '0 0 48 64'), svg(DEV.bulb, '0 0 48 48')][i];
    show(el('div', { class: 'cover' }, el('div', { class: 'card intro' },
      el('div', { class: 'what' }, pic(art, 'big f-down'), el('div', {}, title(s.h), el('p', {}, rich(fill(s.p, { nick }))))),
      el('div', { class: 'row between' },
        el('span', { class: 'pager' }, fill(t.pager, { n: i + 1, tot: t.tutorial.length })),
        el('div', { class: 'row' },
          i > 0 && btn(t.back, () => tutorial(i - 1)),
          done && !last && btn(t.skip, () => house()),
          btn(last ? t.begin : t.next, () => (last ? house() : tutorial(i + 1)), 'main'))))));
  };

  // ----- fase 1: casa connessa -----
  const answers = {};
  const house = () => {
    phase(1);
    const s = explore({
      map: HOUSE, targets: deviceTargets(), place: t.places.house,
      onUse: id => {
        const close = s.sheet({ label: D[id].name, from: id },
          head(svg(DEV[id], '0 0 48 48'), D[id].name),
          el('p', { class: 'muted' }, t.p1.ask),
          el('p', { class: 'big-q' }, fill(t.p1.question, { name: D[id].name })),
          el('div', { class: 'row' },
            ['yes', 'no'].map(v => btn(t.p1[v], () => { answers[id] = v; close(); refresh(); },
              `pick${answers[id] === v ? ' on' : ''}`, { 'aria-pressed': String(answers[id] === v) })),
            btn(t.closePanel, () => close(), 'ghost')));
      },
    });
    const discover = btn(t.p1.discover, () => reveal(s), 'main');
    const refresh = () => {
      ITEMS.forEach(d => s.w.badge(d, answers[d] ? 'said' : 'ask', answers[d] && t.p1[answers[d]]));
      if (allAnswered(answers)) { s.setGoal(t.p1.goalDone, ' ', discover); discover.focus(); }
      else s.setGoal(fill(t.p1.goal, { n: ITEMS.filter(d => answers[d]).length, tot: ITEMS.length }));
    };
    refresh();
  };

  // dispositivi tutti vulnerabili: l'infezione passa da uno all'altro, ma ognuno continua a funzionare.
  // Gli oggetti di SAFE (i fornelli) restano puliti: hanno lo scudo e la spiegazione del perché.
  const reveal = s => {
    s.w.pause(true);
    set(s.goal, el('b', {}, t.p1.revealTitle));
    SAFE.forEach(d => { s.w.badge(d, 'shield'); s.w.cls(d, 'safe', true); });
    const n = countFalseSafe(answers);
    const lead = `${n ? fill(t.p1.falseSafe, { n }) : t.p1.noneSafe} ${countFalseRisk(answers) ? t.p1.safeWrong : t.p1.safeRight}`;
    const results = () => s.sheet({ label: t.p1.revealTitle, wide: true },
      el('div', { class: 'head' }, title(t.p1.revealTitle), el('p', { class: 'lead' }, lead)),
      el('ul', { class: 'weak' }, ITEMS.map(d => el('li', SAFE.includes(d) ? { class: 'ok' } : {}, pic(svg(DEV[d], '0 0 48 48'), 'art'),
        SAFE.includes(d)
          ? el('div', {}, el('b', {}, D[d].name), ' ', el('span', { class: 'tag' }, `✓ ${t.p1.safe}`), el('p', {}, D[d].safe))
          : el('div', {}, el('b', {}, D[d].name), ' ', el('span', { class: 'tag bad' }, `✗ ${t.p1.infected}`), ' ', el('span', { class: 'tag' }, `● ${t.p1.works}`),
            el('p', {}, D[d].weak))))),
      note('warn', t.p1.quiet),
      actions(btn(t.back, house), btn(t.next, () => town(0), 'main')));
    const infect = i => {
      if (i === DEVICES.length) return results();
      s.w.badge(DEVICES[i], 'bug');
      s.w.cls(DEVICES[i], 'inf', true);
      if (still()) infect(i + 1); else wait(TUNE.infectEvery, () => infect(i + 1));
    };
    wait(still() ? 0 : 300, () => infect(0));
  };

  // ----- fase 2: la botnet cresce (solo animata, a tutto schermo) -----
  // step 0: la botnet cresce; 1: il C&C dà l'ordine e parte l'attacco; 2: crolla anche il C&C, i bot continuano da soli;
  // poi later() ("Tanto tempo dopo…") e step 3: la città diroccata e tagliata fuori, con la centrale ancora sotto attacco.
  const town = step => {
    phase(2);
    const attack = step === 1 || step === 2, ccDown = step === 2, ruin = step === 3;
    // tutto ciò che sta sull'isola, ordinato dal fondo verso chi guarda (i + j)
    const things = [];
    const tags = [];
    const houses = HOUSES.map((h, i) => {
      const { art, top } = isoHouse(TOWN.houses[h], 1, ROOFS[i], undefined, ruin);
      const g = sv('g', { class: `thouse${h === 'home' ? ' home' : ''}` },
        `<ellipse class="glow" cx="${iso(...TOWN.houses[h])[0]}" cy="${iso(...TOWN.houses[h])[1]}" rx="78" ry="40"/>${art}`);
      things.push([TOWN.houses[h][0] + TOWN.houses[h][1], g]);
      const tag = sv('g', { class: `ttag${h === 'home' ? ' home' : ''}${ruin ? ' cut' : ''}`, transform: `translate(${top[0]} ${top[1]})` },
        `<g class="tbug" transform="translate(44 -6)"><circle r="19" fill="#fff" stroke="#991b1b" stroke-width="3"/><svg x="-14" y="-14" width="28" height="28" viewBox="0 0 24 24">${BUG}</svg></g>
         <circle class="tnum" r="26" stroke-width="4"/><text y="12" text-anchor="middle" font-size="34" font-weight="800">${i + 1}</text>`);
      tags.push(tag);
      return { g, tag, top };
    });
    // case senza nome: il villaggio è più grande; si infettano insieme a una delle case con il nome
    const deco = TOWN.deco.map((c, k) => {
      const { art, top } = isoHouse(c, 0.78, [['#b08a6a', '#8a6a50'], ['#9aa6b2', '#77838f'], ['#c9a46a', '#a3804b']][k % 3], undefined, ruin);
      const g = sv('g', { class: 'thouse deco' }, `<ellipse class="glow" cx="${iso(...c)[0]}" cy="${iso(...c)[1]}" rx="60" ry="30"/>${art}`);
      things.push([c[0] + c[1], g]);
      const tag = sv('g', { class: 'ttag deco', transform: `translate(${top[0]} ${top[1]})` },
        `<g class="tbug"><circle r="15" fill="#fff" stroke="#991b1b" stroke-width="3"/><svg x="-11" y="-11" width="22" height="22" viewBox="0 0 24 24">${BUG}</svg></g>`);
      if (!ruin) tags.push(tag);
      return { g, tag, top, link: k % HOUSES.length };
    });
    TOWN.trees.forEach((c, k) => things.push([c[0] + c[1], sv('g', {}, isoTree(c, k, ruin))]));
    const server = sv('g', { class: `tserver${attack || ruin ? ' down' : ''}` }, `<g class="shake">${isoServer(TOWN.server, ruin)}</g>`);
    things.push([TOWN.server[0] + TOWN.server[1] + 1, server]);
    const [px, py] = iso(TOWN.server[0], TOWN.server[1], 270);
    tags.push(sv('g', { transform: `translate(${px} ${py})` }, attack || ruin
      ? '<path d="M0 -30 32 26H-32z" fill="#facc15" stroke="#1f1300" stroke-width="4" stroke-linejoin="round"/><path d="M0 -10v18M0 14v4" stroke="#1f1300" stroke-width="6" stroke-linecap="round"/>'
      : '<circle r="24" fill="#15803d" stroke="#052e16" stroke-width="3"/><path d="m-11 1 8 8 15-16" stroke="#fff" stroke-width="5" fill="none"/>'));

    // tanto tempo dopo niente nuvole bianche: una luce verde e cupa (style.css, .ruin)
    const clouds = ruin ? '' : [[260, 120, 1], [1330, 90, 0.8], [1420, 760, 0.9], [180, 760, 0.7]].map(([x, y, k]) => `<g fill="#fff" opacity=".85" transform="translate(${x} ${y}) scale(${k})"><ellipse rx="70" ry="22"/><ellipse cx="-30" cy="-14" rx="34" ry="22"/><ellipse cx="22" cy="-18" rx="40" ry="26"/></g>`).join('');
    const scene = sv('svg', { class: 'town', viewBox: '100 36 1480 830', preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true' },
      `<defs><radialGradient id="mgb-tglow"><stop offset="0" stop-color="#ef4444" stop-opacity=".7"/><stop offset="1" stop-color="#ef4444" stop-opacity="0"/></radialGradient></defs>
       ${clouds}${isoIsland(ruin)}`);
    things.sort((a, b) => a[0] - b[0]).forEach(([, g]) => scene.append(g));
    const [tx, ty] = iso(TOWN.server[0], TOWN.server[1] + 0.8, 128);
    // i bot volano dalle case al server centrale (anche tanto tempo dopo: nessuno li ha fermati)
    const bots = n => (still() ? '' : Array.from({ length: n }, (_, k) => {
      const [x, y] = houses[k % houses.length].top;
      return `<g>${BOT}<animateMotion dur="${ruin ? 3 : 2}s" begin="${(k * 0.27).toFixed(2)}s" repeatCount="indefinite" path="M${x} ${y} L${tx - 20 + (k % 3) * 20} ${ty - 20 + (k % 4) * 12}"/></g>`;
    }).join(''));
    if (attack) {
      // l'attaccante dà l'ordine con il suo server di comando (C&C): linee rosse dal C&C alle case.
      // Quando crolla anche il C&C le linee si spezzano, ma i bot continuano ad attaccare.
      const [hx, hy] = [200, 250];
      const [cx, cy] = [320, 215];
      scene.insertAdjacentHTML('beforeend', `<g class="cmd${ccDown ? ' cut' : ''}">${houses.map(h => {
        const [ex, ey] = ccDown ? [cx + (h.top[0] - cx) * 0.3, cy + (h.top[1] - cy) * 0.3] : h.top;
        return `<path d="M${cx} ${cy}L${ex} ${ey}" stroke="#ef4444" stroke-width="4" stroke-dasharray="12 10" opacity="${ccDown ? 0.35 : 0.75}"/>`;
      }).join('')}</g>
        ${bots(TUNE.bots)}
        <g transform="translate(${hx} ${hy})"><ellipse cy="58" rx="78" ry="26" fill="#1e1b2e" stroke="#ef4444" stroke-width="3"/><ellipse cy="52" rx="78" ry="26" fill="#2a2540"/>${HACKER}</g>
        ${ccServer(cx, cy, t.p2.offline)}`);
      if (ccDown) scene.querySelector('.cc').classList.add('down');
    }
    if (ruin) scene.insertAdjacentHTML('beforeend', bots(Math.ceil(TUNE.bots / 2)));
    tags.forEach(g => scene.append(g));

    // legenda: nomi e stato delle case, in HTML (testo leggibile a qualunque dimensione)
    const rows = HOUSES.map((h, i) => el('li', { class: h === 'home' ? 'home' : null }, el('b', { class: 'n' }, String(i + 1)), el('span', { class: 'name' }, t.p2.houses[h]), el('span', { class: 'st' })));
    const srvState = ruin ? `⚠ ${t.p2.stillAttack}` : attack ? `⚠ ${t.p2.overload}` : `● ${t.p2.online}`;
    const legend = el('aside', { class: `legend${attack ? ' has-cc' : ''}` }, el('ol', {}, rows),
      attack && el('p', { class: `srv cc${ccDown ? ' off' : ''}` }, el('b', {}, t.p2.cc), el('span', {}, ccDown ? `✗ ${t.p2.offline}` : `● ${t.p2.online}`)),
      el('p', { class: `srv${attack || ruin ? ' down' : ''}` }, el('b', {}, t.p2.server), el('span', {}, srvState)));
    const counter = el('p', { class: 'counter', role: 'status' });
    const text = [t.p2.spread, t.p2.attack, t.p2.ccDown, t.p2.ruined][step];
    const back = [house, () => town(0), () => town(1), later][step];
    const next = [() => town(1), () => town(2), later, control][step];
    const caption = el('div', { class: 'caption' },
      step === 1 && el('p', { class: 'command' }, el('b', {}, `${t.p2.attacker}: `), t.p2.command),
      el('p', {}, rich(text)),
      actions(btn(t.back, back), btn(t.next, next, 'main')));
    show(el('h3', { class: 'sr', tabindex: '-1' }, t.phases[1]), el('div', { class: `stage town-stage${ruin ? ' ruin' : ''}` },
      el('div', { class: 'chips' }, el('span', { class: 'place' }, ruin ? t.places.later : t.places.town), counter), el('div', { class: 'townrow' }, scene, legend), caption));
    const update = ({ count, lit }) => {
      counter.textContent = fill(t.p2.counter, { n: num(count, lang) });
      houses.forEach((h, i) => {
        if (ruin) {
          rows[i].classList.add('cut');
          set(rows[i].querySelector('.st'), `✕ ${t.p2.cut}`);
          return;
        }
        if (h.g.classList.contains('inf') === i < lit) return;
        [h.g, h.tag, rows[i]].forEach(x => x.classList.toggle('inf', i < lit));
        set(rows[i].querySelector('.st'), i < lit ? [pic(svg(BUG), 'ic'), t.p2.infected] : `○ ${t.p2.clean}`);
      });
      if (!ruin) deco.forEach(d => [d.g, d.tag].forEach(x => x.classList.toggle('inf', d.link < lit)));
    };
    if (step || still()) update(spread(1, 1, TUNE.botnetSize, HOUSES.length));
    else {
      const t0 = performance.now();
      update(spread(0, 1, 1, HOUSES.length));
      every(100, () => update(spread(performance.now() - t0, TUNE.spreadMs, TUNE.botnetSize, HOUSES.length)));
    }
  };

  // passaggio di tempo tra l'attacco e la città distrutta
  const later = () => {
    phase(2);
    show(el('div', { class: 'cover later' }, el('div', { class: 'card intro' },
      title(t.p2.later), el('p', {}, t.p2.laterText),
      actions(btn(t.back, () => town(2)), btn(t.next, () => town(3), 'main')))));
  };

  // ----- fase 3: la centrale. Si parla con il responsabile, poi le tre postazioni in ordine -----
  let progress = 0;                     // 0 = parlare con il responsabile; 1..3 = postazione da fare; 4 = finito
  const control = () => {
    phase(3);
    const stationName = i => `${fill(t.p3.stationLabel, { n: i + 1 })} · ${t.p3.stations[i]}`;
    const targets = [
      // nel mondo ci sono entrambi i volti: style.css mostra quello sollevato quando la centrale è salva (.relieved)
      { id: 'boss', ...CONTROL.boss, kind: 'boss', name: t.p3.boss, label: t.p3.boss, art: `<svg y="-16" width="48" height="64" viewBox="0 0 48 64" class="f-down mood-w">${BOSS_MOOD.worried}</svg><svg y="-16" width="48" height="64" viewBox="0 0 48 64" class="f-down mood-r">${BOSS_MOOD.relieved}</svg>` },
      ...CONTROL.stations.map((r, i) => ({ id: `s${i}`, ...r, kind: 'station', name: stationName(i), label: stationName(i), art: FURN[r.kind](r.w * T, r.h * T) })),
    ];
    const s = explore({
      map: CONTROL, targets, dark: true, place: t.places.control,
      onUse: id => {
        if (id === 'boss') {
          const close = s.sheet({ label: t.p3.boss, from: id }, head(svg(BOSS, '0 0 48 64'), t.p3.boss), el('p', { class: 'sr' }, t.p3.bossFace.worried), el('p', {}, t.p3.bossLines[Math.min(Math.max(progress - 1, 0), 2)]),
            actions(btn(t.goOn, () => { if (!progress) progress = 1; close(); refresh(); }, 'main')));
          return;
        }
        const n = Number(id.slice(1));
        if (n + 1 > progress) {
          const close = s.sheet({ label: stationName(n), from: id }, note('warn', progress ? fill(t.p3.locked, { n: progress }) : t.p3.goal[0]),
            actions(btn(t.goOn, () => close(), 'main')));
          return;
        }
        let close = () => {};
        // a contromisure fatte le spie tornano verdi e il responsabile, sollevato, manda nella casa (fase 4)
        const finished = () => {
          if (n + 1 === progress) progress++;
          close();
          refresh();
          if (progress === 4) {
            const end = s.sheet({ label: t.p3.boss, from: 'boss' }, head(svg(BOSS_MOOD.relieved, '0 0 48 64'), t.p3.boss),
              el('p', { class: 'sr' }, t.p3.bossFace.relieved), el('p', {}, t.p3.bossEnd), actions(btn(t.goOn, () => { end(); fix(); }, 'main')));
          }
        };
        close = s.sheet({ label: stationName(n), wide: true, from: id },
          el('div', { class: 'boss' }, pic(svg(BOSS, '0 0 48 64'), 'art f-down'),
            el('div', { class: 'bubble' }, title(stationName(n)), el('p', {}, el('b', {}, `${t.p3.boss}: `), t.p3.intro[n]))),
          STATION[n](finished),
          n + 1 < progress && actions(btn(t.closePanel, () => close(), 'ghost')));
      },
    });
    const refresh = () => {
      // stato della centrale, per spie del rack, mappa a muro e schermo della postazione 1 (style.css)
      s.w.el.dataset.state = progress < 3 ? 'red' : progress === 3 ? 'yellow' : 'green';
      s.w.cls('boss', 'relieved', progress === 4);
      s.setGoal(t.p3.goal[Math.min(progress, 3)]);
      s.w.badge('boss', null);
      CONTROL.stations.forEach((_, i) => s.w.badge(`s${i}`, i + 1 < progress ? 'shield' : 'num', i + 1));
      s.w.mark(progress === 0 ? 'boss' : progress < 4 ? `s${progress - 1}` : null);
    };
    refresh();
  };

  // domanda a scelta: ogni errore ha la sua spiegazione (più un aiuto, se c'è); la risposta giusta chiama ok()
  const quiz = (key, q, ok) => {
    const out = el('div', { class: 'out' });
    const opts = q.options.map((o, i) => btn(o, () => {
      if (isRight(key, i)) {
        opts.forEach(b => { b.disabled = true; b.hidden = b !== opts[i]; });
        opts[i].classList.add('right');
        set(out, note('good', q.why[i]));
        ok(out);
      } else {
        opts[i].classList.add('wrong');
        set(out, note('bad', q.why[i], q.hint ? el('b', { class: 'hintline' }, ` ${q.hint}`) : null));
      }
    }, 'opt'));
    return el('div', { class: 'quiz' }, el('h4', {}, q.ask), el('div', { class: 'opts' }, opts), out);
  };
  const nextBtn = (out, fn) => { const go = btn(t.goOn, fn, 'main'); out.append(actions(go)); go.focus(); };

  // Le tre postazioni: ognuna restituisce il contenuto del pannello e chiama done() alla fine.
  // Abbinamento: si sceglie una difesa, poi la sua funzione. Ogni difesa ha forma e colore propri, che compaiono
  // anche sulla funzione abbinata, e una linea le unisce. Con Verifica i giusti restano (linea piena), i sbagliati si tolgono.
  const match = done => {
    const M = t.p3.match, TL = t.p3.tools;
    const pairs = {}, locked = new Set();
    let tool = null;
    const links = sv('svg', { class: 'links', 'aria-hidden': 'true' });
    const grid = el('div', { class: 'match' });
    const hint = el('p', { class: 'muted', role: 'status' });
    const out = el('div', { class: 'out' });
    const owner = f => TOOLS.find(x => pairs[x] === f);
    const check = btn(M.check, () => {
      const r = checkMatch(pairs);
      r.right.forEach(x => locked.add(x));
      r.wrong.forEach(x => { delete pairs[x]; });
      draw();
      if (r.ok) { check.hidden = true; set(out, note('good', M.ok)); nextBtn(out, done); }
      else set(out, note('bad', M.ko));
      hint.hidden = true;
    }, 'main');
    // linee tra le coppie: tratteggiate finché non sono verificate
    const lines = () => {
      const g = grid.getBoundingClientRect();
      if (!g.width) return;
      links.setAttribute('viewBox', `0 0 ${g.width} ${g.height}`);
      links.innerHTML = TOOLS.filter(x => pairs[x]).map(x => {
        const a = grid.querySelector(`.tool[data-id="${x}"]`).getBoundingClientRect();
        const b = grid.querySelector(`.fn[data-id="${pairs[x]}"]`).getBoundingClientRect();
        const x1 = a.right - g.left, y1 = a.top + a.height / 2 - g.top, x2 = b.left - g.left, y2 = b.top + b.height / 2 - g.top, m = (x1 + x2) / 2;
        const c = SHAPE[x][0];
        return `<path d="M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}" fill="none" stroke="#07090b" stroke-width="9" stroke-linecap="round"/>
          <path d="M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"${locked.has(x) ? '' : ' stroke-dasharray="12 8"'}/>
          <circle cx="${x1}" cy="${y1}" r="7" fill="${c}" stroke="#07090b" stroke-width="2"/><circle cx="${x2}" cy="${y2}" r="7" fill="${c}" stroke="#07090b" stroke-width="2"/>`;
      }).join('');
    };
    new ResizeObserver(lines).observe(grid);
    const draw = focus => {
      set(grid, links,
        TOOLS.map((x, i) => btn([sym(x), el('b', {}, TL[x].name), el('span', { class: 'state' }, locked.has(x) ? `✓ ${M.right}` : '')],
          () => { tool = x; draw('fn'); },
          `tool${pairs[x] ? ' paired' : ''}${locked.has(x) ? ' ok' : ''}`,
          { 'aria-pressed': String(tool === x), disabled: locked.has(x), 'data-id': x, style: `grid-row: ${i + 1}; --c: ${SHAPE[x][0]}` })),
        FUNCTIONS.map((f, i) => {
          const o = owner(f);
          return btn([
            o ? el('span', { class: 'chip' }, sym(o), el('b', {}, TL[o].name), locked.has(o) && ` ✓ ${M.right}`) : el('span', { class: 'chip free' }, `○ ${M.none}`),
            el('span', { class: 'txt' }, TL[f].fn)],
          () => {
            if (!tool) { hint.textContent = M.pickTool; return; }
            const prev = owner(f);
            if (prev) delete pairs[prev];
            pairs[tool] = f;
            tool = null;
            set(out);
            draw('tool');
          }, `fn${o ? ' paired' : ''}${o && locked.has(o) ? ' ok' : ''}`,
          { disabled: !!o && locked.has(o), 'data-id': f, style: `grid-row: ${i + 1};${o ? ` --c: ${SHAPE[o][0]}` : ''}` });
        }));
      requestAnimationFrame(lines);
      hint.textContent = tool ? fill(M.pickFn, { name: TL[tool].name }) : M.pickTool;
      hint.hidden = out.childElementCount > 0;
      check.disabled = TOOLS.some(x => !pairs[x]);
      if (focus === 'fn') grid.querySelector('.fn:not(:disabled)')?.focus();
      // dopo un abbinamento: la prima difesa ancora libera, oppure Verifica
      if (focus === 'tool') (TOOLS.some(x => !pairs[x]) ? grid.querySelector(`.tool[data-id="${TOOLS.find(x => !pairs[x])}"]`) : check).focus();
    };
    draw();
    return el('div', { class: 'stack' }, el('h4', { tabindex: '-1' }, M.ask), el('div', { class: 'row between status' }, hint, out, check), grid);
  };
  const STATION = [
    done => {
      const C = t.p3.cols;
      const rows = TRAFFIC.map(r => el('tr', {}, el('td', {}, r.src), el('td', {}, r.dst), el('td', {}, r.proto),
        el('td', { class: 'num' }, String(r.rps))));
      const table = el('div', { class: 'tablebox' }, el('table', {},
        el('thead', {}, el('tr', {}, [C.src, C.dst, C.proto, C.rps].map(c => el('th', { scope: 'col' }, c)))), el('tbody', {}, rows)));
      // dopo la risposta le righe non si segnano: i dispositivi anomali li deve trovare il giocatore nella postazione 2
      return el('div', { class: 'split' }, table, quiz('monitor', t.p3.monitor, out => nextBtn(out, done)));
    },
    done => {
      const picked = new Set();
      const pick = el('p', { class: 'muted' }, t.p3.pick);
      const out = el('div', { class: 'out' }, pick);
      const items = ANALYSIS.map(a => {
        const b = btn([el('span', { class: 'box', 'aria-hidden': 'true' }),
          el('span', { class: 'name' }, `${t.p3.kinds[a.kind]} · ${t.p2.houses[a.house]}`),
          el('span', { class: 'state' }, fill(t.p3.rps, { n: num(a.rps, lang), dst: a.dst })), el('span', { class: 'mark' })],
        () => {
          picked.has(a.id) ? picked.delete(a.id) : picked.add(a.id);
          b.setAttribute('aria-pressed', String(picked.has(a.id)));
          items.forEach(x => { x.className = 'item'; set(x.querySelector('.mark')); });
          set(out, pick);
        }, 'item', { 'aria-pressed': 'false', 'data-id': a.id });
        return b;
      });
      const confirm = btn(t.p3.confirm, () => {
        const r = checkSelection(picked);
        ANALYSIS.forEach((a, i) => {
          const [cls, text] = r.right.includes(a.id) ? ['ok', `✓ ${t.p3.found}`] : r.missed.includes(a.id) ? ['ko', `✗ ${t.p3.missed}`]
            : r.wrong.includes(a.id) ? ['ko', `✗ ${t.p3.wrongPick}`] : r.decoy.includes(a.id) ? ['ko', `✗ ${t.p3.decoyPick}`]
            : ['', isAnomalous(a.rps) ? t.p3.decoy : t.p3.normal];
          items[i].className = `item ${cls}`;
          set(items[i].querySelector('.mark'), text);
        });
        if (r.ok) {
          items.forEach(b => { b.disabled = true; });
          confirm.hidden = true;
          set(out, note('good', t.p3.analysisOk));
          nextBtn(out, done);
        } else set(out, note('bad', t.p3.analysisKo));
      }, 'main');
      return el('div', { class: 'stack' }, el('div', { class: 'row status' }, out, confirm), el('div', { class: 'items' }, items));
    },
    done => {
      const box = el('div', { class: 'stack' });
      set(box, quiz('counter', t.p3.counter, out => nextBtn(out, () => { box.closest('.sheet')?.querySelector('.boss')?.remove(); set(box, match(done)); box.querySelector('h4').focus(); })));
      return box;
    },
  ];

  // ----- fase 4: rimettere in sicurezza la casa -----
  const safe = new Set();
  const fix = () => {
    phase(4);
    const rest = ITEMS.filter(d => !FIX_DEVICES.includes(d)).map(d => ({ ...HOUSE.devices[d], art: devArt(d) }));
    // la stessa casa della fase 1, ma "dopo il disastro": rifugio dei sopravvissuti (roomArt con map.ruin)
    const s = explore({
      map: { ...HOUSE, ruin: true, blocks: [...HOUSE.blocks, ...HOUSE.ruinBlocks, ...rest] }, targets: deviceTargets(FIX_DEVICES), place: t.places.shelter,
      onUse: id => {
        if (safe.has(id)) {
          const close = s.sheet({ label: D[id].name, from: id }, head(svg(DEV[id], '0 0 48 48'), D[id].name),
            el('p', { class: 'vok' }, `✓ ${t.p4.safe}`), actions(btn(t.closePanel, () => close())));
          return;
        }
        const out = el('div', { class: 'out' });
        const opts = D[id].fixes.map((f, i) => btn(f, () => {
          if (checkFix(id, i)) {
            safe.add(id);
            opts.forEach(b => { b.disabled = true; b.hidden = b !== opts[i]; });
            opts[i].classList.add('right');
            set(out, note('good', D[id].why[i]));
            nextBtn(out, () => { close(); refresh(); });
          } else {
            opts[i].classList.add('wrong');
            set(out, note('bad', D[id].why[i]));
          }
        }, 'opt'));
        const close = s.sheet({ label: D[id].name, from: id },
          head(svg(DEV[id], '0 0 48 48'), fill(t.p4.which, { name: D[id].name })),
          el('p', {}, el('b', {}, `${t.p4.weak}: `), D[id].weak),
          el('div', { class: 'opts' }, opts), out, actions(btn(t.closePanel, () => close(), 'ghost')));
      },
    });
    const refresh = () => {
      FIX_DEVICES.forEach(d => { s.w.badge(d, safe.has(d) ? 'shield' : 'bug'); s.w.cls(d, 'inf', !safe.has(d)); s.w.cls(d, 'safe', safe.has(d)); });
      s.setGoal(fill(t.p4.goal, { n: safe.size }));
      if (isComplete(safe)) notify(s);
    };
    refresh();
    // all'arrivo: la casa di prima è diventata il rifugio (una volta sola)
    if (!safe.size) {
      const close = s.sheet({ label: t.places.shelter }, title(t.places.shelter), el('p', {}, t.p4.ask), actions(btn(t.goOn, () => close(), 'main')));
    }
  };

  // notifica simulata del telefono (quella vera la manda il motore: MANUALE.md §5)
  const notify = s => {
    s.w.pause(true);
    const go = btn(t.next, summary, 'main');
    set(s.goal, el('span', {}, el('b', {}, `✓ ${t.p4.allSafe}`), ' ', t.p4.others), go);
    s.hud.append(el('div', { class: 'notif', role: 'status' }, pic(ICON.bell, 'ic'),
      el('div', {}, el('div', { class: 'row between' }, el('b', {}, t.p4.notifApp), el('span', { class: 'muted' }, t.p4.notifTime)), el('p', {}, t.p4.notif))));
    go.focus();
  };

  const summary = () => {
    phase(0);
    show(el('div', { class: 'cover' }, el('div', { class: 'card intro' }, title(t.summaryTitle),
      el('ol', { class: 'cards' }, t.summary.map((x, i) => el('li', {}, pic([ICON.net, ICON.warn, ICON.shield][i], 'ic'), el('p', {}, rich(x))))),
      actions(btn(t.close, () => finish(true), 'main')))));
  };

  tutorial();
}
