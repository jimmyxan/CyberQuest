#!/usr/bin/env python3
"""Genera gli interni del villaggio Black Hat (mappe house_bh_*), uno alla volta.

Pack: Cyberpunk City (RPG Maker, grana 1 px), lo stesso dell'esterno -> charScale 32, viewHeight 540 (CLAUDE.md §7).
Nessun pezzo di altri pack, nessun ingrandimento o riduzione; gli oggetti che al pack mancano sono in own_art.py. Riusa le funzioni di gen_blackhat_map.py
(lettura del pack, autotile A2 e A4, ricolorazione) senza modificarlo.

Ogni interno ha il suo atlante, cosi' aggiungere o rifinire un interno non sposta le tile degli altri (CLAUDE.md §8.1):
  assets/tilesets/house_bh_<nome>_props.png   (atlante delle sole tile usate)
  maps/tilesets/house_bh_<nome>_props.tsx     (tileset esterno per Tiled)
  maps/house_bh_<nome>.tmx                    (sorgente da modificare in Tiled)
  maps/house_bh_<nome>.tmj                    (JSON con il tileset incorporato, per Phaser)

Interni disponibili: ssh (Port22, la server farm), mitm (Data Bar, il bar col Wi-Fi gratis), sqli (Data, la banca dati),
dos (New Club, la discoteca), phishing (Cybernetics Clinic, la clinica di facciata di Vera).
Collisioni aderenti al disegno, insegne e ologrammi animati (`anim`), personaggi che girano (`wander`) o ballano (`dance`).
Gli altri si aggiungono come funzioni in INTERIORS.

Dopo la prima generazione la fonte e' il .tmx: lo script non lo sovrascrive senza --force
(e con --force ne salva prima una copia .bak). La mappa e il suo atlante vanno insieme (CLAUDE.md §8.1).

Uso: python3 tools/gen_blackhat_interiors.py <nome> [--force]
     Richiede Pillow e il pack "Cyberpunk City-5/" nella radice.
"""
import hashlib, json, shutil, sys
from pathlib import Path
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_blackhat_map as ext          # funzioni del pack condivise con l'esterno
import own_art                          # oggetti disegnati da noi

T = ext.T
ROOT, MAPS, TILESETS_IMG = ext.ROOT, ext.MAPS, ext.TILESETS_IMG
A2, A4B, A4 = ext.A2, ext.A4B, ext.A4
B = ext.B

# Ricolorazione degli interni (CLAUDE.md §7.3 regola 4): luce artificiale fredda, meno scura della notte esterna.
FLOOR_TONE = (0.85, 0.82, (205, 212, 255))
WALL_TONE = (0.90, 0.85, (210, 216, 255))

