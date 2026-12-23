// Regole dell'attività wh_2fa, senza DOM e senza testi. Specifica: docs/whitehat_attivita.md §4.
export const PERIOD = 30;   // secondi di validità del codice di esempio

// Risposta alla notifica "Sei stato tu?": solo No è giusta. Sì fa ricomparire la notifica dopo la spiegazione.
export const answer = choice => (choice === 'no' ? 'blocked' : 'breached');

// Completata solo dopo aver letto tutte le spiegazioni della risposta giusta.
export const isComplete = (state, page, pages) => state === 'blocked' && page >= pages;

// Codice di esempio a 6 cifre e secondi che mancano al prossimo cambio.
export const demoCode = (rnd = Math.random) => String(Math.floor(rnd() * 1e6)).padStart(6, '0');
export const secondsLeft = ms => PERIOD - (Math.floor(ms / 1000) % PERIOD);
export const periodOf = ms => Math.floor(ms / 1000 / PERIOD);
