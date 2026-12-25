# Attività `rh_osint`: inizia da qui

Pacchetto per chi sviluppa l'indagine OSINT di Red Hat (persona + agente AI). È una copia del progetto aggiornata al 17 dicembre 2026: il gioco si avvia da questa cartella.

**Messaggio da dare al proprio agente**

```text
Leggi per intero INIZIA_DA_QUI_OSINT.md, docs/piano_rh_osint.md, CLAUDE.md e LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md.
Devi realizzare l'attività rh_osint seguendo il piano. Prima di scrivere codice dimmi cosa non ti è chiaro.
```

## Attività distinta, da provare senza il motore

**Due attività, due cartelle.** `rh_osint` e `mg_trojan` sono attività **separate**: si sviluppano, si provano e si consegnano ciascuna per conto suo.
- `rh_osint` sta solo in `game/src/minigames/rh_osint/`; `mg_trojan` sta in `game/src/minigames/mg_trojan/` e ha il suo piano (`INIZIA_DA_QUI_TROJAN.md`).
- Nessun file in comune e nessun `import` dall'altra cartella o da altre attività: ciò che serve si copia nella propria.
- Ognuna ha i suoi `logic.test.js`, `prova.html` e `MANUALE.md`, e funziona anche se l'altra non esiste.

**Si prova senza il motore, come tutte le altre attività.**
- `prova.html`, copiata dalla guida senza modifiche, fa la parte del motore: chiama `play({ lang, done, nick })` e controlla il contratto. Serve solo un server locale.
- Dall'inizio alla fine l'attività deve funzionare lì: niente mappa, Phaser, salvataggio, telefono vero o file del motore. I parametri in più sono facoltativi e, se mancano, l'attività funziona lo stesso.
- Non importare nulla da fuori della cartella (`../../ui`, `../../context.js`, …).
- Qui il parametro facoltativo è `media`: senza, si vedono i disegni provvisori, e i 6 passi si completano lo stesso. Il collegamento al gioco (§6) serve solo a vedere foto e video veri: **non è necessario** per sviluppare e provare.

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

Script di partenza, già provato su `mg_adware` e `rh_packets`. Salvalo lì come `prova.mjs`, avvia `python3 serve.py` nel progetto, poi `node prova.mjs rh_osint`:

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
- la partita completa, passo per passo (piano §4), fino a `Risultato: COMPLETATA`;
- le strade sbagliate, una per una: spiegazione visibile e possibilità di riprovare;
- la partita con la sola tastiera e quella con i clic ripetuti;
- l'assenza di scorrimento a 1280 × 720.

Le schermate vanno **guardate**, non solo salvate. Playwright non sostituisce la prova su uno smartphone vero. Se non lo si può installare, si fanno a mano le 9 prove della guida §5 e nel manuale si segna che cosa non è stato provato.

---

## 1. Cosa leggere, in ordine
1. `docs/piano_rh_osint.md`: storia, passi, suggerimenti, grafica, file da generare. È il piano voluto da valx.
2. `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md`: regole, modello di codice da copiare, prove, manuale.
3. `CLAUDE.md`: regole generali. Per i minigiochi prevale il LEGGIMI.
4. Codice da cui prendere spunto, in `game/src/`:
   - `ui/phone.js` e le regole `#phone` e `.ph-*` di `game/index.html`: il telefono vero del gioco;
   - `minigames/rh_packets/`: guida di Ada a lato, 3 suggerimenti, elemento evidenziato, pannello a scomparsa su smartphone, Tab che resta nella finestra;
   - `minigames/wh_2fa/`: logo di Snapmatic (costante `APP` in `index.js`) e riquadro centrato;
   - `minigames/mg_adware/`: come un'attività riceve un file da `assets/` e cosa mostra se manca.

## 2. Differenze rispetto al piano
Il piano è nato in una conversazione tra valx e il suo agente. Per te cambia questo:
- **"Io (AI)"** è il tuo agente.
- **"Tu (umano)"** genera video e foto: accordati con valx su chi lo fa. Non bloccarti: si parte con i disegni provvisori.
- **"Si lavora in questa cartella, senza branch"** valeva per il computer di valx. Se hai il clone Git, segui il LEGGIMI: branch `redhat/rh_osint`.
- **Attenzione:** al 17 dicembre 2026 una parte di questo codice non risulta caricata su GitHub. Prima di copiare file da qui al clone, o viceversa, chiedi a valx quale versione vale.
- **Integrazione (piano §8, punto 5):** falla solo in questa copia, per provare l'attività nel gioco. Nel progetto vero la riporta valx, responsabile del motore.
- **Id ed eccezioni** (`rh_osint`, logo di Peregram, nome Sherlock) sono già approvati da valx, anche se `CLAUDE.md` e LEGGIMI qui non li riportano ancora.

## 3. Avvio
Servono Node 22.7 o successivo e Python 3. Da questa cartella:

```bash
python3 serve.py
```

- Gioco: http://localhost:8000/game/
- Direttamente nel laboratorio: http://localhost:8000/game/?map=house_rh_cyberlab
- Pagina di prova, dopo aver creato la cartella: http://localhost:8000/game/src/minigames/rh_osint/prova.html

