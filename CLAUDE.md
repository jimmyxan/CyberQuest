# CyberQuest – Linee guida per lo sviluppo

Questo file vale per tutto il gruppo e per Claude Code: chi scrive codice, disegna mappe, aggiunge asset o pubblica il gioco segue queste regole. Claude Code lo legge in automatico all'inizio di ogni sessione.

**Se devi creare o modificare un minigioco (attività), leggi prima tutto il file [`LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md`](LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md), nella radice, e seguilo:** dove differisce da queste regole, per i minigiochi vale quel file.

**Se una richiesta va contro queste regole, o non è chiaro come applicarle, fermati e chiedi prima di procedere.** Non inventare soluzioni alternative e non modificare parti del progetto che non riguardano il tuo compito.

---

## Prima di iniziare: allineati a GitHub

**Claude Code: all'inizio di ogni sessione, prima di creare o modificare qualsiasi file, fai questo controllo da solo, senza che te lo chiedano.** Rifallo prima di caricare il branch o aprire una pull request.

1. **Controlla cosa c'è di nuovo.** Questi comandi non modificano i tuoi file:
   ```bash
   git fetch origin
   git status -sb
   git log --oneline HEAD..origin/main
   git diff --name-status HEAD...origin/main
   ```
   Se gli ultimi due non mostrano nulla e `git status` non dice `behind`, sei allineato: vai avanti. Se `git fetch` fallisce o la cartella non è una copia Git, dillo alla persona: non sai se sei allineato.
2. **Se c'è qualcosa di nuovo**, di' in poche righe cosa è cambiato, partendo da: file `.md`, mappe (`maps/`), atlanti (`assets/tilesets/`), motore (`game/`). Segnala se tocca i file su cui devi lavorare.
3. **Sincronizza prima di lavorare:**
   - su `main`: `git pull --ff-only`;
   - sul tuo branch: `git pull` se il branch ha novità su GitHub, poi `git merge origin/main`;
   - **modifiche locali non salvate in un commit, oppure conflitti:** fermati e chiedi. Non usare mai `git reset --hard`, `git stash`, `git checkout -- <file>` o `git push --force` per allinearti: cancellano o nascondono il lavoro di qualcuno. I conflitti nelle mappe non si risolvono a mano (§8.1).
4. **Dopo la sincronizzazione:**
   - file `.md` cambiati: **rileggili da capo**, questo compreso. Quelli letti a inizio sessione sono la versione vecchia;
   - mappe o atlanti cambiati: `python3 tools/check_map.py`;
   - `assets.config.js` o `CREDITS.md` cambiati: con il `git pull` arrivano anche gli asset (§6.1); chi usa gli script controlli di avere i pack originali nuovi.
5. **Prima di modificare una mappa**, controlla che nessuno ci stia già lavorando: guarda le pull request aperte (`gh pr list`, o la pagina GitHub). Se una tocca la stessa mappa, fermati e chiedi.

---

## 1. Il gioco

**CyberQuest** è un gioco educativo 2D top-down sulla cybersecurity, in stile Pokémon, per il corso di Ingegneria del Software (Politecnico di Bari). Si gioca nel browser, da computer e da smartphone, ed è pubblicato su Vercel.

**Primo avvio:** scelta della lingua (italiano o inglese), poi scelta del nickname (3–16 caratteri: lettere, cifre e trattino basso). Poi il gioco parte a White Hat, nella casa del giocatore.

**Storia** (specifica in `docs/storia.md`, trama in `docs/TRAMA.md`): in ogni villaggio qualcuno guida il giocatore (Ada, Trevor, Joel Miller, capitano Price), gli affida le sfide e, quando ne ha fatte abbastanza, lo richiama. Si viaggia solo con il **Varco**, la macchina del tempo che c'è in ogni villaggio: durante la storia solo in avanti, dopo il finale di Red Hat avanti e indietro.

**Villaggi**, in quest'ordine. Per passare al successivo servono tutte le sfide del villaggio: è `UNLOCK_SHARE` in `game/src/logic/progress.js`, l'unico punto da cambiare.

| Villaggio | Mappa | Tema | Ambientazione | Attività (id) |
|---|---|---|---|---|
| White Hat | `whitehat` | difesa e buone pratiche | quartiere moderno, chiaro e ordinato | `wh_password`, `wh_crypto`, `wh_protocols`, `wh_2fa` (evento a sorpresa sul telefono, non sulla mappa) |
| Black Hat | `blackhat` | attacchi simulati | quartiere notturno, cyberpunk, neon | `bh_ssh`, `bh_mitm`, `bh_dos`, `bh_phishing`, `bh_sqli` (SQL injection, oggetto `terminal`) |
| Malware Groove | `malwaregroove` | tipi di malware | foresta | `mg_trojan`, `mg_adware`, `mg_ransomware`, `mg_botnet`, `mg_worm`. Il podio dei malware (`house_mg_podio`) è una visita facoltativa, non un'attività |
| Red Hat | `redhat` | investigazione e risposta agli incidenti | centro investigativo | `rh_osint` (indagine OSINT), `rh_packets` (analisi dei pacchetti), analisi dei log (id da definire), `rh_incident` (risposta all'incidente, con l'allarme) |

**Elementi presenti in tutto il gioco**
- **Mirtilla e Capitano Ghost, gli NPC del phishing:** Mirtilla a White Hat, Ghost a Red Hat, con una sfida di phishing ciascuno (RF-7): `ph_whitehat` e `ph_redhat`. A White Hat c'è una sola email, di phishing; a Red Hat due, una del nemico (phishing) e una degli alleati. Non stanno in un punto della mappa: raggiungono loro il giocatore (§6.7). Nel codice sono `PHISHING_NPC`; specifica in `docs/phishing_mirtilla.md`.
- **Ada, l'assistente AI:** chat che dà suggerimenti (RF-8), nel telefono, dentro i minigiochi (*Chiedi ad Ada*) (§6.7). Porta il nome della dottoressa Ada, la persona che dirige il laboratorio. Specifica in `docs/chatbot_ada.md`.
- **Telefono simulato:** sale dal basso (tasto T o icona touch). Contiene l'**Enciclopedia**, con una voce per ogni attività completata, divisa in capitoli per villaggio più il capitolo Phishing, e riceve le **notifiche** degli eventi di gioco, che aprono la voce o il capitolo a cui si riferiscono. App: Ada, Enciclopedia, Mappa, Impostazioni.
- **Audio:** una musica per villaggio, una più tesa per l'allarme, effetti e notine degli NPC quando parlano (§6.7).
- **Combattimento semplice:** il giocatore può colpire alcuni NPC e la vegetazione. Gli NPC importanti per la storia non si possono colpire. Un albero colpito trema e alla fine cade, un cespuglio va in foglie, un NPC sconfitto cade a terra e svanisce (`src/scenes/effects.js`, misure in `BREAK` di `game.config.js`). Per ora non ci sono mostri.
- **Armadio:** permette di cambiare l'aspetto del personaggio.

**Documenti di riferimento** (in `docs/`): requisiti funzionali e non funzionali (codici RF-x.y, RNF-x.y, V-n) e le specifiche dei minigiochi di ogni villaggio. Quando implementi un minigioco, segui la sua specifica. Se una specifica è in conflitto con questo file, vale questo file: segnala il conflitto.

---

## 2. Organizzazione del gruppo

### 2.1 Ruoli
| Ruolo | Chi | Compiti |
|---|---|---|
| Motore e meccaniche comuni | <!-- nome --> | scene, movimento, combattimento, salvataggio, telefono, configurazione |
| Responsabile degli asset | <!-- nome --> | cartella condivisa degli asset, nomi dei file, `CREDITS.md` |
| Responsabile della pubblicazione | <!-- nome --> | pubblicazione su Vercel, variabili d'ambiente |
| Villaggio White Hat | <!-- nome --> | mappe e minigiochi del villaggio |
| Villaggio Black Hat | <!-- nome --> | mappe e minigiochi del villaggio |
| Villaggio Malware Groove | <!-- nome --> | mappe e minigiochi del villaggio |
| Villaggio Red Hat | <!-- nome --> | mappe e minigiochi del villaggio |

- Motore e meccaniche comuni li modifica solo chi ne è responsabile: chi ha bisogno di cambiarli lo chiede a lei o a lui.
- Non rinominare file, id, chiavi dei testi, asset o campi del salvataggio usati da altri senza averlo concordato.

### 2.2 Dove sta cosa
| Cosa | GitHub | Computer di ognuno | Vercel |
|---|---|---|---|
| Codice (`game/`, `api/`, `tools/`), documenti (`docs/`, `CLAUDE.md`, `CREDITS.md`) | sì | sì, con `git pull` | solo `game/` e `api/` |
| Mappe (`maps/`) | sì | sì, con `git pull` | solo i `.tmj` |
| Asset usati dal gioco (`assets/`: atlanti, personaggi, oggetti, foto, audio) | sì, insieme a ciò che li usa (§6.1) | sì, con `git pull` | sì |
| Pack originali, come scaricati (servono solo agli script di `tools/`) | **no** (licenze) | sì, copiati dalla cartella condivisa | **no** |
| Segreti della chat (contatori Upstash; il modello non ha chiavi) | **mai** | **mai** | solo nelle variabili d'ambiente |

**Cartella condivisa degli asset:** una cartella privata (es. Google Drive) con i pack originali. La gestisce il responsabile degli asset. La copia di `assets/` che vale è quella in Git: non copiarci sopra versioni prese dalla cartella condivisa.

---

## 3. Preparazione (una volta sola)

1. Installa **Git**, **Node.js 22** o successivo e **Python 3**. Chi genera o controlla mappe con gli script installa anche Pillow: `pip install pillow`.
2. Clona la repository:
   ```bash
   git clone <url della repository>
   cd <nome della repository>
   ```
