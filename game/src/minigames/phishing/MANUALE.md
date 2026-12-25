# Manuale: sfide di phishing di Mirtilla (`ph_whitehat`, `ph_blackhat`, `ph_malwaregroove`, `ph_redhat`)

- **Autore:** Claude Code (sessione di valx)
- **Stato:** giocabile (tutte le prove nel browser passate; manca la prova su uno smartphone vero)
- **Aggiornato il:** 2026-12-15
- **Specifica:** `docs/phishing_mirtilla.md` (parte da `docs/whitehat_attivita.md` §5)

## 1. In breve
Il giocatore aiuta Mirtilla a capire quali messaggi della sua posta sono phishing, segnando gli indizi e controllando link e allegati. Un modulo solo per quattro attività: cambiano i messaggi secondo il villaggio. I messaggi sono 2 a White Hat e 3 in ogni altro villaggio.

## 2. Come si gioca
1. Una schermata di istruzioni (*Segna, Controlla, Giudica*), poi la posta: elenco a sinistra, messaggio al centro, Mirtilla e giudizio a destra.
2. Si vince giudicando bene tutti i messaggi. Il phishing richiede almeno 3 indizi diversi e al massimo 1 parte normale segnata.
3. Chi sbaglia legge perché e riprova; dal secondo errore sullo stesso messaggio c'è un suggerimento.

