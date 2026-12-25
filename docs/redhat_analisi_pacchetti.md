# Red Hat – Analisi dei pacchetti (specifica del minigioco)

Stato: **bozza da approvare dal gruppo**. Id dell'attività proposto: **`rh_packets`** (CLAUDE.md §11: gli id di Red Hat arrivano con le specifiche).

## 1. Obiettivo didattico

Chi gioca, anche senza aver mai visto Wireshark, impara a:

1. leggere un elenco di pacchetti e i dettagli di un pacchetto, livello per livello;
2. usare i **filtri di visualizzazione** per isolare il traffico che interessa;
3. riconoscere i segnali di un'esfiltrazione: dominio contraffatto, server esterno sconosciuto, porta insolita, grande invio di dati verso l'esterno;
4. capire perché il traffico TLS non si legge e cosa serve per decifrarlo (le chiavi di sessione);
5. leggere il contenuto decifrato e dire cosa è stato rubato.

Durata prevista: 8–12 minuti.

## 2. Nome dello strumento e marchi

Il CLAUDE.md (§6.8) vieta nomi, loghi e colori di aziende reali nei minigiochi. Quindi:

- lo strumento nel gioco si chiama **PacketScope** (nome inventato, da confermare), con un'icona propria, non la pinna blu di Wireshark;
- la **disposizione** dell'interfaccia, i nomi delle colonne, i nomi dei campi (`ip.src`, `dns.qry.name`…) e la sintassi dei filtri sono quelli di Wireshark: sono convenzioni tecniche, non un marchio;
- Wireshark è citato solo nei testi, come esempio: nel tutorial ("PacketScope funziona come Wireshark, lo strumento usato dagli analisti veri") e nella voce dell'Enciclopedia;
- domini e indirizzi sono inventati: domini `.example` (RFC 2606), indirizzi pubblici nei blocchi di documentazione `198.51.100.0/24` e `203.0.113.0/24` (RFC 5737).

## 3. Storia

Ambientazione: centro investigativo Red Hat. L'NPC **Ada** (analista, `gender = f`, `story = true`) accanto al computer dell'attività.

> La ditta **Vellutina Srl** ha notato che il suo elenco clienti è finito in vendita online. Il firewall ha registrato il traffico dell'ufficio di ieri mattina: ecco la cattura. Trova il PC infetto, il pacchetto con cui i dati sono usciti e scopri cosa conteneva.

### 3.1 La rete

| Indirizzo | Nome mostrato nella legenda | Ruolo |
|---|---|---|
| 192.168.10.1 | router | gateway e server DNS dell'ufficio |
| 192.168.10.5 | fs-vellutina | file server |
| 192.168.10.15 | PC di Lena (contabilità) | **infetto** |
| 192.168.10.22 | PC di Marco (vendite) | pulito |
| 198.51.100.20 | posta.vellutina.example | posta aziendale (TLS 443) |
| 198.51.100.80 | meteo-oggi.example | sito meteo in HTTP, in chiaro |
| 203.0.113.66 | ve1lutina-update.example | **server dell'attaccante** (TLS 8443) |

Il dominio dell'attaccante imita quello aziendale con un **1 al posto della l**: lo stesso trucco del phishing (collegamento con Mirtilla).

### 3.2 La cattura

45 pacchetti in ~3 minuti. Protocolli: ARP, DNS, TCP, HTTP, TLS, SMB2. Numerazione del mockup (`docs/mockup/rh_packets.html`):

