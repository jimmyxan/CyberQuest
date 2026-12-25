# Manuale: Analisi dei pacchetti – PacketScope (`rh_packets`)

- **Autore:** valx (con Claude Code)
- **Stato:** giocabile (tutte le prove passate nella pagina di prova; manca la prova su uno smartphone vero)
- **Aggiornato il:** 2026-12-12
- **Specifica:** `docs/redhat_analisi_pacchetti.md`; interfaccia e percorso dal mockup `docs/mockup/rh_packets.html`

## 1. In breve
Il giocatore usa **PacketScope**, uno strumento inventato che riprende Wireshark, per indagare su un furto di dati alla ditta Vellutina Srl. Impara a leggere elenco, dettagli e byte dei pacchetti, a usare i filtri di visualizzazione, a riconoscere un'esfiltrazione (dominio contraffatto, porta insolita, grande invio verso l'esterno) e a decifrare il traffico TLS con le chiavi di sessione. Ada, analista Red Hat, guida in 5 passi. Durata prevista 8–12 minuti.

## 2. Come si gioca
1. **Tutorial** (3 schede: il caso, i tre riquadri, i filtri). *Salta* solo se l'attività è già completata.
2. **Passi** (pannello di Ada a destra; su schermo basso si apre con *Guida*, e si apre da solo quando c'è una domanda o una spiegazione):
   1. *Guarda il DNS*: mostrare solo il DNS, poi domanda sul dominio sospetto.
   2. *Segui l'indirizzo*: filtrare tutto il traffico con 203.0.113.66, poi domanda sul PC infetto. Se il filtro ha l'indirizzo giusto ma il campo sbagliato (`dns.a`, `ip.src`…) la guida spiega perché e offre *Correggi in `ip.addr == 203.0.113.66`*; se il filtro è giusto ma non applicato, ricorda Invio.
   3. *Trova il pacchetto sospetto*: segnare il 33. Ogni altro pacchetto segnato ha la sua spiegazione e non blocca.
   4. *Decifralo*: prima la domanda (perché non si legge), poi caricare il file di chiavi dalle preferenze TLS. I file sbagliati hanno una spiegazione.
   5. *Leggi cosa è uscito*: *Segui › Flusso TLS* sul flusso del 33, poi domanda su cosa è stato rubato.
3. **Rapporto dell'incidente** con le risposte date e tre consigli; *Chiudi il caso* = completata.

Ogni risposta sbagliata mostra una spiegazione e si riprova. *Suggerimento* dà fino a 3 aiuti per passo; il terzo contorna l'elemento da usare (bordo fisso, nessun lampeggio). *Esci* chiede conferma; Esc chiude prima menu e finestre, poi esce.

**Soluzione completa:**
1. Pulsante **DNS** → risposta `ve1lutina-update.example`.
2. Scrivere `ip.addr == 203.0.113.66` e Invio (oppure: riga 25 → Domain Name System › Answers › clic destro su *Address* → *Prepara come filtro* → *Correggi in…*) → *PC di Lena*.
3. Intestazione **Length** due volte (decrescente) → riga 33 → Ctrl+M (o clic destro → *Segna pacchetto*).
4. Risposta *No: è cifrato con TLS…* → *Modifica › Preferenze… › Sfoglia…* → `sslkeys_pc15.log` → *Apri* → *OK*.
5. Clic destro sulla riga 33 → *Segui › Flusso TLS* → *Chiudi* → *L'elenco dei clienti…* → *Scrivi il rapporto* → *Chiudi il caso*.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|
| `index.js` | `play` (dal modello, invariata) e `start`: struttura HTML, disegno, eventi, finestre (preferenze, file, flusso, rapporto, tutorial) |
| `logic.js` | senza DOM: filtri (`parseFilter`, `shown`), scomposizione (`dissect`), byte (`frameBytes`, `hexdump`), `followText`, `keylog`, regole dei passi (`STEPS`, `isCorrect`, `nudge`, `markWhy`) |
| `capture.js` | i 45 pacchetti della cattura (`capture(payload)`), indirizzi (`HOSTS`), `SUSPECT = 33`, `KEYS_STREAM = 3` |
| `texts.js` | tutti i testi it/en, compresi passi, domande, spiegazioni dei campi e i testi dentro i pacchetti (`payload`) |
| `style.css` | aspetto; `@media (max-height: 500px)` per smartphone in orizzontale |
| `logic.test.js` | 17 test: filtri validi e non validi, precedenza, decifratura, passi, risposte, testi |
| `prova.html` | pagina di prova della guida, non modificata |

**Flusso:** lo stato `S` sta in `start`. Ogni azione cambia `S` e chiama `render()`, che ridisegna elenco, dettagli, byte, barra di stato e guida. `check()` (dentro `render`) controlla con `STEPS[step].done(S, pacchetti)` se il compito del passo è fatto e fa avanzare la fase: `act` (compito) → `ask` (domanda) → `after` (spiegazione e *Avanti*). Il passo 4 ha `qFirst`: domanda prima del compito.

**Tastiera:** ↑/↓ nell'elenco; nei dettagli ↑/↓ e ←/→ (chiude/apre); tasto Menu o Maiusc+F10 aprono il menu contestuale su riga o campo selezionato; Ctrl+M segna; Ctrl+/ va al filtro; Invio/Spazio su intestazioni e file. Tab resta dentro la finestra (e dentro la finestrella aperta).

## 4. Cosa si può regolare
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|
| Pacchetto da trovare | `capture.js`, `SUSPECT` | 33 | condizione del passo 3, elemento del suggerimento del passo 5 |
| Flusso decifrabile | `capture.js`, `KEYS_STREAM` | 3 | quali pacchetti si decifrano con le chiavi |
| Risposte giuste | `logic.js`, `STEPS[i].ok` | 2, 0, —, 0, 0 | indice dell'opzione giusta in `texts.steps[i].q.opts` (quella senza `why`) |
| File di chiavi giusto | `logic.js`, `KEYFILE` | 0 | indice in `texts.files.list` |
| Elemento contornato al 3° suggerimento | `index.js`, `SPOT` | un selettore per passo | cosa si evidenzia |
| Durata del tocco lungo | `index.js`, `setTimeout(…, 500)` in `pointerdown` | 500 ms | quando si apre il menu contestuale su touch |
| Soglia "schermo basso" | `style.css`, `@media (max-height: 500px)` | 500 px | schede al posto dei riquadri, guida a scomparsa |
| Colori delle righe | `style.css`, `tr.arp`, `tr.udp`… | tinte scure | colori per protocollo |

## 5. Per l'integrazione
- **Nome:** Analisi dei pacchetti / Packet analysis
- **Voce dell'Enciclopedia** (dalla specifica §5.5):
  - IT: Strumenti come Wireshark mostrano i pacchetti che passano in rete, campo per campo. Con i filtri isoli il traffico utile: un dominio contraffatto, un server esterno sconosciuto, un grande invio di dati verso l'esterno. Il traffico TLS è cifrato: per leggerlo servono le chiavi di sessione.
  - EN: Tools like Wireshark show the packets crossing a network, field by field. Filters isolate the traffic that matters: a spoofed domain, an unknown external server, a large upload leaving the network. TLS traffic is encrypted: reading it requires the session keys.
- **Dove è nella mappa:** `house_rh_cyberlab`, punto `activity` davanti all'isola con l'ologramma, al centro (624, 393). È collegata al gioco (`MINIGAMES`, `ACTIVITIES.redhat`, testi in `it.js` ed `en.js`) e, completata, fa partire l'allarme di Red Hat (CLAUDE.md §6.7). La posizione è provvisoria (CLAUDE.md §11). Manca ancora Ada come NPC accanto al computer.
- **Richieste al motore:** nessuna. Nota: lo `z-index` della finestra è 45 come nel modello; il telefono del gioco è a 25, quindi resta sotto.
- **Crediti:** nessun materiale di terzi (icona disegnata in SVG). Wireshark è citato solo nei testi, come esempio (specifica §2).

## 6. ⚠️ Attenzione
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| media | Mai provata su uno smartphone vero: tocco lungo, tastiera virtuale sulla barra dei filtri, schede | `index.js` (`pointerdown`), `style.css` (`@media`) | aprire `prova.html` da telefono | provare su iOS e Android; se il tocco lungo apre il menu di sistema, aggiungere `user-select: none` alle righe |
| media | Il passo 3 è stato giudicato "piuttosto complicato" nella revisione del mockup | `texts.js` `steps[2]` | — | guida più chiara sull'ordinamento per Length, oppure meno pacchetti candidati |
| bassa | Ctrl+M su Mac con Cmd (`metaKey`) può essere intercettato dal sistema (riduci finestra) | `index.js`, keydown | Cmd+M su Safari | resta il menu *Modifica* e il menu contestuale |
| bassa | Esc senza niente da chiudere esce subito, senza la conferma del pulsante *Esci* (la guida §3 vuole Esc = esci) | `play` | Esc a metà | — |

## 7. Da completare
- [ ] Prova su smartphone vero (iOS e Android).
- [ ] Semplificare il passo 3 se il gruppo lo conferma.
- [ ] Facoltativo (specifica fase 4): *Statistiche › Conversazioni*, byte delle intestazioni con evidenziazione del campo selezionato.
- [ ] Nomi da approvare dal gruppo: PacketScope, Ada, Vellutina Srl, `ve1lutina-update.example` (specifica §10).

## 8. Scelte e differenze dalla specifica
- **Struttura:** come vuole la guida dei minigiochi, tutto è nella cartella (finestra creata dal modulo, testi in `texts.js`, logica in `logic.js`), non in `index.html`, `src/logic/` e `src/data/` come scritto nella specifica §6–7.
- **Grafica:** non il grigio chiaro di Wireshark del mockup, ma lo stile del gioco: palette scura del dialogo, cornice del telefono (bordo netto, smussatura, ombra piena), monospace per i dati tecnici, verde come il telefono. Nessun effetto pixel. Colori delle righe per protocollo in tinte scure, contrasto del testo sopra 10:1.
- **Menu *Statistiche* tolto:** nel mockup aveva solo una voce disabilitata (fase 4).
- **Storia nel tutorial:** il caso di Vellutina Srl (specifica §3) è nella prima scheda, insieme a "cos'è un pacchetto".
- **Testi dentro i pacchetti tradotti** (intestazione del CSV, pagina meteo, risposte del server): la lunghezza dei pacchetti resta la stessa.
- **Esc:** chiude menu e finestre; se non c'è niente da chiudere esce senza conferma (guida §3). Il pulsante *Esci* chiede conferma come nel mockup.
- **Accessibilità in più rispetto al mockup:** navigazione da tastiera nei dettagli, menu contestuale da tastiera, Tab che resta dentro la finestra, guida che si apre da sola su schermo basso.
- **Correzioni del mockup già incluse:** al passo 2 il filtro con campo sbagliato è spiegato con il pulsante *Correggi in…*; al passo 3 basta che il 33 sia tra i segnati.

## 9. Verifiche
| Prova (guida §5) | Esito | Chi e quando | Note |
|---|---|---|---|
| Test automatici | ✅ | Claude, 2026-12-12 | 17 su 17; copertura di `logic.js` 88% righe |
| 1. Fino alla fine, italiano | ✅ | Claude (Playwright), 2026-12-12 | tutti i controlli ✓ |
| 2. Inglese | ✅ | Claude, 2026-12-12 | nessun testo italiano nella finestra |
| 3. Esci e riavvia | ✅ | Claude, 2026-12-12 | USCITA, riparte dalla scheda 1 con filtro vuoto |
| 4. Esc | ✅ | Claude, 2026-12-12 | USCITA; con un menu aperto Esc chiude solo il menu |
| 5. Errori | ✅ | Claude, 2026-12-12 | risposte, pacchetti e file sbagliati: spiegazione, si riprova |
| 6. Già completata | ✅ | Claude, 2026-12-12 | compare *Salta* |
| 7. Solo tastiera | ✅ | Claude, 2026-12-12 | percorso completo con Tab, Invio, Spazio, frecce, tasto Menu |
| 8. 844 × 390 | ✅ | Claude, 2026-12-12 | percorso completo con soli clic; pulsanti e righe ≥ 44 px |
| 9. Clic veloci | ✅ | Claude, 2026-12-12 | nessun errore, nessun passo saltato |
| Smartphone vero | non provato | | |