**Soluzione** (phishing: basta segnare 3 delle parti indicate):
| Villaggio | Messaggio | Giudizio | Indizi |
|---|---|---|---|
| White Hat | URGENTE: verifica il tuo account | phishing | indirizzo, oggetto o frase «entro 24 ore», saluto, link, allegato |
| | Il riepilogo di settembre è pronto | affidabile | |
| Black Hat | Il tuo pacco è fermo in deposito | phishing | indirizzo, saluto, frase su 1,95 €, pulsante, scadenza |
| | Spedizione CP48213 | affidabile | |
| | Sei in ufficio? | phishing | indirizzo, carte regalo, 20 minuti, «non chiamarmi» |
| Malware Groove | Fattura non pagata | phishing | indirizzo, oggetto o avvocato, saluto, «Abilita contenuto», allegato .docm |
| | Turni di aprile | affidabile | |
| | Aggiornamento di sicurezza obbligatorio | phishing | indirizzo, saluto, «3 virus», «subito», antivirus, pulsante |
| Red Hat | Re: Fattura 2291 | phishing | indirizzo, nuovo IBAN, «entro oggi», centralino, Rispondi a, Verifica mittente |
| | Nuovo accesso al tuo account | affidabile | |
| | La tua password scade oggi | phishing | oggetto o «dopo le 18», codice a 6 cifre, link, Rispondi a, Verifica mittente |

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play({ lang, village })`, aiuti comuni, `tutorial`, `open(i)` (disegna elenco, messaggio e colonna destra), `part` (parte che si può segnare), `askSide`, `resultSide` |
| `logic.js` | `parts`, `cluesOf`, `evaluate`, `passed`, `hintFor`, `MIN_CLUES`, `MAX_WRONG` |
| `mails.js` | i messaggi per villaggio, ogni testo come `[italiano, inglese]` |
| `texts.js` | testi dell'interfaccia e suggerimenti IT/EN |
| `style.css` | base comune + programma di posta |
| `logic.test.js` | test di regole e contenuti |

Un messaggio con almeno un indizio è phishing, senza indizi è legittimo: non c'è un altro campo da tenere allineato.
**Fuori da questa cartella:** `src/scenes/mirtilla.js` (arrivo, dialoghi, obiettivi), `src/logic/mirtilla.js` (da dove arriva), `src/ui/hud.js` (`objective`), testi `mirtilla.*`, `objective.*`, `act.ph_*`, `ency.ph_*` in `it.js`/`en.js`.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Indizi necessari | `logic.js`, `MIN_CLUES` | 3 | difficoltà; ogni phishing deve averne di più (lo controlla un test) |
| Parti normali ammesse | `logic.js`, `MAX_WRONG` | 1 | con 2 in alcuni messaggi basterebbe segnare tutto |
| Messaggi | `mails.js` | 2 + 3 + 3 + 3 | aggiungerne o cambiarne senza toccare il codice |
| Quando arriva Mirtilla | `src/config/game.config.js`, `MIRTILLA.firstMs` | 20–60 s | attesa di esplorazione libera |
| Velocità di Mirtilla | `MIRTILLA.speed`, `far` | 5 e 8 tile/s | il giocatore fa 4 camminando e 8 correndo |

## 5. Per l'integrazione
- **Già integrata:** `MINIGAMES` (una riga per villaggio) e `ACTIVITIES` in `src/logic/progress.js` (obbligatoria).
- **Nomi e voci dell'Enciclopedia:** in `it.js` ed `en.js`, chiavi `act.ph_*` ed `ency.ph_*`.
- **Dove sta nella mappa:** nessun oggetto `activity`: la porta Mirtilla. Il punto `phishingNpc` (facoltativo) dice dove resta dopo la sfida; c'è in White Hat e Black Hat.
- **Cartelli delle mappe:** quello di Black Hat parla ancora di «cinque sfide», ora sono sei con Mirtilla.
- **Provarla in fretta:** `?map=<villaggio>&mirtilla`. `prova.html` mostra solo White Hat, perché la pagina comune non passa `village`.
- **Richieste al motore:** nessuna.
- **Crediti:** nessun materiale di terzi. Marchi e icone inventati, disegnati in CSS e SVG.

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| media | Mai provata su uno smartphone vero | tutta | aprire il gioco da telefono | provare il tocco sulle frasi e lo scorrimento |
| bassa | Mirtilla ha uno sprite segnaposto (`npc_mirtilla`, cioè `postman2` ridotto) | `assets.config.js`, `PHISHING_NPC` | — | personaggio del Character Generator |
| bassa | Dopo la sfida, in Malware Groove e Red Hat Mirtilla sta vicino all'ingresso | mappe senza `phishingNpc` | rientrare nel villaggio | aggiungere il punto nelle mappe |

## 7. Da completare
- [ ] Prova su smartphone vero.
- [ ] Revisione dei testi da parte del gruppo.

## 8. Scelte e differenze dalla specifica di White Hat
- Si segnano le frasi toccandole, invece di trascinare il mouse: funziona anche al tocco e da tastiera. La destinazione dei link sta in una barra in basso, come nei browser.
- Anche le parti innocue si possono segnare: se fossero cliccabili solo gli indizi, la soluzione si vedrebbe.
- Nessun *Più tardi*: se non le parli Mirtilla ti segue, se esci dalla sfida ti aspetta.
- Una sola schermata di istruzioni, quindi niente da saltare.

## 9. Verifiche
Fatte da Claude Code il 2026-12-15 con Playwright, quattro villaggi.
| Prova (guida §5) | Esito | Note |
|---|---|---|
| Test automatici | ✅ | 7 di regole e contenuti, 4 sull'arrivo di Mirtilla |
| 1. Fino alla fine, italiano | ✅ | controlli di `prova.html` tutti ✓ (White Hat); gli altri villaggi nel gioco |
| 2. Inglese | ✅ | tutti i villaggi |
| 3. Esci e riavvia | ✅ | nel gioco Mirtilla aspetta e la sfida riparte |
| 4. Esc | ✅ | |
| 5. Errori | ✅ | due errori per messaggio: spiegazione e suggerimento |
| 6. Già completata | non applicabile | una sola schermata di istruzioni; il ripasso non salva nulla di nuovo |
| 7. Solo tastiera | ✅ | segni e giudizi con Spazio e Invio; il pulsante Dettagli di Red Hat provato con il mouse |
| 8. 844 × 390 | ✅ | finestra ridotta, non un telefono vero |
| 9. Clic veloci | ✅ | |
| Niente scorrimento su computer | ✅ | 1280 × 720, 1366 × 768, 1440 × 900, 1920 × 1080, italiano e inglese |
