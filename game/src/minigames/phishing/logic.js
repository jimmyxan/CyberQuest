// Regole della sfida di phishing, senza DOM e senza testi. Specifica: docs/phishing_mirtilla.md.
export const MIN_CLUES = 3;     // indizi da segnare per dimostrare che è phishing
export const MAX_WRONG = 1;     // parti normali segnate per sbaglio ammesse (altrimenti basterebbe segnare tutto)

// Parti di un messaggio che si possono segnare, nell'ordine in cui si leggono.
export const parts = mail => [mail.address, mail.subject, ...(mail.headers ?? []).map(h => h.value), ...mail.body.flatMap(b => b.parts ?? [b.part])];

// Indizi di un messaggio, senza doppioni (due parti possono indicare lo stesso indizio).
export const cluesOf = mail => [...new Set(parts(mail).map(p => p.clue).filter(Boolean))];

// Giudizio: verdict = 'phish' | 'ok', marked = Set delle parti segnate.
// result: 'great' e 'right' superano il messaggio; 'danger', 'few', 'many' e 'false' no.
export function evaluate(mail, verdict, marked) {
  const clues = cluesOf(mail), found = clues.filter(c => [...marked].some(p => p.clue === c));
  const wrong = [...marked].filter(p => !p.clue).length;
  const base = { found, missed: clues.filter(c => !found.includes(c)), wrong };
  if (!clues.length) return { ...base, result: verdict === 'ok' ? 'right' : 'false' };
  if (verdict === 'ok') return { ...base, result: 'danger' };
  if (found.length < MIN_CLUES) return { ...base, result: 'few' };
  return { ...base, result: wrong > MAX_WRONG ? 'many' : 'great' };
}

export const passed = result => result === 'great' || result === 'right';

// Suggerimento dopo il secondo errore sullo stesso messaggio: un indizio non ancora segnato, a rotazione.
export const hintFor = (missed, errors) => (errors < 2 || !missed.length ? null : missed[(errors - 2) % missed.length]);
