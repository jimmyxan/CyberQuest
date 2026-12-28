# Tutorial iniziale – «La chiamata di Ada»

Stato: **implementato** il 2026-12-22 (`game/src/scenes/tutorial.js`). I testi definitivi sono in `it.js` / `en.js`, chiavi `tour.*`. Sostituisce `tutorial_comandi_touch.md`: la scelta joystick / tocca e vai diventa il passo 2.
**Dal 2026-12-28 la storia cambia l'inizio** (`storia.md`): si comincia in casa, Ada è la dottoressa che aspetta nel Laboratorio Ozymandias (passi 3 e 4) e dal passo 5 parla l'assistente AI del telefono, che porta il suo nome. Il dialogo del passo 4 è `story.whitehat.meet`. Chi ricarica dopo aver parlato con Ada riparte dal passo 5. Dove il testo qui sotto è diverso, vale questo paragrafo.
Riferimenti: CLAUDE.md §1, §6.4, §6.5, §6.7.

## 1. L'idea

Nessuna schermata di istruzioni. Il giocatore è appena arrivato a White Hat e **il telefono squilla: è Ada**, l'assistente del villaggio. Da lì ogni cosa si impara **usandola per un motivo**: si apre il telefono per risponderle, si guarda la minimappa per trovarla, si apre la mappa per scegliere la prima sfida.

Regole:
- **Un passo = un'azione vera.** Il passo si completa facendo la cosa, mai premendo «Avanti» su una spiegazione.
- **Una cosa nuova alla volta**, con una frase nel riquadro Obiettivo e l'elemento da usare messo in evidenza.
- **Il mondo resta libero:** si può girare, leggere cartelli, sbagliare strada. L'obiettivo aspetta.
- **Circa 2 minuti** fino alla partenza per la prima sfida (stima, da misurare). *Salta* sempre disponibile.
- **Testi diversi per tastiera e touch:** «Premi T» oppure «Tocca il telefono in alto a destra».

## 2. I passi

| # | Cosa succede | Obiettivo a schermo | Si completa quando | Insegna |
|---|---|---|---|---|
| 1 | Titolo della mappa, poi il telefono squilla e l'icona pulsa | Il telefono squilla: rispondi | si apre il messaggio di Ada | telefono (T / icona / Spazio), notifiche |
| 2 | *Solo touch:* nel messaggio Ada chiede come ci si vuole muovere, con due grandi pulsanti | (nel telefono) | si sceglie | joystick o tocca e vai |
| 3 | Ada è nella piazza, appena fuori schermo; sulla minimappa ci sono il suo segnaposto e il percorso | Raggiungi Ada: segui il percorso sulla minimappa | si arriva vicino a lei (15 tile, circa 4 s) | movimento, corsa, minimappa |
| 4 | Fumetto o suggerimento «E: parla con Ada». Tre battute sul senso del gioco | Parla con Ada | finisce il dialogo | interazione, **scopo del gioco** |
| 5 | Ada: «Trova le sfide sulla mappa». La minimappa pulsa | Apri la mappa e cerca i segnaposto gialli | si apre la mappa, si ingrandisce o si sposta, si chiude | mappa intera, zoom, simboli |
| 6 | Ada: «Il telefono è tuo, sistemalo come vuoi». Nel telefono pulsa *Impostazioni* | Apri le Impostazioni nel telefono | si apre la schermata e si chiude il telefono (cambiare qualcosa è facoltativo) | lingua, controlli, minimappa |
| 6b | Ada: «Sono un'intelligenza artificiale, scrivimi quando vuoi». Nel telefono pulsa *Ada* | Apri Ada e falle una domanda | si fa una domanda (pulsante o testo) e si chiude il telefono | chat con l'assistente AI, pulsante *Chiedi ad Ada* |
| 7 | Ada saluta. Percorso sulla minimappa fino al Centro Password | Vai al Centro Password | parte `wh_password` | come si comincia un'attività |
| 8 | Attività completata: arriva la notifica della nuova voce, nel telefono pulsa *Enciclopedia* | Leggi la nuova voce nell'Enciclopedia | si apre la voce | Enciclopedia, **il ciclo del gioco** |

