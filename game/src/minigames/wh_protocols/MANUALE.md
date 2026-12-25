# Manuale: Protocolli di rete (`wh_protocols`)

- **Autore:** Claude Code (sessione di valx)
- **Stato:** pronta
- **Aggiornato il:** 2026-12-14
- **Specifica:** `docs/whitehat_attivita.md` §3

## 1. In breve
Un'infarinatura su come viaggiano i dati: HTTP/HTTPS, TCP/UDP, DHCP. Tre animazioni interattive, in qualsiasi ordine, poi un quiz di 3 domande. Dura 5–8 minuti.

## 2. Come si gioca
- **Menu**: tre schede (HTTP / HTTPS, TCP / UDP, DHCP) e *Quiz*, chiuso (🔒) finché le tre animazioni non sono viste fino all'ultimo passo. Le viste hanno ✓.
- **HTTP / HTTPS** (4 passi): laptop al bar → Wi-Fi pubblico → Internet → sito, con il curioso accanto al router. Si sceglie HTTP o HTTPS e si preme *Invia login*. Con HTTP il curioso legge utente (il nickname) e password. Con HTTPS vede solo caratteri illeggibili. I passi 2 e 3 lo mostrano da soli. Sopra la scena, l'indirizzo con ⚠ `http://` o 🔒 `https://`.
- **TCP / UDP** (3 passi): due corsie. Il passo 1 mostra la stretta di mano SYN / SYN-ACK / ACK; UDP non la fa. Il passo 2 invia 5 pacchetti: TCP manda un ACK per ognuno. Con *Perdi un pacchetto*, il 3 sparisce in entrambe le corsie: TCP lo rispedisce, UDP no. Sotto la scena, le caselle dei pacchetti (✓ arrivato, ✗ mancante).
- **DHCP** (5 passi): DORA (Discover, Offer, Request, Ack) tra smartphone e router, con un fumetto per messaggio. All'ultimo passo compare la scheda di rete. *Collega un altro dispositivo* fa lo stesso scambio per un laptop (192.168.1.24). Le schede stanno sotto la scena: i fumetti non le coprono.
- **Quiz**: 3 domande, una per argomento. Ogni risposta ha la sua spiegazione. Se si sbaglia, l'opzione si segna ✗ e si riprova.
- **Fine**: riepilogo, poi *Torna al villaggio* (completata).

**Soluzione:** guarda le tre schede fino all'ultimo passo (*Avanti*), poi *Quiz*: `https://…`, `UDP`, `Assegna un indirizzo IP ai dispositivi`, *Fine*, *Torna al villaggio*.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play`, aiuti comuni, `menu`, `section(key, i)`, `SCENES.http / tcp / dhcp`, `quiz(n)`, `win` |
| `logic.js` | `canQuiz`, `markSeen`, `isRight`, `ipFor`, `arrived`, `scramble`, costanti |
| `texts.js` | testi IT/EN e quiz |
| `style.css` | base comune White Hat + scene, corsie, schede, quiz |
| `logic.test.js` | test |

Ogni scena restituisce `{ view, controls(i), enter(i) }`. `section()` la ricostruisce a ogni passo e chiama `enter(i)` per l'animazione di quel passo. Le buste (`token`) si muovono con transizioni CSS su posizioni in %.

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Pacchetti e pacchetto perso | `logic.js`, `PACKETS`, `LOST` | 5, 3 | TCP/UDP |
| Rete DHCP | `logic.js`, `NET`, `ipFor` | gateway e DNS .1, IP da .23 | schede di rete |
| Velocità delle buste | `index.js`, `fly(…, ms)` | 450–1000 ms | ritmo |
| Posizioni nella scena | `index.js`, `P` di ogni scena | in % | disposizione |
| Domande | `texts.js`, `quiz` | 3 | quiz |

## 5. Per l'integrazione
- **Nome:** Protocolli di rete / Network protocols. Nel motore oggi `act.wh_protocols` = "Protocolli sicuri" e la voce parla di SSH/SFTP/Telnet: va allineata alla spec.
- **Voce dell'Enciclopedia** (dalla spec, già in `texts.js` → `summary`):
  - IT: HTTP manda i dati in chiaro, HTTPS li cifra: cerca sempre il lucchetto. TCP controlla che i pacchetti arrivino tutti e in ordine, ed è usato per web e mail; UDP è più veloce ma non garantisce la consegna, ed è usato per videochiamate e giochi online. Il DHCP assegna automaticamente un indirizzo IP a ogni dispositivo della rete.
  - EN: HTTP sends data in clear text, HTTPS encrypts it: always look for the padlock. TCP checks that packets all arrive and in order, and is used for web and mail; UDP is faster but does not guarantee delivery, and is used for video calls and online games. DHCP automatically assigns an IP address to every device on the network.