# Pezzi del pack: nome: (foglio, col, riga, larghezza, altezza) in tile da 48. Come in gen_blackhat_map.py,
# ogni pezzo e' ritagliato sul contenuto e riallineato sulla griglia (centrato in orizzontale, base sull'ultima riga).
PIECES = {
    # server farm
    'rack_pair_a': (B(2), 6, 0, 2, 2),      # due rack con i cavi colorati tra l'uno e l'altro
    'rack_pair_b': (B(2), 6, 2, 2, 2),
    'rack_pair_c': (B(2), 6, 4, 2, 2),
    'rack_pair_d': (B(2), 0, 10, 2, 2),
    'rack_led_a': (B(2), 8, 0, 1, 2),       # rack singoli
    'rack_led_b': (B(2), 9, 0, 1, 2),
    'rack_led_c': (B(2), 4, 6, 1, 2),
    'rack_led_d': (B(2), 5, 6, 1, 2),
    'rack_tall_a': (B(9), 10, 12, 1, 2),
    'rack_tall_b': (B(9), 11, 12, 1, 2),
    'wall_monitor': (B(9), 8, 6, 2, 2),     # schermo grande con la mappa della rete
    'desk_ssh': (B(9), 4, 0, 2, 2),         # postazione con monitor: qui parte bh_ssh
    'chair_office': (B(9), 8, 2, 1, 1),
    'rack_pair_e': (B(2), 0, 8, 2, 2),
    'pc_towers': (B(9), 4, 14, 1, 1),
    'crate_open': (B(9), 4, 15, 1, 1),
    'crate_tools': (B(9), 5, 15, 1, 1),
    'bin_recycle': (B(9), 10, 15, 1, 1),
    'drone_parked': (B(9), 14, 14, 1, 1),
    'cam_wall_l': (B(2), 12, 8, 1, 1),      # sulle pareti
    'cam_wall_r': (B(2), 14, 8, 1, 1),
    'wall_box': (B(2), 15, 6, 1, 1),
    'pipes_wall': (B(2), 12, 9, 4, 1),
    'neon_amber': (B(4), 0, 8, 4, 1),       # tubo al neon ambra: il colore di SSH sulla mappa esterna
    # Data Bar (man in the middle)
    'bar_shelf_bottles': (B(9), 0, 4, 2, 1),    # mensole con le bottiglie, dietro il bancone
    'bar_shelf_screen': (B(9), 0, 0, 2, 1),     # mensole con le bottiglie e uno schermo
    'bar_menu': (B(9), 2, 0, 2, 1),             # schermo del menu
    'counter_a': (B(9), 0, 5, 2, 1),            # bancone con le bottiglie e tre sgabelli
    'counter_b': (B(9), 0, 1, 2, 1),
    'counter_c': (B(9), 2, 1, 2, 1),            # bancone con due sgabelli
    'router_wall': (B(1), 7, 13, 1, 1),         # router del locale, sul muro sopra il frigo
    'vending_drinks': (B(7), 8, 2, 1, 2),       # frigo delle bibite: chiude il bancone
    'booth_glass': (B(4), 8, 1, 4, 3),          # divanetti con il tavolo di vetro
    'neon_tube_cyan': (B(4), 8, 4, 4, 1),       # tubo al neon azzurro: il colore del MITM sulla mappa esterna
    'neon_panel': (B(9), 14, 0, 2, 1),
    'neon_kanji': (B(9), 12, 0, 1, 2),
    'table_holo': (B(9), 8, 8, 2, 2),           # tavolino con lo schermo olografico: qui parte bh_mitm
    'table_food': (B(9), 10, 8, 2, 2),          # tavolini dei clienti
    'table_green': (B(9), 0, 10, 2, 2),
    'chair_green': (B(9), 9, 2, 1, 1),
    'chair_pink': (B(9), 10, 2, 1, 1),
    'chair_orange': (B(9), 11, 2, 1, 1),
    'phone_test': (B(1), 14, 14, 1, 1),         # telefono di prova del bar, sul tavolino di bh_mitm
    'laptop': (B(1), 4, 15, 1, 1),              # portatili di un cliente
    'plant_tall': (B(4), 5, 13, 1, 2),
    'bin_trash': (B(9), 12, 15, 1, 1),
    # banca dati Data (SQL injection)
    'archive_a': (B(9), 10, 12, 1, 2),      # armadi dell'archivio, con i cassetti
    'archive_b': (B(9), 11, 12, 1, 2),
    'archive_screen': (B(9), 9, 12, 1, 2),  # armadio con schermo
    'holo_record': (B(4), 0, 0, 4, 4),      # piattaforma con l'ologramma di una scheda utente: il cuore della banca dati
    'glass_rail_a': (B(6), 8, 8, 4, 2),     # parapetti di vetro davanti al caveau dell'archivio
    'glass_rail_b': (B(6), 8, 10, 4, 2),
    'sign_data_wall': (B(2), 4, 4, 2, 1),   # insegna DATA (la parte alta della vetrina dell'esterno)
    'desk_sqli': (B(9), 0, 8, 2, 2),        # scrivania con gli ologrammi viola: il terminale di bh_sqli
    'booth_violet': (B(4), 4, 4, 4, 4),     # salottino d'attesa con divanetti e tavolino di vetro
    'counter_glass': (B(4), 4, 8, 4, 2),    # bancone di vetro dell'accoglienza
    'kiosk_violet': (B(4), 3, 13, 1, 2),    # leggio con schermo
    'plant_green': (B(4), 5, 13, 1, 2),
    'plant_blue': (B(4), 7, 13, 1, 2),
    'pillar_violet': (B(10), 3, 14, 1, 2),  # colonnina luminosa viola
    'bin_violet': (B(4), 15, 14, 1, 1),
    'neon_violet': (B(4), 8, 5, 4, 1),      # tubo al neon viola: il colore di SQLi sulla mappa esterna
    # New Club (DoS)
    'rack_club': (B(2), 6, 6, 2, 2),        # server dei biglietti, nella cabina tecnica
    'ups_club': (B(5), 15, 4, 1, 1),        # quadro elettrico della cabina
    'console_dos': (B(2), 14, 10, 2, 2),    # console del server dei biglietti: qui parte bh_dos
    'traffic_wall': (B(9), 10, 6, 2, 2),    # schermo con i grafici del traffico, sul muro della cabina
    'fence_chain': (B(10), 0, 8, 2, 2),     # rete metallica della cabina tecnica
    'dj_deck': (B(6), 0, 10, 2, 2),         # pedana del DJ con la consolle
    'drone_lights': (B(7), 12, 4, 2, 2),    # droni delle luci sopra la pista
    'light_col_b': (B(10), 0, 14, 1, 2),    # colonne luminose attorno alla pista
    'light_col_p': (B(10), 1, 14, 1, 2),
    'light_col_g': (B(10), 2, 14, 1, 2),
    'light_col_v': (B(10), 3, 14, 1, 2),
    'sign_newclub_wall': (B(2), 4, 0, 2, 1),    # insegna NEW CLUB (la parte alta della vetrina dell'esterno)
    'neon_club_tubes': (B(9), 0, 14, 2, 1),
    'neon_club_lines': (B(9), 2, 14, 2, 1),
    'neon_club_swirl': (B(9), 12, 4, 2, 1),
    'neon_welcome': (B(6), 0, 1, 2, 1),
    'turnstile_club': (B(5), 6, 9, 2, 1),   # tornelli che leggono i biglietti all'ingresso
    'ticket_scanner': (B(5), 12, 9, 1, 1),  # lettore dei biglietti accanto ai tornelli
    'armchair_pink': (B(9), 10, 10, 1, 1),  # poltroncine del salottino
    'armchair_blue': (B(9), 8, 10, 1, 1),
    'bench_neon_pink': (B(9), 12, 10, 2, 1),    # panche di vetro al neon
    'bench_neon_cyan': (B(9), 12, 11, 2, 1),
    'poster_concert': (B(7), 9, 4, 1, 2),  # locandina olografica del concerto di stasera
    'vending_club': (B(7), 8, 0, 1, 2),    # distributore delle bibite
    # pezzi aggiunti con l'allargamento degli interni
    'bench_robot': (B(7), 8, 14, 2, 2),         # banco delle riparazioni
    'drone_pad': (B(7), 8, 12, 2, 2),           # drone in carica sulla piazzola
    'robot_blue': (B(1), 8, 8, 1, 1),
    'holo_globe': (B(2), 0, 12, 1, 2),
    'vending_yellow': (B(7), 9, 2, 1, 2),
    'sign_databar_wall': (B(2), 0, 6, 2, 1),
    'neon_kanji_b': (B(9), 13, 0, 1, 2),
    'neon_kanji_c': (B(9), 12, 2, 1, 2),
    'neon_wall_a': (B(9), 0, 12, 2, 2),
    'booth_lamp': (B(4), 12, 1, 4, 3),
    'table_fire': (B(9), 2, 10, 2, 2),
    'machine_pink': (B(9), 15, 8, 1, 2),
    'bar_pink': (B(4), 4, 10, 4, 2.45),            # tavolo alto al neon con quattro sgabelli
    'plant_violet': (B(4), 13, 11, 1, 2),
    # clinica di facciata e laboratorio delle esche (gli altri pezzi sono in own_art.py)
    'sign_clinic_wall': (B(6), 0, 6, 2, 1),     # insegna CYBERNETICS CLINIC (la parte alta della vetrina dell'esterno)
    'neon_green': (B(9), 0, 15, 2, 1),
    'pod_green': (B(9), 4, 6, 2, 2),            # capsule per i pazienti: vuote
    'pod_blue': (B(9), 4, 2, 2, 2),
    'tank_green': (B(2), 12, 14, 2, 2),         # vasca con il liquido verde
    'tubes_cyan': (B(7), 12, 0, 2, 2),
    'surgeon_robot': (B(7), 12, 14, 2, 2),      # braccio chirurgico sul lettino
    'counter_clinic': (B(4), 8, 8, 3, 2),       # bancone di vetro dell'accettazione
    'chair_wait': (B(9), 9, 10, 1, 1),          # poltroncine d'attesa
    'kiosk_info': (B(7), 10, 2, 1, 2),
    'light_col_green': (B(10), 2, 14, 1, 2),
    'plant_wait': (B(4), 6, 13, 1, 1),
    'server_tall': (B(9), 10, 12, 1, 2),
    'server_dark': (B(9), 11, 12, 1, 2),
    'phones_table': (B(9), 0, 10, 2, 2),        # tavolo olografico verde
    'id_holo': (B(6), 4, 14, 2, 2),             # scheda olografica con un volto
}

