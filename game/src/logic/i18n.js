// Formattazione dei testi. `{name}` = variabile; `{g:o|a}` = forma maschile|femminile secondo vars.gender
// ("Lena è arrabbiat{g:o|a}"), CLAUDE.md §6.4.

export function format(str, vars = {}) {
  return String(str)
    .replace(/\{g:([^|}]*)\|([^}]*)\}/g, (_, m, f) => (vars.gender === 'f' ? f : m))
    .replace(/\{(\w+)\}/g, (all, k) => (k in vars ? String(vars[k]) : all));
}

// Battute di un NPC dalle proprietà della mappa: dopo un colpo `angry`, a villaggio completato `done`.
export function npcLines(props, { hit = false, villageDone = false } = {}) {
  const pick = (hit && props.angry) || (villageDone && props.done) || props.lines || '';
  return splitLines(pick);
}

export const splitLines = text => String(text).split('|').map(s => s.trim()).filter(Boolean);
