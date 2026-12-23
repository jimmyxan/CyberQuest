// Dati dei profili, senza testi: gli id rimandano a targets.js.
// Per cambiare un profilo bastano questo file e i suoi testi: index.js non cambia.

// level: difficoltà da 1 a 6; la mail ha level + 2 spazi.
// facts: righe della carta d'identità, in ordine (le icone sono in pixel.js).
// slots: spazi della mail nell'ordine di lettura: [id, risposta giusta, altre risposte].
const profile = (id, level, facts, slots) => ({
  id, level, facts, slots: slots.map(([slot, right, ...wrong]) => ({ id: slot, right, options: [right, ...wrong] })),
});

export const TARGETS = [
  profile('pino', 1, ['waits', 'contact', 'habit', 'never'], [
    ['sender', 'courier', 'grandson', 'bank'],
    ['subject', 'parcel', 'invoice', 'server'],
    ['link', 'confirm', 'call', 'card'],
  ]),
  profile('dalia', 2, ['work', 'waits', 'habit', 'worry', 'never'], [
    ['sender', 'steam', 'roaster', 'tax'],
    ['subject', 'short', 'long', 'promo'],
    ['lever', 'noon', 'calm', 'police'],
    ['link', 'tap', 'file', 'form'],
  ]),
  profile('ivo', 3, ['work', 'contact', 'agenda', 'worry', 'habit', 'never'], [
    ['sender', 'boss', 'mate', 'chair'],
    ['subject', 'report', 'prize', 'transfer'],
    ['lever', 'five', 'week', 'fired'],
    ['sign', 'sala', 'rosa', 'office'],
    ['link', 'upload', 'password', 'gift'],
  ]),
  profile('nora', 4, ['work', 'contact', 'agenda', 'news', 'habit', 'dislikes', 'never'], [
    ['sender', 'elio', 'free', 'ink', 'bank'],
    ['subject', 'right', 'swapped', 'alarm', 'offer'],
    ['pretext', 'portal', 'iban', 'virus', 'lost'],
    ['detail', 'exact', 'swapped', 'about', 'later'],
    ['sign', 'elio', 'elia', 'team', 'bank'],
    ['link', 'view', 'pay', 'file', 'iban'],
  ]),
  profile('samir', 5, ['work', 'habit', 'news', 'contact', 'agenda', 'worry', 'dislikes', 'never'], [
    ['sender', 'watch', 'one', 'long', 'free'],
    ['subject', 'seven', 'four', 'vague', 'course'],
    ['greeting', 'code', 'dear', 'other', 'client'],
    ['pretext', 'loss', 'bad', 'account', 'phone'],
    ['detail', 'right', 'day', 'tonight', 'odd'],
    ['lever', 'eight', 'hours', 'past', 'fine'],
    ['link', 'graph', 'four', 'install', 'code'],
  ]),
  profile('kern', 6, ['work', 'agenda', 'news', 'contact', 'habit', 'worry', 'dislikes', 'never'], [
    ['sender', 'office', 'riva', 'tullio', 'award'],
    ['subject', 'slides', 'wrong', 'praise', 'travel'],
    ['greeting', 'doctor', 'director', 'friend', 'flattery'],
    ['pretext', 'versions', 'missing', 'hacked', 'album'],
    ['detail', 'right', 'old', 'title', 'vague'],
    ['lever', 'first', 'now', 'threat', 'after'],
    ['sign', 'olmo', 'riva', 'pay', 'nobody'],
    ['link', 'compare', 'file', 'fee', 'password'],
  ]),
];
