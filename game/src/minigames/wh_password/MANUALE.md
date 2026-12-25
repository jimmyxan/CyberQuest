# Manuale: Password (`wh_password`)

- **Autore:** Claude Code (sessione di valx)
- **Stato:** pronta
- **Aggiornato il:** 2026-12-14
- **Specifica:** `docs/whitehat_attivita.md` §1

## 1. In breve
Il giocatore capisce perché lunghezza e varietà rendono una password difficile da violare, e perché quelle comuni cadono subito. Scrive delle password in un login finto e vede livello, tempo stimato e tentativi dell'attaccante. Vince quando ottiene una password forte. Dura 2–4 minuti.

## 2. Come si gioca
1. **Tutorial**, 2 schermate (brute force; lunghezza e varietà). La seconda ha l'avviso "non usare una tua password vera". Con `done` compare *Salta tutorial*.
2. **Login del "Portale del Villaggio"**: utente = nickname, in sola lettura. Campo password nascosto, con *Mostra password* e al massimo 64 caratteri. Sotto il campo, il livello si aggiorna mentre si scrive.
3. **Analisi mentre si scrive**, senza pulsanti. A destra un terminale mostra lunghezza, alfabeto, combinazioni, tentativi medi, tempo stimato e il livello (barra + parola + simbolo ✗ ~ ✓). Sotto il login compaiono i problemi trovati e i consigli. Dopo il 2° tentativo non forte (una pausa di 0,9 s vale un tentativo) si aggiunge il consiglio della passphrase.
4. **Password forte**: messaggio di successo, riepilogo (testo della voce dell'Enciclopedia) e *Torna al villaggio* (completata).

Si sbaglia scrivendo una password debole o media: si ricevono consigli e si riprova, senza limiti.

**Soluzione:** *Avanti*, *Inizia*, scrivi `gatto-luna-treno-verde`, *Torna al villaggio*.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (modello della guida), aiuti comuni (`el`, `shell`: cornice, Tab che gira nella finestra, clic doppi ignorati), schermate `tutorial` e `form` |
| `logic.js` | `estimate(pw)`: livello, secondi, tentativi, tempo, problemi e consigli; `formatTime`, `alphabet`, `hasSequence`, `hasRepeat`, `showPassphrase` |
| `data.js` | elenco delle password comuni (dalla spec) |
| `texts.js` | testi IT/EN |
| `style.css` | base comune White Hat + parte specifica |
| `logic.test.js` | test delle regole e della parità IT/EN |

`tutorial(i)` porta a `form()`. `form()` crea il campo, poi `analyze()` ridisegna solo il riquadro dei risultati: il campo non perde il testo né il focus.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Tentativi al secondo | `logic.js`, `RATE` | 10¹⁰ | tutti i tempi |
| Lunghezza minima "forte" | `logic.js`, `STRONG_LEN` | 12 | soglia del livello forte |
| Soglia "forte" | `logic.js`, `STRONG_SECONDS` | 1000 anni | idem |
| Penalità sequenze/ripetizioni | `logic.js`, `SEQ_PENALTY` | 1000 | divisore del tempo |
| Passphrase dopo | `logic.js`, `PASSPHRASE_AFTER` | 2 tentativi non forti | quando compare il consiglio |
| Durata del contatore | `index.js`, `countUp` (`ms`) | 1500 ms | animazione dei tentativi |
| Password comuni | `data.js`, `COMMON` | 130 voci | dizionario |

## 5. Per l'integrazione
- **Nome:** Password / Password (oggi `act.wh_password` = "Password sicure": va bene così o si allinea, a scelta).
- **Voce dell'Enciclopedia** (testo della spec, già usato come riepilogo in `texts.js` → `summary`). Diverso da quello attuale di `it.js`/`en.js`: da sostituire.
  - IT: Un attaccante può provare miliardi di password al secondo. Ogni carattere in più moltiplica le combinazioni da provare: per questo conta soprattutto la lunghezza, insieme a maiuscole, cifre e simboli. Le password comuni e le sequenze come 1234 si violano subito. Usa almeno 12 caratteri o una passphrase, una password diversa per ogni servizio e un password manager.
  - EN: An attacker can try billions of passwords per second. Every extra character multiplies the combinations to try: that is why length matters most, together with uppercase letters, digits and symbols. Common passwords and sequences like 1234 are cracked at once. Use at least 12 characters or a passphrase, a different password for every service and a password manager.
- **Dove è nella mappa:** dentro il Centro Password (`house_wh_password`, nord-ovest di White Hat), `activity` davanti al computer.
- **Richieste al motore:** nessuna.
- **Crediti:** nessun materiale di terzi.

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| media | Il campo è `type="password"` fuori da un `<form>`, con `autocomplete="off"`. Alcuni browser o gestori di password potrebbero comunque proporre di salvarla. | `index.js`, `form` | provare con Chrome/Safari con gestore attivo | se succede: `type="text"` + `-webkit-text-security: disc` |
| bassa | Le lettere accentate contano come simboli (33). La spec non lo dice. | `logic.js`, `alphabet` | `è` → 33 | lasciare così: è il caso conservativo |
| bassa | Il contatore mostra i tentativi anche se il tempo è "istantaneo" (es. 119.164). È corretto, ma può sorprendere. | `index.js`, `analyze` | `Gatto99` | nasconderlo sotto 1 s se il gruppo preferisce |

## 7. Da completare
- [ ] Prova su smartphone vero (tastiera virtuale che copre il campo).

## 8. Scelte e differenze dalla specifica
- Riepilogo = testo della voce dell'Enciclopedia della spec (≤ 60 parole).
- Testi aggiunti alla spec: `locale`, `page`, `level`, `guesses`, `issuesTitle`, `attempt`, `summary`.
- Il contatore cresce in modo esponenziale, così si vedono passare gli ordini di grandezza. Con *riduci movimento* mostra subito il valore finale.
- Problemi e consigli si mostrano solo dopo *Analizza*; l'anteprima mostra solo il livello.
- Il consiglio `unique` non è nella lista dei consigli: è nel riepilogo finale.

## 9. Verifiche
| Prova (guida §5) | Esito | Chi e quando | Note |
|---|---|---|---|
| Test automatici | ✅ | Claude, 2026-12-14 | 12 test |
| 1. Fino alla fine, italiano | ✅ | Claude (Playwright), 2026-12-14 | tutti i controlli ✓ |
| 2. Inglese | ✅ | idem | |
| 3. Esci e riavvia | ✅ | idem | |
| 4. Esc | ✅ | idem | USCITA, controlli ✓ |
| 5. Errori | ✅ | idem | debole/media: consigli, passphrase al 2° |
| 6. Già completata | ✅ | idem | *Salta tutorial* |
| 7. Solo tastiera | ✅ | idem | Invio nel campo = Analizza; Tab e Shift+Tab restano nella finestra |
| 8. 844 × 390 | ✅ | idem | due colonne, scorre |
| 9. Clic veloci | ✅ | idem | ogni Analizza ridisegna solo i risultati; clic ignorati per 300 ms dopo un cambio di schermata |

## 10. Modifiche
- 2026-12-14: testo più grande su richiesta della persona (base `clamp(16px, …, 22px)`, nessuna etichetta sotto .9em). Controllato a 1280 × 720 e 844 × 390: nessun elemento esce dallo schermo.
- 2026-12-14: su computer (almeno 900 × 500) la finestra è un riquadro al centro, alto quanto serve, con il gioco dietro scurito e sfocato (blur 3 px). Su smartphone resta a tutto schermo.
- 2026-12-14: niente più pulsante *Analizza*: il pannello a destra è un terminale (`crack -u <nick> -r 10^10/s`) che si aggiorna mentre si scrive. Mostra lunghezza, alfabeto, combinazioni (`95^12 = 5,4×10^23`), tentativi medi e tempo, con un effetto "decodifica" sui valori, una barra del tempo in scala logaritmica (`crackProgress`, piena a 1000 anni), il livello, problemi e consigli che compaiono "battuti a macchina". Un tentativo (per il suggerimento della passphrase dopo 2 tentativi non forti) conta quando si smette di scrivere per 900 ms; solo allora parla il lettore di schermo (`.sr`, `role="status"`), per non leggere ogni tasto. Raggiunta una password forte compaiono il riepilogo e *Torna al villaggio*, che poi resta. Con *riduci movimento* i valori cambiano subito. Testi tolti: `analyze`, `attempt`, `empty`, `guesses`; aggiunti: `cmd`, `waiting`, `stats`, `chars`, `symbols`. Differenza dalla spec, che prevede il pulsante *Analizza*: scelta della persona.
- 2026-12-14: nessuno scorrimento su computer (misurato su ogni schermata a 1280 × 720, 1366 × 768, 1440 × 900, 1920 × 1080): login più basso (etichette a sinistra); problemi, consigli e riepilogo nella colonna sinistra sotto il login, il terminale a destra. Margine esterno 3vh/4vw; testo `min(1.35vw + 9px, 2.2vh + 5px)`, massimo 22 px.

