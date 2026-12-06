#!/usr/bin/env python3
"""Genera la mappa base del villaggio Red Hat (solo terreno, edifici, decorazioni).

Scrive:
  assets/tilesets/me_terrains.png, me_city_terrains.png   (copie dei fogli del pack)
  assets/tilesets/redhat_props.png                         (atlante dei soli pezzi usati)
  maps/tilesets/*.tsx                                      (tileset esterni per Tiled)
  maps/redhat.tmx                                          (sorgente da modificare in Tiled)
  maps/redhat.tmj                                          (JSON con tileset incorporati, per Phaser)

Dopo la prima generazione la fonte e' il .tmx: lo script non lo sovrascrive senza --force
(e con --force ne salva prima una copia .bak).

Uso: python3 tools/gen_redhat_map.py [--force]      Richiede Pillow.
     python3 tools/gen_redhat_map.py --ground NOME  variante col terreno NOME in maps/varianti/ (la mappa principale
                                                    non viene toccata); nomi in GROUNDS
"""
import json, random, shutil, sys
from pathlib import Path
from PIL import Image, ImageChops, ImageEnhance

ROOT = Path(__file__).resolve().parent.parent
PACK = ROOT / 'modernexteriors-win/Modern_Exteriors_48x48/ME_Theme_Sorter_48x48'
PACK32 = ROOT / 'modernexteriors-win/Modern_Exteriors_32x32/ME_Theme_Sorter_32x32'   # versioni ridotte (2/3)
SINGLES32 = {'post': '22_Post_Office_Singles_32x32/22_Post_Office_32x32_{}.png'}
GREEN = ROOT / 'Green Apocalypse'   # pack RPG Maker a 48 nativo: usato con parsimonia (stile piu' dettagliato)
CYBER = ROOT / 'Cyberpunk City-5'   # idem, solo pochi pezzi high-tech
A2 = 'Tile_A2-1 (2).png'           # autotile A2 di Green Apocalypse da cui si prendono le texture di terreno
TILESETS_IMG = ROOT / 'assets/tilesets'
MAPS = ROOT / 'maps'
T, IW, IH = 48, 80, 60      # nucleo storico del campo (QG + 6 attivita')
PAD = 30                     # espansione attorno al nucleo, per lato
W, H = IW + 2 * PAD, IH + 2 * PAD

