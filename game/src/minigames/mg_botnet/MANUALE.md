# Manuale: Botnet – Analisi del traffico e difesa da un attacco DDoS (`mg_botnet`)

- **Autore:** AndreaGio2243
- **Stato:** pronta
- **Aggiornato il:** 2026-12-14
- **Specifica:** `docs/malwaregroove_botnet.md` (pull request #13, ancora da unire al momento della scrittura)

## 1. In breve
Il giocatore aiuta il responsabile di una centrale informatica sotto attacco DDoS da parte di una botnet che nessuno controlla più (il server C&C è offline). Legge un grafico e una tabella del traffico, riconosce il DDoS, individua i tre bot evitando un falso positivo, sceglie la contromisura giusta, associa quattro tecniche di difesa alla loro funzione e decide come bonificare i dispositivi infetti. Dura circa 5–8 minuti.

## 2. Come si gioca
In alto c'è sempre la **scena** della sala: rack con le spie (rosse → gialle → verdi, con una scritta di stato accanto), monitor che lampeggia finché c'è l'allarme, mappa dei quartieri (le linee C, D ed E pulsano più veloci) e la faccia del responsabile (preoccupata, poi sollevata). Sotto, le schermate in ordine:

1. **Tutorial (Fase 1), 3 schermate:** dialogo d'introduzione con il pulsante facoltativo "Cos'è una botnet?" (spiega bot e C&C, poi "Torna al dialogo" riporta al dialogo iniziale), poi con "Continua" la spiegazione di IP, mittente e destinatario. Se l'attività è già completata, c'è "Salta il tutorial" che porta alla postazione 1.
2. **Postazione 1 – Traffico (Fase 2):** grafico delle richieste totali dell'ultima ora (piatto, poi il picco), tabella dei 7 IP verso 10.0.0.1 e valore normale 5–15. Domanda a 4 risposte, in ordine casuale (vedi sotto). Sbagliata: suggerimento (confronta col valore normale, conta i quartieri), si riprova. Giusta: conferma più la battuta del responsabile sui bot che possono essere migliaia.
3. **Postazione 2 – Dispositivi (Fase 3):** 7 schede con tutti gli indizi. Si selezionano con clic o tocco, oppure con le frecce più E o Spazio, poi *Verifica*. Messaggi d'errore, in quest'ordine di priorità: Biblioteca selezionata (falso positivo), dispositivo regolare selezionato (con il nome del dispositivo), bot mancante. Giusta: il messaggio della specifica più la nota sul C&C 203.0.113.66.
4. **Postazione 3 – Contromisure (Fase 4):** domanda sull'intervento, con la spiegazione della specifica per ogni risposta. Dopo la giusta le spie diventano gialle. Poi l'associazione: si sceglie una tecnica a sinistra e poi una funzione a destra. Sbagliata: suggerimento sulla tecnica scelta. Giusta: tutti e due i pulsanti diventano ✓ e sotto compare la spiegazione. Alla quarta associazione le spie diventano verdi e il monitor smette di lampeggiare.
5. **Bonifica (Fase 5):** domanda del responsabile a 3 risposte, con le spiegazioni della specifica.
6. **Fine:** Medaglia della Rete, faccia sollevata, linee della mappa normali, pulsante *Torna al gioco* → `play` restituisce `true`.

**Le risposte delle tre domande a scelta sono mescolate a ogni partita**: la lettera della risposta giusta cambia (A, B, C o D), quindi la soluzione indica il testo, non la lettera.

**Soluzione completa:** Continua → Vai alla postazione 1 → **Attacco DDoS** → Vai alla postazione 2 → seleziona **Telecamera, Router, Termostato smart** → Verifica → Vai alla postazione 3 → **Applicare un sistema di filtraggio del traffico** → Configura le difese → **Firewall** = Filtra…, **Rate Limiting** = Limita…, **Sistemi anti-DDoS** = Identificano…, **Segmentazione** = Divide… → Torna dal responsabile → **Avvisare i quartieri di rimuovere il malware…** → Concludi la missione → Torna al gioco.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (dal modello, non modificata) e `start`: scena, schermate, input |
| `logic.js` | regole senza DOM: risposte giuste, `evaluateSelection`, `matches`/`allMatched`, `sceneFor` (stato della scena per fase), `chartPoints`, `isHotZone` |
| `logic.test.js` | 18 test della logica e dei testi |
| `data.js` | dati simulati: IP, dispositivi, valore normale, storico del grafico, indici delle risposte, tecniche |
| `texts.js` | tutti i testi, italiano e inglese, con le stesse chiavi |
| `style.css` | aspetto; ogni regola comincia con `#mg-mg_botnet` |
| `prova.html` | pagina di prova della guida, non modificata |

Funzioni di `start` in `index.js`, una per schermata: `intro` (⇄ `botnetInfo`, facoltativa, che torna a `intro`) → `ipInfo` → `traffic` → `devices` → `defense` → `match` → `cleanup` → `ending`. `show(stage, ...)` cambia schermata e aggiorna scena e indicatore della postazione. `quiz({...})` costruisce le domande a scelta (usata da traffico, contromisure e bonifica) e ne mescola le risposte con `shuffledOrder` di `logic.js`: la lettera segue la posizione a schermo, la risposta giusta resta quella di `ANSWERS`. `buildScene()` disegna la scena in SVG, e `scene.set(stage)` la aggiorna usando `sceneFor` di `logic.js`.

**Protezione dai doppi clic:** `button()` ignora i clic arrivati entro 300 ms da un cambio di schermata (`mark()`), così un doppio clic non salta una schermata.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Dispositivi e richieste al secondo | `data.js`, `DEVICES` | 7 dispositivi, come la specifica | tabelle delle postazioni 1 e 2; `kind` decide bot / falso positivo / normale |
| Valore normale | `data.js`, `NORMAL` | 5–15 | nota sotto la tabella |
| Curva del grafico | `data.js`, `TRAFFIC_HISTORY` | 12 valori (uno ogni 5 min), picco 2858 | forma del grafico; il massimo diventa l'etichetta in alto |
| Risposte giuste | `data.js`, `ANSWERS` | 1 per tutte (la B della specifica) | indice della risposta giusta nell'elenco di `texts.js`, prima del mescolamento |
| Ordine delle funzioni | `data.js`, `FUNCTION_ORDER` | anti-DDoS, segmentazione, firewall, rate limiting | ordine della colonna di destra |
| Stato della scena per fase | `logic.js`, `sceneFor` | rosso fino alle contromisure, giallo dopo il filtro, verde dopo le associazioni | colore delle spie, allarme del monitor, linee, faccia |
| Pausa anti doppio clic | `index.js`, `button()` | 300 ms | tempo in cui i clic dopo un cambio di schermata sono ignorati |
| Ritmo del lampeggio e delle linee | `style.css`, `.alarm .screen`, `.link`, `.hot .link.bot` | 1 lampeggio/s; linee 2,4 s e 0,7 s | restare sotto i 3 lampeggi al secondo (RNF-9.1) |

## 5. Per l'integrazione
- **Nome:** Botnet e DDoS / Botnet and DDoS
- **Voce dell'Enciclopedia**, massimo 60 parole per lingua:
  - IT: Una botnet è una rete di dispositivi infettati (bot) comandati da un server C&C. Usata per un attacco DDoS, sommerge un server di richieste da molti punti. Si riconosce confrontando il traffico con quello normale e valutando più indizi, non solo il volume. Ci si difende con firewall, rate limiting e sistemi anti-DDoS, poi si bonificano i dispositivi infetti. (59 parole)
  - EN: A botnet is a network of infected devices (bots) controlled by a C&C server. Used for a DDoS attack, it floods a server with requests from many places. You spot it by comparing traffic with normal levels and weighing several clues, not just volume. Defences are firewalls, rate limiting and anti-DDoS systems; then the infected devices must be cleaned. (59 parole)
- **Dove metterla nella mappa:** in Malware Groove, in un interno `house_mg_botnet` ("centrale informatica"), con l'oggetto `activity` `mg_botnet` su una postazione o accanto al responsabile della centrale (NPC `story = true`). La specifica descrive una sala con tre postazioni, rack e mappa a muro; i cartelli della mappa parlano già di tre postazioni.
- **Richieste al motore:**
  - Gli effetti nella stanza vera descritti dalla specifica (§1.3): spie del rack verdi/gialle/rosse, monitor che lampeggia, linee della mappa a muro, espressione del responsabile, e il fatto che tornino normali ad attività completata. Servirebbero oggetti `anim` con uno stato legato al completamento di `mg_botnet`. **Soluzione provvisoria:** la stessa scena è disegnata in SVG in cima alla finestra dell'attività.
  - Movimento tra tre postazioni separate con il tasto E (specifica §1.3). **Soluzione provvisoria:** le tre postazioni sono passi successivi della stessa finestra, con l'indicatore "Postazione N di 3" (come chiede la guida, §1).
  - La "Medaglia della Rete" (§1.5) è solo mostrata a schermo: se il gioco deve conservarla (es. nell'Enciclopedia o nel profilo), va aggiunta dal motore.
- **Crediti:** nessuno. Tutta la grafica è SVG e CSS disegnati qui; IP di esempio della documentazione (10.x privati, 203.0.113.66 è un indirizzo riservato per la documentazione, RFC 5737).

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| bassa | Dopo ogni cambio di schermata il focus va sulla finestra (come nel modello della guida): chi usa la tastiera deve premere Tab per raggiungere il primo pulsante | `index.js`, `show()` | tastiera, cambiare schermata, premere Invio | portare il focus sul primo pulsante del corpo, ma attenzione all'Invio tenuto premuto |
| bassa | A 844 × 390 la scena e l'intestazione occupano circa 110 px su 390: le schede dei dispositivi richiedono scorrimento | `style.css`, media query finale | prova.html → "Apri a misura di smartphone" | nascondere la scena sotto una certa altezza, o rimpicciolirla ancora |

## 7. Da completare
- [ ] Unire la specifica (PR #13) prima di questa attività, così il riferimento in `docs/` esiste in `main`
- [ ] Revisione dei testi inglesi da parte di qualcuno del gruppo
- [ ] Prova su uno smartphone vero (le prove sono state fatte con Chromium a 844 × 390)
- [ ] Effetti nella stanza vera, quando esisterà l'interno (vedi Richieste al motore)

## 8. Scelte e differenze dalla specifica
- **Una sola finestra:** le tre postazioni sono passi in sequenza, non oggetti separati della stanza (guida §1, caso particolare `mg_botnet`). Niente movimento con le frecce dentro la finestra.
- **Scena in SVG** al posto degli effetti nella stanza (§1.3), con una scritta di stato accanto alle spie, così il colore non è l'unico segnale.
- **Spie gialle:** la specifica dice "da verdi a gialle e poi rosse durante l'attacco". Qui sono rosse dall'inizio (l'attacco è già in corso quando entri), **gialle** dopo aver scelto il filtraggio e **verdi** dopo le associazioni (fine della Fase 4, come la specifica).
- **Il monitor** lampeggia 1 volta al secondo (limite: 3) e con "riduci movimento" resta rosso fisso, senza lampeggiare. Le linee della mappa pulsano in modo graduale, senza lampeggiare.
- **Fase 2:** la spiegazione di IP, mittente e destinatario è la terza schermata del tutorial, per restare entro le 3 schermate.
- **Fase 3:** oltre a frecce ed E funzionano Spazio, Invio, clic e tocco. Se ci sono più errori insieme se ne mostra uno solo, con priorità Biblioteca → dispositivo regolare → bot mancante. Al messaggio "dispositivo regolare" è aggiunto il nome del dispositivo. La nota sul C&C (203.0.113.66) è mostrata dopo la selezione giusta, per non dare la soluzione prima.
- **Fase 4:** i suggerimenti per le associazioni sbagliate non sono nella specifica: li ho scritti io (`matchHint` in `texts.js`). Le spiegazioni delle associazioni giuste restano visibili in un elenco.
- **Risposte mescolate:** nella specifica la risposta giusta è sempre la B. Qui l'ordine delle risposte cambia a ogni partita (richiesta di Andrea dopo la prova), così non si impara la lettera a memoria. L'associazione delle tecniche resta in ordine fisso (`FUNCTION_ORDER`).
- **Testi aggiunti:** saluto con il nickname, frase del responsabile prima della domanda sulle contromisure, frase finale, tutti i testi in inglese.
- **Risposta giusta della Fase 2:** al suggerimento della specifica ho aggiunto una conferma che riassume le anomalie (`trafficRight`).

## 9. Verifiche
| Prova (guida §5) | Esito | Chi e quando | Note |
|---|---|---|---|
| Test automatici | ✅ | Claude Code, 2026-12-14 | 18 test, copertura di `logic.js`: 100% delle righe, 97% dei rami |
| 1. Fino alla fine, italiano | ✅ | Claude Code con Playwright (Chromium 160), 2026-12-14 | COMPLETATA, tutti i controlli di prova.html ✓ |
| 2. Inglese | ✅ | idem | COMPLETATA, nessuna parola italiana trovata nei testi a schermo |
| 3. Esci e riavvia | ✅ | idem | USCITA, poi riparte dalla schermata "Missione" |
| 4. Esc | ✅ | idem | USCITA |
| 5. Errori | ✅ | idem | 17 risposte sbagliate in tutte le fasi: ognuna ha la sua spiegazione, poi COMPLETATA |
| 6. Già completata | ✅ | idem | "Salta il tutorial" porta alla postazione 1; senza "già completata" il pulsante non c'è |
| 7. Solo tastiera | ✅ | idem | Tab, Invio, Spazio, frecce ed E: COMPLETATA |
| 8. 844 × 390 | ✅ | idem | solo clic, COMPLETATA, nessuno scorrimento orizzontale |
| 9. Clic veloci | ✅ | idem | doppi e tripli clic: nessuna schermata saltata, nessun errore |
