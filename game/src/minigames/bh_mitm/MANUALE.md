# Manuale: Man in the middle (`bh_mitm`)

- **Autore:** modugnoclaudio (con Claude Code)
- **Stato:** giocabile (storia iniziale e livello 1 di 5)
- **Aggiornato il:** 2026-12-23
- **Specifica:** [`docs/blackhat_mitm.md`](../../../../docs/blackhat_mitm.md)

## 1. In breve
Il giocatore scopre che cos'è un man in the middle e come ci si difende. Prima Bruno, il gestore del Data Bar, racconta la storia di Lena e Marco (3 schermate animate). Poi, nel livello 1, il giocatore crea una rete Wi-Fi gemella di quella del bar, vede il telefono di prova di Teo passarci da solo e sceglie i due consigli che lo proteggono. Dura circa 5 minuti. I livelli 2–5 della specifica non sono ancora costruiti: per ora l'attività finisce dopo il livello 1 e risulta completata.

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
7. Riepilogo del livello, poi *Torna al gioco* → `play` restituisce `true`.

**Punteggio:** parte da 100; −2 per errore nelle fasi Osserva e Correggi; −10 per una soluzione vista; minimo 40. Nella fase Attacca errori e soluzioni non tolgono punti.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (copiata dal modello) e `start`: storia iniziale (`intro`), livello (`game`, con `renderAsk`, `renderPhone`, `renderMiddle`, `renderRight`, `renderPath`), riepilogo finale (`recap`) |
| `logic.js` | regole senza DOM né testi: `newGame`, mosse (`tapNet`, `pickLine`, `choose`, `power`, `toggleDefence`, `confirm`, `verify`), suggerimenti, punteggio, `next`, e `view(g)` che dice che cosa mostrano telefono, percorso e riquadri |
| `logic.test.js` | 15 test: ogni riga delle tabelle 7.1–7.4 della specifica, le 6 coppie di difese, suggerimenti e punteggio, stesse chiavi IT/EN |
| `data.js` | passi (`STEPS`), reti, scontrino, scelte della rete finta, difese, siti che passano, momenti della storia |
| `texts.js` | tutti i testi, in italiano e inglese, con le stesse chiavi |
| `scene.js` | disegni SVG della storia (scena e due vignette); i testi arrivano da `texts.js` |
| `style.css` | aspetto; ogni regola comincia con `#mg-bh_mitm` |
| `prova.html` | pagina di prova del modello, non modificata |

Ogni mossa restituisce `{ out: 'right' | 'wrong' | 'info', why }` e `index.js` sceglie il testo da mostrare. Dopo ogni mossa `render()` ridisegna tutto partendo dallo stato `g` e da `view(g)`. `next(g)` passa al passo successivo; dopo l'ultimo passo del livello 1 (`BUILT = 1`) `g.won` diventa vero e compare il riepilogo.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Punteggio | `logic.js`, `SCORE` | 100, −10, −2, minimo 40 | punti di partenza, costo della soluzione, costo di un errore |
| Errori prima della soluzione | `logic.js`, `HINT2_AFTER` | 2 | quando si sblocca *Mostra la soluzione* |
| Livelli giocabili | `data.js`, `BUILT` | 1 | dopo l'ultimo compare la fine della prova |
| Pausa tra i due esiti della verifica | `index.js`, `SECOND` | 2000 ms | |
| Clic ignorati dopo un cambio di schermata | `index.js`, `GUARD` | 300 ms | evita i doppi clic |
| Nome, password e nuova password del Wi-Fi | `data.js`, `WIFI` | `DataBar_Ospiti`, `caffe2026`, `luna5812` | |
| Reti nell'elenco del telefono | `data.js`, `NETWORKS` | 3 reti | |
| Durata delle buste nella storia | `index.js`, `travel(..., ms)` | 900–1600 ms | |

## 5. Per l'integrazione
- **Nome:** Man in the middle / Man in the middle
- **Voce dell'Enciclopedia**, massimo 60 parole per lingua (pensata per l'attività completa, livelli 1–5):
  - IT: Un attaccante si mette tra te e il servizio che usi: una rete Wi-Fi finta, una pagina d'accesso falsa, un'email inserita in una conversazione. Legge e cambia ciò che non è cifrato. Difese: niente password nei portali Wi-Fi, verifica in due passaggi, mai ignorare gli avvisi del browser, conferma ogni cambio di IBAN con un altro canale.
  - EN: An attacker gets between you and the service you use: a fake Wi-Fi network, a fake login page, an email slipped into a conversation. They read and change whatever is not encrypted. Defences: no passwords on Wi-Fi portals, two-step verification, never ignore browser warnings, confirm any IBAN change through another channel.
