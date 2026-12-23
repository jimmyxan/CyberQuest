#!/usr/bin/env python3
"""Genera gli interni del villaggio Black Hat (mappe house_bh_*), uno alla volta.

Pack: Cyberpunk City (RPG Maker, grana 1 px), lo stesso dell'esterno -> charScale 32, viewHeight 540 (CLAUDE.md §7).
Nessun pezzo di altri pack, nessun ingrandimento o riduzione. Riusa le funzioni di gen_blackhat_map.py
(lettura del pack, autotile A2 e A4, ricolorazione) senza modificarlo.

Ogni interno ha il suo atlante, cosi' aggiungere o rifinire un interno non sposta le tile degli altri (CLAUDE.md §8.1):
  assets/tilesets/house_bh_<nome>_props.png   (atlante delle sole tile usate)
  maps/tilesets/house_bh_<nome>_props.tsx     (tileset esterno per Tiled)
  maps/house_bh_<nome>.tmx                    (sorgente da modificare in Tiled)
  maps/house_bh_<nome>.tmj                    (JSON con il tileset incorporato, per Phaser)

Interni disponibili: ssh (Port22, la server farm), mitm (Data Bar, il bar col Wi-Fi gratis), sqli (Data, la banca dati),
dos (New Club, la discoteca).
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
    'pa_speaker': (B(2), 12, 0, 2, 2),      # casse dell'impianto audio, ai lati del palco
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
}

_pieces = {}
def piece(name):
    """Pezzo ritagliato sul contenuto e riallineato su tile da 48: (immagine, larghezza, altezza in tile)."""
    if name not in _pieces:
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

    def __init__(self, name, w, h, title):
        self.name, self.W, self.H, self.title = name, w, h, title
        self.cells = {n: [[None] * w for _ in range(h)] for n in self.LAYERS}
        self.solid = [[False] * w for _ in range(h)]
        self.used = set()
        self.spawns, self.npcs, self.activities, self.exits = [], [], [], []
        self.terminals = []

    def paint(self, layer, x, y, im):
        cur = self.cells[layer][y][x]
        if cur is None:
            cur = Image.new('RGBA', (T, T))
        cur = cur.copy(); cur.alpha_composite(im)
        self.cells[layer][y][x] = cur

    def put(self, name, x, y, layer='furniture', top_above=True, block=True, wall=False, base_h=1):
        """Pezzo con l'angolo in alto a sinistra in (x, y). Su un pavimento: le ultime `base_h` righe in `layer`
        e bloccano, le righe sopra vanno in `above` (ci si passa dietro). Su una parete (wall=True): tutto in `walls`."""
        im, w, h = piece(name)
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
                if block and (base or not top_above):
                    self.solid[cy][cx] = True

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

        props = [{'name': 'title', 'type': 'string', 'value': self.title},
                 {'name': 'village', 'type': 'string', 'value': 'blackhat'},
                 {'name': 'charScale', 'type': 'int', 'value': 32},       # CLAUDE.md §7.2
                 {'name': 'viewHeight', 'type': 'int', 'value': 540}]     # CLAUDE.md §7.1, come l'esterno
        order, ogroups = list(self.LAYERS), list(groups)
        (MAPS / 'tilesets').mkdir(parents=True, exist_ok=True)
        (MAPS / 'tilesets' / f'{atlas_name}.tsx').write_text(
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            f'<tileset version="1.10" tiledversion="1.11.0" name="{atlas_name}" tilewidth="{T}" '
            f'tileheight="{T}" tilecount="{ts["tilecount"]}" columns="{cols}">\n'
            f' <image source="../../assets/tilesets/{atlas_name}.png" width="{ts["imagewidth"]}" '
            f'height="{ts["imageheight"]}"/>\n</tileset>\n')

        def esc(v):
            return str(v).replace('&', '&amp;').replace('"', '&quot;').replace('<', '&lt;')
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


def shell(room, floor_kind, wall_block, exit_x, exit_w, wall_sheet=A4, wall_tone=WALL_TONE, floor_tone=FLOOR_TONE):
    """Guscio della stanza alla maniera di RPG Maker: soffitto (riga 0, colonne laterali, riga in fondo),
    parete alta 2 tile (righe 1-2), pavimento (dalla riga 3). Varco nel muro sud per l'uscita.
    wall_block e' un blocco (col, riga) del foglio A4 wall_sheet; floor_kind un blocco di Tile_A2-3."""
    W, H = room.W, room.H
    ceil = [[False] * W for _ in range(H)]
    for y in range(H):
        for x in range(W):
            if y == 0 or x == 0 or x == W - 1 or (y == H - 1 and not exit_x <= x < exit_x + exit_w):
                ceil[y][x] = True
    face = [[(y in (1, 2) and 0 < x < W - 1) for x in range(W)] for y in range(H)]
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
    """Port22, la server farm (bh_ssh). 14 x 11 tile: parete in alto (righe 1-2), pavimento righe 3-9, uscita a sud.

        0 1 2 3 4 5 6 7 8 9 10 11 12 13
     0  soffitto
     1  # cam tubi---- .  . neon---- .  cam #     pareti: telecamere, tubi, quadro, neon ambra
     2  # .  .  .  .  . . quadro  .  .  .  #
     3  # rack rack r r r [schermo] rack rack rack   rack contro la parete (2 tile)
     4  # ...
     5  # griglia del corridoio freddo ........ #
     6  # rack rack r  .  [post.] . . r rack rack #   isola: rack e postazione bh_ssh con Sally
     7  # ...                Sally            #
     8  # pc .  .  .  .  .  sedia . .  .  .  #
     9  # casse    .  .  . spawn . .  drone cestino #
    10  soffitto ...... [uscita] ...... soffitto
    """
    r = Room('house_bh_ssh', 14, 11, 'Port22 - Server farm')
    W, H = r.W, r.H
    shell(r, floor_kind=(3, 1), wall_block=(2, 1), exit_x=6, exit_w=2)

    # pavimenti: griglie del corridoio freddo (riga 5) e circuito attorno alla postazione
    paint_floor(r, region(W, H, [(x, 5) for x in range(1, W - 1)]), (2, 0))
    paint_floor(r, region(W, H, [(x, y) for x in range(5, 9) for y in range(8, 10)]), (3, 0))

    # pareti
    r.put('cam_wall_l', 1, 1, wall=True)
    r.put('pipes_wall', 2, 1, wall=True)
    r.put('wall_box', 7, 2, wall=True)
    r.put('neon_amber', 8, 1, wall=True)
    r.put('cam_wall_r', 12, 1, wall=True)

    # fila di rack contro la parete (righe 3-4): tutta solida, dietro c'e' il muro
    for name, x in (('rack_pair_a', 1), ('rack_led_a', 3), ('rack_led_b', 4), ('rack_tall_a', 5),
                    ('wall_monitor', 6), ('rack_pair_b', 8), ('rack_pair_d', 10), ('rack_led_c', 12)):
        r.put(name, x, 3, top_above=False)

    # isola (righe 6-7): parte alta in `above`, base solida
    r.put('rack_pair_c', 1, 6)
    r.put('rack_tall_b', 3, 6)
    r.put('desk_ssh', 6, 6)
    r.put('rack_pair_e', 11, 6)
    r.put('rack_led_d', 10, 6)

    # arredo minore
    r.put('chair_office', 5, 7, block=True)
    r.put('pc_towers', 1, 8)
    r.put('crate_open', 1, 9)
    r.put('crate_tools', 2, 9)
    r.put('drone_parked', 11, 9, block=False)
    r.put('bin_recycle', 12, 9)

    # oggetti
    r.activities.append(('bh_ssh', 7 * T, 8 * T))               # alla base della postazione (punto)
    r.npcs.append(('Sally', 8 * T + T // 2, 7 * T + T // 2, dict(
        sprite='npc_segnaposto', gender='f', story=True,
        lines='Ciao, sono Sally e mi occupo di Port22, la server farm del quartiere.'
              '|Uno dei nostri server ha una password debole: voglio sapere quanto resiste a un attacco.'
              '|Hai la mia autorizzazione scritta. Il terminale di addestramento e\' sulla postazione davanti ai rack.'
              '|E\' tutto simulato: nessun comando esce da questa stanza.')))
    r.spawns.append(('default', 7 * T, 9 * T + T // 2))         # appena dentro, davanti all'uscita
    r.exits.append(('exit_bh_ssh', 6, 10, 2, 1, 'blackhat', 'from_house_bh_ssh'))
    return r


def interior_mitm():
    """Data Bar, il bar col Wi-Fi gratis (bh_mitm). 14 x 11 tile: parete in alto (righe 1-2), pavimento righe 3-9,
    uscita a sud. Pareti a circuito azzurre, il colore del MITM sulla mappa esterna.

        0 1 2 3 4 5 6 7 8 9 10 11 12 13
     0  soffitto
     1  # cam [neon azzurro--] .  .  .  kanji [neon] . cam #      pareti: telecamere, neon
     2  # [mensole][mensole][menu ] . router kanji .  .  .  #      mensole delle bottiglie, router del locale
     3  # dietro il bancone ...... Bruno frigo [divanetti--] #
     4  # [bancone][bancone][bancone] .  frigo [ portatile ] #
     5  # .  .  .  .  .  .  .  .  [di vetro    ] #
     6  # sedie .  [tav.] .  .  .  sedie .  .  #                    tavolino col telefono di prova (bh_mitm)
     7  # [tav.] . [bh_mitm] . .  [tav.] . pianta #
     8  # [    ] .  .  .  .  .  [    ] . [    ] #
     9  # cestino .  .  .  spawn .  .  .  pianta #
    10  soffitto ...... [uscita] ...... soffitto
    """
    r = Room('house_bh_mitm', 14, 11, 'Data Bar')
    W, H = r.W, r.H
    shell(r, floor_kind=(4, 2), wall_block=(2, 2), exit_x=6, exit_w=2, wall_sheet=A4B)

    # pavimenti: lamiera dietro il bancone, circuito attorno al tavolino di bh_mitm
    paint_floor(r, region(W, H, [(x, 3) for x in range(1, 8)]), (0, 1))
    paint_floor(r, region(W, H, [(x, y) for x in range(3, 7) for y in range(6, 9)]), (3, 0))

    # pareti
    r.put('cam_wall_l', 1, 1, wall=True)
    r.put('neon_tube_cyan', 2, 1, wall=True)
    r.put('bar_shelf_bottles', 1, 2, wall=True)
    r.put('bar_shelf_screen', 3, 2, wall=True)
    r.put('bar_menu', 5, 2, wall=True)
    r.put('router_wall', 8, 2, wall=True)
    r.put('neon_kanji', 9, 1, wall=True)
    r.put('neon_panel', 10, 1, wall=True)
    r.put('cam_wall_r', 12, 1, wall=True)

    # bancone (riga 4) con il frigo delle bibite che lo chiude; dietro, Bruno
    for name, x in (('counter_a', 1), ('counter_b', 3), ('counter_c', 5)):
        r.put(name, x, 4)
    r.put('vending_drinks', 8, 3, top_above=False)
    r.put('booth_glass', 9, 3, top_above=False)

    # tavolini: quello di bh_mitm accanto al bancone, due dei clienti
    r.put('table_holo', 4, 6, top_above=False)
    r.paint('furniture', 5, 6, piece('phone_test')[0])
    r.put('chair_green', 1, 6, block=True)
    r.put('chair_orange', 2, 6, block=True)
    r.put('table_green', 1, 7, top_above=False)
    r.put('chair_pink', 9, 6, block=True)
    r.put('chair_office', 10, 6, block=True)
    r.put('table_food', 9, 7, top_above=False)
    r.paint('furniture', 10, 4, piece('laptop')[0])           # un cliente lavora sui divanetti
    r.put('plant_tall', 12, 7)
    r.put('bin_trash', 1, 9)

    # oggetti
    r.activities.append(('bh_mitm', 5 * T, 8 * T))              # alla base del tavolino (punto)
    r.npcs.append(('Bruno', 7 * T + T // 2, 3 * T + T // 2, dict(
        sprite='npc_segnaposto', gender='m', story=True,
        lines='Benvenuto al Data Bar! Sono Bruno, il gestore.'
              '|Il Wi-Fi qui e\' gratis, ed e\' proprio questo che mi preoccupa: chiunque puo\' creare una rete con lo '
              'stesso nome della mia.'
              '|Ti autorizzo a provare un attacco man in the middle sulla rete di prova. Il telefono di prova e\' sul '
              'tavolino accanto al bancone.'
              '|E\' tutto simulato: si prova solo con il telefono di prova e con il mio collega Teo, mai con i '
              'clienti veri.')))
    r.spawns.append(('default', 7 * T, 9 * T + T // 2))         # appena dentro, davanti all'uscita
    r.exits.append(('exit_bh_mitm', 6, 10, 2, 1, 'blackhat', 'from_house_bh_mitm'))
    return r


def interior_sqli():
    """Data, la banca dati di Boreale Archivi (bh_sqli). 18 x 12 tile, chiara e ordinata come l'atrio di una banca:
    pareti bianche imbottite, pavimento a scacchi, il caveau dell'archivio dietro i parapetti di vetro, l'ologramma
    di una scheda utente al centro. Si entra dall'angolo in basso a sinistra; il terminale e' vicino all'ingresso.

        0 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17
     0  soffitto
     1  # neon------  cam   [DATA]   cam  neon------ #     pareti bianche imbottite, insegna DATA, neon viola
     2  # .....                                       #
     3  # archivio x1-5 | [ologramma     ] | archivio x12-16    caveau dell'archivio
     4  # ...           | [scheda utente ] | ...
     5  # [vetro    ] p | [              ] | p [vetro     ] #  parapetti di vetro, piante
     6  # ...           | [              ] | ...
     7  # corridoio ...................................... #
     8  # . leggio [terminale] . .  [bancone di vetro]  [salottino  ] #
     9  # . .      Iris        . .  ...           cubo  [d'attesa   ] #
    10  # . spawn  . . . . .  . . . . . . . . . . . .  [           ] #
    11  soffitto [uscita] soffitto .............................
    """
    r = Room('house_bh_sqli', 18, 12, 'Data - Banca dati')
    W, H = r.W, r.H
    violet = ext.fore(ext.ACT['sqli'])
    shell(r, floor_kind=(6, 3), wall_block=(5, 0), exit_x=2, exit_w=2,
          wall_tone=(0.80, 1.0, (232, 222, 255)), floor_tone=(0.75, 0.90, (215, 200, 255)))

    # pavimenti: caveau in lamiera scura dietro i vetri, corridoio di lastre, circuito viola attorno al terminale
    paint_floor(r, region(W, H, [(x, y) for y in (3, 4, 5, 6) for x in list(range(1, 6)) + list(range(12, 17))]),
                (5, 0), (0.6, 0.8, (200, 190, 255)))
    paint_floor(r, region(W, H, [(x, 7) for x in range(1, W - 1)]), (3, 1))
    paint_floor(r, region(W, H, [(x, y) for x in range(1, 8) for y in range(8, 11)]), (3, 0), violet)

    # pareti
    r.put('neon_violet', 1, 1, wall=True)
    r.put('cam_wall_l', 6, 1, wall=True)
    r.put('sign_data_wall', 8, 1, wall=True)
    r.put('cam_wall_r', 11, 1, wall=True)
    r.put('neon_violet', 13, 1, wall=True)

    # caveau dell'archivio (righe 3-4, contro la parete) dietro i parapetti di vetro (righe 5-6)
    for x, name in enumerate(('archive_a', 'archive_screen', 'archive_b', 'archive_a', 'archive_screen'), 1):
        r.put(name, x, 3, top_above=False)
    for x, name in enumerate(('archive_screen', 'archive_b', 'archive_a', 'archive_screen', 'archive_b'), 12):
        r.put(name, x, 3, top_above=False)
    r.put('glass_rail_a', 1, 5)
    r.put('plant_green', 5, 5)
    r.put('plant_blue', 12, 5)
    r.put('glass_rail_b', 13, 5)
    r.put('holo_record', 7, 3, base_h=3)

    # atrio (righe 8-10)
    r.put('kiosk_violet', 2, 8)
    r.put('desk_sqli', 4, 8)
    r.put('pillar_violet', 7, 8)
    r.put('counter_glass', 8, 8)
    r.put('booth_violet', 13, 7, base_h=3)
    r.put('bin_violet', 1, 10)

    # oggetti
    r.terminals.append(('terminal', 5 * T, 10 * T))            # alla base della scrivania (punto)
    r.npcs.append(('Iris', 6 * T + T // 2, 10 * T + T // 2, dict(
        sprite='npc_segnaposto', gender='f', story=True,
        lines='Ciao, sono Iris, responsabile dei dati di Boreale Archivi. Qui a Data teniamo il nostro archivio.'
              '|Voglio sapere se il nostro sito di prova resiste a una SQL injection, prima che lo scopra qualcun altro.'
              '|Ecco la mia autorizzazione scritta: puoi attaccare solo prova.boreale.example, che contiene dati finti.'
              '|Il terminale e\' sulla scrivania qui accanto. E\' tutto simulato: nessuna query esce da questa stanza.')))
    r.spawns.append(('default', 3 * T, 10 * T + T // 2))        # appena dentro, davanti all'uscita
    r.exits.append(('exit_bh_sqli', 2, 11, 2, 1, 'blackhat', 'from_house_bh_sqli'))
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
    """New Club, la discoteca del quartiere (bh_dos). 20 x 11 tile, larga e bassa: pareti di mattoni scuri tinti di
    magenta (il colore del DoS sulla mappa esterna), pista da ballo luminosa al centro, palco del DJ con le casse e i
    droni delle luci contro la parete, tornelli dei biglietti all'ingresso. A sinistra, dietro la rete metallica, la
    cabina tecnica con il server dei biglietti: dalla sua console parte bh_dos, la dimostrazione di che cosa e'
    successo al server, con Nadia accanto, dentro la cabina.

        0 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19
     0  soffitto
     1  # cam [grafici] . . neon [NEW CLUB] neon neon . welcome cam #     mattoni scuri, insegne al neon
     2  # .  [traffico] . .  .  .  .  .  .  .  .  .  .  .  .  .  .  #
     3  # [server][console] . ups [cassa][DJ ][cassa][droni] locandina . . bibite #
     4  # [      ][bh_dos ] Nadia . [     ][    ][     ][     ] [       ] . . [    ] #
     5  # [rete ] varco [rete]  col [pista da ballo     ] col poltr.[panca]poltr. #
     6  # [     ] .  .  [     ]  [ ] [  luminosa        ] [ ] . [     ] #
     7  # . . . . . . . . [                  ] . . .  .  . #
     8  # [panca] poltr. . .  [                  ] . [tornelli] lettore #
     9  # . . . . . . . . . . . . . . . spawn . . #
    10  soffitto ...................... [uscita] .. soffitto
    """
    r = Room('house_bh_dos', 20, 11, 'New Club')
    W, H = r.W, r.H
    shell(r, floor_kind=(6, 0), wall_block=(5, 1), exit_x=15, exit_w=2, wall_sheet=A4B,
          wall_tone=(0.55, 0.50, (235, 150, 235)), floor_tone=(0.70, 0.55, (235, 160, 230)))

    # pavimenti: grigliato della cabina tecnica, pista da ballo luminosa, lastre davanti ai tornelli
    paint_floor(r, region(W, H, [(x, y) for x in range(1, 7) for y in range(3, 7)]), (2, 0),
                (0.6, 0.75, (200, 200, 255)))
    dance_floor(r, [(x, y) for x in range(8, 14) for y in range(5, 9)],
                [(0.0, 0.85, ext.ACT['dos']), (0.0, 0.80, (90, 210, 255)), (0.0, 0.80, (170, 110, 255))])
    paint_floor(r, region(W, H, [(x, y) for x in range(15, 17) for y in range(7, 10)]), (3, 1),
                (0.5, 0.8, (220, 200, 255)))

    # pareti
    r.put('cam_wall_l', 1, 1, wall=True)
    r.put('traffic_wall', 3, 1, wall=True)
    r.put('neon_club_tubes', 7, 1, wall=True)
    r.put('sign_newclub_wall', 9, 1, wall=True)
    r.put('neon_club_swirl', 11, 1, wall=True)
    r.put('neon_club_lines', 13, 1, wall=True)
    r.put('neon_welcome', 16, 1, wall=True)
    r.put('cam_wall_r', 18, 1, wall=True)

    # cabina tecnica (x 1-6): server e console contro la parete, rete metallica davanti con un varco
    r.put('rack_club', 1, 3, top_above=False)
    r.put('console_dos', 3, 3, top_above=False)
    r.put('ups_club', 6, 3)
    r.put('fence_chain', 1, 5)
    r.put('fence_chain', 5, 5)

    # palco: casse, consolle del DJ, droni delle luci
    r.put('pa_speaker', 7, 3, top_above=False)
    r.put('dj_deck', 9, 3, top_above=False)
    r.put('pa_speaker', 11, 3, top_above=False)
    r.put('drone_lights', 13, 3, top_above=False)

    # attorno alla pista: colonne luminose
    r.put('light_col_p', 7, 5)
    r.put('light_col_b', 14, 5)
    r.put('light_col_v', 7, 7)
    r.put('light_col_g', 14, 7)

    # a destra: locandina del concerto di stasera e salottino attorno a una panca di vetro
    r.put('poster_concert', 15, 3)
    r.put('vending_club', 18, 3)
    r.put('armchair_pink', 15, 5)
    r.put('bench_neon_pink', 16, 5)
    r.put('armchair_blue', 18, 5)
    r.put('bench_neon_cyan', 1, 8)
    r.put('armchair_pink', 3, 8)

    # ingresso: tornelli (si attraversano) e lettore dei biglietti
    r.put('turnstile_club', 15, 8, block=False)
    r.put('ticket_scanner', 17, 8)

    # oggetti
    r.activities.append(('bh_dos', 4 * T, 5 * T))              # alla base della console (punto)
    r.npcs.append(('Nadia', 5 * T + T // 2, 4 * T + T // 2, dict(     # nella cabina, accanto al server
        sprite='npc_segnaposto', gender='f', story=True,
        lines='Benvenuto al New Club! Sono Nadia, la gestrice.'
              '|L\'ultima volta che ho aperto la vendita dei biglietti, il sito e\' caduto. Nessuno ha rubato niente, '
              'ma nessuno riusciva a comprare.'
              '|Vuoi vedere che cosa e\' successo dentro il server? Ho ricostruito tutto sulla console, qui in cabina.'
              '|E\' una ricostruzione: nessuna richiesta esce da questa cabina.')))
    r.spawns.append(('default', 16 * T, 9 * T + T // 2))        # appena dentro, davanti all'uscita
    r.exits.append(('exit_bh_dos', 15, 10, 2, 1, 'blackhat', 'from_house_bh_dos'))
    return r


INTERIORS = {
    'ssh': interior_ssh,
    'mitm': interior_mitm,
    'sqli': interior_sqli,
    'dos': interior_dos,
}


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(args) != 1 or args[0] not in INTERIORS:
        sys.exit(f'uso: python3 tools/gen_blackhat_interiors.py <{"|".join(INTERIORS)}> [--force]')
    INTERIORS[args[0]]().write('--force' in sys.argv)


if __name__ == '__main__':
    main()
