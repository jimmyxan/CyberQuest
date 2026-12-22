# Minigioco SQL injection – Attacca e difendi la banca dati (bh_sqli)

Specifica dell'attività `bh_sqli` del villaggio Black Hat (id da `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md`).
Autore: claudio (bozza scritta con Claude Code), 2026-12-22. **Stato: approvata nella struttura; livello 1 giocabile, livelli 2–4 da costruire.**

## 1. In breve

Il giocatore è al terminale della banca dati DATA. **Boreale Archivi** (`boreale.example`, azienda inventata) lo ha incaricato di un **test di sicurezza autorizzato** sul suo sito di prova. In ogni livello sfrutta una falla, la corregge e rilancia lo stesso attacco per vedere se la correzione regge.

- **Livelli:** 4. I primi tre sono "attacca e difendi", il quarto è una revisione.
- **Durata prevista:** 10–12 minuti (tutorial 1, livelli 1–3 circa 3 ciascuno, livello 4 circa 2).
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

Stessa impostazione di `bh_ssh` (intestazione, pannello Missione, suggerimento), con il terminale sostituito da due riquadri: il **sito** e la **query**.

```
┌──────────────────────────────────────────────────────────────────────┐
│ BLACK HAT · BANCA DATI   SQL injection     ★ Punti  💡 Aiuto  ✕ Esci │
├──────────────────────┬────────────────────────┬──────────────────────┤
│ IL SITO              │ LA QUERY               │ LIVELLO 1 DI 4       │
│ Nome                 │ SELECT * FROM users    │ ✓ Osserva            │
│ [ iris             ] │ WHERE name = 'iris'    │ ➤ Attacca            │
│ Password             │ AND password = '____'; │ 🔒 Correggi          │
│ [ ____ ____ ____   ] │                        │ 🔒 Riprova           │
│ [ Accedi ]           │ Risposta del database  ├──────────────────────┤
│ ✕ Accesso negato     │ Righe trovate: 0       │ OBIETTIVO            │
├──────────────────────┴────────────────────────┤ Entra senza sapere   │
│ ℹ Guida: cosa fare, o perché non ha funzionato│ la password          │
│ [pixel] [OR 1=1] [--] [123456] [']            │ 💡 SUGGERIMENTO      │
└───────────────────────────────────────────────┴──────────────────────┘
```

- **Sito:** la pagina dell'azienda, come la vede un utente normale.
- **Query:** si aggiorna a ogni tessera. Ogni pezzo ha colore **e** etichetta: `DATO` (ciano, bordo tratteggiato) o `COMANDO` (magenta, bordo pieno); ciò che il commento `--` fa saltare è `IGNORATO` (barrato). Quando un pezzo scritto dall'utente passa da DATO a COMANDO, colore ed etichetta cambiano subito.
- **Tessere:** si toccano per aggiungerle e si ritoccano per toglierle. Non si digita nulla. Con la tastiera: Tab o frecce per spostarsi, Invio per scegliere.
- **Linguaggio: SQL**, uguale in italiano e in inglese, con nomi di tabelle e colonne in inglese. Ogni tessera ha sotto una spiegazione in parole ("sempre vero", "ignora il resto"), così si gioca anche senza conoscere SQL.
- **Smartphone (844 × 390):** Sito e Query restano affiancati, più compatti; il pannello Missione va in una tendina, come in `bh_ssh`.

## 4. Il ritmo di ogni livello (livelli 1–3)

Sempre le stesse quattro fasi, così dopo il primo livello il giocatore sa cosa aspettarsi.

| Fase | Cosa fa il giocatore | Quando si passa oltre |
|---|---|---|
| **1. Osserva** | usa il sito in modo normale e risponde a una domanda sulla query | risposta giusta |
| **2. Attacca** | compone le tessere e preme il pulsante del sito | l'obiettivo dell'attacco è raggiunto |
| **3. Correggi** | sceglie la difesa e la applica | la difesa scelta è quella giusta |
| **4. Riprova** | preme *Rilancia l'attacco* e poi *Uso normale* | l'attacco fallisce e il sito funziona ancora |

**Regola delle difese sbagliate:** si possono applicare. L'attacco riparte da solo, passa di nuovo e una spiegazione dice perché; poi si torna alla fase 3. Non esiste il game over.

