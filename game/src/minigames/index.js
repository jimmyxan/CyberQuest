// Registro dei minigiochi e ciclo di vita delle attività (CLAUDE.md §6.6).
//
// Per aggiungere un minigioco: un file in questa cartella che esporta una funzione
//   async (ctx) => boolean      // true = attività completata, false = interrotta con Esci
// e una riga in MINIGAMES con l'id dell'attività (§1). La finestra è un overlay di index.html con un id proprio.
// Il motore si occupa di salvataggio, voce dell'Enciclopedia, notifiche e ritorno alla mappa.
import { ctx } from '../context.js';
import { ASSETS } from '../config/assets.config.js';
import { completeActivity as complete, NOTIFY_ON_COMPLETE, PHISHING_VILLAGES, phishingOf } from '../logic/progress.js';
import { storyVillage, reportBack } from '../logic/story.js';
import { toast, objective } from '../ui/hud.js';
import { alarmTimer } from '../ui/alarm.js';
import { el } from '../ui/dom.js';
import { play as rhPackets } from './rh_packets/index.js';
import { play as rhOsint } from './rh_osint/index.js';
import { play as rhIncident } from './rh_incident/index.js';
import { play as whPassword } from './wh_password/index.js';
import { play as whCrypto } from './wh_crypto/index.js';
import { play as whProtocols } from './wh_protocols/index.js';
import { play as bhPhishing } from './bh_phishing/index.js';
import { play as bhSsh } from './bh_ssh/index.js';
import { play as bhDos } from './bh_dos/index.js';
import { play as bhMitm } from './bh_mitm/index.js';
import { play as bhSqli } from './bh_sqli/index.js';
import { play as mgTrojan } from './mg_trojan/index.js';
import { play as mgAdware } from './mg_adware/index.js';
import { play as mgRansomware } from './mg_ransomware/index.js';
import { play as mgBotnet } from './mg_botnet/index.js';
import { play as mgWorm } from './mg_worm/index.js';
import { play as phishing } from './phishing/index.js';
import { play as wh2fa, prompt as wh2faPrompt } from './wh_2fa/index.js';

// Attività in cartella (LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §8): play({ lang, done, nick }).
const args = (c, id) => ({ lang: c.language, done: !!c.save.act[id], nick: c.save.nick });

export const MINIGAMES = {
  // media: video e foto dell'indagine, cioè gli ASSETS che cominciano con osint_ (osint_cctv -> cctv); quelli che mancano restano disegni
  rh_osint: c => rhOsint({ ...args(c, 'rh_osint'), media: Object.fromEntries(Object.entries(ASSETS).filter(([k]) => k.startsWith('osint_')).map(([k, v]) => [k.slice(6), v])) }),
  rh_packets: c => rhPackets(args(c, 'rh_packets')),
  // timer: il countdown dell'allarme partito sulla mappa (ui/alarm.js); senza allarme l'attività ne usa uno suo
  rh_incident: c => rhIncident({ ...args(c, 'rh_incident'), timer: alarmTimer() }),
  wh_password: c => whPassword(args(c, 'wh_password')),
  wh_crypto: c => whCrypto(args(c, 'wh_crypto')),
  wh_protocols: c => whProtocols(args(c, 'wh_protocols')),
  // answer: risposta data nel telefono del gioco ('yes' | 'no'), vedi PROMPTS
  wh_2fa: (c, extra) => wh2fa({ ...args(c, 'wh_2fa'), ...extra }),
  bh_phishing: c => bhPhishing(args(c, 'bh_phishing')),
  bh_ssh: c => bhSsh(args(c, 'bh_ssh')),
  bh_dos: c => bhDos(args(c, 'bh_dos')),
  bh_mitm: c => bhMitm(args(c, 'bh_mitm')),
  // part: ultima parte raggiunta (1 = difesa), così chi esce a metà non ricomincia da capo
  bh_sqli: c => bhSqli({ ...args(c, 'bh_sqli'), part: c.save.sqli?.part, reach: part => { c.save.sqli = { part }; c.persist(); } }),
  // wallpaper: la foto di Windows XP al posto della collina disegnata
  mg_trojan: c => mgTrojan({ ...args(c, 'mg_trojan'), wallpaper: ASSETS.wallpaper_adware }),
  mg_adware: c => mgAdware({ ...args(c, 'mg_adware'), wallpaper: ASSETS.wallpaper_adware }),
  mg_ransomware: c => mgRansomware({ ...args(c, 'mg_ransomware'), wallpaper: ASSETS.wallpaper_adware }),
  mg_botnet: c => mgBotnet(args(c, 'mg_botnet')),
  mg_worm: c => mgWorm(args(c, 'mg_worm')),
  // sfide di Mirtilla e di Ghost: un modulo solo, i messaggi cambiano con il villaggio
  ...Object.fromEntries(PHISHING_VILLAGES.map(v => [phishingOf(v), c => phishing({ ...args(c, phishingOf(v)), village: v })])),
};

