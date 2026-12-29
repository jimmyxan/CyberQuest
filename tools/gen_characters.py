#!/usr/bin/env python3
"""Aspetti degli NPC: assets/characters/<nome>_48.png e _32.png (CLAUDE.md §7.2).

Persone di Modern Interiors free (16 px) ricolorate, con divise e cappelli di Modern Exteriors sopra, ingrandite x3 e x2
senza sfumature: la stessa grana dei personaggi del pack. Il foglio ha solo i fotogrammi che servono agli NPC (FRAMES: ferma,
respiro, camminata, seduta, telefono, libro, seduta con il libro), uno dopo l'altro su PACK colonne: pesa un quindicesimo di quello del giocatore
nella memoria video degli smartphone. FRAMES e PACK sono uguali a NPC_SHEET in game/src/config/assets.config.js.

Uso, dalla radice:  python3 tools/gen_characters.py [anteprima.png]
Per un NPC nuovo: una riga in PEOPLE, il nome in assets.config.js, i due file nella cartella condivisa degli asset.
"""
import sys
from PIL import Image

FREE = 'Modern tiles_Free/Characters_free/{}_16x16.png'
ADDON = 'modernexteriors-win/Modern_Exteriors_16x16/Character_Generator_Addons_16x16/{}_16x16{}.png'
OUT = 'assets/characters/{}_{}.png'
COLS, ROWS = 24, 8                          # righe 0-7 del foglio LimeZu
# (riga, prima colonna, quanti): ferma, respiro, camminata, seduta (a destra, a sinistra, di fronte), telefono, libro, seduta con il libro
FRAMES = [(0, 0, 4), (1, 0, 24), (2, 0, 24), (4, 0, 18), (6, 3, 6), (7, 0, 6), (5, 0, 6)]
PACK = 30

# Colori di ogni persona per parte. Con 'taglio' i capelli di quel colore valgono solo sopra la riga indicata.
SKIN = ['ffcbb0', 'f6ae9f', 'ffb893', 'f69784', 'e19b9b']
BASE = {
    'Adam': dict(hair=['687253', '5d6043', '5f694a', '959d58'], top=['805e8e', '9f74a8'], legs=['687253', '5d6043'], skin=SKIN, cut=21),
    'Alex': dict(hair=['8d7051', '8a6552', '957350', 'ba8d5e', '6f5446'], top=['a2394b', 'ae4a52', '6f494d', '5a444a'], legs=['787d93', '8091a5', '9da3b7', '8b8bab'], skin=SKIN),
    'Amelia': dict(hair=['8a6552', '957350', 'ba8d5e', '8d7051', '674d49'], top=['a85377', 'b95d72'], legs=['c78c59', 'b35e3f', 'ab4a36'], skin=['bf8b78', 'b57972', 'a77a67', 'aa5e56']),
    'Bob': dict(hair=['5d585f', '555157', '716b6e'], top=['565972', '6c6e85'], legs=[], skin=SKIN),
}
PALE, ROSE, TAN, BROWN, DARK = 'ffd2bb', 'f7bd9e', 'd99a72', 'a9694c', '7a4a3a'

