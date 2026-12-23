# Manuale: Denial of Service (`bh_dos`)

- **Autore:** modugnoclaudio (con Claude Code)
- **Stato:** pronta (tutte le prove della guida passate nella pagina di prova; non ancora provata nel gioco né su uno smartphone vero)
- **Aggiornato il:** 2026-12-23
- **Specifica:** nessuna in `docs/`. Il riferimento è il video "Denial of service" di claudio

## 1. In breve
È una **dimostrazione animata, senza parti da giocare** (scelta di claudio). Il giocatore guarda che cosa succede dentro il server del New Club quando arriva un attacco DoS: richieste, coda, processi, richieste scartate, firewall. Impara che un DoS non ruba dati ma rende inutilizzabile un servizio, come si ferma da un solo indirizzo e perché un DDoS è più difficile. Dura circa 2 minuti.

## 2. Come si gioca
Parte da sola, come un video. 11 capitoli: il server, la richiesta di Marco, coda e processi, l'attaccante, l'ondata, Marco resta fuori, il registro, il firewall, Marco riprova, il DDoS, il riepilogo.

- **Comandi:** *Indietro* e *Avanti* (o frecce) cambiano capitolo; *Pausa* (o Spazio, o un clic sul disegno); *Esci* (o Esc).
- **Si completa** arrivando in fondo al riepilogo e premendo *Torna al gioco*. *Rivedi* riparte da capo.
- **Non si può sbagliare.** Non c'è tutorial. *Avanti* funziona anche la prima volta, quindi si può arrivare in fondo saltando i capitoli.

**Soluzione completa:** premere *Avanti* 11 volte, aspettare un secondo, *Torna al gioco*.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (dal modello, non modificata) e il lettore: tempo, comandi, misura del disegno |
| `story.js` | che cosa si vede in ogni istante: `creaStoria(testi, nick).render(t)` restituisce 480 × 270 colori |
| `data.js` | tempi di sottotitoli, capitoli ed eventi |
| `logic.js` | capitoli, avanzamento, "riduci movimento" |
| `texts.js` | testi IT/EN; `scene` è scritto dentro i disegni |
| `logic.test.js` | 13 test, circa 15 secondi: disegna tutta la storia nelle due lingue |
| `pixel/engine.js` | disegno a pixel: tavolozza fissa, luci, retino |
| `pixel/base.js`, `ui.js`, `actors.js` | colori e curve; telefono, fumetti, etichette, buste; Marco e l'attaccante |
| `pixel/stage.js`, `pixel/rooms/` | il mondo in sezione e le stanze: `server`, `strada`, `casa`, `covo` |
| `pixel/sim.js` | simulazione del server: coda da 24 posti, 8 processi. I numeri a schermo vengono da qui |
| `pixel/font.js` | font Jersey convertito in pixel |

`render(t)` dipende solo da `t`: per questo pausa, *Indietro* e i salti funzionano senza altro codice, e un dispositivo lento mostra meno fotogrammi ma alla velocità giusta. `story.js` e `pixel/` si caricano solo all'avvio dell'attività.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Durata dei sottotitoli | `data.js`, `CAPTIONS` | 2,6–7,6 s | tempo per leggere (un test controlla che basti) |
| Fotogrammi al secondo | `data.js`, `FPS` | 30 | meno = più leggero |
| Velocità di scrittura | `data.js`, `TYPING` | 70 caratteri/s | |
| Testi | `texts.js` | — | sottotitoli: al massimo 2 righe da 432 px |

I tempi dentro `story.js` sono istanti assoluti: spostare una scena vuol dire cambiare anche i suoi numeri.

## 5. Per l'integrazione
- **Nome:** Denial of Service / Denial of Service
- **Voce dell'Enciclopedia**, massimo 60 parole per lingua:
  - IT: Un attacco Denial of Service riempie un servizio di richieste finché nessuno riesce più a usarlo. Non ruba dati. Se arriva da un solo indirizzo basta un limite di richieste per indirizzo; se arriva da migliaia di dispositivi è un DDoS e serve una rete più grande che filtri il traffico. Lanciarlo o pagarlo è un reato.
  - EN: A Denial of Service attack fills a service with requests until nobody can use it. It steals no data. If it comes from a single address, a request limit per address is enough; if it comes from thousands of devices it is a DDoS, and a larger network must filter the traffic. Launching or paying for one is a crime.