## 5. Tutorial (3 schermate, saltabile se `done`)

1. **Che cos'è una query.** "Un sito fa domande al suo database. La domanda si chiama query." Disegno: sito → query → database → risposta.
2. **La missione.** Iris, responsabile dei dati di Boreale, consegna l'autorizzazione: si prova **solo** `prova.boreale.example`, con dati finti. "Senza questo foglio sarebbe un reato."
3. **Come si gioca.** Le tessere, le etichette DATO e COMANDO, le quattro fasi.

---

## 6. Livello 1 – La porta (accesso)

**Falla:** la pagina incolla nome e password nella query. **Regola del sito:** se la query trova almeno una riga, si entra.

### 6.1 Osserva
Il giocatore preme *Accedi* con i valori già scritti `iris` e `pixel`.
- Query: `SELECT * FROM users WHERE name = 'iris' AND password = 'pixel';`
- Risposta: 0 righe → "Accesso negato".
- **Domanda:** quali parti della query ha scritto l'utente? (si toccano)
  - Giusto: `iris` e `pixel`.
  - Sbagliato: "Questa parte l'ha scritta il programmatore: è uguale per tutti."

### 6.2 Attacca
**Obiettivo:** entrare come `iris` senza sapere la password. Nel campo password vanno al massimo 3 tessere.

Le tessere sono cinque: `pixel` (una parola), `123456` (un numero), `'` (chiude il dato), `OR 1=1` (sempre vero), `--` (ignora il resto).

| Tessere scelte | Cosa succede | Spiegazione mostrata |
|---|---|---|
| `pixel` o `123456` | 0 righe, accesso negato | È rimasto un dato: viene confrontato con la password vera. |
| `OR 1=1` o `--` senza `'` prima | 0 righe, accesso negato | È ancora tra le virgolette: è testo, non un comando. |
| `'` | errore del database | Ha chiuso il dato in anticipo e la virgoletta del sito è rimasta spaiata. Ora si può scrivere fuori. |
| `'` poi una parola o un numero | errore del database | Fuori dalle virgolette serve un comando. |
| `'` `OR 1=1` | errore del database | Il comando è giusto, ma in fondo resta la virgoletta del sito: va fatta ignorare. |
| `'` `--` | 0 righe, accesso negato | La query è valida, ma manca una condizione sempre vera. |
| `'` `OR 1=1` `--` | 3 righe, **accesso riuscito** | La condizione è vera per ogni riga. Il sito fa entrare con la prima: iris. |

Regola generale: ciò che sta **prima** della virgoletta è un dato, ciò che sta **dopo** è un comando, ciò che segue `--` non viene letto. Con 3 tessere la soluzione è una sola. I tentativi a vuoto **non tolgono punti**: provare è il modo di imparare.

### 6.3 Correggi
Tre proposte; il giocatore ne applica una.

| Difesa | Esito | Spiegazione |
|---|---|---|
| Nascondi il messaggio di errore | l'attacco passa | "Hai tolto un indizio, non la falla." |
| Password più lunghe per chi si registra | l'attacco passa | "L'attacco non indovina la password: la salta." |
| **Query parametrizzata** | giusta | si apre il montaggio qui sotto |

**Montaggio.** La query diventa un modello con due posti vuoti e, separata, una scatola dei dati. Il giocatore collega ogni campo al suo posto:

```
MODELLO (fisso)                    DATI (a parte)
SELECT * FROM users                ?1 → [ campo Nome     ]
WHERE name = ?1                    ?2 → [ campo Password ]
AND password = ?2;
```

Posti invertiti: "Il modello cerca un nome uguale alla password: ricontrolla i collegamenti."

### 6.4 Riprova
- **Rilancia l'attacco:** le stesse tessere finiscono nella scatola dei dati, con etichetta DATO → 0 righe, accesso negato.
- **Uso normale:** Iris entra con la sua password (mostrata come `••••••`) → accesso riuscito.
- **Lezione:** "Il modello arriva al database già fissato. Quello che scrive l'utente resta un dato, qualunque cosa contenga."
- **Nota:** "In un sito vero, inoltre, le password non si conservano in chiaro ma come hash."

