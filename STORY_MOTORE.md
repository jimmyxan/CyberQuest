# STORY – Diario del motore di gioco

Diario delle modifiche al motore (`game/`) e a ciò che gli serve: mappe nel gioco, configurazione, linee guida. Una voce per ogni modifica, la più recente in fondo. Formato: data, cosa, file, controlli, cosa resta aperto.

La copia di lavoro di valx **non è un clone Git**: dal 2026-12-25 il motore è anche su GitHub. Le voci segnalano quando una modifica riguarda anche la repository.

---

## Base (2026-12-09)

Stato del motore all'inizio del diario.

- **Tecnologia:** Phaser 3.80.1 come script classico, moduli ES, nessuna build. Una sola scena (`src/scenes/WorldScene.js`) per tutte le mappe, ricaricata al cambio di mappa sotto una dissolvenza.
- **Avvio:** lingua, nickname, poi la mappa del villaggio corrente. Parametri di debug `?reset`, `?lang=`, `?map=`, `?debug` (CLAUDE.md §6.9).
- **Movimento:** frecce/WASD, Shift per correre, comandi touch; collisioni dal livello `collisions`; porte, uscite e passaggi tra villaggi dal livello `interactive`.
- **Combattimento:** colpi a NPC non di storia e alla vegetazione `breakable` (`src/logic/combat.js`).
- **Telefono:** Enciclopedia, notifiche con banner, impostazioni (`src/ui/phone.js`); armadio (`src/ui/wardrobe.js`).
- **Salvataggio:** `cyberquest_save` nel localStorage, con versione e migrazioni (`src/logic/save.js`).
- **Minigiochi:** registro `MINIGAMES` vuoto in `src/minigames/index.js`; il motore gestisce salvataggio, Enciclopedia, notifiche ed errori.
- **Mappe nel gioco:** `redhat` e l'interno `house_rh_cyberlab`.
- **Test:** `npm test` in `game/`, senza pacchetti.

---

