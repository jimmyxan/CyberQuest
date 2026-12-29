// Minimappa sempre presente (in alto a sinistra) e mappa intera (tasto M): stesso disegno, viste diverse.
// La mappa si disegna una volta sola su un canvas ridotto; a ogni frame se ne copia una parte.
import { ctx } from '../context.js';
import { TILE } from '../config/assets.config.js';
import { KEYS, LAYER_DEPTH, MINIMAP, ALARM, TOUR, STORY } from '../config/game.config.js';
import { prop } from '../logic/tiled.js';
import { activityMarkers, varcoMarker, doorMarker, fitZoom, clampView, zoomAt, toEdge } from '../logic/minimap.js';
import { routeGrid, findRoute } from '../logic/route.js';
import { alarmOn } from './alarm.js';
import { tourTarget, tourStep } from '../scenes/tutorial.js';
import { storyMarker } from '../scenes/story.js';
import { isBriefed } from '../logic/story.js';
import { nextUp } from './quest.js';
import { input } from './input.js';
import { $ } from './dom.js';

const PX = MINIMAP.bitmapTile;
const COLORS = { bg: '#0a130e', todo: '#facc15', done: '#15803d', varco: '#38bdf8', home: '#fdba74', phone: '#c4b5fd', ink: '#07090b', player: '#e11d74', label: 'rgba(7,9,11,.85)', sonar: '124,255,160' };
const ANGLE = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 };

let map = null;                 // mappa attiva: immagine ridotta, dimensioni in tile, segnaposto
let view = null;                // vista della mappa intera
let route = null;               // percorso a schermo: { from: 'x,y,meta', tiles: [{ x, y }] }
const big = () => $('worldmap').querySelector('canvas');
const isOpen = () => ctx.overlays.has('map');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
// Negli interni la minimappa non serve e copre la stanza: resta la mappa intera (M o app Mappa).
const showMini = () => { $('minimap').hidden = !map || map.inside || ctx.save.minimap === 'off'; };

// ---------- immagine della mappa ----------
// Tileset ridotto a PX per tile: copiare le tile da qui è molto più veloce che ridurle una per una dall'originale.
function shrink(ts) {
  const img = ts.image.getSourceImage(), k = PX / ts.tileWidth;
  const c = document.createElement('canvas');
  c.width = Math.ceil(img.width * k);
  c.height = Math.ceil(img.height * k);
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'medium';
  g.drawImage(img, 0, 0, img.width * k, img.height * k);
  return { c, k };
}

function drawTiles(x0, y0, x1, y1) {
  const { g, layers, small } = map;
  g.clearRect(x0 * PX, y0 * PX, (x1 - x0) * PX, (y1 - y0) * PX);
  for (const l of layers)
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const t = l.data[y]?.[x], ts = t && t.index >= 0 ? t.tileset : null;
        const src = ts?.getTileTextureCoordinates(t.index);
        if (!src) continue;
        if (!small.has(ts)) small.set(ts, shrink(ts));
        const { c, k } = small.get(ts);
        g.setTransform(1, 0, 0, 1, (x + 0.5) * PX, (y + 0.5) * PX);
        g.rotate(t.rotation);
        g.scale(t.flipX ? -1 : 1, t.flipY ? -1 : 1);
        g.drawImage(c, src.x * k, src.y * k, PX, PX, -PX / 2, -PX / 2, PX, PX);
      }
  g.setTransform(1, 0, 0, 1, 0, 0);
}

