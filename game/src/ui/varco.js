// Finestra del Varco, la macchina del tempo (#varco in index.html): scelta del viaggio, conto alla rovescia, FINE.
// La trama e i viaggi stanno in scenes/story.js; qui c'è solo ciò che si vede.
import { ctx } from '../context.js';
import { $, el } from './dom.js';
import { play } from './audio.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));
let answer = null;               // chiude la finestra con un pulsante aperta adesso

// mode: panel (scelta), trip (conto alla rovescia), end (FINE).
function paint(mode, { title = '', year = '', text = '', buttons = [] } = {}) {
  const root = $('varco');
  root.dataset.mode = mode;
  root.querySelector('.v-title').textContent = title;
  root.querySelector('.v-year').textContent = year;
  root.querySelector('.v-text').textContent = text;
  root.querySelector('.v-buttons').replaceChildren(...buttons);
  root.hidden = false;
  if (!ctx.overlays.has('varco')) ctx.open('varco');
}

export function hideVarco() {
  $('varco').hidden = true;
  document.activeElement?.blur();
  ctx.close('varco');
}

// Mostra i pulsanti e aspetta: ritorna l'id scelto, null se si chiude.
async function ask(mode, view, choices) {
  const picked = new Promise(r => { answer = r; });
  paint(mode, { ...view, buttons: choices.map(c => el('button', { type: 'button', class: `big ${c.cls ?? ''}`, onclick: () => answer?.(c.id) },
    c.year && el('b', {}, c.year), el('span', {}, c.text))) });
  $('varco').querySelector('.v-buttons button').focus();
  const id = await picked;
  answer = null;
  hideVarco();
  return id;
}

// trips: { prev, next }, villaggi in cui si può andare; year(villaggio) = anno scritto sul pulsante; label = testo al posto di «Avanti: …».
export function askTrip({ now, trips, year, label }) {
  const go = dir => trips[dir] && { id: trips[dir], cls: dir, year: String(year(trips[dir])), text: ctx.t(label ?? `varco.${dir}`, { village: ctx.t(`village.${trips[dir]}`) }) };
  return ask('panel', { title: ctx.t('varco.title'), year: String(now), text: ctx.t('varco.now') },
    [go('prev'), go('next'), { id: null, cls: 'no', text: ctx.t('varco.stay') }].filter(Boolean));
}

export const askEnd = () => ask('end', { title: ctx.t('varco.end'), text: ctx.t('varco.end.text') }, [{ id: 'on', text: ctx.t('varco.end.go') }]);
export const cancelVarco = () => answer?.(null);

// «3… 2… 1…». La finestra resta aperta e scura: la chiude chi l'ha chiamata, con hideVarco.
export async function countdown({ year, error, countMs, tripMs }) {
  if (error) { paint('trip', { title: ctx.t('varco.set', { year }), year: error, text: ctx.t('varco.error', { year: error }) }); await sleep(countMs * 3); }
  for (const n of ['3', '2', '1']) { paint('trip', { title: ctx.t('varco.set', { year: error ?? year }), year: n }); play('count'); await sleep(countMs); }
  paint('trip', { year: String(error ?? year) });
  play('trip');
  await sleep(tripMs);
}
