#!/usr/bin/env python3
"""Il Varco, la macchina del tempo di ogni villaggio, e i pezzi che gli stanno attorno. Disegnati da noi (CLAUDE.md §7.3).

La stessa macchina in due grane: 3 px per White Hat e Red Hat (personaggio 48), 1 px per Black Hat e Malware Groove (32).
Anteprima:  python3 tools/varco_art.py anteprima.png
Foglio delle mappe esterne (assets/tilesets/varco_props.png):  python3 tools/varco_art.py --atlas
  colonne 0-2 varco48, 3-5 varco32, 6-7 il portone sulla torre di White Hat. Congelato: le mappe puntano alle sue tile (§8.1).
"""
import math, sys
from PIL import Image, ImageDraw

INK = '#1c1d2e'
STEEL, STEEL_L, STEEL_D, DARK = '#7d86a6', '#c3cbe2', '#4c5272', '#2c3048'
BRASS, BRASS_L, BRASS_D = '#d9a441', '#ffe08a', '#8f6426'
GLOW = ['#1a1450', '#2b2a8c', '#3558d6', '#38a4f0', '#7ce8ff', '#e8ffff']      # dal bordo del vortice al centro
AMBER = '#ffc84a'


def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def machine(W, H):
    """Anello di acciaio e ottone su una pedana, con il vortice dentro. W, H in pixel del disegno; la base sta sull'ultima riga."""
    im = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(im)
    u = W / 48                                                     # tutto e' in proporzione a un disegno largo 48
    n = lambda v: round(v * u)
    cx, cy, R, r = (W - 1) / 2, n(23), 20.5 * u, 14.2 * u          # anello esterno e vortice

    # pedana a due gradini, con la passerella davanti
    def step(x0, y0, x1, y1, top, front):
        d.rectangle((x0, y0, x1, y1), fill=INK)
        d.rectangle((x0 + 1, y0 + 1, x1 - 1, y1 - 1), fill=front)
        d.rectangle((x0 + 1, y0 + 1, x1 - 1, y0 + max(1, n(3))), fill=top)
        d.line((x0 + 1, y0 + 1, x1 - 1, y0 + 1), fill=STEEL_L)
    bottom = H - 1
    step(n(1), bottom - n(9), W - 1 - n(1), bottom - n(1), STEEL, DARK)
    step(n(5), bottom - n(15), W - 1 - n(5), bottom - n(7), STEEL, STEEL_D)
    for i in range(6):                                             # luci sul bordo della pedana
        x = n(4 + i * 7.6); d.rectangle((x, bottom - n(4), x + max(1, n(2)), bottom - n(3)), fill=GLOW[4] if i % 2 else AMBER)
    d.rectangle((n(17), bottom - n(12), W - 1 - n(17), bottom), fill=INK)
    d.rectangle((n(17) + 1, bottom - n(12) + 1, W - 2 - n(17), bottom - 1), fill=STEEL_D)
    for y in range(bottom - n(11), bottom, max(2, n(2.4))): d.line((n(17) + 1, y, W - 2 - n(17), y), fill=STEEL)

    # piloni che tengono l'anello
    for s in (-1, 1):
        x = [cx + s * n(k) for k in (22.4, 16, 13, 21)]
        d.polygon([(x[0], cy + n(4)), (x[1], cy + n(6)), (x[2], bottom - n(11)), (x[3], bottom - n(11))], fill=STEEL_D, outline=INK)
        d.line((x[0] - s * n(1.5), cy + n(6), x[3] - s * n(1.5), bottom - n(12)), fill=STEEL_L)
        for k in (0, 5, 10): d.rectangle((*sorted((cx + s * n(18), cx + s * n(20)))[:1], cy + n(12 + k), sorted((cx + s * n(18), cx + s * n(20)))[1], cy + n(13 + k)), fill=AMBER)

    # anello e vortice, pixel per pixel
    px = im.load()
    for y in range(H):
        for x in range(W):
            dx, dy = x - cx, y - cy; q = math.hypot(dx, dy); a = math.atan2(dy, dx)
            if q > R: continue
            if q <= r:
                swirl = math.sin(a * 3 + q / u * .62) * .5 + .5    # tre bracci a spirale
                k = (1 - q / r) * 3.9 + swirl * 1.7
                c = GLOW[max(0, min(5, int(k)))]
            elif q <= r + max(1, u * .9) or q > R - max(1, u * .9): c = INK
            else:
                t, light = (q - r) / (R - r), -(dx + dy) / (q or 1)       # luce da in alto a sinistra
                tooth = math.degrees(a) % 30
                if t < .42: c = BRASS_L if light > .7 else BRASS_D if light < -.6 else BRASS
                else: c = STEEL_L if light > .75 else STEEL_D if light < -.35 else STEEL
                if t >= .42 and tooth < 5: c = INK                        # giunti dell'anello
                if t >= .5 and 13 < tooth < 20 and t < .85: c = GLOW[4]   # luci dei dodici segmenti: le ore
            px[x, y] = (*rgb(c), 255)

    # quadrante dell'anno in cima: quattro cifre accese
    w = n(9); y0 = max(0, round(cy - R - n(1.6)))
    d.rectangle((cx - w, y0, cx + w, y0 + n(7)), fill=INK); d.rectangle((cx - w + 1, y0 + 1, cx + w - 1, y0 + n(7) - 1), fill=BRASS)
    d.rectangle((cx - w + n(1.6), y0 + n(1.6), cx + w - n(1.6), y0 + n(5.4)), fill='#1a1020')
    for i in range(4):
        x = cx - n(6.4) + i * n(3.4); d.rectangle((x, y0 + n(2.4), x + max(1, n(1.4)), y0 + n(4.6)), fill=AMBER)
    return im


