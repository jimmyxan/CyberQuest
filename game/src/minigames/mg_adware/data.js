// Dati e valori regolabili dell'attività. I testi stanno in texts.js, con gli stessi id.

export const TUNE = {
  boot: 2200,          // ms della schermata di avvio
  firstAd: 1600,       // ms prima della prima pubblicità
  idleAd: 5000,        // ms tra una pubblicità e l'altra se il giocatore non fa nulla
  respawn: 320,        // ms tra la chiusura di una pubblicità e l'arrivo delle nuove
  floodEvery: 130,     // ms tra una pubblicità e l'altra durante l'invasione
  closesToFlood: 5,    // chiusure dopo le quali parte l'invasione
  capDesktop: 18,      // pubblicità aperte insieme, al massimo, su computer
  capPhone: 10,        // … e su smartphone
  scan: 6500,          // ms della scansione dell'antivirus
  remove: 550,         // ms per rimuovere ogni minaccia
  balloon: 9000,       // ms di permanenza del fumetto
  hintAfter: 2,        // errori in Gestione attività prima dell'aiuto
};

// Annunci: w = larghezza in em; side = disegno accanto al testo; fake = ha anche una X finta dentro l'annuncio;
// dialog = si finge un messaggio del sistema, con due pulsanti che fanno la stessa cosa.
export const ADS = [
  { id: 'winner', w: 19 },
  { id: 'scare', w: 21, side: true, fake: true },
  { id: 'matter', w: 18 },
  { id: 'dvd', w: 20, side: true },
  { id: 'error', w: 21, dialog: true },
  { id: 'plan', w: 17 },
  { id: 'stop', w: 17 },
  { id: 'flags', w: 22, fake: true },
  { id: 'tin', w: 21, side: true },
  { id: 'news', w: 14 },
  { id: 'sign', w: 20, side: true },
  { id: 'slot', w: 16 },
  { id: 'smileys', w: 16 },
  { id: 'reality', w: 14 },
  { id: 'speed', w: 20, side: true, fake: true },
  { id: 'sale', w: 16 },
];

// Nomi di file e percorsi sono uguali nelle due lingue, come i nomi dei programmi.
// Processi. kind: adware | legit (si può chiudere, ma non c'entra) | system (il sistema rifiuta).
// cpu in %, mem in MB: valori medi, oscillano (logic.js, load). ok = editore verificato.
const SYS = 'C:\\Panorama\\System\\';
export const PROCESSES = [
  { id: 'system', name: 'System', kind: 'system', cpu: 2, mem: 12, ok: true, path: SYS + 'kernel.exe' },
  { id: 'explorer', name: 'explorer.exe', kind: 'system', cpu: 3, mem: 38, ok: true, path: 'C:\\Panorama\\explorer.exe' },
  { id: 'musicbox', name: 'musicbox.exe', kind: 'legit', cpu: 17, mem: 64, ok: true, path: 'C:\\Program Files\\MusicBox\\musicbox.exe' },
  { id: 'svchost', name: 'svchost.exe', kind: 'system', cpu: 1, mem: 26, ok: true, path: SYS + 'svchost.exe' },
  { id: 'adware', name: 'svcupdate.exe', kind: 'adware', cpu: 46, mem: 148, ok: false, path: 'C:\\Temp\\free_smileys\\svcupdate.exe' },
  { id: 'lsass', name: 'lsass.exe', kind: 'system', cpu: 0, mem: 9, ok: true, path: SYS + 'lsass.exe' },
  { id: 'notes', name: 'notes.exe', kind: 'legit', cpu: 0, mem: 7, ok: true, path: 'C:\\Program Files\\Notes\\notes.exe' },
  { id: 'spoolsv', name: 'spoolsv.exe', kind: 'system', cpu: 0, mem: 11, ok: true, path: SYS + 'spoolsv.exe' },
  { id: 'shield', name: 'baluardo.exe', kind: 'system', cpu: 2, mem: 41, ok: true, path: 'C:\\Program Files\\Baluardo\\baluardo.exe' },
  { id: 'taskmgr', name: 'taskmgr.exe', kind: 'system', cpu: 1, mem: 8, ok: true, path: SYS + 'taskmgr.exe' },
];

// Minacce trovate dall'antivirus. at = punto della scansione (0–1) in cui compare.
export const THREATS = [
  { id: 'file', at: 0.35, where: 'C:\\Temp\\free_smileys\\svcupdate.exe' },
  { id: 'autostart', at: 0.62, where: 'Startup\\SvcUpdate' },
  { id: 'extension', at: 0.86, where: 'Browser\\Extensions\\SuperSmileys' },
];

// File che scorrono durante la scansione.
export const FILES = [
  SYS + 'kernel.exe', SYS + 'svchost.exe', SYS + 'lsass.exe', SYS + 'drivers\\video.sys', SYS + 'drivers\\audio.sys', 'C:\\Panorama\\explorer.exe',
  'C:\\Program Files\\MusicBox\\musicbox.exe', 'C:\\Program Files\\MusicBox\\skins\\blue.dat', THREATS[0].where, 'C:\\Temp\\~tmp0412.dat',
  'C:\\Program Files\\Notes\\notes.exe', 'C:\\Documents\\forest_map.bmp', 'C:\\Documents\\shifts.txt', 'Startup\\Baluardo', THREATS[1].where,
  'Browser\\Cookies', 'Browser\\Cache\\index.dat', 'Browser\\Bookmarks', 'Browser\\Extensions\\Dictionary', THREATS[2].where, 'C:\\boot.ini',
];

// Cartella Documenti: il programma che ha portato l'adware è ancora lì.
export const DOCS = ['free_smileys_setup.exe', 'forest_map.bmp', 'shifts.txt'];
