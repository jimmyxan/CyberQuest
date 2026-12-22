# Manuale: SQL injection (`bh_sqli`)

- **Autore:** modugnoclaudio (scritto con Claude Code)
- **Stato:** completa in ogni sua parte (lezione e 4 livelli); da provare su uno smartphone vero e con chi non conosce SQL
- **Aggiornato il:** 2026-12-22
- **Specifica:** `docs/blackhat_sqli.md`

## 1. In breve
Il giocatore impara le basi di SQL con una lezione da giocare, poi prova la sicurezza del sito di un'azienda inventata (Boreale Archivi), con un'autorizzazione. In tre livelli sfrutta una falla, la corregge e verifica che l'attacco non passi più; nel quarto giudica cinque pagine. Durata stimata 14–16 minuti, da misurare.

## 2. Come si gioca
1. **Tutorial, 3 schede.** Con "già completata" c'è *Salta il tutorial*, che fa scegliere il livello da cui partire.
2. **Schermata unica:** richiesta fissa in alto, sito → query → database al centro, esito dell'ultima mossa in fondo. *Avanti* compare nella richiesta quando il passo è completato.
3. **Livello 1, La porta (16 passi):** Impara SQL, Osserva, Attacca, Correggi, Riprova e una prova senza guida.
4. **Livello 2, Il catalogo (6 passi)** e **livello 3, La pagina muta (5 passi):** Osserva, Attacca, Correggi (due difese insieme), Riprova.
5. **Livello 4, La revisione (5 passi):** un consiglio per ogni pagina.
6. **Rapporto finale** con falla, correzione e punteggio dei soli livelli giocati. *Torna al gioco* → `play` restituisce `true`.

Ogni errore ha una spiegazione e si può riprovare. Toccando un pezzo della query si legge che cosa fa. Iris commenta i momenti chiave.

**Soluzione completa** (dopo ogni passo, *Avanti*):
- **1:** `SELECT * FROM users` → `WHERE name = 'iris'` → il filtro con due virgolette → `OR 1=1` → Accedi → tocca `iris` e `pixel` → `'` → `OR 1=1` → `--` → Accedi → Query parametrizzata → Nome, Password → Accedi → Accedi → `'`, `OR 1=1`, `--`, Cerca → Query parametrizzata.
- **2:** Cerca → documents → `'`, `UNION`, `SELECT name, email FROM staff`, `--`, Cerca → Permessi minimi e Query parametrizzata, Applica → Cerca → Cerca.
- **3:** Verifica → chiedi ogni volta il numero a metà di quelli possibili (50, poi 25 o 75…) → Query parametrizzata e Limite con allarme, Applica → Verifica → Verifica.
- **4:** Usa i parametri → Va bene così → Lista di valori ammessi → Usa i parametri → Riduci i permessi.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (dal modello, non modificata) e `start`: tutorial, scelta del livello, `game` (un livello), `recap`, `report` |
| `logic.js` | mosse (`choose`, `send`, `pick`, `assign`, `submit`, `confirm`, `askCode`…) e suggerimenti; riesporta gli altri due file di regole |
| `state.js` | stato (`newGame`), posto nella partita, punteggio |
| `levels.js` | per ogni livello, che cosa mostrano sito (`site`), query (`query`) e database (`database`) |
| `data.js` | passi (`STEPS`), scelte, tessere libere (`COMPOSE`), difese a coppie (`PAIRS`), tabelle finte, schede del livello 4 (`REVIEW`) |
| `texts.js` | testi in italiano e inglese; ogni passo ha `ask`, `note`, `ok`, `why`, `hints` e, se Iris parla, `iris` |
| `logic.test.js` | 30 test |
| `style.css` | aspetto, stessi colori di `bh_ssh` |

Lo stato è un solo oggetto. Ogni mossa lo cambia e `render` ridisegna tutto; gli elementi con `data-k` ritrovano il focus. Per aggiungere un passo: una voce in `STEPS`, le scelte in `OPTIONS`, i testi in `steps`.