# nome: (base, pelle, capelli, maglia, pantaloni, [accessori: nome o (nome, colore)])
PEOPLE = {
    # White Hat
    'npc_assistente': ('Amelia', PALE, '3f5fa8', 'e8edf5', '4a5a7a', []),
    'npc_cittadina': ('Amelia', ROSE, 'c8742f', '4f9d69', '6b5a4a', []),
    'npc_sportiva': ('Alex', TAN, '3a2a28', 'f08a24', '3c4a68', []),
    'npc_cittadino': ('Adam', BROWN, '2f2624', '3f86c9', 'c9b48a', []),
    'npc_pescatore': ('Bob', ROSE, 'b9b2a8', '5b7a52', None, [('Accessory_22_Scout_Snapback', '8a7a4a')]),
    'npc_guardia': ('Bob', DARK, '2a2224', '34507e', None, [('Accessory_28_Military_General_Hat', '35507c')]),
    'npc_studente': ('Amelia', DARK, '2b2022', 'd9b23a', '3b3f5c', []),
    'npc_bambino': ('Adam', ROSE, 'd9a441', 'd8433b', '3f5f9a', [('Accessory_22_Scout_Snapback', 'd8433b')]),
    'npc_venditrice': ('Alex', BROWN, '6b2f2a', '7c4aa0', 'd9cdb8', []),
    'npc_postino': ('Bob', TAN, '4a342a', '8a5a30', None, [('Accessory_22_Scout_Snapback', '8a5a30')]),    # corriere: con la divisa del pack era uguale a Mirtilla
    'npc_pompiera': ('Amelia', ROSE, '8a3f24', None, None, ['Outfit_Firefighter']),
    'npc_pompiere': ('Adam', TAN, '5a4a40', '5f7050', '4a4438', ['Outfit_Firefighter senza casco']),
    'npc_centralinista': ('Alex', PALE, 'e0b050', 'b23a3a', '3a4358', ['Outfit_Firefighter senza casco']),
    'npc_nonna': ('Amelia', ROSE, 'd8d4cf', '9a6fb0', '6a5a70', []),
    'npc_corridore': ('Alex', TAN, '1f1c22', 'e8d84a', '2f3a4a', []),
    'npc_giardiniere': ('Bob', BROWN, '3a2c26', '4f8a3a', None, [('Accessory_22_Scout_Snapback', 'c9b27a')]),
    'npc_bambina': ('Amelia', PALE, 'e8c65a', 'f07aa8', '5a6fb0', []),
    'npc_professore': ('Adam', PALE, '8a8580', '7a4a32', '3f3a38', []),
    'npc_turista': ('Bob', PALE, 'c98a4a', 'e86a4a', None, [('Accessory_22_Scout_Snapback', 'f2f0e6')]),
    # interni di White Hat: Centro Password, Accademia, Ufficio Protocolli
    'npc_wh_direttrice': ('Amelia', PALE, '5a3428', '3f78b8', '39445e', []),
    'npc_wh_fabbro': ('Bob', ROSE, 'a8623a', 'b5793f', None, []),
    'npc_wh_custode': ('Adam', BROWN, 'b8b4ae', '4f6f9a', '3d465e', [('Accessory_22_Scout_Snapback', '4f6f9a')]),
    'npc_wh_cliente': ('Alex', PALE, 'c9713a', 'f2c14e', '6a7f9c', []),
    'npc_wh_preside': ('Adam', ROSE, 'dcd8d2', '6f3b4a', '4a3f48', []),
    'npc_wh_bibliotecaria': ('Amelia', TAN, '3a2a2c', '7f9f6a', '6b5646', []),
    'npc_wh_allievo': ('Adam', PALE, '8a5230', '2f5f9f', 'b8a684', []),
    'npc_wh_allieva': ('Alex', DARK, '2b2226', 'e07a6a', '4f5a7a', []),
    'npc_wh_impiegata': ('Amelia', BROWN, '2e2428', 'd8a23a', '3f4a68', []),
    'npc_wh_smistatore': ('Bob', PALE, '6a4a38', '3f6fae', None, [('Accessory_22_Scout_Snapback', 'd8a23a')]),
    'npc_wh_signora': ('Amelia', PALE, 'cfc9c4', 'c06a8a', '6a5a6a', []),
    'npc_wh_spedizioniere': ('Alex', TAN, '5a3f30', '5f9f8a', '54493f', []),
    # Black Hat
    'npc_segnaposto': ('Adam', PALE, '35c2c9', '2b2d3f', '3b3f5c', []),
    'npc_sally': ('Amelia', PALE, '24262f', '2f8f8a', '2e3348', []),
    'npc_nadia': ('Amelia', TAN, 'd13f8f', '3a2f52', '20232f', []),
    'npc_barista': ('Bob', ROSE, 'a5522c', '7a3b3b', None, []),
    'npc_vera': ('Alex', PALE, '1e4a3c', 'dfeee6', '2b3a38', []),
    'npc_iris': ('Alex', DARK, '1f1c22', 'd8dde8', '4b4f66', []),
    'npc_club1': ('Alex', PALE, '8e5ad6', 'e0479e', '2a2c3a', []),
    'npc_club2': ('Adam', BROWN, 'e6e05a', '2f3a78', '23252f', []),
    'npc_club3': ('Amelia', ROSE, 'e7e2f0', '27c4a8', '35304a', []),
    'npc_club4': ('Bob', TAN, '2a2a33', 'b3392f', None, [('Accessory_25_Black_Cylinder', '6b4fa8')]),
    'npc_runner': ('Alex', TAN, '2b2b36', '2fb5d6', '1f2230', [('Accessory_22_Scout_Snapback', '2a2c3a')]),
    'npc_tecnico': ('Adam', ROSE, '5a3a28', '4b5a6e', '39404f', ['Accessory_20_Worker_Helmet']),
    'npc_fattorino': ('Adam', TAN, '23202a', 'e0b020', '2a2c38', [('Accessory_22_Scout_Snapback', 'e0b020')]),
    'npc_gamer': ('Alex', PALE, '3fd08a', '4a357a', '20222c', []),
    'npc_artista': ('Adam', DARK, 'e05a3a', '2fa8a0', '3a2a3a', []),
    'npc_musicista': ('Amelia', DARK, 'f0f0f5', 'a02f5f', '2a2b3c', []),
    'npc_guardianotte': ('Bob', PALE, '4a4a55', '2f3a5a', None, [('Accessory_28_Military_General_Hat', '2a3350')]),
    # interni di Black Hat
    'npc_bh_sistemista': ('Adam', PALE, '3a3f55', 'd98a2b', '2c3044', []),
    'npc_bh_manutentrice': ('Amelia', BROWN, '2a2028', '4a6a8a', '30364a', [('Accessory_20_Worker_Helmet', 'e0a030')]),
    'npc_bh_cliente1': ('Alex', ROSE, 'd94f7a', '3a4a7a', '22243a', []),
    'npc_bh_cliente2': ('Bob', TAN, '3b2a24', '3f7f6a', None, []),
    'npc_bh_cliente3': ('Adam', DARK, '1e1a20', 'c9c2e8', '3a3550', [('Accessory_22_Scout_Snapback', '4a3f8a')]),
    'npc_bh_cliente4': ('Alex', PALE, '4a2a5a', '9ae04a', '2c2a40', []),
    'npc_bh_dj': ('Adam', PALE, '4ff0d0', '1f1f2e', '2a2a3c', [('Accessory_22_Scout_Snapback', 'ff3fa0')]),
    'npc_bh_ballo1': ('Amelia', PALE, 'ff6ab0', '35d0e0', '2a2540', []),
    'npc_bh_ballo2': ('Alex', BROWN, 'f0e050', 'a040e0', '20222f', []),
    'npc_bh_ballo3': ('Adam', TAN, '3a6af0', 'f05050', '2a2c3a', []),
    'npc_bh_ballo4': ('Amelia', DARK, 'b060ff', 'f0f0f8', '35304a', []),
    'npc_bh_buttafuori': ('Bob', DARK, '18161c', '22222c', None, []),
    'npc_bh_paziente': ('Bob', PALE, 'd0c8c0', '9ab8c8', None, []),
    'npc_bh_assistente': ('Amelia', TAN, '5fe09a', '2e3f3a', '20282a', []),
    'npc_bh_archivista': ('Adam', ROSE, 'a8a4b0', '6a4fa0', '34304a', []),
    'npc_bh_visitatrice': ('Alex', TAN, '6a2f3a', 'e8d8f0', '4a4060', []),
    # Malware Groove
    'npc_superstite1': ('Amelia', TAN, '5a3b26', '6f7f45', '7a6248', []),
    'npc_superstite2': ('Adam', ROSE, 'a8662c', '8a5a35', '56604a', []),
    'npc_superstite3': ('Bob', DARK, '8f8a86', '7a6a4a', None, []),
    'npc_esploratrice': ('Alex', BROWN, '2f2220', 'c98a3a', '5a6448', [('Accessory_22_Scout_Snapback', '6c7753')]),
    'npc_meccanica': ('Amelia', PALE, 'c23f2f', None, None, [('Outfit_Soldier', '8a7a5a'), ('Accessory_20_Worker_Helmet', 'd8752a')]),
    'npc_ragazzo': ('Adam', TAN, '4a2f22', '4aa3a0', '5a5040', [('Accessory_22_Scout_Snapback', 'd8a13a')]),
    'npc_cuoca': ('Alex', ROSE, 'a03f2a', 'e6dcc4', '6a4a3a', []),
    'npc_boscaiolo': ('Bob', TAN, '7a3a20', 'b03a2a', None, []),
    'npc_erborista': ('Amelia', BROWN, '2a3a2a', '3f7a5a', '5a4a3a', []),
    'npc_bimbo': ('Adam', ROSE, 'c8a060', '7a9ad0', '6a5a4a', []),
    'npc_sentinella': ('Alex', TAN, '4a3a2a', '4a5a4a', '3a3a34', [('Accessory_20_Worker_Helmet', '5a6a5a')]),
    # interni di Malware Groove
    'npc_mg_pubblicitaria': ('Amelia', PALE, 'd8587a', 'e8c23a', '4a3f58', []),
    'npc_mg_custode': ('Bob', ROSE, 'c9c4bc', '6a7a8a', None, [('Accessory_22_Scout_Snapback', '5a6a7a')]),
    'npc_mg_sindaco': ('Adam', PALE, 'c4bdb2', '2f3a5a', '2a2e42', []),
    'npc_mg_segretaria': ('Alex', ROSE, '8a8088', '7a3a4a', '4a4048', []),
    'npc_mg_impiegato': ('Adam', TAN, '5a4030', '8a9a6a', '5a5a62', []),
    'npc_mg_responsabile': ('Bob', TAN, '8f9096', '5f6f4f', None, []),
    'npc_mg_elettricista': ('Amelia', DARK, '2a2226', 'e08a2a', '4a4a42', []),
    'npc_mg_radioamatore': ('Alex', BROWN, 'd8d0c0', '4a6a7a', '3f3a34', []),
    'npc_mg_tecnico': ('Adam', PALE, 'a8642a', '3f8a8a', '3a4048', []),
    'npc_mg_archivista': ('Amelia', TAN, '6a6a72', '8a6aa0', '54483f', []),
    'npc_mg_manovale': ('Bob', BROWN, '2a2220', '9a6a3a', None, [('Accessory_20_Worker_Helmet', 'd8b04a')]),
    # Red Hat
    'npc_soldato3': ('Adam', PALE, 'b08040', None, None, ['Outfit_Soldier']),
    'npc_soldato4': ('Alex', TAN, 'd9b060', None, None, [('Outfit_Soldier', 'a8946a'), ('Accessory_27_Soldier_Helmet', 'a8946a')]),
    'npc_soldato5': ('Bob', DARK, '2a2224', None, None, ['Outfit_Soldier', ('Accessory_22_Scout_Snapback', '55603f')]),
    'npc_soldato6': ('Amelia', PALE, 'b8452a', None, None, [('Outfit_Soldier', '6a7486')]),
    'npc_soldato7': ('Adam', BROWN, '2f2624', None, None, [('Outfit_Soldier', 'a8946a')]),
    'npc_soldato8': ('Alex', PALE, '24222c', None, None, [('Outfit_Soldier', '6a7486'), ('Accessory_27_Soldier_Helmet', '5a6478')]),
    'npc_soldato9': ('Bob', PALE, 'c8a468', None, None, [('Outfit_Soldier', '4f6b52'), ('Accessory_22_Scout_Snapback', 'a03a38')]),
    'npc_soldato10': ('Bob', TAN, '8a8580', None, None, ['Outfit_Soldier', ('Accessory_28_Military_General_Hat', '5d6b45')]),
    'npc_soldato11': ('Amelia', BROWN, '3a2a26', None, None, [('Outfit_Soldier', 'a8946a'), ('Accessory_22_Scout_Snapback', 'a8946a')]),
    'npc_pilota': ('Bob', PALE, '2a2a30', None, None, [('Outfit_Soldier', '4a6690'), ('Accessory_22_Scout_Snapback', '2f4a70')]),
    'npc_cadetta': ('Amelia', ROSE, '5a3a2a', None, None, [('Outfit_Soldier', '7f8f5c'), ('Accessory_22_Scout_Snapback', '6a7a4a')]),
    'npc_elettricista': ('Bob', DARK, '1f1c20', None, None, [('Outfit_Soldier', 'a08a4a'), ('Accessory_20_Worker_Helmet', 'f0f0f0')]),
    'npc_scienziata': ('Alex', BROWN, '2a2028', None, None, [('Outfit_Soldier', '8a98a8')]),
    'npc_cuoco': ('Bob', ROSE, '8a5a3a', None, None, [('Outfit_Soldier', 'c4bca4'), ('Accessory_22_Scout_Snapback', 'f2f2ee')]),
    'npc_soldato1': ('Bob', TAN, '3a2c26', None, None, ['Outfit_Soldier', 'Accessory_27_Soldier_Helmet']),
    'npc_soldato2': ('Amelia', DARK, '2a2022', None, None, ['Outfit_Soldier']),
    'npc_generale': ('Bob', ROSE, 'c9c4bd', None, None, ['Outfit_Military_General', 'Accessory_28_Military_General_Hat']),
    'npc_analista': ('Alex', PALE, 'e0b050', 'b23a3a', '3a4358', []),
    'npc_medico': ('Amelia', BROWN, '3b2a26', None, None, [('Outfit_Soldier', 'b8c4b0')]),
    'npc_infermiera': ('Amelia', PALE, 'a5522c', None, None, [('Outfit_Soldier', '7fa8a4'), ('Accessory_22_Scout_Snapback', 'e8eeee')]),
    'npc_infermiera2': ('Alex', DARK, '241c22', None, None, [('Outfit_Soldier', '8a86b0')]),
    'npc_infermiera3': ('Amelia', ROSE, 'e2b85a', None, None, [('Outfit_Soldier', '86ad8c')]),
    'npc_accettazione': ('Adam', TAN, '6a3f28', None, None, [('Outfit_Soldier', '5f7a9c')]),
    'npc_dottore': ('Adam', DARK, '2a2224', None, None, [('Outfit_Soldier', 'c2ccd2')]),
    'npc_forense': ('Alex', ROSE, '6f4fb8', None, None, [('Outfit_Soldier', '6f6a96')]),
    'npc_ricercatore': ('Bob', TAN, 'c8552f', None, None, [('Outfit_Soldier', '4f8078')]),
    'npc_tirocinante': ('Amelia', DARK, '3a2a3a', None, None, [('Outfit_Soldier', 'a89a50'), ('Accessory_27_Soldier_Helmet', '8a8446')]),
    'npc_hq_comandante': ('Amelia', PALE, '2c2a36', None, None, [('Outfit_Military_General', '46588c')]),
    'npc_hq_piantone': ('Adam', BROWN, '2a2224', None, None, [('Outfit_Soldier', '5f7096'), ('Accessory_27_Soldier_Helmet', '5f7096')]),
    'npc_hq_tenente': ('Bob', DARK, '2a2224', None, None, [('Outfit_Soldier', '6a6f8c'), ('Accessory_28_Military_General_Hat', 'b03a34')]),
    'npc_hq_operatrice': ('Alex', TAN, '8a3a2a', None, None, [('Outfit_Soldier', '54688c')]),
    'npc_hq_radio': ('Adam', ROSE, 'd8a050', None, None, [('Outfit_Soldier', '6e7a4e'), ('Accessory_27_Soldier_Helmet', '5d6b45')]),
    'npc_hq_impiegato': ('Bob', PALE, '6a4a34', None, None, [('Outfit_Soldier', '8c9cb4')]),
    'npc_hq_archivista': ('Amelia', BROWN, '8d8a94', None, None, [('Outfit_Soldier', 'a87e48')]),
    'npc_operaio': ('Adam', ROSE, '4a3a30', None, None, [('Outfit_Soldier', '6a7486'), 'Accessory_20_Worker_Helmet']),
    # personaggi della storia (docs/storia.md)
    'npc_claudio': ('Adam', ROSE, '3a2a22', 'eef2f6', '46506a', []),
    'npc_alessandro': ('Bob', TAN, '2a2226', 'e2ecf2', None, []),
    'npc_valerio': ('Adam', PALE, '7a5232', 'f4f1e6', '3a4a44', []),
    'npc_trevor': ('Bob', ROSE, '6b5a4c', 'd8d2c0', None, []),
    'npc_michael': ('Bob', PALE, '26222a', '34405e', None, []),
    'npc_franklin': ('Adam', DARK, '1a171c', 'f0f2f5', '3f6a4a', []),
    'npc_joel': ('Adam', TAN, '5a4a40', '5f7050', '4a4438', []),
    'npc_ellie': ('Amelia', PALE, '9a4a28', '8a3a3a', '4a5a78', []),
    'npc_price': ('Bob', ROSE, '7a5a3c', None, None, [('Outfit_Soldier', '9a9468'), ('Accessory_22_Scout_Snapback', '8a8458')]),
    'npc_ghost': ('Adam', 'dfe3ea', '1c1d26', None, None, [('Outfit_Soldier', '3c4254'), ('Accessory_27_Soldier_Helmet', '2f3444')]),     # passamontagna chiaro
    'npc_gaz': ('Adam', DARK, '1f1a1c', None, None, [('Outfit_Soldier', '7486a0'), ('Accessory_22_Scout_Snapback', '3f5478')]),
    'npc_mason': ('Bob', PALE, '3a2a24', None, None, [('Outfit_Soldier', '5a5248')]),
    'npc_soap': ('Adam', ROSE, '4a3020', None, None, [('Outfit_Soldier', '5f8a5a')]),
    'npc_rh_analista': ('Alex', PALE, 'e0b050', None, None, [('Outfit_Soldier', 'a0585a')]),
    'npc_rh_veterana': ('Amelia', ROSE, 'dcd8d2', None, None, [('Outfit_Soldier', '7a6a7e')]),
    'npc_rh_recluta': ('Alex', TAN, '1f1c22', None, None, [('Outfit_Soldier', 'b09a62'), ('Accessory_27_Soldier_Helmet', '9a8856')]),
}

rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
lum = lambda c: 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]


def shade(color, k):
    """Colore più chiaro (verso il bianco) o più scuro (verso il viola dei contorni) con rapporto di luce k."""
    if k <= 1:
        return tuple(round(c * k + o * (1 - k) * 0.35) for c, o in zip(color, (58, 58, 80)))
    return tuple(round(c + (255 - c) * min(1, (k - 1) * 0.9)) for c in color)


def ramp(sources, target):
    """Dai colori di una parte a quelli nuovi, conservando luci e ombre."""
    cols = [rgb(s) for s in sources]
    mid = sum(map(lum, cols)) / len(cols)
    return {c: shade(rgb(target), lum(c) / mid) for c in cols}


def addon(name):
    if name.endswith(' senza casco'):                     # solo la divisa: via la testa di ogni fotogramma
        im = addon(name.removesuffix(' senza casco'))
        for y in range(0, im.height, 32): im.paste((0, 0, 0, 0), (0, y, im.width, y + 21))
        return im
    for suffix in ('', '_1'):
        try:
            return Image.open(ADDON.format(name, suffix)).convert('RGBA')
        except FileNotFoundError:
            pass
    raise SystemExit(f'manca {name}: copia i pack originali dalla cartella condivisa')


def tint(im, color):
    """Accessorio ricolorato, senza toccare i contorni."""
    px, ramps = im.load(), {}
    used = {px[x, y][:3] for y in range(im.height) for x in range(im.width) if px[x, y][3]}
    fill = [c for c in used if lum(c) > 72]
    mid = sum(map(lum, fill)) / len(fill)
    ramps = {c: shade(rgb(color), lum(c) / mid) for c in fill}
    for y in range(im.height):
        for x in range(im.width):
            p = px[x, y]
            if p[3] and p[:3] in ramps:
                px[x, y] = (*ramps[p[:3]], p[3])
    return im