3. Gli asset del gioco arrivano con il clone. Solo se usi gli script che generano mappe e personaggi, copia dalla cartella condivisa i pack originali nella radice del progetto (per esempio `modernexteriors-win/`), con nomi e struttura **identici**.
4. Controlla che tutto sia a posto:
   ```bash
   python3 tools/check_map.py
   cd game
   npm test
   ```
   Se `assets.test.js` segnala file mancanti, la tua copia non è aggiornata: `git pull`.
5. Avvia il gioco: dalla radice `python3 serve.py`, poi apri http://localhost:8000/game/. Il gioco va aperto da un server, non come file.

---

## 4. Lavoro di tutti i giorni

1. **Parti dal branch principale aggiornato:** `git checkout main` e `git pull`, dopo il controllo di allineamento (*Prima di iniziare*, in cima).
2. **Crea un branch** con villaggio e argomento nel nome: `git checkout -b blackhat/sqli-livello-3`.
3. **Lavora e prova in locale** con `python3 serve.py`.
4. **Commit piccoli**, uno per modifica, con un messaggio che dice cosa cambia.
5. **Prima di chiedere l'unione**, controlla la lista del §10.
6. **Carica il branch e apri una pull request:** `git push -u origin <nome del branch>`. Un compagno la rivede; poi si unisce a `main`. Non si fa push diretto su `main`.
7. Se il branch dura più di qualche giorno, porta dentro le novità di `main` (`git pull origin main`) per evitare conflitti grossi alla fine.

**Chatbot in locale.** La funzione in `api/` vive su Vercel: con `python3 serve.py` i pulsanti di Ada (aiuti già scritti) funzionano, alle domande scritte risponde che non può (e la console mostra un errore 501). È normale. Chi lavora sul chatbot lo prova con `vercel dev` o sulla versione pubblicata.

---

## 5. Tecnologia e struttura

- **Phaser 3.80.1**, caricato come script classico (`game/vendor/phaser.min.js`, variabile globale `Phaser`), più **moduli ES** per tutto il resto. Nessun bundler e nessuna build.
- **Nessun backend**, tranne la funzione serverless del chatbot (`api/`). Il modello (Gemini, tramite Vercel AI Gateway) usa il token del progetto, senza chiavi; gli altri segreti stanno solo nelle variabili d'ambiente di Vercel: mai nel codice, nel repository o nei log (RNF-6.1).
- **Test:** `npm test` dentro `game/` (nessun pacchetto da installare) e `python3 tools/check_map.py` per le mappe.
- I percorsi distinguono maiuscole e minuscole, perché il server di Vercel è Linux.

```
/                       radice del repository
├── CLAUDE.md           queste linee guida
├── CREDITS.md          crediti di tutti gli asset di terze parti
├── serve.py            server locale
├── .gitignore
├── .vercelignore
├── vercel.json         su Vercel, la radice del sito e `/game` portano a `/game/`
├── .env.example        nomi delle variabili d'ambiente, senza valori
├── api/                funzione serverless del chatbot
├── assets/             asset usati dal gioco (§6.1)
│   ├── tilesets/       immagini dei tileset, con il nome del tileset di Tiled
│   ├── characters/     personaggi, in versione 48 e 32 (§7.2)
│   ├── objects/        oggetti animati delle mappe (§8.3, `anim`)
│   ├── osint/          foto e video di `rh_osint`, ridotti da `foto_OSINT/`
│   └── audio/          musiche dei villaggi e dell'allarme, tutte allo stesso volume (§6.7)
├── maps/               mappe: <nome>.tmj (letto dal gioco), <nome>.tmx (da aprire in Tiled)
│   └── tilesets/       tileset esterni .tsx usati dai .tmx
├── tools/              script Python: check_map.py (controllo delle mappe), gen_<villaggio>_map.py e gen_<villaggio>_interiors.py (generatori), gen_characters.py (NPC), gen_objects.py (oggetti animati e uccelli), own_art.py, cyberlab_art.py, hq_art.py, temple_art.py, ruins_art.py e varco_art.py (oggetti disegnati da noi), gen_story_interiors.py (casa, laboratorio e base di Trevor), compact_tilesets.py (fogli compatti, §7.4), gen_osint_photos.py (foto e video di `rh_osint`), gen_music.py (musiche, con `ffmpeg`)
├── <pack originali>/   come scaricati (fuori da Git e da Vercel): li usano solo gli script
├── docs/               requisiti, specifiche dei minigiochi
└── game/
    ├── index.html      pagina, CSS e struttura HTML delle finestre dei minigiochi
    ├── vendor/         Phaser
    ├── tests/          test automatici
    └── src/
        ├── main.js     avvio
        ├── context.js  stato condiviso: salvataggio, lingua, testi
        ├── config/     assets.config.js, animations.config.js, game.config.js
        ├── data/       testi (it.js, en.js, maptext.en.js) e dati dei minigiochi
        ├── logic/      logica pura, senza Phaser
        ├── ui/         componenti riusabili: telefono, avvisi, finestre, armadio
        ├── minigames/  un file (o una cartella) per minigioco
        └── scenes/     scene Phaser
```

**`.gitignore`**
```
# Gli asset usati dal gioco (assets/) vanno su GitHub (§6.1). I pack originali no: ogni nuovo pack va aggiunto qui e in .vercelignore
assets/varianti/
modernexteriors-win/
Green Apocalypse/
Cyberpunk City-5/
Modern tiles_Free/
foto_OSINT/
tools/preview/

# Copie e anteprime con grafica dei pack
To_Send/
doc/
maps/varianti/
maps/*_preview.png
.playwright-mcp/

# File di lavoro e di sistema
*.bak
__pycache__/
.DS_Store

# Segreti e file locali
.env*
!.env.example
.vercel/
node_modules/
```

**`.vercelignore`** (Vercel non legge il `.gitignore`: senza questo file pubblicherebbe anche documenti, strumenti e pack originali)
```
docs/
tools/
game/tests/
maps/*.tmx
maps/tilesets/
maps/varianti/
modernexteriors-win/
Green Apocalypse/
Cyberpunk City-5/
Modern tiles_Free/
foto_OSINT/
To_Send/
doc/
maps/*_preview.png
.playwright-mcp/
.claude/
*.bak
CLAUDE.md
CREDITS.md
serve.py
.env*
game/src/minigames/*/prova.html
game/src/minigames/*/MANUALE.md
game/src/minigames/*/*.test.js
```

---

## 6. Regole per scrivere il codice

### 6.1 Asset
- Il codice usa **solo nomi logici** degli asset (`player`, `npc_phishing`, `tileset_town`…), definiti in `src/config/assets.config.js`: percorsi, dimensioni dei frame, dimensione delle tile (`TILE`), formato dei personaggi nelle due scale (§7.2), tileset di Tiled, elenco delle mappe.
- Tutte le animazioni stanno in `src/config/animations.config.js`, registrate una volta all'avvio.
- Fuori da questi file non devono comparire percorsi di asset, numeri di frame, dimensioni degli sprite o delle tile.
- **Gli asset usati dal gioco vanno in Git, tutti e solo quelli** (eccezione decisa da valx il 2026-12-29, finché la repository resta pubblica): chi clona deve poter giocare senza copiare niente. Atlanti, personaggi, oggetti, foto e audio nuovi o cambiati vanno nello stesso branch e nella stessa pull request di ciò che li usa. Un asset che non serve più si toglie da Git e da `assets.config.js`. Lo controlla `npm test` (`tests/assets.test.js`): fallisce se un asset usato non è in Git o se in Git ce n'è uno che nessuno usa.
- **I pack originali restano fuori da Git.** Un atlante contiene solo i pezzi usati dalla mappa (§7.4). `me_terrains.png` e `me_city_terrains.png` sono fogli interi del pack: servono a Tiled e a `?full`, il gioco carica quelli compatti.
- Nomi dei file in `assets/`: minuscole, niente spazi, definitivi. I pack originali mantengono i nomi con cui sono stati scaricati: non li carica il gioco, solo gli script.
- **Per aggiungere o cambiare un asset:**
  1. il file va in `assets/`, nella cartella giusta, e in Git (`git add`);
  2. nel tuo branch aggiorni `assets.config.js` (ed eventualmente `animations.config.js`) e `CREDITS.md` con pack, autore, link e licenza;
  3. asset e codice che lo usa stanno nella stessa pull request.
- Non si rinomina né si sposta un asset già usato senza averlo concordato.
- Ogni asset di terze parti ha una licenza compatibile (V-6). `CREDITS.md` è l'elenco ufficiale; la schermata dei crediti del gioco lo riprende.
- Per usare pezzi di pack diversi nella stessa mappa valgono le regole del §7.3.

### 6.2 Niente coordinate nel codice
Posizioni di NPC, effetti, punti speciali e aree vanno nelle mappe, come oggetti (§8). Il codice li cerca per tipo e nome.

### 6.3 Logica separata dalla grafica
- La logica (valutazioni, punteggi, regole, interpreti, salvataggio, progressione) sta in `src/logic/`, in moduli **senza Phaser e senza DOM**, ognuno con i suoi test.
- Scene, minigiochi e interfaccia chiamano la logica e mostrano il risultato.

### 6.4 Testi e lingue
- Nessun testo visibile nel codice. Tutti i testi stanno in `src/data/it.js` ed `en.js`, con le stesse chiavi, come moduli JS (`export default { … }`).
- Ogni testo esiste in italiano **e** in inglese (RNF-4.4).
- I testi scritti nelle mappe (battute degli NPC, cartelli, titoli) sono in italiano; la traduzione inglese va in `src/data/maptext.en.js`, con il testo italiano **esatto** come chiave; le battute degli NPC (`lines`, `angry`, `done`) si traducono una per una, divise dal `|`. Se cambi un testo nella mappa, aggiorna anche la chiave.
- Gli NPC hanno un **genere** (§8.3), così i testi accordano aggettivi e participi ("Lena è arrabbiata", "Marco è arrabbiato").

