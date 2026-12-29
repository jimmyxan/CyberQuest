import { test } from 'node:test';
import assert from 'node:assert/strict';
import { activityMarkers, varcoMarker, doorMarker, fitZoom, clampView, zoomAt, toEdge } from '../src/logic/minimap.js';

const obj = (type, p, x = 0, y = 0, w = 0, h = 0) =>
  ({ type, x, y, width: w, height: h, properties: Object.entries(p).map(([name, value]) => ({ name, value })) });
const mapOf = (...objects) => ({ layers: [{ type: 'objectgroup', name: 'interactive', objects }] });

test('segnaposto: attività, terminale e porte degli edifici con attività', () => {
  const house = mapOf(obj('activity', { id: 'wh_crypto' }, 5, 5), obj('exit', { targetMap: 'whitehat' }));
  const m = mapOf(
    obj('activity', { id: 'wh_password' }, 10, 20),
    obj('terminal', { id: 'terminal' }, 30, 40),
    obj('door', { targetMap: 'house_banca' }, 100, 200, 48, 48),      // interno esistente
    obj('door', { targetMap: 'house_bh_ssh' }, 300, 0, 48, 0),        // interno non ancora fatto: vale il nome
    obj('door', { targetMap: 'house_bh_sqli' }, 900, 900),            // stessa attività del terminale: un solo segnaposto
    obj('door', { targetMap: 'house_casa' }), obj('sign', { id: 'x' }), obj('varco', { id: 'varco' }));
  assert.deepEqual(activityMarkers(m, n => (n === 'house_banca' ? house : undefined)), [
    { id: 'wh_password', x: 10, y: 20 }, { id: 'bh_sqli', x: 30, y: 40 },
    { id: 'wh_crypto', x: 124, y: 224 }, { id: 'bh_ssh', x: 324, y: 0 }]);
});

test('Varco: sulla mappa o sulla porta dell\'edificio che lo contiene', () => {
  assert.deepEqual(varcoMarker(mapOf(obj('varco', { id: 'varco' }, 456, 144)), 'redhat'), { x: 456, y: 144 });
  assert.deepEqual(varcoMarker(mapOf(obj('door', { targetMap: 'house_x' }), obj('door', { targetMap: 'house_wh_lab' }, 192, 336, 96, 48)), 'house_wh_lab'), { x: 240, y: 360 });
  assert.equal(varcoMarker(mapOf(obj('sign', { id: 'x' })), 'house_wh_lab'), null);
});

test('casa del giocatore: sulla sua porta, e solo dove c\'è', () => {
  const home = obj('door', { targetMap: 'house_wh_home' }, 100, 200, 60, 48);
  assert.deepEqual(doorMarker(mapOf(obj('door', { targetMap: 'house_x' }), home), 'house_wh_home'), { x: 130, y: 224 });
  assert.equal(doorMarker(mapOf(obj('varco', { id: 'varco' }), obj('exit', { targetMap: 'house_wh_home' })), 'house_wh_home'), null);
});

test('vista: mappa intera al minimo, centro dentro i limiti', () => {
  assert.equal(fitZoom(100, 50, 800, 600), 8);
  assert.deepEqual(clampView({ cx: 0, cy: 0, z: 0 }, 100, 50, 800, 600, 48), { cx: 50, cy: 25, z: 8 });
  assert.deepEqual(clampView({ cx: 0, cy: 999, z: 100 }, 100, 50, 800, 480, 40), { cx: 10, cy: 44, z: 40 });
  assert.equal(clampView({ cx: 0, cy: 0, z: 1 }, 10, 10, 1000, 1000, 48).z, 100);   // interno piccolo: entra comunque tutto
});

test('zoom: il punto sotto il cursore resta fermo, anche ai limiti', () => {
  const v = { cx: 20, cy: 10, z: 10 }, n = zoomAt(v, 2, 100, -50, 5, 48);
  assert.equal(n.z, 20);
  assert.equal(n.cx + 100 / n.z, v.cx + 100 / v.z);
  assert.equal(n.cy - 50 / n.z, v.cy - 50 / v.z);
  assert.deepEqual(zoomAt({ cx: 1, cy: 1, z: 48 }, 2, 100, 100, 5, 48), { cx: 1, cy: 1, z: 48 });
});

test('segnaposto fuori dalla minimappa: sul bordo, nella stessa direzione', () => {
  assert.deepEqual(toEdge(10, 5, 200, 100, 10), { x: 10, y: 5, out: false });
  assert.deepEqual(toEdge(180, 0, 200, 100, 10), { x: 90, y: 0, out: true });
  assert.deepEqual(toEdge(-80, -80, 200, 100, 10), { x: -40, y: -40, out: true });
  assert.deepEqual(toEdge(0, 0, 200, 100, 10), { x: 0, y: 0, out: false });
});
