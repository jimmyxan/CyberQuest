// Fogli compatti (tools/compact_tilesets.py): aggiornati, e con le stesse tile al loro posto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import COMPACT from '../src/data/compact.js';
import { TILED_TILESETS } from '../src/config/assets.config.js';
import { compactTiles } from '../src/logic/tiled.js';

const read = name => JSON.parse(readFileSync(new URL(`../../maps/${name}.tmj`, import.meta.url)));
const tiles = m => m.layers.filter(l => l.type === 'tilelayer').map(l => l.data);
const ID = 0x1fffffff;

for (const name of Object.keys(COMPACT)) {
  test(`foglio compatto di ${name}: se fallisce, python3 tools/compact_tilesets.py`, () => {
    const a = read(name), b = read(name);
    assert.ok(compactTiles(b, name, COMPACT[name]), 'il foglio è di una versione diversa della mappa');
    assert.ok(TILED_TILESETS[b.tilesets[0].name]);
    assert.deepEqual(Object.keys(a.tilesets[0]).filter(k => b.tilesets[0][k] === undefined), []);   // Phaser li vuole tutti
    assert.ok(COMPACT[name].width <= 4096 && COMPACT[name].height <= 4096);
    const used = [...new Set(tiles(a).flat().map(g => g & ID))].filter(Boolean).sort((x, y) => x - y);
    tiles(a).forEach((data, l) => data.forEach((g, i) => {
      const c = tiles(b)[l][i];
      assert.equal(c & ID ? used[(c & ID) - 1] : 0, g & ID);
      assert.equal(c >>> 29, g >>> 29);                    // ribaltamenti
    }));
    const once = JSON.stringify(b);
    assert.ok(compactTiles(b, name, COMPACT[name]));
    assert.equal(JSON.stringify(b), once);
  });
}

test('mappa cambiata dopo il foglio compatto: resta sui fogli completi', () => {
  const m = read('whitehat'), before = JSON.stringify(m);
  assert.equal(compactTiles(m, 'whitehat', { ...COMPACT.whitehat, key: 1 }), false);
  assert.equal(JSON.stringify(m), before);
});
