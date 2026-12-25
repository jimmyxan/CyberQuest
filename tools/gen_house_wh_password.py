#!/usr/bin/env python3
"""Genera l'interno del Centro Password di White Hat (house_wh_password): mezza banca di paese, mezza bottega delle chiavi.

Arredi disegnati qui (grana 3 px, own_art.lime); finestre, divano, piante e bordo della stanza da Modern Interiors free.
Dopo la prima generazione la fonte e' il .tmx: senza --force non lo sovrascrive (con --force ne salva una copia .bak).
Uso: python3 tools/gen_house_wh_password.py [--force]
"""
import sys
from PIL import Image, ImageDraw
from gen_redhat_interiors import Room, T, art, low_tile, mi
from hq_art import text
from own_art import lime, box, L_INK as INK, L_WHITE as WHITE, L_PALE as PALE, L_GREY as GREY, L_MID as MID, L_BLUE as BLUE, L_BLUE_L as BLUE_L, L_RED as RED, L_GREEN as GREEN, L_AMBER as AMBER

WOOD, WOOD_L, WOOD_D = '#c08850', '#e2b078', '#94623c'
GOLD, GOLD_L, GOLD_D = '#e8b84a', '#ffe49a', '#b07c2c'
CREAM, CREAM_L, CREAM_D = '#f6ead0', '#fff6e2', '#e6d3b0'
STEEL, STEEL_L, STEEL_D = '#aab6c8', '#dfe7f0', '#7a879e'


def key(d, x, y, c, dark, n=9):
    """Chiave appesa per l'anello, lunga n."""
    d.rectangle((x, y, x + 4, y + 4), fill=c, outline=INK); d.point((x + 2, y + 2), fill=INK)
    d.line((x + 2, y + 5, x + 2, y + n), fill=c); d.line((x + 3, y + 5, x + 3, y + n), fill=dark)
    d.point([(x + 4, y + n), (x + 4, y + n - 2)], fill=c)


@lime(7, 3)
def deposit(d):
    """Cassette di sicurezza numerate; una e' aperta, con la chiave."""
    box(d, 0, 2, 111, 47, WOOD, WOOD_L, WOOD_D, INK); d.rectangle((3, 5, 108, 43), fill=WOOD_D)
    for j in range(3):
        for i in range(8):
            x, y, n = 4 + i * 13, 6 + j * 13, j * 8 + i + 1
            if n == 14:
                d.rectangle((x, y, x + 11, y + 10), fill='#5a4030', outline=INK); d.rectangle((x + 3, y + 5, x + 8, y + 9), fill=RED); d.line((x + 3, y + 5, x + 8, y + 5), fill='#ff9a8a'); continue
            box(d, x, y, x + 11, y + 11, STEEL, STEEL_L, STEEL_D, INK)
            text(d, x + (4 if n < 10 else 2), y + 2, str(n), INK); d.point([(x + 5, y + 9), (x + 6, y + 9)], fill=GOLD_D)


@lime(5, 3)
def vault(d):
    """Porta rotonda della cassaforte, incassata nel muro."""
    d.rounded_rectangle((6, 0, 73, 47), 6, fill=STEEL_D, outline=INK); d.rounded_rectangle((8, 2, 71, 46), 5, outline=STEEL)
    d.ellipse((17, 1, 62, 46), fill=INK); d.ellipse((18, 2, 61, 45), fill=STEEL); d.arc((19, 3, 60, 44), 180, 300, fill=STEEL_L)
    d.ellipse((23, 7, 56, 40), fill=STEEL_L, outline=STEEL_D); d.ellipse((26, 10, 53, 37), fill='#c6d1de', outline=STEEL)
    for x, y in ((38, 3), (38, 41), (19, 22), (57, 22), (25, 9), (51, 9), (25, 35), (51, 35)): d.rectangle((x, y, x + 2, y + 2), fill=GOLD, outline=GOLD_D)
    for a in ((39, 12, 40, 35), (28, 23, 51, 24)): d.rectangle(a, fill=GOLD_D)
    for a in ((30, 14, 49, 33), (49, 14, 30, 33)): d.line(a, fill=GOLD_D, width=2)
    d.ellipse((31, 15, 48, 32), outline=GOLD, width=2); d.ellipse((36, 20, 43, 27), fill=GOLD, outline=INK); d.point((38, 22), fill=GOLD_L)
    for y in (12, 30): box(d, 9, y, 18, y + 6, STEEL, STEEL_L, None, INK)


