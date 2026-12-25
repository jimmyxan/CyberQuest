import { test } from 'node:test';
import assert from 'node:assert/strict';
import it from '../src/data/it.js';
import en from '../src/data/en.js';
import { ACTIVITIES, VILLAGES, NOTIFY_ON_COMPLETE } from '../src/logic/progress.js';
import { HINTS } from '../src/data/hints.js';
import { CHAPTERS, MAX_WORDS, wordCount } from '../src/logic/encyclopedia.js';

test('italiano e inglese hanno le stesse chiavi (RNF-4.4)', () => {
  assert.deepEqual(Object.keys(en).sort(), Object.keys(it).sort());
  for (const [k, v] of Object.entries(it)) assert.ok(v.trim() && en[k].trim(), `testo vuoto: ${k}`);
});

for (const [lang, T] of Object.entries({ it, en })) {
  test(`${lang}: nome, voce dell'Enciclopedia (max ${MAX_WORDS} parole) per ogni attività`, () => {
    for (const id of Object.values(ACTIVITIES).flat()) {
      for (const k of [`act.${id}`, `ency.${id}.title`, `ency.${id}.body`]) assert.ok(T[k], `${lang}: manca ${k}`);
      assert.ok(wordCount(T[`ency.${id}.body`]) <= MAX_WORDS, `${lang}: ency.${id}.body troppo lunga`);
    }
  });
  test(`${lang}: villaggi, capitoli, notifiche`, () => {
    for (const v of VILLAGES) assert.ok(T[`village.${v}`], `village.${v}`);
    for (const c of CHAPTERS) assert.ok(T[`chapter.${c}`], `chapter.${c}`);
    for (const n of Object.values(NOTIFY_ON_COMPLETE).flat()) assert.ok(T[`notif.${n.key}.${n.ref}`], `notif.${n.key}.${n.ref}`);
  });
  test(`${lang}: obiettivo a schermo per ogni attività giocabile: dove andare e cosa fare`, () => {
    for (const id of Object.keys(HINTS)) for (const k of [`quest.${id}`, `goal.${id}`]) assert.ok(T[k]?.length <= 64, `${lang}: ${k} manca o è lungo`);
    for (const v of VILLAGES) assert.ok(T[`quest.travel.${v}`], `quest.travel.${v}`);
  });
}
