// Disegni della storia iniziale, in SVG. Nessuna immagine esterna. I testi arrivano da texts.js.
// Gli id dentro gli SVG hanno il prefisso mitm- per non scontrarsi con il resto della pagina.

// La scena: Data Bar a sinistra, città al centro, casa di Marco a destra, percorsi dei dati.
export const scene = ({ sign, wifi }) => `<svg viewBox="0 0 1200 500" aria-hidden="true">
  <defs>
    <linearGradient id="mitm-g-bar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1f5c"/><stop offset="1" stop-color="#1a1440"/></linearGradient>
    <linearGradient id="mitm-g-home" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3420"/><stop offset="1" stop-color="#3a2216"/></linearGradient>
    <linearGradient id="mitm-g-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140f33"/><stop offset="1" stop-color="#3a1f5e"/></linearGradient>
    <radialGradient id="mitm-g-lamp" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#fef3c7" stop-opacity=".45"/><stop offset="1" stop-color="#fef3c7" stop-opacity="0"/></radialGradient>
    <radialGradient id="mitm-g-warm" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#ffcf8a" stop-opacity=".45"/><stop offset="1" stop-color="#ffcf8a" stop-opacity="0"/></radialGradient>
    <radialGradient id="mitm-g-red" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff2b6a" stop-opacity=".55"/><stop offset="1" stop-color="#ff2b6a" stop-opacity="0"/></radialGradient>
    <g id="mitm-laptop"><path d="M-26 0h52l-6-30h-40z" fill="#cbd5e1"/><path d="M-21-4h42l-5-22h-32z" fill="#7dd3fc"/><rect x="-32" y="0" width="64" height="5" rx="2" fill="#94a3b8"/></g>
    <g id="mitm-env"><rect x="-13" y="-9" width="26" height="18" rx="2" fill="#fff" stroke="#0e7490" stroke-width="2"/><path d="M-13-9l13 10 13-10" fill="none" stroke="#0e7490" stroke-width="2"/></g>
  </defs>

  <!-- città sullo sfondo -->
  <rect width="1200" height="500" fill="url(#mitm-g-sky)"/>
  <g fill="#231a4d">
    <rect x="700" y="150" width="40" height="350"/><rect x="745" y="110" width="55" height="390"/><rect x="805" y="170" width="35" height="330"/><rect x="845" y="130" width="48" height="370"/>
  </g>
  <g fill="#fcd34d" opacity=".7">
    <rect x="752" y="125" width="6" height="6"/><rect x="772" y="150" width="6" height="6"/><rect x="785" y="190" width="6" height="6"/><rect x="852" y="150" width="6" height="6"/><rect x="870" y="210" width="6" height="6"/><rect x="712" y="180" width="6" height="6"/><rect x="815" y="200" width="6" height="6"/>
  </g>
  <g fill="#22d3ee" opacity=".7"><rect x="760" y="250" width="6" height="6"/><rect x="858" y="270" width="6" height="6"/><rect x="720" y="300" width="6" height="6"/></g>

  <!-- Data Bar -->
  <rect x="10" y="30" width="690" height="460" rx="10" fill="url(#mitm-g-bar)" stroke="#3b2f7a" stroke-width="3"/>
  <rect x="30" y="80" width="190" height="170" rx="6" fill="#120c2e" stroke="#4c3d99" stroke-width="4"/>
  <path d="M30 165h190M125 80v170" stroke="#4c3d99" stroke-width="4"/>
  <g fill="#fcd34d" opacity=".6"><rect x="45" y="200" width="8" height="8"/><rect x="150" y="110" width="8" height="8"/><rect x="190" y="215" width="8" height="8"/></g>
  <rect x="250" y="46" width="200" height="44" rx="8" fill="#0a1e2c" stroke="#22d3ee" stroke-width="3"/>
  <text x="350" y="77" text-anchor="middle" font-family="ui-monospace,Consolas,monospace" font-size="26" font-weight="800" fill="#a5f3fc" letter-spacing="3">${sign}</text>
  <path d="M175 30v40" stroke="#475569" stroke-width="3"/><path d="M150 70h50l-10 14h-30z" fill="#16a34a"/>
  <path d="M160 84h30l70 330h-170z" fill="url(#mitm-g-lamp)"/>
  <!-- bancone e scaffale -->
  <rect x="470" y="110" width="210" height="150" rx="4" fill="#24184f" stroke="#4c3d99" stroke-width="3"/>
  <path d="M470 160h210M470 210h210" stroke="#4c3d99" stroke-width="3"/>
  <g><rect x="485" y="132" width="8" height="26" fill="#f472b6"/><rect x="500" y="128" width="8" height="30" fill="#22d3ee"/><rect x="520" y="134" width="8" height="24" fill="#a3e635"/><rect x="540" y="130" width="8" height="28" fill="#fcd34d"/><rect x="560" y="182" width="8" height="26" fill="#f472b6"/><rect x="590" y="186" width="8" height="22" fill="#22d3ee"/><rect x="620" y="180" width="8" height="28" fill="#fcd34d"/><rect x="645" y="183" width="8" height="25" fill="#a3e635"/></g>
  <rect x="455" y="330" width="245" height="160" fill="#2e2066" stroke="#5b49b5" stroke-width="3"/>
  <rect x="455" y="322" width="245" height="12" fill="#22d3ee" opacity=".6"/>
  <!-- router del bar -->
  <g id="mitm-router" transform="translate(600 92)">
    <rect x="-34" y="-12" width="68" height="22" rx="5" fill="#e2e8f0"/><path d="M-24-12v-22M24-12v-22" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round"/>
    <circle cx="-16" cy="0" r="3" fill="#4ade80"/><circle cx="-6" cy="0" r="3" fill="#4ade80"/><circle cx="4" cy="0" r="3" fill="#22d3ee"/>
  </g>
  <!-- cartello wi-fi -->
  <g transform="translate(250 150)"><rect width="70" height="80" rx="6" fill="#0d3b33" stroke="#34d399" stroke-width="3"/>
    <path d="M18 40a24 24 0 0 1 34 0M24 48a15 15 0 0 1 22 0" fill="none" stroke="#6ee7b7" stroke-width="4" stroke-linecap="round"/><circle cx="35" cy="56" r="4" fill="#6ee7b7"/>
    <text x="35" y="73" text-anchor="middle" font-size="10" font-weight="800" fill="#a7f3d0" font-family="system-ui">${wifi}</text></g>
  <!-- tavolo di Lena -->
  <rect x="90" y="378" width="170" height="12" rx="3" fill="#7c4a2a"/><rect x="166" y="390" width="12" height="90" fill="#5b361e"/>
  <!-- Lena -->
  <g transform="translate(110 380)">
    <rect x="-22" y="-8" width="44" height="96" rx="8" fill="#3b2a7a"/>
    <path d="M-30 -60q30-14 60 0v52h-60z" fill="#f59e0b"/>
    <circle cx="0" cy="-82" r="22" fill="#f1c8a5"/>
    <path d="M-24-86q4-28 26-26q24 2 24 30q-6-14-24-14q-14 0-26 10z" fill="#0f766e"/>
    <path d="M-24-80q-6 22 4 34" fill="none" stroke="#0f766e" stroke-width="9" stroke-linecap="round"/>
    <path d="M18-40l42 14" stroke="#f59e0b" stroke-width="12" stroke-linecap="round"/>
  </g>
  <use href="#mitm-laptop" x="200" y="378"/>
  <!-- casa di Marco -->
  <rect x="905" y="30" width="285" height="460" rx="10" fill="url(#mitm-g-home)" stroke="#7c4a2a" stroke-width="3"/>
  <rect x="1060" y="70" width="100" height="110" rx="4" fill="#1e1b4b" stroke="#a16207" stroke-width="5"/><path d="M1110 70v110" stroke="#a16207" stroke-width="5"/>
  <rect x="925" y="70" width="80" height="50" fill="#2b2140" stroke="#a16207" stroke-width="3"/><circle cx="965" cy="100" r="14" fill="#f472b6"/>
  <ellipse cx="1050" cy="260" rx="160" ry="200" fill="url(#mitm-g-warm)"/>
  <path d="M960 300h4v170h-4z" fill="#a16207"/><path d="M940 300h44l-10-34h-24z" fill="#fde68a"/>
  <!-- poltrona e Marco -->
  <path d="M1010 350q0-60 60-60h40q30 0 30 40v140h-130z" fill="#15803d"/>
  <g transform="translate(1078 400)">
    <rect x="-24" y="-8" width="48" height="70" rx="8" fill="#334155"/>
    <path d="M-30-62q30-14 60 0v56h-60z" fill="#22c55e"/>
    <circle cx="0" cy="-84" r="22" fill="#c68a5e"/>
    <path d="M-22-92q2-24 24-22q22 2 20 24q-10-10-22-8t-22 6z" fill="#3f2a1d"/>
    <path d="M-18-76q18 26 36 0v10q-18 22-36 0z" fill="#3f2a1d"/>
    <rect x="-36" y="-56" width="14" height="24" rx="3" fill="#0f172a" stroke="#94a3b8" stroke-width="2"/>
  </g>
  <rect x="1150" y="440" width="34" height="22" rx="6" fill="#1f2937"/><circle cx="1156" cy="436" r="8" fill="#1f2937"/>

  <!-- percorsi dei dati -->
  <path id="mitm-p-blue" d="M210 352 C300 300 470 140 600 108 C700 82 760 60 880 70 C960 78 1010 200 1046 330" fill="none" stroke="#38bdf8" stroke-width="5" class="flow"/>
  <path id="mitm-p-blue-back" d="M1046 330 C1010 200 960 78 880 70 C760 60 700 82 600 108 C470 140 300 300 210 352" fill="none" stroke="none"/>
  <g id="mitm-cut" class="fade hid"><circle cx="420" cy="195" r="20" fill="#2563eb"/><path d="M410 185l20 20M430 185l-20 20" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>
  <path id="mitm-p-red" class="flow fade hid" d="M210 352 C270 360 330 372 392 352 C470 320 540 150 600 108 C700 82 760 60 880 70 C960 78 1010 200 1046 330" fill="none" stroke="#fb7185" stroke-width="5"/>
  <path id="mitm-p-red-back" d="M1046 330 C1010 200 960 78 880 70 C760 60 700 82 600 108 C540 150 470 320 392 352 C330 372 270 360 210 352" fill="none" stroke="none"/>
  <path id="mitm-p-to-hacker" d="M210 352 C270 360 330 372 392 352" fill="none" stroke="none"/>
  <path id="mitm-p-hacker-out" d="M392 352 C470 320 540 150 600 108 C700 82 760 60 880 70 C960 78 1010 200 1046 330" fill="none" stroke="none"/>
  <path id="mitm-p-back-to-hacker" d="M1046 330 C1010 200 960 78 880 70 C760 60 700 82 600 108 C540 150 470 320 392 352" fill="none" stroke="none"/>
  <path id="mitm-p-hacker-lena" d="M392 352 C330 372 270 360 210 352" fill="none" stroke="none"/>

  <!-- l'hacker -->
  <g id="mitm-hacker" class="fade hid">
    <ellipse cx="390" cy="330" rx="120" ry="110" fill="url(#mitm-g-red)" class="glow"/>
    <rect x="320" y="388" width="150" height="12" rx="3" fill="#7c4a2a"/><rect x="389" y="400" width="12" height="82" fill="#5b361e"/>
    <g transform="translate(390 380)">
      <rect x="-26" y="-8" width="52" height="96" rx="8" fill="#1f1235"/>
      <path d="M-36-64q36-18 72 0v58h-72z" fill="#be123c"/>
      <path d="M-30-80q0-40 30-40t30 40v24h-60z" fill="#be123c"/>
      <ellipse cx="0" cy="-76" rx="18" ry="20" fill="#2a0a16"/>
      <circle cx="-7" cy="-78" r="3.5" fill="#ff4d8d"/><circle cx="7" cy="-78" r="3.5" fill="#ff4d8d"/>
    </g>
    <use href="#mitm-laptop" x="392" y="388"/>
    <circle cx="392" cy="352" r="14" fill="none" stroke="#fb7185" stroke-width="3" class="wave"/>
  </g>

  <!-- buste in viaggio -->
  <g id="mitm-env1" class="hid"><use href="#mitm-env"/></g>
</svg>`;

