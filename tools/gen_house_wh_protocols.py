#!/usr/bin/env python3
"""Genera l'interno dell'Ufficio Protocolli di White Hat (house_wh_protocols): un ufficio postale di paese, con wh_protocols
allo sportello centrale. I dati viaggiano come lettere e pacchi, con delle regole.

Pacchi, lettere e cassette: Modern Exteriors; pareti, divano, orologio, piante, finestre, mappa e francobolli: Modern
Interiors free; il resto e' disegnato qui, a grana 3 px (CLAUDE.md §7.3).
Scrive maps/house_wh_protocols.tmx e .tmj, assets/tilesets/house_wh_protocols_props.png e il .tsx in maps/tilesets/.
Dopo la prima generazione la fonte e' il .tmx: senza --force non lo sovrascrive (con --force ne salva prima una copia .bak).
Uso: python3 tools/gen_house_wh_protocols.py [--force]
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from own_art import lime, box, L_INK as INK, L_WHITE as WHITE, L_PALE as PALE, L_GREY as GREY, L_MID as MID
from gen_redhat_interiors import ROOT, T, Room, low_tile, mi, sheet, tinted

NAME = 'house_wh_protocols'
WOOD, WOOD_L, WOOD_D = '#c98a52', '#eab878', '#98603a'
PLUM, PLUM_L, PLUM_D = '#8e4f68', '#b87590', '#6a3a50'
ORANGE, ORANGE_L, RED, BLUE, GREEN = '#ee9020', '#ffc068', '#d8433b', '#4a90d8', '#62a86a'
CREAM, PAPER = '#f6e8cc', '#fffaf0'


def post(name):
    im = sheet(ROOT / f'modernexteriors-win/Modern_Exteriors_48x48/ME_Theme_Sorter_48x48/22_Post_Office_Singles_48x48/22_Post_Office_48x48_{name}.png')
    return im.crop(im.getbbox())


def on(im, *pieces):
    """Pezzi del pack sopra un disegno: (nome, x, base y) in px da 16 per tile."""
    for name, x, y in pieces:
        p = post(name); im.alpha_composite(p, (x * 3, y * 3 - p.height))
    return im


def letter(d, x, y, c=PAPER):
    d.rectangle((x, y, x + 6, y + 4), fill=c, outline=INK); d.line([(x + 1, y + 1), (x + 3, y + 3), (x + 5, y + 1)], fill=GREY)


@lime(9, 2)
def counter_base(d):
    """Banco con tre sportelli, visto dal lato del pubblico: basso, cosi' si vede chi ci lavora."""
    box(d, 0, 14, 143, 31, WOOD, WOOD_L, WOOD_D, INK); d.rectangle((1, 29, 142, 30), fill=WOOD_D)
    for x in (4, 51, 98):                                                       # pannelli con la busta
        box(d, x, 20, x + 41, 28, PLUM, PLUM_L, PLUM_D, INK)
        d.rectangle((x + 17, 21, x + 24, 26), fill=PAPER, outline=INK); d.line([(x + 18, 22), (x + 20, 24), (x + 21, 24), (x + 23, 22)], fill=ORANGE)
    d.rectangle((0, 13, 143, 18), fill=CREAM, outline=INK); d.line((1, 14, 142, 14), fill=PAPER); d.line((1, 17, 142, 17), fill=WOOD_L)
    letter(d, 60, 11); letter(d, 76, 12, '#ffe2a8'); d.rectangle((36, 12, 41, 15), fill=RED, outline=INK); d.line((38, 9, 38, 11), fill=INK)        # timbro
    d.rectangle((102, 11, 116, 15), fill=GREY, outline=INK); d.rectangle((103, 9, 115, 10), fill=WHITE, outline=INK); d.rectangle((106, 13, 112, 14), fill=PAPER)     # bilancia


@lime(9, 2)
def counter_glass(d):
    """Montanti e vetri bassi tra uno sportello e l'altro; numeri degli sportelli."""
    for x0, x1 in ((0, 14), (34, 57), (86, 98), (128, 143)):
        d.rectangle((x0 + 1, 5, x1 - 1, 13), fill=(190, 226, 238, 120)); d.line((x0 + 3, 11, x0 + 7, 7), fill=(255, 255, 255, 190))
        for x in (x0, x1): d.line((x, 4, x, 14), fill=WOOD_D)
        d.line((x0, 4, x1, 4), fill=WOOD_L)


