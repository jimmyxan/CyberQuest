#!/usr/bin/env python3
"""Pezzi del tempio in rovina di Malware Groove (podio dei malware), disegnati qui in pixel art a grana 1 px come
Green Apocalypse: nessun pack ha un tempio. Li usano gen_malwaregroove_map.py (facciata nella piazza) e
gen_malwaregroove_interiors.py (colonne, piedistalli, bracieri). Il disegno e' deterministico (semi fissi).
Richiede solo Pillow.
"""
import math, random
from PIL import Image, ImageDraw

T = 48
# dal buio alla luce: grigi caldi vicini al cemento degli edifici del pack
STONE = [(24, 25, 32), (43, 44, 51), (62, 62, 67), (83, 82, 83), (105, 103, 99), (128, 125, 117), (151, 147, 135),
         (174, 169, 153), (197, 191, 172), (216, 211, 193)]
MOSS = [(27, 52, 24), (44, 82, 30), (66, 112, 36), (96, 146, 44), (134, 178, 58)]
# colore di ogni malware (lo stesso nel totem, nella luce e nell'incisione sul pavimento)
COLORS = {'trojan': (255, 150, 50), 'adware': (178, 120, 255), 'ransomware': (255, 95, 160),
          'botnet': (70, 200, 255), 'worm': (110, 230, 90)}


