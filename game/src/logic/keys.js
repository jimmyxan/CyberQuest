// Tasti che il browser non segnala come rilasciati: senza questo controllo il personaggio continua a correre da solo.
// held = codici dei tasti premuti; run = codici della corsa. Va chiamata a ogni keydown e keyup.
export function dropLost(held, e, run) {
  if (e.metaKey || e.altKey) held.clear();                  // con Cmd (macOS) o Alt (menu di Windows) il rilascio degli altri tasti può non arrivare
  if (!e.shiftKey) for (const c of run) held.delete(c);     // due Shift insieme: Windows segnala un rilascio solo
}
