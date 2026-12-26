#!/usr/bin/env python3
"""Genera l'interno del laboratorio cyber di Red Hat (house_rh_cyberlab): isola con l'ologramma dei pacchetti (qui parte
rh_packets), camera isolata per i malware dietro il vetro, lavagna dell'indagine, banco di smontaggio, honeypot e angolo relax.

Arredi disegnati da noi (cyberlab_art.py); pareti e zerbino: Modern Interiors free, ricolorate.
Scrive maps/house_rh_cyberlab.tmx e .tmj, assets/tilesets/house_rh_cyberlab.png e maps/tilesets/house_rh_cyberlab.tsx.
Dopo la prima generazione la fonte e' il .tmx: senza --force non lo sovrascrive (con --force ne salva prima una copia .bak).
Uso: python3 tools/gen_house_rh_cyberlab.py [--force]
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cyberlab_art as art
from gen_redhat_interiors import ROOT, T, Room, low_tile, tinted

NAME = 'house_rh_cyberlab'


class Lab(Room):
    def solid_px(self, x, y, w, h):
        """Collisione in px, grande come il disegno."""
        self.extras.append(('collisions', dict(x=round(x), y=round(y), width=round(w), height=round(h)), {}))

    def stand(self, im, x, y, back=False, seat=False, hit=True):
        """Mobile con il centro in x e la base in y (tile). Chi sta davanti copre una tile sopra la base, quindi l'ultima riga va in
        `furniture` e blocca, larga quanto il disegno; le righe sopra vanno in `above` e ci si passa dietro.
        back = contro la parete: tutto sotto i personaggi e collisione fino alla parete. seat = sotto chi ci sta seduto."""
        px, py = round(x * T - im.width / 2) // 3 * 3, round(y * T) // 3 * 3 - im.height
        x0, y0, x1, y1 = im.getbbox()
        cut = 0 if back or seat else (py + y1 - 1) // T * T
        layer = Image.new('RGBA', self.img['floor'].size); layer.paste(im, (px, py))
        self.img['furniture'].alpha_composite(layer.crop((0, cut, *layer.size)), (0, cut))
        if cut: self.img['above'].alpha_composite(layer.crop((0, 0, layer.width, cut)))
        if hit:
            top = 3 * T if back else py + 18 if seat else max(cut, py + y0)
            low = layer.crop((0, top, *layer.size)).getbbox()                    # larghezza vera della parte che blocca
            self.solid_px(low[0], top, low[2] - low[0], py + y1 - top)


def floors(r):
    def slab(a, light, seam, dots=None):
        def draw(d):
            d.rectangle((0, 0, 15, 15), fill=a); d.line((0, 0, 15, 0), fill=light); d.line((0, 0, 0, 15), fill=light)
            if dots: d.point([(4, 11), (11, 5)], fill=dots)
        return lambda x, y: low_tile(lambda d: (draw(d), d.line((0, 15, 15, 15), fill=seam) if y % 2 else None, d.line((15, 0, 15, 15), fill=seam) if x % 2 else None))
    lab = slab('#7f9ba0', '#86a2a7', '#6a868c', '#76929a')
    def plank(x, y):                                                       # assi di legno sfalsate
        def draw(d):
            for k in range(4):
                c = ('#c08d5c', '#b98554', '#c69565', '#b57f50')[(k + y * 3 + x // 2) % 4]
                d.rectangle((0, k * 4, 15, k * 4 + 3), fill=c); d.line((0, k * 4 + 3, 15, k * 4 + 3), fill='#99683f')
                if (x + k + y) % 3 == 0: d.line((k * 5 % 16, k * 4, k * 5 % 16, k * 4 + 2), fill='#99683f')
        return low_tile(draw)
    def cell(x, y):                                                        # camera isolata: piastre scure
        return low_tile(lambda d: (d.rectangle((0, 0, 15, 15), fill='#3a4a62'), d.rectangle((1, 1, 14, 14), fill='#43556f'), d.line((1, 1, 14, 1), fill='#50647f'),
                                   d.point([(3, 3), (12, 3), (3, 12), (12, 12)], fill='#2c3a50')))
    r.floor(lambda x, y: cell(x, y) if x <= 6 and y <= 6 else plank(x, y) if x >= 19 and y >= 10 else lab(x, y))
    # piste luminose dal centro verso le zone, come su un circuito stampato
    im = Image.new('RGBA', (r.W * 16, r.H * 16)); d = ImageDraw.Draw(im)
    for pts in ([(186, 118), (144, 118), (132, 130), (60, 130)], [(186, 122), (150, 122), (138, 134), (138, 178)], [(230, 118), (282, 118), (294, 106), (356, 106)],
                [(208, 132), (208, 200)], [(186, 114), (124, 114)], [(230, 114), (278, 114), (290, 102), (290, 84)]):
        d.line([(x, y + 1) for x, y in pts], fill='#5c787f', width=1); d.line(pts, fill='#5fc9d0', width=1)
        x, y = pts[-1]; d.rectangle((x - 1, y - 1, x + 1, y + 1), fill='#c4fbf6', outline='#4d9aa5')
    r.img['floor'].alpha_composite(im.resize(r.img['floor'].size, Image.NEAREST))
    glow = Image.new('RGBA', (108, 60)); g = ImageDraw.Draw(glow)               # luce dell'ologramma
    for k in range(3): g.ellipse((k * 9, k * 5, 107 - k * 9, 59 - k * 5), fill=(120, 235, 235, 26 + k * 18))
    r.paint('floor', 13 * T - 162, 6 * T - 6, glow.resize((324, 180), Image.NEAREST))
    # striscia di sicurezza davanti al vetro, bordo tra legno e laboratorio
    tape = Image.new('RGBA', (96, 3)); t = ImageDraw.Draw(tape)
    for x in range(96): t.line((x, 0, x, 2), fill='#e8b23c' if (x // 4) % 2 else '#3a3a50')
    r.paint('floor', T, 7 * T + 6, tape.resize((288, 9), Image.NEAREST))
    r.paint('floor', 19 * T - 6, 10 * T, Image.new('RGBA', (6, 4 * T), '#7c4f35'))
    r.shade(3)


def lab():
    r = Lab(NAME, 26, 15, 'Laboratorio cyber', lambda im: tinted(im, (.38, .66, .68)), wall_h=3)
    floors(r)
    # zoccolo di legno e filo di luce sulla parete
    for x0, x1 in ((7 * T, 25 * T),):
        w = (x1 - x0) // 3; dado = Image.new('RGBA', (w, 12)); d = ImageDraw.Draw(dado)
        d.rectangle((0, 0, w, 11), fill='#8a5a38'); d.line((0, 0, w, 0), fill='#3a3a50'); d.line((0, 1, w, 1), fill='#d9a56c'); d.line((0, 11, w, 11), fill='#3a3a50')
        for x in range(0, w, 8): d.line((x, 2, x, 10), fill='#744a2f')
        r.paint('walls', x0, 3 * T - 36, dado.resize((w * 3, 36), Image.NEAREST))
        r.paint('walls', x0, 24, Image.new('RGBA', (x1 - x0, 6), '#7fe6e4')); r.paint('walls', x0, 30, Image.new('RGBA', (x1 - x0, 3), '#3f8f96'))

    # camera isolata: parete scura, tre campioni, vetro sul davanti e di lato
    back = Image.new('RGBA', (96, 40), '#2b3950'); d = ImageDraw.Draw(back)
    for x in range(0, 96, 16): d.line((x, 0, x, 39), fill='#202c40'); d.line((x + 1, 0, x + 1, 39), fill='#37486a')
    d.line((0, 39, 95, 39), fill='#1a2436')
    for x in (4, 84): d.rectangle((x, 6, x + 8, 12), fill='#1a2436'); d.line((x + 1, 8, x + 7, 8), fill='#4a5e80'); d.line((x + 1, 10, x + 7, 10), fill='#4a5e80')
    r.paint('walls', T, 24, back.resize((288, 120), Image.NEAREST))
    for i, im in enumerate(art.tubes()):
        r.paint('above', T + 24 + i * 87, 2 * T - 12, im)
    r.extras.append(('objects', dict(name='samples', type='anim', x=T, y=T, width=6 * T, height=4 * T), dict(kind='holo')))
    side = Image.new('RGBA', (5, 77), (120, 214, 226, 90)); d = ImageDraw.Draw(side)
    d.line((0, 0, 0, 76), fill='#3a3a50'); d.line((1, 0, 1, 76), fill='#b7c5d4'); d.line((3, 0, 3, 76), fill='#7d8ea6'); d.line((4, 0, 4, 76), fill='#3a3a50')
    r.paint('furniture', 7 * T, 2 * T + 9, side.resize((15, 231), Image.NEAREST))
    r.paint('furniture', T, 5 * T, art.glass(6, 2)); r.solid_px(T, 3 * T, 6 * T + 15, 4 * T)

    # parete di fondo: lavagna, insegna, banco di smontaggio, reperti
    r.stand(art.evidence_board(), 12.2, 4.56, back=True)       # in basso: in alto c'e' il riquadro Obiettivo
    r.hang(art.neon_lens(), 16, 1, 'above')
    r.extras.append(('objects', dict(name='neon_lens', type='anim', x=16 * T, y=0, width=2 * T, height=3 * T), dict(kind='neon')))
    r.hang(art.pegboard(), 18.7, .85)
    r.stand(art.workbench(), 20.2, 4.5, back=True); r.stand(art.evidence_shelf(), 23.95, 4.25, back=True)

    # isola con l'ologramma: qui parte rh_packets
    r.stand(art.holo_table(), 13, 8, hit=False)
    r.solid_px(13 * T - 114, 7 * T - 18, 228, 66)
    r.hang(art.packets(), 10.5, 4, 'above')
    r.extras.append(('objects', dict(name='packets', type='anim', x=10 * T, y=4 * T, width=6 * T, height=3 * T), dict(kind='holo')))
    r.activities.append(('rh_packets', 13 * T, 8 * T + 9))

    # postazione degli analisti e honeypot
    r.activities.insert(0, ('rh_osint', 182, 492))             # prima di rh_packets: l'obiettivo propone la prima da fare
    r.stand(art.analyst_desk(), 3.8, 10); r.stand(art.honeypot(), 7.6, 11)
    r.stand(art.plant(), 1.5, 14); r.stand(art.plant(), 18.2, 14); r.stand(art.robot(), 4.5, 13.7)

    # angolo relax
    r.stand(art.bookcase(), 20.6, 10); r.stand(art.coffee_bar(), 23.5, 10)
    rug = Image.new('RGBA', (76, 34)); d = ImageDraw.Draw(rug)
    d.ellipse((0, 0, 75, 33), fill='#2f7f86'); d.ellipse((2, 2, 73, 31), fill='#e6dcc0'); d.ellipse((5, 4, 70, 29), fill='#2f7f86'); d.ellipse((14, 9, 61, 24), fill='#3f9aa0')
    r.paint('rugs', round(21.3 * T) // 3 * 3 - 114, 11 * T + 30, rug.resize((228, 102), Image.NEAREST))
    r.stand(art.beanbag('#e0803a', '#f6a860', '#b05c22'), 20.1, 12.3, seat=True); r.stand(art.beanbag('#8a6cd0', '#b39aea', '#5a3f9a'), 22.4, 12.3, seat=True)
    r.stand(art.low_table(), 21.25, 13.25)
    r.stand(art.arcade(), 23.95, 14)
    r.seat(20.1, 12.25); r.seat(22.4, 12.25)
    r.way_out(12)

    def sign(id, x, y, text): r.extras.append(('interactive', dict(name=id, type='sign', x=round(x * T), y=round(y * T), point=True), dict(id=id, text=text)))
    sign('cyberlab_sandbox', 4, 7.35, 'Camera isolata. Qui apriamo i file sospetti: una macchina di prova, staccata dalla rete. Se il malware fa danni, restano dietro il vetro.')
    sign('cyberlab_board', 12.2, 4.15, 'Lavagna dell’indagine. Ogni filo unisce una prova a un’altra: un’email, un computer, un indirizzo. Prima i fatti, poi le ipotesi.')
    sign('cyberlab_honeypot', 7.6, 11.25, 'Honeypot, «barattolo di miele»: un finto server messo lì apposta. Chi lo attacca si scopre da solo, e noi studiamo come lavora.')

    r.npc('Nora', 10, 11.3, sprite='npc_forense', gender='f', dir='up', hp=3, wander=600,
          lines='Ogni pacchetto ha un mittente, un destinatario e un contenuto. Come una lettera, ma velocissima.|L’ologramma al centro mostra il traffico catturato. Quello rosa non mi convince.',
          angry='Ehi! Stai inquinando la scena!', tip='Prima di analizzare un disco fanne una copia: l’originale non si tocca.')
    r.npc('Elio', 18.5, 7.3, sprite='npc_ricercatore', gender='m', dir='down', hp=3, wander=600,
          lines='Smonto computer da quando avevo otto anni. Adesso li rimonto, anche.|Un file cancellato spesso è ancora sul disco: sparisce solo quando qualcosa ci scrive sopra.',
          angry='Attento al saldatore!', tip='Prima di regalare un vecchio computer cancella il disco in modo sicuro: svuotare il cestino non basta.')
    r.npc('Zoe', 16.8, 11.6, sprite='npc_tirocinante', gender='f', dir='right', hp=3, wander=600,
          lines='Sono in tirocinio. Il primo giorno ho trovato una chiavetta USB nel parcheggio.|Volevo vedere di chi era. Elio me l’ha tolta di mano: poteva essere una trappola.',
          angry='Il mio record a Caccia al bug!', tip='Non collegare mai una chiavetta trovata in giro: portala a chi si occupa di sicurezza.')
    return r


if __name__ == '__main__':
    lab().write('--force' in sys.argv)
    # il foglio si chiama come la mappa, senza `_props`: e' il nome gia' in assets.config.js
    for d, ext in (('assets/tilesets', 'png'), ('maps/tilesets', 'tsx')): (ROOT / f'{d}/{NAME}_props.{ext}').replace(ROOT / f'{d}/{NAME}.{ext}')
    for f in (f'maps/{NAME}.tmx', f'maps/{NAME}.tmj', f'maps/tilesets/{NAME}.tsx'):
        p = ROOT / f; p.write_text(p.read_text().replace(f'{NAME}_props', NAME))
