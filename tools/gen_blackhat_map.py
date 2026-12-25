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
spiazzi davanti alle loro porte (pavimento a circuito del loro colore), velo di luce del giorno all'ingresso da
White Hat, tetti piu' scuri del terreno con un bordo sottile (neutro, o al neon per le attivita'), ombra sulla mezza
tile a est di ogni edificio; nel colore del tratteggio del pack: strisce pedonali, frecce a terra del percorso principale, stalli del
parcheggio. Nessun arredo casuale: ogni pezzo della mappa e' messo a mano qui sotto.

Oggetti scritti: collisioni, spawn dei giocatori, NPC fermi della coda al New Club (sprite provvisorio
`npc_segnaposto`), point `phishingNpc`, cartello del villaggio e cartelli di Port22 (server farm), Data Bar, Data (banca dati) e New Club, `door` degli edifici
delle attivita' e `portal` verso White Hat e Malware Groove.

Dopo la prima generazione la fonte e' il .tmx: lo script non lo sovrascrive senza --force
(e con --force ne salva prima una copia .bak). La mappa e il suo atlante vanno insieme (CLAUDE.md §8.1).

ATTENZIONE: dopo la generazione mappa e atlante sono stati modificati a parte (veicoli x2 in fondo all'atlante, stalli da 4 tile,
porte, ante, sedili, abitanti): con --force queste modifiche si perdono.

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
A2B = 'Tile_A2-2.png'                      # stesso formato: piastrelle chiare (pavimento della piazza)
A4 = 'Auto-tile-A4-walls-3.png'            # pareti (autotile A4: tetto 96x144 + parete 96x96 per blocco)
A4T = 'Auto-tile-A4-Walls-1.png'           # stesso formato, con texture di lamiera, cemento, legno
A4B = 'Auto-tile-A4-walls-2.png'           # stesso formato: finestre illuminate, mattoni, lamiera arrugginita, circuiti

# Ricolorazione notturna (CLAUDE.md §7.3 regola 4) di terreno, strade, pareti e tetti: (saturazione, luminosita',
# tinta moltiplicata). Neon, insegne e oggetti restano come nel pack e risaltano sul fondo scuro.
NIGHT = (0.80, 0.60, (196, 206, 255))
WALK_NIGHT = (0.75, 0.80, (200, 208, 255))     # marciapiedi: piu' chiari dell'asfalto (CLAUDE.md §7.3 punto 5)
WALK_MAIN = (0.70, 1.00, (214, 220, 255))      # marciapiedi del percorso principale: i piu' chiari
WALL_NIGHT = (0.85, 0.72, (205, 212, 255))
ROOF_NIGHT = (0.80, 0.44, (196, 206, 255))     # tetti: piu' scuri di marciapiedi e piazzali (luminosita' 32-60)
ROOF_EDGE = (190, 198, 215)                    # bordo sottile e neutro dei tetti che non sono di un'attivita'
SLAB = (0.50, 0.70, (200, 208, 255))           # vicoli, cortili, mercato, food court: lastre lisce, grigio freddo
STEELPLATE = (0.45, 0.78, (205, 212, 255))     # officina: lamiera mandorlata, grigio freddo
PLAZA = (0.55, 0.66, (196, 204, 255))          # piazza: lastre chiare, ricolorate per la notte ma ben distinte
LOT = (1.0, 0.78, (160, 182, 255))             # piazzali dei data center: cemento freddo, piu' scuro dei marciapiedi
PARK = (0.45, 0.64, (205, 212, 255))           # parcheggio: cemento grigio freddo, con gli stalli disegnati


def fore(col):
    """Ricolorazione del pavimento a circuito davanti alla porta di un edificio delle attivita' (suo colore)."""
    return (0.55, 0.85, tuple(int(c * .65 + 255 * .35) for c in col))


# Colore di ogni edificio delle attivita': bordo al neon del tetto (si riconosce anche nella minimappa),
# tinta del tetto, spiazzo e alone di luce davanti alla porta
ACT = {'mitm': (80, 220, 255), 'phishing': (110, 255, 120), 'dos': (255, 80, 210), 'ssh': (255, 180, 60),
       'sqli': (180, 120, 255)}

# Terreni: (sorgente, autotile con bordi, varianti (sorgente, peso), ricolorazione).
# 'a2' = blocco (col, riga) di Tile_A2-3; 'a2b' = blocco di Tile_A2-2; 'w4' = parete (col, riga) di Walls-1,
# usata come lastra di cemento.
TERRAINS = {
    'walk': (('w4', 4, 1), False, [(('w4', 5, 1), 1)], WALK_NIGHT),   # marciapiedi: cemento, qualche crepa
    'walkmain': (('w4', 4, 1), False, [(('w4', 5, 1), 1)], WALK_MAIN),  # marciapiedi del percorso principale
    'slab': (('a2', 3, 1), False, [], SLAB),                          # vicoli, cortili, mercato, food court
    'steelplate': (('a2b', 2, 1), False, [], STEELPLATE),             # officina
    'grass': (('a2', 0, 3), True, [], NIGHT),                         # parco
    'plaza': (('a2b', 5, 2), False, [], PLAZA),                       # piazza: lastre chiare con rombi
    'glow': (('a2', 3, 0), True, [], NIGHT),                          # anello luminoso al centro della piazza
    'grate': (('a2', 2, 0), False, [], NIGHT),                        # piazzali tecnici: grigliato
    'hazard': (('a2', 4, 3), False, [], NIGHT),                       # pista dei droni: strisce di pericolo
    'lot': (('w4', 6, 1), False, [], LOT),                            # piazzali dei data center: cemento scuro
    'park': (('w4', 6, 1), False, [], PARK),                          # parcheggio
    'ring': (('a2', 7, 0), False, [], NIGHT),                         # anello di pannelli con luci attorno alla statua
    'club': (('a2', 6, 0), False, [], (0.8, 0.5, (240, 140, 230))),  # piazzale del New Club: pannelli tinti di rosa
}
for _k, _c in ACT.items():                                            # spiazzi davanti alle porte delle attivita'
    TERRAINS['fore_' + _k] = (('a2', 3, 0), True, [], fore(_c))
