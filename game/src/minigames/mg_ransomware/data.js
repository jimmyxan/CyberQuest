// Dati dell'attività, senza testi da tradurre (i testi stanno in texts.js, con gli stessi id).
export const TUNE = {
  boot: 1800, firstMail: 2500, login: 900,            // ms
  lockFirst: 1000, lockEvery: 800, note: 1500,        // cifratura e nota di riscatto
  spread: 15000,                                      // ogni quanto viene colpito un altro computer
  meter: 2600, copy: 900, attack: 1100,               // barre di avanzamento, ripristino, prova finale
  ransomSeconds: 72 * 3600 - 1,
};

// Credenziali inventate: il falso login accetta solo queste.
export const CREDS = { mail: 'giulio.ferrante@villaggio.example', pass: 'Giulio1968' };
export const URLS = { fake: 'https://posta-clvica-accesso.example/conferma', real: 'https://posta-civica.example/accesso' };

export const FILES = ['medical', 'finance', 'identity'];      // più il disco E:, quarto a essere cifrato
export const MAILS = [
  { id: 'bait', from: 'elena.ricci@posta-clvica-accesso.example' },
  { id: 'nurse', from: 'marta.colombo@villaggio.example' },
  { id: 'kitchen', from: 'rosa.marino@villaggio.example' },
];
export const NODES = 6;

// good = mossa giusta; act = va eseguita davvero sul desktop, dall'icona indicata.
export const MOVES = [
  { id: 'net', good: true, act: 'net' }, { id: 'usb', good: true, act: 'usb' }, { id: 'photo', good: true },
  { id: 'help', good: true }, { id: 'police', good: true },
  { id: 'pay' }, { id: 'delete' }, { id: 'reboot' },
];
export const ORDER = ['pass', 'wipe', 'check', 'restore'];

// Scelte pratiche: ok = quella giusta. label: scritta uguale nelle due lingue.
export const PASSWORDS = [
  { id: 'old', label: 'Giulio1968' }, { id: 'variant', label: 'Giulio1969' },
  { id: 'strong', label: 'vento-lampada-ruscello-47', ok: true }, { id: 'short', label: 'sindaco1' },
];
export const BOOTS = [{ id: 'disk' }, { id: 'key', ok: true }];
export const DISKS = [{ id: 'key' }, { id: 'c', ok: true }];
export const COPIES = [{ id: 'late' }, { id: 'right', ok: true }, { id: 'early' }];
export const LINKS = [
  { id: 'cloud', label: 'posta-civica.example' }, { id: 'print', label: 'stampante.villaggio.example' },
  { id: 'thief', label: 'sync.posta-clvica-accesso.example', ok: true }, { id: 'update', label: 'patch.panorama.example' },
];
export const USERS = [{ id: 'admin' }, { id: 'guest' }, { id: 'standard', ok: true }];
export const REPORTS = [{ id: 'reply' }, { id: 'trash' }, { id: 'report', ok: true }];
export const EVENTS = [{ id: 'opened' }, { id: 'night', ok: true }, { id: 'printed' }];
export const PLACES = [{ id: 'plugged' }, { id: 'drawer', ok: true }];

export const BUDGET = 3;
export const DEFENSES = ['mfa', 'patch', 'std', 'alert', 'train', 'back'];
// by = difese che fermano l'attacco, in ordine di precedenza.
export const ATTACKS = [
  { id: 'login', by: ['mfa', 'train', 'alert'] },
  { id: 'server', by: ['patch', 'alert'] },
  { id: 'pirate', by: ['train', 'std'] },
];