# Fogli interi (alti meno di 8192 px, sicuri anche su GPU mobili).
FULL_SHEETS = {
    'me_terrains': '1_Terrains_and_Fences_48x48.png',
    'me_city_terrains': '2_City_Terrains_48x48.png',
}
# Gli altri fogli superano 8192 px di altezza (limite texture di molti smartphone):
# i pezzi usati, presi dai PNG "Singles" del pack, finiscono in un atlante compatto.
SINGLES = {
    'mil': '23_MIlitary_Base_Singles_48x48/23_MIlitary_Base_48x48_{}.png',
    'camp': '11_Camping_Singles_48x48/ME_Singles_Camping_48x48_{}.png',
    'props': '3_City_Props_Singles_48x48/ME_Singles_City_Props_48x48_{}.png',
    'office': '16_Office_Singles_48x48/ME_Singles_Office_48x48_{}.png',
    'police': '15_Police_Station_Singles_48x48/ME_Singles_Police_Station_48x48_{}.png',
    'work': '8_Worksite_Singles_48x48/ME_Singles_Worksite_48x48_{}.png',
    'hosp': '12_Hotel_and_Hospital_Singles_48x48/ME_Singles_Hotel_and_Hospital_48x48_{}.png',
    'fire': '18_Fire_Station_Singles_48x48/ME_Singles_Fire_Station_48x48_{}.png',
    'veh': '10_Vehicles_Singles_48x48/ME_Singles_Vehicles_48x48_{}.png',
    'garage': '6_Garage_Sales_Singles_48x48/ME_Singles_Garage_Sales_48x48_{}.png',
    'houses': '24_Additional_Houses_Singles_48x48/24_Additional_Houses_{}_48x48.png',
    'post': '22_Post_Office_Singles_48x48/22_Post_Office_48x48_{}.png',
    'beach': '21_Beach_Singles_48x48/21_Beach_48x48_{}.png',
    'subway': '20_Subway_and_Train_Station_Singles_48x48/{}.png',
}
# nome logico: (gruppo, nome del single)
PIECES = {
    # edifici
    'hq': ('office', 'Example_2'),
    'hangar': ('mil', 'Hangar'), 'bunker': ('mil', 'Bunker'), 'bunker_base': ('mil', 'Bunker_Base'),
    'tent_black': ('mil', 'Military_Tent_Black'), 'tent_brown': ('mil', 'Military_Tent_Brown'),
    'dorm_1': ('mil', 'Dormitory_1'), 'dorm_2': ('mil', 'Dormitory_2'), 'dorm_3': ('mil', 'Dormitory_3'),
    'dorm_4': ('mil', 'Dormitory_4'),
    'radio_tower': ('mil', 'Radio_Tower'), 'power_house': ('props', 'Power_House_1'),
    'trailer_big': ('camp', 'Mobile_House_Big_1'), 'trailer_med': ('camp', 'Mobile_House_Medium_2'),
    'trailer_small': ('camp', 'Mobile_House_Small_1'),
    'cyber_lab': ('office', 'Example_1'), 'infirmary': ('hosp', 'Hospital_1'),
    'fire_station': ('fire', 'Building'), 'fuel_depot': ('veh', 'Gas_Station_1'),
    'safehouse': ('houses', 'Post_Apocalyptic_House_2'), 'junk_shack': ('props', 'Junk_Shack_1'),
    'container_house': ('props', 'Container_House_1'), 'datacenter_gate': ('props', 'Underground_Parking_3'),
    'watch_tower': ('mil', 'Watch_Tower'), 'checkpoint': ('police', 'Parking_Booth_2'),
    'skeleton_1': ('work', 'Building_Skeleton_1'), 'skeleton_2': ('work', 'Building_Skeleton_2'),
    'excavator': ('work', 'Excavator_1'), 'excavator_2': ('work', 'Excavator_2'),
    'fire_truck': ('fire', 'Fire_Truck_Up'),
    # mezzi
    'helicopter': ('mil', 'Helicopter'), 'landing_pad': ('police', 'Landing_Pad_1'),
    'tank': ('mil', 'Green_Tank_Front_Side'), 'tank_brown': ('mil', 'Brown_Tank_Front_Side'),
    # props
    'sandbag_h': ('mil', 'Sandbag_Pile_Horizontal'), 'sandbag_block': ('mil', 'Sandbag_Pile_Vertical_1'),
    'tires': ('mil', 'Tires_Pile_1'), 'tires_double': ('mil', 'Tires_Pile_Double'),
    'target_1': ('mil', 'Target_1_Vers_2'), 'target_2': ('mil', 'Target_2_Vers_2'),
    'warning_board': ('mil', 'Warning_Sign'), 'warning_1': ('mil', 'Warning_Sign_1'),
    'warning_3': ('mil', 'Warning_Sign_3'), 'light_pole': ('mil', 'Light_Pole_Right_Side'),
    'light_pole_l': ('mil', 'Light_Pole_Left_Side'),
    'ammo_box': ('mil', 'Military_Tent_Box_Closed'), 'mine': ('mil', 'Mine_2'),
    'light_tower': ('work', 'Light_Tower_1'), 'toilet': ('work', 'Portable_Toilet_1'),
    'container_1': ('props', 'Container_1'), 'container_2': ('props', 'Container_2'),
    'container_3': ('props', 'Container_3'), 'container_4': ('props', 'Container_4'),
    'container_5': ('props', 'Container_5'), 'container_6': ('props', 'Container_6'),
    'water_tower': ('props', 'Water_Tower_4'), 'water_tank': ('props', 'Water_Tower_1'),
    'wind_turbine': ('props', 'Wind_Turbine_1'), 'windmill': ('houses', 'Post_Apocalyptic_House_Wind_Mill'),
    'solar': ('props', 'Solar_Panel'),
    'generator': ('houses', 'Post_Apocalyptic_House_Generator_1'),
    'generator_big': ('houses', 'Post_Apocalyptic_House_Generator_2'),
    'server_rack': ('props', 'Electric_Box_2'), 'server_rack_s': ('props', 'Electric_Box_1'),
    'pylon': ('mil', 'Radio_Tower_Structure'),            # struttura a traliccio: usata come traliccio elettrico
    'power_line': ('props', 'Electric_Pole_6'),           # palo coi cavi che attraversano tutta la tile: si concatena
    'power_pole': ('props', 'Electric_Pole_1'),
    'control_box': ('subway', 'ME_Singles_Subway_v48x48_Control_Box'),
    'sos_box': ('subway', 'ME_Singles_Subway_and_Train_Station_48x48_SOS_Box'),
    'ev_charger': ('props', 'EV_Charging_Station_2'),
    'tank_side_green': ('mil', 'Green_Tank_Left_Side'), 'tank_side_brown': ('mil', 'Brown_Tank_Right_Side'),
    'car_parked': ('veh', 'Car_Left_2'),
    'barrier': ('mil', 'Barrier'), 'crate_s': ('mil', 'Military_Tent_Box'),
    'dish_big': ('office', 'Shutter_Dish_Roof_Prop'),
    # furgoni: versione 32 del pack (stessa grafica a 2/3, pixel da 2 px): a 48 erano grandi quanto un carro armato
    'truck_front': ('me32', 'post', 'Truck_Front'), 'truck_side': ('me32', 'post', 'Truck_Left_Side'),
    'wreck_a': ('props', 'Car_Wreck_1'), 'wreck_b': ('props', 'Car_Wreck_4'),
    'wreck_c': ('props', 'Car_Wreck_7'), 'wreck_d': ('props', 'Car_Wreck_10'),
    # Green Apocalypse: ('ga', foglio, col, riga, w, h)
    # edifici e mezzi ingranditi 2x: nativi sono in scala RPG Maker (personaggio ~1 tile), qui charScale 48
    'ruin_b': ('ga', 'tile-B-01.png', 4, 8, 4, 4, 2), 'ruin_tree': ('ga', 'tile-B-01.png', 8, 0, 4, 4, 2),
    'car_moss': ('ga', 'tile-B-01.png', 6, 12, 2, 2, 2), 'moss': ('ga', 'tile-B-02.png', 2, 2, 2, 1),
    'fern': ('ga', 'tile-B-02.png', 0, 0, 2, 2), 'thorn': ('ga', 'tile-B-02.png', 12, 4, 2, 2), 'barrels_moss': ('ga', 'tile-B-03.png', 2, 14, 2, 2),
    'crates_moss': ('ga', 'tile-B-03.png', 12, 14, 2, 2), 'sign_moss': ('ga', 'tile-B-05.png', 2, 0, 2, 2), 'bush_red': ('ga', 'tile-B-02.png', 14, 4, 2, 2),
    'plant': ('ga', 'tile-B-02.png', 4, 8, 2, 2),
    # texture di terreno dagli autotile A2: 'in' = interno del blocco (senza bordi); 'tl' = tile d'anteprima, ha un bordo scuro
    'gnd_grigio': ('a2', A2, 2, 3, 'in'),
    # Cyberpunk City: ('cp', foglio, col, riga, w, h)
    # mezzi cyberpunk ingranditi 3x (6x3 tile): pixel da 3 px come Modern Exteriors, piu' grandi di un'auto
    'tanker': ('cp', 'tile-B-01.png', 6, 4, 2, 1, 3),
    'armored_green': ('cp', 'tile-B-01.png', 4, 5, 2, 1, 3), 'armored_tan': ('cp', 'tile-B-01.png', 4, 6, 2, 1, 3),
    'pickup_green': ('cp', 'tile-B-01.png', 4, 4, 2, 1, 3),
    'pickup_tan': ('cp', 'tile-B-01.png', 2, 4, 2, 1, 3), 'truck_dark': ('cp', 'tile-B-01.png', 0, 6, 2, 1, 3),
    'tanker_dark': ('cp', 'tile-B-01.png', 6, 6, 2, 1, 3), 'pickup_dark': ('cp', 'tile-B-01.png', 2, 6, 2, 1, 3),
    'charge_pad': ('cp', 'tile-B-06.png', 8, 4, 4, 2), 'charge_posts': ('cp', 'tile-B-06.png', 14, 4, 2, 2),
    'info_totem': ('cp', 'tile-B-10.png', 8, 2, 1, 2), 'danger_sign': ('cp', 'tile-B-10.png', 14, 4, 1, 2),
    'dish': ('props', 'Antenna'), 'barrels': ('props', 'Barrel_4'), 'barrels_rust': ('props', 'Barrel_12'),
    'tree_green': ('camp', 'Tree_1'), 'tree_dark': ('camp', 'Tree_13'), 'tree_dry': ('camp', 'Tree_10'),
    **{f'wire{n}_{k}': ('mil', f'Barbed_Wire_{n or 1}_{v}') for n in ('', '2') for k, v in {
        'tl': 'Top_Corner_Left', 't': 'Top_Middle_Modular', 'tr': 'Top_Corner_Right',
        'l': 'Middle_Modular_Left', 'r': 'Middle_Modular_Right',
        'bl': 'Bottom_Corner_Left', 'b': 'Bottom_Middle_Modular', 'br': 'Bottom_Corner_Right'}.items()},
}
# (righe in alto nel livello `above`, base solida (dx, dy, w, h)); se manca: 1/3 sopra, resto solido
SPEC = {
    'hq': (2, (0, 2, 19, 16)), 'radio_tower': (16, (0, 16, 8, 5)), 'helicopter': (0, (8, 7, 7, 3)),   # solido solo il corpo, dalla parte grigia col n. 8 ai pattini
    'landing_pad': (0, None), 'tank': (1, (0, 1, 5, 5)), 'tank_brown': (1, (0, 1, 5, 5)),
    'sandbag_h': (0, (0, 0, 3, 2)), 'sandbag_block': (0, (0, 0, 2, 2)),
    'target_1': (2, (0, 2, 2, 1)), 'target_2': (2, (0, 2, 2, 1)),
    'warning_board': (1, (0, 1, 2, 1)), 'warning_1': (1, (0, 1, 1, 1)), 'warning_3': (1, (0, 1, 1, 1)),
    'light_pole': (3, (0, 3, 1, 1)), 'light_pole_l': (3, (1, 3, 1, 1)), 'light_tower': (None, None), 'ammo_box': (0, None),
    'mine': (0, None), 'barrels': (0, None), 'barrels_rust': (0, None),
    'container_1': (1, (0, 1, 4, 2)), 'container_2': (1, (0, 1, 4, 2)),
    'container_3': (1, (0, 1, 4, 2)), 'container_4': (1, (0, 1, 4, 2)),
    'dish': (2, (0, 2, 3, 2)), 'dish_big': (2, (0, 2, 3, 2)),
    'watch_tower': (12, (0, 12, 6, 3)), 'wind_turbine': (8, (2, 8, 2, 2)), 'windmill': (6, (1, 6, 2, 2)),
    'water_tower': (4, (0, 4, 5, 3)), 'water_tank': (4, (0, 4, 3, 3)),
    'solar': (1, (0, 1, 2, 2)),
    'power_pole': (3, (0, 3, 1, 1)), 'power_line': (3, (2, 3, 1, 1)), 'pylon': (8, (1, 8, 6, 2)),
    'datacenter_gate': (2, (0, 2, 7, 3)),
    'fuel_depot': (3, (5, 3, 7, 8)),          # pensilina + pompe; il negozio a sinistra e' un blocco a parte
    'ruin_b': (2, (0, 2, 8, 6)), 'ruin_tree': (2, (0, 2, 8, 6)), 'car_moss': (1, (0, 2, 4, 2)), 'moss': (0, None),
    'fern': (1, (0, 1, 2, 1)), 'thorn': (1, (0, 1, 2, 1)), 'bush_red': (1, (0, 1, 2, 1)),
    'plant': (1, (0, 1, 2, 1)),
    'sign_moss': (1, (0, 1, 2, 1)),
    'tanker': (1, (0, 1, 6, 2)), 'armored_green': (1, (0, 1, 6, 2)), 'armored_tan': (1, (0, 1, 6, 2)),
    'truck_front': (2, (0, 2, 3, 4)), 'truck_side': (1, (0, 2, 6, 2)),
    'pickup_tan': (1, (0, 1, 6, 2)), 'pickup_dark': (1, (0, 1, 6, 2)), 'fire_truck': (2, (0, 2, 4, 8)), 'truck_dark': (1, (0, 1, 6, 2)), 'tanker_dark': (1, (0, 1, 6, 2)),
    # carri visti di lato (9x5): torretta e cannone sopra il giocatore, solido solo lo scafo coi cingoli
    'tank_side_green': (2, (2, 2, 7, 3)), 'tank_side_brown': (2, (0, 2, 7, 3)), 'ev_charger': (1, (0, 1, 2, 1)),
    'pickup_green': (1, (0, 1, 6, 2)), 'barrier': (1, (0, 1, 8, 1)), 'crate_s': (0, None),
    'charge_pad': (0, None), 'charge_posts': (1, (0, 1, 2, 1)),
    'info_totem': (1, (0, 1, 1, 1)), 'danger_sign': (1, (0, 1, 1, 1)),
    'tree_green': (3, (1, 3, 2, 1)), 'tree_dark': (3, (1, 3, 2, 1)), 'tree_dry': (3, (1, 3, 2, 1)),
}

