# Minigioco Man in the middle – In mezzo alla rete del Data Bar (bh_mitm)

Specifica dell'attività `bh_mitm` del villaggio Black Hat (id da `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md`).
Autore: claudio (bozza scritta con Claude Code), 2026-12-23. **Stato: superata** dalla dimostrazione in `game/src/minigames/bh_mitm/` (vedi `MANUALE.md`).

> **Dal 2026-12-27 `bh_mitm` è una dimostrazione animata a passi, dal video "Man in the middle" di claudio (sua scelta: «Tutto, come il DoS»).** Livelli, punteggio e prova finale descritti qui sotto non sono più nel gioco. Vale il `MANUALE.md`; questo documento resta come raccolta di idee e fonti. Dal 2026-12-28 il giocatore indaga per conto suo sul furto della conversazione di Lena: nessun incarico né autorizzazione di Bruno.

> **Versione giocabile, decisa da claudio il 2026-12-23 per ridurre il tempo di gioco:** storia iniziale (§6), **livello 1** = la rete gemella (§7) e **livello 2** = cosa vede chi sta in mezzo (§9), accorciato così: Osserva con il solo passo della visita alla banca; Attacca in tre passi (i tre tentativi contro la banca; il pacchetto con la password, con Teo che ha già ignorato l'avviso; il conto della ricarica cambiato in `DATABAR-07`); Correggi e Verifica come nel §9. I livelli del portale falso (§8), dell'email con l'IBAN (§10) e dei consigli di Bruno (§11) **non sono nel gioco**: restano qui come idee. La voce dell'Enciclopedia è quella del `MANUALE.md`, non quella del §12. Rispetto alla bozza 1 gli attacchi sono scelti tra quelli che colpiscono davvero le persone comuni oggi (§2).
>
> **Revisione dello stesso giorno (richiesta di claudio dopo un parere esterno):** storia da 11 a 8 momenti; opzioni sbagliate credibili (`DataBar_Guest`, `DataBar_0spiti`, la password dell'anno scorso `caffe2025`, in macchina fuori, dietro al bancone); una **previsione** prima di *Accendi* e della verifica nel livello 1, prima di *Sostituisci* e della verifica nel livello 2; nella fase Correggi spuntare è gratis, provare una difesa da sola costa 1 punto; nel riquadro 3 i telefoni collegati (livello 1) e «che cosa ottieni» (livello 2); nell'Osserva del livello 2 si aggiunge l'indirizzo del telefono; alla fine una **prova di 3 situazioni nuove** (aeroporto, sito in HTTP, avviso del certificato in hotel) prende il posto del ripasso del §12. I dettagli e la soluzione sono nel `MANUALE.md`.

## 1. In breve

Il giocatore è al **Data Bar**, il locale sulla piazza del Black Hat. Il gestore, **Bruno**, lo incarica di un **test di sicurezza autorizzato**: vuole sapere che cosa rischia chi usa il Wi-Fi del bar, e lui stesso quando paga i fornitori. Il test si fa **solo** con il telefono di prova del bar, con un cliente finto (**Teo**, un collega di Bruno) e con siti e caselle di posta di prova.

- **Livelli:** cinque. I primi quattro sono "attacca e difendi", come in `bh_sqli`; l'ultimo è un ripasso veloce, seguito dal rapporto.
- **Durata prevista:** 13–15 minuti (tutorial 1, livello 1 circa 2½, livello 2 circa 3, livello 3 circa 3½, livello 4 circa 3, livello 5 circa 1½). Stima da misurare.
- **Idea centrale:** chi si mette **in mezzo** tra una persona e il servizio che usa può leggere, cambiare o inventare quello che passa. Oggi la cifratura (HTTPS) protegge quasi tutto il traffico, quindi gli attacchi riusciti puntano sulla **persona**: una rete che sembra quella vera, una pagina che chiede la password, un avviso ignorato, un'email che sembra quella del fornitore.
- **Tutto è simulato** dentro la finestra: nessuna rete, nessun comando reale, nessuno strumento vero. Reti, siti, aziende e persone sono inventati (domini `.example`).
- **Funziona anche come dimostrazione:** a ogni passo si vede dove passano i dati, quindi l'attività si può anche solo guardare.

## 2. Quali varianti e perché

| Variante | Possibile oggi per una persona comune? | Nel gioco |
|---|---|---|
| **Wi-Fi gemello**: rete finta con il nome di una vera | sì. Nel 2025 in Australia un uomo è stato condannato a 7 anni e 4 mesi per averlo fatto in aeroporti e voli | livello 1 |
| **Portale Wi-Fi falso**: la pagina "accedi per navigare" che chiede email e password | sì. Nello stesso caso le reti finte mostravano una pagina che chiedeva l'account social o l'email | livello 2 |
| **Leggere o cambiare il traffico** HTTP | solo dove resta HTTP: vecchi siti, vecchie app, dispositivi di casa. Da Chrome 154 (ottobre 2026) il browser avvisa prima di aprire un sito HTTP pubblico | livello 3 |
| **Certificato falso** | il browser mostra un avviso a tutto schermo; per i siti che usano HSTS non c'è nemmeno il pulsante per proseguire | livello 3, fallisce |
| **Declassamento a HTTP** (SSL stripping) | quasi sempre bloccato da HSTS e dall'HTTPS di default dei browser | livello 3, fallisce |
| **Email con l'IBAN cambiato**: l'attaccante legge una conversazione e si inserisce al momento del pagamento | sì, ed è molto diffusa in Italia: la Polizia Postale ha lanciato l'allarme a marzo 2026 | livello 4 |
| ARP spoofing, DNS falso | sì, ma per chi gioca l'effetto è lo stesso del Wi-Fi gemello | una riga nel riepilogo del livello 1 |
| Falsa antenna telefonica, malware nel browser | rari per una persona comune, o sono malware (Malware Groove) | esclusi |

Fonti: [caso australiano](https://www.esecurityplanet.com/threats/man-sentenced-after-running-fake-airport-and-in-flight-wi-fi-networks/), [Chrome e HTTPS di default](https://blog.google/security/https-by-defau/?hl=en), [Polizia Postale e IBAN](https://www.punto-informatico.it/truffa-email-aziendali-allarme-polizia-postale-man-in-the-middle/). Nel gioco i casi veri si citano senza nomi e senza dettagli tecnici.

## 3. Cosa impara il giocatore

1. Che cos'è un attacco **man in the middle**: qualcuno si mette tra te e il servizio che usi, senza che tu te ne accorga.
2. Che dal nome non si distingue una rete Wi-Fi vera da una copia, e che il telefono si collega da solo alle reti che conosce.
3. Che un Wi-Fi **non chiede mai** la password di altri account, e che la **verifica in due passaggi** protegge l'account anche se la password esce.
4. Che cosa vede chi sta in mezzo: con **HTTPS** solo il nome del sito, l'ora e la quantità di dati; con **HTTP** tutto, e lo può anche cambiare.
5. Che gli **avvisi del browser** (certificato non valido, sito non sicuro) sono il segnale che qualcosa non va: non si prosegue.
6. Che un cambio di **IBAN** si conferma sempre **con un altro canale**, per esempio una telefonata a un numero già noto.
7. Quando usare **dati mobili o VPN**.
8. Che si attacca solo con un'autorizzazione.

## 4. L'interfaccia

### 4.1 La schermata

Stessa impostazione approvata per `bh_sqli`: richiesta fissa in alto, tre riquadri da sinistra a destra, percorso ed esito in fondo.

```
┌──────────────────────────────────────────────────────────────────────────┐
│ BLACK HAT · DATA BAR   Man in the middle        ★ 100   💡 Aiuto  ✕ Esci │  ← intestazione
│ Livello 2 di 5 · Il portale falso    ✓ Osserva ➤ Attacca ○ Correggi ○ Verifica │  ← livello e fase
├──────────────────────────────────────────────────────────────────────────┤
│ ATTACCA · PASSO 2 DI 3                                         [ Avanti ]│  ← richiesta
│ SCEGLI CHE COSA CHIEDERE A TEO PER FARLO NAVIGARE.                       │
│ Ti serve il suo account Snapmatic. Puoi scegliere al massimo due campi.  │
├───────────────────┬─────────────────────────────┬────────────────────────┤
│ 1 · IL TELEFONO   │ 2 · IN MEZZO: TU            │ 3 · LA RETE E I SITI   │
│     DI TEO        │                             │                        │
│ ┌───────────────┐ │ La tua pagina               │ router del bar  ●      │
│ │ Wi-Fi gratis  │ │ ┌─────────────────────────┐ │ snapmatic.example  ●   │
│ │ [logo bar]    │ │ │ ☐ numero dello scontrino│ │                        │
│ │ email  ____   │ │ │ ☑ email Snapmatic       │ │ Che cosa riceve:       │
│ │ password ____ │ │ │ ☑ password Snapmatic    │ │ niente, per ora:       │
│ │ [ Accedi ]    │ │ │ ☐ carta di credito      │ │ la pagina la mostri tu │
│ └───────────────┘ │ └─────────────────────────┘ │                        │
├───────────────────┴─────────────────────────────┴────────────────────────┤
│ 📱 telefono ──▶ 😈 tu ──▶ 📶 router del bar ──▶ 🌐 internet               │  ← percorso
│ ✓ Giusto: con email e password di Snapmatic puoi entrare nel suo profilo.│  ← esito
└──────────────────────────────────────────────────────────────────────────┘
```

| Zona | Cosa contiene | Regole |
|---|---|---|
| **Intestazione** | nome dell'attività, punti del livello, *Aiuto*, *Esci* | *Esci* e il tasto Esc chiudono l'attività in qualsiasi momento |
| **Livello e fase** | numero e nome del livello; le quattro fasi con ✓ fatta, ➤ in corso, ○ da fare | la fase in corso ha icona **e** testo, non solo colore |
| **Richiesta** | fase e numero del passo; **una sola azione**, in maiuscolo, con il verbo all'inizio; una riga che spiega; *Avanti* a destra quando il passo è completato | non cambia finché il passo non è completato. Quando parla Bruno, la sua frase prende il posto della riga di spiegazione, con il suo nome davanti |
| **1 · Il telefono di Teo** | un telefono disegnato: quello che vede il cliente. Secondo il livello mostra l'elenco delle reti, il browser con la barra dell'indirizzo, il lucchetto e gli avvisi, oppure la posta di Bruno (livello 4: il riquadro diventa *La posta di Bruno*) | è sempre il punto di vista della vittima: si guarda, e si tocca solo quando la richiesta lo chiede |
| **2 · In mezzo: tu** | gli strumenti dell'attaccante, diversi per livello (§4.2) | è dove si gioca: qui ci sono le scelte e i pacchetti da toccare |
| **3 · La rete e i siti** | router del bar, siti di prova, fornitore e banca: chi riceve i dati e che cosa riceve | mostra le conseguenze: la password arrivata, il bonifico partito, il sito che risponde |
| **Percorso** | la strada dei dati, da sinistra a destra. All'inizio il giocatore è fuori (telefono → router → internet); da quando è in mezzo, la sua icona si inserisce sulla strada | i pacchetti scorrono come puntini; con *riduci movimento* non si muovono. Sotto c'è sempre una riga di testo: "Teo è collegato alla rete vera / alla tua rete / ai dati mobili" |
| **Esito** | ✓ o ✗ con il perché dell'ultima mossa | separato dalla richiesta: un errore non nasconde mai che cosa si deve fare |

**Pacchetti** (livello 3): ogni pacchetto è una carta con icona **e** etichetta:
- `IN CHIARO` 📄: si apre e si legge il contenuto (per esempio `utente=teo password=gatto123`);
- `CIFRATO` 🔒: aprendolo si vedono solo destinatario, ora e dimensione; il contenuto è una riga di caratteri a caso.

**Non si digita nulla:** si sceglie con pulsanti, caselle e carte. Funziona con il solo mouse, il solo tocco o la sola tastiera (Tab, frecce, Invio).

**Smartphone (844 × 390):** stesse tre colonne, più strette; il telefono di Teo si riduce a un riquadro senza cornice. Intestazione, richiesta ed esito restano fissi; i riquadri scorrono in verticale.

### 4.2 Che cosa c'è nei tre riquadri, livello per livello

| Livello | 1 · Telefono di Teo | 2 · In mezzo: tu | 3 · La rete e i siti |
|---|---|---|---|
| 1. La rete gemella | elenco delle reti Wi-Fi, con quella collegata | scheda *La tua rete finta*: nome, password, posizione, pulsante *Accendi* | il router del bar e lo scontrino di Teo con nome e password del Wi-Fi |
| 2. Il portale falso | la pagina che compare quando si collega al Wi-Fi | scheda *La tua pagina*: aspetto, campi da chiedere, pulsante *Pubblica*; poi il registro di ciò che arriva | Snapmatic (social inventato) e il router |
| 3. Cosa vede chi sta in mezzo | il browser: indirizzo, lucchetto, avvisi | flusso dei pacchetti, con i pulsanti dei tentativi | banca di prova e sito della tessera del bar |
| 4. L'IBAN cambiato | *La posta di Bruno*: la conversazione con il fornitore | la casella di Bruno letta di nascosto e la scheda *La tua email* da comporre | il fornitore del caffè e la banca di Bruno, con il bonifico |
| 5. Consigli e rapporto | la situazione da giudicare | i quattro consigli possibili | la conseguenza del consiglio scelto |

### 4.3 Il telefono di Teo

Il riquadro 1 è un telefono disegnato in modo realistico, **generico**: nessun marchio, logo o colore di un sistema operativo vero (CLAUDE.md §6.8). Schermo chiaro come quello di un telefono qualsiasi, cornice scura, fotocamera nello schermo, barra di stato (ora, segnale del telefono, Wi-Fi o 4G, batteria) e barra in basso. Si tocca solo quando la richiesta lo chiede, e i tocchi sono quelli che farebbe una persona vera: aprire il ⓘ di una rete, spegnere un interruttore, toccare *Torna indietro*.

| # | Schermata | Elementi | Dove si usa |
|---|---|---|---|
| 1 | **Impostazioni › Wi-Fi** | interruttore Wi-Fi; la rete collegata con ✓ e *Connesso*; *Altre reti*, ognuna con segnale (tre archi), lucchetto se protetta e pulsante ⓘ; *Altra rete…*; interruttore *Chiedi prima di collegarti alle reti pubbliche che conosci* | livello 1, Osserva e Attacca |
| 2 | **Wi-Fi dopo il tuo router** | come la 1, ma una sola `DataBar_Ospiti` con il segnale pieno; nota: le reti con lo stesso nome compaiono come una sola | livello 1, passo 4 |
| 3 | **Dettagli della rete** (ⓘ) | *Connessione automatica*, *Dimentica questa rete* (rosso), sicurezza WPA2, segnale, indirizzo IP, router | livello 1, Correggi e Verifica: qui la difesa si vede applicata |
| 4 | **Impostazioni rapide** | si apre scorrendo dall'alto: riquadri Wi-Fi, Dati mobili, Bluetooth, Hotspot, VPN, Torcia, luminosità | livello 1 (Teo usa i dati mobili), livello 5 |
| 5 | **Portale del Wi-Fi** | finestra *Accedi alla rete* con *Annulla*, **senza barra dell'indirizzo**, come quella vera; dentro la pagina del bar o la tua copia | livello 2 |
| 6 | **Browser** | barra dell'indirizzo con lucchetto e nome del sito, oppure *⚠ Non sicuro* con `http://` | livello 3 |
| 7 | **Avviso del certificato** | pagina rossa a tutto schermo: "La connessione non è privata", spiegazione, solo *Torna indietro* | livello 3 |
| 8 | **Avviso "sito non sicuro"** | pagina bianca con ⚠: "Il sito non è sicuro", *Torna indietro* in evidenza, *Continua sul sito* secondario | livello 3 |
| 9 | **Codice di verifica** | pagina di Snapmatic "Verifica che sei tu", sei caselle per il codice, "Non condividere questo codice con nessuno" | livello 2, Correggi e Verifica |
| 10 | **Posta** | conversazione "Re: Fattura di dicembre", una email per riquadro con mittente, indirizzo e data; l'email nuova evidenziata | livello 4 |

- **Misure:** a 1280 × 720 il telefono riempie l'altezza del riquadro e i testi restano di almeno 12 px. A 844 × 390 la cornice sparisce: resta lo schermo, con il suo contenuto che scorre.
- **Testi di sistema** (impostazioni, avvisi del browser) scritti come quelli reali, in italiano e inglese, ma senza copiare le frasi di un browser o di un sistema preciso.
- Immagini di riferimento: `bh_mitm_telefono_schermate.png` (le dieci schermate) e `bh_mitm_livello1_pc.png`, `bh_mitm_livello1_telefono.png` (schermata intera del livello 1, passo 4).

## 5. Regole comuni

- **Ritmo dei livelli 1–4:** *Osserva* (guardi come funziona normalmente) → *Attacca* (un passo alla volta) → *Correggi* (scegli la difesa) → *Verifica* (l'attacco riparte e fallisce, e l'uso normale funziona ancora).
- **La guida diminuisce:** livello 1 con una spiegazione sotto ogni scelta; livello 2 e 3 con meno aiuti; livello 4 con il solo obiettivo della fase; livello 5 senza guida.
- **Ordine delle scelte:** si mescola all'inizio di ogni passo e resta fermo finché il passo non finisce. Fa eccezione il livello 5, dove il menu dei consigli è sempre uguale.
- **Le difese sbagliate si possono applicare:** l'attacco riparte da solo, passa di nuovo e una spiegazione dice perché. Non esiste il game over.
- **Due difese su quattro** (livelli 1–4): ogni difesa si può provare da sola prima di confermare la coppia; provarla non è un errore.
- **Bruno interviene nei momenti chiave** (quando sei in mezzo, quando un attacco riesce, quando scegli la difesa giusta, a fine livello) e non dà mai la soluzione.
- **Tra un livello e l'altro** c'è un riepilogo: che cosa hai fatto, la difesa, una frase di Bruno che introduce il livello successivo. Chi ha già completato l'attività può ripartire da un livello qualsiasi.
- **Dati di Teo e di Bruno:** password, email e IBAN sono inventati e servono solo a mostrare che cosa si legge. Il giocatore non digita mai una password (RNF-6.2).

## 6. Tutorial: la storia di Lena e Marco (3 schermate, saltabile se `done`)

Prima di giocare, Bruno racconta che cos'è un man in the middle con una breve storia animata, ispirata al video di claudio (`Claude outputs/man-in-the-middle.mp4`) e ridisegnata in SVG e CSS. Il video non entra nel gioco. Prova giocabile: `bh_mitm_intro_prova.html`.

**Schermata.** In alto il numero e il titolo della schermata con tre pallini. Al centro la scena, sempre la stessa: a sinistra il Data Bar con Lena al tavolino e il router sul muro, al centro la città, a destra la casa di Marco. In basso il fumetto di Bruno, con il suo volto, *Indietro* e *Avanti*. Ogni *Avanti* passa al momento successivo della storia e fa partire la sua animazione. Si può anche usare la tastiera: frecce destra e sinistra, Invio e Spazio sui pulsanti.

**Percorso dei dati:** una linea tratteggiata che scorre, azzurra quando la strada è quella normale e rosa quando passa dall'hacker. I messaggi sono buste che viaggiano sulla linea. Con *riduci movimento* niente scorre: la busta compare direttamente all'arrivo.

| Schermata | Momento | Sulla scena | Bruno dice |
|---|---|---|---|
| 1. Un messaggio per Marco | 1 | Lena al portatile, etichetta `📶 DataBar_Ospiti`, linea azzurra Lena → router → città → Marco | "Questa è Lena, nel mio bar. Usa il Wi-Fi del locale, DataBar_Ospiti." |
| | 2 | fumetto di Lena "Marco, sei a casa?", con l'etichetta *vecchia app: non cifrata* | "Scrive a Marco, che è a casa. Usa una vecchia app di chat, che non cifra i messaggi." |
| | 3 | la busta va da Lena a Marco; fumetto di Marco "Sì, sono qui!"; la risposta torna indietro | "Il messaggio passa dal mio router, poi attraversa la città fino a Marco. E la risposta fa la strada al contrario." |
| 2. Il terzo incomodo | 1 | compare l'hacker al tavolino accanto, con un alone rosso | "Ora qualcuno si siede tra Lena e il mio router." |
| | 2 | l'etichetta del Wi-Fi di Lena passa al segnale pieno, attorno al portatile dell'hacker partono onde | "Accende una rete con lo stesso nome della mia, ma con il segnale più forte." |
| | 3 | la linea azzurra si spegne con una ✕; parte la linea rosa Lena → hacker → router → Marco; una busta la percorre. Riquadro: "Lo schermo di Lena: uguale a prima. Per lei non cambia nulla." | "Il computer di Lena ci passa da solo. Da adesso tutto quello che scrive arriva prima a lui. E Lena non nota niente." |
| 3. Legge, cambia, inventa | 1 | la busta si ferma dall'hacker e si apre: "Ti presto la bici! Lucchetto **4071**. Passa alle 8"; compare il suo appunto "Codice bici: 4071" | "Lena scrive di nuovo a Marco. Il messaggio si ferma da lui: lo apre, lo legge e si segna il codice del lucchetto." |
| | 2 | nel messaggio l'8 viene barrato e sostituito da un 10 rosa; la busta riparte; Marco legge "Passa alle 10" | "Poi cambia l'orario e lo rimanda. Marco legge un messaggio che Lena non ha mai scritto." |
| | 3 | Marco risponde "Ok, alle 10 sono lì!"; l'hacker lo cambia in "alle 8" e Lena legge quello | "Anche la risposta viene ritoccata. Per tutti e due la conversazione è normale." |
| | 4 | due vignette: **20:00**, alla bici arriva l'hacker con il codice; **22:00**, Marco davanti alla rastrelliera vuota: "La bici?" | "Alle 8 alla bici arriva lui. Marco arriva alle 10. Questo è un man in the middle: legge, cambia e inventa, e nessuno se ne accorge." |
| | 5 | come il momento 4; il pulsante diventa *Inizia il livello 1* | "Ora tocca a te scoprire come si fa e come ci si difende. Ti autorizzo a provarlo sul Wi-Fi del mio bar: solo con il telefono di prova e con il mio collega Teo, mai con i clienti veri." |

- **Perché "vecchia app":** oggi le app di chat più diffuse cifrano già i messaggi da un capo all'altro. La storia lo dice subito, così resta realistica; le difese si vedono nei livelli.
- **Differenze dal video:** Bruno fa da narratore; la rete gemella compare come un'unica rete con il segnale più forte, come la mostra un telefono vero (§7.2); la parte sulle difese è tolta, perché arriva nei livelli 1–3.
- **Lena e Marco** compaiono solo in questa storia. "Lena" è anche un nome d'esempio nel `CLAUDE.md` (§6.4): se un compagno la usa già come NPC, si cambia.

## 7. Livello 1 – La rete gemella

**Falla:** il telefono si collega da solo alle reti che conosce e le riconosce solo da nome e tipo di protezione. Nome e password del Wi-Fi del bar sono sullo scontrino: li conosce chiunque.

### 7.1 Osserva

| Passo | Richiesta | Sullo schermo | Giusto | Se si sbaglia |
|---|---|---|---|---|
| 1 | Tocca la rete a cui è collegato il telefono di Teo | elenco: `DataBar_Ospiti` 🔒 *Collegato*, `Levante_Free` (aperta), `Stampante_3F` | `DataBar_Ospiti` | "Teo non è collegato a questa rete: guarda la scritta Collegato." |
| 2 | Tocca sullo scontrino il nome e la password del Wi-Fi | scontrino nel riquadro 3: `Wi-Fi: DataBar_Ospiti – password: caffe2026` | i due dati, uno dopo l'altro | "Questo è il totale / la data: cerca la riga del Wi-Fi." |

Dopo il passo 2, Bruno: "Li stampo per i clienti. Quindi li conosce chiunque, anche tu." Il percorso mostra telefono → router del bar → internet: il giocatore è fuori, e il riquadro 2 dice "Non sei sulla strada dei dati: non passa niente da te."

### 7.2 Attacca

Il riquadro 2 diventa la scheda *La tua rete finta*. Gli errori in questa fase **non tolgono punti**.

| Passo | Richiesta | Scelte (giusta in grassetto) | Se si sbaglia |
|---|---|---|---|
| 1 | Scegli il nome della tua rete | `Rete_di_prova`, **`DataBar_Ospiti`**, `WiFi_Gratis` | "Il telefono di Teo non conosce questa rete: non ci va da solo." |
| 2 | Scegli la password della tua rete | nessuna password, `password123`, **`caffe2026`** | "Il telefono ricorda nome **e** protezione: con un'altra password, per lui è un'altra rete." |
| 3 | Scegli dove mettere il tuo router | fuori dal locale, in fondo al locale, **vicino ai tavoli** | "Qui il segnale arriva più debole di quello del bar: il telefono resta sul router vero." |
| 4 | Premi Accendi e guarda il telefono di Teo | — | — |

**Al passo 4:** Teo entra nel bar; nell'elenco c'è una sola `DataBar_Ospiti` (il telefono mostra le reti con lo stesso nome come una sola) e il telefono si collega da solo alla tua, che ha il segnale più forte. Sul percorso la tua icona si inserisce tra telefono e router; i puntini cominciano a passare da te. Bruno: "Il telefono non ha chiesto niente a Teo. Per lui è sempre la rete del bar." L'esito aggiunge: "Ci sono altri modi per mettersi in mezzo, anche sulla rete vera. Il risultato è lo stesso: i dati passano da te."

### 7.3 Correggi

**"Scegli i due consigli da scrivere sul cartello del Wi-Fi."**

| Difesa | Da sola | Spiegazione |
|---|---|---|
| Cambiare la password ogni giorno | l'attacco passa | "La nuova password è di nuovo sullo scontrino: la leggi anche tu." |
| Nascondere il nome della rete | l'attacco passa | "Il telefono la cerca lo stesso, chiamandola per nome: chi ascolta scopre come si chiama." |
| **Disattivare la connessione automatica alle reti pubbliche e dimenticarle dopo l'uso** | Teo non si collega più da solo, ma se sceglie lui `DataBar_Ospiti` può finire sulla tua | "Così il telefono non si collega da solo a copie di reti usate in passato, come quelle degli aeroporti. Ma le due reti, viste dal telefono, restano uguali." |
| **Per le cose importanti usare i dati mobili o una VPN** | Teo apre la banca con i dati mobili: il percorso passa dall'antenna del telefono, non da te | "Se non puoi sapere quale rete è quella vera, non affidarle le cose importanti." |

Giusto: **le ultime due**. Con una difesa sbagliata nella coppia si rivede la sua spiegazione e si sceglie di nuovo.

### 7.4 Verifica

Un pulsante, due esiti in sequenza (il secondo parte da solo dopo 2 secondi; tutti e due restano scritti):
1. **Rete finta riaccesa:** Teo entra nel bar e il telefono non si collega da solo.
2. **Uso normale:** Teo apre la banca con i dati mobili; il percorso passa dall'antenna e il riquadro 2 resta vuoto.

**Riepilogo:** "Una rete con lo stesso nome non si distingue da quella vera. Non affidare a un Wi-Fi pubblico le cose importanti." Bruno: "Non tutti leggono il cartello. Vediamo che cosa succede a chi resta sulla tua rete."

## 8. Livello 2 – Il portale falso

**Falla:** molti Wi-Fi pubblici mostrano una pagina d'accesso appena ci si collega. Chi controlla la rete decide quale pagina compare, e Teo non ha modo di sapere chi l'ha scritta: spesso quella finestrella non mostra nemmeno l'indirizzo.

All'inizio del livello Teo è di nuovo sulla tua rete, come un cliente che non ha letto il cartello.

### 8.1 Osserva

| Passo | Richiesta | Sullo schermo | Giusto | Se si sbaglia |
|---|---|---|---|---|
| 1 | Premi Avvia e guarda la pagina del Wi-Fi vero | sul telefono compare il portale del Data Bar: logo, "Benvenuto! Accetta le condizioni per navigare", casella *Accetto le condizioni*, pulsante *Naviga* | — | — |
| 2 | Tocca i dati personali che chiede il portale vero | i tre elementi della pagina e il pulsante *Non chiede dati personali* | **Non chiede dati personali** | "Questa è solo una casella da spuntare: non è un tuo dato." |

Bruno: "Il mio portale chiede solo di accettare le condizioni."

### 8.2 Attacca

Il riquadro 2 diventa la scheda *La tua pagina*. Obiettivo del livello: **entrare nel profilo di prova di Teo su Snapmatic**. Gli errori non tolgono punti.

| Passo | Richiesta | Scelte (giusta in grassetto) | Se si sbaglia |
|---|---|---|---|
| 1 | Scegli l'aspetto della tua pagina | pagina bianca con due campi, **copia del portale del bar** (stesso logo e colori), pagina "WI-FI GRATIS!!!" con lampi gialli | "Teo si aspetta la pagina del bar: una pagina diversa lo insospettisce." |
| 2 | Scegli che cosa chiedere a Teo per farlo navigare (al massimo due campi) | numero dello scontrino, **email Snapmatic**, **password Snapmatic**, numero della carta di credito | numero dello scontrino: "Non ti serve a entrare nel suo profilo."; carta di credito: "Pagare un Wi-Fi gratis? Teo chiude la pagina." Con un solo campo dei due giusti: "Con solo l'email / la password non entri." |
| 3 | Premi Pubblica e guarda Teo | — | — |
| 4 | Entra nel profilo di prova di Teo | pulsante *Accedi a Snapmatic con i dati ricevuti* | — |

- **Al passo 3** Teo si collega e sul telefono compare la tua pagina, identica a quella del bar ma con il titolo "Accedi con Snapmatic per navigare gratis". Teo scrive email e password (sul telefono si vedono come `••••••`). Nel riquadro 2 il registro mostra: `ricevuto: teo@posta.example – password: pixel1998`. Teo naviga normalmente: non si accorge di nulla.
- **Al passo 4** il riquadro 3 mostra il profilo di prova di Teo con i suoi messaggi privati (inventati). Bruno: "Qualche anno fa un uomo ha fatto proprio questo in aeroporti e voli. È stato condannato a più di sette anni."

### 8.3 Correggi

**"Scegli le due difese che proteggono l'account di Teo."**

| Difesa | Da sola | Spiegazione |
|---|---|---|
| **Un Wi-Fi non chiede mai la password di altri account: se lo fa, chiudi la pagina** | Teo chiude la pagina; il registro resta vuoto | "La password non esce." |
| **Attivare la verifica in due passaggi su Snapmatic** | la password arriva, ma l'accesso si ferma: "Inserisci il codice inviato al telefono di Teo" | "Anche se la password esce, senza il codice non si entra. E il codice non si dà mai a nessuno." |
| Controllare che ci sia il logo del bar | l'attacco passa | "Il logo l'hai copiato in un attimo." |
| Controllare che ci sia il lucchetto | l'attacco passa | "Anche la tua pagina può avere il lucchetto: basta un certificato per un indirizzo tuo, come `wifi-databar.example`. Il lucchetto dice che la connessione è cifrata, non chi c'è dall'altra parte." |

Giusto: **le prime due**. "Una difesa tiene la password al sicuro, l'altra protegge l'account se la password esce."

### 8.4 Verifica

1. **Attacco ripetuto:** la tua pagina chiede la password di Snapmatic e Teo la chiude. Poi, con la password di una vecchia volta, l'accesso si ferma alla richiesta del codice.
2. **Uso normale:** sulla rete vera Teo accetta le condizioni e naviga.

**Riepilogo:** "Chi controlla la rete decide quale pagina vedi. Un Wi-Fi chiede al massimo di accettare le condizioni, mai le password dei tuoi account."

## 9. Livello 3 – Cosa vede chi sta in mezzo

**Falla:** quasi tutti i siti usano HTTPS, ma ne resta qualcuno in HTTP. Il vecchio sito della tessera fedeltà del bar, `tessera.databar.example`, è uno di questi.

Teo è sulla tua rete e naviga. Il riquadro 2 mostra i pacchetti che passano.

### 9.1 Osserva

| Passo | Richiesta | Sullo schermo | Giusto | Se si sbaglia |
|---|---|---|---|---|
| 1 | Premi Avvia e guarda Teo che apre la sua banca | telefono: `https://banca-levante.example` con il lucchetto; riquadro 2: quattro pacchetti `CIFRATO` | — | — |
| 2 | Scegli tutto quello che riesci a sapere di questa visita, poi premi Conferma | **nome del sito**, **ora**, **quantità di dati**, password, saldo del conto, pagine aperte | le tre in grassetto, nessuna delle altre | per ogni scelta sbagliata: "Questo è dentro la busta chiusa: non lo vedi."; per ogni giusta mancante: "Questo è scritto fuori dalla busta: lo vedi." |

Bruno: "Con HTTPS vedi la busta, non la lettera."

### 9.2 Attacca

**Passo 1. "Prova i tre modi per leggere la password della banca."** Tre pulsanti nel riquadro 2; si provano tutti, in qualsiasi ordine. Il passo finisce quando sono stati provati tutti e tre. Nessuno toglie punti.

| Tentativo | Cosa succede sul telefono | Spiegazione |
|---|---|---|
| Apri o modifica un pacchetto cifrato | aperto: una riga di caratteri a caso. Modificato: "Impossibile caricare la pagina" | "Senza la chiave è rumore. E un pacchetto cambiato non torna: il telefono se ne accorge." |
| Mostra a Teo un tuo certificato al posto di quello della banca | avviso a tutto schermo: "La connessione non è privata. Il certificato non è valido per banca-levante.example". C'è solo *Torna indietro* | "Il tuo certificato non è firmato da nessuno di cui il telefono si fidi. Per i siti che chiedono sempre HTTPS, il browser non offre nemmeno di proseguire." |
| Rispondi tu e tieni Teo su HTTP (declassamento) | il browser apre comunque `https://`: il tuo tentativo non arriva | "Il browser prova sempre prima HTTPS, e la banca gli ha chiesto di non usare mai HTTP. Fino a qualche anno fa questo trucco funzionava." |

**Passo 2. "Aspetta un pacchetto che non sia cifrato."** Teo apre `http://tessera.databar.example` per vedere i suoi punti. Sul telefono il browser avvisa: "Il sito non è sicuro. Continua / Torna indietro". Teo tocca *Continua* ("È il sito del bar, lo uso sempre"). Nel riquadro 2 passano quattro pacchetti `IN CHIARO`: richiesta della pagina, logo, saldo punti, invio del modulo d'accesso.

**Passo 3. "Tocca il pacchetto con la password di Teo."** Giusto: **invio del modulo** → `utente=teo password=gatto123`. Sbagliato: "Questo contiene solo il logo / il saldo punti."

**Passo 4. "Cambia nella pagina il conto su cui Teo ricarica la tessera."** La pagina in arrivo dice "Ricarica 10 € sul conto `DATABAR-01`". Il giocatore tocca il pacchetto e sceglie *Sostituisci con `DATABAR-07`* (conto di prova del test). Sul telefono Teo vede la stessa pagina con il conto cambiato e ricarica; nel riquadro 3 i 10 € arrivano a `DATABAR-07`. Bruno: "In mezzo non leggi soltanto: riscrivi."

### 9.3 Correggi

**"Scegli le due difese: una per il sito del bar, una per Teo."**

| Difesa | Da sola | Spiegazione |
|---|---|---|
| **Il bar porta il sito della tessera su HTTPS, con un certificato valido** | i pacchetti diventano `CIFRATO`; non leggi e non cambi più nulla | "Il sito del bar è a posto. Ma ce ne sono altri in HTTP." |
| **Teo non prosegue quando il browser dice che il sito non è sicuro** | Teo torna indietro sui siti HTTP e sugli avvisi del certificato | "Gli avvisi sono il segnale che qualcosa non va." |
| Il bar mette gli asterischi nel campo password | l'attacco passa | "Gli asterischi nascondono la password sullo schermo, non sulla rete." |
| Il bar usa un certificato fatto in casa | l'attacco passa | "Il browser mostrerebbe un avviso a ogni visita, e i clienti imparerebbero a ignorarlo." |

Giusto: **le prime due**. "Il bar protegge il suo sito; Teo si protegge su tutti gli altri."

### 9.4 Verifica

1. **Attacco ripetuto:** l'invio del modulo passa come `CIFRATO`; il pulsante *Sostituisci* non c'è più.
2. **Uso normale:** Teo controlla i punti e ricarica la tessera; i 10 € arrivano a `DATABAR-01`.

**Riepilogo:** "Chi sta in mezzo legge e cambia solo quello che non è cifrato. Il resto lo ottiene solo se la persona ignora un avviso."

## 10. Livello 4 – L'email con l'IBAN cambiato

**Falla:** Bruno paga ogni mese il fornitore del caffè, **Caffè Levante Forniture** (inventato), con un bonifico all'IBAN scritto nelle email. Bruno usa la stessa password per la posta e per Snapmatic, e quella password è uscita (nel test la consegna Bruno stesso: "Facciamo finta che tu l'abbia presa con il portale falso").

Il riquadro 1 diventa *La posta di Bruno*; il riquadro 2 mostra la casella letta di nascosto; il riquadro 3 il fornitore e la banca di Bruno. Il percorso diventa: Bruno → **tu** → fornitore. Obiettivo: **far arrivare il pagamento di dicembre sul conto di prova `DATABAR-07`**. Gli errori non tolgono punti.

### 10.1 Osserva

| Passo | Richiesta | Sullo schermo | Giusto |
|---|---|---|---|
| 1 | Tocca nella conversazione la frase che chiede il pagamento | tre email tra `ordini@caffelevante.example` e Bruno: ordine, conferma di consegna, "In allegato la fattura di dicembre: 480 €, bonifico al solito IBAN IT60 X054 2811 1010 0000 0123 456" | la frase della fattura |
| 2 | Tocca il dato che decide dove vanno i soldi | la stessa email | l'IBAN |

Bruno: "Pago di solito entro venerdì."

### 10.2 Attacca

Il riquadro 2 mostra la scheda *La tua email*, da comporre con pezzi già scritti, una riga per passo.

| Passo | Richiesta | Scelte (giusta in grassetto) | Se si sbaglia |
|---|---|---|---|
| 1 | Scegli da quale indirizzo scrivere | `ordini@caffelevante.example`, **`ordini@caffelevamte.example`**, `pagamenti.caffe@posta.example` | indirizzo vero: "Sei nella posta di Bruno, non in quella del fornitore: da qui non puoi scrivere."; indirizzo diverso: "Bruno non lo conosce: lo noterebbe." |
| 2 | Scegli come inviarla | nuova email "NUOVO IBAN!!!", **risposta nella stessa conversazione**, messaggio su Snapmatic | "Una richiesta fuori dalla solita conversazione insospettisce." |
| 3 | Scegli il testo | **"Abbiamo cambiato banca: da questo mese usate il nuovo IBAN, per favore entro oggi così non blocchiamo la consegna."**, "Mandaci subito 480 € o niente più caffè.", "Hai vinto una fornitura gratis: conferma l'IBAN." | minaccia: "Troppo aggressivo: Bruno chiamerebbe subito."; premio: "Non c'entra con la fattura: è sospetto." |
| 4 | Premi Invia e guarda la posta di Bruno | — | — |

**Al passo 4** nella posta di Bruno la tua email compare in fondo alla stessa conversazione, con la firma e il logo copiati dalle email vere. Il nuovo IBAN è quello del conto di prova `DATABAR-07`. Bruno prepara il bonifico; nel riquadro 3 la banca lo esegue. Il registro nel riquadro 2 aggiunge: "Hai nascosto a Bruno le prossime email del vero fornitore." Bruno: "Ci sarei cascato. E un bonifico partito non si annulla con un clic."

### 10.3 Correggi

**"Scegli le due difese per i pagamenti di Bruno."**

| Difesa | Da sola | Spiegazione |
|---|---|---|
| **Confermare ogni cambio di IBAN con una telefonata al numero che Bruno ha già** | Bruno chiama il fornitore: "Non abbiamo cambiato banca". Il bonifico non parte | "Un altro canale non passa da chi sta in mezzo alla posta." |
| **Attivare la verifica in due passaggi sulla posta e usare password diverse per ogni account** | non riesci più a entrare nella casella: non vedi la fattura e non sai quando scrivere | "Senza la casella, non sai nemmeno che c'è un pagamento in arrivo." |
| Rispondere all'email chiedendo conferma | l'attacco passa | "Rispondi all'indirizzo falso: la conferma la scrivi tu." |
| Controllare che firma e logo siano quelli soliti | l'attacco passa | "Li hai copiati dalle email vere che hai letto." |

Giusto: **le prime due**. Un suggerimento ricorda anche di **controllare il mittente lettera per lettera** (`caffelevamte` al posto di `caffelevante`).

### 10.4 Verifica

1. **Attacco ripetuto:** l'accesso alla posta di Bruno si ferma alla richiesta del codice.
2. **Email mandata alla cieca:** un'email con un nuovo IBAN arriva lo stesso; Bruno telefona e il fornitore smentisce.
3. **Uso normale:** Bruno paga la fattura all'IBAN di sempre.

**Riepilogo:** "Ci si può mettere in mezzo anche a una conversazione via email. Un cambio di IBAN si conferma sempre con un altro canale."

## 11. Livello 5 – I consigli di Bruno

Bruno legge **4 situazioni** che i clienti gli hanno raccontato, una alla volta. Per ognuna si sceglie **un** consiglio da un menu sempre uguale: *Va bene così*, *Non proseguire*, *Usa i dati mobili o una VPN*, *Conferma con un altro canale*.

| # | Situazione | Consiglio | Conseguenza mostrata nel riquadro 3 |
|---|---|---|---|
| 1 | Sul Wi-Fi del bar apri la banca: `https://`, lucchetto, nessun avviso | Va bene così | chi sta in mezzo vede solo il nome del sito. Non tutto è un pericolo |
| 2 | Il Wi-Fi dell'aeroporto chiede la password della tua email per navigare | Non proseguire | con *Va bene così* la password arriva all'attaccante |
| 3 | Devi usare dal Wi-Fi della stazione il vecchio programma dell'ufficio, che non cifra nulla | Usa i dati mobili o una VPN | con *Va bene così* i dati passano in chiaro |
| 4 | Un'email della scuola di danza dice: "Da questo mese la retta va sul nuovo IBAN" | Conferma con un altro canale | con *Va bene così* la retta va a un conto sconosciuto |

Risposta sbagliata: si vede la conseguenza, poi il perché, e si sceglie di nuovo sulla stessa scheda.

## 12. Conclusione

Schermata **Rapporto del test per il Data Bar**, come in `bh_ssh` e `bh_sqli`: per ogni livello giocato l'attacco, la difesa e il punteggio; la frase sull'autorizzazione. Bruno ringrazia e appende il nuovo cartello del Wi-Fi con i consigli dei livelli 1 e 2. *Torna al gioco* → `play` restituisce `true`.

**Voce dell'Enciclopedia** (massimo 60 parole):
- **IT – Man in the middle.** Un attaccante si mette tra te e il servizio che usi: una rete Wi-Fi finta, una pagina d'accesso falsa, un'email inserita in una conversazione. Legge e cambia ciò che non è cifrato. Difese: niente password nei portali Wi-Fi, verifica in due passaggi, mai ignorare gli avvisi del browser, conferma ogni cambio di IBAN con un altro canale.
- **EN – Man in the middle.** An attacker gets between you and the service you use: a fake Wi-Fi network, a fake login page, an email slipped into a conversation. They read and change whatever is not encrypted. Defences: no passwords on Wi-Fi portals, two-step verification, never ignore browser warnings, confirm any IBAN change through another channel.

(56 parole in italiano, 51 in inglese, titolo escluso.)

## 13. Suggerimenti e punteggio

Come in `bh_ssh` e `bh_sqli`, con gli stessi valori: ogni livello ha il suo punteggio, che parte da 100; −2 per errore, −10 per la soluzione, minimo 40. Nella fase *Attacca* gli errori non tolgono punti. Provare una difesa da sola **non** è un errore: conta solo la conferma della coppia.

Due livelli di suggerimento per passo, mostrati sotto la richiesta con *Aiuto*: il primo orienta, il secondo è la soluzione e si sblocca dopo 2 errori. Nel livello 5 c'è solo il primo.

## 14. Per chi scrive il codice

Cartella `game/src/minigames/bh_mitm/`, con i file del modello più `data.js` e `state.js`, come `bh_sqli`.

- **Passi:** un solo elenco, `STEPS` in `data.js`; ogni passo ha livello, fase e tipo di mossa: scelta singola, scelta multipla con *Conferma*, tocco su un elemento (rete, riga dello scontrino, pacchetto, frase), tentativi da provare tutti, coppia di difese, scheda del livello 5.
- **`state.js`, `logic.js`** (senza DOM né testi): stato e punteggio; dove passa il percorso; che cosa mostrano i tre riquadri in base alle difese attive (connessione automatica, dati mobili, portale, verifica in due passaggi, HTTPS del sito della tessera, comportamento di Teo, telefonata di conferma); esito di ogni attacco.
- **`data.js`:** reti, scontrino, pagine, pacchetti, email, difese, situazioni del livello 5.
- **Test:** ogni riga delle tabelle 7.1–11; tutte le coppie di difese dei livelli 1–4 (6 coppie per livello, ognuna contro l'attacco del livello); stesse chiavi in italiano e inglese; soluzione completa dall'inizio alla fine.

## 15. Note per l'integrazione e punti aperti

1. **Interno:** `house_bh_mitm`, già preparato dal thread "Creare l'interno del man in the middle" (branch `claude/project-thread-mwmhh6`): Bruno al bancone, oggetto `activity` (`id = bh_mitm`) su un tavolino con il telefono di prova, router sul muro. Porta `door_bh_mitm` già nella mappa `blackhat`.
2. **Bruno** è un NPC nuovo della storia (`story = true`, `gender = m`). Teo compare solo dentro l'attività.
3. **Teo** è anche il nome di una riga della tabella `users` in `bh_sqli`: se si preferisce evitarlo, il cliente di prova si chiama in un altro modo.
4. **Livello 4 e `bh_phishing`:** l'email falsa è vicina al phishing, ma qui l'attaccante si inserisce in una conversazione vera. Da controllare con chi scrive `bh_phishing`, per non ripetere lo stesso esempio.
5. **Snapmatic** è il social inventato già citato nel `CLAUDE.md` (§6.8) e in `bh_ssh`.
6. **Livelli superati:** come per `bh_sqli`, chi esce riparte dal livello 1. Richiesta al motore nel manuale.
7. **Fuori dal minigioco, per scelta:** come si fanno davvero gli attacchi (strumenti, comandi, configurazioni). Si mostra solo che cosa succede e come ci si difende.