@lime(5, 1)
def rope(d):
    """Cordone rosso davanti alla cassaforte."""
    for x in (4, 38, 72):
        d.rectangle((x - 1, 14, x + 4, 15), fill=INK); d.rectangle((x + 1, 3, x + 2, 13), fill=GOLD); d.rectangle((x, 1, x + 3, 3), fill=GOLD_L, outline=GOLD_D)
    for x in (7, 41):
        d.arc((x, -4, x + 30, 9), 0, 180, fill=RED, width=2); d.arc((x, -3, x + 30, 10), 20, 160, fill='#8a2430')


@lime(5, 2)
def counter(d):
    """Bancone dell'accoglienza: registro, campanello, fiori."""
    box(d, 0, 14, 79, 31, WOOD, None, WOOD_D, INK)
    for x in (4, 54): d.rectangle((x, 19, x + 21, 27), outline=WOOD_D); d.line((x, 27, x + 21, 27), fill=WOOD_L)
    d.ellipse((34, 17, 45, 28), fill=CREAM, outline=GOLD_D); d.rectangle((37, 20, 40, 23), outline=BLUE); d.line((41, 22, 43, 22), fill=BLUE); d.point((43, 23), fill=BLUE); d.line((38, 25, 41, 25), fill=BLUE)
    box(d, 0, 9, 79, 15, WOOD_L, '#f4cf9c', WOOD, INK)
    d.polygon([(12, 12), (13, 7), (22, 8), (31, 7), (32, 12), (22, 13)], fill='#ffffff', outline=INK); d.line((22, 8, 22, 12), fill=GREY); d.line((15, 9, 20, 10), fill=BLUE_L); d.line((25, 10, 29, 9), fill=BLUE_L)
    d.pieslice((47, 6, 55, 14), 180, 360, fill=GOLD, outline=INK); d.line((46, 11, 56, 11), fill=INK); d.point((51, 5), fill=INK); d.point((49, 8), fill=GOLD_L)
    d.rectangle((66, 6, 71, 12), fill=BLUE_L, outline=INK)
    for x, y, c in ((64, 2, RED), (68, 0, '#ffffff'), (72, 3, AMBER)): d.line((x + 1, y + 3, 69, 6), fill='#4f9a58'); d.rectangle((x, y, x + 2, y + 2), fill=c, outline=None); d.point((x + 1, y + 1), fill=GOLD_L)


@lime(4, 3)
def computer(d):
    """Tavolo con un normale computer: sullo schermo una password a pallini."""
    for x in (4, 56): d.rectangle((x, 36, x + 3, 47), fill=WOOD_D, outline=INK)
    d.rectangle((9, 36, 54, 39), fill=WOOD_D)
    box(d, 0, 24, 63, 37, WOOD_L, '#f4cf9c', WOOD, INK); d.line((1, 33, 62, 33), fill=INK); d.line((1, 34, 62, 34), fill=WOOD)
    box(d, 16, 2, 45, 23, '#e9e4d8', '#ffffff', '#c9c2b2', INK); d.rectangle((19, 5, 42, 19), fill='#dcecff', outline=INK)
    d.rectangle((20, 6, 41, 8), fill=BLUE); d.rectangle((21, 11, 40, 15), fill='#ffffff', outline=MID)
    for x in range(23, 38, 3): d.rectangle((x, 13, x, 13), fill=INK)
    d.rectangle((21, 17, 34, 17), fill=GREEN); d.rectangle((27, 24, 34, 25), fill='#c9c2b2'); d.line((23, 26, 38, 26), fill=INK)
    box(d, 18, 28, 40, 32, '#e9e4d8', '#ffffff', None, INK); d.line((20, 30, 38, 30), fill=GREY); d.rectangle((44, 28, 47, 31), fill='#ffffff', outline=INK)
    d.rectangle((52, 25, 56, 30), fill=RED, outline=INK); d.point((57, 27), fill=INK); d.line((53, 26, 55, 26), fill='#ffffff')
    d.rectangle((5, 27, 12, 31), fill='#fff2a8', outline=GOLD_D); d.line((7, 29, 10, 29), fill=GREY)
    d.line((8, 25, 8, 15), fill=INK); d.polygon([(4, 15), (6, 9), (10, 9), (13, 15)], fill=BLUE, outline=INK); d.line((6, 24, 10, 24), fill=INK)