// Attività che cominciano con una domanda nel telefono del gioco (ui/phone.js): lang -> { app, title, body, yes, no, icon }.
// La notifica che le avvia apre il telefono da sola, che non si chiude finché non si risponde;
// la risposta avvia il minigioco con extra = { answer: 'yes' | 'no' }.
export const PROMPTS = {
  wh_2fa: wh2faPrompt,
};

// Attività andate in errore in questa sessione: non si riavviano finché non si ricarica la pagina,
// così un minigioco rotto non blocca il giocatore in un ciclo (banner fisso -> errore -> banner fisso).
const broken = new Set();

// Un'attività si può giocare se ha un minigioco registrato che non è andato in errore.
export const isBroken = id => broken.has(id);
export const isPlayable = id => typeof MINIGAMES[id] === 'function' && !broken.has(id);

// Pulsante «Chiedi ad Ada» accanto a Esci (.exit) in ogni minigioco: apre la chat con Ada sopra la finestra (ui/chat.js).
function addHelp() {
  const exit = document.querySelector('[id^="mg-"] .exit');
  if (!exit) return false;
  exit.before(el('button', { type: 'button', class: 'ada-help', 'aria-label': ctx.t('ada.help.aria'), onclick: e => { e.stopPropagation(); ctx.emit('help'); } }, ctx.t('ada.help')));
  return true;
}

export async function startActivity(id, extra) {
  if (!isPlayable(id)) {
    toast(ctx.t(broken.has(id) ? 'activity.error' : 'activity.unavailable'));
    return false;
  }
  ctx.activity = id;
  ctx.open('minigame');
  objective(`goal.${id}`, false, 'activity');             // cosa fare, sopra la finestra per tutta l'attività
  let done = false, failed = false;
  const wait = new MutationObserver(() => { if (addHelp()) wait.disconnect(); });     // la finestra si riempie quando il suo CSS è pronto
  wait.observe(document.body, { childList: true, subtree: true });
  try { done = (await MINIGAMES[id](ctx, extra)) === true; }
  catch (e) { failed = true; console.error(`minigioco ${id}:`, e); }
  finally { wait.disconnect(); ctx.activity = null; ctx.close('minigame'); objective(done ? `goal.${id}` : null, done, 'activity'); }
  if (failed) {
    // Errore: l'attività resta non completata (nessun salvataggio parziale), il gioco riprende dalla mappa
    // e le notifiche che la avviano smettono di restare a schermo.
    broken.add(id);
    toast(ctx.t('activity.error'));
    ctx.emit('activityError', id);
    return false;
  }
  if (done) completeActivity(id);
  return done;
}

export function completeActivity(id) {
  const r = complete(ctx.save, id);
  ctx.persist();                                          // RF-9.1
  ctx.emit('activity', id);
  if (r.ency) ctx.notify({ key: 'ency', ref: id });       // "Nuova voce nell'Enciclopedia"
  for (const n of NOTIFY_ON_COMPLETE[id] ?? []) ctx.notify(n);
  // sfide sufficienti: chi guida il villaggio richiama il giocatore (scenes/story.js)
  if (r.unlocked && storyVillage(ctx.save) === r.unlocked && reportBack(ctx.save)) ctx.notify({ key: 'back', ref: r.unlocked });
  return r;
}
