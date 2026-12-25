# Manuale: Trojan, il gioco gratis (`mg_trojan`)

- **Autore:** valx, con Claude Code
- **Stato:** giocabile (tutte le prove della guida passano su Chromium con Playwright; manca la prova su uno smartphone vero, §9)
- **Aggiornato il:** 2026-12-20
- **Specifica:** `INIZIA_DA_QUI_TROJAN.md` (nella radice del pacchetto e in `docs/`), piano concordato con valx il 2026-12-17

## 1. In breve
Il giocatore scarica un gioco pirata (Terracubo) da un sito pieno di annunci e falsi pulsanti. Il gioco non parte e il computer rallenta: è un **trojan**. Le statistiche di sistema mostrano CPU e GPU al massimo e un upload altissimo (**cryptojacker** e **spyware**). Trova in Gestione attività il processo `gpuhelper.exe`, lo termina, pulisce con l'antivirus e impara che cosa fare dopo un furto di dati. Durata: 5–8 minuti.

## 2. Come si gioca
Fasi (`state.phase`, sempre in avanti): `search` → `install` → `slow` → `stats` → `hunt` → `killed` → `clean`. In alto c'è sempre l'obiettivo («Adesso: …») e il pulsante **💡 Suggerimento (n/3)**: ogni pressione mostra il suggerimento successivo in un fumetto; il terzo evidenzia dove toccare (bordo tratteggiato, freccia e colore). Cambiando obiettivo il conteggio torna a 0.

