# Chat con Ada – architettura del chatbot (RF-8)

Stato: **codice pronto, da attivare su Vercel** (§9). Prezzi, limiti e condizioni letti sulle pagine ufficiali il 2026-12-22 (fonti in fondo): ricontrollarli prima di attivare il servizio.

## 1. In breve

- Il giocatore scrive ad **Ada nel telefono**. La stessa chat si apre dai minigiochi con un pulsante **Chiedi ad Ada** e parlando con Ada a White Hat.
- Il browser chiama **una sola funzione** su Vercel, `api/chat.mjs`. La funzione controlla i limiti, aggiunge le istruzioni e la scheda della sfida, e chiama il modello.
- **Nessuna chiave del modello da custodire:** su Vercel la funzione si identifica con un token temporaneo del progetto.
- Se qualcosa manca (rete, limite, credito finito), Ada risponde con **suggerimenti già scritti**. Il gioco non si blocca mai.

## 2. Due vincoli che cambiano le scelte

1. **L'abbonamento Google AI Plus non dà accesso alle API.** Vale per l'app Gemini. I crediti mensili per le API sono solo per AI Pro (10 $) e Ultra; Plus è escluso in modo esplicito.
2. **Il livello gratuito delle API Gemini non si può usare per un gioco aperto a utenti europei:** per loro Google ammette solo i servizi a pagamento. Inoltre vieta le applicazioni rivolte a minori di 18 anni, o a cui è probabile che accedano.

## 3. Quale servizio

| | A. Vercel AI Gateway (consigliato) | B. API Gemini diretta |
|---|---|---|
| Costo | 5 $ di credito al mese inclusi, anche nel piano Hobby | prepagato, di solito minimo 5 $, scade dopo 12 mesi |
| Chiave da custodire | nessuna (token OIDC del progetto) | `GEMINI_API_KEY` |
| Modelli | nel livello gratuito: `google/gemini-2.5-flash-lite`, `mistral/mistral-small` e altri; **non** `gemini-3.5-flash-lite` | `gemini-3.5-flash-lite` |
| Cambiare modello | una stringa | un altro formato di richiesta |
| Limiti | più bassi per modello nel livello gratuito, valore non pubblicato | visibili in AI Studio |

Si parte da **A con `google/gemini-2.5-flash-lite`** e si confronta con `mistral-small` sulle stesse domande (§9). Se la qualità non basta, si comprano crediti e si usa un modello a pagamento cambiando una variabile.

**Costo stimato** per messaggio, con circa 4.500 token in ingresso e 250 in uscita:

| Modello | Al messaggio | Messaggi con 5 $ |
|---|---|---|
| `gemini-2.5-flash-lite` (0,10 / 0,40 $ per milione) | 0,00055 $ | circa 9.000 |
| `gemini-3.5-flash-lite` (0,30 / 2,50 $ per milione) | 0,0020 $ | circa 2.500 |

## 4. Telefono o Oracolo?

