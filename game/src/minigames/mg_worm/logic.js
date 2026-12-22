// Regole dell'attività mg_worm, senza DOM e senza testi (specifica: docs/malwaregroove_worm.md),
// più il contagio della storia e il movimento nei mondi esplorabili.
//
// Una partita a un livello ("run") è un oggetto che non si modifica: ogni turno ne restituisce uno nuovo.
//   infected, patched, cut  id dei nodi infetti, dei nodi aggiornati e dei collegamenti isolati
//   used                    interventi usati
//   turn                    turni giocati
//   newly                   nodi infettati nell'ultimo turno
//   over, lost              simulazione finita; finita perché il Worm ha raggiunto il Server Archivio
import { LEVELS, STARS_NEEDED, ANSWERS } from './data.js';

export { LEVELS, STARS_NEEDED };
export const MAX_STARS = LEVELS.length * 3;

export const linkId = ([a, b]) => `${a}-${b}`;
const node = (level, id) => {
  const n = level.nodes.find(x => x.id === id);
  if (!n) throw new Error(`nodo sconosciuto: ${id}`);
  return n;
};
const link = (level, id) => {
  const l = level.links.find(x => linkId(x) === id);
  if (!l) throw new Error(`collegamento sconosciuto: ${id}`);
  return l;
};
const serverId = level => level.nodes.find(n => n.server).id;

export function newRun(level) {
  return {
    infected: level.nodes.filter(n => n.start === 'infected').map(n => n.id),
    patched: level.nodes.filter(n => n.start === 'patched').map(n => n.id),
    cut: [], used: 0, turn: 0, newly: [], over: false, lost: false,
  };
}

// Stato di un nodo: 'infected', 'patched', 'nopatch' o 'vulnerable'.
export function status(level, run, id) {
  const n = node(level, id);
  if (run.infected.includes(id)) return 'infected';
  if (run.patched.includes(id)) return 'patched';
  return n.start === 'nopatch' ? 'nopatch' : 'vulnerable';
}

// Collegamenti di un nodo, nell'ordine dei dati.
export const linksOf = (level, id) => level.links.filter(l => l[0] === id || l[1] === id).map(linkId);

// Nodi che il Worm infetterà alla prossima propagazione (regole 3 e 4): non infetti, non aggiornati,
// collegati a un nodo infetto da un collegamento non isolato. Un dispositivo senza patch si infetta come un vulnerabile.
export function threatened(level, run) {
  const out = new Set();
  for (const l of level.links) {
    if (run.cut.includes(linkId(l))) continue;
    for (const [from, to] of [[l[0], l[1]], [l[1], l[0]]]) {
      if (run.infected.includes(from) && ['vulnerable', 'nopatch'].includes(status(level, run, to))) out.add(to);
    }
  }
  return level.nodes.map(n => n.id).filter(id => out.has(id));
}

// Si può applicare la patch? 'ok', oppure il motivo del rifiuto (specifica §2.4, limiti degli strumenti).
export function checkPatch(level, run, id) {
  if (run.over) return 'over';
  const s = status(level, run, id);
  if (s === 'infected') return 'infected';
  if (s === 'nopatch') return 'nopatch';
  if (s === 'patched') return 'patched';
  return run.used >= level.budget ? 'noBudget' : 'ok';
}

// Si può isolare il collegamento? 'ok', oppure il motivo del rifiuto.
export function checkCut(level, run, id) {
  link(level, id);
  if (run.over) return 'over';
  if (run.cut.includes(id)) return 'cut';
  return run.used >= level.budget ? 'noBudget' : 'ok';
}

