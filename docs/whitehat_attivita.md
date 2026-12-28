# Villaggio White Hat: attività da ricostruire

Documento per chi ricostruisce le attività nel nuovo gioco, con un altro asset pack e altre dimensioni.
Descrive **cosa fa ogni attività e come si comporta**, non come deve apparire.

## Come leggere questo documento

**Da mantenere:** obiettivo didattico, meccanica, flusso, regole, condizioni di completamento, concetti spiegati.

**Da ridisegnare secondo il nuovo contesto:** grafica, finestre, font, colori, dimensioni, tile, sprite, suoni, posizioni sulla mappa, nomi di personaggi, luoghi e servizi fittizi, tono dei dialoghi. Ogni nome citato qui ("Portale del Villaggio", "Snapmatic", "Anna e Bruno", "Mirtilla") è un segnaposto del prototipo.

Le metafore visive (lucchetto, busta, scatola chiusa) spiegano un concetto: se le cambi, la nuova deve spiegare la stessa cosa.

**Il documento è autonomo:** tutti i testi, in italiano e inglese, sono nell'appendice. Se hai accesso al prototipo, la logica in `game/src/logic/` è indipendente dalla grafica e si può riusare con i suoi test.

## Panoramica

| Attività | Id | Come parte | Completata quando |
|---|---|---|---|
| Password | `wh_password` | oggetto o NPC sulla mappa | si ottiene una password "forte" |
| Crittografia | `wh_crypto` | oggetto o NPC sulla mappa | si concludono le 3 parti |
| Protocolli di rete | `wh_protocols` | oggetto o NPC sulla mappa | viste le 3 animazioni e superato il quiz |
| Autenticazione a due fattori | `wh_2fa` | evento a sorpresa sul telefono | si rifiuta l'accesso e si legge la spiegazione |
| Riconoscere il phishing | `phishing` | un NPC insegue il giocatore | si giudicano correttamente tutte le email |

Le tre attività sulla mappa si possono fare in qualsiasi ordine. Completare **tutte e cinque** sblocca il villaggio Black Hat.

## Regole comuni

- **Flusso:** breve tutorial (al massimo 3 schermate, saltabile se già completata) → parte interattiva → riepilogo del concetto (al massimo 60 parole).
- **Uscita** possibile in ogni momento. Un'attività interrotta non è completata.
- **Al completamento:** salvataggio, sblocco della voce nell'Enciclopedia del telefono con avviso, segno di "completata" sul punto di accesso (mai sopra un NPC). Il ripasso resta possibile.
- **Mentre è aperta** un'attività il personaggio non si muove e il telefono è disattivato.
- **Comandi:** tastiera e tocco, niente che funzioni solo passando il mouse sopra (eccezione da risolvere nel phishing, vedi §5).
- **Lingue:** italiano e inglese, testi separati dal codice.
- **Accessibilità:** il colore non è mai l'unico segnale, contrasto del testo almeno 4,5:1, nessun lampeggiamento rapido.
- **Adattamento:** tutto deve stare nello schermo anche su uno smartphone in orizzontale.

---

## 1. Password

**Obiettivo:** capire perché lunghezza e varietà rendono una password difficile da violare, e perché quelle comuni cadono subito.

**Flusso**
1. Tutorial, 2 schermate: il *brute force* prova miliardi di combinazioni al secondo; lunghezza e varietà aumentano le combinazioni, le password comuni sono già nei dizionari. Avviso: non usare una propria password vera.
2. Schermata di accesso di un servizio fittizio: utente precompilato, campo password nascosto (con pulsante per mostrarlo, massimo 64 caratteri), pulsante *Analizza*. L'anteprima si aggiorna mentre si digita.
3. Risultato: livello (debole, media, forte) come barra **e** parola, tempo stimato per indovinarla con un contatore di tentativi che sale, problemi trovati, consigli pertinenti.
4. Quando il livello è forte: messaggio di successo e riepilogo.

**Regole**
- Alfabeto: minuscole 26, maiuscole 26, cifre 10, simboli 33. Tempo medio = alfabeto^lunghezza / 2 / 10¹⁰ tentativi al secondo.
- Password nella lista delle comuni: istantaneo. Parola comune con cifre o simboli in fondo: la parola vale un solo carattere. Sequenze (`1234`, `abcd`, `qwerty`) o caratteri ripetuti (`aaaa`), da 4 in su: tempo diviso 1000 (una volta sola). Le sequenze si cercano, anche al contrario e senza distinguere le maiuscole, in: alfabeto, `0123456789`, `qwertyuiop`, `asdfghjkl`, `zxcvbnm`, `qwertzuiop`, `azertyuiop`. Tempo mostrato: istantaneo (sotto 1 s), poi secondi, minuti, ore, giorni, anni (365 giorni), oltre 10⁹ anni "più di un miliardo di anni".
- **Debole:** meno di 1 giorno. **Forte:** almeno 1000 anni e almeno 12 caratteri. **Media:** il resto.
- Contano come tentativi solo le pressioni di *Analizza*, non l'anteprima. Dopo il secondo tentativo non forte compare il suggerimento della passphrase (più parole a caso).

**Vincolo di sicurezza:** la password non va mai salvata, inviata o scritta in console. All'uscita il campo si svuota.

**Concetti del riepilogo:** la lunghezza conta più di tutto, insieme alla varietà; comuni e sequenze si violano subito; almeno 12 caratteri o una passphrase, una password diversa per servizio, un password manager.

---

## 2. Crittografia

**Obiettivo:** capire cifratura, chiave e decifratura; perché Cesare è debole, perché Vigenère è più robusto, come funziona la cifratura end-to-end.

Tre parti in sequenza, con un indicatore di avanzamento. Le sfide di decifratura sono **facoltative**: il giocatore può rifiutarle. Alfabeto A–Z: l'input va in maiuscolo, gli accenti si tolgono, il resto si scarta.

### A. Cesare
1. **Spiegazione animata:** due alfabeti allineati, quello sotto scorre di *k* posizioni; esempio `CIAO` con chiave 3 → `FLDR`, lettera per lettera. Si può rivedere.
2. **Prova libera:** parola (1–12 lettere) e chiave 1–25 (pulsanti − / +, valore casuale). Sotto ogni lettera compaiono lo spostamento e la lettera cifrata, aggiornati in tempo reale.
3. **Proposta della sfida:** sì o no.
4. **Sfida:** viene mostrata una parola a tema cifrata con chiave casuale. Il giocatore prova una chiave alla volta e vede cosa esce; i tentativi restano in elenco. Dopo 5 errori, un suggerimento. *Mi arrendo* sempre disponibile: rivela la soluzione mostrando lo spostamento all'indietro. Poi: un'altra parola o avanti.

**Lezione:** le chiavi sono solo 25, un attaccante le prova tutte in un istante.

### B. Vigenère
1. **Spiegazione animata:** tabella allineata messaggio / chiave ripetuta / spostamento / risultato, che si riempie colonna per colonna; esempio `ATTACCO` con `RETE`. A sposta di 0, B di 1, e così via. Con 5 lettere di chiave le combinazioni sono quasi 12 milioni.
2. **Prova libera:** parola (1–12 lettere) e parola chiave (2–8), tabella aggiornata in tempo reale.
3. **Proposta della sfida:** sì o no.
4. **Sfida:** parola cifrata, lunghezza della chiave e un **indizio** testuale (chiave di 3–5 lettere legata al tema, es. RETE, BUG, BIT). Ogni tentativo mostra la tabella di decifratura. Dopo 3 errori si rivela la prima lettera della chiave, dopo 6 la seconda. *Mi arrendo* sempre disponibile.