// Chiamata dalla scena quando una mappa è pronta.
export function mapReady(scene) {
  const { width: w, height: h } = scene.map;
  const bitmap = document.createElement('canvas');
  bitmap.width = w * PX;
  bitmap.height = h * PX;
  const depth = l => LAYER_DEPTH[l.name] ?? LAYER_DEPTH.decor;
  const markers = activityMarkers(scene.mapData, name => scene.cache.tilemap.get(scene.keyOf(name))?.data);
  map = { w, h, bitmap, small: new Map(), g: bitmap.getContext('2d'), title: prop(scene.mapData, 'title', ''), village: prop(scene.mapData, 'village', ''),
    layers: [...scene.map.layers].sort((a, b) => depth(a) - depth(b)),
    markers,
    varco: varcoMarker(scene.mapData, STORY.varco[scene.village]),
    home: doorMarker(scene.mapData, STORY.start.map),
    phone: doorMarker(scene.mapData, MINIMAP.phone.map),
    // meta dell'allarme: il punto della sua attività o la porta dell'edificio che la contiene
    target: markers.find(m => m.id === ALARM.activity),
    data: scene.mapData, grid: null, inside: scene.mapName !== scene.village };
  route = null;
  drawTiles(0, 0, w, h);
  showMini();
}

// Tile cambiate (vegetazione rotta): x, y, larghezza e altezza in tile.
export function redrawTiles(x, y, w, h) {
  drawTiles(Math.max(0, x), Math.max(0, y), Math.min(map.w, x + w), Math.min(map.h, y + h));
}

// ---------- disegno ----------
// Adatta il canvas alla sua dimensione sullo schermo. Ritorna { g, w, h } in px CSS.
function prepare(canvas) {
  const w = canvas.clientWidth, h = canvas.clientHeight, dpr = devicePixelRatio || 1;
  const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
  if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { g, w, h };
}

function drawMap(g, v, w, h) {
  g.fillStyle = COLORS.bg;
  g.fillRect(0, 0, w, h);
  g.imageSmoothingEnabled = v.z * (devicePixelRatio || 1) < PX;      // ingrandita resta a pixel nitidi
  g.imageSmoothingQuality = 'medium';
  g.drawImage(map.bitmap, w / 2 - v.cx * v.z, h / 2 - v.cy * v.z, map.w * v.z, map.h * v.z);
}

// Attività da fare: segnaposto giallo con «!», la punta tocca il posto; fuori dalla minimappa la punta indica la direzione
// (angle: da che parte va la punta, π/2 = in basso; tip: quanto è lunga, in raggi della testa). now: è l'obiettivo attuale, più grande e con un alone che respira.
function drawTodo(g, x, y, r, { angle = Math.PI / 2, tip = 1.75, now = false } = {}) {
  const R = now ? r * 1.2 : r, far = R * tip, open = Math.acos(R / far);
  const cx = x - Math.cos(angle) * far, cy = y - Math.sin(angle) * far;        // centro della testa
  g.save();
  g.lineJoin = 'round';
  if (now) {                                                                    // un respiro ogni 1,6 s (RNF-9.1)
    const t = calm.matches ? 0.5 : (performance.now() % 1600) / 1600;
    g.globalAlpha = 1 - t;
    g.beginPath();
    g.arc(cx, cy, R * (1.1 + t * 0.9), 0, Math.PI * 2);
    g.lineWidth = Math.max(2, R * 0.3);
    g.strokeStyle = COLORS.todo;
    g.stroke();
    g.globalAlpha = 1;
  }
  g.beginPath();
  g.arc(cx, cy, R, angle + open, angle - open + Math.PI * 2);
  g.lineTo(x, y);
  g.closePath();
  outline(g, COLORS.todo);
  g.fillStyle = COLORS.ink;                                                     // «!» disegnato: nitido a ogni misura
  g.fillRect(cx - R * 0.17, cy - R * 0.62, R * 0.34, R * 0.72);
  g.fillRect(cx - R * 0.17, cy + R * 0.28, R * 0.34, R * 0.34);
  g.restore();
}

// Attività completata: bollino verde con la spunta bianca, più piccolo perché non serve più andarci.
function drawDone(g, x, y, r) {
  const R = r * 0.85;
  g.save();
  g.beginPath();
  g.arc(x, y, R, 0, Math.PI * 2);
  outline(g, COLORS.done);
  g.beginPath();
  g.moveTo(x - R * 0.48, y + R * 0.02); g.lineTo(x - R * 0.12, y + R * 0.4); g.lineTo(x + R * 0.52, y - R * 0.36);
  g.lineCap = g.lineJoin = 'round';
  g.lineWidth = Math.max(1.5, R * 0.3);
  g.strokeStyle = '#fff';
  g.stroke();
  g.restore();
}

