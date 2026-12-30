import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newSave } from '../src/logic/save.js';
import { ACTIVITIES, VILLAGES, PHISHING_VILLAGES, phishingOf, isGuestTime, missing, isEnough, required, completeActivity, villageOf } from '../src/logic/progress.js';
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

test('Mirtilla è la terza sfida di White Hat, Ghost la penultima di Red Hat', () => {
  for (const [v, first] of [['whitehat', ['wh_password', 'wh_2fa']], ['redhat', ['rh_osint', 'rh_packets']]]) {
    const s = fresh();
    for (const id of first) { assert.ok(!isGuestTime(s, v)); completeActivity(s, id); }
    assert.ok(isGuestTime(s, v));
    completeActivity(s, phishingOf(v));
    assert.ok(!isGuestTime(s, v));
  }
});

test('sfide richieste: tutte, in ogni villaggio', () => {
  assert.deepEqual(VILLAGES.map(required), VILLAGES.map(v => ACTIVITIES[v].length));
  const s = fresh();
  for (const id of ACTIVITIES.whitehat.slice(0, 4)) completeActivity(s, id);
  assert.ok(!isEnough(s, 'whitehat'));
  assert.deepEqual(missing(s, 'whitehat'), ACTIVITIES.whitehat.slice(4));
  completeActivity(s, ACTIVITIES.whitehat[4]);
  assert.ok(isEnough(s, 'whitehat') && !missing(s, 'whitehat').length);
});

test('completare un\'attività: prima volta, voce dell\'Enciclopedia, sfide sufficienti una volta sola', () => {
  const s = fresh(), ids = ACTIVITIES.whitehat;
  assert.deepEqual(ids.map(id => completeActivity(s, id).unlocked), [null, null, null, null, 'whitehat']);
  assert.deepEqual(completeActivity(s, ids[0]), { first: false, ency: false, unlocked: null });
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
  const l = Notif.list(s);
  assert.deepEqual(l.map(n => n.id), ['act:wh_2fa', 'welcome:']);
  assert.equal(l[0].action, 'wh_2fa');
  assert.ok(!('action' in l[1]));
  Notif.markRead(s, 'welcome:');
  Notif.markRead(s, 'inesistente');
  assert.deepEqual(Notif.list(s).map(n => n.read), [false, true]);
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
