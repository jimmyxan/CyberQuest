# Manuale: SQL injection (`bh_sqli`)

- **Autore:** modugnoclaudio (scritto con Claude Code)
- **Stato:** in rifacimento (specifica, §0): la nuova introduzione c'è, i livelli sono ancora i 4 di prima e l'extra; da provare su uno smartphone vero e con chi non conosce SQL
- **Aggiornato il:** 2026-12-23
- **Specifica:** `docs/blackhat_sqli.md`

## 1. In breve
Il giocatore impara le basi di SQL con una lezione da giocare, poi prova la sicurezza del sito di un'azienda inventata (Boreale Archivi), con un'autorizzazione. In due livelli sfrutta una falla, la corregge e verifica che l'attacco non passi più; nell'ultimo giudica tre pagine. Chi l'ha già completata può giocare un livello extra. Durata stimata 10–12 minuti, da misurare.

## 2. Come si gioca
1. **Introduzione animata**, raccontata da Iris: 3 schermate, 8 momenti (2, 3, 3). *Avanti* / *Indietro* oppure frecce destra e sinistra; dopo l'ultimo momento *Inizia*. Con "già completata" c'è *Salta l'introduzione*, che fa scegliere il livello da cui partire, o l'extra **La pagina muta** (5 passi).
2. **Schermata unica:** richiesta fissa in alto, sito → query → database al centro, esito dell'ultima mossa in fondo. *Avanti* compare nella richiesta quando il passo è completato.
3. **Livello 1, Impara SQL (3 passi):** lezione da giocare, senza punteggio.
4. **Livello 2, La porta (9 passi):** Osserva, Attacca, Correggi, Verifica.
5. **Livello 3, Il catalogo (5 passi):** come sopra, ma l'attacco si compone da soli e le difese sono due insieme. *Verifica* è un pulsante con due esiti in sequenza.
6. **Livello 4, La revisione (3 passi):** un consiglio per ogni pagina, con la sua conseguenza.
7. **Rapporto finale** con falla, correzione e punteggio dei soli livelli giocati. *Torna al gioco* → `play` restituisce `true`.

Ogni errore ha una spiegazione e si può riprovare. Toccando un pezzo della query si legge che cosa fa. Iris commenta i momenti chiave.

**Soluzione completa** (dopo ogni passo, *Avanti*):
- **1:** `WHERE name = 'iris'` → il filtro con due virgolette → `OR 1=1`.
- **2:** Accedi → tocca `iris` e `pixel` → `'` → `OR 1=1` → `--` → Accedi → Query parametrizzata → Nome, Password → Accedi.
- **3:** Cerca → documents → `'`, `UNION`, `SELECT name, email FROM staff`, `--`, Cerca → Permessi minimi e Query parametrizzata, Applica → Cerca.
- **4:** Va bene così → Lista di valori ammessi → Riduci i permessi.
- **Extra:** Verifica → `'`, `AND`, `(SELECT code FROM safe) > 50`, `--`, Verifica → chiedi ogni volta il numero a metà di quelli possibili (25 o 75…) → Query parametrizzata e Limite con allarme, Applica → Verifica.

Le scelte cambiano posto a ogni partita (tranne nel livello 4): cercale per nome.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (dal modello, non modificata) e `start`: introduzione, scelta del livello, `game` (un livello), `recap`, `report` |
| `intro.js` | la storia iniziale: cornice, momenti e animazioni. Ogni momento parte da uno stato fisso (`base`), quindi si può andare avanti e indietro in ogni istante |
| `scene.js` | disegni SVG della storia: le due stanze, la sala server e le due vignette |
| `logic.js` | mosse (`choose`, `send`, `verify`, `pick`, `assign`, `submit`, `confirm`, `askCode`…) e suggerimenti; riesporta gli altri due file di regole |
| `state.js` | stato (`newGame`), ordine mescolato delle scelte, posto nella partita, punteggio |
| `levels.js` | per ogni livello, che cosa mostrano sito (`site`), query (`query`) e database (`database`) |
| `data.js` | passi (`STEPS`), scelte, tessere libere (`COMPOSE`), difese a coppie (`PAIRS`), tabelle finte, schede della revisione (`REVIEW`) |
| `texts.js` | testi in italiano e inglese; ogni passo ha `ask`, `note`, `ok`, `why`, `hints` e, se Iris parla, `iris`; nella revisione `after` è la conseguenza di ogni consiglio |
| `logic.test.js` | 36 test |
| `style.css` | aspetto, stessi colori di `bh_ssh` |

Lo stato è un solo oggetto. Ogni mossa lo cambia e `render` ridisegna tutto; gli elementi con `data-k` ritrovano il focus. Fa eccezione il cursore: mentre si sposta cambiano solo il numero, il campo e la query, perché ridisegnarlo interromperebbe il trascinamento. Per aggiungere un passo: una voce in `STEPS`, le scelte in `OPTIONS`, i testi in `steps`.