**Lezione:** senza indizio servirebbero migliaia di tentativi, ma oggi anche Vigenère si viola con l'analisi statistica.

### C. Cifratura end-to-end (quasi solo animazione)
Due persone con il telefono, al centro il server dell'app, accanto un curioso. 6 passi con *Avanti* / *Indietro* e riproduzione automatica (circa 6 s a passo) che si può mettere in pausa.

1. Ognuno ha una chiave pubblica (lucchetto aperto da dare a chiunque) e una privata (chiave che non lascia mai il telefono).
2. Il destinatario manda il suo lucchetto aperto al mittente, passando dal server.
3. Il mittente scrive il messaggio e lo chiude con quel lucchetto: il testo diventa illeggibile.
4. Il pacco passa dal server: server e curioso vedono solo caratteri illeggibili.
5. Solo il destinatario apre con la sua chiave privata e legge.
6. Nella realtà è così nelle principali app di messaggistica, in automatico: nemmeno il gestore può leggere.

Non aggiungere dettagli tecnici: la metafora è volutamente semplificata.

**Concetti del riepilogo:** cifrare = trasformare un messaggio con una chiave; Cesare ha 25 chiavi; Vigenère è più robusto ma violabile; end-to-end = leggono solo mittente e destinatario.

---

## 3. Protocolli di rete

**Obiettivo:** un'infarinatura su come viaggiano i dati: HTTP/HTTPS, TCP/UDP, DHCP.

**Flusso:** menu con tre animazioni, in qualsiasi ordine, segnate come viste all'ultimo passo. Viste tutte e tre si sblocca il quiz. Ogni animazione ha *Avanti* / *Indietro* e un controllo interattivo. I dati viaggiano come buste tra i dispositivi; il contenuto compare in un fumetto.

### A. HTTP e HTTPS
- Scena: il laptop del giocatore sul Wi-Fi pubblico di un bar → router → Internet → sito. Un curioso intercetta vicino al router.
- Interattivo: interruttore **HTTP / HTTPS** e pulsante *Invia login* (utente del giocatore e password di esempio).
- HTTP: il curioso legge tutto in chiaro. HTTPS: busta con lucchetto, il curioso vede solo caratteri illeggibili; si riconosce dal lucchetto e da `https://`.
- Chiusa su che cosa vede chi intercetta quando c'è HTTPS (nessun riferimento agli altri villaggi, sceneggiatura del 2026-12-28).

### B. TCP e UDP
- Due corsie parallele, stesso mittente e destinatario, 5 pacchetti numerati con uno schema di caselle che mostra quali sono arrivati.
- TCP: prima la stretta di mano (SYN, SYN-ACK, ACK), poi una conferma (ACK) per ogni pacchetto. UDP: invia e basta.
- Interattivo: **Perdi un pacchetto**. Il 3 sparisce in entrambe le corsie: TCP lo rispedisce, in UDP resta mancante.
- Sintesi: TCP affidabile e ordinato (web, mail, download); UDP veloce e leggero senza garanzie (videochiamate, giochi online, dirette).

### C. DHCP
- Scena: uno smartphone si collega al Wi-Fi di casa; il router fa da server DHCP.
- Quattro passi **DORA**, ciascuno con una busta e un fumetto: Discover, Offer (192.168.1.23), Request, Ack (con gateway, DNS, durata del prestito).
- Alla fine compare la scheda di rete del dispositivo.
- Interattivo: **Collega un altro dispositivo**: stesso scambio, indirizzo diverso (192.168.1.24). I fumetti non devono coprire le schede.

### D. Quiz
Tre domande a scelta multipla, una per argomento, con spiegazione dopo ogni risposta. Se si sbaglia si riprova.
1. Su quale sito è più sicuro inserire la password dal Wi-Fi di un bar? → `https://`
2. Cosa si usa di solito per una videochiamata? → UDP
3. Cosa fa il DHCP? → Assegna un indirizzo IP ai dispositivi

**Concetti del riepilogo:** HTTPS cifra, HTTP no; TCP controlla arrivo e ordine, UDP è più veloce senza garanzie; DHCP assegna gli indirizzi in automatico.

---

## 4. Autenticazione a due fattori (2FA)

**Obiettivo:** la 2FA protegge anche se la password è stata rubata; mai confermare un accesso che non si è fatto.

Non è un minigioco con un luogo: è un **evento a sorpresa**.

**Quando parte:** dopo 20 secondi di esplorazione libera nel villaggio, avendo già superato la sfida di phishing e almeno un'altra attività White Hat. Il conteggio si ferma con finestre, dialoghi o attività aperte. Una sola volta; se si ricarica prima di aver risposto, si riattiva.

**Flusso**
1. Il personaggio si ferma, il telefono sale da solo con un suono.
2. Notifica di un social fittizio: qualcuno ha inserito la tua password su un dispositivo sconosciuto in un'altra città. "Sei stato tu?" → *Sì* / *No*. La notifica è **modale**: si chiude solo rispondendo.
3. **No** (corretta): "accesso bloccato", poi 3 schermate di spiegazione nello stile dei dialoghi del gioco:
   - la seconda prova ti ha protetto;
   - il secondo fattore può essere una conferma, un SMS, un'app con codice a 6 cifre o una chiave fisica. Qui si mostra un **codice di esempio con conto alla rovescia** che cambia ogni 30 secondi;
   - attiva la 2FA, non condividere i codici, cambia subito la password.
4. **Sì** (sbagliata): "hai fatto entrare chi ha rubato la tua password", una spiegazione, poi la notifica **ricompare** finché non si risponde No.

Completata dopo aver letto le spiegazioni. Non usare nomi, loghi o colori di social reali.

**Concetti del riepilogo:** non basta la password, serve un secondo elemento; non condividere i codici e non confermare accessi non tuoi.

---

## 5. Riconoscere il phishing

**Obiettivo:** riconoscere una mail ingannevole, e anche non gridare al phishing quando è legittima.

**Come parte:** dopo la prima attività White Hat o la chiusura di un dialogo nel villaggio, con un ritardo di circa 2,5 s, un NPC compare poco lontano (con uno sbuffo di fumo), **rincorre il giocatore** e gli chiede aiuto. Se resta bloccato, si riposiziona vicino. Se il giocatore sceglie *Più tardi*, smette di inseguire e aspetta: gli si parla quando si vuole. Finita la sfida resta nel villaggio con nuove battute.

**Flusso:** due email nella posta dell'NPC, una di phishing e una affidabile.
- Il giocatore **evidenzia** le parti sospette del testo (può cancellare le evidenziazioni) e può vedere l'indirizzo reale dei link.
- Poi giudica: *È phishing* / *È affidabile*.

**Regole**
- Phishing giudicato affidabile: errore.
- Phishing riconosciuto con **meno di 3 indizi** evidenziati: da riprovare.
- Riconosciuto con almeno 3: superata; si elencano gli indizi trovati e mancati, ognuno spiegato.
- Legittima giudicata phishing: "falso allarme". In entrambi i casi si spiega perché era affidabile.

**I 5 indizi della mail falsa:** dominio imitato (una lettera scambiata); saluto generico; urgenza e minaccia; link il cui testo non corrisponde alla destinazione; allegato con doppia estensione (`.pdf.exe`).
**La mail legittima:** dominio giusto, chiama per nome, niente fretta, nessuna richiesta di dati, link coerente.

**Da risolvere nel nuovo gioco:** il prototipo evidenzia trascinando il mouse e mostra il link passandoci sopra, quindi **non funziona bene al tocco**. Serve un'alternativa, per esempio toccare una frase per segnarla e tenere premuto il link per vederne la destinazione.

Nel prototipo questa attività non sblocca una voce dell'Enciclopedia.

