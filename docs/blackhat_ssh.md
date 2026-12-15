# Specifica minigioco – SSH con attacco a dizionario (`bh_ssh`)

Villaggio Black Hat. Questa specifica è pensata per essere passata a Claude Code. Rispetta il `CLAUDE.md` del progetto: in caso di conflitto vale il `CLAUDE.md`, e il conflitto va segnalato.

---

## 1. Obiettivo didattico
Far capire tre cose, nell'ordine:
1. **cos'è SSH e come ci si collega** a un account su un altro computer (uso legittimo, canale cifrato);
2. **come un attaccante ottiene le credenziali** quando la password è debole (ricognizione + attacco a dizionario);
3. **cosa ferma l'attacco** (password lunghe, limite di tentativi, accesso a sola chiave).

Messaggio di fondo: SSH non è un attacco; l'attacco è indovinare una password debole. La difesa è una password forte.

---

## 2. Inquadramento nel gioco
- Si avvia da un oggetto `activity` con `id = bh_ssh` (interno `house_bh_ssh`, la "server farm" del Black Hat).
- Al completamento: salvataggio del campo `bh_ssh = true`, sblocco della voce di Enciclopedia (§9), avviso "Nuova voce nell'Enciclopedia", ritorno alla mappa.
- Requisiti coperti: **RF-4.1** (terminale che accetta solo i comandi previsti dalla sfida) e **RF-4.2** (prova le password di un dizionario finché l'accesso riesce).

---

## 3. Principio di interazione
- **Terminale simulato** a tutto schermo (overlay HTML). Il giocatore digita comandi **reali** (`nmap`, `ssh`, `hydra`, `whoami`, `ls`, `cat`, `exit`, `help`).
- Tutto è **simulato**: i comandi rispondono solo sui bersagli della sfida, non fanno alcuna richiesta di rete reale (**RNF-10.3**). Una riga a schermo lo dice all'inizio.
- Il giocatore non conosce i comandi: lo guidano **la missione**, il comando **`help`** (sensibile al contesto) e il **pulsante Suggerimento** (a due livelli).
- **Una missione guidata a obiettivi**: il terminale accetta solo i comandi utili al passo corrente; quando il giocatore ne dà uno corretto, l'obiettivo si spunta e compare il successivo.

### Messaggio iniziale (prima schermata del terminale)
```
Terminale di addestramento CyberQuest — ambiente simulato.
Nessun comando esce da questa macchina: tutti i bersagli sono finti.

Non conosci i comandi? Scrivi  help  per vedere cosa puoi fare adesso.
Sei bloccato? Usa il pulsante Suggerimento.
```

---

## 4. Tutorial (max 3 schermate, RNF-4.5)
Saltabile se `bh_ssh` è già completata.
1. **Cos'è SSH:** "SSH serve a collegarti a un altro computer e usarne il terminale da remoto, come fa chi amministra un server. Il collegamento è cifrato."
2. **La missione di oggi:** "Devi entrare in un server protetto da una password debole. Prima lo trovi, poi scopri l'utente, infine indovini la password."
3. **Come muoverti:** "Scrivi `help` per i comandi disponibili. Il pulsante Suggerimento ti dà prima la forma del comando, poi quello completo. Puoi sbagliare quanto vuoi."

---

## 5. La macchina a stati (cuore del minigioco)
Logica pura in `src/logic/`, modulo senza Phaser né DOM, con i suoi test (**§6.3, RNF-7.2 copertura ≥ 70%**). Ogni stato definisce: obiettivo mostrato, comandi accettati, output, stato successivo. Un comando valido ma di un passo futuro dà un indizio, non la soluzione.

| # | Obiettivo mostrato | Comando corretto | Output (sintesi) | Passa a |
|---|---|---|---|---|
| 1 | Trova le macchine attive nella rete | `nmap -sn 10.0.0.0/24` | elenco host: compare `10.0.0.5` (altri host civetta) | 2 |
| 2 | Scopri quali servizi sono attivi su 10.0.0.5 | `nmap 10.0.0.5` (o `nmap -sV 10.0.0.5`) | tabella porte: `22/tcp open ssh` (con `-sV`: anche la versione) | 3 |
| 3 | Scopri il nome utente dell'amministratore | `ssh 10.0.0.5` → il server rifiuta senza utente e suggerisce il formato; l'utente si trova da un **indizio** (§7) | messaggio che invita a indicare un utente | 4 |
| 4 | Prova a entrare a mano | `ssh mario@10.0.0.5` → richiesta password (input mascherato) | dopo 3 password sbagliate: `Permission denied` e connessione chiusa | 5 |
| 5 | Guarda la lista di password e aggiungi gli indizi | `cat wordlist.txt`, `wc -l wordlist.txt`, comando per aggiungere un indizio alla lista | mostra/aggiorna la wordlist | 6 |
| 6 | Prova tutte le password automaticamente | `hydra -l mario -P wordlist.txt ssh://10.0.0.5` | scorre la lista, trova `login: mario password: <pw>` | 7 |
| 7 | Entra con la password trovata e leggi il file riservato | `ssh mario@10.0.0.5` + password corretta → `whoami`, `ls`, `cat segreto.txt` | prompt `mario@server:~$`; il file completa la sfida | FINE |

Note:
- Al passo 1 l'IP corretto è tra alcuni host civetta, così la scansione ha un senso.
- Al passo 4 il tentativo manuale **deve** fallire: serve a motivare l'attacco automatico. Le password digitate non vengono mai salvate, inviate o scritte in console (**RNF-6.2**).
- Al passo 6 `hydra` prova la lista **finché una funziona** (RF-4.2): mostra qualche tentativo poi il successo.
- Al passo 7 i comandi dentro il server (`whoami`, `ls`, `cat`) sono veri comandi di uso normale: fanno capire "sono dentro un altro computer".

---

## 6. `help` sensibile al contesto
Non è una lista fissa: mostra **solo i comandi utili al passo corrente**, con le relative **flag** e una riga di descrizione. Esempi.

Al passo 1–2:
```
$ help
Comandi disponibili ora:
  nmap -sn <rete>     elenca le macchine attive in una rete (es. 10.0.0.0/24)
  nmap <ip>           elenca i servizi attivi su una macchina
  nmap -sV <ip>       come sopra, con la versione di ogni servizio
  help                mostra questo aiuto
```
Al passo 6:
```
$ help
Comandi disponibili ora:
  cat wordlist.txt                    mostra la lista di password
  hydra -l <utente> -P <file> ssh://<ip>   prova ogni password del file finché una funziona
  help                                mostra questo aiuto
```
`help` cambia a ogni avanzamento della missione. Lavora insieme al Suggerimento: `help` dice *quale* comando, il Suggerimento dice *come* scriverlo.

---

## 7. Pulsante Suggerimento (due livelli)
Per il comando del passo corrente, sempre disponibile.
- **Livello 1 – forma con i vuoti**, più la spiegazione di ogni spazio. Esempio al passo 6:
  ```
  hydra -l ____ -P ____ ssh://____
  -l: l'utente che hai trovato   -P: il file con le password   poi l'indirizzo del server
  ```
- **Livello 2 – comando completo**, da copiare.

Regole:
- il livello 2 si sblocca da solo dopo **2–3 comandi falliti** sullo stesso obiettivo (così chi vuole provare non viene anticipato);
- il minigioco **conta** quanti suggerimenti di livello 2 sono stati usati (per il punteggio, §8), senza mai bloccare chi ne ha bisogno;
- il pulsante *Esci* e il completamento restano sempre possibili (**§6.6 CLAUDE.md**).

---

## 8. Gestione degli errori
Un comando sbagliato non dà solo "errore":
- comando inesistente → `comando non trovato. Scrivi help per vedere cosa puoi fare.`
- comando giusto ma argomento/flag mancante → mostra la **forma con i vuoti** (come Suggerimento livello 1);
- comando valido ma di un passo futuro → un **indizio**, non la soluzione (es. `prima devi sapere su quale macchina agire`);
- i tentativi falliti **non bloccano** la sfida (possibilità di sbagliare quante volte serve).

---

## 9. Punteggio ed esito
- La sfida si completa leggendo il file riservato al passo 7. Un'uscita prima (Esci) **non** la segna completata (**§6.6**).
- Punteggio indicativo (da rifinire): parte pieno e cala con i **suggerimenti di livello 2 usati** e con i **comandi falliti**, senza mai scendere sotto una soglia minima che permette comunque il completamento.
- Esito mostrato a fine sfida: la password trovata, perché era debole (era negli indizi pubblici / nelle password comuni) e **quale difesa avrebbe fermato l'attacco** (password lunga, accesso a sola chiave, blocco dopo N tentativi). Questo collega il minigioco all'attività Password del White Hat e all'analisi dei log del Red Hat.

---

## 10. Contenuti (in file di dati, non nel codice — RNF-7.1)
Tutti i testi in italiano **e** inglese, stesse chiavi (**§6.4**). Contenuti da definire insieme, qui una proposta:
- **Rete:** `10.0.0.0/24`; host civetta + il bersaglio `10.0.0.5`.
- **Utente:** `mario`, ricavabile da un indizio (file sulla prima macchina / firma / formato `nome.cognome`).
- **Wordlist:** 10–15 password, mescolando password comunissime (`123456`, `password`, `admin`) e password costruite sul bersaglio (nome del cane, anno di nascita…). La password giusta è una di quelle "personali", così si capisce il legame con le informazioni pubbliche.
- **File finale:** `segreto.txt`, con un testo che chiude la storia del villaggio.
- Marchi, servizi e nomi sono **inventati** (**§6.8**): nessun brand reale.

---

## 11. Vincoli tecnici (dal CLAUDE.md)
- **Logica separata dalla grafica (§6.3):** la macchina a stati, il parser dei comandi, la valutazione e il punteggio stanno in moduli puri di `src/logic/`, con test. Il terminale (overlay HTML) è solo interfaccia e chiama la logica.
- **Overlay (§6.6):** finestra del minigioco definita in `game/index.html`, con un elemento radice con id proprio; il codice cerca i suoi elementi solo dentro quella radice.
- **Niente coordinate/testi nel codice:** contenuti nei file di dati, testi nelle due lingue.
- **Accessibilità (§6.8):** contrasto ≥ 4,5:1; il colore non è mai l'unico segnale; dove basta una scelta si usano pulsanti; usabile anche in modalità touch (tastiera a schermo per il terminale, o comandi selezionabili).
- **Sicurezza (§6.8):** le password digitate non si salvano, non si inviano, non si scrivono in console; nessuna richiesta di rete verso sistemi esterni.
- **Tutorial:** max 3 schermate, saltabile se già completata; pulsante *Esci* sempre presente.

---

## 12. Fuori ambito per ora (possibili estensioni)
- **Tre server a difficoltà crescente** (credenziali di fabbrica → server personale con OSINT e limite tentativi → server a sola chiave, attacco impossibile): tenuto come estensione, per non allargare troppo il primo sviluppo.
- **Lettura del log del difensore** come schermata finale dedicata (ora riassunta nell'esito, §9).
