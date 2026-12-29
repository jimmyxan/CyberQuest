// Ogni file citato in assets.config.js esiste (con maiuscole e minuscole giuste: Vercel è Linux).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import ICONS from '../src/data/icons.js';
import { ASSETS, CHARACTERS, MAPS, TILED_TILESETS, PLAYER_SKINS, PHISHING_NPC, mapPath } from '../src/config/assets.config.js';

const GAME = new URL('../index.html', import.meta.url);
const exists = rel => {
  const f = fileURLToPath(new URL(rel, GAME));
  try { return readdirSync(dirname(f)).includes(basename(f)); } catch { return false; }
};

test('file degli asset presenti (se mancano, aggiorna la copia della cartella condivisa)', () => {
  const paths = [...Object.values(ASSETS), ...Object.values(CHARACTERS).flatMap(c => [c[48].path, c[32].path]), ...MAPS.map(mapPath)];
  assert.deepEqual(paths.filter(p => !exists(p)), []);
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
