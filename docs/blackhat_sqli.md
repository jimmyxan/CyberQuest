# Minigioco SQL injection – Interroga il server, poi chiudi il buco (bh_sqli)

Specifica dell'attività `bh_sqli` del villaggio Black Hat (id da `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md`).
Autore: claudio (scritta con Claude Code). Rifatta il 2026-12-23: la versione a 4 livelli e l'introduzione animata sono nella cronologia di Git.
**Stato: completa: introduzione ai comandi, attacco e difesa. La prova finale con tre casi, aggiunta il 2026-12-24, è stata tolta il 2026-12-27; lo stesso giorno la difesa è stata rifatta (le versioni di prima sono nella cronologia di Git). Da provare su uno smartphone vero.**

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
6. Che i **permessi minimi** limitano il danno (solo nel riepilogo finale e nell'Enciclopedia).

## 3. Le schermate

1. **Messaggi di Iris:** che cosa è successo, che cosa c'è sul PC, l'autorizzazione.
2. **Allenamento 1 di 2:** `SELECT`, `FROM`, `WHERE`, `AND`.
3. **Allenamento 2 di 2:** `--` e `UNION`, con una **previsione** prima di accendere `--`.
4. **Parte 1, attacca:** 5 obiettivi.
5. **Ecco come hanno fatto:** riepilogo e promemoria sull'autorizzazione.
6. **Parte 2, difendi:** 4 obiettivi.
7. **Il buco è chiuso:** riepilogo e ritorno al gioco.

Le prime tre sono il tutorial (al massimo 3 schermate, RNF-4.5): si saltano solo se l'attività è già completata; in quel caso si può anche andare subito alla difesa. Durante la missione *Comandi* riapre l'allenamento.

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
Una sola idea: **il testo non va incollato nella query, va mandato a parte.** Stesso PC. Al posto del sito c'è la **riga della ricerca**, divisa in pezzi; sotto, nel registro, resta l'attacco di prima, con i documenti riservati che faceva uscire.

```
Query             [SELECT title, author FROM documents WHERE title LIKE] ['%testo%'] [AND public = 1;]
Mandato a parte   niente
                                   ↓
Query             [SELECT title, author FROM documents WHERE title LIKE] [?] [AND public = 1;]
Mandato a parte   ? = [%testo%]
```

| # | Richiesta | Soluzione | Raggiunto quando |
|---|---|---|---|
| 1 | Ripara la riga della ricerca | togli `'%testo%'`, metti `?`, manda `testo` a parte | la riga è completa |
| 2 | Rifai l'attacco ai documenti riservati | il proprio attacco, già pronto in basso | il testo prima faceva uscire un riservato, adesso no |
| 3 | Rifai l'attacco alle email | come sopra | il testo prima faceva uscire un'email, adesso no |
| 4 | Cerca un titolo con l'apostrofo | `L'isola` | prima dava errore, adesso il sito trova il documento |

- **Un passo alla volta:** ogni mossa ha la sua richiesta e la sua spiegazione. I pezzi sbagliati spiegano perché devono restare; nessuna penalità.
- **Riparata la riga**, il giocatore la guarda e passa al sito con *Prova sul sito*.
- **Il confronto è vero:** ogni ricerca è eseguita con la riga riparata e con quella di prima. Conta il risultato, non come è scritto il testo, e l'ordine è libero.
- **Gli attacchi sono quelli del giocatore** nella parte 1; chi va subito alla difesa trova le soluzioni.
- **Nel registro** il testo sta tutto nel riquadro del dato, accanto a `? =`.
- **Riepilogo:** il nome della difesa (query parametrizzata) e una riga sui permessi minimi.
- **Aiuto:** un indizio, poi la soluzione.

## 4. Il database

Legge ed esegue una `SELECT` con `WHERE`, `AND`, `OR`, `NOT`, `LIKE`, confronti, calcoli, `UNION [ALL]`, `ORDER BY`, `LIMIT` e commenti; una sola query per volta. Conosce i segnaposto `?`, con il valore passato a parte. Gli errori hanno le parole di SQLite. Confronto con SQLite 3.55.0 del 2026-12-23: 12.525 query, 12.466 risposte identiche, 57 con un messaggio d'errore diverso e 2 con un risultato diverso (`; ;` e `ORDER BY 3 OR NOT email`). Il 2026-12-24, stessi 12.525 testi con la query parametrizzata: risposte tutte identiche, e nessuna fa uscire un documento riservato. `ORDER BY` usa anche colonne non mostrate ed espressioni: con questa aggiunta le risposte identiche sono 12.467 su 12.525 (1 risultato e 57 messaggi diversi).

Le tabelle: `documents` (title, author, public; 4 pubblici e 2 riservati) e `staff` (name, email; 3 persone).

## 5. Da fare

- Prova su uno smartphone vero e con chi non conosce SQL: durata e punti in cui si ferma.

## 6. Regole da non perdere

- Colori dato e comando, sempre con un secondo segnale (bordo, etichetta o testo barrato).
- Le spiegazioni degli errori, la ricerca con l'apostrofo, il promemoria sull'autorizzazione, il tono di Iris.
- Italiano e inglese con le stesse chiavi; SQL, tabelle e colonne in inglese in tutte e due le lingue.
