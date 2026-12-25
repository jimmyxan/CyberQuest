#!/usr/bin/env python3
"""Genera l'interno dell'Accademia di Crittografia di White Hat (house_wh_crypto): aula, disco cifrante, biblioteca.

Da Modern Interiors free: banchi, sedie, scaffali, camino, mappamondo, carta geografica, piante, zerbino, parete (ricolorata).
Il resto e' disegnato qui a grana 3 px (own_art.lime, CLAUDE.md §7.3).
Scrive maps/house_wh_crypto.tmx e .tmj, assets/tilesets/house_wh_crypto_props.png e maps/tilesets/house_wh_crypto_props.tsx.
Dopo la prima generazione la fonte e' il .tmx: senza --force non lo sovrascrive (con --force ne salva prima una copia .bak).
Uso: python3 tools/gen_house_wh_crypto.py [--force]
"""
import math, sys
from pathlib import Path
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from own_art import box, lime, L_INK as INK
from hq_art import FONT, text
from gen_house_rh_hq import rug
from gen_redhat_interiors import T, Room, low_tile, mi, rb, tinted

FONT.update({'N': '000110101101101', 'C': '111100100100111', 'F': '111100110100100', 'H': '101101111101101', 'J': '001001001101111'})
WOOD, WOOD_L, WOOD_D = '#a8693f', '#cf9560', '#75452f'
BRASS, BRASS_L, BRASS_D = '#d9a441', '#ffe09a', '#a06f2a'
PAPER, PAPER_D = '#f7efd8', '#d8c8a2'
GREEN, GREEN_L, GREEN_D = '#2f7a64', '#5fb08e', '#1f5548'
RED, RED_L, RED_D = '#b5483e', '#d9705a', '#8a3238'
STONE, STONE_L, STONE_D = '#d9d3c8', '#f6f2ea', '#aca49c'


