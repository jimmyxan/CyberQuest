# Manuale: SQL injection (`bh_sqli`)

- **Autore:** modugnoclaudio (scritto con Claude Code)
- **Stato:** completa e collegata al gioco: attacco, difesa e prova finale. Non ancora provata su uno smartphone vero
- **Aggiornato il:** 2026-12-25
- **Specifica:** `docs/blackhat_sqli.md`

## 1. In breve
Il giocatore impara i comandi principali di SQL accendendoli uno alla volta, poi usa un PC con il sito di prova di un'azienda inventata e il registro del suo server. Scrivendo nella ricerca scopre come sono uscite le email del personale; poi corregge il codice della ricerca e rilancia i suoi stessi attacchi. Alla fine giudica tre pagine di altri siti, una delle quali è già a posto. Le query sono eseguite davvero da un piccolo database nella pagina. Durata non misurata.

## 2. Come si gioca
1. **Messaggi di Iris**, poi *Vediamo i comandi*. Con "già completata" ci sono anche *Salta i comandi*, *Vai alla difesa* e *Vai alla prova finale*.
2. **Allenamento 1:** accendi `WHERE`, poi `AND`. **Allenamento 2:** scegli una previsione, accendi `--`, poi `UNION`. *Avanti* si attiva quando i passi sono fatti.
3. **Parte 1, attacca**, 5 obiettivi: si scrive nella casella del sito o si usano i pezzi in basso, poi *Cerca*. La casella si svuota dopo ogni ricerca.
4. *Avanti* nel riquadro di Iris → riepilogo → *Chiudiamo il buco*.
5. **Parte 2, difendi**, 4 obiettivi: scegli la riga con il difetto, accendi le correzioni in basso, *Rilancia gli attacchi*; in mezzo, una previsione e una ricerca con l'apostrofo.
6. *Avanti* → riepilogo → *Prova finale*.
7. **Parte 3, prova finale**, 3 casi: prova la pagina, *Guarda il codice*, scegli la riga con il difetto o *La pagina è a posto*, poi, se serve, una correzione su tre e *Rilancia gli attacchi*.
8. *Avanti* → riepilogo → *Torna al gioco*: `play` restituisce `true`.

Una ricerca sbagliata ha sempre una spiegazione e non costa nulla. *Indizio* dà due indizi e poi la soluzione. Chi esce dalla difesa o dalla prova finale, quando torna può riprendere da lì.

**Soluzione completa**. Parte 1: `Mappe` · `'` · `' --` · `' UNION SELECT 1, 2 --` · `' UNION SELECT name, email FROM staff --`. In inglese la prima è `Maps`. L'ultima, da sola, completa tutta la parte 1. Parte 2: riga 3 (`const query`) · *Query parametrizzata*, *Rilancia gli attacchi* · una previsione qualsiasi, poi `L'isola` (in inglese `sailor's`) · *Permessi minimi*, *Rilancia gli attacchi*. Parte 3: palestra, `sara@vega.example' --` nel campo Email, riga 2, *Tutto a parte* · biblioteca, `' --`, *La pagina è a posto* · mercatino, `cost`, riga 2, *Solo scelte ammesse*.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (dal modello, non modificata) e `start`: `chat`, `lessons`, attacco (`panel`, `send`, `help`), difesa (`defend`, `drawDefence`, `relaunch`, `check`), prova finale (`finale`, `openCase`, `casePage`, `drawFinal`, `retest`). Comuni: `visit` (una richiesta a una pagina), `replay` (il collaudo nel registro), `tell` (riquadro di Iris), `message` (messaggi), `cover` (una finestra sopra il PC) |
| `logic.js` | `search` (esegue e aggiorna gli obiettivi), `pieces` (dato, comando, ignorato), `meaning` («Il server capisce»), aiuti, allenamento (`flip`, `compare`), difesa (`respond`: il sito con le correzioni accese; `runTests`: il collaudo) |
| `final.js` | prova finale, senza DOM: i tre casi (`CASES`: tabelle, query, correzioni, prove del collaudo), `reply` (la risposta della pagina), `listing` (il codice mostrato), verdetti e passi |
| `sql.js` | il database: `tokens`, lettura ed esecuzione di una SELECT (`run`), con segnaposto `?` e tabelle permesse |
| `data.js` | query del sito, tabelle, obiettivi (`GOALS`) con pezzi pronti e soluzione, allenamento (`LESSONS`), difesa: correzioni (`FIXES`), codice mostrato (`source`), passi (`DEFENCE`) |
| `texts.js` | testi in italiano e inglese, titoli dei documenti compresi |
| `logic.test.js`, `final.test.js` | 43 test |
| `style.css` | aspetto; sotto i 520 px di altezza sito e registro stanno affiancati e la missione passa in una riga |

