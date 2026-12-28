# Manuale: Botnet: la centrale (`mg_botnet`)

- **Autore:** Claude Code (sessione di valx)
- **Stato:** pronta (prototipo: tutte le prove della guida passate nella pagina di prova; non ancora provata dentro il gioco)
- **Aggiornato il:** 2026-12-20
- **Specifica:** nessuna in `docs/`; vale il prompt `Prompt_botnet_prototipo.md` della persona, adattato alla guida dei minigiochi (§8)

## 1. In breve
Il giocatore impara che **qualunque dispositivo connesso, di chiunque, può entrare in una botnet senza che nessuno se ne accorga**. Nella casa di una famiglia qualsiasi indica quali dispositivi un criminale potrebbe usare e scopre che lo sono tutti. Poi guarda la botnet crescere e lanciare un DDoS, aiuta la centrale a riconoscerlo e a fermarlo e infine rimette in sicurezza la casa. Dura circa 6–8 minuti.

## 2. Come si gioca
La finestra prende tutto lo schermo. In alto ci sono titolo, barra delle 4 fasi (✓ fatta, numero evidenziato per quella attuale) ed *Esci*. Sotto c'è una barra con il luogo e l'**obiettivo** del momento, e sotto ancora la scena.

**Movimento** (fasi 1, 3 e 4): il giocatore muove un personaggio a caselle, come nel gioco. Si usano frecce o WASD, oppure si tocca o si clicca un punto del pavimento e il personaggio ci va da solo. Toccando un oggetto, il personaggio lo raggiunge e lo usa. Vicino a un oggetto si illumina l'anello e in basso a destra compare il pulsante *E · Esamina: …* (E, Spazio o Invio). **E** usa sempre l'oggetto vicino (quello scritto sul pulsante); con Tab si sceglie un oggetto e **Invio** o **Spazio** ci portano il personaggio. Camminando con le frecce la scelta fatta con Tab si annulla. Ogni oggetto apre un pannello sopra la scena; finché è aperto, il personaggio è fermo.

Spiegazione in 3 schermate, saltabile se l'attività è già completata. Poi le 4 fasi:

1. **Casa connessa.** Una casa con soggiorno, cucina, cameretta e studio, e la nonna in poltrona. Ci sono 8 dispositivi più i **fornelli da cucina** (accanto al frigorifero), 9 oggetti in tutto, ognuno con "?" sopra. Esaminandone uno si risponde *Sì* o *No* e il segnalino mostra la risposta. Con tutti classificati compare *Scopri* nella barra dell'obiettivo. Il risultato dice "Ne avevi considerati sicuri N su 8", mostra per ognuno il punto debole e l'infezione passa da un dispositivo all'altro, mentre ognuno continua a funzionare. I fornelli sono l'unico oggetto che non si infetta (risposta giusta *No*): restano con lo scudo e il riquadro verde "✓ non infettabile" spiega che non hanno processore programmabile, memoria né connessione di rete. Il risultato aggiunge se li si era riconosciuti o no. Qui non si sbaglia: ogni risposta sbagliata diventa la lezione.
2. **La botnet cresce** (solo animazione, *Avanti* e *Indietro*, 4 schermate più un cartello). Racconta la storia della Malware Groove (`docs/malwaregroove_botnet.md`):
   - **La città:** isola isometrica (case con tetti, alberi, strade, la centrale con il **server centrale** su una piazza), 7 case numerate (tra cui il Comune, tetto ardesia) e 5 senza nome; a destra la legenda con nome e stato di ogni casa e del server centrale. Le case si infettano una dopo l'altra, la prima è "la casa di prima", e il contatore sale fino a 10.000.
   - **L'attacco:** accanto all'attaccante c'è il suo **server di comando (C&C)**, da cui partono linee rosse verso le case. Comando «tutti contro il server centrale!»: i bot volano verso il server centrale, che va in "SOVRACCARICO". La legenda ha anche la riga del C&C.
   - **Crolla il C&C:** il C&C lampeggia 3 volte (1 al secondo), fuma, ha la croce rossa e la scritta OFFLINE; le linee rosse si spezzano ma i bot continuano ad attaccare. Nessuno può più dare l'ordine di fermarsi.
   - **"Tanto tempo dopo…":** cartello su fondo verde scuro, "I bot non si sono mai fermati."
   - **La città, tanto tempo dopo:** stesse case negli stessi posti, ma diroccate (tetti sfondati, finestre buie, muschio, rampicanti), strade crepate con l'erba, palme e alberi della giungla con funghi luminosi, niente nuvole, luce verde cupa. La centrale resiste con le parabole e il muschio alla base; i bot volano ancora. In legenda ogni casa è "✕ senza rete" e il server centrale "ancora sotto attacco".
