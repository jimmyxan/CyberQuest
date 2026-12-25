#!/usr/bin/env python3
"""Oggetti disegnati da noi per le mappe, dove i pack non hanno il pezzo giusto. Grana 1 px, come Cyberpunk City e
Green Apocalypse (CLAUDE.md §7.3), o 3 px, come i pack di LimeZu, per gli interni di Red Hat (`lime`); misure multiple di 48 px. Li usano gli script delle mappe: DRAW[nome]() -> immagine RGBA.

Anteprima ingrandita:  python3 tools/own_art.py anteprima.png
"""
import sys
from PIL import Image, ImageDraw

INK, STEEL, STEEL_D, STEEL_L = '#1c1d2e', '#6d7088', '#474a60', '#9da2b8'
GREEN, GREEN_D, GREEN_L = '#5cf08a', '#1f7a52', '#c8ffd8'
PINK, PINK_L, RED = '#ff5ba0', '#ffc2dc', '#ff5a5a'
SCREEN, SCREEN_L = '#0d2b2c', '#174a45'
PAPER, PAPER_D = '#e9ecf5', '#a9b0c8'


def canvas(w, h):
    im = Image.new('RGBA', (w * 48, h * 48))
    return im, ImageDraw.Draw(im)


def box(d, x0, y0, x1, y1, fill, light=None, dark=None, line=INK):
    """Rettangolo con contorno scuro, luce in alto e ombra in basso, angoli smussati di 1 px."""
    d.rectangle((x0 + 1, y0, x1 - 1, y1), fill=line)
    d.rectangle((x0, y0 + 1, x1, y1 - 1), fill=line)
    d.rectangle((x0 + 1, y0 + 1, x1 - 1, y1 - 1), fill=fill)
    if light: d.line((x0 + 1, y0 + 1, x1 - 1, y0 + 1), fill=light)
    if dark: d.line((x0 + 1, y1 - 1, x1 - 1, y1 - 1), fill=dark)


