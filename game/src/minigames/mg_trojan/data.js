// Dati e valori regolabili dell'attività. I testi stanno in texts.js, con gli stessi id.

export const TUNE = {
  boot: 2200,          // ms della schermata di avvio
  search: 900,         // ms di una ricerca quando il computer sta bene
  download: 3500,      // ms del download
  install: 4000,       // ms dell'installazione
  lag: 1400,           // ms di ritardo all'apertura di ogni finestra, da infetto
  hang: 2500,          // ms prima che un programma risulti «Non risponde»
  symptoms: 2,         // sintomi diversi da vedere, gioco compreso
  scan: 6500,          // ms della scansione dell'antivirus
  remove: 550,         // ms per rimuovere ogni minaccia
  balloon: 9000,       // ms di permanenza del fumetto
  hintAfter: 2,        // errori in Gestione attività prima dell'aiuto
  upMax: 60,           // fondo scala dei grafici di rete, in Mbit/s
  history: 30,         // punti (secondi) dei grafici delle statistiche
};

// Nomi di file e percorsi sono uguali nelle due lingue, come i nomi dei programmi.
// kind: malware | legit (si può chiudere, ma non c'entra) | system (il sistema rifiuta). ok = editore verificato.
// cpu e gpu in %, up in Mbit/s, mem in MB: valori medi, oscillano (logic.js, loads).
// Per il malware cpu e gpu non si scrivono: prende tutto quello che gli altri lasciano libero.
const SYS = 'C:\\Panorama\\System\\';
export const PROCESSES = [
  { id: 'system', name: 'System', kind: 'system', cpu: 2, gpu: 0, up: 0, mem: 12, ok: true, path: SYS + 'kernel.exe' },
  { id: 'explorer', name: 'explorer.exe', kind: 'system', cpu: 3, gpu: 1, up: 0, mem: 38, ok: true, path: 'C:\\Panorama\\explorer.exe' },
  { id: 'cloudbox', name: 'cloudbox.exe', kind: 'legit', cpu: 3, gpu: 0, up: 8, mem: 88, ok: true, path: 'C:\\Program Files\\CloudBox\\cloudbox.exe' },
  { id: 'svchost', name: 'svchost.exe', kind: 'system', cpu: 1, gpu: 0, up: 0, mem: 26, ok: true, path: SYS + 'svchost.exe' },
  { id: 'malware', name: 'gpuhelper.exe', kind: 'malware', cpu: 0, gpu: 0, up: 46, mem: 612, ok: false, path: 'C:\\Temp\\terracubo_free\\gpuhelper.exe' },
  { id: 'lsass', name: 'lsass.exe', kind: 'system', cpu: 0, gpu: 0, up: 0, mem: 9, ok: true, path: SYS + 'lsass.exe' },
  { id: 'filmbox', name: 'filmbox.exe', kind: 'legit', cpu: 6, gpu: 12, up: 0, mem: 140, ok: true, path: 'C:\\Program Files\\FilmBox\\filmbox.exe' },
  { id: 'browser', name: 'girandola.exe', kind: 'legit', cpu: 3, gpu: 2, up: 1, mem: 210, ok: true, path: 'C:\\Program Files\\Girandola\\girandola.exe' },
  { id: 'shield', name: 'baluardo.exe', kind: 'system', cpu: 2, gpu: 0, up: 0, mem: 41, ok: true, path: 'C:\\Program Files\\Baluardo\\baluardo.exe' },
  { id: 'taskmgr', name: 'taskmgr.exe', kind: 'system', cpu: 1, gpu: 0, up: 0, mem: 8, ok: true, path: SYS + 'taskmgr.exe' },
];

// Minacce trovate dall'antivirus. at = punto della scansione (0–1) in cui compare.
export const THREATS = [
  { id: 'trojan', at: 0.25, where: 'C:\\Downloads\\terracubo_free_setup.exe' },
  { id: 'miner', at: 0.45, where: 'C:\\Temp\\terracubo_free\\gpuhelper.exe' },
  { id: 'spy', at: 0.6, where: 'C:\\Temp\\terracubo_free\\sync.dll' },
  { id: 'autostart', at: 0.85, where: 'Startup\\GpuHelper' },
];

// Il file scaricato dal sito pirata: compare nella cartella Download.
export const SETUP = 'terracubo_free_setup.exe';

// Annunci della pagina pirata.
export const ADS = ['winner', 'scare', 'slot', 'sale', 'speed', 'smileys'];

// File che scorrono durante la scansione.
export const FILES = [
  SYS + 'kernel.exe', SYS + 'svchost.exe', SYS + 'lsass.exe', SYS + 'drivers\\video.sys', SYS + 'drivers\\audio.sys', 'C:\\Panorama\\explorer.exe',
  'C:\\Program Files\\Girandola\\girandola.exe', 'C:\\Program Files\\Girandola\\profile\\history.dat', THREATS[0].where, 'C:\\Downloads\\forest_map.bmp',
  'C:\\Program Files\\FilmBox\\filmbox.exe', 'C:\\Program Files\\CloudBox\\cloudbox.exe', THREATS[1].where, 'C:\\Temp\\~tmp0412.dat',
  THREATS[2].where, 'C:\\Documents\\shifts.txt', 'Startup\\Baluardo', 'Startup\\CloudBox', THREATS[3].where, 'Browser\\Cookies', 'C:\\boot.ini',
];
