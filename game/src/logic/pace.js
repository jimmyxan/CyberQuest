// Pause fra una missione e l'altra (CLAUDE.md §6.7): quando mostrare l'obiettivo nuovo e quando far capitare un evento a sorpresa.
// Niente Phaser, niente DOM. Il tempo lo fa scorrere ui/quest.js, solo mentre si esplora liberamente.
// rest = ms prima dell'obiettivo nuovo (0 = si vede); surprise = ms prima dell'evento, Infinity = nessuno in arrivo.
const between = ([min, max], rnd) => min + rnd() * (max - min);

export const newPace = () => ({ rest: 0, surprise: Infinity });

// Fine di una missione. due = c'è un evento da far capitare: prende il posto dell'obiettivo nuovo, che aspetta la sua fine.
export function pause(p, due, cfg, rnd = Math.random) {
  p.surprise = due ? between(cfg.surprise, rnd) : Infinity;
  p.rest = due ? p.surprise : between(cfg.next, rnd);
}

// Passano dt ms: 'surprise' = capita l'evento, 'next' = si mostra l'obiettivo nuovo, null = niente.
export function tick(p, dt) {
  const waiting = p.rest > 0;
  p.rest = Math.max(0, p.rest - dt);
  p.surprise -= dt;
  if (p.surprise <= 0) { p.surprise = p.rest = Infinity; return 'surprise'; }      // l'obiettivo torna dopo l'evento, con una pausa
  return waiting && !p.rest ? 'next' : null;
}
