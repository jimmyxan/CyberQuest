#!/usr/bin/env python3
"""Genera la mappa del villaggio White Hat: piazza centrale e 8 quartieri attorno (griglia 3x3).

Modello: tools/gen_redhat_map.py. Pack principale: Modern Exteriors 48x48 (charScale 48).
Pochi pezzi da altri pack (CLAUDE.md §7.3, da approvare dal gruppo), usati senza ingrandimento perche' senza
una taglia riconoscibile: ologrammi di Cyberpunk City vicino alla sbarra per Black Hat, felci, rocce e cespugli
di Green Apocalypse nel boschetto a nord-ovest.

    NO  Centro Password (wh_password)   N  Parco del Lago          NE  Accademia di Crittografia (wh_crypto)
    O   Borgo delle Ville               ·  PIAZZA CENTRALE         E   Mercato  -> sbarra verso Black Hat
    SO  Ufficio Protocolli (wh_protocols) S Zona Sport             SE  Caserma dei Pompieri

Scrive:
  assets/tilesets/me_terrains.png, me_city_terrains.png   (copie dei fogli del pack, identiche a quelle di Red Hat)
  assets/tilesets/whitehat_props.png                       (atlante dei soli pezzi usati, entro 4096 px per lato)
  maps/tilesets/whitehat_props.tsx                         (tileset esterno per Tiled; gli altri due esistono gia')
  maps/whitehat.tmx                                        (sorgente da modificare in Tiled)
  maps/whitehat.tmj                                        (JSON con tileset incorporati, per Phaser)

Dopo la prima generazione la fonte e' il .tmx: lo script non lo sovrascrive senza --force
(e con --force ne salva prima una copia .bak). La mappa e il suo atlante vanno insieme (CLAUDE.md §8.1):
quando la mappa passa a Tiled, lo script non si usa piu' e l'atlante si congela.

Uso: python tools/gen_whitehat_map.py [--force]
Richiede Pillow e, nella radice, i pack modernexteriors-win/, "Green Apocalypse/" e "Cyberpunk City-5/".

Segnaposto (da completare quando esisteranno gli interni e il villaggio Black Hat):
  - le attivita' wh_password, wh_crypto, wh_protocols sono punti `activity` davanti alla porta del rispettivo
    edificio; con gli interni (house_wh_*) diventeranno `door` qui e `activity` + `exit` nell'interno (§8.4);
  - gli spawn from_house_wh_* sono gia' davanti alle porte;
  - il viale est arriva al bordo (x 118-119, y 47-48) ma e' chiuso da una sbarra e da una collisione: li' andra' il
    `portal` verso `blackhat` quando esistera' maps/blackhat.tmj (check_map.py rifiuta un portal verso una mappa assente);
  - gli NPC usano nomi di sprite provvisori (npc_*), da sostituire con quelli di CHARACTERS in assets.config.js.
"""
import json, random, re, shutil, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PACK = ROOT / 'modernexteriors-win/Modern_Exteriors_48x48/ME_Theme_Sorter_48x48'
OTHER = {'cp': ROOT / 'Cyberpunk City-5', 'ga': ROOT / 'Green Apocalypse'}
TILESETS_IMG = ROOT / 'assets/tilesets'
MAPS = ROOT / 'maps'
NAME, ATLAS = 'whitehat', 'whitehat_props'
T, W, H = 48, 120, 100
ATLAS_COLS = 80                                   # 3840 px di larghezza

FULL_SHEETS = {
    'me_terrains': '1_Terrains_and_Fences_48x48.png',
    'me_city_terrains': '2_City_Terrains_48x48.png',
}

