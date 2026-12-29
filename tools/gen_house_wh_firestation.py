#!/usr/bin/env python3
"""Genera l'interno della Caserma dei Pompieri di White Hat (house_wh_firestation): una visita facoltativa, senza attivita'.

Come fuori: ingresso a sinistra e garage a destra, con il camion che parte solo con la chiave e il codice (la verifica in due
passaggi); a sinistra anche spogliatoio, centralino e riposo. Camion: Modern Exteriors; il resto e' disegnato qui (grana 3 px, own_art.lime). Bordo della stanza e
zerbino si prendono dalla casa del giocatore, gia' in Git: Modern Interiors free non serve.
Dopo la prima generazione la fonte e' il .tmx: senza --force non lo sovrascrive (con --force ne salva una copia .bak).
Uso: python3 tools/gen_house_wh_firestation.py [--force]
"""
import sys
from PIL import Image, ImageDraw
from gen_redhat_interiors import ROOT, Room, T, art, low_tile
from gen_story_interiors import opened
from own_art import lime, box, L_INK as INK, L_WHITE as WHITE, L_GREY as GREY, L_MID as MID, L_BLUE as BLUE, L_BLUE_L as BLUE_L, L_GREEN as GREEN, L_AMBER as AMBER, L_NIGHT as NIGHT

TRUCK = 'modernexteriors-win/Modern_Exteriors_48x48/ME_Theme_Sorter_48x48/18_Fire_Station_Singles_48x48/ME_Singles_Fire_Station_48x48_Fire_Truck_Ladder_1_Down.png'
RED, RED_L, RED_D = '#d8433b', '#ff7a66', '#8a2430'
WOOD, WOOD_L, WOOD_D = '#c08850', '#e2b078', '#94623c'
STEEL, STEEL_L, STEEL_D = '#aab6c8', '#dfe7f0', '#7a879e'


def helmet(d, x, y, c=RED, light=RED_L):
    d.pieslice((x, y, x + 11, y + 12), 180, 360, fill=c, outline=INK); d.rectangle((x - 1, y + 6, x + 12, y + 7), fill=c, outline=INK)
    d.line((x + 3, y + 2, x + 5, y + 1), fill=light); d.rectangle((x + 5, y + 3, x + 6, y + 5), fill=AMBER)


@lime(7, 3)
def lockers(d):
    """Spogliatoio: cinque armadietti aperti con casco, giacca e stivali; uno e' vuoto, di chi e' in servizio."""
    box(d, 0, 0, 111, 47, RED_D, RED, None, INK)
    for i in range(5):
        x = 3 + i * 21; d.rectangle((x, 3, x + 20, 44), fill='#4a3038', outline=INK); d.line((x + 1, 16, x + 19, 16), fill=RED); d.rectangle((x + 6, 1, x + 14, 3), fill=WHITE)
        if i == 3: d.line((x + 10, 18, x + 10, 21), fill=GREY); d.line((x + 7, 22, x + 13, 22), fill=GREY); continue
        helmet(d, x + 5, 7)
        d.polygon([(x + 5, 20), (x + 15, 20), (x + 17, 36), (x + 3, 36)], fill='#3c4260' if i % 2 else '#b8863c', outline=INK)
        d.line((x + 10, 20, x + 10, 35), fill=INK); d.line((x + 4, 29, x + 16, 29), fill='#ffe14a'); d.line((x + 4, 31, x + 16, 31), fill='#e8ecf4')
        for bx in (x + 4, x + 11): d.rectangle((bx, 38, bx + 5, 43), fill=INK); d.line((bx + 1, 39, bx + 4, 39), fill=AMBER)


@lime(2, 6)
def pole(d):
    """Palo per scendere dal piano di sopra: botola nel soffitto e tappeto morbido."""
    d.ellipse((4, 1, 27, 14), fill=NIGHT, outline=INK); d.arc((4, 1, 27, 14), 0, 360, fill=AMBER)
    d.ellipse((3, 80, 28, 94), fill=RED, outline=INK); d.ellipse((7, 82, 24, 91), outline=RED_L)
    d.rectangle((13, 6, 18, 87), fill=INK); d.rectangle((14, 6, 17, 87), fill='#e8c878'); d.line((15, 6, 15, 87), fill='#fff6d8'); d.line((17, 6, 17, 87), fill='#b07c2c')