@lime(5, 2)
def key_board(d):
    """Pannello con le chiavi appese."""
    box(d, 0, 0, 79, 31, WOOD_L, '#f4cf9c', WOOD, INK); d.rectangle((3, 3, 76, 28), fill='#f0d8ae', outline=WOOD_D)
    for i in range(9): key(d, 6 + i * 8, 4, *((GOLD, GOLD_D), (STEEL, STEEL_D), ('#d98a5a', '#a05c38'))[i % 3], n=9 + i % 2)
    for i, c in enumerate((RED, BLUE, GREEN, AMBER, '#f07aa8', BLUE_L, RED, GREEN)): key(d, 10 + i * 8, 17, c, INK, n=9 - i % 2)


@lime(6, 2)
def bench(d):
    """Banco del fabbro: morsa, macchina per duplicare le chiavi, lime, lucchetto smontato."""
    box(d, 0, 14, 95, 31, WOOD, None, WOOD_D, INK); d.rectangle((26, 18, 68, 31), fill='#5e4232')
    for x in (3, 71): d.rectangle((x, 18, x + 20, 22), fill=WOOD_L, outline=WOOD_D); d.rectangle((x, 24, x + 20, 28), fill=WOOD_L, outline=WOOD_D); d.line((x + 8, 20, x + 12, 20), fill=GOLD_D); d.line((x + 8, 26, x + 12, 26), fill=GOLD_D)
    box(d, 30, 22, 46, 30, RED, '#ff9a8a', '#8a2430', INK); d.line((34, 21, 42, 21), fill=INK); d.rectangle((52, 24, 64, 30), fill=STEEL, outline=INK)
    box(d, 0, 9, 95, 15, WOOD_L, '#f4cf9c', WOOD, INK)
    box(d, 6, 3, 19, 11, STEEL, STEEL_L, STEEL_D, INK); d.rectangle((11, 0, 13, 5), fill=INK); d.line((3, 7, 6, 7), fill=INK)
    box(d, 30, 1, 51, 12, '#5f9f8a', '#8fd0b8', '#3f7a68', INK); d.ellipse((33, 3, 40, 10), fill=STEEL_L, outline=INK); d.point((36, 6), fill=INK); key(d, 44, 1, GOLD, GOLD_D, 8)
    for i, c in enumerate((RED, BLUE, AMBER)): d.line((58 + i * 5, 12, 60 + i * 5, 8), fill=STEEL_D, width=1); d.rectangle((60 + i * 5, 5, 61 + i * 5, 8), fill=c)
    d.arc((80, 1, 88, 11), 180, 360, fill=STEEL_D, width=2); box(d, 78, 6, 90, 13, GOLD, GOLD_L, GOLD_D, INK); d.rectangle((83, 8, 85, 11), fill=INK)