_pieces = {}
def piece(name):
    """Pezzo ritagliato sul contenuto e riallineato su tile da 48: (immagine, larghezza, altezza in tile)."""
    if name not in _pieces:
        if name in own_art.DRAW:                 # già su tile intere
            im = own_art.DRAW[name]()
            _pieces[name] = (im, im.width // T, im.height // T)
            return _pieces[name]
        f, c, r, w, h = PIECES[name]
        im = ext.sheet(f).crop((c * T, r * T, (c + w) * T, (r + h) * T))
        im = im.crop(im.getbbox())
        tw, th = -(-im.size[0] // T), -(-im.size[1] // T)
        out = Image.new('RGBA', (tw * T, th * T))
        out.paste(im, ((tw * T - im.size[0]) // 2, th * T - im.size[1]))
        _pieces[name] = (out, tw, th)
    return _pieces[name]


class Room:
    """Stanza a griglia: livelli di tile (immagini 48x48 sovrapposte), celle solide, oggetti."""
    LAYERS = ('floor', 'walls', 'furniture', 'above')
    VILLAGE, SCALE, VIEW = 'blackhat', 32, 540        # CLAUDE.md §7.2 e §7.1; gen_redhat_interiors.py li cambia

    def __init__(self, name, w, h, title):
        self.name, self.W, self.H, self.title = name, w, h, title
        self.cells = {n: [[None] * w for _ in range(h)] for n in self.LAYERS}
        self.solid = [[False] * w for _ in range(h)]
        self.used = set()
        self.spawns, self.npcs, self.activities, self.exits = [], [], [], []
        self.terminals = []
        self.extras = []                              # altri oggetti: (livello, attributi, proprieta')

    def paint(self, layer, x, y, im):
        cur = self.cells[layer][y][x]
        if cur is None:
            cur = Image.new('RGBA', (T, T))
        cur = cur.copy(); cur.alpha_composite(im)
        self.cells[layer][y][x] = cur

    def put(self, name, x, y, layer='furniture', top_above=True, block=True, wall=False, base_h=1, hit=None):
        """Pezzo con l'angolo in alto a sinistra in (x, y). Su un pavimento: le ultime `base_h` righe in `layer`
        e bloccano, le righe sopra vanno in `above` (ci si passa dietro). Su una parete (wall=True): tutto in `walls`.
        La collisione e' aderente al disegno; hit = (da, a): righe di px del pezzo che bloccano, se diverse."""
        im, w, h = piece(name)
        if block and not wall:
            x0, y0, x1, y1 = im.getbbox()
            top, bottom = hit or (max(y0, (h - base_h) * T + 9) if top_above else 0, y1 - 4)
            self.extras.append(('collisions', dict(x=x * T + x0 + 3, y=y * T + top, width=x1 - x0 - 6, height=bottom - top), {}))
        for dy in range(h):
            for dx in range(w):
                cx, cy = x + dx, y + dy
                tile_im = im.crop((dx * T, dy * T, dx * T + T, dy * T + T))
                if not tile_im.getbbox():
                    continue
                base = dy >= h - base_h
                if wall:
                    self.paint('walls', cx, cy, tile_im)
                    continue
                assert (cx, cy) not in self.used, f'{name}: cella ({cx}, {cy}) gia\' occupata'
                self.used.add((cx, cy))
                self.paint(layer if (base or not top_above) else 'above', cx, cy, tile_im)

    def anim(self, kind, x, y, w, h):
        """Le tile del rettangolo si animano (TILE_ANIMS in animations.config.js)."""
        self.extras.append(('objects', dict(name=kind, type='anim', x=x * T, y=y * T, width=w * T, height=h * T), dict(kind=kind)))

    def seat(self, x, y, dir='down'):
        self.extras.append(('objects', dict(name='seat', type='seat', x=round(x * T), y=round(y * T), point=True), dict(dir=dir)))

    def npc(self, name, x, y, sprite, gender, lines, **props):
        self.npcs.append((name, round(x * T), round(y * T), dict(sprite=sprite, gender=gender, lines=lines, **({} if props.get('story') else {'hp': 3}), **props)))

    # ---------------------------------------------------------------- scrittura
    def write(self, force):
        tmx = MAPS / f'{self.name}.tmx'
        if tmx.exists() and not force:
            sys.exit(f'{tmx} esiste gia\': e\' la fonte da modificare in Tiled. Usa --force per rigenerarla.')
        if tmx.exists():
            shutil.copy(tmx, tmx.with_suffix('.tmx.bak'))
        W, H, atlas_name = self.W, self.H, f'{self.name}_props'

        # atlante: una tile per ogni immagine diversa, nell'ordine dei livelli
        index, images = {}, []
        grid = {n: [[0] * W for _ in range(H)] for n in self.LAYERS}
        for n in self.LAYERS:
            for y in range(H):
                for x in range(W):
                    im = self.cells[n][y][x]
                    if im is None or not im.getbbox():
                        continue
                    key = hashlib.sha1(im.tobytes()).hexdigest()
                    if key not in index:
                        index[key] = len(images); images.append(im)
                    grid[n][y][x] = index[key] + 1
        cols = 16
        rows = -(-len(images) // cols)
        atlas = Image.new('RGBA', (cols * T, rows * T))
        for i, im in enumerate(images):
            atlas.paste(im, ((i % cols) * T, (i // cols) * T))
        assert atlas.size[0] <= 4096 and atlas.size[1] <= 4096, f'atlante troppo grande: {atlas.size}'
        TILESETS_IMG.mkdir(parents=True, exist_ok=True)
        atlas.save(TILESETS_IMG / f'{atlas_name}.png', optimize=True)
        ts = dict(name=atlas_name, firstgid=1, columns=cols, tilecount=cols * rows,
                  imagewidth=cols * T, imageheight=rows * T)

        # rettangoli di collisione massimali
        rects, seen = [], [[False] * W for _ in range(H)]
        for y in range(H):
            for x in range(W):
                if self.solid[y][x] and not seen[y][x]:
                    w = 0
                    while x + w < W and self.solid[y][x + w] and not seen[y][x + w]:
                        w += 1
                    h = 1
                    while y + h < H and all(self.solid[y + h][x + i] and not seen[y + h][x + i] for i in range(w)):
                        h += 1
                    for yy in range(y, y + h):
                        for xx in range(x, x + w):
                            seen[yy][xx] = True
                    rects.append((x, y, w, h))

        oid = 1; groups = {g: [] for g in ('collisions', 'spawn', 'interactive', 'objects')}
        def obj(group, **o):
            nonlocal oid
            o = {'id': oid, 'name': '', 'type': '', 'rotation': 0, 'visible': True, 'width': 0, 'height': 0, **o}
            groups[group].append(o); oid += 1
        def sprops(**kw):
            return [{'name': k, 'type': {bool: 'bool', int: 'int'}.get(type(v), 'string'), 'value': v}
                    for k, v in kw.items()]

        for x, y, w, h in rects:
            obj('collisions', x=x * T, y=y * T, width=w * T, height=h * T)
        for sid, px, py in self.spawns:                       # punto ai piedi
            obj('spawn', name=sid, type='player', x=px, y=py, point=True, properties=sprops(id=sid))
        for name, px, py, props in self.npcs:
            obj('spawn', name=name, type='npc', x=px, y=py, point=True, properties=sprops(**props))
        for aid, px, py in self.activities:
            obj('interactive', name=aid, type='activity', x=px, y=py, point=True, properties=sprops(id=aid))
        for tid, px, py in self.terminals:                    # terminale della SQL injection (CLAUDE.md §8.3)
            obj('interactive', name=tid, type='terminal', x=px, y=py, point=True, properties=sprops(id=tid))
        for eid, x, y, w, h, target, spawn in self.exits:
            obj('interactive', name=eid, type='exit', x=x * T, y=y * T, width=w * T, height=h * T,
                properties=sprops(id=eid, targetMap=target, targetSpawn=spawn))
        for group, attrs, kw in self.extras:
            obj(group, **attrs, properties=sprops(**kw))

        props = [{'name': 'title', 'type': 'string', 'value': self.title},
                 {'name': 'village', 'type': 'string', 'value': self.VILLAGE},
                 {'name': 'charScale', 'type': 'int', 'value': self.SCALE},
                 {'name': 'viewHeight', 'type': 'int', 'value': self.VIEW}]
        order, ogroups = list(self.LAYERS), list(groups)
        (MAPS / 'tilesets').mkdir(parents=True, exist_ok=True)
        (MAPS / 'tilesets' / f'{atlas_name}.tsx').write_text(
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            f'<tileset version="1.10" tiledversion="1.11.0" name="{atlas_name}" tilewidth="{T}" '
            f'tileheight="{T}" tilecount="{ts["tilecount"]}" columns="{cols}">\n'
            f' <image source="../../assets/tilesets/{atlas_name}.png" width="{ts["imagewidth"]}" '
            f'height="{ts["imageheight"]}"/>\n</tileset>\n')

        def esc(v):
            return (str(v).lower() if isinstance(v, bool) else str(v)).replace('&', '&amp;').replace('"', '&quot;').replace('<', '&lt;')
        def xml_props(ps, ind):
            if not ps: return ''
            body = ''.join(f'{ind} <property name="{p["name"]}"' + (f' type="{p["type"]}"' if p['type'] != 'string' else '')
                           + f' value="{esc(p["value"])}"/>\n' for p in ps)
            return f'{ind}<properties>\n{body}{ind}</properties>\n'

        out = ['<?xml version="1.0" encoding="UTF-8"?>',
               f'<map version="1.10" tiledversion="1.11.0" orientation="orthogonal" renderorder="right-down" '
               f'width="{W}" height="{H}" tilewidth="{T}" tileheight="{T}" infinite="0" '
               f'nextlayerid="{len(order) + len(ogroups) + 1}" nextobjectid="{oid}">',
               xml_props(props, ' ').rstrip('\n'),
               f' <tileset firstgid="1" source="tilesets/{atlas_name}.tsx"/>']
        lid = 1
        for n in order:
            csv = ',\n'.join(','.join(map(str, row)) for row in grid[n])
            out.append(f' <layer id="{lid}" name="{n}" width="{W}" height="{H}">\n  <data encoding="csv">\n{csv}\n</data>\n </layer>')
            lid += 1
        for g in ogroups:
            out.append(f' <objectgroup id="{lid}" name="{g}">'); lid += 1
            for o in groups[g]:
                attrs = f'id="{o["id"]}"' + (f' name="{o["name"]}"' if o['name'] else '') + \
                        (f' type="{o["type"]}"' if o['type'] else '') + f' x="{o["x"]}" y="{o["y"]}"'
                if not o.get('point'):
                    attrs += f' width="{o["width"]}" height="{o["height"]}"'
                body = xml_props(o.get('properties'), '   ') + ('   <point/>\n' if o.get('point') else '')
                out.append(f'  <object {attrs}>\n{body}  </object>' if body else f'  <object {attrs}/>')
            out.append(' </objectgroup>')
        out.append('</map>\n')
        tmx.write_text('\n'.join(out))

        tmj = {'type': 'map', 'version': '1.10', 'tiledversion': '1.11.0', 'orientation': 'orthogonal',
               'renderorder': 'right-down', 'infinite': False, 'compressionlevel': -1,
               'width': W, 'height': H, 'tilewidth': T, 'tileheight': T,
               'nextlayerid': len(order) + len(ogroups) + 1, 'nextobjectid': oid, 'properties': props,
               'tilesets': [{**ts, 'image': f'../assets/tilesets/{atlas_name}.png', 'tilewidth': T,
                             'tileheight': T, 'margin': 0, 'spacing': 0}],
               'layers': []}
        lid = 1
        for n in order:
            tmj['layers'].append({'id': lid, 'name': n, 'type': 'tilelayer', 'width': W, 'height': H, 'x': 0,
                                  'y': 0, 'opacity': 1, 'visible': True, 'data': [g for row in grid[n] for g in row]})
            lid += 1
        for g in ogroups:
            tmj['layers'].append({'id': lid, 'name': g, 'type': 'objectgroup', 'draworder': 'topdown', 'x': 0,
                                  'y': 0, 'opacity': 1, 'visible': True, 'objects': groups[g]})
            lid += 1
        (MAPS / f'{self.name}.tmj').write_text(json.dumps(tmj, indent=1))
        print(f'ok: {tmx.name} + {self.name}.tmj, atlante {atlas.size[0]}x{atlas.size[1]} ({len(images)} tile), '
              f'{len(rects)} rettangoli di collisione')


def shell(room, floor_kind, wall_block, exit_x, exit_w, wall_sheet=A4, wall_tone=WALL_TONE, floor_tone=FLOOR_TONE,
          partition=None):
    """Guscio della stanza alla maniera di RPG Maker: soffitto (riga 0, colonne laterali, riga in fondo),
    parete alta 2 tile (righe 1-2), pavimento (dalla riga 3). Varco nel muro sud per l'uscita.
    wall_block e' un blocco (col, riga) del foglio A4 wall_sheet; floor_kind un blocco di Tile_A2-3.
    partition=(x, y): parete divisoria nella colonna x, dall'alto fino alla riga y; sotto si passa."""
    W, H = room.W, room.H
    ceil = [[False] * W for _ in range(H)]
    for y in range(H):
        for x in range(W):
            if y == 0 or x == 0 or x == W - 1 or (y == H - 1 and not exit_x <= x < exit_x + exit_w):
                ceil[y][x] = True
    face = [[(y in (1, 2) and 0 < x < W - 1) for x in range(W)] for y in range(H)]
    if partition:
        px, py = partition
        for y in range(1, py + 1):
            ceil[y][px], face[y][px] = y <= py - 2, y > py - 2
    floor = [[not ceil[y][x] and not face[y][x] for x in range(W)] for y in range(H)]

    def mask(g, x, y):
        def s(dx, dy):
            xx, yy = x + dx, y + dy
            return 1 if not (0 <= xx < W and 0 <= yy < H) else int(g[yy][xx])
        return (s(0, -1), s(1, 0), s(0, 1), s(-1, 0), s(1, -1), s(1, 1), s(-1, 1), s(-1, -1))

    top = ext.a4_top(wall_sheet, *wall_block)
    wall = ext.graded(ext.a4_wall(wall_sheet, *wall_block), wall_tone)
    for y in range(H):
        for x in range(W):
            if ceil[y][x]:
                room.paint('walls', x, y, ext.autotile_floor(top, mask(ceil, x, y)))
                room.solid[y][x] = True
            elif face[y][x]:
                room.paint('walls', x, y, ext.autotile_wall(wall, mask(face, x, y)))
                room.solid[y][x] = True
    paint_floor(room, floor, floor_kind, floor_tone)
    return floor


def paint_floor(room, region, block, tone=FLOOR_TONE):
    """Autotile A2 su una regione di celle (bordo dove la regione finisce)."""
    W, H = room.W, room.H
    src = ext.graded(ext.a2_block(*block, f=A2), tone)
    def s(x, y): return 1 if not (0 <= x < W and 0 <= y < H) else int(region[y][x])
    for y in range(H):
        for x in range(W):
            if region[y][x]:
                m = (s(x, y - 1), s(x + 1, y), s(x, y + 1), s(x - 1, y),
                     s(x + 1, y - 1), s(x + 1, y + 1), s(x - 1, y + 1), s(x - 1, y - 1))
                room.paint('floor', x, y, ext.autotile_floor(src, m))


def region(W, H, cells):
    g = [[False] * W for _ in range(H)]
    for x, y in cells:
        g[y][x] = True
    return g


# =================================================================================================
def interior_ssh():
    """Port22, la server farm (bh_ssh). 22 x 13 tile. Al centro il Varco 22, la porta blindata disegnata sul muro
    (own_art.gate22): da li' una corsia ambra, il colore di SSH, arriva alla postazione dell'attivita' e all'uscita.
    A sinistra la sala dei server con le griglie di aerazione, a destra officina, droni in carica e angolo pausa."""
    r = Room('house_bh_ssh', 22, 13, 'Port22 - Server farm')
    W, H = r.W, r.H
    shell(r, floor_kind=(3, 1), wall_block=(2, 1), exit_x=10, exit_w=2)
    paint_floor(r, region(W, H, [(x, y) for x in range(1, 8) for y in (5, 8)]), (2, 0))                   # corridoi freddi
    paint_floor(r, region(W, H, [(x, y) for x in range(9, 13) for y in range(3, 12)]), (3, 0), ext.fore(ext.ACT['ssh']))
    paint_floor(r, region(W, H, [(x, y) for x in range(15, 21) for y in range(9, 12)]), (4, 2))             # angolo pausa

    # pareti
    r.put('cam_wall_l', 1, 1, wall=True)
    r.put('pipes_wall', 3, 1, wall=True)
    r.put('gate22', 9, 1, wall=True)
    r.put('wall_box', 7, 2, wall=True)
    r.put('neon_amber', 15, 1, wall=True)
    r.put('cam_wall_r', 20, 1, wall=True)
    r.anim('neon', 9, 1, 4, 2); r.anim('neon', 15, 1, 4, 1)

    # sala dei server
    for name, x in (('rack_pair_a', 1), ('rack_led_a', 3), ('rack_tall_a', 4), ('rack_pair_b', 5)):
        r.put(name, x, 3, top_above=False)
    for name, x in (('rack_pair_c', 2), ('rack_led_b', 4), ('rack_tall_b', 5)):
        r.put(name, x, 6)
    r.put('pc_towers', 1, 11); r.put('crate_open', 2, 11); r.put('crate_tools', 3, 11)
    r.put('holo_globe', 7, 10); r.anim('holo', 7, 10, 1, 2)

    # officina contro la parete, piazzola dei droni
    for name, x in (('bench_robot', 14), ('tubes_cyan', 16), ('wall_monitor', 18), ('rack_led_c', 20)):
        r.put(name, x, 3, top_above=False)
    r.anim('holo', 16, 3, 2, 2); r.anim('holo', 18, 3, 2, 2)
    r.put('drone_pad', 19, 5); r.anim('holo', 19, 5, 2, 2)
    r.put('robot_blue', 20, 8)

    # postazione e angolo pausa
    r.put('desk_ssh', 10, 6); r.anim('holo', 10, 6, 2, 1)
    r.put('vending_yellow', 20, 9)
    r.put('chair_green', 16, 9); r.put('chair_orange', 17, 9)
    r.put('table_food', 16, 10, hit=(30, 80))
    r.put('plant_tall', 15, 10); r.put('bin_recycle', 20, 11)

    r.activities.append(('bh_ssh', 11 * T, 8 * T))              # alla base della postazione (punto)
    r.npcs.append(('Sally', 12 * T + T // 2, 7 * T + T // 2, dict(
        sprite='npc_sally', gender='f', story=True, dir='down',
        lines='Ciao, sono Sally e mi occupo di Port22, la server farm del quartiere.'
              '|Uno dei nostri server ha una password debole: voglio sapere quanto resiste a un attacco.'
              '|Hai la mia autorizzazione scritta. Il terminale di addestramento e\' sulla postazione davanti ai rack.'
              '|E\' tutto simulato: nessun comando esce da questa stanza.')))
    r.npc('Ugo', 6.5, 9.7, 'npc_bh_sistemista', 'm', wander=900, sit=False,
          lines='Turno di notte, come sempre. Il Varco 22 non dorme mai: qualcuno bussa ogni secondo.|Quasi tutti provano le solite password. «admin», «123456»… e a volte funziona.',
          angry='Ehi! Se cado sui cavi si spegne mezzo quartiere!',
          tip='Dove puoi, usa una chiave al posto della password: indovinarla è praticamente impossibile.')
    r.npc('Mara', 15.5, 7.6, 'npc_bh_manutentrice', 'f', wander=900, sit=False,
          lines='Droni, bracci, server: se si rompe, passa da me.|Quel robot laggiù è fermo da un mese. Aspetta un aggiornamento.',
          angry='Attento, ho una chiave inglese in tasca!',
          tip='Installa gli aggiornamenti appena escono: chiudono le porte che gli attaccanti conoscono già.')
    r.spawns.append(('default', 11 * T, 11 * T + T // 2))       # appena dentro, davanti all'uscita
    r.exits.append(('exit_bh_ssh', 10, 12, 2, 1, 'blackhat', 'from_house_bh_ssh'))
    return r


def interior_mitm():
    """Data Bar, il bar col Wi-Fi gratis (bh_mitm). 24 x 13 tile. Pareti a circuito azzurre, il colore del MITM sulla
    mappa esterna. A sinistra il bancone di Bruno e il tavolino col telefono di prova, a destra i divanetti e i
    tavolini dei clienti."""
    r = Room('house_bh_mitm', 24, 13, 'Data Bar')
    W, H = r.W, r.H
    shell(r, floor_kind=(4, 2), wall_block=(2, 2), exit_x=11, exit_w=2, wall_sheet=A4B)
    paint_floor(r, region(W, H, [(x, 3) for x in range(1, 8)]), (0, 1))                                    # dietro il bancone
    paint_floor(r, region(W, H, [(x, y) for x in range(4, 8) for y in range(6, 9)]), (3, 0))

    # pareti
    r.put('cam_wall_l', 1, 1, wall=True)
    r.put('neon_tube_cyan', 2, 1, wall=True)
    r.put('bar_shelf_bottles', 1, 2, wall=True)
    r.put('bar_shelf_screen', 3, 2, wall=True)
    r.put('bar_menu', 5, 2, wall=True)
    r.put('router_wall', 8, 2, wall=True)
    r.put('neon_kanji', 10, 1, wall=True)
    r.put('sign_databar_wall', 13, 1, wall=True)
    r.put('neon_kanji_b', 17, 1, wall=True)
    r.put('neon_panel', 18, 1, wall=True)
    r.put('neon_kanji_c', 21, 1, wall=True)
    r.put('cam_wall_r', 22, 1, wall=True)
    r.anim('neon', 2, 1, 4, 1); r.anim('neon', 10, 1, 1, 2); r.anim('neon', 17, 1, 1, 2); r.anim('neon', 21, 1, 1, 2)
    r.anim('holo', 5, 2, 2, 1)

    # bancone: blocca il piano, davanti agli sgabelli ci si sta; a destra si passa dietro
    for name, x in (('counter_a', 1), ('counter_b', 3), ('counter_c', 5)):
        r.put(name, x, 4, hit=(8, 30))
    r.put('vending_drinks', 8, 3, top_above=False)
    r.put('booth_glass', 12, 3, top_above=False, hit=(0, 118)); r.put('booth_lamp', 18, 3, top_above=False, hit=(0, 118))
    r.paint('furniture', 13, 4, piece('laptop')[0])             # un cliente lavora sui divanetti

    # tavolini: quello di bh_mitm davanti al bancone, tre dei clienti
    r.put('table_holo', 5, 6, top_above=False, hit=(30, 90))
    r.paint('furniture', 6, 6, piece('phone_test')[0])
    for name, chairs, x, y in (('table_fire', ('chair_green', 'chair_orange'), 1, 9), ('table_food', ('chair_pink', 'chair_office'), 14, 9),
                               ('table_green', ('chair_orange', 'chair_pink'), 19, 9)):
        for i, c in enumerate(chairs):
            r.put(c, x + i, y - 1, block=False)
            r.seat(x + i + .5, y - .06)
        r.put(name, x, y, top_above=False, hit=(18, 88))
    r.anim('holo', 1, 9, 2, 1); r.anim('holo', 19, 9, 2, 1)
    r.put('machine_pink', 22, 5); r.put('plant_tall', 22, 10)
    r.put('plant_violet', 9, 10); r.put('bin_trash', 1, 11)

    r.activities.append(('bh_mitm', 6 * T, 8 * T))              # alla base del tavolino (punto)
    r.npcs.append(('Bruno', 4 * T, 4 * T - 4, dict(
        sprite='npc_barista', gender='m', story=True, dir='down',
        lines='Benvenuto al Data Bar! Sono Bruno, il gestore.'
              '|Il Wi-Fi qui e\' gratis, ed e\' proprio questo che mi preoccupa: chiunque puo\' creare una rete con lo '
              'stesso nome della mia.'
              '|Ti autorizzo a provare un attacco man in the middle sulla rete di prova. Il telefono di prova e\' sul '
              'tavolino accanto al bancone.'
              '|E\' tutto simulato: si prova solo con il telefono di prova e con il mio collega Teo, mai con i '
              'clienti veri.')))
    r.npc('Gaia', 11.5, 7.5, 'npc_bh_cliente1', 'f', wander=900,
          lines='Vengo qui per il Wi-Fi gratis. Il caffè è una scusa.|Oggi vedo due reti con lo stesso nome. Strano, no?',
          angry='Ma sei fuori? Mi hai fatto cadere il telefono!',
          tip='Sulle reti pubbliche non entrare in banca e non scrivere password importanti.')
    r.npc('Olmo', 17.5, 7.4, 'npc_bh_cliente2', 'm', wander=900,
          lines='Il panino digitale non sazia, ma almeno è bello da vedere.|Bruno mi ha detto il nome giusto della rete. Conviene sempre chiederlo.',
          angry='Giù le mani dal mio panino!',
          tip='Prima di collegarti, chiedi al personale il nome esatto della rete.')
    r.npc('Tilde', 8.5, 6.5, 'npc_bh_cliente3', 'f', wander=900, sit=False,
          lines='Cerco un tavolo con una presa. Missione impossibile.|Il mio telefono si collega da solo a ogni rete che ha già visto. L’ho appena disattivato.',
          angry='Guarda dove vai!',
          tip='Disattiva la connessione automatica al Wi-Fi: il telefono potrebbe fidarsi di una rete finta.')
    r.spawns.append(('default', 12 * T, 11 * T + T // 2))       # appena dentro, davanti all'uscita
    r.exits.append(('exit_bh_mitm', 11, 12, 2, 1, 'blackhat', 'from_house_bh_mitm'))
    return r


def interior_sqli():
    """Data, la banca dati di Boreale Archivi (bh_sqli). 22 x 14 tile, chiara e ordinata come l'atrio di una banca:
    pareti bianche imbottite, pavimento a scacchi, il caveau dell'archivio dietro i parapetti di vetro, l'ologramma
    di una scheda utente al centro. Si entra dall'angolo in basso a sinistra; il terminale e' vicino all'ingresso.
    """
    r = Room('house_bh_sqli', 22, 14, 'Data - Banca dati')
    W, H = r.W, r.H
    violet = ext.fore(ext.ACT['sqli'])
    shell(r, floor_kind=(6, 3), wall_block=(5, 0), exit_x=2, exit_w=2,
          wall_tone=(0.80, 1.0, (232, 222, 255)), floor_tone=(0.75, 0.90, (215, 200, 255)))

    # pavimenti: caveau in lamiera scura dietro i vetri, corridoio di lastre, circuito viola attorno al terminale
    paint_floor(r, region(W, H, [(x, y) for y in (3, 4, 5, 6) for x in list(range(1, 7)) + list(range(15, 21))]),
                (5, 0), (0.6, 0.8, (200, 190, 255)))
    paint_floor(r, region(W, H, [(x, y) for x in range(1, W - 1) for y in (7, 8)]), (3, 1))
    paint_floor(r, region(W, H, [(x, y) for x in range(1, 8) for y in range(9, 13)]), (3, 0), violet)

    # pareti
    r.put('neon_violet', 1, 1, wall=True)
    r.put('cam_wall_l', 7, 1, wall=True)
    r.put('sign_data_wall', 10, 1, wall=True)
    r.put('cam_wall_r', 14, 1, wall=True)
    r.put('neon_violet', 17, 1, wall=True)

    # caveau dell'archivio (righe 3-4, contro la parete) dietro i parapetti di vetro (righe 5-6)
    for x, name in enumerate(('archive_a', 'archive_screen', 'archive_b', 'archive_a', 'archive_screen', 'archive_b'), 1):
        r.put(name, x, 3, top_above=False)
    for x, name in enumerate(('archive_screen', 'archive_b', 'archive_a', 'archive_screen', 'archive_b', 'archive_a'), 15):
        r.put(name, x, 3, top_above=False)
    r.put('glass_rail_a', 1, 5)
    r.put('plant_green', 5, 5)
    r.put('plant_blue', 16, 5)
    r.put('glass_rail_b', 17, 5)
    r.put('holo_record', 9, 3, base_h=3)

    # atrio (righe 8-10)
    r.put('kiosk_violet', 2, 9)
    r.put('desk_sqli', 4, 9)
    r.put('pillar_violet', 8, 9)
    r.put('counter_glass', 10, 10)
    r.put('booth_violet', 17, 9, base_h=3)
    r.put('bin_violet', 8, 12)

    # animazioni e persone
    r.anim('neon', 1, 1, 4, 1); r.anim('neon', 17, 1, 4, 1); r.anim('neon', 10, 1, 2, 1)
    for a in ((9, 3, 4, 4), (2, 9, 1, 2), (4, 9, 2, 2), (8, 9, 1, 2)): r.anim('holo', *a)
    r.npc('Ottavio', 11.5, 8.6, 'npc_bh_archivista', 'm', wander=900, sit=False,
          lines='Ogni armadio contiene migliaia di schede. Io so dove sta ognuna.|Una buona banca dati risponde solo alle domande che ha il permesso di sentire.',
          angry='Silenzio! E niente mani addosso, siamo in archivio!',
          tip='Dai a un sito solo i dati che servono davvero: quelli che non ha non possono rubarglieli.')
    r.npc('Nives', 15.5, 10.6, 'npc_bh_visitatrice', 'f', wander=900, sit=False,
          lines='Volevo sapere quali dati miei tengono qui. Me li hanno mostrati subito.|È un diritto di tutti: basta chiedere.',
          angry='Questo lo segno sul reclamo!',
          tip='Puoi chiedere a un’azienda quali dati ha su di te, e di cancellarli.')

    # oggetti
    r.terminals.append(('terminal', 5 * T, 11 * T))            # alla base della scrivania (punto)
    r.npcs.append(('Iris', 6 * T + T // 2, 11 * T + T // 2, dict(
        sprite='npc_iris', gender='f', story=True, dir='down',
        lines='Ciao, sono Iris, responsabile dei dati di Boreale Archivi. Qui a Data teniamo il nostro archivio.'
              '|Voglio sapere se il nostro sito di prova resiste a una SQL injection, prima che lo scopra qualcun altro.'
              '|Ecco la mia autorizzazione scritta: puoi attaccare solo prova.boreale.example, che contiene dati finti.'
              '|Il terminale e\' sulla scrivania qui accanto. E\' tutto simulato: nessuna query esce da questa stanza.')))
    r.spawns.append(('default', 3 * T, 12 * T + T // 2))        # appena dentro, davanti all'uscita
    r.exits.append(('exit_bh_sqli', 2, 13, 2, 1, 'blackhat', 'from_house_bh_sqli'))
    return r


def dance_floor(room, cells, colors):
    """Pista da ballo: le piastrelle bianche di Tile_A2-2 (blocco 3,0), ognuna ricolorata con uno dei colori a turno
    in diagonale, come le luci di una pista (CLAUDE.md §7.3 regola 4: solo ricolorazione, grana invariata)."""
    W, H = room.W, room.H
    g = region(W, H, cells)
    src = ext.a2_block(3, 0, f=ext.A2B)
    def s(x, y): return 1 if not (0 <= x < W and 0 <= y < H) else int(g[y][x])
    for x, y in cells:
        m = (s(x, y - 1), s(x + 1, y), s(x, y + 1), s(x - 1, y),
             s(x + 1, y - 1), s(x + 1, y + 1), s(x - 1, y + 1), s(x - 1, y - 1))
        room.paint('floor', x, y, ext.graded(ext.autotile_floor(src, m), colors[(x + y) % len(colors)]))


def interior_dos():
    """New Club, la discoteca del quartiere (bh_dos). 24 x 13 tile: pareti di mattoni scuri tinti di magenta (il colore
    del DoS sulla mappa esterna), palco del DJ e grande pista luminosa al centro, con chi balla; tornelli dei biglietti
    all'ingresso, salottino e tavolo alto. A sinistra, dietro la rete metallica, la cabina tecnica con il server dei
    biglietti: dalla sua console parte bh_dos, con Nadia accanto."""
    r = Room('house_bh_dos', 24, 13, 'New Club')
    W, H = r.W, r.H
    shell(r, floor_kind=(6, 0), wall_block=(5, 1), exit_x=19, exit_w=2, wall_sheet=A4B,
          wall_tone=(0.55, 0.50, (235, 150, 235)), floor_tone=(0.70, 0.55, (235, 160, 230)))
    paint_floor(r, region(W, H, [(x, y) for x in range(1, 7) for y in range(3, 7)]), (2, 0),
                (0.6, 0.75, (200, 200, 255)))
    dance_floor(r, [(x, y) for x in range(9, 17) for y in range(5, 10)],
                [(0.0, 0.85, ext.ACT['dos']), (0.0, 0.80, (90, 210, 255)), (0.0, 0.80, (170, 110, 255))])
    for x in range(9, 17): r.anim('dancefloor', x, 5, 1, 5)      # ogni fila di piastrelle va per conto suo
    paint_floor(r, region(W, H, [(x, y) for x in range(19, 21) for y in range(9, 12)]), (3, 1),
                (0.5, 0.8, (220, 200, 255)))

    # pareti
    r.put('cam_wall_l', 1, 1, wall=True)
    r.put('traffic_wall', 3, 1, wall=True)
    r.put('neon_club_tubes', 8, 1, wall=True)
    r.put('neon_club_swirl', 10, 1, wall=True)
    r.put('sign_newclub_wall', 12, 1, wall=True)
    r.put('neon_club_lines', 14, 1, wall=True)
    r.put('neon_wall_a', 16, 1, wall=True)
    r.put('neon_welcome', 19, 1, wall=True)
    r.put('cam_wall_r', 22, 1, wall=True)
    r.anim('holo', 3, 1, 2, 2)
    for x, y, w, h in ((8, 1, 2, 1), (10, 1, 2, 1), (12, 1, 2, 1), (14, 1, 2, 1), (16, 1, 2, 2)): r.anim('neon', x, y, w, h)

    # cabina tecnica (x 1-6): server e console contro la parete, rete metallica davanti con un varco
    r.put('rack_club', 1, 3, top_above=False)
    r.put('console_dos', 3, 3, top_above=False)
    r.put('ups_club', 6, 3)
    r.put('fence_chain', 1, 5)
    r.put('fence_chain', 5, 5)

    # palco: casse, droni delle luci, pedana del DJ (ci sta sopra)
    r.put('club_speaker', 8, 3, top_above=False)
    r.put('drone_lights', 10, 3, top_above=False)
    r.put('dj_deck', 12, 3, top_above=False, block=False)
    r.put('drone_lights', 14, 3, top_above=False)
    r.put('club_speaker', 16, 3, top_above=False)
    r.anim('holo', 10, 3, 2, 2); r.anim('holo', 14, 3, 2, 2)
    for name, x, y in (('light_col_p', 8, 5), ('light_col_b', 17, 5), ('light_col_v', 8, 8), ('light_col_g', 17, 8)):
        r.put(name, x, y); r.anim('holo', x, y, 1, 2)

    # a destra: locandina del concerto di stasera, distributore e salottino; a sinistra il tavolo alto al neon
    r.put('poster_concert', 19, 3); r.anim('holo', 19, 3, 1, 2)
    r.put('vending_club', 22, 3, top_above=False)
    r.put('armchair_pink', 19, 6); r.put('bench_neon_pink', 20, 6); r.put('armchair_blue', 22, 6)
    r.put('bar_pink', 2, 8, base_h=3, hit=(44, 93)); r.anim('neon', 2, 8, 4, 2)
    r.put('plant_violet', 1, 10)

    # ingresso: tornelli (si attraversano) e lettore dei biglietti
    r.put('turnstile_club', 19, 10, block=False)
    r.put('ticket_scanner', 21, 10)

    r.activities.append(('bh_dos', 4 * T, 5 * T))              # alla base della console (punto)
    r.npcs.append(('Nadia', 5 * T + T // 2, 4 * T + T // 2, dict(     # nella cabina, accanto al server
        sprite='npc_nadia', gender='f', story=True, dir='down',
        lines='Benvenuto al New Club! Sono Nadia, la gestrice.'
              '|L\'ultima volta che ho aperto la vendita dei biglietti, il sito e\' caduto. Nessuno ha rubato niente, '
              'ma nessuno riusciva a comprare.'
              '|Vuoi vedere che cosa e\' successo dentro il server? Ho ricostruito tutto sulla console, qui in cabina.'
              '|E\' una ricostruzione: nessuna richiesta esce da questa cabina.')))
    r.npc('DJ Vortex', 13, 4.8, 'npc_bh_dj', 'm', dance=True, emote='music',
          lines='Su le mani, Black Hat! Stasera si balla finché regge il server!|Se tutti chiedono una canzone nello stesso momento, non ne parte neanche una.',
          angry='Ehi! Giù dal palco!',
          tip='Se un servizio è bloccato da troppe richieste, insistere peggiora le cose: aspetta e riprova dopo.')
    BALLO = 'Ahia! Qui si balla, mica si picchia!'
    r.npc('Stella', 10.5, 7.4, 'npc_bh_ballo1', 'f', dance=True, emote='music', angry=BALLO,
          lines='Adoro questo pezzo!|Il biglietto l’ho comprato un minuto prima che il sito cadesse.',
          tip='Compra i biglietti solo sul sito ufficiale: quando va giù, spuntano le copie false.')
    r.npc('Rocco', 15.4, 7, 'npc_bh_ballo2', 'm', dance=True, angry=BALLO,
          lines='Non so ballare, ma con queste luci non se ne accorge nessuno.',
          tip='Diffida di chi rivende biglietti sui social: chiedi sempre una prova.')
    r.npc('Luce', 13.2, 8.7, 'npc_bh_ballo3', 'f', dance=True, emote='heart', angry=BALLO,
          lines='Le piastrelle seguono la musica. O sono io che seguo loro?',
          tip='Prima di pubblicare una foto, chiedi il permesso a chi c’è dentro.')
    r.npc('Iole', 11.6, 9.5, 'npc_bh_ballo4', 'f', dance=True, emote='music', angry=BALLO,
          lines='Balla con noi! La pista è di tutti.',
          tip='In un locale non lasciare il telefono sbloccato sul tavolo.')
    r.npc('Bastiano', 21.9, 9.4, 'npc_bh_buttafuori', 'm', story=True, dir='down',
          lines='Un biglietto, una persona. Niente spinte.|L’altra sera davanti ai tornelli c’erano mille persone senza biglietto: chi l’aveva è rimasto fuori. Al sito è successa la stessa cosa.')
    r.npc('Dina', 7.5, 7.5, 'npc_bh_cliente4', 'f', wander=900, sit=False,
          lines='Cerco le mie amiche. Con queste luci sembrano tutte uguali.|Per fortuna avevamo deciso un punto di ritrovo.',
          angry='Ma che modi!',
          tip='Condividi la tua posizione solo con chi conosci, e solo per il tempo che serve.')
    r.spawns.append(('default', 20 * T, 11 * T + T // 2))       # appena dentro, davanti all'uscita
    r.exits.append(('exit_bh_dos', 19, 12, 2, 1, 'blackhat', 'from_house_bh_dos'))
    return r


def interior_phishing():
    """Cybernetics Clinic (bh_phishing). 22 x 13 tile, divisa in due da una parete: a sinistra la clinica di facciata,
    pulita e vuota («dentro, nessuno cura nessuno»), a destra il laboratorio delle esche di Vera. Si entra a sinistra
    e si vede subito il passaggio in basso verso il laboratorio.
    """
    r = Room('house_bh_phishing', 22, 13, 'Cybernetics Clinic')
    W, H = r.W, r.H
    green = ext.fore(ext.ACT['phishing'])
    shell(r, floor_kind=(6, 3), wall_block=(5, 0), exit_x=6, exit_w=2, partition=(11, 6),
          wall_tone=(0.78, 1.0, (215, 245, 232)), floor_tone=(0.78, 0.7, (215, 245, 232)))

    # pavimenti: lamiera scura nel laboratorio, circuito verde attorno alla scrivania di Vera
    lab = [(x, y) for x in range(12, 21) for y in range(3, 12)]
    paint_floor(r, region(W, H, lab), (5, 0), (0.6, 0.8, (185, 225, 210)))
    paint_floor(r, region(W, H, [(x, y) for x in range(13, 17) for y in range(4, 7)]), (3, 0), green)

    # pareti
    r.put('cross_sign', 1, 1, wall=True)
    r.put('sign_clinic_wall', 3, 1, wall=True)
    r.put('flat_line', 5, 1, wall=True)
    r.put('neon_green', 7, 1, wall=True)
    r.put('target_board', 12, 1, wall=True)
    r.put('hook_sign', 17, 1, wall=True)
    r.put('cam_wall_r', 20, 1, wall=True)

    # clinica: macchinari in fila contro la parete, accettazione, attesa
    r.put('pod_green', 1, 3, top_above=False)
    r.put('tank_green', 3, 3, top_above=False)
    r.put('surgeon_robot', 5, 3, top_above=False)
    r.put('pod_blue', 7, 3, top_above=False)
    r.put('tubes_cyan', 9, 3, top_above=False)
    r.put('counter_clinic', 1, 6)
    r.put('light_col_green', 10, 6)
    r.put('kiosk_info', 4, 6)
    for x in (1, 2, 3):
        r.put('chair_wait', x, 11, block=False)
    r.put('plant_wait', 4, 11)

    # laboratorio: scrivania sotto la bacheca, server, tavolo con i telefoni
    r.put('server_tall', 12, 3, top_above=False)
    r.put('mail_desk', 13, 3, top_above=False)
    r.put('server_dark', 19, 3, top_above=False)
    r.put('server_tall', 20, 3, top_above=False)
    r.put('phones_table', 19, 7)
    r.put('id_holo', 13, 9)
    r.put('plant_wait', 20, 11)

    # animazioni e persone
    for a in ((3, 3, 2, 2), (1, 3, 2, 2), (7, 3, 2, 2), (9, 3, 2, 2), (10, 6, 1, 2), (19, 7, 2, 2), (13, 9, 2, 2)): r.anim('holo', *a)
    for a in ((1, 1, 1, 1), (5, 1, 2, 1), (7, 1, 2, 1), (17, 1, 2, 2)): r.anim('neon', *a)
    for x in (1, 2, 3): r.seat(x + .5, 11.9)
    r.npc('Gino', 6.5, 8.6, 'npc_bh_paziente', 'm', wander=900,
          lines='Sono qui per il mal di schiena. Aspetto da tre ore e non ho ancora visto un medico.|Mi hanno mandato un messaggio: «Visita gratis, clicca subito». Forse dovevo farmi qualche domanda.',
          angry='La schiena! Proprio lì!',
          tip='Un’offerta gratis che mette fretta è quasi sempre un’esca. Cerca tu il numero e chiama.')
    r.npc('Lara', 17.5, 7.6, 'npc_bh_assistente', 'f', wander=900, sit=False,
          lines='Catalogo messaggi truffa per Vera. Ce n’è uno per ogni debolezza: fretta, paura, curiosità.|Il più riuscito? «Il tuo pacco è fermo». Ci casca chiunque aspetti un pacco.',
          angry='Ehi! Adesso devo riordinare tutto da capo!',
          tip='Quando un messaggio ti fa agitare, fermati: è proprio quello che vuole chi l’ha scritto.')

    # oggetti
    r.activities.append(('bh_phishing', 14 * T, 5 * T))        # alla base della scrivania (punto)
    r.npcs.append(('Vera', 15 * T + T // 2, 5 * T, dict(
        sprite='npc_vera', gender='f', story=True, dir='left',
        lines='Se cerchi un dottore, hai sbagliato porta. Io sono Vera: qui si studiano le persone, non le malattie.'
              '|Sulla bacheca ci sono sei profili. Leggi che cosa raccontano di sé e capirai chi cliccherebbe, e perché.'
              '|La postazione è la scrivania sotto la bacheca. È una simulazione: le persone sono inventate e nessuna mail esce da questa stanza.')))
    r.spawns.append(('default', 7 * T, 11 * T + T // 2))        # appena dentro, davanti all'uscita
    r.exits.append(('exit_bh_phishing', 6, 12, 2, 1, 'blackhat', 'from_house_bh_phishing'))
    return r


INTERIORS = {
    'ssh': interior_ssh,
    'mitm': interior_mitm,
    'sqli': interior_sqli,
    'dos': interior_dos,
    'phishing': interior_phishing,
}


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(args) != 1 or args[0] not in INTERIORS:
        sys.exit(f'uso: python3 tools/gen_blackhat_interiors.py <{"|".join(INTERIORS)}> [--force]')
    INTERIORS[args[0]]().write('--force' in sys.argv)


if __name__ == '__main__':
    main()
