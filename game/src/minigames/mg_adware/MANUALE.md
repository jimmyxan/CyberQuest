# Manuale: Adware: il desktop invaso (`mg_adware`)

- **Autore:** Claude Code (sessione di valx)
- **Stato:** pronta
- **Aggiornato il:** 2026-12-16
- **Specifica:** nessuna, concordata a voce

## 1. In breve
Il giocatore accende un vecchio computer che si riempie di pubblicità. Impara che chiuderle non serve, che a generarle è un processo, come riconoscerlo in Gestione attività e perché, dopo averlo terminato, serve ancora l'antivirus. Dura circa 4–6 minuti.

## 2. Come si gioca
1. **Spiegazione, 3 schermate:** cos'è l'adware, come entra, da quali tre parti è fatto. Se l'attività è già completata si può saltare.
2. **Desktop:** dopo l'avvio arriva la prima pubblicità. Le finestre si chiudono con la X e si trascinano dalla barra del titolo. Ogni chiusura ne apre altre; cliccare sull'annuncio o sulla X finta ne apre di più, con un fumetto che spiega perché.
3. **Invasione:** dopo 5 chiusure, o con metà del limite di finestre aperte, lo schermo si riempie e un messaggio indirizza a Gestione attività.
4. **Gestione attività:** 10 processi ordinabili per nome, CPU e memoria; scegliendone uno si vedono descrizione, editore e percorso. *Termina processo* chiede conferma.
5. **Antivirus Baluardo:** scansione completa, 3 elementi trovati, *Rimuovi tutto*.
6. **Fine:** riepilogo e tre consigli, *Torna al gioco*, `play` restituisce `true`.

Errori, tutti spiegati e mai bloccanti: processo di sistema (il sistema rifiuta), programma legittimo (si chiude davvero, ma le pubblicità continuano), antivirus prima di terminare il processo (file in uso), *Ignora*. Dal secondo errore in Gestione attività compare un aiuto.

**Soluzione completa:** Avanti, Avanti, Accendi il computer. Gestione attività (nella barra, si può aprire subito), `svcupdate.exe`, Termina processo, Termina. Apri l'antivirus, Scansione completa, Rimuovi tutto, Torna al gioco.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (dal modello, non modificata), cornice, disegni SVG, gestore di finestre, attività |
| `logic.js` | regole senza DOM: pubblicità da aprire, invasione, esito di *Termina*, carico, ordinamento, antivirus, posizioni |
| `data.js` | tempi e limiti (`TUNE`), annunci, processi, minacce, file della scansione |
| `texts.js` | testi in italiano e inglese |
| `logic.test.js` | 8 test di logica, dati e testi |
| `style.css` | aspetto |

In `index.js`, `start` passa da `tutorial` a `boot` a `desktop`. Dentro `desktop`, `state.phase` vale `popups`, `flood`, `killed`, `clean`. Funzioni principali: `spawn` e `act` (pubblicità), `checkFlood` e `fillUp` (invasione), `openTask` e `killed` (Gestione attività), `openShield` (antivirus), `message` (finestra che blocca il resto), `ending`.

`windows()` gestisce tutte le finestre. Per restare fluido sposta solo con `transform`, scrive al massimo una volta per fotogramma, non legge misure durante il trascinamento e ordina con `z-index`. Le animazioni girano solo nella finestra in primo piano. Se aggiungi effetti, mantieni queste regole.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Limite di pubblicità | `data.js`, `capDesktop` / `capPhone` | 18 / 10 | quanto si riempie lo schermo |
| Inizio dell'invasione | `data.js`, `closesToFlood` | 5 chiusure | durata della prima fase |
| Ritmo delle pubblicità | `data.js`, `firstAd`, `idleAd`, `respawn`, `floodEvery` | 1600, 5000, 320, 130 ms | quanto sono insistenti |
| Scansione e rimozione | `data.js`, `scan`, `remove` | 6500, 550 ms | attesa |
| Aiuto | `data.js`, `hintAfter` | 2 errori | difficoltà |
| Processi e annunci | `data.js`, `PROCESSES`, `ADS` | 10 e 16 | ogni id nuovo vuole i testi in `texts.js`; un annuncio anche il disegno in `ART` e i colori in `style.css` |

## 5. Per l'integrazione
- **Nome:** Adware / Adware
- **Voce dell'Enciclopedia**, massimo 60 parole per lingua:
  - IT: L'adware è un malware che mostra pubblicità non richiesta per guadagnare su annunci e clic. Entra spesso con programmi gratuiti, falsi aggiornamenti ed estensioni del browser. Chiudere le finestre non basta: si trova il processo in Gestione attività, guardando CPU, editore e percorso, lo si termina, poi l'antivirus rimuove file, avvio automatico ed estensioni.
  - EN: Adware is malware that shows unwanted ads to earn money from views and clicks. It often arrives with free programs, fake updates and browser extensions. Closing the windows is not enough: find the process in Task Manager by checking CPU, publisher and path, end it, then let the antivirus remove the file, the automatic startup and the extensions.