// Un turno (regola 2): prima l'intervento del giocatore, poi la propagazione del Worm.
// action: null (nessun intervento, "Avanza turno"), { type: 'patch', id } oppure { type: 'cut', id }.
export function playTurn(level, run, action = null) {
  if (run.over) throw new Error('simulazione già finita');
  let next = { ...run, turn: run.turn + 1 };
  if (action) {
    const why = action.type === 'patch' ? checkPatch(level, run, action.id)
      : action.type === 'cut' ? checkCut(level, run, action.id) : `azione sconosciuta: ${action.type}`;
    if (why !== 'ok') throw new Error(`intervento non permesso: ${why}`);
    next = action.type === 'patch'
      ? { ...next, patched: [...next.patched, action.id], used: run.used + 1 }
      : { ...next, cut: [...next.cut, action.id], used: run.used + 1 };
  }
  const newly = threatened(level, next);
  next = { ...next, infected: [...next.infected, ...newly], newly };
  const lost = next.infected.includes(serverId(level));
  // Regola 6: finisce quando il Worm raggiunge il Server o non può più raggiungere nessun nodo.
  return { ...next, lost, over: lost || threatened(level, next).length === 0 };
}

const meets = (run, rule) =>
  (rule.maxInfected === undefined || run.infected.length <= rule.maxInfected)
  && (rule.safe ?? []).every(id => !run.infected.includes(id));

// Stelle a simulazione finita: 0 se il Server Archivio è infetto, altrimenti da 1 a 3 (criteri in data.js).
export function starsFor(level, run) {
  if (!run.over) throw new Error('simulazione non finita');
  if (run.lost) return 0;
  if (meets(run, level.stars.three)) return 3;
  return meets(run, level.stars.two) ? 2 : 1;
}

// Un livello è aperto se è il primo, se il precedente ha almeno una stella, o se l'attività è già completata.
export const isUnlocked = (i, best, done) => done || i === 0 || best[i - 1] > 0;

// Progresso verso la fase 4 (il recupero): servono almeno STARS_NEEDED stelle E tutti i livelli completati.
// best: stelle migliori di ogni livello (0 = non completato).
export function progress(best) {
  const total = best.reduce((a, b) => a + b, 0);
  const missingLevels = best.map((s, i) => (s > 0 ? -1 : i)).filter(i => i >= 0);
  const missingStars = Math.max(0, STARS_NEEDED - total);
  return { total, missingLevels, missingStars, recoveryOpen: missingLevels.length === 0 && missingStars === 0 };
}

// Migliore punteggio: rigiocare non fa mai perdere stelle.
export const keepBest = (best, i, stars) => best.map((s, j) => (j === i ? Math.max(s, stars) : s));

// Domande della fase 4: question = 'worm', 'patch' o 'update'.
export const isRight = (question, i) => ANSWERS[question] === i;

