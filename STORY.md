# STORY – Registro delle modifiche

Diario di tutte le modifiche fatte al progetto in questa linea di lavoro, per mantenerne la tracciabilità.
Ogni voce dice **cosa** è cambiato, **perché**, **quali file** e **quali regole del [CLAUDE.md](CLAUDE.md)** sono state applicate.
Le voci più recenti stanno in fondo. Le regole del gruppo restano quelle del `CLAUDE.md`: questo file le segue, non le sostituisce.

**Formato di una voce**
```
## AAAA-MM-GG – <titolo breve>
- Branch: <villaggio>/<argomento>   (CLAUDE.md §4)
- Cosa: ...
- Perché: ...
- File: ...
- Regole applicate: §x.y, ...
- Controlli: python3 tools/check_map.py → ...; npm test → ...
- Da fare / aperto: ...
```

---

## Stato di partenza (rilevato il 2026-12-06)

Repository `jimmyxan/CyberQuest`, branch `main` al commit `ceea740` (merge della PR #1 `setup/linee-guida-mappe`).

| File | Contenuto |
|---|---|
| `CLAUDE.md` | linee guida del gruppo: gioco e villaggi (§1), ruoli (§2), preparazione (§3), flusso Git (§4), struttura e tecnologia (§5), regole del codice (§6), griglia, scala e pack (§7), mappe (§8), pubblicazione (§9), checklist prima dell'unione (§10), punti aperti (§11) |
| `README.md` | presentazione breve, rimanda al `CLAUDE.md` |
| `tools/check_map.py` | controlli del §8.5 sulle mappe `.tmj` |
| `tools/gen_redhat_map.py` | generatore della mappa Red Hat e del suo atlante (Pillow + pack originali) |
| `maps/redhat.tmj`, `.tmx`, `maps/tilesets/*.tsx` | mappa Red Hat di riferimento (140 × 120 tile, `charScale` 48) |
| `.gitignore`, `.vercelignore` | come nel §5 |

Branch remoti non ancora uniti: `setup/tileset-redhat` (commit `bcb04c7`): mette in Git i tre tileset di Red Hat come eccezione al §6.1, aggiornando `.gitignore`, `CLAUDE.md` e `README.md`.

Controllo iniziale: `python3 tools/check_map.py` → `redhat.tmj: OK` (controllo 3 saltato: `game/src/config/assets.config.js` non esiste ancora). `game/` non esiste ancora, quindi `npm test` non è eseguibile.

### Paradigmi del gruppo da rispettare in ogni modifica (sintesi del CLAUDE.md)
- **Flusso Git (§4):** branch `<villaggio>/<argomento>` da `main` aggiornato, commit piccoli, pull request revisionata da un compagno, mai push diretto su `main`.
- **Asset (§6.1, §2.2):** solo nomi logici in `assets.config.js`; nessun file di `assets/` o dei pack in Git; ogni asset nuovo in `CREDITS.md`.
- **Niente coordinate né testi nel codice (§6.2, §6.4):** posizioni nelle mappe, testi in `it.js`/`en.js`/`maptext.en.js`, sempre in italiano e inglese.
- **Logica separata (§6.3):** `src/logic/` senza Phaser né DOM, con test (copertura ≥ 70% per i minigiochi, §6.6).
- **Salvataggio (§6.5):** chiave `cyberquest_save`, campi mai rinominati senza migrazione e `SAVE_VERSION`.
- **Mappe (§7, §8):** tile 48, tileset incorporati nel `.tmj`, livelli e tipi di oggetti ammessi, `title`/`village`/`charScale`, spawn `default`, `check_map.py` verde.
- **Script delle mappe:** non sovrascrivono una mappa rifinita senza `--force` (con copia `.bak`); atlante e mappa si aggiornano insieme.
- **Prima dell'unione (§10):** test verdi, testi IT/EN, nessun segreto o asset nel commit; se cambia una regola, si aggiorna il `CLAUDE.md`.

---

## 2026-12-06 – Creazione di STORY.md
- Branch: `setup/story`
- Cosa: aggiunto questo file, registro delle modifiche con lo stato di partenza e la sintesi delle regole del gruppo.
- Perché: richiesta di tenere traccia di tutte le modifiche fatte d'ora in poi.
- File: `STORY.md` (nuovo).
- Regole applicate: §4 (branch dedicato, commit singolo), §2.1 (nessuna modifica a file di altri).
- Controlli: `python3 tools/check_map.py` → OK.
- Da fare / aperto:
  - `STORY.md` non compare nella struttura del §5 né nel `.vercelignore`: così com'è verrebbe pubblicato su Vercel. Proposta, da concordare col gruppo: aggiungere `STORY.md` al `.vercelignore` e alla struttura del §5.
  - Il push richiede l'accesso in scrittura alla repository (questa sessione per ora ha solo accesso in lettura).

## 2026-12-06 – Bozza della mappa Black Hat (solo esterno)
- Branch: `blackhat/mappa-base`
- Cosa: nuovo generatore `tools/gen_blackhat_map.py` che produce la mappa del villaggio Black Hat e il suo atlante a partire dal pack **Cyberpunk City** (cartella `Cyberpunk City-5/`, da Drive, ignorata da Git).
  - Mappa 128 × 96 tile da 48 px, proprietà `title` "Black Hat", `village` "blackhat", `charScale` 32.
  - Quartiere notturno: griglia di isolati con viale principale E-O (4 tile, varchi ai due bordi), viale N-S, strade secondarie con asfalto e linea di mezzeria, marciapiedi, piazza pedonale con anello luminoso e statua olografica, parco, porto droni, parcheggio, cantiere, sottostazione, negozi, lampioni, semafori, tombini, auto parcheggiate.
  - Bordo: grattacieli a nord con insegne al neon, tetti a sud, ovest ed est (almeno 2 tile decorate e non calpestabili).
  - Cinque edifici delle attività, con tetto in acciaio per riconoscerli sulla minimappa, ciascuno con lo spawn davanti alla porta:

    | Attività | Edificio | Spawn |
    |---|---|---|
    | MITM | Data Bar (nord) | `from_house_bh_mitm` |
    | SSH | server farm (est) | `from_house_bh_ssh` |
    | Phishing | "Clonoc" (sud-ovest) | `from_house_bh_phishing` |
    | DoS | New Club (sud) | `from_house_bh_dos` |
    | SQL injection | banca dati "DATA" (sud-est) | `from_house_bh_sqli` (id provvisorio) |

  - Spawn `default` ed `entrance` all'ingresso ovest (6, 47); `from_malwaregroove` all'uscita est (121, 48).
  - Cartello del villaggio `blackhat_village_sign` nel parco, con testo in italiano.
  - Atlante `blackhat_props` 3072 × 672 (847 tile, 64 colonne). Collisioni unite in 297 rettangoli.
- Perché: richiesta di una prima bozza grande della mappa Black Hat, con più elementi di arredo oltre agli edifici delle sfide. Per ora solo l'esterno: le attività avverranno negli interni.
- File: `tools/gen_blackhat_map.py` (nuovo), `maps/blackhat.tmx`, `maps/blackhat.tmj`, `maps/tilesets/blackhat_props.tsx` (generati). `assets/tilesets/blackhat_props.png` è generato ma **non** è in Git (§6.1).
- Regole applicate:
  - §7: tile 48, `charScale` 32 come previsto per Black Hat, atlante entro 4096 px.
  - §7.3: ricolorazione notturna del pack; specchiatura solo delle texture senza direzione (marciapiedi).
  - §8: livelli ammessi (`ground`, `path`, `decor`, `above`, `collisions`, `spawn`, `interactive` vuoto, `objects`), tileset incorporato nel `.tmj`, spawn `default`, bordo decorato.
  - Script: non sovrascrive senza `--force` (copia `.bak`); mappa e atlante generati insieme.
  - §6.1: niente pack né PNG in Git.
- Controlli: `python3 tools/check_map.py maps/blackhat.tmj` → OK (controllo 3 saltato: `assets.config.js` non esiste ancora). Il generatore verifica da sé che nessuno spawn sia dentro una collisione e che nessun oggetto non-veicolo blocchi una strada.
- Da fare / aperto:
  - Nessuna porta, portale o oggetto d'attività nella mappa: gli interni e le mappe vicine non esistono ancora. Quando ci saranno, si aggiungono gli oggetti `door` / `portal` con le destinazioni.
  - `from_house_bh_sqli` è un id provvisorio, da confermare col gruppo insieme ai nomi delle attività.
  - Il testo del cartello va tradotto in `maptext.en.js` (§6.4).
  - In `assets.config.js` (quando esisterà) servono la mappa `blackhat` in `MAPS` e `blackhat_props` in `TILED_TILESETS`.
  - Aggiungere Cyberpunk City a `CREDITS.md` (§2.2).
  - `charScale` 32 da confermare col gruppo dopo una prova in gioco.
  - Push e PR impossibili da questa sessione (solo lettura): consegna tramite patch e zip con l'atlante.

## 2026-12-06 – Mappa Black Hat, versione 2: più piccola, più fitta, più cyberpunk
- Branch: `blackhat/mappa-base`
- Cosa: rifatta la disposizione nel generatore `tools/gen_blackhat_map.py`, dopo il primo giro di commenti ("troppo vuota e troppo piccola", "isolati troppo grandi e ordinati", "edifici poco distinguibili", "poco cyberpunk"). Il risultato è una mappa di **72 × 54** tile (prima 128 × 96).
  - Disposizione irregolare:
    - il viale E-O si spezza nella piazza ottagonale centrale: entra da ovest più in basso ed esce verso est più in alto;
    - due sole strade N-S, che finiscono nei garage sotto i palazzi del bordo nord;
    - il resto sono vicoli pedonali tra edifici di larghezze, altezze e arretramenti diversi: vicolo dei ramen, mercato notturno con bancarelle, food court, retro del Data Bar, giardino pensile, scalo dei droni.
  - Edifici:
    - facciate più alte e tetti più bassi;
    - piani alti con vetrate accese (giallo, azzurro, magenta) o spente, scelte a caso per colonna;
    - più insegne al neon;
    - nuove texture di parete dal foglio `Auto-tile-A4-walls-2.png` (vetrate, mattoni, lamiera arrugginita, circuiti).
  - Edifici delle attività riconoscibili, ciascuno con il suo colore (`ACT` nel generatore). Il colore compare su tre elementi:
    - bordo al neon e tinta del tetto, che si vedono anche nella minimappa;
    - un grande alone di luce davanti alla porta;
    - texture e insegne proprie.

    | Attività | Edificio | Colore | Punto di uscita |
    |---|---|---|---|
    | MITM | Data Bar (nord, sulla piazza) | azzurro | `from_house_bh_mitm` |
    | Phishing | Clonoc (ovest, all'ingresso) | verde | `from_house_bh_phishing` |
    | DoS | New Club (sud della piazza, con la coda) | magenta | `from_house_bh_dos` |
    | SSH | server farm recintata (nord-est) | ambra | `from_house_bh_ssh` |
    | SQL injection | banca dati DATA (est) | viola | `from_house_bh_sqli` (provvisorio) |

  - Atmosfera:
    - aloni di luce colorata a terra sotto lampioni, pilastri al neon, bancarelle e vetrine;
    - droni in volo nel livello `above`;
    - robot di guardia, moto e cartelloni olografici.
  - Spawn: `default` ed `entrance` in (3, 29) sul viale ovest; `from_malwaregroove` in (68, 23) sul viale est.
  - Atlante 3072 × 1632.
    - In cima c'è una **tavolozza** con ogni pezzo del pack usato dallo script, intero e con la sua forma: in Tiled si seleziona e si timbra.
    - Sotto ci sono le tile composte della mappa.
  - Controlli aggiunti nello script: errore se un edificio o un pezzo si sovrappone a un altro.
  - Sgabelli presi da `tile-B-09` (1 tile): i vecchi da `tile-B-04` si portavano dietro un pezzo dell'oggetto sotto.
- Perché: commenti dell'utente sulla prima bozza. Inoltre la tavolozza permette di rifinire la mappa a mano in Tiled.
- File: `tools/gen_blackhat_map.py`, `maps/blackhat.tmx`, `maps/blackhat.tmj`, `maps/tilesets/blackhat_props.tsx`. L'atlante `assets/tilesets/blackhat_props.png` è rigenerato e resta fuori da Git.
- Regole applicate:
  - §7.3: vetrate, aloni, bordi e tinte dei tetti sono ricolorazioni e disegni dello script sulle tile del pack principale (regola 4), non pezzi di altri pack. Nessun pezzo ingrandito o ridotto.
  - §7.4: atlante entro 4096 px.
  - §8.1: mappa e atlante rigenerati insieme; `--force` con copia `.bak`.
  - §8.4: bordo decorato di almeno 2 tile, punto centrale riconoscibile, ingresso a ovest e uscita a est, edifici delle attività distinguibili.
- Controlli:
  - `python3 tools/check_map.py maps/blackhat.tmj` → OK (controllo 3 saltato: `assets.config.js` non esiste ancora);
  - il generatore non segnala spawn dentro collisioni, strade bloccate o sovrapposizioni.
- Da fare / aperto:
  - restano aperti i punti della voce precedente (porte e portali, id SQLi, `maptext.en.js`, `assets.config.js`, `CREDITS.md`, conferma di `charScale`);
  - **quando la mappa passa a Tiled per le rifiniture a mano**, non si rigenera più con lo script e l'atlante si congela (§8.1). Prima si fissa la disposizione con il generatore, poi si passa a Tiled;
  - mancano ancora 2–3 NPC che passeggiano (§8.4): si aggiungono con le specifiche del villaggio.

## 2026-12-06 – Mappa Black Hat, versione 3: viale continuo e piazza a nord
- Branch: `blackhat/mappa-base`
- Cosa: nuova disposizione nel generatore `tools/gen_blackhat_map.py`, sempre 72 × 54 tile.
  - **Viale principale continuo** da ovest a est (y 27–30, 4 corsie), con l'ingresso da White Hat e l'uscita verso Malware Groove ai due capi. Prima si interrompeva nella piazza e ripartiva più a nord.
  - Le due strade N-S lo incrociano in (14–16) e (56–58).
  - **Piazza ottagonale spostata a nord del viale**, tra le due strade (x 29–43, y 11–24), aperta sul marciapiede del viale.
  - **Data Bar (MITM)**:
    - ora è una torre sul lato nord della piazza, addossata al bordo della mappa e con la facciata a circuiti sulla piazza;
    - sparisce il cortile sul retro con telecamere e tubi, che non aveva senso;
    - è anche un tratto del bordo nord (tetto contro il margine).
  - Di conseguenza:
    - il mercato notturno si apre sulla piazza e il giardino a est è più grande;
    - il New Club (DoS) scende a sud del viale, con una fermata davanti al retro;
    - il food court occupa tutto l'isolato sud-est;
    - la server farm (SSH) ha il cortile recintato con il cancello sul viale;
    - la banca dati (SQLi) è a sud-est del viale, con lo scalo dei droni dietro.
  - Spawn: `default` ed `entrance` in (3, 28); `from_malwaregroove` in (68, 28). Gli spawn davanti alle porte delle attività restano con gli stessi id.
  - Atlante 3072 × 1680 (tavolozza dei pezzi in cima, come nella versione 2).
- Perché: commenti dell'utente sulla versione 2. Viale spezzato no (o strade del tutto divise o collegate); piazza leggermente a nord; retro del MITM senza senso.
- File: `tools/gen_blackhat_map.py`, `maps/blackhat.tmx`, `maps/blackhat.tmj`, `maps/tilesets/blackhat_props.tsx`. L'atlante è rigenerato e resta fuori da Git.
- Regole applicate:
  - §8.4: punto centrale riconoscibile, ingresso e uscita su bordi opposti, bordo decorato;
  - §8.1: mappa e atlante rigenerati insieme;
  - §7.3 e §7.4 come nella versione 2.
- Controlli:
  - `python3 tools/check_map.py maps/blackhat.tmj` → OK (controllo 3 saltato: `assets.config.js` non esiste ancora);
  - il generatore non segnala sovrapposizioni, spawn in collisione o strade bloccate.
- Da fare / aperto: come nelle voci precedenti.

## 2026-12-09 – Mappa Black Hat, versione 4: città fitta, al livello delle mappe del gruppo
- Branch: `blackhat/mappa-base`
- Cosa: stessa disposizione della versione 3 (72 × 54 tile, viale continuo, piazza a nord, stessi edifici e spawn), molto più dettagliata. Tutto nel generatore `tools/gen_blackhat_map.py`.
  - **Circa 170 pezzi nuovi** del pack Cyberpunk City (B-01, B-02, B-04, B-05, B-10): casse, container, quadri elettrici, cestini, distributori, bancomat, chioschi, pannelli pubblicitari, paletti luminosi, lampioncini, tubi, cavi, prese d'aria, antenne, tombini e griglie, rottami elettronici, robot fermi, schermi olografici, terminali. Sono tutti anche nella tavolozza in cima all'atlante, per timbrarli in Tiled.
  - **Arredo automatico** (seme fisso, quindi rigenerando la mappa non cambia):
    - ingombri ai piedi delle facciate e lungo i fianchi degli edifici;
    - condizionatori, quadri, schermi e fasci di cavi sulle facciate;
    - impianti, prese d'aria, antenne, parabole, tubi e cartelloni sui tetti, anche su quelli del bordo;
    - rottami, tombini e griglie a terra.
    Ogni pezzo che blocca viene messo solo se tutte le celle raggiungibili dallo spawn `default` restano raggiungibili. Restano libere le celle davanti a porte e vetrine, gli spawn e il cartello del villaggio.
  - **Finestre**: ogni tile delle vetrate è una finestra, accesa (calda, azzurra o rosa) o spenta, con il solaio tra un piano e l'altro. Prima ogni colonna era tutta accesa o tutta spenta, e le facciate sembravano a strisce.
  - **Strisce pedonali** ai due incroci.
  - **Piazza**: anello di pannelli luminosi attorno alla statua, fioriere e paletti luminosi.
  - **New Club**: piazzale con pannelli tinti di rosa, robot buttafuori, luci basse.
  - **Zone che erano vuote**, ora arredate:
    - server farm: file di rack, serbatoio di raffreddamento, cavi a terra, generatori;
    - parcheggio: seconda fila di auto, colonnine e parchimetri;
    - officina dei robot nel cortile sud-ovest;
    - marciapiedi del viale con paletti luminosi e più veicoli.
  - Atlante 3072 × 2016 (2373 tile), 191 rettangoli di collisione.
- Perché: l'utente ha chiesto di portare la mappa al livello delle mappe dei compagni (Red Hat con Modern Exteriors, Malware Groove con Green Apocalypse), che sono molto più fitte di dettagli.
  - Il pack Cyberpunk City non ha edifici interi già disegnati come Modern Exteriors: ha pezzi e autotile. La differenza si colma con densità e varietà dei dettagli, non con edifici più grandi.
- File: `tools/gen_blackhat_map.py`, `maps/blackhat.tmx`, `maps/blackhat.tmj`, `maps/tilesets/blackhat_props.tsx`. L'atlante è rigenerato e resta fuori da Git.
- Regole applicate:
  - §7.3:
    - tutti i pezzi vengono dal pack principale, senza ingrandimenti o riduzioni;
    - le finestre, il pavimento rosa del club e le strisce pedonali sono ricolorazioni di tile del pack (regola 4), come gli aloni e i bordi al neon della versione 2.
  - §7.4: atlante entro 4096 px.
  - §8.1: mappa e atlante rigenerati insieme; `--force` con copia `.bak`.
  - §8.2: rottami e cavi a terra stanno in `decor` senza collisione; tombini e griglie in `path`.
  - §8.4: bordo decorato, tutto raggiungibile a piedi.
- Controlli:
  - `python3 tools/check_map.py maps/blackhat.tmj` → OK (controllo 3 saltato: `assets.config.js` non esiste ancora);
  - il generatore non segnala sovrapposizioni, spawn in collisione o strade bloccate;
  - l'arredo automatico verifica la raggiungibilità a ogni pezzo.
- Da fare / aperto: come nelle voci precedenti (porte e portali, id SQLi, `maptext.en.js`, `assets.config.js`, `CREDITS.md`, conferma di `charScale`, NPC che passeggiano).

## 2026-12-09 – Mappa Black Hat, versione 5: strade e spazi asimmetrici, arredo misurato
- Branch: `blackhat/mappa-base`
- Cosa: nuova disposizione nel generatore `tools/gen_blackhat_map.py`, sempre 72 × 54 tile. **Tolto l'arredo automatico della versione 4.** Gli oggetti sono di nuovo pochi e messi a mano, ognuno dove ha un senso.
  - **Viale con un gomito.** Entra da ovest (White Hat) in y 31–34, sale verso nord in x 35–38 ed esce a est (Malware Groove) più in alto, in y 20–23. È sempre continuo.
  - **Strade secondarie di lunghezza diversa:**
    - una strada nord, cieca, che finisce nel garage sotto i palazzi del bordo;
    - un anello a sud, che scende da ovest (x 22–24), corre lungo il fondo (y 46–48) e risale fino al viale (x 58–60).
  - **Isolati di forme e misure diverse**, ognuno con uno spazio aperto che ha una funzione:
    - ovest: vicolo dei ramen, Clonoc (phishing) all'ingresso, cartello del villaggio;
    - piazza a L a nord del viale, aperta sull'angolo del gomito, con il Data Bar (MITM) sul lato nord e una striscia di bancarelle tra la strada nord e la piazza;
    - nord-est: due palazzi, un giardino tascabile, la server farm recintata (SSH) con il cancello allineato alla strada che scende a sud;
    - sud: il New Club (DoS) con il piazzale e la coda, il food court, il parcheggio;
    - sud-ovest: case, un'officina dei robot, un giardinetto;
    - sud-est: la banca dati (SQLi) con lo scalo dei droni.
  - **Lampioni** a ritmo regolare lungo le strade, strisce pedonali dove si attraversa davvero, pochi veicoli e droni.
  - Spawn: `default` ed `entrance` in (3, 32); `from_malwaregroove` in (68, 21). Gli spawn davanti alle porte delle attività hanno gli stessi id.
  - Restano dalla versione 4: i pezzi nuovi nella tavolozza dell'atlante, le finestre accese o spente una per una, le strisce pedonali.
  - Atlante 3072 × 1728 (1983 tile), 129 rettangoli di collisione.
- Perché:
  - la versione 4 era troppo piena e riempita a caso;
  - il riferimento alle mappe dei compagni riguardava l'impostazione di strade e spazi: non simmetrici, non riempiti a caso.
- File: `tools/gen_blackhat_map.py`, `maps/blackhat.tmx`, `maps/blackhat.tmj`, `maps/tilesets/blackhat_props.tsx`. L'atlante è rigenerato e resta fuori da Git.
- Regole applicate:
  - §8.4:
    - punto centrale riconoscibile (piazza);
    - ingresso e uscita su bordi opposti;
    - bordo decorato;
    - percorso verso gli edifici delle attività leggibile.
  - §8.1: mappa e atlante rigenerati insieme.
  - §7.3 e §7.4 come nelle versioni precedenti.
- Controlli:
  - `python3 tools/check_map.py maps/blackhat.tmj` → OK (controllo 3 saltato: `assets.config.js` non esiste ancora);
  - il generatore non segnala sovrapposizioni, spawn in collisione o strade bloccate.
- Da fare / aperto: come nelle voci precedenti.