@lime(4, 3)
def console(d):
    """Consolle del camion: 1 la chiave, 2 il codice sul telefono; un solo via libera non basta."""
    d.rectangle((10, 34, 53, 47), fill=STEEL_D, outline=INK); d.rectangle((20, 38, 43, 47), fill=INK); d.line((11, 35, 52, 35), fill=STEEL)
    box(d, 2, 6, 61, 35, '#4a5878', '#7f92bc', '#303c58', INK)
    d.polygon([(2, 6), (8, 1), (55, 1), (61, 6)], fill=RED, outline=INK)
    for x in range(12, 54, 8): d.line((x, 5, x + 3, 2), fill='#ffe14a', width=2)
    d.rectangle((5, 10, 29, 32), fill=NIGHT, outline=INK); d.rectangle((34, 10, 58, 32), fill=NIGHT, outline=INK)
    d.ellipse((9, 15, 21, 27), fill=STEEL, outline=STEEL_L); d.rectangle((14, 18, 16, 24), fill=INK); d.ellipse((12, 11, 18, 17), fill=AMBER, outline=INK); d.point((15, 14), fill=INK)
    d.rectangle((38, 12, 48, 30), fill='#e8ecf4', outline=INK); d.rectangle((40, 15, 46, 27), fill=BLUE)
    for y in (18, 22): d.point([(41, y), (43, y), (45, y)], fill=WHITE)
    d.rectangle((24, 13, 26, 15), fill=GREEN); d.rectangle((52, 13, 54, 15), fill=RED)
    for x, one in ((24, True), (51, False)):
        if one: d.line((x + 1, 24, x + 1, 29), fill=WHITE); d.point((x, 25), fill=WHITE)
        else: d.line((x, 24, x + 3, 24), fill=WHITE); d.line((x + 3, 25, x + 3, 26), fill=WHITE); d.line((x, 27, x + 3, 27), fill=WHITE); d.line((x, 28, x, 29), fill=WHITE); d.line((x, 29, x + 3, 29), fill=WHITE)


@lime(6, 3)
def dispatch(d):
    """Centralino: due schermi, radio e telefono rosso."""
    for x in (4, 86): d.rectangle((x, 34, x + 5, 47), fill=WOOD_D, outline=INK)
    box(d, 0, 24, 95, 37, WOOD_L, '#f4cf9c', WOOD, INK); d.line((1, 33, 94, 33), fill=INK); d.line((1, 34, 94, 34), fill=WOOD)
    for x in (14, 42):
        box(d, x, 3, x + 25, 21, '#3c4260', '#6a7296', None, INK); d.rectangle((x + 2, 5, x + 23, 18), fill=NIGHT); d.rectangle((x + 10, 22, x + 15, 24), fill=INK)
    d.line([(17, 14), (21, 14), (23, 8), (26, 16), (28, 11), (30, 14), (36, 14)], fill=GREEN)
    d.rectangle((46, 8, 51, 11), fill='#4f9a58'); d.rectangle((54, 7, 62, 10), fill=BLUE); d.line((45, 14, 64, 14), fill=GREY); d.rectangle((57, 12, 59, 16), fill=RED)
    box(d, 73, 14, 91, 27, '#4a4b63', MID, None, INK); d.line((76, 13, 76, 4), fill=INK); d.ellipse((76, 17, 83, 24), fill=GREY, outline=INK); d.point([(86, 18), (88, 18)], fill=RED); d.point([(86, 21), (88, 21)], fill=GREEN)
    box(d, 3, 21, 11, 28, RED, RED_L, RED_D, INK); d.rectangle((2, 19, 12, 21), fill=RED, outline=INK); d.rectangle((6, 24, 8, 26), fill=WHITE)
    d.rectangle((28, 27, 52, 31), fill='#e8ecf4', outline=INK); d.line((30, 29, 50, 29), fill=GREY)


@lime(4, 2)
def town(d):
    """Mappa del villaggio, con le uscite segnate."""
    box(d, 0, 0, 63, 31, WOOD_L, '#f4cf9c', WOOD, INK); d.rectangle((3, 3, 60, 28), fill='#7fbf78', outline=WOOD_D)
    d.rectangle((24, 11, 39, 20), outline='#5a5a6a', width=2); d.line((4, 8, 59, 8), fill='#5a5a6a'); d.line((31, 8, 31, 27), fill='#5a5a6a'); d.line((4, 24, 59, 24), fill='#5a5a6a'); d.rectangle((26, 4, 36, 6), fill=BLUE_L)
    for x, y, c in ((7, 11, GREY), (13, 16, WOOD), (45, 12, '#c86a8a'), (52, 17, '#c86a8a'), (9, 26, MID)): d.rectangle((x, y, x + 5, y + 3), fill=c, outline=INK)
    for x, y in ((50, 5), (17, 20), (48, 26)): d.rectangle((x, y - 2, x + 2, y), fill=RED); d.point((x + 1, y + 1), fill=INK)


