#!/usr/bin/env python3
"""Oggetti animati ricavati dai pack: assets/objects/<nome>.png, fotogrammi in fila (CLAUDE.md §8.3; MAP_ANIMS e FX in
game/src/config/animations.config.js).

  flag, windmill   copiati da Modern Exteriors
  campfire         fuoco di Modern Exteriors 32 tra i bastoncini già disegnati nella mappa di Malware Groove
  brazier          la fiamma dei bracieri del tempio, presa dalla mappa e fatta ondeggiare riga per riga
  crow             corvo di Modern Exteriors 32: 6 fotogrammi fermo, 6 in volo, verso sinistra
  pigeon           piccione di Modern Exteriors 48: 6 fotogrammi fermo; i 3 in volo li abbiamo disegnati noi (il pack non li ha)

Uso, dalla radice:  python3 tools/gen_objects.py      I file vanno nella cartella condivisa degli asset.
"""
import json, math
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PACK = ROOT / 'modernexteriors-win'
OUT = ROOT / 'assets/objects'
T = 48


def sheet(name, size):
    return Image.open(PACK / f'Modern_Exteriors_{size}x{size}/Animated_{size}x{size}/Animated_sheets_{size}x{size}/{name}_{size}x{size}.png').convert('RGBA')


def frames(im, w):
    return [im.crop((x, 0, x + w, im.height)) for x in range(0, im.width, w)]


def row(cells):
    out = Image.new('RGBA', (sum(c.width for c in cells), cells[0].height))
    x = 0
    for c in cells: out.paste(c, (x, 0)); x += c.width
    return out


def tiles(name, layer, x0, y0, w, h):
    """Un rettangolo di tile di un livello di una mappa."""
    m = json.loads((ROOT / f'maps/{name}.tmj').read_text())
    data = next(l for l in m['layers'] if l['name'] == layer)['data']
    out = Image.new('RGBA', (w * T, h * T))
    for y in range(h):
        for x in range(w):
            g = data[(y0 + y) * m['width'] + x0 + x] & 0x1fffffff
            if not g: continue
            ts = max((t for t in m['tilesets'] if t['firstgid'] <= g), key=lambda t: t['firstgid'])
            k, c = g - ts['firstgid'], ts['columns']
            im = Image.open(ROOT / f'assets/tilesets/{ts["name"]}.png').convert('RGBA')
            out.paste(im.crop((k % c * T, k // c * T, k % c * T + T, k // c * T + T)), (x * T, y * T))
    return out


def campfire():
    sticks = tiles('malwaregroove', 'decor', 39, 45, 2, 1)
    sticks.paste((0, 0, 0, 0), (28, 0, 61, T))                  # via il fuoco fermo, restano i bastoncini
    out = []
    for f in frames(sheet('Campfire', 32), 32):
        c = Image.new('RGBA', (2 * T, 2 * T))
        c.paste(sticks, (0, T))
        c.alpha_composite(f, (32, 2 * T - f.height))
        out.append(c)
    return row(out)


def brazier(n=6):
    src = tiles('malwaregroove', 'above', 23, 9, 1, 1)
    x0, y0, x1, y1 = src.getbbox()
    out = []
    for i in range(n):
        a = 2 * math.pi * i / n
        tall = 1 + .1 * math.sin(a)                              # si alza e si abbassa
        c = Image.new('RGBA', src.size)
        for y in range(T):
            sy = round(y1 - 1 - (y1 - 1 - y) / tall)
            if not y0 <= sy < y1: continue
            up = (y1 - y) / (y1 - y0)                            # 0 alla base, 1 in punta: la base sta ferma
            c.paste(src.crop((0, sy, T, sy + 1)), (round(3 * up * math.sin(a - up * 5)), y))
        out.append(c)
    return row(out)


def crow():
    idle = []
    for f in frames(sheet('Crow_idle_Left', 32), 64):
        c = Image.new('RGBA', (64, 64))
        c.paste(f, (0, 64 - f.height))
        idle.append(c)
    return row(idle + frames(sheet('Crow_Flap_Left', 32), 64))


# Piccione in volo visto dall'alto, testa in su: metà sinistra e colonna centrale; la destra è uguale, a specchio.
COLORS = {'b': '3a3a50', 'c': '9da3b7', 'd': '7d7f99', 'e': 'b1bac8', 'i': '54467f', 'j': '76689e'}
HEAD = ['............', '..........bb', '.........bjj', '.........bij']
WINGS = [
    ['...bbb...bij', '.bbdcdbbbbdc', 'bdccccccddcc', 'bccdccccccce', '.bdbcdccdcce', '..b.bdbcbbdc', '.....b.b.bdc', '.........bdc', '.........bbd'],
    ['......bb.bij', '....bbcdbbdc', '...bdccccdcc', '..bdcccccdce', '..bccdccdcce', '..bdb.bcbbdc', '...b...b.bdc', '.........bdc', '.........bbd'],
    ['.........bij', '.......bbbdc', '......bdcdcc', '......bccdce', '......bccdce', '......bdcbdc', '.......bcbdc', '.......bbbdc', '........bbbd'],
]
TAIL = ['.........bcb', '.........bcb', '..........bb']


def pigeon():
    cells = []
    for f in frames(sheet('Pigeon', 48), T):
        c = Image.new('RGBA', (72, T))
        c.paste(f, (12, 0))
        cells.append(c)
    for wings in WINGS:
        c = Image.new('RGBA', (24, 16))
        for y, half in enumerate(HEAD + wings + TAIL):
            for x, k in enumerate(half + half[-2::-1]):
                if k != '.': c.putpixel((x, y), (*bytes.fromhex(COLORS[k]), 255))
        cells.append(c.resize((72, T), Image.NEAREST))
    return row(cells)


if __name__ == '__main__':
    made = {'flag': sheet('School_Flag_1', 48), 'windmill': sheet('Additional_Houses_Wind_Mill', 48),
            'campfire': campfire(), 'brazier': brazier(), 'crow': crow(), 'pigeon': pigeon()}
    for name, im in made.items():
        im.save(OUT / f'{name}.png', optimize=True)
        print(f'{name}.png {im.width}x{im.height}')
