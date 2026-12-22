# Minigioco SQL injection – Attacca e difendi la banca dati (bh_sqli)

Specifica dell'attività `bh_sqli` del villaggio Black Hat (id da `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md`).
Autore: claudio (bozza scritta con Claude Code), 2026-12-22. **Stato: approvata nella struttura; tutti e cinque i livelli sono giocabili.**

## 1. In breve

Il giocatore è al terminale della banca dati DATA. **Boreale Archivi** (`boreale.example`, azienda inventata) lo ha incaricato di un **test di sicurezza autorizzato** sul suo sito di prova. In ogni livello sfrutta una falla, la corregge e rilancia lo stesso attacco per vedere se la correzione regge.

- **Livelli:** cinque, in 30 passi. Il primo è una lezione di SQL da giocare, i tre successivi sono "attacca e difendi", l'ultimo è una revisione.
- **Durata prevista:** 14–16 minuti (tutorial e livello 1 circa 3, livello 2 circa 4, livelli 3 e 4 circa 3 ciascuno, livello 5 circa 2). È una stima: va misurata con chi non conosce SQL.
- **Idea centrale:** la falla nasce quando il programma **incolla** il testo dell'utente dentro la query. Il database non sa più quale parte è un **dato** e quale è un **comando**.
- **Tutto è simulato** dentro la finestra: nessun database, nessuna rete.

## 2. Cosa impara il giocatore

1. Che cos'è una query e perché un dato può diventare un comando.
2. Che la **query parametrizzata** tiene separati comandi e dati, ed è la difesa principale.
3. Che un filtro di parole vietate non basta.
4. Che i **permessi minimi** non chiudono la falla, ma limitano il danno.
5. Che nascondere risultati ed errori non corregge la falla.
6. Dove i parametri non arrivano (nomi di colonna) e cosa si usa lì: una **lista di valori ammessi**.
7. Che si attacca solo con un'autorizzazione.

## 3. La schermata

```
┌──────────────────────────────────────────────────────────────────────┐
│ BLACK HAT · BANCA DATI   SQL injection     ★ Punti  💡 Aiuto  ✕ Esci │
│ ✓ Osserva   ➤ Attacca   ○ Correggi   ○ Verifica                      │
├──────────────────────────────────────────────────────────────────────┤
│ Attacca · passo 2 di 4                                               │
│ AGGIUNGI IL PEZZO CHE RENDE IL FILTRO VERO PER OGNI RIGA.  [ Avanti ]│
│ Non conosci la password, quindi quella condizione sarà falsa. …      │
├───────────────────┬──────────────────────────┬───────────────────────┤
│ 1 · IL SITO       │ 2 · LA QUERY             │ 3 · IL DATABASE       │
│ campi, tessere,   │ SELECT * FROM users      │ righe trovate         │
│ [ Accedi ]        │ WHERE name = 'iris' …    │ tabella: vero / falso │
│                   │ spiegazione al tocco     │ riga per riga         │
├───────────────────┴──────────────────────────┴───────────────────────┤
│ ✓ / ✗ Esito dell'ultima mossa, con il perché                         │
└──────────────────────────────────────────────────────────────────────┘
```

- **Richiesta:** in alto, in grande. Dice **una sola** azione, con il verbo all'inizio, più una riga che spiega. Non cambia finché il passo non è completato; *Avanti* compare sempre lì.
- **Esito:** in fondo, separato dalla richiesta. Un errore non copre mai che cosa si deve fare.
- **Lettura da sinistra a destra:** quello che fai → la query che parte → che cosa risponde il database.
- **Query:** si aggiorna a ogni mossa. Ogni pezzo ha colore **e** etichetta: `DATO` (ciano, tratteggiato), `COMANDO` (magenta, bordo pieno), `IGNORATO` (barrato). Toccando un pezzo si legge che cosa fa.
- **Database:** la tabella `users` resta sempre in vista. Per ogni riga si vede se ciascuna condizione è vera o falsa e se la riga passa.
- **Tessere:** non si digita nulla. Sotto ogni tessera c'è la sua lettura in parole ("oppure 1=1"), che non anticipa la soluzione.
- **Linguaggio: SQL**, uguale in italiano e in inglese, con nomi di tabelle e colonne in inglese.
- **Smartphone (844 × 390):** stesse tre colonne, più compatte; richiesta ed esito restano fissi mentre il resto scorre.