@lime(1, 2)
def bell(d):
    """Campana d'ottone con la corda."""
    d.rectangle((3, 1, 12, 3), fill=WOOD, outline=INK); d.polygon([(5, 5), (10, 5), (12, 13), (14, 15), (1, 15), (3, 13)], fill=AMBER, outline=INK); d.line((6, 7, 5, 12), fill='#ffe49a')
    d.ellipse((6, 15, 9, 18), fill='#b07c2c', outline=INK); d.line((8, 19, 8, 27), fill=RED); d.rectangle((7, 27, 9, 29), fill=RED, outline=INK)


@lime(3, 2)
def axes(d):
    """Stemma: asce incrociate su uno scudo."""
    d.polygon([(8, 1), (39, 1), (39, 17), (24, 30), (23, 30), (8, 17)], fill=RED, outline=INK); d.polygon([(11, 4), (36, 4), (36, 16), (24, 26), (23, 26), (11, 16)], outline='#ffe49a')
    for s in (1, -1):
        p = lambda x, y: (24 + s * x, y)
        d.line([p(-9, 21), p(8, 7)], fill=INK, width=3); d.line([p(-9, 21), p(8, 7)], fill=WOOD_L)
        d.polygon([p(5, 5), p(9, 3), p(13, 8), p(9, 11)], fill=STEEL_L, outline=INK)


@lime(4, 3)
def hoses(d):
    """Scaffale con le manichette arrotolate, l'estintore e i coni."""
    box(d, 0, 2, 63, 46, STEEL, STEEL_L, STEEL_D, INK)
    for y in (5, 25): d.rectangle((3, y, 60, y + 17), fill='#3a4058', outline=INK)
    for i, c in enumerate(('#e8d8a0', RED, '#e8d8a0')):
        x = 5 + i * 18; d.ellipse((x, 6, x + 15, 21), fill=c, outline=INK); d.ellipse((x + 3, 9, x + 12, 18), outline=INK); d.ellipse((x + 6, 12, x + 9, 15), fill=INK); d.rectangle((x + 13, 17, x + 17, 20), fill=AMBER, outline=INK)
    for x in (6, 18): d.polygon([(x + 4, 27), (x + 5, 27), (x + 9, 40), (x, 40)], fill='#f08a34', outline=INK); d.line((x + 3, 33, x + 6, 33), fill=WHITE); d.line((x + 2, 36, x + 7, 36), fill=WHITE)
    helmet(d, 32, 32, '#ffe14a', WHITE); box(d, 48, 30, 57, 41, RED, RED_L, RED_D, INK); d.rectangle((51, 34, 54, 38), fill=WHITE); d.rectangle((52, 35, 53, 37), fill=RED)


@lime(4, 2)
def sofa(d):
    """Divano di pelle marrone."""
    box(d, 3, 1, 60, 19, '#9a5a3c', '#c07a54', '#74402c', INK); d.line((31, 3, 31, 16), fill='#74402c')
    box(d, 5, 15, 58, 26, '#b06a46', '#d08c62', '#74402c', INK); d.line((31, 16, 31, 25), fill='#74402c')
    for x in (0, 54): box(d, x, 9, x + 9, 28, '#9a5a3c', '#c07a54', '#74402c', INK)
    for x in (3, 57): d.rectangle((x, 28, x + 3, 30), fill=INK)
    d.rectangle((41, 10, 50, 18), fill='#ffe14a', outline=INK); d.line((43, 14, 48, 14), fill=RED)


@lime(3, 2)
def low_table(d):
    """Tavolino: carte da gioco, tazza e telefono con il codice."""
    for x in (3, 41): d.rectangle((x, 20, x + 3, 30), fill=WOOD_D, outline=INK)
    box(d, 0, 9, 47, 22, WOOD_L, '#f4cf9c', WOOD, INK); d.line((1, 19, 46, 19), fill=INK)
    for x, c in ((6, RED), (11, INK), (16, RED)): d.rectangle((x, 11, x + 5, 17), fill=WHITE, outline=MID); d.point((x + 3, 14), fill=c)
    box(d, 27, 8, 32, 14, WHITE, None, GREY, INK); d.point((33, 11), fill=INK); d.rectangle((38, 10, 43, 17), fill=NIGHT, outline=INK); d.rectangle((39, 12, 42, 15), fill=BLUE_L)


