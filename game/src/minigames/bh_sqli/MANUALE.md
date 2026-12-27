# Manuale: SQL injection (`bh_sqli`)

- **Autore:** modugnoclaudio (scritto con Claude Code)
- **Stato:** completa e collegata al gioco: attacco e difesa. Non ancora provata su uno smartphone vero
- **Aggiornato il:** 2026-12-27
- **Specifica:** `docs/blackhat_sqli.md`

## 1. In breve
Il giocatore impara i comandi principali di SQL accendendoli uno alla volta, poi usa un PC con il sito di prova di un'azienda inventata e il registro del suo server. Scrivendo nella ricerca scopre come sono uscite le email del personale; poi ripara la riga della ricerca e rifà i suoi stessi attacchi. Le query sono eseguite davvero da un piccolo database nella pagina. Durata non misurata.

## 2. Come si gioca
1. **Messaggi di Iris**, poi *Vediamo i comandi*. Con "già completata" ci sono anche *Salta i comandi* e *Vai alla difesa*.
2. **Allenamento 1:** accendi `WHERE`, poi `AND`. **Allenamento 2:** scegli una previsione, accendi `--`, poi `UNION`. *Avanti* si attiva quando i passi sono fatti.
3. **Parte 1, attacca**, 5 obiettivi: si scrive nella casella del sito o si usano i pezzi in basso, poi *Cerca*. La casella si svuota dopo ogni ricerca.
4. *Avanti* nel riquadro di Iris → riepilogo → *Chiudiamo il buco*.
5. **Parte 2, difendi**, 4 obiettivi: ripara la riga della ricerca (togli il testo, metti `?`, manda il testo a parte), *Prova sul sito*, poi dal sito rifai i due attacchi e cerca un titolo con l'apostrofo. Il testo da cercare è già pronto in basso.
6. *Avanti* → riepilogo → *Torna al gioco*: `play` restituisce `true`.

Una ricerca sbagliata ha sempre una spiegazione e non costa nulla. *Indizio* dà due indizi e poi la soluzione; nella difesa un indizio e poi la soluzione. Chi esce dalla difesa, quando torna può riprendere da lì.

**Soluzione completa**. Parte 1: `Mappe` · `'` · `' --` · `' UNION SELECT 1, 2 --` · `' UNION SELECT name, email FROM staff --`. In inglese la prima è `Maps`. L'ultima, da sola, completa tutta la parte 1. Parte 2: `'%testo%'` · `?` · `testo` · *Prova sul sito* · `' --` · `' UNION SELECT name, email FROM staff --` · `L'isola` (in inglese `sailor's`).

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (dal modello, non modificata) e `start`: `chat`, `lessons`, attacco (`panel`, `send`, `help`), difesa (`defend`, `move`, `drawLine`, `drawDefence`, `again`). Comuni: `visit` (una richiesta a una pagina), `reply` (la risposta del server nel registro), `tell` (riquadro di Iris), `message` (messaggi), `cover` (una finestra sopra il PC) |
| `logic.js` | `search` (esegue e aggiorna gli obiettivi), `pieces` (dato, comando, ignorato), `meaning` («Il server capisce»), aiuti, allenamento (`flip`, `compare`), difesa (`respond`: il sito prima e dopo la riparazione; `repair`: una mossa sulla riga; `retry`: una ricerca confrontata con quella di prima) |
| `sql.js` | il database: `tokens`, lettura ed esecuzione di una SELECT (`run`), con segnaposto `?` |
| `data.js` | query del sito, tabelle, obiettivi (`GOALS`) con pezzi pronti e soluzione, allenamento (`LESSONS`), difesa: pezzi della riga (`LINE`), mosse (`REPAIR`), obiettivi (`DEFENCE`) |
| `texts.js` | testi in italiano e inglese, titoli dei documenti compresi |
| `logic.test.js` | 32 test |
| `style.css` | aspetto; sotto i 520 px di altezza sito e registro stanno affiancati e la missione passa in una riga |