# pezzi con livelli su misura: solo le tile in questo rettangolo vanno in `decor`, il resto in `above`
# (elicottero: coda ed eliche sopra il giocatore, che ci passa sotto; il corpo resta a terra)
LOW = {'helicopter': (8, 7, 8, 4)}

GRASS = ('me_terrains', 1, 7)          # prato con ciuffi
GRASS_FLAT = ('me_terrains', 3, 8)     # stesso verde senza ciuffi: alternato per non far vedere la griglia
GRASS_DECO = [('me_terrains', c, r) for c, r in ((25, 2), (26, 2), (27, 2),               # chiazze d'erba
              (24, 38), (25, 38), (26, 38), (27, 38), (28, 38), (24, 37), (28, 37), (29, 37))]  # ciuffi, sassi
DIRT = {(dx, dy): ('me_terrains', dx, 30 + dy) for dx in range(3) for dy in range(3)}  # blob 3x3 sul prato
DIRT_SAND = {(170, 143, 90), (161, 125, 80)}   # colori della terra nel blob (sostituibili, vedi zone_tex)
DIRT_RIM = {(139, 100, 82), (107, 80, 82)}     # sassi marroni del bordo del blob

# Terreni alternativi (anteprime: tools/ground_report.py). Le tile ('piece', nome) stanno nell'atlante:
# - 'gnd_*': texture prese dagli autotile A2 di Green Apocalypse;
# - grade: le tile Modern Exteriors del terreno (prato, terra, ciuffi) ricolorate (saturazione, luminosita',
#   tinta moltiplicata). Stessa grafica e stessa griglia di pixel del resto della mappa: cambia solo la palette.
# flip: specchiature casuali contro la ripetizione (il bordo di una tile specchiata combacia con se stesso).
# zone/zone_grade: tile delle zone di terra (poligono, depositi) e sua ricolorazione, se diversa da `grade`.
# zone_tex: con zone='me_dirt', la terra del blob ME e' sostituita da questa texture; i bordi del blob restano
#   (erba ricolorata, sassi del bordo portati a grigio): contorni arrotondati come nel pack.
# grid: la lista `fill` e' un motivo NxN da ripetere in ordine (lastre), non un insieme da pescare a caso.
GRADES = {'grigioverde': (0.20, 0.75, (210, 215, 195)), 'notte': (0.55, 0.62, (190, 215, 190)),
          'verdescuro_a': (0.30, 0.76, (200, 218, 192)), 'verdescuro_b': (0.38, 0.74, (195, 222, 190)),
          'terra_spenta': (0.42, 0.50, (235, 214, 190))}       # sentieri: marrone scuro e spento
ME_GROUND = dict(fill=[(GRASS, 7), (GRASS_FLAT, 3)], zone='me_dirt', deco=True, flip=False)
GRAY_ZONES = dict(zone='me_dirt', zone_tex='gnd_grigio')   # zone di terra -> terreno grigio, bordi del blob ME
GROUNDS = {
    'me_prato':  dict(desc='prato con ciuffi Modern Exteriors (attuale)', **ME_GROUND),
    'me_grigioverde': dict(desc='prato attuale ricolorato grigio-verde', grade='grigioverde', **ME_GROUND),
    'me_notte':  dict(desc='prato attuale ricolorato verde scuro', grade='notte', **ME_GROUND),
    'mix_a': dict(desc='grigio-verde un po\' piu\' verde + zone in terreno grigio spaccato', grade='verdescuro_a',
                  **{**ME_GROUND, **GRAY_ZONES}),
    'mix_b': dict(desc='come mix_a, verde un filo piu\' acceso', grade='verdescuro_b', **{**ME_GROUND, **GRAY_ZONES}),
    'ga_grigio': dict(desc='tutto in terreno grigio spaccato (Green Apocalypse)', fill=[(('piece', 'gnd_grigio'), 1)],
                      zone=('piece', 'gnd_grigio'), deco=False, flip=True),
}


