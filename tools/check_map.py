#!/usr/bin/env python3
"""Controlli del CLAUDE.md §8.5 su una o piu' mappe .tmj.  Uso: python3 tools/check_map.py maps/*.tmj"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VILLAGES = ('whitehat', 'blackhat', 'malwaregroove', 'redhat')
TILE_LAYERS = {'ground', 'path', 'water', 'decor', 'above', 'floor', 'rugs', 'walls', 'furniture'}
OBJ_LAYERS = {'collisions', 'spawn', 'interactive', 'objects'}


def prop(o, name):
    return next((p['value'] for p in o.get('properties', []) if p['name'] == name), None)


def spawn_ids(m):
    return {prop(o, 'id') for L in m['layers'] if L['name'] == 'spawn' for o in L['objects']}


def check(path, activity_seen):
    m, errs = json.loads(path.read_text()), []
    T, W, H = m['tilewidth'], m['width'], m['height']
    # 1. tile da 48 e tileset incorporati
    if T != 48 or m['tileheight'] != 48: errs.append('tile non 48x48')
    errs += [f'tileset esterno: {ts["source"]}' for ts in m['tilesets'] if 'source' in ts]
    # 2. nomi dei livelli
    errs += [f'livello non ammesso: {L["name"]}' for L in m['layers']
             if L['name'] not in (TILE_LAYERS if L['type'] == 'tilelayer' else OBJ_LAYERS)]
    # 3. texture in assets.config.js
    cfg = ROOT / 'game/src/config/assets.config.js'
    if cfg.exists():
        txt = cfg.read_text()
        errs += [f'tileset senza chiave in assets.config.js: {ts["name"]}' for ts in m['tilesets']
                 if not re.search(rf'\b{re.escape(ts["name"])}\b', txt)]
    else:
        print(f'  [3 saltato] {cfg.relative_to(ROOT)} non esiste ancora')
    # scala del personaggio (CLAUDE.md §7.2) e villaggio coerente col nome della mappa (§8.1)
    if prop(m, 'charScale') not in (32, 48): errs.append('proprieta\' charScale mancante o diversa da 32/48')
    v = prop(m, 'village')
    if v not in VILLAGES or (path.stem in VILLAGES and v != path.stem):
        errs.append(f'proprieta\' village non valida: {v} (villaggi: {", ".join(VILLAGES)}; in una mappa di villaggio = nome della mappa)')
    objs = {L['name']: L['objects'] for L in m['layers'] if L['type'] == 'objectgroup'}
    inter = objs.get('interactive', [])
    # 4. id unici in interactive
    ids = [prop(o, 'id') for o in inter]
    errs += [f'id mancante: oggetto {o["id"]}' for o, i in zip(inter, ids) if not i]
    errs += [f'id duplicato: {i}' for i in {i for i in ids if i and ids.count(i) > 1}]
    # 5. door/exit/portal puntano a mappe e spawn esistenti
    for o in inter:
        if o.get('type') in ('door', 'exit', 'portal'):
            target = path.parent / f'{prop(o, "targetMap")}.tmj'
            if not target.exists():
                errs.append(f'{prop(o, "id")}: mappa {target.name} inesistente')
            elif prop(o, 'targetSpawn') not in spawn_ids(json.loads(target.read_text())):
                errs.append(f'{prop(o, "id")}: spawn {prop(o, "targetSpawn")} inesistente in {target.name}')
    # 6. ogni attivita' una sola volta (anche tra mappe)
    for o in inter:
        if o.get('type') == 'activity':
            a = prop(o, 'id')
            if a in activity_seen: errs.append(f'attivita\' ripetuta: {a} (anche in {activity_seen[a]})')
            activity_seen[a] = path.name
    # 7-8. spawn fuori dalle collisioni e tutto raggiungibile dallo spawn default
    solid = [[False] * W for _ in range(H)]
    for o in objs.get('collisions', []):
        for y in range(int(o['y'] // T), int(-(-(o['y'] + o['height']) // T))):
            for x in range(int(o['x'] // T), int(-(-(o['x'] + o['width']) // T))):
                if 0 <= x < W and 0 <= y < H: solid[y][x] = True
    cell = lambda o: (min(W - 1, int(o['x'] // T)), min(H - 1, int(o['y'] // T)))
    spawns = objs.get('spawn', [])
    for o in spawns:
        x, y = cell(o)
        if solid[y][x]: errs.append(f'spawn {prop(o, "id")} dentro una collisione ({x},{y})')
    start = next((o for o in spawns if prop(o, 'id') == 'default'), None)
    if not start:
        errs.append('manca lo spawn default')
    else:
        seen, todo = set(), [cell(start)]
        while todo:
            x, y = todo.pop()
            if (x, y) in seen or not (0 <= x < W and 0 <= y < H) or solid[y][x]: continue
            seen.add((x, y)); todo += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
        for o in spawns + [o for o in inter if o.get('type') in ('door', 'exit', 'portal')]:
            # una porta e' raggiungibile se lo e' la casella sotto (le porte stanno sui muri)
            x, y = cell(o)
            if (x, y) not in seen and (x, y + 1) not in seen:
                errs.append(f'{o.get("type")} {prop(o, "id")} non raggiungibile da default')
    return errs


if __name__ == '__main__':
    seen, bad = {}, False
    for f in sys.argv[1:] or sorted((ROOT / 'maps').glob('*.tmj')):
        e = check(Path(f), seen)
        print(f'{Path(f).name}: ' + ('OK' if not e else f'{len(e)} errori'))
        for x in e: print('  -', x)
        bad |= bool(e)
    try:                                     # fogli compatti dei villaggi (§7.4)
        from compact_tilesets import problems
        old = problems()
    except ImportError:                      # senza Pillow il resto dei controlli vale lo stesso
        old = []
        print('fogli compatti: non controllati, manca Pillow')
    for x in old: print(f'{x}: lancia python3 tools/compact_tilesets.py')
    sys.exit(1 if bad or old else 0)
