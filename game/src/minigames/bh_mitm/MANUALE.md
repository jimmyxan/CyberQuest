# Manuale: Man in the middle (`bh_mitm`)

- **Autore:** modugnoclaudio (con Claude Code)
- **Stato:** pronta (tutte le prove della guida passate nella pagina di prova; provata anche nel gioco, nel Data Bar; non ancora su uno smartphone vero)
- **Aggiornato il:** 2026-12-27
- **Specifica:** `docs/blackhat_mitm.md` descrive la versione precedente, con i livelli. Il riferimento di questa è il video "Man in the middle" di claudio

## 1. In breve
È una **dimostrazione animata, senza parti da giocare** (scelta di claudio, come `bh_dos`). Lena usa il Wi-Fi gratuito del Data Bar e scrive a Marco per prestargli la bici; qualcuno crea una rete gemella, si mette in mezzo, legge il codice del lucchetto, cambia l'orario e si prende la bici. Il giocatore impara che chi sta in mezzo legge e cambia ciò che non è cifrato, e che cosa lo ferma: HTTPS o una VPN, e non ignorare l'avviso del certificato. Il ritmo lo decide il giocatore: le animazioni durano in tutto circa 2 minuti, più il tempo per leggere.

## 2. Come si gioca
17 passi. Ogni passo mostra una breve animazione con la sua frase, poi **si ferma e aspetta**: si va avanti solo quando lo decide il giocatore. Mentre aspetta, la scena resta viva (pioggia, segnali) e in basso a destra compare una freccia. I passi sono raccolti in 8 capitoli: il Wi-Fi del Data Bar, la rete gemella, legge e cambia, per tutti è normale, la bici, come ci si difende, stasera, il riepilogo.

- **Avanti** (o freccia destra, Spazio, Invio, E, un clic o un tocco sul disegno): se l'animazione è in corso la completa, se è finita passa al passo dopo. Il pulsante si accende quando la scena aspetta.
- **Indietro** (o freccia sinistra): il passo prima, già completo, per rileggerlo. **Rivedi la scena:** di nuovo l'animazione del passo. **Esci** (o Esc).
- **Si completa** arrivando in fondo al riepilogo e premendo *Torna al gioco*. *Ricomincia* riparte da capo.
- **Non si può sbagliare.** Non c'è tutorial. *Avanti* funziona anche la prima volta, quindi si può arrivare in fondo senza leggere.

**Soluzione completa:** premere *Avanti* fino al riepilogo (33 volte senza guardare le animazioni, 16 guardandole), aspettare un secondo, *Torna al gioco*.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (dal modello, non modificata) e la finestra: comandi, tempo, misura del disegno. Uguale a quella di `bh_dos` |
| `story.js` | che cosa si vede: `creaStoria(testi).render(stato)` restituisce 480 × 270 colori |
| `data.js` | `STEPS`, la tabella dei passi: inizio, frase, fermata |
| `logic.js` | regole dei passi: avanzare, aspettare, andare avanti e indietro, "riduci movimento" |
| `texts.js` | testi IT/EN; `scene` è scritto dentro i disegni |
| `logic.test.js` | 12 test, circa 25 secondi: disegna tutta la storia nelle due lingue |
| `pixel/engine.js` | disegno a pixel: tavolozza fissa, luci, retino |
| `pixel/base.js`, `ui.js`, `actors.js` | colori e curve; fumetti, finestre, buste; Lena, Marco e l'attaccante |
| `pixel/stage.js`, `pixel/rooms/` | il mondo in sezione e i luoghi: `bar`, `strada`, `casa` |
| `pixel/font.js` | font Jersey e Micro 5 convertiti in pixel |

Il disegno usa due orologi: `time` è la storia e si ferma alla fine di ogni passo; `live` non si ferma mai (pioggia, segnali). Dove l'immagine salta, una breve sfumatura a retino copre il salto. Un dispositivo lento mostra meno fotogrammi ma alla velocità giusta. `story.js` e `pixel/` si caricano solo all'avvio dell'attività.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Passi: dove ci si ferma, quando compare la frase | `data.js`, `STEPS` | 17 passi, animazioni da 3 a 15 s | un test controlla che alla fermata la frase sia già scritta |
| Fotogrammi al secondo | `data.js`, `FPS` | 30 | meno = più leggero |
| Velocità di scrittura | `data.js`, `TYPING` | 70 caratteri/s | |
| Testi | `texts.js` | — | sottotitoli: al massimo 2 righe da 432 px. I test non controllano i pulsanti disegnati (`leave`, `goOn`, `resend`): parole corte, e guardarli a schermo |

I tempi dentro `story.js` sono istanti assoluti, gli stessi del video: spostare una scena vuol dire cambiare anche i suoi numeri.