---

## 7. Livello 2 – Il catalogo (ricerca)

**Falla:** la casella di ricerca è incollata nella query, e la pagina mostra tutto ciò che il database restituisce.

**Tabelle visibili nel taccuino:**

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
**Obiettivo:** dimostrare a Iris che dalla ricerca si leggono le email dei dipendenti. Tre caselle da riempire, in ordine: **chiusura**, **comando**, **cosa leggere**. Il `--` finale lo aggiunge il gioco: si è già imparato nel livello 1.

| Scelta | Cosa succede | Spiegazione |
|---|---|---|
| manca `'` | nessun risultato | "Il comando è rimasto dentro il dato, come nel livello 1." |
| `'` + `UNION` + `SELECT number FROM orders` | errore | "La pagina mostra due colonne, tu ne hai chiesta una: le due liste non combaciano." |
| `'` + `UNION` + `SELECT name FROM staff` | errore | come sopra |
| `'` + `UNION` + `SELECT name, email FROM staff` | **sotto i documenti compaiono i dipendenti** | "La pagina mostra una tabella che non doveva nemmeno conoscere." |

### 7.3 Correggi
Qui si scelgono **due difese su tre**. Ognuna si può provare da sola prima di confermare.

| Difesa | Da sola | Spiegazione |
|---|---|---|
| Filtro di parole vietate | l'attacco passa, e il sito si rompe | "Il filtro blocca `UNION`, ma non `union` in minuscolo. E se lo rendi più severo, chi cerca 'Union Jack' non trova più il libro." |
| **Permessi minimi** | `staff` non si legge più, ma la ricerca resta manipolabile | "Il danno è più piccolo, la falla c'è ancora." |
| **Query parametrizzata** | l'attacco non passa | "La falla è chiusa. E se un'altra pagina avesse lo stesso errore?" |

- Giusto: **parametri + permessi minimi**. "Una difesa chiude la falla, l'altra limita i danni se ne spunta un'altra."
- Con il filtro nella coppia: si rivede la spiegazione del filtro e si sceglie di nuovo.

### 7.4 Riprova
- **Rilancia l'attacco:** 0 risultati; il testo è cercato come se fosse un titolo.
- **Uso normale:** la ricerca `L'isola` trova "L'isola dei fari". Prima l'apostrofo mandava in errore il sito: la stessa falla dava fastidio anche a chi non attaccava.

---

## 8. Livello 3 – La pagina muta (solo sì o no)

**Falla:** la pagina *Verifica tessera* risponde solo "valida" o "non valida". Non mostra dati né errori, ma incolla comunque il testo nella query.

### 8.1 Osserva
Si provano due tessere già scritte: `B-100` → valida, `B-999` → non valida.
- **Domanda:** una pagina che risponde solo sì o no può far uscire un segreto? Entrambe le risposte portano avanti: "Vediamolo."

### 8.2 Attacca
**Obiettivo:** scoprire il codice della cassaforte di prova, un numero da 1 a 100 estratto a ogni partita.

Il giocatore sceglie un numero N con − e + (passi di 1 e di 10) e preme *Chiedi*. Il gioco costruisce la query da solo:

```
SELECT id FROM cards
WHERE number = 'B-100' AND (SELECT code FROM safe) > N --';
```

- "Valida" vuol dire **sì**, "non valida" vuol dire **no**.
- Una barra da 1 a 100 mostra i numeri ancora possibili.
- **Massimo 8 domande.** Ne bastano 7, se ogni volta si dimezza l'intervallo.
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
| **Limite di richieste con allarme** | l'attacco rallenta e viene notato | "Non chiude la falla, ma avvisa chi difende." |

Giusto: **parametri + limite con allarme**.

### 8.4 Riprova
- **Rilancia l'attacco:** ogni domanda riceve "non valida"; dopo 5 richieste il registro segna "Richieste anomale: accesso sospeso, Iris avvisata".
- **Uso normale:** la tessera `B-100` risulta valida.

---

## 9. Livello 4 – La revisione (solo difesa)

Iris mostra **5 schede**, una alla volta, con la descrizione di una pagina e la sua query. Per ognuna si sceglie **una** risposta: *Va bene così*, *Usa i parametri*, *Usa una lista di valori ammessi*, *Riduci i permessi*.

