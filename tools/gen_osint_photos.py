#!/usr/bin/env python3
"""Foto e video di rh_osint: da foto_OSINT/ (originali, fuori da Git e da Vercel) ad assets/osint/, ridotti per il gioco.

Ogni foto diventa <nome>.jpg: avatar 400 px, le altre 1080 px di larghezza al massimo. Per una foto nuova basta metterla in
foto_OSINT/ con il nome indicato in docs/prompt_immagini_osint.md, rilanciare e dichiararla in assets.config.js.
Il video ha bisogno di ffmpeg. Uso: python3 tools/gen_osint_photos.py
"""
import subprocess
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'foto_OSINT', ROOT / 'assets' / 'osint'
SKIP = {'riferimento_dax'}                                   # serve solo a generare le altre
# file finale -> (originale, ritaglio in px): avatar ricavati da foto in cui la persona c'è già, bomber reso quadrato.
# Se in foto_OSINT/ arriva un file con lo stesso nome dell'avatar, vince quello.
CROPS = {
    'avatar_sosia1': ('post_old', (330, 400, 1000, 1070)),
    'avatar_leo': ('post_old', (1120, 380, 1790, 1050)),
    'avatar_marti': ('post_selfie', (300, 380, 1010, 1090)),
    'post_jacket': ('post_jacket', (0, 540, 1512, 2052)),
    'avatar_aunt': ('avatar_aunt', (54, 54, 1994, 1994)),        # via la cornice bianca
}

files = {p.stem: p for p in sorted(SRC.iterdir()) if p.suffix.lower() in ('.jpg', '.jpeg', '.png')}
OUT.mkdir(parents=True, exist_ok=True)
for name in sorted((files.keys() | CROPS.keys()) - SKIP):
    src, box = CROPS[name] if name in CROPS and (name not in files or CROPS[name][0] == name) else (name, None)
    if src not in files: continue                            # originale non su questo computer: resta la foto già fatta
    im = ImageOps.exif_transpose(Image.open(files[src])).convert('RGB')
    if box:
        im = im.crop(box)
    side = 400 if name.startswith('avatar_') else 1080
    im.thumbnail((side, side * 2), Image.LANCZOS)
    im.save(OUT / f'{name}.jpg', quality=82, optimize=True, progressive=True)
if (SRC / 'video.mp4').exists():                             # senza audio: nel gioco è muto
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC / 'video.mp4', '-an', '-map_metadata', '-1', '-c:v', 'libx264', '-crf', '25',
                    '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT / 'cctv.mp4'], check=True)
for p in sorted(OUT.iterdir()):
    print(f'{p.stat().st_size // 1024:5} KB  {p.name}')
