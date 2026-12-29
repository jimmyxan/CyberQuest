// Lettura delle mappe Tiled (.tmj) senza Phaser: livelli, tipi e proprietà (CLAUDE.md §8).

// Proprietà di una mappa o di un oggetto: Tiled le salva come [{ name, type, value }].
export function prop(o, name, fallback = undefined) {
  const p = o?.properties;
  if (Array.isArray(p)) return p.find(x => x.name === name)?.value ?? fallback;
  return p?.[name] ?? fallback;
}

export const props = o => Object.fromEntries((o?.properties ?? []).map(p => [p.name, p.value]));

// Il tipo (in Tiled "Classe") di un oggetto.
export const typeOf = o => o.type || o.class || '';

export const objectLayer = (mapData, name) => mapData.layers.find(l => l.type === 'objectgroup' && l.name === name)?.objects ?? [];

// Apre un varco nelle collisioni dove c'è una porta: sulle facciate il muro copre anche la `door` e non ci si entrerebbe
// mai. Il varco è largo quanto le tile che la porta tocca, così la griglia dei percorsi lo vede. Vale per tutti quelli che leggono la mappa: fisica, percorsi, NPC. Ripeterla non cambia niente.
export function openDoors(mapData) {
  const layer = mapData.layers.find(l => l.type === 'objectgroup' && l.name === 'collisions'), { tilewidth: tw, tileheight: th } = mapData;
  for (const d of objectLayer(mapData, 'interactive').filter(o => typeOf(o) === 'door')) {
    const l = Math.floor(d.x / tw) * tw, t = Math.floor(d.y / th) * th, r = Math.ceil((d.x + d.width) / tw) * tw, b = Math.ceil((d.y + d.height) / th) * th;
    layer.objects = layer.objects.flatMap(o => {
      const R = o.x + o.width, B = o.y + o.height;
      if (o.x >= r || R <= l || o.y >= b || B <= t) return [o];
      const top = Math.max(o.y, t), low = Math.min(B, b);
      return [[o.x, o.y, R, top], [o.x, low, R, B], [o.x, top, l, low], [r, top, R, low]]      // sopra, sotto, a sinistra, a destra
        .filter(([x, y, x2, y2]) => x2 > x && y2 > y).map(([x, y, x2, y2]) => ({ ...o, x, y, width: x2 - x, height: y2 - y }));
    });
  }
}

// Si esce da un interno? Sull'uscita sempre; andando verso il basso anche accanto (slack px ai lati, metà sopra e sotto), così
// vale pure camminando contro il muro. r = { x, y, w, h }; (x, y) = piedi; vy = velocità verticale.
// to = arrivo di tocca e vai, se c'è: conta dove si va, non un passetto in basso all'inizio del percorso.
export function atExit(r, x, y, vy, slack, to) {
  if (to && !atExit(r, to.x, to.y, 1, slack)) return false;
  const inside = (dx, dy) => x >= r.x - dx && x < r.x + r.w + dx && y >= r.y - dy && y < r.y + r.h + dy;
  return inside(0, 0) || (vy > 0 && inside(slack, slack / 2));
}

// Passa una mappa al suo foglio compatto (tools/compact_tilesets.py): un solo tileset con le sole tile usate, rinumerate
// in ordine crescente. info = voce della mappa in data/compact.js. Ritorna false, senza toccare niente, se il foglio è
// di una versione diversa della mappa: si usano quelli completi. Ripeterla non cambia niente.
export function compactTiles(mapData, name, info) {
  const sheet = `${name}_compact`, ID = 0x1fffffff;       // i 3 bit alti sono i ribaltamenti
  if (!info) return false;
  if (mapData.tilesets[0].name === sheet) return true;
  const layers = mapData.layers.filter(l => l.type === 'tilelayer');
  const used = [...new Set(layers.flatMap(l => l.data.map(g => g & ID)))].filter(Boolean).sort((a, b) => a - b);
  if (used.length !== info.count || used.reduce((k, g) => (k * 31 + g) % 2147483647, 0) !== info.key) return false;
  const at = new Map(used.map((g, i) => [g, i + 1]));
  for (const l of layers) l.data = l.data.map(g => (g & ID ? ((g & ~ID) | at.get(g & ID)) >>> 0 : g));
  mapData.tilesets = [{ name: sheet, image: sheet, firstgid: 1, columns: info.columns, tilecount: info.columns * info.height / mapData.tileheight,
    imagewidth: info.width, imageheight: info.height, tilewidth: mapData.tilewidth, tileheight: mapData.tileheight, margin: 0, spacing: 0 }];
  return true;
}

// Testi italiani di una mappa che servono in maptext.en.js: titolo, cartelli, battute degli NPC (una per voce).
export function mapTexts(mapData) {
  const out = new Set();
  const title = prop(mapData, 'title');
  if (title) out.add(title);
  for (const o of objectLayer(mapData, 'interactive')) if (typeOf(o) === 'sign' && prop(o, 'text')) out.add(prop(o, 'text'));
  for (const o of objectLayer(mapData, 'spawn')) {
    if (typeOf(o) !== 'npc') continue;
    for (const k of ['lines', 'tasks', 'angry', 'done', 'tip'])
      for (const line of String(prop(o, k) ?? '').split('|').map(s => s.trim()).filter(Boolean)) out.add(line);
  }
  return [...out];
}

// Tile di una pianta (`breakable`), come rettangoli { layer, y, h }, in tile. Di un albero sono sue la chioma in `above` e la base, l'ultima
// riga, in `decor` (CLAUDE.md §8.2): il resto del rettangolo è di ciò che gli sta dietro o davanti. Un cespuglio è di una tile sola.
export const plantParts = ({ layers, ty, th }) => layers.split(',').map(s => s.trim())
  .map(layer => (th === 1 ? { layer, y: ty, h: 1 } : layer === 'above' ? { layer, y: ty, h: th - 1 } : { layer, y: ty + th - 1, h: 1 }));
