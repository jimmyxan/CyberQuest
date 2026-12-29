#!/usr/bin/env python3
"""Icona del gioco per la schermata Home (game/icons/): scudo con lucchetto, disegnato da noi. Un carattere per pixel."""
from pathlib import Path
from PIL import Image

HALF = [  # metà sinistra, 16 x 32: l'altra è speculare
    *['................'] * 4,
    '...............o', '.............ooa', '.......ooooooaaa', '......oaaaaaaaab', '......oabbbbbbbb',
    '......oabbbbbbbb', '......oabbbbbbww', '......oabbbbbwww', '......oabbbbbwwb', '......oabbbbbwwb',
    '......oabbbwwwww', '......oabbbwwwww', '......oabbbwwwkk', '......oabbbwwwkk', '.......oabbwwwwk',
    '.......oabbwwwwk', '.......oabbwwwww', '........oabwwwww', '........oabbbbbb', '.........oabbbbb',
    '..........oabbbb', '...........oabbb', '............oaab', '.............ooa', '...............o',
    *['................'] * 3,
]
COLORS = {'o': '#07090b', 'a': '#8bf5a6', 'b': '#1f7a45', 'w': '#f1f5f9', 'k': '#07090b'}
assert len(HALF) == 32 and all(len(r) == 16 for r in HALF)
img = Image.new('RGB', (32, 32))
for y, row in enumerate(HALF):
    for x, c in enumerate(row + row[::-1]):
        bg = '#16324a' if (x // 4 + y // 4) % 2 else '#122a3f'
        img.putpixel((x, y), tuple(int(COLORS.get(c, bg)[i:i + 2], 16) for i in (1, 3, 5)))
out = Path(__file__).parent.parent / 'game/icons'
out.mkdir(exist_ok=True)
for size in (192, 512):
    img.resize((size, size), Image.NEAREST).save(out / f'icon-{size}.png', optimize=True)