# nome logico -> pezzo. Stringa = PNG "Singles" di Modern Exteriors (nome senza prefissi, vedi me_index);
# tupla = ritaglio (pack, foglio, colonna, riga, larghezza, altezza) da un foglio RPG Maker di un altro pack.
PIECES = {
    # --- edifici delle attivita': tre edifici diversi
    'office': 'Office_Example_2',                          # Centro Password (insegna inventata "G-NERIC CORP")
    'school': 'School_School_1',                           # Accademia di Crittografia
    'post_office': 'Post_Office_Building_1',               # Ufficio Protocolli
    # --- altri edifici
    'clock_tower': 'School_Clock_Tower_1',
    'fire_station': 'Fire_Station_Building',
    'country_house': 'Additional_Houses_Country_House',
    'one_story': 'Additional_Houses_One_Story_House',
    'terraced': 'Additional_Houses_Terraced_House_1',
    'tree_house': 'Villas_Tree_House_1',
    **{f'villa_{i}': f'Villas_Villa_{i}' for i in (1, 2, 3, 4)},
    'market_big': 'Shopping_Center_and_Markets_Market_Big_1',
    'market_medium': 'Shopping_Center_and_Markets_Market_Medium_1',
    'market_medium_2': 'Shopping_Center_and_Markets_Market_Medium_2',
    'market_small': 'Shopping_Center_and_Markets_Market_Small_1',
    'market_small_2': 'Shopping_Center_and_Markets_Market_Small_5',
    'icecream': 'City_Props_Kiosk_Icecream',
    'parking_booth': 'Police_Station_Parking_Booth_1', 'auto_barrier': 'Police_Station_Automatic_Barrier_1',
    # --- piazza
    'fountain': 'Garden_Fountain_3_1', 'kiosk': 'City_Props_Kiosk_Infopoint_1', 'statue': 'Garden_Grey_Statue',
    # --- quartieri
    'angel': 'Garden_Angel_Statue_1', 'flag': 'School_Flag_1', 'school_bench': 'School_Bench_1',
    'fishing_spot': 'Camping_Fishing_Spot_1', 'bbq': 'Camping_Barbecue_1', 'picnic': 'Camping_Benched_Table_1',
    'birdhouse': 'Garden_Blue_Big_Bird_House', 'birdhouse_2': 'Garden_Red_Big_Bird_House',
    'birdhouse_3': 'Garden_Pink_Big_Bird_House', 'birdhouse_4': 'Garden_Brown_Big_Bird_House',
    'lemonade': 'Villas_Lemonade_Stand_1', 'trampoline': 'Villas_Villa_Yard_Toy_Trampoline_1',
    'sandbox': 'Villas_Villa_Yard_Toy_Sand_Box_1',
    'market_table': 'Garage_Sales_Table_1', 'market_table_2': 'Garage_Sales_Table_2',
    'carts': 'Shopping_Center_and_Markets_Shopping_Carts_1',
    'post_truck': 'Post_Office_Truck_Left_Side', 'packages': 'Post_Office_Multiple_Packages_1',
    'mailbox_red': 'Post_Office_Red_Mailbox_1_Front', 'mailbox_blue': 'Post_Office_Blue_Mailbox_1_Front',
    'fire_truck': 'Fire_Station_Fire_Truck_Left', 'hydrant_big': 'Fire_Station_Fire_Hydrant',
    'hose': 'Fire_Station_Fire_Hydrant_Tube_Composition', 'garage_signboard': 'Garage_Sales_Signboard_1',
    'fence_l': 'Additional_Houses_Fence_1_Bottom_Left', 'fence_m': 'Additional_Houses_Fence_1_Bottom_Middle',
    'fence_r': 'Additional_Houses_Fence_1_Bottom_Right',
    'basket_court': 'School_Basketball_Court_3', 'soccer_court': 'School_Soccer_Court_1',
    'stands': 'School_Stands_1', 'stadium_light': 'School_Stadium_Light_1',
    # --- arredo urbano
    'bench': 'City_Props_Bench_1', 'lamp': 'City_Props_Street_Lamp_5', 'info_sign': 'City_Props_Info_Sign_1',
    'flowers': 'City_Props_Flower_Bush_1', 'flowers_2': 'City_Props_Flower_Bush_2',
    'hydrant': 'City_Props_Hydrant_1', 'trash': 'City_Props_Trashbin_1', 'mailbox': 'City_Props_Mailbox_1',
    'barrier': 'City_Props_Stop_Barrier_Up_Front', 'road_sign': 'City_Props_Traffic_Sign_5',
    'hedge_l': 'Garden_Grass_Wall_1_1', 'hedge_m': 'Garden_Grass_Wall_1_2', 'hedge_r': 'Garden_Grass_Wall_1_3',
    'car_blue': 'Vehicles_Car_Left_1', 'car_red': 'Vehicles_Car_Left_5', 'car_green': 'Vehicles_Car_Right_3',
    # --- vegetazione
    'tree_round': 'City_Props_Tree_3', 'tree_leafy': 'City_Props_Tree_1', 'tree_big': 'City_Props_Tree_11',
    'cypress': 'City_Props_Tree_5', 'tree_planter': 'City_Props_Tree_7', 'bush': 'Garden_Bush_1',
    # --- altri pack (1 px di grana, usati come sono: §7.3 regola 2, primo punto)
    'holo_cyan': ('cp', 'tile-B-06.png', 4, 2, 2, 2), 'holo_purple': ('cp', 'tile-B-06.png', 14, 2, 2, 2),
    'fern': ('ga', 'tile-B-02.png', 0, 0, 2, 2), 'fern_small': ('ga', 'tile-B-02.png', 4, 0, 1, 2),
    'rock_moss': ('ga', 'tile-B-02.png', 12, 6, 2, 2), 'rock_moss_2': ('ga', 'tile-B-02.png', 14, 6, 2, 2),
    'bush_wild': ('ga', 'tile-B-01.png', 4, 14, 2, 2), 'grass_tall': ('ga', 'tile-B-01.png', 0, 14, 2, 2),
}

# (righe in alto nel livello `above`, basi solide [(dx, dy, w, h), ...]); se manca: 1/3 sopra, resto solido
ONE_BY_TWO = (1, [(0, 1, 1, 1)])
TREE2 = (2, [(0, 2, 2, 1)])
TREE3 = (3, [(0, 3, 2, 1)])
SPEC = {
    # porte: le colonne indicate restano libere nell'ultima riga dell'edificio (il gradino)
    'office': (10, [(0, 10, 19, 7), (0, 17, 5, 1), (8, 17, 11, 1)]),          # porta: colonne 5-7, riga 17
    'school': (12, [(0, 12, 24, 8), (0, 20, 6, 1), (18, 20, 6, 1)]),          # scalinata: colonne 6-17, righe 20-22
    'post_office': (6, [(0, 6, 8, 6), (0, 12, 3, 1), (5, 12, 3, 1)]),         # porta: colonne 3-4, riga 12
    'clock_tower': (11, [(0, 11, 8, 4)]),
    'fire_station': (5, [(0, 5, 16, 7), (0, 12, 1, 1), (5, 12, 11, 1)]),     # scala d'ingresso: colonne 1-4
    'country_house': (8, [(1, 8, 17, 8)]),
    'one_story': (6, [(0, 6, 16, 8)]),
    'terraced': (8, [(1, 9, 11, 6)]),
    'tree_house': (6, [(1, 7, 7, 3)]),
    **{f'villa_{i}': (4, [(0, 4, 9, 9)]) for i in (1, 2, 3, 4)},
    'market_big': (5, [(0, 5, 7, 7)]), 'market_medium': (4, [(0, 4, 7, 5)]), 'market_medium_2': (4, [(0, 4, 7, 5)]),
    'market_small': (4, [(0, 4, 5, 4)]), 'market_small_2': (4, [(0, 4, 5, 4)]),
    'icecream': (6, [(1, 8, 5, 4)]),
    'parking_booth': (2, [(0, 2, 4, 3)]), 'auto_barrier': (0, [(0, 0, 1, 1), (0, 1, 5, 1)]),   # sbarra abbassata
    'hose': (0, [(0, 1, 1, 1)]), 'garage_signboard': (0, [(0, 1, 3, 1)]),
    'fence_l': (0, [(0, 0, 1, 1)]), 'fence_m': (0, [(0, 0, 1, 1)]), 'fence_r': (0, [(0, 0, 1, 1)]),
    'fountain': (2, [(0, 2, 4, 3)]), 'kiosk': (2, [(0, 2, 5, 4)]), 'statue': (3, [(0, 4, 3, 2)]),
    'angel': (4, [(0, 5, 5, 2)]), 'flag': (7, [(1, 8, 1, 1)]), 'school_bench': (0, [(0, 0, 2, 1)]),
    'fishing_spot': (0, []), 'bbq': ONE_BY_TWO, 'picnic': (0, [(0, 0, 2, 2)]),
    **{b: (2, [(0, 2, 1, 1)]) for b in ('birdhouse', 'birdhouse_2', 'birdhouse_3', 'birdhouse_4')},
    'lemonade': (1, [(0, 2, 2, 1)]), 'trampoline': (1, [(0, 1, 3, 4)]), 'sandbox': (0, []),
    'market_table': (0, [(0, 0, 3, 2)]), 'market_table_2': (0, [(0, 0, 3, 2)]), 'carts': (1, [(0, 1, 4, 3)]),
    'post_truck': (1, [(0, 2, 8, 3)]), 'packages': (0, [(0, 0, 2, 2)]),
    'mailbox_red': ONE_BY_TWO, 'mailbox_blue': ONE_BY_TWO,
    'fire_truck': (1, [(0, 2, 9, 3)]), 'hydrant_big': (1, [(0, 1, 2, 1)]),
    'basket_court': (0, []), 'soccer_court': (0, []),                         # campi calpestabili
    'stands': (1, [(0, 1, 4, 2)]), 'stadium_light': (4, [(0, 4, 2, 1)]),
    'bench': (0, [(0, 1, 2, 1)]), 'lamp': (3, [(0, 3, 1, 1)]),
    'info_sign': ONE_BY_TWO, 'hydrant': ONE_BY_TWO, 'trash': ONE_BY_TWO, 'mailbox': ONE_BY_TWO,
    'flowers': (0, [(0, 0, 2, 1)]), 'flowers_2': (0, [(0, 0, 2, 1)]),
    'barrier': (4, []), 'road_sign': (2, [(0, 2, 1, 1)]),
    'hedge_l': (0, [(0, 0, 1, 1)]), 'hedge_m': (0, [(0, 0, 1, 1)]), 'hedge_r': (0, [(0, 0, 1, 1)]),
    **{c: (1, [(0, 1, 4, 2)]) for c in ('car_blue', 'car_red', 'car_green')},
    'tree_round': TREE2, 'tree_leafy': TREE2, 'tree_big': TREE3, 'cypress': TREE3, 'tree_planter': TREE3,
    'bush': (0, [(0, 0, 1, 1)]),
    'holo_cyan': (1, [(0, 1, 2, 1)]), 'holo_purple': (1, [(0, 1, 2, 1)]),
    'fern': (1, []), 'fern_small': (1, []), 'grass_tall': (1, []),
    'rock_moss': (1, [(0, 1, 2, 1)]), 'rock_moss_2': (1, [(0, 1, 2, 1)]), 'bush_wild': (1, [(0, 1, 2, 1)]),
}