Per aggiungere un obiettivo: una voce in `GOALS` (la funzione `ok` guarda le righe uscite) e i testi in `goals`; i pezzi nuovi vogliono una spiegazione in `chips`. Per aggiungere un caso alla prova finale: una voce in `CASES` e i testi in `final.cases`.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Pezzi pronti di ogni obiettivo | `data.js`, `chips` in `GOALS` | 1–7 | difficoltà; più di 7 non entrano nella barra |
| Ricerche a vuoto prima dell'aiuto | `data.js`, `OFFER_AFTER` | 3 | quando Iris propone un aiuto |
| Tempi del registro | `index.js`, `PACE` | circa 1,9 s con un comando, 0,95 s senza | più lento = si nota di più l'uscita dalle virgolette |
| Tempo di ogni prova del collaudo | `index.js`, `test` in `PACE` | 650 ms | 4–5 prove di fila |
| Attacco nuovo del collaudo | `data.js`, `OTHER_ATTACK` | senza `UNION` e `--` | deve passare il filtro `BANNED` |
| Attesa dopo un cambio di schermata | `index.js`, `GUARD` | 300 ms | evita i doppi clic |

## 5. Per l'integrazione
- **Nome:** SQL injection / SQL injection
- **Voce dell'Enciclopedia**, massimo 60 parole per lingua:
  - IT: Succede quando un sito incolla il testo dell'utente dentro una query: un dato può diventare un comando e aprire accessi o tabelle riservate. La difesa principale è la query parametrizzata, che tiene separati comandi e dati. I permessi minimi limitano i danni. Si prova solo con un'autorizzazione.
  - EN: It happens when a site pastes user text into a query: data can become a command and open up accounts or private tables. The main defence is the parameterised query, which keeps commands and data apart. Least privilege limits the damage. Only test with permission.
- **Dove metterla nella mappa:** interno `house_bh_sqli`, già su `main`: Iris e il terminale (oggetto `terminal`) sono lì.
- **Dal motore:** `part` (ultima parte raggiunta: 1 = difesa, 2 = prova finale) e `reach(part)`, che la salva nel campo `sqli` (`{ part }`). Sono facoltativi: senza, si riparte dall'inizio.
- **Crediti:** nessun materiale di terzi.

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| bassa | Su smartphone il codice della ricerca supera la finestra di 10–60 px e scorre | `style.css` | 844 × 390, parti 2 e 3 | accorciare le spiegazioni delle righe |
| media | In orizzontale la tastiera dello smartphone può coprire quasi tutto lo schermo | casella del sito | toccare la casella su un telefono | i pezzi pronti bastano per ogni obiettivo; da vedere su un telefono vero |
| media | A 390 × 844 (telefono in verticale) il PC non ci sta | `style.css` | finestra 390 × 844 | il gioco in verticale chiede di ruotare il telefono |
| bassa | Su finestre da computer basse (sotto circa 700 px) la colonna della missione può scorrere | `style.css` | 1280 × 600 | accorciare le richieste |
| bassa | Alcuni errori rari hanno parole diverse da SQLite | `sql.js` | vedi specifica, §4 | non incide sul gioco |

## 7. Da completare
- [ ] Prova su uno smartphone vero.
- [ ] Prova con qualcuno che non conosce SQL: durata e punti in cui si ferma.

## 8. Scelte e differenze dalla specifica
- Un PC simulato al posto del video iniziale: con il video la richiesta non era reale e nessuno interrogava un database (osservazione di claudio).
- Il database esegue qualsiasi testo invece di riconoscere solo risposte previste.
- La casella si svuota dopo ogni ricerca e le richieste dicono che cosa deve comparire (richieste di claudio).
- Nella difesa ogni correzione cambia davvero il comportamento del sito: l'esito viene dal collaudo, non da una risposta segnata come giusta.
- I permessi minimi hanno un obiettivo loro (la vecchia pagina): con la sola ricerca corretta non si vedrebbe a che cosa servono.
- Nella prova finale i tre casi hanno gli stessi passi: chiedere di correggere sempre rivelerebbe che la pagina della biblioteca è diversa.
- Nessun punteggio: conta arrivare ai dati e capire perché.
- Il Tab resta dentro la finestra; se un pulsante sparisce il focus torna alla finestra, così i tasti non arrivano al motore.
- I titoli dei documenti cambiano con la lingua; tabelle, colonne ed errori del database restano in inglese.

## 9. Verifiche
Prove fatte con Chromium, in automatico, il 2026-12-24 da Claude Code.

| Prova (guida §5) | Esito | Note |
|---|---|---|
| Test automatici | ✅ | 43 su 43 |
| 1. Fino alla fine, italiano | ✅ | 1280 × 720 e 844 × 390 |
| 2. Inglese | ✅ | 1280 × 720 e 844 × 390 |
| 3. Esci e riavvia | ✅ | anche durante una ricerca e durante il collaudo |
| 4. Esc | ✅ | anche nella prova finale |
| 5. Errori | ✅ | ogni spiegazione ha un test; provate le 16 combinazioni di correzioni nei due obiettivi in cui servono, e ogni verdetto e correzione della prova finale |
| 6. Già completata | ✅ | *Salta i comandi*, *Vai alla difesa*, *Vai alla prova finale* |
| 7. Solo tastiera | ✅ | dall'inizio alla fine |
| 8. 844 × 390 | ✅ | solo tocco, con i pezzi pronti; emulato, non su un telefono vero |
| 9. Clic veloci | ✅ | clic doppi casuali per 14 s dall'inizio, dalla difesa e dalla prova finale, nessun errore |
| 10. Nel gioco vero (2026-12-25) | ✅ | dal terminale alla fine, 12 misure da 667 × 375 a 2560 × 1440, touch e mouse, italiano o inglese; uscita e ripresa; chat di Ada aperta sopra |