@lime(6, 3)
def blackboard(d):
    """Lavagna di ardesia: CIAO, tre posti avanti, diventa FLDR."""
    box(d, 1, 1, 94, 38, WOOD, WOOD_L, WOOD_D, INK); d.rectangle((4, 4, 91, 34), fill='#3f5650', outline=INK)
    d.line((6, 6, 40, 6), fill='#4c655e'); d.line((50, 31, 88, 31), fill='#4c655e')
    big = lambda x, y, s, c: [d.rectangle((x + k * 9 + i % 3 * 2, y + i // 3 * 2, x + k * 9 + i % 3 * 2 + 1, y + i // 3 * 2 + 1), fill=c) for k, ch in enumerate(s) for i, b in enumerate(FONT[ch]) if b == '1']
    big(8, 9, 'CIAO', '#f4f1e4'); big(54, 9, 'FLDR', '#ffe08a')
    d.line((44, 14, 50, 14), fill='#f4f1e4'); d.line((48, 12, 50, 14), fill='#f4f1e4'); d.line((48, 16, 50, 14), fill='#f4f1e4')
    text(d, 10, 24, 'A B C D', '#b9cfc4'); text(d, 50, 24, 'D E F G', '#e8cf86')
    d.line((40, 26, 46, 26), fill='#8fb0a2'); d.line((44, 24, 46, 26), fill='#8fb0a2'); d.line((44, 28, 46, 26), fill='#8fb0a2')
    box(d, 8, 37, 87, 40, WOOD_L, None, WOOD_D, INK); d.rectangle((20, 36, 26, 37), fill='#ffffff'); d.rectangle((62, 35, 70, 37), fill=RED)


@lime(5, 5)
def cipher_disc(d):
    """Il grande disco cifrante di legno e ottone: due anelli di lettere, quello interno spostato di tre."""
    d.polygon([(10, 78), (30, 52), (36, 56), (18, 79)], fill=WOOD_D, outline=INK); d.polygon([(69, 78), (49, 52), (43, 56), (61, 79)], fill=WOOD_D, outline=INK)
    box(d, 5, 72, 74, 79, WOOD, WOOD_L, WOOD_D, INK); d.rectangle((30, 74, 49, 77), fill=BRASS, outline=BRASS_D)
    c = (40, 36); ring = lambda r, f, o=INK: d.ellipse((c[0] - r, c[1] - r, c[0] + r, c[1] + r), fill=f, outline=o)
    ring(35, BRASS_D); ring(34, BRASS, BRASS_L); ring(32, WOOD_L); ring(21, BRASS, INK); ring(20, '#8a5638', BRASS_L); ring(9, BRASS, INK); ring(7, BRASS_L, BRASS_D); ring(2, WOOD_D)
    for k in range(12):
        a = math.radians(k * 30 - 90)
        for r, s, f in ((26.5, 'ABCDEFGHIJKL', INK), (14.8, 'DEFGHIJKLMNO', '#ffe9b8')):
            text(d, round(c[0] + r * math.cos(a)) - 1, round(c[1] + r * math.sin(a)) - 2, s[k], f)
        b = a + math.radians(15)
        d.line((c[0] + 22 * math.cos(b), c[1] + 22 * math.sin(b), c[0] + 31 * math.cos(b), c[1] + 31 * math.sin(b)), fill=WOOD)
    d.polygon([(36, 0), (44, 0), (40, 6)], fill=RED, outline=INK)                       # la freccia: qui si legge


@lime(2, 3)
def arched_window(d):
    """Finestra alta ad arco, con la cornice di mattoni della facciata."""
    d.pieslice((1, 1, 30, 30), 180, 360, fill='#e08a4a', outline=INK); d.rectangle((1, 15, 30, 40), fill=RED, outline=INK); d.pieslice((2, 2, 29, 29), 180, 360, fill='#e08a4a')
    for y in range(18, 40, 4): d.line((2, y, 29, y), fill=RED_D)
    d.pieslice((5, 5, 26, 26), 180, 360, fill=INK); d.rectangle((5, 15, 26, 38), fill=INK)
    d.pieslice((6, 6, 25, 25), 180, 360, fill='#bfe6f6'); d.rectangle((6, 15, 25, 37), fill='#bfe6f6'); d.rectangle((6, 28, 25, 37), fill='#a5d3a0'); d.rectangle((6, 27, 25, 28), fill='#8cc4c0')
    for x in (8, 18): d.line((x, 25, x + 5, 16), fill='#f2fbff'); d.line((x + 1, 25, x + 6, 16), fill='#f2fbff')
    d.line((15, 6, 15, 37), fill=GREEN_D); d.line((16, 6, 16, 37), fill=GREEN); d.line((6, 15, 25, 15), fill=GREEN); d.line((6, 26, 25, 26), fill=GREEN)
    box(d, 0, 38, 31, 41, STONE, STONE_L, STONE_D, INK)


@lime(2, 2)
def portrait(d):
    """Ritratto della fondatrice, in cornice dorata."""
    box(d, 4, 1, 27, 30, BRASS, BRASS_L, BRASS_D, INK); d.rectangle((7, 4, 24, 27), fill='#54705f', outline=INK)
    d.pieslice((8, 18, 23, 36), 180, 360, fill='#5b3f6a'); d.rectangle((8, 27, 23, 27), fill=INK); d.rectangle((12, 9, 19, 17), fill='#f2c3a0'); d.rectangle((14, 17, 17, 20), fill='#e0a686')
    d.pieslice((10, 5, 21, 14), 180, 360, fill='#b9b2ac'); d.rectangle((10, 9, 11, 15), fill='#b9b2ac'); d.rectangle((20, 9, 21, 15), fill='#b9b2ac'); d.point([(13, 13), (18, 13)], fill=INK); d.line((15, 16, 17, 16), fill=RED)
    d.rectangle((8, 28, 23, 30), fill=BRASS)


def lamp(d, x, y):
    """Lampada verde da lettura, alta 11."""
    box(d, x, y, x + 12, y + 4, GREEN, GREEN_L, GREEN_D, INK); d.rectangle((x + 3, y + 5, x + 9, y + 5), fill='#fff2b0'); d.line((x + 6, y + 5, x + 6, y + 9), fill=BRASS); d.rectangle((x + 3, y + 9, x + 9, y + 10), fill=BRASS, outline=INK)


def letter(d, x, y, seal=RED):
    """Busta con il sigillo di ceralacca."""
    d.rectangle((x, y, x + 10, y + 6), fill=PAPER, outline=INK); d.line([(x + 1, y + 1), (x + 5, y + 4), (x + 9, y + 1)], fill=PAPER_D); d.rectangle((x + 4, y + 3, x + 6, y + 5), fill=seal)


@lime(4, 2)
def teacher_desk(d):
    """Cattedra: lampada, libri, compiti."""
    box(d, 1, 14, 62, 31, WOOD, WOOD_L, WOOD_D, INK)
    for x in (5, 24, 43): d.rectangle((x, 19, x + 15, 28), fill=WOOD_D); d.rectangle((x + 1, 20, x + 14, 27), fill='#b87a4a')
    box(d, 0, 10, 63, 16, WOOD_L, '#e8b884', WOOD_D, INK); lamp(d, 4, 1)
    for y, c in ((9, RED), (6, GREEN), (3, '#3f6fa8')): box(d, 46, y, 58, y + 3, c, None, None, INK); d.line((48, y + 2, 57, y + 2), fill=PAPER)
    d.polygon([(24, 12), (38, 12), (40, 15), (23, 15)], fill=PAPER, outline=PAPER_D); d.line((27, 13, 35, 13), fill=INK)


@lime(5, 3)
def reading_table(d):
    """Tavolo di lettura visto dall'alto: due lampade, libri aperti, lettere sigillate."""
    for x in (4, 71): d.rectangle((x, 38, x + 4, 46), fill=WOOD_D, outline=INK)
    box(d, 0, 6, 79, 40, WOOD, WOOD_L, WOOD_D, INK); d.rectangle((1, 34, 78, 39), fill=WOOD_D); d.line((1, 34, 78, 34), fill=INK); d.rectangle((4, 10, 75, 31), outline='#bb7c4e')
    for x in (12, 55): lamp(d, x, 2)
    for x, y in ((8, 19), (54, 20)):
        d.rectangle((x, y, x + 17, y + 10), fill=RED_D, outline=INK); d.rectangle((x + 1, y, x + 8, y + 8), fill=PAPER); d.rectangle((x + 9, y, x + 16, y + 8), fill='#fffaf0'); d.line((x + 8, y, x + 8, y + 8), fill=PAPER_D)
        for j in (2, 4, 6): d.line((x + 2, y + j, x + 6, y + j), fill='#b3a582'); d.line((x + 11, y + j, x + 15, y + j), fill='#b3a582')
    letter(d, 34, 13); letter(d, 37, 22, GREEN)


@lime(4, 3)
def display_table(d):
    """Tavolo dei cimeli: macchina da scrivere antica, buste sigillate, calamaio con la penna."""
    for x in (4, 56): d.rectangle((x, 36, x + 3, 46), fill=WOOD_D, outline=INK)
    box(d, 1, 22, 62, 40, WOOD, WOOD_L, WOOD_D, INK); d.rectangle((2, 34, 61, 39), fill=WOOD_D); d.line((2, 34, 61, 34), fill=INK); d.rectangle((5, 24, 58, 32), fill=GREEN, outline=GREEN_D)
    d.rectangle((12, 1, 27, 10), fill=PAPER, outline=INK); d.line((15, 4, 24, 4), fill='#b3a582'); d.line((15, 7, 21, 7), fill='#b3a582')
    box(d, 7, 9, 32, 13, '#5a5a66', '#8c8c9a', None, INK); d.rectangle((5, 10, 7, 12), fill=BRASS, outline=INK); d.rectangle((32, 10, 34, 12), fill=BRASS, outline=INK)
    d.polygon([(10, 13), (29, 13), (33, 27), (6, 27)], fill='#3f4048', outline=INK); d.line((12, 15, 27, 15), fill=BRASS)
    for j in range(3):
        for x in range(10 - j, 31 + j, 3): d.point((x, 18 + j * 3), fill=PAPER); d.point((x + 1, 18 + j * 3), fill='#b9b4a4')
    letter(d, 38, 25); letter(d, 46, 21)
    d.rectangle((38, 17, 43, 21), fill='#35508a', outline=INK); d.line((41, 17, 47, 7), fill='#ffffff'); d.line((42, 16, 48, 7), fill=PAPER_D)


@lime(2, 3)
def bust(d):
    """Busto di Giulio Cesare sul piedistallo."""
    box(d, 6, 28, 25, 46, STONE, STONE_L, STONE_D, INK); box(d, 4, 25, 27, 29, STONE, STONE_L, STONE_D, INK); box(d, 4, 43, 27, 47, STONE, STONE_L, STONE_D, INK); d.rectangle((11, 34, 20, 38), fill=BRASS, outline=BRASS_D)
    d.pieslice((6, 15, 25, 36), 180, 360, fill=STONE, outline=INK); d.rectangle((7, 24, 24, 25), fill=STONE); d.line((7, 25, 24, 25), fill=INK)
    d.rectangle((13, 13, 18, 17), fill=STONE_D); d.rounded_rectangle((10, 3, 21, 14), 3, fill=STONE_L, outline=INK); d.point([(13, 8), (18, 8)], fill=INK); d.line((14, 11, 17, 11), fill=STONE_D); d.line((15, 8, 15, 9), fill=STONE_D)
    for x in range(10, 22, 3): d.rectangle((x, 4, x + 1, 5), fill='#7fa86a')
    d.line([(12, 18), (17, 23), (21, 24)], fill=STONE_D)


@lime(2, 3)
def lectern(d):
    """Leggio con il registro degli allievi."""
    d.rectangle((13, 24, 18, 42), fill=WOOD, outline=INK); box(d, 7, 41, 24, 46, WOOD, WOOD_L, WOOD_D, INK)
    d.polygon([(4, 14), (27, 14), (30, 27), (1, 27)], fill=WOOD, outline=INK); d.polygon([(6, 13), (15, 14), (15, 24), (4, 24)], fill=PAPER, outline=INK); d.polygon([(25, 13), (16, 14), (16, 24), (27, 24)], fill='#fffaf0', outline=INK)
    for y in (17, 20): d.line((7, y, 12, y), fill='#b3a582'); d.line((18, y, 24, y), fill='#b3a582')
    d.line((15, 24, 15, 29), fill=RED); d.line((2, 27, 29, 27), fill=WOOD_D)


def runner(h):
    """Guida rossa con il bordo dorato, larga 3 tile e alta h px disegnati."""
    im = Image.new('RGBA', (48, h)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 47, h - 1), fill=RED_D); d.rectangle((1, 1, 46, h - 2), fill=RED); d.rectangle((3, 3, 44, h - 4), outline=BRASS); d.rectangle((6, 6, 41, h - 7), outline=RED_D)
    for y in range(14, h - 8, 16): d.polygon([(23, y - 4), (27, y), (23, y + 4), (19, y)], outline=BRASS); d.point((23, y), fill=BRASS_L)
    return im.resize((144, h * 3), Image.NEAREST)


def wainscot(w):
    """Zoccolo di mattoni con il bordo arancione, come sulla facciata. Alto 14."""
    im = Image.new('RGBA', (w, 14), RED); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, w, 2), fill='#e08a4a'); d.line((0, 0, w, 0), fill='#f2b070'); d.line((0, 3, w, 3), fill=INK)
    for j, y in enumerate((4, 7, 10)):
        d.line((0, y + 2, w, y + 2), fill=RED_D)
        for x in range(j % 2 * 4, w, 8):
            d.line((x, y, x, y + 2), fill=RED_D)
            if (x * 7 + j * 5) % 11 < 3: d.rectangle((x + 1, y, x + 7, y + 1), fill=RED_L)
    d.line((0, 13, w, 13), fill=INK)
    return im.resize((w * 3, 42), Image.NEAREST)