---

# Appendice: testi completi

Copiati dal prototipo, chiave per chiave. I segnaposto tra graffe (`{n}`, `{nick}`, `{ip}`) si sostituiscono a runtime; l'HTML (`<b>`, `<i>`, `<br>`) è solo formattazione. Nomi e servizi fittizi si possono cambiare, in modo coerente in entrambe le lingue.

Nelle email, `data-flag="x"` delimita l'indizio `x` (la spiegazione è in `clues.x`) e `data-real` è la vera destinazione del link.

## Italiano

### Password

```json
{
  "title": "Portale del Villaggio",
  "exit": "Esci",
  "next": "Avanti",
  "prev": "Indietro",
  "skip": "Salta tutorial",
  "start": "Inizia",
  "tutorial": [
    "Un attaccante che ruba un archivio di password può provare miliardi di combinazioni al secondo. Questo attacco si chiama <i>brute force</i>.",
    "Più la password è lunga e varia, più combinazioni deve provare. Le password comuni, invece, sono nei dizionari degli attaccanti e cadono subito."
  ],
  "realWarning": "Non usare qui una tua password vera.",
  "user": "Utente",
  "pass": "Password",
  "show": "Mostra password",
  "hide": "Nascondi password",
  "analyze": "Analizza",
  "levels": {
    "weak": "Debole",
    "medium": "Media",
    "strong": "Forte"
  },
  "timeLabel": "Tempo stimato per indovinarla:",
  "time": {
    "instant": "istantaneo",
    "seconds": "{n} secondi",
    "minutes": "{n} minuti",
    "hours": "{n} ore",
    "days": "{n} giorni",
    "years": "{n} anni",
    "billion": "più di un miliardo di anni"
  },
  "issues": {
    "common": "È una delle password più usate.",
    "commonWord": "È una parola comune con cifre o simboli in fondo.",
    "sequence": "Contiene una sequenza (es. 1234, abcd, qwerty).",
    "repeat": "Contiene caratteri ripetuti (es. aaaa)."
  },
  "advice": {
    "length": "Usa almeno 12 caratteri",
    "upper": "Aggiungi lettere maiuscole",
    "digit": "Aggiungi cifre",
    "symbol": "Aggiungi simboli",
    "avoidCommon": "Evita parole comuni e sequenze come 1234 o qwerty",
    "passphrase": "Prova una passphrase: più parole a caso, es. <i>gatto-luna-treno-verde</i>",
    "unique": "Usa una password diversa per ogni servizio e un password manager"
  },
  "adviceTitle": "Consigli",
  "win": "Password forte! Ecco cosa hai imparato:",
  "finish": "Torna al villaggio",
  "empty": "Scrivi una password e premi Analizza."
}
```

### Crittografia

```json
{
  "title": "Laboratorio di Crittografia",
  "exit": "Esci",
  "next": "Avanti",
  "prev": "Indietro",
  "skip": "Salta spiegazione",
  "finish": "Torna al villaggio",
  "parts": [
    "A. Cesare",
    "B. Vigenère",
    "C. End-to-end"
  ],
  "word": "Parola",
  "key": "Chiave",
  "keyword": "Parola chiave",
  "wordRule": "solo lettere, da 1 a 12",
  "keywordRule": "solo lettere, da 2 a 8",
  "minus": "Chiave meno 1",
  "plus": "Chiave più 1",
  "randomKey": "Chiave casuale",
  "play": "Rivedi l'animazione",
  "caesarIntro": "Il cifrario di Cesare sposta ogni lettera di un numero fisso di posizioni nell'alfabeto. Quel numero è la <b>chiave</b>. Con chiave 3, A diventa D, B diventa E… e alla fine si ricomincia: Z diventa C.",
  "caesarTry": "Ora tocca a te: scrivi una parola e scegli la chiave.",
  "offerCaesar": "Vuoi provare tu a decifrare una parola cifrata con Cesare?",
  "yes": "Sì, provo",
  "no": "No, vai avanti",
  "challengeCaesar": "Questa parola è stata cifrata con Cesare. Trova la chiave giusta!",
  "tryBtn": "Prova",
  "attempts": "Tentativi",
  "attemptLine": "chiave {k} → {w}",
  "caesarWin": "Hai trovato la chiave! Con Cesare esistono solo 25 chiavi possibili: un attaccante le prova tutte in un istante.",
  "caesarHint": "Le chiavi possibili sono solo 25: prova a confrontare la prima lettera cifrata con lettere comuni come A, E, I, O.",
  "giveUp": "Mi arrendo",
  "gaveUp": "La chiave era {k} e la parola era {w}.",
  "another": "Un'altra parola",
  "goOn": "Vai avanti",
  "vigIntro": "Vigenère usa una <b>parola chiave</b> invece di un numero. La parola chiave si ripete sotto il messaggio e ogni lettera viene spostata di una quantità diversa: A sposta di 0, B di 1, C di 2… Così la stessa lettera del messaggio può diventare lettere diverse.",
  "vigMillions": "Con Cesare le chiavi sono 25; con Vigenère e una chiave di 5 lettere sono quasi 12 milioni.",
  "vigTry": "Ora tocca a te: scrivi una parola e una parola chiave.",
  "rowMsg": "Messaggio",
  "rowKey": "Chiave",
  "rowShift": "Spostamento",
  "rowOut": "Risultato",
  "offerVig": "Vuoi provare tu a decifrare una parola cifrata con Vigenère?",
  "challengeVig": "Questa parola è stata cifrata con Vigenère. Indovinare la chiave a caso è impossibile: usa l'indizio!",
  "keyLength": "Lunghezza della chiave",
  "hint": "Indizio",
  "cipherWord": "Parola cifrata",
  "vigWin": "Senza l'indizio avresti dovuto provare migliaia di chiavi. Oggi però anche Vigenère si viola con l'analisi statistica: per questo si usano algoritmi moderni.",
  "win": "Hai completato la Crittografia! Ecco cosa hai imparato:",
  "e2e": {
    "anna": "Anna",
    "bruno": "Bruno",
    "server": "Server dell'app",
    "curious": "Curioso",
    "message": "Ci vediamo alle 18?",
    "auto": "▶ Automatico",
    "pause": "❚❚ Pausa",
    "end": "Fine",
    "steps": [
      {
        "title": "Le chiavi",
        "text": "Ognuno ha due chiavi: una <b>chiave pubblica</b>, un lucchetto aperto che si può dare a chiunque, e una <b>chiave privata</b>, una chiave che non lascia mai il telefono."
      },
      {
        "title": "Scambio dei lucchetti",
        "text": "Bruno manda il suo lucchetto aperto (la chiave pubblica) ad Anna, passando dal server."
      },
      {
        "title": "Cifratura",
        "text": "Anna scrive «Ci vediamo alle 18?», lo mette in una scatola e la chiude con il lucchetto di Bruno. Il testo diventa una sequenza di caratteri illeggibili."
      },
      {
        "title": "Il viaggio",
        "text": "La scatola chiusa passa dal server. Il server e il curioso vedono solo caratteri illeggibili: nessuno dei due ha la chiave privata di Bruno."
      },
      {
        "title": "Decifratura",
        "text": "Solo Bruno, con la sua chiave privata, apre la scatola e legge il messaggio."
      },
      {
        "title": "Nella realtà",
        "text": "È il tipo di cifratura usato dalle principali app di messaggistica, per esempio WhatsApp, Signal e Messenger: il messaggio viene cifrato sul telefono di chi scrive e decifrato solo su quello di chi riceve. Nemmeno l'azienda che gestisce l'app può leggerlo. Tutto avviene in automatico."
      }
    ]
  },
  "words": [
    "SICUREZZA",
    "PASSWORD",
    "FIREWALL",
    "CHIAVE",
    "VIRUS",
    "HACKER",
    "RETE",
    "CODICE",
    "SEGRETO",
    "SERVER",
    "MESSAGGIO",
    "CIFRARIO",
    "ANTIVIRUS",
    "BACKUP",
    "PRIVACY",
    "PIRATA",
    "ROUTER",
    "DIFESA"
  ],
  "pairs": [
    {
      "word": "SEGRETO",
      "key": "RETE",
      "hint": "L'insieme di computer collegati tra loro."
    },
    {
      "word": "MESSAGGIO",
      "key": "HAT",
      "hint": "In inglese è il cappello: White ___, Black ___."
    },
    {
      "word": "PASSWORD",
      "key": "BUG",
      "hint": "Un errore nel codice di un programma."
    },
    {
      "word": "FIREWALL",
      "key": "BIT",
      "hint": "La più piccola unità di informazione: vale 0 o 1."
    },
    {
      "word": "SICUREZZA",
      "key": "BYTE",
      "hint": "Un gruppo di 8 bit."
    },
    {
      "word": "DIFESA",
      "key": "CLOUD",
      "hint": "La «nuvola» dove salvi i file su internet."
    },
    {
      "word": "CODICE",
      "key": "LINK",
      "hint": "Il collegamento che porta a un'altra pagina web."
    },
    {
      "word": "ANTIVIRUS",
      "key": "MAIL",
      "hint": "La posta elettronica, in breve."
    },
    {
      "word": "HACKER",
      "key": "WIFI",
      "hint": "La rete senza fili di casa."
    },
    {
      "word": "CIFRARIO",
      "key": "VIRUS",
      "hint": "Un programma dannoso che si copia da solo."
    },
    {
      "word": "BACKUP",
      "key": "SPAM",
      "hint": "La posta indesiderata che arriva a valanghe."
    }
  ]
}
```

