// Notifiche del telefono. Ogni notifica ha un id stabile (`<key>:<ref>`): una notifica già ricevuta
// non si ripete. key decide il testo (`notif.<key>` in it.js/en.js), ref è l'oggetto a cui si riferisce,
// action (facoltativa) è l'id dell'attività che si avvia toccando la notifica (es. wh_2fa).

export const notifId = (key, ref = '') => `${key}:${ref}`;

export function push(save, { key, ref = '', action }, now = Date.now()) {
  const id = notifId(key, ref);
  if (save.notif[id]) return null;
  save.notif[id] = { at: now, read: false, key, ref, ...(action && { action }) };
  return id;
}

export function markRead(save, id) {
  if (save.notif[id]) save.notif[id].read = true;
}

// Notifica che avvia un'attività ancora da fare e giocabile (playable: id -> boolean).
// Solo queste restano a schermo: se l'attività non esiste o è rotta la notifica si comporta come le altre.
export const isPending = (save, n, playable) => !!n?.action && !save.act[n.action] && playable(n.action);

export const unreadCount = save => Object.values(save.notif).filter(n => !n.read).length;

// Dalla più recente.
export const list = save => Object.entries(save.notif).map(([id, n]) => ({ id, ...n })).sort((a, b) => b.at - a.at);
