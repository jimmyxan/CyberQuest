# Manuale: L'esca perfetta (`bh_phishing`)

- **Autore:** AndreaGio2243 (scritto con Claude Code)
- **Stato:** giocabile (sei profili; manca la prova su uno smartphone vero)
- **Aggiornato il:** 2026-12-23
- **Specifica:** nessuna, concordata a voce

## 1. In breve
Il giocatore legge la carta d'identità di una persona e completa una mail di phishing scegliendo i pezzi adatti a lei. Capisce che l'esca funziona perché usa informazioni pubbliche, fiducia e fretta, e dopo ogni successo vede i segnali e la difesa. Durata da misurare con dei giocatori.

## 2. Come si gioca
1. **Introduzione, 3 schermate** (saltabile con "già completata"): il Varco, il patto con Vera, il lavoro.
2. **Bacheca:** sei profili con difficoltà da 1 a 6, in qualsiasi ordine.
3. **Carta d'identità:** da 4 a 8 informazioni brevi, con icone. Resta visibile anche mentre si scrive la mail.
4. **Mail guidata:** da 3 a 8 spazi (difficoltà + 2), ognuno con una domanda a 3 risposte (4 dalla difficoltà 4 in su). *Invia* si attiva quando sono tutti completi.
5. **Lettura:** la persona reagisce pezzo per pezzo e si ferma al primo che non la convince. Spiega perché; si corregge solo quel pezzo, con le risposte rimescolate.
6. **Pagina finta**, poi **lezione** con segnali e difesa. **Basta una mail riuscita:** da qui si sceglie *Concludi il lavoro* oppure *Prova un altro profilo*.

**Soluzione completa** (la più breve, con Pino): *Studia* → *Scrivi la mail* → RapidoPacco → *Il suo pacco è fermo in deposito* → *Conferma la consegna* → *Invia* → *Guarda cosa succede* → *Come poteva salvarsi?* → *Concludi il lavoro* → *Torna al gioco* → `play` restituisce `true`. Per gli altri profili, in `data.js` la risposta giusta è la prima dopo il nome dello spazio.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (dal modello, non modificata) e `start`: `intro`, `board`, `study`, `compose`, `read`, `trap`, `lesson`, `end` |
| `logic.js` | regole: `newGame`, `newAttempt`, `pick`, `send`, `retry`, `canFinish` |
| `data.js` | profili (`TARGETS`) con informazioni, spazi e risposte |
| `texts.js` | testi dell'interfaccia e della storia, italiano e inglese |
| `targets.js` | testi dei sei profili, italiano e inglese: ogni risposta è `[testo, reazione]` |
| `pixel.js` | ritratti, icone, lettere e città, disegnati con rettangoli SVG |
| `logic.test.js` | 9 test |
| `style.css` | aspetto |

Per cambiare un profilo: informazioni e spazi in `data.js`, testi in `targets.js`, ritratto in `pixel.js`.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Mail riuscite per concludere | `logic.js`, `canFinish` | 1 | durata; se cambia, aggiornare introduzione e pulsanti della lezione |
| Tempo tra due reazioni | `index.js`, `READ_STEP` | 1300 ms | ritmo della lettura |
| Clic ignorati dopo un cambio di schermata | `index.js`, `GUARD` | 300 ms | evita i doppi clic |

## 5. Per l'integrazione
- **Nome:** L'esca perfetta / The perfect bait
- **Voce dell'Enciclopedia**, massimo 60 parole per lingua:
  - IT: Il phishing è un messaggio falso che ti spinge a cliccare o a dare i tuoi dati. Funziona perché usa ciò che racconti in pubblico, chi ti sembra affidabile e la fretta. Difese: controlla l'indirizzo, raggiungi il sito da solo e non dal link, usa password diverse, segnala i messaggi sospetti.
  - EN: Phishing is a fake message that pushes you to click or hand over your data. It works by using what you share in public, people you trust and hurry. Defences: check the address, go to the site yourself instead of using the link, use different passwords, report suspicious messages.
- **Dove metterla nella mappa:** Black Hat, Cybernetics Clinic (interno `house_bh_phishing`, non ancora esistente), accanto a Vera
- **Richieste al motore:** nessuna indispensabile. Se il motore ricordasse i profili riusciti, si potrebbero segnare anche nelle partite successive.
- **Crediti:** nessun materiale di terzi; disegni originali

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| bassa | Dopo una mail riuscita, *Esci* o Esc prima di *Concludi il lavoro* non completa l'attività, come chiede il contratto (guida §3) | `index.js`, `start` | riesci con Pino, torna alla bacheca, premi Esc | avvisare il giocatore, se nelle prove succede spesso |
| media | A 844 × 390 la carta d'identità sta sotto la domanda: si scorre per rileggerla | `style.css`, `@media (max-width: 1000px)` | apri la prova a misura di smartphone | provarla su un telefono vero |
| media | Le vittime non sanno nulla, mentre nelle altre attività di Black Hat l'attacco è autorizzato | `texts.js`, `intro` | leggi l'introduzione | scelta dell'autore: concordarla con chi segue il villaggio |

## 7. Da completare
- [ ] Dialoghi della storia: provvisori, da rivedere
- [ ] Difficoltà e durata da provare con dei giocatori
- [ ] Prova su smartphone vero

## 8. Scelte e differenze dalla specifica
- Il protagonista collabora con una truffatrice perché non ha altro modo di andare avanti; i dialoghi mostrano il suo disagio.
- Niente punteggio: basta una mail riuscita e l'attività si può rigiocare con gli altri profili. Chi sbaglia impara dalla reazione.
- La carta d'identità ha sostituito il taccuino: scegliere cosa annotare era superfluo, perché serve tutto.
- `pixel.js`, `data.js` e `targets.js` si aggiungono ai file del modello.

## 9. Verifiche
| Prova (guida §5) | Esito | Chi e quando | Note |
|---|---|---|---|
| Test automatici | ✅ | Claude Code, 2026-12-23 | 9 su 9 |
| 1. Fino alla fine, italiano | ✅ | Claude Code, 2026-12-23 | 1280 × 720, tutti e sei i profili |
| 2. Inglese | ✅ | Claude Code, 2026-12-23 | tutti e sei i profili |
| 3. Esci e riavvia | ✅ | Claude Code, 2026-12-23 | |
| 4. Esc | ✅ | Claude Code, 2026-12-23 | |
| 5. Errori | ✅ | Claude Code, 2026-12-23 | tutte le 87 risposte sbagliate, in italiano |
| 6. Già completata | ✅ | Claude Code, 2026-12-23 | |
| 7. Solo tastiera | ✅ | Claude Code, 2026-12-23 | con il profilo di Kern |
| 8. 844 × 390 | ✅ | Claude Code, 2026-12-23 | in Chromium, non su un telefono vero |
| 9. Clic veloci | ✅ | Claude Code, 2026-12-23 | doppi clic e clic a raffica fino al secondo profilo |