// Vignetta delle 20:00: alla bici arriva l'hacker con il codice.
export const vignetteBike = () => `<svg viewBox="0 0 600 340" aria-hidden="true">
          <rect width="600" height="340" fill="#1a1440"/><g fill="#231a4d"><rect x="20" y="60" width="70" height="200"/><rect x="100" y="30" width="60" height="230"/><rect x="420" y="50" width="80" height="210"/><rect x="510" y="80" width="60" height="180"/></g>
          <rect y="260" width="600" height="80" fill="#2a2155"/><path d="M300 40v220" stroke="#475569" stroke-width="5"/><path d="M280 40h40" stroke="#475569" stroke-width="5"/><path d="M290 44h20l50 216h-120z" fill="url(#mitm-g-lamp)"/>
          <g transform="translate(250 250)" fill="none" stroke="#22d3ee" stroke-width="6"><circle cx="-40" cy="0" r="26"/><circle cx="50" cy="0" r="26"/><path d="M-40 0l30-40h50l10 40M-10-40l20 40"/></g>
          <g transform="translate(360 262)"><rect x="-22" y="-80" width="44" height="80" rx="8" fill="#1f1235"/><path d="M-26-110q0-34 26-34t26 34v34h-52z" fill="#be123c"/><ellipse cx="0" cy="-108" rx="15" ry="16" fill="#2a0a16"/><circle cx="-6" cy="-110" r="3" fill="#ff4d8d"/><circle cx="6" cy="-110" r="3" fill="#ff4d8d"/></g>
          <rect x="378" y="150" width="70" height="30" rx="6" fill="#bbf7d0"/><text x="413" y="171" text-anchor="middle" font-family="ui-monospace,Consolas,monospace" font-weight="800" font-size="18" fill="#14532d">4071</text>
        </svg>`;

