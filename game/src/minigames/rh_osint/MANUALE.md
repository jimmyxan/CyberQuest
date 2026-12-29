# Manuale: Indagine OSINT (`rh_osint`)

- **Autore:** valx (con Claude Code); foto facoltative e guida accanto al telefono di alelop5 (PR #58)
- **Stato:** giocabile (prove della guida superate nel browser; manca lo smartphone vero)
- **Aggiornato il:** 2026-12-29
- **Specifica:** `docs/redhat_osint.md` (dal piano `docs/piano_rh_osint.md`)

## 1. In breve
Da un video di sorveglianza a un nome e cognome, usando solo fonti pubbliche. Il giocatore usa un telefono come quello del gioco, con tre app: Fascicolo, Snapmatic (social) e Peregram (chat, con il bot Sherlock). Impara che una persona si riconosce anche con altri vestiti, che nomi utente ed email ripetuti collegano gli account, che anche le foto degli altri parlano di noi, che un indizio va confermato e che l'OSINT richiede uno scopo lecito. Il Capitano Price guida in 6 passi. Durata prevista 8–10 minuti, senza tempo limite né penalità.

## 2. Come si gioca
1. **Tutorial** (3 schede: il fatto, il video, l'incarico con le regole). *Salta* solo se l'attività è già completata.
2. **I 6 passi**, nel telefono a sinistra; a destra Price con compito, suggerimenti e *Indizi raccolti* (su smartphone si apre con *Guida*, accanto al telefono, e si chiude toccando il telefono):
   1. *Identikit*: scegliere i 3 tratti che restano anche con altri vestiti: capelli, orecchino, neo sulla guancia. Il bomber no.
   2. *La serata su Snapmatic*: aprire il profilo del bar, scheda delle foto taggate, e trovare il post con il ragazzo, sabato 12 dicembre prima delle 23:41.
   3. *I seguiti di Giada*: riconoscerlo tra 12 account; due sono sosia. Nella foto profilo ha altri vestiti; tra i suoi post c'è il bomber appeso.
   4. *Sherlock, nome utente*: cercare `nottambulo_dax` e scegliere l'email che si ripete; una è di un omonimo danese.
   5. *Sherlock, email*: cercare quell'email e scegliere il nome utente con il nome vero.
   6. *Verifica e rapporto*: trovare una conferma sul suo profilo, scrivere il nome, decidere cosa farne.
3. **Rapporto finale** con la catena degli indizi e i consigli; *Chiudi il caso* = completata.

Ogni errore ha una spiegazione e si riprova. *Suggerimento* dà 3 aiuti per compito: il terzo evidenzia l'elemento da usare (bordo fisso) e, nella chat, scrive il comando. Su Snapmatic si guarda soltanto: like, follow, commenti, messaggi e post fanno intervenire Price, perché avviserebbero la persona. Le app ancora chiuse dicono cosa manca. *Esci* chiede conferma; Esc chiude prima la foto aperta, poi l'attività.

**Soluzione completa:**
1. *Fascicolo › Identikit*: capelli ossigenati, orecchino ad anello, neo sulla guancia → *Conferma identikit*.
2. App del telefono (pulsante con i puntini) → *Snapmatic* → `bar.meridiana` → terza scheda (foto taggate) → foto di gruppo di `giada.fuoricampo` (12 dic, 23:12) → *Segna come indizio*.
3. Tocca `giada.fuoricampo` → *12 seguiti* → `nottambulo_dax` → *È lui*.
4. Home → *Peregram* → *Sherlock* → `/search user nottambulo_dax` → `dax.notturno@postalibera.example`.
5. `/search email dax.notturno@postalibera.example` → `dario.velmonti14` (LavoroQui).
6. Home → *Snapmatic* → *Cerca* → *Recenti*: `nottambulo_dax` → post del 14 marzo → *Segna come conferma*. Home → *Fascicolo › Rapporto* → `Dario Velmonti` → *Consegnarlo alla polizia* → *Leggi il rapporto* → *Chiudi il caso*.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (dal modello, più `media`) e `start`: tutorial, telefono, guida, rapporto |
| `logic.js` | senza DOM: ordine dei compiti (`TASKS`, `STEP_OF`), app bloccate (`UNLOCK`), verdetti (`judge`), comandi del bot (`command`) |
| `data.js` | account, post, storie, tratti, risposte del bot, nomi |
| `texts.js` | tutti i testi it/en, con le stesse chiavi dei dati |
| `art.js` | disegni SVG: persone, foto, video, loghi |
| `style.css` | aspetto; animazione del video in `.k-*` |
| `logic.test.js` | test di regole, comandi e corrispondenza tra dati e testi |
| `prova.html` | pagina di prova della guida, non modificata |

**Flusso:** lo stato è `S`. `S.i` è il compito (8 in tutto: l'ultimo passo ne ha 3), `S.phase` è `act` (da fare) o `after` (risolto, con *Avanti*). Ogni scelta chiama `verdict(compito, esito)`. Il telefono è una pila di schermate (`S.stack`): `go`, `back`, `home`; ogni schermata è una funzione di `VIEWS`. `drawPhone` ridisegna il telefono, `drawGuide` la guida.

**Snapmatic** ha la disposizione dei social fotografici: home con storie e post (`FEED`), Cerca, Reel (`REELS`), storie a schermo intero, attività, profili con tre schede. `postCard`, `profile`, `storyView`, `searchView` e `reel` in `index.js`. Un account con il quarto numero in `ACCOUNTS` è privato. Le storie avanzano da sole dopo 6 s (`.run` in `style.css`) e si fermano con il puntatore sopra, da tastiera, con la guida aperta e con *riduci movimento*.

**Sorprese** (non servono per vincere): cercare `67`, `six seven` o `sei sette` fa dondolare lo schermo; cercare `hunter2` o `buongiorno`; il reel di `sei.sette`; la corsa di Bea, che disegna un 67; 6767 like al gatto; la finta pubblicità di `premi.sicurissimi`; la schermata *Attività* (il cuore in alto).

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Attesa del bot | `index.js`, `TYPING_MS` | 900 ms | durata di "sta scrivendo…" |
| Protezione dai doppi clic | `index.js`, `DOUBLE_MS` | 300 ms | clic ignorati dopo un cambio di schermata |
| Elementi evidenziati | `index.js`, `SPOT` | un elenco per compito | cosa indica il terzo suggerimento |
| Post, date, account | `data.js` | — | il verdetto dei post si calcola da data e `him` |
| Quando si aprono le app | `logic.js`, `UNLOCK` | — | da quale compito |
| Durata del video disegnato | `style.css`, `animation: 10s` | 10 s | cambiare anche `Math.min(10, …)` in `camera()` |

**Foto e video veri** (piano §7): gli originali stanno in `foto_OSINT/` (fuori da Git e da Vercel); `python3 tools/gen_osint_photos.py` li riduce in `assets/osint/`, dove ricava anche gli avatar di Leo, Marti e del sosia biondo dalle foto di gruppo. Si dichiarano in `assets.config.js` come `osint_<nome>`, per esempio `osint_cctv`, `osint_post_gruppo`, `osint_avatar_dax`, `osint_dax_compleanno`. Un prompt pronto per ogni file, con la chiave da usare: `docs/prompt_immagini_osint.md`. Il codice non cambia: ogni file sostituisce il suo disegno, e se non si carica resta il disegno. Altri nomi: `osint_frame` (fotogramma con il volto, da ricavare dal video), `osint_avatar_<account>` e `osint_post_<post>` con le chiavi di `data.js` (es. `osint_post_cocktail`, `osint_post_s_sign`).

## 5. Per l'integrazione
- **Nome:** Indagine OSINT / OSINT investigation
- **Voce dell'Enciclopedia**, massimo 60 parole per lingua:
  - IT: L'OSINT è la raccolta di informazioni da fonti pubbliche: foto, profili, elenchi di amici. Username ed email ripetuti su più siti collegano account diversi e possono rivelare un nome. Ogni indizio va confermato, perché esistono gli omonimi. Si usa solo per scopi leciti. Per proteggerti usa username diversi e un profilo privato.
  - EN: OSINT means collecting information from public sources: photos, profiles, friend lists. Usernames and emails reused on several sites link different accounts and can reveal a name. Every clue needs confirming, because namesakes exist. Use it only for lawful purposes. To protect yourself, use different usernames and a private profile.
- **Dove è nella mappa:** `house_rh_cyberlab`, punto `activity` davanti alla postazione degli analisti, a sinistra (182, 492). È già collegata al gioco.
- **Richieste al motore:** nessuna in sospeso. Fatto: con l'allarme acceso l'obiettivo indica il deposito server anche dentro il laboratorio (`ui/quest.js`).
- **Crediti:** foto e video generati con ChatGPT e Gemini (`CREDITS.md`). Sherlock (strumento vero, open source) è citato solo per nome.

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| media | Mai provata su uno smartphone vero (tastiera a schermo nella chat e nel rapporto) | `index.js`, `style.css` | aprire `prova.html` da telefono | provare su iOS e Android |
| bassa | Nessun salvataggio a metà: chi esce ricomincia | — | *Esci* a metà | è una scelta del piano (§10) |

## 7. Da completare
- [x] Foto e video dell'indagine.
- [x] Foto facoltative (`docs/prompt_immagini_osint.md`), dal 2026-12-29.
- [ ] Prova su smartphone vero.
- [ ] Approvazione del gruppo per storia, nomi e disegni.

## 8. Scelte e differenze dalla specifica
- **La titolare del bar si chiama Marina**, non Nora come nel piano: Nora è già un NPC del laboratorio, nella stessa stanza.
- **Identikit con il neo al posto del bomber**, e Snapmatic simile a un social vero (home, reel, storie): chiesti da valx il 2026-12-26. Logo, nome e colori restano nostri (CLAUDE.md §6.8).
- **Commento «Auguri Dario!»** sotto il post di compleanno: rende la conferma indipendente dal nome utente.
- **Peregram ha una sola chat**, quella del bot: altre non servirebbero.
- **Profili senza post** mostrati come privati, tranne Giada, il ragazzo e il bar.
- **Snapmatic mostra i profili visti di recente** dal passo 4, così al passo 6 non si rifà tutta la strada.
- **Eccezioni a CLAUDE.md §6.8 volute da valx:** logo di Peregram (cerchio blu con una pera) e nome Sherlock.

## 9. Verifiche
| Prova (guida §5) | Esito | Chi e quando | Note |
|---|---|---|---|
| Test automatici | ✅ | Claude, 2026-12-26 | 9 su 9 nella cartella |
| 1. Fino alla fine, italiano | ✅ | Claude (Playwright), 2026-12-26 | a 1280 × 720, senza scorrimento della finestra |
| 2. Inglese | ✅ | Claude (Playwright), 2026-12-26 |  |
| 3. Esci e riavvia | ✅ | Claude (Playwright), 2026-12-26 | con conferma; riparte dalla scheda 1 |
| 4. Esc | ✅ | Claude (Playwright), 2026-12-26 | nel tutorial e a metà |
| 5. Errori | ✅ | Claude (Playwright), 2026-12-26 | 28 errori diversi, ognuno con la sua spiegazione |
| 6. Già completata | ✅ | Claude (Playwright), 2026-12-26 | *Salta*; con *riduci movimento* e solo gli elementi evidenziati si arriva in fondo |
| 7. Solo tastiera | ✅ | Claude (Playwright), 2026-12-26 | Tab, Invio, Spazio |
| 8. 844 × 390 | ✅ | Claude (Playwright), 2026-12-26 | pulsanti ≥ 44 px, contrasto ≥ 4,5:1 |
| 9. Clic veloci | ✅ | Claude (Playwright), 2026-12-26 | nessun passo saltato |
| Nel gioco | ✅ | Claude (Playwright), 2026-12-26 | da PC con l'allarme acceso e in touch: avvio dalla postazione, chat con Ada, salvataggio, Enciclopedia; con foto di prova e file mancanti |
| Nuovo Snapmatic | ✅ | Claude (Playwright), 2026-12-26 | home, storie, reel, ricerca, sorprese, ritorno al punto di prima; ripetute anche le prove 1, 2, 4, 5, 6, 7, 8 e 9 |
| Foto e video veri | ✅ | Claude (Playwright), 2026-12-26 | nel gioco, da PC (italiano) e in touch (inglese), fino al salvataggio; con i file mancanti tornano i disegni |
| Foto nuove e guida accanto al telefono | ✅ | Claude (Playwright), 2026-12-29 | indagine intera a 1280 × 720, 1536 × 730 e in touch a 810 × 330 e 667 × 331, italiano e inglese; testo mai sotto 14 px, pulsanti ≥ 44 px; con l'allarme: chat con Ada, uscita, riavvio |
| Safari | non provato in automatico |  | prove fatte con Chromium |
| Smartphone vero | non provato |  |  |
