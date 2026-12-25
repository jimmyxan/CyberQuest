#!/usr/bin/env python3
"""Arredi del laboratorio cyber di Red Hat, disegnati da noi a grana 3 px (own_art.lime, CLAUDE.md §7.3): 16 px per tile,
ingranditi x3. Li usa gen_house_rh_cyberlab.py.     Anteprima:  python3 tools/cyberlab_art.py anteprima.png
"""
import math, sys
from PIL import Image, ImageDraw
from own_art import lime, box, L_INK as INK, L_WHITE as WHITE, L_PALE as PALE, L_GREY as GREY, L_MID as MID, L_DARK as DARK

NIGHT, NIGHT_L = '#16263a', '#24405a'
CYAN, CYAN_D, CYAN_L = '#4fd6de', '#2a7f92', '#c4fbf6'
PINK, PINK_D, PINK_L = '#f0559a', '#96305f', '#ffc0da'
GREEN, GREEN_D, AMBER, AMBER_D, RED = '#7be07a', '#3a8a55', '#f6b73c', '#b8741e', '#d8433b'
WOOD, WOOD_L, WOOD_D = '#b87e4c', '#d9a56c', '#7c4f35'
STEEL, STEEL_L = '#7d8ea6', '#b7c5d4'
BUG = ('..1..1..', '...11...', '1.1221.1', '.122221.', '11222211', '.122221.', '1.1221.1', '...11...')
WORM = ('....11..', '...1221.', '....121.', '..1221..', '.121....', '.1221...', '..12211.', '...1111.')
HORSE = ('....11..', '...1221.', '..12221.', '.122111.', '.122221.', '..1221..', '.122221.', '.111111.')


def sprite(d, x, y, rows, a, b):
    for j, row in enumerate(rows):
        for i, c in enumerate(row):
            if c != '.': d.point((x + i, y + j), fill=a if c == '1' else b)


@lime(5, 3)
def holo_table(d):
    """Isola ovale con il proiettore: qui si aprono i pacchetti catturati (rh_packets)."""
    d.ellipse((2, 20, 77, 47), fill=INK); d.ellipse((3, 20, 76, 46), fill='#33506a')
    d.rectangle((2, 24, 77, 33), fill=INK); d.rectangle((3, 24, 76, 33), fill='#33506a')
    d.arc((3, 20, 76, 46), 15, 165, fill=CYAN, width=1); d.arc((3, 18, 76, 44), 20, 160, fill='#24405a', width=1)
    d.ellipse((2, 10, 77, 36), fill=INK); d.ellipse((3, 10, 76, 35), fill=STEEL_L); d.ellipse((4, 12, 75, 35), fill=STEEL)
    d.ellipse((12, 14, 67, 31), fill=INK); d.ellipse((13, 15, 66, 30), fill=NIGHT)
    d.ellipse((20, 17, 59, 28), outline=CYAN_D); d.ellipse((29, 19, 50, 26), fill=CYAN_D, outline=CYAN); d.ellipse((35, 21, 44, 24), fill=CYAN_L)
    for x, c in ((8, GREEN), (71, AMBER)): d.rectangle((x - 1, 22, x + 1, 23), fill=c, outline=None)
    box(d, 33, 32, 46, 35, MID, STEEL_L, None, INK); d.point([(35, 34), (38, 34), (41, 34)], fill=CYAN); d.point((44, 34), fill=PINK)
    for x in (18, 58): d.rectangle((x, 40, x + 3, 41), fill=CYAN)