// Vignetta delle 22:00: Marco davanti alla rastrelliera vuota.
export const vignetteEmpty = ({ where }) => `<svg viewBox="0 0 600 340" aria-hidden="true">
          <rect width="600" height="340" fill="#1a1440"/><g fill="#231a4d"><rect x="20" y="60" width="70" height="200"/><rect x="100" y="30" width="60" height="230"/><rect x="420" y="50" width="80" height="210"/><rect x="510" y="80" width="60" height="180"/></g>
          <rect y="260" width="600" height="80" fill="#2a2155"/><path d="M300 40v220" stroke="#475569" stroke-width="5"/><path d="M280 40h40" stroke="#475569" stroke-width="5"/><path d="M290 44h20l50 216h-120z" fill="url(#mitm-g-lamp)"/>
          <g fill="none" stroke="#64748b" stroke-width="5"><path d="M230 260v-30a14 14 0 0 1 28 0v30M268 260v-30a14 14 0 0 1 28 0v30"/></g>
          <g transform="translate(380 262)"><rect x="-22" y="-80" width="44" height="80" rx="8" fill="#334155"/><path d="M-26-120q26-12 52 0v44h-52z" fill="#22c55e"/><circle cx="0" cy="-138" r="18" fill="#c68a5e"/><path d="M-15-132q15 22 30 0v8q-15 18-30 0z" fill="#3f2a1d"/></g>
          <rect x="400" y="90" width="120" height="40" rx="10" fill="#fff"/><text x="460" y="117" text-anchor="middle" font-family="system-ui" font-weight="700" font-size="18" fill="#14171f">${where}</text>
        </svg>`;
