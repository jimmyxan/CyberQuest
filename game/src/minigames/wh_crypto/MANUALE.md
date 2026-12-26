# Manuale: Crittografia (`wh_crypto`)

- **Autore:** Claude Code (sessione di valx)
- **Stato:** pronta
- **Aggiornato il:** 2026-12-26
- **Specifica:** `docs/whitehat_attivita.md` §2

## 1. In breve
Il giocatore capisce cifratura, chiave e decifratura: perché Cesare è debole, perché Vigenère è più robusto, come funziona la cifratura end-to-end. Tre parti in sequenza (A. Cesare, B. Vigenère, C. End-to-end) con un indicatore di avanzamento. Le sfide di decifratura sono facoltative. Dura 5–10 minuti.

## 2. Come si gioca
**A. Cesare**
1. Spiegazione animata: l'alfabeto sotto scorre di 3 posizioni, poi `CIAO` → `FLDR` lettera per lettera (in inglese `HELLO` → `KHOOR`). *Rivedi l'animazione*.
2. Prova libera: parola (1–12 lettere) e chiave con − / + / *Chiave casuale*. La tabella si aggiorna mentre si scrive.
3. Proposta della sfida: *Sì, provo* / *No, vai avanti*.
4. Sfida: parola a tema cifrata con chiave casuale. Si sceglie la chiave e si preme *Prova*; i tentativi restano in elenco (la stessa chiave non conta due volte). Dopo 5 errori compare il suggerimento. *Mi arrendo* rivela chiave e parola, con la tabella dello spostamento all'indietro. Poi *Un'altra parola* / *Vai avanti*.

**B. Vigenère**: stessa struttura. L'animazione riempie la tabella `ATTACCO`/`RETE` colonna per colonna (in inglese `ATTACK`/`NET`). Nella sfida si vedono lunghezza della chiave e indizio. Ogni tentativo mostra la tabella di decifratura. A 3 errori si rivela la prima lettera della chiave, a 6 la seconda.

**C. End-to-end**: 6 passi con *Avanti* / *Indietro* e *Automatico* (6 s a passo, si mette in pausa). Scena: Anna, server, Bruno, curioso. Il lucchetto e la scatola si spostano tra i telefoni; server e curioso vedono solo caratteri illeggibili. *Fine* porta al riepilogo, poi *Torna al villaggio* (completata).

Non si sbaglia in modo bloccante: le sfide si possono rifiutare o abbandonare.