def parquet(x, y):
    def draw(d):
        for k in range(4):
            c = ('#d6a468', '#cf9b60', '#dcac72', '#c99459')[(k * 3 + y + x // 2) % 4]
            d.rectangle((0, k * 4, 15, k * 4 + 3), fill=c); d.line((0, k * 4 + 3, 15, k * 4 + 3), fill='#b8834f')
            if (x + k * 2 + y) % 3 == 0: d.line((k * 5 % 16, k * 4, k * 5 % 16, k * 4 + 2), fill='#b8834f')
    return low_tile(draw)


def academy():
    r = Room('house_wh_crypto', 26, 16, 'Accademia di Crittografia', lambda im: tinted(im, (1.36, 1.28, 1.08)), wall_h=3)
    r.VILLAGE = 'whitehat'
    r.floor(parquet); r.shade(3); r.paint('walls', T, 3 * T - 42, wainscot(24 * 16))

    def fit(im): return im.crop(im.getbbox())
    def back(im, x, y):
        """Mobile contro la parete di fondo: tutto sotto i personaggi, collisione dalla parete."""
        r.put(im, x, y, low=5); r.wall(round(x * T - im.width / 2) + 3, 3 * T, im.width - 6, round(y * T) - 3 * T - 3)
    def flat(im, x, y, top):
        """Tavolo: tutto sotto i personaggi, collisione da `top` px dal basso."""
        r.put(im, x, y, low=4, hit=top)

    # al centro: finestre, ritratto e il disco cifrante in fondo alla guida rossa
    r.hang(arched_window(), 9.1, .35); r.hang(portrait(), 12, .65); r.hang(arched_window(), 14.9, .35)
    r.paint('rugs', round(11.5 * T), 8 * T, runner(112))
    r.put(cipher_disc(), 13, 8.3, low=1, hit=(204, 42))
    r.activities.append(('wh_crypto', 13 * T, round(8.3 * T) + 24))
    # aula: lavagna, cattedra, banchi
    r.hang(blackboard(), 1.9, .5); r.put(teacher_desk(), 4.9, 5.4, hit=48); r.put(lectern(), 8.4, 5.5, hit=(54, 24))
    desk, chair = fit(mi(5, 36, 2, 2)), fit(mi(0, 35, 1, 2).crop((0, 24, 48, 96)))
    for x in (3.1, 6.9):
        for y in (8.4, 11.4): r.put(desk, x, y, hit=39); r.put(chair, x, y + .8, hit=(33, 18))
    # biblioteca: scaffali, camino, tavolo di lettura
    for k in range(3): back(fit(mi(10 + 2 * k, 71, 2, 3).crop((0, 18, 96, 120))), 17.9 + 2 * k, 4.2)
    back(fit(mi(4, 68, 2, 3).crop((0, 0, 96, 125))), 23.85, 4.3)
    r.paint('rugs', round(20.3 * T) - 168, 6 * T, rug(112, 62, '#5f9a7c', '#2f7a64', '#e6cf96'))
    flat(reading_table(), 20.3, 9.2, 102)
    for x, im, dir in ((17.35, mi(10, 31, 1, 2), 'right'), (23.25, mi(11, 33, 1, 2), 'left')):
        for y in (8, 9.1): r.put(fit(im), x, y, low=2, hit=(33, 18)); r.seat(x, y - .1, dir)
    r.put(fit(mi(13, 36, 1, 2)), 16.4, 5.2, hit=(30, 21))
    # cimeli e ingresso
    r.put(display_table(), 20.8, 13, hit=60)
    r.put(bust(), 9.6, 14.9, hit=(66, 30)); r.put(bust(), 16.4, 14.9, hit=(66, 30))
    r.put(fit(mi(13, 44, 2, 2)), 1.95, 14.9, hit=(36, 30)); r.put(fit(mi(10, 44, 2, 3)), 24.1, 14.9, hit=(33, 27))
    r.way_out(12)
    r.exits = [(*e[:5], 'whitehat', e[6]) for e in r.exits]

    def sign(id, x, y, s): r.extras.append(('interactive', dict(name=id, type='sign', x=round(x * T), y=round(y * T), point=True), dict(id=id, text=s)))
    sign('crypto_board', 7.2, 3.6, 'Sulla lavagna: ogni lettera va avanti di tre posti. A diventa D, B diventa E. Così CIAO diventa FLDR. Per leggerlo basta tornare indietro di tre.')
    sign('crypto_letters', 20.8, 13.2, 'Cimeli della scuola. Il sigillo di ceralacca non nascondeva la lettera: faceva capire se qualcuno l’aveva aperta.')

    r.npc('Preside Marini', 9.9, 6.6, sprite='npc_wh_preside', gender='m', dir='down', story=True, wander=800, sit=False,
          lines='Benvenuto in Accademia! Qui si impara a scrivere messaggi che solo l’amico giusto può leggere.|Il grande disco là in fondo ha più di cento anni. Provalo: non morde.')
    r.npc('Celeste', 21, 5.5, sprite='npc_wh_bibliotecaria', gender='f', dir='down', story=True, wander=800, sit=False,
          lines='Parla piano, per favore: siamo in biblioteca.|Mia nonna scriveva la ricetta della torta in codice. La chiave la conosceva solo mia madre.')
    r.npc('Martino', 10, 10.6, sprite='npc_wh_allievo', gender='m', dir='up', hp=3, wander=800,
          lines='Con Viola ci scambiamo bigliettini cifrati. Se li trova il preside, legge solo lettere a caso.|La chiave gliel’ho detta all’orecchio. Scriverla sul biglietto sarebbe stato sciocco!',
          angry='Ahi! Lo dico al preside!', tip='Non mandare mai la chiave insieme al messaggio segreto.')
    r.npc('Viola', 16.6, 11.4, sprite='npc_wh_allieva', gender='f', dir='left', hp=3, wander=800, sit=False,
          lines='Spostare le lettere di tre posti è facile da indovinare: basta provare venticinque volte.|I codici di oggi hanno così tante chiavi che non basterebbe una vita per provarle tutte.',
          angry='Ehi! Stavo studiando!', tip='Il lucchetto accanto all’indirizzo del sito dice che il messaggio viaggia cifrato.')
    return r


if __name__ == '__main__':
    academy().write('--force' in sys.argv)
