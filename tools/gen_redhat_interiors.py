#!/usr/bin/env python3
"""Genera gli interni di Red Hat, uno alla volta (il laboratorio cyber ha il suo script, gen_house_rh_cyberlab.py).

  depot      house_rh_serverdepot   deposito server, con rh_incident sul banco di controllo
  hospital   house_rh_hospital      ospedale: accettazione, sala d'attesa e reparto

Pareti, divano, piante e scatole: Modern Interiors free; barelle: Modern Exteriors; rack: Cyberpunk City a x1, come
nel laboratorio; il resto e' disegnato da noi (own_art.RED_HAT). CLAUDE.md §7.3.

Scrive maps/<nome>.tmx e .tmj, assets/tilesets/<nome>_props.png e maps/tilesets/<nome>_props.tsx. Dopo la prima
generazione la fonte e' il .tmx: senza --force non lo sovrascrive (con --force ne salva prima una copia .bak).
Uso: python3 tools/gen_redhat_interiors.py depot|hospital [--force]
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
import own_art
from gen_blackhat_interiors import Room as BaseRoom

ROOT, T = Path(__file__).resolve().parent.parent, 48
MI = ROOT / 'Modern tiles_Free/Interiors_free/48x48'
STRETCHER = 'modernexteriors-win/Modern_Exteriors_48x48/ME_Theme_Sorter_48x48/12_Hotel_and_Hospital_Singles_48x48/ME_Singles_Hotel_and_Hospital_48x48_Stretcher_{}.png'
_sheets = {}


def sheet(path):
    if path not in _sheets: _sheets[path] = Image.open(path).convert('RGBA')
    return _sheets[path]


def cut(path, x, y, w=1, h=1):
    return sheet(path).crop((x * T, y * T, (x + w) * T, (y + h) * T))


rb = lambda *a: cut(MI / 'Room_Builder_free_48x48.png', *a)
mi = lambda *a: cut(MI / 'Interiors_free_48x48.png', *a)
cyber = lambda *a: cut(ROOT / 'Cyberpunk City-5/tile-B-02.png', *a)
art = lambda name: own_art.DRAW[name]()


def stretcher(kind):
    im = sheet(ROOT / STRETCHER.format(kind))
    return im.crop(im.getbbox())


def tinted(im, k):
    """Colori moltiplicati per k = (r, g, b); restano il contorno scuro e il bordo bianco."""
    out = im.copy(); px = out.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if 260 < r + g + b < 735: px[x, y] = tuple(min(255, round(c * f)) for c, f in zip((r, g, b), k)) + (a,)
    return out


class Room(BaseRoom):
    """Stanza disegnata in pixel, un'immagine per livello; celle solide da 48 px."""
    LAYERS = ('floor', 'rugs', 'walls', 'furniture', 'above')
    VILLAGE, SCALE, VIEW = 'redhat', 48, 720

    def __init__(self, name, w, h, title, wall, wall_h=2):
        self.name, self.W, self.H, self.title = name, w, h, title
        self.img = {n: Image.new('RGBA', (w * T, h * T)) for n in self.LAYERS}
        self.solid = [[False] * w for _ in range(h)]
        self.spawns, self.npcs, self.activities, self.terminals, self.exits, self.extras = [], [], [], [], [], []
        # parete di fondo alta wall_h tile e bordo sottile della stanza
        for x in range(1, w - 1):
            c = 0 if x == 1 else 2 if x == w - 2 else 1
            for y in range(wall_h):
                self.paint('walls', x * T, y * T, wall(rb(7 + c, 17) if y == 0 else rb(7 + c, 18) if y == wall_h - 1 else rb(4 + c, 17)))
        for y in range(h):
            r = 1 if y == 0 else 3 if y == h - 1 else 2
            self.paint('walls', 0, y * T, rb(11, r)); self.paint('walls', (w - 1) * T, y * T, rb(13, r))
        for x in range(1, w - 1): self.paint('walls', x * T, (h - 1) * T, rb(12, 3))
        self.block(0, 0, w, wall_h); self.block(0, 0, 1, h); self.block(w - 1, 0, 1, h); self.block(0, h - 1, w, 1)

    @property
    def cells(self):
        return {n: [[im.crop((x * T, y * T, x * T + T, y * T + T)) for x in range(self.W)] for y in range(self.H)]
                for n, im in self.img.items()}

    def paint(self, layer, x, y, im):
        pad = Image.new('RGBA', self.img[layer].size); pad.paste(im, (round(x), round(y))); self.img[layer].alpha_composite(pad)

    def block(self, x, y, w=1, h=1):
        for j in range(y, y + h):
            for i in range(x, x + w): self.solid[j][i] = True

    def put(self, im, x, y, solid=None, low=1, hit=None, cut=None):
        """Mobile con il centro in x e la base in y, in tile. Le ultime `low` righe di tile stanno sotto i personaggi, quelle
        sopra vanno in `above`: ci si passa dietro. Collisione: solid = (x, y, w, h) in tile, oppure hit = altezza in px dal
        basso del disegno, larga quanto lui, o (larghezza, altezza): aderente al mobile.
        cut = px dal basso del disegno che stanno sotto i personaggi, al posto di `low`. Con cut = 51 e hit di almeno 51 chi sta
        davanti al mobile non ne viene coperto e chi sta dietro non ci cammina sopra (a 48 la figura e' alta 66-70 px)."""
        px, py = round(x * T - im.width / 2) // 3 * 3, round(y * T) - im.height
        layer = Image.new('RGBA', self.img['floor'].size); layer.paste(im, (px, py))
        split = (-(-round(y * T) // T) - low) * T if cut is None else py + im.getbbox()[3] - cut
        self.img['furniture'].alpha_composite(layer.crop((0, split, *layer.size)), (0, split))
        if split > 0: self.img['above'].alpha_composite(layer.crop((0, 0, layer.width, split)))
        if solid: self.block(*solid)
        if hit:
            x0, _, x1, y1 = im.getbbox()
            w, h = hit if isinstance(hit, tuple) else (x1 - x0 - 6, hit)
            self.wall(px + (x0 + x1 - w) // 2, py + y1 - h, w, h - 3)

    def wall(self, x, y, w, h):
        """Collisione in px."""
        self.extras.append(('collisions', dict(x=x, y=y, width=w, height=h), {}))

    def hang(self, im, x, y, layer='walls'):
        """Sulla parete, con l'angolo in (x, y) in tile."""
        self.paint(layer, round(x * T) // 3 * 3, round(y * T) // 3 * 3, im)

    def floor(self, tile):
        for y in range(self.H - 1):
            for x in range(1, self.W - 1): self.paint('floor', x * T, y * T, tile(x, y))

    def shade(self, wall_h):
        """Ombra della parete sul pavimento."""
        d = Image.new('RGBA', ((self.W - 2) * T, 12), (40, 42, 70, 60)); self.paint('floor', T, wall_h * T, d)

    def way_out(self, x):
        """Zerbino, uscita e arrivo in basso, largo due tile da x."""
        y = self.H - 2
        self.paint('rugs', x * T, y * T, mi(13, 21, 2, 1))
        self.spawns.append(('default', (x + 1) * T, y * T + 20))
        self.exits.append(('exit', x, y + 28 / T, 2, 20 / T, 'redhat', f'from_{self.name}'))

    def npc(self, name, x, y, **props): self.npcs.append((name, round(x * T), round(y * T), props))

    def seat(self, x, y, dir='down'):
        self.extras.append(('objects', dict(name='seat', type='seat', x=round(x * T), y=round(y * T), point=True), dict(dir=dir)))


def low_tile(draw):
    """Tile di pavimento disegnata a 16 px e ingrandita x3."""
    im = Image.new('RGBA', (16, 16)); draw(ImageDraw.Draw(im))
    return im.resize((T, T), Image.NEAREST)


def depot():
    r = Room('house_rh_serverdepot', 22, 14, 'Deposito server', lambda im: tinted(im, (.80, .84, .92)), wall_h=3)

    def panel(base, light, seam, holes=None):
        def draw(d):
            d.rectangle((0, 0, 15, 15), fill=base); d.line((0, 0, 15, 0), fill=light); d.line((0, 0, 0, 15), fill=light)
            d.line((0, 15, 15, 15), fill=seam); d.line((15, 0, 15, 15), fill=seam)
            d.point([(2, 2), (13, 2), (2, 13), (13, 13)], fill=seam)
            if holes:
                for y in range(4, 13, 2):
                    for x in range(4, 13, 2): d.point((x, y), fill=holes)
        return low_tile(draw)
    plain, cold = panel('#8a90a8', '#959bb2', '#787d95'), panel('#7f8fae', '#8c9cba', '#6d7b99', '#4a5a7c')
    aisle = panel('#9aa0b4', '#a5abbe', '#878ca2')
    r.floor(lambda x, y: aisle if 9 <= x <= 12 else cold if y in (5, 9) and x not in (1, 20) else plain)
    r.shade(3)
    stripe = Image.new('RGBA', (2, 16))                              # bordo giallo e nero della corsia centrale
    for y in range(16): ImageDraw.Draw(stripe).line((0, y, 1, y), fill='#e0b040' if y // 4 % 2 else '#3a3a50')
    stripe = stripe.resize((6, T), Image.NEAREST)
    for y in range(5, 12):
        r.paint('floor', 9 * T, y * T, stripe); r.paint('floor', 13 * T - 6, y * T, stripe)

    # parete di fondo e banco di controllo
    r.hang(art('soc_screen'), 8, .75, 'above')
    r.extras.append(('objects', dict(name='soc_screen', type='anim', x=8 * T, y=0, width=6 * T, height=3 * T), dict(kind='neon')))
    r.put(art('soc_console'), 11, 5, solid=(9, 3, 4, 2), low=2)
    r.activities.append(('rh_incident', 11 * T, 5 * T + 12))
    r.hang(art('extinguisher'), 14.5, 1.75)
    r.hang(art('wall_clock'), 6.6, 1)

    # file di rack: contro la parete, poi due per lato
    racks = [cyber(6, 0, 1, 2), cyber(7, 0, 1, 2), cyber(8, 0, 1, 2), cyber(9, 0, 1, 2), cyber(4, 6, 1, 2), cyber(0, 8, 1, 2), cyber(1, 8, 1, 2)]
    def bank(x0, n, base, order, low=1):
        for i in range(n): r.put(racks[order[i % len(order)]], x0 + i + .5, base, low=low)
        r.block(x0, base - 1, n, 1)
    bank(1, 5, 4, (0, 1, 2, 4, 3), low=2)
    bank(16, 3, 4, (4, 2, 3), low=2)
    bank(2, 6, 8, (0, 1, 2, 3, 0, 1)); bank(14, 6, 8, (2, 0, 1, 3, 0, 1))
    bank(2, 6, 12 - 1, (5, 6, 3, 0, 1, 4)); bank(14, 6, 12 - 1, (0, 1, 4, 5, 6, 2))
    r.put(art('cooler'), 20, 4, solid=(19, 3, 2, 1), low=2)
    box = mi(11, 10, 1, 2).crop((3, 30, 45, 69))
    r.put(box, 1.5, 12.9); r.put(box, 2.5, 12.9); r.put(box, 2, 12.3); r.block(1, 12, 2, 1)      # scatole di ricambi
    r.put(cyber(6, 12, 2, 2), 19.9, 13, solid=(19, 12, 2, 1))                                                # gruppo di continuità
    r.way_out(10)
    r.npc('Teo', 13.6, 5.6, sprite='npc_tecnico', gender='m', dir='left', hp=3,
          lines='Benvenuto al deposito. Qui fa sempre freddo: i server, se si scaldano, si spengono.|Dal banco di controllo in fondo si vede tutta la rete. Se scatta l’allarme, si lavora da lì.',
          angry='Attento! Se cado su un rack si ferma mezzo campo!',
          tip='Dai un nome chiaro a ogni server: durante un incidente devi trovare subito quello giusto.')
    return r


def hospital():
    r = Room('house_rh_hospital', 30, 17, 'Ospedale', lambda im: tinted(im, (1.24, 1.27, 1.19)))

    def tile(a, b, seam):
        return low_tile(lambda d: (d.rectangle((0, 0, 15, 15), fill=a), d.rectangle((0, 0, 7, 7), fill=b), d.rectangle((8, 8, 15, 15), fill=b),
                                   d.line((0, 15, 15, 15), fill=seam), d.line((15, 0, 15, 15), fill=seam)))
    lobby, ward = tile('#d3dae4', '#dbe1ea', '#c3cbd8'), tile('#c3dcdf', '#cce3e5', '#b0ccd1')
    r.floor(lambda x, y: ward if x > 14 or (x == 14 and y > 8) else lobby)
    r.shade(2)
    # righe colorate sul pavimento: blu verso il reparto, rossa verso l'accettazione
    def line(x0, y0, x1, y1, c):
        r.paint('floor', x0, y0, Image.new('RGBA', (x1 - x0, y1 - y0), c))
    blue, red, y = '#5f94dc', '#dc7a70', 11 * T + 21
    line(7 * T + 9, y, 7 * T + 18, 15 * T, blue); line(7 * T + 9, y, 25 * T, y + 9, blue)
    line(6 * T + 9, 5 * T + 18, 6 * T + 18, 15 * T, red)
    tip = Image.new('RGBA', (9, 9)); ImageDraw.Draw(tip).polygon([(0, 0), (4, 4), (0, 8)], fill=blue)
    r.paint('floor', 25 * T, y - 9, tip.resize((27, 27), Image.NEAREST))

    # accettazione
    r.hang(art('hospital_cross'), 3.5, .75); r.hang(art('wall_clock'), 5.7, .9)
    r.put(art('medicine'), 2, 2.75, low=2, hit=39)
    r.put(art('hospital_desk'), 4.5, 4.75, hit=33)    # abbastanza vicino da parlarci da davanti (REACH)
    r.npc('Dario', 4.2, 3.9, sprite='npc_accettazione', gender='m', dir='down', story=True,
          lines='Buongiorno, accettazione. Si ricordi la mascherina, se ha la tosse.|L’anno scorso un ransomware ci ha bloccato i computer per due giorni. Abbiamo lavorato con carta e penna.|Oggi facciamo una copia dei dati ogni notte e la teniamo scollegata dalla rete.')
    r.extras.append(('interactive', dict(name='hospital_notice', type='sign', x=round(7.6 * T), y=2 * T + 12, point=True), dict(id='hospital_notice',
                     text='Se i computer si bloccano: 1. non spegnere e non pagare; 2. stacca il cavo di rete; 3. chiama il laboratorio cyber; 4. continua con i moduli di carta.')))
    r.hang(mi(0, 41, 2, 1).crop((9, 0, 87, 42)), 6.75, .8)             # bacheca
    r.put(mi(1, 72, 3, 2), 9.9, 3.05, low=2, hit=48)
    r.hang(art('queue_display'), 8.65, .42, 'above')
    r.extras.append(('objects', dict(name='queue_display', type='anim', x=8 * T, y=0, width=4 * T, height=T), dict(kind='neon')))
    r.put(art('snack_machine'), 12.3, 3, low=2, hit=42); r.put(art('water_cooler'), 13.45, 3, low=2, hit=42)

    # sala d'attesa: panche sotto chi ci sta seduto, angolo dei bambini
    for x, base in ((2.7, 8.1), (10.7, 8.1), (2.7, 11.1)):
        r.put(art('waiting_seats'), x, base, low=2, hit=60)
        for dx in (-1, 0, 1): r.seat(x + dx, base - .05)
    r.put(art('magazines'), 10.6, 5.5, hit=33)
    r.paint('rugs', 9 * T + 24, 12 * T + 24, art('play_mat'))
    r.put(art('toys'), 12.4, 14.9, hit=24)
    r.put(mi(13, 44, 2, 2).crop((12, 0, 90, 90)), 1.85, 15.95, hit=(36, 30))
    r.put(mi(12, 45, 1, 2), 4.7, 15.95, hit=(24, 24))

    # parete tra sala d'attesa e reparto: si passa in basso
    n = 7
    cap = Image.new('RGBA', (30, n * T), '#3a3a50'); cap.paste('#fafafa', (3, 0, 27, n * T - 3))
    r.paint('above', 14 * T + 9, 0, cap)
    face = tinted(rb(8, 17), (1.24, 1.27, 1.19)).crop((9, 18, 33, T)); low = tinted(rb(8, 18), (1.24, 1.27, 1.19)).crop((9, 0, 33, T))
    end = Image.new('RGBA', (30, 78), '#3a3a50'); end.paste(face, (3, 0)); end.paste(low, (3, 30))
    r.paint('furniture', 14 * T + 9, n * T, end)
    r.wall(14 * T + 9, 2 * T, 30, n * T - 21)

    # reparto: quattro letti, ognuno con monitor e flebo
    r.hang(art('xray'), 16.6, .7); r.hang(mi(7, 28, 2, 2).crop((3, 24, 93, 87)), 19.4, .5)
    r.hang(mi(7, 28, 2, 2).crop((3, 24, 93, 87)), 25.2, .5); r.hang(art('hospital_cross'), 22.8, .75)
    for i, who in enumerate(('Injured_16', '5', 'Injured_14', 'Injured_18')):
        x = 15 + 3 * i
        r.put(stretcher(who), x + .85, 4.05, low=3, hit=93); r.put(art('vitals'), x + 2, 3.2, low=3, hit=(30, 54))
        if who != '5': r.put(art('drip'), x + 2, 4, low=2, hit=(24, 30))
        if i < 3: r.hang(art('curtain'), x + 2.5, 1.1, 'furniture'); r.wall(round((x + 2.5) * T) + 12, 2 * T, 24, 84)
    r.put(art('medicine'), 28, 2.75, low=2, hit=39)
    # postazione delle infermiere, sala visite, corridoio
    r.put(art('nurse_station'), 25, 8, hit=48); r.put(art('med_cart'), 28, 8, hit=36)
    r.put(stretcher('Injured_5'), 18.6, 8.9, hit=45); r.put(art('surgery_lamp'), 20.2, 9); r.wall(round(20.2 * T) + 15, 9 * T - 15, 30, 12); r.put(art('vitals'), 17, 8.9, hit=(27, 18))
    r.put(stretcher('2'), 27, 15.9, hit=45)
    for x in (16, 17.2): r.put(art('wheelchair'), x, 16, hit=48)
    r.put(mi(10, 44, 2, 3).crop((21, 24, 75, 120)), 22.5, 15.95, hit=(33, 27))
    r.way_out(6)

    r.npc('Dottor Conti', 18.5, 10.3, sprite='npc_dottore', gender='m', dir='up', story=True, wander=900, sit=False,
          lines='Sto facendo il giro dei pazienti. Le loro cartelle sono dati delicati: le apre solo chi li cura.|Quando mi alzo dal computer blocco sempre lo schermo. Anche per un minuto.')
    r.npc('Marta', 23, 9.6, sprite='npc_infermiera', gender='f', dir='down', story=True, wander=900, sit=False,
          lines='Scusi, vado di fretta: giro delle medicine!|Ognuna di noi ha il suo accesso al computer. Se condividi la password, non si sa più chi ha fatto cosa.')
    r.npc('Sofia', 11, 10.4, sprite='npc_infermiera3', gender='f', dir='left', story=True, wander=900, sit=False,
          lines='Ha bisogno di aiuto? L’accettazione è in alto a sinistra, il reparto a destra.|Ieri ho trovato una chiavetta USB nel corridoio. Non l’ho collegata: l’ho portata ai tecnici.')
    r.npc('Lucia', 24, 11.8, sprite='npc_infermiera2', gender='f', dir='left', story=True, wander=1200, sit=False,
          lines='Porto questi esami in accettazione e torno.|Prima di stampare una cartella controllo il nome due volte. Un foglio sbagliato è già una fuga di dati.')
    r.npc('Adele', 8, 9.4, sprite='npc_nonna', gender='f', dir='down', story=True, wander=500,
          lines='Aspetto l’esito degli esami.|Mi ha scritto uno che diceva di essere l’ospedale e voleva la mia password. Gli ho risposto di aspettare in fila, come me!')
    r.npc('Milo', 7.9, 6.6, sprite='npc_corridore', gender='m', dir='down', hp=3, wander=700, sit=False,
          lines='Caviglia storta. Correvo guardando il telefono.|Il codice del mio esame arriva solo sull’app ufficiale: i messaggi con i link non li apro.',
          angry='Ahi! Sono già qui per farmi curare!', tip='Un ospedale non chiede mai la password per messaggio.')
    return r


ROOMS = {'depot': depot, 'hospital': hospital}

if __name__ == '__main__':
    names = [a for a in sys.argv[1:] if a in ROOMS]
    if not names: sys.exit(__doc__)
    for n in names: ROOMS[n]().write('--force' in sys.argv)
