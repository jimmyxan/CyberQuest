# Piano: indagine OSINT per Red Hat (`rh_osint`)

> **Realizzato il 2026-12-26.** Fanno fede `docs/redhat_osint.md` e il `MANUALE.md` in `game/src/minigames/rh_osint/`. Restano da fare le foto e il video (§7).

**In breve:** da un video di sorveglianza a un nome e cognome, usando solo fonti pubbliche. Tutto si svolge sul telefono del gioco, mostrato in grande. 6 passi guidati da Ada, circa 8–10 minuti, senza tempo limite né penalità.

> **`rh_osint` è un'attività a sé:** sta nella sua cartella, separata da `mg_trojan`, e si prova per intero con `prova.html`, senza il motore. L'integrazione (§8, punto 5) viene dopo. Istruzioni e autotest con Playwright: `INIZIA_DA_QUI_OSINT.md`.

## 1. Decisioni prese
- Id `rh_osint`, obbligatorio per completare Red Hat.
- Social: **Snapmatic**. Chat: **Peregram**, con il cerchio blu di Telegram e una pera bianca al posto dell'aeroplanino.
- Il bot si chiama **Sherlock**, come lo strumento vero. Nel finale si dice che quello vero cerca solo username e che nel gioco unisce più strumenti.
- Logo di Peregram e nome Sherlock sono eccezioni a `CLAUDE.md` §6.8 volute da te: le scrivo nella specifica.
- Si avvia dalla seconda postazione di `house_rh_cyberlab`, quella a destra sopra le colonnine.
- Si lavora in questa cartella, senza branch né pull request. Caricare su GitHub resta a te.

## 2. Chi fa cosa
**Tu (umano)**
1. Generi il video della telecamera e le foto (elenco al §7) e controlli che il ragazzo sia riconoscibile in tutte.
2. Li metti in `assets/osint/` con i nomi esatti e li copi nella cartella condivisa, avvisando il gruppo.
3. Mi dici con quale strumento li hai generati, per `CREDITS.md`.
4. Approvi storia e testi, poi provi l'attività su uno smartphone vero.

**Io (AI)**
1. Scrivo la specifica, tutta la storia, i dialoghi, i post, i commenti e i suggerimenti, in italiano e inglese.
2. Disegno in HTML, CSS e SVG il telefono, Snapmatic, Peregram, loghi e icone.
3. Scrivo logica, test e manuale, collego l'attività al gioco e la provo nel browser.
4. Preparo disegni provvisori per ogni foto mancante: **non devo aspettare i tuoi file** e ogni foto sostituisce il suo disegno appena arriva.
5. Ricavo dal video il fotogramma per l'identikit, riduco il peso dei file e aggiungo via codice data, ora e "CAM 2".

## 3. Storia
**Personaggi** (tutti inventati e adulti)
- **Ada**, l'analista che ti guida già in `rh_packets` e `rh_incident`.
- **Nora**, titolare del Bar Meridiana.
- **Giada**, `giada.fuoricampo`: cliente del bar, estranea al fatto.
- **Dario Velmonti**, 22 anni, `nottambulo_dax`: il ragazzo da identificare.

**Inizio, 3 schermate** (saltabili se già completata)
1. *Il fatto.* "Sabato 12 dicembre, 23:41, Bar Meridiana. Un ragazzo sale sul bancone, butta giù lo scaffale dei bicchieri, strappa l'insegna e scappa. Nessun ferito, ma il locale è chiuso."
2. *Il video* della telecamera, in grande, con *Rivedi*.
3. *L'incarico.* "Nora ha sporto denuncia contro ignoti e la polizia ha chiesto aiuto a noi. Ci serve il suo nome e cognome. Regole: solo informazioni pubbliche, nessun contatto, nessun accesso ad account altrui."

**Fine**
- Il rapporto mostra la catena: video → foto di gruppo → seguiti di Giada → username → email → nome.
- Nora: "Ora la denuncia ha un nome. Al resto pensa la polizia."

## 4. I 6 passi
Ogni passo ha un obiettivo, 3 suggerimenti gratuiti (il terzo evidenzia l'elemento) e una spiegazione per ogni errore.

**Passo 1 – Identikit** (app *Fascicolo*)
- Obiettivo: scegliere fra 6 tratti i 3 utili per riconoscerlo altrove.
- Giusti: capelli ossigenati, bomber con toppa a fulmine sul petto, orecchino ad anello.
- Sbagliati: "corre veloce", "è vicino al bancone", "è notte": descrivono la scena, non la persona.
- Suggerimenti: 1) Cosa vedresti anche in un'altra foto? 2) Guarda testa, orecchio e petto. 3) Tratti evidenziati.

