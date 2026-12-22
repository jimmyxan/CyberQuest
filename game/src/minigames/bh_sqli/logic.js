// Regole dell'attività bh_sqli (livello 1), senza DOM e senza testi. Specifica: docs/blackhat_sqli.md §6.
import {
  TILES, MAX_TILES, OBSERVE_TILES, SOLUTION, QUERY, USER, ROWS, DEFENCES, RIGHT_DEFENCE, FIELDS, RIGHT_SLOTS,
} from './data.js';

export const PHASES = ['observe', 'attack', 'fix', 'retry'];
export const HINT2_AFTER = 2;                                        // errori nella fase prima del suggerimento completo
export const SCORE = { start: 100, hint: 10, error: 2, min: 40 };

export const newGame = () => ({
  phase: 0,
  ready: false,        // la fase è completata: si può andare avanti
  won: false,
  fails: 0,            // tentativi a vuoto nella fase attuale
  errors: 0,           // risposte sbagliate che tolgono punti
  hint: 0,             // livello del suggerimento mostrato: 0, 1, 2
  hints2: 0,           // suggerimenti completi usati
  tried: false,        // osserva: ha premuto Accedi
  found: [],           // osserva: pezzi della query già riconosciuti
  tiles: [],           // attacca: tessere nel campo password
  defence: null,       // correggi: ultima difesa provata
  building: false,     // correggi: montaggio della query parametrizzata
  slots: [null, null],
  relaunched: false,   // riprova: attacco rilanciato
  result: null,        // ultima risposta del database
});

export const phaseId = g => PHASES[g.phase];
export const score = g => Math.max(SCORE.min, SCORE.start - g.hints2 * SCORE.hint - g.errors * SCORE.error);

// ----- la query -----

// Testo che le tessere scrivono nel campo: uno spazio tra una e l'altra, tranne prima della virgoletta.
export const valueOf = tiles => tiles.reduce(
  (s, id) => s + (s && TILES[id].kind !== 'quote' ? ' ' : '') + TILES[id].text, '');

// Come il database legge ogni tessera: prima della virgoletta è un dato, dopo è un comando,
// dopo il commento non viene letto.
export function roles(tiles) {
  let role = 'data';
  return tiles.map(id => {
    const { kind } = TILES[id];
    if (role === 'data' && kind === 'quote') { role = 'command'; return 'command'; }
    if (role === 'command' && kind === 'comment') { role = 'ignored'; return 'command'; }
    return role;
  });
}

// Risposta del database: { rows, why } oppure { error: true, why }.
export function evaluate(tiles) {
  const kinds = tiles.map(id => TILES[id].kind);
  const q = kinds.indexOf('quote');
  if (q < 0) return { rows: [], why: kinds.includes('always') || kinds.includes('comment') ? 'stillData' : 'plain' };
  const rest = kinds.slice(q + 1);
  const c = rest.indexOf('comment');
  const active = c < 0 ? rest : rest.slice(0, c);
  if (active.includes('text')) return { error: true, why: 'stray' };
  if (c < 0) return { error: true, why: active.length ? 'leftover' : 'quoteOnly' };
  return active.includes('always') ? { rows: ROWS, why: 'success' } : { rows: [], why: 'commented' };
}

// La query pezzo per pezzo, con il ruolo di ognuno: code, data, command, ignored.
export function segments(tiles) {
  const r = roles(tiles);
  const out = [];
  for (const part of QUERY) {
    if (part.id === 'name') out.push({ id: 'name', role: 'data', text: USER });
    else if (part.id !== 'password') {
      const cut = part.id === 'end' && tiles.some((id, i) => TILES[id].kind === 'comment' && r[i] === 'command');
      out.push({ ...part, role: cut ? 'ignored' : 'code' });
    } else {
      let from = 0;
      for (let i = 1; i <= tiles.length; i++) {
        if (i < tiles.length && r[i] === r[from]) continue;
        const text = valueOf(tiles.slice(0, i)).slice(valueOf(tiles.slice(0, from)).length);
        out.push({ id: 'password', role: r[from], text });
        from = i;
      }
    }
  }
  return out;
}

// ----- le mosse -----
const fail = (g, costs = true) => { g.fails++; if (costs) g.errors++; };

// Pulsante Accedi del sito.
export function login(g) {
  const id = phaseId(g);
  if (g.ready || (id !== 'observe' && id !== 'attack')) return null;
  if (id === 'observe') {
    g.tried = true;
    g.result = evaluate(OBSERVE_TILES);
  } else {
    g.result = evaluate(g.tiles);
    // Provare le tessere è il modo di imparare: conta per il suggerimento, non toglie punti.
    if (g.result.why === 'success') g.ready = true; else fail(g, false);
  }
  return g.result;
}

// Osserva: il giocatore indica un pezzo scritto dall'utente.
export function pick(g, id) {
  if (phaseId(g) !== 'observe' || !g.tried || g.ready || g.found.includes(id)) return null;
  if (!QUERY.find(p => p.id === id)?.user) { fail(g); return 'wrong'; }
  g.found.push(id);
  g.ready = QUERY.filter(p => p.user).every(p => g.found.includes(p.id));
  return 'right';
}

export function toggleTile(g, id) {
  if (phaseId(g) !== 'attack' || g.ready || !TILES[id]) return;
  if (g.tiles.includes(id)) g.tiles = g.tiles.filter(x => x !== id);
  else if (g.tiles.length < MAX_TILES) g.tiles = [...g.tiles, id];
  g.result = null;
}

// Correggi: si può applicare anche una difesa sbagliata, e l'attacco passa di nuovo.
export function applyDefence(g, id) {
  if (phaseId(g) !== 'fix' || g.building || !DEFENCES.includes(id)) return null;
  g.defence = id;
  if (id === RIGHT_DEFENCE) { g.building = true; g.result = null; g.fails = 0; g.hint = 0; return 'right'; }
  g.result = evaluate(SOLUTION);
  fail(g);
  return 'wrong';
}

export function assign(g, field) {
  if (!g.building || g.ready || !FIELDS.includes(field) || g.slots.includes(field)) return;
  const free = g.slots.indexOf(null);
  if (free >= 0) g.slots[free] = field;
}
export function clearSlot(g, i) { if (g.building && !g.ready) g.slots[i] = null; }

export function applyTemplate(g) {
  if (!g.building || g.ready || g.slots.includes(null)) return null;
  if (RIGHT_SLOTS.every((f, i) => g.slots[i] === f)) { g.ready = true; return 'right'; }
  fail(g);
  g.slots = [null, null];
  return 'wrong';
}

// Riprova: con i parametri l'attacco è solo un dato, e nessuna riga ha quella password.
export function relaunch(g) {
  if (phaseId(g) !== 'retry') return;
  g.relaunched = true;
  g.result = { rows: [], why: 'blocked' };
}
export function normalUse(g) {
  if (phaseId(g) !== 'retry' || !g.relaunched) return;
  g.result = { rows: [USER], why: 'normal' };
  g.ready = true;
}

export function next(g) {
  if (!g.ready || g.won) return;
  if (g.phase === PHASES.length - 1) { g.won = true; return; }
  g.phase++;
  Object.assign(g, { ready: false, fails: 0, hint: 0, result: null });
}

// ----- suggerimenti -----
export const hintId = g => (phaseId(g) === 'fix' && g.building ? 'build' : phaseId(g));
export const canFullHint = g => g.fails >= HINT2_AFTER;
export function requestHint(g) {
  if (!g.hint) g.hint = 1;
  else if (g.hint === 1 && canFullHint(g)) { g.hint = 2; g.hints2++; }
}
