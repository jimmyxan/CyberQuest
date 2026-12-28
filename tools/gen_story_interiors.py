#!/usr/bin/env python3
"""Genera gli interni della storia (docs/storia.md), uno alla volta:

  home   house_wh_home   casa del protagonista (White Hat): qui comincia il gioco
  lab    house_wh_lab    Laboratorio Ozymandias, sotto la torre dell'orologio (White Hat), con il Varco
  base   house_bh_base   base criminale di Trevor (Black Hat), con il Varco dietro il cancello

White Hat: Modern Interiors free e arredi disegnati da noi (grana 3 px). Black Hat: Cyberpunk City (grana 1 px).
Dopo la prima generazione la fonte e' il .tmx: senza --force non lo sovrascrive (con --force ne salva una copia .bak).
Uso: python3 tools/gen_story_interiors.py home|lab|base [--force]
"""
import sys
from PIL import Image, ImageDraw
import cyberlab_art as cl
import gen_blackhat_interiors as bh
import varco_art
from gen_house_wh_password import computer, plank, rug
from gen_redhat_interiors import Room, T, low_tile, mi, tinted
from hq_art import text
from own_art import lime, box, L_INK as INK, L_WHITE as WHITE, L_GREY as GREY, L_MID as MID, L_BLUE as BLUE, L_BLUE_L as BLUE_L

VARCO = lambda x, y: ('interactive', dict(name='varco', type='varco', x=round(x * T), y=round(y * T), point=True), dict(id='varco'))


@lime(3, 3)
def bed(d):
    """Letto matrimoniale visto di fronte, con la coperta azzurra."""
    box(d, 2, 2, 45, 14, '#b07a48', '#dca56a', '#7f5230', INK)
    box(d, 3, 10, 44, 45, '#f4f6fb', '#ffffff', GREY, INK)
    for x in (6, 25): box(d, x, 12, x + 16, 20, WHITE, '#ffffff', '#cfd6e6', INK)
    box(d, 3, 23, 44, 45, BLUE, BLUE_L, '#34568c', INK); d.rectangle((4, 24, 43, 27), fill='#dfeaf8')
    for x in range(9, 42, 8): d.line((x, 30, x, 43), fill='#5f8fcc')


@lime(6, 2)
def lab_sign(d):
    """Targa del laboratorio, sulla parete."""
    box(d, 2, 5, 93, 25, '#1f2c48', '#4d6da8', '#121a2c', INK); d.rectangle((5, 8, 90, 22), outline='#38a4f0')
    text(d, 28, 10, 'OZYMANDIAS', '#e8ffff'); text(d, 30, 16, 'LABORATORY', '#7ce8ff')
    d.ellipse((9, 9, 21, 21), outline='#ffc84a'); d.line((15, 15, 15, 11), fill='#ffc84a'); d.line((15, 15, 18, 15), fill='#ffc84a')


def home():
    r = Room('house_wh_home', 14, 11, 'Casa tua', lambda im: im, wall_h=3); r.VILLAGE = 'whitehat'
    wood = (plank(0), plank(1)); r.floor(lambda x, y: wood[x % 2]); r.shade(3)
    r.hang(mi(3, 13, 2, 2), 6, .9)                                  # finestra
    for x, y, a in ((1.6, 1, (0, 20, 2, 1)), (10.4, 1, (0, 22, 2, 1))): r.hang(mi(*a), x, y)
    r.paint('rugs', 5 * T, 5 * T + 24, rug(64, 48, '#7fa8d0', '#5b86b4', '#c4dbf0'))
    r.put(bed(), 2.8, 5.9, low=2, hit=100)
    r.put(mi(7, 48, 2, 3), 5.1, 4.2, low=1, hit=24)                 # armadio: cambia l'aspetto
    r.extras.append(('interactive', dict(name='wardrobe', type='wardrobe', x=round(5.1 * T), y=round(4.3 * T), point=True), dict(id='wardrobe')))
    r.put(computer(), 11, 5, low=2, hit=54)
    r.put(mi(1, 72, 3, 2), 3, 9.2, low=2, hit=48)                   # divano
    r.put(mi(10, 44, 2, 3).crop((21, 24, 75, 120)), 12.4, 9.8, hit=(33, 27))
    r.way_out(6); r.exits = [(*e[:5], 'whitehat', e[6]) for e in r.exits]
    r.spawns.append(('bed', round(5.3 * T), round(5.6 * T)))        # il gioco comincia qui
    return r