@lime(2, 1)
def dog(d):
    """Dalmata seduto, la mascotte: alto un terzo di una persona."""
    d.line([(17, 13), (20, 11), (20, 8)], fill=INK); d.polygon([(8, 7), (13, 7), (17, 12), (17, 15), (7, 15)], fill=WHITE, outline=INK); d.line((10, 13, 10, 15), fill=INK)
    d.rounded_rectangle((4, 0, 13, 8), 2, fill=WHITE, outline=INK); d.rectangle((3, 1, 5, 5), fill=INK); d.rectangle((12, 1, 14, 5), fill=INK)
    d.point([(7, 3), (10, 3), (8, 5), (9, 5), (10, 1), (13, 11), (14, 13), (9, 11), (12, 13)], fill=INK); d.line((7, 8, 12, 8), fill=RED)


def bricks(w):
    """Parete di mattoni gialli come la facciata, con lo zoccolo rosso."""
    im = Image.new('RGBA', (w, 42), '#dca05a'); d = ImageDraw.Draw(im)
    for j, y in enumerate(range(0, 34, 6)):
        d.line((0, y, w, y), fill='#c4854a')
        for i, x in enumerate(range(-6 * (j % 2), w, 12)):
            d.line((x, y, x, y + 5), fill='#c4854a')
            if (i * 7 + j * 5) % 11 == 0: d.rectangle((x + 1, y + 1, x + 11, y + 5), fill='#cf924f')
            elif (i * 3 + j * 7) % 13 == 0: d.line((x + 2, y + 2, x + 6, y + 2), fill='#efc080')
    d.rectangle((0, 34, w, 41), fill=RED_D); d.rectangle((0, 35, w, 38), fill='#b0403c'); d.line((0, 35, w, 35), fill='#d8655a'); d.line((0, 41, w, 41), fill=INK)
    return im.resize((w * 3, 126), Image.NEAREST)


def shell(name, w, h, title):
    """Stanza vuota con il bordo bianco e lo zerbino della casa del giocatore."""
    home = opened('house_wh_home'); src, W0, H0 = home.img['walls'], home.W, home.H
    r = Room.__new__(Room); r.name, r.W, r.H, r.title, r.VILLAGE = name, w, h, title, 'whitehat'
    r.img = {n: Image.new('RGBA', (w * T, h * T)) for n in r.LAYERS}; r.solid = [[False] * w for _ in range(h)]
    r.spawns, r.npcs, r.activities, r.terminals, r.exits, r.extras = [], [], [], [], [], []
    tile = lambda x, y: src.crop((x * T, y * T, x * T + T, y * T + T))
    for x in range(1, w - 1): r.paint('walls', x * T, 0, tile(1 if x == 1 else W0 - 2 if x == w - 2 else 5, 0)); r.paint('walls', x * T, (h - 1) * T, tile(5, H0 - 1))
    for y in range(h):
        for x, x0 in ((0, 0), (w - 1, W0 - 1)): r.paint('walls', x * T, y * T, tile(x0, 0 if y == 0 else H0 - 1 if y == h - 1 else 5))
    r.block(0, 0, w, 3); r.block(0, 0, 1, h); r.block(w - 1, 0, 1, h); r.block(0, h - 1, w, 1)
    r.mat = home.img['rugs'].crop((6 * T, (H0 - 2) * T, 8 * T, (H0 - 1) * T))
    return r


