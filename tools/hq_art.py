#!/usr/bin/env python3
"""Arredi della base operativa di Red Hat, disegnati da noi a grana 3 px (own_art.lime, CLAUDE.md §7.3): 16 px per tile,
ingranditi x3. Li usa gen_house_rh_hq.py.     Anteprima:  python3 tools/hq_art.py anteprima.png
Insegne sulle facciate (in <mappa>_props.png):  python3 tools/hq_art.py insegna redhat|whitehat|casa, poi python3 tools/compact_tilesets.py
"""
import json
from pathlib import Path
import sys
from PIL import Image, ImageDraw
from own_art import lime, box, L_INK as INK, L_WHITE as WHITE, L_PALE as PALE, L_GREY as GREY, L_MID as MID, L_DARK as DARK

NAVY, NAVY_L, NAVY_D, NIGHT = '#34436a', '#50639a', '#26324e', '#141d33'
WOOD, WOOD_L, WOOD_D = '#8f5f42', '#b98058', '#633f30'
RED, RED_L, RED_D = '#c8382f', '#ee7a63', '#8a2430'
AMBER, AMBER_L, AMBER_D = '#f2ae38', '#ffdc8a', '#a86a20'
BLUE, BLUE_L, GREEN, GREEN_D = '#4f8fdc', '#a8d4f4', '#6fd08a', '#2f7a56'
OLIVE, OLIVE_L, OLIVE_D = '#6e7a4e', '#919c68', '#4a5438'
FONT = {'0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001011001111', '4': '101101111001001', '5': '111100111001111',
        '6': '111100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001111', ':': '000010000010000', ' ': '0' * 15,
        'A': '111101111101101', 'B': '110101110101110', 'E': '111100110100111', 'G': '111100101101111', 'I': '111010010010111', 'L': '100100100100111',
        'M': '101111111101101', 'N': '111101101101101', 'O': '111101101101111', 'R': '110101110101101', 'S': '111100111001111', 'T': '111010010010010',
        'U': '101101101101111', 'V': '101101101101010', 'D': '110101101101110', 'K': '101101110101101', 'Y': '101101010010010', 'Z': '111001010100111', 'C': '111100100100111', 'P': '111101111100100'}