| # | Scheda | Risposta | Perché |
|---|---|---|---|
| 1 | Recupero account: l'email scritta dall'utente è incollata nella query | Usa i parametri | come il livello 1 |
| 2 | Ricerca libri: modello fisso con `?`, account che legge solo `documents` | Va bene così | già corretta: non tutto è una falla |
| 3 | Elenco ordinabile: `ORDER BY` + colonna scelta dall'utente | Lista di valori ammessi | un parametro sostituisce un valore, non il nome di una colonna: si accetta solo `title` o `author` |
| 4 | Rapporto mensile: incolla nella query un nome **già salvato** nel database | Usa i parametri | anche un dato salvato può averlo scritto un utente |
| 5 | Contatore visite: usa i parametri, ma con un account che può cancellare tutto | Riduci i permessi | la query è corretta, il potere dell'account no |

Risposta sbagliata: compare la conseguenza della scelta e la scheda torna in fondo alla fila. Il livello finisce quando tutte e 5 sono giuste.

## 10. Conclusione

Schermata **Rapporto del test di sicurezza**, come in `bh_ssh`: falle trovate, correzione di ognuna, la frase sull'autorizzazione e il punteggio. *Torna al gioco* → `play` restituisce `true`.

**Voce dell'Enciclopedia** (massimo 60 parole):
- **IT – SQL injection.** Succede quando un sito incolla il testo dell'utente dentro una query: un dato può diventare un comando e aprire accessi o tabelle riservate. La difesa principale è la query parametrizzata, che tiene separati comandi e dati. Permessi minimi e controllo delle richieste limitano i danni. Si prova solo con un'autorizzazione.
- **EN – SQL injection.** It happens when a site pastes user text into a query: data can become a command and open up accounts or private tables. The main defence is the parameterised query, which keeps commands and data apart. Least privilege and request monitoring limit the damage. Only test with permission.

## 11. Suggerimenti e punteggio

Come in `bh_ssh`, con gli stessi valori: si parte da 100, −2 per errore, −10 per il suggerimento completo, minimo 40. Nella fase *Attacca* i tentativi a vuoto non tolgono punti. Provare una difesa da sola nei livelli 2 e 3 **non** è un errore: conta solo la conferma.

Due livelli di suggerimento per fase: il primo orienta ("Guarda le virgolette: dove finisce il dato?"), il secondo dice quale tessera serve. Il secondo si sblocca dopo 2 errori.

## 12. Per chi scrive il codice

Cartella `game/src/minigames/bh_sqli/`, con i file del modello più `data.js`.

- **Stati:** `tutorial` → `L1.osserva` → `L1.attacca` → `L1.correggi` → `L1.riprova` → `L2.*` → `L3.*` → `L4.1…5` → `rapporto`.
- **`logic.js`** (senza DOM né testi): valuta la combinazione di tessere, dice quali pezzi sono DATO o COMANDO, valuta le difese, risponde alle domande del livello 3, calcola il punteggio. Gli esiti vengono dalle tabelle di questa specifica: **non** serve un interprete SQL.
- **`data.js`:** tessere, tabelle finte, difese, schede del livello 4.
- **Test minimi:** ogni riga delle tabelle 6.2, 6.3, 7.2, 7.3, 8.3 e 9; il codice del livello 3 si trova sempre in 7 domande dimezzando, per tutti i valori da 1 a 100; stesse chiavi in italiano e inglese; soluzione completa fino a `true`.

## 13. Note per l'integrazione e punti aperti

1. **Terminale fuori o dentro?** Oggi l'oggetto `terminal` è nella mappa `blackhat`, accanto alla porta di DATA, e la porta `door_bh_sqli` conduce a un interno (`house_bh_sqli`) che non esiste ancora. Proposta: spostare il terminale nell'interno, come per `bh_ssh`.
2. **Iris** è un NPC nuovo della storia (`story = true`, `gender = f`): nome da confermare.
3. **Livelli superati:** la guida non permette di salvare, quindi chi esce riparte dal livello 1. Richiesta al motore: passare a `play` l'ultimo livello superato (campo `sqli`, CLAUDE.md §6.5).
