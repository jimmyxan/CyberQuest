#!/usr/bin/env python3
"""Fogli compatti: per le mappe di MAPS, un solo atlante con le sole tile usate (CLAUDE.md §7.4).

Mappe e fogli originali non cambiano: in Tiled si lavora come sempre. Il gioco, quando carica la mappa, rinumera le tile
con la stessa regola di qui (id usati in ordine crescente: compactTiles in game/src/logic/tiled.js).

  python3 tools/compact_tilesets.py           crea assets/tilesets/<mappa>_compact.png e game/src/data/compact.js
  python3 tools/compact_tilesets.py --check   controlla che siano aggiornati (lo fa anche check_map.py)

Da rilanciare dopo ogni modifica alle tile di quelle mappe o ai loro fogli.
"""
import json, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
MAPS = ('whitehat', 'blackhat', 'malwaregroove', 'redhat')
SHEETS, DATA = ROOT / 'assets/tilesets', ROOT / 'game/src/data/compact.js'
T, COLS, ID = 48, 64, 0x1fffffff                    # ID: il numero della tile senza i bit di ribaltamento


def build(name):
    m = json.loads((ROOT / f'maps/{name}.tmj').read_text())
    used = sorted({g & ID for l in m['layers'] if l['type'] == 'tilelayer' for g in l['data']} - {0})
    sets = [(t, Image.open(SHEETS / f'{t["name"]}.png').convert('RGBA')) for t in m['tilesets']]
    out, key = Image.new('RGBA', (COLS * T, -(-len(used) // COLS) * T)), 0
    for i, g in enumerate(used):
        t, im = max((s for s in sets if s[0]['firstgid'] <= g), key=lambda s: s[0]['firstgid'])
        assert not t.get('margin') and not t.get('spacing'), t['name']
        k = g - t['firstgid']; x, y = k % t['columns'] * T, k // t['columns'] * T
        out.paste(im.crop((x, y, x + T, y + T)), (i % COLS * T, i // COLS * T))
        key = (key * 31 + g) % 2147483647
    assert out.height <= 4096, f'{name}: foglio compatto troppo alto ({out.height} px)'
    return out, {'count': len(used), 'key': key, 'columns': COLS, 'width': out.width, 'height': out.height}


def source(infos):
    rows = ''.join(f'  {n}: {{ ' + ', '.join(f'{k}: {v}' for k, v in i.items()) + ' },\n' for n, i in infos.items())
    return ('// Generato da tools/compact_tilesets.py: non modificare a mano. key = impronta delle tile usate dalla mappa:\n'
            '// se non coincide, il foglio compatto è vecchio e il gioco usa i fogli completi.\n' f'export default {{\n{rows}}};\n')


def problems():
    built, errs = {n: build(n) for n in MAPS}, []
    for n, (im, _) in built.items():
        f = SHEETS / f'{n}_compact.png'
        if not f.exists() or Image.open(f).convert('RGBA').tobytes() != im.tobytes(): errs.append(f'{f.name} non aggiornato')
    if not DATA.exists() or DATA.read_text() != source({n: i for n, (_, i) in built.items()}): errs.append(f'{DATA.name} non aggiornato')
    return errs


if __name__ == '__main__':
    if '--check' in sys.argv:
        errs = problems()
        sys.exit('\n'.join(errs) + '\nLancia: python3 tools/compact_tilesets.py' if errs else 0)
    infos = {}
    for n in MAPS:
        im, infos[n] = build(n)
        im.save(SHEETS / f'{n}_compact.png', optimize=True)
        print(f'{n}: {infos[n]["count"]} tile, {im.width}x{im.height}, {im.width * im.height * 4 / 1e6:.0f} MB di memoria video')
    DATA.write_text(source(infos))