**Il telefono, con Ada.** Il giocatore si blocca quasi sempre *dentro* un minigioco. Un luogo sulla mappa lo costringerebbe a uscire (l'attività interrotta riparte da capo) e a camminare fino a 60–90 tile.

| Punto di accesso | Quando serve |
|---|---|
| App **Ada** nel telefono | dubbi sul gioco, dove andare, cosa resta da fare |
| Pulsante **Chiedi ad Ada** sopra i minigiochi | bloccato in una sfida: la chat sa già quale |
| Parlare con Ada a White Hat | coerente con la sua battuta «Se ti blocchi in una sfida, chiedi pure a me» |

È una chat sola con tre ingressi. Un Oracolo sarebbe un quarto ingresso alla stessa chat: bello per l'atmosfera, si può aggiungere dopo con un oggetto sulla mappa. Come personaggio in più, invece, farebbe concorrenza ad Ada, che c'è già nel tutorial e nell'allarme.

**Scrivere poco.** Su smartphone in orizzontale la tastiera copre quasi tutto, quindi prima vengono i pulsanti: *Cosa devo fare?*, *Un indizio*, *La soluzione* (solo dopo un indizio). Danno risposte già scritte: subito, sempre giuste, senza consumare credito. Il campo di testo resta per le domande libere.

**Nei minigiochi:** oggi il telefono non si apre (`openPhone` lo blocca, §6.7) e la sua profondità è sotto le finestre (25 contro 45). Va permesso solo per la chat, sopra la finestra. Il minigioco resta aperto dietro. In `rh_incident` il countdown continua: chiedere aiuto costa tempo.

## 5. Come risponde Ada

1. **Aiuto a gradini.** Prima una domanda o un indizio, poi un passo concreto, infine la soluzione, se il giocatore la chiede con chiarezza. Spiega sempre il perché.
2. **Solo il gioco e la cybersecurity del gioco.** Per il resto riporta al tema con gentilezza. Sugli attacchi veri non dà istruzioni operative.
3. **Risposte brevi:** al massimo 80 parole, nella lingua del giocatore, testo semplice, niente aggettivi accordati con il giocatore.
4. **Se non lo sa, lo dice.** Non inventa pulsanti o luoghi.
5. **Non anticipa** le sfide non ancora raggiunte.

Ada non vede lo schermo del minigioco: sa solo quale sfida è aperta. Se le prove mostrano che serve, i minigiochi potranno comunicare anche il passo in corso.

## 6. La conoscenza

Non un documento scritto a mano, che invecchierebbe subito, ma **un file generato** da ciò che esiste già:

| Fonte | Cosa se ne prende |
|---|---|
| `game/src/minigames/<id>/MANUALE.md` §1 e §2 | cosa insegna, come si gioca, **soluzione**: c'è già in tutti e 10 i manuali |
| `it.js` | voci dell'Enciclopedia, comandi (`cmd.*`), nomi delle attività |
| `progress.js`, mappe | attività per villaggio e loro posizione |
| `docs/chatbot_base.md` | trama, villaggi, personaggi, domande frequenti |

- `tools/gen_chat_knowledge.mjs` produce `api/_knowledge.mjs`. Un test fallisce se il file non è aggiornato rispetto alle fonti.
- **A ogni domanda parte solo ciò che serve:** la base, la scheda completa della sfida aperta (sulla mappa, quelle del villaggio) e il nome delle altre. Costa meno, risponde meglio e anticipa meno.
- Niente database vettoriale: tutti i manuali insieme sono circa 7.000 token.
- Le soluzioni non sono segrete: stanno già nel codice che il browser scarica.

## 7. Struttura

```
Browser                          Vercel                                  Fuori
ui/chat.js ── POST /api/chat ──► Firewall (limite per IP)
                                 api/chat.mjs
                                  1 controlla la richiesta
                                  2 controlla i limiti ───────────────► Upstash Redis
                                  3 base + scheda della sfida
                                  4 chiama il modello ────────────────► AI Gateway ► modello
   risposta o suggerimento ◄──────┘
   già scritto
```

**Richiesta:** `{ lang, activity, village, done: [id], messages: [{ role, text }] }`. Ogni id deve essere tra quelli noti. Al massimo 6 messaggi precedenti e 500 caratteri a domanda.
**Risposta:** `{ text }`, oppure `{ error: 'limit' | 'busy' | 'off', retryAfter }`. In caso di errore il browser usa i suggerimenti già scritti.

| File | Contenuto |
|---|---|
| `api/chat.mjs` | la funzione: controllo della richiesta, limiti, istruzioni per il modello; `fetch`, nessun pacchetto |
| `api/_knowledge.mjs` | conoscenza generata, da non modificare a mano |
| `game/src/ui/chat.js` | la schermata nel telefono |
| `game/src/data/hints.js` | aiuti già scritti: dove, cosa fare, due indizi, soluzione, in italiano e inglese |
| `game/src/ui/phone.js`, `game/index.html`, `it.js`, `en.js` | app *Ada*, pulsante *Chiedi ad Ada*, testi |

La conversazione resta solo in memoria: nessun campo nuovo nel salvataggio.

## 8. Sicurezza e limiti

### 8.1 Chiavi
- **Modello:** nessuna chiave. Vercel passa alla funzione un token che ruota in meno di un'ora (`x-vercel-oidc-token`).
- **Restano i segreti di Upstash** (e `GEMINI_API_KEY`, se si sceglie B): variabili Vercel di tipo **Secret**, che non si rileggono, solo per *Production*. Le inserisce solo il responsabile della pubblicazione, dal sito o con `vercel env add`, mai scritte in un comando o in chat.
- `.env.example` contiene solo i nomi. `.env*` è già escluso da Git e da Vercel.
- **Se una chiave trapela:** se ne crea una nuova, si ripubblica, si disattiva la vecchia, si controllano i consumi.

### 8.2 Limiti a strati
Un gioco senza registrazione non può riconoscere con certezza una persona: chi cancella i cookie sembra un giocatore nuovo. Per questo i limiti sono più d'uno, dal più largo al più preciso.

| Strato | Limite iniziale | Dove | A cosa serve |
|---|---|---|---|
| Raffiche per IP | 150 ogni 10 minuti | Firewall di Vercel (Hobby: 1 regola, finestra massima 10 minuti) | ferma gli script prima della funzione |
| Giocatore | 5 al minuto, 25 al giorno | Redis, cookie `HttpOnly` con id casuale | uso equo |
| IP al giorno | 200 | Redis, IP trasformato con HMAC, cancellato dopo un giorno | chi cancella i cookie |
| Tutto il gioco | 500 al giorno, 8.000 al mese | Redis | il credito dura tutto il mese |
| Spesa | 5 $ al mese | credito del Gateway | tetto finale |
| Singola richiesta | 500 caratteri, 300 token in uscita, 10 secondi | funzione | costo massimo prevedibile |

- Il limite per IP è largo apposta: una classe intera può uscire dalla stessa rete.
- I contatori si aumentano **prima** di chiamare il modello, con un'operazione atomica. Se Redis non risponde si usano i suggerimenti già scritti: mai il modello senza limiti.
- Upstash gratuito: 500.000 comandi al mese. Con circa 10 comandi a messaggio bastano per 50.000 messaggi.
- I limiti sono valori di partenza, in un solo punto di `api/chat.mjs` (`LIMITS`).
- **Interruttore:** la variabile `CHAT_ENABLED` a `0` spegne il modello e lascia i suggerimenti (serve ripubblicare).

### 8.3 Abusi e dati personali
- Si accettano solo `POST` JSON dalla stessa origine. È un filtro, non una protezione: quella sono i limiti.
- Istruzioni e conoscenza stanno sul server. Il modello non ha strumenti né dati riservati: chi aggira le istruzioni ottiene al massimo una risposta fuori tema.
- La risposta si mostra come testo, mai come HTML.
- **Al modello non arriva il nickname**, né ciò che si scrive nei minigiochi (RNF-6.2). La chat avvisa: «Non scrivere password o dati personali».
- Nei log solo esito, durata e numero di token, mai il testo.
- Primo uso: una riga dice che risponde un'intelligenza artificiale, che può sbagliare, e che i messaggi passano da un servizio esterno.

## 9. Stato e attivazione

**Fatto** (2026-12-22): schermata, pulsante *Chiedi ad Ada*, passo del tutorial, aiuti già scritti, conoscenza generata, funzione con i limiti. I test simulano Redis e modello: **il modello vero non è ancora stato provato**.

**Da fare, una volta sola** (responsabile della pubblicazione):
1. Progetto collegato con `vercel link`. Nel Marketplace di Vercel aggiungi **Upstash Redis** (piano gratuito) al progetto, solo per *Production*: le variabili arrivano da sole.
2. In *AI Gateway* controlla che il credito gratuito sia attivo. Non comprare crediti: i 5 $ mensili sono il tetto di spesa.
3. In *Firewall* crea la regola: percorso `/api/chat`, limite 150 richieste ogni 10 minuti per IP. Prima solo *Log*, poi blocco.
4. Pubblica come sempre (CLAUDE.md §9).

**Da controllare alla prima pubblicazione:** `/api/_knowledge.mjs` non si apre dal browser; Ada risponde in pochi secondi; al sesto messaggio in un minuto compare il limite; circa 30 domande vere per lingua (dubbi, soluzioni, fuori tema, tentativi di aggirare le regole).

**Per aggiornare ciò che Ada sa:** modifica `docs/chatbot_base.md`, il manuale del minigioco o `game/src/data/hints.js`, poi `node tools/gen_chat_knowledge.mjs`.

## 10. Decisioni (2026-12-22)

1. Niente giocatori minorenni: **Gemini tramite Vercel**. Se il pubblico cambia, va cambiato il modello (`CHAT_MODEL`).
2. La soluzione completa si può avere, dopo almeno un indizio.
3. Account Vercel: lo gestisce chi si occupa del motore.
4. Oracolo sulla mappa: non deciso, si può aggiungere come altro ingresso alla stessa chat.

## Fonti

- Google: [crediti dei piani AI](https://aistudio.google.com/docs/google-ai-plans), [condizioni delle API Gemini](https://ai.google.dev/gemini-api/terms), [prezzi](https://ai.google.dev/gemini-api/docs/pricing), [fatturazione](https://ai.google.dev/gemini-api/docs/billing)
- Vercel: [prezzi del Gateway](https://vercel.com/docs/ai-gateway/pricing), [modelli gratuiti](https://vercel.com/ai-gateway/models?freeTier=true), [token OIDC](https://vercel.com/docs/ai-gateway/authentication-and-byok/oidc), [condizioni AI](https://vercel.com/legal/ai-product-terms), [limiti del Firewall](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting)
- Altri: [Upstash](https://upstash.com/pricing/redis), [condizioni Mistral](https://legal.mistral.ai/terms/commercial-terms-of-service)