def packets():
    """Ologramma: tre flussi di pacchetti, uno porta un insetto rosa."""
    im = Image.new('RGBA', (80, 48))
    beam = Image.new('RGBA', im.size); b = ImageDraw.Draw(beam)
    b.polygon([(4, 2), (75, 2), (48, 46), (31, 46)], fill=(79, 214, 222, 46)); b.polygon([(18, 2), (61, 2), (44, 46), (35, 46)], fill=(140, 240, 240, 40))
    im.alpha_composite(beam); d = ImageDraw.Draw(im)
    d.line((4, 2, 75, 2), fill=CYAN)
    for k, (y, xs) in enumerate(((5, (10, 25, 40, 55, 68)), (15, (12, 24, 49, 62)), (27, (22, 34, 46, 57)))):
        lo, hi = 6 + y // 2, 73 - y // 2
        for x in range(lo, hi, 3): d.point((x, y + 3), fill=CYAN_D)
        for i, x in enumerate(xs):
            if x + 7 > hi + 2: continue
            c = (CYAN, GREEN, CYAN, AMBER, CYAN)[(i + k) % 5]
            d.rectangle((x, y, x + 7, y + 6), fill=NIGHT_L, outline=c); d.line((x + 2, y + 2, x + 5, y + 2), fill=CYAN_L); d.line((x + 2, y + 4, x + 4, y + 4), fill=c)
    d.rectangle((33, 11, 46, 24), fill=PINK_D, outline=PINK_L); sprite(d, 36, 14, BUG, PINK_L, PINK)
    for p in ((31, 9), (48, 9), (31, 26), (48, 26)): d.point(p, fill=PINK_L)
    return im.resize((240, 144), Image.NEAREST)


def tube(rows, a, b, c):
    """Capsula di contenimento con un campione di malware."""
    im = Image.new('RGBA', (24, 40)); d = ImageDraw.Draw(im)
    d.rectangle((4, 7, 19, 32), fill=NIGHT); d.rectangle((5, 7, 18, 32), fill=c)
    d.line((6, 8, 6, 31), fill=CYAN_L); d.line((17, 12, 17, 28), fill=b)
    for x, y in ((9, 28), (14, 25), (10, 11), (15, 14), (8, 20)): d.point((x, y), fill=CYAN_L)
    sprite(d, 8, 15, rows, a, b)
    d.line((4, 7, 4, 32), fill=INK); d.line((19, 7, 19, 32), fill=INK)
    box(d, 2, 1, 21, 7, STEEL, STEEL_L, MID, INK); d.rectangle((9, 3, 14, 4), fill=a)
    box(d, 1, 32, 22, 39, MID, STEEL_L, DARK, INK); d.rectangle((4, 35, 8, 36), fill=a); d.line((12, 35, 19, 35), fill=INK); d.line((12, 37, 19, 37), fill=INK)
    return im.resize((72, 120), Image.NEAREST)


def tubes(): return [tube(BUG, GREEN_D, GREEN, '#1f4a48'), tube(WORM, '#7a4fd0', '#c4a2ff', '#30305e'), tube(HORSE, AMBER_D, AMBER, '#4a3a3c')]


