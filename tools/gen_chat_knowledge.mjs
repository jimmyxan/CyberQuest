// Genera api/_knowledge.mjs: tutto ciò che l'AI di Ada sa del gioco (docs/chatbot_ada.md §6).
// Fonti: docs/chatbot_base.md, MANUALE.md dei minigiochi (§1 e §2), hints.js, it.js, mappe. Non modificare il risultato a mano.
// Uso, dalla radice: node tools/gen_chat_knowledge.mjs
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import it from '../game/src/data/it.js';
import en from '../game/src/data/en.js';
import { HINTS } from '../game/src/data/hints.js';
import { ACTIVITIES, VILLAGES } from '../game/src/logic/progress.js';

const at = p => new URL(`../${p}`, import.meta.url);
const read = p => readFileSync(at(p), 'utf8').replaceAll('\r\n', '\n');
export const OUT = 'api/_knowledge.mjs';

// Le sfide di phishing hanno un modulo solo. null = nessun manuale: il minigioco non c'è ancora.
function manual(id) {
  const p = `game/src/minigames/${id.startsWith('ph_') ? 'phishing' : id}/MANUALE.md`;
  if (!existsSync(at(p))) return null;
  const s = read(p).match(/^## 1\.[\s\S]*?(?=^## 3\.)/m)?.[0];
  if (!s) throw new Error(`${p}: mancano le sezioni «## 1.» e «## 2.» prima di «## 3.»`);
  return s.trim();
}

export function build() {
  const sheets = {}, missing = [];
  for (const v of VILLAGES) for (const id of ACTIVITIES[v]) {
    const m = manual(id);
    if (!m) { missing.push(id); continue; }
    if (!HINTS[id]) throw new Error(`${id}: mancano gli aiuti in game/src/data/hints.js`);
    const aids = l => HINTS[id][l].map(x => `- ${x}`).join('\n');
    sheets[id] = { village: v, title: { it: it[`act.${id}`], en: en[`act.${id}`] },
      text: `${m}\n\n## Da ricordare\n${it[`ency.${id}.body`]}\n\n## Aiuti: dove, cosa fare, indizi, soluzione\n${aids('it')}\n\n## Gli stessi in inglese, con i nomi inglesi dei pulsanti\n${aids('en')}` };
  }
  // Cartelli e nomi dei luoghi: servono per «dove sta…?».
  const places = VILLAGES.map(v => {
    const signs = JSON.parse(read(`maps/${v}.tmj`)).layers.flatMap(l => l.objects ?? [])
      .filter(o => (o.type || o.class) === 'sign').map(o => o.properties?.find(p => p.name === 'text')?.value).filter(Boolean);
    return `- ${it[`village.${v}`]}: ${signs.join(' / ') || 'nessun cartello'}`;
  }).join('\n');
  const commands = ['cmd.keyboard', 'cmd.touch.stick', 'cmd.touch.tap', 'cmd.touch'].map(k => `- ${k.slice(4)}: ${it[k].replaceAll('|', '; ')}`).join('\n');
  const base = `${read('docs/chatbot_base.md').trim()}\n\n**Cartelli sulle mappe**\n${places}\n\n**Comandi** (keyboard = tastiera, touch.stick = joystick, touch.tap = tocca e vai)\n${commands}`
    + (missing.length ? `\n\n**Sfide in preparazione, non ancora giocabili:** ${missing.map(id => it[`act.${id}`]).join(', ')}.` : '');
  const js = `// GENERATO da tools/gen_chat_knowledge.mjs: non modificare a mano.\nexport const BASE = ${JSON.stringify(base)};\n\nexport const SHEETS = ${JSON.stringify(sheets, null, 1)};\n`;
  return { js, sheets, missing, base };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { js, sheets, missing, base } = build();
  writeFileSync(at(OUT), js);
  console.log(`${OUT}: ${Object.keys(sheets).length} schede, base ${base.length} caratteri, in tutto ${js.length}.`);
  if (missing.length) console.log(`In preparazione (nessun manuale): ${missing.join(', ')}`);
  const used = new Set(Object.keys(sheets).map(id => (id.startsWith('ph_') ? 'phishing' : id)));
  const idle = readdirSync(at('game/src/minigames'), { withFileTypes: true }).filter(d => d.isDirectory() && !used.has(d.name)).map(d => d.name);
  if (idle.length) console.log(`Con manuale ma non ancora in progress.js: ${idle.join(', ')}`);
}
