#!/usr/bin/env python3
"""Oggetti degli interni in rovina di Malware Groove, disegnati da noi a grana 1 px come Green Apocalypse (CLAUDE.md §7.3).
Li usa gen_malwaregroove_interiors.py. Ogni funzione restituisce un'immagine RGBA a misure multiple di 48 px.

Anteprima ingrandita:  python3 tools/ruins_art.py anteprima.png
"""
import random, sys
from PIL import Image, ImageDraw, ImageFont
from own_art import canvas, box, glow, envelope, INK, STEEL, STEEL_D, STEEL_L

RUST, RUST_D, RUST_L = '#8a5a3c', '#5e3b2a', '#b07a50'
WOOD, WOOD_D, WOOD_L = '#7a4e2e', '#4e2f1e', '#a06c40'
CEM, CEM_D, CEM_L = '#7d8078', '#565a55', '#a3a69a'
RED, RED_D, AMBER, GREEN, CYAN, VIOLET, PINK = '#ff4a4a', '#5a1420', '#ffc23c', '#6cf08a', '#58d8ff', '#b06cff', '#ff5bb0'
DARK = '#10141f'

_font = ImageFont.load_default(size=10) if hasattr(ImageFont, 'load_default') else None


def text(im, x, y, s, fill, k=1):
    """Scritta a pixel netti, centrata in x, ingrandita k volte."""
    m = Image.new('1', (120, 14)); ImageDraw.Draw(m).text((1, 0), s, fill=1, font=_font)
    m = m.crop(m.getbbox()); m = m.resize((m.width * k, m.height * k), Image.NEAREST)
    im.paste(Image.new('RGBA', m.size, fill), (x - m.width // 2, y), m)


def padlock(d, x, y, k, c, dark):
    """Lucchetto con il centro del corpo in (x, y), mezza larghezza k."""
    d.arc((x - k * 2 // 3, y - k * 9 // 5, x + k * 2 // 3, y - k // 6), 180, 360, fill=c, width=max(2, k // 4))
    for s in (-1, 1): d.line((x + s * k * 2 // 3 - (s > 0), y - k, x + s * k * 2 // 3 - (s > 0), y - k // 2), fill=c, width=max(2, k // 4))
    d.rectangle((x - k, y - k // 2, x + k, y + k), fill=c, outline=INK)
    d.rectangle((x - 1, y, x + 1, y + k // 2), fill=dark)


ADS = [('WOW!', '#ff3f7f', '#ffe14d'), ('-90%', '#ffd21f', '#d02030'), ('FREE', '#19b56a', '#ffffff'), ('CLICK', '#2f6bff', '#ffffff'),
       ('WIN!', '#ff7a1a', '#fff3b0'), ('TOP 10', '#8a3cff', '#ffe14d'), ('SALE', '#e0265a', '#ffffff'), ('BONUS', '#10a8c8', '#fff3b0')]


def tv(im, d, x, y, w, h, ad, on=True):
    box(d, x, y, x + w, y + h, STEEL_D, STEEL, INK)
    word, bg, fg = ADS[ad % len(ADS)]
    d.rectangle((x + 4, y + 4, x + w - 4, y + h - 8), fill=bg if on else DARK)
    if on:
        d.rectangle((x + 4, y + 4, x + w - 4, y + 6), fill=fg)
        text(im, x + w // 2, y + (h - 14) // 2, word, fg)
        d.line((x + 7, y + h - 11, x + w - 8, y + h - 11), fill=fg)
    else:                                                      # spento, con il vetro rotto
        c = (x + w // 2, y + h // 2 - 3)
        for dx, dy in ((-11, -8), (9, -10), (12, 6), (-7, 9), (2, 11)): d.line((*c, c[0] + dx, c[1] + dy), fill='#4d5670')
    d.rectangle((x + w - 9, y + h - 5, x + w - 7, y + h - 3), fill=GREEN if on else RED_D)


def ad_wall():
    """Muro di televisori ancora accesi: pubblicità dappertutto."""
    im, d = canvas(6, 3)
    d.rectangle((3, 3, 284, 141), fill=INK)
    ad, off = 0, {4, 13}
    n = 0
    for y, h, ws in ((6, 44, (52, 70, 46, 60, 48)), (53, 40, (66, 46, 62, 56, 46)), (96, 42, (46, 60, 58, 50, 62))):
        x = 6
        for w in ws:
            tv(im, d, x, y, w - 2, h - 2, ad, n not in off); x += w; ad += 1; n += 1
        ad += 2
    return im


def ad_pc():
    """Il computer invaso: scrivania con lo schermo e le finestre di pubblicità che escono."""
    im, d = canvas(4, 3)
    box(d, 30, 102, 161, 112, WOOD, WOOD_L, WOOD_D); box(d, 34, 112, 58, 141, WOOD_D, WOOD); box(d, 133, 112, 157, 141, WOOD_D, WOOD)
    for y in (119, 128): d.rectangle((40, y, 52, y + 2), fill=INK); d.rectangle((139, y, 151, y + 2), fill=INK)
    d.rectangle((58, 112, 133, 122), fill='#2a1a14')
    box(d, 64, 50, 127, 98, '#c9c2a8', '#e6dfc6', '#8f886f'); d.rectangle((70, 56, 121, 88), fill='#2f6bff')
    d.rectangle((84, 98, 107, 102), fill='#8f886f'); box(d, 74, 103, 118, 108, '#b5ad92', '#d8d0b6', '#7d7660')
    wins = Image.new('RGBA', im.size); w = ImageDraw.Draw(wins)
    for i, (x, y, ww, hh) in enumerate(((8, 38, 54, 32), (126, 30, 58, 34), (36, 6, 56, 32), (98, 2, 50, 28), (76, 60, 40, 26), (14, 74, 44, 26), (134, 70, 46, 28))):
        word, bg, fg = ADS[(i * 3 + 1) % len(ADS)]
        w.rectangle((x, y, x + ww, y + hh), fill=bg, outline=INK); w.rectangle((x + 1, y + 1, x + ww - 1, y + 7), fill='#e8ecf6')
        w.rectangle((x + ww - 7, y + 2, x + ww - 3, y + 6), fill=RED)
        text(wins, x + ww // 2, y + 8 + (hh - 16) // 2, word, fg)
    im.alpha_composite(glow(wins, '#ffd0f0', 2, 80))
    return im


def standee():
    """Sagoma di cartone con il sorriso stampato."""
    im, d = canvas(1, 2)
    d.polygon([(12, 88), (36, 88), (40, 94), (8, 94)], fill='#8d6b45', outline=INK)
    box(d, 9, 34, 38, 88, '#ffd21f', '#fff0a0', '#c79a10'); d.rectangle((10, 60, 37, 72), fill='#e0265a'); text(im, 24, 62, 'TOP', '#ffffff')
    d.ellipse((11, 6, 36, 34), fill='#f2c09a', outline=INK); d.pieslice((11, 4, 36, 28), 180, 360, fill='#5a3428', outline=INK)
    d.rectangle((17, 18, 19, 21), fill=INK); d.rectangle((28, 18, 30, 21), fill=INK); d.chord((16, 19, 31, 31), 10, 170, fill='#ffffff', outline=INK)
    d.line([(38, 44), (44, 38), (44, 30)], fill='#f2c09a', width=4); d.rectangle((42, 24, 45, 31), fill='#f2c09a', outline=INK)
    d.line([(9, 78), (16, 72), (13, 66)], fill='#8d6b45')                                # strappo
    return im


def flyers(seed):
    im, d = canvas(2, 1); r = random.Random(seed)
    for i in range(7):
        x, y = r.randint(4, 78), r.randint(4, 34); w, h = r.choice(((11, 8), (8, 11)))
        _, bg, fg = ADS[r.randrange(8)]
        d.rectangle((x, y, x + w, y + h), fill=bg, outline=INK); d.line((x + 2, y + 3, x + w - 2, y + 3), fill=fg); d.line((x + 2, y + 5, x + w - 4, y + 5), fill=fg)
    return im


def ransom_desk():
    """Scrivania del sindaco: lo schermo mostra solo il lucchetto."""
    im, d = canvas(4, 3)
    box(d, 8, 92, 183, 104, WOOD, WOOD_L, WOOD_D); box(d, 13, 104, 178, 141, WOOD_D, WOOD)
    for x in (18, 126): box(d, x, 108, x + 47, 137, WOOD, WOOD_L, WOOD_D); d.rectangle((x + 20, 121, x + 27, 123), fill=AMBER)
    d.ellipse((85, 111, 106, 132), fill='#c79a3c', outline=INK); d.ellipse((89, 115, 102, 128), outline=WOOD_D)      # stemma
    box(d, 62, 34, 129, 86, '#3a3d50', STEEL, INK); d.rectangle((67, 39, 124, 81), fill=RED_D)
    lock = Image.new('RGBA', im.size); l = ImageDraw.Draw(lock); padlock(l, 95, 60, 12, RED, '#ffd0d0')
    for x0 in (71, 111): l.line((x0, 76, x0 + 9, 76), fill=RED); l.line((x0, 44, x0 + 9, 44), fill=RED)
    im.alpha_composite(glow(lock, RED, 3, 110))
    d.rectangle((88, 86, 103, 92), fill='#3a3d50'); box(d, 74, 94, 117, 99, '#4b4f66', STEEL_L, INK)
    d.rectangle((146, 88, 170, 93), fill='#e9ecf5', outline=INK); d.rectangle((148, 85, 168, 89), fill='#d8dbe6', outline=INK)
    d.line((26, 92, 26, 72), fill='#c79a3c', width=3); d.pieslice((14, 58, 39, 84), 180, 360, fill='#2f7a52', outline=INK)
    return im


def chained_cabinet(seed=1):
    """Archivio chiuso dalle catene: i dati di qualcuno, in ostaggio."""
    im, d = canvas(2, 2)
    for i, x in enumerate((5, 49)):
        box(d, x, 6, x + 41, 93, STEEL, STEEL_L, STEEL_D)
        for y in (11, 38, 65):
            box(d, x + 4, y, x + 37, y + 23, '#5f637c', STEEL_L, STEEL_D); d.rectangle((x + 15, y + 13, x + 26, y + 15), fill=INK); d.rectangle((x + 13, y + 5, x + 28, y + 9), fill='#e9ecf5')
    for (x0, y0), (x1, y1) in (((4, 12), (91, 84)), ((91, 12), (4, 84))):                                             # catene
        n = 15
        for i in range(n):
            x, y = x0 + (x1 - x0) * i // (n - 1), y0 + (y1 - y0) * i // (n - 1)
            d.ellipse((x - 4, y - 3, x + 4, y + 3), outline=INK, width=3); d.ellipse((x - 3, y - 2, x + 3, y + 2), outline='#c9cede')
    lock = Image.new('RGBA', im.size); padlock(ImageDraw.Draw(lock), 48, 50, 11, RED, '#ffd0d0')
    im.alpha_composite(glow(lock, RED, 2, 90))
    return im


def portrait():
    """Ritratto del sindaco, storto."""
    im, d = canvas(2, 2)
    box(d, 12, 6, 83, 89, '#c79a3c', '#f0cf7a', '#8a6420'); d.rectangle((19, 13, 76, 82), fill='#3f5a4c', outline=INK)
    d.polygon([(24, 82), (30, 62), (65, 62), (71, 82)], fill='#2f3a5a', outline=INK); d.polygon([(41, 62), (54, 62), (48, 76)], fill='#e9ecf5')
    d.polygon([(28, 64), (34, 62), (62, 82), (54, 82)], fill='#3fae5a')                                              # fascia
    d.ellipse((34, 28, 61, 62), fill='#f2c09a', outline=INK); d.pieslice((32, 22, 63, 50), 180, 360, fill='#b9b2a8', outline=INK)
    d.rectangle((41, 43, 43, 45), fill=INK); d.rectangle((52, 43, 54, 45), fill=INK); d.rectangle((40, 51, 55, 54), fill='#b9b2a8')
    im = im.rotate(-4, Image.NEAREST)
    return im


def window():
    """Finestra rotta, con la luce della foresta."""
    im, d = canvas(2, 2)
    box(d, 6, 4, 89, 91, WOOD, WOOD_L, WOOD_D); d.rectangle((12, 10, 83, 85), fill='#7fae7a')
    r = random.Random(5)
    for _ in range(90):
        x, y = r.randint(12, 79), r.randint(30, 81); d.ellipse((x, y, x + 5, y + 4), fill=r.choice(('#3f7a3c', '#57963f', '#2f5f38')))
    d.rectangle((12, 10, 83, 28), fill='#c9e6b8')
    for p in ([(12, 10), (34, 10), (12, 40)], [(83, 85), (60, 85), (83, 52)], [(50, 10), (83, 10), (83, 24)]): d.polygon(p, fill='#a9d3dd', outline='#e4f6fa')
    d.rectangle((45, 10, 50, 85), fill=WOOD, outline=INK); d.rectangle((12, 45, 83, 50), fill=WOOD, outline=INK)
    return im


def fireplace():
    """Camino di pietra; la fiamma si aggiunge a parte, nella tile centrale in basso."""
    im, d = canvas(3, 3)
    box(d, 30, 0, 113, 60, CEM, CEM_L, CEM_D); box(d, 8, 54, 135, 68, WOOD, WOOD_L, WOOD_D); box(d, 14, 68, 129, 141, CEM, CEM_L, CEM_D)
    r = random.Random(3)
    for y in range(4, 138, 13):
        x0, x1 = (32, 111) if y < 50 else (16, 127)
        if 50 < y < 68: continue
        d.line((x0, y, x1, y), fill=CEM_D)
        for x in range(x0 + r.randint(4, 14), x1, 20): d.line((x, y, x, min(y + 13, 52 if y < 50 else 139)), fill=CEM_D)
    d.pieslice((38, 76, 105, 144), 180, 360, fill=INK); d.rectangle((38, 110, 105, 141), fill=INK)
    d.rectangle((42, 114, 101, 138), fill='#2a1512')
    for x in (50, 62, 74): d.rectangle((x, 134, x + 22, 139), fill=WOOD, outline=INK)
    box(d, 18, 42, 30, 54, '#c79a3c', '#f0cf7a', '#8a6420'); d.ellipse((112, 38, 124, 54), fill='#4f86b8', outline=INK)
    return im


def rug(w, h):
    im, d = canvas(w, h); W, H = w * 48 - 1, h * 48 - 1
    d.rectangle((4, 4, W - 4, H - 4), fill='#7a2a34', outline='#4a1820'); d.rectangle((10, 10, W - 10, H - 10), outline='#d8a84a', width=2); d.rectangle((16, 16, W - 16, H - 16), outline='#a8404a')
    for x in range(6, W - 4, 5): d.line((x, 1, x, 4), fill='#d8a84a'); d.line((x, H - 4, x, H - 1), fill='#d8a84a')
    r = random.Random(w * h)
    for _ in range(9):                                                                                               # consumato
        x, y = r.randint(10, W - 26), r.randint(10, H - 16); d.ellipse((x, y, x + r.randint(6, 20), y + r.randint(4, 9)), fill='#6a2630')
    return im


HOMES = [(24, 24), (68, 40), (30, 76), (78, 100), (30, 118), (262, 22), (222, 42), (256, 74), (214, 102), (262, 118)]


def city_map():
    """Mappa dei quartieri sul muro della centrale: ogni casa manda ancora richieste, linee rosse verso il centro."""
    im, d = canvas(6, 3)
    box(d, 3, 3, 284, 140, CEM_D, CEM_L, INK); box(d, 9, 9, 278, 134, DARK, '#25304a')
    for x in range(20, 278, 14): d.line((x, 10, x, 133), fill='#18233a')
    for y in range(20, 134, 14): d.line((10, y, 277, y), fill='#18233a')
    lit = Image.new('RGBA', im.size); l = ImageDraw.Draw(lit)
    for x, y in HOMES:
        l.line((x, y, 144, 70), fill=RED)
        for t in (.3, .55, .8): px, py = x + (144 - x) * t, y + (70 - y) * t; l.rectangle((px - 1, py - 1, px + 1, py + 1), fill='#ffd0d0')
    for x, y in HOMES:
        l.polygon([(x - 9, y), (x, y - 9), (x + 9, y)], fill=RED_D, outline=RED); l.rectangle((x - 6, y, x + 6, y + 8), fill=RED_D, outline=RED); l.rectangle((x - 1, y + 3, x + 1, y + 8), fill=RED)
    im.alpha_composite(glow(lit, RED, 2, 60))
    d.ellipse((120, 46, 168, 94), fill=DARK, outline=AMBER, width=3); d.polygon([(149, 52), (134, 72), (143, 72), (139, 88), (154, 67), (145, 67)], fill=AMBER)
    return im


def station(n):
    """Postazione della centrale, numerata."""
    im, d = canvas(2, 3)
    c = (RED, AMBER, CYAN)[n - 1]
    box(d, 6, 92, 89, 141, CEM, CEM_L, CEM_D); d.polygon([(3, 92), (12, 78), (83, 78), (92, 92)], fill=CEM_L, outline=INK)
    for i in range(12): d.rectangle((18 + i % 6 * 10, 81 + i // 6 * 5, 24 + i % 6 * 10, 83 + i // 6 * 5), fill=(c, STEEL_D, GREEN)[(i * 5 + n) % 3])
    box(d, 12, 22, 83, 74, STEEL_D, STEEL_L, INK); d.rectangle((17, 27, 78, 67), fill=DARK)
    if n == 1: d.line([(19, 60), (28, 56), (34, 40), (40, 58), (47, 32), (54, 54), (60, 30), (68, 50), (76, 36)], fill=c, width=2)
    if n == 2:
        for i, h in enumerate((10, 30, 16, 34, 8, 26, 12)): d.rectangle((21 + i * 8, 64 - h, 25 + i * 8, 64), fill=c if h > 20 else STEEL)
    if n == 3: d.polygon([(47, 31), (62, 36), (60, 52), (47, 63), (34, 52), (32, 36)], outline=c, fill='#123048'); d.line([(40, 46), (46, 53), (56, 40)], fill=GREEN, width=3)
    d.ellipse((36, 104, 59, 127), fill=DARK, outline=c, width=2); text(im, 48, 111, str(n), c)
    d.line([(8, 136), (30, 132), (52, 137), (88, 131)], fill='#4c7a34', width=2)
    return im


def reactor():
    """Generatore della centrale: colonna accesa tra due anelli arrugginiti."""
    im, d = canvas(3, 3)
    box(d, 10, 116, 133, 141, CEM, CEM_L, CEM_D)
    for x in range(14, 130, 16): d.polygon([(x, 139), (x + 7, 131), (x + 14, 131), (x + 7, 139)], fill='#c79a20')
    core = Image.new('RGBA', im.size); c = ImageDraw.Draw(core)
    c.rectangle((52, 22, 91, 114), fill='#1d8f7a'); c.rectangle((60, 22, 83, 114), fill='#4fe0b8'); c.rectangle((68, 22, 75, 114), fill='#d8fff0')
    im.alpha_composite(glow(core, '#5cf0c8', 6, 110))
    for y in (10, 56, 102): box(d, 34, y, 109, y + 16, RUST, RUST_L, RUST_D); [d.rectangle((x, y + 6, x + 3, y + 9), fill=INK) for x in range(41, 106, 12)]
    for x in (26, 112): box(d, x, 20, x + 7, 116, STEEL_D, STEEL, INK)
    for x0, s in ((26, -1), (118, 1)): d.line([(x0, 60), (x0 + 14 * s, 74), (x0 + 12 * s, 118)], fill='#3a3f55', width=5)
    return im


def worm_screen():
    """La rete del server dati: il worm passa di nodo in nodo, il nucleo resiste ancora."""
    im, d = canvas(6, 3)
    box(d, 3, 3, 284, 140, STEEL_D, STEEL_L, INK); d.rectangle((9, 9, 278, 134), fill='#0c1a18')
    for y in range(12, 134, 4): d.line((10, y, 277, y), fill='#0f221e')
    nodes = {0: (30, 34), 1: (30, 104), 2: (78, 68), 3: (124, 30), 4: (124, 108), 5: (172, 68), 6: (212, 32), 7: (212, 108), 8: (252, 70)}
    links = ((0, 2), (1, 2), (2, 3), (2, 4), (3, 5), (4, 5), (5, 6), (5, 7), (6, 8), (7, 8))
    lit = Image.new('RGBA', im.size); l = ImageDraw.Draw(lit)
    for a, b in links: l.line((*nodes[a], *nodes[b]), fill=RED if max(a, b) < 5 else CYAN if b == 8 else AMBER, width=2)
    for i, (x, y) in nodes.items():
        c = RED if i < 5 else AMBER if i < 8 else CYAN
        l.rectangle((x - 9, y - 8, x + 9, y + 6), fill=DARK, outline=c, width=2); l.line((x - 5, y + 10, x + 5, y + 10), fill=c, width=2)
        if i < 5: l.line([(x - 5, y + 1), (x - 2, y - 3), (x + 1, y + 1), (x + 5, y - 3)], fill=c, width=2)
        elif i < 8: l.line((x, y - 5, x, y), fill=c, width=2); l.rectangle((x - 1, y + 2, x, y + 3), fill=c)
        else: padlock(l, x, y, 4, c, DARK)
    im.alpha_composite(glow(lit, RED, 2, 60))
    return im


def terminal():
    """Il terminale del tecnico, l'unico ancora pulito."""
    im, d = canvas(2, 2)
    box(d, 8, 58, 87, 68, STEEL, STEEL_L, STEEL_D)
    for x in (12, 76): box(d, x, 68, x + 7, 93, STEEL_D, STEEL)
    box(d, 30, 70, 66, 93, '#3a3f55', STEEL, INK); d.rectangle((35, 75, 61, 78), fill=GREEN); d.rectangle((35, 82, 52, 84), fill=STEEL)
    box(d, 22, 10, 73, 52, '#c9c2a8', '#e6dfc6', '#8f886f'); d.rectangle((27, 15, 68, 45), fill='#0c2a1e')
    for i, w in enumerate((26, 14, 32, 20, 9)): d.line((30, 20 + i * 5, 30 + w, 20 + i * 5), fill=GREEN)
    d.rectangle((41, 52, 54, 58), fill='#8f886f'); box(d, 28, 60, 67, 65, '#b5ad92', '#d8d0b6', '#7d7660')
    return im


DRAW = [ad_wall, ad_pc, standee, lambda: flyers(1), ransom_desk, chained_cabinet, portrait, window, fireplace, lambda: rug(4, 3), city_map,
        lambda: station(1), lambda: station(2), lambda: station(3), reactor, worm_screen, terminal]

if __name__ == '__main__':
    out, x, y, row = Image.new('RGB', (1600, 1500), (70, 74, 66)), 8, 8, 0
    for f in DRAW:
        im = f(); im = im.resize((im.width * 2, im.height * 2), Image.NEAREST)
        if x + im.width > 1590: x, y, row = 8, y + row + 8, 0
        out.paste(im, (x, y), im); x += im.width + 12; row = max(row, im.height)
    out.save(sys.argv[1])
