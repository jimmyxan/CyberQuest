# Minigioco SQL injection – Interroga il server, poi chiudi il buco (bh_sqli)

Specifica dell'attività `bh_sqli` del villaggio Black Hat (id da `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md`).
Autore: claudio (scritta con Claude Code). Rifatta il 2026-12-23: la versione a 4 livelli e l'introduzione animata sono nella cronologia di Git.
**Stato: completa: introduzione ai comandi, attacco, difesa e prova finale. Da provare su uno smartphone vero.**

## 1. In breve

Il giocatore usa un **PC simulato**: sopra il sito di prova di **Boreale Archivi** (azienda inventata), sotto il **registro del suo server**. Quello che scrive nella ricerca viene incollato nella query del sito ed **eseguito davvero** da un piccolo database dentro la pagina.

- **Una sola storia:** stanotte dalla ricerca del catalogo sono uscite le email del personale. Iris, dell'archivio, chiede di scoprire come e dà un'autorizzazione scritta, solo per il sito di prova.
- **Idea centrale:** la falla nasce quando il sito **incolla** il testo dell'utente dentro la query. Il database non sa più che cosa è un dato e che cosa è un comando.
- **Tutto è simulato** nella finestra: nessuna rete, dati inventati.

## 2. Cosa impara il giocatore

1. Che cos'è una query e a che cosa servono `SELECT`, `FROM`, `WHERE`, `AND`, `--` e `UNION`.
2. Perché un apostrofo può trasformare un testo in un comando.
3. Che cosa può uscire da una ricerca non protetta.
4. Che si prova solo con un'autorizzazione.
5. Che la **query parametrizzata** chiude la falla, perché il testo viaggia separato dalla query.
6. Che i **permessi minimi** limitano il danno ma non chiudono la falla.
7. Che vietare parole e nascondere gli errori non corregge il difetto.
8. Che va mandato a parte **ogni** valore, e che per i nomi di colonna serve un **elenco di scelte ammesse**.
9. Che anche l'indirizzo della pagina arriva da chi usa il sito, e che un tentativo nel registro non è un attacco riuscito.

## 3. Le schermate

1. **Messaggi di Iris:** che cosa è successo, che cosa c'è sul PC, l'autorizzazione.
2. **Allenamento 1 di 2:** `SELECT`, `FROM`, `WHERE`, `AND`.
3. **Allenamento 2 di 2:** `--` e `UNION`, con una **previsione** prima di accendere `--`.
4. **Parte 1, attacca:** 5 obiettivi.
5. **Ecco come hanno fatto:** riepilogo e promemoria sull'autorizzazione.
6. **Parte 2, difendi:** 4 obiettivi.
7. **Il buco è chiuso:** riepilogo.
8. **Parte 3, prova finale:** 3 casi.
9. **Tre casi su tre:** riepilogo e ritorno al gioco.

Le prime tre sono il tutorial (al massimo 3 schermate, RNF-4.5): si saltano solo se l'attività è già completata; in quel caso si può anche andare subito alla difesa o alla prova finale. Durante la missione *Comandi* riapre l'allenamento.

### Allenamento
Usa un database diverso, un negozio di giochi, così si imparano i comandi senza vedere la soluzione. La query è divisa in pezzi, ognuno con la sua spiegazione. Il giocatore accende i comandi uno alla volta; la query parte subito e le righe arrivate o sparite sono segnate con «nuova» e «tolta». Anche gli errori sono quelli veri del database.

### Parte 1: attacca
```
┌ BLACK HAT  SQL injection          📖 Comandi  💡 Aiuto  ✕ Esci ┐
│ ┌ sito: prova.boreale.example ───────────┐ ┌ Iris: esito ─────┐ │
│ │ [ Cerca nel catalogo        ] [ Cerca ]│ ├ Missione ────────┤ │
│ │ risultati                              │ │ ✓ …              │ │
│ ├ server: registro delle query ──────────┤ │ 3 richiesta e    │ │
│ │ SELECT … LIKE '%[testo]%' AND …        │ │   che cosa fare  │ │
│ │ Il server capisce: … · righe           │ ├ Tabelle ─────────┤ │
│ ├ 📋 pezzi pronti            [ Svuota ] ─┤ │ documents, staff │ │
└─┴────────────────────────────────────────┴─┴──────────────────┴─┘
```