@lime(9, 1)
def counter_sign(d):
    """Insegna sospesa sopra gli sportelli: 1, 2, 3 e le buste con le ali della facciata."""
    d.rectangle((6, 0, 7, 3), fill=MID); d.rectangle((136, 0, 137, 3), fill=MID)
    box(d, 0, 3, 143, 14, PLUM, PLUM_L, PLUM_D, INK); d.line((2, 12, 141, 12), fill=ORANGE)
    for x, n in ((23, '010110010010111'), (71, '111001111100111'), (113, '111001011001111')):
        d.ellipse((x - 5, 4, x + 5, 13), fill=ORANGE_L, outline=INK); d.point([(x - 1 + i % 3, 6 + i // 3) for i, c in enumerate(n) if c == '1'], fill=INK)
    for x in (44, 91):
        letter(d, x, 6)
        for y, w in ((6, 5), (8, 4), (10, 3)): d.line((x - 2 - w, y, x - 2, y), fill=ORANGE_L); d.line((x + 8, y, x + 8 + w, y), fill=ORANGE_L)


@lime(6, 3)
def pigeonholes(d):
    """Casellario di smistamento: una casella per ogni via."""
    box(d, 0, 2, 95, 46, WOOD, WOOD_L, WOOD_D, INK); box(d, 0, 0, 95, 6, WOOD_L, CREAM, WOOD, INK)
    tabs = (RED, BLUE, GREEN, ORANGE, PLUM_L)
    for j in range(4):
        for i in range(8):
            x, y = 3 + i * 11 + i // 4, 8 + j * 8
            d.rectangle((x, y, x + 10, y + 6), fill='#7a4a30', outline=INK)
            k = (i * 5 + j * 3) % 7
            for n in range(min(k, 4)): d.line((x + 2 + n * 2, y + 1 + (n + i) % 2, x + 2 + n * 2, y + 5), fill=(PAPER, '#ffe2a8', PAPER, '#cfe4f6')[(n + i + j) % 4])
            d.line((x + 2, y + 6, x + 8, y + 6), fill=tabs[(i + j) % 5])
    d.rectangle((1, 41, 94, 45), fill=WOOD_D); d.line((1, 41, 94, 41), fill=WOOD_L)
    for x in (12, 44, 76): d.rectangle((x, 43, x + 6, 43), fill=ORANGE_L)


@lime(5, 3)
def shelf_frame(d):
    box(d, 0, 0, 79, 46, '#a87048', WOOD, WOOD_D, INK)
    for y in (3, 17, 31): d.rectangle((3, y, 76, y + 11), fill='#7a4a30', outline=INK)
    for y in (15, 29, 43): d.rectangle((1, y, 78, y + 1), fill=WOOD_L)
    for i, c in enumerate((RED, BLUE, GREEN)): d.rectangle((5, 15 + i * 14, 12, 16 + i * 14), fill=c)


def parcel_shelf():
    return on(shelf_frame(), ('Single_Package_1', 5, 15), ('Single_Package_4', 27, 15), ('Single_Package_1', 39, 15), ('Single_Package_4', 63, 15),
              ('Single_Package_4', 7, 29), ('Single_Package_4', 19, 29), ('Single_Package_1', 32, 29), ('Letter_2', 58, 28), ('Letter_1', 65, 28),
              ('Single_Package_1', 8, 43), ('Single_Package_1', 32, 43), ('Single_Package_4', 57, 43))


@lime(5, 2)
def rollers(d):
    """Rulliera: i pacchi scorrono in fila, uno dietro l'altro."""
    for x in (5, 38, 72): d.rectangle((x, 24, x + 2, 31), fill=MID, outline=INK)
    box(d, 0, 14, 79, 26, GREY, PALE, MID, INK); d.rectangle((1, 23, 78, 25), fill=ORANGE)
    for x in range(3, 77, 5): d.rectangle((x, 16, x + 2, 21), fill=WHITE, outline=MID)
    for x in (18, 42, 66): d.polygon([(x, 23), (x + 3, 24), (x, 25)], fill=PAPER)


def conveyor(): return on(rollers(), ('Single_Package_5', 4, 20), ('Single_Package_1', 26, 20), ('Single_Package_3', 51, 20), ('Single_Package_4', 65, 20))


@lime(2, 2)
def sack(d):
    """Sacco della posta."""
    d.polygon([(5, 11), (25, 11), (29, 20), (28, 30), (3, 30), (2, 20)], fill='#d8b98a', outline=INK)
    d.line((5, 13, 4, 27), fill='#f0d8ac'); d.line((26, 15, 27, 28), fill='#b08f62'); d.line((3, 29, 28, 29), fill='#b08f62')
    d.rectangle((6, 9, 24, 12), fill='#f0d8ac', outline=INK)
    letter(d, 7, 4); letter(d, 13, 2, '#ffe2a8'); letter(d, 17, 5); d.line((7, 10, 23, 10), fill='#8a6a48')
    d.rectangle((10, 18, 20, 25), fill=PLUM, outline=INK); d.line([(11, 19), (15, 22), (19, 19)], fill=ORANGE_L)


@lime(3, 2)
def form_table(d):
    """Tavolo per compilare i moduli: penna legata, fogli, calamaio e tamponcino."""
    for x in (3, 42): d.rectangle((x, 20, x + 2, 31), fill=WOOD_D, outline=INK)
    box(d, 0, 6, 47, 22, WOOD, WOOD_L, WOOD_D, INK); d.rectangle((1, 18, 46, 21), fill=PLUM); d.line((1, 18, 46, 18), fill=INK)
    for x, y in ((6, 8), (28, 9)):
        d.rectangle((x, y, x + 9, y + 7), fill=PAPER, outline=INK)
        for k in (2, 4): d.line((x + 2, y + k, x + 7, y + k), fill=GREY)
    d.line((18, 13, 21, 9), fill=BLUE); d.line((22, 8, 25, 3), fill=MID); d.rectangle((24, 7, 26, 9), fill=ORANGE, outline=INK)
    d.rectangle((41, 8, 44, 12), fill=BLUE, outline=INK)


@lime(4, 1)
def rope(d):
    """Paletti con la corda, per la fila."""
    for a, b in ((3, 31), (31, 59)): d.line([(a, 3), (a + 8, 6), (a + 14, 7), (b - 8, 6), (b, 3)], fill=RED, width=2)
    for x in (3, 31, 59):
        d.rectangle((x - 1, 2, x + 1, 13), fill=ORANGE_L, outline=INK); d.ellipse((x - 3, 12, x + 3, 15), fill=ORANGE, outline=INK); d.rectangle((x - 1, 0, x + 1, 2), fill=ORANGE_L, outline=INK)


@lime(3, 2)
def bike(d):
    """Bicicletta del postino, con il cestino pieno di lettere."""
    for x in (9, 38):
        d.ellipse((x - 8, 14, x + 8, 30), outline=INK, width=2); d.ellipse((x - 6, 16, x + 6, 28), outline=GREY)
        d.line((x - 5, 22, x + 5, 22), fill=GREY); d.line((x, 17, x, 27), fill=GREY); d.point((x, 22), fill=INK)
    for k in (0, 1): d.line([(9, 22 - k), (16, 12 - k), (32, 12 - k), (22, 23 - k), (9, 22 - k)], fill=RED if k else '#a02c30')
    d.line((16, 12, 22, 23), fill=RED); d.line((31, 8, 38, 22), fill=RED); d.line((30, 8, 37, 22), fill='#a02c30')
    d.line((14, 8, 16, 12), fill=MID); d.rectangle((10, 6, 18, 8), fill='#7a4a30', outline=INK); d.line((28, 6, 33, 7), fill=INK); d.ellipse((20, 21, 24, 25), fill=GREY, outline=INK)
    letter(d, 33, 3); letter(d, 38, 2, '#ffe2a8'); box(d, 32, 7, 46, 15, WOOD_L, CREAM, WOOD, INK)
    for x in (36, 40, 44): d.line((x, 8, x, 14), fill=WOOD)


@lime(1, 1)
def cat(d):
    """Gatto rosso addormentato."""
    d.ellipse((1, 5, 14, 14), fill='#ee9a4a', outline=INK); d.arc((3, 7, 14, 15), 10, 150, fill='#b8642a'); d.line((6, 6, 6, 8), fill='#b8642a'); d.line((9, 6, 9, 8), fill='#b8642a')
    d.polygon([(1, 8), (1, 4), (3, 6), (5, 6), (7, 4), (7, 9), (6, 11), (2, 11)], fill='#f6b066', outline=INK); d.point([(3, 8), (5, 8)], fill=INK); d.point((4, 9), fill=RED)


@lime(4, 3)
def rug(d):
    """Tappeto con la busta."""
    d.rounded_rectangle((0, 0, 63, 45), 5, fill=PLUM, outline=PLUM_D); d.rounded_rectangle((3, 3, 60, 42), 3, outline=ORANGE_L)
    d.rectangle((17, 13, 46, 32), fill=CREAM, outline=PLUM_D); d.line([(18, 14), (31, 24), (32, 24), (45, 14)], fill=PLUM_D); d.line([(18, 31), (27, 21)], fill='#dcc8a4'); d.line([(45, 31), (36, 21)], fill='#dcc8a4')
    d.ellipse((29, 22, 34, 27), fill=RED, outline=PLUM_D)


@lime(1, 2)
def ticket(d):
    """Colonnina dei numeri per la fila."""
    d.rectangle((6, 15, 9, 29), fill=GREY, outline=INK); d.rectangle((3, 28, 12, 31), fill=MID, outline=INK)
    box(d, 2, 2, 13, 16, RED, '#ff9a8a', '#a02c30', INK); d.rectangle((5, 5, 10, 8), fill=PAPER, outline=INK); d.rectangle((6, 13, 9, 19), fill=PAPER, outline=INK); d.line((7, 16, 8, 16), fill=INK)


def protocols():
    r = Room(NAME, 26, 16, 'Ufficio Protocolli', lambda im: tinted(im, (1.33, 1.22, 1.0)), wall_h=3)
    r.VILLAGE = 'whitehat'

    def tiles(x, y):
        a, l = ('#f0dfc2', '#f7ead2') if (x + y) % 2 else ('#e8cfa8', '#f0dcbc')
        return low_tile(lambda d: (d.rectangle((0, 0, 15, 15), fill=a), d.line((0, 0, 15, 0), fill=l), d.line((0, 15, 15, 15), fill='#d8bd94'), d.line((15, 0, 15, 15), fill='#d8bd94')))
    def planks(x, y):
        def draw(d):
            for k in range(4):
                d.rectangle((0, k * 4, 15, k * 4 + 3), fill=('#d49a62', '#cd925a', '#d9a26a', '#c98d56')[(k + y * 3) % 4]); d.line((0, k * 4 + 3, 15, k * 4 + 3), fill='#b57a48')
                if (x + k + y) % 3 == 0: d.line((k * 5 % 16, k * 4, k * 5 % 16, k * 4 + 2), fill='#b57a48')
        return low_tile(draw)
    r.floor(lambda x, y: planks(x, y) if (x >= 8 and y <= 7) or x >= 18 else tiles(x, y))
    def strip(x0, y0, x1, y1, c, layer='floor'): r.paint(layer, x0, y0, Image.new('RGBA', (x1 - x0, y1 - y0), c))
    strip(8 * T - 6, 3 * T, 8 * T, 8 * T, WOOD_D); strip(8 * T - 6, 8 * T, 18 * T, 8 * T + 6, WOOD_D); strip(18 * T - 6, 8 * T, 18 * T, 15 * T, WOOD_D)
    # zoccolo bordeaux e fascia arancione, come sulla facciata
    strip(T, 3 * T - 36, 25 * T, 3 * T - 3, PLUM, 'walls'); strip(T, 3 * T - 42, 25 * T, 3 * T - 36, ORANGE, 'walls'); strip(T, 3 * T - 45, 25 * T, 3 * T - 42, INK, 'walls'); strip(T, 3 * T - 3, 25 * T, 3 * T, INK, 'walls')
    for x in range(T + 24, 25 * T, T): strip(x, 3 * T - 33, x + 3, 3 * T - 3, PLUM_D, 'walls')
    r.shade(3)

    def back(im, x, y):
        """Mobile contro la parete di fondo: tutto sotto i personaggi, collisione dalla parete."""
        x0, _, x1, y1 = im.getbbox(); px, py = round(x * T - im.width / 2) // 3 * 3, round(y * T) - im.height
        r.put(im, x, y, low=4); r.wall(px + x0 + 3, 3 * T, x1 - x0 - 6, py + y1 - 3 * T - 3)

    # dietro il banco: casellario, scaffale dei pacchi
    back(pigeonholes(), 13, 4.4)
    back(parcel_shelf(), 21.3, 4.4)
    base = 8 * T + 36                                                       # Rita sta nella fila di tile sopra il banco
    r.put(counter_base(), 13, base / T, low=1, hit=36); r.paint('above', round(8.5 * T), base - 96, counter_glass())
    r.hang(counter_sign(), 8.5, .0, 'above')
    r.activities.append(('wh_protocols', 13 * T, base + 21))

    # sala: finestre, mappa delle consegne, francobolli, orologio, divano
    r.hang(mi(4, 24, 3, 2).crop((18, 18, 126, 96)), 2.2, .35); r.hang(mi(10, 66, 2, 2).crop((0, 24, 96, 90)), 4.55, .45); r.hang(mi(13, 38, 2, 2).crop((0, 21, 96, 90)), 6.6, .45)
    back(mi(14, 59, 1, 3), 1.6, 3.6)
    r.put(mi(8, 18, 2, 2), 4.2, 4.6, low=2, hit=66)
    for x in (3.75, 4.7): r.seat(x, 4.25)
    r.put(form_table(), 4.2, 8.2, hit=60)
    r.put(post('Big_Blue_Mailbox'), 1.7, 11, hit=39); r.put(post('Red_Mailbox_2_Front'), 1.7, 12.6, hit=(24, 18))
    r.put(mi(13, 44, 2, 2).crop((12, 0, 90, 90)), 1.9, 14.9, hit=(36, 30))
    r.put(rope(), 8.7, 10.9, hit=(171, 15)); r.put(ticket(), 6, 11.4, low=1, hit=(27, 15))
    r.paint('rugs', 11 * T, 11 * T - 9, rug())
    r.put(mi(12, 45, 1, 2), 9.6, 14.95, hit=(24, 24)); r.put(mi(12, 45, 1, 2), 16.4, 14.95, hit=(24, 24))

    # reparto pacchi
    r.put(conveyor(), 22.5, 8, hit=45)
    r.put(sack(), 24, 10.6, hit=48); r.put(sack(), 22.7, 10.9, hit=48)
    r.put(on(Image.new('RGBA', (96, 96)), ('Multiple_Packages_1', 1, 32)), 23.9, 14.8, low=1, hit=57)
    r.put(cat(), 22.4, 14.75, hit=(33, 18))
    r.put(bike(), 19.6, 14.8, hit=(120, 24))

    r.way_out(12); r.exits[-1] = (*r.exits[-1][:5], 'whitehat', f'from_{NAME}')

    def sign(id, x, y, text): r.extras.append(('interactive', dict(name=id, type='sign', x=round(x * T), y=round(y * T), point=True), dict(id=id, text=text)))
    sign('protocols_rules', 4.2, 8.45, 'Come si spedisce: 1. scrivi il destinatario; 2. scrivi il mittente; 3. chiudi bene la busta; 4. per le cose importanti chiedi la ricevuta.')
    sign('protocols_map', 6.4, 3.5, 'Mappa delle consegne. Una lettera può fare strade diverse, ma se l’indirizzo è giusto arriva sempre.')

    r.npc('Rita', 9.95, 7.98, sprite='npc_wh_impiegata', gender='f', dir='down', story=True,
          lines='Buongiorno! Per spedire servono un indirizzo, un mittente e una busta ben chiusa.|Anche i computer si scrivono così: prima si salutano, poi si mandano la posta. Prova allo sportello due!')
    r.npc('Gildo', 18, 6, sprite='npc_wh_smistatore', gender='m', dir='left', story=True, wander=900, sit=False,
          lines='Ogni lettera ha la sua casella. Se tutti seguono le stesse regole, non si perde niente.|Un pacco troppo grande? Lo divido in tanti pacchetti numerati, così chi li riceve li rimette in ordine.')
    r.npc('Palma', 7, 6.6, sprite='npc_wh_signora', gender='f', dir='down', hp=3, wander=900, sit=False,
          lines='Spedisco una torta a mia nipote. Con la ricevuta, così so che è arrivata!|Una cartolina la può leggere chiunque. Per i segreti io uso la busta chiusa.',
          angry='Un po’ di educazione, per favore!', tip='Sui siti dove scrivi dati personali controlla che ci sia https: è la busta chiusa.')
    r.npc('Renzo', 18.8, 11, sprite='npc_wh_spedizioniere', gender='m', dir='down', hp=3, wander=900, sit=False,
          lines='Carico, scarico, riparto. Senza l’indirizzo giusto girerei a vuoto tutto il giorno.|Quel gatto dorme tra i pacchi da stamattina. Qualcuno lo starà cercando…',
          angry='Attento, c’è scritto fragile!', tip='Se un messaggio dice che un pacco è bloccato e chiede soldi, controlla sul sito vero del corriere.')
    return r


if __name__ == '__main__':
    protocols().write('--force' in sys.argv)