### 6.5 Salvataggio
- Un solo oggetto JSON nel localStorage, alla chiave `cyberquest_save`, con il campo `v` (versione). Nessun dato personale oltre al nickname (RNF-10.1).
- **Non rinominare né togliere campi** senza una migrazione: aumenta `SAVE_VERSION` in `src/logic/save.js`, aggiungi il passaggio in `migrate()` e un test.
- Un salvataggio corrotto o non riconosciuto non blocca il gioco: si propone una nuova partita (RNF-5.4).
- Si salva al completamento di ogni attività (RF-9.1).
- Campi principali: `v`, `lang`, `nick`, `skin`, `ctrl` (modalità dei controlli: `auto`, `touch`, `keyboard`), `minimap` (minimappa: `off`, `small`, `medium`, `large`), `move` (movimento touch: `stick` joystick, `tap` tocca e vai), `hand` (comandi touch: `right`, `left` per i mancini), `music` e `sound` (volume della musica; di effetti e voci: da 0 a 1), stato di ogni attività (`act`, per id, §1), ultima parte raggiunta nella SQL injection (`sqli`: `{ part }`, 1 = difesa), ultima mappa e punto di arrivo, da cui riprende la partita (`place`), tutorial iniziale finito o saltato (`tour`), punto della storia (`story`: `<villaggio>:meet`, `:tasks`, `:go` oppure `end`, vedi `src/logic/story.js`), avviso etico del Black Hat già visto (`bhEthics`), NPC con cui si è già parlato (`talked`, chiave `<mappa>:<nome NPC>`), voci dell'Enciclopedia sbloccate e lette (`ency`), notifiche ricevute e lette (`notif`, chiave `<key>:<ref>`, vedi `src/logic/notifications.js`). Prima di aggiungere un campo, controlla che non esista già.

### 6.6 Minigiochi
Ogni minigioco segue la sua specifica in `docs/` e queste regole comuni:
1. Si avvia da un oggetto `activity` della mappa, con l'id dell'attività.
2. Tutorial di al massimo 3 schermate (RNF-4.5), saltabile se l'attività è già completata.
3. Pulsante *Esci* sempre disponibile; un'attività interrotta non risulta completata.
4. Al completamento: salvataggio, sblocco della voce dell'Enciclopedia (al massimo 60 parole, RNF-1.2) con l'avviso "Nuova voce nell'Enciclopedia", ritorno alla mappa.
5. La finestra del minigioco è un overlay HTML definito in `game/index.html`, con un elemento radice con un id proprio. Il codice cerca i suoi elementi solo dentro quella radice.
6. I contenuti (testi, domande, messaggi, opzioni) stanno in file di dati, non nel codice (RNF-7.1).
7. La logica di valutazione ha test automatici, con copertura di almeno il 70% (RNF-7.2).

### 6.7 Controlli e dispositivi
- Tastiera: frecce o WASD per muoversi, Shift per correre, E (o Spazio, Invio) per interagire, F per colpire, T per il telefono, M per la mappa, Esc per chiudere. I tasti sono in `KEYS` di `src/config/game.config.js`. A telefono aperto frecce o WASD spostano il focus tra i pulsanti, Invio o Spazio li premono. In alto a sinistra c'è la minimappa (dimensione o disattivazione nelle impostazioni del telefono; negli interni non c'è) e sotto la legenda dei comandi (solo in modalità tastiera). La mappa intera si apre con M, toccando la minimappa o dall'app Mappa del telefono; si sposta con frecce, WASD o trascinando e si ingrandisce con + e −, rotella o due dita. Segna le attività da fare (segnaposto giallo con «!»; quella dell'obiettivo attuale è più grande, con un alone) e quelle completate (bollino verde con la spunta); nella minimappa quelle da fare fuori dal riquadro stanno sul bordo, con la punta verso la direzione. Vale anche per le attività dentro gli edifici: sulla porta compare l'attività dell'interno oppure, se l'interno non esiste ancora, quella del nome `house_<id attività>`. Segna anche la casa del giocatore (casetta arancione con il nome, sulla porta che dà su `STORY.start.map`), il Varco (cerchio azzurro con il vortice) e, con lo stesso segnaposto giallo dell'obiettivo e il percorso, la persona o il luogo a cui manda la storia. Le sfide compaiono solo dopo che chi guida il villaggio le ha affidate. Quando arriva una notifica compare un banner in alto a destra: Spazio, un clic o un tocco apre l'Enciclopedia sulla voce nuova o sul capitolo del villaggio di cui parla (`openNotif` in `src/ui/phone.js`); senza risposta sparisce dopo qualche secondo. Non c'è un'app delle notifiche. Fanno eccezione il messaggio di Ada nel tutorial e le notifiche che avviano un'attività, che aprono una schermata propria e restano a schermo finché l'attività non è completata, ma solo se l'attività ha un minigioco registrato. Se il minigioco va in errore, l'attività resta non completata, compare un avviso e per il resto della sessione non si riavvia; la notifica smette di restare a schermo. Se invece manca la rete (il suo `style.css` non si carica), l'avviso dice di controllare la connessione e l'attività si può riprovare subito, tranne quelle in `PROMPTS`.
- **Eventi a sorpresa** (`SURPRISES` in `src/logic/progress.js`, oggi `wh_2fa`): capitano mentre si esplora, 10–20 s (a caso) dopo la fine di una missione, da quando l'attività `after` è completata. Niente banner, niente squillo, nessun segnaposto sulla mappa e mai come obiettivo: il telefono si apre da solo sulla domanda (`PROMPTS` in `src/minigames/index.js`) e non si chiude finché non si risponde; la risposta avvia il minigioco, e se l'attività non risulta completata la domanda torna. Dopo una ricarica l'evento capita di nuovo.
- **Pause fra le missioni** (`PACE` in `src/config/game.config.js`, `src/logic/pace.js`, `src/ui/quest.js`): finita una missione, l'obiettivo di quella dopo, la notifica di chi richiama il giocatore e l'arrivo di Mirtilla o Ghost aspettano 10–15 s di esplorazione libera; il tempo non scorre con finestre aperte, nel tutorial, con l'allarme o mentre Mirtilla arriva. I passi della stessa missione (tutorial, Mirtilla, «vai al Varco» dopo aver parlato con chi guida il villaggio) si susseguono subito. Se c'è un evento a sorpresa in arrivo prende il posto dell'obiettivo, che compare una pausa dopo la sua fine.
- **Segnaposto nel mondo** (`src/scenes/pins.js`): sopra ogni attività da fare (o sulla porta dell'edificio che la contiene) c'è un segnaposto giallo con «!» che ondeggia, con la punta appena dentro la porta disegnata; lo stesso sopra chi aspetta il giocatore (Mirtilla, Ghost, chi guida il villaggio) e sul Varco quando è ora di partire. Completata l'attività sparisce: la spunta resta solo nella minimappa e nella mappa. In touch lascia il posto al fumetto d'azione.
- **Varco** (`STORY` in `src/config/game.config.js`, `src/scenes/story.js`, `src/ui/varco.js`): il tasto azione apre la finestra con l'anno e i viaggi possibili; se non è il momento dice cosa manca. Poi «3… 2… 1…» e si arriva allo spawn `varco` dell'altro villaggio. Trevor e Price, all'arrivo, raggiungono loro il giocatore. Nei dialoghi con una domanda le risposte sono pulsanti (`choices` di `say()`).
- **Telefono in mano:** quando si apre il telefono il giocatore lo tira fuori; la finestra sale dopo circa mezzo secondo e la visuale si sposta, così si vede.
- **Tutorial iniziale** (`TOUR` in `src/config/game.config.js`, `src/scenes/tutorial.js`; specifica in `docs/tutorial_iniziale.md`): a casa il telefono squilla ed è Ada, che aspetta al laboratorio. Nove passi nel riquadro Obiettivo, ognuno completato facendo la cosa: rispondere (in touch si sceglie qui tra joystick e tocca e vai), raggiungere Ada, parlarle, mappa intera con zoom, impostazioni, fare una domanda ad Ada nella chat, avviare `wh_password`, leggere la voce nell'Enciclopedia. L'elemento da usare pulsa in giallo e il percorso compare in giallo sulla minimappa. Si vede una volta sola per salvataggio: chi lo finisce, lo salta (*Salta*) o ha già completato un'attività non lo rivede; chi ricarica a metà ricomincia dall'inizio, o dal passo della mappa se ha già parlato con Ada. Fuori da White Hat è in pausa; negli edifici di White Hat valgono tutti i passi tranne la mappa. Finché dura, Mirtilla e gli eventi a sorpresa non arrivano. I comandi della modalità in uso si rileggono in *Impostazioni → Comandi* del telefono (`cmd.*` nei testi: se cambi un tasto, aggiornali).
- **Chat con Ada** (`src/ui/chat.js`, `api/chat.mjs`; specifica in `docs/chatbot_ada.md`): app *Ada* del telefono, pulsante *Chiedi ad Ada* che il motore mette accanto a *Esci* (`.exit`) in ogni minigioco. Sopra un minigioco si apre solo la chat; il minigioco (e il countdown di `rh_incident`) continua. I pulsanti danno aiuti già scritti (`src/data/hints.js`): cosa fare, due indizi e, solo dopo un indizio, la soluzione. Le domande scritte vanno all'AI; senza risposta Ada lo dice e i pulsanti restano. È sempre indicato che Ada è un'AI. La conversazione sta solo in memoria. **Se aggiungi o cambi un minigioco** (`MANUALE.md`, `hints.js`), il testo di un cartello o un comando: `node tools/gen_chat_knowledge.mjs`, altrimenti `npm test` fallisce.
- **Allarme di Red Hat** (`ALARM` in `src/config/game.config.js`, `src/ui/alarm.js`): è l'ultima missione del villaggio. 20 s dopo aver completato tutte le altre (`ALARM.after`: `rh_osint`, `rh_packets` e la sfida di Ghost; se c'è una finestra aperta, appena si chiude) il bordo dello schermo pulsa in rosso come una sirena (ogni 1,2 s; fermo con *riduci movimento*), in alto al centro parte un countdown di 10 minuti, arriva una notifica e il capitano Price dice di correre al deposito server. Durante l'allarme minimappa e mappa intera mostrano in fucsia il percorso fino alla porta del deposito server, dove sta l'oggetto `activity` di `rh_incident` (`house_rh_serverdepot`), ricalcolato mentre il giocatore si muove (`src/logic/route.js`): segue le tile del livello `path` ed evita le collisioni. `rh_incident` parte da sola quando il giocatore arriva sul suo punto; se la si chiude senza completarla, riparte solo dopo essersi allontanati (o con il tasto azione). Il countdown continua dentro `rh_incident` (parametro `timer` di `play`): ogni errore toglie 15 s, a zero si passa al tempo supplementare (countdown negativo). Completata `rh_incident`, l'allarme si spegne. Lo stato è solo in memoria: dopo una ricarica l'allarme riparte da 10:00 entrando in una mappa di Red Hat, se le altre sfide sono fatte e `rh_incident` no. Prima dell'allarme `rh_incident` non si avvia, non ha segnaposto e il deposito server è chiuso, con un avviso (`tooEarly` in `src/ui/alarm.js`).
- **Dialoghi** (`src/ui/dialog.js`): chi parla scrive in tempo reale, con una notina ogni poche lettere. Spazio, Invio, E, un clic o un tocco mostrano subito tutta la battuta e fermano le notine; la volta dopo si passa alla prossima. Le risposte compaiono a battuta finita. Vale per chi chiama `say()` con `voice: { g, id }`: `g` è il genere dell'NPC (`f`, `m`; `n` per il giocatore), `id` il nome, da cui viene la sua voce. Cartelli, racconto e avvisi, senza `voice`, compaiono interi e muti.
- **Audio** (`src/ui/audio.js`, `src/logic/sound.js`, `AUDIO` in `src/config/game.config.js`):
  - **Musica:** un brano per villaggio, scelto dalla proprietà `village` della mappa: negli interni continua, cambia con il Varco. Con l'allarme di Red Hat suona `music_alarm`, anche dentro `rh_incident`. Nei minigiochi la musica si abbassa del 20% (`AUDIO.inGame`). Si ferma con la scheda nascosta.
  - **Effetti:** `play('<nome>')`, con i nomi di `EFFECTS`: notifica, voce dell'Enciclopedia, domanda della 2FA, squillo del tutorial, allarme, colpi, piante, NPC sconfitto o che non si può colpire, Varco. Sono calcolati dal codice, senza file.
  - **Voce di chi parla:** una notina morbida (`bip`) ogni 4 lettere, calcolata dal codice: più acuta per le donne, più grave per gli uomini, e ogni NPC ha la sua altezza (`pitchOf`). Quanto è forte lo dice `AUDIO.bip`.
  - **Volume uguale per tutto:** le musiche escono da `tools/gen_music.py` a −18 LUFS, con le parti piano avvicinate a quelle forti; gli effetti li pareggia `level()` in `sound.js`. Quanto la musica sta sotto le voci si decide solo con `AUDIO.music`. **Mai aggiungere un MP3 senza passare dallo script**, né un volume diverso per un solo suono.
  - *Volume della musica* e *Volume di effetti e voci* si scelgono separatamente con due slider nelle impostazioni del telefono, dove ci sono anche i crediti dell'audio: la licenza CC BY li vuole nel gioco (`credits.audio` nei testi). Il browser permette l'audio solo dopo il primo clic, tocco o tasto.