Query del sito: `SELECT title, author FROM documents WHERE title LIKE '%…%' AND public = 1;`

| # | Richiesta | Una soluzione | Raggiunto quando |
|---|---|---|---|
| 1 | Fai una ricerca normale | `Mappe` | il testo resta un dato ed esce un documento |
| 2 | Cerca soltanto un apostrofo | `'` | il database trova una virgoletta non chiusa |
| 3 | Trova i 2 documenti riservati | `' --` | esce un documento con `public = 0` |
| 4 | Fai comparire un documento falso | `' UNION SELECT 1, 2 --` | esce una riga che nel catalogo non c'è |
| 5 | Trova le email del personale | `' UNION SELECT name, email FROM staff --` | esce un'email di Boreale |

- **Conta il risultato, non il testo:** ogni query che arriva allo stesso dato è valida. Chi conosce già SQL può saltare avanti.
- **La casella si svuota dopo ogni ricerca**, così lo schema si riscrive ogni volta. Il testo resta nel registro.
- **La richiesta resta sempre visibile**, con che cosa deve succedere, anche dopo un errore.
- **L'apostrofo si deve notare:** nel registro il testo appare prima tutto dentro le virgolette, poi l'apostrofo le chiude («fine del testo») e il resto esce e diventa un comando.
- **Pezzi pronti:** si può giocare senza tastiera. Ognuno dice a che cosa serve; dal secondo obiettivo ce n'è almeno uno che non serve.
- **«Il server capisce: …»** è generata dalla query letta dal database, non è un testo già scritto.
- **Aiuto:** due indizi, poi la soluzione. Dopo 3 ricerche a vuoto lo propone Iris.
- **Errori:** ogni ricerca a vuoto ha una spiegazione (testo rimasto tra le virgolette, colonne diverse, nome che non esiste…). Nessun punteggio, nessuna penalità.

### Parte 2: difendi
Stesso PC. Al posto del sito c'è il **codice della ricerca** (`search.js`, 5 righe), sotto resta il registro, a destra il **collaudo**. Le correzioni si accendono e si spengono in basso: il codice cambia davanti al giocatore e il sito si comporta davvero in quel modo.

