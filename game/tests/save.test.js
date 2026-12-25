import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newSave, migrate, load, store, isValidNick, needsTour, SAVE_KEY, SAVE_VERSION } from '../src/logic/save.js';

const mem = (init = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), m };
};

test('nickname: 3-16 lettere, cifre, trattino basso', () => {
  for (const ok of ['abc', 'Player_1', 'a'.repeat(16)]) assert.ok(isValidNick(ok), ok);
  for (const bad of ['ab', 'a'.repeat(17), 'con spazio', 'àccento', 'x-y', '', null]) assert.ok(!isValidNick(bad), String(bad));
});

test('salva e rilegge', () => {
  const s = mem(), save = newSave({ lang: 'en', nick: 'neo_1', skin: 'scout1' });
  save.act.wh_password = true;
  assert.ok(store(s, save));
  const r = load(s);
  assert.equal(r.corrupt, false);
  assert.deepEqual(r.save, save);
  assert.equal(r.save.v, SAVE_VERSION);
});

test('nessun salvataggio: nuova partita, non corrotto', () => {
  assert.deepEqual(load(mem()), { save: null, corrupt: false });
});

test('salvataggio corrotto o sconosciuto: nuova partita (RNF-5.4)', () => {
  for (const bad of ['{rotto', '42', 'null', '[]', JSON.stringify({ v: 99, lang: 'it', nick: 'abc' }),
    JSON.stringify({ v: 1, lang: 'fr', nick: 'abc' }), JSON.stringify({ v: 1, lang: 'it', nick: 'a' })]) {
    const r = load(mem({ [SAVE_KEY]: bad }));
    assert.equal(r.save, null, bad);
    assert.equal(r.corrupt, true, bad);
  }
});

test('storage che lancia eccezioni non blocca il gioco', () => {
  const broken = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } };
  assert.deepEqual(load(broken), { save: null, corrupt: false });
  assert.equal(store(broken, {}), false);
});

test('campi mancanti o di tipo sbagliato tornano ai valori iniziali', () => {
  const s = migrate({ v: 1, lang: 'it', nick: 'abc', act: 'x', ency: { unlocked: 'no' }, ctrl: 'mouse', talked: null });
  assert.deepEqual(s.act, {});
  assert.deepEqual(s.ency, { unlocked: [], read: [] });
  assert.deepEqual(s.talked, {});
  assert.equal(s.ctrl, 'auto');
  assert.equal(s.minimap, 'medium');           // salvataggi precedenti alla minimappa
  assert.equal(migrate({ v: 1, lang: 'it', nick: 'abc', minimap: 'enorme' }).minimap, 'medium');
  assert.equal(migrate({ v: 1, lang: 'it', nick: 'abc', minimap: 'off' }).minimap, 'off');
  assert.deepEqual(s.notif, {});
});

test('comandi touch: vecchi salvataggi e valori sconosciuti tornano ai predefiniti', () => {
  const old = newSave({ lang: 'it', nick: 'abc', skin: 'x' });
  delete old.move; old.hand = 'piedi';
  const s = migrate(old);
  assert.equal(s.move, 'stick');
  assert.equal(s.hand, 'right');
});

test('tutorial: una volta sola, e solo a chi non ha ancora completato attività', () => {
  const s = newSave({ lang: 'it', nick: 'abc', skin: 'x' });
  assert.equal(needsTour(s), true);
  assert.equal(needsTour({ ...s, tour: true }), false);
  assert.equal(needsTour({ ...s, act: { wh_crypto: true } }), false);
  const old = { ...s };
  delete old.tour;
  assert.equal(migrate(old).tour, false);
});

test('ripresa: i salvataggi senza posizione, o con una non valida, partono senza', () => {
  const s = newSave({ lang: 'it', nick: 'abc', skin: 'x' });
  assert.deepEqual(migrate({ ...s, place: undefined }).place, { map: '', spawn: '' });
  assert.deepEqual(migrate({ ...s, place: 'redhat' }).place, { map: '', spawn: '' });
  assert.deepEqual(migrate({ ...s, place: { map: 'redhat', spawn: 'entrance' } }).place, { map: 'redhat', spawn: 'entrance' });
});