| N. | Da → a | Protocollo | Info | Perché c'è |
|---|---|---|---|---|
| 1–2, 41–42 | Marco ↔ router, file server | ARP | Who has …? / is at … | rumore realistico |
| 3–4 | Marco ↔ router | DNS | query/risposta `posta.vellutina.example` | dominio legittimo |
| 5–11, 36–38 | Marco ↔ posta (flusso 0) | TCP, TLS | handshake, Client Hello (SNI), dati | traffico cifrato **normale**, grande ma in **entrata** |
| 12–19 | Lena ↔ meteo-oggi (flusso 1) | DNS, TCP, HTTP | `GET /oggi` → `200 OK` | HTTP in chiaro: si legge senza chiavi (contrasto con TLS) |
| 20–23 | Lena ↔ fs-vellutina (flusso 2) | SMB2 | `Create/Read … File: clienti.csv` | il malware legge il file dei clienti |
| 24–25 | Lena ↔ router | DNS | query/risposta `ve1lutina-update.example` → 203.0.113.66 | **indizio 1** |
| 26–30 | Lena ↔ 203.0.113.66:8443 (flusso 3) | TCP, TLS | handshake, Client Hello (SNI `ve1lutina-update.example`), Server Hello | **indizio 2**: porta insolita |
| 31–32, 39–40, 43–44 | Lena ↔ 203.0.113.66 | TLS | Application Data, 154/112 byte, ogni 60 s | "battito" periodico (beacon) verso il server di comando |
| **33** | Lena → 203.0.113.66 | TLS | Application Data, **1414 byte** | **il pacchetto sospetto**: l'invio di `clienti.csv` |
| 34–35 | 203.0.113.66 → Lena | TLS, TCP | Application Data 117 byte, ACK | risposta del server |

Contenuto **decifrato** (dati inventati):

- pacchetto 33: `POST /raccolta HTTP/1.1`, `Host: ve1lutina-update.example`, `Content-Type: text/csv`, corpo `cliente;email;iban` con 4–5 righe fittizie (IBAN chiaramente finti, es. `IT00 X000 0000 0000 0000 0000 001`);
- beacon: `GET /ordini?pc=PC15` → `HTTP/1.1 200 OK` `attendi`;
- pacchetto 34: `HTTP/1.1 200 OK` `ricevuto 5 righe`.

## 4. Interfaccia

Overlay HTML `#rh-packets` in `game/index.html` (CLAUDE.md §6.6). Riprende la finestra principale di Wireshark, senza le funzioni che qui non servono.

```
┌ PacketScope — vellutina_ufficio.pcapng ──────────────────────────────── [Esci] ┐
│ Modifica  Analizza  Statistiche                                                │  menu ridotto
├────────────────────────────────────────────────────────────────────────────────┤
│ 🔖 ip.addr == 203.0.113.66                         ✓ [→] [✕] │ DNS HTTP TLS │   │  barra dei filtri + pulsanti filtro
├────────────────────────────────────────────────────────────────────────────────┤
│ No. │ Time   │ Source        │ Destination   │ Protocol │ Length │ Info        │  elenco dei pacchetti
│  23 │ 41.20  │ 192.168.10.15 │ 192.168.10.1  │ DNS      │   82   │ Standard q… │  (colori per protocollo)
│▶ 33 │ 97.48  │ 192.168.10.15 │ 203.0.113.66  │ TLSv1.3  │ 1414   │ Applicatio… │
├────────────────────────────────────────────────────────────────────────────────┤
│ ▸ Frame 33: 1414 bytes on wire                                                 │  dettagli (albero)
│ ▸ Ethernet II, Src: …                                                          │
│ ▾ Internet Protocol Version 4, Src: 192.168.10.15, Dst: 203.0.113.66           │
│     Source Address: 192.168.10.15                                              │
│ ▸ Transmission Control Protocol, Src Port: 51234, Dst Port: 8443               │
│ ▸ Transport Layer Security                                                     │
├────────────────────────────────────────────────────────────────────────────────┤
│ 0000  17 03 03 05 4c a1 9f 3e …                   ....L..>                     │  byte
├────────────────────────────────────────────────────────────────────────────────┤
│ Pacchetti: 45 · Visualizzati: 9 (20.0%) · Segnati: 1                           │  barra di stato
└────────────────────────────────────────────────────────────────────────────────┘
  ┌ Guida — Ada ───────────────────────────────────────┐
  │ Passo 3 di 5 · Trova il pacchetto sospetto         │  pannello guida (§5.2)
  │ …                                [Suggerimento]    │
  └────────────────────────────────────────────────────┘
```

### 4.1 Cosa resta di Wireshark