// Riempie la forma con un bordo scuro e uno chiaro fuori: si stacca sia dai prati sia dalle mappe scure.
function outline(g, color) {
  for (const [w, c] of [[5, '#fff'], [3, COLORS.ink]]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
  g.fillStyle = color;
  g.fill();
}

// Il Varco: cerchio azzurro con il vortice.
function drawVarco(g, x, y, r) {
  g.save();
  g.translate(x, y);
  g.beginPath();
  g.arc(0, 0, r * 1.2, 0, Math.PI * 2);
  g.fillStyle = COLORS.varco;
  g.strokeStyle = COLORS.ink;
  g.lineWidth = 2;
  g.fill();
  g.stroke();
  g.lineCap = 'round';
  for (const a of [0, Math.PI]) { g.beginPath(); g.arc(Math.cos(a) * r * 0.35, Math.sin(a) * r * 0.35, r * 0.4, a, a + Math.PI * 1.1); g.stroke(); }
  g.restore();
}

// La casa del giocatore: casetta arancione con la porta.
function drawHome(g, x, y, r) {
  g.save();
  g.translate(x, y);
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(0, -r * 1.2); g.lineTo(r * 1.25, 0); g.lineTo(r * 0.85, 0); g.lineTo(r * 0.85, r); g.lineTo(-r * 0.85, r); g.lineTo(-r * 0.85, 0); g.lineTo(-r * 1.25, 0);
  g.closePath();
  outline(g, COLORS.home);
  g.fillStyle = COLORS.ink;
  g.fillRect(-r * 0.25, r * 0.2, r * 0.5, r * 0.8);
  g.restore();
}

// Sfida che arriva sul telefono (non si avvia qui): telefono viola con i puntini del codice; completata, il bollino verde.
function drawPhone(g, x, y, r) {
  if (ctx.save.act[MINIMAP.phone.activity]) return drawDone(g, x, y, r);
  g.save();
  g.translate(x, y);
  g.lineJoin = 'round';
  g.beginPath();
  g.rect(-r * 0.7, -r * 1.15, r * 1.4, r * 2.3);
  outline(g, COLORS.phone);
  g.fillStyle = COLORS.ink;
  g.fillRect(-r * 0.45, -r * 0.8, r * 0.9, r * 1.3);
  g.fillRect(-r * 0.15, r * 0.7, r * 0.3, r * 0.25);
  g.fillStyle = '#fff';
  for (const i of [-1, 0, 1]) g.fillRect(r * (i * 0.27 - 0.09), -r * 0.24, r * 0.18, r * 0.18);
  g.restore();
}

function drawLabel(g, x, y, text, color = '#fff') {
  g.font = 'bold 13px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const w = g.measureText(text).width + 12;
  g.fillStyle = COLORS.label;
  g.fillRect(x - w / 2, y, w, 20);
  g.fillStyle = color;
  g.fillText(text, x, y + 10.5);
}

// Freccia bianca in un cerchio magenta, colore che nelle mappe non c'è.
function drawPlayer(g, x, y, r, facing) {
  g.save();
  g.translate(x, y);
  g.beginPath();
  g.arc(0, 0, r * 1.6, 0, Math.PI * 2);
  g.fillStyle = COLORS.player;
  g.fill();
  for (const [width, color] of [[r * 0.5, COLORS.ink], [r * 0.25, '#fff']]) { g.lineWidth = width; g.strokeStyle = color; g.stroke(); }
  g.rotate(ANGLE[facing]);
  g.beginPath();
  g.moveTo(0, -r); g.lineTo(r * 0.8, r * 0.8); g.lineTo(0, r * 0.4); g.lineTo(-r * 0.8, r * 0.8); g.closePath();
  g.fillStyle = '#fff';
  g.fill();
  g.restore();
}

// ---------- percorso dell'allarme, del tutorial o della storia ----------
// Si ricalcola quando il giocatore cambia tile (circa 1 ms sulla mappa di Red Hat); null senza meta.
function routeFor(player) {
  const target = alarmOn() ? map.target : tourTarget(map.markers) ?? storyMarker();
  if (!target) return (route = null);
  const from = { x: Math.floor(player.x / TILE), y: Math.floor((player.y - 1) / TILE) };
  const key = `${from.x},${from.y},${target.x},${target.y}`;
  if (route?.from === key) return route.tiles;
  map.grid ??= routeGrid(map.data, ALARM.route.offRoad);
  const tiles = findRoute(map.grid, from, { x: Math.floor(target.x / TILE), y: Math.floor((target.y - 1) / TILE) }, ALARM.route.turn);
  route = { from: key, tiles };
  return tiles;
}

// Linea fucsia (allarme) o gialla (tutorial e storia) con il bordo scuro dal giocatore alla meta. at(x, y) = punto sullo schermo di un punto in tile.
// Restano solo gli angoli del percorso, raccordati con archi di raggio fino a ALARM.route.curve tile:
// curve morbide come in un navigatore invece di svolte a 90 gradi.
function drawRoute(g, tiles, player, at, width, z) {
  if (!tiles) return;
  const pts = [at(player.x / TILE, player.y / TILE), ...tiles.slice(1).map(t => at(t.x + 0.5, t.y + 0.5))]
    .filter((p, i, a) => i === 0 || i === a.length - 1
      || (a[i + 1][0] - p[0]) * (p[1] - a[i - 1][1]) !== (a[i + 1][1] - p[1]) * (p[0] - a[i - 1][0]));   // via i punti allineati
  const len = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  g.save();
  g.lineJoin = g.lineCap = 'round';
  g.beginPath();
  g.moveTo(...pts[0]);
  for (let i = 1; i < pts.length - 1; i++)
    g.arcTo(...pts[i], ...pts[i + 1], Math.min(ALARM.route.curve * z, len(pts[i - 1], pts[i]) / 2, len(pts[i], pts[i + 1]) / 2));
  if (pts.length > 1) g.lineTo(...pts.at(-1));
  for (const [w, c] of [[width + 4, COLORS.ink], [width, alarmOn() ? ALARM.route.color : TOUR.route]]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
  g.restore();
}

// Onda radar dal giocatore (al centro) agli angoli della minimappa: si attenua mentre si allarga.
function drawSonar(g, w, h) {
  const { everyMs, travelMs } = MINIMAP.sonar;
  const t = (performance.now() % everyMs) / travelMs;
  if (t >= 1) return;
  const x = w / 2, y = h / 2, r = t * Math.hypot(x, y);
  const trail = g.createRadialGradient(x, y, r * 0.6, x, y, r);
  trail.addColorStop(0, `rgba(${COLORS.sonar},0)`);
  trail.addColorStop(1, `rgba(${COLORS.sonar},.35)`);
  g.save();
  g.globalAlpha = 1 - t * 0.75;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = trail;
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = `rgb(${COLORS.sonar})`;
  g.stroke();
  g.restore();
}

// Prima le completate, poi quelle da fare e per ultima l'obiettivo attuale: resta sempre sopra.
// Prima che qualcuno le affidi, le sfide non si segnano.
const sorted = () => { const rank = m => (m.id === map.now ? 2 : ctx.save.act[m.id] ? 0 : 1); return (isBriefed(ctx.save, map.village) ? [...map.markers] : []).sort((a, b) => rank(a) - rank(b)); };

function drawMinimap(player) {
  const { g, w, h } = prepare($('minimap').querySelector('canvas'));
  if (!w) return;
  const v = { cx: player.x / TILE, cy: player.y / TILE, z: w / Math.min(MINIMAP.tilesWide, map.w * 1.3) };
  const r = Math.max(6, w / 32);
  drawMap(g, v, w, h);
  if (map.village === MINIMAP.sonar.village) drawSonar(g, w, h);
  drawRoute(g, routeFor(player), player, (x, y) => [w / 2 + (x - v.cx) * v.z, h / 2 + (y - v.cy) * v.z], Math.max(3, v.z * 0.4), v.z);
  if (map.home) {
    const x = w / 2 + (map.home.x / TILE - v.cx) * v.z, y = h / 2 + (map.home.y / TILE - v.cy) * v.z;
    drawHome(g, x, y, r);
    drawLabel(g, x, y + r + 4, ctx.t('map.home'));
  }
  if (map.phone) {
    const x = w / 2 + (map.phone.x / TILE - v.cx) * v.z, y = h / 2 + (map.phone.y / TILE - v.cy) * v.z;
    drawPhone(g, x, y, r);
    drawLabel(g, x, y + r * 1.15 + 4, ctx.t('map.phone'));
  }
  if (map.varco) drawVarco(g, w / 2 + (map.varco.x / TILE - v.cx) * v.z, h / 2 + (map.varco.y / TILE - v.cy) * v.z, r);
  // Segnaposto di (x, y) in px della mappa. Sul bordo solo ciò che resta da raggiungere, con la punta verso la direzione.
  const mark = (at, done, now) => {
    const dx = (at.x / TILE - v.cx) * v.z, dy = (at.y / TILE - v.cy) * v.z;
    if (!toEdge(dx, dy, w, h, 5).out) return done ? drawDone(g, w / 2 + dx, h / 2 + dy, r) : drawTodo(g, w / 2 + dx, h / 2 + dy, r, { now });
    if (done) return;
    // la testa resta tutta dentro il riquadro, la punta è verso la sfida
    const angle = Math.atan2(dy, dx), long = r * (now ? 1.2 : 1) * 2, p = toEdge(dx, dy, w, h, long + 4);
    drawTodo(g, w / 2 + p.x + Math.cos(angle) * long, h / 2 + p.y + Math.sin(angle) * long, r, { now, angle, tip: 2 });
  };
  for (const m of sorted()) mark(m, ctx.save.act[m.id], m.id === map.now);
  if (map.guest) mark(map.guest, false, true);  // chi aspetta il giocatore, o il Varco
  drawPlayer(g, w / 2, h / 2, r, player.facing);
}

function drawBig(player, dt) {
  const { g, w, h } = prepare(big());
  if (!w) return;
  const d = input.dir(), step = MINIMAP.panSpeed * dt / 1000;
  view ??= { cx: map.w / 2, cy: map.h / 2, z: 0 };       // z 0: clampView la porta a "mappa intera"
  view = clampView({ cx: view.cx + d.x * step / (view.z || 1), cy: view.cy + d.y * step / (view.z || 1), z: view.z }, map.w, map.h, w, h, MINIMAP.maxZoom);
  const at = p => [w / 2 + (p.x / TILE - view.cx) * view.z, h / 2 + (p.y / TILE - view.cy) * view.z];
  drawMap(g, view, w, h);
  drawRoute(g, routeFor(player), player, (x, y) => at({ x: x * TILE, y: y * TILE }), Math.max(3, view.z * 0.4), view.z);
  if (map.home) { const [x, y] = at(map.home); drawHome(g, x, y, 11); drawLabel(g, x, y + 16, ctx.t('map.home')); }
  if (map.phone) { const [x, y] = at(map.phone); drawPhone(g, x, y, 12); drawLabel(g, x, y + 18, ctx.t('map.phone')); }
  if (map.varco) { const [x, y] = at(map.varco); drawVarco(g, x, y, 12); drawLabel(g, x, y + 18, ctx.t('varco.name')); }
  for (const m of sorted()) ctx.save.act[m.id] ? drawDone(g, ...at(m), 13) : drawTodo(g, ...at(m), 12, { now: m.id === map.now });
  for (const m of sorted()) { const [x, y] = at(m), now = m.id === map.now; drawLabel(g, x, y + (ctx.save.act[m.id] ? 16 : 6), m.label, now ? COLORS.todo : '#fff'); }
  if (map.guest) {
    const [x, y] = at(map.guest);
    drawTodo(g, x, y, 12, { now: true });
    drawLabel(g, x, y + 6, map.guest.name, COLORS.todo);
  }
  drawPlayer(g, ...at(player), 14, player.facing);
}

// Chiamata dalla scena a ogni frame.
export function drawMaps(scene, dt) {
  map.guest = scene.mirtilla?.marker() ?? storyMarker();
  const tour = tourStep();
  map.now = map.guest ? null : tour ? (tour === 'activity' ? TOUR.activity : null) : nextUp();     // attività messa in evidenza
  if (!$('minimap').hidden) drawMinimap(scene.player);
  if (isOpen()) drawBig(scene.player, dt);
}

// ---------- mappa intera ----------
export function openMap() {
  if (ctx.busy() || !ctx.scene || ctx.scene.leaving) return;
  for (const m of map.markers) m.label = ctx.t(`act.${m.id}`);
  view = null;
  const root = $('worldmap');
  root.querySelector('.wm-home').hidden = !map.home;
  root.querySelector('.wm-phone').hidden = !map.phone;
  root.querySelector('.wm-title').textContent = ctx.mt(map.title);
  root.hidden = false;
  ctx.open('map');
  root.focus();
}

export function closeMap() {
  $('worldmap').hidden = true;
  document.activeElement?.blur();
  ctx.close('map');
}

export const toggleMap = () => (isOpen() ? closeMap() : openMap());

// Zoom attorno al punto (x, y) del canvas; senza punto, attorno al centro.
function zoom(f, x, y) {
  if (!view) return;
  const { clientWidth: w, clientHeight: h } = big();
  ctx.emit('mapzoom');
  view = zoomAt(view, f, (x ?? w / 2) - w / 2, (y ?? h / 2) - h / 2, fitZoom(map.w, map.h, w, h), MINIMAP.maxZoom);
}

// Trascinamento con un dito o col mouse, pinch con due dita, rotella.
function initGestures(canvas) {
  const pts = new Map();
  const mid = () => { const p = [...pts.values()]; return { x: p.reduce((s, q) => s + q.x, 0) / p.length, y: p.reduce((s, q) => s + q.y, 0) / p.length }; };
  const spread = () => { const [a, b] = [...pts.values()]; return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    if (pts.size < 2) pts.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
  });
  canvas.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId) || !view) return;
    const m0 = mid(), s0 = spread();
    pts.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    const m1 = mid(), s1 = spread();
    if (s0 && s1) zoom(s1 / s0, m0.x, m0.y);
    view = { ...view, cx: view.cx - (m1.x - m0.x) / view.z, cy: view.cy - (m1.y - m0.y) / view.z };
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(ev, e => pts.delete(e.pointerId));
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.002), e.offsetX, e.offsetY); }, { passive: false });
}