Test: `cd game && npm test`. Oggi ne passano 129 su 130: `mappa redhat` fallisce già, per il cartello del villaggio, e non dipende da te.

## 4. Come funziona "via telefono"
- Il giocatore preme E alla postazione. Il motore chiama `startActivity('rh_osint')`, che apre la finestra `#mg-rh_osint` creata dal tuo `play`.
- **Non aprire e non modificare il telefono vero (`#phone`).** Il motore non lo lascia aprire durante un minigioco. L'attività disegna il suo telefono, uguale ma più grande.
- Il giocatore deve riconoscerlo come il suo: stessa scocca, ora, nickname (parametro `nick`), Home e animazione.
- Le regole CSS di `#phone` non valgono nella tua finestra: ricopiale con il prefisso `#mg-rh_osint`.
- Le funzioni di `phone.js` non sono esportate per i minigiochi: `pixelIcon` e le icone 9 × 9 vanno ricopiate nella tua cartella.

**Valori da riprendere dal telefono vero**

```css
--case: #2a2e34; --case-hi: #474d57; --case-lo: #121418; --ink: #07090b;                 /* scocca */
--scr: #0a130e; --scr-line: #1f3a2a; --scr-text: #d6f5df; --scr-muted: #93b9a0; --ph-accent: #8bf5a6;  /* schermo */
font-family: ui-monospace, "Cascadia Mono", Menlo, Consolas, monospace;
transition: transform .25s steps(6);                                                     /* sale dal basso */
```

- Viti, griglia dell'altoparlante e righe dello schermo sono gradienti in `#phone`, `.ph-status` e `.ph-screen`.
- Le righe dello schermo vanno solo su Home e *Fascicolo*: sopra le foto di Snapmatic darebbero fastidio.
- Snapmatic e Peregram usano `system-ui`, con i loro colori (piano §6).
- Frecce e tasto T sono gestiti dal motore e non arrivano alla tua finestra: usa Tab, Invio e Spazio. Esc chiude l'attività nel modello; qui deve chiudere prima la foto aperta.

**Navigazione consigliata:** una pila di schermate `{ app, vista, dato }` con *Indietro*, come `stack`, `go` e `back` in `phone.js`. Lo stato dei passi sta in `logic.js`, senza DOM.

## 5. Video e foto
- Vanno in `assets/osint/`, con i nomi del piano §7. La cartella ancora non esiste.
- Il codice dell'attività non contiene percorsi: li riceve nel parametro facoltativo `media`.
- `prova.html` non passa `media`, quindi lì si vedono sempre i disegni provvisori. Le foto si controllano nel gioco.
- Se `media` manca o un file non si carica, resta il disegno: l'attività deve funzionare comunque.
- Il video va con `muted`, `playsinline` e un pulsante *Rivedi*.

## 6. Integrazione di prova (facoltativa, solo in questa copia)
`game/src/config/assets.config.js`, dentro `ASSETS`, **solo per i file già presenti** (altrimenti `assets.test.js` fallisce):

```js
  osint_cctv: '../assets/osint/cctv.mp4',
  osint_post_gruppo: '../assets/osint/post_gruppo.jpg',
```

`game/src/minigames/index.js`:

```js
import { play as rhOsint } from './rh_osint/index.js';
// in MINIGAMES: media = { cctv: percorso, post_gruppo: percorso, ... }
  rh_osint: c => rhOsint({ ...args(c, 'rh_osint'), media: Object.fromEntries(
    Object.entries(ASSETS).filter(([k]) => k.startsWith('osint_')).map(([k, v]) => [k.slice(6), v])) }),
```

Nel modello, `play` e `start` ricevono in più `media = {}`.

- `game/src/logic/progress.js`: `rh_osint` in `ACTIVITIES.redhat`.
- `game/src/data/it.js` ed `en.js`: `act.rh_osint`, `ency.rh_osint.title`, `ency.rh_osint.body` (al massimo 60 parole). Senza, `texts.test.js` fallisce.
- `maps/house_rh_cyberlab.tmj` **e** `.tmx`: un punto `activity` con `id` `rh_osint`, circa (576, 344), davanti alla postazione a destra. Copia la forma di `rh_packets`; aggiorna `nextobjectid`.
- Poi `python3 tools/check_map.py maps/house_rh_cyberlab.tmj`, e una prova nel gioco per confermare che il punto si raggiunge. Senza indicare il file, lo script segnala anche 5 errori già noti di `blackhat` (interni non ancora creati): non dipendono da te.

## 7. Cosa riconsegnare a valx
1. La cartella `game/src/minigames/rh_osint/`, con `MANUALE.md` completo.
2. La specifica `docs/redhat_osint.md`.
3. I file di `assets/osint/`, con lo strumento usato per generarli.
4. Nel manuale, "Richieste al motore": ogni modifica fatta fuori dalla tua cartella per la prova (§6).

## 8. Da sapere
- `assets/` contiene grafica di pack con licenza e una foto di Microsoft: **non pubblicare questa cartella** e non caricarla in repository o link pubblici.
- Mancano apposta i pack originali, le varianti delle mappe e gli script che le generano: non servono.
