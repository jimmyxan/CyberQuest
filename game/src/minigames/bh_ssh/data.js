// Contenuti della missione (CLAUDE.md §6.6 punto 6): rete, utente, file, password.
// Tutto inventato (§6.8): nessun host reale, dominio .example.
// I testi in lingua stanno in texts.js; qui solo l'output "tecnico" dei comandi, uguale nelle due lingue.

export const NETWORK = '10.0.0.0/24';
export const TARGET = '10.0.0.5';
export const USER = 'mario';
export const SECRET = 'pixel1998';            // password debole: nome del cane + anno di nascita
export const WORDLIST_FILE = 'wordlist.txt';
export const CLUES_FILE = 'indizi.txt';
export const CLUES_LINES = 6;               // righe di indizi.txt (texts.js, cluesFile): lo controlla un test
export const REMOTE_FILE = 'segreto.txt';

// Macchine attive nella rete: il bersaglio e alcune civette (spec §5, passo 1).
export const HOSTS = [
  { ip: '10.0.0.1', name: 'router.nebula.example', ports: [['53/tcp', 'open', 'domain', 'dns 2.89'], ['80/tcp', 'open', 'http', 'httpd 1.4']] },
  { ip: '10.0.0.5', name: 'magazzino.nebula.example', ports: [['22/tcp', 'open', 'ssh', 'OpenSSH 9.6'], ['80/tcp', 'open', 'http', 'httpd 2.4']] },
  { ip: '10.0.0.12', name: 'stampante-uffici.nebula.example', ports: [['631/tcp', 'open', 'ipp', 'ipp 2.4'], ['9100/tcp', 'open', 'jetdirect', '']] },
  { ip: '10.0.0.23', name: 'pc-reception.nebula.example', ports: [['445/tcp', 'open', 'microsoft-ds', '']] },
];

// Messaggio che il server mostra prima del login: contiene l'utente (spec §5, passo 3).
export const BANNER = [
  '*************************************************',
  '*  Server magazzino - Nebula Logistica          *',
  '*  Accesso riservato al personale autorizzato.  *',
  '*  Assistenza: mario@nebula.example             *',
  '*************************************************',
];

// Lista di password comuni di partenza (spec §10): nessuna è quella giusta.
export const WORDLIST = [
  '123456', 'password', '123456789', 'qwerty', 'admin', '12345678', 'iloveyou',
  'nebula2026', 'magazzino', 'benvenuto', 'mario', 'mario123',
];

// Parole degli indizi (indizi.txt): una parola aggiunta che ne contiene una completa l'obiettivo "aggiungi gli indizi".
export const CLUE_WORDS = ['pixel', '1998', 'delfini', 'levante', 'rossi'];

// File nella cartella del giocatore. Il contenuto di indizi.txt è in texts.js (cluesFile), perché è in lingua.
export const LOCAL_FILES = [WORDLIST_FILE, CLUES_FILE];
export const REMOTE_FILES = [REMOTE_FILE, 'turni_magazzino.ods'];
export const REMOTE_HOST = 'magazzino';