## 2026-12-11 – Minimappa e mappa intera
- **Cosa:** minimappa sempre visibile in alto a sinistra che segue il giocatore. Dimensione piccola, media o grande, oppure disattivata, dalle impostazioni del telefono. Il tasto M (o un tocco sulla minimappa, o l'app Mappa del telefono) apre la mappa intera, con zoom (+ e −, rotella, due dita) e spostamento (frecce, WASD, trascinamento). Segnaposto delle attività: rombo giallo "!" = da fare, cerchio verde "✓" = fatta, anche sulle porte degli edifici con attività dentro.
- **Come:** la mappa si disegna una volta su un canvas ridotto (16 px per tile, da tileset rimpiccioliti prima: circa 50 ms invece di 750 ms); a ogni frame se ne copia una parte.
- **File:** `src/ui/minimap.js`, `src/logic/minimap.js` (segnaposto e conti della vista, senza DOM), `src/ui/phone.js`, `src/ui/input.js`, `src/logic/save.js` (campo `minimap`), `src/config/game.config.js` (`MINIMAP`, tasti), `index.html`, `src/data/it.js`, `en.js`; test `tests/minimap.test.js`, `tests/save.test.js`.
- **CLAUDE.md locale:** §6.5 (campo `minimap`), §6.7 (tasto M, minimappa, mappa intera), §7.4, §8.4; tolto il punto della minimappa dal §11.
- **Controlli:** test nel browser con tutte le dimensioni, disattivata, touch a 844 × 390 e 568 × 320, vegetazione rotta ridisegnata, interno, pinch. Circa 115–150 fps.

## 2026-12-11 – White Hat, Black Hat e Malware Groove nel gioco
- **Cosa:** aggiunte le mappe `whitehat`, `blackhat`, `malwaregroove`, copiate da `main` con i loro tileset; testi delle mappe tradotti in inglese.
- **File:** `maps/` (`.tmj`, `.tmx`, `tilesets/*.tsx`), `src/config/assets.config.js` (`MAPS`, tileset, nomi provvisori dei personaggi), `src/data/maptext.en.js`; atlanti in `assets/tilesets/` (`whitehat_props`, `blackhat_props`, `malwaregroove_props`). L'atlante di Malware Groove è stato rigenerato: la mappa generata è identica a quella di `main`.

## 2026-12-11 – Passaggi tra i villaggi, NPC spenti, indicatore e dialoghi
- **Passaggi:** la fine della strada a destra porta al villaggio successivo, quella a sinistra al precedente. Nuovi `portal`: White Hat → Black Hat (`portal_blackhat`, collisione di sbarramento ridotta), Malware Groove → Black Hat (con spawn `entrance` spostato), Red Hat → Malware Groove. Per ora sono sempre aperti: `FREE_TRAVEL = true` in `game.config.js`.
- **NPC:** nascosti tutti, Mirtilla compresa: `SHOW_NPCS = false`.
- **Indicatore del giocatore** nella mappa: freccia bianca in un cerchio magenta, colore assente dalle mappe.
- **Dialoghi:** riquadro dentro l'area di gioco, non sulle bande nere (variabile CSS `--band` in `index.html`).
- **Mappe modificate** (`.tmj` e `.tmx`): `whitehat`, `malwaregroove`, `redhat`. **Diverse da GitHub.**
- **Controlli:** percorso completo White Hat → Black Hat → Malware Groove → Red Hat e ritorno, nessun errore.

## 2026-12-11 – Altezza della visuale per villaggio
- **Cosa:** nuova proprietà di mappa `viewHeight`. Al cambio di mappa la scena cambia la risoluzione interna con `scale.setGameSize`, in 16:9; lo zoom della camera resta 1. White Hat e Red Hat 720 (1280 × 720), Black Hat e Malware Groove 540 (960 × 540). Se manca vale 720.
- **File:** `src/scenes/WorldScene.js`, `src/config/game.config.js`; proprietà aggiunta a `maps/{whitehat,blackhat,malwaregroove,redhat}` (`.tmj` e `.tmx`, ora **tutte e quattro diverse da GitHub**).
- **CLAUDE.md locale:** §7.1 e §8.1.
- **Da ricordare:** gli interni di Black Hat e Malware Groove, quando esisteranno, vogliono anche loro `viewHeight` 540.
- **Controlli:** tutti i passaggi tra villaggi e l'interno di Red Hat; la camera torna a 1280 × 720 uscendo dai villaggi a 540.

## 2026-12-11 – Guida per i minigiochi e controllo di allineamento (GitHub, PR #9, unita)
- **Cosa:** `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md` nella radice: regole per scrivere un minigioco in `game/src/minigames/<id>/` senza toccare il motore, contratto `play({ lang, done, nick }) → Promise<boolean>`, modello da copiare, pagina `prova.html` con controlli automatici, verifiche, modello di `MANUALE.md` per ogni attività, passi per l'integrazione. Nel `CLAUDE.md`: rimando alla guida e sezione *Prima di iniziare: allineati a GitHub*. Rimando anche nel `README.md`; guida esclusa nel `.vercelignore`.
- **File locali:** stessa guida, stesse righe nel `CLAUDE.md`, `.vercelignore`.
- **Controlli:** modello estratto dalla guida e provato nella pagina di prova (tutte le prove ✓; sei varianti rotte apposta, ognuna segnalata) e dentro il motore (completamento salvato, Esc, tasti che non arrivano al gioco, tutorial saltabile).
- **Aperto:** id provvisori di Malware Groove e Red Hat scelti nella guida (`mg_*`, `rh_logs`, `rh_incident`), da confermare.

## 2026-12-11 – Onda radar nella minimappa di Red Hat
- **Cosa:** ogni 2,5 s un cerchio verde con scia parte dall'indicatore del giocatore e si allarga fino agli angoli della minimappa in 1,8 s, attenuandosi. Solo estetica, solo nelle mappe con `village = redhat` (anche gli interni), solo nella minimappa.
- **File:** `src/ui/minimap.js` (`drawSonar`, `village` della mappa), `src/config/game.config.js` (`MINIMAP.sonar`: villaggio, intervallo, durata).
- **Controlli:** la minimappa cambia solo in Red Hat e nel suo interno, ferma negli altri villaggi; nessun errore, circa 160 fps.

## 2026-12-11 – Sbarra di White Hat, passaggi in mappa e minimappa, ingresso di Malware Groove
- **Sbarra:** nuovo tipo di oggetto `gate` (livello `objects`, proprietà `portal` e `layers`): le tile del rettangolo restano finché il `portal` collegato è chiuso, poi si cancellano. In White Hat copre il braccio della sbarra verso Black Hat (`above`, 114–115 × 45–47): resta la base, che sembra una sbarra alzata. Si apre al caricamento della mappa e anche durante il gioco, a ogni attività completata (caso di `wh_2fa`, che si completa dal telefono restando all'aperto). Segue lo stesso stato del passaggio: con `FREE_TRAVEL = true` è sempre aperta.
- **Passaggi in mappa:** i `portal` sono segnati con un quadrato azzurro e la freccia verso il bordo da cui si esce; nella mappa intera sempre, con il nome del villaggio, nella minimappa solo entro 14 tile (`MINIMAP.portalNear`). Voce nuova nella legenda della mappa intera.
- **Malware Groove, ingresso ovest:** la strada prosegue fino al bordo (righe 30–31); tolti le felci e la chioma della palma sul bordo (il tronco è diventato felci); laghetto spostato da 10–11 × 30–31 a 9–10 × 27–28, con la sua collisione `pond` e le scintille; `portal_blackhat` portato al bordo (x 0), spawn `entrance` a 3,5 × 31,5; muro ovest diviso in due per lasciare libera la strada; cartello `sign_to_blackhat` sul segnale stradale dell'incrocio ("← Black Hat, il villaggio precedente").
- **File:** `src/scenes/WorldScene.js` (`gate`, `portalClosed`, `updateGates`, `clearTiles` condiviso con la vegetazione), `src/logic/minimap.js` (`portalMarkers`), `src/ui/minimap.js`, `src/config/game.config.js`, `src/data/it.js`, `en.js`, `maptext.en.js`, `index.html` (legenda), `tests/maps.test.js` (tipo `gate`, `portal` esistente), `tests/minimap.test.js`; mappe `whitehat` e `malwaregroove` (`.tmj` e `.tmx`, controllate uguali). CLAUDE.md locale: §6.7, §8.3.
- **Controlli:** `npm test` 35 su 36 (solo il difetto già noto di `redhat`), `check_map.py` come prima. Nel browser, con `FREE_TRAVEL` spento solo nella prova: sbarra chiusa con `wh_2fa` da fare; completandola sulla mappa il braccio sparisce subito; il passaggio porta a Black Hat; a Malware Groove la strada a ovest riporta a Black Hat; segnalino in minimappa all'ingresso e non da lontano. Nessun errore in console.
- **Aperto:** la base della sbarra ha una collisione nella corsia bassa della strada (c'era già). Black Hat: paletti rossi all'uscita non collegati, si può fare con un altro `gate`.

## 2026-12-12 – Attività `rh_packets` (analisi dei pacchetti, Red Hat)
- **Cosa:** primo minigioco, scritto secondo `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md` a partire dal mockup `docs/mockup/rh_packets.html` e dalla specifica `docs/redhat_analisi_pacchetti.md`. PacketScope (stile Wireshark) con elenco, dettagli, byte, filtri, menu contestuale, preferenze TLS, *Segui flusso*; guida di Ada in 5 passi; rapporto finale. Grafica nello stile del gioco (palette scura, cornice del telefono), non il grigio del mockup.
- **File:** solo `game/src/minigames/rh_packets/` (`index.js`, `logic.js`, `capture.js`, `texts.js`, `style.css`, `logic.test.js`, `prova.html`, `MANUALE.md`). Motore, `index.html` e mappe non toccati.
- **Controlli:** `node --test` 17 su 17; nella pagina di prova tutte le prove della guida §5 (italiano, inglese, Esci, Esc, errori, già completata, solo tastiera, 844 × 390, clic veloci), tutti i controlli ✓.
- **Aperto:** non ancora registrata in `MINIGAMES` né in `ACTIVITIES.redhat`, nessun oggetto nella mappa (dipende dalla decisione sulla mappa di Red Hat, CLAUDE.md §11); mai provata su smartphone vero; passo 3 forse da semplificare.

## 2026-12-12 – Allarme di Red Hat e attività `rh_incident`
- **Cosa:** nuova attività `rh_incident` (risposta a un attacco al server `web-07` di Hostaria Srl, console Bastione): 5 passi guidati da Ada (proteggi, trova l'intruso, isola, scegli il backup, ricostruisci) con esche, spiegazioni e rapporto. È un evento a tempo: completata `rh_packets` parte l'**allarme** sulla mappa (bordo rosso che pulsa ogni 1,2 s, countdown di 10:00 in alto, notifica, battute di Ada). Il countdown continua dentro l'attività; ogni errore toglie 15 s; a zero il tempo supplementare (countdown negativo). Completata `rh_incident`, l'allarme si spegne con il toast «Allarme rientrato».
- **File nuovi:** `game/src/minigames/rh_incident/` (come `rh_packets`, più `data.js`), `src/logic/alarm.js` (countdown puro), `src/ui/alarm.js` (sirena, countdown, avvio e spegnimento), `tests/alarm.test.js`.
- **File cambiati:** `src/config/game.config.js` (`ALARM`), `src/minigames/index.js` (`rh_packets` e `rh_incident` in `MINIGAMES`; a `rh_incident` passa `timer`), `src/logic/progress.js` (`ACTIVITIES.redhat = ['rh_packets', 'rh_incident']`), `src/scenes/WorldScene.js` (entrando a Red Hat l'allarme riparte se serve), `src/main.js` (`?alarm`), `index.html` (`#alarm`, `#countdown`, `#alarm-live`; titolo della mappa e avvisi più in basso con l'allarme), `src/data/it.js` ed `en.js` (`act.*`, `ency.*` delle due attività, `notif.alarm.rh_incident`, `alarm.*`).
- **Mappe (solo oggetti):** `house_rh_cyberlab`, punto `activity` `rh_packets` davanti al computer in alto a destra (576, 112); `redhat`, punto `activity` `rh_incident` davanti all'edificio dei generatori a est (5424, 3300), il «deposito server». Aggiornati `.tmx` e `.tmj`. Posizioni provvisorie finché non si decide la mappa di Red Hat (CLAUDE.md §11).
- **Nessun campo nuovo nel salvataggio:** l'allarme vive solo in memoria; dopo una ricarica riparte da 10:00 alla prima mappa di Red Hat.
- **Documenti:** CLAUDE.md §1 (id di Red Hat), §5 e `.vercelignore` (escluse `prova.html`, `MANUALE.md` e i test dei minigiochi), §6.7 (allarme), §6.9 (`?alarm`), §11; LEGGIMI §3 (parametro facoltativo `timer`).
- **Controlli:** `npm test` 67 su 68 (resta solo il cartello di `redhat`, già presente prima); `check_map.py` invariato; pagina di prova di `rh_incident` con tutte le prove della guida §5; nel gioco: allarme dopo `rh_packets`, countdown che continua dentro l'attività, −15 s anche sulla mappa, Esci a metà, completamento (sirena spenta, salvataggio, Enciclopedia), ricarica, tempo supplementare, `?alarm`.
- **TODO (danno economico):** contatore in euro accanto al countdown (minuti dall'allarme × costo al minuto del fermo per Hostaria), con il totale nel rapporto. Segnaposto `// TODO(danno economico)` in `rh_incident/logic.js`.
- **Aperto:** mai provato su smartphone vero; nomi (Hostaria Srl, Bastione) da approvare dal gruppo; `rh_packets` completata nel gioco solo con `completeActivity` (il percorso completo è provato nella pagina di prova).

## 2026-12-13 – CSS del telefono limitato al telefono
- **Cosa:** nel gioco `rh_packets` era inutilizzabile: elenco dei pacchetti fuori schermo in alto, barra dei filtri e pulsanti invisibili, tutto in maiuscolo. Causa: le regole del telefono in `index.html` usavano classi globali (`.app`, `.row`, `.card`…), che valevano anche dentro i minigiochi (anche loro hanno un `.app`). `align-items: center` di `.app` centrava lo strumento, più alto dello schermo. Nella pagina di prova il difetto non c'era, perché quelle regole lì non ci sono.
- **File:** `index.html`: regole di `.app`, `.apps`, `.row`, `.notif`, `.pill`, `.list`, `.empty`, `.entry`, `.settings`, `.choices` precedute da `#phone`; regole di `.card` precedute da `.modal`.
- **Controlli:** `npm test` 67 su 68 (lo stesso fallimento di prima); nel gioco `rh_packets` e `rh_incident` occupano lo schermo intero; telefono e finestra del nickname uguali a prima.
- **Aperto:** altre classi generiche globali (`.muted`, `.grow`, `.modal`) possono ancora finire dentro un minigioco che usa lo stesso nome.

## 2026-12-13 – Testo di `rh_packets` più grande
- **Cosa:** testo troppo piccolo: ingrandito di circa il 15% (base 14 → 16 px, elenco e dettagli 12,5 → 14,5 px, byte 12 → 14 px, guida di Ada 13 → 15 px); righe dell'elenco 24 → 28 px, colonne e guida (320 → 360 px) allargate in proporzione.
- **File:** `game/src/minigames/rh_packets/style.css`.
- **Controlli:** test di `rh_packets` passati; pagina di prova a 1280 × 720 e 844 × 390, tutto visibile.
- **Aperto:** con il testo più grande la colonna Info mostra meno caratteri (il resto si legge nei dettagli).

## 2026-12-13 – `rh_incident`: testo più grande, piano trascinabile, spiegazione dei comandi
- **Cosa:** testo ingrandito come in `rh_packets` (base 14 → 16 px, terminale 12,5 → 14,5 px, guida 320 → 360 px). Nel piano di ricostruzione le schede si trascinano una sopra l'altra e si scambiano (eventi pointer: mouse e tocco), con ▲ ▼ per la tastiera; dopo un ordine sbagliato non serve più rimetterle a mano. Nel terminale un pulsante **i** accanto a ogni comando spiega cosa fa e a cosa serve, per chi non conosce Linux.
- **File:** `game/src/minigames/rh_incident/` (`index.js`, `style.css`, `texts.js` con `term.info`, `restore.up`, `restore.down`, `MANUALE.md`).
- **Controlli:** test dell'attività 11 su 11; pagina di prova a 1280 × 720 e 844 × 390: spiegazioni dei comandi, trascinamento con il mouse, ▲ ▼, piano eseguito fino in fondo.
- **Aperto:** trascinamento mai provato con il dito su uno smartphone vero.

## 2026-12-13 – Allarme ritardato, percorso fucsia, avvio automatico di `rh_incident`
- **Cosa:** l'allarme parte `ALARM.delaySeconds` (20) secondi dopo `rh_packets`, non subito; se allo scadere c'è una finestra aperta, appena si chiude. Entrare in una mappa di Red Hat durante l'attesa non lo anticipa (prima l'uscita dal cyberlab lo faceva partire subito). Durante l'allarme minimappa e mappa intera mostrano in fucsia il percorso verso `rh_incident`, ricalcolato a ogni cambio di tile: A* a 4 direzioni sulle tile, strade del livello `path` a costo 1, altri terreni ×`offRoad` (5), ogni svolta +`turn` (4), tile toccate dalle collisioni bloccate; circa 1–2 ms a calcolo sulla mappa di Red Hat. Arrivati sul punto, `rh_incident` parte da sola (`ALARM.autoStart`); dopo Esc riparte solo allontanandosi e tornando.
- **File nuovi:** `src/logic/route.js` (griglia e percorso, puro), `tests/route.test.js` (anche dall'ingresso di Red Hat al deposito: raggiungibile, oltre l'80% su strada).
- **File cambiati:** `src/config/game.config.js` (`ALARM.delaySeconds`, `autoStart`, `route`), `src/ui/alarm.js` (ritardo, `alarmOn`), `src/ui/minimap.js` (meta e disegno del percorso), `src/scenes/WorldScene.js` (`checkAutoStart`), `CLAUDE.md` §6.7.
- **Controlli:** `npm test` 73 su 74 (resta il cartello di `redhat`); `check_map.py` invariato; nel gioco: allarme spento all'uscita dal cyberlab e acceso dopo 20 s, percorso su minimappa e mappa intera lungo i viali, avvio automatico sul punto, nessuna riapertura dopo Esc finché si resta lì, `?alarm` subito.
- **Aperto:** dentro il cyberlab il percorso non c'è (la meta è fuori; si vede appena si esce); `?alarm` salta il ritardo; nessuna voce «percorso» nella legenda della mappa intera.

## 2026-12-13 – Testo ancora più grande, percorso con curve morbide
- **Cosa:** testo di `rh_packets` e `rh_incident` ingrandito di un altro 12% circa (base 16 → 18 px); guida di Ada 380 px. In `rh_packets` colonne ristrette ai valori che contengono e tabella larga almeno 1320 px: la colonna Info mostra i testi interi (domande e risposte DNS) e l'elenco scorre in orizzontale se lo spazio non basta. Percorso dell'allarme: restano solo gli angoli, raccordati con archi (`arcTo`) di raggio fino a `ALARM.route.curve` (3) tile, invece di svolte a 90 gradi.
- **File:** `rh_packets/style.css`, `rh_incident/style.css`, `src/ui/minimap.js` (`drawRoute`), `src/config/game.config.js` (`ALARM.route.curve`).
- **Controlli:** test dei minigiochi 28 su 28, `npm test` 73 su 74 (il cartello di `redhat`); nel browser: curve morbide su minimappa e mappa intera, nessuna cella Info tagliata, terminale e guida di `rh_incident` leggibili a 1280 × 720.
- **Aperto:** in `rh_packets` a 1280 × 720 la parte destra di Info si legge scorrendo l'elenco in orizzontale.

## 2026-12-13 – Dialoghi e avvisi più grandi
- **Cosa:** più grandi il dialogo in basso (testo 18 → 22 px, nome 20 px, volto 104 px, larghezza fino a 1040 px), il suggerimento del tasto azione (20 px), gli avvisi in alto al centro (`toast`, 20 px, larghezza fino a 640 px) e i banner delle notifiche (17–28 px secondo lo schermo, prima 15–24). Su schermi bassi (≤ 500 px, smartphone in orizzontale) misure intermedie: testo del dialogo 18 px, volto 64 px.
- **File:** `index.html` (CSS).
- **Controlli:** `npm test` 73 su 74 (il cartello di `redhat`); nel gioco a 1280 × 720 e 844 × 390: dialogo di Ada, avviso «Allarme rientrato», banner «Nuova voce nell'Enciclopedia».
- **Aperto:** vale per tutto il gioco, non solo per Red Hat.

---

## 2026-12-23 – Minigiochi di GitHub collegati al gioco; attività di White Hat su GitHub
- **Cosa:** copiate da `main` e collegate `bh_phishing`, `bh_mitm`, `mg_ransomware`, `mg_worm` e la nuova `mg_botnet` (sostituisce quella locale). Copiate anche la mappa nuova di Malware Groove con il Tempio dei malware (`house_mg_podio`), la mappa aggiornata di Black Hat e gli interni `house_bh_mitm`, `house_bh_ssh`, `house_bh_sqli` e `house_bh_dos` (New Club, dalla PR #34).
- **`mg_ransomware`:** il desktop usa la foto di Windows XP di `mg_adware` (`ASSETS.wallpaper_adware`, passata come `wallpaper`). Riquadri della rete più bassi, così la finestra *Emergenza* sta in un computer senza scorrere.
- **`mg_worm`:** su computer la simulazione e il risultato stanno nello schermo senza scorrere (`style.css`): turno e *Avanza turno* affiancati, spiegazione accanto al titolo, schema del risultato a destra. Il registro dei turni mostra sempre l'ultimo (`index.js`). Misurata in ogni stato dei tre livelli a 1280 × 720 (IT, EN), 1366 × 768, 1440 × 900, 1920 × 1080. Smartphone invariato.
- **Motore:** *Aiuto* ora sta sempre accanto a *Esci* (`index.html`): in botnet e worm finiva vicino al titolo.
- **Mappe:** scelta di valx, vale la mappa di Malware Groove di GitHub; le aggiunte locali di terreno (strada a ovest, laghetto) non ci sono più. Aggiunti i punti `mg_adware`, `mg_ransomware`, `mg_botnet`, `mg_worm`, `bh_phishing`. L'ultimo sta davanti alla porta della Clinic finché manca l'interno; `bh_mitm` è nel Data Bar.
- **File:** `minigames/index.js`, `assets.config.js`, `progress.js`, `it.js`, `en.js`, `hints.js`, `maptext.en.js`, `api/_knowledge.mjs`, `index.html`, `CREDITS.md`, `CLAUDE.md` §1 e §11, LEGGIMI §1. Copie dei file sostituiti in `*.bak`.
- **Su GitHub:** `wh_password` (PR #30), `wh_crypto` (#31), `wh_protocols` (#32), `wh_2fa` (#33), unite. Unite anche `mg_adware` (#35, dalla copia locale, al posto della #20), `rh_packets` (#36), `rh_incident` (#37) e le correzioni di scorrimento di `mg_worm` (#38) e `mg_ransomware` (#39). Solo le cartelle delle attività: l'integrazione con il motore resta locale.
- **Aperto:** in `main` ci sono solo le attività, senza motore; `mg_trojan` è finita ma non collegata; da Malware Groove non si torna a Black Hat.

## 2026-12-23 – `bh_ssh` collegata al gioco
- **Cosa:** copiata da `main` (PR #40) l'attività SSH con attacco a dizionario; parte dalla postazione di Port22 (`house_bh_ssh`). Nome «Accesso SSH» e voce dell'Enciclopedia dal manuale. Su computer comandi e scoperte vanno a capo invece di scorrere in orizzontale (`style.css`, su GitHub con la PR #42).
- **File:** `minigames/index.js`, `it.js`, `en.js`, `hints.js`, `api/_knowledge.mjs`, `docs/blackhat_ssh.md`, `docs/STORY_BLACKHAT.md`, `minigames/bh_ssh/`.
- **Controlli:** `npm test` 278 su 279 (solo `mappa redhat`, già noto). Playwright nel gioco, fino alla fine: 1280 × 720 (IT), 1366 × 768 e 844 × 390 (EN); uscita con Esc, *Aiuto*, salvataggio ed Enciclopedia.

## 2026-12-23 – `bh_dos` collegata al gioco; analisi del motore
- **Cosa:** unita la PR #41 e copiata l'attività Denial of Service, una dimostrazione animata in 20 passi (scelta di claudio, confermata da valx). Parte dalla console del New Club (`house_bh_dos`). Aggiornate le battute di Nadia in inglese e i crediti del font Jersey.
- **Corretto (solo in locale):** `bh_dos` riprendeva il focus a ogni fotogramma: con la chat *Aiuto* aperta non si poteva scrivere ed Esc chiudeva l'attività (`bh_dos/index.js`, `update`).
- **File:** `minigames/index.js`, `it.js`, `en.js`, `maptext.en.js`, `hints.js`, `api/_knowledge.mjs`, `CREDITS.md`, `maps/house_bh_dos`, `tools/gen_blackhat_interiors.py`, `docs/STORY_BLACKHAT.md`, `minigames/bh_dos/`.
- **Controlli:** `npm test` 292 su 293 (solo `mappa redhat`, già noto). Playwright nel gioco: 1280 × 720 (IT) e 844 × 390 (EN), fino al salvataggio e all'Enciclopedia.
- **Analisi del motore, provata nel gioco (i primi tre su ripresa, rete e salvataggio corretti nella voce successiva; il resto in *#TODO*, sotto *Stato attuale*):**
  - la partita riprende dal primo villaggio non completato, non da dove si era: ricaricando da Red Hat ci si ritrova a Black Hat;
  - con `FREE_TRAVEL = false` il gioco si blocca a Black Hat: manca `bh_sqli`;
  - se una mappa non si carica (rete assente) lo schermo resta nero, senza avviso né *Riprova*; non c'è una schermata di caricamento;
  - se il salvataggio non riesce il giocatore non viene avvisato (`ctx.persist` ignora il risultato);
  - completato Red Hat arriva «il passaggio verso il villaggio successivo è aperto», ma non c'è un villaggio dopo; manca il finale;
  - la porta della Clinic non fa niente (circa 180 avvisi al secondo in console);
  - nessun oggetto `wardrobe` nelle mappe: l'armadio non si può aprire;
  - mancano: audio, schermata dei crediti, nuova partita dal gioco, avviso etico di Black Hat (`bhEthics` non è usato), la trama di `docs/TRAMA.md`;
  - `SHOW_NPCS = false` nasconde anche Sally, Nadia, Bruno e Iris; con gli NPC accesi non ci sono errori;
  - i cartelli di White Hat e Black Hat non citano tutte le sfide.

## 2026-12-23 – Ripresa della partita, rete assente, salvataggio non riuscito
- **Ripresa:** la partita riprende dall'ultima mappa e dall'ultimo punto di arrivo (nuovo campo `place`, con valore predefinito: nessuna migrazione). `?map=` ha la precedenza; una mappa che non esiste più porta al villaggio corrente, come prima.
- **Rete assente:** se una mappa o le sue immagini non si caricano compare una finestra con *Riprova* al posto dello schermo nero. I dati degli interni letti in anticipo per la minimappa non bloccano l'ingresso.
- **Salvataggio non riuscito:** avviso a schermo per 12 s, una volta finché non torna a riuscire.
- **File:** `logic/save.js`, `main.js`, `scenes/WorldScene.js`, `context.js`, `ui/hud.js`, `ui/phone.js`, `index.html`, `it.js`, `en.js`, `tests/save.test.js`; CLAUDE.md §6.5. Segnati con `#TODO` nel codice i punti ancora aperti.
- **Controlli:** `npm test` 293 su 294 (solo `mappa redhat`, già noto). Playwright: ricarica in villaggio, interno e dopo un'uscita; mappa e atlante bloccati, *Riprova* con e senza rete, anche al primo avvio; salvataggio bloccato; nessun errore in console.

## 2026-12-23 – NPC che vivono, obiettivo sempre a schermo, minimappa rifinita
- **NPC accesi, tolto `SHOW_NPCS`.** Carattere proprio, mete sempre diverse, soste, telefono, chiacchiere tra loro con il fumetto, attenzione al giocatore, si spostano se spinti, scappano se colpiti (`logic/npclife.js`, `scenes/npcs.js`, `NPC` in `game.config.js`; CLAUDE.md §8.3). Nuove proprietà facoltative `dir` e `label`.
- **33 aspetti** (`npc_*`, 48 e 32) da `tools/gen_characters.py`: fogli ridotti, un sesto della memoria di quelli del giocatore. **Da copiare nella cartella condivisa degli asset.**
- **Mappe** (`.tmj` e `.tmx`): aspetti e raggi nuovi a White Hat; 4 abitanti a Black Hat e nomi per la fila del New Club; 5 sopravvissuti a Malware Groove; 8 persone a Red Hat; aspetti propri per Sally, Nadia, Bruno e Iris. Battute e consigli in italiano e inglese. Gli script `gen_*_map.py` non conoscono questi NPC: la fonte sono i `.tmx`.
- **Obiettivo:** prossima sfida sulla mappa, sfida dell'edificio negli interni, striscia in cima durante ogni attività (CLAUDE.md §6.7). Testi `quest.*` e `goal.*`, con test.
- **Minimappa:** nascosta negli interni; segnaposto giallo con «!» (sul bordo la punta indica la direzione), bollino verde con la spunta, alone sull'obiettivo attuale; stessa legenda nella mappa intera. I segnaposto sul bordo restano interi anche negli angoli, a grandezza piena e con la punta più lunga. Tutorial, chat e documenti parlano di «segnaposto».
- **Minigiochi, solo in locale:** `bh_dos`, `mg_worm`, `wh_protocols` lasciano spazio alla striscia (CSS).
- **Controlli:** `npm test` 308 su 309 (solo `mappa redhat`, già noto). Playwright: NPC osservati 40 s nei quattro villaggi, mai dentro i muri; tutte le attività aperte a 1280 × 720 (IT) e 844 × 390 (EN) con *Esci* visibile; nessun errore in console.

## 2026-12-23 – Clinic, Trojan, cartelli e porte di Black Hat
- **Porte di Black Hat:** nessuna delle cinque si poteva attraversare a piedi, perché la collisione della facciata copriva anche la porta. Ora il motore apre un varco dove c'è una `door` (`openDoors`, `logic/tiled.js`), per giocatore, percorsi e NPC. Test su tutte le mappe in `route.test.js`.
- **`house_bh_phishing`:** clinica di facciata a sinistra, laboratorio di Vera a destra (`gen_blackhat_interiors.py phishing`, con la nuova parete divisoria `partition`). Il punto di `bh_phishing` passa dalla strada alla scrivania di Vera. La quinta della fila del New Club si chiama Zoe: di Vera ce n'è una sola.
- **`mg_trojan` collegato:** computer nell'accampamento, con Tobia accanto; obbligatorio per completare Malware Groove. Enciclopedia, obiettivi, aiuti di Ada.
- **Oggetti disegnati da noi:** `tools/own_art.py`, sei pezzi. Quello di Malware Groove occupa le ultime quattro tile vuote dell'atlante: le altre non si spostano.
- **Cartelli:** White Hat, Black Hat, Malware Groove e Red Hat citano tutte le sfide, Mirtilla compresa; quello di Red Hat, prima vuoto, ora si legge.
- **Asset nuovi:** `npc_vera` e `npc_ragazzo` (48 e 32), da copiare nella cartella condivisa; atlanti `house_bh_phishing_props.png` e `malwaregroove_props.png` insieme alle mappe.
- **Controlli:** `npm test` e `check_map.py` senza errori. Playwright, 1280 × 720 e 844 × 390: le cinque porte in entrata e in uscita (tasti, clic, tocco), Vera e avvio di `bh_phishing`, `mg_trojan` completato in italiano e in inglese; nessun errore in console.

## 2026-12-23 – Memoria video: fogli compatti per White Hat e Red Hat
- **Cosa:** il gioco carica un solo foglio con le tile davvero usate al posto di tre; Mirtilla ha un foglio ridotto come gli altri NPC. Memoria video: White Hat 194 → 93 MB, Red Hat 200 → 87 MB. Sparisce il foglio alto 4944 px, troppo per le GPU limitate a 4096.
- **Tornare indietro:** `LIGHT` a `false` in `assets.config.js`; per un confronto al volo `?full` nell'indirizzo. Mappe e fogli originali non sono stati toccati.
- **File:** `tools/compact_tilesets.py`, `game/src/data/compact.js` (generato), `whitehat_compact.png`, `redhat_compact.png`, `npc_mirtilla_48/32.png`, `tests/compact.test.js` (nuovi); `compactTiles` in `logic/tiled.js`; `WorldScene.js`, `start.js`, `assets.config.js`, `gen_characters.py`, `check_map.py`; CLAUDE.md §5, §6.9, §7.4.
- **Controlli:** mappe intere confrontate pixel per pixel con e senza `?full` (83 inquadrature): identiche. Nella mappa grande differenze di al massimo 5 livelli su 255. Provati cambi di mappa, Mirtilla, schermata iniziale e `LIGHT = false`.
- **Aperto:** mai provato su smartphone vero. Da copiare nella cartella condivisa: i due fogli compatti e `npc_mirtilla_*`. Restano il blocco a Black Hat su iOS 15.4–15.8 (`roundRect` in `minimap.js`) e l'avviso per i browser troppo vecchi.

## 2026-12-23 – Oggetti animati e telefono in mano
- **Cosa:** a Red Hat girano le 7 pale eoliche, a White Hat la fontana ha l'acqua e la sbarra verso Black Hat si alza quando ci si avvicina (se il passaggio è sbloccato) e si richiude. Aprendo il telefono il giocatore lo tira fuori; la visuale si sposta, perché la finestra al centro lo copriva.
- **File:** `src/scenes/objects.js` (nuovo), `animations.config.js` (`MAP_ANIMS`, `phoneOut`), `assets.config.js`, `game.config.js` (`PHONE_SHIFT`), `WorldScene.js`; `assets/objects/` (`wind_turbine.png`, `fountain.png`, `barrier.png`, copiati dal pack: **da mettere nella cartella condivisa**); oggetti `anim` e `gate` in `whitehat` e `redhat` (.tmj e .tmx); `maps.test.js`; CLAUDE.md §5, §8.3, CREDITS.md.
- **Controlli:** `npm test`, `check_map.py`, Playwright: tutto il giro della sbarra, passaggio a Black Hat, giocatore davanti e dietro la fontana, immagini mancanti (resta il disegno fermo), *riduci movimento*.
- **Aperto:** negli interni piccoli la visuale non si può spostare e il telefono copre ancora il giocatore.

## 2026-12-23 – Porte, segnaposto nel mondo, NPC seduti e che leggono, più abitanti
- **Cosa:** le ante di 7 ingressi scorrono (tre a Black Hat, laboratorio di Red Hat, le tre attività di White Hat) e il giocatore fa un passo dentro; New Club, Data e il tempio sono già varchi aperti. Segnaposto «!» sopra le attività da fare. La finestra del telefono sale dopo mezzo secondo. Gli NPC leggono e si siedono su panchine, sgabelli e tronchi (a Red Hat non ci sono posti a sedere). 21 abitanti nuovi: 6 a White Hat, 5 negli altri villaggi. Mai due uguali nello stesso villaggio: cambiati Ciro (era uguale a Dini) e Paolo (era quasi uguale a Mirtilla).
- **File:** `src/scenes/doors.js`, `src/scenes/pins.js` (nuovi), `WorldScene.js`, `npcs.js`, `logic/npclife.js`, `animations.config.js`, `assets.config.js` (`NPC_SHEET`), `game.config.js`, `index.html`, `maptext.en.js`, `tools/gen_characters.py`; mappe dei quattro villaggi (.tmj e .tmx); test in `maps.test.js` e `npclife.test.js`; CLAUDE.md §6.7, §7.2, §8.3.
- **Fogli degli NPC:** disposizione nuova, più compatta (3 → 1,5 MB di memoria video l'uno). **Tutti i file `npc_*` vanno ricopiati nella cartella condivisa**, insieme al codice: quelli vecchi non funzionano più.
- **Controlli:** `npm test`, `check_map.py`, Playwright a 1280 × 720 e 844 × 390.
- **Aperto:** l'aspetto dei nuovi abitanti va approvato dal gruppo; mai provato su smartphone vero.

## 2026-12-23 – Ingressi degli edifici allineati e più tolleranti
- **Problema:** a Black Hat le cinque porte erano spostate a destra rispetto al disegno (a New Club di quasi una tile) e per entrare serviva una posizione precisa al pixel; i segnaposto gialli stavano troppo in alto.
- **Cosa:** porte e punti di arrivo centrati sul disegno (Black Hat, laboratorio di Red Hat). Si entra andando verso l'alto davanti alla porta, con mezza tile di margine (`DOOR_SLACK`); chi passa lungo il muro non entra. Segnaposto con la punta sulla porta. All'Accademia di White Hat l'attività parte dal pianerottolo, davanti a entrambe le porte, non più dal marciapiede.
- **File:** `blackhat`, `redhat`, `whitehat` (.tmj e .tmx), `logic/tiled.js` (`openDoors` a tile intere), `WorldScene.js`, `doors.js` (`entrances`), `pins.js`, `game.config.js`, `maps.test.js`, CLAUDE.md §6.7 e §8.3.

## 2026-12-23 – Veicoli di Black Hat ingranditi
- **Cosa:** 10 auto e 4 moto ×2 (nearest), come i mezzi di Red Hat (×3 con il personaggio a 48 = stessa taglia). Le due moto in strada usano i disegni piccoli del pack ingranditi, al posto di quelli grandi a grana 1 px. Stalli del parcheggio del New Club da 3 a 4 tile; polizia azzurra, fuoristrada e una moto dell'officina spostati di 1–2 tile per non coprire tombini e frecce. Bloccano solo la riga di base: si passa dietro.
- **File:** `maps/blackhat` (.tmj, .tmx), `assets/tilesets/blackhat_props.png` (115 tile aggiunte in fondo, quelle vecchie non cambiano posto), `maps/tilesets/blackhat_props.tsx`, CLAUDE.md §7.3.
- **Aperto:** approvazione del gruppo (§7.3, punto 7). L'atlante va anche nella cartella condivisa.

## 2026-12-23 – NPC che leggono seduti
- **Cosa:** posa nuova, seduti di fronte con il libro (prima si leggeva solo in piedi). Entrando in un villaggio circa il 60% dei posti è già occupato, il 70% di chi siede di fronte legge, si resta seduti 40–90 s e ci si torna più spesso. 8 posti in più a White Hat (secondo posto delle panchine, tavoli da picnic). Il posto di Gualtiero resta suo.
- **File:** `tools/gen_characters.py` (fogli da 28 a 30 colonne), `assets.config.js` (`NPC_SHEET`), `animations.config.js` (`sitRead`), `game.config.js` (`NPC`), `npclife.js`, `npcs.js`, `maps/whitehat` (.tmj, .tmx), CLAUDE.md §8.3.
- **Da ricopiare nella cartella condivisa:** di nuovo tutti i file `npc_*`.

## 2026-12-25 – Bandiera, mulino, fuochi, droni, insegne, uccelli, fumetti e allarme
- **Cosa:** a White Hat la bandiera della scuola sventola; a Red Hat gira il mulino; a Malware Groove si muovono il falò e i bracieri del tempio. A Black Hat quattro tipi di droni fluttuano e ologrammi e insegne al neon pulsano piano (anche i due ologrammi di Malware Groove). Tre stormi di piccioni a White Hat e tre di corvi a Malware Groove: volano via tutti insieme se il giocatore si avvicina e tornano dopo 15–35 s, se è lontano. Fumetti nuovi: cuore e goccia nelle chiacchiere, note per Vanda, «Zz» per chi si addormenta da seduto. Con l'allarme di Red Hat gli NPC corrono con il «!» finché non finisce.
- **File:** `tools/gen_objects.py`, `src/logic/birds.js`, `src/scenes/birds.js`, `tests/birds.test.js` (nuovi); `scenes/objects.js`, `doors.js`, `npcs.js`, `WorldScene.js`, `animations.config.js` (`MAP_ANIMS`, `TILE_ANIMS`, `FX`, `EMOTES`), `assets.config.js`, `game.config.js` (`NPC`), `maps.test.js`; oggetti nelle quattro mappe (.tmj e .tmx), tile invariate; proprietà `emote` degli NPC; CLAUDE.md §5 e §8.3, CREDITS.md.
- **Asset nuovi, da copiare nella cartella condivisa:** `assets/objects/` `flag.png`, `windmill.png`, `campfire.png`, `brazier.png`, `crow.png`, `pigeon.png`.
- **Controlli:** `npm test` 322 su 322, `check_map.py` senza errori. Playwright a 1280 × 720 nei quattro villaggi: volo e ritorno, cambio di mappa, allarme acceso e spento, *riduci movimento*; nessun errore in console.
- **Aperto:** il piccione in volo è disegnato da noi e va approvato dal gruppo (§7.3); mai provato su smartphone vero.

## 2026-12-25 – Interni di Red Hat: deposito server e ospedale
- **Cosa:** due interni nuovi. `house_rh_serverdepot` (22 × 14): file di rack, schermo della rete, banco di controllo da cui parte `rh_incident`, che prima era all'aperto; NPC Teo. `house_rh_hospital` (24 × 14): accettazione, sala d'attesa, reparto; nessuna attività, un cartello su cosa fare se i computer si bloccano, NPC Marta, Dottor Conti, Adele e Milo. Il laboratorio cyber aveva già il suo interno e non è cambiato.
- **Mappa `redhat` (solo oggetti):** porte `serverdepot_door` (con le ante) e `hospital_door`, spawn di ritorno; la collisione dell'ospedale lascia libero il passaggio sotto la pensilina.
- **Allarme:** il percorso fucsia porta alla porta del deposito; l'attività parte da sola arrivando al banco (`ui/minimap.js`). Aggiornata la frase di Ada.
- **File:** `tools/gen_redhat_interiors.py` (nuovo), `own_art.py`, `gen_characters.py`, `gen_blackhat_interiors.py` (villaggio, scala e altri oggetti configurabili, stesso risultato di prima), `assets.config.js`, `it.js`, `en.js`, `maptext.en.js`, `route.test.js`, manuale di `rh_incident`, `api/_knowledge.mjs`, CLAUDE.md §5 e §6.7, CREDITS.md.
- **Asset nuovi, da copiare nella cartella condivisa:** `npc_infermiera` e `npc_dottore` (48 e 32); gli atlanti `house_rh_serverdepot_props.png` e `house_rh_hospital_props.png` vanno in Git con le mappe.
- **Controlli:** `npm test` e `check_map.py` superati. Playwright a 1280 × 720: entrata e uscita dai due edifici, avvio di `rh_incident`, ricarica dentro il deposito, allarme fino all'avvio automatico; a 844 × 390 touch in inglese le due stanze.
- **Aperto:** approvazione del gruppo per i pezzi disegnati da noi e i rack a ×1 (§7.3); mai provato su smartphone vero.

## 2026-12-25 – Ospedale più grande e vivo, prato della caserma (richieste di valx)
- **Ospedale:** da 24 × 14 a 30 × 17. Girano le infermiere Marta, Lucia e Sofia, il Dottor Conti e i pazienti Milo e Adele; Dario sta all'accettazione. Nuovi: postazione delle infermiere, carrello, distributori, tabellone, angolo dei bambini, un letto in più. Collisioni in pixel, aderenti ai mobili (prima a celle da 48: le panche bloccavano fino a 192 px invece di 138).
- **Motore:** `sit = false` negli NPC con `wander`: girano e non si siedono mai (`scenes/npcs.js`, CLAUDE.md §8.3).
- **Caserma dei pompieri (`redhat`, solo collisioni):** tre rettangoli che seguono la facciata al posto di uno solo; il prato davanti ai garage ora si calpesta.
- **Asset nuovi, da copiare nella cartella condivisa:** `npc_infermiera2`, `npc_infermiera3`, `npc_accettazione` (48 e 32).
- **Controlli:** Playwright a 1280 × 720: movimento degli NPC misurato per 40 s, panca provata da tre lati, uscita; prato, serrande, torre e scala della caserma.
- **Aperto:** lo stesso difetto della caserma c'è davanti a EMERGENCY dell'ospedale (esterno) e, per una riga di tile, sotto altri cinque edifici di Red Hat.

## 2026-12-25 – Laboratorio cyber rifatto
- **Cosa:** `house_rh_cyberlab` da 14 × 10 a 26 × 15, con arredi disegnati da noi invece dei pezzi di Cyberpunk City: isola con l'ologramma dei pacchetti (`rh_packets`), camera isolata con i campioni di malware, honeypot, banco di smontaggio, lavagna dell'indagine, angolo relax. Girano Nora, Elio e Zoe; tre cartelli da leggere. Porta, uscita, spawn e id dell'attività non cambiano.
- **File:** `tools/cyberlab_art.py` (nuovo), `tools/gen_house_rh_cyberlab.py` (riscritto), mappa, atlante, `gen_characters.py`, `assets.config.js`, `maptext.en.js`, CREDITS.md, CLAUDE.md §5.
- **Asset nuovi, da copiare nella cartella condivisa:** `npc_forense`, `npc_ricercatore`, `npc_tirocinante` (48 e 32).
- **Aperto:** approvazione del gruppo per i disegni (§7.3); `rh_osint` (`docs/piano_rh_osint.md`) prevede un punto nella vecchia stanza, da riposizionare; su smartphone il riquadro Obiettivo copre gran parte della lavagna.

## 2026-12-25 – Uscite più larghe, militari di ronda, ingresso dell'ospedale (richieste di valx)
- **Uscite degli interni (motore, tutte le mappe):** la striscia da toccare era alta 20 px e, camminando lungo il muro in basso, si mancava. Ora andando verso il basso si esce fino a una tile ai lati dello zerbino e contro il muro (`atExit` in `logic/tiled.js`, `EXIT_SLACK`, test in `route.test.js`).
- **Ingresso dell'ospedale (`redhat`, collisioni):** bloccano solo pilastri, totem e marciapiede; prima il passaggio era un corridoio di due tile. Libero anche lo spiazzo davanti a EMERGENCY.
- **Edificio centrale (`redhat`):** porta `hq_door` con le ante, arrivo `from_house_rh_hq`, collisione dell'ala destra accorciata al disegno.
- **Militari:** otto nuovi, di ronda in tutto il campo: Nina, Hugo, Lara, Diego, Tessa, Yuri, Dana e il Sergente Bassi davanti all'edificio centrale. Asset nuovi, da copiare nella cartella condivisa: `npc_soldato4` … `npc_soldato11` (48 e 32).
- **Controlli:** Playwright a 1280 × 720: uscita dall'ospedale da cinque punti, ingresso dai due lati, passi dei militari misurati per 40 s (da 31 a 61 tile).

## 2026-12-25 – Base operativa nell'edificio centrale di Red Hat (richiesta di valx)
- **Cosa:** interno nuovo `house_rh_hq`, 32 × 20: ingresso con piantone, sala operativa con schermi animati e tavolo tattico, ufficio della comandante, riunioni, scrivanie, archivio. Sette NPC, cinque sempre in giro. Tre cartelli.
- **File:** `tools/gen_house_rh_hq.py`, `tools/hq_art.py`, mappa, atlante, `gen_characters.py`, `assets.config.js`, `maptext.en.js`, CREDITS.md, CLAUDE.md §5.
- **Asset nuovi, da copiare nella cartella condivisa:** `npc_hq_comandante`, `npc_hq_piantone`, `npc_hq_tenente`, `npc_hq_operatrice`, `npc_hq_radio`, `npc_hq_impiegato`, `npc_hq_archivista` (48 e 32).
- **Aperto:** approvazione del gruppo per i disegni (§7.3). La postazione dei registri, circa (1152, 686), è libera per l'analisi dei log: quando arriva l'attività, togliere il cartello `hq_log_station`.

## 2026-12-25 – Insegna «RED HAT HQ» sull'edificio centrale (richiesta di valx)
- **Cosa:** al posto di «G-NERIC CORP». Disegnata da noi (`facade_sign` in `tools/hq_art.py`) e scritta nelle sue tile dentro `redhat_props.png`: posizioni e mappa non cambiano. Per rifarla: `python3 tools/hq_art.py insegna`, poi `python3 tools/compact_tilesets.py`.
- **Da aggiornare per il gruppo:** `redhat_props.png` e `redhat_compact.png`, in Git e nella cartella condivisa.

## 2026-12-25 – Interni di White Hat e insegna del Centro Password (richiesta di valx)
- **Cosa:** tre interni 26 × 16, luminosi e non tecnici: `house_wh_password` (banca di paese e bottega delle chiavi), `house_wh_crypto` (vecchia scuola con biblioteca e disco cifrante), `house_wh_protocols` (ufficio postale). Le tre attività non partono più in strada ma dentro; in `whitehat` ci sono quattro `door` (l'Accademia ha due portoni). Dodici NPC nuovi.
- **Insegna:** «PASSWORD» al posto di «G-NERIC CORP», in `whitehat_props.png`: `python3 tools/hq_art.py insegna whitehat`, poi `python3 tools/compact_tilesets.py`.
- **Motore:** il tutorial continua dentro gli edifici di White Hat per i passi della sfida e dell'Enciclopedia (`scenes/tutorial.js`); il segnaposto sta sul portone più vicino se un edificio ne ha più di uno (`scenes/pins.js`).
- **Corretto:** con Dario (ospedale) e il Caporale Leoni (base operativa) non si riusciva a parlare da davanti al banco. Il test sulle ante conta il centro di tutte le ante di una porta.
- **File:** `tools/gen_house_wh_password.py`, `gen_house_wh_crypto.py`, `gen_house_wh_protocols.py` (disegni e mappa insieme), mappe, atlanti, `gen_characters.py`, `assets.config.js`, `maptext.en.js`, manuali delle tre attività, `docs/whitehat_mappa.md`, CREDITS.md, CLAUDE.md §6.7.
- **Asset nuovi, da copiare nella cartella condivisa:** i dodici `npc_wh_*` (48 e 32), `whitehat_props.png`, `whitehat_compact.png` e i tre atlanti `house_wh_*_props.png`.
- **Aperto:** approvazione del gruppo per i disegni (§7.3); mai provato su smartphone vero.

## 2026-12-25 – Interni di Black Hat ingranditi e animati (richiesta di valx)
- **Cosa:** `house_bh_ssh` 22 × 13 (prima 14 × 11), `house_bh_mitm` 24 × 13 (14 × 11), `house_bh_dos` 24 × 13 (20 × 11), `house_bh_phishing` 22 × 13 e `house_bh_sqli` 22 × 14 (18 × 12). Port22, Data Bar e New Club hanno una disposizione nuova; clinica e banca dati la stessa, più larga. Sedici NPC nuovi, collisioni aderenti ai mobili, insegne e ologrammi animati.
- **Motore:** proprietà `dance` degli NPC (`scenes/npcs.js`); `holo`, `neon` e `drone` valgono anche in `walls` e `furniture`, e c'è `dancefloor` per il livello `floor` (`scenes/objects.js`, `TILE_ANIMS`).
- **Disegnati da noi:** porta del Varco 22 e casse del New Club (`own_art.py`).
- **File:** `tools/gen_blackhat_interiors.py`, `own_art.py`, `gen_characters.py`, mappe e atlanti `house_bh_*`, `assets.config.js`, `maptext.en.js`, CLAUDE.md §8.3, CREDITS.md.
- **Asset nuovi, da copiare nella cartella condivisa:** i sedici `npc_bh_*` (48 e 32) e i cinque `house_bh_*_props.png`.
- **Aperto:** approvazione del gruppo per i disegni (§7.3); mai provato su smartphone vero.

## 2026-12-25 – Interni di Malware Groove e fuoco del tempio (richiesta di valx)
- **Cosa:** quattro interni nuovi: `house_mg_adware` (agenzia pubblicitaria, 22 × 14), `house_mg_ransomware` (casa del sindaco, 22 × 14), `house_mg_botnet` (centrale elettrica, 24 × 14), `house_mg_worm` (server dati, 24 × 14). Le quattro attività partono da dentro; in `malwaregroove` ci sono quattro `door`, e le assi della casa del sindaco scorrono (`leaf`). Undici NPC nuovi, tra cui il sindaco Ferrante, Corrado (centrale) e Sandro (server dati), della storia.
- **Tempio** (`house_mg_podio`): le fiamme dei due bracieri e i cinque ologrammi si muovono. Il disegno della mappa non è cambiato. Motore non toccato: bastano gli oggetti `anim`.
- **File:** `tools/ruins_art.py` (disegni nuovi), `gen_malwaregroove_interiors.py` (ora usa la classe della stanza di `gen_blackhat_interiors.py`), `gen_characters.py`, mappe e atlanti `house_mg_*`, `malwaregroove.tmj/.tmx`, `assets.config.js`, `maptext.en.js`, manuali delle quattro attività, CREDITS.md, CLAUDE.md §5.
- **Asset nuovi, da copiare nella cartella condivisa:** gli undici `npc_mg_*` (48 e 32) e i cinque `house_mg_*_props.png` (gli atlanti anche in Git, con le mappe).
- **Aperto:** approvazione del gruppo per i disegni (§7.3); mai provato su smartphone vero.

## 2026-12-25 – Fogli compatti per tutti i villaggi e gioco su GitHub (richiesta di valx)
- **Fogli compatti:** anche `blackhat` (24 → 15 MB di memoria video) e `malwaregroove` (16 → 13). Gli interni non ne hanno bisogno.
- **GitHub:** caricato per la prima volta il motore (`game/`, `api/`, strumenti, test, documenti) con mappe e atlanti. Restano fuori `assets/characters/`, `assets/objects/` e `assets/wallpapers/` (licenze): servono per giocare e si copiano dalla cartella condivisa.
- **`.gitignore` e `.vercelignore`:** esclusi `To_Send/`, `doc/`, `maps/varianti/`, le anteprime e `.playwright-mcp/`.

## 2026-12-25 – `bh_sqli` collegata al gioco
- **Cosa:** l'attività di Black Hat sulla SQL injection (PR #43) parte dal terminale di `house_bh_sqli`. Aggiunti obiettivo, voce dell'Enciclopedia, aiuti di Ada e scheda per la chat. Chi esce dalla difesa o dalla prova finale può riprendere da lì (campo `sqli` del salvataggio, `{ part }`).
- **Adattata al gioco:** il suo pulsante *Aiuto* ora si chiama *Indizio*, per non confonderlo con quello di Ada; il cursore resta nella chat di Ada quando è aperta sopra l'attività; scritte più grandi; su tablet il pulsante *Rilancia gli attacchi* finiva coperto e non si poteva andare avanti: corretto; schermi grandi ingranditi; su telefoni stretti l'allenamento scorre tutto insieme.
- **File:** `src/minigames/index.js`, `src/minigames/bh_sqli/` (`index.js`, `style.css`, `texts.js`, `MANUALE.md`), `it.js`/`en.js`, `hints.js`, `logic/save.js` e `logic/progress.js` (commenti), `api/_knowledge.mjs`; CLAUDE.md §1 e §6.5, LEGGIMI §1.
- **Controlli:** `npm test` 389 su 389. Nel gioco, con Playwright, percorso completo a 12 misure (da 667 × 375 a 2560 × 1440; touch e mouse, italiano o inglese): completamento, salvataggio, uscita e ripresa, chat di Ada aperta sopra, nessun errore in console. A parte: attività già completata, tasti ed Esc.
- **Aperto:** mai provata su smartphone vero; con finestre da computer basse (1280 × 600) la colonna della missione scorre; `FREE_TRAVEL` è ancora `true`, da decidere.

## 2026-12-26 – Asset del gioco su GitHub, come eccezione per i test (richiesta di valx)
- **Cosa:** caricati anche `assets/characters/`, `assets/objects/` e `assets/wallpapers/` (solo i file citati in `assets.config.js`). Dopo il clone il gioco parte senza copiare niente. I pack originali restano fuori.
- **Come:** `git add -f`; `.gitignore` e regola del §6.1 non cambiano: un asset nuovo in quelle cartelle va aggiunto apposta.
- **File:** `README.md` (tolto il passo dello zip, aggiunta la sezione *Asset e licenze*).
- **Aperto:** licenze da chiarire (CLAUDE.md §11).

## 2026-12-26 – `wh_crypto`: sfide senza riquadri che scorrono (richiesta di valx)
- **Cosa:** su computer tabella e tentativi si vedono per intero. Finestra più larga (fino a 1280 px), tentativi su due colonne con testo a .9em. I 24 tentativi possibili di Cesare ci stanno tutti; di Vigenère, che non ha un limite, restano gli ultimi 12.
- **Perché era sfuggito:** le misure del 2026-12-14 non contavano la striscia dell'obiettivo (40 px) e l'elenco aveva uno scorrimento suo.
- **File:** `src/minigames/wh_crypto/` (`index.js`, `logic.js`, `texts.js`, `style.css`, `MANUALE.md`).
- **Controlli:** ogni schermata, in italiano e inglese, da 1280 × 640 a 1920 × 1080: nessuno scorrimento. `npm test` superato.
- **Aperto:** mai provata su smartphone vero.

## 2026-12-26 – Collisioni di White Hat allineate ai disegni
- **Problema (segnalato da valx):** vicino alla casa con il balcone (in basso a sinistra) non si camminava sul prato. La collisione era un rettangolo unico, che copriva anche il prato sotto la veranda e una striscia a destra della casa.
- **Muri invisibili tolti:** quella casa e le altre sei con una striscia di prato bloccata a destra o davanti (Centro Password, caserma dei pompieri comprese), lati dell'Accademia, statua dell'angelo, base della sbarra, tronchi degli alberi, pali dei fari, un idrante.
- **Pezzi che si attraversavano, ora solidi:** basamento della bandiera, fontana con la statua, chiosco dei gelati, casa sull'albero, bacheca, bordo del tetto di una casa, tetto del furgone e dell'autopompa.
- **File:** `maps/whitehat.tmj` e `.tmx` (solo `collisions` e `cx`, `cw` degli alberi `breakable`; tile non toccate). `tools/gen_whitehat_map.py` non è aggiornato: rigenerando la mappa le collisioni tornerebbero quelle vecchie.
- **Controlli:** `check_map.py` OK, `npm test` 400 su 400, `.tmj` e `.tmx` uguali. Playwright: si cammina nei punti prima bloccati, il basamento blocca, un albero si abbatte e poi ci si passa.
- **Aperto:** le altre mappe non sono state controllate per lo stesso difetto.

## 2026-12-26 – Previsione di `bh_mitm`, notifiche più piccole, Mirtilla che se ne va (richieste di valx)
- **`bh_mitm`, livello 2, Verifica:** domanda e risposte riscritte: «Se riprovi l'attacco, che cosa ottieni?» → niente, solo la password, solo i 10 €. Il titolo del riquadro delle previsioni (tutte e quattro) è «Fai la tua previsione: scegli una risposta». *Che cosa ottieni* non mostra più i «no» prima della risposta, perché la svelava. Su computer nessun riquadro scorre più: in Correggi la colonna centrale è più larga e i pacchetti sono nel riquadro 3.
- **Notifiche:** banner in alto a destra più piccolo (testo 16–21 px invece di 17–28, larghezza massima 480 px invece di 660, meno spazio interno).
- **Mirtilla:** superata la sfida ringrazia e svanisce (`MIRTILLA.vanishMs`), e in quel villaggio non torna più. Prima restava per far ripassare: tolti quella parte, il testo `mirtilla.again` e `nearTile`. Il punto `phishingNpc` delle mappe non serve più (le mappe non sono state toccate).
- **Pulsanti di aiuto:** in tutti i minigiochi quello che apre la chat è «Chiedi ad Ada» (prima «? Aiuto»); quello degli indizi di `bh_mitm` è «Indizio», come in `bh_sqli`: prima erano due «Aiuto» vicini.
- **File:** `src/minigames/bh_mitm/` (`index.js`, `style.css`, `texts.js`, `logic.js`, test, manuale), `index.html`, `src/scenes/mirtilla.js`, `src/logic/mirtilla.js`, `game.config.js`, `it.js`, `en.js`, `docs/phishing_mirtilla.md`, `docs/chatbot_base.md`, `api/_knowledge.mjs`; CLAUDE.md §6.7 e §8.3.
- **Aperto:** la sfida di Mirtilla non si può più rigiocare; mai provato su smartphone vero.

## 2026-12-26 – Indagine OSINT (`rh_osint`)
- **Cosa:** realizzata e collegata al gioco l'attività del piano `docs/piano_rh_osint.md`: dal video di una telecamera a un nome, con un telefono come quello del gioco (Fascicolo, Snapmatic, Peregram con il bot Sherlock). Si avvia dalla postazione degli analisti in `house_rh_cyberlab`. Foto e video sono disegni, finché non arrivano i file veri.
- **Red Hat ora richiede anche `rh_osint`:** chi aveva già finito il villaggio deve farla.
- **Motore:** con l'allarme acceso l'obiettivo indica il deposito server anche dentro il laboratorio (`ui/quest.js`, `ui/alarm.js`).
- **Differenze dal piano:** la titolare del bar si chiama Marina, perché Nora è già un NPC del laboratorio. Le altre sono nel manuale, §8.
- **File:** `game/src/minigames/rh_osint/` (nuova), `docs/redhat_osint.md` (nuova), `minigames/index.js`, `progress.js`, `it.js`, `en.js`, `hints.js`, `api/_knowledge.mjs`, `house_rh_cyberlab` (.tmj e .tmx, solo un oggetto), `tools/gen_house_rh_cyberlab.py`, CLAUDE.md §1 e §11, LEGGIMI §1.
- **Controlli:** `npm test` e `check_map.py` superati. Playwright: partita completa a 1280 × 720 e 844 × 390, in italiano e inglese, sola tastiera, errori, uscita; nel gioco da PC e in touch.
- **Aperto:** foto e video (piano §7), approvazione del gruppo, prova su smartphone vero.

## 2026-12-26 – `rh_osint`: Snapmatic rifatto
- **Snapmatic** ora ha home con storie e post, Cerca, Reel, storie a schermo intero, attività e profili a schede, più alcune sorprese (elenco nel manuale, §3). Like, follow e messaggi fanno intervenire Ada: chi indaga non lascia tracce.
- **Riconoscimento:** nel profilo il ragazzo è vestito in un altro modo. I tratti dell'identikit sono capelli, orecchino e neo sulla guancia; il bomber vale solo per quella sera.
- **File:** `game/src/minigames/rh_osint/`, `hints.js`, `api/_knowledge.mjs`, `docs/redhat_osint.md`, `docs/prompt_immagini_osint.md` (nuovo: un prompt per immagine).

## 2026-12-26 – Negli interni tocca e vai non fa più uscire per sbaglio
- **Difetto:** appena entrati, un clic o un tocco lontano dalla porta poteva far uscire subito. Il percorso comincia dal centro della tile di partenza, un po' più in basso della soglia, e quel passetto contava come uscita.
- **Correzione:** con tocca e vai si esce solo se la destinazione è l'uscita (`atExit` in `logic/tiled.js`, chiamata da `WorldScene.js`). Con tastiera e joystick non cambia niente.
- **Controlli:** un test nuovo in `route.test.js`; nel browser, in tutti i 17 interni: clic lontano si resta, clic sull'uscita e freccia giù si esce. In touch provati `house_rh_cyberlab` e `house_wh_password`.

## 2026-12-26 – `rh_osint`: foto e video veri
- **Cosa:** le foto e il video di valx (`foto_OSINT/`, generati con ChatGPT e Gemini) sostituiscono i disegni. `tools/gen_osint_photos.py` li riduce da 53 a 4,6 MB in `assets/osint/`, toglie l'audio al video e ricava da foto già pronte gli avatar di Leo, Marti e del sosia biondo.
- **Testo:** il ragazzo passa dietro il bancone, non ci sale sopra: così si vede nel video. Nel confronto «È lui» il viso del fotogramma è ingrandito, per vedere il neo.
- **Asset nuovi:** `assets/osint/` è nella repository (deciso da valx), con `git add -f` come gli altri asset. Gli originali in `foto_OSINT/` restano fuori: la cartella è in `.gitignore` e `.vercelignore`.

## 2026-12-28 – Botnet all'ingresso, corsa che non si ferma, Mirtilla in due villaggi (richieste di valx)
- **Botnet:** entrando nella centrale parte subito `mg_botnet`, senza l'interno. All'uscita si è davanti alla porta, che resta chiusa 12 s (`DOOR_PAUSE_MS`), con un avviso. Nuova proprietà `activity` delle `door`. Corrado, Gemma ed Elia, nell'interno, non si incontrano più.
- **Corsa:** il personaggio continuava a correre quando il browser non segnalava il rilascio dei tasti: Cmd premuto su macOS, Alt, menu del tasto destro, due Shift insieme su Windows. Ora in questi casi i tasti si considerano rilasciati (`dropLost`). Resta voluto il clic sulla mappa, che fa correre fino al punto cliccato.
- **Mirtilla:** solo a White Hat (1 email, phishing) e Red Hat (2: la fattura con il nuovo IBAN è phishing, il nuovo accesso a Snapmatic è legittimo). Tolti `ph_blackhat` e `ph_malwaregroove` con testi, aiuti e cartelli; le loro voci dell'Enciclopedia restano per i salvataggi che le hanno già. Messaggi di prima in `phishing/mails.js.bak`.
- **File:** `logic/keys.js` (nuovo), `ui/input.js`, `WorldScene.js`, `game.config.js`, `logic/progress.js`, `minigames/index.js`, `minigames/phishing/`, `it.js`, `en.js`, `hints.js`, `maptext.en.js`, `api/_knowledge.mjs`; `malwaregroove` e `blackhat` (`.tmj` e `.tmx`, solo oggetti); test; CLAUDE.md §1, §6.7, §6.9, §8.3.
- **Controlli:** `npm test` 402 su 402, `check_map.py` OK, `.tmj` e `.tmx` uguali. Playwright a 1280 × 720: centrale con uscita, completamento (minigioco sostituito) e rientro solo dopo 12 s; tasti persi simulati con eventi, prima e dopo la correzione; Mirtilla assente a Black Hat e Malware Groove, sfide completate a White Hat (IT) e Red Hat (EN). A 844 × 390 in touch: centrale con tocca e vai; attività in errore, poi si entra nell'interno. Nessun errore in console.
- **Aperto:** la corsa va confermata da chi ha segnalato il difetto, sul suo computer; mai provato su smartphone vero.

## Stato attuale

- **Test:** `npm test` tutti superati (2026-12-29).
- **`check_map.py`:** nessun errore.
- **Minigiochi:** `rh_osint`, `rh_packets` e `rh_incident` collegati al gioco, con l'allarme di Red Hat; Red Hat richiede queste tre attività. `wh_password`, `wh_crypto`, `wh_protocols`, `wh_2fa` collegate al gioco (`wh_2fa` parte dalla domanda nel telefono). `bh_phishing`, `bh_mitm`, `bh_ssh`, `bh_dos`, `mg_trojan`, `mg_adware`, `mg_ransomware`, `mg_botnet`, `mg_worm` e `bh_sqli` collegate al gioco: ci sono tutte.
- **Mai provato** su uno smartphone vero.

### #TODO (dall'analisi del motore del 2026-12-23; nel codice: `grep -rn "#TODO" game/src`)
**Manca**
- [ ] #TODO Audio, schermata dei crediti, *Nuova partita* dalle impostazioni.
- [ ] #TODO Avviso etico di Black Hat (`bhEthics`).
- [ ] #TODO Schermata di caricamento.

**Da decidere**
- [ ] #TODO Red Hat: analisi dei log, senza specifica.

**Da rifinire**
- [ ] #TODO Prova su uno smartphone vero.

## 2026-12-14 – Atlante di Malware Groove su GitHub (PR #10, da unire)
- **Cosa:** caricato `assets/tilesets/malwaregroove_props.png`, mancante dopo la #5. Solo l'atlante: le modifiche locali alla mappa (strada a ovest, laghetto, `viewHeight`) restano non su GitHub.

## 2026-12-14 – Mappe e guida su GitHub (PR #11, da unire) e CLAUDE.md allineato
- **Cosa:** caricati `whitehat`, `blackhat`, `redhat` (`.tmj`, `.tmx`) e la riga `timer` del LEGGIMI. Nel `CLAUDE.md` locale unite le novità di GitHub (atlanti in Git, Malware Groove a 32 confermato) senza perdere le aggiunte locali; vecchia copia in `CLAUDE.md.bak`.
- **Aperto:** `house_rh_cyberlab` non è su GitHub ma la porta di Red Hat lo richiede; `malwaregroove` locale non caricata.
- Le PR #10 e #11 sono state unite. Il `CLAUDE.md` locale è nella PR #12, da unire.

## 2026-12-14 – Attività di White Hat (`wh_password`, `wh_crypto`, `wh_protocols`, `wh_2fa`)
- **Cosa:** quattro attività scritte secondo `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md`, dalla specifica `docs/whitehat_attivita.md` (copiata da `ATTIVITA_WHITE_HAT.md`). Stile comune ripreso da `rh_packets` (palette scura, cornice del telefono). Testo e scene si adattano da 1280 × 720 a 844 × 390. Tab e Shift+Tab restano nella finestra; i clic doppi dopo un cambio di schermata sono ignorati; *riduci movimento* rispettato. Il riepilogo finale di ognuna è la voce dell'Enciclopedia della spec.
- **File:** solo `game/src/minigames/wh_*/` (`index.js`, `logic.js`, `logic.test.js`, `texts.js`, `style.css`, `prova.html`, `MANUALE.md`; `wh_password` anche `data.js`) e `docs/whitehat_attivita.md`. Motore, `index.html` e mappe non toccati.
- **Controlli:** 35 test delle quattro attività; `npm test` 108 su 109 (solo il difetto noto di `mappa redhat`). Prove 1–9 della guida con Playwright, tutte ✓, anche in inglese e a 844 × 390.
- **Scelta della persona:** il passo 6 dell'end-to-end cita WhatsApp, Signal e Messenger come nella spec (CLAUDE.md §6.8).
- **Aperto (per l'integrazione, vedi i manuali):** righe in `MINIGAMES`; voci `ency.*` e nome `act.wh_protocols` da allineare alla spec; `wh_2fa` dovrebbe partire dopo 20 s di esplorazione con phishing e un'altra attività superati (oggi parte al completamento di `wh_password`); il phishing di Mirtilla non è ancora un'attività del motore; mai provato su smartphone vero.

## 2026-12-14 – 2FA nel telefono del gioco
- **Cosa:** la domanda "Sei stato tu?" di `wh_2fa` arriva nel telefono del gioco. Alla notifica il telefono si apre da solo (1,2 s dopo, o appena si chiudono finestre e dialoghi) sulla domanda di Snapmatic; finché non si risponde non si chiude. La risposta apre la finestra dell'attività sull'esito e sulle spiegazioni. Se l'attività non risulta completata (risposta *Sì*, *Esci*) la domanda torna sul telefono, anche dopo una ricarica.
- **File:** `src/minigames/index.js` (registra `wh_2fa`; `PROMPTS`; `startActivity(id, extra)`), `src/ui/phone.js` (`askCard`, `answer`, `askLater`/`tryAsk`, telefono non chiudibile con una domanda a schermo; `closePhone(force)`), `index.html` (stile `#phone .ask`), `src/data/it.js`/`en.js` (`ency.wh_2fa.body` dalla spec), `src/minigames/wh_2fa/` (`play` accetta `answer`, `prompt(lang)`).
- **Controlli:** `npm test` 108 su 109 (solo `mappa redhat`, già noto). Prova nel gioco con Playwright a 1280 × 720 e 844 × 390: apertura da sola, T ed Esc bloccati, *Sì* e ritorno della domanda, *No* fino al completamento e al salvataggio, ripresa dopo una ricarica.

## 2026-12-14 – Attività di White Hat collegate al gioco
- **Cosa:** `wh_password`, `wh_crypto` e `wh_protocols` registrate in `MINIGAMES`: partono dai loro punti `activity`, già presenti in `whitehat`. Voci `ency.wh_*` (IT/EN) sostituite con quelle della specifica; `wh_protocols` ora si chiama "Protocolli di rete" / "Network protocols".
- **File:** `src/minigames/index.js`, `src/data/it.js`, `src/data/en.js`.
- **Controlli:** `npm test` 108 su 109 (solo `mappa redhat`, già noto); nel gioco con Playwright ogni attività si apre e si chiude con Esc, nessun errore in console.

## 2026-12-14 – White Hat: testo più grande e "Avanti" tra le categorie dei protocolli
- **Cosa:** testo più grande in tutte e quattro le attività di White Hat (base 16–22 px invece di 14–18, nessuna etichetta sotto .9em). In `wh_protocols` l'ultimo passo di una categoria porta alla categoria successiva non vista, poi al quiz, invece di mostrare due volte *Menu*.
- **File:** `game/src/minigames/wh_*/style.css`, `wh_protocols/index.js`, `wh_protocols/texts.js`, manuali.
- **Controlli:** 35 test delle attività; Playwright a 1280 × 720 e 844 × 390: percorso HTTP > TCP/UDP > DHCP > Quiz, nessun elemento fuori dallo schermo.

## 2026-12-14 – Finestre dei minigiochi centrate; password analizzata mentre si scrive
- **Cosa:** su computer le quattro attività di White Hat si aprono in un riquadro al centro, alto quanto serve, con il gioco dietro scurito e sfocato (blur 3 px); su smartphone restano a tutto schermo. Regola aggiunta per tutti in `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md` §3, con quella sul testo grande. In `wh_password` il pulsante *Analizza* non c'è più: un pannello "terminale" ricalcola tutto mentre si scrive, con animazioni (decodifica dei valori, barra del tempo, voci battute a macchina).
- **File:** `game/src/minigames/wh_*/style.css`, `wh_password/index.js`, `logic.js` (`charset`, `combos`, `crackProgress`), `logic.test.js`, `texts.js`, manuali; `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md`.
- **Controlli:** `npm test` 109 su 110 (solo `mappa redhat`, già noto). Playwright: password fino al completamento a 1280 × 720 e 844 × 390 (anche con riduci movimento), controlli di `prova.html` ✓; nel gioco le tre attività sulla mappa si aprono centrate.
- **Non toccate:** `rh_packets` e `rh_incident` restano a tutto schermo: la nuova regola della guida vale anche per loro, ma vanno adattate da chi le cura.

## 2026-12-14 – Niente scorrimento su computer; nuova schermata iniziale
- **Cosa:** le attività di White Hat non fanno più scorrere su computer: ho misurato ogni schermata a 1280 × 720, 1366 × 768, 1440 × 900 e 1920 × 1080 e ho bilanciato le due colonne (dettagli nei manuali). Regola aggiunta in `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md` §3. Nuova schermata iniziale: titolo *CyberQuest* con sottotitolo sopra il villaggio White Hat che scorre piano (disegnato dalla sua mappa, le stesse tile del gioco a pixel nitidi), pannello in stile telefono, domande che entrano da destra ed escono a sinistra, pulsante *Indietro* dal nickname alla lingua, dissolvenza verso il gioco. Con *riduci movimento* niente animazioni. Se la mappa non si carica resta uno sfondo sfumato.
- **File:** `game/src/minigames/wh_*/` (style.css, index.js), `game/index.html` (markup e stile di `#start`), `game/src/ui/start.js`, `game/src/data/it.js`/`en.js` (`start.title`, `start.tagline`, `start.back`), manuali, guida.
- **Controlli:** `npm test` 109 su 110 (solo `mappa redhat`, già noto). Playwright: misura dello scorrimento su tutte le schermate a quattro dimensioni da computer (zero); a 844 × 390 niente esce dallo schermo; schermata iniziale a 1280 × 720, 1920 × 1080, 844 × 390: scelta della lingua, errore sul nickname, *Indietro*, inglese, ingresso nel gioco, nessun errore in console.

## 2026-12-15 – Sfide di phishing di Mirtilla e obiettivo a schermo
- **Cosa:** una sfida di phishing obbligatoria per villaggio (`ph_whitehat`, `ph_blackhat`, `ph_malwaregroove`, `ph_redhat`). Dopo 20–60 s di esplorazione libera Mirtilla arriva da fuori schermo, raggiunge il giocatore e lo segue finché non le parla; poi si apre la sua posta, un programma di posta con 2–3 messaggi da segnare e giudicare. Nuovo riquadro **Obiettivo** in alto al centro, riusabile (`objective` in `src/ui/hud.js`). Superata la sfida Mirtilla resta nel villaggio per il ripasso. Parametro di debug `?mirtilla`.
- **File nuovi:** `src/minigames/phishing/` (modulo unico per le quattro attività, messaggi in `mails.js`), `src/scenes/mirtilla.js`, `src/logic/mirtilla.js`, `tests/mirtilla.test.js`, `docs/phishing_mirtilla.md`.
- **File cambiati:** `src/logic/progress.js` (`phishingOf`, `ACTIVITIES`), `src/minigames/index.js`, `src/scenes/WorldScene.js`, `src/config/game.config.js` (`MIRTILLA`), `src/ui/hud.js`, `src/ui/minimap.js` (segnaposto di Mirtilla), `src/main.js`, `index.html`, `src/data/it.js` ed `en.js`, `tests/progress.test.js`; CLAUDE.md §1, §6.7, §6.9, §8.3; LEGGIMI §1. Mappe non toccate, nessun campo nuovo nel salvataggio.
- **Controlli:** `npm test` 121 su 122 (resta il cartello di `redhat`). Playwright: percorso completo nei quattro villaggi, uscita a metà, cambio di mappa, allarme di Red Hat, domanda della 2FA in coda, cambio di lingua, touch a 844 × 390; nessuno scorrimento su computer a quattro dimensioni, IT ed EN; nessun errore in console.
- **Aperto:** mai provato su smartphone vero; il cartello di Black Hat dice ancora «cinque sfide»; Malware Groove risulta completato con la sola sfida di Mirtilla finché mancano le altre attività; l'avvio di `wh_2fa` ora può seguire la specifica (20 s dopo il phishing e un'altra attività), ma è rimasto com'era; i salvataggi con un villaggio già completato lo ritrovano da completare.

## 2026-12-16 – Attività `mg_adware` (Malware Groove), collegata al gioco
- **Cosa:** nuova attività sull'adware, id approvato da valx in più rispetto a quelli previsti. Un vecchio desktop simulato si riempie di pubblicità che si chiudono, si trascinano e tornano; il giocatore trova il processo in Gestione attività, lo termina e rimuove la minaccia con l'antivirus. Stile anni 2000 con nomi e loghi inventati (eccezione sui colori, vedi manuale §8).
- **File:** `game/src/minigames/mg_adware/`. Integrazione: `minigames/index.js`, `logic/progress.js`, `it.js`, `en.js`, `maptext.en.js`, `maps/malwaregroove` (`.tmj` e `.tmx`: punto `mg_adware` e testo del cartello del villaggio), `CLAUDE.md` §1 e §11, guida §1.
- **Nella mappa:** davanti al computer al centro dell'ufficio abbandonato a sud-est. Ora Malware Groove richiede `mg_adware` oltre al phishing: chi l'aveva già completato deve fare anche questa per passare a Red Hat.
- **Controlli:** 8 test dell'attività; `npm test` 129 su 130 (solo `mappa redhat`, già noto). Prove 1–9 della guida con Playwright, tutte ✓; nessuno scorrimento su computer a quattro dimensioni. Trascinamento con 18 finestre e CPU rallentata 4×: 95° percentile 6,4 ms a 1280 × 720.
- **Annunci:** 16, ridisegnati in CSS/SVG ricalcando due immagini di riferimento scelte da valx (finestre del browser anni 2000, finto errore di sistema, scritte a più colori).
- **Aperto:** mai provata su smartphone vero; modifiche non su GitHub. La repository su GitHub risulta pubblica, mentre `CLAUDE.md` §11 la vuole privata.

## 2026-12-16 – Sfondo della schermata iniziale scelto a caso
- **Cosa:** dietro al titolo scorre un villaggio a caso tra White Hat, Black Hat e Red Hat (`BG_MAPS` in `src/ui/start.js`), con gli stessi effetti di prima. L'ingrandimento aumenta se lo schermo è più grande della mappa (Black Hat in 4K).
- **Controlli:** i tre villaggi provati con Playwright a 1280 × 720, Black Hat anche a 3840 × 2160; nessun errore in console. `npm test` 129 su 130 (solo `mappa redhat`, già noto).
- **Anche:** corretta in `mg_adware` la sovrapposizione tra disegni e testo nella prima schermata della spiegazione.

## 2026-12-16 – Foto vera di Windows XP come sfondo in `mg_adware`
- **Cosa:** il desktop usa la foto originale «Bliss» (© Microsoft, nessuna licenza libera), eccezione decisa da valx. Nuovo asset `assets/wallpapers/bliss.jpg` (1600 × 1287, 264 KB), chiave `wallpaper_adware` in `ASSETS`, passato a `play` come `wallpaper`. Se manca resta la collina disegnata.
- **File:** `assets.config.js`, `minigames/index.js`, `mg_adware/` (`index.js`, `style.css`, `MANUALE.md`), `CREDITS.md`.
- **Aperto:** copiare il file nella cartella condivisa e avvisare il gruppo, altrimenti `assets.test.js` fallisce agli altri; confermare l'eccezione con il gruppo prima di pubblicare su Vercel.

## 2026-12-21 – Comandi touch nuovi: joystick, tocca e vai, fumetto d'azione, vibrazione
- **Cosa:** la croce direzionale non c'è più. Il giocatore da smartphone sceglie nelle impostazioni tra **joystick** (compare sotto il pollice; con il dito oltre il bordo si corre, prima non si poteva correre in touch) e **tocca e vai** (cammina fino al punto toccato lungo il percorso di `route.js`, a puntini; toccando un personaggio o un oggetto ci va e interagisce). **Fumetto d'azione** con icona pixel sopra ciò con cui si interagisce; anche il tasto A prende l'icona. In touch il suggerimento di testo è nascosto: lo sostituisce il fumetto. **Vibrazione** su urti, colpi, corsa, notifiche e tasti (Android con `vibrate`; iPhone con l'interruttore `<input switch>`, iOS 18 o successivo; altrove niente). Opzione **mancini**. Tasti A e B chiari dopo 4 s senza tocchi; icona del telefono quasi trasparente mentre si cammina, poi torna piano: sempre premibile. Margini `safe-area` per i tasti.
- **File:** `src/ui/input.js`, `src/ui/hud.js` (`bubble`, `moving`), `src/ui/dom.js` (`pixelIcon`, spostata da `phone.js`), `src/ui/phone.js` (impostazioni, vibrazione alle notifiche), `src/scenes/WorldScene.js`, `src/scenes/mirtilla.js` (esportati `tileOf` e `feet`), `src/main.js`, `src/config/game.config.js` (`TOUCH`), `src/logic/save.js` (campi `move` e `hand`, con valori predefiniti: nessuna migrazione), nuovo `src/logic/touch.js`, `index.html`, `it.js`/`en.js` (tolte le chiavi `touch.pad/up/down/left/right`); test `tests/touch.test.js` e `save.test.js`; CLAUDE.md §6.5 e §6.7.
- **Controlli:** `npm test` 156 su 157 (solo `mappa redhat`, già noto). Playwright a 844 × 390 in touch: joystick che cammina (4 tile/s) e corre (8 tile/s); tocca e vai verso un cartello (lo legge) e verso Mirtilla (parla); verso la fontana si ferma da solo; fumetto e icona su A; mancini; impostazioni; vibrazione senza `navigator.vibrate` (come su iPhone) senza errori; in tastiera il fumetto non compare; nessun errore in console.
- **Aperto:** mai provato su smartphone vero (soprattutto la vibrazione su iPhone e il multitouch joystick + A/B). Il percorso del tocca e vai non sa delle piante appena rotte (come Mirtilla). Modifiche non su GitHub: la cartella non è una copia Git.

## 2026-12-21 – Tocca e vai: niente più tremolio contro gli ostacoli
- **Problema (segnalato da valx):** con tocca e vai il personaggio a volte si bloccava e tutta la visuale tremava. Riprodotto con 160 tocchi a caso nei quattro villaggi: circa 70 casi. La causa non era un ostacolo: il personaggio superava il punto del percorso, tornava indietro e lo risuperava all'infinito (per esempio y tra 2724,8 e 2731,2 attorno a 2728,8). La fisica muove a passi fissi (60 al secondo, 6,4 px correndo), mentre il controllo di arrivo usava lo spostamento di un fotogramma, più corto sugli schermi a 90–120 Hz. Il controllo "fermo" non scattava perché la posizione cambiava sempre.
- **Correzione (`WorldScene.walkStep`, `tapAt`):** arrivo entro un passo di fisica (`physics.world.fps`); ci si ferma se il punto successivo non arriva entro il tempo di una tile più `TOUCH.stuckMs`; il percorso si ferma davanti a un ostacolo toccato invece di entrarci; l'ultimo passo va al centro della tile, non al punto esatto del tocco.
- **Controlli:** gli stessi 160 tocchi: nessun tremolio. Resta un solo caso lento, una deviazione legittima di 41 tile, percorsa in 4,8 s fino all'arrivo. Ostacoli toccati: arresto a 10–23 px, senza contatto. Cartello raggiunto e letto. `npm test` 156 su 157 (solo `mappa redhat`, già noto).

## 2026-12-21 – Tasti azione touch secondo il contesto, al posto di A e B
- **Cosa:** i tasti A e B non ci sono più. In basso a destra compaiono solo i tasti delle azioni possibili, con icona pixel e nome: *Parla*, *Avvia*, *Usa*, *Armadio*, *Leggi* per la cosa più vicina con cui si interagisce, *Colpisci* vicino a vegetazione o NPC che si possono colpire. Lontano da tutto non c'è nessun tasto; con una finestra aperta spariscono. *Colpisci* trova il bersaglio in qualunque direzione e il personaggio si gira verso di lui; vale anche per F da tastiera. Se non c'è nessun bersaglio, F resta com'era (colpo davanti, con l'avviso sugli NPC della storia). Il fumetto sopra l'oggetto resta. I tasti non si schiariscono più dopo qualche secondo: compaiono solo quando servono.
- **File:** `src/ui/hud.js` (`actions`, icone condivise con il fumetto), `src/scenes/WorldScene.js` (`hitTarget`, `attack`, `updateHint`), `index.html`, `it.js`/`en.js` (nuove chiavi `btn.*`; `key.action.keyboard` diventa `key.action`; tolte `key.action.touch`, `touch.action`, `touch.hit`); CLAUDE.md §6.7.
- **Controlli:** `npm test` 156 su 157 (solo `mappa redhat`, già noto). Playwright a 844 × 390: nessun tasto lontano da tutto; *Leggi* vicino al cartello; *Colpisci* vicino a un albero, che cade e il tasto sparisce; in tastiera torna «E: leggi il cartello»; nessun errore in console.

## 2026-12-21 – Comandi touch solo in modalità touch; clic per muoversi su PC
- **Cosa:** controllato che joystick, tocca e vai, fumetto, tasti azione, vibrazione, dissolvenza del telefono e opzioni delle impostazioni valgano solo in modalità touch (rilevata in automatico o scelta a mano). Corretti tre punti che valevano anche su PC: F colpiva il bersaglio vicino in qualunque direzione (torna «solo davanti»); il menu del tasto destro sul gioco era bloccato (torna normale); la classe dei mancini veniva impostata anche in tastiera (senza effetti visibili). Su PC un clic sinistro (o un tocco) sulla mappa porta il personaggio lì, senza la traccia a puntini; gli altri tasti del mouse non fanno nulla.
- **File:** `src/ui/input.js` (`applyMode`, `press`, menu contestuale), `src/scenes/WorldScene.js` (`attack`, `drawWalk`); CLAUDE.md §6.7.
- **Controlli:** `npm test` 156 su 157 (solo `mappa redhat`, già noto). Playwright a 1280 × 720 in modalità automatica, con mancino e tocca e vai impostati nel salvataggio: modalità tastiera, nessuna classe o comando touch; il clic su un cartello lo raggiunge e lo legge, senza puntini; il tasto destro non sposta e non blocca il menu; WASD cammina; telefono opaco in movimento; impostazioni con le sole Lingua, Controlli, Minimappa; F accanto a un albero, girati dall'altra parte, non lo colpisce. Tornati in touch: puntini e bersaglio automatico presenti.

## 2026-12-21 – Piano della presentazione dei comandi su smartphone
- **Cosa:** solo piano, nessun codice. Al primo avvio in modalità touch, dopo lingua e nickname: 3 schermate (panoramica dei comandi, scelta tra joystick e tocca e vai, riepilogo), poi una prova guidata facoltativa a White Hat con il riquadro Obiettivo. Nuovo campo previsto `tour` nel salvataggio; si rivede dalle impostazioni. La mano resta destrorsa per impostazione predefinita (già così: `hand: 'right'`), modificabile nelle impostazioni.
- **File:** `docs/tutorial_comandi_touch.md` (nuovo); CLAUDE.md §11.
- **Aperto:** 5 domande in fondo al piano; implementazione dopo i minigiochi.


## 2026-12-22 – Struttura del tutorial iniziale
- **Cosa:** solo struttura, nessun codice. Tutorial giocato di 8 passi guidato da Ada: telefono, movimento, minimappa, dialogo sullo scopo del gioco, mappa intera, impostazioni, prima attività, Enciclopedia. Sostituisce il piano della presentazione touch, che diventa il passo 2.
- **File:** `docs/tutorial_iniziale.md` (nuovo); nota in `docs/tutorial_comandi_touch.md`; CLAUDE.md §11.
- **Controlli:** percorsi calcolati con `route.js` sulla mappa vera: spawn → Ada 15 tile, Ada → Centro Password 61.
- **Aperto:** 3 domande in fondo al documento; la 2FA automatica dopo `wh_password` va fatta aspettare durante il passo 8.

## 2026-12-22 – Tutorial iniziale: la chiamata di Ada
- **Cosa:** implementati gli 8 passi di `docs/tutorial_iniziale.md`, con *Salta*, testi per tastiera e touch, percorso giallo sulla minimappa e pagina *Comandi* nelle impostazioni del telefono. Si vede una volta sola; se interrotto riparte dall'inizio. Mirtilla e la domanda della 2FA aspettano la fine. Ada ora compare sempre a White Hat. Il messaggio di Ada sostituisce la notifica di benvenuto (il testo `notif.welcome` resta per i salvataggi vecchi).
- **File:** `src/scenes/tutorial.js` (nuovo), `WorldScene.js`, `mirtilla.js`, `src/ui/phone.js`, `src/ui/minimap.js` (percorso con meta generica), `src/config/game.config.js` (`TOUR`), `src/logic/save.js` (campo `tour`, `needsTour`; nessuna migrazione), `src/main.js`, `index.html`, `it.js`/`en.js`; test in `save.test.js`; CLAUDE.md §6.5, §6.7, §11.
- **Controlli:** `npm test` 157 su 158 (solo `mappa redhat`, già noto). Playwright: percorso completo a 1280 × 720 in tastiera e a 844 × 390 in touch con joystick (inglese) e tocca e vai (italiano); ricarica a metà, *Salta*, ricarica dopo la fine e dopo il salto; 2FA dopo il tutorial. Il completamento di `wh_password` è stato simulato, non giocato.
- **Aperto:** mai provato su smartphone vero. Il lampione accanto ad Ada può coprire il giocatore che le arriva da destra (mappa di White Hat).

## 2026-12-22 – Piano del chatbot
- **Cosa:** solo piano, nessun codice. Chat con Ada nel telefono, con pulsante *Aiuto* nei minigiochi; funzione `api/chat.js` su Vercel; modello tramite AI Gateway senza chiave; conoscenza generata dai manuali dei minigiochi; limiti per giocatore, IP e totale; suggerimenti già scritti come riserva.
- **File:** `docs/chatbot_ada.md` (nuovo); CLAUDE.md §11.
- **Aperto:** 4 decisioni in fondo al piano. L'età dei giocatori decide il fornitore del modello.

## 2026-12-22 – Chat con Ada
- **Cosa:** chat con Ada, dichiarata come AI, nel telefono, dal pulsante *Aiuto* dei minigiochi e parlando con lei. Pulsanti con aiuti già scritti; domande libere a Gemini tramite Vercel. Nuovo passo nel tutorial, dopo le impostazioni. Prima versione del file di conoscenza: 11 attività.
- **File:** `src/ui/chat.js`, `src/data/hints.js`, `api/chat.mjs`, `api/_knowledge.mjs` (generato), `tools/gen_chat_knowledge.mjs`, `docs/chatbot_base.md`, `tests/chat.test.js`, `.env.example` (nuovi); `phone.js`, `minigames/index.js`, `context.js` (`activity`), `tutorial.js`, `WorldScene.js`, `index.html`, `it.js`/`en.js`; CLAUDE.md, LEGGIMI dei minigiochi, `docs/`. Nel manuale di `wh_password` tolto il pulsante *Analizza*, che non esiste più.
- **Controlli:** `npm test` 166 su 167 (solo `mappa redhat`, già noto). Playwright: tutorial fino al nuovo passo a 1280 × 720; chat sopra 8 minigiochi a 1280 × 720 (italiano) e 844 × 390 touch (inglese), con risposta dell'AI simulata.
- **Aperto:** attivazione su Vercel e prova con il modello vero (`docs/chatbot_ada.md` §9); tastiera a schermo su smartphone veri; `mg_trojan` e `mg_botnet` hanno il manuale ma entrano nella conoscenza solo quando saranno in `progress.js`.

## 2026-12-28 – La storia: Varco, personaggi, finale
- **Cosa:** implementata la sceneggiatura del gruppo (`docs/storia.md`). Prologo in casa, laboratorio di Ada, base di Trevor, accampamento di Joel, capitano Price, finale con FINE e poi gioco libero. Una macchina del tempo in ogni villaggio, unico modo di viaggiare: durante la storia solo avanti, poi avanti e indietro. Per andare avanti bastano i 3/4 delle sfide (`UNLOCK_SHARE`), tutte a Red Hat. A Red Hat la sfida di phishing è del capitano Ghost, gli NPC sono tutti soldati e l'allarme lo dà Price. Personaggi e testi delle sfide allineati (Ellie, Tommy Miller, Michael, Lucia, Vicky, Franklin).
- **Tolti:** `portal`, `FREE_TRAVEL`, sbarra animata di White Hat, passaggi sulla minimappa.
- **File:** `src/logic/story.js`, `src/scenes/story.js`, `src/ui/varco.js`, `tests/story.test.js`, `docs/storia.md`, `tools/varco_art.py`, `tools/gen_story_interiors.py` (nuovi); tre interni nuovi; le quattro mappe dei villaggi; `WorldScene.js`, `tutorial.js`, `mirtilla.js`, `minimap.js`, `dialog.js`, `quest.js`, `progress.js`, `save.js` (campo `story`), testi, manuali.
- **Corretto:** rientrando in un edificio mentre la porta si chiudeva il gioco si bloccava (`doors.js`).
- **Controlli:** `npm test` 385 su 385, `check_map.py` senza errori. Playwright: storia intera dalla casa a FINE e ritorno, porte, cancello, Ghost, worm all'ingresso; touch e inglese a 844 × 390.
- **Aperto:** disegno del Varco da approvare (§7.3). I 32 file dei personaggi nuovi sono su GitHub, come eccezione uguale agli altri (PR #53); vanno anche nella cartella condivisa.

## 2026-12-28 – Telefono: via l'app Notifiche, icone quadrate
- **Cosa:** tolta l'app Notifiche. Un banner apre l'Enciclopedia sulla voce nuova o, per i messaggi della storia e l'allarme, sul capitolo del villaggio. Eccezioni: 2FA e altre attività avviate da una notifica, messaggio di Ada nel tutorial. App in griglia, con icona quadrata colorata e nome sotto. Un banner arrivato con una finestra aperta aspetta che si chiuda prima di sparire. Il numero sull'icona del telefono conta solo le voci da leggere.
- **File:** `src/ui/phone.js`, `index.html`, `src/logic/notifications.js`, `src/scenes/tutorial.js`, `it.js`/`en.js`, `tests/progress.test.js`, `docs/chatbot_base.md`, CLAUDE.md §1 e §6.7.

## 2026-12-28 – Verifica delle interfacce
- **Cosa:** controllate tutte le schermate del motore e la prima schermata delle 19 attività. Corretti, su smartphone piccoli (667 × 375): lingua iniziale tagliata a destra, *Resto qui* tagliato nella finestra del Varco, istruzioni di `rh_incident`, `rh_packets` e `wh_2fa` che si aprivano già scorse; tasto di invio della chat portato a 44 px. Su schermi bassi (fino a 500 px) i pulsanti delle finestre di `rh_incident` e `rh_packets` restano sempre visibili in fondo.
- **File:** `index.html`, `rh_incident` e `rh_packets` (`index.js`, `style.css`), `wh_2fa/index.js`.
- **Controlli:** Playwright a 1920 × 1080, 1280 × 720, 1180 × 820, 844 × 390 e 667 × 375 (attività a 1280 × 720 e 667 × 375), italiano o inglese; `npm test` 385 su 385.

## 2026-12-29 – Pause fra le missioni, 2FA a sorpresa, icone del telefono, collisioni di casa e caserma
- **Pause (chieste da valx):** finita una missione, l'obiettivo di quella dopo, la notifica di chi richiama il giocatore e l'arrivo di Mirtilla o Ghost aspettano 10–15 s di esplorazione libera (`PACE`). I passi della stessa missione restano uno dopo l'altro. Dopo `rh_packets` nessun obiettivo finché non parte l'allarme.
- **2FA:** è un evento a sorpresa: capita 10–20 s dopo la fine di una missione, da quando `wh_password` è completata. Niente banner e niente squillo: il telefono si apre da solo sulla domanda. Non è mai l'obiettivo. Tolti dalla mappa e dalla legenda il telefono viola e «Doppia verifica (2FA)» sulla caserma (PR #55).
- **Icone del telefono:** le quattro app e il pulsante in alto a destra ridisegnati a colori, 24 × 24 pixel (`src/data/icons.js`).
- **Collisioni:** in `house_wh_home` e `house_wh_firestation` la parte alta dei mobili (`above`) copriva la testa di chi ci stava davanti, e sui divani e sulle scrivanie si camminava. Rifatti 17 mobili e oggetti con la regola nuova del CLAUDE.md §8.2 (`cut` in `Room.put`). Fuori, tolte le strisce di muro invisibile davanti alla casa e ai pilastri della caserma.
- **File:** `src/logic/pace.js`, `src/data/icons.js`, `tests/pace.test.js` (nuovi); `quest.js`, `phone.js`, `minimap.js`, `alarm.js`, `dom.js`, `mirtilla.js`, `WorldScene.js`, `minigames/index.js`, `progress.js` (`SURPRISES` al posto di `NOTIFY_ON_COMPLETE`), `game.config.js`, `index.html`, testi; le tre mappe con i due atlanti e i generatori; CLAUDE.md §1, §6.7, §8.2; manuali e conoscenza di Ada.
- **Controlli:** `npm test` 394 su 394, `check_map.py` senza errori. Playwright a 1280 × 720 in italiano: tempi dopo una sfida, dopo la quarta, dopo una ricarica, nel tutorial saltato e a Red Hat; 2FA con risposta sbagliata e giusta; Mirtilla; porte e collisioni. A 844 × 390 touch in inglese: telefono e domanda della 2FA.
- **Aperto:** mai provato su uno smartphone vero. Gli altri interni non sono stati ricontrollati con la regola nuova. Nella cartella condivisa vanno aggiornati `house_wh_home_props.png` e `house_wh_firestation_props.png`.

## 2026-12-29 – Asset su GitHub: controllati, regola nuova
- **Decisione (valx):** per ora la repository resta pubblica e contiene gli asset, come eccezione: solo quelli che il gioco usa. I pack originali restano fuori.
- **Controllo su un clone pulito di `main`:** nessun asset mancante, atlanti allineati alle mappe, fogli compatti aggiornati. Aperte nel browser tutte le mappe (anche con `?full`) e tutti i minigiochi: nessun file non trovato.
- **Mai usati, ma per ora restano** (deciso da valx; 19 file, 0,8 MB): `npc_iris`, `npc_esploratrice`, `npc_ragazzo`, `npc_mg_pubblicitaria`, `npc_boscaiolo`, `npc_erborista`, `npc_sentinella`, `postman1`, `postman3`, `barrier.png`. Sono in `TO_REMOVE` di `tests/assets.test.js`. Il generatore di `house_bh_sqli` cita ancora `npc_iris`, ma nella mappa c'è Franklin.
- **Causa corretta:** il `.gitignore` nascondeva personaggi, oggetti, foto e sfondi, quindi un asset nuovo poteva restare fuori senza avvisi. Ora Git li propone, e `npm test` fallisce se un asset usato non è in Git o se ce n'è uno di troppo.
- **File:** `.gitignore`, `tools/gen_characters.py`, `tests/assets.test.js`, CLAUDE.md (§2.2, §3, §5, §6.1, §8.1, §9, §10, §11), README.md.
- **Aperto:** togliere i 19 file mai usati; le licenze dei pack vanno verificate (CLAUDE.md §11).

## 2026-12-29 – `rh_osint`: nome doppio e foto facoltative
- **Cosa:** all'accettazione dell'ospedale di Red Hat ora c'è il «Sergente Elvio» (era «Sergente Dario», come il ragazzo dell'indagine). Cambia solo `label`: il nome dell'oggetto, che è la chiave nei salvataggi, resta `Dario`. `gen_osint_photos.py` salta le foto di cui manca l'originale: si possono aggiungere foto nuove senza avere tutta `foto_OSINT/`.
- **File:** `maps/house_rh_hospital.*`, `tools/gen_osint_photos.py`, `MANUALE.md` di `rh_osint`.
- **Foto:** aggiunte le 16 facoltative, generate da Alessandro con Gemini: skateboard, sei seguiti di Giada, post della home, bar. I file ridotti sono in `assets/osint/`; in `assets.config.js` 18 chiavi, perché gatto e buongiorno valgono anche per le storie. Restano disegnati il 67, la corsa di Bea, il disco e due avatar, come previsto.
- **Layout** (`style.css`, PR #58 con le correzioni di valx): su smartphone la guida di Price sta accanto al telefono (metà e metà) e si chiude toccando il telefono; il campo del nome nel rapporto non si taglia più. **Il testo resta grande come prima** (16–22 px): la PR lo portava a 12–13 px su smartphone e 15–18 su PC. Con la guida aperta il contenuto del telefono va in una colonna, *Suggerimento* e *Avanti* restano sempre visibili; identikit su due colonne; nell'elenco dei seguiti, su smartphone, niente *Segui*, così i nomi utente si leggono interi.
- **Controlli:** indagine intera nel browser fino al salvataggio a 1280 × 720 e 1536 × 730, e in touch a 810 × 330 e 667 × 331, in italiano e in inglese; con l'allarme acceso: chat con Ada, uscita e riavvio. Manca lo smartphone vero.

## 2026-12-29 – Minigiochi su smartphone: meno scorrimento
- **Problema (valx, video dal telefono):** con le barre del browser restano circa 810 × 330 px e il contenuto dei minigiochi ne aveva circa 214 in altezza: una o due righe visibili in PacketScope.
- **Soluzione:** in orizzontale, sotto i 500 px di altezza, la barra con *Esci* diventa una colonna a destra (`--rail`) e la striscia dell'obiettivo sparisce dopo 5 s (`goal-away`). È un blocco solo in `index.html`, valido per tutti i minigiochi; `bh_dos` e `bh_mitm` avevano già la colonna. Testo e pulsanti non sono stati rimpiccioliti per far stare le schermate.
- **Ritocchi per gioco** (in fondo ai loro `style.css`): PacketScope con menu e schede su una riga e Info a capo, senza scorrimento orizzontale; schede e titolo affiancati in `wh_crypto` e `wh_protocols`; tre colonne in `bh_phishing` e `phishing`; passi della guida nascosti in `rh_packets` e `rh_incident`.
- **Controlli:** `npm test` 395 su 395; a 1280 × 720 la geometria della prima schermata di 16 minigiochi è identica con e senza il blocco nuovo; a 810 × 330 e 667 × 331 touch (Chromium), prime schermate e percorsi a caso.
- **Aperto:** da provare su un iPhone vero. Scorrono ancora le liste, le mail e le schermate finali più lunghe.

## 2026-12-29 – Per cambiare villaggio servono tutte le sfide
- **Decisione (valx):** si passa al villaggio successivo solo con il 100% delle sfide (prima 3/4, cioè 4 su 5; a Red Hat erano già tutte). A White Hat contano anche la 2FA e Mirtilla.
- **Come:** `UNLOCK_SHARE = { default: 1 }`. Aggiornati i testi che parlavano di sfide «a scelta» o «che bastano» (Varco fermo, finale, Ada) e la conoscenza della chat.
- **Salvataggi già avviati:** chi è già in un villaggio successivo con 4 sfide su 5 prosegue; quella saltata si recupera dopo la fine.
- **Mirtilla ricontrollata nel browser** a 1280 × 720 (tempi veri: arrivata dopo 54 s) e a 810 × 330 touch (con `?mirtilla`): arrivo, dialogo, uscita e ritorno, sfida superata, saluto, salvataggio; poi Ada richiama al laboratorio.
- **File:** `progress.js`, `it.js`, `en.js`, `progress.test.js`, `api/_knowledge.mjs`, CLAUDE.md §1 e §8.3, `docs/storia.md`, `docs/chatbot_base.md`.
- **Controlli:** `npm test` 395 su 395.

## 2026-12-29 – Smartphone: schermo intero, visuale piena, mappa senza barre
- **Problema (valx, video da iPhone 14):** con le barre di Safari il gioco restava un riquadro 16:9 con bande nere, gli interni erano ancora più piccoli, le barre della mappa occupavano metà schermo e la X del telefono finiva sotto la barra di Safari.
- **Schermo intero** (`ui/screen.js`, `#gate`): richiesta all'avvio insieme a quella di ruotare, con un'animazione pixel. Pulsante su Android e iPad; su iPhone Safari non lo permette alle pagine, quindi si spiega come aprire il gioco dalla schermata Home (`manifest.json`, `icons/`). Si può continuare lo stesso. Voce *Schermo intero* anche nelle impostazioni del telefono.
- **Visuale** (`fitView`, `viewSize`): in touch riempie lo schermo e si adatta quando cambia; negli interni si avvicina finché la stanza lo copre. Su PC non cambia niente.
- **Mappa intera** sotto i 500 px di altezza: occupa tutto lo schermo; titolo, pulsanti e legenda ai lati. **Telefono:** mai più alto dello schermo, la X si vede sempre.
- **`?reset`** agisce una volta sola e sparisce dall'indirizzo: ricaricando la pagina i progressi restano.
- **Controlli:** `npm test` 396 su 396; Chromium con 844 × 390, 844 × 290 e 390 × 664 touch, finto iPhone e Android, e PC a 1280 × 720.
- **Aperto:** da provare su un iPhone vero (icona nella schermata Home, zona della fotocamera) e su Android vero (rotazione automatica).

## 2026-12-29 – Smartphone: titolo, colonna di *Esci* e testo (seconda prova di valx su iPhone 14)
- **Titolo iniziale:** la C di CyberQuest finiva sotto la fotocamera; la schermata iniziale ora rispetta i margini del telefono.
- **Colonna di *Esci* e *Chiedi ad Ada*:** da 104 a 76 px. iPhone lascia 47 px di margine su tutti e due i lati: da quello senza fotocamera ora se ne usano 16 (`notch-left`, `notch-right` in `ui/screen.js`; `--safe-l`, `--safe-r` in `index.html`). In tutto da 151 a 92 px. `bh_dos` e `bh_mitm`, che hanno una colonna loro: da 148 a 112 px.
- **Testo sotto i 500 px di altezza (chiesto da valx):** base dei minigiochi da 16–18 a 14 px, elenco di PacketScope 13,5; dialoghi 16, obiettivo 14, avvisi 15. Su PC non cambia niente.
- **Controlli:** tutti i minigiochi in Chromium a 844 × 390 con i margini di iPhone simulati, telefono girato dai due lati per due di loro.

## 2026-12-29 – Alberi che cadono, NPC che vanno a terra, sbarra del Centro Password (chiesti da valx)
- **Piante:** un albero colpito trema e perde foglie; all'ultimo colpo cade dalla parte opposta al giocatore e svanisce. Un cespuglio va in foglie. **NPC sconfitti:** cadono, restano a terra mezzo secondo e svaniscono in una nuvoletta; il dialogo arriva dopo la caduta. Con *riduci movimento* svaniscono e basta.
- **Come:** nei pack non ci sono questi disegni (solo un lampo rosso per chi è colpito, che gli NPC non hanno): si copiano le tile della mappa e i loro colori, senza immagini nuove.
- **Difetto corretto:** a Malware Groove, rompendo un albero, sparivano anche muretti e piante dietro. Ora si tolgono solo le tile dell'albero (`plantParts` in `logic/tiled.js`).
- **Sbarra:** quella con lo STOP nel parcheggio del Centro Password si alza quando ci si avvicina, dai due lati e anche correndo, e si richiude alle spalle. È il disegno animato già usato fino alla storia del Varco (`barrier.png`, che quindi non è più tra i file da togliere). Tocca e vai ci passa sotto; gli NPC che passeggiano la evitano come prima.
- **File:** `scenes/effects.js` (nuovo), `scenes/objects.js`, `doors.js`, `WorldScene.js`, `logic/tiled.js`, `config/`; `maps/whitehat` (.tmj e .tmx, oggetto `sbarra_parcheggio`); test in `maps.test.js`.

## 2026-12-29 – Red Hat: l'allarme è l'ultima missione (deciso da valx)
- **Cosa:** l'allarme suona solo dopo OSINT, pacchetti e sfida di Ghost, non più subito dopo i pacchetti. Ghost arriva come Mirtilla (20–60 s di esplorazione libera), quindi sempre prima dell'allarme.
- **Prima dell'allarme** la risposta all'incidente non si avvia e non ha segnaposto: prima si poteva fare andando al deposito server.
- **File:** `ALARM.after` in `game.config.js`, `ACTIVITIES.redhat` in `logic/progress.js`, `tooEarly` in `ui/alarm.js` (usata da `quest.js`, `minimap.js`, `pins.js`, `WorldScene.js`); test in `alarm.test.js`.

## 2026-12-30 – Mirtilla e Ghost dopo due sfide, attività riprovabili dopo una caduta di rete (deciso da valx)
- **Mirtilla e Ghost** arrivano dopo 2 sfide del villaggio (`GUEST_AFTER`), non più dopo la sola esplorazione. Da lì la loro sfida viene prima: davanti alle altre porte compare *Aspetta! C'è qualcuno che sta arrivando da te* e arrivano subito, anche durante la pausa fra le missioni. Restano lo sblocco con tutte le sfide, le pause e la 2FA a sorpresa.
- **Deposito server chiuso** finché non suona l'allarme, con un avviso.
- **Rete assente:** un minigioco che non riusciva a caricare il suo stile restava bloccato fino al ricaricamento della pagina, anche a rete tornata. Ora l'avviso dice di controllare la connessione e si può riprovare subito, tranne `wh_2fa` (il telefono si riaprirebbe da solo). Trovato dalla segnalazione di un compagno su `rh_osint`: errore riprodotto solo togliendo la rete.
- **File:** `progress.js`, `mirtilla.js`, `WorldScene.js`, `quest.js`, `alarm.js`, `minigames/index.js`, `game.config.js`, `it.js`, `en.js`, `progress.test.js`, `api/_knowledge.mjs`, CLAUDE.md §6.7 e §6.9, `docs/phishing_mirtilla.md`, `docs/chatbot_base.md`.
- **Controlli:** `npm test` e `check_map.py` superati. Playwright a 1280 × 720, con le sfide completate da sostitute: Red Hat in italiano fino all'allarme, anche senza rete; White Hat in inglese con la 2FA e poi Mirtilla; Mirtilla che arriva da sola dopo 47 s.
- **Aperto:** in touch provata solo la versione prima dell'unione con `main`.