3. **La centrale.** Muri di cemento con il muschio, cavi che corrono sui muri come rampicanti, rack arrugginiti. Sul muro di fondo una **mappa dei quartieri**: un pallino per casa, linee verso la centrale. Le spie dei rack e le linee della mappa seguono lo stato: **rosse** (linee veloci) durante l'attacco, **gialle** dopo l'analisi, **verdi** (linee calme) a contromisure fatte; lo schermo della postazione 1 lampeggia rosso 1 volta al secondo finché c'è l'attacco. Si parla prima con il **responsabile sopravvissuto** (cappuccio, cuffie, toppe, faccia preoccupata), che spiega che la centrale è il cuore della città, che il C&C è spento e che i bot non si sono mai fermati; poi si usano le 3 postazioni in ordine: la freccia gialla indica dove andare e una postazione saltata risponde "Prima completa la postazione N". Ogni postazione apre un pannello largo:
   - **Monitoraggio:** tabella con 10 righe di traffico e domanda a 4 risposte. Dopo un errore compaiono la spiegazione e l'aiuto "Confronta il volume delle richieste dei dispositivi". Le righe non vengono segnate: i dispositivi da fermare li trova il giocatore nella postazione 2. Nel traffico i 4 attaccanti (812, 988, 905, 731 richieste/s) vanno tutti verso il server centrale `10.0.0.1` (`TARGET`) e i normali verso altri server della centrale (`10.0.0.x`). Il `10.3.0.120` manda 640 richieste/s, ma verso il server del censimento `10.0.0.5`: è l'esca. Ogni quartiere ha la sua rete `10.N.x.x` (N = numero della casa, `zoneOf` in `data.js`).
   - **Analisi:** 8 dispositivi con le richieste al secondo e l'IP destinatario ("812 richieste/s → 10.0.0.1"), da selezionare e confermare. Colpevole = tante richieste **e** destinatario il server centrale. L'esca è "Raccolta dati censimento · Comune": 640 richieste/s, ma verso `10.0.0.5`. Mittenti, richieste e destinatari degli anomali sono le stesse righe della postazione 1. Ogni voce mostra *colpevole, trovato*, *colpevole, mancato*, *normale, scelto per errore*, *non verso il server centrale, scelto per errore* (l'esca selezionata), *non partecipa all'attacco* (l'esca lasciata) o *normale*. Si corregge la selezione e si riconferma.
   - **Contromisure:** domanda a 4 risposte sull'attacco in corso, poi un abbinamento tra 4 difese (a sinistra) e 4 funzioni (a destra): si sceglie una difesa, poi la sua funzione. Ogni difesa ha colore e forma propri (■ ▲ ● ◆): la funzione abbinata mostra la stessa forma con il nome della difesa e una linea le unisce (tratteggiata finché non è verificata). Con *Verifica* gli abbinamenti giusti restano (linea piena, "✓ giusto") e quelli sbagliati si tolgono. Finite le contromisure le spie tornano verdi e il responsabile, sollevato, dice che bisogna tornare nella casa di prima (*Continua*).
4. **Rimetti in sicurezza.** Di nuovo nella casa, che ora è **il rifugio dei sopravvissuti** (solo in questa fase): pavimento con assi mancanti e crepe, carta da parati strappata, finestre sbarrate, rampicanti, muschio, calcinacci, casse e una branda, luce più cupa. All'arrivo un pannello lo spiega (*Continua*). I dispositivi sono negli stessi posti, ma solo **4 dispositivi** (router, frigorifero, telefono della nonna, webcam), uno per tipo di contromisura: password di fabbrica cambiata, accesso remoto spento, app infetta tolta, aggiornamento. Così si vedono tutte senza ripetere 8 volte la stessa cosa. Hanno l'insetto e l'anello rosso tratteggiato; gli altri 4 e i fornelli sono arredo. Esaminandolo si legge il punto debole e si sceglie una delle 3 contromisure. Con quella giusta compaiono lo scudo e l'anello verde. Con quella sbagliata compare la spiegazione e si riprova. Con tutti e 4 protetti arriva la notifica simulata del telefono in basso a destra; la barra dell'obiettivo dice che per gli altri dispositivi valgono le stesse regole e mostra *Avanti*, poi il riepilogo con 3 consigli e *Torna al gioco*.

**Soluzione completa:** Avanti, Avanti, Inizia. Fase 1: esaminare i 9 oggetti con qualunque risposta (giuste: Sì per gli 8 dispositivi, No per i fornelli), poi Scopri e Avanti. Fase 2: Avanti 4 volte. Centrale: parlare con il responsabile, poi postazioni 1, 2, 3. Monitoraggio: "Un attacco DDoS da molti dispositivi diversi", Avanti. Analisi: Router (casa di prima), Telecamera (negozio), Webcam (casa di prima), Lavagna digitale (scuola), **non** il censimento del Comune, Conferma, Continua. Contromisure: "Attivo il sistema anti-DDoS…", Avanti; ogni difesa con la funzione che la descrive (Firewall: lascia passare solo il traffico permesso; Rate limiting: limita le richieste al secondo; Anti-DDoS: filtra il traffico di un attacco in massa; Segmentazione: divide la rete). Verifica, Avanti, Continua. Fase 4: Continua, router 2ª, frigorifero 1ª, telefono 1ª, webcam 1ª. Avanti, Torna al gioco.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (dal modello, non modificata), cornice, mondo esplorabile (`world`), disegni SVG, scene delle fasi |
| `logic.js` | regole senza DOM: `allAnswered`, `countFalseSafe`, `countFalseRisk` (fornelli indicati come pericolosi), `spread`, `isRight`, `isAnomalous`, `isGuilty` (anomalo e verso `TARGET`), `checkSelection` (con l'esca a parte, `decoy`), `checkMatch`, `checkFix`, `isComplete`; movimento a caselle: `makeGrid`, `isFree`, `touches`, `findPath` (percorso più breve), `nearTarget`, `faceTo` |
| `data.js` | tempi e soglie (`TUNE`), dispositivi (`DEVICES`), oggetti non infettabili (`SAFE`: i fornelli), tutto ciò che si esamina nella fase 1 (`ITEMS`), contromisure giuste (`FIX_OK`), case, traffico, dispositivi da analizzare, risposte giuste (`QUIZ`), difese; mappe: `HOUSE` (casa), `CONTROL` (centrale), `TOWN` (villaggio) |
| `texts.js` | testi in italiano e inglese |
| `logic.test.js` | 16 test: logica con i casi limite, movimento, mappe (ogni oggetto raggiungibile), coerenza dei dati, testi it/en |
| `style.css` | aspetto (cornice ripresa da `mg_adware`) |
| `prova.html` | pagina di prova della guida, non modificata |

In `index.js`, `start` passa da `tutorial` a `house` e `reveal` (fase 1), a `town(0)`, `town(1)`, `town(2)`, `later` e `town(3)` (fase 2: crescita, attacco, C&C spento, cartello, città diroccata), a `control` con le postazioni `STATION[0..2]` e `match` (fase 3) e infine a `fix`, `notify` e `summary` (fase 4). `shell()` dà `show` (cambia scena e ferma timer e animazioni della precedente), `wait` ed `every` (timer legati alla scena) e `phase` (barra). `explore()` monta una scena esplorabile: barra dell'obiettivo, mondo, pulsante azione e `sheet()` (pannello che mette in pausa il mondo e alla chiusura riporta il focus sull'oggetto).

`world()` disegna la mappa in SVG (caselle da 48 unità, scalate per riempire lo schermo), crea gli oggetti come elementi con `role="button"` e `tabindex="0"`, e muove il personaggio con `requestAnimationFrame`: un passo ogni `TUNE.stepMs`, percorso con `findPath`. Gli oggetti più in basso del personaggio gli stanno davanti. Il ciclo si ferma con la scena.

Il villaggio è disegnato in `isoIsland`, `isoHouse`, `isoTree` e `isoServer` (proiezione isometrica `iso(i, j, z)`), dal fondo verso chi guarda. L'abbinamento disegna le linee in un SVG sopra la griglia, ricalcolate con un `ResizeObserver`.

I bot della fase 2 sono sempre `TUNE.bots` elementi SVG con `animateMotion` infinito: non si creano né si tolgono elementi durante l'animazione.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Velocità del personaggio | `data.js`, `TUNE.stepMs` | 170 ms per casella | circa 6 caselle al secondo |
| Oggetti non infettabili della fase 1 | `data.js`, `SAFE` | fornelli (`stove`) | risposta giusta *No*; ognuno ha posto in `HOUSE.devices`, disegno in `DEV` (`index.js`) e testo `texts.*.devices.<id>.name` e `.safe` |
| Dispositivi della fase 4 | `data.js`, `FIX_DEVICES` | router, frigorifero, telefono, webcam | quali si mettono in sicurezza; i test controllano che siano 4 con contromisure diverse |
| Disposizione di casa e centrale | `data.js`, `HOUSE`, `CONTROL` | 18 × 11 caselle | pavimenti, arredi che bloccano, posizione dei dispositivi e delle postazioni; i test controllano che tutto sia raggiungibile |
| Posizione di case, alberi e centrale nel villaggio | `data.js`, `TOWN` | caselle dell'isola 10 × 10 | disegno isometrico della fase 2 (strade sulle righe 4) |
| Ritmo dell'infezione nella casa | `data.js`, `TUNE.infectEvery` | 450 ms | pausa tra un dispositivo infetto e il successivo |
| Durata della crescita della botnet | `data.js`, `TUNE.spreadMs` | 5200 ms | tempo per accendere tutte le case |
| Dimensione della botnet | `data.js`, `TUNE.botnetSize` | 10000 | valore finale del contatore |
| Bot visibili | `data.js`, `TUNE.bots` | 14 | elementi che volano verso il server |
| Soglia di anomalia | `data.js`, `TUNE.anomaly` | 100 richieste/s | separa normali (< 20) e anomali (> 500) |
| Contromisure giuste | `data.js`, `FIX_OK` | indice 0–2 per dispositivo | va cambiato insieme all'ordine di `texts.*.devices.*.fixes` e `why` |
| Traffico e dispositivi analizzati | `data.js`, `TRAFFIC`, `ANALYSIS` | 10 righe, 8 dispositivi | i test controllano soglie, 4 colpevoli verso `TARGET`, i normali verso altri server, l'esca (unica, con un destinatario solo suo), router e webcam della casa tra i colpevoli, analisi coerente con il traffico |
| Server attaccato | `data.js`, `TARGET` | `10.0.0.1` (server centrale) | colpevole = anomalo e diretto qui (`isGuilty` in `logic.js`) |
| Ordine delle funzioni nell'abbinamento | `data.js`, `FUNCTIONS` | mescolato a mano | ordine a schermo |

## 5. Per l'integrazione
- **Nome:** Botnet: la centrale / Botnet: the control room
- **Voce dell'Enciclopedia** (capitolo Malware Groove):
  - IT (59 parole): **Botnet.** Una botnet è una rete di dispositivi infettati e controllati da remoto, spesso senza che i proprietari se ne accorgano. Può includere computer, telefoni, router, webcam e altri oggetti smart. Viene usata per attacchi DDoS, spam e furti di dati. Ci si difende cambiando le password di fabbrica, aggiornando i dispositivi e separando la rete degli oggetti smart.
  - EN (55 parole): **Botnet.** A botnet is a network of infected devices controlled remotely, often without their owners noticing. It can include computers, phones, routers, webcams and other smart objects. It is used for DDoS attacks, spam and data theft. You defend yourself by changing factory passwords, updating your devices and keeping smart objects on a separate network.
- **Come parte:** dal 2026-12-28 si avvia appena si entra nella centrale, senza mostrare l'interno (`activity` sulla porta `door_mg_botnet`, CLAUDE.md §8.3). All'uscita si è davanti alla porta, chiusa per 12 s. L'interno `house_mg_botnet` si vede solo se l'attività va in errore.
- **Dove sta nella mappa:** nell'interno `house_mg_botnet` (Centrale elettrica), davanti alla postazione 2, con Corrado, il responsabile sopravvissuto, accanto. La porta è nella centrale a nord-est di `malwaregroove`, vicino al cartello `mg_centrale_sign`. Le tre postazioni su cui si lavora sono dentro la finestra, come chiede la guida.
- **Richieste al motore** (da fare a mano, guida §8):
  1. `src/minigames/index.js`: `import { play as mgBotnet } from './mg_botnet/index.js';` e in `MINIGAMES` la riga `mg_botnet: c => mgBotnet(args(c, 'mg_botnet')),`.
  2. `src/logic/progress.js`: aggiungere `mg_botnet` ad `ACTIVITIES.malwaregroove`.
  3. `src/data/it.js` ed `en.js`: `act.mg_botnet`, `ency.mg_botnet.title`, `ency.mg_botnet.body` (testi qui sopra).
  4. **Notifica del telefono** (chiesta dal prompt): oggi la finestra mostra una notifica **simulata** prima del riepilogo. Per quella vera aggiungere a `NOTIFY_ON_COMPLETE` in `progress.js` una voce `mg_botnet`, con la sua chiave e i testi in `it.js`/`en.js`: "Stanotte il tuo router ha inviato 48.000 richieste a un sito che non conosci. Da adesso non più." / "Last night your router sent 48,000 requests to a site you don't know. Not any more." Se arriva quella vera, si può togliere la schermata `notify` in `index.js`, oppure tenerla come anticipo.
  5. Mappa: oggetto `activity` con `id = mg_botnet` (punto sopra).
  6. **Medaglie (RF-6.17):** nel codice non esiste un sistema di medaglie, quindi non è stato creato (come chiede il prompt).
- **Crediti:** nessuno. Tutti i disegni sono SVG scritti a mano in `index.js`. Niente asset dei pack, marchi o servizi reali. Gli indirizzi IP sono della rete privata `10.0.0.0/8` (RFC 1918): la città è una rete chiusa, server in `10.0.0.x` e un quartiere per casa in `10.N.x.x`. Nessun caso reale (per esempio Mirai): il team li aggiungerà dopo averli verificati.

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| media | Mai provata dentro il gioco vero: solo con `prova.html` | — | — | dopo l'integrazione, provare da PC e in modalità touch |
| media | I gatti bot del DoS citati dal prompt non esistono in questa copia del progetto (nessun minigioco del Black Hat): i bot sono disegnati qui | `index.js`, `BOT`, `town()` | — | quando ci sarà `bh_dos`, valutare se usare gli stessi disegni |
| bassa | Prima dell'integrazione la notifica del telefono è solo simulata nella finestra | `index.js`, `notify()` | fine della fase 4 | §5, punto 4 |
| bassa | I clic ripetuti entro 300 ms da un cambio di schermata vengono ignorati, di proposito (come in `mg_adware`). Un clic molto rapido subito dopo un cambio sembra "non preso" | `index.js`, `shell()` | doppio clic su *Avanti* | è voluto: evita di saltare schermate |
| bassa | A 844 × 390 il villaggio della fase 2 è a tutta larghezza e si scorre fino alla didascalia e ad *Avanti* | `style.css`, `.town-stage` nella media query | fase 2 su smartphone | voluto: altrimenti le scritte delle case sarebbero di 8 px |
| bassa | A 844 × 390 i segnalini sopra i dispositivi ("Sì", "No", numeri) sono piccoli (circa 11 px); lo stesso testo è sempre nel pannello e nell'obiettivo | `index.js`, `BADGE` | fase 1 su smartphone | ingrandire `BADGE.said` se serve |
| bassa | Con *riduci movimento* il personaggio cammina comunque una casella alla volta (è movimento comandato dal giocatore, nessun lampeggio); spariscono le altre animazioni | `index.js`, `world()` | — | se serve, spostamento istantaneo con `still()` |

## 7. Da completare
- [ ] Integrazione nel motore (§5)
- [ ] Prova dentro il gioco, da PC e da smartphone vero
- [ ] Rileggere i contenuti con il gruppo: contromisure sbagliate "plausibili", domande della centrale, testi delle difese
- [ ] Eventuali casi reali, verificati su una fonte (decisione del team)

## 8. Scelte e differenze dalla specifica
- **Struttura della guida, non del prompt:** il prompt chiedeva `src/logic/botnet.js`, `src/data/`, `game/tests/`, l'overlay in `index.html`, la modifica di `progress.js` e un interno `house_mg_botnet`. La guida dei minigiochi (che per le attività vale sul `CLAUDE.md`) vieta di toccare file fuori dalla cartella. La persona ha confermato: tutto sta in `mg_botnet/` e le integrazioni sono nel §5. Niente interno di prova: tutto si svolge nella finestra, come richiesto dalla persona.
- **Nessuna validazione dei dati all'avvio:** il progetto non ne ha una. I controlli (id unici, una sola risposta giusta, testi in entrambe le lingue) sono in `logic.test.js`.
- **A tutto schermo, con un personaggio da muovere** (richiesta della persona, 2026-12-20): l'attività non usa il riquadro centrato con il gioco sfocato dietro, ma prende tutto lo schermo; la casa e la centrale si esplorano a piedi. Lo stile è libero (SVG piatto e colorato, non quello dei pack), come la persona ha concesso.
- **Movimento a caselle, con tre modi equivalenti:** tastiera (frecce/WASD + E), tocco o clic sul punto di arrivo o sull'oggetto, Tab + Invio tra gli oggetti. Nessun joystick a schermo: il tocco basta e non copre la scena.
- **Pannelli sopra la scena:** domande e postazioni si aprono in un pannello che ferma il personaggio. A 1280 × 720 nessun pannello scorre.
- **Riepilogo finale in 1 schermata** (il prompt ne ammetteva fino a 3): i 3 messaggi stanno insieme in 3 riquadri.
- **Abbinamento senza trascinamento:** scegli la difesa, poi la funzione. Funziona con tocco e tastiera.
- **Domande a scelta:** con la risposta giusta restano visibili solo quella e la spiegazione, così il pannello non scorre.
- **Contatore della fase 2:** il prompt dice "circa 10.000"; il valore è in `TUNE.botnetSize`.

## 9. Verifiche
| Prova (guida §5) | Esito | Chi e quando | Note |
|---|---|---|---|
| Test automatici | ✅ | Claude Code, 2026-12-20 | `node --test "game/src/minigames/mg_botnet/*.test.js"`: 15/15 |
| 1. Fino alla fine, italiano | ✅ | Claude Code con Playwright, 2026-12-20 (versione esplorabile) | COMPLETATA camminando fino a ogni oggetto, tutti i controlli della pagina ✓; a 1280 × 720 nessun pannello scorre; console senza errori |
| 2. Inglese | ✅ | idem | COMPLETATA, nessun testo italiano nelle schermate |
| 3. Esci e riavvia | ✅ | idem | USCITA, poi riparte da "1 di 3" |
| 4. Esc | ✅ | idem | USCITA |
| 5. Errori | ✅ | idem | risposte sbagliate in monitoraggio, analisi, contromisure, abbinamento e fase 4: sempre una spiegazione e si può riprovare |
| 6. Già completata | ✅ | idem | *Salta la spiegazione* porta alla fase 1 |
| 7. Solo tastiera | ✅ | idem | frecce per camminare, E per usare l'oggetto vicino; Tab tra gli oggetti e Invio (il personaggio ci va da solo); nel pannello Tab gira tra i suoi pulsanti più *Esci*; chiuso il pannello il focus torna sull'oggetto |
| 8. 844 × 390 | ✅ | idem | COMPLETATA; i pannelli lunghi e il villaggio scorrono, come la guida ammette sullo smartphone |
| 9. Clic veloci | ✅ | idem | 12 clic di fila sul pavimento, poi su un oggetto: nessun errore, il personaggio arriva e apre il pannello giusto |
| Animazioni ridotte | ✅ | idem | con `prefers-reduced-motion` infezione e crescita compaiono subito (7 case, 10.000), nessun bot |