# --- terreni (fogli interi del pack)
GRASS = ('me_terrains', 1, 7)          # prato con ciuffi
GRASS_FLAT = ('me_terrains', 3, 8)     # stesso verde senza ciuffi: alternato per non far vedere la griglia
GRASS_DECO = [('me_terrains', c, r) for c, r in ((25, 2), (26, 2), (27, 2),
              (24, 38), (25, 38), (26, 38), (27, 38), (28, 38), (24, 37), (28, 37), (29, 37))]
ASPHALT = ('me_city_terrains', 15, 1)
PAVE = lambda x, y: ('me_city_terrains', 9 + x % 2, y % 2)          # pavimentazione chiara, motivo 2x2
ZEBRA_H = lambda x, y: ('me_city_terrains', 7 + x % 2, 4 + y % 2)   # strisce su una strada orizzontale
ZEBRA_V = lambda x, y: ('me_city_terrains', 7 + x % 2, 6 + y % 2)   # strisce su una strada verticale
POND = lambda dx, dy: ('me_terrains', dx, 35 + dy)                 # laghetto: blocco 3x3 (bordi d'erba + acqua)
COBBLE = lambda x, y: ('me_terrains', 25 + x % 2, 9 + y % 2)       # ciottoli (Borgo delle Ville)
HERRING = lambda x, y: ('me_terrains', 27 + x % 2, 9 + y % 2)      # mattonelle a spina di pesce (Mercato)
GRAVEL = ('me_terrains', 29, 9)                                    # ghiaia (giardino dell'Accademia)
SAND = ('me_terrains', 29, 10)                                     # sabbia (Zona Sport)
DIRT = [('me_terrains', 29, 3), ('me_terrains', 30, 3)]            # terra battuta (sentieri del parco)

# Attivita' (id dal CLAUDE.md §1): (id, x della porta, ultima riga dell'edificio, testo del cartello)
ACTIVITIES = [('wh_password', 14.5, 26, 'Centro Password'),
              ('wh_crypto', 104, 26, 'Accademia di Crittografia'),
              ('wh_protocols', 20, 86, 'Ufficio Protocolli')]
SIGN_TEXT = ('Villaggio White Hat: qui si impara a difendersi. Completa le sfide su password, '
             'crittografia e protocolli sicuri per aprire la strada verso Black Hat.')
EXIT_SIGN_TEXT = 'Verso Black Hat. Strada chiusa finché non completi le sfide di White Hat.'
# cartelli dei quartieri: (id, x, y del pezzo, testo)
ZONE_SIGNS = [('sign_parco', 61, 25, 'Parco del Lago: sentieri, pontile e tavoli da picnic.'),
              ('sign_borgo', 44, 47, 'Borgo delle Ville.'),
              ('sign_mercato', 102, 50, 'Mercato del villaggio.'),
              ('sign_sport', 57, 72, 'Zona Sport: campo da basket e campo da calcio.'),
              ('sign_pompieri', 80, 72, 'Caserma dei Pompieri: il camion esce solo con due conferme, la chiave del '
               'caposquadra e il codice sul telefono. Proprio come la verifica in due passaggi!')]
SPRITE_ASSISTANT = 'npc_assistente'      # nomi degli sprite provvisori: da concordare (CHARACTERS)


def me_index():
    """{nome senza prefissi: percorso} per tutti i PNG "Singles" di Modern Exteriors."""
    idx = {}
    for d in PACK.glob('*Singles_48x48'):
        for f in d.glob('*.png'):
            n = re.sub(r'^\d+_', '', f.stem.replace('ME_Singles_', '').replace('_48x48', ''))
            idx.setdefault(n, f)
    return idx


def load_piece(src, idx):
    if isinstance(src, str):
        return Image.open(idx[src]).convert('RGBA')
    pack, sheet, c, r, w, h = src
    return Image.open(OTHER[pack] / sheet).convert('RGBA').crop((c * T, r * T, (c + w) * T, (r + h) * T))