### Protocolli di rete

```json
{
  "title": "Centro Reti",
  "exit": "Esci",
  "next": "Avanti",
  "prev": "Indietro",
  "menu": "Menu",
  "finish": "Torna al villaggio",
  "finishQuiz": "Fine",
  "tabs": [
    "HTTP / HTTPS",
    "TCP / UDP",
    "DHCP",
    "Quiz"
  ],
  "intro": "Come viaggiano i dati in rete? Guarda le tre animazioni nell'ordine che preferisci, poi rispondi al quiz.",
  "quizLocked": "Guarda tutte e tre le animazioni per sbloccare il quiz.",
  "quizReady": "Hai visto tutte le animazioni: ora il quiz!",
  "http": {
    "laptop": "Tu (bar)",
    "wifi": "Wi-Fi pubblico",
    "curious": "Curioso",
    "internet": "Internet",
    "server": "Sito",
    "send": "Invia login",
    "payload": "utente={nick} password=sole2024",
    "received": "Login ricevuto ✔",
    "steps": [
      {
        "title": "La scena",
        "text": "Il tuo laptop è collegato al Wi-Fi pubblico di un bar. Accanto al router c'è un curioso che intercetta il traffico. Scegli HTTP o HTTPS e premi «Invia login»."
      },
      {
        "title": "HTTP",
        "text": "Con HTTP i dati viaggiano in chiaro: chiunque sia sulla stessa rete può leggerli."
      },
      {
        "title": "HTTPS",
        "text": "HTTPS cifra la comunicazione tra il tuo dispositivo e il sito. Nel browser lo riconosci dal lucchetto e dall'indirizzo che inizia con https://."
      },
      {
        "title": "Dall'altra parte",
        "text": "Chi intercetta vede ancora passare i pacchetti, ma con HTTPS trova solo dati cifrati: senza la chiave non li può leggere."
      }
    ]
  },
  "tcp": {
    "sender": "Mittente",
    "receiver": "Destinatario",
    "lose": "Perdi un pacchetto",
    "noHandshake": "UDP: nessuna stretta di mano",
    "connected": "Connessione aperta ✔",
    "resend": "Manca la conferma del 3: lo rispedisco!",
    "lostUdp": "Il 3 manca e nessuno lo rispedisce.",
    "steps": [
      {
        "title": "La stretta di mano",
        "text": "Prima dei dati, TCP apre la connessione con tre messaggi: SYN, SYN-ACK, ACK. UDP invece parte subito."
      },
      {
        "title": "I dati",
        "text": "Partono 5 pacchetti numerati. In TCP il destinatario conferma ognuno con un ACK; in UDP nessuno conferma. Prova «Perdi un pacchetto»."
      },
      {
        "title": "In sintesi",
        "text": "TCP è affidabile: controlla che tutto arrivi, in ordine. Si usa per siti web, mail e download.<br>UDP è più veloce e leggero, ma non garantisce la consegna. Si usa dove conta la velocità: videochiamate, giochi online, dirette."
      }
    ]
  },
  "dhcp": {
    "phone": "Smartphone",
    "router": "Router (DHCP)",
    "laptop": "Laptop",
    "another": "Collega un altro dispositivo",
    "ip": "IP",
    "gateway": "Gateway",
    "lease": "Prestito",
    "leaseVal": "24 ore",
    "say": [
      "C'è un server DHCP? Mi serve un indirizzo.",
      "Ti propongo l'indirizzo {ip}.",
      "Accetto {ip}.",
      "Confermato! Ecco anche gateway, DNS e durata del prestito."
    ],
    "steps": [
      {
        "title": "1. Discover",
        "text": "Uno smartphone si collega al Wi-Fi di casa, dove il router fa anche da server DHCP. Lo smartphone chiede a tutta la rete: «C'è un server DHCP? Mi serve un indirizzo.»"
      },
      {
        "title": "2. Offer",
        "text": "Il router risponde: «Ti propongo l'indirizzo 192.168.1.23.»"
      },
      {
        "title": "3. Request",
        "text": "Lo smartphone risponde: «Accetto 192.168.1.23.»"
      },
      {
        "title": "4. Ack",
        "text": "Il router conferma e manda anche gateway, DNS e durata del prestito. Lo scambio si ricorda come <b>DORA</b>."
      },
      {
        "title": "Fatto!",
        "text": "Il DHCP assegna in automatico un indirizzo IP a ogni dispositivo che entra nella rete, senza configurazioni manuali. Prova «Collega un altro dispositivo»."
      }
    ]
  },
  "question": "Domanda {n} di {tot}",
  "right": "Giusto!",
  "wrong": "Non è la risposta giusta, riprova.",
  "quiz": [
    {
      "q": "Sei in un bar con il Wi-Fi pubblico. Su quale sito è più sicuro inserire la password?",
      "correct": 0,
      "options": [
        {
          "t": "https://…",
          "why": "HTTPS cifra i dati: chi è sulla stessa rete vede solo caratteri illeggibili."
        },
        {
          "t": "http://…",
          "why": "Con HTTP la password viaggia in chiaro e il curioso la legge."
        },
        {
          "t": "Indifferente",
          "why": "Non è indifferente: con HTTP i dati sono leggibili da chiunque sia sulla rete."
        }
      ]
    },
    {
      "q": "Per una videochiamata, dove conta la velocità più della perfezione, quale protocollo si usa di solito?",
      "correct": 1,
      "options": [
        {
          "t": "TCP",
          "why": "TCP aspetta le conferme e rispedisce i pacchetti persi: è affidabile ma più lento."
        },
        {
          "t": "UDP",
          "why": "UDP è veloce e leggero: se si perde un pezzetto di immagine, la chiamata va avanti."
        }
      ]
    },
    {
      "q": "Cosa fa il DHCP?",
      "correct": 1,
      "options": [
        {
          "t": "Cifra i dati",
          "why": "A cifrare i dati è HTTPS, non il DHCP."
        },
        {
          "t": "Assegna un indirizzo IP ai dispositivi",
          "why": "Il DHCP dà in automatico un indirizzo IP a ogni dispositivo che entra nella rete."
        },
        {
          "t": "Blocca i virus",
          "why": "Per i virus servono antivirus e aggiornamenti: il DHCP assegna indirizzi."
        }
      ]
    }
  ],
  "win": "Hai completato i Protocolli di rete! Ecco cosa hai imparato:"
}
```

