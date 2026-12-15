// Dati simulati dell'attività (specifica: docs/malwaregroove_botnet.md). Nessun testo visibile qui: i testi sono in texts.js.

export const SERVER_IP = '10.0.0.1';
export const CNC_IP = '203.0.113.66';            // server di comando (C&C) dei criminali, offline
export const PROTOCOL = 'HTTP';
export const NORMAL = { min: 5, max: 15 };       // richieste al secondo per dispositivo prima dell'attacco

// kind: 'human' = uso normale, 'backup' = falso positivo, 'bot' = dispositivo compromesso
export const DEVICES = [
  { id: 'pcA', zone: 'A', ip: '10.1.0.12', rps: 6, kind: 'human' },
  { id: 'tabletB', zone: 'B', ip: '10.2.0.15', rps: 8, kind: 'human' },
  { id: 'library', zone: 'B', ip: '10.2.0.40', rps: 140, kind: 'backup' },
  { id: 'camera', zone: 'C', ip: '10.3.0.20', rps: 910, kind: 'bot' },
  { id: 'router', zone: 'D', ip: '10.4.0.7', rps: 870, kind: 'bot' },
  { id: 'thermostat', zone: 'E', ip: '10.5.0.33', rps: 920, kind: 'bot' },
  { id: 'pcF', zone: 'F', ip: '10.6.0.9', rps: 4, kind: 'human' },
];

export const ZONES = ['A', 'B', 'C', 'D', 'E', 'F'];

// Richieste totali al secondo ricevute dal server nell'ultima ora, un valore ogni 5 minuti (piatto, poi il picco).
export const TRAFFIC_HISTORY = [41, 39, 42, 40, 38, 41, 43, 40, 39, 1880, 2790, 2858];

// Indice della risposta giusta (A = 0) nelle domande a scelta. Il numero di opzioni è in texts.js.
export const ANSWERS = { traffic: 1, defense: 1, cleanup: 1 };

// Associazione tecnica → funzione: ogni tecnica corrisponde alla funzione con lo stesso id.
export const TECHNIQUES = ['firewall', 'rateLimit', 'antiDdos', 'segmentation'];
export const FUNCTION_ORDER = ['antiDdos', 'segmentation', 'firewall', 'rateLimit'];   // ordine mostrato a destra