# Sentieri in terra battuta (col prato TRAIL_GRADES[0]). Spezzate di segmenti orizzontali/verticali larghi 2 tile;
# ogni punto e' l'angolo NO del segmento, in coordinate del nucleo. Solo su prato libero (controllato); le celle che
# finiscono su strade o piazzali si saltano: li' il sentiero si innesta.
# Le tile vengono dal blob di terra ME (bordi + angoli interni) con il prato del terreno scelto e la terra marrone.
TRAIL_GRADES = ('verdescuro_b', 'terra_spenta')          # (prato, terra)
TRAIL_INNER = {'se': (3, 30), 'sw': (4, 30), 'ne': (3, 31), 'nw': (4, 31)}   # angoli interni del blob ME
SENTIERI = [
    [(11, -2), (11, -14), (30, -14), (30, -17)],   # caserma: dalla strada, dietro la caserma, ai pannelli solari
    [(16, -2), (16, -2)],                          # scaletta della caserma -> strada
    [(2, 10), (27, 10)],                           # strada ovest -> davanti ai prefabbricati -> eliporto
    [(57, 9), (67, 9)],                            # eliporto -> roulotte -> traliccio radio
    [(96, 12), (87, 12), (87, 5)],                 # strada est -> container abitativo
    [(-7, 28), (-7, 36), (-4, 36)],                # strada -> corsia di servizio del benzinaio
    [(-7, 32), (-12, 32)],                         # ... ramo per la cisterna d'acqua
    [(15, 10), (15, 24)],                          # prefabbricati -> tra hangar e bunker -> piazzale
    [(64, 2), (64, 9)],                            # strada nord -> sentiero della roulotte
    [(89, 24), (89, 24)],                          # porta del rifugio -> strada
    [(59, 77), (59, 77)],                          # caserma dei pompieri -> strada
    [(94, -2), (94, -9)],                          # strada -> pannelli solari nord-est
]


def graded(t, grade):
    """Tile di un foglio intero -> la sua versione ricolorata nell'atlante (le altre restano com'erano)."""
    return ('piece', f'g_{grade}_{t[0]}_{t[1]}_{t[2]}') if grade and t[0] != 'piece' else t


for _g in GROUNDS.values():                    # registra nell'atlante le tile ricolorate che servono
    _tiles = [(t, _g.get('grade')) for t, _ in _g['fill']]
    _tiles += [(t, _g.get('grade')) for t in [*DIRT.values(), *GRASS_DECO]] if _g['zone'] == 'me_dirt' \
        else [(_g['zone'], _g.get('zone_grade', _g.get('grade')))]
    for _t, _gr in _tiles:
        if _gr and _t[0] != 'piece':
            PIECES[graded(_t, _gr)[1]] = ('grade', *_t, _gr)
    if _g.get('grade') == TRAIL_GRADES[0]:          # tile dei sentieri per questo prato
        for _c, _r in [*((t[1], t[2]) for t in DIRT.values()), *TRAIL_INNER.values()]:
            PIECES[f'trail_{_c}_{_r}'] = ('blob', 'me_terrains', _c, _r, *TRAIL_GRADES)
    if 'zone_tex' in _g:
        for (_dx, _dy), _t in DIRT.items():
            PIECES[f'blob_{_g["grade"]}_{_g["zone_tex"]}_{_dx}_{_dy}'] = ('blob', *_t, _g['grade'], _g['zone_tex'])
FLIP_H, FLIP_V = 0x80000000, 0x40000000   # bit di specchiatura dei gid di Tiled (letti anche da Phaser)
ASPHALT = ('me_city_terrains', 15, 1)
CONCRETE = ('me_city_terrains', 31, 1)
CONCRETE_DARK = ('me_city_terrains', 1, 47)
TILES_MID = ('me_city_terrains', 10, 47)     # le stesse mattonelle di CONCRETE, in grigio medio


