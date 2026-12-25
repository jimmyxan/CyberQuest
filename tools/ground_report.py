#!/usr/bin/env python3
"""Confronto dei terreni di Red Hat: rigenera le varianti, fa le anteprime e i controlli automatici.

Scrive doc/anteprime-terreni/ (immagini + README.md). Uso: python3 tools/ground_report.py   Richiede Pillow.
Controlli:
  - scala dei pixel: le texture di terreno devono essere a 48 native (nessun pixel a blocchi 2x2/3x3);
    elenca anche i pezzi della mappa ingranditi apposta (blindati, rovine...) con la loro taglia rispetto al personaggio;
  - giunture: quanto si vede il bordo tra due tile uguali affiancate (1 = invisibile);
  - leggibilita' delle strade: differenza di luminosita' tra terreno e asfalto;
  - coerenza col resto: saturazione e luminosita' del terreno rispetto alla media dei pezzi Modern Exteriors;
  - check_map.py sulla variante.
"""
import json, subprocess, sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageStat

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
import gen_redhat_map as G

OUT = ROOT / 'doc/anteprime-terreni'
T, P = 48, G.PAD
FLIPS = 0xE0000000
PLAYER = ROOT / 'tools/preview/player.png'          # Scout 48x96, fotogramma fermo verso il basso: riga 1, colonna 18
VIEWS = {'centro': (14, 28), 'benzinaio': (-9, 52), 'eliporto': (42, 8), 'rovine': (-10, 68)}   # centro della vista, in tile del campo
VIEW_W, VIEW_H = 27, 15                              # visuale 1280x720 a zoom 1 (~27x15 tile)
CHAR_TILES = 66 / 48                                 # altezza della figura del personaggio in tile


