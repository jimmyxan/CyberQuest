# Villaggio White Hat – Quartieri e collegamenti con le sfide

Mappa: `maps/whitehat.tmx` / `maps/whitehat.tmj`, generata da `tools/gen_whitehat_map.py`.
Misura 120 × 100 tile da 48 px, `charScale` 48, pack principale Modern Exteriors.
Disposizione: piazza centrale con 8 quartieri attorno, in una griglia 3 × 3.
Le regole su mappe, oggetti e asset sono in `CLAUDE.md`; il diario delle modifiche è in `STORY.md`.

```
NO  Centro Password      N  Parco del Lago      NE  Accademia di Crittografia
O   Borgo delle Ville    ·  PIAZZA CENTRALE     E   Mercato  -> verso Black Hat
SO  Ufficio Protocolli   S  Zona Sport          SE  Caserma dei Pompieri
```

## I quartieri

| Quartiere | Zona | Edificio principale | Altri elementi | Idea |
|---|---|---|---|---|
| **Centro Password** | Nord-ovest | Palazzo per uffici (insegna inventata "G-NERIC CORP") | Piazzale davanti all'ingresso, cartello "Centro Password", parcheggio con 3 auto, guardiola, sbarra automatica abbassata con lo STOP; boschetto selvatico lungo il bordo (felci, rocce con muschio, cespugli, erba alta di Green Apocalypse). NPC: **Bruno**, la guardia | Un posto "blindato", dove si entra solo con le credenziali giuste. Qui parte la sfida **`wh_password`** |
| **Parco del Lago** | Nord | Laghetto (20 × 9 tile) | Sentiero di terra battuta attorno al lago, pontile da pesca, 2 tavoli da picnic con 2 barbecue, 4 casette per uccelli, panchine, lampioni, aiuole, alberi e cespugli; cartello del parco. NPC: **Sara**, **Giulia**, **Nino** il pescatore | Zona di natura e relax. Gli NPC danno consigli su password, verifica in due passaggi e phishing |
| **Accademia di Crittografia** | Nord-est | Scuola con scalinata | Torre dell'orologio, giardino in ghiaia con statua dell'angelo e bandiera, panchina, cartello "Accademia di Crittografia". NPC: **Elena**, la studentessa | Il luogo del sapere. Qui parte la sfida **`wh_crypto`** |
| **Borgo delle Ville** | Ovest | Case tutte diverse: casa di campagna, casa a un piano, villetta a schiera, 2 ville | Casa sull'albero, trampolino, sabbiera, banchetto della limonata, staccionata, siepi, cassetta delle lettere, piazzetta e vicoli di ciottoli; cartello del Borgo. NPC: **Tommaso**, il bambino | Quartiere residenziale e vissuto, che si raggiunge solo a piedi |
| **Piazza centrale** | Centro | Fontana | Chiosco informazioni con **Ada** (l'assistente, RF-8), statua, lampioni, panchine, aiuole, alberi in vaso, cartello del villaggio, spawn `default` | Il cuore del villaggio: qui inizia la partita |
| **Mercato** | Est | 3 negozi sul viale e chiosco a forma di gelato | Piazza a spina di pesce con bancarelle, insegna dell'usato e carrelli, altri 2 negozi; in fondo al viale la sbarra verso Black Hat, con cartello e 2 ologrammi di Cyberpunk City. NPC: **Marta**, la venditrice; **Mirtilla** (`phishingNpc`, RF-7) | Zona affollata, adatta al phishing. Anticipa il villaggio Black Hat |
| **Ufficio Protocolli** | Sud-ovest | Ufficio postale | Piazzale con furgone postale, pacchi, cassette rosse e blu; una villa; cartello "Ufficio Protocolli". NPC: **Paolo**, il postino | I protocolli sono "pacchetti" che viaggiano con delle regole. Qui parte la sfida **`wh_protocols`** |
| **Zona Sport** | Sud | Campo da basket e campo da calcio | Fondo in sabbia, 2 tribune, 3 fari, cartello della Zona Sport. NPC: **Luca** | Spazio aperto e vivace. Luca dà consigli su HTTPS |
| **Caserma dei Pompieri** | Sud-est | Caserma dei pompieri | Camion dei pompieri, idranti con manichetta, piazzale, una villa; cartello della caserma. NPC: **Vittoria**, la pompiera | **Verifica in due passaggi**, solo come racconto: il camion parte solo con la chiave del caposquadra *e* il codice sul telefono. La sfida `wh_2fa` resta una notifica sul telefono (`CLAUDE.md` §1) |

## Collegamenti tra argomenti e NPC

Il villaggio ruota attorno alla **piazza centrale**: il giocatore inizia la partita qui e trova **Ada**, l'assistente. Intorno ci sono quattro angoli, uno per ogni argomento.

- **Password (Centro Password, nord-ovest).** Davanti al palazzo per uffici parte l'attività `wh_password`. La guardia **Bruno** consiglia di usare un gestore di password, **Sara**, al lago, ricorda che conta la lunghezza, e il piccolo **Tommaso** insegna a non rivelare le parole d'ordine.
- **Crittografia (Accademia, nord-est).** Alla scalinata della scuola parte l'attività `wh_crypto`. La studentessa **Elena** spiega che senza la chiave un messaggio cifrato è illeggibile.
- **Protocolli sicuri (Ufficio Protocolli, sud-ovest).** All'ufficio postale parte l'attività `wh_protocols`. Il postino **Paolo** paragona i pacchetti di dati a buste sigillate; **Luca**, alla Zona Sport, invita a controllare che il sito usi HTTPS.
- **Verifica in due passaggi (Caserma, sud-est).** La sfida arriva come notifica sul telefono, e la caserma la racconta: il camion parte solo con la chiave e con il codice sul telefono. Lo confermano **Vittoria** e **Giulia**.
- **Phishing (Mercato, est).** Qui si trova Mirtilla. Il pescatore **Nino** e la venditrice **Marta** mettono in guardia da messaggi e offerte troppo belli per essere veri.

Così ogni NPC prepara il giocatore alla sfida del suo quartiere e, quando viene sconfitto, lascia un consiglio pratico.

## Ancora da fare
- **Interni** `house_wh_password`, `house_wh_crypto`, `house_wh_protocols` (`CLAUDE.md` §8.4): le attività si spostano dentro, e nel villaggio al loro posto vanno delle `door`. Gli spawn `from_house_*` sono già pronti.
- **Passaggio verso Black Hat** (`portal`): da aggiungere quando esisterà `maps/blackhat.tmj`.
- **Armadio** (`wardrobe`): posizione da decidere.
- **Battute `done`** degli NPC, da dire a villaggio completato.
- **Da concordare col gruppo:**
  - pezzi presi da altri pack;
  - nomi di NPC e sprite;
  - come il gioco riconosce Ada come assistente;
  - eventuale `wh_2fa` come attività vera nella caserma, che richiede di cambiare il §1 di `CLAUDE.md`.
- **Traduzione inglese** di cartelli e battute in `maptext.en.js`.
