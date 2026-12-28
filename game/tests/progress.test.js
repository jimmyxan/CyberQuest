import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newSave } from '../src/logic/save.js';
import { ACTIVITIES, VILLAGES, PHISHING_VILLAGES, phishingOf, missing, isComplete, portalLocked, currentVillage, completeActivity, villageOf } from '../src/logic/progress.js';
import * as Ency from '../src/logic/encyclopedia.js';
import * as Notif from '../src/logic/notifications.js';

const fresh = () => newSave({ lang: 'it', nick: 'abc', skin: 'scout1' });

test('ogni attività sta in un solo villaggio', () => {
  const all = Object.values(ACTIVITIES).flat();
  assert.equal(new Set(all).size, all.length);
  assert.equal(villageOf('bh_ssh'), 'blackhat');
  assert.equal(villageOf('boh'), null);
});

test('sfida di phishing solo a White Hat e Red Hat, con la voce nel capitolo Phishing', () => {
  assert.deepEqual(VILLAGES.filter(v => ACTIVITIES[v].some(id => id.startsWith('ph_'))), PHISHING_VILLAGES);
  for (const v of PHISHING_VILLAGES) {
    assert.equal(villageOf(phishingOf(v)), v);
    assert.equal(Ency.chapterOf(phishingOf(v)), 'phishing');
  }
});

test('passaggi: verso il successivo chiuso finché il villaggio non è completo, verso il precedente aperto', () => {
  const s = fresh();
  assert.ok(portalLocked(s, 'whitehat', 'blackhat'));
  assert.ok(!portalLocked(s, 'blackhat', 'whitehat'));
  assert.ok(!portalLocked(s, 'whitehat', 'house_wh_password'));   // non è un villaggio
  for (const id of ACTIVITIES.whitehat) completeActivity(s, id);
  assert.ok(!portalLocked(s, 'whitehat', 'blackhat'));
});

test('sfide mancanti e villaggio corrente', () => {
  const s = fresh();
  assert.equal(currentVillage(s), 'whitehat');
  completeActivity(s, 'wh_password');
  assert.deepEqual(missing(s, 'whitehat'), ['wh_crypto', 'wh_protocols', 'wh_2fa', 'ph_whitehat']);
  for (const id of ACTIVITIES.whitehat) completeActivity(s, id);
  assert.ok(isComplete(s, 'whitehat'));
  assert.equal(currentVillage(s), 'blackhat');
  for (const v of VILLAGES) for (const id of ACTIVITIES[v]) completeActivity(s, id);
  assert.equal(currentVillage(s), VILLAGES.at(-1));
});

test('completare un\'attività: prima volta, voce dell\'Enciclopedia, villaggio completato una volta sola', () => {
  const s = fresh();
  const [last, ...rest] = [...ACTIVITIES.whitehat].reverse();
  for (const id of rest) assert.equal(completeActivity(s, id).villageDone, null);
  const r = completeActivity(s, last);
  assert.deepEqual(r, { first: true, ency: true, villageDone: 'whitehat' });
  assert.deepEqual(completeActivity(s, last), { first: false, ency: false, villageDone: null });
});

test('Enciclopedia: capitoli, sblocco, lettura', () => {
  const s = fresh();
  assert.equal(Ency.chapterOf('wh_crypto'), 'whitehat');
  assert.equal(Ency.chapterOf('ph_email_1'), 'phishing');
  assert.equal(Ency.chapterOf('xx'), null);
  assert.ok(!Ency.unlock(s, 'xx'));
  assert.ok(Ency.unlock(s, 'ph_email_1'));
  assert.ok(Ency.unlock(s, 'bh_dos'));
  assert.equal(Ency.unreadCount(s), 2);
  Ency.markRead(s, 'bh_dos');
  Ency.markRead(s, 'bh_dos');
  Ency.markRead(s, 'mai_sbloccata');
  assert.deepEqual(s.ency.read, ['bh_dos']);
  const ch = Ency.chapters(s);
  assert.deepEqual(ch.map(c => c.id), Ency.CHAPTERS);
  assert.deepEqual(ch.find(c => c.id === 'blackhat').entries, [{ id: 'bh_dos', read: true }]);
  assert.deepEqual(ch.find(c => c.id === 'phishing').entries, [{ id: 'ph_email_1', read: false }]);
  assert.equal(Ency.wordCount('  uno due\ntre '), 3);
});

test('notifiche: nessun doppione, ordine dalla più recente, lettura', () => {
  const s = fresh();
  assert.equal(Notif.push(s, { key: 'welcome' }, 1), 'welcome:');
  assert.equal(Notif.push(s, { key: 'welcome' }, 2), null);
  Notif.push(s, { key: 'act', ref: 'wh_2fa', action: 'wh_2fa' }, 5);
  assert.equal(Notif.unreadCount(s), 2);
  const l = Notif.list(s);
  assert.deepEqual(l.map(n => n.id), ['act:wh_2fa', 'welcome:']);
  assert.equal(l[0].action, 'wh_2fa');
  assert.ok(!('action' in l[1]));
  Notif.markRead(s, 'welcome:');
  Notif.markRead(s, 'inesistente');
  assert.equal(Notif.unreadCount(s), 1);
});

test('notifiche con attività: restano a schermo solo se l\'attività è da fare e giocabile', () => {
  const s = fresh();
  const n = { action: 'wh_2fa' };
  assert.ok(Notif.isPending(s, n, () => true));
  assert.ok(!Notif.isPending(s, n, () => false));            // minigioco assente o andato in errore
  assert.ok(!Notif.isPending(s, { key: 'welcome' }, () => true));
  assert.ok(!Notif.isPending(s, undefined, () => true));
  s.act.wh_2fa = true;
  assert.ok(!Notif.isPending(s, n, () => true));
});
