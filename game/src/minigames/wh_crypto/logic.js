// Regole dell'attività wh_crypto, senza DOM e senza testi. Specifica: docs/whitehat_attivita.md §2.
export const WORD_MAX = 12;               // lettere della parola nelle prove libere
export const KEYWORD_MIN = 2, KEYWORD_MAX = 8;
export const CAESAR_HINT_AT = 5;          // errori prima del suggerimento di Cesare
export const VIG_REVEAL_AT = [3, 6];      // errori dopo cui si rivela la 1ª e la 2ª lettera della chiave
export const VIG_TRIES_MAX = 12;          // tentativi di Vigenère in elenco: i più vecchi escono, così non si scorre
export const E2E_STEPS = 6;
export const AUTO_MS = 6000;              // durata di un passo in riproduzione automatica

const A = 65;
const mod = n => ((n % 26) + 26) % 26;

// Solo A–Z: maiuscolo, senza accenti, il resto si scarta.
export const normalize = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z]/g, '');
export const shiftOf = ch => ch.charCodeAt(0) - A;                     // A = 0, B = 1, …
export const shift = (ch, k) => String.fromCharCode(A + mod(shiftOf(ch) + k));

export const caesar = (word, k) => [...word].map(c => shift(c, k)).join('');
export const vigenere = (word, key, dir = 1) => [...word].map((c, i) => shift(c, dir * shiftOf(key[i % key.length]))).join('');

// Righe della tabella: per ogni lettera, lettera della chiave, spostamento e risultato.
export const caesarRows = (word, k, dir = 1) => [...word].map(c => ({ p: c, s: dir * k, c: shift(c, dir * k) }));
export const vigRows = (word, key, dir = 1) => [...word].map((c, i) => {
  const kc = key[i % key.length];
  return { p: c, k: kc, s: dir * shiftOf(kc), c: shift(c, dir * shiftOf(kc)) };
});

// Combinazioni di una chiave Vigenère di n lettere (5 → quasi 12 milioni).
export const keyspace = n => 26 ** n;

const pick = (list, rnd, avoid) => {
  const pool = list.length > 1 ? list.filter(x => x !== avoid) : list;
  return pool[Math.floor(rnd() * pool.length)];
};
export const randomKey = (rnd = Math.random) => 1 + Math.floor(rnd() * 25);

// Sfida di Cesare: parola a tema, chiave 1–25. avoid = parola precedente, per non ripeterla.
export function caesarChallenge(words, rnd = Math.random, avoid) {
  const word = normalize(pick(words, rnd, avoid)), key = randomKey(rnd);
  return { word, key, cipher: caesar(word, key) };
}
export const caesarHint = errors => errors >= CAESAR_HINT_AT;

// Sfida di Vigenère: coppia parola/chiave/indizio.
export function vigChallenge(pairs, rnd = Math.random, avoid) {
  const p = pick(pairs, rnd, avoid);
  const word = normalize(p.word), key = normalize(p.key);
  return { word, key, hint: p.hint, cipher: vigenere(word, key), src: p };
}
export const vigRevealed = (key, errors) => key.slice(0, VIG_REVEAL_AT.filter(n => errors >= n).length);
export const vigCorrect = (key, guess) => normalize(guess) === key;

// Testo illeggibile al posto del messaggio cifrato (end-to-end): stessi spazi, caratteri a caso ma sempre uguali.
const NOISE = 'Xq7#Zp9!Kv2$Lm4&Wr8%Tb3@Hj6?';
export const scramble = s => s.replace(/\S/g, (c, i) => NOISE[(c.charCodeAt(0) * 7 + i * 13) % NOISE.length]);
