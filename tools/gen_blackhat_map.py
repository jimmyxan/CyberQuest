#!/usr/bin/env python3
"""Genera la mappa base del villaggio Black Hat (solo esterno: terreno, strade, edifici, decorazioni).

Pack principale: Cyberpunk City (RPG Maker, grana 1 px) -> charScale 32 (CLAUDE.md §7.2). Nessun pezzo di altri pack.

Scrive:
  assets/tilesets/blackhat_props.png   (atlante delle sole tile usate, entro 4096 px per lato)
  maps/tilesets/blackhat_props.tsx     (tileset esterno per Tiled)
  maps/blackhat.tmx                    (sorgente da modificare in Tiled)
  maps/blackhat.tmj                    (JSON con il tileset incorporato, per Phaser)

Differenza da gen_redhat_map.py: gli edifici sono composti come in RPG Maker (tetto e parete dagli autotile A4,
vetrine e insegne sovrapposte), quindi l'atlante non contiene pezzi interi ma le tile gia' composte, una per ogni
combinazione diversa. Le tile restano riusabili in Tiled come in qualsiasi tileset.

Dopo la prima generazione la fonte e' il .tmx: lo script non lo sovrascrive senza --force
(e con --force ne salva prima una copia .bak). La mappa e il suo atlante vanno insieme (CLAUDE.md §8.1).

Uso: python3 tools/gen_blackhat_map.py [--force]      Richiede Pillow e il pack "Cyberpunk City-5/" nella radice.
"""
import json, random, shutil, sys
from pathlib import Path
from PIL import Image, ImageChops, ImageEnhance

ROOT = Path(__file__).resolve().parent.parent
CYBER = ROOT / 'Cyberpunk City-5'
TILESETS_IMG = ROOT / 'assets/tilesets'
MAPS = ROOT / 'maps'
T, W, H = 48, 128, 96
ATLAS = 'blackhat_props'
A2 = 'Tile_A2-3.png'                       # pavimenti (autotile A2, blocchi 96x144)
A4 = 'Auto-tile-A4-walls-3.png'            # pareti (autotile A4: tetto 96x144 + parete 96x96 per blocco)
A4T = 'Auto-tile-A4-Walls-1.png'           # stesso formato, con texture di lamiera, cemento, legno

# Ricolorazione notturna (CLAUDE.md §7.3 regola 4) di terreno, strade, pareti e tetti: (saturazione, luminosita',
# tinta moltiplicata). Neon, insegne e oggetti restano come nel pack e risaltano sul fondo scuro.
NIGHT = (0.80, 0.60, (196, 206, 255))
WALK_NIGHT = (0.75, 0.72, (200, 208, 255))
WALL_NIGHT = (0.85, 0.72, (205, 212, 255))

# Terreni: (sorgente, autotile con bordi, varianti (sorgente, peso), ricolorazione).
# 'a2' = blocco (col, riga) di Tile_A2-3; 'w4' = parete (col, riga) di Walls-1, usata come lastra di cemento.
TERRAINS = {
    'walk': (('w4', 4, 1), False, [(('w4', 5, 1), 1)], WALK_NIGHT),   # marciapiedi: cemento, qualche crepa
    'cobble': (('a2', 2, 3), False, [], NIGHT),                       # vicoli e cortili
    'grass': (('a2', 0, 3), True, [], NIGHT),                         # parco
    'plaza': (('a2', 5, 0), False, [], NIGHT),                        # piazza: lastre esagonali
    'glow': (('a2', 3, 0), True, [], NIGHT),                          # anello luminoso al centro della piazza
    'grate': (('a2', 2, 0), False, [], NIGHT),                        # piazzali tecnici: grigliato
    'hazard': (('a2', 4, 3), False, [], NIGHT),                       # pista dei droni: strisce di pericolo
    'lot': (('w4', 6, 1), False, [], WALK_NIGHT),                     # piazzali dei data center: cemento scuro
}
VARIANT_P = 0.04                             # probabilita' di una variante (crepa) al posto della tile base
# Tetti: autotile con bordi. 'w1' = tetto (col, riga) di Walls-1; 'a4' = tetto nero di walls-3 riempito di lamiera
ROOFS = {'rivet': ('w1', 0, 1), 'rust': ('w1', 1, 1), 'rust2': ('w1', 2, 1), 'steel': ('w1', 3, 1),
         'corr': ('w1', 4, 1), 'corr2': ('w1', 5, 1), 'dark': ('a4', 1, 0), 'green': ('a4', 1, 1)}
# Pareti A4 (col, riga del blocco in Auto-tile-A4-walls-3.png)
WALLS = {'concrete': (0, 0), 'rivet': (1, 0), 'steel': (7, 0), 'panel': (0, 1), 'hazard': (2, 1),
         'green': (1, 1), 'dark': (6, 0), 'plate': (4, 2), 'blue': (5, 2)}

