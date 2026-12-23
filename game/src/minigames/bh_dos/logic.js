// Regole del lettore della dimostrazione: capitoli, tempo, sottotitoli. Niente DOM, niente testi.
import { CAPTIONS, CHAPTERS, DURATION, RESTART } from './data.js';

const clamp = t => Math.max(0, Math.min(DURATION, t));

export const captionAt = t => CAPTIONS.findIndex(([from, to]) => t >= from && t <= to);
export const chapterAt = t => CHAPTERS.findLastIndex(start => t >= start);
export const isOver = t => t >= DURATION;

// Il tempo va avanti solo se la dimostrazione non è in pausa.
export const advance = (t, dt, paused) => (paused ? t : clamp(t + dt));

export const nextChapter = t => CHAPTERS[chapterAt(t) + 1] ?? DURATION;

// Torna all'inizio del capitolo; se è appena cominciato, a quello prima.
export function prevChapter(t) {
  const i = chapterAt(t);
  return t - CHAPTERS[i] > RESTART || i === 0 ? CHAPTERS[i] : CHAPTERS[i - 1];
}

// "Riduci movimento": un fotogramma fermo per ogni sottotitolo, poco prima che sparisca.
export const STILLS = CAPTIONS.map(([, to]) => (to === DURATION ? DURATION : to - 0.4));
export const stillAt = t => Math.max(0, STILLS.findLastIndex(s => t >= s));