def lab():
    r = Room('house_wh_lab', 24, 15, 'Laboratorio Ozymandias', lambda im: tinted(im, (.62, .78, 1)), wall_h=3); r.VILLAGE = 'whitehat'
    def tile(c):
        def draw(d):
            d.rectangle((0, 0, 15, 15), fill=c); d.line((0, 15, 15, 15), fill='#a9b7cf'); d.line((15, 0, 15, 15), fill='#a9b7cf'); d.line((0, 0, 14, 0), fill='#eef3fa')
        return low_tile(draw)
    a, b = tile('#d6dfec'), tile('#cbd6e6'); r.floor(lambda x, y: a if (x + y) % 2 else b); r.shade(3)
    # pedana del Varco e cavi che la alimentano
    pad = Image.new('RGBA', (112, 64)); d = ImageDraw.Draw(pad)
    d.rounded_rectangle((0, 0, 111, 63), 8, fill='#4c5272', outline=INK); d.rounded_rectangle((3, 3, 108, 60), 6, outline='#7ce8ff'); d.rounded_rectangle((8, 8, 103, 55), 5, fill='#5d668a')
    for x in range(12, 104, 12): d.line((x, 8, x, 55), fill='#565e80')
    for x in range(6, 106, 10): d.polygon([(x, 57), (x + 4, 57), (x + 2, 59), (x - 2, 59)], fill='#ffc84a')
    r.paint('floor', 12 * T - 168, 4 * T, pad.resize((336, 192), Image.NEAREST))
    cable = Image.new('RGBA', (22 * 16, 16 * 9)); d = ImageDraw.Draw(cable)
    for y, c in ((10, '#3558d6'), (13, '#d9a441')):
        for s in (0, 1):
            pts = [(40, y), (130, y)]
            d.line([(351 - x, yy) if s else (x, yy) for x, yy in pts], fill=INK, width=3); d.line([(351 - x, yy) if s else (x, yy) for x, yy in pts], fill=c)
    r.paint('floor', T, 3 * T + 24, cable.resize((cable.width * 3, cable.height * 3), Image.NEAREST).crop((0, 0, 22 * T, 10 * T)))
    r.paint('floor', 12 * T - 168, 4 * T, pad.resize((336, 192), Image.NEAREST))
    r.hang(lab_sign(), 9, .2)
    r.put(varco_art.varco48(), 12, 7, low=1, hit=(132, 42)); r.extras.append(VARCO(12, 7.15))
    r.extras.append(('objects', dict(name='varco', type='anim', x=round(10.5 * T) // T * T, y=3 * T, width=4 * T, height=3 * T), dict(kind='holo')))
    # postazioni
    r.put(cl.analyst_desk(), 3.6, 5.6, low=2, hit=45); r.put(cl.workbench(), 20.2, 5.6, low=2, hit=45)
    r.put(cl.bookcase(), 3.4, 10.6, low=1, hit=30); r.put(cl.coffee_bar(), 20.4, 10.6, low=1, hit=30)
    for x in (1.8, 22.2): r.put(mi(10, 44, 2, 3).crop((21, 24, 75, 120)), x, 13.8, hit=(33, 27))
    r.way_out(11); r.exits = [(*e[:5], 'whitehat', e[6]) for e in r.exits]
    r.spawns.append(('varco', 12 * T, round(8.2 * T)))
    r.npc('Ada', 14.6, 8.1, sprite='npc_assistente', gender='f', dir='left', story=True, lines='Le sfide sono segnate sulla mappa del telefono.|Se ti blocchi, chiedi alla mia assistente: ha il mio nome e risponde sempre.', done='Il Varco è acceso e ti aspetta.|Segna tutto nell’Enciclopedia: sarà quella ad aiutarci.')
    r.npc('Claudio', 5.2, 7.2, sprite='npc_claudio', gender='m', dir='right', story=True, lines='Sono davvero preoccupato per questi continui attacchi DoS e tentativi di phishing.|Vai a parlare con Ada.', tasks='DoS, phishing… ogni giorno ne arriva uno nuovo.|Meno male che ti stai allenando.', done='Il Varco regge. Adesso tocca a te.')
    r.npc('Alessandro', 18.4, 7.2, sprite='npc_alessandro', gender='m', dir='left', story=True, lines='Non mi piacciono questi malware che si stanno sviluppando.|Sbrigati, vai a parlare con Ada!', tasks='Allenati bene: i malware non aspettano.', done='Qualunque cosa trovi là fuori, segnala nell’Enciclopedia.')
    r.npc('Valerio', 9.2, 11, sprite='npc_valerio', gender='m', dir='right', story=True, lines='Ieri hanno tentato di attaccare il server.|Devi assolutamente parlare con Ada.', tasks='Sto rinforzando il server. Tu pensa alle sfide.', done='Il server è al sicuro. Per ora.')
    return r


def base():
    own = bh.own_art.DRAW; own.update(varco32=varco_art.varco32, bars=varco_art.bars)
    r = bh.Room('house_bh_base', 21, 14, 'Base criminale'); W, H = r.W, r.H
    bh.shell(r, floor_kind=(3, 1), wall_block=(2, 1), exit_x=9, exit_w=3)
    bh.paint_floor(r, bh.region(W, H, [(x, y) for x in range(8, 13) for y in range(3, 8)]), (2, 0))
    bh.paint_floor(r, bh.region(W, H, [(x, y) for x in range(14, 20) for y in range(8, 12)]), (4, 2))
    # pareti
    for n, x, y in (('cam_wall_l', 1, 1), ('neon_kanji', 2, 1), ('pipes_wall', 3, 1), ('neon_kanji_c', 13, 1), ('neon_wall_a', 15, 1), ('cam_wall_r', 19, 1)): r.put(n, x, y, wall=True)
    r.anim('neon', 2, 1, 1, 2); r.anim('neon', 13, 1, 1, 2); r.anim('neon', 15, 1, 2, 2)
    # il Varco sotto sequestro: rack ai lati, cancello davanti
    r.put('varco32', 9, 3); r.anim('holo', 9, 3, 3, 2); r.extras.append(VARCO(10.5, 6.1))
    for x, a, b in ((7, 'rack_tall_a', 'rack_led_a'), (13, 'rack_tall_b', 'rack_led_b')):
        r.put(a, x, 4); r.put(b, x, 6)
        for y in range(3, 8): r.solid[y][x] = True
    r.put('bars', 8, 6, block=False); r.extras.append(('objects', dict(name='cancello', type='gate', x=8 * T, y=6 * T, width=5 * T, height=2 * T), dict(layers='furniture,above')))
    # refurtiva, officina, salottino di Trevor
    for n, x, y in (('rack_pair_a', 1, 3), ('rack_pair_c', 3, 3), ('bench_robot', 14, 3), ('wall_monitor', 17, 3)): r.put(n, x, y, top_above=False)
    r.anim('holo', 17, 3, 2, 2)
    for n, x, y in (('crate_open', 1, 7), ('crate_tools', 2, 7), ('pc_towers', 1, 8), ('crate_open', 1, 11), ('crate_tools', 2, 11), ('drone_parked', 3, 11), ('bin_recycle', 19, 11)): r.put(n, x, y)
    r.put('table_green', 16, 9); r.put('armchair_pink', 15, 10); r.put('armchair_blue', 18, 10); r.put('vending_yellow', 19, 6); r.put('drone_pad', 4, 8); r.anim('holo', 4, 8, 2, 2)
    r.npc('Trevor', 14.5, 8.7, 'npc_trevor', 'm', 'I lavoretti sono segnati sul telefono. Muoviti.|La tua macchina resta dietro il cancello finché non ho visto i risultati.', done='Un patto è un patto. La macchina è tua: sparisci.', story=True, dir='left')
    r.npc('Spina', 5.5, 7.4, 'npc_sally', 'f', 'Trevor non si fida di nessuno. Fa bene.|Qui dentro ogni computer è rubato. Il mio aveva ancora la password scritta sotto.', dir='right',
          angry='Sei nella base sbagliata per fare a botte!', tip='Non scrivere mai le password su un foglietto: chi ruba il computer ruba anche quelle.')
    r.npc('Volt', 16.5, 7.3, 'npc_mg_custode', 'm', 'Una macchina che va nel tempo… E io che credevo di averle rubate tutte.|Il cancello? Una chiave sola, ce l’ha Trevor.', dir='left',
          angry='Ehi! Lo dico a Trevor!', tip='Chi ha una chiave sola la tiene d’occhio: vale anche per gli account da amministratore.')
    r.spawns += [('default', round(10.5 * T), 12 * T + 10), ('varco', round(10.5 * T), round(8.7 * T))]
    r.exits.append(('exit_bh_base', 9, 13, 3, 1, 'blackhat', 'from_house_bh_base'))
    return r


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(args) != 1 or args[0] not in ('home', 'lab', 'base'): sys.exit(__doc__)
    globals()[args[0]]().write('--force' in sys.argv)
