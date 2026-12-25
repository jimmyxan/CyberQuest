// Enciclopedia del telefono: una voce per attività completata, divisa in capitoli (CLAUDE.md §1).
// I testi stanno in data/it.js ed en.js, chiavi `ency.<id>.title` e `ency.<id>.body`.

export const CHAPTERS = ['whitehat', 'blackhat', 'malwaregroove', 'redhat', 'phishing'];
export const MAX_WORDS = 60;   // RNF-1.2

const PREFIX = { wh_: 'whitehat', bh_: 'blackhat', mg_: 'malwaregroove', rh_: 'redhat', ph_: 'phishing' };

export const chapterOf = id => Object.entries(PREFIX).find(([p]) => id.startsWith(p))?.[1] ?? null;
export const wordCount = text => text.trim().split(/\s+/).filter(Boolean).length;

export function unlock(save, id) {
  if (!chapterOf(id) || save.ency.unlocked.includes(id)) return false;
  save.ency.unlocked.push(id);
  return true;
}

export function markRead(save, id) {
  if (save.ency.unlocked.includes(id) && !save.ency.read.includes(id)) save.ency.read.push(id);
}

export const unreadCount = save => save.ency.unlocked.filter(id => !save.ency.read.includes(id)).length;

// [{ id: capitolo, entries: [{ id, read }] }], voci nell'ordine di sblocco.
export function chapters(save) {
  return CHAPTERS.map(ch => ({
    id: ch,
    entries: save.ency.unlocked.filter(id => chapterOf(id) === ch).map(id => ({ id, read: save.ency.read.includes(id) })),
  }));
}
