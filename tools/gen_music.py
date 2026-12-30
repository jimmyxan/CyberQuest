#!/usr/bin/env python3
"""Musiche del gioco (CLAUDE.md §6.7): dai file originali di Incompetech agli MP3 di assets/audio/, tutti allo stesso volume.

  python3 tools/gen_music.py <cartella con gli originali>     (serve ffmpeg)

Per ogni brano: toglie il silenzio all'inizio e alla fine (il brano riparte subito), avvicina le parti piano a quelle forti e porta il
volume percepito a LUFS. Alla fine controlla: scarto fra i brani al massimo 0,5 LU, parti di uno stesso brano entro RANGE LU.
"""
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / 'assets/audio'
TRACKS = {'whitehat': 'Bit Quest', 'blackhat': 'Ethernight Club', 'malwaregroove': 'Confused State', 'redhat': 'Deadly Roulette',
          'alarm': 'Darkling'}
LUFS, PEAK, RANGE = -18, -1.5, 5
TRIM = 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse'
LEVEL = 'dynaudnorm=framelen=400:gausssize=7:peak=0.8:maxgain=8:targetrms=0.1,acompressor=threshold=-24dB:ratio=3:attack=30:release=400:knee=6'


def ff(*args):
    return subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-y', *map(str, args)], capture_output=True, text=True, check=True).stderr


def measure(f):
    """(volume percepito, differenza fra parti forti e piano, picco) secondo EBU R128."""
    s = ff('-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-').split('Summary:')[1]
    return tuple(float(re.search(k + r':\s+(-?[\d.]+)', s)[1]) for k in ('I', 'LRA', 'Peak'))


def make(name, title, src):
    f = next(p for p in (src / f'{title}.mp3', src / f'{title.replace(" ", "_")}.mp3') if p.exists())
    out, wav = OUT / f'{name}.mp3', OUT / f'{name}.tmp.wav'
    ff('-i', f, '-af', f'{TRIM},{LEVEL}', '-ar', 44100, wav)
    gain = LUFS - measure(wav)[0]
    for _ in range(2):                                         # la seconda volta recupera ciò che tolgono limitatore e MP3
        ff('-i', wav, '-map_metadata', -1, '-af', f'volume={gain}dB,alimiter=limit={PEAK - 1}dB:level=false', '-c:a', 'libmp3lame', '-b:a', '96k',
           '-metadata', f'title={title}', '-metadata', 'artist=Kevin MacLeod (incompetech.com)', '-metadata', 'copyright=CC BY 4.0', out)
        gain += LUFS - measure(out)[0]
    wav.unlink()
    return name, measure(f), measure(out), out.stat().st_size / 1e6


if __name__ == '__main__':
    src = Path(sys.argv[1])
    with ThreadPoolExecutor() as ex:
        rows = list(ex.map(lambda t: make(*t, src), TRACKS.items()))
    for name, a, b, mb in rows:
        print(f'{name:14} prima {a[0]:6} LUFS, escursione {a[1]:4} LU   dopo {b[0]:6} LUFS, {b[1]:4} LU, picco {b[2]:5} dB, {mb:.1f} MB')
    ok = max(abs(b[0] - LUFS) for _, _, b, _ in rows) <= .5 and max(b[1] for _, _, b, _ in rows) <= RANGE and max(b[2] for _, _, b, _ in rows) < 0
    sys.exit(0 if ok else 'volumi non uniformi')