- **Dove è nella mappa:** dentro l'Ufficio Protocolli, l'ufficio postale (`house_wh_protocols`, sud-ovest di White Hat).
- **Richieste al motore:** nessuna.
- **Crediti:** nessun materiale di terzi. Le icone sono emoji di sistema.

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| bassa | Le emoji (💻📶🌐🖥️🕵️📡) cambiano aspetto da un sistema all'altro. | `index.js`, `SCENES` | Windows vs macOS | SVG se stonano |
| bassa | A 844 × 390 per vedere il curioso o le caselle bisogna scorrere un poco. | `style.css`, `.scene` | prova a 844 × 390 | accettabile |
| bassa | La linea tratteggiata del DHCP è ruotata con un angolo fisso: con proporzioni molto diverse non tocca esattamente il router. | `style.css`, `.wire.diag` | finestra molto stretta | linea in SVG |

## 7. Da completare
- [ ] Prova su smartphone vero.

## 8. Scelte e differenze dalla specifica
- Il sito di esempio è `sito.example` (la guida vuole domini `.example`).
- Testi aggiunti: `seen`, `step`, `summary`, `http.proto`, `http.url`, `http.sees`, `tcp.lanes`, `tcp.hs`, `tcp.ack`, `tcp.slotOk/Lost/Wait`, `dhcp.msgs`, `dhcp.dns`, `dhcp.card`.
- Con `done` le tre animazioni risultano già viste e il quiz è aperto (ripasso).
- *Perdi un pacchetto* compare dal passo 2 di TCP/UDP. *Collega un altro dispositivo* compare all'ultimo passo del DHCP e si usa una volta.

## 9. Verifiche
| Prova (guida §5) | Esito | Chi e quando | Note |
|---|---|---|---|
| Test automatici | ✅ | Claude, 2026-12-14 | 8 test |
| 1. Fino alla fine, italiano | ✅ | Claude (Playwright), 2026-12-14 | controlli ✓ |
| 2. Inglese | ✅ | idem | a 844 × 390 |
| 3. Esci e riavvia | ✅ | idem | |
| 4. Esc | ✅ | idem | |
| 5. Errori | ✅ | idem | risposte sbagliate: spiegazione e riprova |
| 6. Già completata | ✅ | idem | quiz già aperto |
| 7. Solo tastiera | ✅ | idem | Tab e Shift+Tab restano nella finestra |
| 8. 844 × 390 | ✅ | idem | scorre |
| 9. Clic veloci | ✅ | idem | clic ignorati per 300 ms dopo un cambio di schermata |

## 10. Modifiche
- 2026-12-14: testo più grande su richiesta della persona (base `clamp(16px, …, 22px)`, nessuna etichetta sotto .9em). Controllato a 1280 × 720 e 844 × 390: nessun elemento esce dallo schermo.
- 2026-12-14: all'ultimo passo di una categoria il pulsante principale porta alla categoria successiva non ancora vista (*Avanti: TCP / UDP*, *Avanti: DHCP*), poi al *Quiz*. Prima c'erano due pulsanti *Menu*. Testo nuovo: `goTo`.
- 2026-12-14: su computer (almeno 900 × 500) la finestra è un riquadro al centro, alto quanto serve, con il gioco dietro scurito e sfocato (blur 3 px). Su smartphone resta a tutto schermo.
- 2026-12-14: nessuno scorrimento su computer (misurato su ogni schermata a 1280 × 720, 1366 × 768, 1440 × 900, 1920 × 1080): comandi, pacchetti e schede di rete nella colonna destra, sotto il testo; scena alta quanto lo spazio libero (`height: clamp(220px, calc(100dvh - 330px), 460px)`); risposte del quiz su due colonne. Margine esterno 3vh/4vw; testo `min(1.35vw + 9px, 2.2vh + 5px)`, massimo 22 px.

