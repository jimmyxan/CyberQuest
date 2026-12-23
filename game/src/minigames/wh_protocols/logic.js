// Regole dell'attività wh_protocols, senza DOM e senza testi. Specifica: docs/whitehat_attivita.md §3.
export const SECTIONS = ['http', 'tcp', 'dhcp'];   // animazioni, in qualsiasi ordine
export const PACKETS = 5;                           // pacchetti numerati di TCP/UDP
export const LOST = 3;                              // pacchetto che "Perdi un pacchetto" fa sparire
export const NET = { gateway: '192.168.1.1', dns: '192.168.1.1' };

// Il quiz si sblocca quando tutte e tre le animazioni sono state viste fino all'ultimo passo.
export const canQuiz = seen => SECTIONS.every(s => seen.has(s));
export const markSeen = (seen, key, step, steps) => (step === steps - 1 ? new Set(seen).add(key) : seen);

export const isRight = (question, i) => question.correct === i;

// Indirizzo dato dal DHCP all'n-esimo dispositivo (0 = smartphone, 1 = il successivo).
export const ipFor = n => `192.168.1.${23 + n}`;

// Pacchetti arrivati per corsia: TCP rispedisce il perso, UDP no.
export const arrived = (proto, lose) =>
  Array.from({ length: PACKETS }, (_, i) => !(lose && i + 1 === LOST) || proto === 'tcp');

// Testo illeggibile al posto del contenuto cifrato: stessi spazi, caratteri a caso ma sempre uguali.
const NOISE = 'Xq7#Zp9!Kv2$Lm4&Wr8%Tb3@Hj6?';
export const scramble = s => s.replace(/\S/g, (c, i) => NOISE[(c.charCodeAt(0) * 7 + i * 13) % NOISE.length]);
