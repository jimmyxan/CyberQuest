# Manuale: SQL injection (`bh_sqli`)

- **Autore:** modugnoclaudio (scritto con Claude Code)
- **Stato:** giocabile, ma incompleta: manca la difesa (specifica, §5). Non integrare prima
- **Aggiornato il:** 2026-12-23
- **Specifica:** `docs/blackhat_sqli.md`

## 1. In breve
Il giocatore impara i comandi principali di SQL accendendoli uno alla volta, poi usa un PC con il sito di prova di un'azienda inventata e il registro del suo server. Scrivendo nella ricerca scopre come sono uscite le email del personale. Le query sono eseguite davvero da un piccolo database nella pagina. Durata non misurata.

## 2. Come si gioca
1. **Messaggi di Iris**, poi *Vediamo i comandi*. Con "già completata" c'è anche *Salta i comandi*.
2. **Allenamento 1:** accendi `WHERE`, poi `AND`. **Allenamento 2:** scegli una previsione, accendi `--`, poi `UNION`. *Avanti* si attiva quando i passi sono fatti.
3. **Missione**, 5 obiettivi: si scrive nella casella del sito o si usano i pezzi in basso, poi *Cerca*. La casella si svuota dopo ogni ricerca.
4. *Avanti* nel riquadro di Iris → riepilogo → *Torna al gioco*: `play` restituisce `true`.

Una ricerca sbagliata ha sempre una spiegazione e non costa nulla. *Aiuto* dà due indizi e poi la soluzione.

**Soluzione completa** della missione: `Mappe` · `'` · `' --` · `' UNION SELECT 1, 2 --` · `' UNION SELECT name, email FROM staff --`. In inglese la prima è `Maps`. L'ultima, da sola, completa tutto.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (dal modello, non modificata) e `start`: `chat`, `lessons`, missione (`panel`, `send`, `help`), `ending`. `cover` mette una finestra sopra il PC |
| `logic.js` | `search` (esegue e aggiorna gli obiettivi), `pieces` (dato, comando, ignorato), `meaning` («Il server capisce»), aiuti, allenamento (`flip`, `compare`) |
| `sql.js` | il database: `tokens`, lettura ed esecuzione di una SELECT (`run`) |
| `data.js` | query del sito, tabelle, obiettivi (`GOALS`) con pezzi pronti e soluzione, allenamento (`LESSONS`) |
| `texts.js` | testi in italiano e inglese, titoli dei documenti compresi |
| `logic.test.js` | 22 test |
| `style.css` | aspetto; sotto i 520 px di altezza sito e registro stanno affiancati e la missione passa in una riga |

Per aggiungere un obiettivo: una voce in `GOALS` (la funzione `ok` guarda le righe uscite) e i testi in `goals`; i pezzi nuovi vogliono una spiegazione in `chips`.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Pezzi pronti di ogni obiettivo | `data.js`, `chips` in `GOALS` | 1–7 | difficoltà; più di 7 non entrano nella barra |
| Ricerche a vuoto prima dell'aiuto | `data.js`, `OFFER_AFTER` | 3 | quando Iris propone un aiuto |
| Tempi del registro | `index.js`, `PACE` | circa 1,9 s con un comando, 0,95 s senza | più lento = si nota di più l'uscita dalle virgolette |
| Attesa dopo un cambio di schermata | `index.js`, `GUARD` | 300 ms | evita i doppi clic |

## 5. Per l'integrazione
- **Nome:** SQL injection / SQL injection
- **Voce dell'Enciclopedia**, massimo 60 parole per lingua:
  - IT: Succede quando un sito incolla il testo dell'utente dentro una query: un dato può diventare un comando e aprire accessi o tabelle riservate. La difesa principale è la query parametrizzata, che tiene separati comandi e dati. I permessi minimi limitano i danni. Si prova solo con un'autorizzazione.
  - EN: It happens when a site pastes user text into a query: data can become a command and open up accounts or private tables. The main defence is the parameterised query, which keeps commands and data apart. Least privilege limits the damage. Only test with permission.
- **Dove metterla nella mappa:** interno `house_bh_sqli`, già su `main`: Iris e il terminale (oggetto `terminal`) sono lì.
- **Richieste al motore:** nessuna per ora. Il campo `sqli` del salvataggio serviva ai livelli della vecchia versione: da decidere quando ci sarà la difesa.
- **Crediti:** nessun materiale di terzi.

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| alta | Manca la difesa: oggi l'attività insegna solo l'attacco | tutta | giocarla | specifica, §5 |
| media | In orizzontale la tastiera dello smartphone può coprire quasi tutto lo schermo | casella del sito | toccare la casella su un telefono | i pezzi pronti bastano per ogni obiettivo; da vedere su un telefono vero |
| media | A 390 × 844 (telefono in verticale) il PC non ci sta | `style.css` | finestra 390 × 844 | il gioco in verticale chiede di ruotare il telefono |
| bassa | Su finestre basse (sotto circa 680 px) la colonna della missione può scorrere | `style.css` | 1280 × 620 | accorciare le richieste |
| bassa | Alcuni errori rari hanno parole diverse da SQLite | `sql.js` | vedi specifica, §4 | non incide sul gioco |

## 7. Da completare
- [ ] Parte 2 (difesa) e prova finale.
- [ ] Prova su uno smartphone vero.
- [ ] Prova con qualcuno che non conosce SQL: durata e punti in cui si ferma.

## 8. Scelte e differenze dalla specifica
- Un PC simulato al posto del video iniziale: con il video la richiesta non era reale e nessuno interrogava un database (osservazione di claudio).
- Il database esegue qualsiasi testo invece di riconoscere solo risposte previste.
- La casella si svuota dopo ogni ricerca e le richieste dicono che cosa deve comparire (richieste di claudio).
- Nessun punteggio: conta arrivare ai dati e capire perché.
- Il Tab resta dentro la finestra; se un pulsante sparisce il focus torna alla finestra, così i tasti non arrivano al motore.
- I titoli dei documenti cambiano con la lingua; tabelle, colonne ed errori del database restano in inglese.

## 9. Verifiche
Prove fatte con Chromium, in automatico, il 2026-12-23 da Claude Code.

| Prova (guida §5) | Esito | Note |
|---|---|---|
| Test automatici | ✅ | 22 su 22 |
| 1. Fino alla fine, italiano | ✅ | 1280 × 720 e 844 × 390 |
| 2. Inglese | ✅ | 1280 × 720 e 844 × 390 |
| 3. Esci e riavvia | ✅ | anche durante una ricerca |
| 4. Esc | ✅ | |
| 5. Errori | ✅ | ogni spiegazione ha un test; nell'allenamento provati gli errori di AND |
| 6. Già completata | ✅ | *Salta i comandi* |
| 7. Solo tastiera | ✅ | dall'inizio alla fine |
| 8. 844 × 390 | ✅ | solo tocco, con i pezzi pronti; emulato, non su un telefono vero |
| 9. Clic veloci | ✅ | clic doppi casuali per 14 s, nessun errore |