def padlock(d, x, base, w, h, c, light, dark, bow):
    """Lucchetto gigante: corpo w x h con la base in `base`, arco alto `bow`."""
    y, m = base - h, w // 5
    d.rounded_rectangle((x + m, y - bow, x + w - m, y + bow), w // 3, outline=INK, width=max(3, w // 7 + 1)); d.rounded_rectangle((x + m + 1, y - bow + 1, x + w - m - 1, y + bow), w // 3, outline=STEEL, width=max(1, w // 7 - 1))
    d.rounded_rectangle((x, y, x + w, base), 2, fill=c, outline=INK); d.line((x + 2, y + 1, x + w - 2, y + 1), fill=light); d.line((x + 2, base - 1, x + w - 2, base - 1), fill=dark); d.line((x + 1, y + 3, x + 1, base - 3), fill=light)
    k = max(1, w // 10); cx, cy = x + w // 2, y + h // 2
    d.ellipse((cx - k, cy - k * 2, cx + k, cy), fill=INK); d.rectangle((cx - k // 2, cy, cx + k // 2, cy + k * 2), fill=INK)


@lime(7, 4)
def padlocks(d):
    """Tre lucchetti da esposizione: tre, sette e quattordici pallini sulle targhette."""
    box(d, 0, 48, 111, 63, WOOD, WOOD_L, WOOD_D, INK); d.rectangle((2, 45, 109, 49), fill=WOOD_L, outline=INK)
    padlock(d, 9, 45, 11, 9, '#b97a56', '#dba27e', '#8a5236', 7); d.line([(12, 45), (14, 41), (13, 39), (15, 37)], fill=INK)
    padlock(d, 34, 45, 20, 17, '#5b8fd0', '#a8ccf4', '#3a66a0', 12)
    padlock(d, 68, 45, 34, 27, GOLD, GOLD_L, GOLD_D, 16)
    for cx, n, c in ((14, 3, RED), (44, 7, AMBER), (85, 14, '#2f9a58')):
        x = cx - (3 * n + 3) // 2; d.rectangle((x, 52, x + 3 * n + 4, 59), fill=CREAM_L, outline=WOOD_D)
        for i in range(n): d.rectangle((x + 3 + i * 3, 55, x + 4 + i * 3, 56), fill=c)


def rug(w, h, base, edge, line):
    im = Image.new('RGBA', (w, h)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, w - 1, h - 1), fill=edge); d.rectangle((2, 2, w - 3, h - 3), fill=base); d.rectangle((4, 4, w - 5, h - 5), outline=line)
    for y in range(0, h, 2): d.point([(0, y), (w - 1, y)], fill=CREAM_L)
    return im.resize((w * 3, h * 3), Image.NEAREST)


def wallpaper(w):
    """Parete crema a righe, finita in basso con una boiserie azzurra."""
    im = Image.new('RGBA', (w, 42), CREAM); d = ImageDraw.Draw(im)
    for x in range(0, w, 8): d.rectangle((x, 0, x + 3, 41), fill=CREAM_L)
    d.rectangle((0, 0, w, 1), fill=CREAM_D); d.rectangle((0, 26, w, 41), fill='#a9c8e2'); d.rectangle((0, 25, w, 26), fill='#ffffff'); d.line((0, 27, w, 27), fill='#83a6c6')
    for x in range(2, w, 16): d.rectangle((x, 30, x + 11, 37), outline='#8fb2d0'); d.line((x, 37, x + 11, 37), fill='#cfe3f3')
    d.rectangle((0, 40, w, 41), fill='#6f8fae')
    return im.resize((w * 3, 126), Image.NEAREST)


def plank(k):
    """Parquet a listoni lunghi due tile: k = colonna pari o dispari."""
    def draw(d):
        d.rectangle((0, 0, 15, 15), fill='#dcb07c')
        for j, y in enumerate((0, 4, 8, 12)):
            if j % 2: d.rectangle((0, y, 15, y + 2), fill='#d8aa75')
            d.line((0, y + 3, 15, y + 3), fill='#cfa06b')
            if j % 2 == k: x = (3, 11, 7, 14)[j]; d.line((x, y, x, y + 2), fill='#c4935f')
    return low_tile(draw)


def terracotta(d):
    d.rectangle((0, 0, 15, 15), fill='#d99a78')
    for x, y in ((0, 0), (8, 8)): d.rectangle((x, y, x + 6, y + 6), fill='#e2a886')
    for v in (7, 15): d.line((0, v, 15, v), fill='#c08260'); d.line((v, 0, v, 15), fill='#c08260')


def main():
    r = Room('house_wh_password', 26, 16, 'Centro Password', lambda im: im, wall_h=3)
    r.VILLAGE = 'whitehat'
    r.paint('walls', T, 18, wallpaper((r.W - 2) * 16))
    wood, brick = (plank(0), plank(1)), low_tile(terracotta)
    r.floor(lambda x, y: brick if x > 16 and y < 8 else wood[x % 2])
    r.paint('floor', 17 * T, 3 * T, Image.new('RGBA', (6, 5 * T), '#a0663e')); r.paint('floor', 17 * T, 8 * T - 6, Image.new('RGBA', (8 * T, 6), '#a0663e'))
    r.shade(3)
    for x in (8.1, 16): r.hang(mi(7, 28, 2, 2).crop((3, 24, 93, 87)), x, .6)
    for x in (8.1, 16):                                             # luce delle finestre sul pavimento
        sun = Image.new('RGBA', (120, 96)); ImageDraw.Draw(sun).polygon([(0, 0), (84, 0), (119, 95), (35, 95)], fill=(255, 246, 200, 70)); r.paint('floor', x * T, 3 * T + 12, sun)

    # banca: cassette, cassaforte, accoglienza
    r.put(deposit(), 4.4, 3.4, low=1, hit=27)
    r.hang(vault(), 10.5, .375); r.wall(10 * T + 45, 3 * T, 204, 15); r.put(rope(), 13, 4.8, hit=12)
    r.put(counter(), 5, 6.8, low=2, hit=36)          # abbastanza vicino ad Agnese da parlarci da davanti (REACH)
    r.npc('Agnese', 4.6, 5.95, sprite='npc_wh_direttrice', gender='f', dir='down', story=True,
          lines='Benvenuto al Centro Password! Qui aiutiamo tutti a scegliere una buona password.|Il computer in mezzo alla sala è libero: vai a provarlo.|Non dirci mai la tua password vera. Non la chiediamo a nessuno, e nessuno dovrebbe chiederla a te.')

    # al centro il computer, sul tappeto che parte dall'ingresso
    r.paint('rugs', 12 * T, 9 * T, rug(32, 80, '#7fa8d0', '#5b86b4', '#c4dbf0')); r.paint('rugs', 10 * T, 6 * T + 24, rug(96, 56, '#7fa8d0', '#5b86b4', '#c4dbf0'))
    r.put(computer(), 13, 8.3, low=2, hit=54)
    r.activities.append(('wh_password', 13 * T, 8 * T + 30))

    # bottega delle chiavi
    r.hang(key_board(), 18.6, .75); r.put(bench(), 20.9, 6.3, low=2, hit=48)
    r.put(padlocks(), 20.6, 12.3, low=2, hit=64)
    r.extras.append(('interactive', dict(name='password_padlocks', type='sign', x=round(20.6 * T), y=12 * T + 24, point=True), dict(id='password_padlocks',
                     text='I tre lucchetti: quello piccolo si apre in un attimo, quello medio resiste un po’, quello grande fa stancare chiunque. Una password funziona allo stesso modo: più è lunga, più è forte.')))
    r.extras.append(('interactive', dict(name='password_boxes', type='sign', x=round(6.5 * T), y=3 * T + 36, point=True), dict(id='password_boxes',
                     text='Cassette di sicurezza: ognuna ha la sua chiave. Se una chiave si perde, le altre cassette restano chiuse. Fai lo stesso con i tuoi account: una password diversa per ognuno.')))

    # attesa
    r.paint('rugs', 2 * T, 11 * T + 24, rug(88, 40, '#f0d9a8', '#c98f5a', '#d8a86e'))
    r.put(mi(1, 72, 3, 2), 4.7, 12.2, low=2, hit=48)
    r.put(art('magazines'), 4.7, 13.7, hit=27)
    r.put(mi(13, 44, 2, 2).crop((12, 0, 90, 90)), 1.85, 14.95, hit=(36, 30))
    r.put(mi(10, 44, 2, 3).crop((21, 24, 75, 120)), 24.3, 14.95, hit=(33, 27))
    for x in (10.2, 15.8): r.put(mi(12, 45, 1, 2), x, 14.95, hit=(24, 24))

    r.way_out(12)
    r.exits = [(*e[:5], 'whitehat', e[6]) for e in r.exits]

    r.npc('Fausto', 20, 7.6, sprite='npc_wh_fabbro', gender='m', dir='down', hp=3, wander=600, sit=False,
          lines='Faccio chiavi da quarant’anni. Quelle corte le copio a occhio!|Con le password è uguale: quattro lettere si indovinano subito, quattro parole a caso no.',
          angry='Ehi, attento alla lima!', tip='Metti insieme quattro parole a caso: è facile da ricordare e difficile da indovinare.')
    r.npc('Ettore', 13, 11.5, sprite='npc_wh_custode', gender='m', dir='left', hp=3, wander=700, sit=False,
          lines='Ogni sera controllo tutte le porte, una per una.|Il nome del cane, la data di nascita, la squadra del cuore: sono le prime chiavi che un ladro prova.',
          angry='Fermo! Chiamo la direttrice!', tip='Niente nomi o date di nascita nella password: chi ti conosce li prova per primi.')
    r.npc('Bice', 8, 11, sprite='npc_wh_cliente', gender='f', dir='right', hp=3, wander=700, sit=False,
          lines='Usavo la stessa password per tutto. Come avere una chiave sola per casa, auto e bicicletta!|Ora le tengo in un gestore di password: un quaderno chiuso a chiave che si ricorda tutto al posto mio.',
          angry='Ma che modi!', tip='Usa una password diversa per ogni sito: se ne scoprono una, le altre restano al sicuro.')
    return r


if __name__ == '__main__': main().write('--force' in sys.argv)
