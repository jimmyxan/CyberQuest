# Manuale: Man in the middle (`bh_mitm`)

- **Autore:** modugnoclaudio (con Claude Code)
- **Stato:** giocabile (storia iniziale, due livelli e prova finale)
- **Aggiornato il:** 2026-12-23
- **Specifica:** [`docs/blackhat_mitm.md`](../../../../docs/blackhat_mitm.md)

## 1. In breve
Il giocatore scopre che cos'è un man in the middle e come ci si difende. Prima Bruno, il gestore del Data Bar, racconta la storia di Lena e Marco (3 schermate animate, 8 momenti). Nel livello 1 il giocatore crea una rete Wi-Fi gemella di quella del bar e il telefono di prova di Teo ci passa da solo; nel livello 2 scopre che cosa vede chi sta in mezzo: niente sulla banca in HTTPS, la password e la pagina di ricarica sul vecchio sito in HTTP. Prima delle azioni più importanti deve prevedere che cosa succederà; in ogni livello sceglie le due difese giuste. Alla fine una prova di 3 situazioni nuove, fuori dal bar. Dura circa 9–11 minuti.

## 2. Come si gioca

**Storia iniziale** (3 schermate, 8 momenti: 2, 2 e 4; *Salta l'introduzione* solo se `done`). *Avanti* / *Indietro*, oppure frecce destra e sinistra. L'ultimo *Avanti* diventa *Inizia il livello 1*.

1. *Un messaggio per Marco*: Lena, nel bar, scrive a Marco con una vecchia app non cifrata; la busta va e torna.
2. *Il terzo incomodo*: un hacker accende una rete con lo stesso nome e il segnale più forte; il portatile di Lena ci passa da solo.
3. *Legge, cambia, inventa*: l'hacker legge il codice del lucchetto e cambia l'orario (8 → 10); vignette delle 20:00 e delle 22:00. Bruno autorizza la prova solo con il telefono di prova e con Teo.

**Livello 1 – La rete gemella.** In alto la richiesta del passo (resta finché il passo non è completato), sotto tre riquadri: 1 il telefono di Teo, 2 quello che fai tu, 3 la rete e lo scontrino. Sotto, il percorso dei dati e la riga dell'esito. Chi sbaglia legge una spiegazione e riprova: non si resta mai bloccati. Il pulsante *Indizio* mostra un primo suggerimento; dopo 2 errori nel passo si può vedere la soluzione (−10 punti, tranne nella fase Attacca).

**Soluzione completa:**
1. *Osserva 1*: tocca `DataBar_Ospiti` nel telefono.
2. *Osserva 2*: tocca sullo scontrino `Wi-Fi: DataBar_Ospiti` e `Password: caffe2026`.
3. *Attacca 1–3*: nome `DataBar_Ospiti` (sbagliate: `DataBar_Guest`, `DataBar_0spiti` con lo zero), password `caffe2026` (sbagliate: nessuna password, `caffe2025` dell'anno scorso), posizione *vicino ai tavoli* (sbagliate: in macchina fuori, dietro al bancone).
4. *Attacca 4 – previsione*: *Passa da solo alla tua rete, senza chiedere niente*.
5. *Attacca 5*: *Accendi la rete finta*. Il telefono passa da solo alla tua rete; nel riquadro 3 i telefoni collegati al router del bar scendono da 4 a 3 e la tua rete ne ha 1.
6. *Correggi*: spunta *Disattivare la connessione automatica* e *Per le cose importanti, dati mobili o VPN*, poi *Applica i due consigli*. Spuntare è gratis; il pulsante *Prova −1* accanto a ogni consiglio ne mostra l'effetto da solo e costa 1 punto (una volta per consiglio).
7. *Verifica 1 – previsione*: *Il telefono non si collega da solo, e la banca non passa da te*.
8. *Verifica 2*: *Riaccendi la rete finta*; dopo 2 secondi arriva il secondo esito.
9. Riepilogo del livello 1, poi *Inizia il livello 2*.

**Livello 2 – Cosa vede chi sta in mezzo.** Teo è ancora sulla rete finta.

**Soluzione completa del livello 2:**
1. *Osserva*: spunta *Il nome del sito*, *L'ora*, *Quanti dati passano*, *L'indirizzo del telefono di Teo* e premi *Conferma*. Nel riquadro 3 *Che cosa ottieni* segue l'attacco: password della banca, della tessera e 10 € della ricarica (sì, no, non ancora).
2. *Attacca 1*: prova i tre tentativi (pacchetto cifrato, certificato falso, HTTP). Falliscono tutti; il passo finisce con il terzo.
3. *Attacca 2*: tocca il pacchetto *Modulo d'accesso* (`utente=teo password=gatto123`).
4. *Attacca 3 – previsione*: *La stessa pagina, ma con il tuo conto*.
5. *Attacca 4*: *Sostituisci con DATABAR-07*: il conto di prova ha un codice quasi uguale a quello del bar (`DATABAR-01`), come fanno i truffatori. I 10 € della ricarica arrivano lì.
6. *Correggi*: spunta *Il bar porta il sito della tessera su HTTPS* e *Teo non prosegue quando il browser avvisa*, poi *Applica* (anche qui *Prova −1*).
7. *Verifica 1 – previsione*: *Niente: né la password né i 10 €*. Finché non si risponde, *Che cosa ottieni* segna «non ancora» per la tessera e i 10 €.
8. *Verifica 2*: *Riprova l'attacco*; dopo 2 secondi la ricarica arriva a `DATABAR-01`.
9. Riepilogo del livello 2, poi *Prova finale*.

**Prova finale** (3 domande, una alla volta; ogni risposta ha la sua spiegazione, si riprova finché non è giusta):
1. Aeroporto, rete conosciuta che si collega da sola, conto in banca → *Uso i dati mobili*.
2. Sito della palestra in HTTP che chiede la password → *Torno indietro e avviso la palestra*.
3. Posta sul Wi-Fi dell'hotel con «La connessione non è privata» → *Chiudo e uso i dati mobili*.

Poi il resoconto finale (punti dei due livelli e risposte giuste al primo tentativo) e *Torna al gioco* → `play` restituisce `true`.

**Punteggio:** ogni livello ha il suo e parte da 100; −2 per errore nelle fasi Osserva e Correggi e nelle previsioni; −1 per ogni difesa provata da sola con *Prova*; −10 per una soluzione vista (non nella fase Attacca, tranne le previsioni); minimo 40. Le scelte di nome, password e posizione e i tentativi falliti non tolgono punti. La prova finale non ha punti: conta le risposte giuste al primo tentativo.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (copiata dal modello) e `start`: storia iniziale (`intro`), un livello (`game`, con `renderAsk`, `renderPath` e, per livello, `renderPhone`/`renderMiddle`/`renderRight` e `renderPhone2`/`renderMiddle2`/`renderRight2`), riepilogo di un livello (`recap`), prova finale (`quiz`) e resoconto finale (`final`) |
| `logic.js` | regole senza DOM né testi: `newGame`, mosse (livello 1: `tapNet`, `pickLine`, `choose`, `power`; livello 2: `tryWay`, `openPacket`, `swap`; comuni: `choose` per le previsioni, `toggleDefence`, `tryDefence`, `confirm`, `verify`; prova finale: `startQuiz`, `question`, `answer`, `nextQuestion`), suggerimenti, punteggio, `next`, e `view(g)` che dice che cosa mostrano telefono, percorso e riquadri |
| `logic.test.js` | 25 test: ogni passo dei due livelli, previsioni, opzioni sbagliate, le 6 coppie di difese di ogni livello e il costo di *Prova*, telefoni collegati e «che cosa ottieni», prova finale, suggerimenti e punteggio, passaggio tra i livelli, stesse chiavi IT/EN |
| `data.js` | passi (`STEPS`), reti, scontrino, scelte della rete finta e delle previsioni, difese, tentativi, pacchetti, siti e conti di prova, momenti della storia (`INTRO`), domande della prova finale (`QUIZ`) |
| `texts.js` | tutti i testi, in italiano e inglese, con le stesse chiavi |
| `scene.js` | disegni SVG della storia (scena e due vignette); i testi arrivano da `texts.js` |
| `style.css` | aspetto; ogni regola comincia con `#mg-bh_mitm` |
| `prova.html` | pagina di prova del modello, non modificata |

Ogni mossa restituisce `{ out: 'right' | 'wrong' | 'info', why }` e `index.js` sceglie il testo da mostrare. Dopo ogni mossa `render()` ridisegna tutto partendo dallo stato `g` e da `view(g)`. `next(g)` passa al passo successivo; alla fine di un livello `g.recap` indica il livello finito e compare il suo riepilogo; dopo l'ultimo `g.won` diventa vero, `startQuiz` apre la prova finale (`g.quiz`) e dopo l'ultima domanda il resoconto con *Torna al gioco* chiude l'attività. Nella fase Correggi `g.set` sono le difese spuntate, `g.preview` quella in prova da sola e `g.applied` la coppia applicata: telefono e percorso mostrano l'effetto di `preview` o di `applied`.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Punteggio | `logic.js`, `SCORE` | 100, −10, −2, −1, minimo 40 | punti di partenza, costo della soluzione, di un errore, di una difesa provata da sola |
| Errori prima della soluzione | `logic.js`, `HINT2_AFTER` | 2 | quando si sblocca *Mostra la soluzione* |
| Livelli giocabili | `data.js`, `BUILT` | 2 | dopo l'ultimo l'attività è completata |
| Pausa tra i due esiti della verifica | `index.js`, `SECOND` | 2000 ms | |
| Clic ignorati dopo un cambio di schermata | `index.js`, `GUARD` | 300 ms | evita i doppi clic |
| Nome, password, vecchia e nuova password del Wi-Fi | `data.js`, `WIFI` | `DataBar_Ospiti`, `caffe2026`, `caffe2025`, `luna5812` | |
| Telefoni collegati al router del bar | `data.js`, `PHONES` | 4 | riquadro 3 del livello 1 |
| Domande della prova finale | `data.js`, `QUIZ`; testi in `texts.js`, `quiz` | 3 | ordine delle risposte mescolato |
| Reti nell'elenco del telefono | `data.js`, `NETWORKS` | 3 reti | |
| Password di Teo, punti, conti e importo della ricarica | `data.js`, `TEO`, `ACCOUNTS` | `gatto123`, 120, `DATABAR-01`, `DATABAR-07`, 10 € | dati inventati |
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
- [ ] Provare con qualche compagno se le previsioni e la prova finale sono chiare o troppo facili

## 8. Scelte e differenze dalla specifica
- **Stato in `logic.js`:** la specifica prevede anche `state.js`, come `bh_sqli`; con un solo livello lo stato sta in `newGame` di `logic.js`. Si può separare quando arrivano gli altri livelli.
- **"Connesso" al posto di "Collegato":** il telefono disegnato usa la parola dei telefoni veri; la spiegazione dell'errore è stata adattata.
- **Due livelli invece di cinque:** per ridurre il tempo di gioco claudio ha tenuto il livello 1 (rete gemella) e, come livello 2, quello che nella specifica era il livello 3 (cosa vede chi sta in mezzo), accorciato: l'Osserva ha un passo solo e i passi "aspetta un pacchetto" e "tocca la password" sono uniti. Portale falso, email con l'IBAN e consigli di Bruno sono tolti.
- **Password sul telefono:** il campo password del sito della tessera mostra sempre i pallini, come un telefono vero; la difesa "asterischi" resta tra quelle sbagliate.
- **Spiegazioni:** nella specifica la spiegazione sta "sotto ogni scelta"; qui sta nella riga dell'esito, separata dalla richiesta, come in `bh_sqli`.
- **Livello e fasi nell'intestazione:** per far stare tutto a 1280 × 720 senza scorrere, nome del livello e fasi stanno nella barra in alto.
- **Storia iniziale:** ricavata dalla prova approvata (`bh_mitm_intro_prova.html`); il selettore di lingua della prova non c'è più (la lingua arriva da `play`). Dopo la revisione è scesa da 11 a 8 momenti: tolta la risposta di Marco cambiata, uniti i momenti brevi.
- **Aggiunte rispetto alla specifica** (revisione richiesta da claudio): previsioni prima di *Accendi*, *Sostituisci* e delle verifiche; opzioni sbagliate credibili; *Prova −1* nella fase Correggi; telefoni collegati e «che cosa ottieni» nel riquadro 3; prova finale di 3 situazioni.

## 9. Verifiche
| Prova (guida §5) | Esito | Chi e quando | Note |
|---|---|---|---|
| Test automatici | ✅ | Claude Code, 2026-12-23 | 25 test; copertura di `logic.js`: 100% righe, 98,6% rami |
| 1. Fino alla fine, italiano | ✅ | Claude Code, 2026-12-23 | 1280 × 720, Playwright, storia, due livelli e prova finale; controlli della prova tutti ✓ |
| 2. Inglese | ✅ | Claude Code, 2026-12-23 | COMPLETATA a 1280 × 720 e 844 × 390; un test controlla che nei testi inglesi non restino parole italiane comuni |
| 3. Esci e riavvia | ✅ | Claude Code, 2026-12-23 | USCITA, poi riparte dalla storia |
| 4. Esc | ✅ | Claude Code, 2026-12-23 | durante la storia animata: USCITA, nessun errore |
| 5. Errori | ✅ | Claude Code, 2026-12-23 | rete, nome, password, posizione, previsioni, voce della visita, coppie sbagliate, risposta sbagliata nella prova finale: spiegazione e si riprova |
| 6. Già completata | ✅ | Claude Code, 2026-12-23 | compare *Salta l'introduzione* |
| 7. Solo tastiera | ✅ | Claude Code, 2026-12-23 | solo Tab e Invio, dalla storia alla fine della prova finale, con un *Prova −1*: COMPLETATA |
| 8. 844 × 390 | ✅ | Claude Code, 2026-12-23 | Playwright, solo clic, IT e EN; la finestra si scorre |
| 9. Clic veloci | ✅ | Claude Code, 2026-12-23 | clic a raffica nella storia, doppio clic su una rete sbagliata (conta un errore), raffica su *Avanti* (nessun passo saltato), uscita durante l'attesa dei 2 s |
| Smartphone vero | non provato | | |

## 10. Modifiche
- 2026-12-26 (richiesta di valx): riscritta la previsione della Verifica del livello 2, poco chiara; nuovo titolo del riquadro delle previsioni; *Che cosa ottieni* non svela più la risposta. Su computer nessun riquadro scorre più (da 1280 × 720 in su): nella fase Correggi la colonna centrale è più larga e i pacchetti stanno nel riquadro 3, una riga ciascuno (nel livello 2 al posto dei conti); con la finestra bassa (fino a 800 px) gli spazi sono più stretti.