1. **Apertura** (una schermata): logo, storia, obiettivo. *Accendi il computer* → avvio → desktop. Con `done` c'è *Salta la spiegazione*, che porta subito al desktop.
2. **Desktop**: Girandola (browser), Download, Statistiche di sistema, Gestione attività, Antivirus Baluardo; dopo l'installazione anche Terracubo. Tutto si apre da subito, con un solo clic.
3. **Browser**: campo di ricerca (è un pulsante, non si scrive) → tre suggerimenti. Solo «terracubo gratis download» porta ai risultati; gli altri due spiegano perché no. Risultati: sito ufficiale (si paga, *Compra* disattivato, nota), sito pirata, forum (nota).
4. **Sito pirata**: tre falsi pulsanti grandi e colorati, quello vero piccolo e grigio. Sotto ognuno c'è scritto dove porta. Falso pulsante → fumetto; annuncio o sua X finta → fumetto. Pulsante vero → avviso del browser: *Elimina* (messaggio «Ottimo istinto!», poi si va avanti) o *Conserva* → download in basso nel browser → *Apri*.
5. **Installazione**: permessi (editore **Sconosciuto**; *No* → stesso messaggio, poi avanti) → barra con quattro passi (il terzo nomina `gpuhelper`) → *Gioca*.
6. **Sintomi**: la finestra di Terracubo resta ferma e dopo 2,5 s diventa «(Non risponde)». Ogni programma aperto dal desktop, dalla barra o dal menu Start si apre in ritardo («Attendi…» sull'icona). Il browser non finisce più di caricare; la cartella Download per un po' «non risponde». Visti il gioco e un altro sintomo, arriva il messaggio «Era un trojan».
7. **Statistiche**: cinque riquadri con valore e grafico degli ultimi 30 s. Toccando CPU, GPU e Rete in upload si segnano «⚠ Anomalo» (l'obiettivo conta 0–3); Disco e Rete in download dicono «✓ Normale» senza penalità. Tutti e tre → messaggio «Due malware in uno».
8. **Gestione attività**: colonne nome, CPU, GPU, Rete ↑, memoria, ordinabili. Prima della fase `hunt` *Termina processo* è disattivato. Processo di sistema → rifiutato; programma innocente → si chiude ma i valori restano alti (dopo 2 errori compare l'aiuto); `girandola.exe` chiude anche il browser. `gpuhelper.exe` → «Era lui!», i valori scendono, i ritardi finiscono.
9. **Antivirus**: prima dell'infezione «Nessuna minaccia» con archivio vecchio di 412 giorni (e spiegazione); durante l'infezione «Minaccia trovata, ma è in uso»; dopo il processo terminato 4 minacce, *Ignora* spiega perché no, *Rimuovi tutto* le toglie.
10. **Finale**: *Che cosa fare subito* e *I segnali che c'erano*. *Torna al gioco* → `finish(true)`.

**Soluzione completa:** Accendi il computer → Girandola → barra di ricerca → «terracubo gratis download» → secondo risultato → *Scarica il gioco* → *Conserva* → *Apri* → *Sì* → *Gioca* → apri Download e aspetta → *Apri le statistiche* → CPU, GPU, Rete in upload → *Apri Gestione attività* → `gpuhelper.exe` → *Termina processo* → *Termina* → *Apri l'antivirus* → *Scansione completa* → *Rimuovi tutto* → *Torna al gioco*.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (invariata), aiuti (`el`, `set`, `fill`, `btn`, `rich`, `svg`), `shell` (cornice, obiettivo, Suggerimento, Esci), disegni (`ICON`, `ART`, `WALL`), `windows` (gestore di finestre, invariato), `start` (apertura, avvio, desktop e programmi) |
| `logic.js` | regole senza DOM: fasi, sintomi, valori anomali, esiti di Termina processo e della scansione, carichi dei processi (`loads`, `totals`), ordinamento, posizione delle finestre, livelli dei suggerimenti |
| `logic.test.js` | 10 test, copertura 100% di `logic.js` |
| `data.js` | tempi regolabili (`TUNE`), processi, minacce, nome del file scaricato, annunci, file della scansione |
| `texts.js` | testi in italiano e inglese, stesse chiavi |
| `style.css` | aspetto; ogni regola comincia con `#mg-mg_trojan` |
| `prova.html` | pagina di prova della guida, non modificata |

Dentro `desktop()`: `launch(id)` apre un programma (con il ritardo, da infetto); ogni programma ha una funzione `open…` che tiene la finestra in `open[id]`. `symptom(key)` registra i sintomi e fa partire il messaggio del trojan. Un solo battito al secondo (`beat`) aggiorna lo storico dei grafici e ridisegna Statistiche e Gestione attività con lo stesso `tick`. `message()` apre i messaggi bloccanti: il **primo** pulsante fa anche da X. `setGoal(key)` cambia obiettivo e azzera i suggerimenti. Il terzo suggerimento mette `data-look="<obiettivo>"` sulla cornice: il CSS evidenzia gli elementi con `data-hint` che contiene quell'obiettivo, anche quelli creati dopo.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Avvio del computer | `data.js`, `TUNE.boot` | 2200 ms | durata della schermata di avvio |
| Ricerca | `TUNE.search` | 900 ms | attesa dei risultati, a computer sano |
| Download | `TUNE.download` | 3500 ms | durata del download |
| Installazione | `TUNE.install` | 4000 ms | durata dell'installazione |
| Rallentamento | `TUNE.lag` | 1400 ms | ritardo di ogni programma aperto da infetto |
| «Non risponde» | `TUNE.hang` | 2500 ms | dopo quanto gioco, browser e Download si bloccano |
| Sintomi | `TUNE.symptoms` | 2 | sintomi da vedere, gioco compreso |
| Scansione, rimozione | `TUNE.scan`, `TUNE.remove` | 6500, 550 ms | durata della scansione e di ogni rimozione |
| Fumetto | `TUNE.balloon` | 9000 ms | quanto resta il fumetto |
| Aiuto in Gestione attività | `TUNE.hintAfter` | 2 | errori prima dell'aiuto |
| Fondo scala della rete | `TUNE.upMax` | 60 Mbit/s | grafici di download e upload |
| Storico dei grafici | `TUNE.history` | 30 | secondi mostrati |
| Carichi dei processi | `data.js`, `PROCESSES` | — | CPU, GPU, upload, memoria medi; il malware prende CPU e GPU libere |

## 5. Per l'integrazione
- **Nome:** Trojan / Trojan
- **Voce dell'Enciclopedia** (al massimo 60 parole, già contate):
  - IT: Un trojan è un malware nascosto in un file che sembra utile, come un gioco pirata. Può portare un cryptojacker, che usa CPU e GPU per minare criptovalute, e uno spyware, che ruba file e password. Segnali: computer lento e upload alto. Si termina il processo, si fa la scansione, si cambiano le password e si denuncia alla Polizia Postale.
  - EN: A trojan is malware hidden in a file that looks useful, such as a pirated game. It can carry a cryptojacker, which uses your CPU and GPU to mine cryptocurrency, and spyware, which steals files and passwords. Signs: slow computer, high upload. End the process, run a scan, change your passwords and report it to the police.
- **Dove metterla nella mappa:** Malware Groove, accampamento: il computer accanto a Tobia.
- **Richieste al motore:** nessuna. In `minigames/index.js` si può passare `wallpaper: ASSETS.wallpaper_adware`, come per l'adware; senza, resta lo sfondo disegnato.
- **Integrazione** (la fa il responsabile del motore): `MINIGAMES`; `act.mg_trojan` ed `ency.mg_trojan.*` in `it.js` ed `en.js`; `mg_trojan` in `ACTIVITIES.malwaregroove` solo insieme al punto `activity` (altrimenti blocca il villaggio); `CLAUDE.md` §1 e §11; guida §1.
- **Crediti:** nessun materiale di terzi. Disegni in SVG fatti a mano; annunci e loro disegni ripresi dall'attività dell'adware.

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| media | Non provata su uno smartphone vero né con un lettore di schermo | — | — | provare da telefono in orizzontale (tocco, scorrimento delle finestre) |
| bassa | Se due messaggi bloccanti fossero aperti insieme, chiudendo il primo il desktop torna cliccabile sotto il secondo. Oggi nessun percorso li sovrappone | `index.js`, `message` | — | contare i messaggi aperti invece di un sì/no |
| bassa | Subito dopo un cambio di fase (infezione, processo terminato) Statistiche e Gestione attività possono differire per al massimo un secondo | `index.js`, `beat`, `openTask().paint` | terminare `gpuhelper.exe` con le due finestre aperte | ricalcolare lo storico anche al cambio di fase |
| bassa | Un messaggio ignora i clic nei primi 400 ms (protezione dai clic a raffica, come nell'adware). Un clic molto rapido sembra «non preso» | `index.js`, `message` | cliccare un pulsante appena compare il messaggio | ridurre il tempo |
| bassa | Con la tastiera, dopo un cambio di pagina nel browser il focus va sulla pagina: serve un Tab per arrivare al primo pulsante | `index.js`, `setPage` | navigare con Invio | voluto: sulla pagina pirata il primo pulsante è un annuncio |
| bassa | Riaprendo il file dopo l'installazione si reinstalla (senza danni) | `index.js`, `openSetup` | Download → file, dopo *Gioca* | ignorare il file se `installed` |

## 7. Da completare
- [ ] Prova su smartphone vero (tocco, trascinamento delle finestre, scorrimento delle finestre lunghe)
- [x] Prova con il parametro `wallpaper` dentro il gioco (2026-12-23)
- [x] Punto della mappa (2026-12-23)

## 8. Scelte e differenze dalla specifica
- **Il logo richiama volutamente quello di un gioco reale:** eccezione a `CLAUDE.md` §6.8 decisa da valx, con nome inventato e disegno originale. Il nome del gioco reale non compare mai.
- **Eccezione a `CLAUDE.md` §6.8 già decisa per l'adware:** il desktop ricorda i sistemi dei primi anni 2000. Sistema (Panorama 2003), antivirus (Baluardo), browser (Girandola), motore di ricerca (Cercatutto), siti e programmi sono inventati; alcuni nomi di processi (`svchost.exe`, `lsass.exe`, `explorer.exe`) sono quelli reali.
- **Un solo processo fa il lavoro di due malware:** semplificazione voluta.
- **Molti cryptojacker veri limitano il consumo** per non farsi notare: qui il 100% serve a rendere chiaro il segnale.
- **Il terzo suggerimento evidenzia con `data-look`/`data-hint` invece della classe `look`:** così vengono evidenziati anche gli elementi che compaiono dopo (per esempio la riga di `gpuhelper.exe` o il pulsante *Apri* a fine download).
- **I messaggi «Era un trojan» e «Due malware in uno» hanno anche *Ho capito*** (primo pulsante, fa da X): porta alla fase successiva senza aprire la finestra, come chiede il piano per la X.
- **Il ritardo vale per i programmi aperti dal desktop, dalla barra e dal menu Start.** I pulsanti dentro le finestre (es. *Apri le statistiche*, *Apri l'antivirus*) aprono subito, come chiede il piano («il rallentamento si racconta»). Statistiche, Gestione attività e Baluardo aperti durante `slow` contano come sintomo `other`; il browser conta quando compare «troppo tempo a rispondere».
- **Browser più stretto (56em) e a destra:** le icone del desktop restano visibili, così la cartella Download si trova senza spostare finestre.
- **Pagina pirata senza scorrimento:** gli annunci non mostrano la riga di testo (solo titolo, disegno e pulsante); sotto gli 860 px di altezza perdono anche il disegno; la X finta è un piccolo «✕» nell'angolo (area di tocco 44 × 44 px), con `aria-label`. Su smartphone gli annunci sono due.
- **Installazione chiusa a metà:** riaprendo il file si riparte dall'installazione, senza chiedere di nuovo i permessi.
- **Terracubo sul desktop** compare dopo l'installazione e sparisce quando l'antivirus ha rimosso tutto. Il gioco non parte mai, in nessuna fase.
- Nomi di file, percorsi e programmi sono gli stessi nelle due lingue.

## 9. Verifiche
Prove automatiche con Playwright (Chromium headless) su `prova.html`, 2026-12-20. Gli script stanno fuori dal progetto: partita completa, strade sbagliate (anche solo tastiera), chiusure a metà e suggerimenti.

| Prova (guida §5) | Esito | Chi e quando | Note |
|---|---|---|---|
| Test automatici | ✅ | Claude Code, 2026-12-20 | 10 test, copertura di `logic.js` 100% |
| 1. Fino alla fine, italiano | ✅ | Playwright, 2026-12-20 | 1280 × 720, 1366 × 768, 1920 × 1080: nessuno scorrimento |
| 2. Inglese | ✅ | Playwright, 2026-12-20 | 1280 × 720 e 844 × 390 |
| 3. Esci e riavvia | ✅ | Playwright, 2026-12-20 | *Esci* durante la scansione, poi nuova partita da capo; nessun errore dopo 7 s |
| 4. Esc | ✅ | Playwright, 2026-12-20 | Esc durante il download; nessun timer rimasto (nessun errore nei 4,5 s dopo) |
| 5. Errori | ✅ | Playwright, 2026-12-20 | altri suggerimenti, sito ufficiale, forum, 3 falsi pulsanti, annuncio e X finta, *Elimina*, *No*, valore normale, processo di sistema, processo innocente, aiuto dopo 2 errori, `girandola.exe`, scansione prima/durante/dopo, *Ignora*; browser chiuso durante il download; installazione e scansione chiuse a metà |
| 6. Già completata | ✅ | Playwright, 2026-12-20 | *Salta la spiegazione* porta al desktop |
| 7. Solo tastiera | ✅ | Playwright, 2026-12-20 | tutta la partita con Tab e Invio, nessun tasto arriva al motore |
| 8. 844 × 390 | ✅ | Playwright, 2026-12-20 | solo clic, italiano e inglese; **non provato su smartphone vero** |
| 9. Clic veloci | ✅ | Playwright, 2026-12-20 | doppi clic su apertura, icone, risultati, download, messaggi, riquadri: un solo browser, un solo avviso, nessun passo saltato |
| Suggerimenti | ✅ | Playwright, 2026-12-20 | il terzo evidenzia un elemento visibile per search, site, install, slow, stats, hunt, scan; `remove` non provato a parte |
| Riduci movimento | non provato | — | regola CSS presente (`prefers-reduced-motion`) |