VARIANT_P = 0.04                             # probabilita' di una variante (crepa) al posto della tile base
# Tetti: autotile con bordi. 'w1' = tetto (col, riga) di Walls-1; 'a4' = tetto nero di walls-3 riempito di lamiera
ROOFS = {'rivet': ('w1', 0, 1), 'rust': ('w1', 1, 1), 'rust2': ('w1', 2, 1), 'steel': ('w1', 3, 1),
         'corr': ('w1', 4, 1), 'corr2': ('w1', 5, 1), 'dark': ('a4', 1, 0), 'green': ('a4', 1, 1)}
# Pareti A4: (foglio, col, riga del blocco)
WALLS = {'concrete': (A4, 0, 0), 'rivet': (A4, 1, 0), 'steel': (A4, 7, 0), 'panel': (A4, 0, 1), 'hazard': (A4, 2, 1),
         'green': (A4, 1, 1), 'dark': (A4, 6, 0), 'plate': (A4, 4, 2), 'blue': (A4, 5, 2),
         'glasswin': (A4B, 2, 0), 'rustmetal': (A4B, 0, 1), 'redbrick': (A4B, 5, 1), 'corrrust': (A4B, 6, 1),
         'rustpanel': (A4B, 7, 1), 'greenconc': (A4B, 1, 2), 'circuit': (A4B, 2, 2)}
# Luce a terra di lampioni e neon (colore dell'alone)
GLOW = {'lamp_cyan': (90, 230, 255), 'lamp_pink2': (255, 100, 210), 'lamp_blue': (100, 150, 255),
        'lamp_violet': (190, 120, 255), 'lamp_teal': (70, 240, 210), 'lamp_y': (255, 215, 110),
        'lamp_plain': (225, 235, 255),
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
        'proj_cyan': (110, 220, 255), 'term_d': (180, 120, 255)}
MAIN_LAMP = 'lamp_plain'                     # lampione del percorso principale (luce bianco-azzurra, alone ampio)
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
    'shop_pink': (B(6), 4, 6, 2, 2), 'shop_vault': (B(6), 6, 6, 2, 2),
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
    'sign_turn': (B(10), 8, 12, 1, 2), 'sign_right': (B(10), 9, 12, 1, 2), 'sign_park': (B(10), 10, 12, 1, 2), 'sign_h': (B(10), 15, 10, 1, 2),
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


def a2_block(c, r, f=A2): return sheet(f).crop((c * 96, r * 144, c * 96 + 96, r * 144 + 144))
def a4_top(f, c, r): return sheet(f).crop((c * 96, r * 240, c * 96 + 96, r * 240 + 144))
def a4_wall(f, c, r): return sheet(f).crop((c * 96, r * 240 + 144, c * 96 + 96, r * 240 + 240))


def terrain_img(src, mask):
    kind, c, r = src
    if kind in ('a2', 'a2b'):
        return autotile_floor(a2_block(c, r, A2 if kind == 'a2' else A2B), mask)
    return autotile_wall(a4_wall(A4T, c, r), (1, 1, 1, 1))          # 'w4': interno della lastra, senza bordi


def neon_roof(im, mask, col, tint=0.35, k=1.0):
    """Bordo sui lati esterni di un tetto. Edifici delle attivita': leggera tinta del loro colore e bordo al neon
    (tint 0.35, k 1). Altri edifici: bordo neutro, chiaro e poco intenso (tint 0, k basso), senza tinta."""
    tinted = ImageChops.multiply(im.convert('RGB'), Image.new('RGB', im.size, col))
    out = Image.blend(im.convert('RGB'), tinted, tint); out.putalpha(im.getchannel('A'))
    n, e, s, w = mask[:4]; q = out.load()
    def px(x, y, a):
        r, g, b, al = q[x, y]
        q[x, y] = (int(r + (col[0] - r) * a), int(g + (col[1] - g) * a), int(b + (col[2] - b) * a), al)
    for i in range(T):
        for d, a in ((2, .45 * k), (3, k), (4, k), (5, .45 * k)):  # linea di 2 px con un alone di 1 px
            x0 = d if not w else 0; x1 = T - 1 - d if not e else T - 1
            y0 = d if not n else 0; y1 = T - 1 - d if not s else T - 1
            if not n and x0 <= i <= x1: px(i, d, a)
            if not s and x0 <= i <= x1: px(i, T - 1 - d, a)
            if not w and y0 <= i <= y1: px(d, i, a)
            if not e and y0 <= i <= y1: px(T - 1 - d, i, a)
    return out