## 4. Il ritmo di ogni livello (livelli 2–4)

| Fase | Cosa fa il giocatore |
|---|---|
| **Osserva** | usa il sito in modo normale e riconosce nella query quello che ha scritto l'utente |
| **Attacca** | costruisce l'attacco un pezzo alla volta |
| **Correggi** | sceglie la difesa e la applica |
| **Verifica** | l'attacco riparte e fallisce, e il sito funziona ancora per chi lo usa normalmente |

Ogni fase è fatta di passi da una sola azione. **La guida diminuisce:** livello 2 guidato passo per passo e chiuso da una prova senza guida, livello 3 con meno passi e meno aiuti, livello 4 con il solo obiettivo della fase, livello 5 senza guida.

**Ordine delle scelte:** si mescola all'inizio di ogni passo e resta fermo finché il passo non finisce. Fanno eccezione la revisione, dove le quattro risposte sono un menu sempre uguale, e le tessere da comporre liberamente.

**Regola delle difese sbagliate:** si possono applicare. L'attacco riparte da solo, passa di nuovo e una spiegazione dice perché. Non esiste il game over.

**Iris interviene nei momenti chiave.** Quando un passo importante è completato, una sua frase prende il posto della nota sotto la richiesta: quando si entra, quando si sceglie una difesa, quando il sito torna a funzionare. Parla anche tra un livello e l'altro e nel rapporto finale. Non dà mai la soluzione.

**Tra un livello e l'altro** c'è un riepilogo: prima, ora, una nota, Iris che introduce il livello successivo. Dopo la lezione sono quattro frasi su quello che si è imparato. Chi ha già completato l'attività può ripartire da un livello qualsiasi.

## 5. Tutorial e livello 1 – Impara SQL

### 5.1 Tutorial (3 schermate, saltabile se `done`)

1. **Che cos'è una query.** "Un sito fa domande al suo database. La domanda si chiama query." Disegno: sito → query → database → risposta.
2. **La missione.** Iris, responsabile dei dati di Boreale, consegna l'autorizzazione: si prova **solo** `prova.boreale.example`, con dati finti. "Senza questo foglio sarebbe un reato."
3. **Come si gioca.** Le tessere, le etichette DATO e COMANDO, le quattro fasi.

### 5.2 Livello 1 – Impara SQL (4 passi)

Tabella `users`: marta (Roma), iris (Bari), teo (Bari). Marta è la prima: l'attacco fa entrare con il suo account, non con quello scritto nel campo Nome. Il livello non ha punteggio e non mostra la soluzione: bastano il suggerimento e le spiegazioni.

| Passo | Richiesta | Scelte (giusta in grassetto) | Che cosa si impara |
|---|---|---|---|
| 1 | Tocca il comando per leggere tutta la tabella | **`SELECT * FROM users`** | che cosa chiede una query |
| 2 | Scegli il filtro che lascia solo la riga di iris | `name = 'teo'`, **`name = 'iris'`**, `city = 'Bari'` | `WHERE` controlla riga per riga |
| 3 | Scegli il filtro scritto nel modo giusto | `name = iris`, `name = 'iris`, **`name = 'iris'`** | le virgolette dicono dove comincia e dove finisce un testo |
| 4 | Scegli il filtro che fa passare tutte le righe | `… AND city = 'Bari'`, `… OR city = 'Bari'`, **`… OR 1=1`** | `AND`, `OR` e una condizione sempre vera |

---

## 6. Livello 2 – La porta (accesso)

**Falla:** la pagina incolla nome e password nella query. **Regola del sito:** se la query trova almeno una riga, si entra.

### 6.1 Osserva
1. **"Premi Accedi e guarda la query che parte."** Valori già scritti: `iris` e `pixel`. Query: `SELECT * FROM users WHERE name = 'iris' AND password = 'pixel';` → 0 righe, accesso negato.
2. **"Tocca nella query le due parole che arrivano dai campi del sito."** Giusto: `iris` e `pixel`. Sbagliato: "Questa parte l'ha scritta il programmatore."

### 6.2 Attacca

