# Manuale: Risposta all'incidente – console Bastione (`rh_incident`)

- **Autore:** valx (con Claude Code)
- **Stato:** giocabile e collegata al gioco, con l'allarme sulla mappa (CLAUDE.md §6.7). Tutte le prove sono passate, nella pagina di prova e nel gioco. Non è ancora stata provata su uno smartphone vero.
- **Aggiornato il:** 2026-12-13
- **Specifica:** nessun documento in `docs/` per ora. Il percorso viene dal piano concordato in chat il 2026-12-12 (allarme, countdown, 4 fasi della risposta a un incidente).

## 1. In breve
Suona un allarme: il server `web-07` di **Hostaria Srl**, un'azienda di hosting, manda dati a un indirizzo sconosciuto. Nella console **Bastione**, guidato dal Capitano Price, il giocatore segue le 4 fasi della risposta a un incidente:
1. mettere in protezione;
2. individuare l'intruso;
3. isolare il server;
4. ricostruirlo da zero (re-rolling).

Un **countdown** di 10 minuti scorre sempre. Ogni scelta sbagliata toglie 15 secondi. Allo zero si passa al tempo supplementare: il countdown diventa negativo, ma si può finire lo stesso. Durata prevista: 5–8 minuti.

## 2. Come si gioca
1. **Tutorial** in 2 schede: le 4 fasi e la console. Si può saltare con *Salta* solo se l'attività è già completata. Il countdown scorre già durante il tutorial.
2. **Passi.** La guida del Capitano Price sta a destra. Su schermo basso si apre con *Guida* e si apre da sola a ogni passo nuovo, a ogni domanda e a ogni spiegazione. Le schede si sbloccano una alla volta.
   1. *Metti in protezione*, scheda **Server**. Prima c'è la domanda: «Qual è la prima mossa?». La risposta giusta è salvare le prove. Poi si avvia lo *Snapshot di disco e memoria* (dura 3 s) e si accende la *Pagina di manutenzione*.
   2. *Trova l'intruso*, scheda **Terminale**. I pulsanti dei comandi (`last`, `ps`, `ss`, `auth.log`) mostrano le loro uscite. Accanto a ogni comando un pulsante **i** apre la spiegazione (cosa fa, a cosa serve qui), per chi non conosce Linux; testi in `texts.js`, `term.info`. Si toccano le righe sospette per segnarle e servono 3 indizi: l'account, il processo e la connessione. Le righe normali sono esche. Poi la domanda: «Come è entrato?».
   3. *Isola il server*, scheda **Rete**. Si sceglie la rete del server, si spuntano le misure e si preme *Applica*.
   4. *Scegli il backup*, scheda **Ripristino**: quello pulito più recente.
   5. *Ricostruisci il server*: si toccano le 6 schede per metterle nel piano, poi si riordinano trascinandone una sopra un'altra (le due si scambiano, con mouse o tocco) oppure con ▲ ▼ (tastiera e lettori di schermo); ✕ la toglie. Dopo un ordine sbagliato il piano resta com'è e basta scambiare le schede. Poi *Esegui il piano*. L'esecuzione si vede con una barra di avanzamento.
3. **Rapporto dell'incidente.** Mostra il tempo di margine o di ritardo, gli errori commessi, come è entrato l'attaccante, la risposta data e 3 consigli. *Chiudi l'incidente* segna l'attività come completata.

Ogni scelta sbagliata mostra una spiegazione, toglie 15 s (compare «−15 s» accanto al countdown) e si riprova. *Suggerimento* dà fino a 3 aiuti per passo, gratis; il terzo contorna l'elemento da usare. *Esci* chiede conferma. Esc chiude prima la finestrella aperta, poi esce.