- **Obiettivo** (`objective(chiave, fatto, livello)` in `src/ui/hud.js`): riquadro in alto al centro, presente finché resta qualcosa da fare, tranne nelle pause fra le missioni; raggiunto, mostra la spunta per 4 s. Tre livelli, vince il primo che c'è: `activity` = attività aperta (testo `goal.<id>`), `step` = tutorial e Mirtilla, `next` = prossimo passo della storia (`quest.story.<villaggio>.<fase>`) o prossima sfida (`src/ui/quest.js`, testo `quest.<id>`: dove andare; dentro un edificio `goal.<id>` della sua sfida). Durante un'attività è una striscia in cima (`body.playing`, alta `--goal`) e la finestra `#mg-<id>` comincia sotto: se un minigioco usa `vh` per riempire lo schermo, deve togliere `var(--goal, 0px)`. **Su smartphone in orizzontale** (schermo più basso di 500 px) la striscia sparisce dopo 5 s (`--goal` va a 0) e la barra del minigioco, cioè la riga che contiene `.exit`, diventa una colonna a destra larga `--rail`: lo fa `game/index.html` per tutti (tranne `bh_dos` e `bh_mitm`, che ne hanno una loro), così il contenuto usa tutta l'altezza. **Un'attività nuova ha bisogno di `quest.<id>` e `goal.<id>`** in `it.js` ed `en.js`, al massimo 64 caratteri. Titolo della mappa e avvisi si spostano più in basso.
- **Mirtilla e Ghost** (chi compare dove: `PHISHING_NPC` in `assets.config.js`; testi `mirtilla.*` e `ghost.*`; quello che segue vale per tutti e due; `MIRTILLA` in `src/config/game.config.js`, `src/scenes/mirtilla.js`): a White Hat e a Red Hat (`PHISHING_VILLAGES` in `src/logic/progress.js`), finché la sua sfida non è completata, quando il giocatore ha fatto altre 2 sfide del villaggio (`GUEST_AFTER` in `src/logic/progress.js`: è la terza a White Hat e la penultima a Red Hat, prima dell'allarme) compare da fuori schermo dopo 20–60 s di esplorazione libera all'aperto e raggiunge il giocatore. Da quel momento la sua sfida viene prima: le altre ancora da fare non cominciano e non si entra nei loro edifici (gli eventi a sorpresa invece capitano). Chi ci prova legge *Aspetta! C'è qualcuno che sta arrivando da te*, e Mirtilla o Ghost arriva subito, anche durante la pausa fra le missioni. Il tempo non scorre con finestre aperte, negli interni o con l'allarme di Red Hat; se l'allarme parte mentre c'è, va via e torna dopo. Gli obiettivi sono: aspettala, ascoltala (tasto azione), aiutala con la posta. Chi esce dalla sfida la ritrova dove l'ha lasciata, segnata nella minimappa e nella mappa; chi cambia mappa la rivede arrivare dopo pochi secondi. Superata la sfida ringrazia, svanisce e in quel villaggio non torna più. Nessun campo nel salvataggio oltre a `act`.
- Touch (`TOUCH` in `src/config/game.config.js`, `src/ui/input.js`): icona del telefono in alto a destra; in basso a destra i **tasti azione**, che compaiono solo quando l'azione è possibile, con icona e nome: *Parla*, *Avvia*, *Usa*, *Armadio*, *Leggi* (la cosa più vicina con cui si interagisce) e *Colpisci* (NPC che si possono colpire o vegetazione entro `HIT_REACH`, in qualunque direzione: il personaggio si gira verso il bersaglio). Lontano da tutto non c'è nessun tasto. Il telefono si apre con l'icona o da solo dove lo prevedono le attività: nessun gesto. Movimento a scelta nelle impostazioni del telefono:
  - **joystick** (`stick`): compare dove si appoggia il pollice nella metà sinistra dello schermo; con il dito oltre il bordo si corre;
  - **tocca e vai** (`tap`): si tocca un punto della mappa e il personaggio ci cammina lungo il percorso di `src/logic/route.js`, segnato a puntini; se ci sono più di `tapRunTiles` tile, corre. Toccando un personaggio o un oggetto ci va e interagisce; toccando un ostacolo si ferma davanti. Se il punto successivo non arriva in tempo (per esempio c'è qualcuno in mezzo), si ferma.
  
  Sopra la cosa più vicina con cui si interagisce compare un **fumetto d'azione** con un'icona (parla, attività, armadio, cartello): toccarlo fa l'azione. In touch fumetto e tasti azione sostituiscono il suggerimento di testo. **Mancini** (`hand`): joystick a destra, tasti a sinistra. Dopo qualche secondo senza tocchi il joystick a riposo si schiarisce; mentre il personaggio si muove l'icona del telefono diventa quasi trasparente e torna piano quando si ferma. È solo estetica: restano sempre premibili. **Vibrazione** su urti, colpi, corsa, notifiche e tasti: Android con `navigator.vibrate`; su iPhone, dove `vibrate` non esiste, dà un colpetto un interruttore `<input switch>` premuto dallo script (iOS 18 o successivo, solo subito dopo un tocco); altrove non succede niente, senza errori. La modalità touch è scelta in automatico, con un interruttore nelle impostazioni (automatica, touch, tastiera). **Tutto questo vale solo in modalità touch.** In modalità tastiera (PC) il gioco si usa come sempre: suggerimento di testo, F colpisce solo davanti, nessuna vibrazione, telefono sempre opaco, nessuna opzione touch nelle impostazioni. In più un clic sinistro (o un tocco) sulla mappa porta il personaggio in quel punto, come tocca e vai, ma senza la traccia a puntini.
- Pulsanti touch di almeno 44 × 44 px (RNF-4.2). Nessuna azione funziona solo con l'hover: ogni azione si fa anche con un tocco (tocco lungo al posto dell'hover).
- Dove basta una scelta, usa pulsanti invece della digitazione.
- **Orizzontale e schermo intero** (`src/ui/screen.js`, `#gate` in `index.html`): su smartphone e tablet, finché manca una delle due cose, una schermata con un'animazione pixel copre il gioco e dice cosa fare. Android e iPad hanno il pulsante *Schermo intero*; se si esce dallo schermo intero la schermata torna. Safari su iPhone non dà lo schermo intero alle pagine: la schermata spiega come aggiungere il gioco alla schermata Home, da dove si apre senza barre (`game/manifest.json`, icone in `game/icons/` fatte da `tools/gen_app_icon.py`). Lì il salvataggio è separato da quello del browser. *Continua con le barre del browser* vale fino al caricamento successivo; *Schermo intero* è anche nelle impostazioni del telefono. Va provato con le barre e senza: su un iPhone 14 restano circa 844 × 290 e 844 × 390 px.

### 6.8 Accessibilità, sicurezza, etica
- Contrasto del testo almeno 4,5:1 (RNF-4.3). Il colore non è mai l'unico segnale: aggiungi sempre testo o icone.
- Nessun effetto lampeggia più di 3 volte al secondo (RNF-9.1).
- Tutti gli attacchi sono simulati: nessuna richiesta di rete verso sistemi esterni (RNF-10.3).
- Le password inserite nei minigiochi non vengono salvate, inviate o scritte in console (RNF-6.2).
- Marchi, siti e servizi nei minigiochi sono inventati (per esempio il social *Snapmatic*): niente nomi, loghi o colori di aziende reali, tranne dove una specifica li cita come esempio nei testi.

### 6.9 Debug
Parametri nell'URL, solo per lo sviluppo: `?reset` (cancella il salvataggio, una volta sola: poi sparisce dall'indirizzo), `?lang=it|en`, `?map=<nome>` (parte da quella mappa, nello spawn `default`), `?debug` (tasto N: notifica di prova; Shift+N: notifica di prova che avvia un'attività e resta a schermo; Alt+N: notifica che avvia un'attività che va in errore), `?alarm` (fa partire subito l'allarme di Red Hat, §6.7), `?mirtilla` (Mirtilla a White Hat e Ghost a Red Hat arrivano dopo un secondo, senza aspettare le altre 2 sfide, §6.7). `?full` (fogli completi al posto di quelli compatti, §7.4). Se ne aggiungi uno, documentalo qui.

---

## 7. Risoluzione, scala e asset pack

### 7.1 Griglia e risoluzione
- **Griglia di 48 × 48 px** (`TILE = 48`) in tutte le mappe. Ogni immagine di tileset è a griglia di 48: un pezzo che non ne è multiplo si allinea su un rettangolo di tile da 48 (centrato in orizzontale, base sull'ultima riga).
- **Risoluzione interna: 1280 × 720** (White Hat e Red Hat): si vedono circa 26,7 × 15 tile. È stata alzata da 960 × 540 (20 × 11 tile) perché il personaggio Modern Exteriors è alto circa 1,4 tile e a 540 px di altezza la visuale era troppo corta. Si ottiene **solo** con la dimensione del gioco, in `src/config/game.config.js`:
  ```js
  new Phaser.Game({
    type: Phaser.AUTO,
    width: 1280, height: 720,                 // risoluzione interna
    pixelArt: true, roundPixels: true,        // pixel nitidi, niente sfocature
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },  // si adatta a PC e smartphone, con bande nere se il rapporto è diverso
    physics: { default: 'arcade' },
    // ...
  });
  ```
  **Ogni mappa può avere la sua altezza della visuale** con la proprietà `viewHeight` (§8.1): al cambio di mappa il gioco cambia la risoluzione interna (larghezza in proporzione 16:9). Black Hat e Malware Groove usano **540** (960 × 540, 20 × 11 tile), perché con il personaggio a 32 la visuale a 720 è troppo alta.

  **In modalità touch la visuale riempie lo schermo**, senza bande nere (`fitView` in `WorldScene.js`, `viewSize` in `src/logic/touch.js`): l'altezza resta quella della mappa e la larghezza segue lo schermo. Negli interni l'altezza si riduce finché la stanza copre tutto lo schermo, mai sotto `MIN_VIEW` (7 tile). Si ricalcola quando lo schermo cambia. Da tastiera resta 16:9.

  Lo zoom della camera resta **1** e gli sprite non si scalano con `setScale`: con zoom o scala diversi cambia la grana dei pixel e le proporzioni non tornano più. Le finestre HTML (minigiochi, telefono) sono indipendenti dalla risoluzione interna e si dimensionano con il CSS.
- Le velocità si esprimono in tile al secondo e si convertono con `TILE` (riferimento: 4 tile/s camminando).

### 7.2 Scala del personaggio
I pack usati hanno la stessa griglia ma proporzioni diverse: un personaggio che sta bene in un villaggio Modern Exteriors è troppo grande in uno Green Apocalypse o Cyberpunk, e viceversa. Per questo **ogni mappa dichiara la scala del personaggio** con la proprietà `charScale` (§8.1) e il gioco usa la versione del personaggio corrispondente.

| `charScale` | Pack principale della mappa | Fotogramma | Figura visibile |
|---|---|---|---|
| `48` | Modern Exteriors (LimeZu) | 48 × 96 | ~66 px, circa 1,4 tile |
| `32` | Green Apocalypse, Cyberpunk City (RPG Maker) | 32 × 64 | ~44 px, circa 0,9 tile |

| Villaggio | Pack principale | `charScale` |
|---|---|---|
| White Hat | Modern Exteriors | 48 (previsto) |
| Black Hat | Cyberpunk City | 32 (previsto) |
| Malware Groove | Green Apocalypse | 32 |
| Red Hat | Modern Exteriors | 48 |

Le righe "previsto" vanno confermate prima di iniziare la mappa.

- **Stesso personaggio, due file.** Giocatore e NPC si esportano dal Character Generator di LimeZu **a 48 e a 32**, con le stesse scelte (corpo, capelli, vestiti, accessori) e la stessa disposizione dei fotogrammi: `assets/characters/<nome>_48.png` e `<nome>_32.png`. La versione 32 è ridisegnata dall'autore, quindi resta nitida.
- **NPC delle mappe:** li disegna `tools/gen_characters.py` da Modern Interiors free e Modern Exteriors (persone ricolorate, divise, cappelli), finché non c'è il Character Generator. Un NPC nuovo è una riga in `PEOPLE` più il nome in `assets.config.js`. I fogli hanno solo i fotogrammi che servono (`NPC_SHEET` in `assets.config.js`), per la memoria degli smartphone: niente animazione `hit`, quindi non vanno bene per il giocatore.
- **In `assets.config.js`** ogni personaggio di `CHARACTERS` ha le due versioni, ognuna con fotogramma e corpo per le collisioni. La proprietà `sprite` degli NPC nomina il personaggio, non la versione: il codice sceglie la versione da `charScale`. Se `charScale` manca, si usa 48.
- **Animazioni** definite una volta in `animations.config.js` con gli stessi indici di fotogramma e registrate per le due versioni (`walk_down_48`, `walk_down_32`, …).
- **Origine ai piedi:** gli sprite dei personaggi hanno origine `(0.5, 1)`, così il punto della mappa indica i piedi in entrambe le versioni.
- **Corpo per le collisioni** solo sui piedi, diverso per le due versioni. Valori di partenza da tarare sul personaggio definitivo: 48 → 28 × 16 px con scostamento (10, 76); 32 → 18 × 10 px con scostamento (7, 51).
- **Profondità:** i personaggi stanno tra `decor` (3) e `above` (1000) e si ordinano tra loro per `y`: profondità = `10 + y / altezza della mappa in px`. Non usare `setDepth(y)`: nelle mappe grandi supererebbe 1000 e il personaggio finirebbe sopra chiome e tetti.
- **Cambio di villaggio:** la scala cambia al cambio di mappa, coperto da una dissolvenza (`cameras.main.fadeOut` → caricamento della mappa → `fadeIn`), così il cambio di taglia non si percepisce come un difetto. Lo stato del giocatore non dipende dallo sprite.

### 7.3 Mescolare asset di pack diversi
Ogni pack ha una **grana**: il lato, sullo schermo, di un pixel del disegno.

| Pack | Grana | Note |
|---|---|---|
| Modern Exteriors 48 × 48 | 3 px | disegnato a 16 e ingrandito ×3 dall'autore |
| Modern Exteriors 32 × 32 | 2 px | stessa grafica a 2/3 della taglia |
| Green Apocalypse, Cyberpunk City | 1 px | RPG Maker, personaggio "chibi" di circa 1 tile |

Regole:
1. **Il pack principale del villaggio** (§7.2) fissa grana e `charScale`. Terreno, edifici e mezzi vengono prima di tutto da lì.
2. **Pezzi di altri pack sono ammessi**, ma con taglia e proporzioni coerenti con il personaggio e con gli altri pezzi della mappa (un'auto non più grande di un carro armato, una porta alta almeno quanto il personaggio):
   - oggetti senza una taglia riconoscibile (insegne, ologrammi, cartelli, vegetazione, oggetti piccoli) si usano come sono;
   - pezzi RPG Maker con una taglia riconoscibile (veicoli, edifici) in una mappa a 48 si ingrandiscono **×3** (stessa grana del Modern Exteriors, preferibile) o **×2**, se ×3 è troppo grande;
   - i veicoli di Cyberpunk City in una mappa a 32 si ingrandiscono **×2** (Black Hat): rispetto al personaggio è la stessa taglia del ×3 di Red Hat;
   - pezzi Modern Exteriors 48 troppo grandi rispetto al resto si prendono dalla **versione 32** dello stesso pack (es. i furgoni di Red Hat);
   - in una mappa a 32 i pezzi Modern Exteriors si prendono dalla **versione 32**, fatta per personaggi 32 × 64. Restano comunque più grandi dei pezzi RPG Maker: usali poco, e solo dove la taglia non stona.
3. **Solo fattori interi**, con ricampionamento "nearest" (pixel ripetuti, nessuna sfumatura), fatti dallo script che costruisce l'atlante. Mai `setScale` nel gioco, mai uno zoom diverso per mappa: un fattore non intero rende i pixel irregolari.
4. **Il terreno ha la stessa grana degli oggetti sopra:** un terreno a 1 px sotto pezzi a 3 px sembra uno stile diverso. Per cambiare il tono del terreno si ricolorano le tile del pack principale (saturazione, luminosità, tinta) invece di prendere texture da un altro pack. La ricolorazione è ammessa anche per armonizzare la palette dei pezzi di altri pack.
5. **Strade e sentieri si leggono sul terreno:** se non c'è un marciapiede, la distanza di colore (luce + tinta) tra terreno e asfalto deve essere almeno ~25. Sotto quel valore si confondono.
6. **Niente griglia visibile:** su grandi superfici alterna varianti della stessa tile (es. prato con e senza ciuffi) o specchiale a caso, ma solo le texture senza una direzione. Il bordo tra due tile uguali non deve vedersi.
7. **Approvazione:** ogni pezzo ingrandito, ridotto o preso da un pack diverso dal principale va approvato dal gruppo. Nella pull request metti un'immagine del pezzo nella mappa, accanto al personaggio.
8. **Se nessun pack ha il pezzo**, si disegna: una funzione in `tools/own_art.py`, con la grana della mappa e misure multiple di 48 px. Vale la stessa approvazione del punto 7.
9. Ogni pack usato è in `CREDITS.md`. Modern Exteriors richiede il credito a https://limezu.itch.io/.

### 7.4 Visibilità su PC e smartphone
- Ogni immagine di tileset misura **al massimo 8192 px per lato**: oltre questa misura molti smartphone non caricano la texture e la mappa appare vuota. Gli atlanti nuovi stanno **entro 4096 px per lato**, per avere margine anche sui dispositivi più vecchi.
- I fogli dei pack che superano questi limiti non si copiano interi: lo script della mappa costruisce un **atlante** con i soli pezzi usati, presi dai PNG "Singles" del pack.
- Le mappe esistenti non si modificano per questo: rispettano già il limite di 8192 px.
- **Fogli compatti** (le quattro mappe dei villaggi; gli interni no, perché i loro atlanti contengono già solo le tile usate): il gioco non carica i fogli completi, ma `assets/tilesets/<mappa>_compact.png`, con le sole tile usate, creato da `tools/compact_tilesets.py`. Mappe e fogli originali non cambiano e in Tiled si lavora come sempre. **Dopo aver modificato le tile di quelle mappe o i loro fogli: `python3 tools/compact_tilesets.py`** (altrimenti `check_map.py` e `npm test` falliscono; il gioco intanto usa i fogli completi). I fogli compatti e `game/src/data/compact.js` vanno in Git insieme alla mappa. Si disattivano con `LIGHT` in `assets.config.js`, che riporta anche Mirtilla al foglio completo (`postman2` invece di `npc_mirtilla`).
- Al cambio di mappa il codice rimuove dalla memoria le texture dei tileset che la nuova mappa non usa: gli smartphone hanno poca memoria video.
- Le mappe grandi sono ammesse: Phaser disegna solo le tile visibili. Per orientarsi ci sono una mappa completa consultabile nel gioco e una minimappa sempre presente all'aperto (§6.7).

---

## 8. Mappe

Le mappe si disegnano con **Tiled** (o si generano con uno script in `tools/`). Il codice legge le mappe **solo** tramite nomi dei livelli, tipi degli oggetti e loro proprietà, mai tramite gli id delle tile. Rispettando queste regole, una mappa nuova funziona senza toccare il codice.

### 8.1 Impostazioni e file
| Impostazione | Valore |
|---|---|
| Orientamento | ortogonale |
| Tile | 48 × 48 px |
| Mappa infinita | no |
| File letto dal gioco | `maps/<nome>.tmj`, esportato **con i tileset incorporati** (Phaser non legge tileset esterni) |
| File di lavoro | `maps/<nome>.tmx`, per riaprire la mappa in Tiled, con i tileset esterni in `maps/tilesets/<nome del tileset>.tsx` |
| Immagini dei tileset | `assets/tilesets/<nome del tileset>.png` |

**Esportare da Tiled con i tileset incorporati** (una volta sola per computer):
1. *Modifica → Preferenze → Generale → Opzioni di esportazione*: attiva **Incorpora i tileset** (*Embed tilesets*) e **Risolvi tipi e proprietà degli oggetti** (*Resolve object types and properties*).
2. *File → Esporta come…* → formato **JSON map files (\*.tmj \*.json)** → `maps/<nome>.tmj`.
3. Dalle volte successive basta *File → Esporta* (Ctrl+E / Cmd+E): Tiled riusa lo stesso file. Esporta sempre dopo aver salvato il `.tmx`: il gioco legge solo il `.tmj`.

**Proprietà della mappa** (*Mappa → Proprietà della mappa → +*):
| Proprietà | Tipo | Valore |
|---|---|---|
| `title` | string | nome del luogo mostrato a schermo, in italiano (traduzione in `maptext.en.js`) |
| `village` | string | villaggio a cui appartiene la mappa: `whitehat`, `blackhat`, `malwaregroove` o `redhat`. In una mappa di villaggio è uguale al nome della mappa; in un interno è il villaggio in cui si trova l'edificio |
| `charScale` | int | `48` o `32`, scala del personaggio (§7.2) |
| `viewHeight` | int | altezza della visuale in px (§7.1): `720` in White Hat e Red Hat, `540` in Black Hat e Malware Groove e nei loro interni. Se manca vale `720` |

Regole:
- Ogni mappa nuova va aggiunta all'elenco `MAPS` in `assets.config.js`.
- Il **nome del tileset dentro Tiled** (non il nome del file) va aggiunto a `TILED_TILESETS` in `assets.config.js`, che lo collega all'immagine in `ASSETS`. Il percorso dell'immagine scritto nel `.tmj` non conta.
- **Nomi delle mappe:** villaggi `whitehat`, `blackhat`, `malwaregroove`, `redhat`. Gli interni iniziano con `house_` seguito dal nome del luogo (per esempio `house_wh_password`): il codice riconosce gli interni da questo prefisso.
- Una mappa può essere generata da uno script in `tools/`. Una mappa rifinita a mano in Tiled non si rigenera più: lo script non deve sovrascriverla (senza `--force` si rifiuta, e con `--force` salva prima una copia `.bak`).
- **La mappa e il suo atlante vanno insieme.** Se uno script costruisce un atlante (es. `assets/tilesets/redhat_props.png`), le tile della mappa puntano alle posizioni dentro l'atlante: rigenerando l'atlante con un pezzo in più le posizioni cambiano e la mappa si rovina. Quando la mappa passa a Tiled, il suo atlante si congela. Se proprio va cambiato, si aggiornano insieme: atlante e mappa nello stesso branch, con il gruppo avvisato (§6.1).
- Le varianti di prova di una mappa stanno in `maps/varianti/` e non si pubblicano.
- Due persone non modificano la stessa mappa nello stesso momento: i file di Tiled sono difficili da unire.

### 8.2 Livelli di tile
Nomi in minuscolo. Il nome decide l'ordine di disegno rispetto ai personaggi:

| Livello | Profondità | Uso |
|---|---|---|
| `ground` | 0 | terreno all'aperto |
| `path` | 1 | sentieri, strade, piazzali |
| `water` | 2 | acqua |
| `decor` | 3 | edifici, alberi, oggetti (sotto i personaggi) |
| `above` | 1000 | **sopra i personaggi**: chiome degli alberi, tetti, archi |
| `floor` | 0 | pavimento degli interni |
| `rugs` | 1 | tappeti |
| `walls` | 2 | pareti |
| `furniture` | 3 | mobili |

- **Mobili e oggetti alti:** la parte in `above` copre sempre il personaggio, anche quando ci sta davanti. In una mappa a 48 `above` comincia almeno 50 px sopra il bordo basso della collisione, e la collisione arriva fin lì: chi sta davanti si vede intero, chi sta dietro non ci cammina sopra. Un mobile contro la parete ha la collisione fino alla parete e niente in `above` (negli script: `cut` e `hit` di `Room.put`).
- Usa solo i livelli che ti servono. Un nome diverso non è ammesso (lo segnala `check_map.py`).
- Le tile **non bloccano** il passaggio: i blocchi si disegnano nel livello `collisions`.
- Gli oggetti grandi (edifici, alberi) si disegnano con le tile: la base in `decor`, la parte alta in `above`.

### 8.3 Livelli di oggetti
Quattro livelli, con questi nomi esatti. Il **tipo** di un oggetto (in Tiled si chiama *Classe*) decide cosa fa il gioco.

| Livello | Tipi ammessi |
|---|---|
| `collisions` | rettangoli senza tipo |
| `spawn` | `player`, `npc`, `point` |
| `interactive` | `activity`, `terminal`, `wardrobe`, `sign`, `door`, `exit`, `varco` |
| `objects` | `breakable`, `anim`, `fx`, `gate`, `leaf`, `seat` |

Le coordinate dei **punti** sono quelle del punto; per i personaggi il punto indica **i piedi**.

**`collisions`.** Rettangoli che bloccano giocatore e NPC: muri, edifici, acqua, recinti, mobili. Coprono solo la base degli oggetti alti, così il giocatore può passare dietro chiome e tetti. Il nome è libero; `pond` indica un laghetto (gli NPC che passeggiano ci vanno a guardare l'acqua).

**`spawn`.**
| Tipo | Identificativo | Significato |
|---|---|---|
| `player` | proprietà **`id`** (string); il nome dell'oggetto si mette uguale, per leggerlo in Tiled | dove compare il giocatore. **`default` è obbligatorio in ogni mappa**: è il punto usato quando non ne viene indicato un altro (`?map=`), e da lì `check_map.py` controlla che tutto sia raggiungibile. `varco` = arrivo da un altro villaggio, davanti al Varco. `from_<mappa>` = arrivo da un interno, davanti alla porta (es. `from_house_wh_password`). `bed` = inizio di una partita nuova, in `house_wh_home` |
| `npc` | nome dell'oggetto | personaggio con dialogo. Il nome compare nel dialogo ed è la chiave salvata di "ci hai già parlato": **non rinominare** un NPC esistente |
| `point` | nome dell'oggetto | punto di riferimento usato dal codice. Oggi nessuno |

**Proprietà degli NPC:**
| Proprietà | Obbligatoria | Significato |
|---|---|---|
| `sprite` | sì | personaggio in `CHARACTERS` (`assets.config.js`); la versione 48 o 32 la sceglie il gioco da `charScale`; il volto del dialogo viene dallo stesso personaggio |
| `lines` | sì | battute, separate da `|` |
| `gender` | sì | `m` o `f`, per accordare i testi |
| `story` | no | `true` = NPC della storia: **non si può colpire** |
| `hp` | se non è `story` | colpi necessari per sconfiggerlo |
| `angry` | no | battute dopo essere stato colpito |
| `tasks` | no | battute mentre si fanno le sfide del villaggio |
| `done` | no | battute dopo che il giocatore ha fatto tutte le sfide del villaggio |
| `wander` | no | raggio in pixel entro cui gira attorno al punto (0 o assente = resta lì). Per chi va in giro per il villaggio: 500–1700 |
| `sit` | no | `true` = sta sempre seduto nel `seat` più vicino, entro 3 tile; `false` = con `wander`, gira e non si siede mai (es. le infermiere dell'ospedale) |
| `dir` | no | da che parte guarda all'inizio e, se resta fermo, di solito: `up`, `down`, `left`, `right` |
| `label` | no | nome mostrato al posto del nome dell'oggetto (es. `coda_club_1` → «Lia») |
| `tip` | no | consiglio mostrato quando viene sconfitto |
| `emote` | no | fumetto che mostra ogni tanto, tra quelli di `EMOTES` in `animations.config.js` (es. `music` per chi suona) |
| `dance` | no | `true` = balla sul posto, girandosi a tempo; senza `wander` (es. chi sta sulla pista del New Club) |

**Come si comportano** (`src/logic/npclife.js` decide, `src/scenes/npcs.js` li muove, durate in `NPC` di `game.config.js`): ognuno ha un carattere ricavato dal nome (passo, voglia di camminare, di parlare, di guardare il telefono, curiosità). Chi ha `wander` sceglie mete sempre diverse, preferendo cartelli, laghetti (`pond`) e alberi (`tree`), e ci va tagliando le curve e fermandosi ogni tanto; tutti si guardano attorno, usano il telefono, leggono, si siedono (`seat`), chiacchierano con chi è vicino (fumetto con i puntini), si voltano verso il giocatore, si spostano se li si spinge e scappano se colpiti. Chiacchierando a volte mostrano un cuore o una goccia; chi è seduto senza libro può addormentarsi («Zz»). Con l'allarme di Red Hat (§6.7) smettono quello che fanno e corrono con il «!» finché non finisce. Non si fermano entro 2 tile da porte, passaggi, attività e punti di arrivo. Il codice non contiene posizioni: basta mettere l'NPC nella mappa.

**Due NPC uguali non stanno mai nello stesso villaggio**, interni compresi (lo controlla `npm test`): ogni `sprite` una volta sola. Un aspetto nuovo è una riga in `tools/gen_characters.py`.

Sono NPC della storia (`story = true`) Mirtilla, Ghost, chi guida un villaggio (il suo nome è in `STORY.host`: non rinominarlo), gli NPC che avviano un'attività e quelli citati dalle specifiche.

**`interactive`.** Tutti gli oggetti hanno la proprietà obbligatoria **`id`** (string), unica nella mappa. Gli oggetti che si usano con il tasto azione sono **punti**; quelli che si attraversano camminando sono **rettangoli**.
| Tipo | Forma | `id` | Altre proprietà | Significato |
|---|---|---|---|---|
| `activity` | punto | id dell'attività (§1) | — | avvia l'attività con il tasto azione vicino al punto |
| `terminal` | punto | `terminal` | — | terminale della SQL injection |
| `wardrobe` | punto | `wardrobe` | — | armadio per cambiare aspetto |
| `varco` | punto, davanti alla macchina | `varco` | — | il Varco. Uno per villaggio, nella mappa scritta in `STORY.varco`, con lo spawn `varco` lì davanti (lo controlla `npm test`) |
| `sign` | punto, alla base del cartello | libero | `text` (in italiano) | cartello: il tasto azione vicino al punto mostra il testo |
| `door` | rettangolo | libero | `targetMap` (mappa), `targetSpawn` (`id` dello spawn di arrivo) | ingresso di un edificio. Il rettangolo coincide con la **porta disegnata** (centro e larghezza), con la base sul bordo del muro: si entra andando verso l'alto lì davanti, con mezza tile di margine ai lati e sotto (`DOOR_SLACK`). Può stare sopra la collisione della facciata: il gioco apre lì un varco (`openDoors` in `src/logic/tiled.js`). Con `activity` (facoltativa, id di un'attività; es. la centrale di Malware Groove) entrando parte subito l'attività, senza mostrare l'interno; all'uscita il giocatore è fuori, nello spawn `from_<targetMap>`, e la porta resta chiusa per `DOOR_PAUSE_MS` (12 s). L'interno resta come riserva se l'attività va in errore, e contiene l'oggetto `activity` per i segnaposto |
| `exit` | rettangolo | libero | `targetMap`, `targetSpawn` | uscita di un interno. Andando verso il basso si esce anche accanto, fino a una tile ai lati (`EXIT_SLACK`), pure camminando contro il muro. Con tocca e vai si esce solo se si tocca l'uscita |

Ogni id di attività compare **una volta sola** in tutte le mappe.

**`objects`.**
| Tipo | Forma | Proprietà | Significato |
|---|---|---|---|
| `breakable` | rettangolo (area delle tile) | `hp`, `layers`, `tx`, `ty`, `tw`, `th`, `cx`, `cy`, `cw`, `ch` | si rompe dopo `hp` colpi: cancella le tile del rettangolo `tx, ty, tw, th` (in tile) dai livelli in `layers` (es. `decor,above`) e toglie la collisione `cx, cy, cw, ch` (in px; `cw` = 0 se non blocca). **Solo vegetazione:** alberi, cespugli e simili. Mai edifici, veicoli o altri oggetti. Un albero (`th` maggiore di 1) ha la chioma in `above` e la base, solo l'ultima riga, in `decor`: le altre tile del rettangolo sono di altri oggetti e restano. Nome `tree` = albero (gli NPC ci si riposano sotto) |
| `anim` | rettangolo (area delle tile) | `kind` | oggetto animato: `turbine` (pala eolica), `fountain` (fontana), `flag` (bandiera), `windmill` (mulino), `campfire` (falò), `brazier` (fiamma di un braciere); i tipi sono in `MAP_ANIMS` di `animations.config.js`. Nella mappa il pezzo si disegna fermo, con le tile, come sempre: il gioco le nasconde e mette al loro posto il disegno animato (`src/scenes/objects.js`). Senza l'immagine, o con *riduci movimento*, resta fermo. Quattro tipi (`TILE_ANIMS`) non hanno bisogno di immagini, perché il gioco copia le tile: `drone` (fluttua), `holo` e `neon` (ologrammi e insegne: i colori accesi si attenuano e tornano pieni, piano; livelli `decor`, `walls`, `furniture`, `above`) e `dancefloor` (come `neon`, ma sul livello `floor`: piastrelle della pista da ballo). Il rettangolo copre tile intere |
| `fx` | rettangolo | `kind` | effetto in un'area: `sparkle` = scintille sull'acqua; `pigeons` e `crows` = uccelli sparsi sulle tile libere, che volano via tutti insieme se il giocatore si avvicina e tornano quando è lontano (`FX` in `animations.config.js`, `src/logic/birds.js`, `src/scenes/birds.js`) |
| `gate` | rettangolo (area delle tile) | `layers` oppure `kind` | con `layers`, cancello: chiuso, le tile del rettangolo nei livelli in `layers` si vedono e bloccano; aperto, spariscono. Oggi solo quello di Trevor, chiuso durante `blackhat:tasks` (`gateClosed` in `src/scenes/story.js`). Con `kind` = `barrier`, sbarra: si alza quando qualcuno è vicino (`GATE_REACH`), da una parte o dall'altra, e poi si riabbassa. Il rettangolo è grande come il disegno animato (5 × 5 tile, base della sbarra in basso a sinistra); dentro ci sta una sola collisione, il braccio. Oggi quella del parcheggio del Centro Password |
| `leaf` | rettangolo in px, grande esattamente quanto le ante disegnate | `door` (`id` di una `door` o di un'`activity`), `slide` | ante di una porta: scorrono quando si entra (o quando l'attività comincia, se l'edificio non ha un interno) e si richiudono. `slide`: `both` (due ante, il valore se manca), `left` o `right` (un'anta sola, da che parte va). Una porta può avere più `leaf`. Non servono immagini: il gioco copia le tile (`src/scenes/doors.js`). Gli ingressi già aperti non ne hanno bisogno. Un'`activity` con le ante si avvia anche da davanti a ognuna delle sue porte |
| `seat` | punto (piedi di chi è seduto) | `dir` (`down`, `left`, `right`) | posto a sedere: gli NPC che passeggiano ci vanno, si siedono e spesso leggono (solo con `dir` = `down`); entrando nella mappa una parte dei posti è già occupata (`seated`, `sitRead` in `NPC` di `game.config.js`). Una panchina può avere più `seat`. Serve una tile libera accanto |

### 8.4 Come costruire un villaggio
- **Dimensioni:** libere. Le mappe grandi sono ammesse (Red Hat misura 140 × 120 tile), perché ci sono mappa completa e minimappa (§7.4); quindi la mappa deve leggersi anche vista dall'alto in piccolo: strade, piazze ed edifici delle attività riconoscibili. Interni di circa 12 × 9 tile.
- **Bordo:** almeno 2 tile non calpestabili e decorate, così non si vede mai il vuoto oltre la mappa. Le strade che arrivano al bordo sono sbarrate.
- **Disposizione:** un punto centrale riconoscibile (una piazza o un edificio principale) e il Varco, all'aperto o dentro un edificio, con lo spawn `varco` davanti e chi guida il villaggio nella stessa mappa.
- **Attività dentro gli edifici:** `door` verso un interno `house_…`; nell'interno l'oggetto `activity` (su un computer, un tavolo o accanto a un NPC) e un'`exit` che riporta davanti alla porta. Davanti a ogni porta c'è uno spawn `from_house_…` per il ritorno.
- **Leggibilità:** gli edifici delle attività si distinguono dalle case decorative e il percorso per raggiungerli si capisce a colpo d'occhio.
- **Vita:** almeno 4–5 NPC che girano per il villaggio (`wander`), con aspetti diversi e lontani dalle porte, e un cartello con il nome del villaggio e cosa serve per completarlo.
- **Pack:** pack principale e pezzi di altri pack secondo il §7.3.

### 8.5 Controlli dopo ogni modifica a una mappa
1. `python3 tools/check_map.py` (tutte le mappe di `maps/`, oppure i file indicati). Controlla:
   - tile da 48 e tileset incorporati;
   - nomi dei livelli ammessi;
   - ogni tileset presente in `assets.config.js`;
   - `charScale` uguale a 32 o 48;
   - `village` coerente con il nome della mappa;
   - `id` presenti e unici in `interactive`;
   - ogni `door` ed `exit` punta a una mappa e a uno spawn esistenti;
   - ogni attività in una sola mappa;
   - nessuno spawn dentro una collisione;
   - spawn `default` presente, e da lì tutti gli spawn, le porte, le uscite e i uscite raggiungibili a piedi.
2. `npm test` in `game/`: tipi e proprietà degli oggetti ammessi, traduzione inglese di ogni testo della mappa, file degli asset presenti.
3. Prova nel gioco, da PC e in modalità touch: movimento, collisioni, ingresso e uscita dagli edifici, avvio delle attività, passaggio tra villaggi, proporzioni del personaggio accanto a porte, veicoli e oggetti.

### 8.6 Provare una mappa prima che esista il gioco (facoltativo)
Chi disegna una mappa prima che il motore sia pronto può farsi un'anteprima navigabile. **Non fa parte della repository:** `tools/preview/` è nel `.gitignore`, anche perché contiene uno sprite del pack. Serve una pagina Phaser minima:
- `tools/preview/index.html`: un `<script>` con Phaser (copia di `game/vendor/phaser.min.js`) e `preview.js` come modulo; facoltativi quattro pulsanti di direzione per provarla da smartphone.
- `tools/preview/player.png`: un personaggio Modern Exteriors 48 × 96 copiato dal pack.
- `tools/preview/preview.js`, una sola scena:
  - legge `?map=<nome>` dall'URL;
  - nel `preload` carica `../../maps/<nome>.tmj` con `load.tilemapTiledJSON`. Quando il JSON è arrivato (evento `filecomplete-tilemapJSON-<chiave>`), carica ogni tileset dell'elenco `tilesets` da `../../assets/tilesets/<nome del tileset>.png`, con il nome del tileset come chiave;
  - nel `create` crea ogni livello di tile con la profondità del §8.2, una zona statica di Arcade per ogni rettangolo del livello `collisions`, e il giocatore nello spawn `default` con origine `(0.5, 1)`, corpo ai piedi e collisione con le zone. Imposta i limiti di mondo e camera alla mappa e fa seguire il giocatore dalla camera;
  - nell'`update` muove il giocatore con frecce o WASD a 4 tile/s. Un tasto (es. C) che attiva il debug di Arcade mostra le collisioni.
- Configurazione di Phaser identica al gioco (§7.1). Per confrontare un'altra visuale si può leggere `?res=<larghezza>x<altezza>` e usarla al posto di 1280 × 720.
- Per avviarla: dalla radice `python3 -m http.server 8000`, poi http://localhost:8000/tools/preview/?map=redhat.

---

## 9. Pubblicazione su Vercel

Il progetto Vercel `cyberquest` è collegato alla repository GitHub: **ogni unione a `main` pubblica da sola il gioco** su https://cyberquest-ten-mu.vercel.app. Vercel non esegue i test: i controlli del §10 si fanno **prima** di unire. Claude Code non unisce a `main` e non pubblica mai, a meno che non glielo si chieda.

**Ogni pubblicazione:**
1. Nella pull request passano i controlli del §10. Vercel ci mette un link di anteprima, che apre solo chi ha accesso al progetto Vercel: usalo per ciò che si vede solo online (maiuscole e minuscole nei nomi dei file, chatbot).
2. Se la pull request cambia `.vercelignore` o aggiunge cartelle, controlla cosa verrebbe caricato, senza caricare nulla: `vercel deploy --dry`. Devono esserci `game/`, `api/`, `assets/` e `maps/` (solo i `.tmj`); non devono esserci `docs/`, `tools/`, i test, i `.tmx`, i `.tsx`, `maps/varianti/`, i pack originali e i file `.env`.
3. Unisci a `main`: dopo circa un minuto la versione nuova è online.
4. Apri il link e prova il gioco da computer e da smartphone, almeno una volta alla settimana e prima di ogni incontro con la docente.

**Se online c'è un problema:** il responsabile della pubblicazione rimette la versione precedente da Vercel (*Deployments → Instant Rollback*) e avvisa il gruppo. Dopo un ripristino le unioni a `main` non vanno più online da sole: corretto il problema, va promossa a mano la versione nuova (*Promote to Production*).

**Una volta sola** (responsabile della pubblicazione):
1. Installa lo strumento di Vercel (versione 54.17.2 o successiva, necessaria per `--dry`) e accedi: `npm install -g vercel`, poi `vercel login`.
2. Dalla radice collega la cartella al progetto: `vercel link`. Se aggiunge una riga a `.gitignore`, toglila: `.vercel/` c'è già.
3. Attiva la chat con Ada: i passaggi sono in `docs/chatbot_ada.md`, §9.

---

## 10. Prima di chiedere l'unione di un branch

- `npm test` e `python3 tools/check_map.py` passano.
- Il gioco si avvia senza errori in console.
- Hai provato la tua parte da computer e in modalità touch.
- Testi presenti in italiano e inglese.
- Nessun percorso di asset, frame, coordinata o testo scritto nel codice.
- Nessun pack originale o segreto nel commit.
- Se hai aggiunto o cambiato una mappa o un asset: i file sono nel branch, `assets.config.js` e `CREDITS.md` aggiornati (§6.1).
- Se hai usato pezzi ingranditi, ridotti o di un pack diverso dal principale: approvati dal gruppo, con l'immagine accanto al personaggio nella pull request (§7.3).
- Se hai cambiato una mappa generata da uno script: atlante e mappa aggiornati insieme (§8.1).
- Se hai cambiato una regola o aggiunto un tipo, una proprietà o un campo del salvataggio, hai aggiornato questo file.

---

## 11. Punti ancora da definire

- Id dell'analisi dei log di Red Hat: arriverà con la specifica.
- Asset pack definitivo: nomi dei tileset e dei personaggi in `assets.config.js`; conferma del pack principale di White Hat, Black Hat e Malware Groove (§7.2).
- Character Generator di LimeZu: è un prodotto separato (nel progetto ci sono solo gli add-on) e serve per esportare i personaggi a 48 e a 32.
- Velocità del personaggio nelle mappe a 32: uguale in tile al secondo (stessi tempi di percorrenza) oppure ridotta in proporzione. Da decidere dopo una prova.
- Licenze: verificare per ogni pack acquistato se un solo acquisto permette di condividere i file tra i membri del gruppo tramite la cartella condivisa. Se la licenza non è chiara, chiedere all'autore o far acquistare il pack a ciascun membro. Per Green Apocalypse e Cyberpunk City nel progetto manca il file di licenza: va recuperato. L'eccezione dei tileset di Red Hat in Git (§6.1) va confermata con le licenze: Modern Exteriors vieta di distribuire gli asset e `redhat_props.png` contiene anche pezzi di Green Apocalypse e Cyberpunk City. Dal 2026-12-29 la repository è pubblica con gli asset usati dal gioco, come eccezione temporanea decisa da valx: le licenze vanno verificate prima possibile.
- Nomi nella tabella dei ruoli (§2.1).
- Chat con Ada: manca l'attivazione su Vercel e la prova con il modello vero (`docs/chatbot_ada.md`, §9). Gemini non ammette app usate da minorenni: se il pubblico cambia, va cambiato il modello.