Dopo il passo 8 un ultimo messaggio di Ada: «Hai capito come funziona. Completa le altre sfide e la strada per Black Hat si aprirà». Da qui il gioco è libero.

I passi 1–7 sono il tutorial vero. L'8 arriva dopo la prima sfida, quando c'è davvero qualcosa da leggere.

**Non si spiegano:** colpire (F / *Colpisci*), armadio, passaggi tra villaggi. Si scoprono da soli grazie a legenda, tasti e cartelli.

## 3. Testi (bozza)

**Messaggio del passo 1:**
> Ciao {nick}, sono Ada, l'assistente di White Hat. Ti do il benvenuto! Ti aspetto in piazza: segui il percorso sulla minimappa.

Il gioco non conosce il genere del giocatore: nei testi rivolti a lui niente aggettivi o participi da accordare.

**Dialogo del passo 4:**
> Eccoti, {nick}! Qui a White Hat si impara a difendersi dagli attacchi informatici.
> Ci sono quattro villaggi. In ognuno ti aspettano delle sfide: completale tutte e si apre la strada verso il successivo.
> Ogni sfida superata aggiunge una voce all'Enciclopedia, nel tuo telefono. Cominciamo?

**Passo 5:** «I segnaposto gialli sono le sfide da fare, i bollini verdi quelle completate. Dai un'occhiata!»

**Passo 7:** «La prima è vicina: il Centro Password. Se ti serve qualcosa, mi trovi qui.»

## 4. Casi particolari

- **Salta:** piccolo pulsante nel riquadro Obiettivo. Chiude il tutorial per sempre; il movimento touch resta sul joystick.
- **Mirtilla:** il suo tempo non scorre fino alla fine del tutorial (passi 1–7) e durante il passo 8.
- **2FA:** oggi parte da sola circa 1 s dopo `wh_password` e **si sovrapporrebbe al passo 8**. Va fatta aspettare finché la voce non è stata letta (o il tutorial saltato).
- **Il giocatore va altrove:** se cambia mappa il tutorial va in pausa e riprende tornando a White Hat. Il passo 8 vale per la prima attività completata, qualunque sia.
- **Azioni in anticipo:** non contano: chi apre mappa o impostazioni prima del loro passo le riapre quando tocca a loro.
- **Ricarica della pagina:** prima di completare un'attività si riparte dal passo 1; dopo, il tutorial non torna.
- **Salvataggi esistenti:** chi ha già completato almeno un'attività non vede il tutorial.
- **Accessibilità:** la pulsazione dura 1,2 s ed è sempre accompagnata dal testo; con *riduci movimento* diventa un bordo fisso.
- **Ripasso:** pagina *Comandi* nelle impostazioni del telefono, con i comandi della modalità in uso. Non si rigioca la storia.

## 5. Cosa si riusa

| Serve | Esiste già |
|---|---|
| Passi a schermo con spunta | `objective()` in `src/ui/hud.js` |
| Squillo, banner, apertura del telefono | `ctx.notify`, `src/ui/phone.js` (prende il posto di `welcome`) |
| Percorso sulla minimappa | `alarmRoute` / `drawRoute` in `src/ui/minimap.js`, da aprire a una meta qualsiasi, con un colore diverso dall'allarme |
| Segnaposto di Ada | `map.guest`, oggi usato da Mirtilla |
| Ada sulla mappa | oggetto `npc` «Ada» di `whitehat` |
| Dialoghi | `say()` in `src/ui/dialog.js` |

Nessun asset nuovo e nessuna modifica alle mappe.

## 6. Decisioni (2026-12-22)

Guida Ada; prima sfida fissa al Centro Password; passo delle impostazioni obbligatorio; pagina *Comandi* nelle impostazioni; tutorial mostrato una sola volta per giocatore, dall'inizio se interrotto.

## 7. Ancora da provare

Smartphone veri (iPhone e Android) e una persona che non ha mai visto il gioco: dove si ferma?