**Soluzione completa:**
1. *Salvare le prove: snapshot di disco e memoria* → *Snapshot di disco e memoria* → *Pagina di manutenzione*.
2. `last -i`, `ps aux`, `ss -tunp` → segnare la riga di `deploy` da 203.0.113.77, `/tmp/.x/kswapd0` e la connessione verso `203.0.113.77:4444` (al posto della prima vale anche la riga *Accepted password* di `auth.log`) → *Ha indovinato per tentativi la password debole di deploy*.
3. *Quarantena* + *Firewall: blocca 203.0.113.77* + *Disattiva l'account deploy* → *Applica*.
4. Backup del 2026-12-12 alle 01:00.
5. Ricrea → aggiorna → credenziali → ripristina → controlla → online (vale qualsiasi ordine che rispetta le precedenze, §4) → *Esegui il piano*.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` del modello, con in più il parametro facoltativo `timer` passato a `start`; `start` contiene struttura HTML, disegno delle 4 schede, guida, eventi e finestre (tutorial, rapporto, uscita) |
| `logic.js` | senza DOM: `localTimer`, `fmt`, `PENALTY_MS`, `markLine`/`found`/`REQUIRED`, `isolationResult`, `backupResult`, `orderErrors`, `STEPS`, `isCorrect` |
| `data.js` | dati tecnici, uguali nelle due lingue: uscite del terminale (`TERMINAL`, righe con id, `ioc` o `decoy`), `BACKUPS`, `CARDS` |
| `texts.js` | tutti i testi in italiano e inglese: passi, domande, spiegazioni di indizi ed esche, errori di isolamento, backup e ordine, rapporto |
| `style.css` | aspetto, sirena, `@media (max-height: 500px)` per smartphone in orizzontale, `prefers-reduced-motion` |
| `logic.test.js` | 11 test: countdown, righe, isolamento, backup, ordine, passi, risposte, testi it/en |
| `prova.html` | pagina di prova della guida, non modificata |

**Flusso:** è lo stesso di `rh_packets`. Lo stato `S` sta in `start`; ogni azione cambia `S` e chiama `render()`. `check()` fa avanzare la fase: `act` (compito) → `ask` (domanda) → `after` (spiegazione e *Avanti*). Il passo 1 ha `qFirst`, cioè la domanda viene prima del compito. Il countdown si aggiorna ogni 250 ms con `timer.left()`; gli errori chiamano `timer.penalize(15000)`.

**Contratto del timer:** `timer = { left() → ms, penalize(ms) }`. `left()` può diventare negativo, e quello è il tempo supplementare. Se `play` non riceve un timer usa `localTimer(600)`, che parte da 10:00 a ogni apertura.

**Tastiera:** Tab e Maiusc+Tab restano dentro la finestra; Invio e Spazio premono i pulsanti; le frecce cambiano la rete (pulsanti di opzione); Spazio spunta le misure.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Tempo senza motore | `logic.js`, `SECONDS` | 600 | durata del countdown locale |
| Penalità | `logic.js`, `PENALTY_MS` | 15000 | tempo tolto da ogni errore |
| Indizi da trovare | `logic.js`, `REQUIRED` | account, process, connection | categorie `ioc` richieste al passo 2 |
| Righe del terminale | `data.js`, `TERMINAL` | 4 comandi | `ioc` = indizio, `decoy` = esca (spiegazione in `texts.decoy`) |
| Risposte giuste | `logic.js`, `STEPS[i].ok` | 2, 0 | indice dell'opzione giusta (quella senza `why`) |
| Backup giusto | `logic.js`, `BACKUP_RESULT` | `b1` | esito di ogni backup |
| Precedenze del piano | `logic.js`, `orderErrors` | ricrea prima, online ultimo, controlli dopo falla e ripristino | quali ordini valgono |
| Durata dello snapshot e dell'esecuzione | `index.js`, `SNAPSHOT_MS`, `EXEC_STEP_MS` | 3000, 700 | animazioni |
| Sirena | `style.css`, `@keyframes rhi-siren` e `animation` | 1,2 s | ritmo del bordo rosso; deve restare sotto le 3 volte al secondo (RNF-9.1) |

## 5. Per l'integrazione
- **Nome:** Risposta all'incidente / Incident response
- **Voce dell'Enciclopedia:**
  - già in `src/data/it.js` ed `en.js`, chiavi `ency.rh_incident.*` (al massimo 60 parole).
- **Dove è nella mappa:** `house_rh_serverdepot`, l'interno del «deposito server» (l'edificio a est di `redhat`): punto `activity` davanti al banco di controllo, in fondo alla sala. È lontano dal laboratorio di `rh_packets`, così la corsa con l'allarme ha senso.
- **Motore:** il parametro `timer` è il countdown dell'allarme (`src/ui/alarm.js`, `alarmTimer()`), così errori e tempo valgono anche fuori dalla finestra. Sirena, countdown sulla mappa e spegnimento li fa il motore. Senza timer l'attività funziona da sola.
- **Crediti:** nessun materiale di terzi. Lo scudo dell'icona è disegnato in SVG.

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| media | Non è mai stata provata su uno smartphone vero | `style.css` (`@media`) | aprire `prova.html` da telefono | provare su iOS e Android |
| media | Trascinamento delle schede provato solo con il mouse, non su uno schermo touch vero; sulle schede `touch-action: none`, quindi per scorrere il pannello su smartphone si tocca fuori dalle schede | `index.js`, `swap` e `pointer*` su `panel` | 844 × 390 con il dito | se scomodo, trascinare solo dalla maniglia ⠿ |
| bassa | Esc durante il tutorial esce subito (la guida §3 vuole Esc = esci) | `play` | Esc alla prima scheda | — |
| bassa | Su schermo basso, nelle schede bloccate resta solo 🔒: il testo «si sblocca al passo N» è nascosto | `style.css`, `.tabs .lock span` | 844 × 390 | — |
| bassa | La sirena è un'animazione continua (1,2 s): con `prefers-reduced-motion` resta ferma | `style.css` | — | — |

## 7. Da completare
- [x] Collegamento al motore: allarme sulla mappa, `timer`, posizione nella mappa.
- [ ] **TODO (danno economico):** un contatore in euro accanto al countdown che cresce in tempo reale, cioè minuti dall'allarme × costo al minuto del fermo per Hostaria (sito offline, penali verso il cliente, dati esposti), con il totale nel rapporto. Serve `elapsed()` nel timer, anche in quello del motore, e una costante `COST_PER_MINUTE` regolabile. Segnaposto: `// TODO(danno economico)` in `logic.js`.
- [ ] Prova su smartphone vero.
- [ ] Nomi da far approvare dal gruppo: Hostaria Srl, `web-07.hostaria.example`, console Bastione.