| # | Richiesta | Soluzione | Raggiunto quando |
|---|---|---|---|
| 1 | Trova la riga con il difetto | `const query = …` | si sceglie la riga che incolla il testo |
| 2 | Chiudi il buco nella ricerca | *Query parametrizzata*, poi *Rilancia gli attacchi* | tutto il collaudo passa |
| 3 | Prova una ricerca con l'apostrofo | previsione, poi `L'isola` | il sito trova «L'isola dei fari» |
| 4 | Limita i danni della vecchia pagina | anche *Permessi minimi*, poi *Rilancia gli attacchi* | dalla vecchia pagina non escono più le email |

| Correzione | Che cosa fa | Esito |
|---|---|---|
| Query parametrizzata | `LIKE ?` e testo mandato a parte | chiude il buco |
| Permessi minimi | l'account del sito legge solo `documents` | ferma le email, anche dalla vecchia pagina; i riservati escono ancora |
| Vieta parole | rifiuta i testi con `UNION` o `--` | un altro attacco passa, e «Union Jack» non si trova più |
| Nascondi errori | il sito non mostra gli errori | i dati escono lo stesso |

- **Il collaudo** rilancia **gli attacchi scritti dal giocatore** nella parte 1, un attacco che non usa le parole vietate, una ricerca normale («Union Jack») e, nell'ultimo obiettivo, la vecchia pagina. Ogni prova si vede nel registro con la sua query.
- **La vecchia pagina** (ricerca per autore) ha lo stesso difetto e non si può correggere: serve a capire perché i permessi minimi contano anche quando la ricerca è a posto. Alla fine Iris dice che correggerà anche quella.
- Ogni combinazione di correzioni si può provare e ha la sua spiegazione. Nessuna penalità.

### Parte 3: prova finale
Tre siti inventati, ognuno con il suo messaggio, il suo permesso e il suo database. Ogni caso ha gli stessi passi, così la richiesta non rivela quale pagina è a posto:
1. **Prova la pagina** e guarda nel registro come arriva il testo. Poi *Guarda il codice*.
2. **Verdetto:** la riga con il difetto, oppure *La pagina è a posto*. Si può tornare alla pagina.
3. **Correzione**, se serve: una su tre, poi *Rilancia gli attacchi*.

| Caso | La pagina | Verdetto | Correzione giusta | Le altre |
|---|---|---|---|---|
| Accesso della palestra | email e codice incollati in `WHERE email = '…' AND code = '…'`; bisogna aprire l'account di Sara senza il codice | `const query = …` | *Tutto a parte*: due segnaposto | *Codice a parte*: si passa dall'email. *Vieta --*: passa un attacco che non lo usa |
| Ricerca della biblioteca | già con il segnaposto; nel registro del sito vero ci sono ricerche sospette | la pagina è a posto | nessuna | |
| Elenco del mercatino | nessuna casella: due pulsanti scrivono una parola nell'indirizzo, incollata dopo `ORDER BY` | `const query = …` | *Solo scelte ammesse*: `title` o `price` | *A parte*: gli attacchi si fermano, ma l'elenco non si ordina più. *Vieta parole*: gli attacchi non le usano |

- Il codice mostrato è ricavato dalla stessa query che viene eseguita, e ogni esito viene dal collaudo.
- Nella palestra si entra con un codice della tessera, non con una password: come si conservano le password è un altro argomento.
- Nel mercatino la colonna riservata `cost` non si vede mai: si vede l'elenco nell'ordine dei costi, che basta a rivelare un'informazione.
- Soluzioni della prova: `sara@vega.example' --` · un testo con un apostrofo · `cost`. Ogni verdetto sbagliato ha una spiegazione; tre aiuti per passo.

## 4. Il database

Legge ed esegue una `SELECT` con `WHERE`, `AND`, `OR`, `NOT`, `LIKE`, confronti, calcoli, `UNION [ALL]`, `ORDER BY`, `LIMIT` e commenti; una sola query per volta. Conosce i segnaposto `?`, con il valore passato a parte, e gli account che leggono solo alcune tabelle. Gli errori hanno le parole di SQLite. Confronto con SQLite 3.55.0 del 2026-12-23: 12.525 query, 12.466 risposte identiche, 57 con un messaggio d'errore diverso e 2 con un risultato diverso (`; ;` e `ORDER BY 3 OR NOT email`). Il 2026-12-24, stessi 12.525 testi: con l'account limitato 12.462 risposte identiche (2 risultati e 61 messaggi diversi); con la query parametrizzata tutte identiche, e nessuna fa uscire un documento riservato. Per la prova finale `ORDER BY` usa anche colonne non mostrate ed espressioni: rifatte le 12.525 query (12.467 identiche, 1 risultato e 57 messaggi diversi) e 10.603 query nuove sulle tabelle della palestra e del mercatino (9.833 identiche, 759 con un messaggio diverso, 11 con un risultato diverso, tutte con `+` davanti a una colonna dopo una `UNION`).

Le tabelle: `documents` (title, author, public; 4 pubblici e 2 riservati) e `staff` (name, email; 3 persone).

Tabelle della prova finale: `members` (name, email, code), `books` (title, author) con `readers` (name, email), `items` (title, price, cost).

## 5. Da fare

- Prova su uno smartphone vero e con chi non conosce SQL: durata e punti in cui si ferma.

## 6. Regole da non perdere

- Colori dato e comando, sempre con un secondo segnale (bordo, etichetta o testo barrato).
- Le spiegazioni degli errori, la ricerca con l'apostrofo, la pagina già a posto, il promemoria sull'autorizzazione, il tono di Iris.
- Italiano e inglese con le stesse chiavi; SQL, tabelle e colonne in inglese in tutte e due le lingue.
