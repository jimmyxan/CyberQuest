// Mappe dell'elenco MAPS: tipi e proprietà degli oggetti ammessi (CLAUDE.md §8.3), sprite esistenti,
// traduzione inglese di ogni testo della mappa (§6.4).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAPS, CHARACTERS, TILED_TILESETS } from '../src/config/assets.config.js';
import { MAP_ANIMS, TILE_ANIMS, FX, EMOTES } from '../src/config/animations.config.js';
import { prop, typeOf, objectLayer, mapTexts, plantParts } from '../src/logic/tiled.js';
import { ACTIVITIES, VILLAGES } from '../src/logic/progress.js';
import { STORY } from '../src/config/game.config.js';
import mapEn from '../src/data/maptext.en.js';

const TYPES = {
  collisions: [''],
  spawn: ['player', 'npc', 'point'],
  interactive: ['activity', 'terminal', 'wardrobe', 'sign', 'door', 'exit', 'varco'],
  objects: ['breakable', 'anim', 'fx', 'gate', 'leaf', 'seat'],
};
const REQUIRED = {
  player: ['id'], npc: ['sprite', 'lines', 'gender'],
  activity: ['id'], terminal: ['id'], wardrobe: ['id'], sign: ['id', 'text'],
  door: ['id', 'targetMap', 'targetSpawn'], exit: ['id', 'targetMap', 'targetSpawn'], varco: ['id'],
  breakable: ['hp', 'layers', 'tx', 'ty', 'tw', 'th', 'cx', 'cy', 'cw', 'ch'], anim: ['kind'], fx: ['kind'], gate: [], leaf: ['door'], seat: ['dir'],
};

for (const name of MAPS) {
  test(`mappa ${name}`, () => {
    const m = JSON.parse(readFileSync(new URL(`../../maps/${name}.tmj`, import.meta.url)));
    const errs = [];
    for (const ts of m.tilesets) if (!TILED_TILESETS[ts.name]) errs.push(`tileset ${ts.name} non in TILED_TILESETS`);
    for (const [layer, types] of Object.entries(TYPES)) {
      for (const o of objectLayer(m, layer)) {
        const t = typeOf(o), what = `${layer}/${t || '(senza tipo)'} "${o.name}"`;
        if (!types.includes(t)) { errs.push(`${what}: tipo non ammesso`); continue; }
        for (const p of REQUIRED[t] ?? []) if (prop(o, p) === undefined || prop(o, p) === '') errs.push(`${what}: manca ${p}`);
        if (t === 'npc') {
          if (!CHARACTERS[prop(o, 'sprite')]) errs.push(`${what}: sprite ${prop(o, 'sprite')} non in CHARACTERS`);
          if (!['m', 'f'].includes(prop(o, 'gender'))) errs.push(`${what}: gender deve essere m o f`);
          if (prop(o, 'emote') && !EMOTES[prop(o, 'emote')]) errs.push(`${what}: emote ${prop(o, 'emote')} non in EMOTES`);
          if (prop(o, 'story') !== true && !(prop(o, 'hp') > 0)) errs.push(`${what}: serve hp (o story = true)`);
        }
        if (['activity', 'terminal', 'wardrobe', 'sign', 'varco'].includes(t) && !o.point) errs.push(`${what}: deve essere un punto`);
        if (t === 'anim' && !MAP_ANIMS[prop(o, 'kind')] && !TILE_ANIMS[prop(o, 'kind')]) errs.push(`${what}: kind ${prop(o, 'kind')} non in MAP_ANIMS o TILE_ANIMS`);
        if (t === 'anim' && TILE_ANIMS[prop(o, 'kind')] && [o.x, o.y, o.width, o.height].some(v => v % 48)) errs.push(`${what}: deve coprire tile intere`);
        if (t === 'door' && prop(o, 'activity')) {
          if (!Object.values(ACTIVITIES).flat().includes(prop(o, 'activity'))) errs.push(`${what}: attività ${prop(o, 'activity')} sconosciuta`);
          if (!objectLayer(m, 'spawn').some(s => prop(s, 'id') === `from_${prop(o, 'targetMap')}`)) errs.push(`${what}: manca lo spawn from_${prop(o, 'targetMap')}`);
        }
        if (t === 'gate' && !prop(o, 'layers')) {
          const a = MAP_ANIMS[prop(o, 'kind')], arm = objectLayer(m, 'collisions').filter(c => c.x >= o.x && c.y >= o.y && c.x + c.width <= o.x + o.width && c.y + c.height <= o.y + o.height);
          if (!a || [o.x, o.y].some(v => v % 48) || o.width !== a.w || o.height !== a.h) errs.push(`${what}: serve layers, oppure un kind di MAP_ANIMS con il rettangolo grande come il suo disegno, su tile intere`);
          if (arm.length !== 1 || [arm[0].x, arm[0].y, arm[0].width, arm[0].height].some(v => v % 48)) errs.push(`${what}: dentro il rettangolo serve una sola collisione, il braccio, su tile intere`);
        }
        if (t === 'fx' && !FX[prop(o, 'kind')]) errs.push(`${what}: kind ${prop(o, 'kind')} non in FX`);
      }
    }
    const ids = objectLayer(m, 'interactive').map(o => prop(o, 'id'));
    for (const o of objectLayer(m, 'objects')) {
      if (typeOf(o) === 'leaf' && !ids.includes(prop(o, 'door'))) errs.push(`leaf "${o.name}": nessuna porta o attività ${prop(o, 'door')}`);
      if (typeOf(o) === 'leaf' && !['both', 'left', 'right', undefined].includes(prop(o, 'slide'))) errs.push(`leaf "${o.name}": slide ${prop(o, 'slide')}`);
      const door = typeOf(o) === 'leaf' && objectLayer(m, 'interactive').find(d => typeOf(d) === 'door' && prop(d, 'id') === prop(o, 'door'));
      const all = door && objectLayer(m, 'objects').filter(l => typeOf(l) === 'leaf' && prop(l, 'door') === prop(o, 'door'));      // anche più ante: conta il centro dell'insieme
      if (door && Math.abs(door.x + door.width / 2 - (Math.min(...all.map(l => l.x)) + Math.max(...all.map(l => l.x + l.width))) / 2) > 6) errs.push(`porta "${door.name}" non centrata sulle sue ante`);
      if (typeOf(o) === 'seat' && !['down', 'left', 'right'].includes(prop(o, 'dir'))) errs.push(`seat "${o.name}": dir ${prop(o, 'dir')}`);
    }
    for (const text of mapTexts(m)) if (!(text in mapEn)) errs.push(`manca la traduzione in maptext.en.js: "${text}"`);
    assert.deepEqual(errs, []);
  });
}