Per aggiungere un obiettivo: una voce in `GOALS` (la funzione `ok` guarda le righe uscite) e i testi in `goals`; i pezzi nuovi vogliono una spiegazione in `chips`.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Pezzi pronti di ogni obiettivo | `data.js`, `chips` in `GOALS` | 1–7 | difficoltà; più di 7 non entrano nella barra |
| Ricerche a vuoto prima dell'aiuto | `data.js`, `OFFER_AFTER` | 3 | quando Iris propone un aiuto |
| Tempi del registro | `index.js`, `PACE` | circa 1,9 s con un comando, 0,95 s senza | più lento = si nota di più l'uscita dalle virgolette |
| Pezzi tra cui scegliere nella riga | `data.js`, `offer` in `REPAIR` | `testo` e `?` | difficoltà della riparazione |
| Attesa dopo un cambio di schermata | `index.js`, `GUARD` | 300 ms | evita i doppi clic |

## 5. Per l'integrazione
- **Nome:** SQL injection / SQL injection
- **Voce dell'Enciclopedia**, massimo 60 parole per lingua:
  - IT: Succede quando un sito incolla il testo dell'utente dentro una query: un dato può diventare un comando e aprire accessi o tabelle riservate. La difesa principale è la query parametrizzata, che tiene separati comandi e dati. I permessi minimi limitano i danni. Si prova solo con un'autorizzazione.
  - EN: It happens when a site pastes user text into a query: data can become a command and open up accounts or private tables. The main defence is the parameterised query, which keeps commands and data apart. Least privilege limits the damage. Only test with permission.
- **Dove metterla nella mappa:** interno `house_bh_sqli`, già su `main`: Iris e il terminale (oggetto `terminal`) sono lì.
- **Dal motore:** `part` (ultima parte raggiunta: 1 = difesa; il 2 di qualche vecchio salvataggio vale come 1) e `reach(part)`, che la salva nel campo `sqli` (`{ part }`). Sono facoltativi: senza, si riparte dall'inizio.
- **Crediti:** nessun materiale di terzi.

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| bassa | Su smartphone le risposte e le spiegazioni dell'allenamento scorrono un poco | `style.css` | 844 × 390, allenamento | accorciare le spiegazioni |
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
- La difesa ha una sola idea, togliere il testo dalla query e mandarlo a parte (richiesta di claudio: più semplice da capire). La versione con quattro correzioni da accendere, il collaudo e la vecchia pagina è nella cronologia di Git.
- Un attacco conta come rifatto se con la riga di prima faceva uscire quei dati e adesso no: non importa come è scritto.
- I permessi minimi sono solo nel riepilogo finale e nell'Enciclopedia.
- Nessun punteggio: conta arrivare ai dati e capire perché.
- Il Tab resta dentro la finestra; se un pulsante sparisce il focus torna alla finestra, così i tasti non arrivano al motore.
- I titoli dei documenti cambiano con la lingua; tabelle, colonne ed errori del database restano in inglese.

## 9. Verifiche
Prove fatte con Chromium, in automatico, il 2026-12-27 da Claude Code, con la difesa nuova.

| Prova (guida §5) | Esito | Note |
|---|---|---|
| Test automatici | ✅ | 32 su 32 |
| 1. Fino alla fine, italiano | ✅ | 1280 × 680 e 844 × 350 (lo spazio che resta con la striscia dell'obiettivo) |
| 2. Inglese | ✅ | 1280 × 720, 844 × 390 e 844 × 350 |
| 3. Esci e riavvia | ✅ | anche durante una ricerca, nell'attacco e nella difesa |
| 4. Esc | ✅ | |
| 5. Errori | ✅ | ogni spiegazione ha un test; nella difesa provato ogni pezzo sbagliato in ogni passo |
| 6. Già completata | ✅ | *Salta i comandi* e *Vai alla difesa* |
| 7. Solo tastiera | ✅ | dall'inizio alla fine |
| 8. 844 × 390 | ✅ | solo tocco, con i pezzi pronti; emulato, non su un telefono vero |
| 9. Clic veloci | ✅ | clic doppi casuali per 9 s dall'inizio e dalla difesa, nessun errore |
| 10. Nel gioco vero (2026-12-25) | ✅ | dal terminale alla fine, 12 misure da 667 × 375 a 2560 × 1440, touch e mouse, italiano o inglese; uscita e ripresa; chat di Ada aperta sopra. Con la difesa di prima: da rifare con quella nuova |