_dash = []
def dash_color():
    """Colore medio del tratteggio dell'asfalto del pack: strisce pedonali, frecce e stalli sono di questo colore."""
    if not _dash:
        s = sheet(A2).crop((576, 192, 624, 240)).load()
        px = [s[x, y] for y in range(T) for x in range(T) if sum(s[x, y][:3]) > 450]
        _dash.append(tuple(sum(c[i] for c in px) // len(px) for i in range(3)))
    return _dash[0]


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
        im = graded(im, ROOF_NIGHT)
        im = neon_roof(im, key[2], key[3]) if key[3] else neon_roof(im, key[2], ROOF_EDGE, 0, .4)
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
    elif kind == 'mark':                              # ('mark', forma): segnaletica a terra, colore del tratteggio
        im = Image.new('RGBA', (T, T)); q = im.load(); col = dash_color() + (215,)
        def fill(x0, y0, x1, y1):
            for y in range(max(0, y0), min(T, y1 + 1)):
                for x in range(max(0, x0), min(T, x1 + 1)):
                    q[x, y] = col
        def head(ax, ay, dx, dy, ln=12, half=10):     # punta di freccia: vertice (ax, ay), direzione (dx, dy)
            for k in range(ln + 1):
                w = half * k // ln
                cx, cy = ax - dx * k, ay - dy * k
                if dx: fill(cx, cy - w, cx, cy + w)
                else: fill(cx - w, cy, cx + w, cy)
        f = key[1]
        if f in ('e', 'n', 'w', 's'):                 # freccia dritta verso est (poi ruotata)
            fill(5, 21, 30, 26); head(43, 23, 1, 0)
            im = im.rotate({'e': 0, 'n': 90, 'w': 180, 's': 270}[f])
        elif f == 'turn_l':                           # da ovest verso nord (svolta a sinistra)
            fill(4, 30, 26, 35); fill(21, 14, 26, 35); head(23, 2, 0, -1)
        elif f == 'turn_r':                           # da sud verso est (svolta a destra)
            fill(13, 18, 18, 46); fill(13, 18, 32, 23); head(45, 20, 1, 0)
        elif f == 'stall_c': fill(22, 0, 25, T - 1)   # stalli del parcheggio: separatore al centro della tile
        elif f == 'stall_t': fill(0, 0, T - 1, 3)     # linea di fondo degli stalli
        elif f == 'stall_b': fill(0, T - 4, T - 1, T - 1)
        im = graded(im, NIGHT)
    elif kind == 'wash':                              # ('wash', colore, alfa a sinistra, alfa a destra): velo di
        im = Image.new('RGBA', (T, T)); q = im.load()  # colore sfumato in orizzontale (luce del giorno)
        for x in range(T):
            a = int(key[2] + (key[3] - key[2]) * x / (T - 1))
            for y in range(T):
                q[x, y] = (*key[1], a)
    elif kind == 'shade':                             # ('shade', alfa): ombra a est di un edificio, sulla mezza tile
        im = Image.new('RGBA', (T, T)); q = im.load()  # vicina al muro, sfumata verso l'esterno
        for x in range(T // 2):
            a = int(key[1] * (1 - x / (T // 2)) ** 1.3)
            for y in range(T):
                q[x, y] = (4, 6, 18, a)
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
            r, a = (1.2, 70) if small else (2.1, 100) if name == MAIN_LAMP else (1.7, 80)
            lights.append((x + w / 2, y + h - .25, GLOW[name], r, a))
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
                 signs_=(), roof_props=(), door=None, solid_top=False, band=None):
        """Edificio visto da sud, con la base sulla riga `bottom`: tetto (roof_h righe) sopra la parete (wall_h).
        fronts: (pezzo, dx) vetrine 2x2 appoggiate in fondo alla parete; signs_: (pezzo, dx, dy) sulla parete,
        dy dalla prima riga della parete; roof_props: (pezzo, dx, dy) sul tetto. door: (id, dx) -> spawn davanti.
        La prima riga del tetto va in `above` e non blocca (ci si passa dietro), salvo solid_top.
        wall_top: texture dei piani alti (tutte le righe della parete tranne le ultime 2, quelle dei negozi).
        neon: colore di un edificio delle attivita' (bordo al neon del tetto e alone davanti alla porta).
        band: (texture, riga della parete) fascia di una sola riga con un'altra texture (es. 'circuit' luminoso)."""
        h = roof_h + wall_h; y = bottom - h + 1
        for b in blds:                               # un tetto non tocca la facciata di un altro edificio
            if max(x, b['x']) < min(x + w, b['x'] + b['w']) and (
                    (b['wall_h'] and b['bottom'] == y - 1) or (wall_h and bottom == b['y'] - 1)):
                raise SystemExit(f'edificio in ({x},{bottom}): il tetto tocca la facciata di quello in '
                                 f'({b["x"]},{b["bottom"]}); lascia almeno una riga di terreno o fondili')
        def region(k):
            if band and k == band[1]: return 'band'
            return 'top' if wall_top and k < wall_h - 2 else 'base'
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
                    tex = {'band': band[0] if band else None, 'top': wall_top, 'base': wall}[rg]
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

    # Disposizione asimmetrica, come un quartiere cresciuto nel tempo: il viale entra da ovest (White Hat), fa un gomito
    # verso nord ed esce a est (Malware Groove) piu' in alto. Tre strade secondarie di lunghezza diversa: una cieca
    # verso nord, due che a sud formano un anello attorno al club. Isolati di forme e misure diverse; ogni spazio
    # aperto ha una funzione (piazza, mercato, giardino, piazzale, food court, parcheggio, cortile, scalo dei droni).
    road_h(0, 38, 31, 4)                                   # viale, tratto ovest: y 31-34
    road_v(20, 34, 35, 4)                                  # gomito verso nord: x 35-38
    road_h(35, 71, 20, 4)                                  # viale, tratto est: y 20-23
    crossing(35, 31, 38, 34); crossing(35, 20, 38, 23)
    road_v(6, 30, 12, 3)                                   # strada nord, chiusa dal garage sotto i palazzi
    road_v(35, 45, 22, 3); road_h(22, 60, 46, 3)           # anello sud: giu' da ovest, poi verso est...
    road_v(24, 45, 58, 3)                                  # ...e su fino al viale
    crossing(22, 46, 24, 48); crossing(58, 46, 60, 48)
    for x in (16, 17):                                     # strisce pedonali dove si attraversa davvero
        for y in range(31, 35): set_path(x, y, ('asph', 'zebra', False))
    for x in (55, 56):
        for y in range(20, 24): set_path(x, y, ('asph', 'zebra', False))
    for x0, ys in ((12, (28, 29)), (22, (36, 37)), (58, (25, 26)), (35, (27, 28))):
        for y in ys:
            for x in range(x0, x0 + (4 if x0 == 35 else 3)): set_path(x, y, ('asph', 'zebra', True))

    # ===================== BORDO =========================================================
    # nord: palazzi di altezze, pareti, finestre e insegne diverse; in mezzo la torre del Data Bar (MITM)
    # (x, larghezza, riga di base, parete del piano terra, parete dei piani alti, tetto, righe di tetto,
    #  insegne (pezzo, dx, dy), dettagli sul tetto)
    north = [(0, 10, 5, 'concrete', 'glasswin', 'rust', 2, [('neon_kanji', 1, 0), ('neon_hten', 8, 0)],
              [('roof_ac', 2, 0), ('vent_mesh', 6, 0)]),
             (10, 9, 5, 'dark', 'corrrust', 'corr', 1, [('neon_tube_g', 4, 0), ('wall_ac', 1, 1), ('wall_vent', 7, 1),
                                                        ('cable_v', 2, 2)], []),
             (31, 9, 5, 'rustpanel', 'glasswin', 'dark', 2, [('neon_ohayo', 1, 0), ('neon_fish', 6, 0)],
              [('roof_hatch', 4, 0)]),
             (40, 12, 6, 'redbrick', 'redbrick', 'corr2', 3, [('neon_swirl', 2, 0), ('wall_ac2', 6, 1), ('wall_ac', 8, 1),
                                                             ('neon_venus', 10, 0), ('wall_box', 5, 2)],
              [('louver', 3, 1), ('louver', 4, 1), ('antenna_cross', 9, 0)]),
             (52, 8, 5, 'steel', 'plate', 'rust2', 2, [('wall_screen', 1, 0), ('neon_mise', 6, 0), ('wall_cam', 4, 1)],
              [('roof_unit', 5, 0)]),
             (60, 12, 5, 'corrrust', 'glasswin', 'corr', 2, [('neon_lines', 2, 0), ('neon_tate', 10, 0),
                                                             ('neon_cup', 7, 1)],
              [('roof_fan', 3, 0), ('tower_s', 9, 0)])]
    for x0, w, bot, wall, top, roof, rh, sg, rp in north:
        fr = [('shop_shutter', 12 - x0)] if x0 <= 12 < x0 + w else []   # garage in fondo alla strada nord
        building(x0, bot, w, rh, bot + 1 - rh, roof, wall, wall_top=top, solid_top=True, fronts=fr,
                 signs_=sg, roof_props=rp)
    building(19, 0, 12, 1, 0, 'steel', solid_top=True)     # dietro la torre del Data Bar: chiude il bordo nord
    # sud, ovest, est: solo tetti (la facciata guarda fuori); varchi per il viale a ovest (y 31-34) e a est (y 20-23).
    # Ogni tetto ha i suoi impianti: al massimo una parabola.
    south = [(0, 9, 'rust', [('ac_big', 1, 1), ('ac_big', 2, 1), ('vent_mesh2', 6, 2)]),
             (9, 15, 'corr', [('dish_c', 3, 0), ('roof_hatch', 10, 2)]),
             (24, 11, 'rivet', [('antenna_cross', 2, 1), ('tower_s', 4, 1), ('mast_box', 8, 2)]),
             (35, 16, 'dark', [('roof_ac2', 3, 1), ('roof_ac2', 4, 1), ('roof_ac2', 5, 1), ('louver', 11, 2)]),
             (51, 7, 'rust2', [('vent_box', 2, 1), ('vent_slots', 4, 2)]),
             (58, 14, 'corr2', [('dish_small', 9, 1), ('roof_fan2', 3, 2), ('radio', 5, 1)])]
    for x0, w, roof, rp in south:
        building(x0, 53, w, 4, 0, roof, solid_top=True, roof_props=rp)
    building(0, 30, 3, 24, 0, 'corr', solid_top=True, roof_props=[('roof_vent', 1, 10)])
    building(0, 49, 3, 15, 0, 'rust', solid_top=True, roof_props=[('roof_ac', 1, 6)])
    building(69, 19, 3, 13, 0, 'rust2', solid_top=True, roof_props=[('roof_ac', 1, 4)])
    # sotto la fila nord resta una riga di terreno fra le facciate e i tetti; ai bordi e' chiusa (§8.4)
    area('slab', 0, 6, 10, 6); block(0, 6, 3, 1); block(69, 6, 3, 1)
    building(69, 49, 3, 26, 0, 'dark', solid_top=True, roof_props=[('vent_dark', 1, 13)])

    # ===================== EDIFICI DELLE ATTIVITA': ingresso riconoscibile ==========================
    # insegna grande sul bordo del tetto, sopra la porta (gli stessi pixel dell'insegna della vetrina, tra due
    # neon), spiazzo a circuito del colore dell'attivita' e paletti luminosi. Porta = `door` verso l'interno.
    fores, doors = [], []
    def entrance(act, bottom, roof_y, sign, sx, tube, door_x, posts=(), court=True):
        for i, t in enumerate(sign):                       # insegna: tile (pezzo, dx, dy) da sx verso destra
            layers['decor'][roof_y][sx + i].append(('p',) + t)
        overlay(tube, sx - 2, roof_y); overlay(tube, sx + len(sign), roof_y)
        if court:
            fores.append(('fore_' + act, door_x - 1, bottom + 1, door_x + 1, bottom + 2))
        for name, px in posts:
            place(name, px, bottom + 1)
        doors.append((f'door_bh_{act}', door_x, bottom, f'house_bh_{act}'))

    # ===================== OVEST (A): ingresso, vicolo dei ramen, CLINIC =====================
    building(3, 12, 8, 2, 4, 'rust', 'concrete', wall_top='glasswin',
             fronts=[('shop_ramen', 1), ('shop_ramen2', 5)],
             signs_=[('neon_kanji', 1, 0), ('neon_sake', 7, 0), ('wall_ac', 4, 1)], roof_props=[('roof_ac', 2, 0)])
    area('slab', 3, 13, 10, 15)                          # vicolo dei ramen
    place('lamp_lantern', 3, 13); place('cart_pink', 6, 14); place('stool_p', 9, 15); place('bin_green', 10, 13)
    building(6, 19, 5, 2, 2, 'rivet', 'hazard', fronts=[('shop_tags', 1)], signs_=[('neon_mask', 0, 0)])
    area('slab', 3, 16, 5, 20); area('slab', 6, 20, 10, 20)  # passaggio tra il vicolo e il cortile della CLINIC
    place('vend_dark', 3, 18); place('crates', 3, 20)
    # BH_PHISHING: la CLINIC (verde), il primo edificio che si incontra entrando
    building(3, 28, 8, 3, 5, 'steel', 'green', wall_top='greenconc', neon=ACT['phishing'],
             fronts=[('shop_clinic', 3)],
             signs_=[('neon_glyph', 0, 0), ('neon_glyph', 6, 0), ('wall_screen', 0, 2), ('wall_screen', 6, 2),
                     ('wall_cam', 5, 1)],
             roof_props=[('antenna', 1, 0), ('roof_unit', 6, 0)],
             door=('from_house_bh_phishing', 4))
    entrance('phishing', 28, 23, [('shop_clinic', 0, 0), ('shop_clinic', 1, 0)], 6, 'neon_tube_g', 7,
             posts=[('beacon_g', 9)])
    place('vend_pink', 3, 28); place('vend_cyan', 4, 28)
    points = [('phishingNpc', 8, 30)]                      # Mirtilla, nello spiazzo della CLINIC

    # ===================== INGRESSO DA WHITE HAT: sottopassaggio e luce del giorno ==================
    # il viale entra sotto il palazzo del bordo ovest: il tetto continua sopra la strada (livello above, ci si
    # passa sotto) con il bordo al neon caldo e la scritta WELCOME. All'uscita del sottopassaggio l'asfalto ha
    # ancora un velo della luce del giorno di White Hat, che si spegne in pochi passi nella notte di Black Hat.
    for j in range(4):
        for i in range(3):
            m = tuple(int(0 <= a < 3 and 0 <= b < 4) for a, b in
                      ((i, j - 1), (i + 1, j), (i, j + 1), (i - 1, j), (i + 1, j - 1), (i + 1, j + 1),
                       (i - 1, j + 1), (i - 1, j - 1)))
            layers['above'][31 + j][i].append(('roof', 'steel', m, (255, 205, 110)))
            uabove.add((i, 31 + j))
    overlay('neon_welcome', 0, 32, 'above')
    for x, a0, a1 in ((3, 95, 68), (4, 68, 42), (5, 42, 20), (6, 20, 0)):   # luce del giorno da White Hat
        for y in range(31, 35):
            layers['path'][y][x].append(('wash', (255, 244, 224), a0, a1))
    place('info_tall', 5, 29)                              # cartello del villaggio, subito dopo il sottopassaggio
    signs.append(('blackhat_village_sign', 5, 31,
                  'Black Hat, il quartiere notturno degli attacchi simulati. Per completarlo supera le cinque '
                  'sfide: Man in the Middle al Data Bar, phishing alla Clinic, SSH alla server farm Port22, DoS al '
                  'New Club e SQL injection al terminale di Data. Poi si apre il passaggio verso Malware Groove.'))
    portals = [('portal_whitehat', 0, 31, 1, 4, 'whitehat', 'from_blackhat')]

    # ===================== PIAZZA (B): a nord del viale, a forma di L, aperta sull'angolo del gomito ===========
    area('plaza', 18, 12, 33, 23); area('plaza', 23, 24, 33, 30)
    for x, y in ((18, 12), (19, 12), (18, 13), (33, 12), (33, 13), (23, 30)):
        terrain[y][x] = 'walk'                             # angoli smussati
    for y in range(12, 24):
        for x in range(18, 34):
            e = (x - 25.5) ** 2 / 5 ** 2 + (y - 17.5) ** 2 / 3.6 ** 2
            if e <= 1:
                terrain[y][x] = 'glow'
            elif e <= 1.7 and terrain[y][x] == 'plaza':
                terrain[y][x] = 'ring'
    # BH_MITM: il Data Bar col Wi-Fi gratis (azzurro): torre sul bordo nord, la facciata guarda la piazza
    # facciata di 4 righe (vetri, fascia luminosa a circuito, vetrine) sotto un tetto alto: si legge come un
    # palazzo visto dall'alto e non come un pavimento
    building(19, 11, 12, 7, 4, 'steel', 'panel', wall_top='glasswin', band=('circuit', 1), neon=ACT['mitm'],
             solid_top=True, fronts=[('shop_databar', 3), ('shop_glass', 8)],
             signs_=[('neon_tate', 1, 0), ('neon_wave', 5, 0), ('neon_tate', 10, 0), ('wall_cam', 7, 1)],
             roof_props=[('antenna', 2, 2), ('dish_e', 8, 2), ('roof_unit', 5, 4), ('louver', 6, 4)],
             door=('from_house_bh_mitm', 4))
    entrance('mitm', 11, 7, [('shop_databar', 0, 0), ('shop_databar', 1, 0)], 22, 'neon_tube_b', 23,
             posts=[('post_cyan', 21), ('post_cyan', 25)])
    for x in (27, 28, 30):                                 # dehors davanti al bar
        place('stool_c' if x % 2 else 'stool_p', x, 12)
    place('board_scan', 20, 13)                            # "Wi-Fi gratis": l'hotspot sospetto
    place('info_tall2', 26, 13)                            # cartello col nome dell'edificio, a destra della porta
    signs.append(('sign_databar', 26, 15, 'Data Bar - Wi-Fi gratis'))
    place('statue', 24, 16)
    place('pillar_blue', 20, 16); place('pillar_violet', 31, 15); place('pillar_pink', 30, 21)
    place('bench_glass', 21, 22); place('info_holo', 32, 18)
    # sotto la piazza: la sala giochi all'aperto, accanto all'ARCADE
    place('arcade_cab', 24, 25); place('arcade_a', 25, 25); place('arcade_cab', 26, 25)
    place('stool_p', 24, 27); place('stool_c', 26, 27); place('bin_neon_p', 28, 25)
    place('holo_statue_pink', 29, 26); place('kiosk_ad', 33, 24)
    # i due edifici ai lati della torre lasciano una riga di vicolo sotto la fila di palazzi del bordo nord
    building(15, 11, 4, 2, 3, 'rust2', 'dark', wall_top='glasswin', fronts=[('shop_tags', 1)],
             signs_=[('neon_cup', 0, 0)])
    building(31, 11, 3, 2, 3, 'dark', 'rivet', signs_=[('neon_ohayo', 1, 0)])
    area('slab', 15, 6, 18, 6); area('slab', 31, 6, 39, 6)
    # mercato notturno: una striscia di bancarelle tra la strada nord e la piazza
    area('slab', 15, 12, 17, 23)
    place('cart_burger', 15, 13); place('cart_tech', 15, 18); place('lamp_lantern', 17, 16)
    place('stool_c', 17, 14); place('stool_p', 17, 20)
    # una colonna di marciapiede tra l'ARCADE e le strisce pedonali della strada nord (x 12-14)
    building(16, 29, 8, 2, 4, 'dark', 'concrete', wall_top='glasswin', fronts=[('shop_arcade', 1), ('shop_neon', 5)],
             signs_=[('neon_rocket', 0, 0), ('neon_your', 7, 0), ('wall_vent', 4, 1)])

    # ===================== NORD-EST (C): negozi, giardino, server farm ===========================
    building(35, 11, 5, 2, 3, 'corr', 'concrete', wall_top='glasswin', fronts=[('shop_cybernetics', 1)],
             signs_=[('neon_gnosu', 4, 0)], roof_props=[('roof_ac2', 2, 0)])
    area('slab', 40, 7, 42, 12)                          # vicolo fino al bordo nord
    place('bin_big', 41, 8); place('box_brown', 42, 10)
    building(43, 15, 7, 3, 5, 'rust2', 'redbrick', wall_top='glasswin', fronts=[('shop_culaas', 0), ('shop_bio', 4)],
             signs_=[('neon_banner', 1, 0), ('neon_venus', 6, 0)], roof_props=[('dish_a', 3, 0)])
    area('grass', 35, 13, 41, 18)                          # giardino tascabile, con l'albero olografico
    place('palm', 35, 13); place('plant_c', 40, 13); place('holo_obelisk', 37, 14)
    place('holo_gem_green', 38, 15); place('flower_violet', 35, 17)
    # BH_SSH: la server farm recintata (ambra); il cancello e' allineato con la strada che scende a sud
    area('lot', 51, 6, 68, 18)
    building(56, 13, 9, 2, 5, 'steel', 'steel', wall_top='panel', neon=ACT['ssh'], fronts=[('shop_vault', 3)],
             signs_=[('neon_lines', 0, 0), ('neon_lines', 7, 0), ('wall_cam', 3, 0), ('wall_pipes', 2, 2)],
             roof_props=[('dish_a', 1, 0), ('dish_b', 6, 0)],
             door=('from_house_bh_ssh', 4))
    entrance('ssh', 13, 8, [('lock_pole', 0, 2)], 60, 'neon_lines', 60,
             posts=[('post_or', 58), ('post_or', 62)])
    place('info_tall2', 63, 13)                            # cartello col nome dell'edificio, a destra della porta
    signs.append(('sign_port22', 63, 15, 'Port22 - Server farm'))
    for x, n in ((52, 'rack_d'), (53, 'rack_e'), (66, 'rack_b'), (67, 'rack_c')):
        place(n, x, 9)
    # impianto della server farm, nella fascia verso il giardino: condizionatori, serbatoi del raffreddamento,
    # generatori e quadri elettrici
    for x, n in ((51, 'ac_big'), (52, 'ac_dark'), (53, 'ac_big'), (54, 'ac_dark')):
        place(n, x, 7)
    for x, n in ((51, 'tank_cyan'), (52, 'tank_teal'), (53, 'tank_cyan')):
        place(n, x, 12)
    place('generator', 51, 14); place('gen_box', 52, 14); place('ebox_warn', 53, 14); place('ebox_a', 51, 15)
    place('cam_pole', 55, 13); place('bot_guard', 66, 14); place('tank_lab', 66, 11)
    for x in (51, 53, 55, 61, 63, 65):
        place('fence_wire2', x, 17)
    place('gate_arm', 58, 18, base=False)

    # ===================== SUD (D): il New Club e il suo anello di strade ============================
    # BH_DOS: il New Club, con la coda alla porta (magenta)
    building(41, 32, 14, 3, 5, 'steel', 'blue', wall_top='dark', neon=ACT['dos'], fronts=[('shop_newclub', 6)],
             signs_=[('neon_rainbow', 1, 0), ('neon_rainbow', 11, 0), ('neon_swirl', 4, 0), ('neon_zig', 8, 0),
                     ('neon_tube_b', 1, 1), ('neon_tube_g', 11, 1)],
             roof_props=[('antenna', 1, 0), ('roof_fan', 9, 1), ('dish_d', 11, 0)],
             door=('from_house_bh_dos', 7))
    entrance('dos', 32, 27, [('shop_newclub', 0, 0), ('shop_newclub', 1, 0)], 47, 'neon_wave', 48,
             court=False)                                  # lo spiazzo e' il piazzale rosa del club
    area('club', 41, 33, 54, 37)
    for x in (43, 45, 50, 52):                             # transenne della coda
        place('rope_red', x, 35)
    place('pillar_rainbow', 41, 33); place('pillar_rainbow', 54, 33); place('holo_ghost', 41, 36)
    place('info_tall2', 46, 33)                            # cartello col nome dell'edificio, a sinistra della porta
    signs.append(('sign_newclub', 46, 35, 'New Club - Discoteca'))    # (a destra c'e' la coda)
    # la coda all'ingresso: NPC fermi (sprite provvisorio, da scegliere quando si integrano i personaggi)
    queue = [('coda_club_1', 49, 34, 'f', "Sono qui da un'ora e la fila non si muove.|Dicono che dentro il server "
              "non regge piu' le richieste."),
             ('coda_club_2', 50, 34, 'm', "Stasera entrano tutti insieme: migliaia di richieste al secondo.|"
              "Il buttafuori non riesce a smaltire la coda."),
             ('coda_club_3', 51, 34, 'f', "Hai visto quanti ne arrivano? Sembrano tutti uguali.|Secondo me "
              "qualcuno li manda apposta."),
             ('coda_club_4', 52, 34, 'm', "Se tutti chiedono di entrare nello stesso momento, chi e' in regola "
              "resta fuori."),
             ('coda_club_5', 53, 34, 'f', "Ultima della fila, come sempre.|Spero che aprano un'altra porta.")]
    area('slab', 55, 25, 56, 38)                         # vicolo di servizio del club
    place('bin_big2', 55, 27); place('crates2', 56, 28); place('trash_metal', 55, 31)
    # food court: una fila di locali che guarda il viale e i carretti nel cortile dietro
    building(26, 40, 9, 2, 3, 'corr2', 'concrete', fronts=[('shop_pink', 1), ('shop_teal', 5)],
             signs_=[('neon_welcome', 3, 0)], roof_props=[('roof_fan2', 6, 0)])
    area('slab', 25, 41, 39, 45); area('slab', 35, 35, 39, 40)
    place('cart_burger', 27, 42); place('cart_stripes', 31, 42); place('cart_tech', 36, 41)
    for x, y in ((26, 44), (29, 44), (33, 44), (35, 44)):
        place('stool_c' if x % 2 else 'stool_p', x, y)
    place('neon_pole_pink', 39, 41)
    # parcheggio dietro il club, con l'ingresso dall'anello sud: stalli disegnati, auto parcheggiate negli stalli
    area('park', 41, 39, 56, 45)
    stalls = []                                            # (x, y, forma) segni degli stalli sul livello path
    for y0, front in ((39, 'stall_b'), (44, 'stall_t')):
        fy = y0 + 1 if front == 'stall_b' else y0
        for x in range(41, 54):
            stalls.append((x, fy, front))
        for x in (41, 44, 47, 50, 53):
            stalls += [(x, y0, 'stall_c'), (x, y0 + 1, 'stall_c')]
    for x, n in ((42, 'sport_silver'), (45, 'sport_blue'), (51, 'sport_azure')):
        place(n, x, 39)
    for x, n in ((42, 'sport_violet'), (48, 'sport_green')):
        place(n, x, 44)
    place('ev_charger', 54, 39); place('ticket', 55, 42); place('sign_park', 56, 43)

    # ===================== SUD-OVEST (E): case, officina e giardinetto ================================
    building(3, 41, 7, 2, 4, 'corr', 'rustmetal', wall_top='glasswin', fronts=[('shop_shutter', 2)],
             signs_=[('neon_hten', 0, 0), ('wall_ac2', 5, 1)])
    building(11, 40, 6, 2, 3, 'rivet', 'redbrick', fronts=[('shop_blue', 2)], signs_=[('neon_effigy', 0, 0)])
    building(18, 44, 3, 2, 4, 'rust', 'rustpanel', signs_=[('neon_patio', 1, 0)])
    area('steelplate', 3, 42, 17, 49); area('steelplate', 18, 45, 21, 49)
    # officina di riparazione di droni e moto, davanti alla saracinesca
    place('workbench', 3, 42); place('workbench2', 4, 42); place('desk_term', 8, 42)
    place('box_brown', 9, 42); place('crate_or', 10, 42); place('crates2', 10, 43)
    place('robot_g', 6, 45); place('holo_scr_b', 7, 45); place('battery', 5, 45)
    place('bike_c', 4, 47); place('bike_d', 6, 47); place('bin_brown', 3, 45)
    area('grass', 11, 43, 17, 48)                          # giardinetto del quartiere, con la fontana olografica
    place('palm', 11, 43); place('plant_e', 16, 43); place('holo_crystal', 14, 45); place('lamp_lantern', 17, 45)
    place('flower_violet', 11, 47)

    # ===================== SUD-EST (F): BH_SQLI, la banca dati "DATA" (viola) =========================
    building(61, 32, 8, 3, 5, 'steel', 'panel', wall_top='glasswin', neon=ACT['sqli'], fronts=[('shop_data', 3)],
             signs_=[('neon_lines', 0, 0), ('neon_lines', 6, 0), ('wall_cam', 2, 0), ('wall_cam', 5, 0)],
             roof_props=[('dish_c', 1, 0), ('dish_a', 5, 0)],
             door=('from_house_bh_sqli', 4))
    entrance('sqli', 32, 27, [('shop_data', 0, 0), ('shop_data', 1, 0)], 64, 'neon_lines', 65,
             posts=[('post_violet', 63)])
    area('lot', 61, 33, 68, 38)
    place('info_tall2', 67, 33)                            # cartello col nome dell'edificio, a destra della porta
    signs.append(('sign_data', 67, 35, 'Data - Banca dati'))
    terminals = []                                         # il terminale della SQL injection e' nell'interno house_bh_sqli
    place('bollard', 62, 37); place('bollard', 67, 37)
    area('grate', 61, 39, 68, 48); area('hazard', 62, 40, 67, 47)      # scalo dei droni
    place('pad_plain', 62, 40); place('drone_pad', 66, 41); place('drone_big', 66, 45); place('charger', 63, 45)

    # ===================== USCITA VERSO MALWARE GROOVE: passaggio chiuso ===============================
    # paletti rossi con luce rossa attraverso il viale, divieto e cartello EXIT. Non bloccano il passaggio: il portal
    # lo chiude il codice finche' il villaggio non e' completato (RF-2.3), e da default deve restare raggiungibile.
    for y in range(20, 24):
        place('bollard', 68, y, base=False)
        lights.append((68.5, y + .6, (255, 60, 60), 1.3, 110))
    place('board_exit', 67, 17); place('adp_no', 68, 24)
    portals.append(('portal_malwaregroove', 71, 20, 1, 4, 'malwaregroove', 'entrance'))

    # ===================== PERCORSO PRINCIPALE: da White Hat a Malware Groove ===========================
    # stesso tracciato del viale; si riconosce da marciapiedi piu' chiari, lampioni gialli fitti, frecce a terra
    # e cartelli di direzione. Le strade secondarie restano piu' scure.
    main = {(x, y) for x in range(0, 39) for y in range(31, 35)} | \
           {(x, y) for x in range(35, 39) for y in range(20, 35)} | \
           {(x, y) for x in range(35, 72) for y in range(20, 24)}
    for y in range(H):
        for x in range(W):
            if terrain[y][x] == 'walk' and any((x + a, y + b) in main for a in (-1, 0, 1) for b in (-1, 0, 1)):
                terrain[y][x] = 'walkmain'
    for name, x0, y0, x1, y1 in fores:                     # gli spiazzi delle attivita' vincono sui marciapiedi
        area(name, x0, y0, x1, y1)
    for x, y, f in ((9, 33, 'e'), (21, 33, 'e'), (31, 33, 'turn_l'), (37, 30, 'n'), (37, 24, 'turn_r'),
                    (42, 22, 'e'), (52, 22, 'e'), (60, 22, 'e')):
        layers['path'][y][x].append(('mark', f))
    for x, y, f in stalls:
        layers['path'][y][x].append(('mark', f))
    place('adb_arrow', 8, 35)                              # direzione all'ingresso
    place('sign_turn', 33, 29)                             # prima del gomito: a sinistra
    place('sign_right', 39, 25)                            # in fondo al gomito: a destra verso Malware Groove

    # ===================== ARREDO URBANO: lampioni ===================================================
    court = {(x, y) for _, x0, y0, x1, y1 in fores for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)}
    def free(x, y, w=1, h=2, over=False):
        """Cella libera per un lampione; over: la parte alta (above) puo' sporgere sulla strada."""
        b = y + h - 1
        if not over and any((x + i, y + j) in road or (x + i, y + j) in used or solid[y + j][x + i]
                            for i in range(w) for j in range(h - 1) if inside(x + i, y + j)):
            return False
        return all(inside(x + i, y + j) and (x + i, y + j) not in uabove for i in range(w) for j in range(h - 1)) and \
            all((x + i, b) not in used and (x + i, b) not in road and (x + i, b) not in court and not solid[b][x + i]
                and (x + i, b) not in reserve for i in range(w))
    # percorso principale: lampioni stradali a luce bianco-azzurra ogni 4 tile per lato, sfalsati tra i due lati
    for d, c, rg in (('h', 30, range(6, 34, 4)), ('h', 35, range(8, 34, 4)), ('v', 34, range(21, 31, 4)),
                     ('v', 39, range(23, 31, 4)), ('h', 19, range(40, 68, 4)), ('h', 24, range(42, 68, 4))):
        for v in rg:
            x, y = (v, c) if d == 'h' else (c, v)
            if free(x, y - 1, over=True): place(MAIN_LAMP, x, y - 1)
    # strade secondarie: lampioni radi, di colori diversi
    lamps = ['lamp_cyan', 'lamp_pink2', 'lamp_blue', 'lamp_violet', 'lamp_teal']
    k = 0
    for d, c, rg in (('v', 11, range(9, 29, 6)), ('v', 15, range(7, 11, 6)), ('v', 21, range(37, 46, 5)),
                     ('v', 25, range(36, 40, 5)), ('h', 49, range(27, 60, 7)), ('v', 57, range(27, 45, 6)),
                     ('v', 61, range(28, 31, 6))):
        for v in rg:
            x, y = (v, c) if d == 'h' else (c, v)
            if free(x, y - 1): place(lamps[k % len(lamps)], x, y - 1); k += 1
    for x, y in ((11, 30), (25, 35), (39, 24), (57, 24)):
        if free(x, y - 1): place('traffic' if (x + y) % 2 else 'traffic2', x, y - 1)
    for x, y in ((7, 32), (29, 33), (47, 21), (64, 22), (13, 18), (23, 40), (40, 47), (59, 35)):
        place('manhole' if (x + y) % 2 else 'manhole2', x, y)
    for x, y, n in ((19, 31, 'car_purple'), (27, 33, 'police_teal'), (45, 20, 'car_cyan'), (62, 22, 'van_teal'),
                    (36, 26, 'bike_big'), (30, 47, 'car_pink'), (12, 22, 'bike_big2')):
        place(n, x, y)
    for x, y, n in ((9, 20, 'drone_a'), (26, 29, 'drone_b'), (44, 12, 'drone_c'), (63, 9, 'drone_box'),
                    (49, 42, 'drone_d'), (14, 44, 'drone_a'), (64, 44, 'drone_b')):
        overlay(n, x, y, 'above')                           # droni in volo sopra strade e tetti

    spawns += [('default', 6, 32), ('entrance', 6, 32), ('from_malwaregroove', 66, 21)]

    # ===================== SPAWN ======================================================
    for sid, x, y in spawns:
        if solid[y][x]:
            raise SystemExit(f'spawn {sid} in ({x},{y}) dentro una collisione')

    # ===================== OMBRE A TERRA: mezza tile a est di ogni edificio, solo sul terreno =====
    for b in blds:
        cx = b['x'] + b['w']
        for cy in range(b['y'], b['bottom'] + 1):
            if inside(cx, cy) and (cx, cy) not in bcells and (cx, cy) not in used:
                layers['path'][cy][cx].append(('shade', 110))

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
    def sprops(**kw):
        return [{'name': k, 'type': {bool: 'bool', int: 'int'}.get(type(v), 'string'), 'value': v}
                for k, v in kw.items()]
    for name, x, y, g, lines in queue:                # NPC fermi (wander assente): punto ai piedi
        obj('spawn', name=name, type='npc', x=x * T + T // 2, y=y * T + T // 2, point=True,
            properties=sprops(sprite='npc_segnaposto', lines=lines, gender=g, hp=2))
    for name, x, y in points:
        obj('spawn', name=name, type='point', x=x * T + T // 2, y=y * T + T // 2, point=True)
    for tid, px, py in terminals:
        obj('interactive', name=tid, type='terminal', x=px, y=py, point=True, properties=sprops(id=tid))
    for did, x, y, target in doors:                   # porta sul muro, sopra lo spawn di ritorno
        obj('interactive', name=did, type='door', x=x * T, y=y * T, width=T, height=T,
            properties=sprops(id=did, targetMap=target, targetSpawn='default'))
    for pid, x, y, w, h, target, spawn in portals:    # passaggi sul bordo della mappa
        obj('interactive', name=pid, type='portal', x=x * T, y=y * T, width=w * T, height=h * T,
            properties=sprops(id=pid, targetMap=target, targetSpawn=spawn))
    groups.setdefault('objects', [])

    # ===================== SCRITTURA ==================================================
    order = ['ground', 'path', 'decor', 'above']
    ogroups = ['collisions', 'spawn', 'interactive', 'objects']
    props = [{'name': 'title', 'type': 'string', 'value': 'Black Hat'},
             {'name': 'village', 'type': 'string', 'value': 'blackhat'},
             {'name': 'charScale', 'type': 'int', 'value': 32},   # pack RPG Maker: personaggio 32x64 (CLAUDE.md §7.2)
             {'name': 'viewHeight', 'type': 'int', 'value': 540}]  # visuale 960x540 (CLAUDE.md §7.1)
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