# Pezzi del pack: nome: (foglio, col, riga, larghezza, altezza) in tile da 48. Ogni pezzo e' ritagliato sul suo
# contenuto e riallineato sulla griglia (centrato in orizzontale, base sull'ultima riga; CLAUDE.md §7.1).
B = lambda n: f'tile-B-{n:02d}.png'
PIECES = {
    # vetrine (porta + insegna, 2x2): si sovrappongono alla parete degli edifici
    'shop_ramen': (B(2), 0, 0, 2, 2), 'shop_bio': (B(2), 2, 0, 2, 2), 'shop_newclub': (B(2), 4, 0, 2, 2),
    'shop_ramen2': (B(2), 0, 2, 2, 2), 'shop_cybernetics': (B(2), 2, 2, 2, 2), 'shop_culaas': (B(2), 4, 2, 2, 2),
    'shop_club': (B(2), 0, 4, 2, 2), 'shop_arcade': (B(2), 2, 4, 2, 2), 'shop_data': (B(2), 4, 4, 2, 2),
    'shop_databar': (B(2), 0, 6, 2, 2), 'shop_neon': (B(2), 2, 6, 2, 2),
    'shop_teal': (B(6), 4, 4, 2, 2), 'shop_tags': (B(6), 6, 4, 2, 2), 'shop_clinic': (B(6), 0, 6, 2, 2),
    'shop_clonoc': (B(6), 2, 6, 2, 2), 'shop_pink': (B(6), 4, 6, 2, 2), 'shop_vault': (B(6), 6, 6, 2, 2),
    'shop_glass': (B(6), 0, 8, 2, 2), 'shop_shutter': (B(6), 2, 8, 2, 2), 'shop_blue': (B(6), 4, 8, 2, 2),
    'shop_door': (B(6), 6, 8, 2, 2),
    # insegne al neon e dettagli da parete
    'neon_kanji': (B(6), 0, 0, 2, 1), 'neon_glyph': (B(6), 2, 0, 2, 1), 'neon_welcome': (B(6), 0, 1, 2, 1),
    'neon_hten': (B(6), 4, 0, 1, 2), 'neon_your': (B(6), 5, 0, 1, 2), 'neon_ancer': (B(6), 6, 0, 1, 2),
    'neon_patio': (B(6), 7, 0, 1, 2), 'neon_gtr': (B(6), 9, 0, 1, 2), 'neon_venus': (B(6), 15, 0, 1, 2),
    'neon_effigy': (B(6), 0, 2, 1, 2), 'neon_supply': (B(6), 1, 2, 1, 2), 'neon_cup': (B(6), 8, 0, 1, 1),
    'neon_rocket': (B(6), 12, 0, 1, 1), 'neon_mask': (B(6), 13, 1, 1, 1), 'neon_tate': (B(6), 14, 0, 1, 2),
    'neon_sake': (B(9), 12, 0, 1, 2), 'neon_gnosu': (B(9), 13, 0, 1, 2), 'neon_shop': (B(9), 12, 2, 1, 2),
    'neon_wave': (B(9), 14, 0, 2, 1), 'neon_zig': (B(9), 14, 1, 2, 1), 'neon_swirl': (B(9), 12, 4, 2, 1),
    'neon_lines': (B(9), 14, 4, 2, 1), 'neon_fish': (B(9), 2, 12, 1, 2), 'neon_ohayo': (B(9), 3, 12, 1, 2),
    'neon_banner': (B(9), 4, 12, 2, 1), 'neon_rainbow': (B(9), 2, 14, 2, 1), 'neon_tube_b': (B(9), 0, 14, 2, 1),
    'neon_tube_g': (B(9), 0, 15, 2, 1),
    'wall_ac': (B(5), 12, 5, 1, 1), 'wall_ac2': (B(5), 13, 5, 1, 1), 'wall_vent': (B(5), 14, 5, 1, 1),
    'wall_box': (B(5), 15, 4, 1, 1), 'wall_cam': (B(5), 15, 8, 1, 1), 'wall_screen': (B(9), 0, 2, 2, 1),
    'wall_pipes': (B(2), 12, 9, 4, 1),
    # tetti
    'roof_ac': (B(5), 8, 4, 1, 1), 'roof_ac2': (B(5), 9, 4, 1, 1), 'roof_fan': (B(5), 9, 5, 1, 1),
    'roof_fan2': (B(5), 8, 6, 1, 1), 'roof_vent': (B(5), 10, 5, 1, 1), 'roof_hatch': (B(5), 12, 4, 1, 1),
    'roof_unit': (B(5), 13, 7, 1, 1), 'roof_box': (B(5), 14, 4, 1, 1), 'roof_grill': (B(5), 10, 4, 1, 1),
    'dish_a': (B(2), 10, 0, 2, 2), 'dish_b': (B(2), 10, 2, 2, 2), 'dish_c': (B(2), 12, 2, 2, 2),
    'dish_d': (B(2), 2, 8, 2, 2), 'dish_e': (B(2), 4, 8, 2, 2), 'antenna': (B(2), 8, 8, 2, 2),
    'mast': (B(1), 14, 2, 1, 2),
    # strada e marciapiedi
    'lamp_cyan': (B(10), 0, 0, 1, 2), 'lamp_pink2': (B(10), 1, 0, 1, 2), 'lamp_blue': (B(10), 2, 0, 1, 2),
    'lamp_green': (B(10), 0, 2, 1, 2), 'lamp_y': (B(10), 1, 2, 1, 2), 'lamp_violet': (B(10), 0, 4, 1, 2),
    'lamp_y2': (B(10), 1, 4, 1, 2), 'lamp_plain': (B(10), 0, 6, 1, 2), 'lamp_y3': (B(10), 1, 6, 1, 2),
    'lamp_lantern': (B(10), 2, 4, 1, 2), 'lamp_teal': (B(10), 2, 6, 1, 2), 'lamp_pole': (B(10), 3, 6, 1, 2),
    'traffic': (B(10), 9, 0, 1, 2), 'traffic2': (B(10), 14, 2, 1, 2),
    'pillar_blue': (B(10), 0, 14, 1, 2), 'pillar_pink': (B(10), 1, 14, 1, 2), 'pillar_green': (B(10), 2, 14, 1, 2),
    'pillar_violet': (B(10), 3, 14, 1, 2), 'pillar_rainbow': (B(10), 7, 14, 1, 2),
    'holo_tube': (B(10), 2, 2, 1, 2), 'holo_orb': (B(10), 4, 2, 1, 2), 'holo_green': (B(10), 5, 2, 1, 2),
    'holo_blue': (B(10), 6, 2, 1, 2), 'holo_pink': (B(10), 7, 2, 1, 2), 'holo_crystal': (B(10), 4, 4, 1, 2),
    'holo_paper': (B(10), 5, 4, 1, 2), 'holo_map': (B(10), 6, 4, 1, 2), 'holo_ice': (B(10), 7, 4, 1, 2),
    'holo_dna': (B(10), 4, 6, 1, 2), 'kiosk_ad': (B(10), 6, 6, 1, 2), 'holo_obelisk': (B(10), 7, 6, 1, 2),
    'ad_blue': (B(10), 8, 2, 1, 2), 'ad_warn': (B(10), 9, 2, 1, 2), 'ad_map': (B(10), 8, 4, 1, 2),
    'ad_v': (B(10), 9, 4, 1, 2), 'board_arrow': (B(10), 10, 2, 2, 2), 'board_exit': (B(10), 12, 2, 2, 2),
    'board_lr': (B(10), 10, 6, 2, 2), 'board_car': (B(10), 12, 6, 2, 2), 'board_scan': (B(10), 10, 4, 2, 2),
    'sign_run': (B(10), 12, 4, 1, 2), 'sign_bag': (B(10), 13, 4, 1, 2), 'sign_warn': (B(10), 14, 4, 1, 2),
    'sign_no': (B(10), 15, 4, 1, 2), 'sign_tri': (B(10), 14, 8, 1, 2), 'sign_x': (B(10), 9, 14, 1, 2),
    'sign_turn': (B(10), 8, 12, 1, 2), 'sign_park': (B(10), 10, 12, 1, 2), 'sign_h': (B(10), 15, 10, 1, 2),
    'fence_chain': (B(10), 0, 8, 2, 2), 'fence_wire': (B(10), 4, 12, 2, 2), 'fence_wire2': (B(10), 6, 12, 2, 2),
    'fence_sheet': (B(10), 4, 8, 2, 2), 'fence_slat': (B(10), 6, 8, 2, 2), 'gate_gold': (B(10), 10, 8, 2, 2),
    'manhole': (B(5), 12, 4, 1, 1), 'manhole2': (B(5), 10, 14, 1, 1), 'drain': (B(10), 10, 0, 1, 1),
    'grate_tile': (B(10), 12, 1, 1, 1), 'grate_ornate': (B(10), 13, 1, 1, 1),
    'bin_green': (B(5), 13, 13, 1, 1), 'bin_blue': (B(5), 14, 13, 1, 1), 'bin_brown': (B(5), 15, 13, 1, 1),
    'bin_big': (B(5), 8, 14, 1, 1), 'bin_big2': (B(5), 9, 14, 1, 1), 'trash_can': (B(9), 12, 14, 1, 2),
    'trash_can2': (B(9), 13, 14, 1, 2), 'planter': (B(5), 10, 13, 1, 1), 'planter2': (B(5), 11, 13, 1, 1),
    'planter3': (B(5), 12, 13, 1, 1), 'planter_round': (B(5), 15, 12, 1, 1),
    'palm': (B(4), 14, 10, 1, 2), 'plant_a': (B(4), 15, 10, 1, 2), 'plant_b': (B(4), 5, 13, 1, 2),
    'plant_c': (B(4), 6, 13, 1, 2), 'plant_d': (B(4), 7, 13, 1, 2), 'plant_e': (B(4), 11, 14, 1, 2),
    'flower_violet': (B(4), 13, 11, 1, 2),
    'vend_pink': (B(7), 8, 0, 1, 2), 'vend_dark': (B(7), 9, 0, 1, 2), 'vend_red': (B(7), 6, 2, 1, 2),
    'vend_blue': (B(7), 7, 2, 1, 2), 'vend_cyan': (B(7), 8, 2, 1, 2), 'vend_yellow': (B(7), 9, 2, 1, 2),
    'vend_green': (B(2), 10, 12, 2, 2), 'vend_violet': (B(2), 12, 12, 2, 2), 'atm': (B(2), 4, 12, 2, 2),
    'atm_info': (B(7), 10, 2, 1, 2), 'info_holo': (B(7), 11, 2, 1, 2), 'ticket': (B(7), 8, 6, 1, 2),
    'arcade_cab': (B(7), 9, 6, 1, 2), 'ev_charger': (B(2), 6, 12, 2, 2), 'bench_glass': (B(4), 4, 8, 4, 2),
    'bench_glass2': (B(4), 8, 8, 3, 2), 'stool_c': (B(4), 0, 11, 1, 2), 'stool_p': (B(4), 4, 11, 1, 2),
    'bollard': (B(1), 6, 9, 1, 1), 'bollard_v': (B(1), 7, 9, 1, 1), 'bollard_g': (B(1), 6, 10, 1, 1),
    'barrier_h': (B(5), 4, 7, 2, 1), 'barrier_c': (B(5), 6, 7, 2, 1), 'barrier_stripe': (B(5), 0, 7, 2, 1),
    'barrier_stripe2': (B(5), 2, 7, 2, 1), 'block_a': (B(5), 0, 8, 1, 1), 'block_b': (B(5), 1, 8, 1, 1),
    'turnstile': (B(5), 6, 9, 2, 1), 'rope_red': (B(5), 0, 12, 2, 1),
    'gate_arm': (B(1), 0, 9, 2, 1), 'holo_wall': (B(1), 4, 8, 2, 1),
    'crate': (B(1), 13, 1, 1, 1), 'crates': (B(1), 13, 2, 1, 1), 'server_box': (B(1), 15, 2, 1, 1),
    'gen_box': (B(1), 15, 3, 1, 1), 'barrels_tech': (B(5), 9, 3, 1, 1),
    'cart_burger': (B(1), 8, 10, 2, 2), 'cart_tech': (B(1), 10, 10, 2, 2), 'cart_stripes': (B(1), 12, 10, 2, 2),
    'cart_pink': (B(1), 14, 10, 2, 2),
    'statue': (B(4), 0, 0, 4, 4),
    'holo_statue_pink': (B(6), 2, 2, 2, 2), 'holo_statue_cyan': (B(6), 4, 2, 2, 2),
    'holo_statue_green': (B(6), 6, 2, 2, 2), 'holo_gem_green': (B(6), 8, 2, 2, 2),
    'holo_gem_pink': (B(6), 10, 2, 2, 2), 'holo_car': (B(6), 12, 2, 2, 2), 'holo_mask': (B(6), 14, 2, 2, 2),
    'holo_card': (B(6), 0, 4, 2, 2), 'holo_beast': (B(6), 2, 4, 2, 2), 'holo_board': (B(6), 0, 12, 2, 2),
    'holo_note': (B(6), 2, 12, 2, 2), 'holo_shield': (B(6), 6, 12, 2, 2), 'holo_ghost': (B(6), 0, 14, 2, 2),
    'holo_lady': (B(6), 2, 14, 2, 2), 'holo_tilt': (B(6), 4, 14, 2, 2), 'holo_doc': (B(6), 6, 14, 2, 2),
    'pad_plain': (B(6), 8, 4, 4, 2), 'pad_charger': (B(6), 12, 4, 4, 2), 'pad_station': (B(6), 8, 6, 4, 2),
    'drone_pad': (B(7), 12, 4, 2, 2), 'drone_pad2': (B(7), 12, 8, 2, 2), 'drone_big': (B(7), 14, 8, 2, 2),
    'charger': (B(7), 9, 8, 1, 2), 'charger2': (B(7), 10, 8, 1, 2),
    'rack_a': (B(2), 6, 0, 2, 2), 'rack_b': (B(2), 8, 0, 1, 2), 'rack_c': (B(2), 9, 0, 1, 2),
    'rack_d': (B(2), 0, 8, 1, 2), 'rack_e': (B(2), 1, 8, 1, 2), 'terminal_a': (B(2), 8, 4, 1, 2),
    'terminal_b': (B(2), 9, 4, 1, 2), 'cam_pole': (B(2), 14, 2, 1, 2), 'lock_pole': (B(2), 11, 6, 1, 6),
    'pipes': (B(2), 12, 8, 4, 2),
    # veicoli (B-01: 2x1; B-07: auto sportive)
    'police_blue': (B(1), 2, 1, 2, 1), 'police_dark': (B(1), 4, 0, 2, 1), 'car_cyan': (B(1), 6, 0, 2, 1),
    'police_teal': (B(1), 0, 2, 2, 1), 'car_pink': (B(1), 4, 2, 2, 1), 'car_purple': (B(1), 6, 2, 2, 1),
    'van_teal': (B(1), 0, 4, 2, 1), 'pickup_brown': (B(1), 2, 4, 2, 1), 'tanker': (B(1), 6, 4, 2, 1),
    'truck_green': (B(1), 4, 5, 2, 1), 'pickup_gray': (B(1), 0, 6, 2, 1),
    'sport_silver': (B(7), 0, 0, 2, 2), 'sport_yellow': (B(7), 2, 0, 2, 2), 'sport_blue': (B(7), 4, 0, 2, 2),
    'sport_pink': (B(7), 0, 2, 2, 2), 'sport_orange': (B(7), 2, 4, 2, 2), 'sport_violet': (B(7), 4, 4, 2, 2),
    'sport_green': (B(7), 6, 4, 2, 2), 'sport_azure': (B(7), 2, 8, 2, 2), 'wagon': (B(7), 2, 14, 2, 2),
}
# (righe in alto nel livello `above`, base solida (dx, dy, w, h) o None = non blocca)
# se manca: 1 riga sopra se il pezzo e' alto almeno 2, resto solido
SPEC = {
    'statue': (2, (0, 2, 4, 2)), 'pad_plain': (0, (0, 0, 4, 2)), 'pad_charger': (0, (0, 0, 4, 2)),
    'pad_station': (0, (0, 0, 4, 2)), 'lock_pole': (5, (0, 5, 1, 1)), 'pipes': (1, (0, 1, 4, 1)),
    'bench_glass': (1, (0, 1, 4, 1)), 'bench_glass2': (1, (0, 1, 3, 1)),
}
# veicoli: possono stare in sosta sulla corsia esterna (bloccano solo quella)
VEHICLES = ('police_', 'car_', 'van_', 'pickup_', 'tanker', 'truck_', 'sport_', 'wagon')
# pezzi a terra, calpestabili: vanno nel livello `path`
FLAT = {'manhole', 'manhole2', 'drain', 'grate_tile', 'grate_ornate'}


