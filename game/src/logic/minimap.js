// Mappa e minimappa: segnaposto delle attività e conti della vista, senza Phaser e senza DOM.
// Una vista è { cx, cy, z }: centro in tile e zoom in pixel per tile.
import { prop, typeOf, objectLayer } from './tiled.js';
import { ACTIVITIES, TERMINAL_ACTIVITY } from './progress.js';

const KNOWN = new Set(Object.values(ACTIVITIES).flat());
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// Attività avviate dagli oggetti di una mappa: [{ id, x, y }], in px.
function ownActivities(mapData) {
  return objectLayer(mapData, 'interactive').flatMap(o => {
    const id = typeOf(o) === 'activity' ? prop(o, 'id') : typeOf(o) === 'terminal' ? TERMINAL_ACTIVITY : null;
    return id ? [{ id, x: o.x + (o.width ?? 0) / 2, y: o.y + (o.height ?? 0) / 2 }] : [];
  });
}

// Segnaposto di una mappa: le sue attività e, sulle porte, quelle dentro gli edifici.
// interior(nome) = dati di un interno, se esiste; altrimenti vale il nome `house_<id attività>`.
export function activityMarkers(mapData, interior = () => undefined) {
  const out = ownActivities(mapData);
  for (const o of objectLayer(mapData, 'interactive')) {
    if (typeOf(o) !== 'door') continue;
    const target = String(prop(o, 'targetMap') ?? '');
    const inside = interior(target);
    const ids = inside ? ownActivities(inside).map(a => a.id) : [target.replace(/^house_/, '')].filter(id => KNOWN.has(id));
    for (const id of ids) out.push({ id, x: o.x + (o.width ?? 0) / 2, y: o.y + (o.height ?? 0) / 2 });
  }
  return out.filter((m, i) => out.findIndex(n => n.id === m.id) === i);
}

// Il Varco di un villaggio, in px: { x, y }, sulla mappa o sulla porta dell'edificio che lo contiene (inside = nome dell'interno). null se non c'è.
export function varcoMarker(mapData, inside) {
  const o = objectLayer(mapData, 'interactive').find(o => typeOf(o) === 'varco' || (typeOf(o) === 'door' && prop(o, 'targetMap') === inside));
  return o ? { x: o.x + (o.width ?? 0) / 2, y: o.y + (o.height ?? 0) / 2 } : null;
}

// La porta che dà su `target`, in px: { x, y }. null se in questa mappa non c'è.
export function doorMarker(mapData, target) {
  const o = objectLayer(mapData, 'interactive').find(o => typeOf(o) === 'door' && prop(o, 'targetMap') === target);
  return o ? { x: o.x + (o.width ?? 0) / 2, y: o.y + (o.height ?? 0) / 2 } : null;
}

// Zoom che fa entrare tutta la mappa.
export const fitZoom = (mapW, mapH, w, h) => Math.min(w / mapW, h / mapH);

// Vista dentro i limiti: zoom tra "mappa intera" e maxZoom, centro che non lascia uscire la mappa.
export function clampView(v, mapW, mapH, w, h, maxZoom) {
  const min = fitZoom(mapW, mapH, w, h);
  const z = clamp(v.z, min, Math.max(min, maxZoom));
  const axis = (c, size, screen) => (size * z <= screen ? size / 2 : clamp(c, screen / 2 / z, size - screen / 2 / z));
  return { cx: axis(v.cx, mapW, w), cy: axis(v.cy, mapH, h), z };
}

// Zoom di un fattore f tenendo fermo il punto (dx, dy), in px dal centro dello schermo.
// z si limita qui, altrimenti ai limiti di zoom la vista si sposterebbe.
export function zoomAt(v, f, dx, dy, minZoom, maxZoom) {
  const z = clamp(v.z * f, minZoom, Math.max(minZoom, maxZoom));
  return { cx: v.cx + dx / v.z - dx / z, cy: v.cy + dy / v.z - dy / z, z };
}

// Punto (dx, dy) dal centro di un riquadro w × h: se è fuori, va sul bordo nella stessa direzione.
export function toEdge(dx, dy, w, h, margin) {
  const s = Math.min(1, (w / 2 - margin) / Math.abs(dx || 1e-9), (h / 2 - margin) / Math.abs(dy || 1e-9));
  return { x: dx * s, y: dy * s, out: s < 1 };
}