test('due NPC uguali mai nello stesso villaggio, interni compresi', () => {
  const seen = {}, twice = [];
  for (const name of MAPS) {
    const m = JSON.parse(readFileSync(new URL(`../../maps/${name}.tmj`, import.meta.url)));
    for (const o of objectLayer(m, 'spawn')) if (typeOf(o) === 'npc') {
      const key = `${prop(m, 'village')}: ${prop(o, 'sprite')}`;
      if (seen[key]) twice.push(`${key} (${seen[key]}, ${o.name})`);
      seen[key] = o.name;
    }
  }
  assert.deepEqual(twice, []);
});

test('animazioni: lente (RNF-9.1), fumetti con righe della stessa lunghezza e colori esistenti', () => {
  for (const [k, a] of Object.entries(TILE_ANIMS)) assert.ok(a.ms * 0.85 >= 1000, k);
  const { palette, ...pics } = EMOTES;
  for (const [k, rows] of Object.entries(pics)) {
    assert.equal(new Set(rows.map(r => r.length)).size, 1, k);
    for (const c of rows.join('')) assert.ok(c === '.' || palette[c], `${k}: colore ${c}`);
  }
});

test('ogni villaggio ha il suo Varco, lo spawn davanti e chi lo guida, nella stessa mappa', () => {
  for (const v of VILLAGES) {
    const varchi = MAPS.filter(n => { const m = JSON.parse(readFileSync(new URL(`../../maps/${n}.tmj`, import.meta.url))); return prop(m, 'village') === v && objectLayer(m, 'interactive').some(o => typeOf(o) === 'varco'); });
    assert.deepEqual(varchi, [STORY.varco[v]]);
    const m = JSON.parse(readFileSync(new URL(`../../maps/${STORY.varco[v]}.tmj`, import.meta.url)));
    assert.ok(objectLayer(m, 'spawn').some(o => typeOf(o) === 'player' && prop(o, 'id') === 'varco'), v);
    assert.ok(objectLayer(m, 'spawn').some(o => typeOf(o) === 'npc' && o.name === STORY.host[v]), v);
  }
});

// Un albero che cade porta con sé solo le sue tile: quelle prese da plantParts sono tutte dello stesso disegno del tileset.
test('alberi: chioma in above, base in decor, niente pezzi di altri oggetti', () => {
  for (const name of MAPS) {
    const m = JSON.parse(readFileSync(new URL(`../../maps/${name}.tmj`, import.meta.url))), layer = Object.fromEntries(m.layers.filter(l => l.type === 'tilelayer').map(l => [l.name, l.data]));
    for (const o of objectLayer(m, 'objects').filter(o => typeOf(o) === 'breakable' && prop(o, 'th') > 1)) {
      const { tx, tw, ty, th } = Object.fromEntries(o.properties.map(p => [p.name, p.value])), from = new Set();
      for (const q of plantParts({ layers: prop(o, 'layers'), ty, th })) for (let y = q.y; y < q.y + q.h; y++) for (let x = tx; x < tx + tw; x++) {
        const gid = layer[q.layer][y * m.width + x], id = gid & 0x1fffffff, ts = m.tilesets.findLast(t => t.firstgid <= id);
        if (id) from.add(id - (gid & 0x80000000 ? tw - 1 - (x - tx) : x - tx) - (y - ty) * ts.columns);
      }
      assert.equal(from.size, 1, `${name}: albero in ${tx},${ty}`);
    }
  }
});
