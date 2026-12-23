// Disegni della storia iniziale, in SVG. Nessuna immagine esterna. I testi arrivano da texts.js.
// Gli id dentro gli SVG hanno il prefisso sqli- per non scontrarsi con il resto della pagina.

const windows = (spots, color) => `<g fill="${color}" opacity=".7">${spots.map(([x, y]) => `<rect x="${x}" y="${y}" width="6" height="6"/>`).join('')}</g>`;

// Persone sedute: testa, capelli e busto; il resto è coperto dal tavolo. Origine sul piano del tavolo.
const LENA = `<path d="M-30-60q30-14 60 0v60h-60z" fill="#f59e0b"/><circle cx="0" cy="-82" r="22" fill="#f1c8a5"/>
  <path d="M-24-86q4-28 26-26q24 2 24 30q-6-14-24-14q-14 0-26 10z" fill="#0f766e"/><path d="M-24-80q-6 22 4 34" fill="none" stroke="#0f766e" stroke-width="9" stroke-linecap="round"/>
  <path d="M18-40l42 26" stroke="#f59e0b" stroke-width="12" stroke-linecap="round"/>`;
const ATTACKER = `<path d="M-36-64q36-18 72 0v64h-72z" fill="#be123c"/><path d="M-30-80q0-40 30-40t30 40v24h-60z" fill="#be123c"/>
  <ellipse cx="0" cy="-76" rx="18" ry="20" fill="#2a0a16"/><circle cx="-7" cy="-78" r="3.5" fill="#ff4d8d"/><circle cx="7" cy="-78" r="3.5" fill="#ff4d8d"/>
  <path d="M24-40l36 26" stroke="#be123c" stroke-width="13" stroke-linecap="round"/>`;
const MARTA = `<path d="M-32-60q32-16 64 0v60h-64z" fill="#0ea5e9"/><circle cx="0" cy="-84" r="22" fill="#a9714b"/>
  <path d="M-25-78q-4-34 25-34t25 34q-6-16-25-16t-25 16z" fill="#1c1917"/><circle cx="0" cy="-116" r="11" fill="#1c1917"/>`;
const LAPTOP = '<path d="M-26 0h52l-6-30h-40z" fill="#cbd5e1"/><path d="M-21-4h42l-5-22h-32z" fill="#7dd3fc"/><rect x="-32" y="0" width="64" height="5" rx="2" fill="#94a3b8"/>';

const rack = (x, y, h) => `<rect x="${x}" y="${y}" width="58" height="${h}" rx="4" fill="#161a33" stroke="#4c3d99" stroke-width="3"/>
  ${Array.from({ length: Math.floor((h - 14) / 22) }, (_, i) => `<rect x="${x + 8}" y="${y + 10 + i * 22}" width="42" height="13" rx="2" fill="#0a0d1e"/><circle cx="${x + 15}" cy="${y + 16.5 + i * 22}" r="2.5" fill="${i % 3 ? '#22d3ee' : '#4ade80'}"/><path d="M${x + 24} ${y + 16.5 + i * 22}h20" stroke="#334155" stroke-width="3"/>`).join('')}`;