def text(d, x, y, s, fill):
    for ch in s:
        d.point([(x + i % 3, y + i // 3) for i, c in enumerate(FONT[ch]) if c == '1'], fill=fill); x += 4


def beret(d, x, y, s=1):
    """Stemma della base: scudo con il berretto rosso e la stella. Alto 13, largo 13."""
    d.polygon([(x, y), (x + 12, y), (x + 12, y + 8), (x + 6, y + 13), (x, y + 8)], fill=NAVY_D, outline=AMBER)
    d.ellipse((x + 2, y + 3, x + 10, y + 7), fill=RED); d.line((x + 3, y + 8, x + 8, y + 8), fill=RED_D); d.point((x + 4, y + 5), fill=AMBER_L); d.point([(x + 8, y + 4), (x + 7, y + 4)], fill=RED_L)


def screen(d, x0, y0, x1, y1, fill=NIGHT):
    d.rectangle((x0, y0, x1, y1), fill=INK); d.rectangle((x0 + 1, y0 + 1, x1 - 1, y1 - 1), fill=DARK); d.line((x0 + 1, y0 + 1, x1 - 1, y0 + 1), fill=MID)
    d.rectangle((x0 + 2, y0 + 2, x1 - 2, y1 - 2), fill=fill)


# ------------------------------------------------------------------ sala operativa
@lime(7, 3)
def village_map(d):
    """Schermo grande: la mappa del villaggio, con strade, edifici e un punto da controllare."""
    screen(d, 0, 0, 111, 46); d.rectangle((3, 3, 108, 43), fill='#16283c')
    for x in range(3, 109, 7): d.line((x, 3, x, 43), fill='#1b3046')
    for y in range(3, 44, 7): d.line((3, y, 108, y), fill='#1b3046')
    road = '#3f6f96'
    for x in (12, 30, 57, 82, 101): d.line((x, 6, x, 40), fill=road)
    for y in (6, 17, 29, 40): d.line((12, y, 101, y), fill=road)
    d.line((57, 40, 57, 43), fill=road)
    for x0, y0, x1, y1, c in ((15, 9, 22, 14, BLUE), (34, 9, 38, 14, '#5a88b0'), (43, 10, 52, 14, '#5a88b0'), (62, 8, 77, 14, BLUE), (86, 9, 94, 14, '#5a88b0'), (15, 20, 26, 26, '#5a88b0'),
                              (34, 20, 43, 26, '#5a88b0'), (86, 20, 97, 26, BLUE), (62, 32, 75, 37, '#5a88b0'), (15, 32, 25, 37, '#5a88b0'), (35, 32, 52, 37, '#5a88b0'), (87, 32, 96, 37, '#5a88b0')):
        d.rectangle((x0, y0, x1, y1), fill=c); d.line((x0, y0, x1, y0), fill=BLUE_L)
    d.rectangle((49, 19, 65, 27), fill='#16283c', outline=road); d.rectangle((52, 20, 62, 26), fill=AMBER); d.line((52, 20, 62, 20), fill=AMBER_L)
    for r, c in ((5, '#7a3040'), (3, RED)): d.ellipse((91 - r, 23 - r, 91 + r, 23 + r), outline=c)
    d.rectangle((90, 22, 92, 24), fill='#ffd0c4')
    for x, y in ((18, 11), (69, 11), (43, 35)): d.rectangle((x, y, x + 1, y + 1), fill='#c8ffd4')
    d.line([(60, 23), (72, 23), (72, 17), (82, 17)], fill=AMBER)


@lime(4, 3)
def net_screen(d):
    """Stato della rete: nodi collegati, uno in rosso."""
    screen(d, 0, 0, 63, 46)
    N = {'a': (31, 9), 'b': (14, 18), 'c': (48, 18), 'e': (8, 32), 'f': (22, 34), 'g': (40, 33), 'h': (55, 32)}
    for p, q in ('ab', 'ac', 'be', 'bf', 'cg', 'ch', 'bc'): d.line((*N[p], *N[q]), fill='#3a6a8a' if q != 'h' else RED_D)
    for k, (x, y) in N.items():
        c = RED if k == 'h' else AMBER if k == 'a' else GREEN
        d.rectangle((x - 3, y - 2, x + 3, y + 2), fill=c, outline='#0c1424'); d.line((x - 2, y, x + 1, y), fill=NIGHT)
    d.line((5, 41, 36, 41), fill='#2c4460'); d.line((5, 41, 28, 41), fill=GREEN); d.rectangle((52, 40, 58, 42), fill=RED)


@lime(4, 3)
def log_screen(d):
    """Registro degli eventi e traffico: una riga rossa spicca."""
    screen(d, 0, 0, 63, 46)
    for i, (w, c) in enumerate(((20, GREEN), (27, '#7fa6c8'), (16, '#7fa6c8'), (30, RED), (22, '#7fa6c8'), (25, GREEN))):
        y = 6 + i * 4; d.rectangle((5, y, 7, y + 1), fill=c); d.line((10, y, 10 + w, y), fill=c)
    d.ellipse((45, 5, 59, 19), outline='#3a6a8a'); d.pieslice((45, 5, 59, 19), 200, 290, fill=AMBER); d.pieslice((45, 5, 59, 19), 290, 340, fill=RED)
    for i, h in enumerate((4, 6, 3, 7, 5, 8, 4, 6, 12, 14, 9, 5, 4)):
        d.rectangle((5 + i * 4, 42 - h, 7 + i * 4, 42), fill=RED if h > 10 else BLUE)


@lime(14, 2)
def console_bank(d):
    """Banco di comando lungo, addossato alla parete degli schermi."""
    d.rectangle((0, 8, 223, 30), fill=INK); d.rectangle((1, 9, 222, 18), fill='#5b6a8e'); d.line((1, 9, 222, 9), fill='#8a9ac0')
    d.rectangle((1, 19, 222, 29), fill=NAVY); d.line((1, 19, 222, 19), fill=NAVY_D); d.line((1, 28, 222, 28), fill=AMBER); d.line((1, 29, 222, 29), fill=AMBER_D)
    for x in range(31, 222, 32): d.line((x, 10, x, 27), fill=NAVY_D); d.line((x + 1, 10, x + 1, 27), fill=NAVY_L)
    for k in range(7):
        x = k * 32
        if k in (1, 5):                                                        # monitor piccolo
            box(d, x + 6, 0, x + 26, 12, MID, GREY, None, INK); d.rectangle((x + 8, 2, x + 24, 10), fill=NIGHT)
            for j, w in enumerate((11, 7, 13)): d.line((x + 10, 4 + j * 2, x + 10 + w, 4 + j * 2), fill=(GREEN, AMBER, BLUE_L)[(j + k) % 3])
        elif k in (0, 3, 6):                                                   # tasti
            for j in range(2):
                for i in range(7): d.rectangle((x + 5 + i * 3, 12 + j * 3, x + 6 + i * 3, 13 + j * 3), fill=(AMBER, GREY, GREY, RED, GREY, GREEN, GREY)[(i + j * 3 + k) % 7])
        elif k == 2:                                                      # tastiera e cuffie
            box(d, x + 5, 11, x + 19, 16, PALE, WHITE, None, INK); d.line((x + 7, 13, x + 17, 13), fill=GREY)
            d.arc((x + 21, 8, x + 28, 16), 180, 360, fill=INK); d.rectangle((x + 21, 12, x + 22, 15), fill=RED); d.rectangle((x + 27, 12, x + 28, 15), fill=RED)
        else:                                                                  # telefono rosso
            box(d, x + 8, 11, x + 20, 17, RED, RED_L, RED_D, INK); box(d, x + 7, 7, x + 21, 11, RED, RED_L, None, INK); d.rectangle((x + 12, 13, x + 16, 15), fill=WHITE)
        d.rectangle((x + 8, 22, x + 22, 25), fill=NAVY_D); d.line((x + 9, 23, x + 21, 23), fill=NAVY_L)
        d.point((x + 26, 23), fill=(GREEN, AMBER)[k % 2])


@lime(5, 3)
def tactical_table(d):
    """Tavolo tattico: la mappa di carta del villaggio, bandierine e segnalini."""
    d.rectangle((6, 38, 10, 47), fill=INK); d.rectangle((69, 38, 73, 47), fill=INK); d.rectangle((7, 38, 9, 46), fill=WOOD_D); d.rectangle((70, 38, 72, 46), fill=WOOD_D)
    box(d, 0, 6, 79, 42, WOOD, WOOD_L, WOOD_D, INK); d.rectangle((1, 36, 78, 41), fill=WOOD_D); d.line((1, 36, 78, 36), fill=INK); d.line((4, 39, 75, 39), fill=AMBER_D)
    d.rectangle((5, 9, 74, 33), fill=INK); d.rectangle((6, 10, 73, 32), fill='#d9cfa6')
    d.rectangle((8, 12, 24, 19), fill='#b6c08a'); d.rectangle((50, 24, 71, 31), fill='#b6c08a'); d.rectangle((52, 12, 71, 18), fill='#c4c4a0')
    for x in (27, 47): d.line((x, 10, x, 32), fill='#a08f6a')
    d.line((6, 21, 73, 21), fill='#a08f6a')
    for x, y, w, c in ((11, 14, 8, '#7f8fb0'), (32, 13, 10, '#c98a5a'), (55, 13, 9, '#7f8fb0'), (12, 25, 10, '#7f8fb0'), (34, 25, 8, '#7f8fb0')): d.rectangle((x, y, x + w, y + 4), fill=c, outline=INK)
    d.line([(38, 19), (38, 21), (60, 21), (60, 26)], fill=RED); d.ellipse((56, 24, 64, 30), outline=RED)
    for x, y, c in ((60, 20, RED), (37, 6, AMBER), (16, 19, BLUE)):
        d.line((x, y, x, y + 7), fill=INK); d.polygon([(x + 1, y), (x + 6, y + 2), (x + 1, y + 4)], fill=c, outline=INK)
    for x, y in ((67, 14), (43, 28)): d.rectangle((x, y, x + 2, y + 2), fill=BLUE, outline=INK)
    box(d, 66, 25, 71, 30, WHITE, None, PALE, INK)


def clock(d, x, y, h, m):
    d.ellipse((x, y, x + 12, y + 12), fill=WHITE, outline=INK); d.point([(x + 6, y + 1), (x + 6, y + 11), (x + 1, y + 6), (x + 11, y + 6)], fill=MID)
    d.line((x + 6, y + 6, x + 6 + h[0], y + 6 + h[1]), fill=INK); d.line((x + 6, y + 6, x + 6 + m[0], y + 6 + m[1]), fill=RED)


@lime(3, 2)
def zone_clocks(d):
    """Orologi dei fusi: New York, Roma, Tokyo."""
    box(d, 0, 2, 47, 24, NAVY_D, NAVY_L, None, INK)
    for i, (n, h, m) in enumerate((('NY', (-1, -3), (0, -4)), ('RM', (1, 3), (0, -4)), ('TK', (1, -3), (0, -4)))):
        clock(d, 2 + i * 15, 4, h, m); text(d, 8 + i * 15 - len(n) * 2, 18, n, AMBER_L)


@lime(2, 3)
def radio_rack(d):
    """Rastrelliera delle radio in carica."""
    box(d, 1, 0, 30, 45, DARK, MID, None, INK); d.rectangle((3, 3, 28, 42), fill=NIGHT)
    for j in range(2):
        y = 6 + j * 14
        for i in range(4):
            if (i, j) == (2, 1): d.rectangle((5 + i * 6, y + 8, 8 + i * 6, y + 9), fill=MID); continue
            x = 5 + i * 6; d.line((x, y - 1, x, y + 2), fill=GREY); d.rectangle((x, y + 2, x + 3, y + 9), fill=OLIVE, outline=INK); d.point((x + 2, y + 4), fill=GREEN if i % 2 else AMBER)
        d.rectangle((3, y + 10, 28, y + 11), fill=GREY)
    d.rectangle((5, 33, 26, 41), fill=MID, outline=INK); d.ellipse((7, 35, 11, 39), fill=NIGHT, outline=GREY); d.rectangle((14, 35, 24, 36), fill=AMBER); d.point([(15, 39), (18, 39), (21, 39)], fill=WHITE)


@lime(3, 3)
def gear_rack(d):
    """Attaccapanni con zaini ed elmetti."""
    box(d, 1, 2, 46, 44, WOOD_D, WOOD, None, INK); d.rectangle((3, 5, 44, 41), fill='#4a3128'); box(d, 1, 14, 46, 17, WOOD, WOOD_L, None, INK)
    for x, c, l in ((5, OLIVE, OLIVE_L), (19, NAVY_L, '#7f92c4'), (33, OLIVE, OLIVE_L)):
        d.pieslice((x, 6, x + 10, 20), 180, 360, fill=c, outline=INK); d.line((x + 2, 8, x + 5, 7), fill=l); d.rectangle((x - 1, 13, x + 11, 13), fill=INK)
    for x, c, l, k in ((4, OLIVE, OLIVE_L, OLIVE_D), (18, RED, RED_L, RED_D), (32, OLIVE, OLIVE_L, OLIVE_D)):
        d.arc((x + 3, 17, x + 8, 23), 180, 360, fill=INK); box(d, x, 21, x + 11, 38, c, l, k, INK); d.rectangle((x + 2, 29, x + 9, 35), fill=k, outline=INK); d.line((x + 3, 25, x + 8, 25), fill=k)


@lime(3, 2)
def drone_case(d):
    """Drone da ricognizione sulla sua cassa."""
    box(d, 3, 13, 44, 30, OLIVE, OLIVE_L, OLIVE_D, INK); d.line((4, 20, 43, 20), fill=OLIVE_D)
    for x in (10, 34): box(d, x, 18, x + 4, 23, AMBER, AMBER_L, AMBER_D, INK)
    d.rectangle((20, 23, 27, 25), fill=INK);
    d.line((8, 5, 39, 5), fill=INK); d.line((9, 6, 38, 6), fill=MID); d.polygon([(17, 4), (30, 4), (33, 8), (30, 12), (17, 12), (14, 8)], fill=GREY, outline=INK); d.line((18, 5, 29, 5), fill=WHITE)
    d.ellipse((21, 7, 26, 12), fill=NIGHT, outline=INK); d.point((23, 9), fill=RED); d.line((15, 12, 13, 14), fill=INK); d.line((32, 12, 34, 14), fill=INK)
    for x in (8, 39): d.rectangle((x - 1, 2, x + 1, 6), fill=DARK, outline=INK); d.line((x - 7, 1, x + 7, 1), fill=PALE); d.line((x - 7, 2, x + 7, 2), fill=MID)


# ------------------------------------------------------------------ ingresso
@lime(5, 4)
def emblem(d):
    """Stemma sul pavimento: scudo, berretto rosso e stella."""
    d.ellipse((2, 3, 77, 60), fill='#6e7c9c'); d.ellipse((4, 5, 75, 58), fill=NAVY); d.ellipse((6, 7, 73, 56), outline=AMBER); d.ellipse((13, 12, 66, 51), fill='#46578a')
    d.polygon([(23, 14), (56, 14), (56, 35), (40, 50), (39, 50), (23, 35)], fill=NAVY_D, outline=AMBER)
    d.ellipse((26, 20, 53, 35), fill=RED); d.polygon([(26, 28), (30, 35), (50, 35), (53, 28)], fill=RED); d.ellipse((29, 21, 45, 28), fill='#dc5444')
    d.rectangle((28, 34, 50, 37), fill=RED_D); d.line((28, 37, 50, 37), fill=INK)
    d.polygon([(39, 23), (41, 27), (45, 27), (42, 30), (43, 34), (39, 31), (35, 34), (36, 30), (33, 27), (37, 27)], fill=AMBER_L)
    for x, y in ((9, 31), (70, 31)): d.rectangle((x, y, x + 1, y + 1), fill=AMBER)


@lime(5, 2)
def guard_desk(d):
    """Banco del piantone: monitor, registro delle visite, campanello."""
    box(d, 0, 13, 79, 31, NAVY, NAVY_L, NAVY_D, INK)
    for x in (18, 60): d.line((x, 15, x, 29), fill=NAVY_D); d.line((x + 1, 15, x + 1, 29), fill=NAVY_L)
    box(d, 0, 9, 79, 14, WOOD, WOOD_L, WOOD_D, INK); beret(d, 33, 16); d.line((3, 27, 15, 27), fill=AMBER); d.line((64, 27, 76, 27), fill=AMBER)
    box(d, 5, 0, 20, 10, MID, GREY, None, INK); d.rectangle((9, 4, 16, 5), fill=GREY); d.rectangle((11, 10, 14, 11), fill=INK)
    d.polygon([(54, 11), (56, 7), (69, 7), (71, 11)], fill=WHITE, outline=INK); d.line((62, 7, 62, 11), fill=GREY); d.line((57, 9, 60, 9), fill=BLUE); d.line((64, 9, 68, 9), fill=BLUE)
    d.pieslice((45, 7, 51, 13), 180, 360, fill=AMBER, outline=INK); d.point((48, 6), fill=INK)


# ------------------------------------------------------------------ ufficio della comandante
@lime(4, 2)
def commander_desk(d):
    """Scrivania di legno: lampada verde, targa, cartelle, portatile di spalle."""
    box(d, 1, 14, 62, 31, WOOD, None, WOOD_D, INK)
    for x in (4, 44): d.rectangle((x, 17, x + 15, 28), fill=WOOD_D); d.rectangle((x + 1, 18, x + 14, 27), fill=WOOD); d.line((x + 1, 18, x + 14, 18), fill=WOOD_L)
    beret(d, 25, 16); box(d, 0, 9, 63, 15, WOOD_L, '#d8a274', WOOD, INK)
    d.pieslice((3, 1, 15, 11), 180, 360, fill=GREEN_D, outline=INK); d.line((6, 3, 10, 3), fill=GREEN); d.line((9, 7, 9, 11), fill=AMBER_D); d.line((6, 12, 12, 12), fill=AMBER_D)
    box(d, 42, 3, 56, 12, GREY, PALE, MID, INK); d.point((49, 7), fill=WHITE)
    d.polygon([(22, 13), (23, 10), (35, 10), (36, 13)], fill=AMBER, outline=INK); d.line((25, 12, 33, 12), fill=AMBER_D)


@lime(2, 2)
def throne(d):
    """Poltrona di pelle rossa vista di fronte."""
    box(d, 7, 2, 24, 26, RED, RED_L, RED_D, INK); d.point([(12, 8), (19, 8), (12, 14), (19, 14)], fill=RED_D); box(d, 4, 15, 8, 26, RED_D, RED, None, INK); box(d, 23, 15, 27, 26, RED_D, RED, None, INK)


@lime(3, 3)
def trophy_case(d):
    """Libreria con manuali e coppe."""
    box(d, 0, 0, 47, 46, WOOD, WOOD_L, WOOD_D, INK)
    for j in range(3):
        y = 4 + j * 14; d.rectangle((3, y, 44, y + 10), fill='#3c2822'); d.line((3, y + 11, 44, y + 11), fill=WOOD_L)
        x = 4
        while x < 43:
            if j == 0 and 18 <= x < 30:
                d.polygon([(19, y + 2), (27, y + 2), (25, y + 6), (21, y + 6)], fill=AMBER, outline=AMBER_D); d.line((23, y + 7, 23, y + 8), fill=AMBER); d.rectangle((20, y + 9, 26, y + 10), fill=MID); x = 30; continue
            if j == 1 and 31 <= x < 43: d.ellipse((33, y + 1, 41, y + 9), fill=BLUE, outline=INK); d.line((35, y + 4, 38, y + 6), fill=GREEN); d.line((35, y + 10, 39, y + 10), fill=AMBER); break
            c = (RED, NAVY_L, '#d8cba0', GREEN_D, NAVY, AMBER_D)[(x * 7 + j * 5) % 6]; h = (x * 5 + j) % 3
            d.rectangle((x, y + 1 + h, x + 2, y + 10), fill=c); d.point((x + 1, y + 4 + h), fill=AMBER_L); x += 3


@lime(2, 3)
def flag(d):
    """Bandiera della base sull'asta."""
    d.rectangle((9, 3, 10, 43), fill=AMBER_D); d.ellipse((7, 0, 12, 5), fill=AMBER, outline=INK); box(d, 4, 41, 16, 46, DARK, MID, None, INK)
    d.polygon([(11, 5), (27, 7), (25, 16), (27, 26), (21, 32), (17, 31), (11, 34)], fill=NAVY_L, outline=INK); d.line((25, 9, 23, 28), fill=NAVY)
    beret(d, 12, 12)


@lime(2, 1)
def medals(d):
    """Medagliere."""
    box(d, 0, 1, 31, 14, WOOD_D, WOOD, None, INK); d.rectangle((2, 3, 29, 12), fill=NAVY_D)
    for i, (a, b) in enumerate(((RED, AMBER), (BLUE, PALE), (GREEN_D, AMBER), (RED, PALE))): x = 4 + i * 7; d.rectangle((x, 4, x + 3, 7), fill=a); d.line((x + 1, 4, x + 1, 7), fill=WHITE); d.ellipse((x, 8, x + 3, 11), fill=b)


@lime(3, 2)
def window(d):
    """Finestra con la veneziana, come sulla facciata."""
    box(d, 0, 0, 47, 29, '#5b6a8e', '#8a9ac0', None, INK); d.rectangle((3, 3, 44, 25), fill=INK)
    for x in (4, 25): d.rectangle((x, 4, x + 18, 24), fill='#9cc6ea'); d.rectangle((x, 17, x + 18, 24), fill='#bfe0f2'); d.line((x + 4, 22, x + 11, 13), fill=WHITE); d.line((x + 7, 22, x + 14, 13), fill=WHITE)
    for y in (4, 6, 8): d.line((4, y, 43, y), fill=PALE); d.line((4, y + 1, 43, y + 1), fill=GREY)
    d.rectangle((0, 26, 47, 28), fill='#a9b6d4'); d.line((0, 29, 47, 29), fill=INK)


def partition(w):
    """Parete bassa di legno e vetro, larga w tile."""
    im = Image.new('RGBA', (w * 16, 24)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, w * 16 - 1, 23), fill=INK); d.rectangle((1, 1, w * 16 - 2, 10), fill=(150, 196, 226, 120)); d.line((1, 1, w * 16 - 2, 1), fill=GREY)
    d.rectangle((1, 11, w * 16 - 2, 22), fill=WOOD); d.line((1, 11, w * 16 - 2, 11), fill=WOOD_L); d.line((1, 22, w * 16 - 2, 22), fill=WOOD_D)
    for x in range(0, w * 16, 24): d.line((x, 0, x, 23), fill=INK); d.rectangle((x + 4, 14, x + 19, 19), outline=WOOD_D); d.line((x + 5, 9, x + 11, 3), fill=(255, 255, 255, 190))
    d.line((w * 16 - 1, 0, w * 16 - 1, 23), fill=INK)
    return im.resize((w * 48, 72), Image.NEAREST)


# ------------------------------------------------------------------ riunioni
@lime(4, 3)
def shift_board(d):
    """Lavagna dei turni: una riga per persona, magneti colorati."""
    d.rectangle((6, 34, 8, 46), fill=INK); d.rectangle((55, 34, 57, 46), fill=INK); d.rectangle((3, 45, 11, 46), fill=INK); d.rectangle((52, 45, 60, 46), fill=INK)
    box(d, 0, 2, 63, 37, GREY, WHITE, MID, INK); d.rectangle((3, 5, 60, 33), fill='#f4f6fa'); d.rectangle((3, 5, 60, 11), fill=RED); d.point([(x, 8) for x in range(20, 57, 11)], fill=WHITE); clock(d, 4, 2, (2, 1), (0, -4))
    for x in (17, 28, 39, 50): d.line((x, 14, x, 32), fill='#b4bcd2')
    for y in (14, 20, 26, 32): d.line((4, y, 59, y), fill='#b4bcd2')
    for j in range(3):
        d.line((5, 17 + j * 6, 14, 17 + j * 6), fill=NAVY_L); d.line((5, 18 + j * 6, 11, 18 + j * 6), fill=NAVY_L)
        for i in range(4):
            c = (RED, BLUE, None, GREEN_D, AMBER)[(i * 2 + j * 3) % 5]
            if c: d.rectangle((20 + i * 11, 16 + j * 6, 25 + i * 11, 18 + j * 6), fill=c)
    d.rectangle((20, 35, 28, 36), fill=RED); d.rectangle((32, 35, 38, 36), fill=BLUE)


@lime(3, 3)
def meeting_table(d):
    """Tavolo delle riunioni, visto dall'alto."""
    d.rectangle((6, 40, 9, 47), fill=INK); d.rectangle((38, 40, 41, 47), fill=INK)
    box(d, 0, 0, 47, 43, WOOD_L, '#d8a274', None, INK); d.rectangle((1, 38, 46, 42), fill=WOOD_D); d.line((1, 38, 46, 38), fill=INK); d.rectangle((4, 4, 43, 34), outline=WOOD)
    for x, y, a in ((7, 8, BLUE), (30, 7, RED), (8, 24, AMBER_D)): d.rectangle((x, y, x + 8, y + 9), fill=WHITE, outline=INK); d.line((x + 2, y + 3, x + 6, y + 3), fill=a); d.line((x + 2, y + 5, x + 5, y + 5), fill=GREY); d.line((x + 2, y + 7, x + 6, y + 7), fill=GREY)
    box(d, 28, 23, 41, 32, MID, GREY, None, INK); d.rectangle((30, 25, 39, 28), fill=NIGHT); d.line((31, 26, 35, 26), fill=GREEN)
    for x, y, c in ((20, 12, RED), (22, 28, NAVY)): d.ellipse((x, y, x + 5, y + 5), fill=c, outline=INK); d.point([(x + 2, y + 2), (x + 3, y + 2)], fill='#4a2a1a')


def side_chair(flip=False):
    """Sedia di lato: si guarda verso destra (o sinistra, con flip)."""
    im = Image.new('RGBA', (16, 24)); d = ImageDraw.Draw(im)
    d.line((3, 16, 3, 23), fill=INK); d.line((12, 16, 12, 23), fill=INK); box(d, 1, 13, 14, 17, RED, RED_L, RED_D, INK); box(d, 0, 0, 4, 16, WOOD, WOOD_L, WOOD_D, INK)
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    return im.resize((48, 72), Image.NEAREST)


# ------------------------------------------------------------------ scrivanie
def table(d, w, top=11, wood=True):
    a, l, k = (WOOD, WOOD_L, WOOD_D) if wood else ('#aab4cc', '#d4dcea', '#7a86a4')
    d.rectangle((2, top + 4, 4, 31), fill=INK); d.rectangle((w - 5, top + 4, w - 3, 31), fill=INK)
    box(d, 0, top, w - 1, top + 6, a, l, k, INK)


def drawers(d, x, y=18):
    box(d, x, y, x + 13, 30, MID, GREY, DARK, INK); d.line((x + 1, y + 6, x + 12, y + 6), fill=INK); d.line((x + 5, y + 3, x + 8, y + 3), fill=WHITE); d.line((x + 5, y + 9, x + 8, y + 9), fill=WHITE)


@lime(3, 2)
def desk_twin(d):
    """Scrivania con due monitor accesi."""
    table(d, 48); drawers(d, 31)
    for x, c in ((3, GREEN), (21, AMBER)):
        box(d, x, 0, x + 16, 10, DARK, MID, None, INK); d.rectangle((x + 2, 2, x + 14, 8), fill=NIGHT)
        for j, w in enumerate((8, 5, 10)): d.line((x + 3, 3 + j * 2, x + 3 + w, 3 + j * 2), fill=c if j != 1 else BLUE_L)
        d.rectangle((x + 7, 11, x + 9, 12), fill=INK)
    box(d, 10, 13, 25, 16, PALE, WHITE, None, INK); d.rectangle((41, 9, 44, 13), fill=RED, outline=INK)


@lime(4, 2)
def log_station(d):
    """Postazione dei registri: tre schermi pieni di righe. Libera, per un'attivita' futura."""
    table(d, 64, wood=False); drawers(d, 3); drawers(d, 47)
    for x0, x1, c in ((1, 17, '#7fa6c8'), (18, 45, GREEN), (46, 62, '#7fa6c8')):
        big = x0 == 18; y0 = 0 if big else 2
        box(d, x0, y0, x1, 11, DARK, MID, None, INK); d.rectangle((x0 + 2, y0 + 2, x1 - 2, 9), fill=NIGHT)
        for j in range(4 if big else 3): d.line((x0 + 3, y0 + 3 + j * 2, x0 + 3 + (x1 - x0 - 7) * (5 + (j * 3 + x0) % 5) // 10, y0 + 3 + j * 2), fill=RED if big and j == 2 else c)
    box(d, 22, 13, 41, 16, PALE, WHITE, None, INK); d.rectangle((44, 13, 45, 15), fill=INK)


@lime(4, 2)
def desk_back(d):
    """Scrivania vista da davanti: monitor di spalle, lampada, faldoni. Chi ci lavora ci guarda."""
    d.rectangle((1, 15, 62, 30), fill=INK); d.rectangle((2, 16, 61, 29), fill='#aab4cc'); d.line((2, 29, 61, 29), fill='#7a86a4'); d.rectangle((6, 19, 57, 26), outline='#8e9ab6')
    box(d, 0, 11, 63, 16, WOOD, WOOD_L, WOOD_D, INK)
    box(d, 42, 1, 58, 11, MID, GREY, DARK, INK); d.rectangle((48, 5, 52, 6), fill=GREY); d.rectangle((48, 12, 52, 13), fill=INK)
    for x, c in ((3, RED), (7, NAVY_L), (11, AMBER)): d.rectangle((x, 3, x + 4, 12), fill=c, outline=INK); d.rectangle((x + 1, 6, x + 2, 8), fill=WHITE)
    d.rectangle((35, 9, 39, 13), fill=WHITE, outline=INK); d.point((37, 11), fill=RED)


@lime(4, 2)
def desk_plant(d):
    """Scrivania vista da davanti: monitor di spalle, pianta, foto, bigliettini."""
    d.rectangle((1, 15, 62, 30), fill=INK); d.rectangle((2, 16, 61, 29), fill=NAVY); d.line((2, 16, 61, 16), fill=NAVY_D); d.line((2, 29, 61, 29), fill=NAVY_D)
    for x, y, c in ((9, 19, AMBER_L), (15, 21, '#f7a8b8'), (45, 19, '#a8e0b8')): d.rectangle((x, y, x + 4, y + 4), fill=c); d.line((x + 1, y + 2, x + 3, y + 2), fill=MID)
    box(d, 0, 11, 63, 16, '#c9d1e0', WHITE, '#8e9ab6', INK)
    box(d, 5, 1, 21, 11, MID, GREY, DARK, INK); d.rectangle((11, 5, 15, 6), fill=GREY); d.rectangle((11, 12, 15, 13), fill=INK)
    d.polygon([(51, 13), (52, 8), (59, 8), (60, 13)], fill='#c86a3c', outline=INK)
    for x1, y1 in ((49, 3), (53, 0), (58, 1), (62, 4), (55, 2)): d.line((55, 8, x1, y1), fill=GREEN_D, width=2)
    d.point([(50, 3), (53, 1), (59, 2), (61, 5)], fill=GREEN)
    d.rectangle((42, 7, 47, 13), fill=AMBER_D, outline=INK); d.rectangle((44, 9, 45, 11), fill=BLUE_L)


@lime(1, 2)
def office_chair(d):
    """Sedia girevole vista da dietro."""
    d.line((8, 22, 8, 28), fill=INK); d.line((3, 29, 13, 29), fill=INK); d.point([(3, 30), (8, 30), (13, 30)], fill=INK); d.line((7, 22, 7, 28), fill=MID)
    box(d, 1, 17, 14, 22, NAVY_D, NAVY, None, INK); box(d, 2, 6, 13, 18, NAVY, NAVY_L, NAVY_D, INK); d.line((5, 10, 10, 10), fill=NAVY_D); d.line((5, 13, 10, 13), fill=NAVY_D)


# ------------------------------------------------------------------ servizi
@lime(3, 3)
def archive(d):
    """Schedari di metallo con scatole sopra."""
    for i in range(3):
        x = i * 16; box(d, x, 12, x + 15, 46, '#7f8cab', '#aab6d0', '#5a6684', INK)
        for j in range(3): y = 15 + j * 10; d.rectangle((x + 2, y, x + 13, y + 8), outline='#5a6684'); d.rectangle((x + 5, y + 2, x + 10, y + 4), fill=(WHITE, AMBER_L, WHITE)[(i + j) % 3]); d.line((x + 6, y + 6, x + 9, y + 6), fill=INK)
        d.point((x + 13, 13), fill=RED if i == 1 else GREEN)
    box(d, 2, 3, 19, 12, '#c79a62', '#e3bd86', '#99703f', INK); d.rectangle((8, 5, 13, 7), fill=WHITE); box(d, 26, 5, 43, 12, '#c79a62', '#e3bd86', '#99703f', INK); d.line((30, 8, 38, 8), fill=RED)


@lime(2, 2)
def copier(d):
    """Stampante multifunzione, con un foglio che esce."""
    box(d, 3, 9, 28, 30, PALE, WHITE, GREY, INK); box(d, 2, 4, 29, 11, MID, GREY, DARK, INK); d.rectangle((20, 6, 26, 8), fill=GREEN); d.rectangle((6, 14, 25, 16), fill=INK)
    d.polygon([(9, 15), (22, 15), (24, 20), (7, 20)], fill=WHITE, outline=GREY); d.line((11, 17, 20, 17), fill=BLUE)
    for y in (22, 26): d.line((5, y, 26, y), fill=GREY); d.line((13, y + 2, 18, y + 2), fill=INK)


@lime(2, 2)
def coffee_cart(d):
    """Carrello del caffe' americano: caraffa, bicchieri di carta, ciambelle."""
    d.rectangle((3, 15, 4, 29), fill=INK); d.rectangle((27, 15, 28, 29), fill=INK); box(d, 1, 13, 30, 17, WOOD_L, '#d8a274', WOOD, INK); box(d, 3, 24, 28, 27, WOOD_L, None, WOOD, INK)
    d.ellipse((2, 27, 6, 31), fill=DARK, outline=INK); d.ellipse((25, 27, 29, 31), fill=DARK, outline=INK)
    box(d, 3, 1, 14, 14, DARK, MID, None, INK); d.rectangle((5, 6, 12, 12), fill=NIGHT); d.polygon([(6, 8), (11, 8), (12, 12), (5, 12)], fill='#6a3a22'); d.line((6, 8, 11, 8), fill=WHITE); d.point((12, 3), fill=RED)
    for x in (17, 21): d.polygon([(x, 9), (x + 3, 9), (x + 2, 13), (x + 1, 13)], fill=WHITE, outline=INK)
    d.ellipse((24, 9, 29, 13), fill='#f08aa0', outline=INK); d.point((26, 11), fill=INK); box(d, 6, 19, 16, 24, RED, RED_L, None, INK); d.rectangle((20, 20, 25, 23), fill=PALE, outline=INK)


@lime(1, 2)
def ficus(d):
    """Pianta in un vaso quadrato."""
    d.rectangle((7, 14, 8, 22), fill=WOOD_D)
    for x, y, r in ((7, 6, 6), (4, 11, 4), (11, 11, 4), (8, 12, 4)): d.ellipse((x - r, y - r, x + r, y + r), fill=GREEN_D)
    d.point([(4, 3), (8, 1), (11, 5), (6, 7), (3, 10), (10, 9), (12, 12), (7, 12), (9, 4), (5, 14)], fill=GREEN); d.point([(6, 4), (10, 7), (4, 12), (8, 9)], fill='#4a9a68')
    box(d, 2, 21, 13, 30, NAVY, NAVY_L, NAVY_D, INK); d.line((3, 24, 12, 24), fill=AMBER)


ALL = (village_map, net_screen, log_screen, console_bank, tactical_table, drone_case, zone_clocks, radio_rack, gear_rack, emblem, guard_desk, commander_desk, throne, trophy_case, flag, medals, window,
       lambda: partition(6), shift_board, meeting_table, side_chair, lambda: side_chair(True), desk_twin, log_station, desk_back, desk_plant, office_chair, archive, copier, coffee_cart, ficus)

# Insegne al posto di «G-NERIC CORP» (Red Hat e Centro Password di White Hat): lettere 6 x 7 px con lo spessore di 2.
LETTERS = {'R': ('11111.', '11..11', '11..11', '11111.', '11.11.', '11..11', '11..11'), 'E': ('111111', '11....', '11....', '11111.', '11....', '11....', '111111'),
           'D': ('11111.', '11..11', '11..11', '11..11', '11..11', '11..11', '11111.'), 'H': ('11..11', '11..11', '11..11', '111111', '11..11', '11..11', '11..11'),
           'A': ('.1111.', '11..11', '11..11', '111111', '11..11', '11..11', '11..11'), 'T': ('111111', '..11..', '..11..', '..11..', '..11..', '..11..', '..11..'),
           'P': ('11111.', '11..11', '11..11', '11111.', '11....', '11....', '11....'), 'S': ('.11111', '11....', '11....', '.1111.', '....11', '....11', '11111.'),
           'W': ('11..11', '11..11', '11..11', '11..11', '111111', '111111', '11..11'), 'O': ('.1111.', '11..11', '11..11', '11..11', '11..11', '11..11', '.1111.'),
           'M': ('11..11', '111111', '111111', '11..11', '11..11', '11..11', '11..11'),
           'Q': ('.1111.', '11..11', '11..11', '11..11', '11.111', '11..11', '.11111')}
SIGNS = {'redhat': ('RED HAT HQ', 3093, 3033), 'whitehat': ('PASSWORD', 552, 1164), 'casa': ('HOME', 1590, 3096)}           # testo e posizione nella mappa, in px


def facade_sign(text, village):
    """Red Hat: targa blu notte con due berretti. White Hat: targa azzurra con due lucchetti."""
    im = Image.new('RGBA', (100, 14)); d = ImageDraw.Draw(im)
    white = village == 'whitehat'
    d.rectangle((0, 0, 99, 13), fill='#3a78b8' if white else NAVY_D, outline=INK); d.rectangle((1, 1, 98, 12), outline='#ffffff' if white else AMBER); d.line((2, 2, 97, 2), fill='#5f9ad4' if white else NAVY)
    for x in (5, 84):
        if white:
            d.arc((x + 2, 2, x + 8, 9), 180, 360, fill='#ffffff'); d.rectangle((x + 1, 6, x + 9, 11), fill=AMBER, outline=INK); d.rectangle((x + 5, 8, x + 5, 9), fill=INK); continue
        d.polygon([(x, 2), (x + 10, 2), (x + 10, 7), (x + 5, 11), (x, 7)], fill=NAVY_L, outline=AMBER_L)
        d.rectangle((x + 3, 4, x + 7, 4), fill='#dc5444'); d.rectangle((x + 2, 5, x + 8, 6), fill=RED); d.line((x + 3, 7, x + 7, 7), fill=RED_D)
    x = (100 - sum(4 if c == ' ' else 7 for c in text) + 1) // 2
    for ch in text:
        if ch == ' ': x += 4; continue
        for j, row in enumerate(LETTERS[ch]):
            for i, c in enumerate(row):
                if c == '1': d.point((x + i, 4 + j), fill='#ffffff' if j < 4 else '#c6d6ea')
        x += 7
    return im.resize((300, 42), Image.NEAREST)


def home_sign():
    """Targa sopra la porta della casa del giocatore, a White Hat: casetta gialla e HOME."""
    im = Image.new('RGBA', (46, 12)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 45, 11), fill='#3a78b8', outline=INK); d.rectangle((1, 1, 44, 10), outline='#ffffff')
    d.polygon([(4, 6), (8, 2), (9, 2), (13, 6)], fill=AMBER); d.rectangle((5, 6, 12, 9), fill=AMBER_L); d.rectangle((8, 7, 9, 9), fill=INK)
    for n, ch in enumerate('HOME'):
        for j, row in enumerate(LETTERS[ch]):
            for i, c in enumerate(row):
                if c == '1': d.point((16 + n * 7 + i, 2 + j), fill='#ffffff')
    return im.resize((138, 36), Image.NEAREST)


def put_sign(key):
    """Scrive l'insegna nelle tile della facciata, dentro <mappa>_props.png: la mappa non cambia. Poi: tools/compact_tilesets.py."""
    village = 'whitehat' if key == 'casa' else key
    m = json.loads(Path(f'maps/{village}.tmj').read_text(encoding='utf-8')); T, (label, X, Y) = 48, SIGNS[key]; sign = home_sign() if key == 'casa' else facade_sign(label, village)
    ts = next(t for t in m['tilesets'] if t['name'] == f'{village}_props'); path = Path(f'assets/tilesets/{village}_props.png'); atlas = Image.open(path).convert('RGBA')
    tiles = [l for l in m['layers'] if l['type'] == 'tilelayer']; decor = next(l for l in tiles if l['name'] == 'decor')['data']
    for ty in range(Y // T, (Y + sign.height - 1) // T + 1):
        for tx in range(X // T, (X + sign.width - 1) // T + 1):
            g = decor[ty * m['width'] + tx]; k = g - ts['firstgid']
            assert sum(l['data'].count(g) for l in tiles) == 1, f'tile {tx},{ty} usata altrove'
            box = (max(0, tx * T - X), max(0, ty * T - Y), min(sign.width, tx * T + T - X), min(sign.height, ty * T + T - Y))
            atlas.paste(sign.crop(box), (k % ts['columns'] * T + X + box[0] - tx * T, k // ts['columns'] * T + Y + box[1] - ty * T))
    atlas.save(path, optimize=True)


if __name__ == '__main__':
    if sys.argv[1] == 'insegna': put_sign(sys.argv[2]); sys.exit()
    out, x, y, mh = Image.new('RGB', (1300, 1000), (130, 142, 168)), 8, 8, 0
    for f in ALL:
        im = f()
        if x + im.width > 1290: x, y, mh = 8, y + mh + 10, 0
        out.paste(im, (x, y), im); x += im.width + 14; mh = max(mh, im.height)
    out.save(sys.argv[1])
