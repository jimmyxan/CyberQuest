// Suoni e farfuglio (logic/sound.js), musiche, NPC che non si possono colpire.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EFFECTS, LOUD, VOWELS, effect, loudness, pitchOf, speech, syllable, voiceHz } from '../src/logic/sound.js';
import { ASSETS, MAPS, PHISHING_NPC, mapPath } from '../src/config/assets.config.js';
import { STORY } from '../src/config/game.config.js';
import { VILLAGES } from '../src/logic/progress.js';
import { canHit, hit } from '../src/logic/combat.js';
import { objectLayer, props, typeOf } from '../src/logic/tiled.js';

const db = x => 20 * Math.log10(x);

test('effetti e sillabe hanno tutti lo stesso volume percepito e non distorcono', () => {
  const all = [...Object.keys(EFFECTS).map(n => [n, effect(n)]), ...['m', 'f', 'n'].flatMap(g => VOWELS.map(v => [`${g} ${v}`, syllable(v, g)]))];
  for (const [name, x] of all) {
    assert.ok(Math.abs(db(loudness(x)) - db(LOUD)) < 1, `${name}: ${db(loudness(x)).toFixed(1)} dB`);
    const peak = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    assert.ok(peak < 0.9, `${name}: picco ${peak}`);
    assert.ok(Math.abs(x[0]) < .02 && Math.abs(x.at(-1)) < .02, `${name}: comincia o finisce con uno schiocco`);
  }
});

test('ogni suono chiesto dal gioco esiste', () => {
  const src = new URL('../src/', import.meta.url);
  for (const f of ['ui/phone.js', 'ui/varco.js', 'scenes/WorldScene.js']) {
    const calls = [...readFileSync(new URL(f, src), 'utf8').matchAll(/(?<![.\w])play\(([^;]*)\);/g)].map(m => m[1]);
    assert.ok(calls.length, f);
    for (const c of calls) for (const [, name] of c.replace(/[!=]== '\w+'|n\.key/g, '').replace(/\w+: /g, '').matchAll(/'(\w+)'/g)) assert.ok(EFFECTS[name], `${f}: ${name}`);
  }
});

test('voci: donne e uomini sempre distinti, ognuno con la sua', () => {
  const names = ['Ada', 'Trevor', 'Joel Miller', 'Capitano Price', 'Mirtilla', 'Capitano Ghost', 'Lucia', 'Sara', 'coda_club_1', ''];
  const hz = g => names.map(n => voiceHz(g, n));
  assert.ok(Math.max(...hz('m')) * 1.4 < Math.min(...hz('f')));
  assert.equal(pitchOf('Ada'), pitchOf('Ada'));
  assert.ok(new Set(names.map(pitchOf)).size >= 8);
});

test('testo progressivo: arriva in fondo, veloce, con pause sulla punteggiatura e farfuglio solo sulle vocali', () => {
  const s = speech('Perché, tu chi sei... Ciao 🎈!');
  assert.equal(s.at(-1).n, 'Perché, tu chi sei... Ciao 🎈!'.length);
  assert.ok(s.every((x, i) => !i || (x.t > s[i - 1].t && x.n > s[i - 1].n)));
  const gap = i => s[i + 1].t - s[i].t;
  assert.ok(gap(6) > gap(0) && gap(20) > gap(6) && gap(19) === gap(0));
  assert.deepEqual([s[1].v, s[0].v], ['e', undefined]);
  assert.ok(s.filter(x => x.v).length >= 4);
  assert.ok(speech('a'.repeat(200)).at(-1).t < 5000);
  assert.deepEqual(speech(''), []);
});

test('una musica per villaggio più l\'allarme', () => {
  for (const m of [...VILLAGES, 'alarm']) assert.ok(ASSETS[`music_${m}`], m);
});

test('NPC necessari alla storia: invulnerabili', () => {
  const byMap = Object.fromEntries(MAPS.map(m => {
    const map = JSON.parse(readFileSync(new URL(`../${mapPath(m)}`, import.meta.url), 'utf8'));
    return [m, { npcs: objectLayer(map, 'spawn').filter(o => typeOf(o) === 'npc').map(o => ({ name: o.name, ...props(o) })),
      activity: objectLayer(map, 'interactive').some(o => ['activity', 'terminal'].includes(typeOf(o))) }];
  }));
  for (const v of VILLAGES) {
    const host = byMap[STORY.varco[v]].npcs.find(n => n.name === STORY.host[v]);
    assert.equal(host?.story, true, STORY.host[v]);
  }
  // chi affida una sfida sta accanto alla sua attività; mg_adware non ha nessuno
  for (const [m, { npcs, activity }] of Object.entries(byMap)) if (activity && npcs.length) assert.ok(npcs.some(n => n.story === true), `${m}: nessun NPC della storia`);
  for (const n of Object.values(byMap).flatMap(x => x.npcs)) {
    assert.ok(['m', 'f'].includes(n.gender), `${n.name}: gender, serve alla voce`);
    if (n.story !== true) continue;
    const target = { story: n.story, hp: 3 };
    for (let i = 0; i < 10; i++) assert.equal(hit(target), 'immune');
    assert.ok(!canHit(target) && target.hp === 3);
  }
  // Mirtilla e Ghost li crea scenes/mirtilla.js, non la mappa
  assert.match(readFileSync(new URL('../src/scenes/mirtilla.js', import.meta.url), 'utf8'), /gender: this\.who\.gender, story: true/);
  for (const n of Object.values(PHISHING_NPC)) assert.ok(['m', 'f'].includes(n.gender));
});