`database` non è un interprete SQL: riconosce solo le scelte previste. Gli esiti sono stati confrontati con SQLite (4184 query, comprese tutte le combinazioni di tessere libere), senza differenze.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Passi e loro ordine | `data.js`, `STEPS` | 32 | si può accorciare la lezione togliendo una voce |
| Passi in cui un errore toglie punti | `data.js`, `graded` in `STEPS` | 12 passi | severità |
| Errori prima della soluzione | `logic.js`, `HINT2_AFTER` | 2 | quando si sblocca il secondo suggerimento |
| Domande del livello 3 | `data.js`, `MAX_ASKS` | 8 | ne bastano 7 dimezzando |
| Codice più alto del livello 3 | `data.js`, `CODE_MAX` | 100 | se cambia, vanno aggiornati i testi |
| Richieste prima dell'allarme | `data.js`, `ALARM_AFTER` | 5 | se cambia, vanno aggiornati i testi |
| Punteggio | `state.js`, `SCORE` | 100, −10 per soluzione vista, −2 per errore, minimo 40, per ogni livello | severità |
| Attesa contro il doppio clic nelle schede | `index.js`, `GUARD` | 300 ms | nel gioco non c'è attesa: il doppio clic si riconosce da `event.detail` |

## 5. Per l'integrazione
- **Nome:** SQL injection / SQL injection
- **Voce dell'Enciclopedia**, massimo 60 parole per lingua:
  - IT: Succede quando un sito incolla il testo dell'utente dentro una query: un dato può diventare un comando e aprire accessi o tabelle riservate. La difesa principale è la query parametrizzata, che tiene separati comandi e dati. Permessi minimi e controllo delle richieste limitano i danni. Si prova solo con un'autorizzazione.
  - EN: It happens when a site pastes user text into a query: data can become a command and open up accounts or private tables. The main defence is the parameterised query, which keeps commands and data apart. Least privilege and request monitoring limit the damage. Only test with permission.
- **Dove metterla nella mappa:** Black Hat, banca dati DATA. Oggi l'oggetto `terminal` è all'esterno, accanto alla porta `door_bh_sqli`; l'interno `house_bh_sqli` non esiste ancora. Proposta: spostare il terminale nell'interno.
- **Richieste al motore:** passare a `play` l'ultimo livello superato (campo `sqli` del salvataggio). Soluzione provvisoria: chi esce a metà riparte dal livello 1; chi l'ha già completata sceglie il livello.
- **Crediti:** nessun materiale di terzi.

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| media | Chi esce a metà perde i livelli fatti: l'attività dura circa un quarto d'ora | motore | uscire al livello 3 | campo `sqli` passato a `play` (§5) |
| bassa | Su smartphone, in alcuni passi dei livelli 2 e 3 si deve scorrere fino a circa 180 px per vedere tutte le tessere o le difese; richiesta ed esito restano fissi | `style.css` | 844 × 390, passo *Attacca* del livello 2 | provarlo su un telefono vero prima di cambiare |
| bassa | Il nome di Iris, NPC nuovo, è da confermare con il gruppo | `texts.js`, `data.js` | — | — |

## 7. Da completare
- [ ] Prova su uno smartphone vero.
- [ ] Prova con qualcuno che non conosce SQL: durata e punti in cui si ferma.
- [ ] Interno `house_bh_sqli` e NPC Iris.

## 8. Scelte e differenze dalla specifica
- Query in SQL, uguale nelle due lingue; nei passi guidati ogni tessera ha sotto una spiegazione in parole (richiesta di claudio).
- Richiesta sempre visibile, lezione di SQL giocabile, attacco a passi, prova senza guida e interventi di Iris: modifiche chieste o approvate da claudio.
- Gli errori nella lezione, nelle fasi *Attacca* e nella prova con le tessere non tolgono punti: contano solo per sbloccare la soluzione. Nei livelli 2 e 3 provare una difesa non è un errore: conta solo *Applica*.
- Il Tab resta dentro la finestra: senza, il focus usciva e i tasti arrivavano al motore. `bh_ssh` non ha questo controllo.

- Revisione esterna del 2026-12-22, fase 1: per le scelte vedi `docs/STORY_BLACKHAT.md`. Le difese rilanciano l'attacco scritto dal giocatore (`used` nello stato).

## 9. Verifiche
Prove fatte con Chromium, in automatico, il 2026-12-22 da Claude Code.

| Prova (guida §5) | Esito | Note |
|---|---|---|
| Test automatici | ✅ | 30 su 30; tutte le righe di `logic.js`, `levels.js` e `state.js` eseguite |
| 1. Fino alla fine, italiano | ✅ | tutti e quattro i livelli |
| 2. Inglese | ✅ | tutti e quattro i livelli |
| 3. Esci e riavvia | ✅ | |
| 4. Esc | ✅ | |
| 5. Errori | ✅ | partita che sbaglia ogni scelta, in italiano e inglese |
| 6. Già completata | ✅ | con la scelta del livello |
| 7. Solo tastiera | ✅ | dall'inizio al rapporto finale |
| 8. 844 × 390 | ✅ | emulato, non su un telefono vero |
| 9. Clic veloci | ✅ | clic casuali doppi per 10 s da ogni livello, nessun errore |