- **Dove metterla nella mappa:** c'è già: `house_bh_dos` (New Club), oggetto `activity` con `id = bh_dos` sulla console della cabina tecnica, accanto a Nadia.
- **Richieste al motore:** nessuna.
- **Crediti** (da riportare in `CREDITS.md`): font Jersey 10, 15 e 25, da Google Fonts, licenza SIL Open Font License 1.1 (testo in `pixel/OFL-Jersey.txt`, da pubblicare insieme al font). Disegni generati dal codice, dal video di claudio: nessuna immagine.

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| media | Le battute di Nadia nella mappa parlano ancora di un test di carico affidato al giocatore, che qui non c'è | `maps/house_bh_dos.tmj` | parla con Nadia | nuove battute già proposte al thread degli interni |
| media | Su un telefono lento i fotogrammi scendono: con il processore rallentato 6 volte sono 12–15 al secondo | `pixel/engine.js`, `light` | strumenti del browser, CPU 6× | provarla su un telefono vero; se serve, abbassare `FPS` |
| bassa | La prima volta si può saltare tutto con *Avanti* | `index.js`, `go` | premi *Avanti* 11 volte | permettere *Avanti* solo sui capitoli già visti |
| bassa | Il codice di `pixel/` e `story.js` è compatto, con nomi corti: viene dal generatore del video | `pixel/`, `story.js` | — | le modifiche ai disegni vanno guardate a schermo |

## 7. Da completare
- [ ] Prova su uno smartphone vero
- [ ] Audio: il video ha musica ed effetti, qui non c'è suono

## 8. Scelte e differenze dalla specifica
- **Niente parti da giocare:** scelta di claudio, diversa dagli altri minigiochi.
- **Disegno su `canvas`:** la guida dice "HTML, CSS e SVG". Il canvas serve per la grafica a pixel del video; non carica immagini.
- **Font incluso:** la guida vieta materiale dall'esterno. È dentro la cartella, come dati, con la sua licenza.
- **Rispetto al video:** aggiunti la versione inglese, il riepilogo finale (con il DDoS e il reato) e la frase di Nadia; il resto della storia è uguale.
- **"Riduci movimento":** un'immagine ferma per ogni sottotitolo, si va avanti con *Avanti*.
- **Lettori di schermo:** i sottotitoli sono anche testo nascosto (`.spoken`).

## 9. Verifiche
Browser: Chromium con Playwright, su `prova.html`.

| Prova (guida §5) | Esito | Chi e quando | Note |
|---|---|---|---|
| Test automatici | ✅ | Claude Code, 2026-12-23 | 13 superati; `logic.js` coperto al 100% |
| 1. Fino alla fine, italiano | ✅ | Claude Code, 2026-12-23 | saltando i capitoli; lasciati scorrere solo gli ultimi 16 s |
| 2. Inglese | ✅ | Claude Code, 2026-12-23 | a 844 × 390 |
| 3. Esci e riavvia | ✅ | Claude Code, 2026-12-23 | anche uscendo durante il caricamento |
| 4. Esc | ✅ | Claude Code, 2026-12-23 | |
| 5. Errori | — | | non ci sono risposte da dare |
| 6. Già completata | ✅ | Claude Code, 2026-12-23 | nessun tutorial: *Avanti* è sempre disponibile |
| 7. Solo tastiera | ✅ | Claude Code, 2026-12-23 | |
| 8. 844 × 390 | ✅ | Claude Code, 2026-12-23 | comandi in colonna a destra |
| 9. Clic veloci | ✅ | Claude Code, 2026-12-23 | 40 clic: si ferma sul riepilogo |

Se si esce entro 50 ms dall'avvio, `prova.html` può segnare ✗ su "copre lo schermo": non fa in tempo a misurare la finestra.
