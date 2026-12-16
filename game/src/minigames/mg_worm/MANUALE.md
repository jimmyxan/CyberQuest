# Manuale: Worm – Simulazione della propagazione in rete (`mg_worm`)

- **Autore:** AndreaGio2243
- **Stato:** pronta (manca la prova su smartphone vero, vedi §9)
- **Aggiornato il:** 2026-12-16
- **Specifica:** `docs/malwaregroove_worm.md` (pull request #15)

## 1. In breve
Un Worm si propaga da solo nella rete degli uffici. Il giocatore, guidato da un tecnico informatico, studia la rete (nodi e collegamenti) e in una simulazione a turni usa pochi interventi, cioè patch e isolamento dei collegamenti, per salvare il Server Archivio. I livelli sono tre (facile, medio, difficile), con fino a 3 stelle ciascuno: impara anelli, nodi centrali, dispositivi senza patch e segmentazione. Con almeno 6 stelle **e** tutti e tre i livelli completati si apre una verifica finale di 4 domande. Dura circa 8–12 minuti.

## 2. Come si gioca
1. **Tutorial (Fase 1), 3 schermate:**
   - dialogo d'introduzione del tecnico;
   - nodi, collegamenti e differenza tra worm e virus;
   - regole dei turni, i due strumenti e la legenda.

   Se l'attività è già completata, c'è "Salta il tutorial".
2. **Scelta del livello:**
   - tre schede, ognuna con stelle, concetto e pulsante *Gioca* o *Rigioca*;
   - il livello 2 si apre con almeno 1 stella nel livello 1, il 3 con almeno 1 stella nel 2; se l'attività è già completata sono tutti aperti;
   - sotto, il tecnico dice cosa manca per la verifica finale: quante stelle e/o quali livelli.
3. **Livello, analisi della rete (Fase 2):**
   - schema della rete, legenda, uffici infetti all'inizio e interventi disponibili;
   - si possono selezionare i nodi per leggerne stato e collegamenti, ma non si interviene;
   - nessuna domanda e nessun indizio sulla soluzione;
   - nel livello 1 il tecnico accompagna ogni passaggio.
4. **Simulazione (Fasi 3 e 4):** si seleziona un nodo; nel pannello compaiono *Applica la patch* e *Isola X–Y* per ciascuno dei suoi collegamenti.
   - Ogni intervento consuma un turno: subito dopo il Worm si propaga, cioè ogni nodo vulnerabile collegato a un infetto da un collegamento non isolato diventa infetto.
   - *Avanza turno* = nessun intervento.
   - Se la patch non è permessa (nodo infetto, Switch, nodo già aggiornato, interventi finiti) compare il messaggio della specifica e il turno **non** passa.
   - La cronaca dei turni resta sotto.
5. **Fine della simulazione:** il Worm non ha più strade, oppure arriva al Server.
   - **Server infetto:** livello perso, suggerimento del tecnico, *Ricomincia il livello*.
   - **Server salvo:** stelle, con i tre criteri del livello segnati ★ o ☆, poi la domanda di riepilogo del tecnico (spiegazione per ogni risposta, si riprova finché non è giusta) e ritorno ai livelli.
   - Le stelle tengono il risultato migliore.
6. **Verifica finale (Fase 5):** 4 domande, risposte mescolate a ogni partita, una spiegazione per ogni risposta.
7. **Fine:** Medaglia della Protezione, tecnico sollevato, riepilogo delle stelle, *Torna al gioco* → `play` restituisce `true`.

**Soluzione completa (9 stelle):**
- **Livello 1:** *Gioca* → *Avvia* → B → *Applica la patch* → *Risultato* → *Rispondi al tecnico* → **A–B**.
- **Livello 2:** E → patch → F → patch → *Risultato* → **Ufficio E**.
- **Livello 3:** E → patch → Switch → *Isola C–Switch* → *Isola F–Switch* → *Risultato* → **3**.
- **Verifica finale:** "…propagarsi autonomamente…", "…correggere vulnerabilità…", "Non basta: la patch previene…", "…separare le zone della rete…" → *Concludi la missione* → *Torna al gioco*.

Le lettere delle risposte cambiano a ogni partita: per questo la soluzione indica il testo e non la lettera.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (dal modello, non modificata) e `start`: schermate, schema della rete, pannello, domande |
| `logic.js` | regole senza DOM: `newRun`, `playTurn` (intervento + propagazione), `threatened`, `checkPatch`/`checkCut`, `starsFor`, `isUnlocked`, `progress` (regola della verifica finale), `keepBest`, `shuffledOrder` |
| `logic.test.js` | 24 test: tutte le tabelle della specifica, le trappole, le soluzioni, la ricerca esaustiva del livello 3, la regola 6 stelle + 3 livelli, i testi |
| `data.js` | le tre reti (nodi, posizioni, collegamenti, budget, criteri delle stelle), `STARS_NEEDED`, indici delle risposte giuste |
| `texts.js` | tutti i testi, italiano e inglese, con le stesse chiavi |
| `style.css` | aspetto; ogni regola comincia con `#mg-mg_worm` |
| `prova.html` | pagina di prova della guida, non modificata |

**Schermate in `start`:** `tutorial(pagina)` → `levels()` → `runLevel(i)` (analisi e simulazione nella stessa schermata, `started` dice in quale fase si è) → `result(i, run)` → `summary(i)` → `levels()`… → `finalQuiz(n)` → `ending()`.

**Funzioni e meccanismi:**
- `buildBoard(level, onSelect)` disegna lo schema:
  - un SVG per collegamenti, forbici e zone;
  - **pulsanti HTML veri** per i nodi, posizionati in percentuale, così mouse, tocco e tastiera funzionano subito e i pulsanti restano di almeno 44 px;
  - `board.update(run, selected)` aggiorna classi, icone e `aria-label`.
- **La partita di un livello** (`run`) non si modifica: ogni turno `playTurn` ne restituisce una nuova. Lo stato vive solo in memoria, nella chiusura di `start`.
- **Protezione dai doppi clic:** `button()` ignora i clic arrivati entro 300 ms da un cambio di schermata o da un turno (`mark()`). Sei clic veloci su *Avanza turno* giocano un turno solo.
- **Tab che gira:** un ascoltatore su `root` fa ricominciare Tab e Shift+Tab dentro la finestra, così il focus non esce mai verso la pagina e il motore.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Reti dei livelli | `data.js`, `LEVELS[i].nodes`, `links` | quelle della specifica | nodi, stato iniziale (`start`), collegamenti; `at` e `via` servono solo al disegno |
| Interventi per livello | `data.js`, `LEVELS[i].budget` | 2, 2, 3 | quanti interventi si possono fare |
| Criteri delle stelle | `data.js`, `LEVELS[i].stars` | quelli della specifica | `maxInfected` e `safe` per la 2ª e la 3ª stella (la 1ª = Server salvo) |
| Stelle per la verifica finale | `data.js`, `STARS_NEEDED` | 6 | soglia; in più servono sempre tutti i livelli completati (`progress` in `logic.js`) |
| Risposte giuste | `data.js`, `SUMMARY_ANSWERS`, `QUIZ_ANSWERS` | [0, 2, 2], [0, 1, 2, 3] | indice nell'elenco di `texts.js`, prima del mescolamento |
| Dimensione dello schema | `style.css`, `.board` (`max-width: calc(58vh * var(--ratio))`) | 58% dell'altezza (72% su smartphone) | quanto è alto lo schema al massimo |
| Dimensione dei nodi | `style.css`, `.node` | 52 px (46 px su smartphone) | non scendere sotto 44 px |
| Pulsazione degli infetti | `style.css`, `.node.infected` | una ogni 2 s, ferma con "riduci movimento" | restare sotto i 3 lampeggi al secondo |
| Pausa anti doppio clic | `index.js`, `button()` | 300 ms | tempo in cui i clic dopo un cambio sono ignorati |
| Decorazioni del cortile | `index.js`, `courtyard()` | crepe, muschio (18% tossico), ciuffi, funghi, 3 rampicanti | quantità con i divisori di `n(...)`: più alto = meno elementi. Il seme in `buildBoard` rende ogni livello sempre uguale |
| Colori dell'ambientazione | `style.css`, sezioni "cortile", "terminali", "pannello" | palette della mappa di Malware Groove | lastre, muschio, cavi viola, cemento; i colori degli stati restano quelli della specifica |

## 5. Per l'integrazione
- **Nome:** Worm: la rete degli uffici / Worm: the office network
- **Voce dell'Enciclopedia**, massimo 60 parole per lingua:
  - IT: Un worm è un malware che si copia da solo da un dispositivo all'altro attraverso la rete, sfruttando le vulnerabilità, senza bisogno di un file ospite come un virus. Le patch chiudono le vulnerabilità prima dell'infezione ma non guariscono un dispositivo già infetto. Isolare i collegamenti e dividere la rete in zone (segmentazione) ferma la propagazione. (55 parole)
  - EN: A worm is malware that copies itself from one device to another across a network, exploiting vulnerabilities, without needing a host file like a virus. Patches close vulnerabilities before infection but do not cure a device that is already infected. Isolating links and splitting the network into zones (segmentation) stops the spread. (52 parole)
- **Dove metterla nella mappa:** in Malware Groove, negli uffici a sud-est. Il palazzo del worm (`worm_house`, x 63, y 36 in `tools/gen_malwaregroove_map.py`) si affaccia sul cortile con le scrivanie unite dai cavi. Nell'interno `house_mg_worm` l'oggetto `activity` `mg_worm` va accanto al tecnico informatico (NPC `story = true`).
- **Richieste al motore:**
  - La specifica (§2.3) fa camminare il giocatore tra gli uffici, con tasto E sugli uffici e sui punti di intervento e il terminale "Avanza turno" nella stanza del tecnico. **Soluzione provvisoria:** come chiede la guida, tutto è nella finestra, con la rete come schema cliccabile e un pulsante *Avanza turno*.
  - Le **stelle** dei livelli non si salvano (la guida vieta `localStorage`): chiudendo l'attività a metà si riparte da 0 stelle. Se il gioco deve ricordarle, servirebbe un campo del salvataggio e un parametro in più per `play`, da concordare con il responsabile del motore.
  - La "Medaglia della Protezione" (§2.5) è solo mostrata a schermo: se il gioco deve conservarla, va aggiunta dal motore.
- **Crediti:** nessuno. Tutta la grafica è SVG e CSS disegnati qui.

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| media | Le stelle si perdono uscendo: chi esce dopo due livelli deve rigiocarli tutti | `index.js`, `best` in `start` | gioca il livello 1, *Esci*, riavvia: 0 stelle | campo del salvataggio gestito dal motore (vedi Richieste al motore) |
| bassa | Su smartphone (844 × 390) il pannello del livello è più alto dello schermo: per i pulsanti *Isola* di un nodo con molti collegamenti (lo Switch ne ha 5) bisogna scorrere | `style.css`, `.panel` | prova.html → "Apri a misura di smartphone", livello 3, seleziona lo Switch | il pulsante principale (*Avanza turno*) è già in cima; si potrebbero mettere i collegamenti in due colonne |
| bassa | Dopo ogni cambio di schermata il focus va sulla finestra (come nel modello della guida): chi usa la tastiera preme Tab per arrivare al primo pulsante | `index.js`, `show()` | tastiera, cambiare schermata | portare il focus sul primo pulsante, attenzione all'Invio tenuto premuto |
| bassa | Le decorazioni del cortile sono disegnate a caso (con un seme fisso): un fungo o un ciuffo può finire sotto un'etichetta di zona, e su smartphone l'etichetta "Zona Archivio" tocca il terminale H | `index.js`, `courtyard()`; `style.css`, `.zone-label` | livello 3 a 844 × 390 | cambiare il seme in `buildBoard`, o spostare le etichette in alto |
| bassa | L'etichetta "nessuna patch disponibile" sotto lo Switch copre un tratto del cavo E–Switch | `index.js`, `buildBoard` (`tags`); `style.css`, `.tag` | livello 3 | spostare l'etichetta di lato, o abbreviarla |

## 7. Da completare
- [ ] Prova su smartphone vero
- [ ] Revisione dei testi inglesi da parte di qualcuno del gruppo
- [ ] Salvataggio delle stelle, se il gruppo lo vuole (vedi Richieste al motore)

## 8. Scelte e differenze dalla specifica
- **Una sola finestra**, senza camminare tra gli uffici (guida §1): la rete è uno schema con un pulsante per ogni nodo. Gli interventi si scelgono dal pannello del nodo selezionato, anche quelli sui collegamenti, invece che da punti di intervento sul pavimento: così ogni pulsante è di almeno 44 px anche su smartphone.
- **Verifica finale:** servono almeno 6 stelle **e** tutti e tre i livelli completati, come da precisazione di Andrea nella specifica (es. 3 + 3 + 0 non basta). Il tecnico dice quante stelle mancano e quali livelli.
- **Interventi rifiutati:** oltre ai due messaggi della specifica (patch su infetto, patch sullo Switch) ce ne sono tre miei: nodo già aggiornato, collegamento già isolato, interventi finiti. Un intervento rifiutato non consuma il turno.
- **Fine automatica:** la simulazione finisce da sola quando il Worm non ha più strade (regola 6). Il pulsante *Risultato* lascia vedere lo schema finale prima di passare alle stelle.
- **Domande di riepilogo:** la specifica dà solo la spiegazione della risposta giusta. Le risposte sbagliate e le loro spiegazioni le ho scritte io (`levels[i].summary` in `texts.js`).
- **Livello 1 come tutorial:** il tecnico commenta l'analisi, il primo turno e i turni successivi (`levels[0].guide`), senza dare la soluzione.
- **Risposte mescolate** a ogni partita in tutte le domande, come chiede la specifica per la verifica finale.
- **Aspetto degli stati:** colore più icona (scudo, lucchetto aperto, verme, vecchio monitor barrato, forbice) e nome dello stato nel pannello e nell'`aria-label`. Gli infetti pulsano lentamente (una volta ogni 2 s). Il server ha la forma quadrata. Gli ultimi infettati hanno un alone per un turno.
- **Ambientazione Malware Groove** (richiesta di Andrea dopo la prima prova): colori e materiali presi dagli uffici della mappa (`tools/preview/malwaregroove_grande.png`).
  - **Lo schema è il cortile degli uffici:** lastre crepate col muschio, chiazze tossiche, ciuffi d'erba, funghi turchesi, rampicanti, cavi viola come i tubi tra le scrivanie.
  - **Gli uffici sono vecchi terminali:** cornice di cemento col muschio e lo schermo del colore dello stato. Lo Switch ha la cornice arrugginita, il Server è un armadio metallico.
  - **Zona Archivio** recintata da una linea ambra, come un'area di pericolo.
  - **Il tecnico è un sopravvissuto** con cappuccio e cuffie.
  - **Pulsante principale** verde tossico, *Esci* arrugginito, pannelli come lastre consumate.
  - Tutto in CSS e SVG, niente immagini dei pack (guida §1, regola 3).
- **Testi aggiunti:** saluto con il nickname, criteri delle stelle mostrati nel risultato, avvisi sui livelli bloccati, tutti i testi in inglese.

## 9. Verifiche
| Prova (guida §5) | Esito | Chi e quando | Note |
|---|---|---|---|
| Test automatici | ✅ | Claude Code, 2026-12-16 | 24 test; copertura di `logic.js`: 100% delle righe, 99% dei rami |
| 1. Fino alla fine, italiano | ✅ | Claude Code con Playwright (Chromium), 2026-12-16 | COMPLETATA, tutti i controlli di prova.html ✓, 9 stelle |
| 2. Inglese | ✅ | idem | COMPLETATA; `index.js` non contiene testi, tutto viene da `texts.en` |
| 3. Esci e riavvia | ✅ | idem | USCITA, poi riparte dalla schermata "Missione" |
| 4. Esc | ✅ | idem | USCITA |
| 5. Errori | ✅ | idem | 19 risposte sbagliate (riepiloghi e verifica finale) con la loro spiegazione; patch rifiutate (infetto, Switch) con il messaggio; livello 2 perso con la trappola dell'anello, suggerimento e ripartenza |
| 6. Già completata | ✅ | idem | "Salta il tutorial" presente, tutti e 3 i livelli giocabili |
| 7. Solo tastiera | ✅ | idem | Tab e Invio dall'inizio alla fine: COMPLETATA, nessun tasto arrivato al motore (dopo aver aggiunto il Tab che gira) |
| 8. 844 × 390 | ✅ | idem | solo clic, COMPLETATA in italiano e in inglese; schema e pannello affiancati. Smartphone vero: non provato |
| 9. Clic veloci | ✅ | idem | doppio clic su *Avanti*: una sola pagina; 6 clic veloci su *Avanza turno*: un solo turno |