def build_atlas():
    """Impacchetta i pezzi in righe da 32 tile. Ritorna {pezzo: (col, riga, w, h)} e le tile vuote."""
    def load(spec):
        if spec[0] == 'blob':                  # tile del blob di terra ME con la terra sostituita da una texture
            _, sheet, c, r, g, tex = spec
            src = Image.open(PACK / FULL_SHEETS[sheet]).convert('RGBA').crop((c * T, r * T, (c + 1) * T, (r + 1) * T))
            # tex: un pezzo (texture) oppure una ricolorazione di GRADES (terra ricolorata, sassi compresi)
            im, fill = load(('grade', sheet, c, r, g)), load(('grade', sheet, c, r, tex) if tex in GRADES else PIECES[tex])
            px, out, f = src.load(), im.load(), fill.load()
            for y in range(T):
                for x in range(T):
                    if px[x, y][:3] in DIRT_SAND or (tex in GRADES and px[x, y][:3] in DIRT_RIM):
                        out[x, y] = f[x, y]
                    elif px[x, y][:3] in DIRT_RIM:      # sassi del bordo: grigio scuro come le crepe
                        v = sum(px[x, y][:3]) // 3 * 6 // 10; out[x, y] = (v, v, v + 4, 255)
            return im
        if spec[0] == 'grade':                 # tile di un foglio intero ricolorata (vedi GRADES)
            _, sheet, c, r, g = spec
            im = Image.open(PACK / FULL_SHEETS[sheet]).convert('RGBA').crop((c * T, r * T, (c + 1) * T, (r + 1) * T))
            sat, bri, tint = GRADES[g]
            rgb = ImageEnhance.Brightness(ImageEnhance.Color(im.convert('RGB')).enhance(sat)).enhance(bri)
            rgb = ImageChops.multiply(rgb, Image.new('RGB', im.size, tint))
            rgb.putalpha(im.getchannel('A')); return rgb
        if spec[0] == 'a2':                    # autotile A2: blocco 96x144 per colonna/riga
            _, f, ac, ar, part = spec
            x, y = ac * 2 * T, ar * 3 * T
            box = (x, y, x + T, y + T) if part == 'tl' else (x + T // 2, y + 3 * T // 2, x + 3 * T // 2, y + 5 * T // 2)
            return Image.open(GREEN / f).convert('RGBA').crop(box)
        if spec[0] == 'me32':                  # single da 32: centrato in orizzontale, base sull'ultima riga
            im = Image.open(PACK32 / SINGLES32[spec[1]].format(spec[2])).convert('RGBA')
            out = Image.new('RGBA', (-(-im.size[0] // T) * T, -(-im.size[1] // T) * T))
            out.paste(im, ((out.size[0] - im.size[0]) // 2, out.size[1] - im.size[1])); return out
        if spec[0] in ('ga', 'cp'):
            _, f, c, r, w, h, *k = spec        # k: fattore d'ingrandimento opzionale (nearest, pixel art)
            im = Image.open((GREEN if spec[0] == 'ga' else CYBER) / f).convert('RGBA').crop((c * T, r * T, (c + w) * T, (r + h) * T))
            return im.resize((w * T * k[0], h * T * k[0]), Image.NEAREST) if k else im
        return Image.open(PACK / SINGLES[spec[0]].format(spec[1])).convert('RGBA')
    imgs = {n: load(spec) for n, spec in PIECES.items()}
    cols, x, y, rowh, where = 80, 0, 0, 0, {}   # atlante entro 4096 px per lato (GPU mobili)
    for n, im in sorted(imgs.items(), key=lambda p: (-p[1].size[1], p[0])):
        w, h = -(-im.size[0] // T), -(-im.size[1] // T)
        if x + w > cols:
            x, y, rowh = 0, y + rowh, 0
        where[n] = (x, y, w, h); x += w; rowh = max(rowh, h)
    atlas = Image.new('RGBA', (cols * T, (y + rowh) * T))
    for n, im in imgs.items():
        atlas.paste(im, (where[n][0] * T, where[n][1] * T))
    TILESETS_IMG.mkdir(parents=True, exist_ok=True)
    atlas.save(TILESETS_IMG / 'redhat_props.png')
    alpha = atlas.getchannel('A')
    empty = {(c, r) for r in range(atlas.size[1] // T) for c in range(cols)
             if not alpha.crop((c * T, r * T, (c + 1) * T, (r + 1) * T)).getbbox()}
    return where, empty


def main():
    force = '--force' in sys.argv
    ground = sys.argv[sys.argv.index('--ground') + 1] if '--ground' in sys.argv else 'mix_b'   # terreno scelto
    G = GROUNDS[ground]
    out_dir = MAPS if '--ground' not in sys.argv else MAPS / 'varianti'
    up = '' if out_dir == MAPS else '../'            # percorsi relativi da maps/varianti/
    out_dir.mkdir(exist_ok=True)
    trails = G.get('grade') == TRAIL_GRADES[0]
    name = 'redhat' if out_dir == MAPS else f'redhat_{ground}'
    tmx = out_dir / f'{name}.tmx'
    if out_dir == MAPS and tmx.exists() and not force:
        sys.exit(f'{tmx} esiste gia\': e\' la fonte da modificare in Tiled. Usa --force per rigenerarla.')
    if out_dir == MAPS and tmx.exists():
        shutil.copy(tmx, tmx.with_suffix('.tmx.bak'))

    TILESETS_IMG.mkdir(parents=True, exist_ok=True)
    for key, f in FULL_SHEETS.items():
        shutil.copy(PACK / f, TILESETS_IMG / f'{key}.png')
    where, empty = build_atlas()

    tilesets, firstgid = [], 1
    for key in [*FULL_SHEETS, 'redhat_props']:
        iw, ih = Image.open(TILESETS_IMG / f'{key}.png').size
        ts = dict(name=key, firstgid=firstgid, columns=iw // T, tilecount=(iw // T) * (ih // T),
                  imagewidth=iw, imageheight=ih)
        tilesets.append(ts); firstgid += ts['tilecount']
    gid_of = {ts['name']: ts for ts in tilesets}

    def gid(ts, c, r):
        t = gid_of[ts]; return t['firstgid'] + r * t['columns'] + c

    layers = {n: [[0] * W for _ in range(H)] for n in ('ground', 'path', 'decor', 'above')}
    solid = [[False] * W for _ in range(H)]

    # Le coordinate dei pezzi sono relative al campo: (0, 0) = angolo NO del campo, non della mappa.
    def put(layer, x, y, g):
        x, y = x + PAD, y + PAD
        if 0 <= x < W and 0 <= y < H:
            layers[layer][y][x] = g

    def block(x0, y0, w, h):
        x0, y0 = x0 + PAD, y0 + PAD
        for y in range(max(0, y0), min(H, y0 + h)):
            for x in range(max(0, x0), min(W, x0 + w)):
                solid[y][x] = True

    def place(name, x, y, above=None, base=True):
        ax, ay, w, h = where[name]
        ab, sol = SPEC.get(name, (None, None))
        ab = (h // 3 if ab is None else ab) if above is None else above
        sol = sol or (0, ab, w, h - ab)
        for dy in range(h):
            for dx in range(w):
                if (ax + dx, ay + dy) in empty:
                    continue
                if name in LOW:
                    lx, ly, lw, lh = LOW[name]
                    layer = 'decor' if lx <= dx < lx + lw and ly <= dy < ly + lh else 'above'
                else:
                    layer = 'above' if dy < ab else 'decor'
                if 0 <= x + dx + PAD < W and 0 <= y + dy + PAD < H and layers[layer][y + dy + PAD][x + dx + PAD]:
                    raise SystemExit(f'{name} in ({x},{y}) si sovrappone a un altro pezzo in {layer}')
                put(layer, x + dx, y + dy, gid('redhat_props', ax + dx, ay + dy))
        if base:
            cells = {(x + sol[0] + i, y + sol[1] + j) for i in range(sol[2]) for j in range(sol[3])}
            if cells & road:
                raise SystemExit(f'{name} in ({x},{y}) blocca una strada in {sorted(cells & road)[0]}')
            block(x + sol[0], y + sol[1], sol[2], sol[3])

    road = set()   # celle d'asfalto: nessuna base solida ci puo' stare sopra
    def fill(tile, x0, y0, x1, y1, layer='path'):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                put(layer, x, y, gid(*tile))
                if tile == ASPHALT: road.add((x, y))

    def tgid(t, grade=G.get('grade')):           # tile di terreno -> gid (foglio intero o pezzo dell'atlante)
        t = graded(t, grade)
        return gid('redhat_props', *where[t[1]][:2]) if t[0] == 'piece' else gid(*t)

    def ground_tile(tiles, flip, grade=G.get('grade')):
        g = tgid(rng.choices([t for t, _ in tiles], [w for _, w in tiles])[0], grade)
        if flip:
            g |= (FLIP_H if rng.random() < .5 else 0) | (FLIP_V if rng.random() < .5 else 0)
        return g

    def dirt_patch(x0, y0, x1, y1):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if G['zone'] == 'me_dirt':
                    dx = 0 if x == x0 else 2 if x == x1 else 1
                    dy = 0 if y == y0 else 2 if y == y1 else 1
                    if 'zone_tex' not in G:
                        put('ground', x, y, tgid(DIRT[(dx, dy)]))
                    elif (dx, dy) == (1, 1):               # interno: texture specchiata a caso
                        put('ground', x, y, ground_tile([(('piece', G['zone_tex']), 1)], True))
                    else:
                        put('ground', x, y, tgid(('piece', f'blob_{G["grade"]}_{G["zone_tex"]}_{dx}_{dy}')))
                else:
                    put('ground', x, y, ground_tile([(G['zone'], 1)], G['flip'], G.get('zone_grade', G.get('grade'))))

    def fenced_depot(x0, y0, x1, y1, gx):
        """Recinto in filo spinato su terreno grigio, con sbarra chiusa (8 tile da gx) sul lato nord."""
        dirt_patch(x0, y0, x1, y1)
        place('wire2_tl', x0, y0, 0, False); place('wire2_tr', x1, y0, 0, False)
        place('wire2_bl', x0, y1, 0, False); place('wire2_br', x1, y1, 0, False)
        for x in range(x0 + 1, x1):
            place('wire2_b', x, y1, 0, False)
            if not gx <= x < gx + 8:
                place('wire2_t', x, y0, 0, False)
        for y in range(y0 + 1, y1):
            place('wire2_l', x0, y, 0, False); place('wire2_r', x1, y, 0, False)
        block(x0, y0, gx - x0, 1); block(gx + 8, y0, x1 - gx - 7, 1); block(x0, y1, x1 - x0 + 1, 1)
        block(x0, y0 + 1, 1, y1 - y0 - 1); block(x1, y0 + 1, 1, y1 - y0 - 1)
        place('barrier', gx, y0 - 1); block(gx, y0 + 1, 2, 1)   # sbarra: casotto + braccio sulla linea del recinto

    # Coordinate relative al nucleo storico: (0, 0) = suo angolo NO. La mappa va da -PAD a IW/IH + PAD - 1.
    X0, Y0, X1, Y1 = -PAD, -PAD, IW + PAD - 1, IH + PAD - 1

    # ===================== SUOLO =====================================================
    rng = random.Random(7)                       # seme fisso: rigenerando la mappa il prato non cambia
    for y in range(Y0, Y1 + 1):
        for x in range(X0, X1 + 1):
            if 'grid' in G:                      # motivo NxN in ordine
                n = G['grid']; put('ground', x, y, tgid(G['fill'][(y % n) * n + x % n][0]))
            else:
                put('ground', x, y, ground_tile(G['fill'], G['flip']))
    dirt_patch(4, 29, 25, 37)                    # poligono di tiro
    dirt_patch(55, 29, 76, 37)                   # centro droni
    dirt_patch(4, 52, 25, 56); dirt_patch(54, 52, 76, 56)   # depositi container
    dirt_patch(-18, 3, -2, 24)                   # cantiere
    dirt_patch(3, 61, 37, 76)                    # area rottami / scuola guida
    fill(CONCRETE, 29, 16, 51, 37)               # piazzale del QG
    fill(CONCRETE_DARK, 29, 3, 56, 13)           # eliporto
    for x0, x1 in ((4, 24), (56, 67)):
        fill(CONCRETE, x0, 25, x1, 25)           # piazzali davanti alle attivita' nord
    fill(CONCRETE, -16, -1, -5, -1)              # piazzale del laboratorio cyber
    fill(CONCRETE, -18, 45, -1, 49); fill(CONCRETE, -4, 38, -1, 44)   # piazzale e corsia di servizio del benzinaio
    fill(CONCRETE_DARK, 80, 29, 97, 49)          # centrale elettrica
    fill(TILES_MID, 41, -22, 77, -1)             # ospedale: tutto il lotto piastrellato, grigio medio
    fill(CONCRETE_DARK, 41, 61, 55, 76)          # deposito logistico
    fill(CONCRETE_DARK, 80, 61, 97, 76)          # parco camion

    # ===================== STRADE (asfalto, larghe 2) =================================
    # griglia esterna: orizzontali e verticali che si incrociano tutte e toccano l'anello del QG
    for y in (-24, 0, 58, 78):
        fill(ASPHALT, -20, y, 99, y + 1)
    for x in (-20, 0, 78, 98):
        fill(ASPHALT, x, -24, x + 1, 79)
    fill(ASPHALT, -20, 26, 26, 27); fill(ASPHALT, 54, 26, 99, 27)   # trasversali (si fermano all'anello)
    fill(ASPHALT, -20, 50, 99, 51)                                   # trasversale sud
    fill(ASPHALT, 27, 14, 53, 15); fill(ASPHALT, 27, 38, 53, 39)     # anello del QG
    fill(ASPHALT, 27, 14, 28, 39); fill(ASPHALT, 52, 14, 53, 39)
    fill(ASPHALT, 39, -24, 40, 2)                                    # raccordo nord (eliporto)
    fill(ASPHALT, 39, 40, 40, Y1)                                    # viale: QG -> cancello sud

    # ===================== RECINZIONE PERIMETRALE (varco sul viale) ====================
    L, R, Tp, B = X0 + 2, X1 - 2, Y0 + 2, Y1 - 2
    place('wire_tl', L, Tp, 0, False); place('wire_tr', R, Tp, 0, False)
    place('wire_bl', L, B, 0, False); place('wire_br', R, B, 0, False)
    for x in range(L + 1, R):
        place('wire_t', x, Tp, 0, False)
        if x not in range(38, 42):
            place('wire_b', x, B, 0, False)
    for y in range(Tp + 1, B):
        place('wire_l', L, y, 0, False); place('wire_r', R, y, 0, False)
    block(X0, Y0, W, 3); block(X0, Y0, 3, H); block(R, Y0, 3, H)
    block(X0, B, 38 - X0, 3); block(42, B, X1 - 41, 3); block(38, Y1, 4, 1)

    # ===================== NUCLEO: quartier generale ===================================
    place('hq', 31, 18)                       # QG, porta a sud sul piazzale
    # lampioni attorno al QG, braccio verso la strada: angoli + 2 per lato (pali a x 30/50, y 17/37)
    for y in (14, 21, 27, 34):                      # lati ovest/est (y = base - 3)
        place('light_pole_l', 29, y); place('light_pole', 50, y)
    for y in (14, 34):                              # lati nord/sud: nessuno sprite verticale, braccio verso l'esterno
        place('light_pole_l', 34, y); place('light_pole', 45, y)

    # eliporto
    place('landing_pad', 30, 5, base=False); place('helicopter', 39, 3)   # la H si calpesta
    place('light_tower', 37, 4); place('barrels', 30, 11); place('ammo_box', 33, 12)
    place('dish', 55, 3)

    # nord-ovest: alloggi + 2 attivita'
    place('trailer_big', 4, 4); place('trailer_med', 15, 4); place('tree_green', 23, 4)
    place('hangar', 4, 12)                    # ATTIVITA' 1
    place('bunker', 17, 13)                   # ATTIVITA' 2
    place('light_pole', 25, 22)               # a est del bunker: il varco hangar/bunker e' del sentiero

    # nord-est: torre radar + 1 attivita'
    place('radio_tower', 69, 4); place('trailer_small', 58, 3)
    place('tent_black', 56, 12)               # ATTIVITA' 3
    place('light_pole', 67, 22)

    # sud-ovest: poligono di tiro + 2 attivita'
    for x in (6, 10, 14, 18, 22):
        place('target_1' if x % 8 == 6 else 'target_2', x, 29)
    for x in (6, 11, 16, 21):
        place('sandbag_h', x, 34)
    place('tires_double', 4, 33); place('ammo_box', 22, 36)
    place('truck_side', 2, 37)                # furgone bianco parcheggiato a lato della strada
    place('bunker_base', 5, 41)               # ATTIVITA' 4
    place('dorm_2', 14, 38)                   # ATTIVITA' 5
    place('danger_sign', 26, 46)
    place('light_pole', 12, 46)

    # sud-centro: alloggi
    place('container_house', 29, 43); place('generator_big', 35, 46)
    place('dorm_3', 43, 42)

    # sud-est: centro droni + 1 attivita'
    place('tank_side_green', 55, 30); place('tank_side_brown', 66, 30)   # parco carri (ex zona droni)
    place('warning_1', 64, 29); place('ammo_box', 57, 36); place('crate_s', 61, 36)
    place('ammo_box', 67, 36); place('sandbag_block', 71, 35)
    place('barrels', 75, 30); place('barrels_rust', 75, 33)
    place('tent_brown', 56, 37)               # ATTIVITA' 6
    place('power_house', 69, 41); place('mine', 70, 38)

    # sud: depositi container e vecchio posto di blocco interno
    for x, c in ((5, 'container_1'), (10, 'container_2'), (15, 'container_3'), (20, 'container_4'),
                 (55, 'container_3'), (60, 'container_1'), (65, 'container_4'), (70, 'container_2')):
        place(c, x, 53)
    place('toilet', 25, 53); place('tires', 75, 53)
    place('sandbag_block', 35, 55); place('sandbag_block', 43, 55)
    place('warning_1', 38, 55); place('warning_3', 41, 55)
    place('light_tower', 31, 52); place('light_tower', 46, 52)

    # ===================== NORD: laboratorio cyber, caserma, infermeria, alloggi ======
    place('cyber_lab', -16, -20)              # laboratorio cyber (porta a sud)
    place('light_pole', -4, -5)
    place('watch_tower', 3, -16)
    place('dorm_1', 15, -11)                  # caserma
    place('solar', 29, -20); place('solar', 31, -20)     # pannelli solari in coppia
    place('barrels', 33, -5); place('pickup_dark', 32, -9)   # pickup parcheggiato accanto alla caserma
    place('infirmary', 45, -22)               # infermeria da campo
    place('info_totem', 45, -3)               # totem informativo accanto all'ingresso
    place('water_tower', 72, -10)
    place('dorm_4', 81, -14)                  # alloggi ufficiali
    for y in range(-21, -11, 3):              # colonna di pannelli 2x4 (ogni pannello 2x3 tile)
        place('solar', 93, y); place('solar', 95, y)

    # ===================== EST: rifugio, data center, parco camion ======================
    place('container_house', 82, 4); place('wind_turbine', 89, 2)
    place('solar', 83, 10); place('solar', 85, 10)
    place('safehouse', 82, 14)                # rifugio
    place('generator', 95, 20)
    # centrale elettrica: cabina, traliccio, linea su pali, generatori e quadri; ingresso interrato a sud
    place('power_house', 81, 30); place('pylon', 89, 29)
    for x in (81, 86, 91):
        place('power_line', x, 39)            # linea continua: i cavi di ogni palo arrivano al bordo della tile
    place('datacenter_gate', 85, 43)          # rampa che scende dalla strada sud (interni da definire)
    place('generator_big', 81, 43); place('generator_big', 81, 46)
    place('generator_big', 93, 43); place('server_rack', 93, 46)
    # deposito mezzi recintato a est (gemello di quello blindati a ovest), sbarra sul lato nord
    fenced_depot(80, 52, 97, 57, 86)
    place('pickup_tan', 81, 54); place('tanker_dark', 88, 54)       # mezzi 6x3: due per deposito
    place('generator_big', 94, 53); place('ammo_box', 81, 53); place('crate_s', 94, 56)
    place('truck_front', 81, 62)                       # furgoni: uno di fronte, due di lato in carica
    place('truck_side', 87, 62); place('truck_side', 87, 66)
    place('ev_charger', 94, 63); place('ev_charger', 94, 67)
    for x in (82, 90):                        # stalli di ricarica: piazzola calpestabile + colonnine
        place('charge_pad', x, 72, base=False); place('charge_posts', x + 4, 72)

    # ===================== OVEST: cantiere, rifornimento, avamposto =====================
    place('excavator', -14, 4); place('light_tower', -7, 4); place('toilet', -3, 4)
    place('skeleton_1', -17, 16); place('skeleton_2', -9, 14)
    place('water_tank', -15, 29)
    place('fuel_depot', -16, 38)              # rifornimento carburante
    block(-16, 41, 5, 4)                      # negozio: solido fino alla facciata, piazzale libero davanti
    place('car_parked', -4, 41)               # auto sulla corsia di servizio
    place('tanker', -18, 46)                  # autocisterna (6x3) sul piazzale, davanti al negozio
    place('barrels_rust', -3, 44)
    # deposito mezzi blindati recintato, a sud del benzinaio (x -18..-1, y 52..57), sbarra sul lato nord
    fenced_depot(-18, 52, -1, 57, -12)
    place('armored_green', -17, 54); place('armored_tan', -10, 54)
    place('ammo_box', -17, 53); place('warning_1', -4, 53); place('barrels', -3, 53); place('crate_s', -3, 56)
    # rovine invase dalla vegetazione (Green Apocalypse), angolo sud-ovest
    # (blocco x -18..-1, y 60..77): meno pezzi ma in scala col personaggio
    place('ruin_b', -18, 60)                   # rudere in cemento (8x8)
    place('car_moss', -9, 62)                  # pickup abbandonato (4x4)
    place('windmill', -4, 60)
    place('sign_moss', -10, 66); place('fern', -7, 66)
    place('junk_shack', -18, 70)
    place('ruin_tree', -11, 69)                # palazzina con l'albero che la attraversa (8x8)
    place('barrels_moss', -3, 69); place('crates_moss', -3, 72); place('plant', -3, 75)
    place('thorn', -16, 76); place('bush_red', -13, 76)
    place('moss', -14, 68, base=False); place('moss', -8, 77, base=False)

    # ===================== SUD: area rottami, deposito logistico, pompieri ==============
    place('tank', 5, 62); place('excavator_2', 12, 66)   # carro armato e ruspa tra i rottami
    place('wreck_a', 13, 63); place('wreck_b', 19, 62); place('wreck_c', 25, 62); place('wreck_d', 31, 64)
    place('tires', 12, 72); place('tires', 14, 72); place('tires_double', 20, 70)   # copertoni sotto la pala; place('sandbag_h', 26, 72); place('ammo_box', 32, 73)
    place('container_1', 42, 62); place('container_2', 47, 62); place('barrels', 52, 62)
    place('container_5', 42, 67); place('container_6', 46, 67); place('container_4', 50, 67)
    place('fire_truck', 74, 67)               # autopompa accanto alla caserma, muso verso nord
    place('fire_station', 57, 62)             # caserma dei pompieri della base

    # ===================== ANTENNE SPARSE (parabole con base) ==========================
    place('dish', 6, -22); place('dish_big', 27, -8); place('dish', 41, -21); place('dish_big', 73, -21)
    place('dish_big', -3, -20); place('dish', 95, 3); place('dish_big', -4, 29); place('dish', 27, 81)
    place('dish', 36, 41)
    for i, y in enumerate((-20, 10, 40, 70)):  # parabole lungo il bordo est
        place('dish_big' if i % 2 else 'dish', 104, y)
    place('dish', 103, -5); place('dish', 103, 55)

    # ===================== FASCE ESTERNE: parco eolico, linea elettrica, cancello ======
    for y in (-24, -6, 12, 30, 48, 66):
        place('wind_turbine', -27, y)
    for y in range(-22, 80, 6):
        place('power_pole', 102, y)
    for x in range(-16, 100, 8):
        if not 30 <= x <= 50:
            place('power_pole', x, 82)
    place('checkpoint', 33, 80)               # posto di guardia al cancello
    place('warning_board', 42, 80)            # cartello del villaggio
    place('light_tower', 45, 80); place('sandbag_block', 44, 84); place('sandbag_block', 36, 85)
    place('pickup_green', 49, 82); place('truck_dark', 57, 82)   # mezzi di pattuglia parcheggiati vicino al cancello

    # ===================== SENTIERI (dopo tutti i pezzi, prima dei dettagli sul prato) =====================
    if trails:
        cells = set()
        for line in SENTIERI:
            for (ax, ay), (bx, by) in zip(line, line[1:]):
                cells |= {(x + PAD, y + PAD) for x in range(min(ax, bx), max(ax, bx) + 2)
                          for y in range(min(ay, by), max(ay, by) + 2)
                          if not layers['path'][y + PAD][x + PAD]}
        grass = {tgid(GRASS), tgid(GRASS_FLAT)}
        bad = sorted((x - PAD, y - PAD) for x, y in cells if layers['ground'][y][x] not in grass or solid[y][x]
                     or any(layers[l][y][x] for l in ('path', 'decor', 'above')))
        if bad:
            raise SystemExit(f'sentieri fuori dal prato libero in {len(bad)} celle: {bad}')
        # aperto = altro sentiero o strada/piazzale (nessun bordo d'erba da quel lato); fuori mappa = chiuso
        opn = lambda x, y: (x, y) in cells or (0 <= x < W and 0 <= y < H and bool(layers['path'][y][x]))
        for x, y in cells:
            # a nord una base solida (porta, scaletta, pannello): la terra arriva fino all'oggetto, niente bordo
            w, e, n, so = opn(x - 1, y), opn(x + 1, y), opn(x, y - 1) or solid[y - 1][x], opn(x, y + 1)
            assert w or e, f'sentiero largo 1 in ({x - PAD},{y - PAD})'
            dx = 0 if not w else 2 if not e else 1
            dy = 0 if not n else 2 if not so else 1
            c, r = dx, 30 + dy
            if (dx, dy) == (1, 1):            # angoli interni: erba solo in diagonale
                for k, (ox, oy) in (('se', (1, 1)), ('sw', (-1, 1)), ('ne', (1, -1)), ('nw', (-1, -1))):
                    if not opn(x + ox, y + oy):
                        c, r = TRAIL_INNER[k]; break
            layers['ground'][y][x] = gid('redhat_props', *where[f'trail_{c}_{r}'][:2])

    # ===================== DETTAGLI SUL PRATO (dopo tutti i pezzi) =====================
    grass_gids = {tgid(GRASS), tgid(GRASS_FLAT)} if G['deco'] else set()
    for y in range(H):
        for x in range(W):
            if (G['deco'] and layers['ground'][y][x] in grass_gids and not solid[y][x] and rng.random() < 0.06
                    and not any(layers[l][y][x] for l in ('path', 'decor', 'above'))):
                layers['decor'][y][x] = tgid(rng.choice(GRASS_DECO))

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
    for sid in ('default', 'entrance'):
        obj('spawn', name=sid, type='player', x=(40 + PAD) * T, y=(84 + PAD) * T + T // 2, point=True,
            properties=[{'name': 'id', 'type': 'string', 'value': sid}])
    obj('interactive', name='redhat_village_sign', type='sign', x=(42 + PAD) * T, y=(81 + PAD) * T, width=2 * T, height=T,
        properties=[{'name': 'id', 'type': 'string', 'value': 'redhat_village_sign'}])
    groups.setdefault('objects', [])

    # ===================== SCRITTURA ==================================================
    order = ['ground', 'path', 'decor', 'above']
    ogroups = ['collisions', 'spawn', 'interactive', 'objects']
    props = [{'name': 'title', 'type': 'string', 'value': 'Red Hat'},
             {'name': 'village', 'type': 'string', 'value': 'redhat'},
             {'name': 'charScale', 'type': 'int', 'value': 48}]   # personaggio 48x96: vedi doc/scala-personaggio.md
    MAPS.mkdir(exist_ok=True); (MAPS / 'tilesets').mkdir(exist_ok=True)

    for ts in tilesets:
        (MAPS / 'tilesets' / f"{ts['name']}.tsx").write_text(
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            f'<tileset version="1.10" tiledversion="1.11.0" name="{ts["name"]}" tilewidth="{T}" '
            f'tileheight="{T}" tilecount="{ts["tilecount"]}" columns="{ts["columns"]}">\n'
            f' <image source="../../assets/tilesets/{ts["name"]}.png" width="{ts["imagewidth"]}" '
            f'height="{ts["imageheight"]}"/>\n</tileset>\n')

    def xml_props(ps, ind):
        if not ps: return ''
        inner = ''.join(f'{ind} <property name="{p["name"]}"' + (f' type="{p["type"]}"' if p['type'] != 'string' else '')
                        + f' value="{p["value"]}"/>\n' for p in ps)
        return f'{ind}<properties>\n{inner}{ind}</properties>\n'

    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           f'<map version="1.10" tiledversion="1.11.0" orientation="orthogonal" renderorder="right-down" '
           f'width="{W}" height="{H}" tilewidth="{T}" tileheight="{T}" infinite="0" '
           f'nextlayerid="{len(order) + len(ogroups) + 1}" nextobjectid="{oid}">',
           xml_props(props, ' ').rstrip('\n')]
    out += [f' <tileset firstgid="{ts["firstgid"]}" source="{up}tilesets/{ts["name"]}.tsx"/>' for ts in tilesets]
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
    tmx.write_text('\n'.join(out))

    tmj = {'type': 'map', 'version': '1.10', 'tiledversion': '1.11.0', 'orientation': 'orthogonal',
           'renderorder': 'right-down', 'infinite': False, 'compressionlevel': -1,
           'width': W, 'height': H, 'tilewidth': T, 'tileheight': T,
           'nextlayerid': len(order) + len(ogroups) + 1, 'nextobjectid': oid, 'properties': props,
           'tilesets': [{**ts, 'image': f'{up}../assets/tilesets/{ts["name"]}.png', 'tilewidth': T,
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
    (out_dir / f'{name}.tmj').write_text(json.dumps(tmj, indent=1))
    print(f'ok: {tmx} + {name}.tmj (terreno {ground}), {len(rects)} rettangoli di collisione')


if __name__ == '__main__':
    main()