def build_atlas():
    """Impacchetta i pezzi (algoritmo a "skyline"). Ritorna {pezzo: (col, riga, w, h)} e le tile vuote."""
    idx = me_index()
    missing = [s for s in PIECES.values() if isinstance(s, str) and s not in idx]
    if missing:
        raise SystemExit(f'pezzi non trovati nel pack: {missing}')
    imgs = {n: load_piece(s, idx) for n, s in PIECES.items()}
    for n, im in imgs.items():
        if im.size[0] % T or im.size[1] % T:
            raise SystemExit(f'{n}: {im.size} non multiplo di {T}')
    sky, where = [0] * ATLAS_COLS, {}
    for n, im in sorted(imgs.items(), key=lambda p: (-p[1].size[1], -p[1].size[0], p[0])):
        w, h = im.size[0] // T, im.size[1] // T
        x = min(range(ATLAS_COLS - w + 1), key=lambda i: (max(sky[i:i + w]), i))
        y = max(sky[x:x + w])
        where[n] = (x, y, w, h)
        sky[x:x + w] = [y + h] * w
    atlas = Image.new('RGBA', (ATLAS_COLS * T, max(sky) * T))
    assert max(atlas.size) <= 4096, f'atlante troppo grande: {atlas.size}'
    for n, im in imgs.items():
        atlas.paste(im, (where[n][0] * T, where[n][1] * T))
    atlas.save(TILESETS_IMG / f'{ATLAS}.png')
    alpha = atlas.getchannel('A')
    empty = {(c, r) for r in range(atlas.size[1] // T) for c in range(ATLAS_COLS)
             if not alpha.crop((c * T, r * T, (c + 1) * T, (r + 1) * T)).getbbox()}
    return where, empty


def main():
    force = '--force' in sys.argv
    tmx = MAPS / f'{NAME}.tmx'
    if tmx.exists() and not force:
        sys.exit(f'{tmx} esiste gia\': e\' la fonte da modificare in Tiled. Usa --force per rigenerarla.')
    if tmx.exists():
        shutil.copy(tmx, tmx.with_suffix('.tmx.bak'))

    TILESETS_IMG.mkdir(parents=True, exist_ok=True)
    for key, f in FULL_SHEETS.items():
        shutil.copy(PACK / f, TILESETS_IMG / f'{key}.png')
    where, empty = build_atlas()

    tilesets, firstgid = [], 1
    for key in [*FULL_SHEETS, ATLAS]:
        iw, ih = Image.open(TILESETS_IMG / f'{key}.png').size
        ts = dict(name=key, firstgid=firstgid, columns=iw // T, tilecount=(iw // T) * (ih // T),
                  imagewidth=iw, imageheight=ih)
        tilesets.append(ts); firstgid += ts['tilecount']
    gid_of = {ts['name']: ts for ts in tilesets}

    def gid(ts, c, r):
        t = gid_of[ts]; return t['firstgid'] + r * t['columns'] + c

    order = ['ground', 'path', 'water', 'decor', 'above']
    layers = {n: [[0] * W for _ in range(H)] for n in order}
    solid = [[False] * W for _ in range(H)]
    road = set()
    breakables = []                      # (nome, x, y, w, h, base solida, hp) in tile
    rng = random.Random(11)              # seme fisso: rigenerando la mappa il prato non cambia

    def put(layer, x, y, g):
        if 0 <= x < W and 0 <= y < H:
            layers[layer][y][x] = g

    def block(x0, y0, w, h):
        for y in range(max(0, y0), min(H, y0 + h)):
            for x in range(max(0, x0), min(W, x0 + w)):
                solid[y][x] = True

    def fill(tile, x0, y0, x1, y1, layer='path', is_road=False):
        """tile: tupla (foglio, col, riga), lista di tuple (varianti a caso) o funzione (x, y) -> tupla."""
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                t = tile(x, y) if callable(tile) else rng.choice(tile) if isinstance(tile, list) else tile
                put(layer, x, y, gid(*t))
                if is_road: road.add((x, y))
                else: road.discard((x, y))

    owner = {}                           # (x, y) -> [(pezzo, numero del piazzamento)]: per il controllo qui sotto
    placed = [0]

    def place(name, x, y, base=True):
        ax, ay, w, h = where[name]
        ab, sols = SPEC.get(name, (None, None))
        ab = h // 3 if ab is None else ab
        sols = [(0, ab, w, h - ab)] if sols is None else sols
        placed[0] += 1
        for dy in range(h):
            for dx in range(w):
                if (ax + dx, ay + dy) in empty:
                    continue
                layer = 'above' if dy < ab else 'decor'
                cx, cy = x + dx, y + dy
                if 0 <= cx < W and 0 <= cy < H and layers[layer][cy][cx]:
                    raise SystemExit(f'{name} in ({x},{y}) si sovrappone a un altro pezzo in {layer} '
                                     f'nella casella ({cx},{cy})')
                # un pezzo non deve finire sotto la parte alta di un altro (es. barbecue sotto la testa di un
                # lampione): stesso punto, livelli diversi. Escluso il bordo (base=False), fatto apposta cosi'.
                if base:
                    other = next((o for o in owner.get((cx, cy), []) if o[1] != placed[0]), None)
                    if other:
                        raise SystemExit(f'{name} in ({x},{y}) e {other[0]} si coprono a vicenda nella casella ({cx},{cy})')
                    owner.setdefault((cx, cy), []).append((name, placed[0]))
                put(layer, cx, cy, gid(ATLAS, ax + dx, ay + dy))
        if base:
            for sx, sy, sw, sh in sols:
                cells = {(x + sx + i, y + sy + j) for i in range(sw) for j in range(sh)}
                if cells & road:
                    raise SystemExit(f'{name} in ({x},{y}) blocca una strada in {sorted(cells & road)[0]}')
                block(x + sx, y + sy, sw, sh)

    def tree(name, x, y, hp=3):
        """Vegetazione che si puo' colpire (§8.3 breakable): pezzo + oggetto `breakable`."""
        place(name, x, y)
        _, _, w, h = where[name]
        breakables.append((name, x, y, w, h, SPEC[name][1][0], hp))

    def hedge(x0, x1, y, gap=()):
        """Siepe orizzontale da x0 a x1 (incluso), con varchi nelle colonne `gap`."""
        for x in range(x0, x1 + 1):
            if x in gap: continue
            left, right = x == x0 or x - 1 in gap, x == x1 or x + 1 in gap
            place('hedge_l' if left and not right else 'hedge_r' if right and not left else 'hedge_m', x, y)

    # ===================== SUOLO =====================================================
    for y in range(H):
        for x in range(W):
            put('ground', x, y, gid(*rng.choices([GRASS, GRASS_FLAT], [7, 3])[0]))

    # ===================== STRADE: asfalto largo 2, marciapiedi larghi 1 ==============
    # Rete volutamente non a griglia: anello attorno alla piazza, 4 viali, una strada nord e una sud che si
    # agganciano ai viali in punti diversi (a ovest il Borgo si raggiunge solo a piedi, dai vicoli di ciottoli).
    ROADS = [
        (20, 29, 104, 30),    # strada nord
        (14, 69, 105, 70),    # strada sud
        (59, 29, 60, 40),     # viale nord -> piazza
        (59, 59, 60, 70),     # viale sud -> piazza
        (30, 50, 47, 51),     # viale ovest: dalla piazzetta del Borgo alla piazza
        (72, 47, W - 1, 48),  # viale est: Mercato e futuro passaggio per Black Hat
        (104, 47, 105, 70),   # raccordo est: viale est -> strada sud
    ]
    RING = (46, 39, 73, 60)   # anello attorno alla piazza
    for x0, y0, x1, y1 in [*ROADS, RING]:
        fill(PAVE, x0 - 1, y0 - 1, min(W - 1, x1 + 1), y1 + 1)
    for x0, y0, x1, y1 in ROADS:
        fill(ASPHALT, x0, y0, x1, y1, is_road=True)
    rx0, ry0, rx1, ry1 = RING
    fill(ASPHALT, rx0, ry0, rx1, ry0 + 1, is_road=True); fill(ASPHALT, rx0, ry1 - 1, rx1, ry1, is_road=True)
    fill(ASPHALT, rx0, ry0, rx0 + 1, ry1, is_road=True); fill(ASPHALT, rx1 - 1, ry0, rx1, ry1, is_road=True)
    # strisce pedonali (restano strada: niente basi solide sopra)
    for x in (21, 66, 85):
        fill(ZEBRA_H, x, 29, x + 1, 30, is_road=True)          # strada nord
    for x in (28, 82):
        fill(ZEBRA_H, x, 69, x + 1, 70, is_road=True)          # strada sud
    fill(ZEBRA_H, 38, 50, 39, 51, is_road=True)                # viale ovest
    fill(ZEBRA_H, 80, 47, 81, 48, is_road=True); fill(ZEBRA_H, 100, 47, 101, 48, is_road=True)   # viale est
    fill(ZEBRA_V, 59, 33, 60, 34, is_road=True); fill(ZEBRA_V, 59, 64, 60, 65, is_road=True)     # viali N e S
    fill(ZEBRA_V, 104, 58, 105, 59, is_road=True)              # raccordo est

    # ===================== PAVIMENTAZIONI DEI QUARTIERI (non sono strade) ============
    fill(PAVE, 48, 41, 71, 58)                                 # piazza centrale
    # NO - Centro Password: piazzale davanti all'ingresso, parcheggio recintato con sbarra
    fill(PAVE, 8, 27, 26, 28)
    fill(ASPHALT, 29, 11, 37, 22); fill(ASPHALT, 34, 23, 36, 27)
    # N - Parco del Lago: anello di terra battuta attorno al laghetto, raccordo verso il viale nord
    fill(DIRT, 47, 6, 72, 7); fill(DIRT, 47, 19, 72, 20); fill(DIRT, 47, 6, 48, 20); fill(DIRT, 71, 6, 72, 20)
    fill(DIRT, 59, 21, 60, 27)
    # NE - Accademia: giardino in ghiaia, piazzale davanti alla scalinata
    fill(GRAVEL, 80, 18, 91, 27); fill(PAVE, 96, 27, 111, 27)
    # O - Borgo delle Ville: vicoli e piazzetta di ciottoli
    fill(COBBLE, 21, 32, 22, 46); fill(COBBLE, 20, 47, 29, 55); fill(COBBLE, 28, 56, 29, 68)
    # E - Mercato: piazza a spina di pesce, passaggio verso la strada sud
    fill(HERRING, 76, 50, 101, 56); fill(HERRING, 82, 57, 83, 68)
    # SO - Ufficio Protocolli: vialetto dalla strada sud e piazzale davanti all'ingresso
    fill(PAVE, 13, 72, 14, 88); fill(PAVE, 12, 87, 34, 93)
    # S - Zona Sport: fondo in sabbia sotto i campi
    fill(SAND, 44, 72, 77, 94)                                 # colonna 44 aggiunta in Tiled (10/12)
    # SE - Caserma dei Pompieri: vialetto e piazzale
    fill(PAVE, 82, 72, 83, 89); fill(PAVE, 80, 90, 103, 94)

    # ===================== LAGHETTO NEL PARCO (livello water) ========================
    PX0, PY0, PX1, PY1 = 50, 9, 69, 17
    for y in range(PY0, PY1 + 1):
        for x in range(PX0, PX1 + 1):
            dx = 0 if x == PX0 else 2 if x == PX1 else 1
            dy = 0 if y == PY0 else 2 if y == PY1 else 1
            put('water', x, y, gid(*POND(dx, dy)))

    # ===================== BORDO: fascia di alberi, non calpestabile ==================
    block(0, 0, W, 2); block(0, H - 2, W, 2); block(0, 0, 2, H); block(W - 2, 0, 2, H)
    for x in range(0, W, 2):
        place('tree_round', x, -1, base=False)                         # nord: base in riga 1
        place('tree_round', x, H - 3, base=False)                      # sud: base in riga H-1
    for y in range(2, H - 4, 3):
        place('tree_round', 0, y, base=False)
        if not (y <= 50 and y + 2 >= 44):                              # est: lascia libero il viale (futuro portal)
            place('tree_round', W - 2, y, base=False)
    for y in range(H):                                                 # cespugli dove gli alberi non coprono
        for x in (*range(2), *range(W - 2, W)):
            if not layers['decor'][y][x] and not layers['path'][y][x]:
                put('decor', x, y, gid(ATLAS, *where['bush'][:2]))

    # ===================== PIAZZA CENTRALE (x 48-71, y 41-58) =========================
    place('fountain', 58, 47)
    place('kiosk', 49, 42)                                             # punto informazioni: accanto c'e' Ada
    place('statue', 66, 42)
    place('tree_planter', 49, 54); place('tree_planter', 69, 54)
    for lx, ly in ((55, 46), (64, 46), (55, 53), (64, 53)):
        place('lamp', lx, ly)
    place('flowers', 58, 45); place('flowers_2', 60, 45)
    place('bench', 51, 50); place('bench', 67, 50)
    place('info_sign', 62, 55)                                         # cartello del villaggio, accanto allo spawn
    place('trash', 52, 56)

    # ===================== NO - CENTRO PASSWORD ======================================
    place('office', 8, 9)
    place('info_sign', 17, 27)
    place('parking_booth', 29, 23)                                     # guardiola all'ingresso del parcheggio
    place('auto_barrier', 33, 25)                                      # sbarra abbassata: si entra solo autorizzati
    place('car_blue', 30, 12); place('car_red', 30, 17); place('car_green', 34, 12)
    for lx in (38,):
        place('lamp', lx, 24)
    # boschetto selvatico (Green Apocalypse) tra il bordo e il palazzo
    for n, x, y in (('fern', 3, 3), ('rock_moss', 5, 6), ('bush_wild', 2, 9), ('fern_small', 6, 11),
                    ('rock_moss_2', 3, 14), ('fern', 5, 17), ('grass_tall', 2, 20), ('bush_wild', 5, 22),
                    ('fern_small', 3, 25), ('grass_tall', 35, 3), ('fern', 25, 4)):
        place(n, x, y)
    tree('tree_big', 29, 2); tree('tree_big', 34, 6)

    # ===================== N - PARCO DEL LAGO ========================================
    place('fishing_spot', 56, 6)                                       # pontile da pesca sulla riva nord
    place('picnic', 54, 23); place('picnic', 63, 23)
    place('bbq', 57, 23); place('bbq', 65, 22)                         # un barbecue accanto a ogni tavolo
    place('birdhouse', 45, 10); place('birdhouse_2', 74, 11)
    place('birdhouse_3', 49, 12); place('birdhouse_4', 70, 13)         # sulla riva, accanto al sentiero
    place('bench', 51, 3); place('bench', 66, 3)
    place('lamp', 46, 15); place('lamp', 73, 15)
    place('flowers', 44, 24); place('flowers_2', 70, 25)
    for x, y in ((43, 3), (43, 17), (76, 3), (76, 18), (50, 21), (68, 21)):
        tree('tree_big', x, y)
    tree('cypress', 39, 9); tree('cypress', 78, 8)
    for bx, by in ((51, 26), (65, 26), (41, 22)):
        tree('bush', bx, by, hp=1)

    # ===================== NE - ACCADEMIA DI CRITTOGRAFIA =============================
    place('school', 92, 4)
    place('clock_tower', 81, 3)
    place('angel', 82, 19)
    place('flag', 89, 16)
    place('school_bench', 87, 26)
    place('info_sign', 94, 25)
    for x, y in ((116, 6), (116, 15)):
        tree('tree_leafy', x, y)
    for bx, by in ((80, 20), (80, 25), (91, 26)):
        tree('bush', bx, by, hp=1)

    # ===================== O - BORGO DELLE VILLE ======================================
    place('country_house', 2, 32)
    place('villa_1', 24, 34); hedge(24, 32, 47, gap=(24, 25))
    place('villa_3', 35, 34); hedge(35, 43, 47, gap=(35, 36))
    place('mailbox', 33, 46)
    place('one_story', 2, 53)
    place('tree_house', 19, 57)
    place('terraced', 31, 53)
    for x in range(2, 17):                                             # staccionata davanti alla casa a un piano
        place('fence_l' if x == 2 else 'fence_r' if x == 16 else 'fence_m', x, 67)
    place('trampoline', 4, 48); place('sandbox', 9, 50); place('lemonade', 15, 49)
    place('info_sign', 44, 47)
    tree('tree_leafy', 24, 31); tree('tree_leafy', 36, 31)
    tree('cypress', 18, 51); tree('tree_round', 43, 61)
    for bx, by in ((23, 32), (33, 32), (17, 67)):
        tree('bush', bx, by, hp=1)

    # ===================== E - MERCATO ===============================================
    place('market_big', 78, 34); place('market_medium', 87, 37); place('market_small', 96, 38)
    place('icecream', 107, 34)
    place('market_table', 78, 52); place('market_table_2', 83, 52); place('market_table', 88, 52)
    place('carts', 95, 51); place('garage_signboard', 91, 51)
    place('market_small_2', 76, 58); place('market_medium_2', 86, 57)
    place('info_sign', 102, 50)
    for x, y in ((95, 58), (99, 61), (110, 56), (114, 61), (108, 64), (113, 66)):
        tree('tree_round', x, y)
    # passaggio verso Black Hat: sbarra alzata, cartello e due ologrammi (Cyberpunk City) che lo annunciano
    place('barrier', 114, 45, base=False)
    block(114, 46, 2, 4)                                               # collisione al posto del futuro portal
    place('road_sign', 113, 50)
    place('holo_cyan', 116, 43); place('holo_purple', 110, 50)

    # ===================== SO - UFFICIO PROTOCOLLI ====================================
    place('post_office', 16, 74)
    place('info_sign', 24, 85)
    place('post_truck', 25, 88)
    place('mailbox_red', 16, 88); place('mailbox_blue', 23, 88)
    place('packages', 33, 90)
    place('villa_2', 26, 74)
    for x, y in ((4, 74), (8, 79), (3, 85), (7, 90), (37, 75), (39, 83), (38, 90)):
        tree('tree_leafy', x, y)

    # ===================== S - ZONA SPORT ============================================
    place('basket_court', 47, 75); place('soccer_court', 64, 74)
    place('stands', 48, 87); place('stands', 54, 87)
    place('stadium_light', 61, 73); place('stadium_light', 61, 88)
    place('stadium_light', 44, 78)                                     # faro a ovest del campo da basket (Tiled, 10/12)
    place('info_sign', 57, 72)

    # ===================== SE - CASERMA DEI POMPIERI ==================================
    place('fire_station', 84, 75)
    place('fire_truck', 91, 89)
    place('hydrant_big', 101, 86); place('hose', 101, 91)
    place('info_sign', 80, 72)
    place('villa_4', 106, 74)
    for x, y in ((107, 89), (113, 89), (79, 80), (79, 86)):
        tree('tree_round', x, y)

    # ===================== ARREDO URBANO SUI MARCIAPIEDI ==============================
    for lx in (41, 53, 66, 77):
        place('lamp', lx, 24)                                          # marciapiede nord della strada nord (y 28)
    for lx in (18, 44, 64, 101):
        place('lamp', lx, 64)                                          # marciapiede nord della strada sud (y 68)
    for lx in (86, 95, 102):
        place('lamp', lx, 42)                                          # marciapiede nord del viale est (y 46)
    place('lamp', 34, 45)                                              # marciapiede nord del viale ovest (y 49)
    for hx, hy in ((45, 27), (101, 45), (30, 67)):
        place('hydrant', hx, hy)
    for tx, ty in ((70, 27), (97, 67), (36, 92)):
        place('trash', tx, ty)

    # ===================== DETTAGLI SUL PRATO =======================================
    # ogni casella ha il suo "dado" (seme = coordinate): aggiungere o spostare un pezzo non sposta i ciuffi altrove
    grass = {gid(*GRASS), gid(*GRASS_FLAT)}
    for y in range(H):
        for x in range(W):
            r = random.Random(f'ciuffo {x},{y}')
            if (r.random() < 0.05 and layers['ground'][y][x] in grass and not solid[y][x]
                    and not any(layers[l][y][x] for l in ('path', 'water', 'decor', 'above'))):
                layers['decor'][y][x] = gid(*r.choice(GRASS_DECO))

    if not layers['decor'][81][43]:                                    # ciuffo d'erba spostato in Tiled (10/12)
        layers['decor'][81][43] = gid(*GRASS_DECO[0])

    # ===================== OGGETTI ====================================================
    rects, seen = [], [[False] * W for _ in range(H)]   # rettangoli di collisione massimali
    for y in range(H):
        for x in range(W):
            if solid[y][x] and not seen[y][x]:
                w = 0
                while x + w < W and solid[y][x + w] and not seen[y][x + w]:
                    w += 1
                h = 1
                while y + h < H and all(solid[y + h][x + i] and not seen[y + h][x + i] for i in range(w)):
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

    def P(name, value, typ='string'):
        return {'name': name, 'type': typ, 'value': value}

    def pt(tx, ty):                                     # punto in px da coordinate in tile (anche frazionarie)
        return dict(x=round(tx * T), y=round(ty * T), point=True)

    for x, y, w, h in rects:
        obj('collisions', x=x * T, y=y * T, width=w * T, height=h * T)
    # laghetto: collisione con nome `pond` (gli NPC che passeggiano ci vanno a guardare l'acqua)
    obj('collisions', name='pond', x=PX0 * T, y=PY0 * T, width=(PX1 - PX0 + 1) * T, height=(PY1 - PY0 + 1) * T)

    # --- spawn del giocatore (punto = piedi)
    obj('spawn', name='default', type='player', **pt(59.5, 56.5), properties=[P('id', 'default')])
    obj('spawn', name='from_blackhat', type='player', **pt(112.5, 48.5), properties=[P('id', 'from_blackhat')])
    for aid, dx, yb, _ in ACTIVITIES:
        obj('spawn', name=f'from_house_{aid}', type='player', **pt(dx, yb + 2.5),
            properties=[P('id', f'from_house_{aid}')])
    # --- Mirtilla (NPC del phishing): nel Mercato, la zona piu' affollata
    obj('spawn', name='phishingNpc', type='point', **pt(80.5, 55))
    # --- NPC (nomi = chiavi salvate di "ci hai gia' parlato": non rinominarli dopo che il gioco li usa)
    obj('spawn', name='Ada', type='npc', **pt(54.5, 48), properties=[
        P('sprite', SPRITE_ASSISTANT), P('gender', 'f'), P('story', True, 'bool'),
        P('lines', 'Ciao! Sono Ada, l\'assistente del villaggio.|Se ti blocchi in una sfida, chiedi pure a me.')])
    # (nome, sprite provvisorio, genere, x, y, wander px, battute, battuta da arrabbiato, consiglio)
    citizens = [
        ('Sara', 'npc_cittadino', 'f', 55, 21.5, 144,
         'Che pace qui al laghetto.|Hai già cambiato le password deboli?',
         'Ehi! Non si fa!', 'Una password lunga vale più di una complicata ma corta.'),
        ('Giulia', 'npc_cittadino', 'f', 68, 4.5, 120,
         'Faccio sempre il giro del lago.|Ho attivato la verifica in due passaggi su tutto!',
         'Ahi! Sono arrabbiata!', 'La verifica in due passaggi protegge anche se rubano la password.'),
        ('Luca', 'npc_cittadino', 'm', 55, 91.5, 144,
         'Una partita a basket?|Il lucchetto nel browser non basta: guarda anche l\'indirizzo.',
         'Ma sei impazzito?', 'Controlla sempre che il sito usi HTTPS.'),
        ('Nino', 'npc_pescatore', 'm', 57.5, 8, 0,
         'Qui i pesci abboccano all\'amo...|...e le persone ai messaggi troppo belli per essere veri.',
         'Mi hai fatto scappare i pesci!', 'Se un messaggio ti mette fretta, fermati e controlla chi lo manda.'),
        ('Bruno', 'npc_guardia', 'm', 33, 21.5, 0,
         'Al Centro Password si entra solo con le credenziali giuste.|Non scrivere mai la password su un post-it!',
         'Chiamo la sicurezza!', 'Usa un gestore di password: ne ricorda tante, tu ne ricordi una sola.'),
        ('Elena', 'npc_studente', 'f', 89.5, 26.5, 96,
         'All\'Accademia studiamo i messaggi cifrati.|Senza la chiave giusta un messaggio cifrato è illeggibile.',
         'Che maleducato!', 'La crittografia protegge i dati anche se qualcuno li intercetta.'),
        ('Tommaso', 'npc_bambino', 'm', 11.5, 49, 96,
         'Ho costruito una casa sull\'albero!|La parola d\'ordine per entrare la so solo io.',
         'Lo dico alla mamma!', 'Non dire a nessuno le tue parole d\'ordine, neanche agli amici.'),
        ('Marta', 'npc_venditrice', 'f', 90.5, 55, 96,
         'Frutta fresca e affari onesti!|Diffida delle offerte che sembrano troppo belle.',
         'Il mio banco!', 'Prima di pagare online, controlla che il negozio sia affidabile.'),
        ('Paolo', 'npc_postino', 'm', 22.5, 91, 96,
         'Consegno pacchi e lettere ogni giorno.|Anche su internet i dati viaggiano in pacchetti, con delle regole.',
         'Ehi, i pacchi!', 'I protocolli sicuri sono come buste sigillate: solo il destinatario le apre.'),
        ('Vittoria', 'npc_pompiera', 'f', 88.5, 92.5, 96,
         'Per far partire il camion serve la mia chiave...|...e il codice che mi arriva sul telefono.',
         'Calma, calma!', 'Attiva la verifica in due passaggi: anche se rubano la password, senza il codice non entrano.'),
    ]
    for name, sprite, g, x, y, wander, lines, angry, tip in citizens:
        props = [P('sprite', sprite), P('gender', g), P('lines', lines), P('hp', 3, 'int'),
                 P('angry', angry), P('tip', tip)]
        if wander:
            props.append(P('wander', wander, 'int'))
        obj('spawn', name=name, type='npc', **pt(x, y), properties=props)

    # --- interattivi
    for aid, dx, yb, label in ACTIVITIES:
        obj('interactive', name=aid, type='activity', **pt(dx, yb + 1.5), properties=[P('id', aid)])
    for (aid, _, _, label), (sx, sy) in zip(ACTIVITIES, ((17, 27), (94, 25), (24, 85))):
        obj('interactive', name=f'sign_{aid}', type='sign', **pt(sx + 0.5, sy + 2),
            properties=[P('id', f'sign_{aid}'), P('text', label)])
    for sid, sx, sy, text in ZONE_SIGNS:
        obj('interactive', name=sid, type='sign', **pt(sx + 0.5, sy + 2), properties=[P('id', sid), P('text', text)])
    obj('interactive', name='whitehat_village_sign', type='sign', **pt(62.5, 57),
        properties=[P('id', 'whitehat_village_sign'), P('text', SIGN_TEXT)])
    obj('interactive', name='sign_to_blackhat', type='sign', **pt(113.5, 53),
        properties=[P('id', 'sign_to_blackhat'), P('text', EXIT_SIGN_TEXT)])

    # --- oggetti: vegetazione colpibile ed effetti
    for name, x, y, w, h, (sx, sy, sw, sh), hp in breakables:
        kind = 'bush' if name == 'bush' else 'tree'
        obj('objects', name=kind, type='breakable', x=x * T, y=y * T, width=w * T, height=h * T, properties=[
            P('hp', hp, 'int'), P('layers', 'decor,above'),
            P('tx', x, 'int'), P('ty', y, 'int'), P('tw', w, 'int'), P('th', h, 'int'),
            P('cx', (x + sx) * T, 'int'), P('cy', (y + sy) * T, 'int'), P('cw', sw * T, 'int'), P('ch', sh * T, 'int')])
    obj('objects', name='pond_sparkle', type='fx', x=(PX0 + 1) * T, y=(PY0 + 1) * T,
        width=(PX1 - PX0 - 1) * T, height=(PY1 - PY0 - 1) * T, properties=[P('kind', 'sparkle')])

    # ===================== SCRITTURA ==================================================
    ogroups = ['collisions', 'spawn', 'interactive', 'objects']
    props = [P('title', 'White Hat'), P('village', 'whitehat'), P('charScale', 48, 'int')]
    (MAPS / 'tilesets').mkdir(parents=True, exist_ok=True)

    for ts in tilesets:
        tsx = MAPS / 'tilesets' / f"{ts['name']}.tsx"
        if ts['name'] in FULL_SHEETS and tsx.exists():
            continue                                    # tileset condivisi con Red Hat: gia' presenti, non si toccano
        tsx.write_text(
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            f'<tileset version="1.10" tiledversion="1.11.0" name="{ts["name"]}" tilewidth="{T}" '
            f'tileheight="{T}" tilecount="{ts["tilecount"]}" columns="{ts["columns"]}">\n'
            f' <image source="../../assets/tilesets/{ts["name"]}.png" width="{ts["imagewidth"]}" '
            f'height="{ts["imageheight"]}"/>\n</tileset>\n', encoding='utf-8', newline='\n')

    def esc(v):
        v = str(v).lower() if isinstance(v, bool) else str(v)
        return v.replace('&', '&amp;').replace('"', '&quot;').replace('<', '&lt;').replace('>', '&gt;')

    def xml_props(ps, ind):
        if not ps: return ''
        inner = ''.join(f'{ind} <property name="{p["name"]}"' + (f' type="{p["type"]}"' if p['type'] != 'string' else '')
                        + f' value="{esc(p["value"])}"/>\n' for p in ps)
        return f'{ind}<properties>\n{inner}{ind}</properties>\n'

    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           f'<map version="1.10" tiledversion="1.11.0" orientation="orthogonal" renderorder="right-down" '
           f'width="{W}" height="{H}" tilewidth="{T}" tileheight="{T}" infinite="0" '
           f'nextlayerid="{len(order) + len(ogroups) + 1}" nextobjectid="{oid}">',
           xml_props(props, ' ').rstrip('\n')]
    out += [f' <tileset firstgid="{ts["firstgid"]}" source="tilesets/{ts["name"]}.tsx"/>' for ts in tilesets]
    lid = 1
    for n in order:
        csv = ',\n'.join(','.join(map(str, row)) for row in layers[n])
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
    tmx.write_text('\n'.join(out), encoding='utf-8', newline='\n')

    tmj = {'type': 'map', 'version': '1.10', 'tiledversion': '1.11.0', 'orientation': 'orthogonal',
           'renderorder': 'right-down', 'infinite': False, 'compressionlevel': -1,
           'width': W, 'height': H, 'tilewidth': T, 'tileheight': T,
           'nextlayerid': len(order) + len(ogroups) + 1, 'nextobjectid': oid, 'properties': props,
           'tilesets': [{**ts, 'image': f'../assets/tilesets/{ts["name"]}.png', 'tilewidth': T,
                         'tileheight': T, 'margin': 0, 'spacing': 0} for ts in tilesets],
           'layers': []}
    lid = 1
    for n in order:
        tmj['layers'].append({'id': lid, 'name': n, 'type': 'tilelayer', 'width': W, 'height': H, 'x': 0,
                              'y': 0, 'opacity': 1, 'visible': True, 'data': [g for row in layers[n] for g in row]})
        lid += 1
    for g in ogroups:
        tmj['layers'].append({'id': lid, 'name': g, 'type': 'objectgroup', 'draworder': 'topdown', 'x': 0,
                              'y': 0, 'opacity': 1, 'visible': True, 'objects': groups[g]})
        lid += 1
    (MAPS / f'{NAME}.tmj').write_text(json.dumps(tmj, indent=1, ensure_ascii=False), encoding='utf-8', newline='\n')
    print(f'ok: {tmx} + {NAME}.tmj ({W}x{H} tile), atlante {ATLAS}.png {ATLAS_COLS * T}x{tilesets[-1]["imageheight"]}, '
          f'{len(rects)} rettangoli di collisione, {len(breakables)} breakable')


if __name__ == '__main__':
    main()
