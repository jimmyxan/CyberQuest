# Manuale: SQL injection (`bh_sqli`)

- **Autore:** modugnoclaudio (scritto con Claude Code)
- **Stato:** bozza (livello 1 di 4 giocabile dall'inizio alla fine; i livelli 2, 3 e 4 mancano)
- **Aggiornato il:** 2026-12-22
- **Specifica:** `docs/blackhat_sqli.md`

## 1. In breve
Il giocatore prova la sicurezza del sito di prova di un'azienda inventata (Boreale Archivi), con un'autorizzazione. Vede la query SQL cambiare mentre compone il testo del campo password, entra senza password, poi corregge la falla con una query parametrizzata e verifica che l'attacco non passi più. Il livello 1 dura circa 3–4 minuti; l'attività completa ne prevede 10–12.

## 2. Come si gioca
1. **Tutorial, 3 schede:** cos'è una query, la missione autorizzata, come si gioca. Con "già completata" c'è *Salta il tutorial*.
2. **Osserva:** *Accedi* con i valori già scritti, poi si toccano le due parti della query scritte dall'utente.
3. **Attacca:** si compongono fino a 3 tessere nel campo Password e si preme *Accedi*. Si tolgono toccandole di nuovo.
4. **Correggi:** tre difese. Con quelle sbagliate l'attacco riparte e passa. Con quella giusta si monta la query parametrizzata.
5. **Riprova:** si rilancia l'attacco, che fallisce, e si controlla l'accesso normale.
6. **Riepilogo** con prima, ora e punteggio. *Torna al gioco* → `play` restituisce `true`.

Ogni errore ha una spiegazione e si può riprovare. Nessun errore blocca.

**Soluzione completa:** Avanti, Avanti, Apri il terminale → Accedi → tocca `iris` e `pixel` → Avanti → `'`, `OR 1=1`, `--` → Accedi → Avanti → Query parametrizzata → campo Nome, campo Password → Applica la correzione → Avanti → Rilancia l'attacco → Accesso normale di Iris → Avanti → Torna al gioco.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (dal modello, non modificata) e `start`: tutorial, gioco (`renderSite`, `renderQuery`, `renderControls`, `renderPanel`), riepilogo |
| `logic.js` | regole senza DOM né testi: `evaluate` (risposta del database), `segments` (pezzi della query con il ruolo), le mosse, `next`, suggerimenti, punteggio |
| `data.js` | tessere, query, righe della tabella, difese |
| `texts.js` | testi in italiano e inglese |
| `logic.test.js` | 15 test |
| `style.css` | aspetto, stesso stile di `bh_ssh` |

Lo stato è un solo oggetto (`newGame`). Ogni mossa lo cambia e `render` ridisegna tutto; gli elementi con `data-k` ritrovano il focus. `g.ready` dice che la fase è completata, `next` passa alla successiva.

`evaluate` non è un interprete SQL: riconosce solo le tessere. I suoi esiti sono stati confrontati con SQLite su tutte le 86 combinazioni possibili, senza differenze.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Tessere nel campo | `data.js`, `MAX_TILES` | 3 | con più di 3 la soluzione non è più una sola (c'è un test) |
| Ordine delle tessere | `data.js`, `TILE_ORDER` | sparso | non deve suggerire la soluzione |
| Errori prima della soluzione | `logic.js`, `HINT2_AFTER` | 2 | quando si sblocca il secondo suggerimento |
| Punteggio | `logic.js`, `SCORE` | 100, −10 per soluzione vista, −2 per errore, minimo 40 | severità |
| Durata dell'avviso | `index.js`, `TOAST_TIME` | 2600 ms | quanto resta "Fase completata" |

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
- [ ] Livelli 2 (catalogo), 3 (pagina muta) e 4 (revisione).
- [ ] Prova su uno smartphone vero.
- [ ] Interno `house_bh_sqli` e NPC Iris.

## 8. Scelte e differenze dalla specifica
- Query in SQL, uguale nelle due lingue, con una spiegazione in parole sotto ogni tessera (richiesta di claudio).
- I tentativi a vuoto nella fase *Attacca* non tolgono punti: contano solo per sbloccare il suggerimento.
- Il Tab resta dentro la finestra: senza, il focus usciva e i tasti arrivavano al motore. `bh_ssh` non ha questo controllo.

## 9. Verifiche
Prove fatte con Chromium, in automatico.

| Prova (guida §5) | Esito | Chi e quando | Note |
|---|---|---|---|
| Test automatici | ✅ | Claude Code, 2026-12-22 | 15 su 15 |
| 1. Fino alla fine, italiano | ✅ | Claude Code, 2026-12-22 | solo il livello 1 |
| 2. Inglese | ✅ | Claude Code, 2026-12-22 | |
| 3. Esci e riavvia | ✅ | Claude Code, 2026-12-22 | |
| 4. Esc | ✅ | Claude Code, 2026-12-22 | |
| 5. Errori | ✅ | Claude Code, 2026-12-22 | un errore per ogni fase in cui si può sbagliare; gli altri esiti nei test |
| 6. Già completata | ✅ | Claude Code, 2026-12-22 | |
| 7. Solo tastiera | ✅ | Claude Code, 2026-12-22 | |
| 8. 844 × 390 | ✅ | Claude Code, 2026-12-22 | emulato, non su un telefono vero |
| 9. Clic veloci | ✅ | Claude Code, 2026-12-22 | clic casuali doppi per 12 s, nessun errore |