def varco48():
    """3 x 4 tile, grana 3 px."""
    im = Image.new('RGBA', (48, 64)); im.alpha_composite(machine(48, 62), (0, 1)); return im.resize((144, 192), Image.NEAREST)


def varco32():
    """3 x 3 tile, grana 1 px: piu' piccola, in proporzione al personaggio 32."""
    im = Image.new('RGBA', (144, 144)); im.alpha_composite(machine(110, 142), (17, 1)); return im


def tower_door():
    """Portone del laboratorio sotto la torre dell'orologio (White Hat): 2 x 3 tile, grana 3 px. Le ante sono in LEAF."""
    im = Image.new('RGBA', (32, 48)); d = ImageDraw.Draw(im)
    d.rectangle((1, 9, 30, 47), fill=INK); d.pieslice((1, 0, 30, 26), 180, 360, fill=INK)
    d.rectangle((2, 11, 29, 47), fill='#cbb48c'); d.pieslice((2, 1, 29, 25), 180, 360, fill='#cbb48c')
    d.pieslice((5, 4, 26, 24), 180, 360, fill=INK); d.pieslice((6, 5, 25, 24), 180, 360, fill=GLOW[2])
    for a in (0, 30, 60, 90, 120, 150, 180): d.line((15.5, 14, 15.5 - 9 * math.cos(math.radians(a)), 14 - 9 * math.sin(math.radians(a))), fill=GLOW[4] if a % 60 else INK)
    d.rectangle((5, 14, 26, 47), fill=INK)
    for x in (6, 16):
        d.rectangle((x, 15, x + 9, 46), fill=STEEL); d.line((x, 15, x + 9, 15), fill=STEEL_L); d.line((x, 15, x, 46), fill=STEEL_L)
        d.rectangle((x + 2, 18, x + 7, 28), fill=GLOW[3], outline=INK); d.line((x + 3, 26, x + 6, 20), fill=GLOW[5])
        d.rectangle((x + 2, 32, x + 7, 42), outline=STEEL_D)
    d.rectangle((13, 30, 14, 33), fill=BRASS_L); d.rectangle((17, 30, 18, 33), fill=BRASS_L)
    return im.resize((96, 144), Image.NEAREST)