def glass(tiles, door=None):
    """Vetrata alta due tile; door = tile dove sta la porta stagna, larga due."""
    w = tiles * 16
    im = Image.new('RGBA', (w, 32)); d = ImageDraw.Draw(im)
    d.rectangle((0, 3, w - 1, 26), fill=(120, 214, 226, 60))
    for x in range(6, w, 23):
        for k, a in ((0, 130), (1, 130), (4, 90)): d.line((x + 9 + k, 4, x + k - 1, 25), fill=(225, 252, 255, a))
    d.rectangle((0, 0, w - 1, 3), fill=INK); d.line((0, 1, w - 1, 1), fill=STEEL_L); d.line((0, 2, w - 1, 2), fill=STEEL)
    d.rectangle((0, 25, w - 1, 31), fill=INK); d.rectangle((0, 26, w - 1, 30), fill=STEEL); d.line((0, 26, w - 1, 26), fill=STEEL_L)
    for x in list(range(0, w, 32)) + [w - 2]:
        d.rectangle((x, 1, x + 1, 26), fill=STEEL); d.line((x + 2 if x < w - 2 else x - 1, 4, x + 2 if x < w - 2 else x - 1, 24), fill=INK)
    if door is not None:
        x = door * 16
        d.rectangle((x, 0, x + 31, 31), fill=INK); d.rectangle((x + 2, 1, x + 29, 30), fill='#54677f'); d.line((x + 2, 1, x + 29, 1), fill=STEEL_L)
        for i in range(28): d.line((x + 2 + i, 23, x + 2 + i, 26), fill=AMBER if (i // 3) % 2 else INK)
        d.rectangle((x + 6, 5, x + 25, 18), fill=INK); d.rectangle((x + 7, 6, x + 24, 17), fill='#7fcfda'); d.line((x + 15, 1, x + 15, 30), fill=INK)
        d.line((x + 10, 7, x + 8, 15), fill=CYAN_L); d.line((x + 21, 7, x + 19, 15), fill=CYAN_L)
        d.rectangle((x + 12, 19, x + 18, 21), fill=RED); d.rectangle((x + 13, 20, x + 17, 20), fill='#ff9a8a')
    return im.resize((w * 3, 96), Image.NEAREST)


@lime(6, 3)
def evidence_board(d):
    """Lavagna dell'indagine, su piedi: foto, biglietti, mappa della rete e fili rossi."""
    for x in (8, 83): d.rectangle((x, 30, x + 4, 37), fill=WOOD_D, outline=INK)
    box(d, 0, 0, 95, 31, WOOD_D, WOOD, None, INK); d.rectangle((3, 3, 92, 28), fill='#d0a878'); d.line((3, 3, 92, 3), fill='#a8794f')
    for x, y in ((9, 12), (22, 25), (40, 7), (58, 27), (71, 9), (88, 25), (50, 16)): d.point([(x, y), (x + 1, y)], fill='#b88c5e')
    d.rectangle((36, 9, 59, 24), fill=NIGHT, outline=INK)                         # mappa al centro
    for p in ((40, 13), (54, 12), (42, 21), (53, 20)): d.line((47, 16, *p), fill=CYAN_D); d.point(p, fill=GREEN); d.point((p[0] + 1, p[1]), fill=GREEN)
    d.rectangle((46, 15, 49, 18), fill=PINK)
    for x, y, skin, hair in ((7, 6, '#f2c09a', '#5a3b26'), (22, 15, '#a9694c', '#2a2224'), (78, 6, '#ffd2bb', '#d9b35a')):
        d.rectangle((x, y, x + 9, y + 11), fill=WHITE, outline=INK); d.rectangle((x + 1, y + 1, x + 8, y + 7), fill='#5b7f96')
        d.rectangle((x + 3, y + 2, x + 6, y + 6), fill=hair); d.rectangle((x + 3, y + 4, x + 6, y + 7), fill=skin); d.line((x + 2, y + 9, x + 6, y + 9), fill=GREY)
    for x, y, c in ((66, 6, '#ffe27a'), (68, 18, '#ffb0c8'), (24, 5, '#a8e6c0'), (8, 21, '#ffe27a')):
        d.rectangle((x, y, x + 7, y + 6), fill=c, outline=INK); d.line((x + 2, y + 2, x + 5, y + 2), fill=MID); d.line((x + 2, y + 4, x + 4, y + 4), fill=MID)
    d.rectangle((80, 20, 89, 26), fill=WHITE, outline=INK); sprite(d, 81, 19, BUG, PINK_D, PINK)
    for a, b in (((12, 6), (28, 5)), ((28, 5), (47, 16)), ((27, 15), (47, 16)), ((47, 16), (70, 6)), ((70, 6), (83, 6)), ((48, 17), (72, 18)), ((72, 18), (84, 20)), ((12, 21), (27, 16))): d.line((*a, *b), fill=RED)
    for p in ((12, 6), (28, 5), (27, 15), (70, 6), (83, 6), (72, 18), (84, 20), (12, 21)): d.rectangle((p[0], p[1], p[0] + 1, p[1] + 1), fill=RED)


@lime(5, 2)
def workbench(d):
    """Banco di smontaggio: portatile aperto, disco al microscopio, saldatore, lente con la luce."""
    for x in (3, 73): d.rectangle((x, 22, x + 3, 31), fill=MID, outline=INK)
    box(d, 7, 21, 27, 30, STEEL, STEEL_L, MID, INK); d.line((14, 25, 20, 25), fill=INK)
    box(d, 50, 21, 72, 30, STEEL, STEEL_L, MID, INK); d.line((58, 24, 64, 24), fill=INK); d.line((51, 26, 71, 26), fill=INK); d.line((58, 28, 64, 28), fill=INK)
    box(d, 0, 13, 79, 22, WOOD, WOOD_L, WOOD_D, INK); d.rectangle((4, 15, 45, 19), fill='#3f8f86'); d.line((4, 15, 45, 15), fill='#6cbcae')   # tappetino antistatico
    d.polygon([(9, 14), (24, 14), (22, 4), (7, 4)], fill=INK); d.polygon([(10, 13), (22, 13), (21, 5), (8, 5)], fill=NIGHT)    # portatile
    d.line((11, 7, 18, 7), fill=GREEN); d.line((11, 9, 16, 9), fill=GREEN); d.line((12, 11, 19, 11), fill=PINK)
    d.rectangle((8, 15, 25, 18), fill=GREEN_D, outline=INK); d.point([(11, 16), (14, 17), (17, 16), (21, 17)], fill=AMBER); d.rectangle((18, 16, 20, 17), fill=DARK)
    box(d, 30, 13, 41, 18, STEEL_L, WHITE, GREY, INK); d.ellipse((32, 14, 37, 17), fill=WHITE, outline=MID)                     # disco
    d.line([(44, 17), (44, 8), (38, 5)], fill=INK, width=2); d.line((36, 3, 40, 11), fill=PALE, width=3); d.rectangle((34, 1, 37, 4), fill=INK); d.line((38, 12, 39, 12), fill=CYAN)  # microscopio
    d.line([(52, 14), (52, 6), (59, 2)], fill=STEEL, width=1); d.line([(53, 14), (53, 6), (59, 3)], fill=INK)
    d.ellipse((57, 1, 67, 8), fill=INK); d.ellipse((58, 2, 66, 7), fill='#fff3b8'); d.ellipse((60, 3, 64, 6), fill=WHITE)      # lente
    d.rectangle((58, 14, 65, 18), fill=PALE, outline=INK); d.line((60, 16, 63, 16), fill=MID)                                   # telefono in busta
    d.rectangle((70, 12, 75, 17), fill=AMBER_D, outline=INK); d.line((74, 11, 77, 7), fill=RED); d.point((78, 6), fill=WHITE)       # saldatore


@lime(4, 2)
def pegboard(d):
    """Pannello degli attrezzi."""
    box(d, 0, 2, 63, 25, '#d6ccb0', '#eee6cf', '#a79c80', INK)
    for y in range(5, 24, 4):
        for x in range(4, 62, 4): d.point((x, y), fill='#a79c80')
    for x, c in ((6, RED), (12, AMBER), (18, '#4180dc')): d.rectangle((x, 6, x + 2, 11), fill=c, outline=None); d.line((x + 1, 12, x + 1, 19), fill=MID)
    d.line((27, 9, 27, 21), fill=STEEL, width=2); d.arc((23, 4, 30, 10), 130, 50, fill=MID, width=2)
    d.line([(37, 6), (39, 12), (36, 21)], fill=MID); d.line([(41, 6), (39, 12), (42, 21)], fill=MID); d.line([(36, 14), (35, 21)], fill=RED, width=2); d.line([(42, 14), (43, 21)], fill=RED, width=2)
    d.arc((47, 5, 60, 18), 0, 360, fill='#4180dc', width=2); d.arc((50, 8, 57, 15), 0, 360, fill='#8fb8ee', width=1); d.line((53, 18, 53, 22), fill='#4180dc')


@lime(2, 3)
def evidence_shelf(d):
    """Scaffale dei reperti, in buste numerate."""
    box(d, 0, 2, 31, 47, MID, STEEL_L, DARK, INK)
    for k, y in enumerate((5, 19, 33)):
        d.rectangle((3, y, 28, y + 11), fill=NIGHT)
        for i in range(3):
            x = 4 + i * 8; c = (AMBER, CYAN, PALE, GREEN, PINK, '#8fb8ee', WOOD_L, CYAN_L, AMBER)[k * 3 + i]
            h = (9, 7, 8)[(i + k) % 3]
            d.rectangle((x, y + 11 - h, x + 6, y + 10), fill=c, outline=INK); d.rectangle((x + 2, y + 13 - h, x + 4, y + 14 - h), fill=WHITE)
        d.line((3, y + 11, 28, y + 11), fill=STEEL_L)


@lime(5, 2)
def analyst_desk(d):
    """Scrivania con lo schermo curvo: a sinistra il codice, a destra il traffico."""
    for x in (3, 73): d.rectangle((x, 24, x + 3, 31), fill=WOOD_D, outline=INK)
    d.rectangle((30, 24, 49, 29), fill=WOOD_D, outline=INK)
    box(d, 0, 18, 79, 25, WOOD, WOOD_L, WOOD_D, INK)
    d.polygon([(8, 2), (24, 0), (55, 0), (71, 2), (71, 16), (55, 14), (24, 14), (8, 16)], fill=INK)
    d.polygon([(10, 4), (24, 2), (55, 2), (69, 4), (69, 14), (55, 12), (24, 12), (10, 14)], fill=NIGHT)
    for y, x0, w, c in ((4, 14, 10, CYAN), (6, 16, 14, GREEN), (8, 16, 8, PINK), (10, 14, 12, CYAN)): d.line((x0, y, x0 + w, y), fill=c)
    d.line((36, 3, 36, 12), fill=NIGHT_L)
    for i, h in enumerate((3, 5, 2, 7, 4, 8, 3, 6, 9, 4)): d.rectangle((40 + i * 3, 12 - h, 41 + i * 3, 11), fill=PINK if i == 8 else CYAN_D)
    d.rectangle((36, 15, 43, 18), fill=MID, outline=INK); d.rectangle((28, 20, 48, 23), fill=DARK, outline=INK); d.line((30, 21, 46, 21), fill=GREY)
    d.rectangle((52, 20, 54, 22), fill=WHITE, outline=INK); d.rectangle((62, 15, 66, 20), fill=PINK, outline=INK); d.rectangle((63, 16, 65, 16), fill='#5a3424')
    d.polygon([(12, 20), (20, 19), (22, 22), (14, 23)], fill=WHITE, outline=GREY); d.rectangle((73, 14, 76, 19), fill=AMBER, outline=INK); d.point([(74, 12), (75, 11), (73, 11), (76, 13)], fill=GREEN)


@lime(2, 3)
def honeypot(d):
    """Un barattolo di miele con gli insetti dentro: un vero honeypot."""
    d.ellipse((2, 39, 29, 47), fill=INK); d.ellipse((3, 39, 28, 46), fill=MID); box(d, 6, 28, 25, 43, DARK, STEEL_L, None, INK)
    d.rectangle((9, 32, 22, 38), fill=NIGHT); d.line((11, 34, 19, 34), fill=AMBER); d.line((11, 36, 16, 36), fill=GREEN)
    d.ellipse((4, 7, 27, 30), fill=INK); d.rectangle((6, 9, 25, 27), fill=INK); d.ellipse((5, 8, 26, 29), fill='#ffd97a'); d.rectangle((7, 10, 24, 26), fill='#ffd97a')
    d.rectangle((7, 14, 24, 26), fill=AMBER); d.ellipse((5, 14, 26, 29), fill=AMBER); d.line((8, 12, 8, 22), fill='#fff3c8')
    sprite(d, 11, 17, BUG, INK, PINK); d.point([(20, 16), (21, 17), (20, 24), (9, 25)], fill=AMBER_D)
    box(d, 5, 4, 26, 9, WOOD, WOOD_L, WOOD_D, INK); d.line((21, 4, 27, 0), fill=WOOD_L, width=2)


@lime(3, 2)
def coffee_bar(d):
    """Mobiletto con la macchina del caffè e le tazze."""
    box(d, 0, 15, 47, 31, WOOD, WOOD_L, WOOD_D, INK); d.line((24, 18, 24, 30), fill=WOOD_D); d.point([(21, 23), (27, 23)], fill=INK)
    d.line((1, 17, 46, 17), fill=WHITE); d.line((1, 16, 46, 16), fill=WHITE)
    box(d, 4, 0, 23, 16, RED, '#ff9a8a', '#9c2b2b', INK); d.rectangle((7, 3, 20, 6), fill=NIGHT); d.point([(9, 4), (12, 4)], fill=GREEN); d.rectangle((8, 8, 19, 13), fill=INK)
    d.rectangle((12, 8, 15, 9), fill=GREY); d.rectangle((12, 11, 15, 13), fill=WHITE)
    for x, c in ((28, CYAN), (33, AMBER), (38, PALE)): d.rectangle((x, 11, x + 3, 15), fill=c, outline=INK)
    d.rectangle((28, 6, 41, 8), fill=WOOD_D, outline=INK); d.ellipse((31, 2, 35, 6), fill=GREEN_D, outline=INK); d.ellipse((35, 1, 39, 6), fill=GREEN, outline=INK)


@lime(3, 2)
def bookcase(d):
    """Libreria bassa con i manuali e una pianta."""
    box(d, 0, 6, 47, 31, WOOD_D, WOOD_L, None, INK)
    cols = (RED, '#4180dc', AMBER, GREEN_D, PALE, '#7a4fd0', CYAN_D, PINK)
    for k, y in enumerate((9, 20)):
        d.rectangle((3, y, 44, y + 8), fill='#4d3226')
        x, i = 4, k * 3
        while x < 41:
            w, h = (3, 2, 3, 2)[i % 4], (7, 8, 6, 8, 7)[i % 5]
            if (i + k) % 7 != 5: d.rectangle((x, y + 9 - h, x + w - 1, y + 8), fill=cols[i % 8]); d.point((x, y + 11 - h), fill=WHITE)
            x += w + (i % 3 == 0); i += 1
    d.rectangle((33, 2, 39, 6), fill=AMBER_D, outline=INK); d.point([(34, 0), (36, 0), (38, 1), (33, 1), (39, 0)], fill=GREEN); d.line((34, 1, 38, 1), fill=GREEN_D)
    d.rectangle((6, 2, 14, 6), fill=NIGHT, outline=INK); sprite(d, 6, 0, BUG[1:7], GREEN_D, GREEN)


@lime(2, 3)
def arcade(d):
    """Cabinato «caccia al bug» per le pause."""
    box(d, 3, 1, 28, 46, '#5a3f9a', '#8a6cd0', None, INK); d.rectangle((5, 3, 26, 9), fill=PINK, outline=INK); sprite(d, 12, 2, BUG, WHITE, AMBER)
    d.rectangle((6, 11, 25, 25), fill=INK); d.rectangle((7, 12, 24, 24), fill=NIGHT)
    for x, y in ((9, 14), (13, 14), (17, 14), (21, 14), (11, 17), (19, 17)): d.rectangle((x, y, x + 1, y + 1), fill=GREEN)
    d.rectangle((14, 22, 16, 23), fill=CYAN); d.point((15, 20), fill=WHITE)
    d.polygon([(4, 27), (27, 27), (30, 32), (1, 32)], fill=DARK, outline=INK); d.line((9, 27, 9, 30), fill=GREY); d.rectangle((8, 26, 10, 27), fill=RED); d.point([(17, 30), (20, 30), (23, 30)], fill=AMBER)
    d.rectangle((11, 36, 20, 43), fill='#40307a', outline=INK); d.rectangle((14, 38, 14, 40), fill=AMBER); d.rectangle((17, 38, 17, 40), fill=AMBER)


def beanbag(c, light, dark):
    im = Image.new('RGBA', (24, 20)); d = ImageDraw.Draw(im)
    d.ellipse((4, 0, 19, 14), fill=INK); d.ellipse((0, 5, 23, 19), fill=INK); d.ellipse((5, 1, 18, 13), fill=c); d.ellipse((1, 6, 22, 18), fill=c)
    d.ellipse((5, 6, 18, 14), fill=dark); d.ellipse((5, 7, 18, 15), fill=light); d.arc((5, 1, 18, 13), 190, 300, fill=light)
    return im.resize((72, 60), Image.NEAREST)


@lime(2, 1)
def low_table(d):
    d.rectangle((5, 10, 7, 15), fill=WOOD_D, outline=INK); d.rectangle((24, 10, 26, 15), fill=WOOD_D, outline=INK)
    d.ellipse((0, 1, 31, 12), fill=INK); d.ellipse((1, 1, 30, 11), fill=WOOD); d.ellipse((3, 2, 28, 9), fill=WOOD_L)
    d.rectangle((8, 4, 14, 7), fill='#8fb8ee', outline=INK); d.rectangle((19, 2, 22, 5), fill=WHITE, outline=INK)


@lime(2, 2)
def neon_lens(d):
    """Insegna al neon: una lente sopra un insetto."""
    box(d, 0, 2, 31, 29, '#1d2438', MID, None, INK)
    d.ellipse((5, 5, 20, 20), outline=CYAN, width=2); d.line((19, 19, 26, 26), fill=CYAN, width=2); sprite(d, 9, 9, BUG, PINK, PINK_L)


@lime(1, 1)
def robot(d):
    """Robottino che pulisce."""
    d.ellipse((1, 5, 14, 15), fill=INK); d.ellipse((2, 5, 13, 13), fill=WHITE); d.ellipse((4, 6, 11, 11), fill=PALE); d.rectangle((5, 8, 10, 9), fill=NIGHT); d.point([(6, 8), (9, 8)], fill=CYAN); d.line((8, 2, 8, 5), fill=INK); d.point((8, 1), fill=PINK)


@lime(1, 2)
def plant(d):
    for x0, y0, x1, y1 in ((8, 20, 2, 7), (8, 20, 5, 2), (8, 20, 9, 1), (8, 20, 13, 5), (8, 20, 14, 12), (8, 20, 1, 13)):
        d.line((x0, y0, x1, y1), fill=INK, width=4)
    for x0, y0, x1, y1, c in ((8, 20, 2, 7, GREEN_D), (8, 20, 5, 2, '#5cb868'), (8, 20, 9, 1, GREEN_D), (8, 20, 13, 5, '#5cb868'), (8, 20, 14, 12, GREEN_D), (8, 20, 1, 13, '#5cb868')):
        d.line((x0, y0, x1, y1), fill=c, width=2)
    box(d, 3, 20, 12, 30, PINK, PINK_L, PINK_D, INK)


ALL = (holo_table, packets, lambda: glass(6, 2), evidence_board, workbench, pegboard, evidence_shelf, analyst_desk, honeypot, coffee_bar, bookcase, arcade,
       lambda: beanbag('#e0803a', '#f6a860', '#b05c22'), low_table, neon_lens, robot, plant, *(lambda i=i: tubes()[i] for i in range(3)))

if __name__ == '__main__':
    out, x, y, mh = Image.new('RGB', (1300, 760), (112, 136, 146)), 8, 8, 0
    for f in ALL:
        im = f()
        if x + im.width > 1290: x, y, mh = 8, y + mh + 10, 0
        out.paste(im, (x, y), im); x += im.width + 14; mh = max(mh, im.height)
    out.save(sys.argv[1])
