# Manuale: Autenticazione a due fattori (`wh_2fa`)

- **Autore:** Claude Code (sessione di valx)
- **Stato:** pronta
- **Aggiornato il:** 2026-12-14
- **Specifica:** `docs/whitehat_attivita.md` §4

## 1. In breve
La 2FA protegge anche se la password è stata rubata; mai confermare un accesso che non si è fatto. Un social inventato (Snapmatic) chiede: "Sei stato tu?". La risposta giusta è *No*. Dura 1–2 minuti.

## 2. Come si gioca
1. **Nel gioco** arriva la notifica `notif.act.wh_2fa`: dopo 1,2 s il telefono del gioco si apre da solo sulla domanda di Snapmatic. Finché non si risponde il telefono non si chiude (✕, T ed Esc non funzionano, ◀ è nascosto). La risposta chiude il telefono e apre la finestra dell'attività dall'esito (punto 2 o 3). Se si apre una finestra o un dialogo, la domanda aspetta che si chiudano. In `prova.html`, senza il motore, la domanda compare in un telefono disegnato dentro la finestra.
2. **No** (giusta): notifica "Accesso bloccato ✔" e 3 schermate di spiegazione nello stile dei dialoghi del gioco. Nella seconda c'è un codice di esempio a 6 cifre, con un conto alla rovescia (testo + anello) che lo cambia ogni 30 s.
3. **Sì** (sbagliata): notifica "Attenzione!" e una spiegazione. *Avanti* chiude la finestra e la domanda torna sul telefono del gioco, finché non si risponde No. Anche con *Esci* la domanda torna.
4. Dopo la terza spiegazione: riepilogo e *Torna al villaggio* (completata).

**Soluzione:** *No, non sono io*, 3 volte *Avanti*, *Torna al villaggio*.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (con `answer` = `'yes'`/`'no'` dal telefono), `prompt(lang)` (testi della domanda per il telefono), aiuti comuni, `ask` (solo in prova), `breached`, `blocked(i)`, `codeDemo`, `win` |
| `logic.js` | `answer`, `isComplete`, `demoCode`, `secondsLeft`, `periodOf`, `PERIOD` |
| `texts.js` | testi IT/EN (notifiche e spiegazioni dalla spec) |
| `style.css` | base comune White Hat + telefono, notifica, dialogo, codice |
| `logic.test.js` | test |

Il timer del codice parte solo nella seconda spiegazione e si ferma cambiando schermata e all'uscita.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Validità del codice | `logic.js`, `PERIOD` | 30 s | conto alla rovescia |
| Logo e colori di Snapmatic | `index.js`, `APP`; `style.css`, `.notif` | verde acqua | aspetto della notifica |

## 5. Per l'integrazione
- **Nome:** Autenticazione a due fattori / Two-factor authentication
- **Voce dell'Enciclopedia** (dalla spec, in `texts.js` → `summary` e ora anche in `it.js`/`en.js`):
  - IT: Con la 2FA, per entrare non basta la password: serve anche un secondo elemento, come una conferma sul telefono, un codice, un'app di autenticazione o una chiave fisica. Così un attaccante che ruba la password resta fuori. Non condividere mai i codici e non confermare accessi che non hai fatto tu.
  - EN: With 2FA, a password is not enough to log in: you also need a second element, such as a confirmation on your phone, a code, an authenticator app or a physical key. So an attacker who steals your password stays out. Never share codes and never confirm logins you did not make.
- **Dove metterla nella mappa:** nessun punto: parte da una notifica del telefono (`notif.act.wh_2fa`, già nel motore).
- **Già integrata (2026-12-14, su richiesta della persona):** `minigames/index.js` registra `wh_2fa` e la sua domanda in `PROMPTS`; `ui/phone.js` mostra la domanda nell'app Notifiche, apre il telefono da solo, lo tiene aperto finché non si risponde e la ripropone se l'attività non risulta completata (anche dopo una ricarica); stile `#phone .ask` in `index.html`; voce `ency.wh_2fa` in `it.js`/`en.js` presa dalla spec.
- **Richieste al motore ancora aperte:**
  - **Momento di avvio.** La spec vuole: dopo 20 s di esplorazione libera nel villaggio, con la sfida di phishing e almeno un'altra attività White Hat superate. Il conteggio si ferma con finestre, dialoghi o attività aperte. Una sola volta; se si ricarica prima di rispondere, riparte. Oggi il motore manda la notifica al completamento di `wh_password` (`src/logic/progress.js`, `NOTIFY_ON_COMPLETE`).
  - Suono all'arrivo della notifica.
- **Crediti:** nessun materiale di terzi. Snapmatic e il suo logo sono inventati.

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| media | Il momento di avvio non segue la spec (vedi Richieste al motore). | motore | completare `wh_password` | timer di 20 s nel motore |
| bassa | Nessun suono all'arrivo della notifica: la guida vieta asset esterni. | — | — | suono del motore |

## 7. Da completare
- [ ] Prova su smartphone vero.

## 8. Scelte e differenze dalla specifica
- Nessun tutorial: è un evento a sorpresa, il tutorial lo rovinerebbe (la guida chiede *al massimo* 3 schermate).
- I due pulsanti hanno lo stesso aspetto, per non suggerire la risposta.
- Testi aggiunti: `locale`, `title`, `exit`, `next`, `finish`, `now`, `page`, `win`, `summary`.
- Riepilogo = voce dell'Enciclopedia della spec (≤ 60 parole).

## 9. Verifiche
| Prova (guida §5) | Esito | Chi e quando | Note |
|---|---|---|---|
| Test automatici | ✅ | Claude, 2026-12-14 | 6 test |
| 1. Fino alla fine, italiano | ✅ | Claude (Playwright), 2026-12-14 | controlli ✓; nel gioco vero: notifica, telefono, *Sì*, domanda di nuovo, *No*, completata e salvata |
| 2. Inglese | ✅ | idem | a 844 × 390 |
| 3. Esci e riavvia | ✅ | idem | nel gioco la domanda torna sul telefono; torna anche dopo una ricarica |
| 4. Esc | ✅ | idem | |
| 5. Errori | ✅ | idem | *Sì*: spiegazione, la notifica ricompare |
| 6. Già completata | ✅ | idem | nessun tutorial da saltare |
| 7. Solo tastiera | ✅ | idem | |
| 8. 844 × 390 | ✅ | idem | telefono e dialogo affiancati; nel telefono del gioco la domanda scorre, pulsanti di 44 px |
| 9. Clic veloci | ✅ | idem | |

## 10. Modifiche
- 2026-12-14: testo più grande su richiesta della persona (base `clamp(16px, …, 22px)`, nessuna etichetta sotto .9em). Controllato a 1280 × 720 e 844 × 390: nessun elemento esce dallo schermo.
- 2026-12-14: su computer (almeno 900 × 500) la finestra è un riquadro al centro, alto quanto serve, con il gioco dietro scurito e sfocato (blur 3 px). Su smartphone resta a tutto schermo.
- 2026-12-14: nessuno scorrimento su computer (misurato su ogni schermata a 1280 × 720, 1366 × 768, 1440 × 900, 1920 × 1080): nessuna modifica: già senza scorrimento. Margine esterno 3vh/4vw; testo `min(1.35vw + 9px, 2.2vh + 5px)`, massimo 22 px.

