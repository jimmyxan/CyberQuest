# Manuale: Man in the middle (`bh_mitm`)

- **Autore:** modugnoclaudio (con Claude Code)
- **Stato:** giocabile (storia iniziale e i due livelli)
- **Aggiornato il:** 2026-12-23
- **Specifica:** [`docs/blackhat_mitm.md`](../../../../docs/blackhat_mitm.md)

## 1. In breve
Il giocatore scopre che cos'è un man in the middle e come ci si difende. Prima Bruno, il gestore del Data Bar, racconta la storia di Lena e Marco (3 schermate animate). Nel livello 1 il giocatore crea una rete Wi-Fi gemella di quella del bar e il telefono di prova di Teo ci passa da solo; nel livello 2 scopre che cosa vede chi sta in mezzo: niente sulla banca in HTTPS, la password e la pagina di ricarica sul vecchio sito in HTTP. In ogni livello sceglie le due difese giuste. Dura circa 8–10 minuti.

## 2. Come si gioca

**Storia iniziale** (3 schermate, 11 momenti; *Salta l'introduzione* solo se `done`). *Avanti* / *Indietro*, oppure frecce destra e sinistra. L'ultimo *Avanti* diventa *Inizia il livello 1*.

1. *Un messaggio per Marco*: Lena, nel bar, scrive a Marco con una vecchia app non cifrata; la busta va e torna.
2. *Il terzo incomodo*: un hacker accende una rete con lo stesso nome e il segnale più forte; il portatile di Lena ci passa da solo.
3. *Legge, cambia, inventa*: l'hacker legge il codice del lucchetto, cambia l'orario (8 → 10) e la risposta; vignette delle 20:00 e delle 22:00. Bruno autorizza la prova solo con il telefono di prova e con Teo.

**Livello 1 – La rete gemella.** In alto la richiesta del passo (resta finché il passo non è completato), sotto tre riquadri: 1 il telefono di Teo, 2 quello che fai tu, 3 la rete e lo scontrino. Sotto, il percorso dei dati e la riga dell'esito. Chi sbaglia legge una spiegazione e riprova: non si resta mai bloccati. Il pulsante *Aiuto* mostra un primo suggerimento; dopo 2 errori nel passo si può vedere la soluzione (−10 punti, tranne nella fase Attacca).

**Soluzione completa:**
1. *Osserva 1*: tocca `DataBar_Ospiti` nel telefono.
2. *Osserva 2*: tocca sullo scontrino `Wi-Fi: DataBar_Ospiti` e `Password: caffe2026`.
3. *Attacca 1–3*: nome `DataBar_Ospiti`, password `caffe2026`, posizione *vicino ai tavoli*.
4. *Attacca 4*: *Accendi la rete finta*. Il telefono passa da solo alla tua rete e i siti passano da te.
5. *Correggi*: spunta *Disattivare la connessione automatica* e *Per le cose importanti, dati mobili o VPN*, poi *Applica i due consigli*. Ogni consiglio spuntato da solo mostra il suo effetto (non è un errore).
6. *Verifica*: *Riaccendi la rete finta*; dopo 2 secondi arriva il secondo esito.
7. Riepilogo del livello 1, poi *Inizia il livello 2*.

**Livello 2 – Cosa vede chi sta in mezzo.** Teo è ancora sulla rete finta.

**Soluzione completa del livello 2:**
1. *Osserva*: spunta *Il nome del sito*, *L'ora*, *Quanti dati passano* e premi *Conferma*.
2. *Attacca 1*: prova i tre tentativi (pacchetto cifrato, certificato falso, HTTP). Falliscono tutti; il passo finisce con il terzo.
3. *Attacca 2*: tocca il pacchetto *Modulo d'accesso* (`utente=teo password=gatto123`).
4. *Attacca 3*: *Sostituisci con TU-666*. I 10 € della ricarica arrivano al conto di prova.
5. *Correggi*: spunta *Il bar porta il sito della tessera su HTTPS* e *Teo non prosegue quando il browser avvisa*, poi *Applica*.
6. *Verifica*: *Riprova l'attacco*; dopo 2 secondi la ricarica arriva a `DATABAR-01`.
7. Riepilogo finale con i punteggi dei due livelli, poi *Torna al gioco* → `play` restituisce `true`.

**Punteggio:** ogni livello ha il suo e parte da 100; −2 per errore nelle fasi Osserva e Correggi; −10 per una soluzione vista; minimo 40. Nella fase Attacca errori e soluzioni non tolgono punti.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (copiata dal modello) e `start`: storia iniziale (`intro`), un livello (`game`, con `renderAsk`, `renderPath` e, per livello, `renderPhone`/`renderMiddle`/`renderRight` e `renderPhone2`/`renderMiddle2`/`renderRight2`), riepilogo di un livello e finale (`recap`) |
| `logic.js` | regole senza DOM né testi: `newGame`, mosse (livello 1: `tapNet`, `pickLine`, `choose`, `power`; livello 2: `tryWay`, `openPacket`, `swap`; comuni: `toggleDefence`, `confirm`, `verify`), suggerimenti, punteggio, `next`, e `view(g)` che dice che cosa mostrano telefono, percorso e riquadri |
| `logic.test.js` | 21 test: ogni passo dei due livelli, le 6 coppie di difese di ogni livello, suggerimenti e punteggio, passaggio tra i livelli, stesse chiavi IT/EN |
| `data.js` | passi (`STEPS`), reti, scontrino, scelte della rete finta, difese, tentativi, pacchetti, siti e conti di prova, momenti della storia |
| `texts.js` | tutti i testi, in italiano e inglese, con le stesse chiavi |
| `scene.js` | disegni SVG della storia (scena e due vignette); i testi arrivano da `texts.js` |
| `style.css` | aspetto; ogni regola comincia con `#mg-bh_mitm` |
| `prova.html` | pagina di prova del modello, non modificata |

Ogni mossa restituisce `{ out: 'right' | 'wrong' | 'info', why }` e `index.js` sceglie il testo da mostrare. Dopo ogni mossa `render()` ridisegna tutto partendo dallo stato `g` e da `view(g)`. `next(g)` passa al passo successivo; alla fine di un livello `g.recap` indica il livello finito e compare il suo riepilogo; dopo l'ultimo `g.won` diventa vero e *Torna al gioco* chiude l'attività.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Punteggio | `logic.js`, `SCORE` | 100, −10, −2, minimo 40 | punti di partenza, costo della soluzione, costo di un errore |
| Errori prima della soluzione | `logic.js`, `HINT2_AFTER` | 2 | quando si sblocca *Mostra la soluzione* |
| Livelli giocabili | `data.js`, `BUILT` | 2 | dopo l'ultimo l'attività è completata |
| Pausa tra i due esiti della verifica | `index.js`, `SECOND` | 2000 ms | |
| Clic ignorati dopo un cambio di schermata | `index.js`, `GUARD` | 300 ms | evita i doppi clic |
| Nome, password e nuova password del Wi-Fi | `data.js`, `WIFI` | `DataBar_Ospiti`, `caffe2026`, `luna5812` | |
| Reti nell'elenco del telefono | `data.js`, `NETWORKS` | 3 reti | |
| Password di Teo, punti, conti e importo della ricarica | `data.js`, `TEO`, `ACCOUNTS` | `gatto123`, 120, `DATABAR-01`, `TU-666`, 10 € | dati inventati |
| Durata delle buste nella storia | `index.js`, `travel(..., ms)` | 900–1600 ms | |

## 5. Per l'integrazione
- **Nome:** Man in the middle / Man in the middle
- **Voce dell'Enciclopedia**, massimo 60 parole per lingua:
  - IT (58 parole): Un attaccante si mette tra te e il sito che usi, per esempio con una rete Wi-Fi gemella di quella vera: il telefono ci passa da solo. Legge e cambia solo ciò che non è cifrato. Difese: niente connessione automatica alle reti pubbliche, dati mobili per le cose importanti, siti in HTTPS, mai ignorare gli avvisi del browser.
  - EN (53 parole): An attacker gets between you and the site you use, for example with a twin of the real Wi-Fi network: the phone switches to it by itself. They read and change only what is not encrypted. Defences: no auto-connect on public networks, mobile data for important things, HTTPS sites, never ignore browser warnings.
- **Dove metterla nella mappa:** interno `house_bh_mitm` (Data Bar), oggetto `activity` con `id = bh_mitm` sul tavolino con il telefono di prova; Bruno al bancone (NPC della storia, `gender = m`). L'interno è preparato in un altro branch (`claude/project-thread-mwmhh6`).
- **Richieste al motore:** ricordare il livello raggiunto, per ripartire dal livello 2 dopo un'uscita (oggi si riparte dalla storia; con `done` la si può saltare).
- **Crediti:** nessun materiale di terzi. Disegni SVG originali, nessuna immagine, font o file esterno.

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| media | Chi esce durante il livello 2 riparte dalla storia e dal livello 1 | `index.js`, `play` | esci a metà del livello 2 e riavvia | ricordare il livello raggiunto (richiesta al motore, §5) |
| media | A 844 × 390 i tre riquadri sono stretti e la finestra si scorre; dopo ogni mossa l'esito viene portato in vista con uno scorrimento | `style.css`, `@media (max-height: 440px)`; `index.js`, `act` | apri la prova a misura di smartphone | provarla su un telefono vero |
| bassa | La storia usa `innerHTML` per inserire i disegni SVG di `scene.js`; dentro ci sono solo testi di `texts.js` (nessun testo del giocatore) | `index.js`, `intro` | — | se un giorno ci finisce il nickname, passarlo con `textContent` |
| bassa | Le buste della storia si muovono con `requestAnimationFrame`: con *riduci movimento* compaiono direttamente all'arrivo | `index.js`, `travel` | — | — |

## 7. Da completare
- [ ] Scelta del livello per chi ha già completato l'attività
- [ ] Prova su smartphone vero e con un lettore di schermo
- [ ] Controllo con chi scrive `bh_sqli`: anche lì compare un utente "Teo"

## 8. Scelte e differenze dalla specifica
- **Stato in `logic.js`:** la specifica prevede anche `state.js`, come `bh_sqli`; con un solo livello lo stato sta in `newGame` di `logic.js`. Si può separare quando arrivano gli altri livelli.
- **"Connesso" al posto di "Collegato":** il telefono disegnato usa la parola dei telefoni veri; la spiegazione dell'errore è stata adattata.
- **Due livelli invece di cinque:** per ridurre il tempo di gioco claudio ha tenuto il livello 1 (rete gemella) e, come livello 2, quello che nella specifica era il livello 3 (cosa vede chi sta in mezzo), accorciato: l'Osserva ha un passo solo e i passi "aspetta un pacchetto" e "tocca la password" sono uniti. Portale falso, email con l'IBAN e consigli di Bruno sono tolti.
- **Password sul telefono:** il campo password del sito della tessera mostra sempre i pallini, come un telefono vero; la difesa "asterischi" resta tra quelle sbagliate.
- **Spiegazioni:** nella specifica la spiegazione sta "sotto ogni scelta"; qui sta nella riga dell'esito, separata dalla richiesta, come in `bh_sqli`.
- **Livello e fasi nell'intestazione:** per far stare tutto a 1280 × 720 senza scorrere, nome del livello e fasi stanno nella barra in alto.
- **Storia iniziale:** ricavata dalla prova approvata (`bh_mitm_intro_prova.html`); il selettore di lingua della prova non c'è più (la lingua arriva da `play`).

## 9. Verifiche
| Prova (guida §5) | Esito | Chi e quando | Note |
|---|---|---|---|
| Test automatici | ✅ | Claude Code, 2026-12-23 | 21 test; copertura di `logic.js`: 100% righe, 98% rami |
| 1. Fino alla fine, italiano | ✅ | Claude Code, 2026-12-23 | 1280 × 720, Playwright, storia e due livelli; controlli della prova tutti ✓ |
| 2. Inglese | ✅ | Claude Code, 2026-12-23 | COMPLETATA; un test controlla che nei testi inglesi non restino parole italiane comuni |
| 3. Esci e riavvia | ✅ | Claude Code, 2026-12-23 | USCITA, poi riparte dalla storia |
| 4. Esc | ✅ | Claude Code, 2026-12-23 | durante la storia animata: USCITA, nessun errore |
| 5. Errori | ✅ | Claude Code, 2026-12-23 | rete, riga, nome, voce della visita, pacchetto e coppie sbagliate: spiegazione e si riprova |
| 6. Già completata | ✅ | Claude Code, 2026-12-23 | compare *Salta l'introduzione* |
| 7. Solo tastiera | ✅ | Claude Code, 2026-12-23 | solo Tab e Invio, dalla storia alla fine del livello 2: COMPLETATA |
| 8. 844 × 390 | ✅ | Claude Code, 2026-12-23 | Playwright, solo clic; la finestra si scorre |
| 9. Clic veloci | ✅ | Claude Code, 2026-12-23 | clic a raffica nella storia, doppio clic su una rete sbagliata (conta un errore), raffica su *Avanti* (nessun passo saltato), uscita durante l'attesa dei 2 s |
| Smartphone vero | non provato | | |