**Soluzione:** *Avanti*, *Avanti*, *No, vai avanti*, *Avanti*, *Avanti*, *No, vai avanti*, poi 5 volte *Avanti*, *Fine*, *Torna al villaggio*.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play`, aiuti comuni (`el`, `shell`, `animator`), parti `aIntro`, `aTry`, `aChallenge`, `bIntro`, `bTry`, `bChallenge`, `e2e(i)`, `win` |
| `logic.js` | `normalize`, `caesar`, `vigenere`, righe delle tabelle, sfide, suggerimenti, `scramble` |
| `texts.js` | testi IT/EN, parole e coppie delle sfide |
| `style.css` | base comune White Hat + alfabeti, tabelle, scena |
| `logic.test.js` | test delle regole, dei dati delle sfide e della parità IT/EN |

L'indicatore delle parti permette di tornare alle parti già raggiunte (tutte, se `done`). `animator()`: ogni nuova animazione ferma quella in corso. Tutti i timer si fermano all'uscita.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Suggerimento di Cesare | `logic.js`, `CAESAR_HINT_AT` | 5 errori | quando compare |
| Lettere rivelate di Vigenère | `logic.js`, `VIG_REVEAL_AT` | 3 e 6 errori | quando si rivelano |
| Tentativi di Vigenère in elenco | `logic.js`, `VIG_TRIES_MAX` | 12 | oltre, i più vecchi escono dall'elenco |
| Passo automatico end-to-end | `logic.js`, `AUTO_MS` | 6000 ms | velocità di *Automatico* |
| Lunghezze nelle prove libere | `logic.js`, `WORD_MAX`, `KEYWORD_MAX` | 12, 8 | limiti dei campi |
| Velocità delle animazioni | `index.js`, `aIntro`/`bIntro`/`e2e` (`wait`) | 500–1500 ms | ritmo |
| Parole e coppie | `texts.js`, `words`, `pairs` | 18 e 11 | contenuto delle sfide |

## 5. Per l'integrazione
- **Nome:** Crittografia / Cryptography
- **Voce dell'Enciclopedia** (dalla spec, già in `texts.js` → `summary`, diversa da quella attuale di `it.js`/`en.js`):
  - IT: Cifrare significa trasformare un messaggio con una chiave, così che solo chi la conosce possa leggerlo. Il cifrario di Cesare sposta le lettere di un numero fisso e ha solo 25 chiavi. Vigenère usa una parola chiave ed è più robusto, ma oggi si viola. Le app di messaggistica usano la cifratura end-to-end: solo mittente e destinatario possono leggere.
  - EN: Encrypting means transforming a message with a key, so that only those who know it can read it. The Caesar cipher shifts letters by a fixed number and has only 25 keys. Vigenère uses a keyword and is stronger, but today it can be broken. Messaging apps use end-to-end encryption: only sender and recipient can read.
- **Dove è nella mappa:** dentro l'Accademia di Crittografia (`house_wh_crypto`, nord-est di White Hat).
- **Richieste al motore:** nessuna.
- **Crediti:** nessun materiale di terzi. Le icone sono emoji di sistema.

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| media | Il passo 6 cita WhatsApp, Signal e Messenger (marchi reali). È voluto: la persona l'ha confermato perché la spec li cita come esempio (CLAUDE.md §6.8). Il gruppo lo deve sapere. | `texts.js`, `e2e.steps[5]` | passo 6 | togliere i nomi se il gruppo cambia idea |
| bassa | Le emoji (📱🖥️🕵️🔓🔑📦) cambiano aspetto da un sistema all'altro. | `index.js`, `e2e` | Windows vs macOS | sostituirle con SVG se stonano |
| bassa | A 844 × 390 la parte end-to-end va scorsa per vedere il curioso. | `style.css`, `.scene` | prova a 844 × 390 | accettabile; oppure scena più bassa |

## 7. Da completare
- [ ] Prova su smartphone vero.

## 8. Scelte e differenze dalla specifica
- Esempi inglesi localizzati: `HELLO` (chiave 3) e `ATTACK`/`NET` invece di `CIAO` e `ATTACCO`/`RETE`. All'elenco inglese delle parole è aggiunta `PIRATE` per avere la stessa lunghezza dell'italiano (18).
- Testi aggiunti: `exCaesar`, `exVig`, `abcPlain`, `abcCipher`, `revealed`, `wrongKey`, `e2e.pub`, `e2e.priv`, `e2e.step`, `summary`.
- Riepilogo = voce dell'Enciclopedia della spec (≤ 60 parole).
- La stessa chiave provata due volte non conta come errore.
- `attemptLine` è `{k} → {w}` e non «chiave {k} → {w}»: la spiegazione sta nel titolo, «Tentativi (chiave → risultato)», così l'elenco sta su due colonne.
- Con *riduci movimento* le animazioni mostrano subito lo stato finale. *Automatico* aspetta comunque 6 s a passo, per lasciare il tempo di leggere.

## 9. Verifiche
| Prova (guida §5) | Esito | Chi e quando | Note |
|---|---|---|---|
| Test automatici | ✅ | Claude, 2026-12-14 | 9 test |
| 1. Fino alla fine, italiano | ✅ | Claude (Playwright), 2026-12-14 | con entrambe le sfide; controlli ✓ |
| 2. Inglese | ✅ | idem | |
| 3. Esci e riavvia | ✅ | idem | riparte da A |
| 4. Esc | ✅ | idem | |
| 5. Errori | ✅ | idem | suggerimento a 5 errori, lettere rivelate a 3 |
| 6. Già completata | ✅ | idem | *Salta spiegazione*, parti tutte raggiungibili |
| 7. Solo tastiera | ✅ | idem | Tab e Shift+Tab restano nella finestra |
| 8. 844 × 390 | ✅ | idem | scorre |
| 9. Clic veloci | ✅ | idem | per 300 ms dopo un cambio di schermata i clic sono ignorati |

## 10. Modifiche
- 2026-12-14: testo più grande su richiesta della persona (base `clamp(16px, …, 22px)`, nessuna etichetta sotto .9em). Controllato a 1280 × 720 e 844 × 390: nessun elemento esce dallo schermo.
- 2026-12-14: su computer (almeno 900 × 500) la finestra è un riquadro al centro, alto quanto serve, con il gioco dietro scurito e sfocato (blur 3 px). Su smartphone resta a tutto schermo.
- 2026-12-14: nessuno scorrimento su computer (misurato su ogni schermata a 1280 × 720, 1366 × 768, 1440 × 900, 1920 × 1080): tabelle dei risultati delle sfide nella colonna destra, sopra i tentativi (al massimo 24vh, poi scorrono solo loro); campo della chiave di Vigenère e pulsanti sulla stessa riga; introduzione di Vigenère su due colonne. Margine esterno 3vh/4vw; testo `min(1.35vw + 9px, 2.2vh + 5px)`, massimo 22 px.
- 2026-12-26: nelle sfide niente più riquadri che scorrono su computer (segnalato da valx). Finestra più larga (fino a 1280 px), tabella intera nella colonna destra, tentativi su due colonne a .9em: i 24 possibili di Cesare si vedono tutti, di Vigenère restano gli ultimi 12. Tolto dalle sfide il titolo che ripeteva la scheda; spazi più stretti se la finestra è bassa. Misurato su ogni schermata, in italiano e inglese, con la striscia dell'obiettivo del gioco (40 px): 1280 × 640, 1280 × 720, 1366 × 768, 1440 × 900, 1920 × 1080. A 844 × 390 scorre la pagina, non più l'elenco dei tentativi.
