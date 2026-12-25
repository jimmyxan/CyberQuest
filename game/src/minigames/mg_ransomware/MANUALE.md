# Manuale: Ransomware: dati in ostaggio (`mg_ransomware`)

- **Autore:** AndreaGio2243, con Claude Code
- **Stato:** giocabile (tutte le prove della guida passate; manca lo smartphone vero)
- **Aggiornato il:** 2026-12-23
- **Specifica:** `docs/malwaregroove_ransomware.md`

## 1. In breve
Il giocatore siede al computer del sindaco, subisce un ransomware che cifra i dati di ogni sopravvissuto, ferma il contagio, recupera i dati da un backup e applica le difese. Quello che si può fare su un computer si fa davvero, sul desktop simulato. È più lunga delle altre attività: la durata va misurata con dei giocatori.

## 2. Come si gioca
1. **Spiegazione**, 3 schermate, saltabile se già completata.
2. **Attacco:** mail falsa, falso login con le credenziali delle Note, 5 passaggi dal lato dell'attaccante, cifratura, nota di riscatto.
3. **Emergenza:** 5 mosse giuste su 8; Rete e Disco E: si eseguono dalla barra. Un computer colpito in più ogni 15 secondi finché la rete è accesa.
4. **Recupero:** ordine dei 4 passi, poi i passi eseguiti seguendo la lista in alto a destra.
5. **Protezione:** 3 difese su 6, una sola azione per ognuna, poi 3 attacchi. Se si cambia scelta, l'azione serve solo per le difese non ancora attive.
6. **Riepilogo**, *Torna al gioco*, `play` restituisce `true`.

Gli errori sono sempre spiegati e mai bloccanti. Non si perde: anche con 6 computer colpiti si prosegue.

**Soluzione completa:** Avanti, Avanti, Accendi il computer. Apri la posta, Conferma il tuo account. Mail `giulio.ferrante@villaggio.example`, password `Giulio1968`, Accedi; riscrivi la password, Accedi. Avanti fino alla nota, Reagisci. Rete → Disconnetti; Disco E: → Espelli; Fotografa, Chiama l'assistenza, Denuncia; Passa al recupero. Ordine: password, reinstalla, controlla il backup, ripristina. Portatile pulito → `vento-lampada-ruscello-47`. Chiavetta → Chiavetta di installazione → Disco C:. Disco del cassetto → Collega, Cerca minacce, Domenica 2 marzo. Di nuovo Disco del cassetto → tre volte Ripristina. Rete → Riconnetti → `sync.posta-clvica-accesso.example`. Scegli Controllare e segnalare, Allarmi, Backup. Accesso di notte, Segnala, Scollegato nel cassetto (nell'ordine in cui si aprono). Lancia i 3 attacchi, Concludi.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (dal modello), cornice, disegni SVG, gestore di finestre, attività |
| `logic.js` | regole senza DOM: login, contagio, ordine del recupero, esiti delle difese |
| `data.js` | tempi (`TUNE`), credenziali inventate, scelte giuste, difese e attacchi |
| `texts.js` | testi in italiano e inglese; le chiavi sono gli id di `data.js` |
| `logic.test.js` | 10 test di logica, dati e testi |
| `style.css` | aspetto |

Cornice, `windows()` e barra vengono da `mg_adware`: la guida vieta di condividere codice tra attività, quindi sono copiati.

`start` passa da `tutorial` a `boot` a `desktop`. Dentro `desktop` lo stato è nell'oggetto `state`. Ordine delle funzioni: `attack → openMail → (reported) → openLogin → trapped → behind(0…4) → encrypt → ransom → emergency → order → recovery → monitor → build ⇄ apply → test → ending`.

- `app(id, opzioni, draw)`: una finestra per id; se è già aperta torna davanti. `a.view(...)` ne cambia il contenuto.
- `choose(a, …)`: scelta con una sola risposta giusta, usata in quasi tutti i passi pratici.
- `message(…)`: finestra che blocca il resto del desktop.
- `setUp` apre da sola, una dopo l'altra, le finestre delle difese scelte; `SETUP` contiene l'azione di ciascuna.
- `hush()`: per 300 ms dopo un cambio di contenuto ignora i clic ripetuti.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Velocità del contagio | `data.js`, `TUNE.spread` | 15000 ms | difficoltà dell'emergenza; il valore è citato anche in `texts.js`, `emergency.first` |
| Attese | `data.js`, `TUNE.meter`, `copy`, `attack` | 2600, 900, 1100 ms | ritmo |
| Numero di difese | `data.js`, `BUDGET` | 3 | difficoltà e durata; il 3 è scritto anche nei testi |
| Che cosa ferma ogni attacco | `data.js`, `ATTACKS` | – | ogni coppia vuole il testo in `attacks.<id>.by` |
| Credenziali | `data.js`, `CREDS` | – | se cambi la password, aggiorna anche `PASSWORDS` |