## 8. Scelte
- **Niente comandi da scrivere:** il terminale ha pulsanti, così la difficoltà sta nel riconoscere le righe sospette e non nel ricordare la sintassi.
- **Esche con spiegazione e penalità:** segnare una riga normale costa 15 s e spiega perché è normale. Le righe sospette ma non tra le 3 richieste (tentativi falliti, crontab) non costano nulla e danno un commento.
- **«Termina il processo»** è una scelta sbagliata voluta, al passo 3: insegna che il malware riparte (cron) e che il server va isolato e ricostruito.
- **Ordine del piano:** si controllano solo le precedenze necessarie, quindi valgono anche ordini equivalenti.
- **Indirizzi e nomi:** 203.0.113.77 e 198.51.100.34 sono indirizzi di documentazione (RFC 5737), il dominio è `.example` e l'azienda è inventata.

## 9. Verifiche
| Prova (guida §5) | Esito | Chi e quando | Note |
|---|---|---|---|
| Test automatici | ✅ | Claude, 2026-12-12 | 11 su 11 |
| 1. Fino alla fine, italiano | ✅ | Claude (Playwright), 2026-12-12 | tutti i controlli ✓; 6 errori → −90 s nel rapporto |
| 2. Inglese | ✅ | Claude, 2026-12-12 | nessun testo italiano nella finestra |
| 3. Esci e riavvia | ✅ | Claude, 2026-12-12 | USCITA, riparte dal passo 1 |
| 4. Esc | ✅ | Claude, 2026-12-12 | USCITA; con la conferma aperta Esc chiude solo la conferma. Il controllo «copre lo schermo» fallisce se Esc arriva prima di 50 ms: limite della pagina di prova |
| 5. Errori | ✅ | Claude, 2026-12-12 | risposte, esche, isolamento, backup e ordine sbagliati: spiegazione, −15 s, si riprova |
| 6. Già completata | ✅ | Claude, 2026-12-12 | compare *Salta* |
| 7. Solo tastiera | ✅ | Claude, 2026-12-12 | percorso completo con Tab, Invio, Spazio e frecce |
| 8. 844 × 390 | ✅ | Claude, 2026-12-12 | percorso completo in inglese con soli clic; pulsanti ≥ 44 px |
| 9. Clic veloci | ✅ | Claude, 2026-12-12 | doppi clic: nessun passo saltato |
| Tempo supplementare | ✅ | Claude, 2026-12-12 | timer finto a −65 s: «Tempo scaduto −01:05» |
| Nel gioco | ✅ | Claude (Playwright), 2026-12-12 | allarme dopo `rh_packets`; countdown che continua nella finestra; −15 s anche sulla mappa; Esci a metà; completamento: sirena spenta, salvataggio, Enciclopedia; ricarica; tempo supplementare |
| Smartphone vero | non provato | | |