| Elemento | Comportamento |
|---|---|
| **Barra del titolo** | nome del file di cattura e pulsante *Esci* (sempre visibile, §6.6) |
| **Menu** | solo *Modifica* (Segna/Smarca pacchetto, Preferenze…), *Analizza* (Applica come filtro, Segui › Flusso TCP / Flusso TLS), *Statistiche* (Conversazioni, fase 4) |
| **Barra dei filtri** | campo di testo con il segnaposto di Wireshark; sfondo verde se il filtro è valido, rosso se non lo è, **più** un'icona (✓ / ✕) e il messaggio d'errore nella barra di stato (il colore non è l'unico segnale, §6.8); *Invio* o la freccia applicano, la ✕ cancella |
| **Pulsanti filtro** (a destra della barra, come i *filter buttons* di Wireshark) | `DNS`, `HTTP`, `TLS`: chi non sa scrivere un filtro lo applica con un tocco (§6.7) |
| **Elenco dei pacchetti** | colonne No., Time, Source, Destination, Protocol, Length, Info; clic sull'intestazione = ordina (crescente, decrescente); colori per protocollo come le regole di colorazione predefinite (ARP giallo chiaro, DNS/UDP azzurro, TCP lilla, HTTP verde chiaro, SMB giallo); il pacchetto **segnato** ha sfondo nero, testo bianco **e** un'icona 🔖 |
| **Dettagli del pacchetto** | albero espandibile, un nodo per livello (Frame, Ethernet II, IPv4, TCP/UDP, protocollo applicativo); i campi generati tra parentesi quadre come in Wireshark |
| **Byte del pacchetto** | dump esadecimale (offset, 16 byte, ASCII). Dopo la decifratura compaiono le schede *Frame* e *Decrypted TLS*, come in Wireshark |
| **Barra di stato** | pacchetti totali, visualizzati (con percentuale), segnati; errore del filtro |
| **Preferenze** | finestra con l'albero dei protocolli ridotto a *Protocols › TLS* e il solo campo *(Pre)-Master-Secret log filename* con *Sfoglia…* |
| **Segui flusso TLS** | finestra con la conversazione in testo: client in rosso, server in blu, come Wireshark, **più** le etichette "PC → server" e "server → PC"; pulsanti *Filtra questo flusso* e *Chiudi* |
| **Conversazioni** (fase 4) | solo la scheda IPv4: Address A, Address B, Packets, Bytes, Bytes A → B, Bytes B → A |

### 4.2 Cosa si toglie

Avvio e arresto della cattura, scelta dell'interfaccia di rete, barra principale delle icone, Apri/Salva/Esporta, profili, regole di colorazione modificabili, grafici I/O, informazioni esperte, telefonia, wireless, decodifica come…, colonne personalizzate. Sono funzioni vere ma inutili per questo caso.

### 4.3 Cosa si semplifica

- **Menu contestuale** (clic destro in Wireshark; **tocco lungo** su touch, §6.7) solo con le voci utili:
  - su un pacchetto: *Segna/Smarca pacchetto*, *Segui › Flusso TLS/TCP*;
  - su un campo dei dettagli: *Applica come filtro › Selezionato*, *Prepara come filtro*, **Cos'è questo campo?** (voce in più, non di Wireshark: spiega il campo in parole semplici, nella lingua del gioco).
- **Linguaggio dei filtri** ridotto (§6.1), con gli stessi nomi e la stessa sintassi di Wireshark.
- **Byte del pacchetto**: nella prima versione il dump mostra solo il payload; intestazioni Ethernet/IP/TCP con evidenziazione del campo selezionato in fase 4.
- **Nomi dei campi**: in inglese in entrambe le lingue, come in Wireshark (sono termini tecnici); menu, guida, domande e spiegazioni sono tradotti.
- **Legenda degli host**: un piccolo riquadro "Rubrica dell'ufficio" con i nomi della §3.1, perché un principiante non sa a chi appartiene un indirizzo (in Wireshark si otterrebbe con la risoluzione dei nomi).

### 4.4 Tastiera, touch, schermi piccoli

- Tastiera, come Wireshark: ↑/↓ cambiano pacchetto, ←/→ chiudono/aprono un nodo dei dettagli, Ctrl+M segna, Ctrl+/ porta al filtro, Invio applica il filtro. Esc chiude il menu o la finestra aperta; se non c'è niente da chiudere chiede conferma per uscire.
- Touch: righe e nodi alti almeno 44 px, menu contestuale con il tocco lungo, pulsanti filtro al posto della digitazione.
- Altezza sotto ~500 px (smartphone in orizzontale): i tre riquadri diventano schede **Elenco / Dettagli / Byte**; la guida si riduce a una riga con il pulsante *Guida*. Colonne nascoste per prime: Time, poi Length (resta ordinabile dal menu dell'intestazione).

## 5. Svolgimento

### 5.1 Tutorial (3 schermate, saltabile se l'attività è già completata – RNF-4.5)

1. **Cos'è un pacchetto.** I dati viaggiano in rete divisi in pacchetti, come lettere con mittente e destinatario. PacketScope (come Wireshark) li mostra tutti, uno per riga.
2. **I tre riquadri.** Elenco → scegli un pacchetto; Dettagli → leggi i suoi livelli (indirizzi, porte, contenuto); Byte → i dati grezzi. Immagine dell'interfaccia con le tre zone numerate.
3. **I filtri.** Una cattura ha migliaia di pacchetti: il filtro mostra solo quelli che ti servono. Puoi scriverlo o usare i pulsanti. La guida ti accompagna passo per passo.

### 5.2 Pannello guida

- Mostra Ada, il passo corrente ("Passo 2 di 5"), il compito, e l'elenco dei passi con quelli fatti spuntati (✓ + testo, non solo colore).
- **Suggerimento**, fino a 3 livelli per passo: (1) indizio a parole; (2) dove guardare; (3) l'elemento dell'interfaccia da usare viene contornato con un bordo fisso e una freccia (nessun lampeggio, RNF-9.1).
- Gli errori non penalizzano: ogni risposta sbagliata ha una spiegazione propria e si riprova.
- Le domande si rispondono con **pulsanti** (4 opzioni), mai digitando.

### 5.3 Passi

| # | Compito | Si completa quando | Domanda (risposta giusta in grassetto) |
|---|---|---|---|
| 1 | **Guarda il DNS.** "Ogni connessione comincia chiedendo l'indirizzo di un nome. Mostra solo il traffico DNS." | i pacchetti visualizzati sono esattamente quelli DNS (pulsante `DNS` o filtro scritto, es. `dns`, `udp.port == 53`) | "Quale dominio è sospetto?" `posta.vellutina.example` · `meteo-oggi.example` · **`ve1lutina-update.example`** · `fs-vellutina` |
| 2 | **Segui l'indirizzo.** "Apri la risposta DNS del dominio sospetto e filtra il suo indirizzo." | ogni pacchetto visualizzato coinvolge 203.0.113.66 e c'è il 33. Percorso guidato: tocco lungo sul campo *Address* della risposta DNS → *Prepara come filtro* (compare `dns.a == 203.0.113.66`, come in Wireshark) → si cambia `dns.a` in `ip.addr` e si preme Invio. Valgono anche `ip.dst == …` o un filtro equivalente scritto a mano. Se nella barra c'è un filtro con l'indirizzo giusto ma il campo sbagliato (`dns.a`, `ip.src`…), la guida spiega subito perché non basta e offre il pulsante *Correggi in `ip.addr == 203.0.113.66`*; se il filtro è giusto ma non applicato, ricorda di premere Invio | "Quale PC dell'ufficio parla con quel server?" **PC di Lena (192.168.10.15)** · PC di Marco · file server · router |
| 3 | **Trova il pacchetto sospetto.** "Tra questi pacchetti uno porta fuori molti dati. Ordina per lunghezza e segnalo." | il pacchetto 33 è segnato (altri pacchetti segnati per errore non bloccano: ognuno ha la sua spiegazione) | — (dopo il segno, Ada spiega i tre indizi: dominio falso, porta 8443, grande invio verso l'esterno) |
| 4 | **Decifralo.** "Prova a leggerne il contenuto nei dettagli." Poi domanda, poi: "Il team ha estratto dalla memoria del PC di Lena le chiavi di sessione. Caricale nelle preferenze TLS." | è stato scelto il file di chiavi giusto in *Modifica › Preferenze › Protocols › TLS › (Pre)-Master-Secret log filename* | prima del caricamento: "Perché non riesci a leggerlo?" **È cifrato con TLS: servono le chiavi di sessione** · Il pacchetto è danneggiato · Serve un filtro diverso · È scritto in un'altra lingua |
| 5 | **Leggi cosa è uscito.** "Ora il pacchetto è in chiaro. Apri il flusso TLS per leggere tutta la conversazione." | è stata aperta *Segui › Flusso TLS* sul flusso del pacchetto 33 | "Cosa ha rubato il malware?" **L'elenco dei clienti con email e IBAN** · Le password del Wi‑Fi · Le foto delle vacanze · Niente, è un aggiornamento |

**Scelta del file di chiavi (passo 4).** *Sfoglia…* apre una finestra semplificata con i file trovati dal team sul PC di Lena: `sslkeys_pc15.log`, `fattura_marzo.pdf`, `foto_gita.jpg`, `note.txt`. Il file giusto è il `.log`; un file sbagliato dà la spiegazione ("Questo file non contiene chiavi TLS: cerca un file di log con i segreti delle sessioni"). Il file `.log` si può anche aprire in anteprima: righe `CLIENT_TRAFFIC_SECRET_0 …` con valori finti, per far vedere com'è fatto un vero key log.

**Pacchetti sbagliati segnati al passo 3**, ognuno con la sua spiegazione:
- un beacon (piccolo, periodico): "È piccolo e si ripete ogni minuto: è il malware che chiede ordini. Sospetto, ma non porta fuori i dati.";
- un pacchetto grande della posta: "È grande, ma arriva **da** un server conosciuto: è la posta di Marco.";
- un SMB2 dal file server: "È traffico interno: il file viene letto qui, ma non esce ancora dall'ufficio.";
- qualunque altro: messaggio generico che rimanda al suggerimento.

### 5.4 Chiusura

Schermata "Rapporto dell'incidente", riempita con le risposte date: PC infetto, dominio e indirizzo dell'attaccante, pacchetto n. 33, dato rubato. Tre consigli di risposta all'incidente (isolare il PC di Lena, bloccare il dominio e l'indirizzo sul firewall, avvisare i clienti). Pulsante *Chiudi il caso* → attività completata (§6.6 punto 4).

### 5.5 Voce dell'Enciclopedia (≤ 60 parole, RNF-1.2)

- **it** – *Analisi dei pacchetti*: "Strumenti come Wireshark mostrano i pacchetti che passano in rete, campo per campo. Con i filtri isoli il traffico utile: un dominio contraffatto, un server esterno sconosciuto, un grande invio di dati verso l'esterno. Il traffico TLS è cifrato: per leggerlo servono le chiavi di sessione."
- **en** – *Packet analysis*: "Tools like Wireshark show the packets crossing a network, field by field. Filters isolate the traffic that matters: a spoofed domain, an unknown external server, a large upload leaving the network. TLS traffic is encrypted: reading it requires the session keys."

## 6. Logica (`src/logic/`, senza Phaser e senza DOM, con test)

| Modulo | Funzioni | Note |
|---|---|---|
| `pktfilter.js` | `parse(text)` → `{ ast }` oppure `{ error: { key, pos } }`; `matches(ast, pkt)`; `apply(text, packets)` → elenco visualizzato | grammatica sotto |
| `dissect.js` | `dissect(pkt, { decrypted })` → albero `[{ label, field, value, children }]`; `hexdump(bytes)` → righe | `field` + `value` servono ad *Applica come filtro* |
| `investigation.js` | `newState()`, `stepDone(state, step, capture)`, `checkAnswer(step, choice)`, `markFeedback(pktNo)` | stato: passo, filtro attivo, segnati, file di chiavi, flusso aperto, risposte, suggerimenti usati |
| `conversations.js` (fase 4) | `conversations(packets)` → righe IPv4 | |

**Linguaggio dei filtri supportato** (sottoinsieme di Wireshark):
- protocolli come campo singolo: `arp`, `dns`, `udp`, `tcp`, `http`, `tls`, `smb2`;
- campi: `frame.number`, `frame.len`, `ip.src`, `ip.dst`, `ip.addr`, `tcp.port`, `tcp.srcport`, `tcp.dstport`, `udp.port`, `dns.qry.name`, `http.request.method`, `tls.handshake.extensions_server_name`;
- operatori `==`, `!=`, `>`, `<`, `>=`, `<=`, `contains`, e le forme a parole `eq`, `ne`, `gt`, `lt`;
- `&&` / `and`, `||` / `or`, `!` / `not`, parentesi;
- valori: numeri, indirizzi IPv4, stringhe tra virgolette.

Un campo sconosciuto o una sintassi errata danno un errore con chiave di testo (es. `"pippo" is neither a field nor a protocol name.` tradotto), come Wireshark.

**Test** (`game/tests/`): parser (validi, non validi, precedenza, `ip.addr` che vale per sorgente e destinazione), `apply` sulla cattura vera (es. `dns` → solo i DNS; il filtro del passo 2 → i pacchetti attesi), condizioni di ogni passo, risposte, spiegazioni dei pacchetti sbagliati, `hexdump`. Copertura ≥ 70% (RNF-7.2).

## 7. Dati e testi

- `src/data/rh_packets/capture.js`: host (§3.1) e pacchetti, ognuno con tempo, indirizzi, porte, protocollo, lunghezza, campi per livello, payload; per i pacchetti TLS il payload cifrato (byte casuali da un seme fisso, così il dump è sempre uguale) e quello decifrato. Info e campi tecnici sono in inglese e valgono per entrambe le lingue.
- `src/data/rh_packets/steps.js`: passi, condizioni, domande con le opzioni, suggerimenti, spiegazioni: solo chiavi di testo.
- `src/data/it.js`, `en.js`: tutti i testi con prefisso `rh_packets.` (tutorial, guida, menu, domande, spiegazioni dei campi, rapporto) e `act.rh_packets`, `ency.rh_packets.title`, `ency.rh_packets.body`.
- **Salvataggio:** nessun campo nuovo. Si salva solo il completamento (`act.rh_packets`); un'attività interrotta riparte dal passo 1.

## 8. Mappa

- Oggetto `activity` con `id = rh_packets` su un computer dentro un interno `house_rh_…`, con Ada accanto (`npc`, `story = true`, `gender = f`) e la porta dal villaggio Red Hat (§8.4).
- Dipende dalla decisione aperta in CLAUDE.md §11 (campo militare con 6 edifici o centro investigativo con 3 attività): da scegliere prima di toccare `maps/redhat.tmx`.
- `rh_packets` va aggiunto a `ACTIVITIES.redhat` in `src/logic/progress.js` solo quando l'attività è giocabile, altrimenti blocca il completamento del villaggio.

## 9. Fasi di lavoro

1. Logica (`pktfilter`, `dissect`, `investigation`) + dati della cattura + test.
2. Overlay `#rh-packets`: elenco, dettagli, byte, barra dei filtri e pulsanti, menu contestuale, guida, tutorial.
3. Preferenze TLS, decifratura, *Segui flusso*, rapporto finale; testi it/en; voce dell'Enciclopedia; registrazione in `src/minigames/index.js`.
4. Facoltativo: *Statistiche › Conversazioni*, byte delle intestazioni con evidenziazione del campo selezionato.
5. Mappa e NPC (dopo la decisione della §8).

## 10. Da decidere con il gruppo

- Id `rh_packets` e nome dello strumento *PacketScope*.
- Nomi inventati: Ada, Vellutina Srl, `ve1lutina-update.example`.
- Se tenere SMB2 (aggiunge la storia del file letto dal file server, ma è un protocollo in più da spiegare).
- Cartella dei documenti: il CLAUDE.md indica `docs/`, ma nella repository c'è anche `doc/` (con `scala-personaggio.md` e le anteprime). Va scelta una sola cartella; `docs/` è quella esclusa da Vercel.
