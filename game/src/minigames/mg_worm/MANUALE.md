# Manuale: Worm – Simulazione della propagazione in rete (`mg_worm`)

- **Autore:** AndreaGio2243
- **Stato:** pronta (manca la prova su smartphone vero, vedi §9)
- **Aggiornato il:** 2026-12-23
- **Specifica:** `docs/malwaregroove_worm.md` (pull request #15), aggiornata il 2026-12-22 con la storia in quattro fasi e il recupero dell'ufficio.

## 1. In breve
Il giocatore entra nel **server dati** del quartiere degli uffici, mezzo distrutto dal malware, e vede con una **simulazione** com'è cominciato: nel suo ufficio raccoglie una chiavetta USB trovata, la inserisce e un **worm** infetta in silenzio tutte le postazioni; poi, senza saperlo, manda una mail al secondo stabilimento (gli uffici del quartiere) e il worm ci viaggia dentro, infettandolo. Il prossimo obiettivo del worm è il server dati. Tornato al presente, il giocatore parla con il tecnico sopravvissuto e da una postazione gioca i **tre livelli** della rete (fino a 3 stelle ciascuno: patch, isolamento, anelli, nodi centrali, segmentazione) e, con almeno 6 stelle e tutti i livelli completati, torna nel suo ufficio ormai in rovina per **recuperare il proprio computer**: lo isola, lo formatta e lo aggiorna, con una domanda per ogni passo. Dura circa 10–15 minuti.

## 2. Come si gioca
La barra in alto mostra le quattro fasi (✓ fatte, numero evidenziato per l'attuale). Nei luoghi esplorabili ci si muove con frecce o WASD, oppure toccando un punto del pavimento; E, Spazio o Invio (o il pulsante giallo in basso a destra) usano l'oggetto davanti. Toccare un oggetto ci porta il personaggio e lo usa.

1. **Spiegazione (1 schermata):** il tecnico in copertina spiega dove si è e che si vedrà una simulazione. *Inizia la simulazione*. Se l'attività è già completata c'è anche *Salta la simulazione*, che porta direttamente al server dati (punto 6).
2. **Fase 1 – Il tuo ufficio (simulazione):** un ufficio con 7 scrivanie collegate da cavi viola all'armadio di rete.
   - Si raccoglie la chiavetta sul tavolino in basso a destra (*Raccogli la chiavetta*).
   - Si va alla propria scrivania (quella con la sedia libera) e si inserisce la chiavetta.
   - Il worm parte: a ondate si accendono i segnalini rossi sulle postazioni e sull'armadio, lungo i cavi che diventano rossi e tratteggiati. La nota in basso ricorda che in ufficio nessuno se ne accorge.
   - Pannello *Cos'è successo?*: cos'è un worm e cosa fare di una chiavetta trovata.
   - Si può parlare con i colleghi (prima e dopo l'infezione hanno battute diverse) e guardare l'armadio di rete.
   - Si torna alla propria scrivania: compare la mail del report mensile per gli uffici del quartiere (indirizzi inventati `.example`). *Invia*.
3. **Fase 2 – Il contagio:** il quartiere visto dall'alto (isometrico), con a destra la legenda dei tre stabilimenti (numero, nome, stato con icona) e in basso la didascalia.
   - La busta vola dal tuo ufficio agli uffici del quartiere; le finestre diventano rosse una dopo l'altra e il contatore in alto arriva a 30 su 30.
   - *Continua*: i segnalini del worm avanzano lungo il cavo verso il **server dati**, che passa a "in pericolo" con il triangolo giallo.
   - *Indietro* rivede il passo precedente.
4. **Tanto tempo dopo…:** cartello di passaggio, poi lo stesso quartiere in rovina: i due palazzi di uffici crollati e invasi dalla natura, strade crepate, palme e funghi luminosi. Il server dati è ancora in piedi, "in pericolo", e i segnalini del worm avanzano ancora. *Torna al server dati*.
5. **Fase 3 – Il server dati:** la sala diroccata (rack spenti, rampicanti, casse, pozzanghere), con il tecnico al centro e la postazione con lo schermo acceso in alto a destra.
   - Si parla prima con il tecnico: la prima volta saluta e dà l'introduzione della specifica; dopo dà un consiglio. Con abbastanza stelle propone di tornare in ufficio (*Vai nel tuo ufficio*, presente anche nella scelta dei livelli). Se si va alla postazione prima, un avviso ricorda di parlargli.
6. **La postazione:** apre il terminale con il tutorial (2 schermate: nodi e collegamenti, regole e legenda; *Salta il tutorial* se l'attività è già completata) e poi la scelta dei livelli. *Lascia la postazione* riporta nella sala; tornando alla postazione si riparte dai livelli.
7. **Livelli (invariati rispetto alla versione precedente):**
   - tre schede con stelle, concetto e *Gioca*/*Rigioca*; il livello 2 si apre con almeno 1 stella nel livello 1, il 3 con almeno 1 stella nel 2 (tutti aperti se l'attività è già completata); sotto, il tecnico dice cosa manca per passare al recupero;
   - **analisi:** schema della rete, legenda, nodi selezionabili per leggerne stato e collegamenti; nessun indizio sulla soluzione; nel livello 1 il tecnico accompagna ogni passaggio;
   - **simulazione:** si seleziona un nodo, poi *Applica la patch* o *Isola X–Y*. Ogni intervento consuma un turno, poi il worm si propaga a ogni nodo vulnerabile collegato a un infetto. *Avanza turno* = nessun intervento. Gli interventi non permessi mostrano il messaggio della specifica e non consumano il turno;
   - **fine:** server infetto → livello perso, suggerimento, *Ricomincia il livello*; server salvo → stelle con i tre criteri, *Torna ai livelli* o *Ricomincia il livello*. Nessuna domanda. Le stelle tengono il risultato migliore.
8. **Fase 4 – Il recupero:** l'ufficio della fase 1, in rovina e senza colleghi, con tutti i computer ancora infetti. I passi vanno fatti in ordine; chi prova prima un altro oggetto legge perché non è ancora il momento.
   - **Isolare:** si tagliano i 3 cavi della propria postazione (forbici sui cavi verso armadio di rete, Davide e Giulia). Poi domanda su worm e virus.
   - **Formattare:** alla propria postazione, domanda sulla patch in un dispositivo già infetto; spiegazione del perché si formatta e avviso sui backup; *Formatta il computer* (barra di 3 s).
   - **Aggiornare:** il tecnico dà la chiavetta verificata con la patch; si installa alla propria postazione. Poi domanda sul perché aggiornare.
   - **Avviso:** la stessa operazione va ripetuta su ogni dispositivo infetto prima di ricollegarlo.
   - Le risposte sono mescolate; ogni errore mostra la spiegazione e si riprova.
9. **Da ricordare:** tre riquadri: cos'è un worm, come proteggersi (anche con la segmentazione), come prevenirlo. *Concludi la missione*.
10. **Fine:** Medaglia della Protezione, riepilogo delle stelle, *Torna al gioco* → `play` restituisce `true`.

**Soluzione completa (9 stelle):**
- **Simulazione:** *Inizia la simulazione* → tavolino → *Raccogli la chiavetta* → tua scrivania → *Inserisci la chiavetta* → *Continua* → tua scrivania → *Invia* → *Continua* → *Continua* → *Continua* → *Torna al server dati*.
- **Server dati:** tecnico → *Continua* → postazione → *Avanti* → *Vai ai livelli*.
- **Livello 1:** *Gioca* → *Avvia la simulazione* → B → *Applica la patch* → *Risultato* → *Torna ai livelli*.
- **Livello 2:** E → patch → F → patch → *Risultato* → *Torna ai livelli*.
- **Livello 3:** E → patch → Switch → *Isola C–Switch* → *Isola F–Switch* → *Risultato* → *Torna ai livelli* → *Vai nel tuo ufficio*.
- **Recupero:** *Comincia il recupero* → i tre cavi con le forbici → *Continua* → "…propagarsi autonomamente…" → tua postazione → "Non basta: la patch previene…" → *Formatta il computer* → tecnico → *Prendi la chiavetta* → tua postazione → *Installa la patch* → "…correggere vulnerabilità…" → *Continua* → *Concludi la missione* → *Torna al gioco*.

Le lettere delle risposte cambiano a ogni partita: per questo la soluzione indica il testo e non la lettera.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (dal modello, non modificata) e `start`; disegni SVG (ufficio, server dati, quartiere isometrico, personaggi, cortile dei livelli); `shell` (cornice con le fasi), `world` (luogo esplorabile); scene e livelli |
| `logic.js` | regole senza DOM. Livelli: `newRun`, `playTurn`, `threatened`, `checkPatch`/`checkCut`, `starsFor`, `isUnlocked`, `progress`, `keepBest`, `shuffledOrder`. Storia: `infectionWaves` (ondate del contagio nell'ufficio). Recupero: `RECOVERY_STEPS` (ordine dei passi), `newRecovery`, `cutCable`, `completeStep`, `cablesOf`, `isRight` (domande). Movimento (come mg_botnet): `makeGrid`, `isFree`, `inside`, `touches`, `findPath`, `nearTarget`, `faceTo` |
| `logic.test.js` | 35 test: livelli, recupero (ordine dei passi, cavi, domande), contagio, movimento, mappe raggiungibili e senza sovrapposizioni, testi della storia |
| `data.js` | le tre reti dei livelli, `STARS_NEEDED`, `ANSWERS` (risposte giuste); `TUNE` (tempi), `OFFICE`, `COLLEAGUES`/`seatOf`, `DISTRICT`, `DATACENTER`, `RECOVERY` |
| `texts.js` | tutti i testi, italiano e inglese, con le stesse chiavi |
| `style.css` | aspetto; ogni regola comincia con `#mg-mg_worm` |
| `prova.html` | pagina di prova della guida, non modificata |

**Scene in `start`:** `intro()` → `office()` (passi 0–3: chiavetta, inserimento e contagio, cosa è successo, mail) → `district(0)` → `district(1)` → `later()` → `district(2)` (in rovina) → `datacenter()` → postazione: `tutorial(pagina)` → `levels()` → `runLevel(i)` → `result(i, run)` → `levels()`… → `recovery()` → `recap()` → `ending()`. *Lascia la postazione* → `datacenter('station')`.

**Funzioni e meccanismi:**
- `shell()` costruisce la cornice (logo, titolo, barra delle fasi, *Esci*); `show()` cambia scena interrompendo timer, animazioni e ascoltatori della precedente (`AbortController`).
- `world()` disegna un luogo a caselle da 48 (pavimento, mobili, cavi, oggetti, personaggio) in un SVG che si adatta allo schermo. Movimento con `requestAnimationFrame`, percorso con `findPath` quando si tocca un punto, oggetto più vicino con `nearTarget`. Gli oggetti sono `<g>` focalizzabili con Tab. I pannelli (`sheet`) fermano il mondo finché sono aperti.
- Il contagio nell'ufficio usa `infectionWaves` sulle connessioni `OFFICE.net`: un'ondata ogni `TUNE.infectEvery` ms.
- `recovery()` tiene lo stato di `newRecovery`; `refresh()` ridisegna da lì obiettivo, cavi, segnalini e colore dello schermo; `use(id)` decide cosa fare con un oggetto in base al passo; `open()` mostra un pannello alla volta.
- Le versioni in rovina sono lo stesso disegno con un parametro: `isoOffice`, `isoDatacenter`, `isoTree`, `isoIsland` (`ruin = true`) e `roomArt` (`map.ruin = 'office'`).
- `buildBoard(level, onSelect)` disegna lo schema dei livelli con **pulsanti HTML veri** per i nodi (almeno 44 px); la partita (`run`) non si modifica, ogni turno `playTurn` ne restituisce una nuova.
- **Protezione dai doppi clic:** i clic arrivati entro 300 ms da un cambio di scena, di schermata o da un turno vengono ignorati. Sei clic veloci su *Continua* o *Avanza turno* fanno un passo solo.
- **Tab che gira** dentro la finestra (dentro il pannello, se aperto; *Esci* per ultimo) e focus che non esce mai verso la pagina e il motore.
- Con *riduci movimento* le animazioni (busta, ondate, segnalini che strisciano) sono sostituite dallo stato finale.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Reti dei livelli | `data.js`, `LEVELS[i].nodes`, `links` | quelle della specifica | nodi, stato iniziale (`start`), collegamenti; `at` e `via` servono solo al disegno |
| Interventi per livello | `data.js`, `LEVELS[i].budget` | 2, 2, 3 | quanti interventi si possono fare |
| Criteri delle stelle | `data.js`, `LEVELS[i].stars` | quelli della specifica | `maxInfected` e `safe` per la 2ª e la 3ª stella (la 1ª = Server salvo) |
| Stelle per passare al recupero | `data.js`, `STARS_NEEDED` | 6 | soglia; in più servono sempre tutti i livelli completati (`progress` in `logic.js`) |
| Risposte giuste | `data.js`, `ANSWERS` | `worm` 0, `patch` 2, `update` 1 | indice nell'elenco di `texts.js` (`questions`), prima del mescolamento |
| Tempi della storia | `data.js`, `TUNE` | `stepMs` 170, `infectEvery` 750, `mailMs` 2600, `windowEvery` 260, `workMs` 3000 | ms per casella camminando, tra due ondate del contagio, volo della busta, tra due finestre che si infettano, durata di formattazione e patch |
| Ufficio | `data.js`, `OFFICE` | 18 × 11 caselle, 7 scrivanie | `desks` (posizioni), `net` (cavi: decidono le ondate del contagio), `usb`, `netbox`, `blocks` (mobili), `start`/`door`. I test controllano che tutto sia raggiungibile e senza sovrapposizioni |
| Colleghi | `data.js`, `COLLEAGUES`; `texts.js`, `office.names`, `office.talk` | 6 colleghi | chi siede alle scrivanie e cosa dice prima e dopo l'infezione |
| Quartiere | `data.js`, `DISTRICT` | 3 stabilimenti e gli alberi | posizione e dimensione degli edifici nella vista isometrica (`floors` = piani, quindi numero di finestre) |
| Server dati | `data.js`, `DATACENTER` | 18 × 11 caselle | rack, macerie, tecnico, postazione, `back` (dove si ricompare lasciando la postazione) |
| Ufficio in rovina | `data.js`, `RECOVERY` | stesse scrivanie e cavi di `OFFICE` | macerie, tecnico, `cuts` (punti di taglio: devono stare sopra il loro cavo, lo controlla un test) |
| Passi del recupero | `logic.js`, `RECOVERY_STEPS` | isola, formatta, aggiorna | cambiando l'ordine vanno adattati `use` e `goalOf` in `index.js` |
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
- **Dove metterla nella mappa:** in Malware Groove, negli uffici in basso a destra. Il palazzo del worm (`worm_house`, x 63, y 36 in `tools/gen_malwaregroove_map.py`) resta l'ingresso: è il **server dati**, il terzo stabilimento della storia. Nell'interno `house_mg_worm` l'oggetto `activity` `mg_worm` va **subito dentro la porta**, accanto all'arrivo dal villaggio, con il tecnico informatico vicino (NPC `story = true`). La mappa non è stata toccata.
- **Richieste al motore:**
  - **Avvio entrando:** la storia chiede che tutto parta appena si entra nel server dati. Oggi un'attività parte solo con il tasto azione vicino all'oggetto `activity`. Servirebbe un'opzione per far partire un'attività quando il giocatore arriva sul suo punto (come fa già `rh_incident` durante l'allarme di Red Hat, §6.7 di CLAUDE.md), da concordare con il responsabile del motore. **Soluzione provvisoria:** oggetto `activity` subito dentro la porta, così basta un tasto.
  - **Camminare negli uffici:** ufficio e server dati sono esplorabili **dentro la finestra** (come mg_botnet), non nelle mappe del gioco, perché la guida vieta di toccare motore e mappe.
  - Le **stelle** dei livelli non si salvano (la guida vieta `localStorage`): chiudendo l'attività a metà si riparte da 0 stelle e dalla simulazione. Se il gioco deve ricordarle, servirebbe un campo del salvataggio e un parametro in più per `play`.
  - La "Medaglia della Protezione" (§2.5 della specifica) è solo mostrata a schermo: se il gioco deve conservarla, va aggiunta dal motore.
- **Crediti:** nessuno. Tutta la grafica è SVG e CSS disegnati qui (ufficio, server dati e quartiere sono ridisegnati nello stile di mg_botnet, senza immagini dei pack).

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| media | Le stelle si perdono uscendo: chi esce dopo due livelli deve rigiocare la simulazione (o saltarla solo se l'attività è già completata) e tutti i livelli | `index.js`, `best` in `start` | gioca il livello 1, *Esci*, riavvia: si riparte dalla spiegazione con 0 stelle | campo del salvataggio gestito dal motore (vedi Richieste al motore) |
| bassa | Su smartphone (844 × 390) il pannello del livello è più alto dello schermo: per i pulsanti *Isola* di un nodo con molti collegamenti (lo Switch ne ha 5) bisogna scorrere | `style.css`, `.panel` | prova.html → "Apri a misura di smartphone", livello 3, seleziona lo Switch | il pulsante principale (*Avanza turno*) è già in cima; si potrebbero mettere i collegamenti in due colonne |
| bassa | Dopo ogni cambio di schermata il focus va sulla finestra (come nel modello della guida): chi usa la tastiera preme Tab per arrivare al primo pulsante | `index.js`, `show()` | tastiera, cambiare schermata | portare il focus sul primo pulsante, attenzione all'Invio tenuto premuto |
| bassa | Le decorazioni del cortile sono disegnate a caso (con un seme fisso): un fungo o un ciuffo può finire sotto un'etichetta di zona, e su smartphone l'etichetta "Zona Archivio" tocca il terminale H | `index.js`, `courtyard()`; `style.css`, `.zone-label` | livello 3 a 844 × 390 | cambiare il seme in `buildBoard`, o spostare le etichette in alto |
| bassa | L'etichetta "nessuna patch disponibile" sotto lo Switch copre un tratto del cavo E–Switch | `index.js`, `buildBoard` (`tags`); `style.css`, `.tag` | livello 3 | spostare l'etichetta di lato, o abbreviarla |
| bassa | Su smartphone (844 × 390) il pannello della mail e quello di *Cos'è successo?* sono più alti dello schermo: per *Invia* o *Continua* bisogna scorrere il pannello | `style.css`, `.sheet` | prova.html a misura di smartphone, fase 1 | testo della mail più corto, o intestazioni della mail su due colonne più strette |
| bassa | Su smartphone il quartiere isometrico è più alto dello spazio disponibile: la scena si scorre per arrivare a legenda, didascalia e *Continua* | `style.css`, media query, `.town-stage` | fase 2 a 844 × 390 | legenda in sovrimpressione sulla mappa |
| bassa | Senza "riduci movimento" la fase 2 dura qualche secondo di animazione (busta + 30 finestre) prima che il contatore sia completo; *Continua* funziona subito e salta il resto | `data.js`, `TUNE.mailMs`, `windowEvery` | fase 2 | accorciare i tempi |
| bassa | Su smartphone (844 × 390) le domande del recupero, i riquadri *Da ricordare* e la conclusione superano di poco lo schermo: si scorre per arrivare al pulsante | `style.css`, `.sheet`, `.recap`, `.cover` | fase 4 a 844 × 390 | testi più corti |

## 7. Da completare
- [ ] Prova su smartphone vero
- [ ] Revisione dei testi inglesi da parte di qualcuno del gruppo
- [ ] Salvataggio delle stelle, se il gruppo lo vuole (vedi Richieste al motore)

## 8. Scelte e differenze dalla specifica
- **Storia in quattro fasi (richiesta di Andrea, 2026-12-21), ora nella specifica:**
  1. *Il tuo ufficio (simulazione):* ufficio con più postazioni; si prende una chiavetta e la si inserisce nella propria; il worm infetta in silenzio tutto l'ufficio.
  2. *Il contagio:* il giocatore manda inconsapevolmente una mail al secondo stabilimento del quartiere degli uffici, che con un'animazione viene infettato; il prossimo obiettivo del worm è il terzo stabilimento, il server dati.
  3. *Il server dati:* l'interno è il server dati già colpito dal malware, diroccato; dopo aver parlato con il tecnico, una postazione apre tutorial e livelli della versione precedente, invariati.
  4. *Il recupero* (richiesta del 2026-12-22, vedi sotto), riquadri riassuntivi, medaglia e ritorno al gioco.
  Tutto comincia entrando nel terzo stabilimento (il palazzo `worm_house`, che resta l'ingresso): per questo la copertina dice "sei appena entrato nel server dati" e la simulazione è un ricordo del tecnico.
- **Modifiche del 2026-12-22 (richiesta di Andrea), ora nella specifica:**
  - *Tanto tempo dopo* nella fase 2, come in mg_botnet: il quartiere in rovina.
  - **Tolte le domande di riepilogo** dopo i livelli, presenti nella prima versione della specifica: erano ripetitive.
  - **Tolta la verifica finale** (Fase 5 della prima versione della specifica): le domande 1, 2 e 3 sono diventate parte del recupero; la 4 (isolare lo Switch) è eliminata e la segmentazione è nei riquadri finali.
  - **Ordine isola → formatta → aggiorna**, concordato con Andrea: un computer pulito ma ancora collegato si reinfetterebbe subito, ed è ciò che dice la risposta alla domanda 3.
  - **La patch arriva da una chiavetta** verificata dal tecnico, perché il computer è scollegato; il testo la distingue da quella trovata nella fase 1.
  - La battuta finale del tecnico non dice più che i dispositivi sono ancora da ripulire.
- **Struttura presa da mg_botnet:** cornice a tutto schermo con le fasi, luoghi esplorabili a caselle, pannelli che fermano il mondo, quartiere isometrico con legenda e didascalia. Colori del worm (verde tossico, cemento, muschio) al posto di quelli della botnet.
- **Tutorial entro 3 schermate (RNF-4.5):** copertina iniziale + 2 pagine alla postazione. La prima pagina del vecchio tutorial (introduzione del tecnico) è diventata la prima battuta del tecnico nel server dati.
- **Contagio nell'ufficio:** segue i cavi (`OFFICE.net`) in ondate, come la regola dei livelli; i colleghi non si accorgono di nulla ("il computer è un po' lento"), per far capire che un worm lavora in silenzio.
- **Mail:** il worm "si attacca" alla mail da solo; mittente, destinatario e allegato sono inventati (`.example`). Il giocatore non sceglie niente: è inconsapevole, come chiede la storia.
- **Livelli in una postazione**, senza camminare tra gli uffici della rete (guida §1): la rete è uno schema con un pulsante per ogni nodo. Gli interventi si scelgono dal pannello del nodo selezionato, anche quelli sui collegamenti, invece che da punti di intervento sul pavimento: così ogni pulsante è di almeno 44 px anche su smartphone.
- **Accesso al recupero:** come nella specifica, almeno 6 stelle **e** tutti e tre i livelli completati (es. 3 + 3 + 0 non basta). Il tecnico dice quante stelle mancano e quali livelli.
- **Interventi rifiutati:** oltre ai due messaggi della specifica (patch su infetto, patch sullo Switch) ce ne sono tre miei: nodo già aggiornato, collegamento già isolato, interventi finiti. Un intervento rifiutato non consuma il turno.
- **Fine automatica:** la simulazione finisce da sola quando il Worm non ha più strade (regola 6). Il pulsante *Risultato* lascia vedere lo schema finale prima di passare alle stelle.
- **Livello 1 come tutorial:** il tecnico commenta l'analisi, il primo turno e i turni successivi (`levels[0].guide`), senza dare la soluzione.
- **Risposte mescolate** a ogni partita in tutte le domande, come chiede la specifica.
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
| Test automatici | ✅ | Claude Code, 2026-12-22 | 35 test in mg_worm, 52 in tutti i minigiochi |
| 1. Fino alla fine, italiano | ✅ | Claude Code con Playwright (Chromium), 2026-12-22, 1280 × 720 | 9 stelle e recupero: COMPLETATA, tutti i controlli di prova.html ✓, nessun errore in console |
| 2. Inglese | ✅ | idem | stesso percorso, COMPLETATA |
| 3. Esci e riavvia | ⚠️ non ripetuta | 2026-12-21 | la cornice non è cambiata |
| 4. Esc | ✅ | 2026-12-22 | Esc durante la formattazione: USCITA, nessun timer rimasto attivo |
| 5. Errori | ✅ in parte | 2026-12-22 | una risposta sbagliata per ognuna delle tre domande, postazione e tecnico fuori ordine, cavo già tagliato: spiegazione e si riprova. Livelli persi e interventi rifiutati provati il 2026-12-16 (parte non cambiata) |
| 6. Già completata | ✅ | 2026-12-22 | *Salta la simulazione* e *Salta il tutorial*, poi fino alla fine |
| 7. Solo tastiera | ✅ | 2026-12-22 | partita intera con Tab e Invio, in italiano e in inglese |
| 8. 844 × 390 | ✅ | 2026-12-22 | COMPLETATA in italiano e in inglese con soli clic; vedi §6 per i pannelli da scorrere. Smartphone vero: non provato |
| Scorrimento su computer | ✅ | Claude Code con Playwright, 2026-12-23 | simulazione e risultato senza scorrere in ogni stato dei tre livelli a 1280 × 720 (IT, EN), 1366 × 768, 1440 × 900, 1920 × 1080; scorre solo il registro dei turni, che mostra sempre l'ultimo |
| 9. Clic veloci | ✅ | 2026-12-22 | 4 clic veloci su ogni pulsante del recupero, anche con *riduci movimento*: un passo solo ciascuno |
