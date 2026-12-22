# Manuale: SQL injection (`bh_sqli`)

- **Autore:** modugnoclaudio (scritto con Claude Code)
- **Stato:** bozza (mini lezione e livello 1 di 4 giocabili dall'inizio alla fine; i livelli 2, 3 e 4 mancano)
- **Aggiornato il:** 2026-12-22
- **Specifica:** `docs/blackhat_sqli.md`

## 1. In breve
Il giocatore impara le basi di SQL con una lezione da giocare, poi prova la sicurezza del sito di un'azienda inventata (Boreale Archivi), con un'autorizzazione: entra senza password, corregge la falla con una query parametrizzata e verifica che l'attacco non passi più. Lezione e livello 1 durano circa 5–6 minuti; l'attività completa ne prevede 12–14.

## 2. Come si gioca
1. **Tutorial, 3 schede.** Con "già completata" c'è *Salta il tutorial*.
2. **Schermata unica:** richiesta fissa in alto, sito → query → database al centro, esito dell'ultima mossa in fondo. *Avanti* compare nella richiesta quando il passo è completato.
3. **14 passi in 5 fasi:** Impara SQL (4), Osserva (2), Attacca (4), Correggi (2), Riprova (2).
4. **Riepilogo** con prima, ora e punteggio. *Torna al gioco* → `play` restituisce `true`.

Ogni errore ha una spiegazione e si può riprovare. Toccando un pezzo della query si legge che cosa fa.

**Soluzione completa** (dopo ogni passo, *Avanti*): `SELECT * FROM users` → `WHERE name = 'iris'` → il filtro con due virgolette → `OR 1=1` → Accedi → tocca `iris` e `pixel` → `'` → `OR 1=1` → `--` → Accedi → Query parametrizzata → Nome, Password → Accedi → Accedi → Torna al gioco.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (dal modello, non modificata) e `start`: tutorial, gioco (`renderAsk`, `renderLeft`, `renderQuery`, `renderDb`), riepilogo |
| `logic.js` | regole senza DOM né testi: mosse (`choose`, `login`, `pick`, `assign`), `query` (pezzi con il ruolo), `database` (risposta e condizioni riga per riga), suggerimenti, punteggio |
| `data.js` | passi (`STEPS`), scelte di ogni passo (`OPTIONS`), righe della tabella |
| `texts.js` | testi in italiano e inglese; ogni passo ha `ask`, `note`, `ok`, `why`, `hints` |
| `logic.test.js` | 16 test |
| `style.css` | aspetto, stessi colori di `bh_ssh` |

Lo stato è un solo oggetto (`newGame`). Ogni mossa lo cambia e `render` ridisegna tutto; gli elementi con `data-k` ritrovano il focus. Per aggiungere un passo: una voce in `STEPS`, le scelte in `OPTIONS`, i testi in `steps`.

`database` non è un interprete SQL: riconosce solo le scelte previste. Gli esiti sono stati confrontati con SQLite per ogni scelta, senza differenze.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Passi e loro ordine | `data.js`, `STEPS` | 14 | si può accorciare la lezione togliendo una voce |
| Passi in cui un errore toglie punti | `data.js`, `GRADED` | `pick`, `defend`, `bind` | severità |
| Errori prima della soluzione | `logic.js`, `HINT2_AFTER` | 2 | quando si sblocca il secondo suggerimento |
| Attesa contro il doppio clic nel tutorial | `index.js`, `GUARD` | 300 ms | nel gioco non c'è attesa: il doppio clic si riconosce da `event.detail` |
| Punteggio | `logic.js`, `SCORE` | 100, −10 per soluzione vista, −2 per errore, minimo 40 | severità |

## 5. Per l'integrazione
- **Nome:** SQL injection / SQL injection
- **Voce dell'Enciclopedia**, massimo 60 parole per lingua:
  - IT: Succede quando un sito incolla il testo dell'utente dentro una query: un dato può diventare un comando e aprire accessi o tabelle riservate. La difesa principale è la query parametrizzata, che tiene separati comandi e dati. Permessi minimi e controllo delle richieste limitano i danni. Si prova solo con un'autorizzazione.
  - EN: It happens when a site pastes user text into a query: data can become a command and open up accounts or private tables. The main defence is the parameterised query, which keeps commands and data apart. Least privilege and request monitoring limit the damage. Only test with permission.
- **Dove metterla nella mappa:** Black Hat, banca dati DATA. Oggi l'oggetto `terminal` è all'esterno, accanto alla porta `door_bh_sqli`; l'interno `house_bh_sqli` non esiste ancora. Proposta: spostare il terminale nell'interno.
- **Richieste al motore:** passare a `play` l'ultimo livello superato (campo `sqli` del salvataggio). Soluzione provvisoria: si riparte dal livello 1.
- **Crediti:** nessun materiale di terzi.

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| alta | **Non integrare ancora:** `play` restituisce `true` dopo il solo livello 1, quindi l'attività risulterebbe completata | `index.js`, `lesson` | finire il livello 1 | costruire i livelli 2–4 |
| bassa | Il riepilogo contiene la frase "Questa è una bozza" | `texts.js`, `draft` | finire il livello 1 | toglierla con i livelli 2–4 |
| bassa | Il nome di Iris, NPC nuovo, è da confermare con il gruppo | `texts.js`, `data.js` | — | — |

## 7. Da completare
- [ ] Livelli con guida che diminuisce (specifica §4): 2 (catalogo), 3 (pagina muta) e 4 (revisione).
- [ ] Prova su uno smartphone vero.
- [ ] Interno `house_bh_sqli` e NPC Iris.

## 8. Scelte e differenze dalla specifica
- Query in SQL, uguale nelle due lingue, con una spiegazione in parole sotto ogni tessera (richiesta di claudio).
- Richiesta sempre visibile, lezione di SQL giocabile e attacco a passi: modifiche chieste da claudio dopo la prima prova.
- Gli errori nella lezione e nella fase *Attacca* non tolgono punti: contano solo per sbloccare la soluzione.
- Il Tab resta dentro la finestra: senza, il focus usciva e i tasti arrivavano al motore. `bh_ssh` non ha questo controllo.

## 9. Verifiche
Prove fatte con Chromium, in automatico.

| Prova (guida §5) | Esito | Chi e quando | Note |
|---|---|---|---|
| Test automatici | ✅ | Claude Code, 2026-12-22 | 16 su 16 |
| 1. Fino alla fine, italiano | ✅ | Claude Code, 2026-12-22 | lezione e livello 1 |
| 2. Inglese | ✅ | Claude Code, 2026-12-22 | |
| 3. Esci e riavvia | ✅ | Claude Code, 2026-12-22 | |
| 4. Esc | ✅ | Claude Code, 2026-12-22 | |
| 5. Errori | ✅ | Claude Code, 2026-12-22 | almeno un errore in ogni passo a scelta multipla; tutti gli esiti nei test |
| 6. Già completata | ✅ | Claude Code, 2026-12-22 | |
| 7. Solo tastiera | ✅ | Claude Code, 2026-12-22 | |
| 8. 844 × 390 | ✅ | Claude Code, 2026-12-22 | emulato, non su un telefono vero; in alcuni passi la parte centrale scorre |
| 9. Clic veloci | ✅ | Claude Code, 2026-12-22 | clic casuali doppi per 12 s, nessun errore |