def person(base, skin, hair, top, legs, extras):
    b = BASE[base]
    src = Image.open(FREE.format(base)).convert('RGBA').crop((0, 0, COLS * 16, ROWS * 32))
    head = {**ramp(b['skin'], skin), **ramp(b['hair'], hair)}
    body = {**ramp(b['skin'], skin), **({} if b.get('cut') else ramp(b['hair'], hair))}
    for part, color in (('top', top), ('legs', legs)):
        if color and b[part]:
            body.update(ramp(b[part], color))
    src.paste(src.crop((0, 160, 192, 192)), (0, 128))     # la seduta di Modern Interiors free e' una riga piu' in basso
    px = src.load()
    for y in range(src.height):
        table = {**body, **head} if y % 32 < b.get('cut', 32) else body
        for x in range(src.width):
            p = px[x, y]
            if p[3] and p[:3] in table:
                px[x, y] = (*table[p[:3]], p[3])
    for e in extras:
        layer = tint(addon(e[0]), e[1]) if isinstance(e, tuple) else addon(e)
        src.alpha_composite(layer.crop((0, 0, src.width, src.height)))
    return pack(poses(src))


def poses(src):
    """Aggiunge al foglio (16 px) la seduta di fronte (anche con il libro) e la lettura, ricavate dal respiro di fronte."""
    book = Image.open(OUT.format('scout1', 32)).convert('RGBA').crop((14 * 32, 7 * 64, 20 * 32, 8 * 64)).resize((96, 32), Image.NEAREST)
    for i in range(6):
        f = src.crop(((18 + i) * 16, 32, (19 + i) * 16, 64))
        sit = Image.new('RGBA', (16, 32))
        sit.paste(f.crop((0, 0, 16, 27)), (0, 1)); sit.paste(f.crop((0, 28, 16, 32)), (0, 28))      # gambe piu' corte
        src.paste(sit, ((12 + i) * 16, 128))
        sit.alpha_composite(book.crop((i * 16, 0, i * 16 + 16, 31)), (0, 1))
        src.paste(sit, (i * 16, 160))
        f.alpha_composite(book.crop((i * 16, 0, i * 16 + 16, 32)))
        src.paste(f, (i * 16, 224))
    return src


