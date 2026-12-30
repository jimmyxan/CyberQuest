// Progressione: villaggi, attività, quante ne servono per andare avanti (CLAUDE.md §1, RF-2.3). La trama è in story.js.
import { unlock } from './encyclopedia.js';

export const VILLAGES = ['whitehat', 'blackhat', 'malwaregroove', 'redhat'];

// Sfida di phishing di Mirtilla: una a White Hat e una a Red Hat, obbligatoria. Non sta sulla mappa: la porta lei (scenes/mirtilla.js).
export const PHISHING_VILLAGES = ['whitehat', 'redhat'];
export const phishingOf = village => `ph_${village}`;
// Arriva dopo questo numero di altre sfide del villaggio: è la terza a White Hat e la penultima a Red Hat, prima dell'allarme.
export const GUEST_AFTER = 2;

// Attività obbligatorie per villaggio.
// Il podio di Malware Groove non è un'attività.
export const ACTIVITIES = {
  whitehat: ['wh_password', 'wh_crypto', 'wh_protocols', 'wh_2fa', phishingOf('whitehat')],
  blackhat: ['bh_ssh', 'bh_mitm', 'bh_dos', 'bh_phishing', 'bh_sqli'],
  malwaregroove: ['mg_trojan', 'mg_adware', 'mg_ransomware', 'mg_botnet', 'mg_worm'],
  redhat: ['rh_osint', 'rh_packets', phishingOf('redhat'), 'rh_incident'],      // rh_incident per ultima: la porta l'allarme (ALARM)
};

// Quante sfide servono per passare al villaggio successivo: parte del totale, arrotondata per eccesso (1 = tutte).
// `default` vale per tutti; una riga con il nome di un villaggio lo cambia solo lì.
export const UNLOCK_SHARE = { default: 1 };
export const required = village => Math.ceil(ACTIVITIES[village].length * (UNLOCK_SHARE[village] ?? UNLOCK_SHARE.default));

// Attività avviata dall'oggetto `terminal` (SQL injection).
export const TERMINAL_ACTIVITY = 'bh_sqli';

// Eventi a sorpresa: attività che capitano sul telefono qualche secondo dopo la fine di una missione (PACE in game.config.js), da quando
// `after` è completata. Non stanno sulla mappa e non sono mai l'obiettivo. notif = notifica che le avvia (logic/notifications.js).
export const SURPRISES = {
  wh_2fa: { after: 'wh_password', notif: { key: 'act', ref: 'wh_2fa', action: 'wh_2fa' } },
};
// L'evento che può capitare adesso, o undefined (playable: id -> boolean).
export const dueSurprise = (save, playable) => Object.entries(SURPRISES).find(([id, s]) => save.act[s.after] && !save.act[id] && playable(id))?.[1];

export const villageOf = id => VILLAGES.find(v => ACTIVITIES[v].includes(id)) ?? null;
export const missing = (save, village) => (ACTIVITIES[village] ?? []).filter(id => !save.act[id]);

export const doneCount = (save, village) => ACTIVITIES[village].length - missing(save, village).length;
export const isGuestTime = (save, village) => !save.act[phishingOf(village)] && doneCount(save, village) >= GUEST_AFTER;
export const isEnough = (save, village) => doneCount(save, village) >= required(village);

// Segna un'attività come completata e sblocca la sua voce dell'Enciclopedia.
// Ritorna { first, ency, villageDone }: first = prima volta; unlocked = villaggio che ha appena raggiunto le sfide richieste, o null.
export function completeActivity(save, id) {
  const village = villageOf(id);
  const was = !!village && isEnough(save, village);
  const first = !save.act[id];
  save.act[id] = true;
  const ency = unlock(save, id);
  return { first, ency, unlocked: village && !was && isEnough(save, village) ? village : null };
}