### 2FA

```json
{
  "notifications": {
    "wh_2fa": {
      "app": "Snapmatic",
      "title": "Nuovo accesso al tuo account",
      "body": "Qualcuno ha inserito la tua password su un dispositivo sconosciuto, in un'altra città. Per entrare serve la tua conferma. Sei stato tu?",
      "buttons": {
        "yes": "Sì, sono io",
        "no": "No, non sono io"
      }
    },
    "wh_2fa_ok": {
      "app": "Snapmatic",
      "title": "Accesso bloccato ✔",
      "body": "Il dispositivo sconosciuto non è entrato."
    },
    "wh_2fa_bad": {
      "app": "Snapmatic",
      "title": "Attenzione!",
      "body": "Non eri tu: confermando hai fatto entrare chi ha rubato la tua password."
    }
  },
  "tfa": {
    "name": "Snapmatic",
    "ok": [
      "Qualcuno aveva la tua password, ma non è riuscito a entrare. Ti ha protetto l'autenticazione a due fattori: oltre alla password serve una seconda prova che sei tu.",
      "Il secondo fattore può essere una conferma come questa, un codice via SMS, un'app di autenticazione con un codice di 6 cifre che cambia ogni 30 secondi, o una chiave di sicurezza fisica.",
      "Attiva la 2FA su tutti i tuoi account, non condividere mai i codici e non confermare accessi che non hai fatto. E cambia subito la password: l'attaccante la conosce."
    ],
    "bad": [
      "Le richieste di conferma servono proprio a fermare chi conosce la tua password. Se non stai accedendo tu, rispondi sempre di no."
    ],
    "codeLabel": "Codice di esempio",
    "seconds": "{n} s"
  }
}
```

### Phishing: NPC

```json
{
  "phishingNpcName": "Mirtilla",
  "sealedPhishingNpc": "Il portale è sigillato... Aiuta Mirtilla con la sua email!",
  "chase": "Qualcuno ti sta rincorrendo...",
  "phishingNpcWait": "Mirtilla aspetta: parlale quando sei pronto.",
  "phishingNpcAsk": [
    "Ehi, aspetta! Ciao! Mi aiuti a capire se questa email è affidabile?",
    "Non so se fidarmi... Evidenzia col mouse le parti che ti sembrano ingannevoli, poi dimmi cosa ne pensi."
  ],
  "phishingNpcThanks": "Grazie mille! Ora so che una email va controllata: mittente, urgenza, link e allegati.",
  "phishingNpcOpen": "Il portale a est si è aperto per te. Buona fortuna!",
  "phishingNpcClosed": "Completa le prove del villaggio e il portale a est si aprirà. Buona fortuna!",
  "phishingNpcAfter": [
    "Grazie ancora per l'aiuto! Ora riconosco una email sospetta al volo.",
    "Il portale a est è aperto: oltre c'è il villaggio Black Hat."
  ]
}
```

### Phishing: interfaccia ed email

```json
{
  "mailTitle": "Posta di Mirtilla",
  "mailHint": "Trascina il mouse sul testo per <b>evidenziare</b> ciò che ti sembra ingannevole (passa sul link per vedere dove porta). Poi giudica l'email.",
  "mClear": "Cancella evidenziazioni",
  "mPhish": "È phishing",
  "mOk": "È affidabile",
  "mLater": "Più tardi",
  "found": "Trovato",
  "notFound": "Non individuato",
  "danger": "Pericolo! Questa email è phishing e l'hai segnata come affidabile.",
  "needMore": "Hai capito che è phishing, ma ti servono almeno {min} indizi evidenziati (ne hai {n}). Riprova!",
  "great": "Ottimo! Phishing riconosciuto: {n} indizi su {tot}.",
  "falseAlarm": "Falso allarme: questa email è legittima. ",
  "correct": "Giusto, è affidabile. ",
  "nextEmail": "Prossima email",
  "finish": "Fine",
  "retry": "Riprova",
  "emails": [
    {
      "phishing": true,
      "intro": "Email 1 di 2",
      "clues": {
        "sender": "Il dominio è imitato: «nlnjapay» usa una L minuscola al posto della I. Controlla sempre l'indirizzo, non solo il nome del mittente.",
        "greeting": "Saluto generico («Gentile cliente»): una banca vera ti chiama per nome.",
        "urgency": "Urgenza e minaccia: il phishing ti mette fretta per farti agire senza pensare.",
        "link": "Il testo del link mostra un indirizzo, ma passando il mouse sopra si vede che porta a un sito diverso (.ru).",
        "attachment": "Doppia estensione «.pdf.exe»: è un programma eseguibile travestito da PDF."
      },
      "html": "<div class=\"hd\"><b>Da:</b> Supporto NinjaPay &lt;<span data-flag=\"sender\">assistenza@nlnjapay.it</span>&gt;<br><b>A:</b> mirtilla@posta.it<br><b>Oggetto:</b> URGENTE: verifica il tuo account</div>\n      <p><span data-flag=\"greeting\">Gentile cliente</span>,</p>\n      <p>abbiamo rilevato un accesso sospetto al suo conto. <span data-flag=\"urgency\">Se non verifica la sua identità entro 24 ore, il conto verrà sospeso definitivamente.</span></p>\n      <p>Per verificare adesso clicchi qui:<br><a data-flag=\"link\" data-real=\"http://ninjapay-verifica.ru/login\" href=\"#\" draggable=\"false\">www.ninjapay.it/verifica</a></p>\n      <p>Allegato: <span data-flag=\"attachment\">Fattura_0482.pdf.exe</span></p><p>Cordiali saluti,<br>Il team Sicurezza NinjaPay</p>"
    },
    {
      "phishing": false,
      "intro": "Email 2 di 2",
      "clues": {},
      "okWhy": "Il mittente usa il dominio giusto (ninjapay.it), ti chiama per nome, non mette fretta, non chiede dati e il link mostra lo stesso indirizzo a cui porta.",
      "html": "<div class=\"hd\"><b>Da:</b> NinjaPay &lt;noreply@ninjapay.it&gt;<br><b>A:</b> mirtilla@posta.it<br><b>Oggetto:</b> Il riepilogo di settembre è pronto</div>\n      <p>Ciao Mirtilla,</p>\n      <p>il riepilogo mensile del tuo conto è disponibile nell'app. Non ti chiediamo mai password o codici via email.</p>\n      <p>Per consultarlo puoi aprire l'app oppure visitare:<br><a data-real=\"https://www.ninjapay.it/riepilogo\" href=\"#\" draggable=\"false\">www.ninjapay.it/riepilogo</a></p>\n      <p>A presto,<br>Il team NinjaPay</p>"
    }
  ]
}
```

### Voci dell'Enciclopedia