LEAF = (18, 45, 60, 96)       # le ante di tower_door: x, y, larghezza, altezza in px


def bars():
    """Cancello che chiude il Varco nella base criminale (Black Hat): 5 x 2 tile, grana 1 px."""
    im = Image.new('RGBA', (240, 96)); d = ImageDraw.Draw(im)
    for x in range(8, 236, 14):
        d.rectangle((x, 14, x + 5, 93), fill=INK); d.rectangle((x + 1, 14, x + 4, 92), fill=STEEL_D); d.line((x + 1, 14, x + 1, 92), fill=STEEL_L)
        d.polygon([(x - 1, 15), (x + 2.5, 5), (x + 6, 15)], fill=STEEL, outline=INK)
    for y in (26, 80):
        d.rectangle((0, y, 239, y + 8), fill=INK); d.rectangle((1, y + 1, 238, y + 7), fill=STEEL); d.line((1, y + 1, 238, y + 1), fill=STEEL_L)
    d.rectangle((103, 40, 137, 72), fill=INK); d.rectangle((105, 42, 135, 70), fill='#a12a3e'); d.line((105, 42, 135, 42), fill='#ff7a86')
    d.arc((112, 46, 128, 62), 180, 360, fill=STEEL_L, width=3); d.rectangle((110, 54, 130, 66), fill=BRASS, outline=INK); d.rectangle((119, 58, 121, 63), fill=INK)
    return im


DRAW = {f.__name__: f for f in (varco48, varco32, tower_door, bars)}


def atlas():
    """Il portone va disegnato sopra le tile della torre, prese dalla mappa (righe 14-17, colonne 84-85)."""
    import json
    from pathlib import Path
    root = Path(__file__).resolve().parent.parent
    m = json.loads((root / 'maps/whitehat.tmj').read_text()); wall = Image.new('RGBA', (96, 192))
    for l in m['layers']:
        if l['name'] not in ('decor', 'above'): continue
        for y in range(4):
            for x in range(2):
                g = l['data'][(14 + y) * m['width'] + 84 + x]
                if not g: continue
                t = max((t for t in m['tilesets'] if t['firstgid'] <= g), key=lambda t: t['firstgid']); k = g - t['firstgid']
                assert t['name'] != 'varco_props', 'il portone è già nella mappa: il foglio non si rigenera'
                im = Image.open(root / f'assets/tilesets/{t["name"]}.png').convert('RGBA'); c = t['columns']
                wall.alpha_composite(im.crop((k % c * 48, k // c * 48, k % c * 48 + 48, k // c * 48 + 48)), (x * 48, y * 48))
    ImageDraw.Draw(wall).pieslice((12, 6, 83, 90), 180, 360, fill=INK)           # copre i vetri della vecchia finestra
    wall.alpha_composite(tower_door(), (0, 18))
    out = Image.new('RGBA', (8 * 48, 4 * 48))
    for im, x in ((varco48(), 0), (varco32(), 144), (wall, 288)): out.paste(im, (x, 0))
    out.save(root / 'assets/tilesets/varco_props.png', optimize=True)
    (root / 'maps/tilesets/varco_props.tsx').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<tileset version="1.10" tiledversion="1.11.0" name="varco_props" '
        'tilewidth="48" tileheight="48" tilecount="32" columns="8">\n <image source="../../assets/tilesets/varco_props.png" width="384" height="192"/>\n</tileset>\n')


if __name__ == '__main__':
    if '--atlas' in sys.argv: sys.exit(atlas())
    ims = [f() for f in DRAW.values()]
    o = Image.new('RGBA', (sum(i.width + 24 for i in ims), 216), (70, 110, 80, 255)); x = 12
    for i in ims: o.alpha_composite(i, (x, 204 - i.height)); x += i.width + 24
    o.resize((o.width * 2, o.height * 2), Image.NEAREST).convert('RGB').save(sys.argv[1])
