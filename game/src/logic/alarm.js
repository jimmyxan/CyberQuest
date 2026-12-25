// Allarme di Red Hat: countdown che parte sulla mappa e continua dentro l'attività (ALARM in game.config.js).
// Solo in memoria, nessun campo nel salvataggio: dopo una ricarica riparte da capo alla prima mappa del villaggio.

export const start = (now, seconds) => ({ end: now + seconds * 1000 });
export const left = (a, now) => a.end - now;                 // ms; negativo = tempo supplementare
export const penalize = (a, ms) => { a.end -= ms; };

// Contratto del parametro timer dei minigiochi: { left() → ms, penalize(ms) }.
export const timer = (a, clock = Date.now) => ({ left: () => left(a, clock()), penalize: ms => penalize(a, ms) });

// 09:42 oppure −01:05. I secondi positivi si arrotondano per eccesso: 00:00 solo a tempo finito.
export function fmt(ms) {
  const s = ms > 0 ? Math.ceil(ms / 1000) : Math.floor(-ms / 1000);
  const t = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  return ms > 0 || s === 0 ? t : `−${t}`;
}

// L'allarme deve suonare: le attività che lo precedono sono fatte, quella che lo spegne no.
export const shouldStart = (save, cfg) => cfg.after.every(id => save.act[id]) && !save.act[cfg.activity];