export function initMap() {
  const root = $('worldmap'), mini = $('minimap');
  mini.addEventListener('click', () => { mini.blur(); openMap(); });
  root.querySelector('.wm-in').addEventListener('click', () => zoom(MINIMAP.zoomStep));
  root.querySelector('.wm-out').addEventListener('click', () => zoom(1 / MINIMAP.zoomStep));
  root.querySelector('.wm-me').addEventListener('click', () => {
    const p = ctx.scene?.player;
    if (p && view) view = { cx: p.x / TILE, cy: p.y / TILE, z: Math.max(view.z, MINIMAP.meZoom) };
  });
  root.querySelector('.wm-close').addEventListener('click', closeMap);
  initGestures(big());
  addEventListener('keydown', e => {
    if (!isOpen() || e.ctrlKey || e.metaKey) return;
    if (KEYS.zoomIn.includes(e.code)) zoom(MINIMAP.zoomStep);
    else if (KEYS.zoomOut.includes(e.code)) zoom(1 / MINIMAP.zoomStep);
  });

  // Dimensione scelta nelle impostazioni: il CSS la trasforma in px secondo lo schermo.
  const apply = () => { $('corner').dataset.minimap = ctx.save?.minimap; showMini(); };
  ctx.on('minimap', apply);
  apply();
}