```json
[
  {
    "id": "wh_password",
    "title": "Password robuste",
    "text": "Un attaccante può provare miliardi di password al secondo. Ogni carattere in più moltiplica le combinazioni da provare: per questo conta soprattutto la lunghezza, insieme a maiuscole, cifre e simboli. Le password comuni e le sequenze come 1234 si violano subito. Usa almeno 12 caratteri o una passphrase, una password diversa per ogni servizio e un password manager."
  },
  {
    "id": "wh_crypto",
    "title": "Crittografia",
    "text": "Cifrare significa trasformare un messaggio con una chiave, così che solo chi la conosce possa leggerlo. Il cifrario di Cesare sposta le lettere di un numero fisso e ha solo 25 chiavi. Vigenère usa una parola chiave ed è più robusto, ma oggi si viola. Le app di messaggistica usano la cifratura end-to-end: solo mittente e destinatario possono leggere."
  },
  {
    "id": "wh_2fa",
    "title": "Autenticazione a due fattori",
    "text": "Con la 2FA, per entrare non basta la password: serve anche un secondo elemento, come una conferma sul telefono, un codice, un'app di autenticazione o una chiave fisica. Così un attaccante che ruba la password resta fuori. Non condividere mai i codici e non confermare accessi che non hai fatto tu."
  },
  {
    "id": "wh_protocols",
    "title": "Protocolli di rete",
    "text": "HTTP manda i dati in chiaro, HTTPS li cifra: cerca sempre il lucchetto. TCP controlla che i pacchetti arrivino tutti e in ordine, ed è usato per web e mail; UDP è più veloce ma non garantisce la consegna, ed è usato per videochiamate e giochi online. Il DHCP assegna automaticamente un indirizzo IP a ogni dispositivo della rete."
  }
]
```

## English

### Password

```json
{
  "title": "Village Portal",
  "exit": "Exit",
  "next": "Next",
  "prev": "Back",
  "skip": "Skip tutorial",
  "start": "Start",
  "tutorial": [
    "An attacker who steals a password database can try billions of combinations per second. This attack is called <i>brute force</i>.",
    "The longer and more varied the password, the more combinations they must try. Common passwords, instead, are in attackers' dictionaries and fall at once."
  ],
  "realWarning": "Do not use one of your real passwords here.",
  "user": "User",
  "pass": "Password",
  "show": "Show password",
  "hide": "Hide password",
  "analyze": "Analyze",
  "levels": {
    "weak": "Weak",
    "medium": "Medium",
    "strong": "Strong"
  },
  "timeLabel": "Estimated time to guess it:",
  "time": {
    "instant": "instant",
    "seconds": "{n} seconds",
    "minutes": "{n} minutes",
    "hours": "{n} hours",
    "days": "{n} days",
    "years": "{n} years",
    "billion": "more than a billion years"
  },
  "issues": {
    "common": "It is one of the most used passwords.",
    "commonWord": "It is a common word with digits or symbols at the end.",
    "sequence": "It contains a sequence (e.g. 1234, abcd, qwerty).",
    "repeat": "It contains repeated characters (e.g. aaaa)."
  },
  "advice": {
    "length": "Use at least 12 characters",
    "upper": "Add uppercase letters",
    "digit": "Add digits",
    "symbol": "Add symbols",
    "avoidCommon": "Avoid common words and sequences like 1234 or qwerty",
    "passphrase": "Try a passphrase: several random words, e.g. <i>cat-moon-train-green</i>",
    "unique": "Use a different password for every service and a password manager"
  },
  "adviceTitle": "Tips",
  "win": "Strong password! Here is what you learned:",
  "finish": "Back to the village",
  "empty": "Type a password and press Analyze."
}
```

### Crittografia

```json
{
  "title": "Cryptography Lab",
  "exit": "Exit",
  "next": "Next",
  "prev": "Back",
  "skip": "Skip explanation",
  "finish": "Back to the village",
  "parts": [
    "A. Caesar",
    "B. Vigenère",
    "C. End-to-end"
  ],
  "word": "Word",
  "key": "Key",
  "keyword": "Keyword",
  "wordRule": "letters only, 1 to 12",
  "keywordRule": "letters only, 2 to 8",
  "minus": "Key minus 1",
  "plus": "Key plus 1",
  "randomKey": "Random key",
  "play": "Replay the animation",
  "caesarIntro": "The Caesar cipher shifts every letter by a fixed number of positions in the alphabet. That number is the <b>key</b>. With key 3, A becomes D, B becomes E… and at the end it starts over: Z becomes C.",
  "caesarTry": "Your turn: type a word and choose the key.",
  "offerCaesar": "Do you want to try decrypting a word encrypted with Caesar?",
  "yes": "Yes, I'll try",
  "no": "No, move on",
  "challengeCaesar": "This word was encrypted with Caesar. Find the right key!",
  "tryBtn": "Try",
  "attempts": "Attempts",
  "attemptLine": "key {k} → {w}",
  "caesarWin": "You found the key! Caesar has only 25 possible keys: an attacker tries them all in an instant.",
  "caesarHint": "There are only 25 possible keys: try comparing the first encrypted letter with common letters like A, E, I, O.",
  "giveUp": "I give up",
  "gaveUp": "The key was {k} and the word was {w}.",
  "another": "Another word",
  "goOn": "Move on",
  "vigIntro": "Vigenère uses a <b>keyword</b> instead of a number. The keyword repeats under the message and each letter is shifted by a different amount: A shifts by 0, B by 1, C by 2… So the same letter of the message can become different letters.",
  "vigMillions": "Caesar has 25 keys; Vigenère with a 5-letter key has almost 12 million.",
  "vigTry": "Your turn: type a word and a keyword.",
  "rowMsg": "Message",
  "rowKey": "Key",
  "rowShift": "Shift",
  "rowOut": "Result",
  "offerVig": "Do you want to try decrypting a word encrypted with Vigenère?",
  "challengeVig": "This word was encrypted with Vigenère. Guessing the key at random is impossible: use the hint!",
  "keyLength": "Key length",
  "hint": "Hint",
  "cipherWord": "Encrypted word",
  "vigWin": "Without the hint you would have had to try thousands of keys. Today, though, even Vigenère is broken with statistical analysis: that is why modern algorithms are used.",
  "win": "You completed Cryptography! Here is what you learned:",
  "e2e": {
    "anna": "Anna",
    "bruno": "Bruno",
    "server": "App server",
    "curious": "Snoop",
    "message": "See you at 6pm?",
    "auto": "▶ Auto",
    "pause": "❚❚ Pause",
    "end": "Finish",
    "steps": [
      {
        "title": "The keys",
        "text": "Everyone has two keys: a <b>public key</b>, an open padlock that can be given to anyone, and a <b>private key</b>, a key that never leaves the phone."
      },
      {
        "title": "Swapping padlocks",
        "text": "Bruno sends his open padlock (the public key) to Anna, through the server."
      },
      {
        "title": "Encryption",
        "text": "Anna writes «See you at 6pm?», puts it in a box and locks it with Bruno's padlock. The text becomes a sequence of unreadable characters."
      },
      {
        "title": "The journey",
        "text": "The locked box goes through the server. The server and the snoop only see unreadable characters: neither has Bruno's private key."
      },
      {
        "title": "Decryption",
        "text": "Only Bruno, with his private key, opens the box and reads the message."
      },
      {
        "title": "In real life",
        "text": "This is the kind of encryption used by the main messaging apps, for example WhatsApp, Signal and Messenger: the message is encrypted on the sender's phone and decrypted only on the recipient's. Not even the company running the app can read it. It all happens automatically."
      }
    ]
  },
  "words": [
    "SECURITY",
    "PASSWORD",
    "FIREWALL",
    "CIPHER",
    "VIRUS",
    "HACKER",
    "NETWORK",
    "CODE",
    "SECRET",
    "SERVER",
    "MESSAGE",
    "PRIVACY",
    "ANTIVIRUS",
    "BACKUP",
    "TROJAN",
    "ROUTER",
    "DEFENSE"
  ],
  "pairs": [
    {
      "word": "SECRET",
      "key": "NET",
      "hint": "Computers connected together, in short."
    },
    {
      "word": "MESSAGE",
      "key": "HAT",
      "hint": "You wear it on your head: White ___, Black ___."
    },
    {
      "word": "PASSWORD",
      "key": "BUG",
      "hint": "An error in a program's code."
    },
    {
      "word": "FIREWALL",
      "key": "BIT",
      "hint": "The smallest unit of information: it is 0 or 1."
    },
    {
      "word": "SECURITY",
      "key": "BYTE",
      "hint": "A group of 8 bits."
    },
    {
      "word": "DEFENSE",
      "key": "CLOUD",
      "hint": "The place on the internet where you store files."
    },
    {
      "word": "CIPHER",
      "key": "LINK",
      "hint": "What takes you to another web page."
    },
    {
      "word": "ANTIVIRUS",
      "key": "MAIL",
      "hint": "Electronic letters, in short."
    },
    {
      "word": "HACKER",
      "key": "WIFI",
      "hint": "The wireless network at home."
    },
    {
      "word": "NETWORK",
      "key": "VIRUS",
      "hint": "A harmful program that copies itself."
    },
    {
      "word": "BACKUP",
      "key": "SPAM",
      "hint": "Unwanted mail that arrives in floods."
    }
  ]
}
```