def glow(im, color, reach=3, strength=90):
    """Alone al neon attorno a ciò che è già disegnato."""
    r, g, b = (int(color[i:i + 2], 16) for i in (1, 3, 5))
    src, out = im.getchannel('A').load(), Image.new('RGBA', im.size)
    px = out.load()
    for y in range(im.height):
        for x in range(im.width):
            near = min((max(abs(dx), abs(dy)) for dx in range(-reach, reach + 1) for dy in range(-reach, reach + 1)
                        if 0 <= x + dx < im.width and 0 <= y + dy < im.height and src[x + dx, y + dy]), default=99)
            if near <= reach:
                px[x, y] = (r, g, b, strength * (reach + 1 - near) // (reach + 1))
    out.alpha_composite(im)
    return out


def envelope(d, x, y, w, h, line, fill=None):
    d.rectangle((x, y, x + w, y + h), outline=line, fill=fill)
    d.line((x, y, x + w // 2, y + h * 6 // 10), fill=line)
    d.line((x + w, y, x + w - w // 2, y + h * 6 // 10), fill=line)


def target_board():
    """Bacheca dei bersagli di bh_phishing: sei schede con il ritratto, unite dai fili alla busta al centro."""
    im, d = canvas(4, 2)
    box(d, 2, 3, 189, 90, STEEL, STEEL_L, STEEL_D)
    box(d, 7, 8, 184, 85, SCREEN, SCREEN_L)
    for x in range(13, 184, 12): d.line((x, 9, x, 84), fill='#103534')
    for y in range(17, 84, 12): d.line((8, y, 183, y), fill='#103534')
    people = [('#f2c09a', '#7a4a2c', '#4f8fd0'), ('#d99a72', '#2a2224', '#d8a13a'), ('#ffd2bb', '#d9b35a', '#c7517c'),
              ('#a9694c', '#1f1a1c', '#5aa86a'), ('#f7bd9e', '#b9b2a8', '#8a6cc0'), ('#ffd2bb', '#a5522c', '#c9553f')]
    spots = [(13, 12), (46, 14), (13, 50), (120, 14), (153, 12), (153, 50)]
    cx, cy = 96, 58
    for x, y in spots:                                                   # fili rossi, sotto le schede
        d.line((x + 12, y + 14, cx, cy), fill=RED)
    for (x, y), (skin, hair, shirt) in zip(spots, people):
        box(d, x, y, x + 25, y + 31, PAPER, '#ffffff', PAPER_D)
        d.rectangle((x + 4, y + 4, x + 21, y + 20), fill='#33506a')
        d.rectangle((x + 8, y + 7, x + 17, y + 16), fill=hair)            # capelli, viso, spalle
        d.rectangle((x + 9, y + 10, x + 16, y + 16), fill=skin)
        d.point([(x + 11, y + 13), (x + 14, y + 13)], fill=INK)
        d.rectangle((x + 6, y + 17, x + 19, y + 20), fill=shirt)
        d.line((x + 4, y + 23, x + 21, y + 23), fill=PAPER_D)
        d.line((x + 4, y + 26, x + 15, y + 26), fill=PAPER_D)
        d.rectangle((x + 11, y - 1, x + 14, y + 2), fill=RED, outline=INK)  # puntina
    box(d, 78, 46, 114, 71, '#123c37', GREEN_D)
    envelope(d, 82, 50, 28, 17, GREEN, SCREEN)
    d.rectangle((94, 74, 97, 77), fill=GREEN)
    d.rectangle((170, 87, 172, 88), fill=GREEN); d.rectangle((176, 87, 178, 88), fill=RED)
    return im


def mail_desk():
    """Scrivania di Vera: due schermi, sul grande la mail da completare. Qui parte bh_phishing."""
    im, d = canvas(2, 2)
    box(d, 12, 6, 61, 43, STEEL_D, STEEL_L); box(d, 15, 9, 58, 39, SCREEN)     # schermo grande: la mail
    envelope(d, 19, 13, 14, 9, GREEN)
    for y, x1, c in ((14, 53, GREEN), (18, 47, GREEN_D), (26, 54, GREEN_D), (30, 41, GREEN_D)): d.line((37 if y < 24 else 19, y, x1, y), fill=c)
    d.rectangle((44, 29, 54, 35), fill=PINK); d.line((46, 32, 52, 32), fill=PINK_L)   # il pulsante della mail
    d.rectangle((32, 44, 41, 51), fill=STEEL, outline=INK)
    box(d, 64, 17, 88, 43, STEEL_D, STEEL_L); box(d, 67, 20, 85, 39, SCREEN)     # schermo piccolo: chi ha abboccato
    for i, y in enumerate((24, 29, 34)):
        d.rectangle((69, y, 71, y + 2), fill=(PINK, GREEN, PINK)[i]); d.line((74, y + 1, 82, y + 1), fill=GREEN_D)
    d.rectangle((73, 44, 79, 51), fill=STEEL, outline=INK)
    box(d, 2, 50, 93, 66, STEEL_L, '#c3c7d8', STEEL)                         # piano
    box(d, 2, 66, 93, 92, STEEL_D, None, '#33354a')
    d.line((4, 68, 91, 68), fill=GREEN)                                      # filo di luce sotto il piano
    box(d, 22, 54, 52, 62, '#33354a')                                        # tastiera
    for y in (56, 58, 60): d.line([(24, y), (50, y)], fill=STEEL_L)
    for x in range(26, 50, 3): d.line((x, 56, x, 60), fill='#33354a')
    d.rectangle((56, 56, 60, 61), fill=PAPER, outline=INK)                    # mouse
    d.polygon([(66, 56), (78, 53), (82, 60), (70, 63)], fill=PAPER, outline=INK); d.line((71, 58, 77, 57), fill=PAPER_D)
    box(d, 8, 53, 16, 62, PINK, PINK_L); d.point([(12, 51), (11, 50), (12, 49)], fill=PAPER)   # tazza
    for x in (8, 58):                                                       # cassetti
        box(d, x, 72, x + 29, 88, STEEL, STEEL_L, STEEL_D); d.line((x + 11, 79, x + 18, 79), fill=INK)
    return im


def hook_sign():
    """Insegna al neon dentro il laboratorio: una busta appesa all'amo."""
    im, d = canvas(2, 2)
    envelope(d, 22, 42, 50, 32, GREEN); envelope(d, 23, 43, 48, 30, GREEN)
    d.line((47, 6, 47, 30), fill=PINK, width=2)
    d.arc((33, 18, 48, 40), 0, 180, fill=PINK, width=2)
    d.line((33, 29, 33, 24), fill=PINK, width=2); d.line((33, 24, 37, 28), fill=PINK, width=2)
    d.ellipse((44, 2, 50, 8), outline=PINK, width=2)
    lit = glow(im, GREEN, 3, 70)
    im, d = canvas(2, 2)
    box(d, 14, 0, 81, 81, '#151a2b', STEEL, None)                              # pannello scuro: si legge su ogni parete
    im.alpha_composite(lit)
    return im


def cross_sign():
    """Croce verde della clinica."""
    im, d = canvas(1, 1)
    d.polygon([(18, 6), (30, 6), (30, 18), (42, 18), (42, 30), (30, 30), (30, 42), (18, 42), (18, 30), (6, 30), (6, 18), (18, 18)],
              fill='#0f3b2c', outline=GREEN)
    d.polygon([(20, 8), (28, 8), (28, 20), (40, 20), (40, 28), (28, 28), (28, 40), (20, 40), (20, 28), (8, 28), (8, 20), (20, 20)],
              outline=GREEN_L)
    return glow(im, GREEN, 3, 100)


def flat_line():
    """Monitor dei battiti sul muro: linea piatta, qui nessuno cura nessuno."""
    im, d = canvas(2, 1)
    box(d, 3, 4, 92, 43, STEEL, STEEL_L, STEEL_D)
    box(d, 7, 8, 88, 39, SCREEN)
    for x in range(14, 88, 8): d.line((x, 9, x, 38), fill='#103534')
    for y in range(15, 38, 8): d.line((8, y, 87, y), fill='#103534')
    d.line([(9, 25), (22, 25), (25, 20), (28, 31), (31, 14), (34, 34), (37, 25), (87, 25)], fill=GREEN, width=1)
    d.line((38, 26, 87, 26), fill=GREEN_D)
    d.rectangle((82, 23, 85, 26), fill=GREEN_L)
    d.rectangle((11, 12, 15, 14), fill=PINK)
    return im


def gate22():
    """Il Varco 22 di Port22: porta blindata tonda con il numero al neon ambra."""
    im, d = canvas(4, 2)
    AMBER, AMBER_L, AMBER_D = '#ffb43c', '#ffe6a8', '#8a5a1c'
    box(d, 6, 4, 185, 94, STEEL_D, STEEL, INK)
    for x in range(12, 180, 14):                                          # fascia di sicurezza in basso
        d.polygon([(x, 92), (x + 6, 86), (x + 13, 86), (x + 7, 92)], fill=AMBER_D)
    for x0 in (12, 146):                                                  # pannelli ai lati, con le spie
        box(d, x0, 12, x0 + 33, 80, STEEL, STEEL_L, STEEL_D)
        box(d, x0 + 5, 17, x0 + 28, 40, SCREEN, SCREEN_L)
        for i, w in enumerate((16, 10, 18, 7)): d.line((x0 + 8, 22 + i * 4, x0 + 8 + w, 22 + i * 4), fill=AMBER if i % 2 else GREEN)
        for i in range(6): d.rectangle((x0 + 7 + i % 3 * 8, 48 + i // 3 * 9, x0 + 10 + i % 3 * 8, 51 + i // 3 * 9), fill=(GREEN, AMBER, STEEL_D)[(i * 2 + x0) % 3], outline=INK)
        d.line((x0 + 6, 70, x0 + 27, 70), fill=STEEL_D); d.line((x0 + 6, 74, x0 + 27, 74), fill=STEEL_D)
    d.ellipse((52, 5, 139, 92), fill=INK); d.ellipse((54, 7, 137, 90), fill=STEEL)
    d.ellipse((58, 11, 133, 86), fill=INK); d.ellipse((60, 13, 131, 84), outline=AMBER, width=2)
    d.ellipse((64, 17, 127, 80), fill=STEEL_D, outline=INK)
    d.arc((66, 19, 125, 78), 190, 300, fill=STEEL_L)
    for x, y in ((95, 9), (95, 86), (56, 48), (134, 48), (67, 20), (122, 20), (67, 75), (122, 75)):          # bulloni
        d.rectangle((x - 1, y - 1, x + 2, y + 2), fill=STEEL_L, outline=INK)
    num, n = canvas(4, 2)
    for x in (75, 98):                                                    # 2 2
        n.line([(x, 34), (x, 31), (x + 3, 28), (x + 14, 28), (x + 17, 31), (x + 17, 43), (x, 60), (x, 67), (x + 17, 67)], fill=AMBER, width=4)
    num = glow(num, AMBER, 4, 110)
    n = ImageDraw.Draw(num)
    for x in (75, 98): n.line([(x + 4, 28), (x + 13, 28)], fill=AMBER_L); n.line([(x + 1, 67), (x + 16, 67)], fill=AMBER_L)
    im.alpha_composite(num)
    return im


def club_speaker():
    """Casse del New Club: due colonne con i coni e i bordi al neon."""
    im, d = canvas(2, 2)
    for x, c in ((7, PINK), (50, '#5ad2ff')):
        box(d, x, 3, x + 38, 92, '#2b2c42', STEEL_D, INK)
        d.rectangle((x + 3, 6, x + 35, 89), outline=c)
        for cy, r in ((21, 9), (45, 9), (72, 13)):
            d.ellipse((x + 19 - r, cy - r, x + 19 + r, cy + r), fill=INK, outline=STEEL)
            d.ellipse((x + 22 - r, cy + 3 - r, x + 16 + r, cy - 3 + r), fill=STEEL_D)
            d.ellipse((x + 16, cy - 3, x + 22, cy + 3), fill=STEEL_L, outline=INK)
    return im


def camp_computer():
    """Vecchio computer su una cassa, nell'accampamento di Malware Groove: sullo schermo il cubo di Terracubo. Qui parte mg_trojan."""
    im, d = canvas(2, 2)
    beige, beige_l, beige_d = '#c9bd9c', '#e6dcc0', '#8f8467'
    wood, wood_l, wood_d = '#8a5f3c', '#b07f52', '#5b3b27'
    box(d, 6, 60, 89, 92, wood, wood_l, wood_d)                                # cassa
    for y in (70, 81): d.line((7, y, 88, y), fill=wood_d); d.line((7, y + 1, 88, y + 1), fill=wood_l)
    for x in (12, 82): d.rectangle((x, 62, x + 3, 90), fill=wood_l, outline=wood_d)
    d.line([(20, 88), (30, 78), (28, 73)], fill='#4c7a3a', width=2); d.rectangle((28, 72, 32, 75), fill='#7fb04f')   # rampicante
    box(d, 14, 8, 62, 50, beige, beige_l, beige_d)                             # monitor
    box(d, 19, 13, 57, 42, '#122238', '#22405f')
    top = [(38, 16), (49, 21), (38, 26), (27, 21)]                            # il cubo
    d.polygon([(27, 21), (38, 26), (38, 39), (27, 34)], fill='#8a5a34'); d.polygon([(49, 21), (38, 26), (38, 39), (49, 34)], fill='#6a4226')
    d.polygon([(27, 21), (38, 26), (38, 30), (27, 25)], fill='#4f9d3c'); d.polygon([(49, 21), (38, 26), (38, 30), (49, 25)], fill='#3a7d2e')
    d.polygon(top, fill='#7fd35a')
    d.point([(31, 30), (35, 34), (42, 33), (46, 29), (33, 27), (44, 36)], fill='#c89058')
    d.rectangle((53, 45, 55, 47), fill=GREEN); d.line((20, 46, 34, 46), fill=beige_d)
    d.rectangle((28, 51, 48, 54), fill=beige_d, outline=INK); d.rectangle((23, 55, 53, 58), fill=beige, outline=INK)
    box(d, 65, 20, 84, 60, beige, beige_l, beige_d)                            # case
    d.rectangle((68, 25, 81, 29), fill=beige_d, outline=INK); d.rectangle((68, 32, 81, 34), fill=INK)
    d.rectangle((72, 40, 77, 45), fill=beige_l, outline=INK); d.point((80, 50), fill=RED); d.point((80, 53), fill=GREEN)
    for y in (50, 53, 56): d.line((68, y, 75, y), fill=beige_d)
    box(d, 20, 60, 56, 68, beige, beige_l, beige_d)                            # tastiera
    for y in (62, 64, 66): d.line((22, y, 54, y), fill=beige_d)
    for x in range(24, 54, 3): d.line((x, 62, x, 66), fill=beige)
    return im


# ---------------------------------------------------------------- Red Hat: grana 3 px, colori dei pack di LimeZu
L_INK, L_WHITE, L_PALE, L_GREY, L_MID, L_DARK = '#3a3a50', '#f4f2f8', '#d8cfe0', '#a9adc6', '#6c6e87', '#4a4b63'
L_BLUE, L_BLUE_L, L_TEAL, L_TEAL_L = '#4180dc', '#8fb8ee', '#5a9bb4', '#a6d6de'
L_RED, L_RED_L, L_GREEN, L_AMBER, L_NIGHT = '#d8433b', '#ff9a8a', '#58d68a', '#f4b42a', '#1d2740'
GLYPHS = {'A': ('111', '101', '111', '101', '101'), 'W': ('101', '101', '111', '111', '101'), 'E': ('111', '100', '110', '100', '111'), 'B': ('110', '101', '110', '101', '110'),
          '-': ('000', '000', '111', '000', '000'), '0': ('111', '101', '101', '101', '111'), '7': ('111', '001', '010', '010', '010')}


def lime(w, h):
    """Disegna su una griglia di 16 px per tile e ingrandisce x3: la grana dei pack di LimeZu."""
    def wrap(f):
        def run():
            im = Image.new('RGBA', (w * 16, h * 16)); f(ImageDraw.Draw(im))
            return im.resize((w * 48, h * 48), Image.NEAREST)
        run.__name__ = f.__name__; run.__doc__ = f.__doc__
        return run
    return wrap


def write3(d, x, y, text, fill):
    for ch in text:
        for j, row in enumerate(GLYPHS[ch]):
            for i, c in enumerate(row):
                if c == '1': d.point((x + i, y + j), fill=fill)
        x += 4


def cross(d, x, y, r, fill):
    d.rectangle((x - r, y - 3 * r, x + r - 1, y + 3 * r - 1), fill=fill); d.rectangle((x - 3 * r, y - r, x + 3 * r - 1, y + r - 1), fill=fill)


@lime(5, 2)
def hospital_desk(d):
    """Banco della reception con computer, campanello e croce blu."""
    box(d, 0, 14, 79, 30, L_PALE, None, L_GREY, L_INK); d.rectangle((1, 26, 78, 29), fill=L_BLUE)
    for x in (18, 60): d.line((x, 18, x, 25), fill=L_GREY)
    box(d, 0, 9, 79, 15, L_WHITE, '#ffffff', L_PALE, L_INK)
    cross(d, 40, 21, 1, L_BLUE)
    box(d, 54, 0, 69, 10, L_MID, L_GREY, None, L_INK); d.rectangle((60, 11, 63, 12), fill=L_DARK)      # monitor, visto da dietro
    d.rectangle((60, 4, 63, 5), fill=L_GREY)
    d.polygon([(10, 12), (17, 10), (19, 13), (12, 14)], fill='#ffffff', outline=L_GREY)                  # cartelle
    d.rectangle((24, 11, 28, 12), fill=L_AMBER); d.point((26, 10), fill=L_INK); d.line((24, 13, 28, 13), fill=L_INK)


@lime(1, 2)
def drip(d):
    """Flebo su asta."""
    d.line((8, 3, 8, 28), fill=L_GREY); d.line((9, 3, 9, 28), fill=L_INK); d.line((4, 3, 12, 3), fill=L_INK)
    box(d, 2, 4, 7, 13, L_TEAL_L, '#ffffff', L_TEAL, L_INK); d.line([(4, 14), (4, 19), (2, 21)], fill=L_TEAL)
    d.line((4, 28, 13, 28), fill=L_INK); d.point([(4, 29), (13, 29), (8, 29)], fill=L_INK)


@lime(1, 2)
def vitals(d):
    """Monitor dei parametri vitali su carrello."""
    box(d, 1, 3, 14, 14, L_PALE, '#ffffff', L_GREY, L_INK); d.rectangle((3, 5, 12, 11), fill=L_NIGHT)
    d.line([(3, 8), (5, 8), (6, 6), (7, 10), (8, 8), (12, 8)], fill=L_GREEN); d.point([(4, 13), (6, 13)], fill=L_BLUE); d.point((11, 13), fill=L_RED)
    d.rectangle((7, 15, 8, 25), fill=L_GREY); d.line((9, 15, 9, 25), fill=L_INK)
    box(d, 3, 24, 13, 27, L_GREY, L_PALE, None, L_INK); d.point([(4, 28), (12, 28)], fill=L_INK)


@lime(1, 3)
def curtain(d):
    """Tenda che separa due letti, vista di taglio, con il binario in alto."""
    d.rectangle((5, 0, 10, 1), fill=L_INK)
    for y in range(2, 43):
        w = (0, 0, 1, 1, 1, 0)[y // 2 % 6]
        d.line((5 - w, y, 10 + w, y), fill=L_TEAL_L); d.point((4 - w, y), fill=L_INK); d.point((11 + w, y), fill=L_INK)
        d.point([(9 + w, y), (10 + w, y)], fill=L_TEAL)
    d.line((4, 43, 11, 43), fill=L_INK)


@lime(2, 2)
def medicine(d):
    """Armadietto dei farmaci con le ante di vetro."""
    box(d, 1, 0, 30, 30, L_WHITE, '#ffffff', L_GREY, L_INK); d.rectangle((2, 1, 29, 5), fill=L_PALE); cross(d, 16, 3, 1, L_RED)
    for x in (3, 17):
        d.rectangle((x, 7, x + 11, 21), fill=L_TEAL_L, outline=L_INK)
        for j, y in enumerate((9, 14)):
            for i in range(3):
                c = (L_RED, L_AMBER, L_BLUE, L_GREEN, L_WHITE, '#8a6cc0')[(i + j * 2 + x) % 6]
                d.rectangle((x + 2 + i * 3, y + (i + j) % 2, x + 3 + i * 3, y + 3), fill=c)
            d.line((x + 1, y + 4, x + 10, y + 4), fill=L_MID)
        d.rectangle((x, 23, x + 11, 28), fill=L_PALE, outline=L_INK); d.line((x + 4, 25, x + 7, 25), fill=L_INK)


@lime(3, 2)
def waiting_seats(d):
    """Tre sedie della sala d'attesa su una trave."""
    d.rectangle((2, 24, 45, 25), fill=L_INK)
    for x in (6, 40): d.rectangle((x, 26, x + 1, 30), fill=L_INK)
    for x in (1, 17, 33):
        box(d, x, 6, x + 13, 17, L_BLUE, L_BLUE_L, None, L_INK); d.rectangle((x + 3, 9, x + 10, 10), fill=L_BLUE_L)
        box(d, x, 17, x + 13, 23, '#5f9ae8', L_BLUE_L, '#3465b4', L_INK)


@lime(2, 1)
def hospital_cross(d):
    """Insegna con la croce, da parete."""
    box(d, 2, 1, 29, 14, L_BLUE, L_BLUE_L, '#3465b4', L_INK); cross(d, 16, 8, 1, '#ffffff')
    for x in (6, 23): d.line((x, 8, x + 3, 8), fill=L_BLUE_L)


@lime(2, 1)
def xray(d):
    """Radiografie sul pannello luminoso."""
    box(d, 0, 0, 31, 14, L_GREY, L_PALE, L_MID, L_INK)
    for x in (2, 17):
        d.rectangle((x, 2, x + 12, 12), fill=L_NIGHT); d.line((x + 6, 3, x + 6, 11), fill=L_TEAL_L)
        for y in (4, 6, 8): d.line((x + 3, y, x + 9, y), fill=L_TEAL)
    d.rectangle((17, 2, 29, 12), fill=L_NIGHT); d.line((20, 11, 26, 4), fill=L_TEAL_L, width=2); d.point([(26, 3), (28, 5), (19, 10), (21, 12)], fill=L_TEAL_L)


@lime(1, 1)
def wall_clock(d):
    d.ellipse((2, 1, 13, 12), fill='#ffffff', outline=L_INK); d.line((8, 7, 8, 4), fill=L_INK); d.line((8, 7, 10, 7), fill=L_RED)


@lime(2, 3)
def surgery_lamp(d):
    """Lampada scialitica su piantana."""
    d.line((25, 6, 25, 44), fill=L_GREY); d.line((26, 6, 26, 44), fill=L_INK); d.line((12, 5, 26, 5), fill=L_INK); d.line((12, 4, 26, 4), fill=L_GREY)
    d.ellipse((2, 4, 19, 14), fill=L_PALE, outline=L_INK); d.ellipse((5, 8, 16, 14), fill='#fff3b8', outline=L_GREY)
    box(d, 20, 43, 31, 46, L_MID, L_GREY, None, L_INK)


@lime(6, 2)
def soc_screen(d):
    """Schermo della sala: la rete del deposito, con web-07 (il server di rh_incident) in evidenza."""
    box(d, 0, 1, 95, 29, L_DARK, L_MID, None, L_INK); d.rectangle((2, 3, 93, 27), fill=L_NIGHT)
    for x in range(8, 93, 6): d.line((x, 3, x, 27), fill='#222e4a')
    for y in range(8, 27, 6): d.line((3, y, 92, y), fill='#222e4a')
    hub, nodes = (34, 15), [(14, 7), (12, 21), (24, 24), (48, 6), (50, 23), (58, 15)]
    for x, y in nodes: d.line((*hub, x, y), fill=L_BLUE_L if (x, y) == nodes[-1] else L_TEAL)
    for x, y in nodes[:-1]: d.rectangle((x - 2, y - 2, x + 2, y + 1), fill=L_GREEN, outline='#2b7a55')
    d.rectangle((31, 12, 37, 17), fill=L_BLUE, outline=L_BLUE_L)
    d.rectangle((55, 12, 61, 18), fill=L_GREEN, outline='#ffffff')
    write3(d, 66, 5, 'WEB-07', '#ffffff')
    for i, w in enumerate((22, 14, 19, 9)): d.line((66, 13 + i * 3, 66 + w, 13 + i * 3), fill=L_GREEN if i == 1 else L_TEAL)


@lime(4, 2)
def soc_console(d):
    """Banco di controllo del deposito: da qui parte rh_incident."""
    box(d, 1, 15, 62, 30, L_DARK, None, L_INK, L_INK)
    for x in (4, 44): box(d, x, 20, x + 15, 28, L_MID, L_GREY, None, L_INK); d.line((x + 6, 24, x + 9, 24), fill=L_INK)
    d.line((23, 22, 40, 22), fill=L_BLUE); d.line((23, 26, 40, 26), fill=L_BLUE)
    box(d, 0, 11, 63, 17, L_GREY, L_PALE, L_MID, L_INK)
    for x, w in ((3, 15), (21, 21), (45, 15)):
        box(d, x, 0, x + w, 11, L_MID, L_GREY, None, L_INK); d.rectangle((x + 2, 2, x + w - 2, 9), fill=L_NIGHT)
    for y, w in ((3, 8), (5, 5), (7, 9)): d.line((6, y, 6 + w, y), fill=L_GREEN)
    d.rectangle((24, 3, 39, 4), fill=L_BLUE); d.line((24, 6, 34, 6), fill=L_TEAL_L); d.line((24, 8, 37, 8), fill=L_TEAL_L)
    d.line([(48, 8), (50, 5), (52, 7), (54, 3), (57, 6)], fill=L_AMBER)
    d.rectangle((25, 13, 38, 15), fill=L_DARK, outline=L_INK); d.rectangle((41, 13, 42, 15), fill=L_WHITE)
    d.rectangle((55, 13, 57, 15), fill=L_RED); d.point((56, 12), fill=L_RED_L)


@lime(2, 3)
def cooler(d):
    """Condizionatore della sala server."""
    box(d, 1, 2, 30, 46, L_PALE, L_WHITE, L_GREY, L_INK); d.rectangle((4, 5, 27, 9), fill=L_NIGHT, outline=L_INK)
    d.line((6, 7, 13, 7), fill=L_TEAL_L); d.point((22, 7), fill=L_GREEN); d.point((25, 7), fill=L_AMBER)
    for y in range(13, 28, 2): d.line((4, y, 27, y), fill=L_MID)
    d.line((15, 30, 15, 45), fill=L_GREY); d.line((16, 30, 16, 45), fill=L_INK)
    for y in range(34, 44, 3): d.line((5, y, 11, y), fill=L_GREY); d.line((20, y, 26, y), fill=L_GREY)


@lime(1, 1)
def extinguisher(d):
    box(d, 5, 5, 10, 15, L_RED, L_RED_L, '#9c2b2b', L_INK); d.rectangle((6, 9, 9, 11), fill='#ffffff')
    d.rectangle((6, 2, 9, 4), fill=L_INK); d.line([(10, 3), (12, 4), (12, 9)], fill=L_INK)


@lime(1, 2)
def wheelchair(d):
    """Sedia a rotelle, di fronte."""
    for x in (1, 13): d.rectangle((x, 14, x + 1, 28), fill=L_MID, outline=L_INK)          # ruote grandi, di taglio
    box(d, 3, 5, 12, 17, L_BLUE, L_BLUE_L, '#3465b4', L_INK); d.point([(3, 3), (3, 4), (12, 3), (12, 4)], fill=L_INK)
    d.rectangle((1, 12, 3, 13), fill=L_INK); d.rectangle((12, 12, 14, 13), fill=L_INK)     # braccioli
    box(d, 3, 17, 12, 21, '#5f9ae8', L_BLUE_L, None, L_INK)
    for x in (5, 10): d.line((x, 22, x, 26), fill=L_GREY)
    d.rectangle((4, 27, 6, 28), fill=L_DARK); d.rectangle((9, 27, 11, 28), fill=L_DARK)


@lime(1, 2)
def water_cooler(d):
    """Distributore dell'acqua."""
    box(d, 4, 1, 11, 12, '#8fd0ee', '#d6f1fb', L_TEAL, L_INK); d.line((6, 4, 6, 10), fill='#d6f1fb')
    box(d, 2, 12, 13, 30, L_WHITE, '#ffffff', L_GREY, L_INK); d.rectangle((4, 15, 11, 20), fill=L_MID)
    d.point((6, 16), fill=L_BLUE); d.point((9, 16), fill=L_RED); d.line((4, 24, 11, 24), fill=L_GREY)


@lime(2, 2)
def snack_machine(d):
    """Distributore di merende."""
    box(d, 2, 0, 29, 30, L_TEAL, L_TEAL_L, '#3f7488', L_INK); d.rectangle((4, 3, 20, 22), fill=L_NIGHT, outline=L_INK)
    for j, y in enumerate((5, 10, 15)):
        for i in range(4):
            c = (L_AMBER, L_RED, L_GREEN, '#f07aa8', '#ffffff')[(i * 2 + j) % 5]
            d.rectangle((6 + i * 4, y, 7 + i * 4, y + 2), fill=c)
        d.line((5, y + 3, 19, y + 3), fill=L_MID)
    d.rectangle((23, 5, 27, 8), fill=L_GREEN, outline=L_INK)
    for y in (11, 13, 15): d.point([(24, y), (26, y)], fill=L_WHITE)
    d.rectangle((6, 25, 19, 28), fill=L_DARK, outline=L_INK)


@lime(3, 1)
def queue_display(d):
    """Tabellone con il numero servito e la linea dei battiti."""
    box(d, 0, 0, 47, 13, L_DARK, L_MID, None, L_INK); d.rectangle((2, 2, 45, 11), fill=L_NIGHT)
    write3(d, 5, 4, 'A07', L_AMBER); d.line((19, 3, 19, 10), fill=L_DARK)
    d.line([(21, 7), (27, 7), (29, 4), (31, 10), (33, 5), (35, 7), (43, 7)], fill=L_GREEN)


@lime(2, 1)
def magazines(d):
    """Tavolino con le riviste."""
    d.rectangle((4, 10, 5, 15), fill=L_INK); d.rectangle((26, 10, 27, 15), fill=L_INK)
    box(d, 1, 3, 30, 11, '#d9a066', '#f0c48a', '#a87444', L_INK)
    d.rectangle((5, 4, 11, 8), fill=L_BLUE, outline=L_INK); d.line((7, 6, 9, 6), fill='#ffffff')
    d.polygon([(15, 5), (21, 4), (22, 8), (16, 9)], fill=L_RED, outline=L_INK); d.point((26, 7), fill=L_GREEN)


@lime(4, 3)
def play_mat(d):
    """Tappeto dell'angolo dei bambini, con la strada disegnata: si calpesta."""
    box(d, 0, 0, 63, 47, '#8fd08a', '#b4e4ac', '#6cb06c', L_INK)
    d.rounded_rectangle((7, 7, 56, 40), 9, outline=L_MID, width=6); d.rounded_rectangle((10, 10, 53, 37), 7, outline=L_WHITE, width=1)
    d.rectangle((23, 18, 33, 29), fill='#f4d27a', outline=L_INK); d.polygon([(21, 18), (28, 12), (35, 18)], fill=L_RED, outline=L_INK)
    d.rectangle((26, 23, 29, 28), fill='#a87444'); d.ellipse((38, 18, 46, 26), fill='#5aa85a', outline='#3f7f45')


@lime(2, 1)
def toys(d):
    """Cubi, palla e macchinina."""
    for x, y, c in ((1, 8, L_RED), (9, 8, L_AMBER), (5, 1, L_BLUE)): box(d, x, y, x + 7, y + 7, c, '#ffffff', None, L_INK)
    d.ellipse((20, 6, 29, 15), fill='#f07aa8', outline=L_INK); d.arc((20, 3, 29, 12), 20, 160, fill='#ffffff')


@lime(4, 2)
def nurse_station(d):
    """Postazione delle infermiere: due computer, cartelle e pianta."""
    box(d, 0, 15, 63, 30, L_TEAL, L_TEAL_L, '#3f7488', L_INK)
    for x in (14, 31, 48): d.line((x, 17, x, 28), fill='#3f7488')
    cross(d, 23, 22, 1, '#ffffff'); d.rectangle((36, 20, 43, 21), fill=L_TEAL_L)
    box(d, 0, 10, 63, 16, L_WHITE, '#ffffff', L_PALE, L_INK)
    for x in (4, 42): box(d, x, 0, x + 15, 11, L_MID, L_GREY, None, L_INK); d.rectangle((x + 2, 2, x + 13, 9), fill=L_NIGHT); d.line((x + 4, 4, x + 10, 4), fill=L_GREEN); d.line((x + 4, 7, x + 8, 7), fill=L_TEAL_L)
    for i, c in enumerate((L_RED, L_AMBER, L_BLUE)): d.rectangle((24 + i * 4, 5, 27 + i * 4, 12), fill=c, outline=L_INK)


@lime(2, 2)
def med_cart(d):
    """Carrello delle medicazioni."""
    box(d, 3, 9, 28, 26, L_WHITE, '#ffffff', L_GREY, L_INK)
    for y in (13, 18, 23): d.line((5, y, 26, y), fill=L_GREY); d.line((13, y - 2, 18, y - 2), fill=L_INK)
    d.rectangle((3, 9, 28, 11), fill=L_BLUE); d.rectangle((6, 3, 9, 8), fill=L_AMBER, outline=L_INK); d.rectangle((11, 4, 14, 8), fill=L_GREEN, outline=L_INK)
    box(d, 17, 3, 26, 8, '#ffffff', None, L_PALE, L_INK); d.rectangle((21, 4, 22, 7), fill=L_RED); d.rectangle((20, 5, 23, 6), fill=L_RED)
    for x in (6, 24): d.rectangle((x, 27, x + 1, 28), fill=L_INK)


RED_HAT = (water_cooler, snack_machine, queue_display, magazines, play_mat, toys, nurse_station, med_cart, wheelchair, hospital_desk, drip, vitals, curtain, medicine, waiting_seats, hospital_cross, xray, wall_clock, surgery_lamp,
           soc_screen, soc_console, cooler, extinguisher)
DRAW = {f.__name__: f for f in (target_board, mail_desk, hook_sign, cross_sign, flat_line, gate22, club_speaker, camp_computer, *RED_HAT)}

if __name__ == '__main__':
    out, x = Image.new('RGB', (1500, 420), (52, 56, 74)), 8
    y = 8
    for f in DRAW.values():
        im = f(); im = im.resize((im.width * 2, im.height * 2), Image.NEAREST)
        if x + im.width > 1490: x, y = 8, y + 204
        out.paste(im, (x, y), im); x += im.width + 12
    out.save(sys.argv[1])