def pack(src):
    cells = [(c, r) for r, c0, n in FRAMES for c in range(c0, c0 + n)]
    out = Image.new('RGBA', (PACK * 16, -(-len(cells) // PACK) * 32))
    for i, (c, r) in enumerate(cells):
        out.paste(src.crop((c * 16, r * 32, c * 16 + 16, r * 32 + 32)), (i % PACK * 16, i // PACK * 32))
    return out


def main():
    sheets = {n: person(*p) for n, p in PEOPLE.items()}
    # Mirtilla: le stesse immagini di postman2, solo con i fotogrammi degli NPC
    full = Image.open(OUT.format('postman2', 32)).convert('RGBA')
    sheets['npc_mirtilla'] = pack(poses(full.resize((full.width // 2, full.height // 2), Image.NEAREST).crop((0, 0, COLS * 16, ROWS * 32))))
    for n, im in sheets.items():
        for size in (48, 32):
            k = size // 16
            im.resize((im.width * k, im.height * k), Image.NEAREST).save(OUT.format(n, size), optimize=True)
    if len(sys.argv) > 1:
        o = Image.new('RGB', (8 * 210, -(-len(sheets) // 8) * 108), (96, 120, 96))
        for i, im in enumerate(sheets.values()):
            for j, (c, r) in enumerate(((3, 0), (11, 2), (17, 2), (24, 2))):
                f = im.crop((c * 16, r * 32, c * 16 + 16, r * 32 + 32)).resize((48, 96), Image.NEAREST)
                o.paste(f, (i % 8 * 210 + j * 50, i // 8 * 108 + 6), f)
        o.save(sys.argv[1])
    print(f'{len(sheets)} personaggi in assets/characters/')


if __name__ == '__main__':
    main()