## 5. Per l'integrazione
- **Nome:** Man in the middle / Man in the middle
- **Voce dell'Enciclopedia**, massimo 60 parole per lingua (già nel gioco, non cambia):
  - IT: Un attaccante si mette tra te e il sito che usi, per esempio con una rete Wi-Fi gemella di quella vera: il telefono ci passa da solo. Legge e cambia solo ciò che non è cifrato. Difese: niente connessione automatica alle reti pubbliche, dati mobili per le cose importanti, siti in HTTPS, mai ignorare gli avvisi del browser.
  - EN: An attacker gets between you and the site you use, for example with a twin of the real Wi-Fi network: the phone switches to it by itself. They read and change only what is not encrypted. Defences: no auto-connect on public networks, mobile data for important things, HTTPS sites, never ignore browser warnings.
- **Dove metterla nella mappa:** c'è già: `house_bh_mitm` (Data Bar), oggetto `activity` con `id = bh_mitm` sul tavolino con il telefono, accanto a Bruno.
- **Richieste al motore:** nessuna.
- **Crediti** (già in `CREDITS.md`): font Jersey 10, 15 e 25 e Micro 5, da Google Fonts, licenza SIL Open Font License 1.1 (testi in `pixel/OFL-Jersey.txt` e `pixel/OFL-Micro5.txt`, da pubblicare insieme ai font). Disegni generati dal codice, dal video di claudio: nessuna immagine.

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| media | Su un telefono lento i fotogrammi scendono: con il processore rallentato 6 volte sono circa 12 al secondo | `pixel/engine.js`, `light` | strumenti del browser, CPU 6× | provarla su un telefono vero; se serve, abbassare `FPS` |
| bassa | La prima volta si può saltare tutto con *Avanti* | `logic.js`, `forward` | premi *Avanti* di continuo | la prima volta, *Avanti* solo a frase completa |
| bassa | Il cartello «Wi-Fi gratis» del bar resta in italiano anche in inglese | `pixel/rooms/bar.js` | avviala in inglese | passare la scritta da `texts.js` |
| bassa | Il codice di `pixel/` e `story.js` è compatto, con nomi corti: viene dal generatore del video | `pixel/`, `story.js` | — | le modifiche ai disegni vanno guardate a schermo |
| bassa | `engine.js` e il font Jersey sono copiati da `bh_dos`, perché ogni minigioco sta nella sua cartella | `pixel/` | — | se si vuole, una cartella comune, da concordare con chi cura il motore |

## 7. Da completare
- [ ] Prova su uno smartphone vero
- [ ] Audio: il video ha musica ed effetti, qui non c'è suono

## 8. Scelte e differenze dalla specifica
- **Niente parti da giocare:** scelta di claudio (2026-12-27). Sostituisce i due livelli, il punteggio e la prova finale della versione precedente, che resta nella cronologia di Git.
- **Disegno su `canvas`:** la guida dice "HTML, CSS e SVG". Il canvas serve per la grafica a pixel del video; non carica immagini.
- **Font inclusi:** la guida vieta materiale dall'esterno. Sono dentro la cartella, come dati, con la loro licenza.
- **Rispetto al video:** aggiunti la versione inglese, il riepilogo finale e la frase di chiusura. Tolti i pochi istanti di passaggio tra una scena e l'altra, coperti da una sfumatura; quando il ladro arriva alla bici, il passo si ferma con lui ancora in scena.
- **"Riduci movimento":** di ogni passo si vede solo l'immagine finale, ferma.
- **Lettori di schermo:** i sottotitoli sono anche testo nascosto (`.spoken`).

## 9. Verifiche
Browser: Chromium con Playwright, su `prova.html`.

| Prova (guida §5) | Esito | Chi e quando | Note |
|---|---|---|---|
| Test automatici | ✅ | Claude Code, 2026-12-27 | 12 superati |
| 1. Fino alla fine, italiano | ✅ | Claude Code, 2026-12-27 | 1280 × 720; animazioni dei passi 1–9 guardate per intero |
| 2. Inglese | ✅ | Claude Code, 2026-12-27 | 844 × 390; animazioni dei passi 10–17 guardate per intero |
| 3. Esci e riavvia | ✅ | Claude Code, 2026-12-27 | anche uscendo durante il caricamento |
| 4. Esc | ✅ | Claude Code, 2026-12-27 | |
| 5. Errori | — | | non ci sono risposte da dare |
| 6. Già completata | ✅ | Claude Code, 2026-12-27 | nessun tutorial: *Avanti* è sempre disponibile |
| 7. Solo tastiera | ✅ | Claude Code, 2026-12-27 | |
| 8. 844 × 390 | ✅ | Claude Code, 2026-12-27 | comandi in colonna a destra; provati anche i tocchi e "riduci movimento" |
| 9. Clic veloci | ✅ | Claude Code, 2026-12-27 | 80 clic: si ferma sul riepilogo |
| Nel gioco, 1280 × 720 | ✅ | Claude Code, 2026-12-27 | avvio dal tavolino, completamento salvato, voce dell'Enciclopedia sbloccata |