`database` non è un interprete SQL: riconosce solo le scelte previste. Gli esiti sono stati confrontati con SQLite (4178 query, comprese tutte le combinazioni di tessere libere), senza differenze.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Momenti di ogni schermata della storia | `data.js`, `INTRO` | 2, 3, 3 | se cambia, vanno aggiornati `beats` nei testi e `scenes` in `intro.js` |
| Passi e loro ordine | `data.js`, `STEPS` | 20, più 5 dell'extra | un livello con numero più alto di `LEVELS` è fuori dal percorso |
| Passi in cui un errore toglie punti | `data.js`, `graded` in `STEPS` | 8 passi, più 1 dell'extra | severità |
| Errori prima della soluzione | `logic.js`, `HINT2_AFTER` | 2 | quando si sblocca il secondo suggerimento |
| Domande dell'extra | `data.js`, `MAX_ASKS` | 8 | ne bastano 7 dimezzando, compresa la prima |
| Codice più alto dell'extra | `data.js`, `CODE_MAX` | 100 | se cambia, vanno aggiornati i testi |
| Richieste prima dell'allarme | `data.js`, `ALARM_AFTER` | 5 | se cambia, vanno aggiornati i testi |
| Attesa tra i due esiti di *Verifica* | `index.js`, `SECOND` | 2000 ms | tempo per guardare il primo esito |
| Punteggio | `state.js`, `SCORE` | 100, −10 per soluzione vista, −2 per errore, minimo 40, per ogni livello tranne il primo | severità |
| Attesa contro il doppio clic nelle schede | `index.js`, `GUARD` | 300 ms | nel gioco non c'è attesa: il doppio clic si riconosce da `event.detail` |

## 5. Per l'integrazione
- **Nome:** SQL injection / SQL injection
- **Voce dell'Enciclopedia**, massimo 60 parole per lingua:
  - IT: Succede quando un sito incolla il testo dell'utente dentro una query: un dato può diventare un comando e aprire accessi o tabelle riservate. La difesa principale è la query parametrizzata, che tiene separati comandi e dati. I permessi minimi limitano i danni. Si prova solo con un'autorizzazione.
  - EN: It happens when a site pastes user text into a query: data can become a command and open up accounts or private tables. The main defence is the parameterised query, which keeps commands and data apart. Least privilege limits the damage. Only test with permission.
- **Dove metterla nella mappa:** interno `house_bh_sqli`, già su `main`: Iris e il terminale (oggetto `terminal`) sono lì.
- **Richieste al motore:** passare a `play` l'ultimo livello superato (campo `sqli` del salvataggio). Soluzione provvisoria: chi esce a metà riparte dal livello 1; chi l'ha già completata sceglie il livello.
- **Crediti:** nessun materiale di terzi.

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| media | Chi esce a metà perde i livelli fatti: l'attività dura circa 10 minuti | motore | uscire al livello 3 | campo `sqli` passato a `play` (§5) |
| bassa | Su smartphone, in alcuni passi del livello 3 e dell'extra si deve scorrere fino a circa 190 px per vedere tutte le tessere o le difese; richiesta ed esito restano fissi | `style.css` | 844 × 390, passo *Attacca* del livello 3 | fase 4 della revisione |
| media | A 390 × 844 (telefono in verticale) le colonne si tagliano | `style.css` | finestra 390 × 844 | fase 4 della revisione |

## 7. Da completare
- [ ] Prova su uno smartphone vero.
- [ ] Prova con qualcuno che non conosce SQL: durata e punti in cui si ferma.

## 8. Scelte e differenze dalla specifica
- Query in SQL, uguale nelle due lingue; nei passi guidati ogni tessera ha sotto una spiegazione in parole (richiesta di claudio).
- Richiesta sempre visibile, lezione di SQL giocabile, attacco a passi, e interventi di Iris: modifiche chieste o approvate da claudio.
- La lezione non ha punteggio. Gli errori nelle fasi *Attacca* non tolgono punti: contano solo per sbloccare la soluzione. Nel livello 3 e nell'extra provare una difesa non è un errore: conta solo *Applica*.
- Il Tab resta dentro la finestra: senza, il focus usciva e i tasti arrivavano al motore. `bh_ssh` non ha questo controllo.
- Accorciata il 2026-12-23 da 30 a 20 passi, su richiesta di claudio: vedi `docs/STORY_BLACKHAT.md`.
- Revisione esterna del 2026-12-22, fasi 1 e 2: per le scelte vedi `docs/STORY_BLACKHAT.md`. Le difese rilanciano l'attacco scritto dal giocatore (`used` nello stato).

## 9. Verifiche
Prove fatte con Chromium, in automatico, il 2026-12-23 da Claude Code.

| Prova (guida §5) | Esito | Note |
|---|---|---|
| Test automatici | ✅ | 36 su 36 |
| 1. Fino alla fine, italiano | ✅ | percorso ed extra |
| 2. Inglese | ✅ | percorso ed extra |
| 3. Esci e riavvia | ✅ | |
| 4. Esc | ✅ | |
| 5. Errori | ✅ | partita che sbaglia ogni scelta, in italiano e inglese |
| 6. Già completata | ✅ | con la scelta del livello |
| 7. Solo tastiera | ✅ | dall'inizio al rapporto finale, cursore compreso |
| 8. 844 × 390 | ✅ | emulato, non su un telefono vero |
| 9. Clic veloci | ✅ | clic casuali doppi per 10 s da ogni livello, nessun errore |