def graded(im, g):
    sat, bri, tint = g
    rgb = ImageEnhance.Brightness(ImageEnhance.Color(im.convert('RGB')).enhance(sat)).enhance(bri)
    rgb = ImageChops.multiply(rgb, Image.new('RGB', im.size, tint))
    rgb.putalpha(im.getchannel('A')); return rgb


_sheets = {}
def sheet(f):
    if f not in _sheets:
        _sheets[f] = Image.open(CYBER / f).convert('RGBA')
    return _sheets[f]


_pieces = {}
def piece(name):
    """Pezzo ritagliato sul contenuto e riallineato su tile da 48: (immagine, larghezza, altezza in tile)."""
    if name not in _pieces:
        f, c, r, w, h = PIECES[name]
        im = sheet(f).crop((c * T, r * T, (c + w) * T, (r + h) * T))
        im = im.crop(im.getbbox())
        tw, th = -(-im.size[0] // T), -(-im.size[1] // T)
        out = Image.new('RGBA', (tw * T, th * T))
        out.paste(im, ((tw * T - im.size[0]) // 2, th * T - im.size[1]))
        _pieces[name] = (out, tw, th)
    return _pieces[name]


def autotile_floor(block, mask):
    """Tile di un autotile A2 o di un tetto A4 (blocco 96x144); mask = vicini uguali (N, E, S, O, NE, SE, SO, NO)."""
    n, e, s, w, ne, se, sw, nw = mask
    out, h = Image.new('RGBA', (T, T)), T // 2
    for qy in (0, 1):
        for qx in (0, 1):
            hz, vt = (w, e)[qx], (n, s)[qy]
            dg = ((nw, ne), (sw, se))[qy][qx]
            ix, iy, ex, ey = (2, 1)[qx], (4, 3)[qy], (0, 3)[qx], (2, 5)[qy]
            if hz and vt and dg: sx, sy = ix, iy
            elif hz and vt: sx, sy = 2 + qx, qy          # angolo interno
            elif vt: sx, sy = ex, iy
            elif hz: sx, sy = ix, ey
            else: sx, sy = ex, ey
            out.paste(block.crop((sx * h, sy * h, sx * h + h, sy * h + h)), (qx * h, qy * h))
    return out


def autotile_wall(block, mask):
    """Tile di una parete A4 (blocco 96x96): bordi a sinistra/destra e in alto/basso secondo i vicini."""
    n, e, s, w = mask[:4]
    out, h = Image.new('RGBA', (T, T)), T // 2
    for qy in (0, 1):
        for qx in (0, 1):
            sx = (2, 1)[qx] if (w, e)[qx] else (0, 3)[qx]
            sy = (2, 1)[qy] if (n, s)[qy] else (0, 3)[qy]
            out.paste(block.crop((sx * h, sy * h, sx * h + h, sy * h + h)), (qx * h, qy * h))
    return out


def a2_block(c, r): return sheet(A2).crop((c * 96, r * 144, c * 96 + 96, r * 144 + 144))
def a4_top(f, c, r): return sheet(f).crop((c * 96, r * 240, c * 96 + 96, r * 240 + 144))
def a4_wall(f, c, r): return sheet(f).crop((c * 96, r * 240 + 144, c * 96 + 96, r * 240 + 240))


def terrain_img(src, mask):
    kind, c, r = src
    if kind == 'a2':
        return autotile_floor(a2_block(c, r), mask)
    return autotile_wall(a4_wall(A4T, c, r), (1, 1, 1, 1))          # 'w4': interno della lastra, senza bordi


_tiles = {}
def tile(key):
    """Immagine 48x48 di una chiave di tile (cache)."""
    if key in _tiles:
        return _tiles[key]
    kind = key[0]
    if kind == 'p':                                   # ('p', pezzo, dx, dy)
        im = piece(key[1])[0].crop((key[2] * T, key[3] * T, key[2] * T + T, key[3] * T + T))
    elif kind == 'terrain':                           # ('terrain', nome, mask, variante, specchiatura)
        base, auto, variants, g = TERRAINS[key[1]]
        src = base if key[3] < 0 else variants[key[3]][0]
        im = terrain_img(src, key[2] if auto else (1,) * 8)
        if key[4] & 1: im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        if key[4] & 2: im = im.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        im = graded(im, g)
    elif kind == 'asph':                              # ('asph', variante, verticale)
        src = sheet(A2).crop((576, 192, 624, 240))    # asfalto con il tratteggio al centro della tile
        plain = src.copy(); p, s = plain.load(), src.load()
        for y in range(T):
            for x in range(22, 30):
                p[x, y] = s[x - 10, y]
        if key[1] == 'plain': im = plain
        elif key[1] == 'dash': im = src
        else:                                         # meta' tratteggio sul bordo destro ('r') o sinistro ('l'):
            im = plain.copy(); q = im.load()          # due tile affiancate formano una linea sul confine
            for y in range(T):
                for x in (range(24, 26) if key[1] == 'r' else range(26, 28)):
                    if sum(s[x, y][:3]) > 450:
                        q[x + 22 if key[1] == 'r' else x - 26, y] = s[x, y]
        if not key[2]:
            im = im.transpose(Image.Transpose.ROTATE_90)
        im = graded(im, NIGHT)
    elif kind == 'roof':                              # ('roof', nome, mask)
        f, c, r = ROOFS[key[1]]
        im = autotile_floor(a4_top(A4T if f == 'w1' else A4, c, r), key[2])
        if f == 'a4':                                 # il nero dell'autotile diventa lamiera scura
            tex = terrain_img(('w4', 1, 1), (1,) * 8); p, t = im.load(), tex.load()
            for y in range(T):
                for x in range(T):
                    if sum(p[x, y][:3]) < 40: p[x, y] = t[x, y]
        im = graded(im, NIGHT)
    elif kind == 'wall':                              # ('wall', nome, mask)
        im = graded(autotile_wall(a4_wall(A4, *WALLS[key[1]]), key[2]), WALL_NIGHT)
    _tiles[key] = im
    return im


def main():
    force = '--force' in sys.argv
    tmx = MAPS / 'blackhat.tmx'
    if tmx.exists() and not force:
        sys.exit(f'{tmx} esiste gia\': e\' la fonte da modificare in Tiled. Usa --force per rigenerarla.')
    if tmx.exists():
        shutil.copy(tmx, tmx.with_suffix('.tmx.bak'))
    rng = random.Random(11)                          # seme fisso: rigenerando, la mappa non cambia

    # ogni cella di ogni livello e' una pila di chiavi di tile, disegnate in ordine e fuse in una sola tile
    layers = {n: [[[] for _ in range(W)] for _ in range(H)] for n in ('ground', 'path', 'decor', 'above')}
    solid = [[False] * W for _ in range(H)]
    terrain = [['walk'] * W for _ in range(H)]
    road, used = set(), set()                        # celle d'asfalto; celle occupate da edifici o pezzi
    spawns, signs = [], []

    def inside(x, y): return 0 <= x < W and 0 <= y < H

    def block(x0, y0, w, h):
        for y in range(y0, y0 + h):
            for x in range(x0, x0 + w):
                if inside(x, y): solid[y][x] = True

    def area(name, x0, y0, x1, y1):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                terrain[y][x] = name

    # ===================== PEZZI =====================================================
    def place(name, x, y, base=True):
        im, w, h = piece(name)
        ab, sol = SPEC.get(name, (1 if h >= 2 else 0, ...))
        if sol is ...: sol = None if name in FLAT else (0, ab, w, h - ab)
        for dy in range(h):
            for dx in range(w):
                if not inside(x + dx, y + dy) or not im.crop((dx * T, dy * T, dx * T + T, dy * T + T)).getbbox():
                    continue
                L = 'path' if name in FLAT else 'above' if dy < ab else 'decor'
                layers[L][y + dy][x + dx].append(('p', name, dx, dy))
                if L == 'decor': used.add((x + dx, y + dy))
        if base and sol:
            cells = {(x + sol[0] + i, y + sol[1] + j) for i in range(sol[2]) for j in range(sol[3])}
            if cells & road and not name.startswith(VEHICLES):
                raise SystemExit(f'{name} in ({x},{y}) blocca una strada in {sorted(cells & road)[0]}')
            block(x + sol[0], y + sol[1], sol[2], sol[3])

    def overlay(name, x, y, layer='decor'):
        """Pezzo sovrapposto a cio' che c'e' gia' (vetrine e insegne sulla parete, oggetti sul tetto)."""
        im, w, h = piece(name)
        for dy in range(h):
            for dx in range(w):
                if inside(x + dx, y + dy) and im.crop((dx * T, dy * T, dx * T + T, dy * T + T)).getbbox():
                    layers[layer][y + dy][x + dx].append(('p', name, dx, dy))

    # ===================== EDIFICI ===================================================
    def building(x, bottom, w, roof_h, wall_h, roof='rivet', wall='rivet', fronts=(), signs_=(), roof_props=(),
                 door=None, solid_top=False):
        """Edificio visto da sud, con la base sulla riga `bottom`: tetto (roof_h righe) sopra la parete (wall_h).
        fronts: (pezzo, dx) vetrine 2x2 appoggiate in fondo alla parete; signs_: (pezzo, dx, dy) sulla parete,
        dy dalla prima riga della parete; roof_props: (pezzo, dx, dy) sul tetto. door: (id, dx) -> spawn davanti.
        La prima riga del tetto va in `above` e non blocca (ci si passa dietro), salvo solid_top."""
        h = roof_h + wall_h; y = bottom - h + 1
        for j in range(h):
            for i in range(w):
                cx, cy = x + i, y + j
                if not inside(cx, cy): continue
                if j < roof_h:
                    m = tuple(int(0 <= a < w and 0 <= b < roof_h) for a, b in
                              ((i, j - 1), (i + 1, j), (i, j + 1), (i - 1, j),
                               (i + 1, j - 1), (i + 1, j + 1), (i - 1, j + 1), (i - 1, j - 1)))
                    layers['above' if j == 0 else 'decor'][cy][cx].append(('roof', roof, m))
                else:
                    k = j - roof_h
                    m = (int(k > 0), int(i < w - 1), int(k < wall_h - 1), int(i > 0))
                    layers['decor'][cy][cx].append(('wall', wall, m))
                used.add((cx, cy))
        block(x, y + (0 if solid_top else 1), w, h - (0 if solid_top else 1))
        for name, dx in fronts:
            overlay(name, x + dx, bottom - 1)
        for name, dx, dy in signs_:
            overlay(name, x + dx, y + roof_h + dy)
        for name, dx, dy in roof_props:
            overlay(name, x + dx, y + dy, 'above')
        if door:
            spawns.append((door[0], x + door[1], bottom + 1))

    # ===================== STRADE ====================================================
    def set_path(x, y, key):
        if inside(x, y): layers['path'][y][x] = [key]; road.add((x, y))

    def road_h(x0, x1, y0, n):
        """Strada orizzontale larga n (3: tratteggio al centro; 4: tratteggio tra le due corsie centrali)."""
        for k, v in enumerate({3: ('plain', 'dash', 'plain'), 4: ('plain', 'r', 'l', 'plain')}[n]):
            for x in range(x0, x1 + 1):
                set_path(x, y0 + k, ('asph', v, False))

    def road_v(y0, y1, x0, n):
        for k, v in enumerate({3: ('plain', 'dash', 'plain'), 4: ('plain', 'r', 'l', 'plain')}[n]):
            for y in range(y0, y1 + 1):
                set_path(x0 + k, y, ('asph', v, True))

    def crossing(x0, y0, x1, y1):                    # incrocio: asfalto senza tratteggio
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                set_path(x, y, ('asph', 'plain', True))

    # Isolati tra le strade (il resto e' marciapiede): colonne e righe
    BX = [(6, 27), (35, 59), (68, 93), (101, 121)]
    BY = [(8, 18), (26, 43), (52, 69), (77, 87)]
    for x0, x1 in BX:
        for y0, y1 in BY:
            area('cobble', x0, y0, x1, y1)
    road_h(0, 127, 46, 4)                                  # viale principale E-O: da White Hat a Malware Groove
    road_h(6, 121, 21, 3); road_h(6, 121, 72, 3)           # strade nord e sud
    road_v(8, 87, 30, 3); road_v(8, 87, 96, 3)             # strade ovest ed est
    road_v(6, 23, 62, 4); road_v(50, 89, 62, 4)            # viale N-S, interrotto dalla piazza
    for cx, n in ((30, 3), (62, 4), (96, 3)):
        for cy, m in ((21, 3), (46, 4), (72, 3)):
            crossing(cx, cy, cx + n - 1, cy + m - 1)

    # ===================== PIAZZA CENTRALE ============================================
    area('plaza', 44, 24, 83, 43)
    area('walk', 44, 24, 61, 25); area('walk', 66, 24, 83, 25)
    for y in range(26, 44):
        for x in range(44, 84):
            if (x - 63.5) ** 2 / 9.5 ** 2 + (y - 35) ** 2 / 5.6 ** 2 <= 1:
                terrain[y][x] = 'glow'

    # ===================== BORDO: grattacieli tutto attorno ===========================
    north = [(0, 14, 'rivet', 'rust'), (14, 13, 'panel', 'corr'), (27, 12, 'dark', 'dark'),
             (39, 15, 'hazard', 'rivet'), (54, 14, 'steel', 'corr2'), (68, 13, 'rivet', 'rust2'),
             (81, 15, 'blue', 'green'), (96, 13, 'panel', 'rust'), (109, 19, 'concrete', 'corr')]
    deco_n = ['neon_kanji', 'neon_wave', 'neon_welcome', 'neon_swirl', 'neon_glyph', 'neon_zig', 'neon_lines',
              'neon_banner', 'neon_rainbow']
    vert_n = ['neon_hten', 'neon_your', 'neon_sake', 'neon_gnosu', 'neon_patio', 'neon_venus', 'neon_effigy',
              'neon_supply', 'neon_shop']
    for k, (x0, w, wall, roof) in enumerate(north):
        building(x0, 5, w, 3, 3, roof, wall, solid_top=True,
                 signs_=[(deco_n[k], 2 + k % 3, 0), (vert_n[k], w - 3, 0),
                         ('wall_ac' if k % 2 else 'wall_vent', w // 2, 2), ('wall_ac2', 1 + k % 2, 2)],
                 roof_props=[(['roof_ac', 'roof_fan', 'roof_vent', 'roof_unit'][k % 4], 3 + k % 4, 1),
                             (['roof_grill', 'roof_hatch', 'roof_box', 'roof_ac2'][k % 4], w - 5, 1)])
    # sud, ovest, est: solo tetti (la facciata guarda fuori dalla mappa)
    for k, (x0, w) in enumerate(((0, 18), (18, 16), (34, 26), (60, 10), (70, 24), (94, 16), (110, 18))):
        building(x0, 95, w, 6, 0, ['rust', 'corr', 'rivet', 'dark', 'rust2', 'corr2', 'rivet'][k], solid_top=True,
                 roof_props=[('roof_ac2', 3, 2), ('roof_fan2', w - 4, 3), ('roof_hatch', w // 2, 2)])
    for k, (y0, h) in enumerate(((6, 18), (24, 20), (52, 20), (72, 18))):
        building(0, y0 + h - 1, 4, h, 0, ['corr', 'dark', 'rust', 'rivet'][k], solid_top=True,
                 roof_props=[('roof_vent', 1, h // 2)])
        building(124, y0 + h - 1, 4, h, 0, ['rust2', 'rivet', 'corr2', 'dark'][k], solid_top=True,
                 roof_props=[('roof_ac', 1, h // 2)])

    # ===================== ISOLATI ====================================================
    # --- NO: vicolo dei negozi -----------------------------------------------------------
    building(6, 18, 8, 4, 3, 'rust', 'concrete', fronts=[('shop_ramen', 1), ('shop_ramen2', 5)],
             signs_=[('neon_cup', 4, 0)], roof_props=[('roof_ac', 2, 1), ('roof_fan', 5, 2)])
    building(15, 18, 7, 5, 3, 'corr', 'dark', fronts=[('shop_arcade', 1)],
             signs_=[('neon_rocket', 4, 0), ('wall_ac2', 5, 1)], roof_props=[('dish_b', 3, 1)])
    building(23, 18, 5, 3, 3, 'rivet', 'plate', fronts=[('shop_tags', 1)], roof_props=[('roof_unit', 2, 1)])
    place('crates', 7, 8); place('crate', 8, 8); place('bin_green', 10, 8); place('bin_blue', 11, 8)
    place('lamp_lantern', 20, 8); place('trash_can', 25, 8)

    # --- N: BH_MITM, il Data Bar (Wi-Fi pubblico) con dehors -------------------------------
    building(37, 18, 14, 4, 4, 'steel', 'panel', fronts=[('shop_databar', 3), ('shop_glass', 9)],
             signs_=[('neon_wave', 6, 0), ('wall_screen', 11, 0), ('neon_cup', 1, 0), ('wall_cam', 6, 2)],
             roof_props=[('antenna', 2, 1), ('dish_e', 8, 1), ('roof_ac', 12, 2), ('roof_fan', 5, 2)],
             door=('from_house_bh_mitm', 3))
    for x in (52, 55):                                       # tavolini del dehors (sgabelli al neon)
        place('stool_c', x, 16); place('stool_p', x + 1, 16)
    place('holo_tilt', 52, 9); place('palm', 58, 9); place('palm', 58, 13); place('planter', 56, 9)
    place('board_scan', 53, 12)                              # cartello "Wi-Fi gratis": l'hotspot sospetto
    place('bin_brown', 38, 8); place('crates', 41, 8)

    # --- N: palazzi con negozi -------------------------------------------------------------
    building(68, 18, 9, 4, 3, 'rust2', 'green', fronts=[('shop_cybernetics', 1), ('shop_culaas', 5)],
             signs_=[('neon_gnosu', 4, 0)], roof_props=[('roof_ac2', 2, 1), ('dish_a', 5, 1)])
    building(78, 18, 7, 5, 4, 'dark', 'blue', fronts=[('shop_bio', 2)],
             signs_=[('neon_sake', 1, 0), ('neon_tate', 5, 0), ('wall_cam', 4, 0)], roof_props=[('mast', 3, 1)])
    building(86, 18, 8, 4, 3, 'corr2', 'steel', fronts=[('shop_pink', 1), ('shop_teal', 5)],
             roof_props=[('roof_fan2', 3, 2)])
    place('lamp_violet', 74, 8); place('crates', 70, 9); place('bin_big', 88, 9); place('bin_big2', 89, 9)

    # --- NE: scalo dei droni ---------------------------------------------------------------
    area('grate', 101, 8, 121, 18); area('hazard', 103, 9, 112, 15)
    place('pad_plain', 103, 9); place('pad_charger', 108, 9); place('pad_station', 103, 13)
    place('drone_pad', 114, 9); place('drone_pad2', 117, 9); place('drone_big', 114, 13)
    place('charger', 119, 13); place('charger2', 120, 13)
    for x in range(101, 122, 2):
        if x not in (109, 111): place('fence_wire', x, 17)
    place('gate_arm', 109, 18, base=False)
    place('sign_h', 112, 16); place('cam_pole', 101, 9)

    # --- O: parco (l'unico verde del quartiere) e cartello del villaggio ---------------------
    area('grass', 7, 27, 26, 42)
    area('walk', 15, 27, 18, 42); area('walk', 7, 33, 26, 35)  # vialetti a croce
    place('holo_obelisk', 16, 33)
    for (x, y) in ((8, 28), (12, 29), (22, 28), (25, 30), (9, 38), (13, 40), (21, 39), (24, 41), (10, 31),
                   (23, 36)):
        place(rng.choice(['palm', 'plant_a', 'plant_b', 'plant_c', 'plant_d', 'plant_e']), x, y)
    place('flower_violet', 20, 31); place('flower_violet', 11, 37)
    place('bench_glass2', 19, 36); place('bench_glass2', 9, 32)
    for x, y in ((14, 30), (19, 30), (14, 38), (19, 38)):
        place('lamp_green', x, y)
    place('board_arrow', 7, 41)                              # cartello del villaggio, accanto all'ingresso
    signs.append(('blackhat_village_sign', 8, 43,
                  'Black Hat: il quartiere degli attacchi simulati. Completa tutte le sfide per proseguire '
                  'verso Malware Groove.'))

    # --- piazza: statua olografica, mercato, panchine ----------------------------------------
    place('statue', 62, 32)
    for x, n in ((46, 'cart_burger'), (49, 'cart_tech'), (52, 'cart_stripes'), (55, 'cart_pink')):
        place(n, x, 27)
    for x, n in ((72, 'holo_statue_pink'), (75, 'holo_gem_green'), (78, 'holo_car'), (81, 'holo_mask')):
        place(n, x, 27)
    for x in (47, 76):
        place('bench_glass', x, 39)
    for x, y in ((45, 34), (82, 34), (56, 37), (71, 37), (56, 32), (71, 32)):
        place(rng.choice(['pillar_blue', 'pillar_pink', 'pillar_violet', 'pillar_green']), x, y)
    for x in (45, 53, 74, 82):
        place('planter_round', x, 42)
    place('info_holo', 60, 41); place('atm_info', 67, 41)
    place('holo_board', 48, 33); place('holo_shield', 78, 33)
    # palazzi ai lati della piazza, affacciati sul viale
    building(35, 43, 9, 5, 3, 'corr', 'hazard', fronts=[('shop_neon', 1), ('shop_clinic', 5)],
             signs_=[('neon_kanji', 3, 0)], roof_props=[('dish_d', 2, 1), ('roof_ac', 6, 3)])
    building(84, 43, 10, 5, 4, 'rust', 'dark', fronts=[('shop_club', 1), ('shop_shutter', 6)],
             signs_=[('neon_banner', 4, 0), ('neon_venus', 8, 0), ('neon_tube_b', 4, 1)],
             roof_props=[('antenna', 3, 1), ('roof_fan', 7, 3)])
    place('vend_red', 35, 27); place('vend_blue', 36, 27); place('trash_can2', 42, 27); place('crates', 39, 30)
    place('vend_green', 85, 27); place('lamp_pink2', 92, 28); place('bin_big', 89, 30)

    # --- E: BH_SSH, la server farm (la porta con la chiave: Secure Shell) ---------------------
    area('lot', 101, 26, 121, 43)
    building(103, 43, 16, 6, 4, 'steel', 'steel', fronts=[('shop_vault', 7)],
             signs_=[('neon_lines', 2, 0), ('neon_lines', 12, 0), ('wall_pipes', 2, 1), ('wall_cam', 6, 0),
                     ('wall_cam', 9, 0), ('wall_box', 11, 2)],
             roof_props=[('dish_a', 2, 1), ('dish_b', 6, 1), ('dish_c', 10, 1), ('roof_ac', 3, 4),
                         ('roof_ac2', 5, 4), ('roof_ac', 7, 4), ('roof_ac2', 9, 4), ('roof_fan', 12, 4),
                         ('roof_fan2', 13, 2)],
             door=('from_house_bh_ssh', 8))
    for x in (102, 104, 106, 108):                           # rack all'aperto nel cortile
        place('rack_d' if x % 4 else 'rack_e', x, 27)
    place('rack_a', 113, 27); place('rack_b', 116, 27); place('rack_c', 117, 27)
    place('server_box', 119, 28); place('gen_box', 120, 28)
    for x in range(101, 122, 2):
        if x not in (109, 111): place('fence_wire2', x, 30)
    place('lock_pole', 101, 35); place('cam_pole', 120, 38); place('holo_shield', 101, 41)

    # --- SO: BH_PHISHING, "Clonoc" (cloni di siti e app) e parcheggio ------------------------
    area('walk', 6, 52, 27, 57)
    for x in range(7, 27, 3):                                # parcheggio lungo il viale
        if x in (16, 19): continue
        place(rng.choice(['sport_silver', 'sport_yellow', 'sport_blue', 'sport_pink', 'sport_orange',
                          'sport_violet', 'sport_green', 'sport_azure', 'wagon']), x, 52)
    place('sign_park', 6, 54); place('ev_charger', 16, 52)
    building(7, 69, 12, 5, 4, 'steel', 'green', fronts=[('shop_clonoc', 5)],
             signs_=[('neon_glyph', 1, 0), ('neon_glyph', 9, 0), ('wall_screen', 1, 1), ('wall_screen', 9, 1)],
             roof_props=[('antenna', 2, 1), ('roof_ac', 7, 2), ('roof_hatch', 9, 3)],
             door=('from_house_bh_phishing', 6))
    building(20, 69, 8, 5, 3, 'rust2', 'concrete', fronts=[('shop_door', 1), ('shop_shutter', 5)],
             roof_props=[('roof_fan', 2, 2)])
    place('holo_card', 8, 58); place('bin_big', 21, 59); place('bin_big2', 22, 59)

    # --- S centro: negozi e clinica ------------------------------------------------------------
    building(35, 69, 8, 4, 3, 'rivet', 'panel', fronts=[('shop_clinic', 1), ('shop_glass', 5)],
             roof_props=[('roof_ac', 3, 2)])
    building(44, 69, 7, 4, 4, 'corr', 'hazard', fronts=[('shop_teal', 2)],
             signs_=[('neon_fish', 1, 0), ('neon_ohayo', 5, 0)], roof_props=[('dish_e', 2, 1)])
    building(52, 69, 8, 4, 3, 'dark', 'plate', fronts=[('shop_tags', 1), ('shop_bio', 4)],
             roof_props=[('roof_unit', 5, 1)])
    for x, n in ((37, 'bin_big'), (38, 'bin_big2'), (48, 'crates'), (57, 'barrels_tech')):
        place(n, x, 53)
    area('walk', 35, 52, 59, 58)
    place('holo_note', 38, 55); place('kiosk_ad', 43, 55); place('holo_lady', 48, 55)
    place('lamp_cyan', 53, 55); place('vend_violet', 56, 55)

    # --- S centro-est: BH_DOS, il "New Club" (troppa gente alla porta) ------------------------
    area('walk', 68, 52, 93, 69)
    building(70, 63, 18, 7, 4, 'steel', 'blue', fronts=[('shop_newclub', 8)],
             signs_=[('neon_rainbow', 2, 0), ('neon_rainbow', 14, 0), ('neon_swirl', 5, 0), ('neon_zig', 11, 0),
                     ('neon_tube_b', 2, 1), ('neon_tube_g', 14, 1), ('neon_mask', 6, 2), ('neon_mask', 11, 2)],
             roof_props=[('antenna', 2, 1), ('roof_fan', 6, 2), ('roof_fan2', 10, 2), ('roof_ac', 14, 2),
                         ('dish_d', 12, 4)],
             door=('from_house_bh_dos', 9))
    for x in (73, 75, 82, 84):                               # transenne della coda
        place('rope_red', x, 65)
    place('turnstile', 78, 67); place('holo_ghost', 70, 66); place('holo_beast', 86, 66)
    place('pillar_rainbow', 69, 63); place('pillar_rainbow', 88, 63)
    place('board_lr', 90, 56)

    # --- SE: BH_SQLI, la banca dati ("DATA") -----------------------------------------------------
    area('lot', 101, 52, 121, 69)
    building(104, 69, 14, 6, 4, 'steel', 'panel', fronts=[('shop_data', 6)],
             signs_=[('neon_lines', 1, 0), ('neon_lines', 11, 0), ('wall_cam', 4, 0), ('wall_cam', 9, 0),
                     ('wall_box', 2, 2)],
             roof_props=[('dish_c', 2, 1), ('roof_ac', 6, 2), ('roof_ac2', 8, 2), ('roof_unit', 10, 4),
                         ('dish_a', 11, 1)],
             door=('from_house_bh_sqli', 7))
    place('terminal_a', 102, 56); place('terminal_b', 119, 56)
    place('bollard', 102, 68); place('bollard', 119, 68)
    place('holo_doc', 102, 52); place('server_box', 118, 53)

    # --- fascia sud: vicolo, case, cantiere, sottostazione ----------------------------------------
    place('fence_slat', 6, 77); place('fence_slat', 8, 77); place('fence_sheet', 10, 77)
    for x, n in ((7, 'bin_big'), (8, 'bin_big2'), (11, 'crates'), (12, 'crate')):
        place(n, x, 85)
    building(14, 87, 12, 5, 4, 'rust', 'concrete', fronts=[('shop_shutter', 1), ('shop_door', 8)],
             signs_=[('neon_supply', 4, 0), ('neon_effigy', 6, 0), ('wall_ac', 11, 1)],
             roof_props=[('roof_ac2', 3, 1), ('roof_fan', 8, 2)])
    place('lamp_pole', 6, 81)
    building(36, 87, 11, 5, 4, 'corr2', 'rivet', fronts=[('shop_pink', 1), ('shop_door', 7)],
             signs_=[('neon_kanji', 4, 0)], roof_props=[('dish_b', 2, 1), ('roof_hatch', 8, 2)])
    building(48, 87, 11, 5, 3, 'dark', 'green', fronts=[('shop_glass', 4)],
             signs_=[('neon_patio', 1, 0), ('neon_hten', 9, 0)], roof_props=[('roof_ac', 3, 1)])
    area('grate', 68, 77, 93, 87)                            # cantiere recintato
    for x in range(68, 93, 2):
        if x not in (78, 80): place('fence_chain', x, 77)
    place('barrier_stripe', 78, 78, base=False)
    for x, y, n in ((70, 80, 'barrier_h'), (73, 80, 'barrier_c'), (70, 84, 'barrier_stripe2'),
                    (84, 80, 'block_a'), (85, 80, 'block_b'), (86, 83, 'crates'), (88, 83, 'crate'),
                    (90, 80, 'gen_box'), (76, 83, 'truck_green'), (80, 85, 'pickup_brown')):
        place(n, x, y)
    place('sign_tri', 92, 79)
    area('grate', 101, 77, 121, 87)                          # sottostazione elettrica
    place('pipes', 102, 79); place('pipes', 107, 79)
    for x in (113, 115, 117, 119):
        place('rack_b' if x % 4 == 1 else 'rack_c', x, 79)
    place('gen_box', 104, 84); place('server_box', 106, 84); place('holo_wall', 110, 84); place('ad_warn', 120, 83)
    for x in range(101, 122, 2):
        if x not in (109, 111): place('fence_wire2', x, 86)

    # --- arredo urbano: lampioni, semafori, tombini, auto in sosta, distributori -------------------
    lamps = ['lamp_cyan', 'lamp_pink2', 'lamp_blue', 'lamp_violet', 'lamp_teal', 'lamp_y']
    def free(x, y, w=1, h=2):
        return all(inside(x + i, y + j) and (x + i, y + j) not in used and (x + i, y + j) not in road
                   and not solid[y + j][x + i] for i in range(w) for j in range(h))
    for y, k in ((44, 0), (51, 1)):                          # viale principale: lampioni su entrambi i lati
        for x in range(8, 122, 7):
            if free(x, y - 1) and not (44 <= x <= 83 and y == 44):
                place(lamps[(x // 7 + k) % len(lamps)], x, y - 1)
    for y in (20, 25, 71, 76):                                # strade nord e sud
        for x in range(10, 120, 9):
            if free(x, y - 1): place('lamp_teal' if y < 50 else 'lamp_blue', x, y - 1)
    for y in range(11, 88, 8):                                # strade N-S: lampioni sul marciapiede
        for x in (29, 34, 95, 100, 61, 66):
            if not (20 <= y <= 53) and free(x, y - 1): place('lamp_violet' if x > 64 else 'lamp_cyan', x, y - 1)
    for x, y in ((29, 45), (34, 45), (61, 51), (66, 51), (95, 45), (100, 51), (29, 70), (100, 70)):
        if free(x, y - 1): place('traffic' if (x + y) % 2 else 'traffic2', x, y - 1)
    for x, y in ((12, 47), (40, 48), (88, 47), (115, 48), (63, 60), (31, 15), (97, 60), (50, 22), (110, 73),
                 (20, 73), (63, 12), (97, 30)):
        place('manhole' if (x + y) % 2 else 'manhole2', x, y)
    for x, y, n in ((40, 74, 'police_blue'), (52, 74, 'car_cyan'), (85, 74, 'car_pink'), (106, 74, 'van_teal'),
                    (14, 23, 'car_purple'), (76, 23, 'police_dark'), (110, 23, 'pickup_gray'),
                    (36, 49, 'police_teal'), (104, 49, 'tanker')):
        place(n, x, y)
    for x, y, n in ((5, 60, 'vend_dark'), (122, 30, 'vend_cyan'), (122, 60, 'vend_pink'), (5, 30, 'atm_info'),
                    (100, 26, 'ad_map'), (34, 53, 'ad_v'), (93, 53, 'kiosk_ad'), (27, 42, 'ad_blue')):
        if free(x, y, 1, 2): place(n, x, y)

    # ===================== SPAWN ======================================================
    spawns += [('default', 6, 47), ('entrance', 6, 47), ('from_malwaregroove', 121, 48)]
    for sid, x, y in spawns:
        if solid[y][x]:
            raise SystemExit(f'spawn {sid} in ({x},{y}) dentro una collisione')

    # ===================== TERRENO (con varianti e specchiature contro la ripetizione) ==========
    def same(x, y, t):
        return not inside(x, y) or terrain[y][x] == t
    for y in range(H):
        for x in range(W):
            t = terrain[y][x]
            base, auto, variants, _ = TERRAINS[t]
            if auto:
                m = tuple(int(same(x + a, y + b, t)) for a, b in
                          ((0, -1), (1, 0), (0, 1), (-1, 0), (1, -1), (1, 1), (-1, 1), (-1, -1)))
            else:
                m = (1,) * 8
            var = rng.randrange(len(variants)) if variants and rng.random() < VARIANT_P else -1
            flip = rng.randrange(4) if base[0] == 'w4' else 0       # solo le texture senza una direzione
            layers['ground'][y][x].insert(0, ('terrain', t, m, var, flip))

    # ===================== ATLANTE: una tile per ogni pila diversa =====================
    combos = {}
    for n in ('ground', 'path', 'decor', 'above'):
        for y in range(H):
            for x in range(W):
                st = tuple(layers[n][y][x])
                if st and st not in combos:
                    combos[st] = len(combos)
    cols = 64
    rows = -(-len(combos) // cols)
    atlas = Image.new('RGBA', (cols * T, rows * T))
    for st, i in combos.items():
        im = Image.new('RGBA', (T, T))
        for k in st:
            im.alpha_composite(tile(k))
        atlas.paste(im, ((i % cols) * T, (i // cols) * T))
    assert atlas.size[0] <= 4096 and atlas.size[1] <= 4096, f'atlante troppo grande: {atlas.size}'
    TILESETS_IMG.mkdir(parents=True, exist_ok=True)
    atlas.save(TILESETS_IMG / f'{ATLAS}.png', optimize=True)
    ts = dict(name=ATLAS, firstgid=1, columns=cols, tilecount=cols * rows, imagewidth=cols * T, imageheight=rows * T)
    grid = {n: [[(combos[tuple(layers[n][y][x])] + 1 if layers[n][y][x] else 0) for x in range(W)] for y in range(H)]
            for n in layers}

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

    oid = 1; groups = {}
    def obj(group, **o):
        nonlocal oid
        o = {'id': oid, 'name': '', 'type': '', 'rotation': 0, 'visible': True, 'width': 0, 'height': 0, **o}
        groups.setdefault(group, []).append(o); oid += 1

    for x, y, w, h in rects:
        obj('collisions', x=x * T, y=y * T, width=w * T, height=h * T)
    for sid, x, y in spawns:                          # punto ai piedi, al centro della cella
        obj('spawn', name=sid, type='player', x=x * T + T // 2, y=y * T + T // 2, point=True,
            properties=[{'name': 'id', 'type': 'string', 'value': sid}])
    for sid, x, y, text in signs:                     # punto alla base del cartello
        obj('interactive', name=sid, type='sign', x=x * T + T // 2, y=y * T, point=True,
            properties=[{'name': 'id', 'type': 'string', 'value': sid},
                        {'name': 'text', 'type': 'string', 'value': text}])
    groups.setdefault('objects', [])

    # ===================== SCRITTURA ==================================================
    order = ['ground', 'path', 'decor', 'above']
    ogroups = ['collisions', 'spawn', 'interactive', 'objects']
    props = [{'name': 'title', 'type': 'string', 'value': 'Black Hat'},
             {'name': 'village', 'type': 'string', 'value': 'blackhat'},
             {'name': 'charScale', 'type': 'int', 'value': 32}]   # pack RPG Maker: personaggio 32x64 (CLAUDE.md §7.2)
    MAPS.mkdir(exist_ok=True); (MAPS / 'tilesets').mkdir(exist_ok=True)
    (MAPS / 'tilesets' / f'{ATLAS}.tsx').write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        f'<tileset version="1.10" tiledversion="1.11.0" name="{ATLAS}" tilewidth="{T}" '
        f'tileheight="{T}" tilecount="{ts["tilecount"]}" columns="{cols}">\n'
        f' <image source="../../assets/tilesets/{ATLAS}.png" width="{ts["imagewidth"]}" '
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
           f' <tileset firstgid="1" source="tilesets/{ATLAS}.tsx"/>']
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
           'tilesets': [{**ts, 'image': f'../assets/tilesets/{ATLAS}.png', 'tilewidth': T,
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
    (MAPS / 'blackhat.tmj').write_text(json.dumps(tmj, indent=1))
    print(f'ok: {tmx} + blackhat.tmj, atlante {atlas.size[0]}x{atlas.size[1]} ({len(combos)} tile), '
          f'{len(rects)} rettangoli di collisione')


if __name__ == '__main__':
    main()