| Passo | Richiesta | Tessere (giusta in grassetto) | Se si sbaglia |
|---|---|---|---|
| 1 | Scrivi nel campo Password qualcosa che chiuda il testo | `pixel`, **`'`**, `123456` | resta tra le virgolette: è una password sbagliata |
| 2 | Aggiungi il pezzo che rende il filtro vero per ogni riga | `OR 1=2`, `AND 1=1`, **`OR 1=1`** | `1=2` è sempre falso; con `AND` serve anche la password giusta |
| 3 | Fai ignorare al database la virgoletta rimasta in fondo | `;`, **`--`**, `'` | la query resta non valida: errore |
| 4 | Premi Accedi: prova a entrare senza sapere la password | — | — |

Dal passo *Osserva* in poi la tabella `users` mostra anche la colonna `password`, con i valori nascosti.

- **Dopo il passo 1** il testo non è ancora chiuso: due virgolette di fila, dentro un testo, ne valgono una. La virgoletta resta DATO e diventa COMANDO appena si aggiunge altro. L'errore del database è normale, e lo si dice al giocatore.
- **Dopo il passo 2** la query non è ancora valida e un database vero darebbe solo errore. La tabella è quindi un'**anteprima** ("che cosa passerebbe"), con uno stile diverso e senza righe verdi.
- **Al passo 4** il sito fa entrare con la prima riga: marta. Il messaggio usa il nome della riga trovata.

 Gli errori in questa fase **non tolgono punti**.

### 6.3 Correggi
**"Scegli la modifica che ferma l'attacco senza escludere nessuno."** Tre proposte; il giocatore ne applica una. Con una difesa sbagliata il riquadro del database si accende e dice che l'attacco è ripartito ed è passato. Con quella giusta dice "Query pronta, mancano i dati".

| Difesa | Esito | Spiegazione |
|---|---|---|
| Nascondi il messaggio di errore | l'attacco passa | "Hai tolto un indizio, non la falla." |
| Blocca le virgolette | l'attacco è fermo, ma il sito rifiuta anche l'utente D'Angelo: i due esiti compaiono nel riquadro del database e nessuna query parte | "D'Angelo non può più entrare: anche nel suo nome c'è una virgoletta." |
| **Query parametrizzata** | giusta | si apre il montaggio qui sotto |

**Montaggio.** La query diventa un modello con due posti vuoti e, separata, una scatola dei dati. Il giocatore collega ogni campo al suo posto:

```
MODELLO (fisso)                    DATI (a parte)
SELECT * FROM users                ?1 → [ campo Nome     ]
WHERE name = ?1                    ?2 → [ campo Password ]
AND password = ?2;
```

**"Tocca il campo che va in ?1, poi quello che va in ?2."** Con due campi collegati il controllo è automatico: se l'ordine è giusto l'attacco riparte da solo e si vede "Accesso negato". Invertiti: "Così il database cercherebbe un nome uguale alla password."

### 6.4 Verifica
**"Controlla che il sito funzioni ancora."** Iris entra con la sua password (mostrata come `••••••`) → accesso riuscito. L'attacco non si ripete qui: è già ripartito da solo dopo il montaggio.

### 6.5 Prova senza guida
Un'altra pagina del sito, *Pacchi*, con la stessa falla: `SELECT * FROM parcels WHERE code = '…' AND city = 'Bari';`
1. **"Senza guida: fai comparire tutti i pacchi, di ogni città."** Sei tessere insieme (`A10`, `AND 1=1`, `--`, `OR 1=2`, `'`, `OR 1=1`), al massimo quattro nel campo, nessuna spiegazione sotto. Si mettono e si tolgono, poi *Cerca*. Vince ogni combinazione che in un database vero farebbe passare tutte le righe, per esempio `' OR 1=1 --` e `A10' OR 1=1 --`; le altre hanno la loro spiegazione. Gli errori non tolgono punti.
2. **"Scegli la modifica che chiude la falla anche qui."** Controllo nella pagina (il campo accetta solo lettere e numeri: il controllo gira nel browser, e chi attacca può mandare la richiesta direttamente al sito), **query parametrizzata**, campo più corto (20 caratteri: ogni attacco possibile con le tessere ci sta). Riparte l'attacco scritto dal giocatore.

- **Riepilogo:** "La query è fissata in partenza. Quello che scrive l'utente resta un dato, qualunque cosa contenga."
- **Nota:** "In un sito vero, inoltre, le password non si conservano in chiaro ma come hash."