- **Dove sta nella mappa:** Malware Groove, oggetto `activity` `mg_adware` davanti al computer al centro dell'ufficio abbandonato a sud-est (x 3096, y 2284). I computer a nord-est restano liberi per `mg_botnet`.
- **Id:** `mg_adware`, approvato da valx; è in CLAUDE.md §1, nella guida §1 e nel cartello del villaggio. È obbligatoria per aprire il passaggio verso Red Hat.
- **Richieste al motore:** Nessuna. Il gioco passa a `play` il parametro facoltativo `wallpaper` (percorso della foto, `wallpaper_adware` in `assets.config.js`). Senza, o se il file manca, resta la collina disegnata `WALL`: è quello che si vede in `prova.html`.
- **Crediti:** Sfondo del desktop: foto «Bliss» di Charles O'Rear, © Microsoft, **senza licenza libera** (vedi §8 e `CREDITS.md`). Il resto è disegnato in CSS e SVG. Composizione, colori e alcune scritte degli annunci ricalcano due immagini di riferimento scelte da valx (`i.redd.it/244mobn0rimb1.png`, di u/theinkskeleton, e un fotogramma con il sito fittizio yzzerd.com, da Pinterest).

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| media | Mai provata su uno smartphone vero | tutto | – | provarla, soprattutto il trascinamento |
| bassa | Su smartphone scorrono la tabella dei processi, l'elenco delle minacce e il riepilogo finale: il pulsante può stare sotto | `style.css`, `.wb` | 844 × 390 | ammesso dalla guida §3 |
| bassa | Chiudere l'antivirus durante la rimozione la annulla: si ripete la scansione | `index.js`, `openShield` | X durante "Rimozione in corso" | voluto |

## 7. Da completare
- [ ] Prova su smartphone vero
- [x] Prova dentro il gioco: avvio dal computer, uscita a metà, completamento, salvataggio, voce dell'Enciclopedia. Trascinamento con 18 finestre e CPU rallentata 4×: 95° percentile 6,7 ms

## 8. Scelte e differenze dalla specifica
- **Eccezione a CLAUDE.md §6.8, decisa da valx:** disposizione e colori ricordano i desktop dei primi anni 2000. Sistema (Panorama 2003), antivirus (Baluardo), annunci e loghi sono inventati. Alcuni nomi di processi (`svchost.exe`, `lsass.exe`, `explorer.exe`…) sono quelli reali, perché riconoscerli è parte di ciò che si impara.
- **Eccezione a guida §1 (niente immagini esterne) e CLAUDE.md V-6 (licenze), decisa da valx il 2026-12-16:** lo sfondo è la vera foto di Windows XP. Sta in `assets/wallpapers/bliss.jpg`, fuori da Git: non va caricata su GitHub, ma Vercel la pubblica con il resto di `assets/`. Per toglierla basta levare `wallpaper` in `minigames/index.js`.
- **Annunci ricalcati dalle immagini di riferimento**, su richiesta di valx, ma ridisegnati: le immagini originali contengono foto di persone reali, un marchio vero e opere altrui (guida §1, CLAUDE.md §6.8 e V-6). Siti e prodotti sono inventati.
- L'annuncio `error` si finge un messaggio del sistema: i due pulsanti aprono entrambi altra pubblicità e un fumetto lo spiega. L'annuncio `dvd` usa il nickname, per far vedere che l'adware conosce chi lo subisce.
- I pulsanti riduci e ingrandisci degli annunci sono solo disegnati.
- Le icone si aprono con un solo clic, per funzionare uguali con il tocco.
- Gli annunci si muovono ma non lampeggiano (RNF-9.1).
- Nomi di file e percorsi sono gli stessi nelle due lingue.

## 9. Verifiche
Prove fatte con Playwright (Chromium) su `prova.html`.

| Prova (guida §5) | Esito | Chi e quando | Note |
|---|---|---|---|
| Test automatici | ✅ | Claude Code, 2026-12-16 | 8 su 8, `logic.js` coperto al 100% delle righe |
| 1. Fino alla fine, italiano | ✅ | Claude Code, 2026-12-16 | |
| 2. Inglese | ✅ | Claude Code, 2026-12-16 | nessun testo in italiano |
| 3. Esci e riavvia | ✅ | Claude Code, 2026-12-16 | uscita durante l'invasione |
| 4. Esc | ✅ | Claude Code, 2026-12-16 | |
| 5. Errori | ✅ | Claude Code, 2026-12-16 | tutti i 9 processi sbagliati, antivirus troppo presto, *Ignora*, clic sull'annuncio, X finta |
| 6. Già completata | ✅ | Claude Code, 2026-12-16 | |
| 7. Solo tastiera | ✅ | Claude Code, 2026-12-16 | |
| 8. 844 × 390 | ✅ | Claude Code, 2026-12-16 | anche trascinamento con tocco simulato |
| 9. Clic veloci | ✅ | Claude Code, 2026-12-16 | 120 chiusure in 3 s |

Altre prove: nessuno scorrimento a 1280 × 720, 1366 × 768, 1440 × 900 e 1920 × 1080; percorso completo con *riduci movimento*.

**Fluidità** (trascinamento con 18 pubblicità aperte, CPU rallentata 4×, sul Mac di valx): a 1280 × 720 mediana 5,5 ms per fotogramma, 95° percentile 6,4 ms (con gli annunci attuali); a 1920 × 1080 5,6 ms e 6,4 ms (con i primi annunci). Il limite per 60 fotogrammi al secondo è 16,7 ms. Il rallentamento riguarda solo la CPU, non la scheda grafica.
