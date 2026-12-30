#!/usr/bin/env python3
"""Farfuglio degli NPC (CLAUDE.md §6.7): da due letture di LibriVox a assets/audio/voice_f.mp3 e voice_m.mp3.

  python3 tools/gen_voices.py <lettura di una donna> <lettura di un uomo>     (servono ffmpeg e numpy; bastano 60 s di parlato pulito)

La voce è vera, le parole no: la lettura si taglia in pezzi di una o due sillabe, dove la voce è più debole, e i pezzi si ricuciono in un
altro ordine, scegliendo ogni volta uno che continui bene il precedente (altezza, timbro, forza). Prima e ultima sillaba di una frase restano
prima e ultima, così l'intonazione è naturale. Il risultato sono SLOTS frasi, ognuna lunga SLOT secondi: il gioco ne comincia una a caso.
"""
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

OUT = Path(__file__).resolve().parent.parent / 'assets/audio'
SR, HOP = 22050, 110                      # campioni al secondo; passo dell'analisi, 5 ms
SLOT, SLOTS = 3, 10                       # gli stessi di game/src/ui/audio.js
LUFS = -20                                # file mono: nelle due casse vale −17, come gli effetti (logic/sound.js)
FADE = int(.018 * SR)


def load(f, pitch):
    """Mono, senza rimbombo; pitch alza o abbassa un po' la voce."""
    af = f'highpass=f=75,asetrate=44100*{pitch},aresample={SR},atempo={1 / pitch},dynaudnorm=framelen=300:gausssize=7:maxgain=6'
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-af', f'aresample=44100,{af}', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def pitch_at(x, i):
    """Altezza della voce attorno al campione i, 0 se non è una vocale."""
    s = x[max(0, i - 700):i + 700]
    if len(s) < 1400:
        return 0
    a = np.fft.irfft(np.abs(np.fft.rfft(s * np.hanning(1400), 4096)) ** 2)[:SR // 60]
    lo = SR // 380
    k = lo + int(np.argmax(a[lo:]))
    return SR / k if a[0] > 1e-3 and a[k] > .4 * a[0] else 0


def colour(x, i):
    """Timbro attorno al campione i: energia in 14 bande, in dB."""
    s = x[max(0, i - 256):i + 256]
    if len(s) < 512:
        return np.zeros(14)
    p = np.abs(np.fft.rfft(s * np.hanning(512))) ** 2
    edges = np.geomspace(4, 200, 15).astype(int)
    return 10 * np.log10(np.array([p[a:b + 1].mean() for a, b in zip(edges, edges[1:])]) + 1e-5)


def pieces(x):
    """Pezzi di 1–2 sillabe: (inizio, fine, comincia una frase, finisce una frase)."""
    win = np.hanning(9) / np.hanning(9).sum()
    env = np.sqrt(np.convolve(np.add.reduceat(x ** 2, np.arange(0, len(x), HOP)) / HOP, win, 'same'))
    quiet = env < np.percentile(env, 85) * .06
    talks, start = [], None
    for i, q in enumerate(np.append(quiet, True)):                 # tratti di parlato fra due pause di almeno 100 ms
        if not q:
            start = i if start is None else start
            end = i
        elif start is not None and i - end > 20:
            if end - start > 60:
                talks.append((start, end + 1))
            start = None
    out = []
    for a, b in talks:
        cuts = [a]
        for i in range(a + 1, b - 1):
            around = env[max(a, i - 9):min(b, i + 10)]             # minimo della forza: confine fra due sillabe
            if env[i] == around.min() and i - cuts[-1] >= 22 and env[i] < .75 * env[max(a, i - 25):min(b, i + 25)].max():
                cuts.append(i)
        cuts = [c for c in cuts if b - c >= 22] + [b]
        for i in range(len(cuts) - 1):
            j = i + 1
            while j < len(cuts) - 1 and cuts[j] - cuts[i] < 34:    # troppo corto da solo: prende anche la sillaba dopo
                j += 1
            if 24 <= cuts[j] - cuts[i] <= 80:
                out.append((cuts[i] * HOP, cuts[j] * HOP, i == 0, j == len(cuts) - 1))
    return out


def join(a, b):
    """Dissolvenza fra due pezzi, spostando b fino a 8 ms perché le due onde coincidano."""
    tail = a[-FADE:]
    shift = max(range(0, int(.008 * SR), 2), key=lambda s: float(tail @ b[s:s + FADE]) / (np.linalg.norm(b[s:s + FADE]) + 1e-3))
    b = b[shift:]
    w = np.sin(np.linspace(0, np.pi / 2, FADE)) ** 2
    return np.concatenate([a[:-FADE], tail * (1 - w) + b[:FADE] * w, b[FADE:]])


def babble(x, rnd):
    units = pieces(x)
    info = [(pitch_at(x, a + 900), pitch_at(x, b - 900), colour(x, a + 200), colour(x, b - 200)) for a, b, *_ in units]
    used, slots, size = {}, [], SLOT * SR

    def cost(i, j):
        (_, end, _, dark), (start, _, light, _) = info[i], info[j]
        tone = abs(np.log2(end / start)) * 12 if end and start else 1.5          # semitoni
        return tone + .35 * np.abs(dark - light).mean() + 6 * used.get(j, 0) + rnd.random() * 1.5

    for _ in range(SLOTS):
        i = min((k for k, u in enumerate(units) if u[2]), key=lambda k: used.get(k, 0) + rnd.random())
        take = lambda k: x[units[k][0]:units[k][1] + FADE]
        used[i] = used.get(i, 0) + 1
        talk = take(i)
        while len(talk) < size * .97:
            last = len(talk) > size * .86
            left = size * .97 - len(talk)
            ok = [k for k, u in enumerate(units) if abs(k - i) > 6 and not u[2] and u[3] == last and (not last or u[1] - u[0] < left)]
            if not ok:
                break
            i = min(ok, key=lambda k: cost(i, k))
            used[i] = used.get(i, 0) + 1
            talk = join(talk, take(i))
            if last:
                break
        talk = talk[:size].copy()
        talk[-600:] *= np.linspace(1, 0, 600)
        talk[:100] *= np.linspace(0, 1, 100)
        slots.append(np.pad(talk, (0, size - len(talk))))
    print(f'{len(units)} pezzi, {len(used)} usati')
    return np.concatenate(slots)


def save(x, out):
    raw = x.astype(np.float32).tobytes()
    src = ['ffmpeg', '-hide_banner', '-nostats', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-']
    tidy = 'lowpass=f=6500,acompressor=threshold=-22dB:ratio=3:attack=8:release=120'
    s = subprocess.run([*src, '-af', f'{tidy},ebur128', '-f', 'null', '-'], input=raw, capture_output=True, check=True).stderr.decode().split('Summary:')[1]
    gain = LUFS - float(re.search(r'I:\s+(-?[\d.]+)', s)[1])
    subprocess.run([*src, '-map_metadata', '-1', '-af', f'{tidy},volume={gain}dB,alimiter=limit=-3dB:level=false', '-c:a', 'libmp3lame', '-b:a', '56k', str(out)], input=raw, capture_output=True, check=True)
    print(out.name, f'{out.stat().st_size / 1000:.0f} kB')


if __name__ == '__main__':
    for g, f, pitch in (('f', sys.argv[1], 1.1), ('m', sys.argv[2], 1.0)):
        save(babble(load(f, pitch), np.random.default_rng(7)), OUT / f'voice_{g}.mp3')
