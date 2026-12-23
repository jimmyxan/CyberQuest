# Minigioco SQL injection – Interroga il server (bh_sqli)

Specifica dell'attività `bh_sqli` del villaggio Black Hat (id da `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md`).
Autore: claudio (scritta con Claude Code). Rifatta il 2026-12-23: la versione a 4 livelli e l'introduzione animata sono nella cronologia di Git.
**Stato: introduzione ai comandi e attacco giocabili; difesa e prova finale da fare.**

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
5. (Parte 2) Che la **query parametrizzata** chiude la falla e i **permessi minimi** limitano il danno.

## 3. Le schermate

1. **Messaggi di Iris:** che cosa è successo, che cosa c'è sul PC, l'autorizzazione.
2. **Allenamento 1 di 2:** `SELECT`, `FROM`, `WHERE`, `AND`.
3. **Allenamento 2 di 2:** `--` e `UNION`, con una **previsione** prima di accendere `--`.
4. **Missione:** 5 obiettivi.
5. **Ecco come hanno fatto:** riepilogo e promemoria sull'autorizzazione.

Le prime tre sono il tutorial (al massimo 3 schermate, RNF-4.5): si saltano solo se l'attività è già completata. Durante la missione *Comandi* riapre l'allenamento.

### Allenamento
Usa un database diverso, un negozio di giochi, così si imparano i comandi senza vedere la soluzione. La query è divisa in pezzi, ognuno con la sua spiegazione. Il giocatore accende i comandi uno alla volta; la query parte subito e le righe arrivate o sparite sono segnate con «nuova» e «tolta». Anche gli errori sono quelli veri del database.

### Missione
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

## 4. Il database

Legge ed esegue una `SELECT` con `WHERE`, `AND`, `OR`, `NOT`, `LIKE`, confronti, calcoli, `UNION [ALL]`, `ORDER BY`, `LIMIT` e commenti; una sola query per volta. Gli errori hanno le parole di SQLite. Confronto con SQLite 3.55.0 del 2026-12-23: 12.525 query, 12.466 risposte identiche, 57 con un messaggio d'errore diverso e 2 con un risultato diverso (`; ;` e `ORDER BY 3 OR NOT email`).

Le tabelle: `documents` (title, author, public; 4 pubblici e 2 riservati) e `staff` (name, email; 3 persone).

## 5. Da fare

- **Parte 2, chiudi il buco**, sullo stesso PC: apri il codice della ricerca, correggilo e rilancia gli stessi attacchi. Due difese giuste su quattro (query parametrizzata e permessi minimi; sbagliate: vietare parole e nascondere gli errori), una previsione, poi la verifica con l'attacco e con la ricerca «L'isola».
- **Prova finale**, 3 situazioni nuove: accesso di una palestra, pagina già a posto, lista ordinabile.

## 6. Regole da non perdere

- Colori dato e comando, sempre con un secondo segnale (bordo, etichetta o testo barrato).
- Le spiegazioni degli errori, la ricerca con l'apostrofo, la pagina già a posto, il promemoria sull'autorizzazione, il tono di Iris.
- Italiano e inglese con le stesse chiavi; SQL, tabelle e colonne in inglese in tutte e due le lingue.
