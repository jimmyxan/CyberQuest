# La storia nel gioco

Stato: **implementata** il 2026-12-28, dalla sceneggiatura del gruppo. La trama a parole è in `TRAMA.md`; qui c'è come funziona.
Codice: `game/src/logic/story.js` (a che punto è), `game/src/scenes/story.js` (dialoghi, viaggi, finale), `game/src/ui/varco.js` (finestra del Varco). Impostazioni: `STORY` in `game.config.js`. Testi: `story.*`, `varco.*`, `quest.story.*`, `notif.back.*`, `notif.tasks.*`.

## 1. Il giro, uguale in ogni villaggio

| Fase (`save.story`) | Cosa succede | Obiettivo |
|---|---|---|
| `<villaggio>:meet` | si parla con chi guida il villaggio, che affida le sfide | raggiungi quella persona |
| `<villaggio>:tasks` | si fanno le sfide; finite tutte arriva la sua notifica e si torna da lei | la prossima sfida, poi «torna da…» |
| `<villaggio>:go` | il Varco è pronto | usa il Varco |

Dopo `redhat:go` c'è il finale, poi `end`.

| Villaggio | Anno | Chi guida | Dov'è il Varco |
|---|---|---|---|
| White Hat | 2026 | dottoressa Ada | `house_wh_lab`, Laboratorio Ozymandias, sotto la torre dell'orologio |
| Black Hat | 2077 | Trevor (raggiunge lui il giocatore) | `house_bh_base`, dietro un cancello, chiuso durante `tasks` |
| Malware Groove | 2177 | Joel Miller, nell'accampamento | radura a ovest dell'accampamento |
| Red Hat | 2126 | capitano Price (raggiunge lui il giocatore) | piazzale a sud |

## 2. Quante sfide servono

`UNLOCK_SHARE` in `game/src/logic/progress.js`: parte delle sfide del villaggio, arrotondata per eccesso. Oggi `1`: tutte, in ogni villaggio. **Per cambiarla basta quel numero**; una riga con il nome di un villaggio la cambia solo lì.

Tra quelle di White Hat ci sono anche la 2FA (arriva sul telefono) e Mirtilla (raggiunge lei il giocatore): non stanno sulla mappa, ma servono. Chi è già passato oltre con 4 sfide su 5 prosegue: quella saltata resta da fare e si recupera dopo la fine.

## 3. Il Varco

- **Durante la storia** si va solo avanti. Se non è il momento, il Varco dice con chi parlare o quante sfide mancano, con l'elenco.
- **Dopo la fine** una finestra chiede se andare avanti o indietro. A White Hat c'è solo avanti, a Red Hat solo indietro.
- Da Malware Groove il giocatore imposta il 2026 e la macchina risponde «ERRORE: ANNO IMPOSTATO 2126».
- Le strade tra i villaggi sono chiuse per sempre.
- Il disegno è nostro (`tools/varco_art.py`), a 48 e a 32.

## 4. Prologo e finale

- Si comincia in casa (`house_wh_home`): il telefono squilla, è Ada. Il tutorial (`tutorial_iniziale.md`) accompagna fino al laboratorio.
- Alla fine di White Hat Ada chiede «Ci aiuterai?»: con *No* si può tornare quando si vuole.
- **Finale:** davanti al Varco di Red Hat il giocatore manda nel 2026 il telefono con l'Enciclopedia e resta. Price parla, compare *FINE*. Poi si gioca liberamente: Varco riparato, telefono nuovo.

## 5. Scrivere i dialoghi

Una battuta per `|`, al massimo un paio di righe. `>` all'inizio = parla il giocatore; `*` = racconto, senza nome. Il gioco non conosce il genere del giocatore: niente aggettivi o participi da accordare.

## 6. Salvataggi di prima della storia

Riprendono dal villaggio più avanti in cui si è giocato, con chi lo guida ancora da incontrare; chi aveva completato Red Hat è già a `end`.

## 7. Differenze dalla sceneggiatura

- Tutte le date del presente sono 2026 (la sceneggiatura diceva 2036, 2026 e 2046).
- A Red Hat servono 4 sfide, non 3: c'è anche l'analisi dei pacchetti, introdotta da Nora.
- L'assistente del telefono è un'AI che porta il nome della dottoressa Ada.
