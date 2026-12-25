// Progressione: villaggi, attività obbligatorie, passaggi tra villaggi (CLAUDE.md §1, RF-2.3).
import { unlock } from './encyclopedia.js';

export const VILLAGES = ['whitehat', 'blackhat', 'malwaregroove', 'redhat'];

// Sfida di phishing di Mirtilla: una per villaggio, obbligatoria. Non sta sulla mappa: la porta lei (scenes/mirtilla.js).
export const phishingOf = village => `ph_${village}`;

// Attività obbligatorie per villaggio.
// #TODO: bh_sqli non ha ancora il minigioco: con FREE_TRAVEL = false Black Hat non si può completare.
// Il podio di Malware Groove non è un'attività.
export const ACTIVITIES = {
  whitehat: ['wh_password', 'wh_crypto', 'wh_protocols', 'wh_2fa', phishingOf('whitehat')],
  blackhat: ['bh_ssh', 'bh_mitm', 'bh_dos', 'bh_phishing', 'bh_sqli', phishingOf('blackhat')],
  malwaregroove: ['mg_trojan', 'mg_adware', 'mg_ransomware', 'mg_botnet', 'mg_worm', phishingOf('malwaregroove')],
  redhat: ['rh_packets', 'rh_incident', phishingOf('redhat')],
};

// Attività avviata dall'oggetto `terminal` (SQL injection).
export const TERMINAL_ACTIVITY = 'bh_sqli';

// Notifiche che arrivano sul telefono al completamento di un'attività (key/ref/action: logic/notifications.js).
// ponytail: la 2FA arriva dopo le password; da rivedere con la specifica di White Hat.
export const NOTIFY_ON_COMPLETE = {
  wh_password: [{ key: 'act', ref: 'wh_2fa', action: 'wh_2fa' }],
};

export const villageOf = id => VILLAGES.find(v => ACTIVITIES[v].includes(id)) ?? null;
export const missing = (save, village) => (ACTIVITIES[village] ?? []).filter(id => !save.act[id]);
export const isComplete = (save, village) => missing(save, village).length === 0;

// Il passaggio verso il villaggio successivo è chiuso finché quello corrente non è completato;
// verso il precedente è sempre aperto.
export function portalLocked(save, fromVillage, toVillage) {
  const from = VILLAGES.indexOf(fromVillage), to = VILLAGES.indexOf(toVillage);
  return from >= 0 && to > from && !isComplete(save, fromVillage);
}

// Villaggio in cui riprendere: il primo non completato (o l'ultimo).
export const currentVillage = save => VILLAGES.find(v => !isComplete(save, v)) ?? VILLAGES.at(-1);

// Segna un'attività come completata e sblocca la sua voce dell'Enciclopedia.
// Ritorna { first, ency, villageDone }: first = prima volta; villageDone = villaggio appena completato o null.
export function completeActivity(save, id) {
  const village = villageOf(id);
  const wasDone = village ? isComplete(save, village) : false;
  const first = !save.act[id];
  save.act[id] = true;
  const ency = unlock(save, id);
  return { first, ency, villageDone: village && !wasDone && isComplete(save, village) ? village : null };
}