---

## 7. Livello 3 – Il catalogo (ricerca)

**Falla:** la casella di ricerca è incollata nella query, e la pagina mostra tutto ciò che il database restituisce.

**Tabelle, elencate nel riquadro del database:**

| Tabella | Colonne | Contenuto |
|---|---|---|
| `documents` | `title`, `author` | "Mappe del porto", "Mappe del metrò", "Union Jack", "L'isola dei fari" |
| `staff` | `name`, `email` | 3 persone inventate, email `@boreale.example` |
| `orders` | `number` | 3 righe |

### 7.1 Osserva
Ricerca già scritta: `Mappe` → 2 risultati.
- Query: `SELECT title, author FROM documents WHERE title LIKE '%Mappe%';`
- **Domanda:** quale tabella serve a questa pagina? Giusto: `documents`. Sbagliato: "La ricerca mostra solo titoli e autori: questa tabella non le serve."

### 7.2 Attacca
**Richiesta:** "Fai comparire le email dei dipendenti nei risultati della ricerca." Sette tessere insieme (`Mappe`, `UNION`, `--`, `'` e tre `SELECT`), al massimo cinque nel campo. Alla fine del passo *Osserva* Iris dice che tabelle e colonne le fornisce lei per il test: un attaccante dovrebbe prima scoprirle.

| Tessere inviate | Cosa succede | Spiegazione |
|---|---|---|
| manca `'` | nessun risultato, o una ricerca normale | "Non hai chiuso il testo: il database cerca un titolo scritto proprio così." |
| manca `--` | errore | "In fondo resta la virgoletta del sito." |
| `'` e `--`, senza un'altra `SELECT` | tutti i documenti | "Legge solo i documenti. Manca il comando che aggiunge un'altra tabella." |
| pezzi mancanti o in ordine sbagliato | errore | "Il database non capisce il comando." |
| con `SELECT number FROM orders` o `SELECT name FROM staff` | errore | "La prima SELECT chiede due colonne, la tua una sola." |
| `' UNION SELECT name, email FROM staff --`, anche con `Mappe` davanti (nessun documento, solo i dipendenti) | **nei risultati compaiono i dipendenti** | "La pagina mostra una tabella che non dovrebbe nemmeno conoscere." |

### 7.3 Correggi
Qui si scelgono **due difese su tre**. Ognuna si può provare da sola prima di confermare.

| Difesa | Da sola | Spiegazione |
|---|---|---|
| Filtro di parole vietate | l'attacco passa, e il sito si rompe | "Il filtro blocca `UNION`, ma non `union` in minuscolo. E chi cerca 'Union Jack' non trova più il libro." Quando è acceso si vede anche la ricerca "Union Jack" rifiutata. |
| **Permessi minimi** | `staff` non si legge più, ma la ricerca resta manipolabile | "Il danno è più piccolo, la falla c'è ancora." |
| **Query parametrizzata** | l'attacco non passa | "La falla è chiusa. E se un'altra pagina avesse lo stesso errore?" |

- Giusto: **parametri + permessi minimi**. "Una difesa chiude la falla, l'altra limita i danni se ne spunta un'altra."
- Con il filtro nella coppia: si rivede la spiegazione del filtro e si sceglie di nuovo.

### 7.4 Verifica
Un solo passo e un solo pulsante, con due esiti in sequenza (il secondo parte da solo dopo 2 secondi). Tutti e due restano scritti nel riquadro del database.
1. **Attacco ripetuto:** 0 risultati; il testo è cercato come se fosse un titolo.
2. **Uso normale:** la ricerca `L'isola` trova "L'isola dei fari". Prima l'apostrofo mandava in errore il sito: la stessa falla dava fastidio anche a chi non attaccava.

---

## 8. Livello 4 – La pagina muta (solo sì o no)

**Falla:** la pagina *Verifica tessera* risponde solo "valida" o "non valida". Non mostra dati né errori, ma incolla comunque il testo nella query.

### 8.1 Osserva
**"Premi Verifica e guarda quanto poco dice questa pagina."** La tessera `B-100` è valida. "Un sì o un no è già una risposta."