**Passo 2 – La serata su Snapmatic**
- Obiettivo: nella pagina del Bar Meridiana, trovare tra 9 post e 3 storie quello in cui c'è lui.
- Giusto: foto di gruppo di Giada, sabato alle 23:12, 4 persone, nessun tag su di lui. Si preme *Segna come indizio*.
- Errori: post di un'altra sera ("la data non torna") o senza di lui ("confronta i 3 tratti").
- Suggerimenti: 1) Apri i post in cui il locale è taggato. 2) Conta solo sabato 12, prima delle 23:41. 3) Post evidenziato.

**Passo 3 – I seguiti di Giada**
- Obiettivo: aprire il profilo di Giada, poi *Seguiti* (12 account), e riconoscerlo dalla foto profilo.
- Giusto: `nottambulo_dax`, con *È lui*; accanto resta il fotogramma del video per il confronto.
- Esche: un sosia con capelli ossigenati e orecchino ma senza toppa; uno con un bomber simile, toppa a stella e capelli scuri.
- Suggerimenti: 1) Tocca il nome di chi ha pubblicato la foto. 2) Chi è in foto con lei potrebbe essere tra i suoi seguiti. 3) Account evidenziato.

**Passo 4 – Sherlock, ricerca per username** (Peregram)
- Obiettivo: inviare `/search user nottambulo_dax` e scegliere l'email giusta.
- Risposta: 6 siti inventati. Quattro hanno `dax.notturno@postalibera.example`, uno non mostra l'email, uno è di un omonimo danese con un'altra email.
- Errori: comando incompleto (il bot mostra la sintassi), username sbagliato (nessun risultato), email dell'omonimo (Ada spiega perché non è lui).
- Suggerimenti: 1) Scrivi `/` per vedere i comandi. 2) Dopo `/search user` va lo username, senza @. 3) Comando pronto da inviare.

**Passo 5 – Sherlock, ricerca per email**
- Obiettivo: inviare `/search email dax.notturno@postalibera.example` e trovare lo username che rivela il nome.
- Risposta: 5 siti; su quello di annunci di lavoro lo username è `dario.velmonti14`.
- Suggerimenti: 1) La stessa email può avere username diversi. 2) Dove useresti il tuo nome vero? 3) Riga evidenziata.

**Passo 6 – Verifica e rapporto**
- Obiettivo: trovare una conferma, scrivere nome e cognome, decidere cosa farne.
- Conferma: sul profilo di `nottambulo_dax`, il post di compleanno del 14 marzo spiega il 14.
- Nome: vale in qualunque ordine, con maiuscole o minuscole; con il terzo suggerimento si sceglie fra 3 nomi.
- Scelta finale: consegnarlo alla polizia (giusto), pubblicarlo sui social o scrivergli (sbagliati, con spiegazione).

## 5. Cosa impara il giocatore
- Username ed email riutilizzati collegano account che sembravano separati.
- Parlano di noi anche le foto e le liste di amici degli altri.
- Un indizio non è una prova: servono più conferme e gli omonimi esistono.
- L'OSINT richiede uno scopo lecito: pubblicare il nome sarebbe gogna e il sospettato va giudicato da altri.
- Per difendersi: username ed email diversi, profilo privato, seguiti nascosti, attenzione ai tag.
- **Voce dell'Enciclopedia (bozza):** "L'OSINT è la raccolta di informazioni da fonti pubbliche: foto, profili, elenchi di amici. Username ed email ripetuti su più siti collegano account diversi e possono rivelare un nome. Ogni indizio va confermato, perché esistono gli omonimi. Si usa solo per scopi leciti. Per proteggerti usa username diversi e un profilo privato."

## 6. Grafica e telefono
**È lo stesso telefono del gioco, ingrandito**
- Stessa scocca grigia con le viti, stessi bordi netti, barra con ora e nickname, schermata Home verde con icone pixel.
- Sale dal basso con la stessa animazione a scatti. Con *riduci movimento* compare e basta.
- È una copia dentro l'attività: la guida vieta di toccare il motore, quindi `phone.js` non cambia.
- Tasto T e notifiche sono già sospesi dal motore mentre un'attività è aperta.

**Computer (da 1280 × 720)**
- Riquadro centrale largo al massimo 1120 px, con il gioco dietro scurito e sfocato.
- A sinistra il telefono, alto quasi quanto lo schermo e largo circa 480 px.
- A destra il pannello di Ada: passo, obiettivo, suggerimenti e **Indizi raccolti**, con il fotogramma del video sempre visibile.
- La finestra non scorre; scorrono solo gli elenchi dentro il telefono, come in un'app vera.

**Smartphone (844 × 390)**
- Il telefono occupa tutto lo schermo, in orizzontale: foto a sinistra, testo a destra.
- Ada sta in un pannello laterale che si apre con *Guida* e da solo a ogni passo nuovo.

**Le app nella Home**
- **Fascicolo**, nello stile verde del telefono: video, identikit, rapporto finale.
- **Snapmatic**: storie in alto, griglia a 3 colonne, post con like, commenti e tag, profili con seguaci e seguiti. Tema scuro, logo verde acqua e giallo già usato in `wh_2fa`.
- **Peregram**: elenco chat, bolle, spunte, "sta scrivendo…", menu `/`, pulsanti sotto i messaggi. Tema blu scuro.
- Le app si sbloccano quando servono; aprirle prima fa dire ad Ada cosa manca.

