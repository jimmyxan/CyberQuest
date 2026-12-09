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
In cima all'atlante c'e' una TAVOLOZZA con ogni pezzo del pack usato dallo script, intero e con la sua forma:
in Tiled si seleziona col mouse e si timbra (parte bassa in `decor`, parte alta in `above`, collisione a mano).
Effetti generati dallo script (CLAUDE.md §7.3 regola 4, ricolorazione): notte, aloni di luce a terra sotto
lampioni e vetrine, finestre accese o spente una per una, tinta e bordo al neon dei tetti degli edifici delle attivita',
strisce pedonali (colore del tratteggio del pack). Un passaggio di ARREDO AUTOMATICO (seme fisso) riempie muri, facciate,
tetti e marciapiedi; ogni pezzo che blocca viene messo solo se tutto resta raggiungibile dallo spawn `default`.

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
T, W, H = 48, 72, 54
ATLAS = 'blackhat_props'
A2 = 'Tile_A2-3.png'                       # pavimenti (autotile A2, blocchi 96x144)
A4 = 'Auto-tile-A4-walls-3.png'            # pareti (autotile A4: tetto 96x144 + parete 96x96 per blocco)
A4T = 'Auto-tile-A4-Walls-1.png'           # stesso formato, con texture di lamiera, cemento, legno
A4B = 'Auto-tile-A4-walls-2.png'           # stesso formato: finestre illuminate, mattoni, lamiera arrugginita, circuiti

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
    'ring': (('a2', 7, 0), False, [], NIGHT),                         # anello di pannelli con luci attorno alla statua
    'club': (('a2', 6, 0), False, [], (0.8, 0.5, (240, 140, 230))),  # piazzale del New Club: pannelli tinti di rosa
}
VARIANT_P = 0.04                             # probabilita' di una variante (crepa) al posto della tile base
# Tetti: autotile con bordi. 'w1' = tetto (col, riga) di Walls-1; 'a4' = tetto nero di walls-3 riempito di lamiera
ROOFS = {'rivet': ('w1', 0, 1), 'rust': ('w1', 1, 1), 'rust2': ('w1', 2, 1), 'steel': ('w1', 3, 1),
         'corr': ('w1', 4, 1), 'corr2': ('w1', 5, 1), 'dark': ('a4', 1, 0), 'green': ('a4', 1, 1)}
# Pareti A4: (foglio, col, riga del blocco)
WALLS = {'concrete': (A4, 0, 0), 'rivet': (A4, 1, 0), 'steel': (A4, 7, 0), 'panel': (A4, 0, 1), 'hazard': (A4, 2, 1),
         'green': (A4, 1, 1), 'dark': (A4, 6, 0), 'plate': (A4, 4, 2), 'blue': (A4, 5, 2),
         'glasswin': (A4B, 2, 0), 'rustmetal': (A4B, 0, 1), 'redbrick': (A4B, 5, 1), 'corrrust': (A4B, 6, 1),
         'rustpanel': (A4B, 7, 1), 'greenconc': (A4B, 1, 2), 'circuit': (A4B, 2, 2)}
# Colore di ogni edificio delle attivita': bordo al neon del tetto (si riconosce anche nella minimappa),
# tinta del tetto e alone di luce davanti alla porta
ACT = {'mitm': (80, 220, 255), 'phishing': (110, 255, 120), 'dos': (255, 80, 210), 'ssh': (255, 180, 60),
       'sqli': (180, 120, 255)}
# Luce a terra di lampioni e neon (colore dell'alone)
GLOW = {'lamp_cyan': (90, 230, 255), 'lamp_pink2': (255, 100, 210), 'lamp_blue': (100, 150, 255),
        'lamp_violet': (190, 120, 255), 'lamp_teal': (70, 240, 210), 'lamp_y': (255, 215, 110),
        'lamp_lantern': (255, 170, 90), 'lamp_green': (130, 255, 150), 'pillar_blue': (90, 170, 255),
        'pillar_pink': (255, 110, 220), 'pillar_violet': (190, 120, 255), 'pillar_green': (120, 255, 160),
        'pillar_rainbow': (255, 140, 230), 'neon_pole_pink': (255, 100, 190), 'neon_pole_rainbow': (200, 150, 255),
        'neon_tubes_v': (120, 200, 255), 'cart_burger': (255, 190, 120), 'cart_tech': (120, 255, 200),
        'cart_stripes': (255, 150, 230), 'cart_pink': (255, 120, 220),
        'post_pink': (255, 100, 210), 'post_y': (255, 210, 110), 'post_cyan': (90, 230, 255),
        'post_violet': (190, 120, 255), 'post_pink2': (255, 110, 220), 'post_or': (255, 170, 90),
        'post_teal': (70, 240, 210), 'post_blue': (110, 140, 255), 'lamp_s_violet': (200, 120, 255),
        'lamp_s_green': (130, 255, 150), 'lamp_cube': (220, 200, 255), 'lamp_banner': (150, 200, 255),
        'lamp_brass': (255, 200, 120), 'beacon_g': (120, 255, 160), 'beacon_p': (230, 120, 255),
        'bin_neon_g': (110, 255, 150), 'bin_neon_p': (255, 120, 230), 'vend_g2': (120, 255, 150),
        'vend_r2': (255, 110, 110), 'arcade_a': (120, 200, 255), 'holo_cone': (110, 220, 255),
        'proj_cyan': (110, 220, 255)}
