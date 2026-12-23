// Dati dell'attività bh_mitm: passi, reti, scontrino, scelte e difese. Niente testi visibili: quelli sono in texts.js.
// Specifica: docs/blackhat_mitm.md

export const LEVELS = 2;   // livelli dell'attività
export const BUILT = 2;    // livelli già giocabili: dopo l'ultimo l'attività è completata

// Un solo elenco di passi. kind = tipo di mossa; graded = gli errori tolgono punti (nella fase Attacca no).
export const STEPS = [
  { id: 'connected', level: 1, stage: 'observe', kind: 'net', graded: true },
  { id: 'receipt', level: 1, stage: 'observe', kind: 'pick', graded: true },
  { id: 'name', level: 1, stage: 'attack', kind: 'choose' },
  { id: 'password', level: 1, stage: 'attack', kind: 'choose' },
  { id: 'place', level: 1, stage: 'attack', kind: 'choose' },
  { id: 'power', level: 1, stage: 'attack', kind: 'action' },
  { id: 'defence', level: 1, stage: 'fix', kind: 'pair', graded: true },
  { id: 'verify', level: 1, stage: 'verify', kind: 'verify' },
  { id: 'visit', level: 2, stage: 'observe', kind: 'multi', graded: true },
  { id: 'tries', level: 2, stage: 'attack', kind: 'tries' },
  { id: 'packet', level: 2, stage: 'attack', kind: 'packet' },
  { id: 'swap', level: 2, stage: 'attack', kind: 'action' },
  { id: 'defence2', level: 2, stage: 'fix', kind: 'pair', graded: true },
  { id: 'verify2', level: 2, stage: 'verify', kind: 'verify' },
];

// Nomi e password delle reti: sono dati, uguali in tutte le lingue.
export const WIFI = { name: 'DataBar_Ospiti', password: 'caffe2026', newPassword: 'luna5812' };
export const NETWORKS = [
  { id: 'databar', name: WIFI.name, lock: true, signal: 2 },
  { id: 'levante', name: 'Levante_Free', lock: false, signal: 1 },
  { id: 'printer', name: 'Stampante_3F', lock: true, signal: 1 },
];
export const CONNECTED = 'databar';

// Righe dello scontrino; quelle da toccare sono nome e password del Wi-Fi.
export const RECEIPT = ['coffee', 'croissant', 'total', 'date', 'wifi', 'password'];
export const RECEIPT_PICKS = ['wifi', 'password'];

// Scelte della rete finta. value = quello che compare nella scheda (dato, non testo da tradurre).
export const OPTIONS = {
  name: [{ id: 'test', value: 'Rete_di_prova' }, { id: 'same', value: WIFI.name, right: true }, { id: 'free', value: 'WiFi_Gratis' }],
  password: [{ id: 'none', value: '' }, { id: 'weak', value: 'password123' }, { id: 'receipt', value: WIFI.password, right: true }],
  place: [{ id: 'outside' }, { id: 'back' }, { id: 'tables', right: true }],
};

// Difese del livello 1: se ne scelgono due su quattro.
export const PAIRS = {
  defence: { list: ['daily', 'hide', 'autojoin', 'mobile'], right: ['autojoin', 'mobile'] },
  defence2: { list: ['https', 'warn', 'stars', 'selfsigned'], right: ['https', 'warn'] },
};

// ----- livello 2: cosa vede chi sta in mezzo -----
// Osserva: che cosa si sa della visita alla banca (scelta multipla con Conferma).
export const MULTI = {
  visit: { list: ['site', 'time', 'size', 'password', 'balance', 'pages'], right: ['site', 'time', 'size'] },
};
// Attacca 1: i tre modi per leggere la password della banca. Si provano tutti; falliscono tutti.
export const TRIES = ['open', 'cert', 'downgrade'];
// Attacca 2: pacchetti in chiaro del sito della tessera; quello giusto è il modulo d'accesso.
export const CLEAR = ['request', 'logo', 'points', 'form'];
export const FORM = 'form';
export const SITES = { bank: 'banca-levante.example', card: 'tessera.databar.example' };
// Dati inventati di Teo e dei conti di prova (non sono testi da tradurre).
export const TEO = { user: 'teo', password: 'gatto123', points: 120 };
export const ACCOUNTS = { bar: 'DATABAR-01', you: 'TU-666', amount: 10 };

// Siti che passano dalla rete finta quando il giocatore è in mezzo (tutti in HTTPS: si vede solo il nome).
export const PASSING = ['banca-levante.example', 'snapmatic.example', 'meteo.example'];

// Pacchetti della banca che passano da te, cifrati: si vede solo quello che è scritto fuori.
export const BANK_PACKETS = [{ time: '10:42:05', size: '1,2 kB' }, { time: '10:42:05', size: '18 kB' }, { time: '10:42:09', size: '0,8 kB' }];

// Momenti della storia iniziale: 3 schermate, con 3, 3 e 5 momenti.
export const INTRO = [3, 3, 5];