// Ordine casuale delle risposte (Fisher–Yates): order[posizione] = indice originale della risposta.
// random si può passare per i test; di default è Math.random.
export function shuffledOrder(n, random = Math.random) {
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

// ---------- storia: il contagio nell'ufficio ----------
// Ordine del contagio lungo i cavi (fase 1): a ogni ondata il worm passa a tutti i vicini dei nodi già infetti.
// links = coppie [a, b]; restituisce le ondate, la prima è [start].
export function infectionWaves(links, start) {
  const waves = [[start]];
  const seen = new Set([start]);
  for (;;) {
    const next = [];
    for (const id of waves.at(-1)) {
      for (const [a, b] of links) {
        const other = a === id ? b : b === id ? a : null;
        if (other && !seen.has(other)) { seen.add(other); next.push(other); }
      }
    }
    if (!next.length) return waves;
    waves.push(next);
  }
}

// ---------- fase 4: il recupero del tuo computer ----------
// I passi vanno fatti in quest'ordine: prima si isola, poi si formatta, poi si aggiorna. Ogni passo ha la sua domanda.
//   cut         tagliare tutti i cavi del computer       askWorm    domanda: worm e virus
//   askPatch    domanda: la patch su un infetto          format     formattazione
//   stick       farsi dare la chiavetta dal tecnico      patch      installazione
//   askUpdate   domanda: perché aggiornare               done       computer recuperato
export const RECOVERY_STEPS = ['cut', 'askWorm', 'askPatch', 'format', 'stick', 'patch', 'askUpdate', 'done'];

// Cavi di un computer: l'altro capo di ognuno.
export const cablesOf = (links, id) => links.filter(l => l.includes(id)).map(([a, b]) => (a === id ? b : a));

// Stato del recupero: { step, left }, left = cavi ancora da tagliare. Non si modifica: ogni passo ne restituisce uno nuovo.
export const newRecovery = (links, id) => ({ step: 'cut', left: cablesOf(links, id) });
export function cutCable(state, id) {
  if (!state.left.includes(id)) return state;                 // già tagliato
  const left = state.left.filter(x => x !== id);
  return { left, step: left.length ? 'cut' : 'askWorm' };
}
// Conclude il passo step e passa al successivo; un passo fuori ordine è un errore del codice.
export function completeStep(state, step) {
  if (step === 'cut' || step === 'done' || state.step !== step) throw new Error(`passo fuori ordine: ${step} (atteso ${state.step})`);
  return { ...state, step: RECOVERY_STEPS[RECOVERY_STEPS.indexOf(step) + 1] };
}

// ---------- movimento nei mondi esplorabili (caselle), come in mg_botnet ----------
// Griglia: g[y][x] = true se la casella è bloccata. Il bordo è sempre muro.
export function makeGrid(cols, rows, rects) {
  const g = Array.from({ length: rows }, (_, y) => Array.from({ length: cols }, (_, x) => x === 0 || y === 0 || x === cols - 1 || y === rows - 1));
  for (const r of rects) {
    for (let y = r.y; y < r.y + (r.h ?? 1); y++) for (let x = r.x; x < r.x + (r.w ?? 1); x++) if (g[y]?.[x] !== undefined) g[y][x] = true;
  }
  return g;
}
export const isFree = (g, x, y) => g[y]?.[x] === false;
export const inside = (r, x, y) => x >= r.x && x < r.x + (r.w ?? 1) && y >= r.y && y < r.y + (r.h ?? 1);

// (x, y) è accanto al rettangolo, in orizzontale o in verticale (non in diagonale).
export function touches(r, x, y) {
  const w = r.w ?? 1, h = r.h ?? 1;
  const inX = x >= r.x && x < r.x + w, inY = y >= r.y && y < r.y + h;
  return (inX && (y === r.y - 1 || y === r.y + h)) || (inY && (x === r.x - 1 || x === r.x + w));
}

// Percorso più breve (in caselle libere) dalla casella from a una che soddisfa goal(x, y).
// Ritorna i passi senza la partenza: [] se si è già arrivati, null se non si può arrivare.
const STEPS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export function findPath(g, [sx, sy], goal) {
  if (goal(sx, sy)) return [];
  const prev = new Map([[`${sx},${sy}`, null]]);
  const queue = [[sx, sy]];
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i];
    for (const [dx, dy] of STEPS) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (!isFree(g, nx, ny) || prev.has(k)) continue;
      prev.set(k, `${x},${y}`);
      if (goal(nx, ny)) {
        const path = [];
        for (let c = k; c !== `${sx},${sy}`; c = prev.get(c)) path.unshift(c.split(',').map(Number));
        return path;
      }
      queue.push([nx, ny]);
    }
  }
  return null;
}

// L'oggetto con cui si può interagire da (x, y): prima quello verso cui si guarda, poi uno qualsiasi accanto.
export function nearTarget(targets, x, y, [dx, dy]) {
  const near = targets.filter(r => touches(r, x, y));
  return near.find(r => inside(r, x + dx, y + dy)) ?? near[0] ?? null;
}

// Direzione in cui guardare per avere davanti il rettangolo r, stando in (x, y) accanto a lui.
export function faceTo(r, x, y) {
  if (y < r.y) return [0, 1];
  if (y >= r.y + (r.h ?? 1)) return [0, -1];
  return x < r.x ? [1, 0] : [-1, 0];
}