// La scena: a sinistra le due stanze (Lena sopra, chi attacca sotto), a destra la sala server di Data.
// Al centro stanno la pagina del sito e la domanda, che sono HTML (index.js).
export const scene = ({ sign }) => `<svg viewBox="0 0 1200 500" aria-hidden="true">
  <defs>
    <linearGradient id="sqli-g-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140f33"/><stop offset="1" stop-color="#3a1f5e"/></linearGradient>
    <linearGradient id="sqli-g-home" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3420"/><stop offset="1" stop-color="#3a2216"/></linearGradient>
    <linearGradient id="sqli-g-den" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1030"/><stop offset="1" stop-color="#12091f"/></linearGradient>
    <linearGradient id="sqli-g-room" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1f5c"/><stop offset="1" stop-color="#1a1440"/></linearGradient>
    <radialGradient id="sqli-g-warm" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#ffcf8a" stop-opacity=".45"/><stop offset="1" stop-color="#ffcf8a" stop-opacity="0"/></radialGradient>
    <radialGradient id="sqli-g-red" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff2b6a" stop-opacity=".55"/><stop offset="1" stop-color="#ff2b6a" stop-opacity="0"/></radialGradient>
    <radialGradient id="sqli-g-cyan" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#22d3ee" stop-opacity=".4"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1200" height="500" fill="url(#sqli-g-sky)"/>
  <g fill="#231a4d"><rect x="320" y="150" width="44" height="350"/><rect x="380" y="90" width="70" height="410"/><rect x="470" y="140" width="60" height="360"/><rect x="560" y="70" width="80" height="430"/><rect x="660" y="130" width="64" height="370"/><rect x="740" y="100" width="70" height="400"/><rect x="826" y="160" width="50" height="340"/></g>
  ${windows([[332, 170], [345, 230], [336, 310], [850, 190], [838, 260], [856, 330], [340, 400], [846, 430]], '#fcd34d')}

  <!-- casa di Lena -->
  <rect x="10" y="14" width="300" height="228" rx="10" fill="url(#sqli-g-home)" stroke="#7c4a2a" stroke-width="3"/>
  <rect x="190" y="40" width="96" height="74" rx="4" fill="#1e1b4b" stroke="#a16207" stroke-width="5"/><path d="M238 40v74" stroke="#a16207" stroke-width="5"/>
  <ellipse cx="110" cy="130" rx="130" ry="110" fill="url(#sqli-g-warm)"/>
  <rect x="26" y="40" width="50" height="60" fill="#2b2140" stroke="#a16207" stroke-width="3"/><path d="M32 92l14-24 12 14 8-10 6 20z" fill="#22d3ee" opacity=".7"/>
  <g transform="translate(124 206)">${LENA}</g>
  <g transform="translate(206 204)">${LAPTOP}</g>
  <rect x="40" y="208" width="240" height="12" rx="3" fill="#7c4a2a"/><path d="M60 220v22M260 220v22" stroke="#5b361e" stroke-width="10"/>

  <!-- la stanza di chi attacca: al buio finché non entra in scena -->
  <rect x="10" y="256" width="300" height="230" rx="10" fill="url(#sqli-g-den)" stroke="#3b2f5a" stroke-width="3"/>
  <g id="sqli-attacker" class="fade hid">
    <ellipse cx="130" cy="380" rx="150" ry="105" fill="url(#sqli-g-red)" class="glow"/>
    <path d="M30 290h80M210 282h76" stroke="#fb7185" stroke-width="4" stroke-linecap="round" opacity=".8"/>
    <g transform="translate(124 450)">${ATTACKER}</g>
    <g transform="translate(206 448)">${LAPTOP}</g>
    <circle cx="206" cy="428" r="14" fill="none" stroke="#fb7185" stroke-width="3" class="wave"/>
  </g>
  <rect x="40" y="452" width="240" height="12" rx="3" fill="#3f2a4a"/><path d="M60 464v22M260 464v22" stroke="#2c1d36" stroke-width="10"/>

  <!-- la sala server di Data -->
  <rect x="890" y="14" width="300" height="472" rx="10" fill="url(#sqli-g-room)" stroke="#3b2f7a" stroke-width="3"/>
  <rect x="965" y="32" width="150" height="44" rx="8" fill="#0a1e2c" stroke="#22d3ee" stroke-width="3"/>
  <text x="1040" y="63" text-anchor="middle" font-family="ui-monospace,Consolas,monospace" font-size="26" font-weight="800" fill="#a5f3fc" letter-spacing="5">${sign}</text>
  ${rack(906, 120, 344)}${rack(1116, 120, 344)}
  <rect x="890" y="464" width="300" height="22" fill="#2e2066"/>
  <ellipse cx="1040" cy="290" rx="110" ry="150" fill="url(#sqli-g-cyan)"/>
  <ellipse id="sqli-dbred" class="fade hid" cx="1040" cy="290" rx="120" ry="160" fill="url(#sqli-g-red)"/>
  <g id="sqli-db" stroke-width="4">
    <path d="M982 220v150a58 20 0 0 0 116 0v-150z" fill="#0f2a44" stroke="#22d3ee"/>
    <ellipse cx="1040" cy="220" rx="58" ry="20" fill="#155e75" stroke="#67e8f9"/>
    <path d="M982 270a58 20 0 0 0 116 0M982 320a58 20 0 0 0 116 0" fill="none" stroke="#22d3ee"/>
    <g fill="#4ade80" stroke="none"><circle cx="1000" cy="262" r="4"/><circle cx="1000" cy="312" r="4"/><circle cx="1000" cy="362" r="4"/></g>
  </g>

  <!-- strade: casella, domanda, database, ritorno -->
  <path id="sqli-p-lena" class="flow" d="M232 186C280 180 300 130 360 108" fill="none" stroke="#38bdf8" stroke-width="5"/>
  <path id="sqli-p-evil" class="flow fade hid" d="M232 430C330 420 300 190 360 120" fill="none" stroke="#fb7185" stroke-width="5"/>
  <path id="sqli-p-db" class="flow fade hid" d="M842 392C880 392 920 340 982 316" fill="none" stroke="#38bdf8" stroke-width="5"/>
  <path id="sqli-p-back" class="flow fade hid" d="M982 250C930 230 900 170 842 160" fill="none" stroke="#38bdf8" stroke-width="5"/>
  <g id="sqli-env" class="hid"><rect x="-13" y="-9" width="26" height="18" rx="2" fill="#fff" stroke="#0e7490" stroke-width="2"/><path d="M-13-9l13 10 13-10" fill="none" stroke="#0e7490" stroke-width="2"/></g>
</svg>`;