**Regole comuni**
- Testo 16–22 px, contrasto almeno 4,5:1, pulsanti da 44 px, colore mai unico segnale.
- Tutto si fa con mouse, tocco o tastiera. I comandi del bot si scrivono oppure si compongono toccando i pulsanti.
- *Esci* sempre visibile. Esc chiude prima la foto aperta, poi l'attività.

## 7. File che prepari tu (in `assets/osint/`)
> **Superato:** l'aspetto del ragazzo e i nomi dei file sono cambiati. Usa `docs/prompt_immagini_osint.md`.

**Aspetto fisso del ragazzo, da ripetere in ogni prompt**
> Fictional 22-year-old Italian man, short bleached blond hair with dark roots, small silver hoop earring in left ear, olive green bomber jacket with a yellow lightning bolt patch on the chest.

Genera prima un suo ritratto e usalo come immagine di riferimento per tutto il resto.

**Indispensabili: 1 video e 6 foto**
- `cctv.mp4`: 8–12 s, 1280 × 720, H.264, senza audio, sotto i 4 MB. Camera fissa dall'alto, a colori. Verso la fine si gira e si vedono bene volto, orecchino e toppa. Nessuna persona colpita, nessun lampo rapido.
- `post_gruppo.jpg` (1080 × 1080): Giada, due amici e lui nel bar, stessi vestiti del video.
- `avatar_dax.jpg` (400 × 400): lui, con i 3 tratti visibili anche in piccolo.
- `avatar_giada.jpg` (400 × 400): la stessa ragazza della foto di gruppo.
- `avatar_sosia1.jpg` e `avatar_sosia2.jpg` (400 × 400): le due esche del passo 3.
- `dax_compleanno.jpg` (1080 × 1080): lui con una torta, senza numeri leggibili.

**Facoltative, per l'atmosfera** (altrimenti restano i miei disegni)
- `post_01.jpg` … `post_08.jpg` (1080 × 1080): cocktail, musica dal vivo, bancone, tavoli, clienti.
- `storia_1.jpg` … `storia_3.jpg` (1080 × 1920): la serata di sabato.
- `giada_1.jpg` … `giada_3.jpg` e `dax_1.jpg` … `dax_3.jpg` (1080 × 1080): vita quotidiana.
- `avatar_01.jpg` … `avatar_09.jpg` (400 × 400): gli altri seguiti di Giada.

**Attenzione:** solo persone inventate e adulte, niente marchi reali, niente scritte nelle immagini (l'AI le sbaglia: le aggiungo io).

## 8. Lavoro mio, in ordine
1. **Specifica:** `docs/redhat_osint.md`, con testi completi ed eccezioni.
2. **Logica e test** in `game/src/minigames/rh_osint/`: `data.js` (account, post, siti), `logic.js` (passi, identikit, comandi del bot, controllo del nome), `logic.test.js`, `texts.js`.
3. **Telefono, Fascicolo e Snapmatic:** `index.js`, `style.css`, disegni provvisori. Qui ti mostro le schermate.
4. **Peregram, rapporto e finale.** Qui si gioca dall'inizio alla fine.
5. **Integrazione:**
   - `minigames/index.js`: registra l'attività e le passa video e foto, come lo sfondo di `mg_adware`;
   - `progress.js`: `rh_osint` tra le attività di Red Hat; chi aveva già finito il villaggio dovrà farla;
   - `it.js` ed `en.js`: nome e voce dell'Enciclopedia;
   - `house_rh_cyberlab` (`.tmj` e `.tmx`): punto `activity` davanti alla postazione, circa (576, 344), atlante invariato;
   - `assets.config.js`: solo i file già arrivati, altrimenti il test degli asset fallisce.
6. **Documenti:** `MANUALE.md`, `CLAUDE.md` §1, guida §1, `CREDITS.md`, `STORY_MOTORE.md`.
7. **Le tue foto e il video** al posto dei disegni, con controllo di peso e ritaglio.

## 9. Verifica
- `npm test` (oggi 129 su 130: fallisce solo il cartello di `redhat`, già noto) e `check_map.py`.
- Le 9 prove della guida, in italiano e inglese, a 1280 × 720 e 844 × 390.
- Nel gioco: avvio dalla postazione, salvataggio, Enciclopedia, sblocco del villaggio.
- Sulla mappa, `rh_packets` e `rh_osint` hanno il segnaposto sulla stessa porta: controllo che quello da fare resti visibile.
- Allarme: se scatta con l'indagine aperta aspetta che si chiuda; se suona già, il countdown continua.

## 10. Fuori dal piano
- Snapmatic e Peregram non restano nel telefono normale dopo l'attività.
- Nessun salvataggio a metà: chi esce ricomincia da capo, come nelle altre attività.