SHOP_GLOW = [(255, 90, 200), (80, 220, 255), (190, 120, 255), (255, 180, 90)]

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
    'bench_glass2': (B(4), 8, 8, 3, 2), 'stool_c': (B(9), 9, 1, 1, 1), 'stool_p': (B(9), 10, 1, 1, 1),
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
    'bike_a': (B(1), 0, 0, 1, 1), 'bike_b': (B(1), 1, 0, 1, 1), 'bike_c': (B(1), 0, 1, 1, 1),
    'bike_d': (B(1), 1, 1, 1, 1), 'bike_big': (B(1), 0, 8, 2, 1), 'bike_big2': (B(1), 2, 8, 2, 1),
    # droni in volo (livello above) e robot
    'drone_a': (B(1), 8, 0, 1, 1), 'drone_b': (B(1), 9, 0, 1, 1), 'drone_c': (B(1), 10, 1, 1, 1),
    'drone_d': (B(1), 8, 2, 1, 1), 'drone_box': (B(1), 13, 4, 1, 1), 'bot_guard': (B(1), 8, 6, 1, 1),
    'bot_dog': (B(1), 15, 9, 1, 1),
    # altri neon e cartelloni piccoli
    'neon_mise': (B(9), 12, 2, 1, 2), 'neon_tubes_v': (B(9), 14, 6, 1, 2), 'neon_pole_pink': (B(9), 14, 10, 1, 2),
    'neon_pole_rainbow': (B(9), 15, 10, 1, 2), 'adb_violet': (B(5), 9, 0, 1, 1), 'adb_arrow': (B(5), 11, 0, 1, 1),
    'adb_screen': (B(5), 12, 0, 1, 1), 'adb_card': (B(5), 13, 0, 1, 1), 'adb_blue': (B(5), 14, 1, 1, 1),
    # --- v4: arredo fitto (ingombri a terra, tetti, pareti) ---
    # casse, container e quadri elettrici (B-05, B-01)
    'box_brown': (B(5), 12, 6, 1, 1), 'box_orange': (B(5), 13, 6, 1, 1), 'box_red': (B(5), 14, 6, 1, 1),
    'box_white': (B(5), 15, 6, 1, 1), 'box_brown2': (B(5), 12, 7, 1, 1), 'box_low': (B(5), 13, 7, 1, 1),
    'box_panel': (B(5), 15, 7, 1, 1), 'crate_or': (B(5), 10, 2, 1, 1), 'crate_hz': (B(5), 11, 2, 1, 1),
    'crate_gray': (B(5), 12, 2, 1, 1), 'crate_clock': (B(5), 13, 2, 1, 1), 'crate_gray2': (B(5), 10, 3, 1, 1),
    'crate_hz2': (B(5), 11, 3, 1, 1), 'crates2': (B(1), 13, 3, 1, 1), 'container_blue': (B(1), 15, 2, 1, 1),
    'generator': (B(1), 15, 3, 1, 1),
    'ebox_a': (B(5), 12, 15, 1, 1), 'ebox_b': (B(5), 13, 15, 1, 1), 'ebox_c': (B(5), 14, 15, 1, 1),
    'ebox_warn': (B(5), 12, 14, 1, 1), 'ebox_screen': (B(5), 13, 14, 1, 1), 'ebox_or': (B(5), 14, 14, 1, 1),
    'cabinet': (B(5), 15, 14, 1, 1), 'trash_metal': (B(5), 8, 14, 1, 1), 'trash_green2': (B(5), 9, 14, 1, 1),
    'tank_cyan': (B(5), 0, 6, 1, 1), 'tank_teal': (B(5), 1, 6, 1, 1), 'tank_amber': (B(5), 2, 6, 1, 1),
    'wifi_box': (B(5), 3, 6, 1, 1),
    # chioschi, bancomat, pannelli pubblicitari a terra
    'atm_blue': (B(5), 0, 13, 1, 1), 'atm_pink': (B(5), 1, 13, 1, 1), 'kiosk_a': (B(5), 0, 14, 1, 1),
    'kiosk_b': (B(5), 1, 14, 1, 1), 'kiosk_c': (B(5), 2, 14, 1, 1), 'kiosk_d': (B(5), 3, 14, 1, 1),
    'atm_s': (B(5), 8, 12, 1, 1), 'atm_s2': (B(5), 9, 12, 1, 1),
    'adp_violet': (B(5), 0, 3, 1, 1), 'adp_orange': (B(5), 1, 3, 1, 1), 'adp_green': (B(5), 2, 3, 1, 1),
    'adp_purple': (B(5), 3, 3, 1, 1), 'adp_v2': (B(5), 4, 3, 1, 1), 'adp_teal': (B(5), 5, 3, 1, 1),
    'adp_arrow': (B(5), 6, 3, 1, 1), 'adp_no': (B(5), 7, 3, 1, 1), 'adp_screen': (B(5), 8, 3, 1, 1),
    'gbb_violet': (B(5), 4, 2, 1, 1), 'gbb_car': (B(5), 5, 2, 1, 1), 'gbb_green': (B(5), 6, 2, 1, 1),
    'gbb_teal': (B(5), 7, 2, 1, 1), 'gbb_cyan': (B(5), 8, 2, 1, 1), 'gbb_board': (B(5), 9, 2, 1, 1),
    'kiosk_lean': (B(4), 0, 13, 1, 2), 'kiosk_scr2': (B(4), 1, 13, 1, 2), 'kiosk_scr3': (B(4), 2, 13, 1, 2),
    'kiosk_pink': (B(4), 3, 13, 1, 2), 'arcade_a': (B(4), 4, 13, 1, 2), 'atm_b4': (B(4), 12, 11, 1, 2),
    'info_tall': (B(4), 14, 8, 1, 2), 'info_tall2': (B(4), 15, 8, 1, 2),
    'vend_g2': (B(2), 8, 14, 1, 2), 'vend_r2': (B(2), 9, 14, 1, 2),
    'bin_neon_g': (B(4), 14, 14, 1, 2), 'bin_neon_p': (B(4), 15, 14, 1, 2),
    # luci basse (paletti luminosi) e lampioni in piu'
    'post_pink': (B(5), 0, 0, 1, 1), 'post_y': (B(5), 1, 0, 1, 1), 'post_cyan': (B(5), 2, 0, 1, 1),
    'post_violet': (B(5), 3, 0, 1, 1), 'post_pink2': (B(5), 0, 5, 1, 1), 'post_or': (B(5), 1, 5, 1, 1),
    'post_teal': (B(5), 2, 5, 1, 1), 'post_blue': (B(5), 3, 5, 1, 1),
    'lamp_banner': (B(10), 3, 0, 1, 2), 'lamp_brass': (B(10), 8, 0, 1, 2), 'lamp_dbl': (B(10), 5, 0, 1, 2),
    'lamp_s_violet': (B(10), 4, 14, 1, 2), 'lamp_s_green': (B(10), 5, 14, 1, 2), 'lamp_cube': (B(10), 6, 14, 1, 2),
    'beacon_g': (B(10), 12, 12, 1, 1), 'beacon_p': (B(10), 13, 12, 1, 1), 'ebox_neon': (B(10), 14, 12, 1, 1),
    'atm_g': (B(10), 12, 13, 1, 1), 'atm_p': (B(10), 13, 13, 1, 1), 'meter_blue': (B(10), 10, 14, 1, 1),
    'meter': (B(10), 11, 14, 1, 1), 'atm_pole': (B(10), 14, 6, 1, 2), 'charger_post': (B(10), 12, 10, 1, 2),
    # tubi, cavi, prese d'aria (tetti e pareti)
    'pipe_h': (B(5), 12, 8, 1, 1), 'pipe_box': (B(5), 13, 8, 1, 1), 'pipe_box2': (B(5), 14, 8, 1, 1),
    'pipe_neon': (B(5), 13, 9, 1, 1), 'pipe_neon2': (B(5), 14, 9, 1, 1), 'pipe_cab': (B(5), 13, 11, 1, 1),
    'pipe_cab2': (B(5), 14, 11, 1, 1),
    'cable_v': (B(10), 14, 0, 1, 1), 'cable_h': (B(10), 14, 1, 1, 1), 'cable_v2': (B(10), 15, 12, 1, 1),
    'cable_bend': (B(10), 15, 13, 1, 1), 'cable_v3': (B(10), 14, 13, 1, 1), 'cable_mess': (B(10), 12, 14, 1, 1),
    'jbox_a': (B(10), 15, 0, 1, 1), 'jbox_b': (B(10), 15, 1, 1, 1), 'cable_box': (B(10), 13, 14, 1, 1),
    'panel_a': (B(10), 12, 15, 1, 1), 'panel_b': (B(10), 13, 15, 1, 1),
    'neon_pipe_v': (B(4), 12, 14, 1, 2), 'neon_pipe_v2': (B(4), 13, 14, 1, 2),
    'ac_big': (B(5), 12, 5, 1, 1), 'ac_dark': (B(5), 13, 5, 1, 1), 'louver': (B(5), 14, 5, 1, 1),
    'vent_mesh': (B(5), 8, 5, 1, 1), 'vent_bars': (B(5), 10, 5, 1, 1), 'vent_dark': (B(5), 11, 5, 1, 1),
    'vent_box': (B(5), 9, 6, 1, 1), 'vent_slots': (B(5), 10, 6, 1, 1), 'vent_mesh2': (B(5), 8, 7, 1, 1),
    'vent_grille': (B(5), 9, 7, 1, 1),
    'antenna_cross': (B(1), 9, 12, 1, 1), 'dish_small': (B(1), 10, 12, 1, 1), 'tower_s': (B(1), 9, 13, 1, 1),
    'mast_box': (B(1), 14, 12, 1, 1), 'radio': (B(1), 11, 12, 1, 1), 'battery': (B(1), 11, 13, 1, 1),
    # tombini e griglie (a terra, calpestabili)
    'grate_star': (B(10), 10, 10, 1, 1), 'grate_sq': (B(10), 11, 10, 1, 1), 'grate_gold': (B(10), 10, 11, 1, 1),
    'mh_a': (B(10), 8, 10, 1, 1), 'mh_b': (B(10), 9, 10, 1, 1), 'mh_c': (B(10), 8, 11, 1, 1),
    'mh_d': (B(10), 9, 11, 1, 1),
    # rottami elettronici sparsi (non bloccano)
    'junk_a': (B(1), 0, 14, 1, 1), 'junk_b': (B(1), 1, 14, 1, 1), 'junk_c': (B(1), 2, 14, 1, 1),
    'junk_d': (B(1), 4, 14, 1, 1), 'junk_e': (B(1), 0, 15, 1, 1), 'junk_f': (B(1), 1, 15, 1, 1),
    'junk_g': (B(1), 2, 15, 1, 1), 'junk_h': (B(1), 3, 15, 1, 1),
    # robot fermi, schermi olografici, macchinari
    'robot_a': (B(1), 8, 6, 1, 1), 'robot_b': (B(1), 10, 6, 1, 1), 'robot_c': (B(1), 12, 7, 1, 1),
    'robot_d': (B(1), 13, 7, 1, 1), 'robot_e': (B(1), 14, 8, 1, 1), 'robot_f': (B(1), 9, 7, 1, 1),
    'robot_g': (B(1), 15, 9, 1, 1), 'robot_h': (B(1), 12, 5, 1, 1),
    'holo_scr_a': (B(1), 4, 10, 1, 1), 'holo_scr_b': (B(1), 5, 10, 1, 1), 'holo_scr_c': (B(1), 4, 11, 1, 1),
    'holo_scr_d': (B(1), 5, 11, 1, 1), 'barrier_y': (B(1), 2, 11, 1, 1), 'barrier_y2': (B(1), 3, 11, 1, 1),
    'proj_cyan': (B(1), 0, 12, 1, 1), 'holo_cone': (B(1), 8, 12, 1, 1), 'console': (B(1), 12, 12, 1, 1),
    'workbench': (B(1), 14, 13, 1, 1), 'workbench2': (B(1), 15, 13, 1, 1), 'desk_term': (B(1), 15, 12, 1, 1),
    'term_c': (B(2), 4, 10, 2, 2), 'term_d': (B(2), 6, 10, 2, 2), 'term_e': (B(2), 8, 10, 2, 2),
    'holo_proj': (B(2), 2, 10, 2, 2), 'holo_globe': (B(2), 0, 12, 2, 2), 'holo_cube': (B(2), 2, 12, 2, 2),
    'tank_lab': (B(2), 14, 12, 2, 2), 'rack_f': (B(2), 4, 6, 1, 2), 'rack_g': (B(2), 5, 6, 1, 2),
}
# (righe in alto nel livello `above`, base solida (dx, dy, w, h) o None = non blocca)
# se manca: 1 riga sopra se il pezzo e' alto almeno 2, resto solido
SPEC = {
    'statue': (2, (0, 2, 4, 2)), 'pad_plain': (0, (0, 0, 4, 2)), 'pad_charger': (0, (0, 0, 4, 2)),
    'pad_station': (0, (0, 0, 4, 2)), 'lock_pole': (5, (0, 5, 1, 1)), 'pipes': (1, (0, 1, 4, 1)),
    'bench_glass': (1, (0, 1, 4, 1)), 'bench_glass2': (1, (0, 1, 3, 1)),
}
# veicoli: possono stare in sosta sulla corsia esterna (bloccano solo quella)
VEHICLES = ('police_', 'car_', 'van_', 'pickup_', 'tanker', 'truck_', 'sport_', 'wagon', 'bike_')
# pezzi a terra, calpestabili: vanno nel livello `path`
FLAT = {'manhole', 'manhole2', 'drain', 'grate_tile', 'grate_ornate', 'grate_star', 'grate_sq', 'grate_gold',
        'mh_a', 'mh_b', 'mh_c', 'mh_d'}