### 8.2 Attacca
**Obiettivo:** scoprire il codice della cassaforte di prova, un numero da 1 a 100 estratto a ogni partita.

**Passo 1. "Componi la prima domanda: il codice della cassaforte è più grande di 50?"** Nel campo c'è già `B-100`. Sei tessere, al massimo quattro nel campo. La nota spiega in una frase la `SELECT` tra parentesi: viene eseguita per prima e lascia al suo posto il valore trovato.

| Tessere inviate | Cosa succede | Spiegazione |
|---|---|---|
| manca `'`, o qualcosa prima di `'` | tessera non valida | "Resta nel numero: il database cerca una tessera scritta proprio così." |
| manca `--` | errore | "In fondo resta la virgoletta del sito." |
| `'` e `--`, senza domanda | valida | "Non hai chiesto niente." |
| `code > 50` | errore | "La tabella `cards` non ha una colonna `code`: per leggerlo serve una SELECT." |
| `OR` al posto di `AND` | valida, sempre | "Con OR basta la tessera: sul codice non scopri niente." |
| pezzi in ordine sbagliato | errore | "Il database non capisce il comando." |
| **`' AND (SELECT code FROM safe) > 50 --`** | valida o non valida, secondo il codice | conta come prima domanda |

**Passo 2. "Scopri il codice."** Il giocatore sceglie un numero N con un cursore da 1 a 99, con −1 e +1 per la precisione, e preme *Chiedi*. Una domanda di cui si sa già la risposta non si consuma. Da qui in poi il gioco scrive la query da solo:

```
SELECT id FROM cards
WHERE number = 'B-100' AND (SELECT code FROM safe) > N --';
```

- "Valida" vuol dire **sì**, "non valida" vuol dire **no**.
- Una barra da 1 a 100 mostra i numeri ancora possibili.
- **Massimo 8 domande**, compresa la prima. Ne bastano 7, se ogni volta si dimezza l'intervallo.
- Quando resta un solo numero il codice è scoperto.
- Domande finite: "Chiedi ogni volta il numero a metà: elimini metà delle possibilità." Nuovo codice e si riprova.

**Messaggio:** "Nessun dato è comparso a schermo, eppure il codice è uscito, una risposta alla volta."

### 8.3 Correggi
Si scelgono **due difese su quattro**.

| Difesa | Da sola | Spiegazione |
|---|---|---|
| Messaggio uguale per tutte le risposte | l'attacco può ancora passare | "Anche il tempo di risposta può dire sì o no." E la pagina non serve più a nulla. |
| Codice più lungo | l'attacco passa | "Da 1 a 1.000.000 bastano 20 domande invece di 7." |
| **Query parametrizzata** | l'attacco non passa | "La domanda aggiunta diventa parte del numero di tessera: non è più un comando." |
| **Limite di richieste con allarme** | l'attacco si ferma alla quinta richiesta, senza trovare il codice | "Iris viene avvisata. Ma la falla resta: chi attacca può riprovare più tardi." |

Giusto: **parametri + limite con allarme**.

Con il solo limite l'attacco riparte da zero, dimezzando ogni volta: dopo 5 domande restano sempre almeno 3 numeri, qualunque sia il codice.

### 8.4 Verifica
Come nel catalogo: un pulsante, due esiti in sequenza.
1. **Attacco ripetuto:** ogni domanda riceve "non valida"; alla quinta il registro segna "Richieste anomale: accesso sospeso, Iris avvisata". Le richieste sono sempre 5: prima quelle del giocatore, poi quelle che mancano.
2. **Uso normale:** la tessera `B-100` risulta valida. Iris nota che la pagina poteva leggere `safe`, che non le serve, e le lascia solo `cards`: permessi minimi, come per il catalogo.

---

## 9. Livello 5 – La revisione (solo difesa)

Iris mostra **5 schede**, una alla volta, con la descrizione di una pagina e la sua query. Per ognuna si sceglie **una** risposta: *Va bene così*, *Usa i parametri*, *Usa una lista di valori ammessi*, *Riduci i permessi*.