def noise(w, h, step, seed):
    """Rumore morbido 0-1."""
    r = random.Random(seed)
    im = Image.new('L', (w // step + 3, h // step + 3))
    im.putdata([r.randrange(256) for _ in range(im.width * im.height)])
    return im.resize((im.width * step, im.height * step), Image.BICUBIC).crop((step, step, step + w, step + h)).load()


class Relief:
    """Tavola di toni 0-1 (None = vuoto): si scolpisce con blocchi e colonne, poi render() la porta sulla scala STONE."""
    def __init__(self, w, h, seed=1):
        self.w, self.h, self.seed = w, h, seed
        self.t = [[None] * w for _ in range(h)]
        self.flat = set()                                   # pixel senza muschio (interni bui)

    def set(self, x, y, v):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.t[y][x] = v

    def rect(self, x0, y0, x1, y1, tone, bevel=2):
        for y in range(y0, y1):
            for x in range(x0, x1):
                v = tone
                if bevel:
                    if y - y0 < bevel: v += .16
                    elif y1 - 1 - y < bevel: v -= .2
                    elif x - x0 < bevel: v += .07
                    elif x1 - 1 - x < bevel: v -= .12
                self.set(x, y, v)

    def poly(self, pts, tone):
        m = Image.new('1', (self.w, self.h)); ImageDraw.Draw(m).polygon(pts, fill=1); px = m.load()
        for y in range(self.h):
            for x in range(self.w):
                if px[x, y]:
                    self.t[y][x] = tone

    def cut(self, pts, jag=3):
        """Spezza la pietra dentro il poligono, con il bordo irregolare."""
        n = noise(self.w, self.h, 5, self.seed + 9)
        m = Image.new('1', (self.w * 1, self.h)); ImageDraw.Draw(m).polygon(pts, fill=1); px = m.load()
        for y in range(self.h):
            for x in range(self.w):
                sx = x + round((n[x, y] / 255 - .5) * 2 * jag)
                sy = y + round((n[(x + 7) % self.w, y] / 255 - .5) * 2 * jag)
                if 0 <= sx < self.w and 0 <= sy < self.h and px[sx, sy]:
                    self.t[y][x] = None

    def column(self, cx, y0, y1, r, k=1.0):
        """Fusto scanalato, luce da sinistra."""
        for x in range(round(cx - r), round(cx + r)):
            u = max(-.999, min(.999, (x + .5 - cx) / r)); a = math.asin(u)
            v = .22 + .56 * max(0, math.cos(a + .55)) + .085 * math.cos(a * 11)
            for y in range(y0, y1):
                self.set(x, y, v * k)
        for y in (y0, y0 + 1):                              # ombra sotto il capitello
            for x in range(round(cx - r), round(cx + r)):
                self.set(x, y, .2 * k)

    def full_column(self, cx, y0, y1, r):
        """Colonna con capitello a due gradini e base."""
        self.column(cx, y0 + 14, y1 - 10, r)
        self.rect(cx - r - 6, y0, cx + r + 6, y0 + 8, .72)
        self.rect(cx - r - 3, y0 + 8, cx + r + 3, y0 + 14, .56)
        self.rect(cx - r - 3, y1 - 13, cx + r + 3, y1 - 7, .62)
        self.rect(cx - r - 6, y1 - 7, cx + r + 6, y1, .55)

    def cracks(self, n, box, length=(12, 34)):
        r = random.Random(self.seed + 5); x0, y0, x1, y1 = box
        for _ in range(n):
            x, y, a = r.randint(x0, x1), r.randint(y0, y1), r.uniform(.5, 2.6)
            for _k in range(r.randint(*length)):
                xi, yi = round(x), round(y)
                if 0 <= xi < self.w - 1 and 0 <= yi < self.h and self.t[yi][xi] is not None:
                    self.t[yi][xi] = min(self.t[yi][xi], .16)
                    if self.t[yi][xi + 1] is not None and self.t[yi][xi + 1] > .3:
                        self.t[yi][xi + 1] += .06
                a += r.uniform(-.5, .5); x += math.cos(a); y += math.sin(a)

    def render(self, moss=.5, outline=True):
        w, h, t = self.w, self.h, self.t
        fine, big, mo = random.Random(self.seed), noise(w, h, 11, self.seed + 1), noise(w, h, 9, self.seed + 2)
        out = Image.new('RGBA', (w, h)); px = out.load()
        get = lambda x, y: t[y][x] if 0 <= x < w and 0 <= y < h else None
        for y in range(h):
            for x in range(w):
                v = t[y][x]; g = fine.random()
                if v is None:
                    continue
                if outline and None in (get(x - 1, y), get(x + 1, y), get(x, y - 1), get(x, y + 1)):
                    px[x, y] = STONE[0] + (255,); continue
                v += (big[x, y] / 255 - .5) * .16 + (.07 if g > .95 else -.07 if g < .05 else 0)
                px[x, y] = STONE[max(0, min(9, int(v * 10)))] + (255,)
        if moss:                                            # il muschio cola dai bordi superiori
            r = random.Random(self.seed + 3)
            for x in range(w):
                for y in range(h):
                    v = t[y][x]
                    if v is None or (x, y) in self.flat:
                        continue
                    up = get(x, y - 1)
                    if (up is None or v - up > .12) and mo[x, y] / 255 < moss:
                        deep = int((moss - mo[x, y] / 255) * 26) + r.randint(1, 4)
                        for k in range(-1, deep):
                            yy = y + k
                            if 0 <= yy < h and (k < 0 or t[yy][x] is not None):
                                c = 3 - k * 3 // max(1, deep) + r.choice((-1, 0, 0, 1))
                                px[x, yy] = MOSS[max(0, min(4, c))] + (255,)
        return out


def stick(base, im, x, y, inside=False):
    """Incolla un pezzo del pack (rampicante, pianta); inside=True: solo dove c'e' gia' pietra."""
    layer = Image.new('RGBA', base.size); layer.paste(im, (x, y))
    if inside:
        a = Image.new('L', base.size); a.paste(layer.getchannel('A'), mask=base.getchannel('A')); layer.putalpha(a)
    base.alpha_composite(layer)


def glow(w, h, cx, cy, rx, ry, rgb, k):
    """Alone sfumato (RGBA) da sovrapporre."""
    g = Image.radial_gradient('L').point(lambda v: round(max(0, 1 - v / 181 * 1.42) ** 1.6 * 255 * k)).resize((rx * 2, ry * 2), Image.BILINEAR)
    a = Image.new('L', (w, h)); a.paste(g, (cx - rx, cy - ry))
    out = Image.new('RGBA', (w, h), rgb + (0,)); out.putalpha(a)
    return out


# ------------------------------------------------------------------------------------------ facciata, 8 x 7 tile
def facade(vines):
    """vines = pezzi del pack per la vegetazione: {'twist', 'fern', 'leafy'}."""
    W, H = 8 * T, 7 * T
    R = Relief(W, H, 21)
    mid = W // 2
    # fondo della cella, buio, e portale
    R.rect(30, 140, W - 30, 280, .2, 0)
    for y in range(140, 280, 14):                           # corsi di pietra appena leggibili
        for x in range(30, W - 30):
            R.set(x, y, .11)
            if (x + (y // 14 % 2) * 17) % 34 == 0:
                for k in range(14): R.set(x, y + k, .11)
    R.rect(mid - 40, 168, mid + 40, 280, .5); R.rect(mid - 46, 158, mid + 46, 170, .62)
    R.rect(mid - 30, 180, mid + 30, 280, .02, 0)
    for y in range(140, 280):
        for x in range(30, W - 30):
            R.flat.add((x, y))
    # gradinata
    for i, (dx, y) in enumerate(((22, 276), (15, 291), (8, 306), (1, 321))):
        R.rect(dx, y, W - dx, y + 15, .66 - i * .03, 3)
    # colonne: la quinta e' spezzata
    for cx in (40, 92, 146, W - 146, W - 40):
        R.full_column(cx, 142, 277, 16)
    R.full_column(W - 92, 142, 277, 16)
    R.cut([(W - 116, 138), (W - 66, 138), (W - 68, 222), (W - 90, 206), (W - 116, 232)], 4)
    # il taglio ha bucato anche il fondo: lo si richiude
    for y in range(140, 262):
        for x in range(W - 120, W - 62):
            if R.t[y][x] is None:
                R.t[y][x] = .11 if y % 14 == 0 else .19
    # trabeazione: architrave, fregio con triglifi, cornice
    R.rect(20, 128, W - 20, 143, .6); R.rect(20, 110, W - 20, 129, .47)
    for x in range(28, W - 34, 26):
        R.rect(x, 111, x + 12, 127, .62, 1)
        for k in (4, 8): R.rect(x + k, 113, x + k + 1, 126, .2, 0)
    R.rect(8, 100, W - 8, 111, .74, 3)
    # frontone
    R.poly([(10, 100), (mid, 10), (W - 10, 100)], .72)
    R.poly([(44, 98), (mid, 27), (W - 44, 98)], .3)
    for i in range(3):
        R.poly([(10 + i, 100), (mid, 10 + i), (mid, 13 + i), (18 + i, 100)], .82)
    R.rect(38, 95, W - 38, 101, .55, 1)
    # emblema: una lente su un insetto (il malware sotto esame)
    d = lambda x, y, r: ((x - mid) ** 2 + (y - 70) ** 2) ** .5 < r
    for y in range(40, 98):
        for x in range(mid - 26, mid + 26):
            if d(x, y, 24): R.set(x, y, .78 if x + y < mid + 70 else .5); R.flat.add((x, y))
            if d(x, y, 19): R.set(x, y, .17)
            bx, by = abs(x + .5 - mid), y - 71
            if (bx / 6) ** 2 + (by / 9) ** 2 < 1: R.set(x, y, .74 if x < mid else .56)
            if bx < 1: R.set(x, y, .2) if abs(by) < 8 else None
            if (bx / 4) ** 2 + ((by + 11) / 3.5) ** 2 < 1: R.set(x, y, .7)
            for k in (-5, 0, 5):
                if 6 <= bx < 14 and abs(by - k - (bx - 6) * (.5 if k > 0 else -.5 if k < 0 else 0)) < 1: R.set(x, y, .66)
    R.cracks(26, (20, 20, W - 20, 330)); R.cracks(6, (30, 104, W - 30, 140), (20, 50))
    # crollo dell'angolo destro
    R.cut([(W - 78, 0), (W, 0), (W, 118), (W - 26, 122), (W - 48, 104), (W - 74, 92), (W - 96, 58)], 5)
    R.cut([(118, 0), (150, 0), (146, 34), (132, 40)], 4)
    R.cut([(0, 318), (26, 318), (18, 336), (0, 336)], 3)
    im = R.render(.46)
    # luce viola che esce dal portale
    dr = ImageDraw.Draw(im)
    for y in range(181, 277):
        for x in range(mid - 29, mid + 29):
            k = max(0, 1 - abs(x + .5 - mid) / 30) * (.35 + .65 * (y - 180) / 96)
            q = round(k * 7) / 7
            dr.point((x, y), (round(20 + 120 * q), round(16 + 80 * q), round(34 + 190 * q), 255))
    g = glow(W, H, mid, 286, 110, 60, (170, 120, 255), .5)
    m = Image.new('L', (W, H)); m.paste(g.getchannel('A'), mask=im.getchannel('A')); g.putalpha(m); im.alpha_composite(g)
    v = vines
    stick(im, v['twist'], 0, 182); stick(im, v['twist'].transpose(0), 8, 96, True)
    stick(im, v['twist'].transpose(0), W - 96, 188); stick(im, v['twist'], W - 98, 112, True)
    stick(im, v['fern'], 0, H - 96); stick(im, v['leafy'], W - 96, H - 90)
    return im


# ------------------------------------------------------------------------------------------ interno
def column(h=4, broken=0, seed=3):
    """Colonna 1 tile x h; broken = quanti pixel mancano in alto."""
    R = Relief(T, h * T, seed)
    R.full_column(24, 2, h * T - 2, 16)
    R.cracks(5, (8, 10, 40, h * T - 12))
    if broken:
        R.cut([(0, 0), (T, 0), (T, broken - 14), (30, broken + 6), (16, broken - 8), (0, broken + 10)], 3)
    return R.render(.42)


class Pen:
    """Disegno in unita' da k pixel, con origine (ox, oy)."""
    def __init__(self, d, ox, oy, k):
        self.d, self.o, self.k = d, (ox, oy), k

    def p(self, pts):
        return [(round(self.o[0] + x * self.k), round(self.o[1] + y * self.k)) for x, y in pts]

    def box(self, x0, y0, x1, y1, c, **kw): self.d.rectangle(self.p([(x0, y0), (x1, y1)]), fill=c, **kw)
    def oval(self, x0, y0, x1, y1, c, **kw): self.d.ellipse(self.p([(x0, y0), (x1, y1)]), fill=c, **kw)
    def poly(self, pts, c): self.d.polygon(self.p(pts), fill=c)
    def line(self, pts, c, w=1): self.d.line(self.p(pts), fill=c, width=w, joint='curve')


def icon(d, kind, c, bg, ox, oy, k):
    """Icona di circa 44 x 40 unita', centrata in (ox, oy)."""
    p = Pen(d, ox, oy, k)
    if kind == 'trojan':                                    # cavallo di Troia su ruote, con la botola
        p.poly([(-14, -4), (6, -5), (9, 5), (-15, 5)], c)
        p.poly([(2, -3), (6, -15), (11, -17), (21, -9), (19, -5), (12, -7), (9, 3)], c)
        p.poly([(7, -15), (9, -21), (12, -16)], c)
        p.line([(4, -14), (-1, -4)], bg, 1); p.oval(11, -13, 12.6, -11.4, bg)
        p.line([(-14, -3), (-19, 1), (-19, 7)], c, 4)
        for x in (-13, 4): p.box(x, 5, x + 4, 12, c)
        p.box(-19, 12, 14, 14, c)
        for x in (-17, 5):
            p.oval(x, 12, x + 8, 20, c, outline=bg); p.oval(x + 3, 15, x + 5, 17, bg)
        p.box(-8, -2, -1, 4, None, outline=bg); p.box(-3, 1, -3, 1.4, bg)
    elif kind == 'adware':                                  # finestre pubblicitarie una sull'altra
        for x, y in ((-22, -18), (-15, -10), (-8, -2)):
            p.box(x, y, x + 29, y + 20, bg, outline=c, width=2); p.box(x, y, x + 29, y + 4, c)
            p.line([(x + 24.5, y + 1), (x + 27, y + 3.4)], bg); p.line([(x + 27, y + 1), (x + 24.5, y + 3.4)], bg)
        p.box(5.5, 5, 7.5, 11, c); p.box(5.5, 13, 7.5, 15, c)
    elif kind == 'ransomware':                              # lucchetto
        p.oval(-11, -20, 11, 4, c); p.oval(-7, -16, 7, 2, bg); p.box(-11, -8, 11, 0, bg)
        p.box(-11, -9, -7, 0, c); p.box(7, -9, 11, 0, c)
        p.box(-17, -2, 17, 19, c); p.box(-15, 0, 15, 17, None, outline=bg)
        p.oval(-3.5, 3, 3.5, 10, bg); p.box(-1.4, 8, 1.4, 14, bg)
    elif kind == 'botnet':                                  # dispositivi comandati da un centro
        pts = [(-18, -15), (18, -15), (-21, 1), (21, 1), (-15, 16), (15, 16)]
        for q in pts: p.line([(0, 0), q], c, 2)
        for x, y in pts:
            p.box(x - 4, y - 4, x + 4, y + 4, bg, outline=c, width=2); p.box(x - 1.4, y - 1.4, x + 1.4, y + 1.4, c)
        p.oval(-9, -9, 9, 9, c)
        for x in (-4.5, 2): p.box(x, -4, x + 2.5, -1, bg)
        p.box(-4, 3, 4, 4.4, bg)
    elif kind == 'worm':                                    # lettera chiusa da un cuore
        p.box(-22, -15, 22, 16, bg, outline=c, width=3)
        p.line([(-21, -14), (0, 3), (21, -14)], c, 3); p.line([(-21, 15), (-7, 1)], c, 2); p.line([(21, 15), (7, 1)], c, 2)
        p.oval(-9, -6, 1, 4, c); p.oval(-1, -6, 9, 4, c); p.poly([(-8.6, 1), (8.6, 1), (0, 11)], c)


def totem(kind):
    """Piedistallo di pietra con l'ologramma sopra, 3 x 4 tile."""
    W, H = 3 * T, 4 * T
    rgb = COLORS[kind]; seed = 40 + list(COLORS).index(kind)
    R = Relief(W, H, seed)
    R.rect(22, 122, W - 22, 170, .5, 3)                     # dado
    R.rect(34, 130, W - 34, 163, .3, 2)                     # riquadro inciso
    R.rect(12, 108, W - 12, 123, .72, 3)                    # piano
    R.rect(13, 167, W - 13, 179, .62, 3); R.rect(4, 178, W - 4, 191, .56, 3)
    R.cracks(6, (14, 110, W - 14, 188))
    R.cut([[(0, 104), (20, 104), (14, 118), (0, 122)], [(W - 24, 104), (W, 104), (W, 126), (W - 13, 116)],
           [(W - 14, 172), (W, 172), (W, 192), (W - 20, 192)]][seed % 3], 3)
    im = R.render(.36)
    d = ImageDraw.Draw(im)
    light = tuple(round(v + (255 - v) * .5) for v in rgb); dark = tuple(round(v * .16 + 8) for v in rgb)
    icon(d, kind, rgb + (255,), STONE[2] + (255,), W // 2, 147, .66)       # l'incisione accesa nel piedistallo
    d.ellipse((38, 104, W - 39, 117), fill=STONE[1] + (255,)); d.ellipse((43, 105, W - 44, 114), fill=rgb + (255,))
    d.ellipse((54, 107, W - 55, 112), fill=light + (255,))
    holo = Image.new('RGBA', (W, H)); hd = ImageDraw.Draw(holo)
    for y in range(86, 110):                                # fascio di luce
        k = (y - 86) / 24; half = round(50 - 22 * k)
        hd.line([(W // 2 - half, y), (W // 2 + half, y)], fill=light + (round(70 + 110 * k),))
    hd.rectangle((19, 2, W - 20, 90), fill=dark + (232,), outline=rgb + (255,), width=2)
    hd.rectangle((23, 6, W - 24, 86), outline=rgb + (110,))
    for y in range(8, 86, 3):                               # righe dell'ologramma
        hd.line([(24, y), (W - 25, y)], fill=tuple(round(v * .26 + 10) for v in rgb) + (232,))
    icon(hd, kind, light + (255,), dark + (255,), W // 2, 46, 1.72)
    for x, y in ((19, 2), (W - 26, 2), (19, 84), (W - 26, 84)):
        hd.rectangle((x, y, x + 6, y + 6), fill=light + (255,))
    im.alpha_composite(holo)
    return im


def brazier(seed=70):
    """Braciere acceso, 1 x 2 tile."""
    R = Relief(T, 2 * T, seed)
    R.rect(14, 82, 34, 94, .5); R.rect(19, 62, 29, 83, .45); R.rect(8, 50, 40, 58, .66); R.rect(12, 57, 36, 64, .42)
    im = R.render(.2); d = ImageDraw.Draw(im); r = random.Random(seed)
    for c, k in (((190, 60, 24), 1), ((240, 120, 30), .74), ((255, 196, 70), .48), ((255, 244, 190), .24)):
        pts = [(24 - 15 * k, 52)]
        for x, y in ((-13, 34), (-9, 40), (-5, 14), (-1, 26), (3, 4), (6, 24), (10, 18), (13, 36)):
            pts.append((24 + x * k, 52 - (52 - y) * k))
        d.polygon(pts + [(24 + 15 * k, 52)], fill=c + (255,))
    for _ in range(5):
        x, y = r.randint(12, 36), r.randint(1, 22); d.rectangle((x, y, x + 1, y + 1), fill=(255, 190, 80, 255))
    return im