- **Dove metterla nella mappa:** interno `house_bh_mitm` (Data Bar), oggetto `activity` con `id = bh_mitm` sul tavolino con il telefono di prova; Bruno al bancone (NPC della storia, `gender = m`). L'interno è preparato in un altro branch (`claude/project-thread-mwmhh6`).
- **Richieste al motore:** ricordare il livello raggiunto, per ripartire da lì quando ci saranno i livelli 2–5 (oggi si riparte dalla storia; con `done` la si può saltare).
- **Crediti:** nessun materiale di terzi. Disegni SVG originali, nessuna immagine, font o file esterno.

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| alta | L'attività risulta completata dopo il solo livello 1: con i livelli 2–5 la voce dell'Enciclopedia parlerà di cose non ancora viste | `data.js`, `BUILT`; `index.js`, `recap` | gioca fino in fondo | quando arrivano gli altri livelli, `BUILT` sale e `recap` passa al livello successivo |
| media | A 844 × 390 i tre riquadri sono stretti e la finestra si scorre; dopo ogni mossa l'esito viene portato in vista con uno scorrimento | `style.css`, `@media (max-height: 440px)`; `index.js`, `act` | apri la prova a misura di smartphone | provarla su un telefono vero |
| bassa | La storia usa `innerHTML` per inserire i disegni SVG di `scene.js`; dentro ci sono solo testi di `texts.js` (nessun testo del giocatore) | `index.js`, `intro` | — | se un giorno ci finisce il nickname, passarlo con `textContent` |
| bassa | Le buste della storia si muovono con `requestAnimationFrame`: con *riduci movimento* compaiono direttamente all'arrivo | `index.js`, `travel` | — | — |

## 7. Da completare
- [ ] Livelli 2–5 della specifica (portale falso, cosa vede chi sta in mezzo, email con l'IBAN cambiato, consigli di Bruno)
- [ ] Riepilogo tra un livello e l'altro e scelta del livello per chi ha già completato l'attività
- [ ] Prova su smartphone vero e con un lettore di schermo
- [ ] Controllo con chi scrive `bh_sqli`: anche lì compare un utente "Teo"

## 8. Scelte e differenze dalla specifica
- **Stato in `logic.js`:** la specifica prevede anche `state.js`, come `bh_sqli`; con un solo livello lo stato sta in `newGame` di `logic.js`. Si può separare quando arrivano gli altri livelli.
- **"Connesso" al posto di "Collegato":** il telefono disegnato usa la parola dei telefoni veri; la spiegazione dell'errore è stata adattata.
- **Fine provvisoria:** dopo il livello 1 compare un riepilogo con la scritta "I livelli dal 2 al 5 sono ancora in costruzione" e *Torna al gioco* restituisce `true`.
- **Spiegazioni:** nella specifica la spiegazione sta "sotto ogni scelta"; qui sta nella riga dell'esito, separata dalla richiesta, come in `bh_sqli`.
- **Livello e fasi nell'intestazione:** per far stare tutto a 1280 × 720 senza scorrere, nome del livello e fasi stanno nella barra in alto.
- **Storia iniziale:** ricavata dalla prova approvata (`bh_mitm_intro_prova.html`); il selettore di lingua della prova non c'è più (la lingua arriva da `play`).

## 9. Verifiche
| Prova (guida §5) | Esito | Chi e quando | Note |
|---|---|---|---|
| Test automatici | ✅ | Claude Code, 2026-12-23 | 15 test; copertura di `logic.js`: 100% righe, 97% rami |
| 1. Fino alla fine, italiano | ✅ | Claude Code, 2026-12-23 | 1280 × 720, Playwright; controlli della prova tutti ✓ |
| 2. Inglese | ✅ | Claude Code, 2026-12-23 | COMPLETATA; un test controlla che nei testi inglesi non restino parole italiane comuni |
| 3. Esci e riavvia | ✅ | Claude Code, 2026-12-23 | USCITA, poi riparte dalla storia |
| 4. Esc | ✅ | Claude Code, 2026-12-23 | durante la storia animata: USCITA, nessun errore |
| 5. Errori | ✅ | Claude Code, 2026-12-23 | rete sbagliata, riga sbagliata, nome sbagliato, coppia sbagliata: spiegazione e si riprova |
| 6. Già completata | ✅ | Claude Code, 2026-12-23 | compare *Salta l'introduzione* |
| 7. Solo tastiera | ✅ | Claude Code, 2026-12-23 | solo Tab e Invio, dalla storia al riepilogo: COMPLETATA |
| 8. 844 × 390 | ✅ | Claude Code, 2026-12-23 | Playwright, solo clic; la finestra si scorre |
| 9. Clic veloci | ✅ | Claude Code, 2026-12-23 | clic a raffica nella storia, doppio clic su una rete sbagliata (conta un errore), raffica su *Avanti* (nessun passo saltato), uscita durante l'attesa dei 2 s |
| Smartphone vero | non provato | | |
