#!/usr/bin/env python3
"""Genera l'interno dell'edificio centrale di Red Hat (house_rh_hq), la base operativa: ingresso con il banco del piantone,
sala operativa con la parete di schermi e il tavolo tattico, ufficio della comandante, riunioni, scrivanie.

Arredi disegnati da noi (hq_art.py); pareti e zerbino: Modern Interiors free, ricolorate.
Scrive maps/house_rh_hq.tmx e .tmj, assets/tilesets/house_rh_hq_props.png e maps/tilesets/house_rh_hq_props.tsx.
Dopo la prima generazione la fonte e' il .tmx: senza --force non lo sovrascrive (con --force ne salva prima una copia .bak).
Uso: python3 tools/gen_house_rh_hq.py [--force]
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
import hq_art as art
from gen_redhat_interiors import T, Room, low_tile, rb, tinted

WALL = (.62, .70, .90)


def floors(r):
    def slab(a, light, seam, big=True):
        return lambda x, y: low_tile(lambda d: (d.rectangle((0, 0, 15, 15), fill=a), d.line((0, 0, 15, 0), fill=light if not big or y % 2 == 0 else a),
                                                d.line((0, 15, 15, 15), fill=seam) if not big or y % 2 else None, d.line((15, 0, 15, 15), fill=seam) if not big or x % 2 else None))
    hall = slab('#b3bccd', '#c0c8d8', '#9ca6ba')
    ops = slab('#46547a', '#506088', '#3b4868', False)
    def carpet(a, b):                                                      # moquette a riquadri, trama incrociata
        def tile(x, y):
            c, k = (a, b) if (x + y) % 2 else (b, a)
            return low_tile(lambda d: (d.rectangle((0, 0, 15, 15), fill=c), [d.line(((i, 2, i, 13) if (x + y) % 2 else (2, i, 13, i)), fill=k) for i in range(3, 15, 4)]))
        return tile
    desks, meet = carpet('#8493b2', '#8b9ab8'), carpet('#6f7fa6', '#7686ac')
    def plank(x, y):
        def draw(d):
            for k in range(4):
                c = ('#9a6a4a', '#935f41', '#a07050', '#8f5e42')[(k + y * 3 + x // 2) % 4]
                d.rectangle((0, k * 4, 15, k * 4 + 3), fill=c); d.line((0, k * 4 + 3, 15, k * 4 + 3), fill='#7a4d36')
                if (x + k + y) % 3 == 0: d.line((k * 5 % 16, k * 4, k * 5 % 16, k * 4 + 2), fill='#7a4d36')
        return low_tile(draw)
    r.floor(lambda x, y: plank(x, y) if x <= 9 and y <= 9 else ops(x, y) if y <= 9 else desks(x, y) if x >= 17 and y >= 12 else meet(x, y) if x <= 7 and y >= 11 else hall(x, y))
    def strip(x0, y0, x1, y1, c): r.paint('floor', round(x0 * T), round(y0 * T), Image.new('RGBA', (round((x1 - x0) * T), round((y1 - y0) * T)), c))
    # bordi: filo ambra attorno alla sala operativa, soglie tra una zona e l'altra
    strip(10, 10 - 9 / T, 31, 10 - 3 / T, '#f2ae38'); strip(10, 10 - 3 / T, 31, 10, '#26324e')
    strip(1, 10 - 6 / T, 10, 10, '#633f30'); strip(17 - 6 / T, 12, 17, 19, '#5f6d8e'); strip(17, 12 - 6 / T, 31, 12, '#5f6d8e')
    strip(8, 11, 8 + 6 / T, 19, '#53618a'); strip(1, 11 - 6 / T, 8, 11, '#53618a')
    r.shade(4)


def rug(w, h, a, b, line):
    im = Image.new('RGBA', (w, h)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, w - 1, h - 1), fill=b); d.rectangle((1, 1, w - 2, h - 2), fill=a); d.rectangle((4, 4, w - 5, h - 5), outline=line)
    for y in range(0, h, 2): d.point([(0, y), (w - 1, y)], fill=line)
    return im.resize((w * 3, h * 3), Image.NEAREST)


def hq():
    r = Room('house_rh_hq', 32, 20, 'Base operativa', lambda im: tinted(im, WALL), wall_h=4)
    floors(r)
    # fascia ambra e zoccolo scuro sulla parete di fondo
    for y, h, c in ((4 * T - 30, 30, '#34436a'), (4 * T - 33, 3, '#f2ae38'), (4 * T - 36, 3, '#3a3a50')): r.paint('walls', T, y, Image.new('RGBA', (30 * T, h), c))

    def flat(im, x, y, top, side=6):
        """Mobile basso e largo, con il centro in x e la base in y: tutto sotto i personaggi, collisione dal `top` in px del disegno."""
        r.put(im, x, y, low=4); x0, _, x1, y1 = im.getbbox()
        px, py = round(x * T - im.width / 2) // 3 * 3, round(y * T) - im.height
        r.wall(px + x0 + side // 2, py + top, x1 - x0 - side, y1 - top - 3)

    def back(im, x, y):
        """Mobile contro la parete di fondo: tutto sotto i personaggi, collisione dalla parete."""
        flat(im, x, y, 4 * T - (round(y * T) - im.height))

    # ufficio della comandante
    r.paint('rugs', round(2.1 * T), round(5.7 * T), rug(80, 46, '#9a3038', '#6e2230', '#e0a050'))
    r.hang(art.medals(), 2.2, .75); r.hang(art.window(), 5.1, 1.1)
    back(art.trophy_case(), 2.65, 5); back(art.flag(), 8.35, 5)
    r.put(art.throne(), 4.7, 7.1, low=2, hit=(54, 24)); r.put(art.commander_desk(), 4.7, 8.2, low=1, hit=45)
    r.put(art.ficus(), 1.6, 9, hit=(33, 27))
    r.put(art.partition(6), 4, 10, low=1); r.wall(T, 10 * T - 27, 6 * T, 24)
    # parete tra ufficio e sala operativa: si passa in basso
    n = 7
    cap = Image.new('RGBA', (30, n * T), '#3a3a50'); cap.paste('#fafafa', (3, 0, 27, n * T - 3)); r.paint('above', 9 * T + 9, 0, cap)
    face, low = tinted(rb(8, 17), WALL).crop((9, 18, 33, T)), tinted(rb(8, 18), WALL).crop((9, 0, 33, T))
    end = Image.new('RGBA', (30, 78), '#3a3a50'); end.paste(face, (3, 0)); end.paste(low, (3, 30))
    r.paint('furniture', 9 * T + 9, n * T, end); r.wall(9 * T + 9, 4 * T, 30, (n - 4) * T + 72)

    # sala operativa: schermi (animati), banco di comando, tavolo tattico
    def show(im, name, x):
        r.hang(im, x, 1, 'above')
        r.extras.append(('objects', dict(name=name, type='anim', x=x * T, y=T, width=im.width, height=im.height), dict(kind='neon')))
    show(art.net_screen(), 'net_screen', 11); show(art.village_map(), 'village_map', 15); show(art.log_screen(), 'log_screen', 22)
    back(art.console_bank(), 18.5, 5.4)
    r.hang(art.zone_clocks(), 28, .4)
    back(art.radio_rack(), 27, 5.2); back(art.gear_rack(), 29.5, 5.2)
    r.put(art.ficus(), 10.75, 5.4, low=3, hit=(33, 60)); r.put(art.drone_case(), 28.6, 9, hit=48)
    flat(art.tactical_table(), 18.5, 9.1, 36)

    # ingresso
    r.paint('floor', round(12 * T - 120), 14 * T - 9, art.emblem())
    r.put(art.guard_desk(), 12, 12.75, hit=36)          # abbastanza vicino da parlarci da davanti (REACH)
    r.put(art.ficus(), 8.75, 18.9, hit=(33, 27)); r.put(art.ficus(), 16.3, 18.9, hit=(33, 27))

    # riunioni: lavagna dei turni, tavolo con quattro posti
    r.put(art.shift_board(), 4, 13.25, low=2, hit=(174, 18))
    r.paint('rugs', round(1.55 * T), 14 * T, rug(84, 70, '#46578a', '#26324e', '#8a9ac8'))
    flat(art.meeting_table(), 4.3, 18, 21)
    for x, dir in ((2.25, 'right'), (6.35, 'left')):
        for y in (16, 17.4):
            r.put(art.side_chair(dir == 'left'), x, y, low=2, hit=(36, 18)); r.seat(x + (.08 if dir == 'right' else -.08), y - .1, dir)

    # scrivanie
    r.put(art.desk_twin(), 19.3, 14, hit=45); r.put(art.office_chair(), 19.2, 14.85, low=2, hit=(36, 24))
    r.put(art.log_station(), 24, 14, hit=45); r.put(art.office_chair(), 25.1, 14.95, low=2, hit=(36, 24))
    for x, im, dx in ((19.3, art.desk_back(), -.1), (24, art.desk_plant(), .2)):
        r.put(art.office_chair(), x + dx, 17, low=2, hit=(36, 24)); r.put(im, x, 18, hit=45); r.seat(x + dx, 16.96)
    r.put(art.archive(), 29.4, 14, hit=45); r.put(art.copier(), 29.9, 16.4, hit=42); r.put(art.coffee_cart(), 29.9, 18.8, hit=39)
    r.way_out(11)

    def sign(id, x, y, text): r.extras.append(('interactive', dict(name=id, type='sign', x=round(x * T), y=round(y * T), point=True), dict(id=id, text=text)))
    sign('hq_shift_board', 4, 13.45, 'Turni della settimana. Sorveglianza 24 ore su 24: gli attacchi arrivano spesso di notte e nei festivi, quando pensano che non guardi nessuno.')
    sign('hq_incident_plan', 18.5, 9.3, 'Piano di risposta agli incidenti: 1. prepararsi; 2. scoprire; 3. contenere; 4. eliminare; 5. ripristinare; 6. imparare da quello che è successo.')
    sign('hq_log_station', 24, 14.3, 'Postazione dei registri. Ogni accesso lascia una riga: chi, quando, da dove. Nessuno le cancella, nemmeno la comandante.')

    r.npc('Caporale Leoni', 12, 11.9, sprite='npc_hq_piantone', gender='m', dir='down', story=True,
          lines='Alt! Nome e motivo della visita. Va bene, puoi passare.|Il badge si porta sempre in vista. Se qualcuno ti chiede di tenergli aperta la porta, mandalo da me.')
    r.npc('Capitana Valli', 7.6, 7, sprite='npc_hq_comandante', gender='f', dir='down', story=True, wander=800, sit=False,
          lines='Benvenuto alla base operativa. Da qui coordiniamo la difesa di tutto il villaggio.|Durante un incidente ognuno sa già cosa fare. Il piano si scrive prima, non mentre brucia tutto.')
    r.npc('Tenente Costa', 22.6, 8.6, sprite='npc_hq_tenente', gender='m', dir='left', story=True, wander=800, sit=False,
          lines='Sul tavolo c’è tutto il villaggio. La bandierina rossa è il deposito server: il punto da proteggere per primo.|Se un computer è infetto, prima lo isoliamo dalla rete. Poi cerchiamo da dove è entrato l’attacco.')
    r.npc('Vittoria', 14.5, 7, sprite='npc_hq_operatrice', gender='f', dir='up', hp=3, wander=800, sit=False,
          lines='Controllo gli schermi: verde tutto bene, rosso guai.|Mille avvisi al giorno, quasi tutti falsi allarmi. Il lavoro è riconoscere quello vero.',
          angry='Ehi! Questo lo segno come incidente!', tip='Un accesso alle tre di notte da un altro Paese merita sempre un controllo.')
    r.npc('Mirko', 26.4, 11, sprite='npc_hq_radio', gender='m', dir='down', hp=3, wander=900, sit=False,
          lines='Le radio funzionano anche se la rete cade. Un piano B serve sempre.|Per le cose importanti usiamo parole d’ordine: chi non le sa, non è dei nostri.',
          angry='Mayday, mayday! Sono sotto attacco!', tip='Se un collega ti scrive una richiesta strana, richiamalo a un numero che conosci già.')
    r.npc('Pietro', 21.7, 15.4, sprite='npc_hq_impiegato', gender='m', dir='down', hp=3, wander=900,
          lines='Scrivo i rapporti: cosa è successo, quando, cosa abbiamo fatto. Senza accuse, solo fatti.|Quando mi alzo blocco lo schermo. Qui dentro è la prima regola.',
          angry='E ora chi lo compila, il modulo?', tip='Dopo un incidente scrivi tutto subito: la memoria inganna.')
    r.npc('Selma', 27, 15.6, sprite='npc_hq_archivista', gender='f', dir='left', hp=3, wander=900, sit=False,
          lines='In archivio teniamo i registri per un anno. Certi attacchi si scoprono dopo mesi.|I documenti con dati personali non vanno nel cestino: prima passano dal tritacarte.',
          angry='Shhh! E giù le mani!', tip='Prima di buttare un foglio, controlla che non ci siano nomi, codici o password.')
    return r


if __name__ == '__main__':
    hq().write('--force' in sys.argv)