// Vignetta della sera: chi attacca ha l'elenco del personale.
export const vignetteList = () => `<svg viewBox="0 0 600 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <rect width="600" height="340" fill="#150b26"/><path d="M40 40h140M430 30h130" stroke="#fb7185" stroke-width="6" stroke-linecap="round"/>
  <ellipse cx="220" cy="190" rx="220" ry="160" fill="url(#sqli-g-red)"/>
  <g transform="translate(190 270) scale(1.45)">${ATTACKER}</g>
  <g transform="translate(400 176) rotate(4)"><rect x="-75" y="-92" width="150" height="170" rx="6" fill="#fffdf7"/>
    ${[-62, -30, 2, 34].map(y => `<circle cx="-54" cy="${y}" r="9" fill="#be185d"/><path d="M-36 ${y - 4}h60M-36 ${y + 6}h90" stroke="#94a3b8" stroke-width="5"/>`).join('')}</g>
  <rect y="268" width="600" height="72" fill="#3f2a4a"/></svg>`;

// Vignetta della mattina dopo: Marta riceve una mail finta.
export const vignetteMail = ({ from, text }) => `<svg viewBox="0 0 600 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <rect width="600" height="340" fill="#31406b"/><rect x="40" y="40" width="130" height="120" rx="4" fill="#fde68a" stroke="#1e293b" stroke-width="6"/><path d="M105 40v120" stroke="#1e293b" stroke-width="6"/>
  <g transform="translate(165 270) scale(1.45)">${MARTA}</g>
  <g transform="translate(290 268) scale(1.5)">${LAPTOP}</g>
  <rect y="268" width="600" height="72" fill="#7c4a2a"/>
  <rect x="262" y="62" width="254" height="100" rx="12" fill="#fff" stroke="#be185d" stroke-width="4"/>
  <text x="278" y="97" font-family="system-ui,sans-serif" font-size="21" font-weight="700" fill="#9d174d">${from}</text>
  <text x="278" y="136" font-family="system-ui,sans-serif" font-size="20" font-weight="600" fill="#14171f">${text}</text></svg>`;