# pezzi bassi che non bloccano il passaggio (rottami a terra, cavi): livello `decor`, senza collisione
NONSOLID = {'junk_a', 'junk_b', 'junk_c', 'junk_d', 'junk_e', 'junk_f', 'junk_g', 'junk_h', 'cable_h', 'cable_mess',
            'cable_bend'}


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


def neon_roof(im, mask, col):
    """Tetto di un edificio delle attivita': leggera tinta del suo colore e bordo al neon sui lati esterni."""
    tinted = ImageChops.multiply(im.convert('RGB'), Image.new('RGB', im.size, col))
    out = Image.blend(im.convert('RGB'), tinted, 0.35); out.putalpha(im.getchannel('A'))
    n, e, s, w = mask[:4]; q = out.load()
    def px(x, y, a):
        r, g, b, al = q[x, y]
        q[x, y] = (int(r + (col[0] - r) * a), int(g + (col[1] - g) * a), int(b + (col[2] - b) * a), al)
    for i in range(T):
        for d, a in ((2, .45), (3, 1), (4, 1), (5, .45)):         # linea di 2 px con un alone di 1 px
            x0 = d if not w else 0; x1 = T - 1 - d if not e else T - 1
            y0 = d if not n else 0; y1 = T - 1 - d if not s else T - 1
            if not n and x0 <= i <= x1: px(i, d, a)
            if not s and x0 <= i <= x1: px(i, T - 1 - d, a)
            if not w and y0 <= i <= y1: px(d, i, a)
            if not e and y0 <= i <= y1: px(T - 1 - d, i, a)
    return out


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
        elif key[1] == 'zebra':                       # strisce pedonali: barre del colore del tratteggio del pack
            im = plain.copy(); q = im.load()
            dash = [s[x, y] for y in range(T) for x in range(T) if sum(s[x, y][:3]) > 450]
            col = tuple(sum(c[i] for c in dash) // len(dash) for i in range(3))
            for y in range(T):
                for x in range(T):
                    if (x - 3) % 12 < 7:                  # barre lungo la direzione di marcia
                        r, g, b, al = q[x, y]
                        q[x, y] = (int(r * .25 + col[0] * .75), int(g * .25 + col[1] * .75), int(b * .25 + col[2] * .75), al)
        else:                                         # meta' tratteggio sul bordo destro ('r') o sinistro ('l'):
            im = plain.copy(); q = im.load()          # due tile affiancate formano una linea sul confine
            for y in range(T):
                for x in (range(24, 26) if key[1] == 'r' else range(26, 28)):
                    if sum(s[x, y][:3]) > 450:
                        q[x + 22 if key[1] == 'r' else x - 26, y] = s[x, y]
        if not key[2]:
            im = im.transpose(Image.Transpose.ROTATE_90)
        im = graded(im, NIGHT)
    elif kind == 'roof':                              # ('roof', nome, mask, neon o None)
        f, c, r = ROOFS[key[1]]
        im = autotile_floor(a4_top(A4T if f == 'w1' else A4, c, r), key[2])
        if f == 'a4':                                 # il nero dell'autotile diventa lamiera scura
            tex = terrain_img(('w4', 1, 1), (1,) * 8); p, t = im.load(), tex.load()
            for y in range(T):
                for x in range(T):
                    if sum(p[x, y][:3]) < 40: p[x, y] = t[x, y]
        im = graded(im, NIGHT)
        if key[3]:
            im = neon_roof(im, key[2], key[3])
    elif kind == 'wall':                              # ('wall', nome, mask)
        im = graded(autotile_wall(a4_wall(*WALLS[key[1]]), key[2]), WALL_NIGHT)
        if key[1] == 'glasswin':                      # vetri: spenti (scuri) o accesi di un colore
            col = (None, (255, 190, 110), (120, 215, 255), (240, 120, 210))[key[3]]; q = im.load()
            for y in range(T):
                for x in range(T):
                    r, g, b, a = q[x, y]
                    if b > 150 and b > r + 15:        # pixel di vetro (azzurro chiaro)
                        f = .45 if col is None else .8       # spento: scuro; acceso: tinta (resta il riflesso)
                        c = (150, 160, 200) if col is None else col
                        q[x, y] = (min(255, int(r * c[0] / 255 * f * 1.4)), min(255, int(g * c[1] / 255 * f * 1.4)),
                                   min(255, int(b * c[2] / 255 * f * 1.25)), a)
            for y in range(5):                        # solaio tra un piano e l'altro: ogni tile e' una finestra
                for x in range(T):
                    r, g, b, a = q[x, y]
                    q[x, y] = (int(r * .38), int(g * .38), int(b * .42), a)
    elif kind == 'light':                             # ('light', colore, raggio, alfa, centro x, centro y) in px
        _, col, R, a, cx, cy = key
        im = Image.new('RGBA', (T, T)); q = im.load()
        for y in range(T):
            for x in range(T):
                d = ((x + .5 - cx) ** 2 + (y + .5 - cy) ** 2) ** .5
                if d < R: q[x, y] = (*col, int(a * (1 - d / R) ** 1.6))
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
    bcells = set()                                   # celle degli edifici (niente luce a terra)
    spawns, signs = [], []
    lights = []                                      # (centro x, centro y in tile, colore, raggio in tile, alfa)
    uabove = set()                                   # celle con la parte alta di un pezzo (livello above)
    blds = []                                        # edifici, per l'arredo automatico di pareti e tetti
    odecor, oabove = set(), set()                    # celle di parete / tetto che hanno gia' un pezzo sovrapposto
    reserve = set()                                  # celle da lasciare libere (davanti a porte e vetrine, spawn)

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
        if sol is ...: sol = None if name in FLAT or name in NONSOLID else (0, ab, w, h - ab)
        for dy in range(h):
            for dx in range(w):
                if not inside(x + dx, y + dy) or not im.crop((dx * T, dy * T, dx * T + T, dy * T + T)).getbbox():
                    continue
                L = 'path' if name in FLAT else 'above' if dy < ab else 'decor'
                if L == 'decor' and (x + dx, y + dy) in used:
                    raise SystemExit(f'{name} in ({x},{y}) si sovrappone a qualcosa in ({x + dx},{y + dy})')
                layers[L][y + dy][x + dx].append(('p', name, dx, dy))
                if L == 'decor': used.add((x + dx, y + dy))
                if L == 'above': uabove.add((x + dx, y + dy))
        if name in GLOW:                             # alone colorato a terra, ai piedi del pezzo
            small = h == 1                           # paletti e oggetti bassi: alone piu' piccolo
            lights.append((x + w / 2, y + h - .25, GLOW[name], 1.2 if small else 1.7, 70 if small else 80))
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
                    (odecor if layer == 'decor' else oabove).add((x + dx, y + dy))

    # ===================== EDIFICI ===================================================
    def building(x, bottom, w, roof_h, wall_h, roof='rivet', wall='rivet', wall_top=None, neon=None, fronts=(),
                 signs_=(), roof_props=(), door=None, solid_top=False):
        """Edificio visto da sud, con la base sulla riga `bottom`: tetto (roof_h righe) sopra la parete (wall_h).
        fronts: (pezzo, dx) vetrine 2x2 appoggiate in fondo alla parete; signs_: (pezzo, dx, dy) sulla parete,
        dy dalla prima riga della parete; roof_props: (pezzo, dx, dy) sul tetto. door: (id, dx) -> spawn davanti.
        La prima riga del tetto va in `above` e non blocca (ci si passa dietro), salvo solid_top.
        wall_top: texture dei piani alti (tutte le righe della parete tranne le ultime 2, quelle dei negozi).
        neon: colore di un edificio delle attivita' (bordo al neon del tetto e alone davanti alla porta)."""
        h = roof_h + wall_h; y = bottom - h + 1
        def region(k): return 'top' if wall_top and k < wall_h - 2 else 'base'
        # finestre accese o spente una per una; ogni piano ha la sua probabilita' (uffici vuoti, appartamenti abitati)
        floor_p = [rng.choice((.1, .2, .3, .45)) for _ in range(wall_h)]
        lit = {(i, k): (rng.choices((1, 2, 3), (50, 30, 20))[0] if rng.random() < floor_p[k] else 0)
               for i in range(w) for k in range(wall_h)}
        for j in range(h):
            for i in range(w):
                cx, cy = x + i, y + j
                if not inside(cx, cy): continue
                if j < roof_h:
                    m = tuple(int(0 <= a < w and 0 <= b < roof_h) for a, b in
                              ((i, j - 1), (i + 1, j), (i, j + 1), (i - 1, j),
                               (i + 1, j - 1), (i + 1, j + 1), (i - 1, j + 1), (i - 1, j - 1)))
                    layers['above' if j == 0 else 'decor'][cy][cx].append(('roof', roof, m, neon))
                else:
                    k = j - roof_h; rg = region(k)
                    m = (int(k > 0 and region(k - 1) == rg), int(i < w - 1),
                         int(k < wall_h - 1 and region(k + 1) == rg), int(i > 0))
                    tex = wall_top if rg == 'top' else wall
                    layers['decor'][cy][cx].append(('wall', tex, m, lit[(i, k)] if tex == 'glasswin' else 0))
                if (cx, cy) in used:
                    raise SystemExit(f'edificio in ({x},{bottom}) si sovrappone a qualcosa in ({cx},{cy})')
                used.add((cx, cy)); bcells.add((cx, cy))
        block(x, y + (0 if solid_top else 1), w, h - (0 if solid_top else 1))
        blds.append(dict(x=x, y=y, w=w, bottom=bottom, roof_h=roof_h, wall_h=wall_h, neon=neon))
        for k, (name, dx) in enumerate(fronts):
            overlay(name, x + dx, bottom - 1)
            reserve.update({(x + dx, bottom + 1), (x + dx + 1, bottom + 1)})
            if not neon and wall_h:                  # luce delle vetrine sul marciapiede
                lights.append((x + dx + 1, bottom + 1.1, SHOP_GLOW[(x + k) % len(SHOP_GLOW)], 1.5, 60))
        for name, dx, dy in signs_:
            overlay(name, x + dx, y + roof_h + dy)
        for name, dx, dy in roof_props:
            overlay(name, x + dx, y + dy, 'above')
        if door:
            spawns.append((door[0], x + door[1], bottom + 1))
            reserve.update({(x + door[1] + a, bottom + 1 + b) for a in (-1, 0, 1) for b in (0, 1)})
            if neon: lights.append((x + door[1] + .5, bottom + 1.3, neon, 2.8, 120))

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

    # Un viale E-O continuo da un bordo all'altro (White Hat -> Malware Groove), due strade N-S che lo incrociano;
    # la piazza sta a nord del viale, tra le due strade. Il resto sono vicoli pedonali tra edifici di forme diverse.
    road_h(0, 71, 27, 4)                                   # viale principale: y 27-30
    road_v(6, 49, 14, 3); road_v(6, 49, 56, 3)             # strade ovest ed est, da un capo all'altro
    crossing(14, 27, 16, 30); crossing(56, 27, 58, 30)
    for x in (11, 12, 18, 19, 53, 54, 60, 61):             # strisce pedonali ai due incroci
        for y in range(27, 31): set_path(x, y, ('asph', 'zebra', False))
    for y in (24, 25, 32, 33):
        for x in (14, 15, 16, 56, 57, 58): set_path(x, y, ('asph', 'zebra', True))

    # ===================== PIAZZA (a nord del viale, ottagonale) ========================
    area('plaza', 29, 11, 43, 24)
    for x, y in ((29, 11), (30, 11), (29, 12), (43, 11), (42, 11), (43, 12),
                 (29, 24), (30, 24), (29, 23), (43, 24), (42, 24), (43, 23)):
        terrain[y][x] = 'walk'
    for y in range(12, 24):
        for x in range(30, 43):
            e = (x - 36) ** 2 / 5.2 ** 2 + (y - 17.5) ** 2 / 3.9 ** 2
            if e <= 1:
                terrain[y][x] = 'glow'
            elif e <= 1.7 and terrain[y][x] == 'plaza':
                terrain[y][x] = 'ring'

    # ===================== BORDO =========================================================
    # nord: palazzi alti con finestre illuminate e insegne; al centro c'e' il Data Bar (vedi sotto)
    north = [(0, 10, 'concrete', 'rust'), (10, 9, 'dark', 'corr'), (19, 10, 'rustpanel', 'dark'),
             (44, 12, 'redbrick', 'corr2'), (56, 8, 'steel', 'rust2'), (64, 8, 'corrrust', 'corr')]
    deco_n = ['neon_kanji', 'neon_wave', 'neon_welcome', 'neon_glyph', 'neon_zig', 'neon_rainbow']
    vert_n = ['neon_hten', 'neon_your', 'neon_sake', 'neon_patio', 'neon_venus', 'neon_mise']
    for k, (x0, w, wall, roof) in enumerate(north):
        fr = [('shop_shutter', 14 - x0)] if x0 <= 14 < x0 + w else [('shop_shutter', 56 - x0)] if x0 <= 56 < x0 + w \
            else []                                        # le strade N-S entrano in un garage sotto i palazzi
        building(x0, 5, w, 2, 4, roof, wall, wall_top='glasswin', solid_top=True, fronts=fr,
                 signs_=[(deco_n[k], 3 if fr and fr[0][1] < 3 else 1 + k % 3, 0), (vert_n[k], w - 2, 0),
                         ('wall_ac' if k % 2 else 'wall_vent', 4, 1)],
                 roof_props=[(['roof_ac', 'roof_fan', 'roof_vent', 'roof_unit'][k % 4], 2 + k % 3, 0)])
    # sud, ovest, est: solo tetti (la facciata guarda fuori dalla mappa); varchi per il viale a ovest e a est
    for k, (x0, w) in enumerate(((0, 12), (12, 10), (22, 14), (36, 9), (45, 13), (58, 14))):
        building(x0, 53, w, 4, 0, ['rust', 'corr', 'rivet', 'dark', 'rust2', 'corr2'][k], solid_top=True,
                 roof_props=[('roof_ac2', 2, 1), ('roof_fan2', w - 3, 2)])
    building(0, 26, 3, 21, 0, 'corr', solid_top=True, roof_props=[('roof_vent', 1, 9)])
    building(0, 49, 3, 19, 0, 'rust', solid_top=True, roof_props=[('roof_ac', 1, 8)])
    building(69, 26, 3, 21, 0, 'rust2', solid_top=True, roof_props=[('roof_ac', 1, 9)])
    building(69, 49, 3, 19, 0, 'dark', solid_top=True, roof_props=[('roof_vent', 1, 8)])

    # ===================== BH_MITM: il Data Bar col Wi-Fi gratis (azzurro) =================
    # torre sul lato nord della piazza, addossata al bordo della mappa: la facciata guarda la piazza
    building(29, 10, 15, 4, 7, 'steel', 'panel', wall_top='circuit', neon=ACT['mitm'], solid_top=True,
             fronts=[('shop_databar', 3), ('shop_glass', 10)],
             signs_=[('neon_tate', 1, 0), ('neon_wave', 6, 1), ('wall_screen', 5, 3), ('neon_lines', 9, 2),
                     ('neon_cup', 12, 1), ('neon_tate', 13, 0), ('wall_cam', 8, 4)],
             roof_props=[('antenna', 2, 1), ('dish_e', 10, 1), ('roof_fan', 6, 2)],
             door=('from_house_bh_mitm', 4))
    for x in (36, 37, 42, 43):                              # dehors davanti al bar
        place('stool_c' if x % 2 else 'stool_p', x, 11)
    place('board_scan', 29, 12)                            # "Wi-Fi gratis": l'hotspot sospetto

    # ===================== PIAZZA: statua olografica ===========================================
    place('statue', 34, 15)
    for x, y in ((31, 13), (41, 13), (31, 20), (41, 20)):
        place(rng.choice(['pillar_blue', 'pillar_pink', 'pillar_violet', 'pillar_green']), x, y)
    place('holo_statue_pink', 30, 22); place('bench_glass', 37, 22); place('info_holo', 33, 22)
    place('kiosk_ad', 43, 21)

    # ===================== OVEST (A, B): ingresso, Clonoc, parcheggio ======================
    building(3, 12, 10, 2, 5, 'rust', 'concrete', wall_top='glasswin',
             fronts=[('shop_ramen', 1), ('shop_ramen2', 6)],
             signs_=[('neon_kanji', 1, 0), ('neon_sake', 8, 0), ('wall_ac', 5, 1)], roof_props=[('roof_ac', 2, 0)])
    area('cobble', 3, 13, 13, 16)                          # vicolo dei ramen
    place('lamp_lantern', 3, 14); place('cart_pink', 9, 14); place('stool_p', 11, 15); place('bin_green', 13, 13)
    # BH_PHISHING: "Clonoc", il negozio che clona siti e app (verde)
    building(3, 24, 11, 3, 5, 'steel', 'green', wall_top='greenconc', neon=ACT['phishing'],
             fronts=[('shop_clonoc', 4)],
             signs_=[('neon_glyph', 1, 0), ('neon_glyph', 8, 0), ('wall_screen', 1, 2), ('wall_screen', 8, 2),
                     ('wall_cam', 6, 1)],
             roof_props=[('antenna', 1, 0), ('holo_crystal', 7, 0), ('roof_ac', 4, 1)],
             door=('from_house_bh_phishing', 5))
    place('vend_pink', 3, 25); place('vend_cyan', 4, 25)
    place('board_arrow', 11, 25)                           # cartello del villaggio, accanto all'ingresso
    signs.append(('blackhat_village_sign', 12, 27,
                  'Black Hat: il quartiere degli attacchi simulati. Completa tutte le sfide per proseguire '
                  'verso Malware Groove.'))
    area('lot', 3, 32, 13, 36)                             # parcheggio
    for x in (3, 5, 7):
        place(rng.choice(['sport_silver', 'sport_yellow', 'sport_blue', 'sport_pink', 'sport_orange',
                          'sport_violet', 'sport_green', 'sport_azure']), x, 32)
    place('ev_charger', 9, 32); place('sign_park', 11, 32); place('bike_a', 12, 33); place('bike_b', 13, 33)
    building(3, 44, 6, 2, 5, 'corr', 'rustmetal', wall_top='glasswin', fronts=[('shop_door', 2)],
             signs_=[('neon_hten', 0, 0), ('wall_ac2', 4, 1)])
    building(9, 42, 5, 2, 4, 'rivet', 'hazard', fronts=[('shop_tags', 1)], signs_=[('neon_mask', 3, 0)])
    area('cobble', 3, 45, 13, 49); area('cobble', 9, 43, 13, 44)
    place('bin_big', 12, 43); place('bin_big2', 13, 43); place('crates', 13, 45)
    place('bike_c', 4, 46); place('bike_d', 5, 46); place('trash_can', 8, 47); place('lamp_lantern', 12, 47)
    place('bot_dog', 6, 48)

    # ===================== NORD-OVEST (C1): mercato notturno, aperto sulla piazza =================
    building(17, 12, 7, 2, 5, 'corr2', 'dark', wall_top='glasswin', fronts=[('shop_arcade', 2)],
             signs_=[('neon_rocket', 0, 0), ('neon_your', 6, 0), ('wall_vent', 3, 1)])
    building(24, 10, 5, 2, 3, 'rust2', 'plate', fronts=[('shop_tags', 2)], signs_=[('neon_cup', 0, 0)],
             roof_props=[('roof_fan', 3, 0)])
    area('cobble', 17, 13, 28, 17); area('cobble', 24, 11, 28, 12)
    for x, n in ((19, 'cart_burger'), (22, 'cart_tech'), (25, 'cart_stripes')):     # bancarelle
        place(n, x, 15)
    place('stool_c', 21, 13); place('stool_p', 24, 13); place('stool_c', 28, 13)
    place('lamp_lantern', 17, 15); place('neon_tubes_v', 28, 15)
    building(17, 23, 6, 2, 4, 'dark', 'rivet', fronts=[('shop_neon', 2)],
             signs_=[('neon_ohayo', 0, 0), ('neon_fish', 5, 0)])
    building(23, 25, 6, 3, 4, 'rust', 'concrete', wall_top='glasswin', fronts=[('shop_pink', 1), ('shop_teal', 4)],
             signs_=[('neon_welcome', 2, 0)], roof_props=[('dish_b', 3, 0)])
    place('vend_red', 17, 24); place('vend_blue', 18, 24); place('adb_screen', 21, 25)

    # ===================== NORD-EST (C3): negozi e giardino ===================================
    building(44, 12, 12, 2, 5, 'corr', 'concrete', wall_top='glasswin',
             fronts=[('shop_cybernetics', 1), ('shop_culaas', 5), ('shop_bio', 9)],
             signs_=[('neon_gnosu', 4, 0), ('neon_banner', 7, 0), ('neon_tate', 0, 0), ('neon_venus', 11, 0)],
             roof_props=[('roof_ac2', 2, 0), ('dish_a', 6, 0), ('roof_unit', 10, 1)])
    area('grass', 45, 15, 54, 22)
    place('holo_statue_green', 49, 17); place('holo_obelisk', 46, 17)
    for x, y in ((45, 15), (53, 15), (46, 20), (53, 19), (51, 15)):
        place(rng.choice(['palm', 'plant_a', 'plant_c', 'plant_e']), x, y)
    place('flower_violet', 48, 21); place('bench_glass2', 50, 21)

    # ===================== SUD-OVEST (D1) ===========================================================
    building(17, 38, 6, 2, 4, 'rivet', 'redbrick', fronts=[('shop_clinic', 2)],
             signs_=[('neon_effigy', 0, 0), ('neon_supply', 5, 0)])
    building(24, 37, 5, 2, 3, 'corr2', 'rustpanel', fronts=[('shop_shutter', 2)], signs_=[('neon_patio', 0, 0)])
    area('cobble', 17, 39, 28, 40); area('cobble', 24, 38, 28, 38)
    place('bin_big', 24, 38); place('crates', 28, 38); place('trash_can2', 17, 39)
    building(17, 47, 12, 2, 5, 'dark', 'concrete', wall_top='glasswin',
             fronts=[('shop_door', 1), ('shop_glass', 5), ('shop_neon', 9)],
             signs_=[('neon_lines', 3, 0), ('neon_zig', 7, 0), ('neon_shop', 11, 0)])

    # ===================== BH_DOS: il New Club, con la folla alla porta (magenta) ===================
    place('holo_note', 30, 32); place('bench_glass', 35, 32); place('ad_map', 40, 32)    # fermata sul viale
    building(30, 41, 14, 3, 5, 'steel', 'blue', wall_top='dark', neon=ACT['dos'],
             fronts=[('shop_newclub', 6)],
             signs_=[('neon_rainbow', 1, 0), ('neon_rainbow', 11, 0), ('neon_swirl', 4, 0), ('neon_zig', 8, 0),
                     ('neon_tube_b', 1, 1), ('neon_tube_g', 11, 1), ('neon_mask', 4, 2), ('neon_mask', 9, 2)],
             roof_props=[('antenna', 1, 0), ('roof_fan', 5, 1), ('roof_fan2', 8, 1), ('dish_d', 11, 0)],
             door=('from_house_bh_dos', 7))
    area('club', 30, 42, 43, 49)
    for x in (32, 34, 39, 41):                              # transenne della coda
        place('rope_red', x, 44)
    place('pillar_rainbow', 30, 42); place('pillar_rainbow', 43, 42)
    place('holo_ghost', 30, 46); place('holo_beast', 42, 46)

    # ===================== SUD-EST (D3): negozi e food court ==========================================
    building(44, 38, 11, 2, 5, 'rust', 'concrete', wall_top='glasswin', fronts=[('shop_club', 1), ('shop_shutter', 6)],
             signs_=[('neon_kanji', 3, 0), ('neon_venus', 9, 0), ('wall_ac', 6, 1)], roof_props=[('dish_c', 4, 0)])
    area('cobble', 44, 39, 55, 49)
    place('cart_burger', 45, 40); place('cart_pink', 49, 40); place('cart_tech', 45, 46); place('cart_stripes', 49, 46)
    for x in (45, 47, 49, 51):
        place('stool_p' if x % 4 == 1 else 'stool_c', x, 43)
    place('stool_c', 47, 48); place('stool_p', 51, 48)
    place('neon_pole_pink', 54, 40); place('neon_pole_rainbow', 54, 45)

    # ===================== BH_SSH: la server farm recintata (ambra) ===================================
    area('lot', 59, 6, 68, 23)
    building(60, 13, 8, 3, 5, 'steel', 'steel', wall_top='panel', neon=ACT['ssh'],
             fronts=[('shop_vault', 3)],
             signs_=[('neon_lines', 0, 0), ('neon_lines', 6, 0), ('wall_cam', 3, 0), ('wall_pipes', 2, 2)],
             roof_props=[('dish_a', 1, 0), ('dish_b', 5, 0)],
             door=('from_house_bh_ssh', 4))
    place('rack_d', 59, 15); place('rack_e', 60, 15); place('rack_b', 67, 15); place('rack_c', 68, 15)
    place('cam_pole', 62, 15); place('bot_guard', 66, 17); place('gen_box', 59, 19); place('server_box', 60, 19)
    for x in (59, 61, 65, 67):
        place('fence_wire2', x, 22)
    place('gate_arm', 63, 23, base=False)

    # ===================== BH_SQLI: la banca dati "DATA" (viola) ===========================================
    area('lot', 59, 31, 68, 42)
    building(59, 39, 10, 3, 5, 'steel', 'panel', wall_top='glasswin', neon=ACT['sqli'],
             fronts=[('shop_data', 4)],
             signs_=[('neon_lines', 0, 0), ('neon_lines', 8, 0), ('wall_cam', 3, 0), ('wall_cam', 6, 0),
                     ('wall_box', 1, 2)],
             roof_props=[('dish_c', 2, 0), ('roof_ac', 5, 1), ('dish_a', 7, 0)],
             door=('from_house_bh_sqli', 5))
    place('terminal_a', 59, 40); place('terminal_b', 68, 40); place('bollard', 61, 42); place('bollard', 66, 42)
    area('grate', 59, 43, 68, 49); area('hazard', 60, 44, 67, 48)      # scalo dei droni
    place('pad_plain', 60, 44); place('drone_pad', 65, 44); place('pad_charger', 60, 47); place('drone_big', 65, 47)
    place('charger', 68, 45)

    # ===================== ARREDO URBANO ===========================================================
    lamps = ['lamp_cyan', 'lamp_pink2', 'lamp_blue', 'lamp_violet', 'lamp_teal', 'lamp_y']
    def free(x, y, w=1, h=2):
        return all(inside(x + i, y + j) and (x + i, y + j) not in used and (x + i, y + j) not in road
                   and not solid[y + j][x + i] for i in range(w) for j in range(h))
    k = 0
    for y in (26, 32):                                      # viale: lampioni sui due marciapiedi
        for x in range(4, 69, 5):
            if free(x, y - 1): place(lamps[k % len(lamps)], x, y - 1); k += 1
    for x in (13, 17, 55, 59):                              # strade N-S
        for y in range(10, 50, 6):
            if free(x, y - 1): place(lamps[k % len(lamps)], x, y - 1); k += 1
    for x, y in ((13, 26), (17, 32), (55, 26), (59, 32)):
        if free(x, y - 1): place('traffic' if (x + y) % 2 else 'traffic2', x, y - 1)
    for x, y in ((8, 28), (24, 29), (40, 28), (50, 29), (65, 28), (15, 40), (57, 12), (57, 44), (15, 9)):
        place('manhole' if (x + y) % 2 else 'manhole2', x, y)
    for x, y, n in ((5, 27, 'car_purple'), (19, 30, 'police_teal'), (47, 27, 'car_cyan'), (61, 30, 'van_teal'),
                    (26, 27, 'bike_big'), (52, 30, 'bike_big2'), (35, 30, 'car_pink')):
        place(n, x, y)
    for x, y, n in ((44, 14, 'adb_card'), (12, 16, 'adb_arrow'), (55, 34, 'atm_info'), (29, 25, 'ad_v'),
                    (29, 44, 'ad_warn'), (55, 44, 'adb_violet'), (44, 21, 'adb_blue')):
        if free(x, y, 1, piece(n)[2]): place(n, x, y)
    for x, y, n in ((9, 20, 'drone_a'), (26, 29, 'drone_b'), (39, 13, 'drone_box'), (52, 9, 'drone_c'),
                    (63, 28, 'drone_a'), (21, 43, 'drone_d'), (48, 45, 'drone_b'), (66, 10, 'drone_c')):
        overlay(n, x, y, 'above')                           # droni in volo sopra strade e tetti

    # ===================== ARREDO AUTOMATICO ===========================================
    # Riempie i vuoti come in una citta' vera: ingombri lungo i muri, condizionatori e cavi sulle facciate,
    # impianti sui tetti, rottami e tombini a terra. Ogni pezzo che blocca viene messo solo se tutte le celle
    # raggiungibili dallo spawn `default` restano raggiungibili (nessuna zona chiusa, nessuna porta isolata).
    spawns += [('default', 3, 28), ('entrance', 3, 28), ('from_malwaregroove', 68, 28)]
    for _, x, y in spawns:
        reserve.update({(x + a, y + b) for a in (-1, 0, 1) for b in (-1, 0, 1)})
    for _, x, y, _ in signs:
        reserve.update({(x + a, y + b) for a in (-1, 0, 1) for b in (-1, 0)})

    def reach():
        seen = {(3, 28)}; st = [(3, 28)]
        while st:
            x, y = st.pop()
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= nx < W and 0 <= ny < H and not solid[ny][nx] and (nx, ny) not in seen:
                    seen.add((nx, ny)); st.append((nx, ny))
        return len(seen)
    nreach = reach()

    def try_place(name, x, y, need=None):
        nonlocal nreach
        im, w, h = piece(name)
        ab, sol = SPEC.get(name, (1 if h >= 2 else 0, ...))
        if sol is ...: sol = None if name in FLAT or name in NONSOLID else (0, ab, w, h - ab)
        for dy in range(h):
            for dx in range(w):
                c = (x + dx, y + dy)
                if not inside(*c): return False
                if dy < ab:
                    if c in uabove: return False
                elif (c in used or c in road or c in reserve or c in bcells or solid[c[1]][c[0]]
                      or (need and terrain[c[1]][c[0]] not in need)):
                    return False
        cells = [(x + sol[0] + i, y + sol[1] + j) for i in range(sol[2]) for j in range(sol[3])] if sol else []
        if cells:
            for cx, cy in cells: solid[cy][cx] = True
            ok = reach() == nreach - len(cells)
            for cx, cy in cells: solid[cy][cx] = False
            if not ok: return False
        place(name, x, y)
        nreach -= len(cells)
        return True

    def pick(table):
        names, weights = zip(*table)
        return rng.choices(names, weights)[0]

    def put(name, x, y):
        if not try_place(name, x, y):
            print(f'  nota: {name} in ({x},{y}) non messo (occupato o chiuderebbe un passaggio)')

    # dettagli a mano delle zone ancora vuote
    # server farm (SSH): file di rack, serbatoio di raffreddamento, cavi a terra, generatori
    for x, n in ((59, 'rack_f'), (60, 'rack_g'), (67, 'rack_f')):
        put(n, x, 17)
    put('tank_lab', 61, 18); put('term_c', 65, 17); put('generator', 67, 20); put('container_blue', 68, 20)
    put('ac_big', 59, 21); put('ac_dark', 60, 21); put('cam_pole', 61, 15)
    for x in range(63, 67):
        put('cable_h', x, 20)
    # banca dati (SQLi): sentinella e schermi davanti all'ingresso
    put('holo_scr_a', 60, 41); put('holo_scr_b', 67, 41); put('robot_h', 62, 41)
    # parcheggio: seconda fila di auto, colonnine, parchimetri
    for x in (3, 5, 7):
        put(rng.choice(['sport_silver', 'sport_blue', 'sport_pink', 'sport_violet', 'sport_azure']), x, 35)
    put('charger_post', 9, 35); put('charger_post', 10, 35); put('meter_blue', 12, 36); put('meter', 13, 36)
    # cortile sud-ovest: officina dei robot
    put('workbench', 10, 48); put('workbench2', 11, 48); put('robot_g', 12, 49);
    # New Club: buttafuori robot e luci basse sul piazzale
    put('robot_c', 35, 43); put('robot_a', 39, 43)
    for x in (31, 34, 38, 41):
        put('post_pink2' if x % 2 else 'post_violet', x, 49)
    put('kiosk_pink', 42, 47); put('arcade_a', 33, 47)
    # food court e piazza
    put('lamp_s_violet', 52, 44); put('kiosk_lean', 53, 47); put('gbb_teal', 47, 45)
    for x, y in ((29, 14), (43, 14), (29, 19), (43, 18)):
        put('planter_round', x, y)
    put('post_cyan', 33, 13); put('post_violet', 39, 13); put('post_cyan', 33, 20); put('post_violet', 39, 20)
    # parco: lampioncini
    put('lamp_s_green', 47, 15); put('lamp_s_green', 52, 20)
    # marciapiedi del viale: paletti luminosi tra un lampione e l'altro
    for x in range(6, 69, 10):
        for y in (26, 31):
            try_place(rng.choice(['post_cyan', 'post_pink', 'post_violet', 'post_teal', 'post_blue']), x, y)
    for x, y, n in ((22, 28, 'police_dark'), (42, 29, 'car_purple'),
                    (65, 29, 'pickup_gray')):
        place(n, x, y)

    # ingombri lungo i muri (sul marciapiede, ai piedi delle facciate e dei fianchi degli edifici)
    WALLBASE = [('bin_green', 3), ('bin_blue', 3), ('bin_brown', 2), ('bin_big', 3), ('bin_big2', 3),
                ('trash_metal', 3), ('trash_green2', 2), ('box_brown', 3), ('box_orange', 2), ('box_red', 2),
                ('box_white', 2), ('box_brown2', 2), ('box_low', 2), ('crate_or', 2), ('crate_hz', 2),
                ('crate_gray', 2), ('crate_gray2', 1), ('crates', 2), ('crates2', 2), ('ebox_a', 2), ('ebox_b', 2),
                ('ebox_c', 1), ('ebox_warn', 2), ('ebox_screen', 1), ('ebox_or', 1), ('cabinet', 1),
                ('generator', 1), ('ac_big', 1), ('container_blue', 1), ('vend_g2', 2), ('vend_r2', 2),
                ('vend_pink', 1), ('vend_dark', 1), ('vend_red', 1), ('vend_blue', 1), ('vend_yellow', 1),
                ('atm_b4', 1), ('bin_neon_g', 2), ('bin_neon_p', 2), ('planter', 1), ('planter2', 1),
                ('plant_b', 1), ('plant_d', 1), ('bike_a', 1), ('bike_b', 1), ('bike_c', 1), ('bike_d', 1),
                ('wifi_box', 1), ('tank_amber', 1), ('barrels_tech', 1), ('meter_blue', 1), ('atm_s', 1)]
    GROUND = ('walk', 'cobble', 'lot', 'grate', 'plaza', 'club')
    for y in range(H):
        for x in range(W):
            n_ = (x, y - 1) in bcells
            s_ = (x - 1, y) in bcells or (x + 1, y) in bcells
            if (n_ and rng.random() < .40) or (s_ and not n_ and rng.random() < .22):
                name = pick(WALLBASE)
                h = piece(name)[2]
                if h > 1 and not n_: continue                 # i pezzi alti solo contro una facciata
                try_place(name, x, y - h + 1, GROUND)

    # facciate: condizionatori, quadri, schermi e cavi che scendono lungo il muro
    WALLDECO = [('wall_ac', 2), ('wall_ac2', 4), ('wall_vent', 3), ('wall_box', 2), ('jbox_a', 2), ('jbox_b', 2),
                ('panel_a', 1), ('panel_b', 1), ('ebox_neon', 1), ('wall_cam', 1), ('adb_violet', 1),
                ('adb_screen', 1), ('adb_card', 1), ('adb_blue', 1), ('pipe_box', 1)]
    for b in blds:
        if not b['wall_h']: continue
        x0, y0 = b['x'], b['y'] + b['roof_h']
        if b['wall_h'] >= 4 and b['w'] >= 4:                 # un fascio di cavi o un tubo al neon dal tetto
            for _ in range(2):
                i = rng.randrange(b['w'])
                col = [(x0 + i, y0 + k) for k in range(b['wall_h'] - 2)]
                if any(c in odecor for c in col): continue
                cab = rng.choice(('cable_v2', 'cable_v3'))
                for c in col: overlay(cab, *c)
        for k in range(b['wall_h'] - 1):                     # non la riga dei negozi
            for i in range(b['w']):
                c = (x0 + i, y0 + k)
                if inside(*c) and c not in odecor and rng.random() < (.08 if b['neon'] else .15):
                    overlay(pick(WALLDECO), *c)

    # tetti: impianti, prese d'aria, antenne, tubi; sui tetti del bordo anche cartelloni rivolti verso la citta'
    ROOFDECO = [('roof_ac', 4), ('roof_ac2', 4), ('roof_fan', 4), ('roof_fan2', 3), ('roof_vent', 3), ('roof_unit', 2),
                ('roof_box', 1), ('roof_grill', 2), ('ac_big', 1), ('ac_dark', 2), ('louver', 2), ('vent_mesh', 2),
                ('vent_bars', 2), ('vent_dark', 1), ('vent_box', 2), ('vent_slots', 2), ('vent_mesh2', 1),
                ('vent_grille', 1), ('tank_cyan', 1), ('tank_teal', 1), ('crate_gray', 1), ('ebox_a', 1),
                ('ebox_b', 1), ('antenna_cross', 2), ('dish_small', 2), ('tower_s', 1), ('mast_box', 1),
                ('cable_box', 1), ('jbox_a', 1), ('generator', 1), ('container_blue', 1), ('battery', 1),
                ('radio', 1), ('cable_mess', 1)]
    BIG = ['dish_a', 'dish_b', 'dish_c', 'dish_d', 'dish_e', 'antenna', 'board_lr', 'board_car', 'board_exit',
           'holo_board', 'mast']
    BILL = ['gbb_violet', 'gbb_car', 'gbb_green', 'gbb_teal', 'gbb_cyan', 'gbb_board', 'adp_violet', 'adp_orange',
            'adp_green', 'adp_purple', 'adp_teal']
    def roof_free(cx, cy, w, h, b):
        return all(b['x'] <= cx + i < b['x'] + b['w'] and b['y'] <= cy + j < b['y'] + b['roof_h']
                   and (cx + i, cy + j) not in oabove for i in range(w) for j in range(h))
    for b in blds:
        x0, y0, w, rh = b['x'], b['y'], b['w'], b['roof_h']
        border = b['wall_h'] == 0
        if border or (w >= 6 and rh >= 3 and not b['neon']):
            for _ in range((w * rh) // (10 if border else 18)):
                name = rng.choice(BIG); _, pw, ph = piece(name)
                cx, cy = rng.randrange(x0, x0 + w - pw + 1), rng.randrange(y0, y0 + max(1, rh - ph + 1))
                if roof_free(cx, cy, pw, ph, b): overlay(name, cx, cy, 'above')
        if border:
            for _ in range(max(1, (w * rh) // 25)):          # tubi che corrono sul tetto
                L = rng.randrange(3, 7); cy = rng.randrange(y0, y0 + rh)
                if rh > L + 1 and w <= 3:                    # strisce del bordo ovest/est: tubo verticale
                    cx, cy = rng.randrange(x0, x0 + w), rng.randrange(y0, y0 + rh - L)
                    if roof_free(cx, cy, 1, L, b):
                        for j in range(L): overlay('cable_v2', cx, cy + j, 'above')
                elif w > L:
                    cx = rng.randrange(x0, x0 + w - L + 1); kind = rng.choice(('pipe_h', 'pipe_neon', 'pipe_cab'))
                    if roof_free(cx, cy, L, 1, b):
                        for i in range(L):
                            overlay(kind if i % 3 else rng.choice(('pipe_box', 'pipe_box2', kind)), cx + i, cy, 'above')
        for j in range(rh):
            for i in range(w):
                c = (x0 + i, y0 + j)
                edge = i in (0, w - 1) or j in (0, rh - 1)
                if c in oabove or (b['neon'] and edge): continue
                p = .1 if b['neon'] else .32 if border else .22
                if rng.random() < p:
                    overlay(pick(ROOFDECO) if not (border and j == 0 and rng.random() < .25) else rng.choice(BILL),
                            *c, 'above')

    # a terra: rottami elettronici, tombini e griglie (non bloccano)
    JUNK = ['junk_a', 'junk_b', 'junk_c', 'junk_d', 'junk_e', 'junk_f', 'junk_g', 'junk_h']
    FLATS = ['grate_star', 'grate_sq', 'mh_a', 'mh_b', 'mh_c', 'mh_d', 'drain', 'grate_tile']
    for y in range(H):
        for x in range(W):
            t = terrain[y][x]
            r = rng.random()
            if t in ('cobble', 'lot', 'grate') and r < .07 or t == 'walk' and r < .03:
                try_place(rng.choice(JUNK), x, y)
            elif t in ('walk', 'cobble', 'lot') and r < .085:
                try_place(rng.choice(FLATS), x, y)

    # ===================== SPAWN ======================================================
    for sid, x, y in spawns:
        if solid[y][x]:
            raise SystemExit(f'spawn {sid} in ({x},{y}) dentro una collisione')

    # ===================== LUCI A TERRA (aloni di lampioni, vetrine e porte delle attivita') =====
    for cx, cy, col, r, a in lights:
        R = r * T
        for y in range(int(cy - r), int(cy + r) + 1):
            for x in range(int(cx - r), int(cx + r) + 1):
                if inside(x, y) and (x, y) not in bcells:
                    layers['path'][y][x].append(('light', col, int(R), a, int((cx - x) * T), int((cy - y) * T)))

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
    # In alto la TAVOLOZZA: ogni pezzo del pack intero, con la sua forma, per disegnarlo in Tiled selezionandolo
    # col mouse (timbro). Sotto, le tile composte della mappa (terreni, strade, pareti, tetti, pezzi sovrapposti).
    cols = 64
    combos, shelf_x, shelf_y, shelf_h = {}, 0, 0, 0
    for name in sorted(PIECES, key=lambda n: (-piece(n)[2], n)):
        im, w, h = piece(name)
        if shelf_x + w > cols:
            shelf_x, shelf_y, shelf_h = 0, shelf_y + shelf_h, 0
        for dy in range(h):
            for dx in range(w):
                if im.crop((dx * T, dy * T, dx * T + T, dy * T + T)).getbbox():
                    combos[(('p', name, dx, dy),)] = (shelf_y + dy) * cols + shelf_x + dx
        shelf_x += w; shelf_h = max(shelf_h, h)
    nxt = (shelf_y + shelf_h) * cols
    for n in ('ground', 'path', 'decor', 'above'):
        for y in range(H):
            for x in range(W):
                st = tuple(layers[n][y][x])
                if st and st not in combos:
                    combos[st] = nxt; nxt += 1
    rows = -(-nxt // cols)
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