def load_map(path):
    m = json.loads(path.read_text())
    sheets = [(ts['firstgid'], ts['columns'], Image.open((path.parent / ts['image']).resolve()).convert('RGBA'))
              for ts in m['tilesets']]
    cache = {}

    def tile(g):
        if g not in cache:
            base = g & ~FLIPS
            fg, cols, im = max((s for s in sheets if s[0] <= base), key=lambda s: s[0])
            i = base - fg
            t = im.crop(((i % cols) * T, (i // cols) * T, (i % cols + 1) * T, (i // cols + 1) * T))
            if g & 0x80000000: t = t.transpose(Image.FLIP_LEFT_RIGHT)
            if g & 0x40000000: t = t.transpose(Image.FLIP_TOP_BOTTOM)
            cache[g] = t
        return cache[g]
    return m, tile


def render_view(path, cx, cy, vw=VIEW_W, vh=VIEW_H, whole=False):
    m, tile = load_map(path)
    W = m['width']
    if whole: vw, vh = W, m['height']
    x0, y0 = (0, 0) if whole else (cx + P - vw // 2, cy + P - vh // 2)
    VIEW_W, VIEW_H = vw, vh
    img = Image.new('RGBA', (VIEW_W * T, VIEW_H * T), 'black')
    player = Image.open(PLAYER).convert('RGBA').crop((18 * T, 2 * T, 19 * T, 4 * T))
    for L in m['layers']:
        if L['type'] != 'tilelayer': continue
        if L['name'] == 'above':                    # il personaggio sta tra decor e above
            img.alpha_composite(player, ((VIEW_W // 2) * T, (VIEW_H // 2 - 1) * T))
        for y in range(y0, y0 + VIEW_H):
            for x in range(x0, x0 + VIEW_W):
                g = L['data'][y * W + x] if 0 <= x < W and 0 <= y < m['height'] else 0
                if g: img.alpha_composite(tile(g), ((x - x0) * T, (y - y0) * T))
    return img


def pixel_scale(im):
    """Fattore d'ingrandimento della pixel art (1 = nativa): il piu' grande k con tutti i blocchi kxk uniformi."""
    w, h = im.size
    for k in (3, 2):
        if w % k or h % k: continue
        small = im.resize((w // k, h // k), Image.NEAREST).resize((w, h), Image.NEAREST)
        if not ImageChops.difference(im, small).getbbox():
            return k
    return 1


def seam_ratio(t):
    """Bordo destro/sinistro e alto/basso di una texture (anche un motivo NxN) rispetto ai salti interni."""
    rgb, (w, h) = t.convert('RGB'), t.size
    d = lambda a, b: sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3
    col = lambda i: rgb.crop((i, 0, i + 1, h)); row = lambda i: rgb.crop((0, i, w, i + 1))
    inner = sum(d(col(i), col(i + 1)) for i in range(w - 1)) / (w - 1)
    return (d(col(w - 1), col(0)) + d(row(h - 1), row(0))) / 2 / max(inner, 1e-6)


def stats(im):
    """Luminosita' (0-255) e saturazione (0-255) medie dei pixel opachi."""
    rgb, a = im.convert('RGB'), im.getchannel('A')
    mask = a.point(lambda v: 255 if v > 200 else 0)
    if not mask.getbbox(): return None
    return ImageStat.Stat(rgb.convert('L'), mask).mean[0], ImageStat.Stat(rgb.convert('HSV').getchannel('S'), mask).mean[0]


def ground_tiles(name, where):
    """Le texture di un terreno come immagini: riempimento (un motivo intero se `grid`) e zone di terra."""
    full = {k: Image.open(G.TILESETS_IMG / f'{k}.png').convert('RGBA') for k in G.FULL_SHEETS}
    atlas = Image.open(G.TILESETS_IMG / 'redhat_props.png').convert('RGBA')
    g = G.GROUNDS[name]

    def img(t, grade=g.get('grade')):
        t = G.graded(t, grade)
        if t[0] == 'piece':
            c, r = where[t[1]][:2]; return atlas.crop((c * T, r * T, (c + 1) * T, (r + 1) * T))
        s, c, r = t
        return full[s].crop((c * T, r * T, (c + 1) * T, (r + 1) * T))
    fills = [img(t) for t, _ in g['fill']]
    if 'grid' in g:
        n = g['grid']; motif = Image.new('RGBA', (n * T, n * T))
        for k, f in enumerate(fills): motif.paste(f, ((k % n) * T, (k // n) * T))
        fills = [motif]
    zone = img(('piece', g['zone_tex'])) if 'zone_tex' in g else \
        img(G.DIRT[(1, 1)]) if g['zone'] == 'me_dirt' else img(g['zone'], g.get('zone_grade', g.get('grade')))
    return fills, zone


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for f in OUT.glob('*.png'): f.unlink()
    maps = {}
    for name in G.GROUNDS:                                   # tutte come varianti: la mappa principale non si tocca
        subprocess.run([sys.executable, str(ROOT / 'tools/gen_redhat_map.py'), '--ground', name], check=True,
                       stdout=subprocess.DEVNULL)
        maps[name] = ROOT / f'maps/varianti/redhat_{name}.tmj'

    # riferimenti: asfalto, cemento del piazzale, media dei pezzi Modern Exteriors nell'atlante
    city = Image.open(G.TILESETS_IMG / 'me_city_terrains.png').convert('RGBA')
    asphalt = city.crop((G.ASPHALT[1] * T, G.ASPHALT[2] * T, (G.ASPHALT[1] + 1) * T, (G.ASPHALT[2] + 1) * T))
    L_asph = stats(asphalt)[0]
    rgb_mean = lambda im: ImageStat.Stat(im.convert('RGB'), im.getchannel('A').point(lambda v: 255 if v > 200 else 0)).mean
    A_rgb = rgb_mean(asphalt)
    me_pieces = [n for n, s in G.PIECES.items() if s[0] in G.SINGLES]
    me_stats = [stats(Image.open(G.PACK / G.SINGLES[G.PIECES[n][0]].format(G.PIECES[n][1])).convert('RGBA'))
                for n in me_pieces]
    me_stats = [s for s in me_stats if s]
    L_me = sum(s[0] for s in me_stats) / len(me_stats); S_me = sum(s[1] for s in me_stats) / len(me_stats)

    where, _ = G.build_atlas()                  # stesso atlante appena scritto dal generatore
    me_grid = 3                                 # i pezzi Modern Exteriors sono pixel art 16 ingrandita 3x
    rows = []
    for name, path in maps.items():
        fills, zone = ground_tiles(name, where)
        scales = {pixel_scale(t) for t in fills + [zone]}
        f_rgb = [sum(c) / len(fills) for c in zip(*[rgb_mean(t) for t in fills])]
        dC = sum((a - b) ** 2 for a, b in zip(f_rgb, A_rgb)) ** .5       # distanza di colore dall'asfalto
        seam = max(seam_ratio(t) for t in fills)
        L, S = (sum(v) / len(v) for v in zip(*[stats(t) for t in fills]))
        chk = subprocess.run([sys.executable, str(ROOT / 'tools/check_map.py'), str(path)], capture_output=True, text=True)
        warn = []
        if scales != {me_grid}: warn.append('pixel di grandezza diversa dal resto')
        if seam > 2.2: warn.append('giunti delle lastre (voluti)' if 'grid' in G.GROUNDS[name] else 'giunture visibili')
        if dC < 25: warn.append('strade poco leggibili')
        if chk.returncode: warn.append('check_map fallito')
        rows.append(dict(name=name, desc=G.GROUNDS[name]['desc'], scale=f'{pixel_scale(fills[0])}/{pixel_scale(zone)}',
                         seam=seam, dL=L - L_asph, dC=dC,
                         L=L, S=S, chk='OK' if chk.returncode == 0 else 'ERRORI', warn=warn))
        for v, (cx, cy) in VIEWS.items():
            render_view(path, cx, cy).convert('RGB').save(OUT / f'{name}_{v}.png')
        print(f'{name}: fatto')

    # fogli di confronto: per ogni vista tutte le varianti affiancate (meta' grandezza)
    tw, th = VIEW_W * T // 2, VIEW_H * T // 2
    for v in VIEWS:
        n = len(maps); cols = 2
        sheet = Image.new('RGB', (cols * tw + 8, ((n + 1) // 2) * (th + 30)), (15, 15, 15))
        d = ImageDraw.Draw(sheet)
        for k, name in enumerate(maps):
            x, y = (k % cols) * (tw + 8), (k // cols) * (th + 30)
            sheet.paste(Image.open(OUT / f'{name}_{v}.png').resize((tw, th), Image.LANCZOS), (x, y + 30))
            d.text((x + 6, y + 6), f'{k + 1}. {name}: {G.GROUNDS[name]["desc"]}', fill='white', font_size=18)
        sheet.save(OUT / f'confronto_{v}.png')

    # mappa intera di ogni variante, rimpicciolita: per giudicare l'atmosfera generale
    small = {n: render_view(p, 0, 0, whole=True).convert('RGB') for n, p in maps.items()}
    small = {n: im.resize((im.size[0] // 6, im.size[1] // 6), Image.LANCZOS) for n, im in small.items()}
    sw, sh = next(iter(small.values())).size
    sheet = Image.new('RGB', (3 * (sw + 8), 2 * (sh + 30)), (15, 15, 15)); d = ImageDraw.Draw(sheet)
    for k, (n, im) in enumerate(small.items()):
        x, y = (k % 3) * (sw + 8), (k // 3) * (sh + 30)
        sheet.paste(im, (x, y + 30)); d.text((x + 6, y + 6), f'{k + 1}. {n}', fill='white', font_size=18)
    sheet.save(OUT / 'confronto_mappa_intera.png')

    # pezzi ingranditi apposta: verifica che siano davvero 2x e che la taglia torni col personaggio
    upscaled = []
    for n, s in G.PIECES.items():
        if s[0] in ('ga', 'cp') and len(s) == 7:
            im = Image.open((G.GREEN if s[0] == 'ga' else G.CYBER) / s[1]).convert('RGBA')
            im = im.crop((s[2] * T, s[3] * T, (s[2] + s[4]) * T, (s[3] + s[5]) * T)).resize((s[4] * T * s[6], s[5] * T * s[6]), Image.NEAREST)
            bb = im.getbbox()
            upscaled.append((n, pixel_scale(im), (bb[2] - bb[0]) / T, (bb[3] - bb[1]) / T))

    md = ['# Anteprime dei terreni di Red Hat', '',
          'Generato da `python3 tools/ground_report.py`. La mappa principale (`maps/redhat.tmj`) non cambia finche\' '
          'non si sceglie un terreno; le varianti sono in `maps/varianti/`.', '',
          '## Provarle camminando', '',
          'Dalla radice del progetto: `python3 -m http.server 8000`, poi:', '']
    for name in maps:
        q = f'varianti/redhat_{name}'
        md.append(f'- **{name}** ({G.GROUNDS[name]["desc"]}): http://localhost:8000/tools/preview/?map={q}&res=1280x720')
    md += ['', 'Per applicare il terreno scelto alla mappa principale: in `tools/gen_redhat_map.py` cambiare il valore '
           'predefinito di `ground` (ora `mix_b`) e rigenerare con `--force`; poi si possono togliere da `GROUNDS` '
           'le varianti scartate (le loro tile ricolorate escono dall\'atlante) e cancellare `maps/varianti/`.']
    md += ['', '## Confronto', '']
    md.append('- mappa intera: [confronto_mappa_intera.png](confronto_mappa_intera.png)')
    for v in VIEWS:
        md.append(f'- {v}: [confronto_{v}.png](confronto_{v}.png)')
    md += ['', 'Ogni variante ha anche le singole viste a grandezza reale (`<nome>_<vista>.png`, 1280x720, '
           'col personaggio al centro per la scala).', '',
           '## Controlli automatici', '',
           f'Riferimenti: asfalto luminosita\' {L_asph:.0f}; pezzi Modern Exteriors luminosita\' media {L_me:.0f}, '
           f'saturazione media {S_me:.0f}.', '',
           '| # | Terreno | Pixel (terreno/zone) | Giunture | Luminosita\' | Δ luce dall\'asfalto | Distanza di colore dall\'asfalto | Saturazione | check_map | Note |',
           '|---|---|---|---|---|---|---|---|---|---|']
    for k, r in enumerate(rows, 1):
        md.append(f'| {k} | {r["name"]} | {r["scale"]} px | '
                  f'{r["seam"]:.2f} | {r["L"]:.0f} | {r["dL"]:+.0f} | {r["dC"]:.0f} | {r["S"]:.0f} | {r["chk"]} | '
                  f'{", ".join(r["warn"]) or "-"} |')
    md += ['', 'Come leggerli:',
           f'- **Pixel**: lato del "pixel" della grafica sullo schermo. Edifici, mezzi e personaggio Modern Exteriors '
           f'hanno pixel da {me_grid} px: un terreno a {me_grid} px ha la stessa grana del resto; a 1 px sembra piu\' '
           'fine e dettagliato degli oggetti sopra (si nota come "stile diverso"). Tutte le tile restano 48x48 native.',
           '- **Giunture**: 1 = bordo tra due tile identiche invisibile; sopra ~2,2 si vede la griglia. Le texture '
           'Green Apocalypse sono anche specchiate a caso: dove due tile si specchiano il bordo combacia sempre.',
           '- **Δ luce / distanza di colore dall\'asfalto**: le strade non hanno marciapiede, quindi si leggono solo per '
           'differenza col terreno. Conta la distanza di colore (luce + tinta): sotto ~25 si confondono. '
           'Un terreno scuro come l\'asfalto ma verde si legge comunque, perche\' l\'asfalto e\' grigio-viola.',
           '- **Saturazione**: piu\' bassa = colori piu\' spenti, piu\' "militare". Confrontala con la media dei pezzi.',
           '', '## Pezzi ingranditi (verifica)', '',
           f'Personaggio: circa {CHAR_TILES:.1f} tile di altezza.', '',
           '| Pezzo | Pixel | Ingombro reale (tile) |', '|---|---|---|']
    for n, k, w, h in upscaled:
        md.append(f'| {n} | {k} px (ME: {me_grid} px) | {w:.1f} x {h:.1f} |')
    md += ['', 'Questi pezzi sono ingranditi apposta per stare in scala col personaggio: il §7.3 di CLAUDE.md '
           'li ammette solo con fattore intero e approvati dal gruppo.', '']
    (OUT / 'README.md').write_text('\n'.join(md))
    print(f'scritto {OUT / "README.md"}')


if __name__ == '__main__':
    main()