### Protocolli di rete

```json
{
  "title": "Network Center",
  "exit": "Exit",
  "next": "Next",
  "prev": "Back",
  "menu": "Menu",
  "finish": "Back to the village",
  "finishQuiz": "Finish",
  "tabs": [
    "HTTP / HTTPS",
    "TCP / UDP",
    "DHCP",
    "Quiz"
  ],
  "intro": "How does data travel across a network? Watch the three animations in any order, then answer the quiz.",
  "quizLocked": "Watch all three animations to unlock the quiz.",
  "quizReady": "You've watched all the animations: now the quiz!",
  "http": {
    "laptop": "You (café)",
    "wifi": "Public Wi-Fi",
    "curious": "Snoop",
    "internet": "Internet",
    "server": "Website",
    "send": "Send login",
    "payload": "user={nick} password=sun2024",
    "received": "Login received ✔",
    "steps": [
      {
        "title": "The scene",
        "text": "Your laptop is connected to a café's public Wi-Fi. Next to the router there's a snoop intercepting the traffic. Choose HTTP or HTTPS and press “Send login”."
      },
      {
        "title": "HTTP",
        "text": "With HTTP data travels in clear text: anyone on the same network can read it."
      },
      {
        "title": "HTTPS",
        "text": "HTTPS encrypts the communication between your device and the website. In the browser you recognise it by the padlock and the address starting with https://."
      },
      {
        "title": "The other side",
        "text": "Whoever intercepts still sees the packets go by, but with HTTPS finds only encrypted data: without the key it cannot be read."
      }
    ]
  },
  "tcp": {
    "sender": "Sender",
    "receiver": "Receiver",
    "lose": "Lose a packet",
    "noHandshake": "UDP: no handshake",
    "connected": "Connection open ✔",
    "resend": "No confirmation for 3: sending it again!",
    "lostUdp": "Packet 3 is missing and nobody resends it.",
    "steps": [
      {
        "title": "The handshake",
        "text": "Before the data, TCP opens the connection with three messages: SYN, SYN-ACK, ACK. UDP just starts sending."
      },
      {
        "title": "The data",
        "text": "5 numbered packets leave. In TCP the receiver confirms each one with an ACK; in UDP nobody confirms. Try “Lose a packet”."
      },
      {
        "title": "Summary",
        "text": "TCP is reliable: it checks that everything arrives, in order. It's used for websites, email and downloads.<br>UDP is faster and lighter, but doesn't guarantee delivery. It's used where speed matters: video calls, online games, live streams."
      }
    ]
  },
  "dhcp": {
    "phone": "Smartphone",
    "router": "Router (DHCP)",
    "laptop": "Laptop",
    "another": "Connect another device",
    "ip": "IP",
    "gateway": "Gateway",
    "lease": "Lease",
    "leaseVal": "24 hours",
    "say": [
      "Is there a DHCP server? I need an address.",
      "I offer you the address {ip}.",
      "I accept {ip}.",
      "Confirmed! Here are the gateway, DNS and lease time too."
    ],
    "steps": [
      {
        "title": "1. Discover",
        "text": "A smartphone joins the home Wi-Fi, where the router is also the DHCP server. The smartphone asks the whole network: “Is there a DHCP server? I need an address.”"
      },
      {
        "title": "2. Offer",
        "text": "The router answers: “I offer you the address 192.168.1.23.”"
      },
      {
        "title": "3. Request",
        "text": "The smartphone replies: “I accept 192.168.1.23.”"
      },
      {
        "title": "4. Ack",
        "text": "The router confirms and also sends the gateway, DNS and lease time. You can remember the exchange as <b>DORA</b>."
      },
      {
        "title": "Done!",
        "text": "DHCP automatically assigns an IP address to every device that joins the network, with no manual setup. Try “Connect another device”."
      }
    ]
  },
  "question": "Question {n} of {tot}",
  "right": "Correct!",
  "wrong": "That's not the right answer, try again.",
  "quiz": [
    {
      "q": "You're in a café with public Wi-Fi. On which website is it safer to type your password?",
      "correct": 0,
      "options": [
        {
          "t": "https://…",
          "why": "HTTPS encrypts the data: anyone on the same network only sees unreadable characters."
        },
        {
          "t": "http://…",
          "why": "With HTTP the password travels in clear text and the snoop can read it."
        },
        {
          "t": "It doesn't matter",
          "why": "It does matter: with HTTP the data can be read by anyone on the network."
        }
      ]
    },
    {
      "q": "For a video call, where speed matters more than perfection, which protocol is usually used?",
      "correct": 1,
      "options": [
        {
          "t": "TCP",
          "why": "TCP waits for confirmations and resends lost packets: reliable but slower."
        },
        {
          "t": "UDP",
          "why": "UDP is fast and light: if a bit of the picture is lost, the call goes on."
        }
      ]
    },
    {
      "q": "What does DHCP do?",
      "correct": 1,
      "options": [
        {
          "t": "Encrypts data",
          "why": "Encrypting data is HTTPS's job, not DHCP's."
        },
        {
          "t": "Assigns an IP address to devices",
          "why": "DHCP automatically gives an IP address to every device that joins the network."
        },
        {
          "t": "Blocks viruses",
          "why": "Viruses need antivirus and updates: DHCP assigns addresses."
        }
      ]
    }
  ],
  "win": "You've completed Network Protocols! Here's what you learned:"
}
```

### 2FA

```json
{
  "notifications": {
    "wh_2fa": {
      "app": "Snapmatic",
      "title": "New sign-in to your account",
      "body": "Someone entered your password on an unknown device, in another city. Your confirmation is needed to sign in. Was it you?",
      "buttons": {
        "yes": "Yes, it's me",
        "no": "No, it's not me"
      }
    },
    "wh_2fa_ok": {
      "app": "Snapmatic",
      "title": "Sign-in blocked ✔",
      "body": "The unknown device did not get in."
    },
    "wh_2fa_bad": {
      "app": "Snapmatic",
      "title": "Warning!",
      "body": "It wasn't you: by confirming you let in whoever stole your password."
    }
  },
  "tfa": {
    "name": "Snapmatic",
    "ok": [
      "Someone had your password, but couldn't get in. Two-factor authentication protected you: besides the password, a second proof that it's really you is needed.",
      "The second factor can be a confirmation like this one, a code by SMS, an authenticator app with a 6-digit code that changes every 30 seconds, or a physical security key.",
      "Turn on 2FA for all your accounts, never share codes and never confirm sign-ins you didn't make. And change your password right away: the attacker knows it."
    ],
    "bad": [
      "Confirmation requests exist precisely to stop someone who knows your password. If you are not the one signing in, always answer no."
    ],
    "codeLabel": "Sample code",
    "seconds": "{n} s"
  }
}
```