def station():
    r = shell('house_wh_firestation', 26, 16, 'Caserma dei Pompieri')
    r.paint('walls', T + 3, 18, bricks((24 * T - 6) // 3))
    GARAGE = 15                                                     # colonne del garage: da 15 a 24
    def concrete(k):
        def draw(d):
            d.rectangle((0, 0, 15, 15), fill=('#b4bac6', '#aeb4c1')[k]); d.point([(3, 4), (11, 9)], fill='#a2a8b6'); d.point([(7, 12)], fill='#c4cad4')
        return low_tile(draw)
    def tile(k):
        def draw(d):
            d.rectangle((0, 0, 15, 15), fill=('#ecd9b8', '#e2c9a2')[k]); d.line((0, 15, 15, 15), fill='#cdb18a'); d.line((15, 0, 15, 15), fill='#cdb18a')
        return low_tile(draw)
    con, til = (concrete(0), concrete(1)), (tile(0), tile(1))
    r.floor(lambda x, y: con[(x * 3 + y) % 2] if x >= GARAGE else til[(x + y) % 2]); r.shade(3)
    flat = lambda x0, y0, x1, y1, c: r.paint('floor', x0, y0, Image.new('RGBA', (x1 - x0, y1 - y0), c))
    flat(GARAGE * T - 6, 3 * T, GARAGE * T + 6, 15 * T, RED_D); flat(GARAGE * T - 3, 3 * T, GARAGE * T + 3, 15 * T, '#d8655a')
    for x in (18.5, 23.3): flat(round(x * T) // 3 * 3, 4 * T, round(x * T) // 3 * 3 + 9, 14 * T, '#f4c83a')          # posto del camion
    stripe = Image.new('RGBA', (77, 10), '#f4c83a'); d = ImageDraw.Draw(stripe)
    for x in range(-10, 80, 10): d.polygon([(x, 9), (x + 5, 9), (x + 14, 0), (x + 9, 0)], fill=INK)
    r.paint('floor', round(18.5 * T) // 3 * 3, 14 * T, stripe.resize((231, 30), Image.NEAREST))
    # garage
    truck = Image.open(ROOT / TRUCK).convert('RGBA'); truck = truck.crop(truck.getbbox())
    r.put(truck, 21, 13.6, low=8, hit=(141, 420))
    r.hang(axes(), 19.5, .75)
    r.put(pole(), 16.7, 6.4, hit=(24, 51), cut=51)
    r.put(console(), 16.8, 10.2, hit=105, cut=51)
    # spogliatoio, manichette, centralino
    r.put(lockers(), 11.4, 3.9, low=1, hit=36); r.hang(bell(), 6.8, .9)
    r.hang(town(), 2, .75); r.put(dispatch(), 4.1, 6, low=3, hit=144)                         # contro la parete: dietro non si passa
    r.put(hoses(), 3, 11, hit=102, cut=51)
    # riposo
    rug = Image.new('RGBA', (96, 56)); d = ImageDraw.Draw(rug); d.rectangle((0, 0, 95, 55), fill='#7a3038'); d.rectangle((2, 2, 93, 53), fill='#a8484a'); d.rectangle((5, 5, 90, 50), outline='#f0c878')
    r.paint('rugs', round(5.5 * T), 11 * T, rug.resize((288, 168), Image.NEAREST))
    r.put(sofa(), 8.5, 12.2, hit=51, cut=51); r.put(low_table(), 8.5, 14, hit=51, cut=51)
    r.put(dog(), 12.8, 11.4, hit=(36, 39), cut=99); r.put(art('extinguisher'), 14.4, 9, hit=(24, 33), cut=99)
    # uscita
    r.paint('rugs', 2 * T, 14 * T, r.mat); r.spawns.append(('default', 3 * T, 14 * T + 20))
    r.exits.append(('exit', 2, 14 + 28 / T, 2, 20 / T, 'whitehat', 'from_house_wh_firestation'))
    def sign(id, x, y, text): r.extras.append(('interactive', dict(name=id, type='sign', x=round(x * T), y=round(y * T), point=True), dict(id=id, text=text)))
    sign('fire_console', 16.8, 10.5, 'Consolle del camion. 1: gira la chiave. 2: scrivi il codice arrivato sul telefono. Con una cosa sola il motore non parte.')
    sign('fire_lockers', 11.4, 4.2, 'Armadietti della squadra. Ognuno usa solo il suo: così si sa sempre chi ha preso cosa.')
    sign('fire_map', 6, 6.3, 'Mappa del villaggio. Le bandierine rosse sono le ultime uscite: due falsi allarmi e un gatto sull’albero.')
    r.npc('Ivo', 16.6, 12.4, sprite='npc_pompiere', gender='m', dir='right', story=True, lines='Il camion lo guido io, ma da solo non lo accendo.|La chiave ce l’ha Vittoria. E ogni volta sul suo telefono arriva un codice nuovo.|Chi ruba la chiave resta qui a guardare il camion spento.')
    r.npc('Nina', 4.1, 7.4, sprite='npc_centralinista', gender='f', dir='down', story=True, lines='Centralino dei pompieri, dimmi pure!|Ieri uno al telefono mi ha chiesto il codice del camion. Diceva di essere un tecnico.|Ho riattaccato: un codice non si dice a nessuno, nemmeno a chi sembra gentile.')
    return r


if __name__ == '__main__':
    station().write('--force' in sys.argv)