## 5. Per l'integrazione
- **Nome:** Ransomware / Ransomware
- **Voce dell'Enciclopedia**, massimo 60 parole per lingua:
  - IT: Il ransomware è un malware che cifra i file e chiede un riscatto. Spesso ruba anche i dati e minaccia di pubblicarli. Se colpisce: stacca la rete, conserva le prove, chiedi aiuto e non pagare. Poi reinstalla e ripristina da un backup precedente all'intrusione. La difesa migliore è a strati: secondo fattore, aggiornamenti e un backup scollegato.
  - EN: Ransomware is malware that encrypts files and demands a ransom. Often it also steals the data and threatens to publish it. If it strikes: disconnect the network, keep the evidence, ask for help and do not pay. Then reinstall and restore from a backup made before the break-in. The best defence is layered: second factor, updates and a disconnected backup.
- **Dove sta nella mappa:** nell'interno `house_mg_ransomware` (Casa del sindaco), davanti alla scrivania con il lucchetto, con il sindaco Giulio Ferrante accanto. La porta sbarrata è a ovest della piazza di `malwaregroove` (`ransom_house`).
- **Richieste al motore:** Nessuna. Come `mg_adware`, `play` accetta il parametro facoltativo `wallpaper` (percorso della foto dello sfondo); senza, resta la collina disegnata.
- **Crediti:** Nessun materiale di terzi. Tutto è disegnato in CSS e SVG.

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| media | Mai provata su uno smartphone vero; con la tastiera a schermo aperta lo spazio per il login è poco | `openLogin`, `SETUP.mfa` | toccare un campo | nel login c'è "Incolla dalle Note" |
| media | È lunga e uscendo si riparte da capo | tutto | Esci a metà | ridurre `BUDGET`, o salvare la fase nel motore |
| bassa | A 844 × 390 molte finestre scorrono | `style.css`, `.wb` | emergenza, prova finale | ammesso dalla guida §3 |
| bassa | Nell'emergenza il contagio si ferma staccando un solo computer: è una semplificazione, spiegata come "partiva da qui" | `texts.js`, `moves.net` | – | – |
| bassa | La password nei campi del login è mascherata con `-webkit-text-security`, non con `type="password"`, per evitare che il browser proponga di salvarla | `style.css`, `.secret` | browser che non la supportano mostrano il testo | le credenziali sono comunque inventate |

## 7. Da completare
- [ ] Prova su smartphone vero
- [ ] Prova dentro il gioco, dopo l'integrazione
- [ ] Misurare la durata con dei giocatori

## 8. Scelte e differenze dalla specifica
- **Aspetto da primi anni 2000**, richiesto dall'utente come in `mg_adware`: vale la stessa eccezione a CLAUDE.md §6.8 descritta nel suo manuale §8. Sistema e servizi sono inventati.
- **Differenze dal prototipo "Sotto riscatto":** ambientazione nel municipio, credenziali scritte a mano, passi eseguiti sul desktop, tolta l'analisi della mail (il phishing è già in altre attività), tolti i pulsanti che saltavano le fasi.
- **La password nuova si sceglie tra quattro** invece di inventarla: così nessuno scrive una password che usa davvero.
- **Un'azione per difesa**, senza Pannello di controllo: la prima versione aveva più passaggi per ognuna ed era troppo lunga alla fine dell'attività.
- **Reinstallazione breve** e più spazio al backup, per non ripetere `mg_worm`.
- Le password mostrate sono le stesse nelle due lingue.

## 9. Verifiche
Prove fatte con Playwright (Chromium) su `prova.html`; tutti i controlli della pagina ✓.

| Prova (guida §5) | Esito | Chi e quando | Note |
|---|---|---|---|
| Test automatici | ✅ | Claude Code, 2026-12-23 | 10 su 10 |
| 1. Fino alla fine, italiano | ✅ | Claude Code, 2026-12-23 | 1280 × 720, confermando la mail |
| 2. Inglese | ✅ | Claude Code, 2026-12-23 | 844 × 390, segnalando la mail |
| 3. Esci e riavvia | ✅ | Claude Code, 2026-12-23 | |
| 4. Esc | ✅ | Claude Code, 2026-12-23 | durante il recupero |
| 5. Errori | ✅ | Claude Code, 2026-12-22 | almeno uno in quasi ogni passo, non tutte le risposte sbagliate; contagio fino a 6 su 6 |
| 6. Già completata | ✅ | Claude Code, 2026-12-23 | |
| 7. Solo tastiera | ✅ | Claude Code, 2026-12-23 | partita intera, nei due formati |
| 8. 844 × 390 | ✅ | Claude Code, 2026-12-23 | |
| Scorrimento su computer | ✅ | Claude Code con Playwright, 2026-12-23 | a 1280 × 720, in italiano, nessuna finestra scorre dall'inizio alla fine (prima scorreva di poco *Emergenza*) |
| 9. Clic veloci | ✅ | Claude Code, 2026-12-23 | tre clic su ogni pulsante, partita intera, nei due formati |