### Phishing: NPC

```json
{
  "phishingNpcName": "Mirtilla",
  "sealedPhishingNpc": "The portal is sealed... Help Mirtilla with her email!",
  "chase": "Someone is running after you...",
  "phishingNpcWait": "Mirtilla is waiting: talk to her when you're ready.",
  "phishingNpcAsk": [
    "Hey, wait! Hi! Can you help me work out whether this email is trustworthy?",
    "I'm not sure I can trust it... Highlight with the mouse the parts that look deceptive, then tell me what you think."
  ],
  "phishingNpcThanks": "Thank you so much! Now I know an email must be checked: sender, urgency, links and attachments.",
  "phishingNpcOpen": "The portal to the east has opened for you. Good luck!",
  "phishingNpcClosed": "Complete the village challenges and the portal to the east will open. Good luck!",
  "phishingNpcAfter": [
    "Thanks again for your help! Now I can spot a suspicious email in a flash.",
    "The portal to the east is open: beyond it lies the Black Hat village."
  ]
}
```

### Phishing: interfaccia ed email

```json
{
  "mailTitle": "Mirtilla's mail",
  "mailHint": "Drag the mouse over the text to <b>highlight</b> what looks deceptive to you (hover over the link to see where it leads). Then judge the email.",
  "mClear": "Clear highlights",
  "mPhish": "It's phishing",
  "mOk": "It's trustworthy",
  "mLater": "Later",
  "found": "Found",
  "notFound": "Not spotted",
  "danger": "Danger! This email is phishing and you marked it as trustworthy.",
  "needMore": "You realised it's phishing, but you need at least {min} highlighted clues (you have {n}). Try again!",
  "great": "Great! Phishing spotted: {n} clues out of {tot}.",
  "falseAlarm": "False alarm: this email is legitimate. ",
  "correct": "Right, it's trustworthy. ",
  "nextEmail": "Next email",
  "finish": "Finish",
  "retry": "Try again",
  "emails": [
    {
      "phishing": true,
      "intro": "Email 1 of 2",
      "clues": {
        "sender": "The domain is a fake: «nlnjapay» uses a lowercase L instead of the I. Always check the address, not just the sender's name.",
        "greeting": "Generic greeting («Dear customer»): a real bank calls you by name.",
        "urgency": "Urgency and threats: phishing rushes you so you act without thinking.",
        "link": "The link text shows one address, but hovering over it reveals it leads to a different site (.ru).",
        "attachment": "Double extension «.pdf.exe»: it's an executable program disguised as a PDF."
      },
      "html": "<div class=\"hd\"><b>From:</b> NinjaPay Support &lt;<span data-flag=\"sender\">support@nlnjapay.it</span>&gt;<br><b>To:</b> mirtilla@posta.it<br><b>Subject:</b> URGENT: verify your account</div>\n      <p><span data-flag=\"greeting\">Dear customer</span>,</p>\n      <p>we have detected suspicious access to your account. <span data-flag=\"urgency\">If you do not verify your identity within 24 hours, your account will be permanently suspended.</span></p>\n      <p>To verify now, click here:<br><a data-flag=\"link\" data-real=\"http://ninjapay-verifica.ru/login\" href=\"#\" draggable=\"false\">www.ninjapay.it/verify</a></p>\n      <p>Attachment: <span data-flag=\"attachment\">Invoice_0482.pdf.exe</span></p><p>Kind regards,<br>The NinjaPay Security team</p>"
    },
    {
      "phishing": false,
      "intro": "Email 2 of 2",
      "clues": {},
      "okWhy": "The sender uses the right domain (ninjapay.it), calls you by name, doesn't rush you, doesn't ask for data, and the link shows the same address it leads to.",
      "html": "<div class=\"hd\"><b>From:</b> NinjaPay &lt;noreply@ninjapay.it&gt;<br><b>To:</b> mirtilla@posta.it<br><b>Subject:</b> Your September summary is ready</div>\n      <p>Hi Mirtilla,</p>\n      <p>your monthly account summary is available in the app. We never ask for passwords or codes by email.</p>\n      <p>To view it you can open the app or visit:<br><a data-real=\"https://www.ninjapay.it/riepilogo\" href=\"#\" draggable=\"false\">www.ninjapay.it/riepilogo</a></p>\n      <p>See you soon,<br>The NinjaPay team</p>"
    }
  ]
}
```

### Voci dell'Enciclopedia

```json
[
  {
    "id": "wh_password",
    "title": "Strong passwords",
    "text": "An attacker can try billions of passwords per second. Every extra character multiplies the combinations to try: that is why length matters most, together with uppercase letters, digits and symbols. Common passwords and sequences like 1234 are cracked at once. Use at least 12 characters or a passphrase, a different password for every service and a password manager."
  },
  {
    "id": "wh_crypto",
    "title": "Cryptography",
    "text": "Encrypting means transforming a message with a key, so that only those who know it can read it. The Caesar cipher shifts letters by a fixed number and has only 25 keys. Vigenère uses a keyword and is stronger, but today it can be broken. Messaging apps use end-to-end encryption: only sender and recipient can read."
  },
  {
    "id": "wh_2fa",
    "title": "Two-factor authentication",
    "text": "With 2FA, a password is not enough to log in: you also need a second element, such as a confirmation on your phone, a code, an authenticator app or a physical key. So an attacker who steals your password stays out. Never share codes and never confirm logins you did not make."
  },
  {
    "id": "wh_protocols",
    "title": "Network protocols",
    "text": "HTTP sends data in clear text, HTTPS encrypts it: always look for the padlock. TCP checks that packets all arrive and in order, and is used for web and mail; UDP is faster but does not guarantee delivery, and is used for video calls and online games. DHCP automatically assigns an IP address to every device on the network."
  }
]
```

## Password comuni (valgono per tutte le lingue)

```json
["123456","123456789","12345678","12345","1234567","1234567890","111111","000000","123123","654321","666666","121212","112233","123321","987654321","159753","147258","1q2w3e4r","1qaz2wsx","zaq12wsx","password","password1","password123","passw0rd","p@ssw0rd","qwerty","qwerty123","qwertyuiop","asdfgh","asdfghjkl","zxcvbnm","azerty","qazwsx","abc123","iloveyou","admin","administrator","root","welcome","login","letmein","monkey","dragon","master","shadow","sunshine","princess","football","baseball","soccer","superman","batman","starwars","pokemon","minecraft","fortnite","trustno1","freedom","whatever","secret","hello","charlie","michael","jessica","ashley","daniel","thomas","andrea","matteo","giulia","francesca","alessandro","lorenzo","federico","chiara","martina","sara","marco","luca","giuseppe","ciao","ciaociao","amore","amoremio","tiamo","ninja","ninjago","juventus","inter","milan","napoli","roma","lazio","forzainter","forzanapoli","forzajuve","italia","gatto","cane","sole","luna","mare","casa","pizza","calcio","estate","famiglia","mamma","papa","nonna","computer","internet","google","facebook","cookie","chocolate","banana","summer","winter","love","lovely","angel","killer","hunter","ranger","flower","orange","purple","pepper","ginger"]
```
