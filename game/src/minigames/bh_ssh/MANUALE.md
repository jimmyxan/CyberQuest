# Manuale: SSH con attacco a dizionario (`bh_ssh`)

- **Autore:** modugnoclaudio (scritto con Claude Code)
- **Stato:** giocabile (bozza da rifinire con il gruppo; le 9 prove sono passate in Chromium, manca la prova su uno smartphone vero)
- **Aggiornato il:** 2026-12-30
- **Specifica:** `docs/blackhat_ssh.md`

## 1. In breve
Il giocatore usa un terminale simulato per entrare nel server del magazzino di un'azienda inventata (Nebula Logistica): trova le macchine della rete con `nmap`, scopre che il server ha SSH, legge il nome utente nel messaggio di benvenuto, prova a entrare a mano (fallisce), arricchisce una lista di password con gli indizi pubblici sulla vittima e la fa provare a `hydra`. Con la password trovata entra e legge il file riservato. Impara che SSH è uno strumento legittimo e che l'attacco riesce solo perché la password è debole. Dura circa 5–10 minuti.

## 2. Come si gioca
1. **Tutorial, 3 schede** con un disegno e Michael, uomo di Trevor (l'NPC che nel gioco avvia l'attività): cos'è SSH, la missione, come muoversi (`help` e Suggerimento). Con "già completata" c'è *Salta il tutorial*.
2. **Postazione.** Intestazione con luogo, titolo, punteggio in tempo reale, *Suggerimento* ed *Esci*; ai lati i rack della server farm Port22 (spie fisse, nessun lampeggio).
   - **Monitor** (a sinistra): il terminale, la riga del comando con *Invio* e la barra dei pulsanti: **Comandi** (scrivono l'inizio del comando; quelli completi come `help` partono subito) e **Scoperte** (pezzi già noti: rete, indirizzi, `mario@10.0.0.5`, file, `>>`, `-P`, la password trovata durante la richiesta di password; si aggiungono alla riga con un tocco). Freccia su/giù richiamano i comandi precedenti.
   - **Pannello Missione** (a destra): gli 8 obiettivi (✓ fatto, numero = attuale, 🔒 futuro) con la barra di avanzamento, il **taccuino del bersaglio** (rete, server, servizio, utente, password, che si riempiono man mano) e il **suggerimento** con i due livelli.
   - Quando un obiettivo è completato compare un avviso in alto e la voce si colora di verde per un attimo (niente animazione con *riduci movimento*).
   - **Smartphone** (larghezza ≤ 900 px o altezza ≤ 520 px): sopra il monitor resta una barra con l'obiettivo attuale e il pulsante *Missione*, che apre il pannello in una tendina; *Suggerimento* apre la tendina sul suggerimento.
3. **Obiettivi** (macchina a stati della specifica §5):

| # | Obiettivo | Comando giusto | Cosa succede |
|---|---|---|---|
| 1 | Trova le macchine attive | `nmap -sn 10.0.0.0/24` | 4 host: router, **magazzino 10.0.0.5**, stampante, pc-reception |
| 2 | Servizi del server del magazzino | `nmap 10.0.0.5` (o `-sV`) | `22/tcp open ssh`; un altro host dà "non è il server" |
| 3 | Nome utente | `ssh 10.0.0.5` | banner con `mario@nebula.example` |
| 4 | Entra a mano | `ssh mario@10.0.0.5` (o `ssh -l mario 10.0.0.5`) + 3 password qualsiasi | il server chiude la connessione |
| 5 | Aggiungi gli indizi | `echo <parola> >> wordlist.txt` con una parola che contiene un indizio (`pixel`, `1998`, `delfini`, `levante`, `rossi`) | `cat indizi.txt` mostra gli indizi |
| 6 | Prova tutte le password | `hydra -l mario -P wordlist.txt ssh://10.0.0.5` (o `... 10.0.0.5 ssh`) | i tentativi scorrono; trova `pixel1998` solo se è nella lista |
| 7 | Entra | `ssh mario@10.0.0.5` + `pixel1998` | prompt `mario@magazzino:~$` |
| 8 | Leggi il file riservato | `cat segreto.txt` (anche `ls`, `whoami`, `pwd`, `exit`) | fine: pulsante *Vedi il risultato* |

4. **Esito:** "Rapporto per Michael" con il timbro *Riuscito*: bersaglio, password trovata e perché era debole, tre difese che avrebbero fermato l'attacco, le informazioni che un criminale prova per prime, punteggio. *Torna al gioco* → `play` restituisce `true`.

**Errori (spec §8):** comando inesistente → "comando non trovato, scrivi help"; argomenti mancanti → forma con i vuoti; comando di un passo futuro → indizio sul passo corrente; `>` invece di `>>` → avviso che sovrascrive; hydra senza la password giusta → spiega cosa aggiungere. Nessun errore blocca.

**Soluzione completa:** `nmap -sn 10.0.0.0/24` → `nmap 10.0.0.5` → `ssh 10.0.0.5` → `ssh mario@10.0.0.5` → tre password qualsiasi → `echo pixel1998 >> wordlist.txt` → `hydra -l mario -P wordlist.txt ssh://10.0.0.5` → `ssh mario@10.0.0.5` → `pixel1998` → `cat segreto.txt` → *Vedi il risultato* → *Torna al gioco*.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (dal modello, non modificata) e `start`: rack e disegni SVG, tutorial, postazione (monitor, pannello, tendina, avviso), esito |
| `logic.js` | macchina a stati senza DOM né testi: `newGame`, `run` (un comando → righe ed effetti), `requestHint`/`hintInfo`, `helpFor`, `chipsFor`, `notes` (taccuino), `tokens` (scoperte), `score` |
| `logic.test.js` | 26 test: soluzione, ogni passo, errori, password mai nell'output, suggerimenti, taccuino, scoperte che non anticipano la risposta, punteggio, chiavi dei testi |
| `data.js` | rete, host, banner, utente, password, wordlist iniziale, parole degli indizi, file |
| `texts.js` | tutti i testi visibili, italiano e inglese |
| `style.css` | aspetto in stile Black Hat (neon magenta, viola, ciano); versione per smartphone con la tendina |
| `prova.html` | pagina di prova della guida (non modificata) |

`run(g, riga)` restituisce `{ lines, prompt, animate, clear, progress, win }`. Ogni riga è `{ raw }` (output tecnico, uguale nelle due lingue, in inglese come i veri programmi) oppure `{ msg, vars }` (chiave di `texts.js`), con un `tone` (`out`, `ok`, `err`, `info`) che decide il colore. Quando il server chiede la password (`isPasswordPrompt`), la riga successiva è la password: si confronta e si dimentica.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Errori prima del comando completo | `logic.js`, `HINT2_AFTER` | 2 | il suggerimento di livello 2 si sblocca prima o dopo |
| Tentativi di password a mano | `logic.js`, `MAX_PW_TRIES` | 3 | dopo quanti errori il server chiude |
| Punteggio | `logic.js`, `SCORE` | 100, −10 per suggerimento completo, −2 per errore, minimo 40 | severità del punteggio |
| Velocità di hydra | `index.js`, `LINE_DELAY` | 90 ms per riga | animazione dei tentativi (istantanea con *riduci movimento*) |
| Durata dell'avviso | `index.js`, `TOAST_TIME` | 2600 ms | quanto resta "Obiettivo completato" |
| Scoperte mostrate | `logic.js`, `tokens` | vedi il codice | quali pezzi si inseriscono con un tocco, e da quale obiettivo |
| Rete, host, utente, password, wordlist | `data.js` | `10.0.0.0/24`, `10.0.0.5`, `mario`, `pixel1998`, 12 password comuni | contenuti della missione |
| Parole che completano "aggiungi gli indizi" | `data.js`, `CLUE_WORDS` | pixel, 1998, delfini, levante, rossi | quando si passa all'obiettivo di hydra |
| Indizi e file finale | `texts.js`, `cluesFile`, `secretFile` | — | se cambi il numero di righe di `cluesFile` aggiorna `CLUES_LINES` in `data.js` (c'è un test) |

## 5. Per l'integrazione
- **Nome:** Accesso SSH / SSH access
- **Voce dell'Enciclopedia**, massimo 60 parole per lingua:
  - IT: SSH permette di usare il terminale di un altro computer con un collegamento cifrato: non è un attacco. L'attacco a dizionario prova automaticamente molte password finché una funziona, partendo da quelle comuni e da quelle costruite con informazioni pubbliche sulla vittima. Lo fermano password lunghe e casuali, il blocco dopo pochi tentativi e l'accesso a sola chiave.
  - EN: SSH lets you use another computer's terminal over an encrypted connection: it is not an attack. A dictionary attack automatically tries many passwords until one works, starting from common ones and ones built from public information about the victim. Long random passwords, lockout after a few attempts and key-only login stop it.
- **Dove metterla nella mappa:** interno `house_bh_ssh` (la server farm **Port22**, porta `door_bh_ssh` già nella mappa `blackhat`; davanti all'edificio un `sign` "Port22 - Server farm"), oggetto `activity` su una postazione davanti ai rack, accanto all'NPC **Michael** (`story = true`, `gender = m`) che avvia l'attività. L'interno è in lavorazione in un altro branch.
- **Richieste al motore:**
  - Il punteggio è solo mostrato: se il gruppo vuole salvarlo serve un campo nel salvataggio (oggi l'attività non salva nulla, come chiede la guida).
- **Crediti:** nessun materiale di terzi. `nmap`, `hydra`, `ssh` sono nomi di comandi reali usati come esempio nella specifica; host, persone, aziende e il social Snapmatic sono inventati.

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| media | Su smartphone la tastiera a schermo copre metà della finestra: terminale molto basso | `style.css` | provare su un telefono vero | da verificare sul dispositivo; eventualmente nascondere la barra dell'obiettivo mentre la tastiera è aperta |
| bassa | Le parole per la wordlist (`pixel1998`) vanno ancora digitate: tra le scoperte non ci sono gli indizi, per non dare la risposta | `logic.js`, `tokens` | 844 × 390, obiettivo 5 | aggiungere pulsanti "pixel" e "1998" che si attaccano senza spazio |
| bassa | Se il giocatore indovina `pixel1998` a mano all'obiettivo 4, entra subito e salta hydra | `logic.js`, `password` | `ssh mario@10.0.0.5` e scrivere `pixel1998` | scelta voluta (comportamento onesto del server); si può rendere obbligatorio hydra |
| bassa | L'output dei comandi (`nmap`, `hydra`) è in inglese anche in italiano, come nei programmi veri | `logic.js`, righe `raw` | partita in italiano | se il gruppo preferisce, spostare queste righe in `texts.js` |
| bassa | La password digitata è confrontata con la lettera esatta: `Pixel1998` non funziona | `logic.js`, `password`; `hydra` | aggiungere `Pixel1998` alla lista | i messaggi suggeriscono "tutto minuscolo"; si può accettare la maiuscola |

## 7. Da completare
- [ ] Prova su uno smartphone vero (prova 8 fatta solo con Chromium a 844 × 390).
- [ ] Rifiniture dei contenuti indicate da claudio ("ci sono cose da rifinire").
- [ ] Interno `house_bh_ssh` con l'oggetto `activity` e l'NPC.
- [ ] Estensioni della specifica §12 (tre server, log del difensore): fuori ambito per ora.

## 8. Scelte e differenze dalla specifica
- **Dove stanno logica e finestra:** la specifica (§5, §11) dice `src/logic/` e `game/index.html`; per le attività vale la guida `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md`, quindi tutto è nella cartella `bh_ssh/` e la finestra la crea `index.js`.
- **Salvataggio ed Enciclopedia (spec §2):** li fa il motore; l'attività restituisce solo `true`/`false`.
- **Passo 3 (utente):** l'utente si trova nel messaggio di benvenuto (banner) che il server mostra prima del login, con l'indirizzo di assistenza `mario@nebula.example`.
- **Passo 5 (wordlist):** il comando per aggiungere un indizio è `echo <parola> >> wordlist.txt`. L'obiettivo si completa con la prima parola che contiene un indizio, non necessariamente quella giusta: così hydra può fallire e spiegare perché.
- **Passo 6:** se hydra non trova la password, la spiegazione cambia: password comuni (mancano gli indizi), varianti sbagliate, utente sbagliato.
- **Suggerimento di livello 2:** si sblocca dopo 2 comandi sbagliati sullo stesso obiettivo (la specifica dice 2–3) e c'è il pulsante *Scrivilo nel terminale*. Viene contato una volta per obiettivo.
- **Punteggio (spec §9, "da rifinire"):** 100, −10 per suggerimento completo, −2 per comando sbagliato, minimo 40.
- **Touch:** comandi e scoperte sotto il terminale (CLAUDE.md §6.7).
- **Tastiera a schermo (2026-12-30, claudio):** con il tocco (`hover: none`, come `bh_sqli`) i pulsanti dei comandi e delle scoperte riempiono il campo ma non gli danno il focus, così la tastiera si apre solo toccando il campo; il focus va alla finestra. Se il campo è già attivo resta attivo. Con il mouse il campo riprende il focus dopo ogni clic, come prima (`focusInput` in `index.js`).
- **Interfaccia (2026-12-16):** rifatta su richiesta di claudio dopo le immagini di prova approvate: postazione con monitor e rack, pannello Missione con taccuino e suggerimento, tendina su smartphone, tutorial con disegni e istruttrice, esito come rapporto. Il terminale e la logica dei comandi non sono cambiati.
- **Nomi (2026-12-16, claudio):** la server farm si chiama Port22; l'istruttrice del tutorial è Sally, l'NPC che avvia l'attività (prima si chiamava Byte).

## 9. Verifiche
| Prova (guida §5) | Esito | Chi e quando | Note |
|---|---|---|---|
| Test automatici | ✅ | Claude, 2026-12-16 | 26/26; copertura di `logic.js`: righe 100%, rami 98% |
| 1. Fino alla fine, italiano | ✅ | Claude (Playwright, Chromium), 2026-12-16 (nuova interfaccia) | tutti i controlli di `prova.html` ✓ |
| 2. Inglese | ✅ | Claude, 2026-12-16 | nessun testo in italiano nei testi dell'interfaccia; nomi propri (Nebula, magazzino) restano |
| 3. Esci e riavvia | ✅ | Claude, 2026-12-16 | riparte dal tutorial |
| 4. Esc | ✅ | Claude, 2026-12-16 | anche durante la richiesta di password |
| 5. Errori | ✅ | Claude, 2026-12-16 | errori in ogni passo, suggerimento completo, punteggio 74 |
| 6. Già completata | ✅ | Claude, 2026-12-16 | *Salta il tutorial* presente |
| 7. Solo tastiera | ✅ | Claude, 2026-12-16 | Tab/Invio nel tutorial, comandi digitati, Invio sul risultato |
| 8. 844 × 390 | ✅ (browser) | Claude, 2026-12-15 | solo clic, comandi, scoperte e tendina Missione; pulsanti ≥ 44 px; manca il telefono vero |
| 9. Clic veloci | ✅ | Claude, 2026-12-16 | nessun passo saltato, nessun errore |
- **Storia (2026-12-28, valx):** dalla sceneggiatura, Sally diventa Michael, un criminale; via gli avvisi su simulazione e autorizzazione.
