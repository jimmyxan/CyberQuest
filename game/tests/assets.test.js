// Ogni file citato in assets.config.js esiste (con maiuscole e minuscole giuste: Vercel è Linux).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import ICONS from '../src/data/icons.js';
import { ASSETS, CHARACTERS, MAPS, TILED_TILESETS, PLAYER_SKINS, PHISHING_NPC, mapPath } from '../src/config/assets.config.js';

const GAME = new URL('../index.html', import.meta.url);
const exists = rel => {
  const f = fileURLToPath(new URL(rel, GAME));
  try { return readdirSync(dirname(f)).includes(basename(f)); } catch { return false; }
};

test('file degli asset presenti (se mancano, git pull)', () => {
  const paths = [...Object.values(ASSETS), ...Object.values(CHARACTERS).flatMap(c => [c[48].path, c[32].path]), ...MAPS.map(mapPath)];
  assert.deepEqual(paths.filter(p => !exists(p)), []);
});

// Non usati, ma per ora restano (valx, 2026-12-29). Quando si tolgono, si svuota l'elenco.
const TO_REMOVE = ['npc_iris', 'npc_esploratrice', 'npc_ragazzo', 'npc_mg_pubblicitaria', 'npc_boscaiolo', 'npc_erborista', 'npc_sentinella',
  'postman1', 'postman3', 'assets/objects/barrier.png'];

// Chi clona deve poter giocare senza copiare niente, e in Git ci sono solo gli asset usati (CLAUDE.md §6.1).
test('asset in Git: tutti e solo quelli usati', t => {
  let inGit;
  try { inGit = execFileSync('git', ['ls-files', '-z', 'assets'], { cwd: fileURLToPath(new URL('../', GAME)), stdio: 'pipe' }).toString().split('\0').filter(Boolean); } catch { /* non è una copia Git */ }
  if (!inGit?.length) return t.skip('non è una copia Git');
  const used = [...Object.values(ASSETS), ...Object.values(CHARACTERS).flatMap(c => [c[48].path, c[32].path])].map(p => p.replace('../', ''));
  assert.deepEqual(used.filter(p => !inGit.includes(p)), [], 'usati ma non in Git: git add');
  assert.deepEqual(inGit.filter(p => !used.includes(p) && !TO_REMOVE.includes(p)), [], 'in Git ma non in assets.config.js');
  const maps = MAPS.map(m => readFileSync(new URL(mapPath(m), GAME), 'utf8')).join();
  const other = [...PLAYER_SKINS, ...Object.values(PHISHING_NPC).map(n => n.sprite), 'postman2', ...TO_REMOVE];     // postman2: Mirtilla con ?full
  assert.deepEqual(Object.keys(CHARACTERS).filter(c => !other.includes(c) && !maps.includes(`"${c}"`)), [], 'personaggi che nessuna mappa usa');
});

test('riferimenti interni della configurazione', () => {
  for (const k of Object.values(TILED_TILESETS)) assert.ok(ASSETS[k], k);
  for (const s of [...PLAYER_SKINS, ...Object.values(PHISHING_NPC).map(n => n.sprite)]) assert.ok(CHARACTERS[s], s);
});

test('icone del telefono: quadrate, ogni carattere ha il suo colore', () => {
  for (const [id, { rows, colors }] of Object.entries(ICONS)) for (const r of rows) {
    assert.equal(r.length, rows.length, id);
    for (const c of r) assert.ok(c === '.' || colors[c], `${id}: ${c}`);
  }
});