| # | Scheda | Risposta | Perché |
|---|---|---|---|
| 1 | Recupero account: l'email scritta dall'utente è incollata nella query | Usa i parametri | come la pagina di accesso |
| 2 | Ricerca libri: modello fisso con `?`, account che legge solo `documents` | Va bene così | già corretta: non tutto è una falla |
| 3 | Elenco ordinabile: `ORDER BY` + colonna scelta dall'utente | Lista di valori ammessi | un parametro sostituisce un valore, non il nome di una colonna: si accetta solo `title` o `author` |
| 4 | Rapporto mensile: incolla nella query un nome **già salvato** nel database | Usa i parametri | anche un dato salvato può averlo scritto un utente |
| 5 | Contatore visite: usa i parametri, ma con un account che può cancellare tutto | Riduci i permessi | la query è corretta, il potere dell'account no |

**Ogni consiglio ha una conseguenza**, scritta nel riquadro del database: per esempio l'attacco che passa, l'elenco che resta com'era, il rapporto che si ferma sul nome D'Angelo, la tabella `users` che si può ancora cancellare. Dopo l'ultima scheda corretta si vedono anche i permessi ridotti.

Risposta sbagliata: compare il perché e si sceglie di nuovo sulla stessa scheda. A destra si leggono i permessi dell'account; nella query, il testo che arriva da fuori ha l'etichetta `INCOLLATO`.

## 10. Conclusione

Schermata **Rapporto del test di sicurezza**, come in `bh_ssh`: falla, correzione e punteggio **dei soli livelli giocati**, quanti sono su cinque (la lezione conta tra i livelli ma non ha una riga), la frase sull'autorizzazione. *Torna al gioco* → `play` restituisce `true`.

**Voce dell'Enciclopedia** (massimo 60 parole):
- **IT – SQL injection.** Succede quando un sito incolla il testo dell'utente dentro una query: un dato può diventare un comando e aprire accessi o tabelle riservate. La difesa principale è la query parametrizzata, che tiene separati comandi e dati. Permessi minimi e controllo delle richieste limitano i danni. Si prova solo con un'autorizzazione.
- **EN – SQL injection.** It happens when a site pastes user text into a query: data can become a command and open up accounts or private tables. The main defence is the parameterised query, which keeps commands and data apart. Least privilege and request monitoring limit the damage. Only test with permission.

## 11. Suggerimenti e punteggio

**Ogni livello, tranne la lezione, ha il suo punteggio**, che parte da 100. Non c'è un totale.

Come in `bh_ssh`, con gli stessi valori: si parte da 100, −2 per errore, −10 per la soluzione, minimo 40. Nella fase *Attacca* gli errori non tolgono punti. Provare una difesa da sola nei livelli 3 e 4 **non** è un errore: conta solo la conferma.

Due livelli di suggerimento per passo, mostrati sotto la richiesta: il primo orienta, il secondo è la soluzione e si sblocca dopo 2 errori. Nella lezione c'è solo il primo.

## 12. Per chi scrive il codice

Cartella `game/src/minigames/bh_sqli/`, con i file del modello più `data.js`.

- **Passi:** un solo elenco, `STEPS` in `data.js`; ogni passo ha livello, fase e tipo di mossa.
- **`state.js`, `levels.js`, `logic.js`** (senza DOM né testi): stato e punteggio; che cosa mostrano sito, query e database; mosse. Non c'è un interprete SQL: gli esiti sono calcolati solo per le tessere previste.
- **`data.js`:** passi, tessere, tabelle finte, difese, schede del livello 5.
- **Test:** ogni riga delle tabelle 5.2, 6.2, 6.3, 7.2, 7.3, 8.3 e 9; tutte le combinazioni di tessere libere; il codice del livello 4 si trova in 7 domande per tutti i valori da 1 a 100; stesse chiavi in italiano e inglese; soluzione completa.

## 13. Note per l'integrazione e punti aperti

1. **Terminale fuori o dentro?** Oggi l'oggetto `terminal` è nella mappa `blackhat`, accanto alla porta di DATA, e la porta `door_bh_sqli` conduce a un interno (`house_bh_sqli`) che non esiste ancora. Proposta: spostare il terminale nell'interno, come per `bh_ssh`.
2. **Iris** è un NPC nuovo della storia (`story = true`, `gender = f`): nome da confermare.
3. **Livelli superati:** la guida non permette di salvare, quindi chi esce riparte dal livello 1. Richiesta al motore: passare a `play` l'ultimo livello superato (campo `sqli`, CLAUDE.md §6.5).
