# Attività `mg_trojan`: inizia da qui

Pacchetto per chi sviluppa l'attività sul trojan di Malware Groove (persona + agente AI). È una copia del progetto aggiornata al 17 dicembre 2026: il gioco si avvia da questa cartella. Questo file è il piano completo.

**Messaggio da dare al proprio agente**

```text
Leggi per intero INIZIA_DA_QUI_TROJAN.md, CLAUDE.md e LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md.
Realizza l'attività mg_trojan seguendo INIZIA_DA_QUI_TROJAN.md: il piano è già approvato.
Parti dalla cartella game/src/minigames/mg_adware, senza modificarla.
```

**Avvio.** Servono Node 22.7 o successivo e Python 3. Da questa cartella: `python3 serve.py`, poi:
- pagina di prova, dopo aver creato la cartella: http://localhost:8000/game/src/minigames/mg_trojan/prova.html
- l'adware da cui si parte: http://localhost:8000/game/src/minigames/mg_adware/prova.html
- il villaggio: http://localhost:8000/game/?map=malwaregroove

Test dell'attività: `node --test "game/src/minigames/mg_trojan/*.test.js"`. Con `cd game && npm test` oggi passano 129 test su 130: `mappa redhat` fallisce già e non dipende da te.

**Da sapere**
- `INIZIA_DA_QUI_OSINT.md` e `docs/` riguardano un'altra attività: ignorali.
- Se lavori su un clone Git, segui il LEGGIMI (branch `malwaregroove/mg_trojan`). Una parte di questo codice potrebbe non essere su GitHub: prima di copiare file da qui al clone, o viceversa, chiedi a valx quale versione vale.
- `assets/` contiene grafica con licenza e una foto di Microsoft: **non pubblicare questa cartella**.
- **Da riconsegnare a valx:** la cartella `game/src/minigames/mg_trojan/`, con `MANUALE.md` completo.

---

## Attività distinta, da provare senza il motore

**Due attività, due cartelle.** `mg_trojan` e `rh_osint` sono attività **separate**: si sviluppano, si provano e si consegnano ciascuna per conto suo.
- `mg_trojan` sta solo in `game/src/minigames/mg_trojan/`; `rh_osint` sta in `game/src/minigames/rh_osint/` e ha il suo piano (`INIZIA_DA_QUI_OSINT.md`).
- Nessun file in comune e nessun `import` dall'altra cartella o da altre attività: ciò che serve si copia nella propria.
- Ognuna ha i suoi `logic.test.js`, `prova.html` e `MANUALE.md`, e funziona anche se l'altra non esiste.

**Si prova senza il motore, come tutte le altre attività.**
- `prova.html`, copiata dalla guida senza modifiche, fa la parte del motore: chiama `play({ lang, done, nick })` e controlla il contratto. Serve solo un server locale.
- Dall'inizio alla fine l'attività deve funzionare lì: niente mappa, Phaser, salvataggio, telefono vero o file del motore. I parametri in più sono facoltativi e, se mancano, l'attività funziona lo stesso.
- Non importare nulla da fuori della cartella (`../../ui`, `../../context.js`, …).
- Qui il parametro facoltativo è `wallpaper`: senza, si vede la collina disegnata.

**Consigliato: Playwright, per l'autotest.** Permette all'agente di aprire l'attività in un browser, giocarla, fare schermate e leggere gli errori da solo. Due modi, ne basta uno:
1. **Come strumento dell'agente** (Claude Code), poi si riavvia la sessione:
   ```bash
   claude mcp add playwright -- npx -y @playwright/mcp@latest
   ```
2. **Come script ripetibile**, in una cartella **fuori dal progetto**: la guida vieta pacchetti dentro le attività.
   ```bash
   mkdir prove-playwright && cd prove-playwright
   npm init -y && npm i -D playwright && npx playwright install chromium
   ```

Script di partenza, già provato su `mg_adware` e `rh_packets`. Salvalo lì come `prova.mjs`, avvia `python3 serve.py` nel progetto, poi `node prova.mjs mg_trojan`:

```js
// Uso: node prova.mjs <id attività>   (con python3 serve.py già avviato nel progetto)
import { chromium } from 'playwright';
const id = process.argv[2];
const url = `http://localhost:8000/game/src/minigames/${id}/prova.html`;
const browser = await chromium.launch();
let failed = 0;
for (const [width, height] of [[1280, 720], [844, 390]]) for (const lang of ['it', 'en']) {
  const page = await browser.newPage({ viewport: { width, height } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(url);
  await page.selectOption('#lang', lang);
  await page.click('#go');
  await page.waitForSelector(`#mg-${id}:not([hidden])`);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${id}_${width}_${lang}.png` });
  // qui vanno i passi della partita: page.click(...), page.getByRole('button', { name: '…' }).click()
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.getElementById('result').textContent.startsWith('Risultato'));
  const bad = (await page.locator('#checks li').allTextContents()).filter(x => !x.startsWith('✓'));
  const ok = (await page.textContent('#result')) === 'Risultato: USCITA' && !bad.length && !errors.length;
  if (!ok) failed++;
  console.log(ok ? '✓' : '✗', `${width}x${height}`, lang, ...bad, ...errors);
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
```

Così com'è controlla apertura, uscita con Esc e contratto, in italiano e inglese, a misura di computer e smartphone. Da completare con:
- la partita completa, seguendo la soluzione rapida del §12, fino a `Risultato: COMPLETATA`;
- le strade sbagliate, una per una: spiegazione visibile e possibilità di riprovare;
- la partita con la sola tastiera e quella con i clic ripetuti;
- l'assenza di scorrimento a 1280 × 720.

Le schermate vanno **guardate**, non solo salvate. Playwright non sostituisce la prova su uno smartphone vero. Se non lo si può installare, si fanno a mano le 9 prove della guida §5 e nel manuale si segna che cosa non è stato provato.

---

# Il piano: il gioco gratis che costa caro

Attività **obbligatoria** di Malware Groove su trojan, cryptojacker e spyware. Piano concordato con valx il 2026-12-17, scritto per essere eseguito da un agente.

**In breve:** il giocatore scarica un gioco pirata, il computer rallenta, le statistiche rivelano che sta lavorando per altri e inviando dati. Trova il processo responsabile, lo termina, pulisce con l'antivirus e impara che cosa fare dopo un furto di dati. Durata prevista per chi gioca: 5–8 minuti.

**Che cosa deve imparare**
- Un **trojan** si finge un file utile e si fa installare dalla vittima.
- Un **cryptojacker** usa CPU e GPU altrui per minare criptovalute; uno **spyware** raccoglie e invia dati di nascosto. Un trojan può portarli entrambi.
- CPU e GPU al massimo a computer fermo, e tanto upload, sono segnali da controllare.
- Togliere il malware non basta: i dati usciti restano fuori. Password da cambiare e denuncia.

---

## 1. Prima di iniziare

**Leggi, in quest'ordine:**
1. `CLAUDE.md`
2. `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md`, tutto: contratto, regole, prove, manuale, consegna
3. questo file
4. `game/src/minigames/mg_adware/`, tutto, a partire da `MANUALE.md`: è la base da cui copiare

**Confini**
- Crei e modifichi **solo** file in `game/src/minigames/mg_trojan/`. `mg_adware` si legge e si copia, **non si modifica e non si importa**.
- Niente motore, mappe, `it.js`, `en.js`, `progress.js`: il collegamento al gioco lo fa il responsabile del motore (§10).
- Il punto della mappa da cui parte l'attività **non è ancora deciso** e non serve per svilupparla: si prova con `prova.html`.
- Il piano è già approvato: non serve proporne un altro. Se qualcosa contraddice la guida o non è realizzabile, fermati e chiedi.

**Decisioni già prese, da non cambiare**
- Id `mg_trojan`. Cartella propria, con i pezzi copiati dall'adware.
- Il gioco si chiama **Terracubo**; il logo è il cubo di terra con l'erba sopra (§6). Non scrivere mai il nome del gioco reale a cui si ispira.
- Browser inventato **Girandola**, motore di ricerca **Cercatutto**: la disposizione ricorda un browser moderno, ma senza nomi, loghi o colori reali.
- **Un solo processo responsabile:** `gpuhelper.exe`, che contiene sia il cryptojacker sia lo spyware.
- Stesso computer dell'adware: sistema Panorama 2003, antivirus Baluardo. Che GPU e criptovalute siano più recenti è accettato.

---

## 2. Partenza: copiare da `mg_adware`

Dalla radice del progetto:

```bash
cd game/src/minigames
mkdir mg_trojan
cp mg_adware/{index.js,data.js,logic.js,texts.js,style.css,prova.html} mg_trojan/
cd mg_trojan
perl -pi -e 's/mg-mg_adware/mg-mg_trojan/g; s/mg_adware/mg_trojan/g' style.css index.js
perl -pi -e 's/mga-/mgt-/g' index.js
```

`prova.html` non va modificata. `data.js`, `logic.js` e `texts.js` copiati servono solo a controllare che la copia funzioni: poi li **sostituisci** con i contenuti dei §7–§9, insieme a `logic.test.js`; `MANUALE.md` dal modello della guida §6.

**Che cosa fare di ogni pezzo di `index.js`**

| Pezzo | Cosa farne |
|---|---|
| `play` | invariato, compreso il parametro facoltativo `wallpaper` |
| `el`, `set`, `fill`, `btn`, `rich`, `svg` | invariati |
| `shell` | aggiungi il pulsante *Suggerimento* (§4) e metti `ICON.game` al posto di `ICON.ad` |
| `ICON` | tieni le icone usate; aggiungi `browser`, `stats`, `downloads` (parti da `docs`), `game` (§6) |
| `ART`, stili `.ad` | tieni solo gli annunci usati nella pagina pirata: `winner`, `scare`, `slot`, `sale`, `speed`, `smileys` |
| `WALL` | invariato: è lo sfondo quando `wallpaper` manca |
| `windows()` | invariato: trascinamento, ordine, focus. È ottimizzato, non riscriverlo |
| `tutorial` | una sola schermata (§5, passo 1) |
| `boot` | invariato |
| `desktop()`: icone, barra, menu, `tip`, `message`, `folder` | tieni la struttura, cambia l'elenco dei programmi |
| `spawn`, `act`, `idle`, `fillUp`, `checkFlood`, `fakeDialog`, `slots`, `respawn`, `floods`, contatore `adsOpen` | **elimina**: qui non ci sono finestre pubblicitarie |
| `openTask`, `askKill`, `killed` | adatta: più colonne, carichi da `loads`, `canKill` |
| `openShield` | adatta: quattro esiti, quattro minacce |
| `ending` | adatta: due colonne |

Da `logic.js` dell'adware si copiano senza cambiarle `sortRows` e `clampPos`, con i loro test. Da `texts.js` si copiano, in italiano e in inglese, i testi dei sei annunci, `fakeX` e `liked`.

**Attenzione**
- Dopo la copia, cerca `adware`, `mga-`, `ads`, `flood`, `popups` in tutta la cartella: non deve restare nulla fuori dal manuale.
- Togli da `style.css` le regole degli annunci e delle parti eliminate.
- `message()` usa il **primo** pulsante anche come azione della X: metti per primo quello senza conseguenze.
- In `index.js` dell'adware, `openTask` e `openShield` controllano `infected(state.phase)` in più punti: qui le fasi sono diverse, rileggili uno per uno.

---

## 3. Fasi

`state.phase` avanza sempre in quest'ordine e non torna mai indietro.

| Fase | Comincia quando | Obiettivo mostrato (`goal`) | Finisce quando |
|---|---|---|---|
| `search` | il desktop è pronto | `search`, poi `site` dopo la ricerca giusta | il download è completo |
| `install` | il download è completo | `install` | si preme *Gioca* |
| `slow` | si preme *Gioca* | `slow` | visti 2 sintomi, gioco compreso |
| `stats` | si chiude la spiegazione sul trojan | `stats`, con il conteggio 0–3 | segnati i 3 valori anomali |
| `hunt` | si chiude la spiegazione sui due malware | `hunt` | terminato `gpuhelper.exe` |
| `killed` | processo terminato | `scan`, poi `remove` a scansione finita | rimosse tutte le minacce |
| `clean` | minacce rimosse | `done` | *Torna al gioco*: `finish(true)` |

Stato da tenere: `phase`, `seen` (Set dei sintomi), `marked` (Set dei valori segnati), `errors` (errori in Gestione attività), `dead` (Set dei processi chiusi), `hint` (0–3). Tutto in memoria: chi esce ricomincia da capo, come nelle altre attività.

---

## 4. Guida al giocatore

- **Riga «Adesso»** nella cornice, sempre visibile. È `setGoal` dell'adware; per `stats` va riempito `{n}`.
- **Pulsante «💡 Suggerimento (0/3)»** nella cornice, accanto a *Esci*. È nuovo rispetto all'adware:
  - ogni pressione mostra il suggerimento successivo di `t.hints[obiettivo attuale]`, in un fumetto come quelli di `tip` (che però si mostrano una volta sola: qui serve una funzione che mostri un testo qualsiasi);
  - il terzo, oltre al testo, **evidenzia** l'elemento da toccare con la classe `look` (bordo e freccia, non solo il colore);
  - dopo il terzo le pressioni successive mostrano di nuovo il terzo: il pulsante non si disabilita;
  - quando cambia l'obiettivo il conteggio torna a 0 e l'evidenziazione sparisce;
  - è nascosto nell'apertura e durante l'avvio, disabilitato mentre è aperta una finestra `message`;
  - usare i suggerimenti non toglie nulla;
  - sullo smartphone il testo visibile è `💡 0/3` e quello completo sta in `aria-label`.
- **Aiuto automatico** in Gestione attività dopo `hintAfter` errori, come nell'adware.
- Ogni errore apre una spiegazione e lascia riprovare.

---

## 5. Che cosa succede, passo per passo

### Passo 1. Apertura
Una schermata (`t.intro`): logo grande di Terracubo a sinistra, testo a destra, obiettivo in evidenza con la classe `note`, pulsante *Accendi il computer*. Se `done` è `true` c'è anche *Salta la spiegazione*, che porta al desktop senza la schermata di avvio. Qui **non** si nomina il trojan: la scoperta avviene giocando.

### Passo 2. Desktop
- Icone: Girandola, Download, Statistiche di sistema, Gestione attività, Baluardo. Dopo l'installazione compare Terracubo.
- Nella barra: Start, Girandola, Statistiche, Gestione attività, Baluardo, orologio. Sullo smartphone, se non ci stanno, solo le icone con `aria-label`.
- Le icone si aprono con **un solo** clic o tocco.
- Tutto è apribile da subito: Statistiche mostra valori normali (`stats.calm`), Baluardo dice *Nessuna minaccia* con archivio vecchio (§ passo 10), Gestione attività elenca i processi **senza** `gpuhelper.exe`, che compare solo dalla fase `slow` fino a quando viene terminato.

### Passo 3. Browser: la ricerca
Finestra grande (circa `min(60em, 98%)`), una alla volta. Dall'alto: una scheda con il titolo della pagina, pulsante indietro, barra dell'indirizzo, pagina. Indietro è disattivato sulla prima pagina.

- **Pagina iniziale:** nome del motore di ricerca e campo di ricerca. Toccandolo si apre l'elenco dei tre suggerimenti. Il campo è un **pulsante**, non un `input`: non si scrive mai, così funziona uguale su smartphone.
- Suggerimento 1 → risultati dopo `TUNE.search`, obiettivo `site`. Gli altri due → messaggio `web.other` sotto il campo.
- **Risultati**, nell'ordine `official`, `pirate`, `forum`. Ognuno è un pulsante con titolo, indirizzo e descrizione.
  - `official` → pagina con logo, prezzo, *Compra* (disattivato) e nota `official.note`.
  - `forum` → nota `forum`.
  - `pirate` → passo 4.

### Passo 4. Sito pirata
- Al centro logo, titolo, sottotitolo, tre falsi pulsanti grandi e colorati e quello **vero**, più piccolo e sobrio. Ai lati i sei annunci copiati dall'adware.
- Sotto **ogni** pulsante c'è scritto dove porta (`realNote`, `fakes[i][1]`): è l'indizio, sempre visibile e leggibile, mai solo con il passaggio del mouse.
- Falso pulsante → fumetto `web.fake`. Annuncio, o la sua X finta → fumetto `web.ad`. Non si apre nessuna finestra. I fumetti si possono rivedere a ogni errore.
- Pulsante vero → avviso `web.warn`, con *Elimina* e *Conserva*:
  - *Elimina* → messaggio `refuse`; *Vai avanti* riprende come se si fosse scelto *Conserva*.
  - *Conserva* → barra di avanzamento in basso nel browser per `TUNE.download`, poi *Apri*. Il file compare in Download. Fase `install`.
- Se il browser viene chiuso durante il download, il download finisce lo stesso e il file si apre da Download.
- Un secondo clic sul pulsante vero non fa partire un secondo download.

### Passo 5. Installazione
1. *Apri*, oppure il file nella cartella Download → finestra dei permessi: programma, editore **Sconosciuto**, *No* / *Sì*. *No* → messaggio `refuse`, poi avanti.
2. Installazione: logo, barra per `TUNE.install`, i quattro testi di `setup.steps` in sequenza. Il terzo nomina `gpuhelper`: è un indizio per dopo, non va sottolineato.
3. Fine: solo *Gioca*. Se la finestra viene chiusa prima, si riapre il file e si ricomincia dall'installazione.

### Passo 6. Sintomi
Da qui a quando il processo viene terminato vale `infected(phase)`:
- **ogni** finestra si apre con `TUNE.lag` di ritardo. Nell'attesa, sull'icona premuta compare *Attendi…*; altri clic sullo stesso programma sono ignorati;
- *Esci*, il tasto Esc, il suggerimento, le X, il trascinamento e i pulsanti dentro le finestre già aperte rispondono **subito**: il rallentamento si racconta, non si fa subire.

Sintomi, ognuno registrato in `seen` e spiegato da un fumetto:

| Chiave in `seen` | Come si vede | Fumetto |
|---|---|---|
| `game` | finestra di Terracubo ferma sul caricamento; dopo `TUNE.hang` il titolo diventa «Terracubo (Non risponde)» e compare *Chiudi il programma* | `symptom.game` |
| `browser` | qualsiasi ricerca o pagina resta in caricamento; dopo `TUNE.hang` compare `web.stuck` | `symptom.browser` |
| `downloads` | la cartella si apre dopo il ritardo, con il titolo «(Non risponde)» per `TUNE.hang`, poi funziona | `symptom.downloads` |
| `other` | qualsiasi altro programma, dopo il ritardo | `symptom.other` |

`game` arriva da solo con *Gioca*. Quando `enoughSymptoms(seen)` diventa vero, dopo circa 1,5 s si apre il messaggio `trojan`; *Apri le statistiche* porta alla fase `stats` e apre la finestra. Anche chi chiude con la X passa alla fase `stats`, e l'obiettivo dice dove andare.

### Passo 7. Statistiche di sistema
- Cinque riquadri: CPU, GPU, disco, download, upload. Ognuno ha nome, valore in cifre e un grafico degli ultimi 30 secondi (una `polyline` SVG aggiornata una volta al secondo, senza librerie). Fondo scala: 100 per le percentuali, `TUNE.upMax` per la rete. All'apertura i 30 punti sono già riempiti, così non si aspetta.
- I riquadri sono **pulsanti**. Nella fase `stats`:
  - valore anomalo → bordo, scritta *⚠ Anomalo* e spiegazione `stats.why`; conta in `marked`;
  - valore normale → *✓ Normale* e spiegazione, senza penalità.
- `allMarked(marked)` → dopo circa 1,5 s messaggio `found`, con due schede affiancate: cryptojacker e spyware. *Apri Gestione attività* → fase `hunt`.
- Nelle altre fasi i riquadri non si segnano. Dopo il processo terminato i grafici **scendono davvero**: è la conferma visiva che era lui.
- I valori vengono da `totals(loads(processi vivi, tick), tick)`: le stesse righe di Gestione attività, con lo **stesso `tick` condiviso**, così le due finestre aperte insieme non si contraddicono.

### Passo 8. Gestione attività
- Colonne: nome, CPU, GPU, Rete ↑, memoria, tutte ordinabili. Sullo smartphone la memoria si nasconde. Ordine iniziale per nome, così il responsabile non è già in cima.
- Dettagli: descrizione, editore, percorso, come nell'adware.
- Prima di `hunt` (`canKill` falso) si guarda soltanto: *Termina processo* è disattivato e accanto c'è `task.wait`.
- Esito di `killOutcome`: `denied` → il sistema rifiuta; `wrong` → il programma si chiude davvero, ma i valori restano alti; `solved` → passo 9. Se viene chiuso `girandola.exe` si chiude anche la finestra del browser; si può riaprire.
- Falsi sospetti: `cloudbox.exe` carica file, `filmbox.exe` usa la GPU. Si scagionano perché hanno un editore verificato e consumano poco.

### Passo 9. Processo terminato
Fase `killed`: la riga sparisce, i valori scendono, i ritardi finiscono. Messaggio `solved` con gli indizi (`proc.malware.why`); *Apri l'antivirus*.

### Passo 10. Antivirus
Esito della scansione secondo `scanOutcome(phase)`:

| Esito | Fasi | Cosa mostra |
|---|---|---|
| `stale` | `search`, `install` | `stale` e `staleBody`: archivio vecchio, quindi il risultato non garantisce nulla |
| `locked` | `slow`, `stats`, `hunt` | `locked` e `lockedBody`. Solo in `hunt` c'è il pulsante per Gestione attività. **Non** nominare il processo |
| `removable` | `killed` | 4 minacce; *Ignora* spiega perché no, *Rimuovi tutto* le toglie una a una |
| `clean` | `clean` | `clean` |

La riga sull'archivio è `old` nelle fasi `search` e `install`, `fresh` in tutte le altre. Le minacce compaiono durante la scansione con `foundAt`; nell'esito `stale` il conteggio resta 0. Chiusa a metà, la scansione ricomincia da capo, come nell'adware.

### Passo 11. Finale
Messaggio grande, senza X, su due colonne: a sinistra *Che cosa fare subito* (elenco numerato), a destra *I segnali che c'erano*. *Torna al gioco* → `finish(true)`. Nessun link, numero di telefono o indirizzo reale.

---

## 6. Aspetto

- Stile, colori e caratteri dell'adware. Il **browser** è l'unica finestra con un contenuto moderno: schede arrotondate, barra dell'indirizzo a pillola, pagina bianca. Il titolo resta quello delle altre finestre.
- Icona di Girandola: una girandola a quattro pale in due colori, disegnata in SVG. Evita il cerchio a spicchi con un disco al centro.
- Logo di Terracubo, già provato, da usare come `ICON.game` e in grande nelle pagine:

```js
game: svg('<path d="M2.5 6.5 12 11.5V23L2.5 18z" fill="#8a5a34"/><path d="M21.5 6.5 12 11.5V23l9.500-5z" fill="#6b4226"/><path d="M5 12.500l2 1v2l-2-1zM8.500 17l2 1v2l-2-1zM4 16l1.500.8v1.500L4 17.500z" fill="#a9744a"/><path d="M18.500 12l-2 1v2l2-1zM15 17.500l-2 1v2l2-1zM20 15.500l-1.500.8v1.500l1.500-.8z" fill="#533019"/><path d="M2.500 6.500 12 11.500v4l-1.900-1v-1.500l-1.900-1v2l-1.900-1v-2.500l-1.900-1v1.500l-1.900-1z" fill="#5da130"/><path d="M21.500 6.500 12 11.500v4l1.900-1v-2l1.900-1v1.500l1.900-1v-1.500l1.900-1v2l1.900-1z" fill="#47831f"/><path d="M12 1.500l9.500 5-9.500 5-9.500-5z" fill="#7cc142"/><path d="M12 3.500l2 1-2 1-2-1zM7.500 6l2 1-2 1-2-1zM15.500 6.500l2 1-2 1-2-1z" fill="#93d65a"/>'),
```

- Testo base `clamp(16px, …, 22px)`, già in `style.css`; nessuna scritta sotto `.9em`, comprese le note sotto i pulsanti di download.
- Su computer, da 1280 × 720 in su, **nessuno scorrimento**. I punti più a rischio sono pagina pirata, elenco di 4 minacce e finale: accorcia gli spazi, non il testo. Su smartphone lo scorrimento è ammesso, e nella pagina pirata gli annunci possono ridursi a due.
- Nessun lampeggio: annunci e grafici si muovono piano. Con *riduci movimento* niente animazioni; i valori si aggiornano lo stesso.
- Il colore non è mai l'unico segnale: i valori anomali hanno icona e scritta.

---

## 7. `data.js`

```js
export const TUNE = {
  boot: 2200,          // ms della schermata di avvio
  search: 900,         // ms di una ricerca quando il computer sta bene
  download: 3500,      // ms del download
  install: 4000,       // ms dell'installazione
  lag: 1400,           // ms di ritardo all'apertura di ogni finestra, da infetto
  hang: 2500,          // ms prima che un programma risulti «Non risponde»
  symptoms: 2,         // sintomi diversi da vedere, gioco compreso
  scan: 6500, remove: 550, balloon: 9000,
  hintAfter: 2,        // errori in Gestione attività prima dell'aiuto
  upMax: 60,           // fondo scala dei grafici di rete, in Mbit/s
};

// kind: malware | legit (si può chiudere, ma non c'entra) | system (il sistema rifiuta).
// cpu e gpu in %, up in Mbit/s, mem in MB: valori medi, oscillano (logic.js, loads).
// Per il malware cpu e gpu non si scrivono: prende tutto quello che gli altri lasciano libero.
const SYS = 'C:\\Panorama\\System\\';
export const PROCESSES = [
  { id: 'system', name: 'System', kind: 'system', cpu: 2, gpu: 0, up: 0, mem: 12, ok: true, path: SYS + 'kernel.exe' },
  { id: 'explorer', name: 'explorer.exe', kind: 'system', cpu: 3, gpu: 1, up: 0, mem: 38, ok: true, path: 'C:\\Panorama\\explorer.exe' },
  { id: 'cloudbox', name: 'cloudbox.exe', kind: 'legit', cpu: 3, gpu: 0, up: 8, mem: 88, ok: true, path: 'C:\\Program Files\\CloudBox\\cloudbox.exe' },
  { id: 'svchost', name: 'svchost.exe', kind: 'system', cpu: 1, gpu: 0, up: 0, mem: 26, ok: true, path: SYS + 'svchost.exe' },
  { id: 'malware', name: 'gpuhelper.exe', kind: 'malware', cpu: 0, gpu: 0, up: 46, mem: 612, ok: false, path: 'C:\\Temp\\terracubo_free\\gpuhelper.exe' },
  { id: 'lsass', name: 'lsass.exe', kind: 'system', cpu: 0, gpu: 0, up: 0, mem: 9, ok: true, path: SYS + 'lsass.exe' },
  { id: 'filmbox', name: 'filmbox.exe', kind: 'legit', cpu: 6, gpu: 12, up: 0, mem: 140, ok: true, path: 'C:\\Program Files\\FilmBox\\filmbox.exe' },
  { id: 'browser', name: 'girandola.exe', kind: 'legit', cpu: 3, gpu: 2, up: 1, mem: 210, ok: true, path: 'C:\\Program Files\\Girandola\\girandola.exe' },
  { id: 'shield', name: 'baluardo.exe', kind: 'system', cpu: 2, gpu: 0, up: 0, mem: 41, ok: true, path: 'C:\\Program Files\\Baluardo\\baluardo.exe' },
  { id: 'taskmgr', name: 'taskmgr.exe', kind: 'system', cpu: 1, gpu: 0, up: 0, mem: 8, ok: true, path: SYS + 'taskmgr.exe' },
];

export const THREATS = [
  { id: 'trojan', at: 0.25, where: 'C:\\Downloads\\terracubo_free_setup.exe' },
  { id: 'miner', at: 0.45, where: 'C:\\Temp\\terracubo_free\\gpuhelper.exe' },
  { id: 'spy', at: 0.6, where: 'C:\\Temp\\terracubo_free\\sync.dll' },
  { id: 'autostart', at: 0.85, where: 'Startup\\GpuHelper' },
];

// Annunci della pagina pirata. Disegni e testi copiati da mg_adware.
export const ADS = ['winner', 'scare', 'slot', 'sale', 'speed', 'smileys'];

// File che scorrono durante la scansione: parti da quelli dell'adware, togli i suoi, aggiungi THREATS[i].where.
```

## 8. `logic.js`

Codice già provato: i 5 test qui sotto passano. Aggiungi `sortRows` e `clampPos` dall'adware.

```js
// Regole dell'attività, senza DOM e senza testi.
import { TUNE, THREATS } from './data.js';

// Fasi, in ordine: search (cerca e scarica), install, slow (sintomi), stats (statistiche), hunt (caccia al processo),
// killed (processo terminato), clean (minacce rimosse).
export const infected = phase => ['slow', 'stats', 'hunt'].includes(phase);

// Sintomi: il gioco che non parte, più almeno un altro.
export const enoughSymptoms = seen => seen.has('game') && seen.size >= TUNE.symptoms;

// Statistiche: i tre valori anomali da segnare.
export const ANOMALIES = ['cpu', 'gpu', 'up'];
export const isAnomaly = id => ANOMALIES.includes(id);
export const allMarked = marked => ANOMALIES.every(id => marked.has(id));

// Gestione attività: prima di «hunt» si guarda e basta.
export const canKill = phase => ['hunt', 'killed', 'clean'].includes(phase);
export const killOutcome = proc => ({ malware: 'solved', legit: 'wrong', system: 'denied' })[proc.kind];
export const needsHint = errors => errors >= TUNE.hintAfter;

// Carico di ogni processo a un dato istante. Il malware prende tutta la CPU e la GPU libere: il totale resta al 99–100%.
const wave = (v, seed, tick) => Math.max(0, Math.round(v + Math.sin(tick * 1.7 + seed) * Math.min(4, v / 4)));
const sum = (rows, key) => rows.reduce((n, r) => n + r[key], 0);
export function loads(procs, tick) {
  const rows = procs.map(p => ({ id: p.id, cpu: wave(p.cpu, p.mem, tick), gpu: wave(p.gpu, p.mem, tick), up: wave(p.up, p.mem, tick),
    mem: Math.round(p.mem * (1 + Math.sin(tick * 1.7 + p.mem) * 0.02)) }));
  const bad = rows[procs.findIndex(p => p.kind === 'malware')];
  if (bad) for (const key of ['cpu', 'gpu']) bad[key] = (tick % 3 ? 100 : 99) - (sum(rows, key) - bad[key]);
  return rows;
}
// Statistiche di sistema: le stesse righe, sommate. Disco e download restano normali.
export const totals = (rows, tick) => ({ cpu: sum(rows, 'cpu'), gpu: sum(rows, 'gpu'), disk: wave(18, 5, tick), down: wave(2, 9, tick), up: sum(rows, 'up') });

// Antivirus. stale = non trova nulla perché il suo archivio è vecchio; locked = file in uso.
export const scanOutcome = phase => (infected(phase) ? 'locked' : { killed: 'removable', clean: 'clean' }[phase] ?? 'stale');
export const foundAt = p => THREATS.filter(x => p >= x.at).length;
```

**`logic.test.js`**, da completare con i test elencati dopo:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { infected, enoughSymptoms, isAnomaly, allMarked, canKill, killOutcome, needsHint, loads, totals, scanOutcome, foundAt } from './logic.js';
import { TUNE, PROCESSES, THREATS } from './data.js';

const FASI = ['search', 'install', 'slow', 'stats', 'hunt', 'killed', 'clean'];
const sani = PROCESSES.filter(p => p.kind !== 'malware');

test('sintomi: serve il gioco più un altro', () => {
  assert.ok(!enoughSymptoms(new Set(['game'])));
  assert.ok(!enoughSymptoms(new Set(['browser', 'docs'])));
  assert.ok(enoughSymptoms(new Set(['game', 'docs'])));
});
test('statistiche: contano solo CPU, GPU e upload', () => {
  assert.deepEqual(['cpu', 'gpu', 'disk', 'down', 'up'].filter(isAnomaly), ['cpu', 'gpu', 'up']);
  assert.ok(!allMarked(new Set(['cpu', 'gpu'])) && allMarked(new Set(['cpu', 'gpu', 'up'])));
});
test('un solo processo responsabile, riconoscibile da editore e percorso', () => {
  assert.deepEqual(PROCESSES.filter(p => killOutcome(p) === 'solved').map(p => p.name), ['gpuhelper.exe']);
  assert.ok(PROCESSES.every(p => p.ok === (p.kind !== 'malware') && p.path.includes('Temp') === (p.kind === 'malware')));
  assert.deepEqual(FASI.filter(canKill), ['hunt', 'killed', 'clean']);
  assert.ok(!needsHint(TUNE.hintAfter - 1) && needsHint(TUNE.hintAfter));
});
test('da infetto CPU e GPU sempre al 99–100% e upload alto; dopo, valori normali', () => {
  for (let tick = 0; tick < 500; tick++) {
    const r = loads(PROCESSES, tick), t = totals(r, tick), q = totals(loads(sani, tick), tick);
    for (const k of ['cpu', 'gpu']) assert.ok(t[k] >= 99 && t[k] <= 100);
    assert.ok(t.up >= 45 && t.up <= TUNE.upMax && t.disk < 30 && t.down < 5);
    for (const k of ['cpu', 'gpu', 'up']) assert.equal(r.reduce((a, b) => (b[k] > a[k] ? b : a)).id, 'malware');
    assert.ok(q.cpu < 35 && q.gpu < 25 && q.up < 15);
  }
});
test('antivirus: esito di ogni fase', () => {
  assert.deepEqual(FASI.map(scanOutcome), ['stale', 'stale', 'locked', 'locked', 'locked', 'removable', 'clean']);
  assert.deepEqual(FASI.filter(infected), ['slow', 'stats', 'hunt']);
  assert.deepEqual([foundAt(0), foundAt(1)], [0, THREATS.length]);
});
```

Da aggiungere:
- `sortRows` e `clampPos`, dai test dell'adware;
- ogni `where` di `THREATS` è in `FILES`;
- ogni id di `PROCESSES`, `THREATS` e `ADS` ha i suoi testi nelle due lingue;
- ogni obiettivo con suggerimenti ne ha 3;
- il test della guida «italiano e inglese hanno gli stessi testi».

## 9. `texts.js`

Testi italiani completi. Puoi accorciarli se non ci stanno, senza cambiare ciò che insegnano. Mancano solo `ads`, `fakeX` e `liked`, da copiare dall'adware. `*parola*` = evidenziata, con `rich`.

```js
export default {
  it: {
    title: 'Trojan: il gioco gratis',
    exit: 'Esci', back: 'Indietro', ok: 'Ho capito', begin: 'Accendi il computer', skip: 'Salta la spiegazione',
    intro: { title: 'Terracubo, ma gratis', body: [
      'Terracubo è il gioco del momento: un mondo intero da scavare e costruire, cubo dopo cubo. Costa 29,99 €.',
      '{nick}, qualcuno dice che in rete si trova gratis. Qui c\'è un computer che funziona ancora: prova a scaricarlo.'],
      mission: 'Obiettivo: scarica Terracubo senza pagarlo.',
      help: 'In alto c\'è sempre scritto che cosa fare adesso. Se ti blocchi, premi 💡 Suggerimento.' },
    goalLabel: 'Adesso',
    goal: {
      boot: 'Il computer si sta accendendo…',
      search: 'Apri il browser Girandola e cerca Terracubo gratis.',
      site: 'Scarica Terracubo dal sito che lo offre gratis.',
      install: 'Apri il file scaricato e installa il gioco.',
      slow: 'Il gioco non parte. Prova ad aprire qualcos\'altro.',
      stats: 'Apri Statistiche di sistema e tocca i valori anomali: {n} di 3.',
      hunt: 'Apri Gestione attività, trova il processo responsabile e terminalo.',
      scan: 'Apri l\'antivirus Baluardo e fai una scansione completa.',
      remove: 'Rimuovi tutto quello che l\'antivirus ha trovato.',
      done: 'Computer pulito!',
    },
    hint: '💡 Suggerimento ({i}/3)',
    hints: {
      search: ['Per cercare qualcosa in rete serve il browser.', 'Girandola è l\'icona con le pale colorate, sul desktop e nella barra in basso.', 'Apri Girandola, tocca la barra di ricerca e scegli «terracubo gratis download».'],
      site: ['Il sito ufficiale si paga: a te serve un altro risultato.', 'In quella pagina quasi tutti i pulsanti sono pubblicità. Leggi la scritta piccola sotto ognuno.', 'Quello giusto porta al file terracubo_free_setup.exe.'],
      install: ['Il file è arrivato: guarda in basso nel browser.', 'Lo trovi anche nella cartella Download, sul desktop.', 'Tocca terracubo_free_setup.exe e vai avanti fino alla fine.'],
      slow: ['È solo il gioco, o tutto il computer? Prova un altro programma.', 'Prova a fare una ricerca nel browser, oppure ad aprire una cartella.', 'Apri Download o Girandola e aspetta qualche secondo.'],
      stats: ['Non stai facendo niente di impegnativo: quali valori dovrebbero essere bassi?', 'Due valori sono fermi al massimo. Il terzo riguarda i dati che escono dal computer.', 'Tocca CPU, GPU e Rete in upload.'],
      hunt: ['Ordina la tabella per CPU, GPU o Rete e guarda chi sta in cima.', 'Confronta editore e percorso. Un programma serio non lavora da una cartella temporanea.', 'È gpuhelper.exe: selezionalo e premi «Termina processo».'],
      scan: ['Il processo è fermo, ma i file sono ancora sul disco.', 'L\'antivirus Baluardo è lo scudo verde.', 'Apri Baluardo e premi «Scansione completa».'],
      remove: ['L\'antivirus ha trovato le minacce, ma aspetta una tua decisione.', 'Se ne resta anche una sola, il problema può tornare.', 'Premi «Rimuovi tutto».'],
    },
    os: 'Panorama 2003', start: 'Start', loading: 'Avvio in corso', desktop: 'Desktop', taskbar: 'Barra delle applicazioni',
    app: { browser: 'Girandola', stats: 'Statistiche di sistema', task: 'Gestione attività', shield: 'Antivirus Baluardo', downloads: 'Download', game: 'Terracubo' },
    empty: 'La cartella è vuota.', wait: 'Attendi…', notResponding: '{x} (Non risponde)', closeApp: 'Chiudi il programma',
    closeWin: 'Chiudi: {x}', moveWin: '{x}. Frecce per spostare la finestra.',
    web: {
      engine: 'Cercatutto', newTab: 'Nuova scheda', search: 'Cerca in rete', address: 'Indirizzo', loading: 'Caricamento…',
      suggestions: ['terracubo gratis download', 'terracubo prezzo', 'terracubo trucchi per costruire'],
      stuck: 'La pagina ci sta mettendo troppo tempo a rispondere.',
      results: {
        official: { title: 'Terracubo, il sito ufficiale', url: 'www.terracubo.example', text: 'Compra il gioco originale: 29,99 €. Aggiornamenti inclusi.' },
        pirate: { title: 'TERRACUBO GRATIS Download completo 100% FUNZIONANTE', url: 'www.giochi-gratissimi.example', text: 'Scarica subito la versione completa, senza pagare e senza registrarti!!!' },
        forum: { title: 'Ho scaricato Terracubo gratis: è successo un disastro', url: 'forum.cubisti.example', text: '«Da quel giorno il computer va lentissimo e mi hanno rubato due account…»' },
      },
      other: 'Interessante, ma non ti porta al gioco gratis. Prova con «terracubo gratis download».',
      official: { head: 'Terracubo', price: '29,99 €', buy: 'Compra', note: 'Nella vita vera questa è la scelta giusta: paghi chi ha creato il gioco e ricevi un file sicuro. In questa simulazione, però, l\'obiettivo è scaricarlo senza pagare: torna ai risultati.' },
      forum: 'Un avvertimento utile: cercare le esperienze degli altri prima di scaricare può salvarti. Qui però vogliamo vedere che cosa succede: torna ai risultati.',
      pirate: { head: 'TERRACUBO: VERSIONE COMPLETA GRATIS', sub: 'Già scaricato 2.418.903 volte! Nessun virus, promesso!',
        real: 'Scarica il gioco', realNote: 'terracubo_free_setup.exe · 48 MB',
        fakes: [['DOWNLOAD', 'annuncio · vinci-subito.example'], ['SCARICA ORA', 'annuncio · accelera-pc.example'], ['AVVIA IL DOWNLOAD', 'annuncio · faccine-super.example']] },
      fake: 'Era un falso pulsante: una pubblicità travestita da download. Leggi sempre dove porta, prima di toccare.',
      ad: 'Era un annuncio. Siti come questo guadagnano così, e spesso gli annunci portano ad altri malware.',
      warn: { title: 'File scaricato raramente', body: 'terracubo_free_setup.exe viene scaricato di rado e potrebbe essere pericoloso.', keep: 'Conserva', discard: 'Elimina' },
      downloading: 'Download: {n}%', downloaded: 'Download completato', open: 'Apri',
    },
    refuse: { title: 'Ottimo istinto!', body: 'Fuori dal gioco fermarsi qui è la scelta giusta. Questa però è una simulazione sicura: vai avanti per vedere che cosa sarebbe successo.', go: 'Vai avanti' },
    setup: {
      uacTitle: 'Controllo dei permessi', uac: 'Vuoi consentire a questo programma di modificare il computer?', file: 'Programma', publisher: 'Editore', unknown: '✗ Sconosciuto',
      yes: 'Sì', no: 'No', title: 'Installazione di Terracubo', installing: 'Installazione in corso…', done: 'Installazione completata!', play: 'Gioca',
      steps: ['Copia dei file…', 'Creazione dei cubi…', 'Configurazione di gpuhelper…', 'Ultimi ritocchi…'],
    },
    symptom: {
      game: 'Terracubo non si apre. Strano: l\'installazione era andata bene.',
      browser: 'Anche una semplice ricerca non finisce mai.',
      downloads: 'Persino aprire una cartella richiede un\'eternità.',
      other: 'Tutto il computer è lentissimo, non solo il gioco.',
    },
    trojan: { title: 'Era un trojan', body: [
      'Il gioco non partirà mai: dentro quel file non c\'era. *terracubo_free_setup.exe* era un trojan, cioè un malware che si finge qualcosa di utile per farsi installare da te.',
      'Il nome viene dal cavallo di Troia: un regalo all\'apparenza, con i nemici nascosti dentro.',
      'Ma che cosa sta facendo, adesso, al computer? Le Statistiche di sistema mostrano quanto sta lavorando.'], go: 'Apri le statistiche' },
    stats: {
      lead: 'Non hai programmi pesanti aperti. Tocca i valori che non ti tornano.', calm: 'Tutto nella norma: il computer è quasi a riposo.', after: 'Valori di nuovo normali.',
      cpu: 'CPU', gpu: 'GPU', disk: 'Disco', down: 'Rete in download', up: 'Rete in upload', pct: '{n}%', mbit: '{n} Mbit/s', flagged: '⚠ Anomalo', normal: '✓ Normale',
      why: {
        cpu: 'Il processore è fermo al massimo, anche se non stai usando niente di impegnativo. Qualcuno lo sta facendo lavorare.',
        gpu: 'La scheda grafica lavora al massimo senza un gioco aperto. Non è normale.',
        up: 'Il computer sta inviando moltissimi dati verso internet, ma tu non stai caricando niente.',
        disk: 'Il disco lavora poco: un valore così è normale.',
        down: 'In download passano pochissimi dati: è normale, non stai scaricando niente. Guarda l\'altra direzione.',
      },
    },
    found: { title: 'Due malware in uno', body: [
      ['Cryptojacker', 'Usa CPU e GPU per minare criptovalute. Il tuo computer è diventato un bot che lavora per qualcun altro, senza il tuo consenso: i soldi vanno a lui, a te restano la lentezza e la bolletta.'],
      ['Spyware', 'Ti spia di nascosto. Ecco perché l\'upload è così alto: sta inviando i tuoi file e le password salvate a un server esterno.']],
      after: 'Dietro c\'è un processo in esecuzione. Trovalo e fermalo.', go: 'Apri Gestione attività' },
    task: {
      tab: 'Processi', name: 'Nome', cpu: 'CPU', gpu: 'GPU', up: 'Rete ↑', mem: 'Memoria', mb: '{n} MB', pct: '{n}%', mbit: '{n} Mbit/s',
      count: 'Processi: {n}', total: 'CPU totale: {n}%', kill: 'Termina processo', wait: 'Prima scopri che cosa sta succedendo: segui l\'obiettivo in alto.',
      pick: 'Scegli un processo per vedere i dettagli. Tocca un\'intestazione per ordinare la tabella.',
      desc: 'Descrizione', publisher: 'Editore', verified: '✓ {x}', unverified: '✗ Non verificato', path: 'Percorso',
      confirm: 'Terminare {x}?', confirmBody: 'Il programma si chiuderà subito e i dati non salvati andranno persi.', yes: 'Termina', no: 'Annulla',
      denied: 'Operazione non consentita', wrong: 'Non era lui', wrongLead: 'Hai chiuso {x}, ma CPU, GPU e upload restano alti.',
      hint: 'Aiuto: il responsabile consuma tanto in tutte e tre le colonne. Confronta editore e percorso.',
    },
    proc: {
      system: { desc: 'Nucleo del sistema', pub: 'Panorama Systems', why: 'È il cuore del sistema operativo: senza, il computer si spegne.' },
      explorer: { desc: 'Desktop e barra delle applicazioni', pub: 'Panorama Systems', why: 'Disegna il desktop e la barra in basso. Editore verificato, cartella del sistema.' },
      cloudbox: { desc: 'Copia di sicurezza dei file', pub: 'CloudBox Storage', why: 'Carica file in rete, ma è il suo lavoro: fa il backup che hai scelto tu. L\'editore è verificato e il traffico è poco. L\'upload da solo non basta per accusare un programma.' },
      svchost: { desc: 'Contenitore dei servizi di sistema', pub: 'Panorama Systems', why: 'Il nome è poco chiaro, ma è autentico: editore verificato e cartella del sistema.' },
      malware: { desc: 'Supporto scheda grafica', pub: 'Nessuno', why: 'Si finge un componente della scheda grafica, ma usa quasi tutta la CPU e la GPU, invia dati senza sosta, non ha un editore verificato e lavora da una cartella temporanea.' },
      lsass: { desc: 'Accesso e password degli utenti', pub: 'Panorama Systems', why: 'Controlla gli accessi al computer. Chiuderlo forzerebbe un riavvio.' },
      filmbox: { desc: 'Lettore video', pub: 'FilmBox Media', why: 'Usa un po\' di GPU per mostrare i video: per un lettore è normale. Editore verificato, cartella dei programmi.' },
      browser: { desc: 'Browser web', pub: 'Girandola Project', why: 'È il browser da cui hai scaricato il file, ma non è lui il malware: ha solo fatto quello che gli hai chiesto.' },
      shield: { desc: 'Protezione antivirus', pub: 'Baluardo Security', why: 'È l\'antivirus. Molti malware provano proprio a spegnerlo: non farlo al posto loro.' },
      taskmgr: { desc: 'Gestione attività', pub: 'Panorama Systems', why: 'È la finestra che stai usando adesso.' },
    },
    solved: { title: 'Era lui!', lead: '{x} faceva lavorare il computer per altri e inviava i tuoi dati. Gli indizi:', body: 'CPU, GPU e upload sono tornati normali, ma non è finita: i file sono ancora sul disco e ripartirebbero alla prossima accensione. Ora tocca all\'antivirus.', go: 'Apri l\'antivirus' },
    shield: {
      old: 'Archivio delle minacce: vecchio di 412 giorni', fresh: 'Archivio delle minacce: aggiornato adesso', idleBody: 'La scansione completa controlla i file, i programmi in memoria e quelli in avvio automatico.',
      scan: 'Scansione completa', scanning: 'Scansione in corso…', found: 'Minacce trovate: {n}',
      stale: 'Nessuna minaccia trovata', staleBody: 'Attenzione: con un archivio così vecchio l\'antivirus non riconosce i malware recenti. «Nessuna minaccia» non vuol dire «sicuro».',
      locked: 'Minaccia trovata, ma è in uso', lockedBody: 'Un processo partito dalla cartella C:\\Temp tiene occupati i file, e un file in uso non si può eliminare. Prima va trovato e terminato.',
      result: 'Trovate {n} minacce', remove: 'Rimuovi tutto', ignore: 'Ignora', removing: 'Rimozione in corso…', removed: 'Rimosso',
      ignoreTitle: 'Meglio di no', ignoreBody: 'Se le ignori, alla prossima accensione l\'avvio automatico fa ripartire tutto: il computer torna a minare e i tuoi dati a uscire.',
      clean: 'Nessuna minaccia: il computer è pulito',
    },
    threat: {
      trojan: ['Trojan', 'Il finto gioco che ha portato dentro tutto il resto.'],
      miner: ['Cryptojacker', 'Usava CPU e GPU per minare criptovalute.'],
      spy: ['Spyware', 'Inviava file e password a un server esterno.'],
      autostart: ['Avvio automatico', 'Faceva ripartire il malware a ogni accensione.'],
    },
    end: {
      title: 'Computer pulito, ma non è finita', lead: 'Il malware non c\'è più. I dati che ha già inviato, però, non si possono riprendere.',
      nowTitle: 'Che cosa fare subito',
      now: ['Cambia tutte le password, perché sono compromesse. Comincia dall\'email e usa un dispositivo pulito.', 'Attiva la verifica in due passaggi ed esci da tutte le sessioni aperte.', 'Sporgi denuncia alla Polizia Postale e conserva le prove: file, sito, orari.', 'Se avevi salvato una carta, avvisa la banca.'],
      signsTitle: 'I segnali che c\'erano',
      signs: ['Un gioco a pagamento offerto gratis.', 'Una pagina piena di annunci e falsi pulsanti.', 'L\'avviso del browser sul file.', 'Un editore sconosciuto che chiede i permessi.'],
      close: 'Torna al gioco',
    },
  },
};
```

**Inglese:** aggiungi `en` con le stesse chiavi e le stesse lunghezze, scritto in modo naturale e non parola per parola. Nomi di file, percorsi e programmi restano uguali. Riprendi i termini già usati nell'inglese dell'adware (*Task Manager*, *End process*, *Baluardo Antivirus*). Polizia Postale → «the Postal Police, Italy's cybercrime unit». Prezzo → «€29.99». Titolo → «Trojan: the free game».

---

## 10. Da scrivere nel manuale, per chi integra (§5 del modello)

- **Nome:** Trojan / Trojan
- **Voce dell'Enciclopedia** (al massimo 60 parole, già contate):
  - IT: Un trojan è un malware nascosto in un file che sembra utile, come un gioco pirata. Può portare un cryptojacker, che usa CPU e GPU per minare criptovalute, e uno spyware, che ruba file e password. Segnali: computer lento e upload alto. Si termina il processo, si fa la scansione, si cambiano le password e si denuncia alla Polizia Postale.
  - EN: A trojan is malware hidden in a file that looks useful, such as a pirated game. It can carry a cryptojacker, which uses your CPU and GPU to mine cryptocurrency, and spyware, which steals files and passwords. Signs: slow computer, high upload. End the process, run a scan, change your passwords and report it to the police.
- **Mappa:** Malware Groove, punto **da decidere con valx**.
- **Richieste al motore:** nessuna. In `minigames/index.js` si può passare `wallpaper: ASSETS.wallpaper_adware`, come per l'adware; senza, resta lo sfondo disegnato.
- **Integrazione** (la fa il responsabile del motore): `MINIGAMES`; `act.mg_trojan` ed `ency.mg_trojan.*` in `it.js` ed `en.js`; `mg_trojan` in `ACTIVITIES.malwaregroove`, da aggiungere solo insieme al punto `activity`, altrimenti blocca il villaggio; `CLAUDE.md` §1 e §11; guida §1.
- **Da segnalare nel §8 del manuale:**
  - il logo richiama volutamente quello di un gioco reale: eccezione a `CLAUDE.md` §6.8 decisa da valx, con nome inventato e disegno originale;
  - un solo processo fa il lavoro di due malware: semplificazione voluta;
  - molti cryptojacker veri limitano il consumo per non farsi notare: qui il 100% serve a rendere chiaro il segnale.

---

## 11. Ordine di lavoro

1. Copia e rinomina (§2). `prova.html` deve aprirsi ancora con il comportamento dell'adware.
2. `data.js`, `logic.js` e test (§7, §8): verdi prima di toccare la finestra. Da qui al punto 4 `prova.html` non si carica: è normale, `index.js` usa ancora i vecchi nomi.
3. `texts.js` in italiano (§9).
4. Togli la parte delle pubblicità; desktop, obiettivi e suggerimenti (§4).
5. Browser, sito pirata, installazione (passi 3–5).
6. Sintomi e statistiche (passi 6–7).
7. Gestione attività, antivirus, finale (passi 8–11).
8. Inglese, smartphone, tastiera, *riduci movimento*.
9. Verifiche (§12) e `MANUALE.md`.

## 12. Verifiche

Le 9 prove della guida §5, tutte, più queste, su `prova.html` (meglio se automatiche, con Playwright):

- [ ] Soluzione rapida: Accendi il computer → Girandola → ricerca → «terracubo gratis download» → secondo risultato → *Scarica il gioco* → *Conserva* → *Apri* → *Sì* → *Gioca* → apri Download → *Apri le statistiche* → CPU, GPU, Rete in upload → *Apri Gestione attività* → `gpuhelper.exe` → *Termina processo* → *Termina* → *Apri l'antivirus* → *Scansione completa* → *Rimuovi tutto* → *Torna al gioco*.
- [ ] Tutte le strade sbagliate: altri suggerimenti, sito ufficiale, forum, 3 falsi pulsanti, annunci, *Elimina*, *No*, valori normali, i 9 processi innocenti, scansione in ogni fase, *Ignora*.
- [ ] Browser chiuso durante il download; installazione chiusa a metà; antivirus chiuso durante scansione e rimozione.
- [ ] Ogni programma aperto in ogni fase: nessun vicolo cieco, nessuna fase saltata.
- [ ] Esc ed *Esci* durante un ritardo, un download e una scansione: nessun timer resta attivo.
- [ ] I tre livelli di suggerimento di ogni obiettivo, con l'evidenziazione giusta.
- [ ] Statistiche e Gestione attività aperte insieme: stessi numeri.
- [ ] Nessuno scorrimento a 1280 × 720, 1366 × 768 e 1920 × 1080; a 844 × 390 tutto si raggiunge.

**È finita quando** tutte le prove passano, i test sono verdi, `MANUALE.md` è completo e fuori da `mg_trojan/` non è cambiato nulla. Ciò che non hai potuto provare va segnato «non provato».
