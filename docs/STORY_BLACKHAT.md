# STORY Black Hat – Registro delle modifiche

Diario di tutte le modifiche fatte al progetto per il villaggio Black Hat, per mantenerne la tracciabilità. Fino al 2026-12-11 il file si chiamava `STORY.md`: le voci precedenti lo citano con quel nome.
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
    | Phishing | CLINIC (sud-ovest; il nome "Clonoc" era sbagliato, corretto nella revisione del 2026-12-10) | `from_house_bh_phishing` |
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
    | Phishing | CLINIC (ovest, all'ingresso) | verde | `from_house_bh_phishing` |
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
    - ovest: vicolo dei ramen, CLINIC (phishing) all'ingresso, cartello del villaggio;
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

## 2026-12-10 – Revisione della mappa Black Hat: percorso, contrasto, ingressi, passaggi
- Branch: `blackhat/mappa-revisione` (da `blackhat/mappa-base`)
- Stato di partenza: la mappa era ancora generata dallo script, non rifinita in Tiled (`.tmx`, `.tmj`, `.tsx` e atlante identici a una rigenerazione). Mappa e atlante sono rigenerati insieme (§8.1): le posizioni delle tile nell'atlante cambiano, chi ha la mappa aperta in Tiled deve sostituire entrambi.
- Cosa, punto per punto (il tracciato delle strade non cambia):
  1. **Percorso principale** (ingresso ovest → gomito → uscita est):
     - marciapiedi lungo il viale più chiari degli altri (terreno `walkmain`);
     - lampioni stradali a luce calda (`lamp_plain`, alone più ampio) ogni 4 tile per lato, sfalsati; le strade secondarie hanno gli stessi lampioni di prima;
     - frecce a terra: dritte ogni ~10 tile, di svolta prima delle due curve;
     - cartelli: freccia all'ingresso (`adb_arrow`), svolta a sinistra prima del gomito (`sign_turn`), svolta a destra in fondo al gomito (`sign_right`, pezzo nuovo), EXIT all'uscita (`board_exit`).
  2. **Contrasto** (distanza di colore dall'asfalto, che ha luminosità 12; prima → dopo):

     | Superficie | Prima | Dopo | Come |
     |---|---|---|---|
     | Marciapiedi | 25 | 29 | stesso cemento, meno effetto notte |
     | Marciapiedi del percorso | 25 | 41 | come sopra, ancora più chiari |
     | Vicoli e cortili (ciottoli) | 6 | 28 | ciottoli schiariti, tono appena caldo |
     | Piazza | 9 | 39 | lastre chiare con rombi di `Tile_A2-2` (blocco col 5, riga 2), ricolorate per la notte |
     | Parcheggio | 24 | 28 | cemento caldo e stalli disegnati |
     | Piazzali dei data center | 24 | 25 | cemento più freddo e scuro dei marciapiedi |

     Asfalto, prato, piazzale del club e scalo dei droni non cambiano.
  3. **Zone vuote**, una funzione ciascuna:
     - officina (sud-ovest): banchi da lavoro, terminale e casse contro il muro, robot in riparazione con schermo, moto; la porta diventa una saracinesca;
     - sotto la piazza: sala giochi all'aperto accanto all'ARCADE (tre cabinati, sgabelli, cestino); tolto il vaso;
     - parcheggio: stalli disegnati, auto negli stalli (stesse auto, stessa taglia), colonnina, cassa e cartello P;
     - fascia tra giardino e SSH: impianto della server farm (condizionatori, serbatoi, generatori, quadri elettrici).
  4. **Edifici delle attività:**
     - tutti e cinque: insegna grande sul bordo del tetto sopra la porta (gli stessi pixel dell'insegna della vetrina, tra due neon; per SSH il lucchetto del `lock_pole`), spiazzo a circuito del colore dell'attività (`fore_*`) e paletti luminosi; il contorno colorato dei tetti resta. Per il New Club lo spiazzo è il piazzale rosa che c'era già;
     - New Club: 5 `npc` fermi in coda (`coda_club_1…5`, `sprite = npc_segnaposto` **provvisorio**, `hp = 2`, `gender` alternato, battute in italiano);
     - Data (SQLi): terminale del pack `term_d` accanto alla porta, con alone viola, e oggetto `terminal` (`id = terminal`) alla sua base;
     - `door` sulle cinque porte (`door_bh_<attività>` → `house_bh_<attività>`, `targetSpawn = default`).
  5. **Ingresso e uscita:**
     - ingresso da White Hat: il viale entra in un sottopassaggio sotto il palazzo del bordo ovest (tetto nel livello `above`, bordo al neon caldo, scritta WELCOME); all'uscita l'asfalto conserva un velo sfumato di luce del giorno. Cartello del villaggio (`info_tall`) subito dopo, con il nuovo testo (nome del villaggio e le cinque sfide). `portal_whitehat` sul bordo; `default` ed `entrance` spostati in (6, 32);
     - uscita verso Malware Groove: paletti rossi con luce rossa attraverso il viale, divieto (`adp_no`) e cartello EXIT, niente vegetazione. I paletti non hanno collisione: il passaggio lo chiude il codice (RF-2.3) e da `default` il `portal` deve restare raggiungibile. `portal_malwaregroove` sul bordo; `from_malwaregroove` in (66, 21). Le sbarre `gate_arm` previste nel piano non sono usate: nel pack esistono solo orientate per una strada nord-sud.
  6. **Ripetizioni:**
     - facciate nord: ogni palazzo ha parete, piani alti, altezza del tetto, insegne e dettagli diversi;
     - tetti sud: impianti diversi per ogni tetto, al massimo una parabola;
     - panchina olografica azzurra solo in piazza; nel giardino l'ologramma a foglia verde (`holo_gem_green`), nel giardinetto la fontana olografica viola (`holo_crystal`, tolta dal tetto della CLINIC).
  7. **Proporzioni:** nessun pezzo ingrandito o ridotto.
  8. **Regole del CLAUDE.md:**
     - `point` `phishingNpc` (Mirtilla) nello spiazzo della CLINIC, vicino all'ingresso del villaggio;
     - bordo nord chiuso anche dietro la torre del Data Bar (riga 0, prima senza collisione); bordi ovest ed est bloccati tranne i `portal`;
     - "Clonoc" corretto: l'edificio del phishing usava la vetrina del pack con la scritta CLONOC. Ora usa quella con CYBERNETICS CLINIC; il pezzo CLONOC è tolto dalla tavolozza. La casa decorativa che aveva la vetrina CLINIC ora ne ha un'altra (`shop_blue`), così sulla mappa c'è una sola CLINIC. Corretti anche i nomi nello script e nelle voci precedenti di questo file.
- Pezzi nuovi nell'atlante (approvati): cartello di svolta a destra (`tile-B-10`, col 9, riga 12, `sign_right`), pavimento della piazza (`Tile_A2-2`, blocco col 5, riga 2). Generati dallo script come le strisce pedonali: frecce a terra, stalli del parcheggio, velo di luce del giorno, spiazzi colorati.
- Perché: il percorso dall'ingresso all'uscita, le superfici e gli edifici delle attività non si leggevano a colpo d'occhio, né nella minimappa (§7.4, §8.4); alcune zone erano vuote, altre ripetitive.
- File: `tools/gen_blackhat_map.py`, `maps/blackhat.tmx`, `maps/blackhat.tmj`, `maps/tilesets/blackhat_props.tsx`. Atlante `assets/tilesets/blackhat_props.png` rigenerato (3072 × 1824, 2122 tile), fuori da Git. 162 rettangoli di collisione.
- Regole applicate:
  - §7.3 punti 4 e 5: solo tile del pack principale ricolorate, distanze dall'asfalto ≥ 25;
  - §7.4: lettura in piccolo verificata su una resa a 1/12;
  - §8.1: mappa e atlante rigenerati insieme;
  - §8.3: `npc`, `point`, `terminal`, `door`, `portal` con le proprietà richieste;
  - §8.4: bordo, ingresso e uscita, edifici delle attività riconoscibili.
- Controlli: `python3 tools/check_map.py maps/blackhat.tmj` → 7 errori, tutti attesi (porte e portali verso mappe che non esistono ancora: `house_bh_phishing`, `house_bh_mitm`, `house_bh_ssh`, `house_bh_dos`, `house_bh_sqli`, `whitehat`, `malwaregroove`). Nessun altro errore; controllo 3 saltato perché `assets.config.js` non esiste ancora.
- Da fare / aperto:
  - sprite definitivo degli NPC in coda (ora `npc_segnaposto`);
  - tema dell'edificio del phishing (idee proposte, nessuna applicata);
  - in alternativa al sottopassaggio, la passerella di vetro del pack (`tile-B-06`, colonne 8–15, righe 8–15): richiede pezzi nuovi;
  - interni `house_bh_*` e spawn `from_blackhat` in White Hat, `entrance` in Malware Groove;
  - traduzione inglese dei testi (cartello, battute della coda) in `maptext.en.js`;
  - `assets.config.js`, `CREDITS.md`, conferma di `charScale`, 2–3 NPC che passeggiano.

## 2026-12-10 – Mappa Black Hat: pavimenti grigi e profondità degli edifici
- Branch: `blackhat/pavimenti-profondita` (da `blackhat/mappa-revisione`)
- Stato di partenza: `maps/blackhat.tmx` non era stato modificato in Tiled (identico a una rigenerazione), quindi ho lavorato sullo script e rigenerato con `--force` (copia `.bak` salvata dallo script).
- Cosa:
  - **A. Pavimenti, solo grigi freddi.** Luminosità media dopo la ricolorazione, scala 0–255:

    | Terreno | Luminosità | Rispetto all'asfalto | Rispetto al marciapiede |
    |---|---|---|---|
    | Asfalto | 31.5 | — | — |
    | Marciapiede | 95.1 | +63.6 | — |
    | Marciapiede del percorso | 125.9 | +94.4 | +30.8 |
    | `slab` (lastre lisce, `Tile_A2-3` blocco 3,1) | 78.9 | +47.5 | −16.2 |
    | `steelplate` (lamiera mandorlata, `Tile_A2-2` blocco 2,1) | 77.5 | +46.0 | −17.6 |
    | Parcheggio (`PARK` = 0.45, 0.64, (205, 212, 255)) | 75.4 | +43.9 | −19.7 |

    - `slab` al posto di `cobble` in vicoli e cortili, mercato e food court; `steelplate` nell'officina. `cobble` e `COBBLE` tolti.
    - Lampioni del percorso principale (`lamp_plain`): luce bianco-azzurra `(225, 235, 255)`. Lanterne e carretti restano caldi.
  - **B. Profondità degli edifici:**
    - **Tetti staccati dalle facciate:** in `building()` un controllo ferma lo script se il tetto di un edificio tocca la facciata di un altro.
      - Il controllo ha trovato anche il bordo ovest, il palazzo dei ramen, la server farm SSH e il bordo est, sistemati allo stesso modo.
      - Gli edifici `(15, 11)`, `(31, 11)`, `(35, 11)`, i ramen `(3, 12)` e la server farm `(56, 13)` sono più bassi di una riga, con la base invariata.
      - Sopra resta una riga di vicolo in `slab` (riga 6), calpestabile e raggiungibile.
      - Ai bordi ovest ed est quella riga è nelle collisioni (§8.4).
    - **Facciata del Data Bar:** parete da 7 a 4 righe (vetri `glasswin`, fascia `circuit` di una riga, vetrine), tetto da 4 a 7 righe, base sulla riga 11.
      - Porta, spiazzo e oggetti della piazza non si spostano; l'insegna grande è sul nuovo bordo del tetto (riga 7).
      - Nuova opzione `band` di `building()` per la fascia di una riga.
    - **Tetti:**
      - ricolorazione più scura (`ROOF_NIGHT`): luminosità da 34 a 61, prima da 47 a 84;
      - bordo sottile grigio chiaro sui tetti che non sono di un'attività;
      - le attività e il sottopassaggio tengono il bordo al neon.
    - **Ombre:** mezza tile sfumata a est di ogni edificio, per tutta l'altezza, solo sul terreno (salta edifici e oggetti).
    - **Edificio a sinistra del Data Bar:** parete `dark` in basso e `glasswin` in alto, al posto di `plate`.
  - Spawn, porte, `portal`, strade e oggetti delle attività non cambiano.
  - Atlante 3072 × 1824 (2131 tile).
- Perché:
  - i pavimenti marroni stonavano con la notte cyberpunk;
  - attorno al Data Bar tetti e facciate si fondevano e la facciata `circuit` sembrava un pavimento.
- File: `tools/gen_blackhat_map.py`, `maps/blackhat.tmx`, `maps/blackhat.tmj`. L'atlante `assets/tilesets/blackhat_props.png` è rigenerato e fuori da Git: **va aggiornato nella cartella condivisa insieme alla mappa** (§8.1).
- Regole applicate:
  - §7.3: solo tile di Cyberpunk City ricolorate; spiazzi almeno 25 sopra l'asfalto e distinti dal marciapiede;
  - §8.1: mappa e atlante rigenerati insieme;
  - §8.4: bordi chiusi.
- Controlli: `python3 tools/check_map.py maps/blackhat.tmj` → 7 errori, tutti attesi (`door` verso `house_bh_*` e `portal` verso `whitehat` e `malwaregroove`, mappe che non esistono ancora).
- Da fare / aperto: come nella voce precedente.

## 2026-12-10 – Mappa Black Hat: l'ARCADE si stacca dalle strisce pedonali
- Cosa:
  - L'edificio dell'ARCADE, a sinistra della piazza, si sposta di una colonna a destra: ora va da x 16 a 23, prima da 15 a 22.
  - Tra l'edificio e le strisce pedonali della strada nord (x 12-14, righe 28-29) resta una colonna di marciapiede (x 15).
  - I cabinati, gli sgabelli e il cestino della sala giochi all'aperto si spostano anch'essi di una colonna a destra, per lasciare posto all'edificio.
  - Atlante 3072 × 1824 (2130 tile).
- Perché: l'edificio confinava direttamente con le strisce pedonali, che finivano contro il muro invece che su un marciapiede.
- File: `tools/gen_blackhat_map.py`, `maps/blackhat.tmx`, `maps/blackhat.tmj`. L'atlante `assets/tilesets/blackhat_props.png` è rigenerato e fuori da Git: **va aggiornato nella cartella condivisa insieme alla mappa** (§8.1).
- Controlli: `python3 tools/check_map.py maps/blackhat.tmj` → 7 errori, tutti attesi (`door` verso `house_bh_*` e `portal` verso `whitehat` e `malwaregroove`).

## 2026-12-11 – Atlante della mappa Black Hat in Git
- Cosa:
  - `assets/tilesets/blackhat_props.png` (3072 × 1824, 2130 tile) entra in Git insieme alla mappa, aggiunto con `git add -f` perché il `.gitignore` esclude ancora `assets/`.
  - CLAUDE.md: nuova eccezione al §6.1 per gli atlanti generati dagli script di `tools/`, richiamata nella tabella del §2.2, al §8.1 e nella lista del §10. Gli altri file di `assets/` restano fuori da Git.
- Perché: mappa e atlante vanno insieme (§8.1). Con l'atlante nella stessa pull request, chi prova la mappa ha la versione giusta senza dipendere dalla cartella condivisa.
- Da verificare: la licenza di Cyberpunk City (§11) deve permettere di tenere in un repository le tile ritagliate dal pack.
- Controlli: l'atlante in Git è identico a quello rigenerato da `python3 tools/gen_blackhat_map.py --force` (stesso SHA-1).

## 2026-12-11 – Atlanti generati solo in Git
- Cosa: CLAUDE.md, eccezione del §6.1: gli atlanti generati dagli script non vanno più anche nella cartella condivisa. L'unica copia è quella in Git. Aggiornati di conseguenza il §2.2 (arrivano con `git pull`), il §3 (preparazione) e il §8.1.
- Perché: con due copie, una versione vecchia nella cartella condivisa copiata sopra `assets/` (§3, punto 3) sovrascriverebbe quella di Git e la mappa si vedrebbe sbagliata.

## 2026-12-11 – Regola del gruppo sugli atlanti e nuovo nome del registro
- Branch: `blackhat/pavimenti-profondita`
- Cosa:
  - Unito `main` nel branch. Il CLAUDE.md e il `.gitignore` sono quelli di `main` (PR #4 del gruppo, "Linee guida: gli atlanti delle mappe vanno in Git"). Le modifiche al CLAUDE.md delle due voci precedenti non ci sono più: le sostituisce la regola del gruppo.
  - Regola in vigore (§6.1, §8.1): gli atlanti delle mappe vanno in Git insieme alla mappa, con un normale `git add` (il `.gitignore` ammette `assets/tilesets/*.png`), e **anche** nella cartella condivisa.
  - Questo registro si chiama ora `STORY_BLACKHAT.md` (prima `STORY.md`).
- Perché: allineare la pull request alle linee guida approvate dal gruppo; un nome che dice a quale villaggio si riferisce il registro.
- File: `STORY_BLACKHAT.md` (rinominato), `CLAUDE.md` e `.gitignore` (da `main`).
- Da fare / aperto:
  - Caricare `assets/tilesets/blackhat_props.png` anche nella cartella condivisa, come chiede il §6.1.
  - `STORY_BLACKHAT.md` non è nel `.vercelignore`: verrebbe pubblicato su Vercel (vedi la voce del 2026-12-06).

## 2026-12-11 – STORY_BLACKHAT.md escluso dalla pubblicazione
- Branch: `blackhat/vercelignore-story`
- Cosa: aggiunto `STORY_BLACKHAT.md` al `.vercelignore`. Il CLAUDE.md non cambia: la copia del `.vercelignore` nel §5 non ha questa riga.
- Perché: è un documento di lavoro come `CLAUDE.md` e `CREDITS.md`, e non deve essere pubblicato su Vercel (punto aperto dalla voce del 2026-12-06).
- File: `.vercelignore`, `STORY_BLACKHAT.md`.
- Regole applicate: §5 (il `.vercelignore` esclude documenti e strumenti), §9 (`vercel deploy --dry` non deve elencare documenti).
- Da fare / aperto: l'atlante nella cartella condivisa (§6.1) resta in sospeso per scelta.

## 2026-12-22 – Attività bh_sqli: specifica e livello 1 giocabile
- Branch: `claude/project-thread-86mz5r`
- Cosa:
  - `docs/blackhat_sqli.md`: specifica dell'attività SQL injection in 4 livelli. I primi tre seguono le fasi osserva, attacca, correggi, riprova; il quarto è una revisione di sola difesa.
  - `game/src/minigames/bh_sqli/`: livello 1 (accesso) giocabile, in italiano e inglese, con test e manuale. Stesso stile di `bh_ssh`.
- Perché: richiesta di un minigioco che spieghi la SQL injection con una parte di attacco e una di difesa, dalle query semplici a quelle parametrizzate, usando SQL come linguaggio.
- File: `docs/blackhat_sqli.md`, `game/src/minigames/bh_sqli/*` (nuovi), `docs/STORY_BLACKHAT.md`.
- Regole applicate: guida dei minigiochi §1–§6; §6.7 (nessuna digitazione), §6.8 (attacchi simulati, colore sempre con etichetta).
- Controlli: `node --test` → 15 su 15; prove della guida §5 in Chromium a 1280 × 720 e 844 × 390, tutte superate per il livello 1. Mappe non toccate.
- Da fare / aperto:
  - livelli 2, 3 e 4; fino ad allora l'attività non va integrata;
  - il terminale è all'esterno di DATA: proposta di spostarlo nell'interno `house_bh_sqli`, ancora da creare;
  - nome dell'NPC Iris da confermare; prova su uno smartphone vero.

## 2026-12-22 – Attività bh_sqli: seconda versione del livello 1
- Branch: `claude/project-thread-86mz5r`
- Cosa:
  - schermata rifatta: richiesta fissa e grande in alto, tre riquadri da sinistra a destra (sito, query, database), esito dell'ultima mossa in una riga separata in fondo;
  - mini lezione di SQL in 4 passi da giocare, prima del livello 1;
  - attacco diviso in 4 passi, ognuno con una sola richiesta;
  - tabella `users` sempre in vista, con ogni condizione vera o falsa riga per riga;
  - spiegazione al tocco per ogni pezzo della query;
  - richieste riscritte: una sola azione, verbo all'inizio. Il tutorial non cambia.
- Perché: nella prova di claudio la domanda spariva al primo clic, i riquadri non convincevano e l'attacco non era intuitivo per chi non conosce SQL.
- File: `game/src/minigames/bh_sqli/*`, `docs/blackhat_sqli.md` (§3–6, §11, §12), `docs/STORY_BLACKHAT.md`.
- Regole applicate: guida dei minigiochi §1–§6 (tutorial di 3 schermate, pulsanti di almeno 44 px); §6.7, §6.8.
- Controlli: `node --test` → 16 su 16; prove della guida §5 in Chromium a 1280 × 720 e 844 × 390, italiano e inglese. Mappe non toccate.
- Da fare / aperto: livelli 2–4 con guida che diminuisce; prova su uno smartphone vero; i punti della voce precedente.

## 2026-12-22 – Attività bh_sqli: clic più pronti
- Branch: `claude/project-thread-86mz5r`
- Cosa: durante il gioco i clic non si ignorano più per 300 ms dopo ogni passo. Il doppio clic e l'Invio tenuto premuto valgono comunque una volta sola; ripetere la stessa scelta sbagliata non conta come nuovo errore.
- Perché: claudio trovava il gioco lento. Il disegno di ogni passo richiede pochi millisecondi; i clic veloci invece andavano persi.
- File: `game/src/minigames/bh_sqli/` (`index.js`, `logic.js`, `logic.test.js`, `MANUALE.md`), `docs/STORY_BLACKHAT.md`.
- Regole applicate: guida dei minigiochi §5, prova 9 (clic veloci).
- Controlli: `node --test` → 16 su 16; prove in Chromium a 1280 × 720 e 844 × 390.
- Da fare / aperto: come nella voce precedente.

## 2026-12-22 – Attività bh_sqli: livelli 2, 3 e 4, prova senza guida, Iris
- Branch: `claude/project-thread-86mz5r`
- Cosa:
  - prova senza guida alla fine del livello 1: stessa falla su un'altra pagina, con tutte le tessere insieme;
  - Iris interviene nei momenti chiave, tra un livello e l'altro e nel rapporto finale;
  - livello 2 (catalogo, `UNION`), livello 3 (pagina che risponde solo sì o no), livello 4 (revisione di cinque pagine);
  - riepilogo tra i livelli e rapporto finale; tolta la frase "Questa è una bozza";
  - chi ha già completato l'attività sceglie il livello da cui ripartire.
- Perché: claudio ha approvato la prova senza guida e gli interventi di Iris, e ha chiesto di continuare con il resto.
- File: `game/src/minigames/bh_sqli/*` (nuovi `state.js` e `levels.js`), `docs/blackhat_sqli.md`, `docs/STORY_BLACKHAT.md`.
- Regole applicate: guida dei minigiochi §1–§6; §6.3 (logica senza DOM), §6.7, §6.8.
- Differenze dalla specifica precedente, ora aggiornata: nel livello 2 le tessere si compongono liberamente invece che in tre caselle; nel livello 3 non c'è la domanda iniziale senza risposta sbagliata; nel livello 4 una scheda sbagliata si riprova subito invece di tornare in fondo.
- Controlli: `node --test` → 26 su 26; 1302 query confrontate con SQLite, nessuna differenza; prove della guida §5 in Chromium a 1280 × 720 e 844 × 390, italiano e inglese. Mappe non toccate.
- Da fare / aperto: prova su uno smartphone vero e con chi non conosce SQL; interno `house_bh_sqli` e posizione del terminale; nome di Iris; salvataggio dei livelli superati (richiesta al motore).

## 2026-12-22 – Attività bh_sqli: revisione esterna, fase 1 (incoerenze e correttezza)
- Branch: `claude/project-thread-86mz5r`
- Cosa:
  - punteggio per livello; il rapporto mostra solo i livelli giocati;
  - livello 3: con il solo limite l'attacco si ferma alla quinta richiesta senza trovare il codice; la replica ha sempre 5 richieste; Iris collega la tabella `safe` ai permessi minimi;
  - livello 1: l'attacco ripartito si vede nel riquadro del database; dopo "bind" riparte da solo; virgoletta singola spiegata correttamente; anteprima al posto delle righe verdi quando la query non è valida; colonna `password` nascosta; l'attacco fa entrare come marta;
  - tessere: limite a 4 in "solo" e a 5 in "union"; `A10' OR 1=1 --` e `Mappe' UNION SELECT name, email FROM staff --` riescono;
  - livello 2: Iris dice che lo schema lo fornisce lei per il test.
- Perché: modifiche chieste da claudio dopo la prova di un revisore esterno.
- File: `game/src/minigames/bh_sqli/*`, `docs/blackhat_sqli.md`, `docs/STORY_BLACKHAT.md`.
- Scelte non scritte nella richiesta:
  - con il solo limite l'attacco riparte da zero dimezzando, perché con le domande del giocatore un codice fortunato uscirebbe prima dell'allarme;
  - "Campo più corto" passa da 15 a 20 caratteri: con 4 tessere un attacco valido arriva a 19;
  - la virgoletta da sola ha l'etichetta DATO finché il testo non è chiuso;
  - accettato anche `' UNION SELECT name, email FROM staff Mappe --`: per un database vero `Mappe` è un alias;
  - su smartphone la tabella con tre condizioni mostra solo ✓ e ✗, senza "vero" e "falso", per fare posto alla nuova colonna.
- Controlli: `node --test` → 30 su 30; 4184 query confrontate con SQLite, nessuna differenza; in Chromium partita perfetta e partita con ogni errore in italiano e inglese, partenza da ogni livello, codici 21 e 73, solo tastiera, clic veloci, 1280 × 720 e 844 × 390. Mappe non toccate.
- Da fare / aperto: fasi 2, 3 e 4 della revisione; fino alla fase 2 il passo "block" ripete l'attacco già ripartito dopo "bind".

## 2026-12-22 – Attività bh_sqli: revisione esterna, fase 2 (ritmo e gioco)
- Branch: `claude/project-thread-86mz5r`
- Cosa:
  - cinque livelli e 30 passi: la lezione diventa il livello 1, "Impara SQL", con un riepilogo; tolto il passo che ripeteva l'attacco sulla pagina di accesso; nel catalogo e nella pagina muta attacco ripetuto e uso normale sono un solo passo, con due esiti in sequenza;
  - pagina muta: la prima domanda si compone con le tessere, le altre si scrivono da sole; il numero si sceglie con un cursore da 1 a 99, con −1 e +1;
  - difese: "Blocca le virgolette" (ferma l'attacco ma esclude D'Angelo) al posto di "Password più lunghe"; "Controllo nella pagina" al posto di "Codice da scrivere due volte"; con il filtro si vede la ricerca "Union Jack" rifiutata;
  - revisione: ogni consiglio mostra la sua conseguenza nel riquadro del database;
  - le scelte si mescolano all'inizio di ogni passo.
- Perché: modifiche chieste da claudio dopo la prova di un revisore esterno; "Controllo nella pagina" approvato da claudio.
- File: `game/src/minigames/bh_sqli/*`, `docs/blackhat_sqli.md`, `docs/STORY_BLACKHAT.md`.
- Scelte non scritte nella richiesta:
  - la lezione non ha punteggio né soluzione a pagamento (anticipa in parte il punto 21): non ha errori che contano, quindi varrebbe sempre 100;
  - nella revisione le quattro risposte restano nello stesso ordine, perché sono un menu che si ripete per cinque schede; la giusta è già in posti diversi. Si mescolano invece anche le difese a coppie;
  - la prima domanda composta conta tra le 8; con la strategia migliore ne bastano ancora 7;
  - la fase "Riprova" si chiama "Verifica".
- Controlli: `node --test` → 37 su 37; 4700 query confrontate con SQLite, nessuna differenza; in Chromium partita perfetta e partita con ogni errore in italiano e inglese, partenza da ogni livello, codici 21 e 73, solo tastiera, cursore trascinato con il mouse, clic veloci, 1280 × 720 e 844 × 390. Mappe non toccate.
- Da fare / aperto: fasi 3 e 4 della revisione; a 844 × 390 il passo con la prima domanda si scorre come "union" (fase 4); cursore da provare con il dito su un telefono vero.

## 2026-12-15 – Minigioco SSH (`bh_ssh`), prima bozza giocabile
- Branch: `blackhat/bh_ssh` (LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §2)
- Cosa:
  - Nuova attività `bh_ssh` in `game/src/minigames/bh_ssh/`, costruita dal modello della guida: terminale simulato con 8 obiettivi (`nmap` per trovare il server, banner SSH con l'utente, tentativo a mano, wordlist con gli indizi, `hydra`, accesso e lettura di `segreto.txt`), `help` che cambia con l'obiettivo, Suggerimento a due livelli, punteggio, comandi rapidi per il touch, esito con le difese.
  - Specifica di claudio copiata in `docs/blackhat_ssh.md` (dal file `spec-bh-ssh.md`).
- Perché: primo minigioco del villaggio Black Hat, scelto da claudio.
- File: `game/src/minigames/bh_ssh/` (`index.js`, `logic.js`, `logic.test.js`, `data.js`, `texts.js`, `style.css`, `prova.html` non modificata, `MANUALE.md`), `docs/blackhat_ssh.md`, `STORY_BLACKHAT.md`.
- Regole applicate: guida dei minigiochi §1 (tutto nella cartella dell'attività, niente rete, niente salvataggi, CSS con `#mg-bh_ssh`), §3 (contratto `play`), §6 (manuale); CLAUDE.md §6.4 (testi IT/EN), §6.7 (pulsanti ≥ 44 px, touch), §6.8 (attacchi simulati, nomi inventati, password mai salvate né mostrate), RNF-7.2 (copertura).
- Differenze dalla specifica (dettagli nel §8 del manuale): logica e finestra nella cartella dell'attività invece di `src/logic/` e `index.html`, come vuole la guida; salvataggio ed Enciclopedia al motore.
- Controlli: `node --test "game/src/minigames/bh_ssh/*.test.js"` → 24/24, copertura di `logic.js` righe 100%, rami 97%; prove 1–9 della guida con Playwright (Chromium), tutti i controlli di `prova.html` ✓; `python3 tools/check_map.py` → invariato (mancano gli interni `house_bh_*`, già noto).
- Da fare / aperto:
  - Prova su uno smartphone vero e rifiniture dei contenuti.
  - Interno `house_bh_ssh` con l'oggetto `activity`.
  - La guida (§7) vuole nella PR solo i file della cartella: qui ci sono anche la specifica in `docs/` e questo registro, da decidere con il gruppo se separarli.
  - Pull request verso `main` solo dopo l'ok di claudio.

## 2026-12-16 – Minigioco SSH (`bh_ssh`): nuova interfaccia
- Branch: `blackhat/bh_ssh`
- Cosa: rifatto il contorno del terminale, che resta uguale, sulle immagini di prova approvate da claudio:
  - postazione nella server farm: monitor con il terminale, rack con le spie ai lati, neon del villaggio;
  - pannello Missione: obiettivi con stato e barra di avanzamento, taccuino del bersaglio (rete, server, servizio, utente, password), suggerimento a due livelli;
  - barra dei pulsanti con i comandi e le scoperte, da inserire con un tocco;
  - intestazione con punteggio in tempo reale; avviso "Obiettivo completato";
  - su smartphone: barra dell'obiettivo e tendina *Missione*;
  - tutorial con disegni e l'istruttrice Byte; esito come "Rapporto del test di sicurezza".
  - Logica: nuove funzioni `notes` e `tokens` (con test: le scoperte non anticipano mai la risposta).
- Perché: claudio ha chiesto di rivedere tutta l'interfaccia intorno al terminale.
- File: `game/src/minigames/bh_ssh/` (`index.js`, `logic.js`, `logic.test.js`, `texts.js`, `style.css`, `MANUALE.md`), `STORY_BLACKHAT.md`.
- Regole applicate: guida dei minigiochi §1 (solo CSS e SVG, niente immagini dei pack, regole CSS con `#mg-bh_ssh`); CLAUDE.md §6.7 (pulsanti ≥ 44 px, touch), §6.8 (contrasto, nessun lampeggio, colore mai unico segnale: icone ✓ e 🔒).
- Controlli: test 26/26 (copertura di `logic.js` righe 100%); prove 1–9 di `prova.html` con Playwright a 1280 × 720 e 844 × 390, tutti i controlli ✓.
- Da fare / aperto: prova su uno smartphone vero; PR verso `main` solo dopo l'ok di claudio.

## 2026-12-16 – Minigioco SSH (`bh_ssh`): Port22 e Sally
- Branch: `blackhat/bh_ssh`
- Cosa: la server farm si chiama **Port22** (intestazione del minigioco: "Black Hat · Port22, server farm"); l'istruttrice del tutorial non è più Byte ma **Sally**, l'NPC che nel gioco avvia l'attività. Manuale aggiornato: per l'integrazione, `sign` "Port22 - Server farm" davanti all'edificio e NPC Sally (`story = true`, `gender = f`) accanto alla postazione.
- Perché: decisione di claudio, condivisa con il lavoro sugli interni degli edifici.
- File: `game/src/minigames/bh_ssh/texts.js`, `game/src/minigames/bh_ssh/MANUALE.md`, `STORY_BLACKHAT.md`.
- Regole applicate: CLAUDE.md §6.4 (testi in italiano e inglese), §8.3 (NPC della storia con `story` e `gender`; `sign` con `text`).
- Controlli: test 26/26.
- Da fare / aperto: il cartello e Sally nella mappa li aggiunge chi lavora agli interni (`house_bh_ssh`).

## 2026-12-16 – Interno della server farm (`house_bh_ssh`)
- Branch: `blackhat/interno-ssh` (da `main`)
- Cosa:
  - Nuovo generatore `tools/gen_blackhat_interiors.py` per gli interni del Black Hat, uno alla volta (`python3 tools/gen_blackhat_interiors.py ssh`). Riusa le funzioni di `gen_blackhat_map.py` (pack, autotile A2 e A4, ricolorazione) senza modificarlo. Ogni interno ha il suo atlante, così aggiungerne o rifinirne uno non sposta le tile degli altri.
  - Mappa `house_bh_ssh`, 14 × 11 tile:
    - proprietà `title` "Server farm", `village` blackhat, `charScale` 32, `viewHeight` 540;
    - livelli `floor`, `walls`, `furniture`, `above` e i quattro livelli di oggetti;
    - soffitto e parete alta 2 tile (pannelli tecnici con la fascia gialla e nera, `Auto-tile-A4-walls-3` blocco 2,1), con telecamere, tubi, un quadro e un neon ambra, il colore di SSH sulla mappa esterna;
    - pavimento in lamiera (`Tile_A2-3` blocco 3,1), corridoio freddo di griglie (blocco 2,0) e circuito davanti alla postazione (blocco 3,0);
    - fila di rack contro la parete con lo schermo della rete al centro; isola con rack e postazione con monitor e sedia; casse, torri PC, drone e cestino. I serbatoi di raffreddamento della prima versione sono stati tolti su richiesta di claudio ("nella stanza dei server non hanno senso") e sostituiti da due rack;
    - nei pezzi liberi la riga alta è nel livello `above` e blocca solo la base, così ci si passa dietro.
  - Oggetti:
    - `activity` `bh_ssh` alla base della postazione;
    - NPC **Sally** (nome scelto da claudio), responsabile della server farm: `story = true`, `gender f`, `sprite = npc_segnaposto` (provvisorio), quattro battute in italiano;
    - spawn `default` appena dentro l'ingresso;
    - `exit` `exit_bh_ssh` nel varco del muro sud → `blackhat`, spawn `from_house_bh_ssh` (già davanti alla porta `door_bh_ssh`).
  - Atlante `assets/tilesets/house_bh_ssh_props.png` (768 × 288, 89 tile), in Git con la mappa (§6.1). 11 rettangoli di collisione.
- Perché: primo interno del villaggio, per ospitare il minigioco `bh_ssh` (branch `blackhat/bh_ssh`, non toccato).
- File: `tools/gen_blackhat_interiors.py` (nuovo), `maps/house_bh_ssh.tmx`, `maps/house_bh_ssh.tmj`, `maps/tilesets/house_bh_ssh_props.tsx`, `assets/tilesets/house_bh_ssh_props.png` (generati), `STORY_BLACKHAT.md`.
- Regole applicate:
  - §7.3: solo pezzi di Cyberpunk City, nessun ingrandimento o riduzione (non serve l'approvazione del gruppo); pavimento e pareti ricolorati leggermente;
  - §7.4: atlante entro 4096 px;
  - §8.1: nome `house_` + luogo, mappa e atlante generati insieme, lo script non sovrascrive il `.tmx` senza `--force` (copia `.bak`); rigenerando, atlante e `.tmj` restano identici (stesso SHA-1);
  - §8.2, §8.3: livelli e tipi di oggetti ammessi, punti ai piedi per NPC e spawn;
  - §8.4: interno di 14 × 11 tile, di cui 12 × 7 calpestabili (il CLAUDE.md indica circa 12 × 9), `activity` su una postazione accanto all'NPC, `exit` che riporta davanti alla porta.
- Controlli: `python3 tools/check_map.py` → `house_bh_ssh.tmj: OK`; `blackhat.tmj` passa da 5 a 4 errori, tutti attesi (porte verso `house_bh_mitm`, `house_bh_dos`, `house_bh_sqli`, `house_bh_phishing`, che non esistono ancora). Controllo 3 saltato: `assets.config.js` non esiste ancora. Resa statica della stanza con un personaggio 32 × 64 di Modern Exteriors per le proporzioni: rack alti 2 tile, personaggio circa 1 tile.
- Da fare / aperto:
  - sprite definitivo di Sally (ora `npc_segnaposto`);
  - traduzione inglese del titolo e delle battute in `maptext.en.js`;
  - `house_bh_ssh` in `MAPS` e `house_bh_ssh_props` in `TILED_TILESETS` di `assets.config.js`;
  - la stanza (672 × 528 px) è più piccola della visuale a 540 (960 × 540): il motore deve centrarla, come per tutti gli interni di circa 12 × 9 tile;
  - prova nel gioco, quando il motore ci sarà: movimento, collisioni, avvio di `bh_ssh`, uscita;
  - il branch `blackhat/bh_ssh` aggiunge anche lui una voce in fondo a questo file: all'unione il conflitto si risolve tenendo entrambe le voci.

## 2026-12-16 – La server farm si chiama Port22
- Branch: `blackhat/interno-ssh`
- Cosa:
  - **Cartello davanti all'edificio:** nella mappa `blackhat`, a destra della porta della server farm, c'è un cartello del pack (`info_tall2`, in (63, 13)). Il suo oggetto `sign` si chiama `sign_port22`, ha il punto alla base del cartello e il testo "Port22 - Server farm".
  - **Cartello del villaggio:** ora dice "SSH alla server farm Port22".
  - **Interno `house_bh_ssh`:** il `title` diventa "Port22 - Server farm". La prima battuta di Sally ora è "Ciao, sono Sally e mi occupo di Port22, la server farm del quartiere."
  - **Generatore della mappa esterna:** scrive anche la proprietà `viewHeight` = 540. Era stata aggiunta a mano nel `.tmj` (PR #11) e senza questa riga una rigenerazione l'avrebbe persa. A parte questa proprietà, la mappa rigenerata era identica a quella su `main`, quindi non era stata rifinita in Tiled e si poteva rigenerare (§8.1).
  - L'atlante `blackhat_props.png` non cambia: le tile del cartello esistevano già.
- Perché: claudio ha scelto il nome Port22 per la server farm. Ha chiesto anche un cartello con il nome davanti all'edificio e ha stabilito che Sally è l'NPC che avvia il minigioco. Nel minigioco Sally prende il posto di Byte: lo cambia il branch `blackhat/bh_ssh`, non questo.
- File: `tools/gen_blackhat_map.py`, `maps/blackhat.tmx`, `maps/blackhat.tmj`, `tools/gen_blackhat_interiors.py`, `maps/house_bh_ssh.tmx`, `maps/house_bh_ssh.tmj`, `STORY_BLACKHAT.md`.
- Regole applicate:
  - §8.3: `sign` come punto alla base del cartello, con `id` e `text` in italiano;
  - §8.1: mappa e atlante rigenerati insieme, con `--force` (copia `.bak` non tenuta).
- Controlli: `python3 tools/check_map.py` → `house_bh_ssh.tmj: OK`; `blackhat.tmj` ha 4 errori, gli stessi di prima (gli interni che mancano). Il cartello blocca solo la sua base e non chiude nessun passaggio.
- Da fare / aperto: la traduzione inglese in `maptext.en.js` dovrà avere come chiavi i testi nuovi, cioè il cartello di Port22, il cartello del villaggio cambiato e la battuta di Sally (§6.4).

## 2026-12-23 – Interno del Data Bar (`house_bh_mitm`)
- Branch: `claude/project-thread-mwmhh6` (da `blackhat/interno-ssh` unito a `main`: il generatore degli interni non è ancora su `main`)
- Cosa:
  - Nuovo interno nel generatore `tools/gen_blackhat_interiors.py` (`python3 tools/gen_blackhat_interiors.py mitm`), con il suo atlante. La funzione `shell` accetta il foglio A4 delle pareti (`wall_sheet`, predefinito come prima): Port22 rigenerata resta identica.
  - Mappa `house_bh_mitm`, 14 × 11 tile, come Port22:
    - proprietà `title` "Data Bar", `village` blackhat, `charScale` 32, `viewHeight` 540;
    - parete alta 2 tile a circuito azzurro (`Auto-tile-A4-walls-2` blocco 2,2), il colore del MITM sulla mappa esterna, con neon azzurro, insegne al neon e due telecamere;
    - pavimento in legno scuro (`Tile_A2-3` blocco 4,2), lamiera scura dietro il bancone (blocco 0,1) e circuito attorno al tavolino dell'attività (blocco 3,0);
    - bancone con sgabelli e mensole delle bottiglie, chiuso dal frigo delle bibite; sopra il frigo il **router del locale**, sul muro;
    - divanetti con il tavolo di vetro (un cliente al portatile), due tavolini dei clienti con le sedie, una pianta, un cestino.
  - Oggetti:
    - `activity` `bh_mitm` alla base del tavolino con lo schermo olografico e il **telefono di prova** del bar, accanto al bancone;
    - NPC **Bruno**, gestore del Data Bar, in piedi al bancone: `story = true`, `gender m`, `sprite = npc_segnaposto` (provvisorio), quattro battute in italiano (l'ultima, concordata con il thread del minigioco, ricorda che si prova solo con il telefono di prova e con il collega Teo, mai con i clienti veri). Nome proposto dalla specifica del minigioco (`blackhat_mitm.md` §13), in attesa della conferma di claudio;
    - spawn `default` appena dentro l'ingresso;
    - `exit` `exit_bh_mitm` nel varco del muro sud → `blackhat`, spawn `from_house_bh_mitm` (già davanti alla porta `door_bh_mitm`).
  - Atlante `assets/tilesets/house_bh_mitm_props.png` (768 × 288, 91 tile), in Git con la mappa (§6.1). 13 rettangoli di collisione.
  - La mappa esterna non cambia: porta e spawn di ritorno c'erano già.
- Perché: interno per il minigioco `bh_mitm` (thread "Creare il minigioco man in the middle"): il Data Bar è il bar col Wi-Fi gratis della piazza, e l'attività parte dal telefono di prova sul tavolino.
- File: `tools/gen_blackhat_interiors.py`, `maps/house_bh_mitm.tmx`, `maps/house_bh_mitm.tmj`, `maps/tilesets/house_bh_mitm_props.tsx`, `assets/tilesets/house_bh_mitm_props.png` (generati), `docs/STORY_BLACKHAT.md`.
- Regole applicate:
  - §7.3: solo pezzi di Cyberpunk City, nessun ingrandimento o riduzione; pavimento e pareti ricolorati leggermente come in Port22;
  - §7.4: atlante entro 4096 px;
  - §8.1: nome `house_` + luogo, mappa e atlante generati insieme, il `.tmx` non si sovrascrive senza `--force`;
  - §8.2, §8.3: livelli e tipi di oggetti ammessi, punti ai piedi per NPC e spawn;
  - §8.4: `activity` su un tavolino accanto all'NPC, `exit` che riporta davanti alla porta.
- Controlli: `python3 tools/check_map.py` → `house_bh_mitm.tmj: OK`, `house_bh_ssh.tmj: OK`; `blackhat.tmj` passa da 4 a 3 errori, tutti attesi (`house_bh_phishing`, `house_bh_dos`, `house_bh_sqli` non esistono ancora). Controllo 3 saltato: `assets.config.js` non esiste ancora. `npm test` non eseguibile: `game/` non ha ancora il motore né `package.json`. Resa statica della stanza con un robot del pack al posto del personaggio, per le proporzioni.
- Da fare / aperto:
  - conferma del nome di Bruno e delle sue battute, da allineare con il minigioco; sprite definitivo (ora `npc_segnaposto`);
  - traduzione inglese del titolo e delle battute in `maptext.en.js`;
  - `house_bh_mitm` in `MAPS` e `house_bh_mitm_props` in `TILED_TILESETS` di `assets.config.js`;
  - prova nel gioco, quando il motore ci sarà;
  - il thread dell'interno SQL injection lavora sullo stesso generatore e sulla mappa esterna: chi unisce per secondo rigenera `blackhat` con il generatore unito invece di risolvere i conflitti a mano (§8.1).

## 2026-12-23 – Cartello del Data Bar
- Branch: `claude/project-thread-mwmhh6`
- Cosa: nella mappa `blackhat`, a destra della porta del Data Bar, un cartello del pack (`info_tall2`, in (26, 13)), come quello di Port22. Il suo oggetto `sign` si chiama `sign_databar`, ha il punto alla base del cartello e il testo "Data Bar - Wi-Fi gratis".
- Perché: stesso trattamento di Port22 per l'edificio del man in the middle; scelta da confermare con claudio, si toglie con due righe del generatore.
- File: `tools/gen_blackhat_map.py`, `maps/blackhat.tmx`, `maps/blackhat.tmj`, `docs/STORY_BLACKHAT.md`. L'atlante `blackhat_props.png` non cambia (stesso MD5): le tile del cartello esistevano già.
- Regole applicate: §8.3 (`sign` come punto alla base del cartello, `id` e `text` in italiano); §8.1 (mappa rigenerata con `--force`, atlante invariato).
- Controlli: `python3 tools/check_map.py` → `blackhat.tmj` con gli stessi 3 errori attesi (interni mancanti). Il cartello blocca solo la sua base, in mezzo al piazzale davanti al bar.
- Da fare / aperto: traduzione inglese del testo in `maptext.en.js` (§6.4). Il thread dell'interno SQL injection cambia anch'esso il generatore della mappa esterna: chi unisce per secondo rigenera `blackhat` (§8.1).

## 2026-12-23 – Man in the middle: storia iniziale e livello 1 giocabili
- Branch: `claude/project-thread-ue4t5x` (branch dedicato assegnato alla sessione di Claude Code)
- Cosa:
  - Nuova attività `bh_mitm` in `game/src/minigames/bh_mitm/`, con i file del modello della guida più `data.js` e `scene.js`.
  - Storia iniziale di Bruno (3 schermate, 11 momenti, animazione SVG di Lena, Marco e l'hacker), ripresa dalla prova approvata da claudio; saltabile se l'attività è già completata.
  - Livello 1 "La rete gemella": Osserva (rete collegata, scontrino), Attacca (nome, password, posizione della rete finta, Accendi), Correggi (due consigli su quattro, ognuno provabile da solo), Verifica (due esiti a 2 secondi). Telefono di Teo disegnato come un telefono vero (Wi-Fi, dettagli della rete, impostazioni rapide), percorso dei dati sotto i riquadri.
  - Fine provvisoria: dopo il livello 1 un riepilogo dice che i livelli 2–5 sono in costruzione, e l'attività risulta completata.
  - Specifica copiata in `docs/blackhat_mitm.md`, con lo stato aggiornato.
- Perché: richiesta di claudio di costruire il livello 1 dopo aver approvato la specifica e la storia iniziale.
- File: `game/src/minigames/bh_mitm/` (index.js, logic.js, logic.test.js, data.js, texts.js, scene.js, style.css, prova.html, MANUALE.md), `docs/blackhat_mitm.md`, `docs/STORY_BLACKHAT.md`.
- Regole applicate: `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md` (tutto nella cartella dell'attività, `play` e `prova.html` copiati dal modello, nessun file o richiesta esterna, nessun salvataggio, CSS con `#mg-bh_mitm`, testi IT/EN con le stesse chiavi, Esc ed Esci, pulsanti di 44 px, riduci movimento); CLAUDE.md §6.3 (logica senza DOM, con test), §6.4, §6.6, §6.8 (attacco simulato, marchi inventati, domini `.example`).
- Controlli: `node --test "game/src/minigames/bh_mitm/*.test.js"` → 15 test superati (copertura di `logic.js` 100% righe, 97% rami); prova nel browser con Playwright a 1280 × 720 e 844 × 390, in italiano e inglese, solo tastiera, Esc, Esci e riavvio, "già completata", clic veloci → controlli di `prova.html` tutti ✓. Nessuna mappa toccata: `check_map.py` non serve.
- Da fare / aperto: livelli 2–5; prova su uno smartphone vero; la voce dell'Enciclopedia parla anche dei livelli non ancora costruiti; "Teo" compare anche in `bh_sqli`; pull request verso `main` solo dopo la conferma di claudio.

## 2026-12-23 – Man in the middle: secondo e ultimo livello, attività completa
- Branch: `claude/project-thread-ue4t5x`
- Cosa:
  - L'attività `bh_mitm` passa da 5 a 2 livelli, per ridurre il tempo di gioco (scelta di claudio). Il livello 1 resta com'era.
  - Nuovo livello 2 "Cosa vede chi sta in mezzo" (il livello 3 della specifica, accorciato): Osserva (che cosa si sa di una visita in HTTPS), Attacca (tre tentativi falliti contro la banca, pacchetto in chiaro con la password del sito della tessera, conto della ricarica sostituito), Correggi (HTTPS sul sito del bar + non proseguire dopo un avviso), Verifica. Sul telefono: banca, pagina non caricata, avviso del certificato, avviso "sito non sicuro", sito della tessera.
  - Riepilogo tra i due livelli e riepilogo finale con i punteggi; tolta la scritta "in costruzione".
  - Nuova voce dell'Enciclopedia (58 parole in italiano, 53 in inglese) nel `MANUALE.md`; specifica aggiornata con la versione giocabile.
- Perché: richiesta di claudio di tenere un solo altro livello e chiudere l'attività.
- File: `game/src/minigames/bh_mitm/` (data.js, logic.js, logic.test.js, texts.js, index.js, style.css, MANUALE.md), `docs/blackhat_mitm.md`, `docs/STORY_BLACKHAT.md`.
- Regole applicate: come nella voce precedente (`LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md`, CLAUDE.md §6.3, §6.4, §6.6, §6.8: siti e conti inventati, domini `.example`, password di prova inventata e mai salvata).
- Controlli: `node --test "game/src/minigames/bh_mitm/*.test.js"` → 21 test superati (copertura di `logic.js` 100% righe, 98% rami); Playwright a 1280 × 720 e 844 × 390, italiano e inglese, solo tastiera, Esc, Esci e riavvio, clic veloci → COMPLETATA, controlli di `prova.html` tutti ✓.
- Da fare / aperto: prova su uno smartphone vero; chi esce durante il livello 2 riparte dal livello 1 (richiesta al motore nel manuale); pull request verso `main` solo dopo la conferma di claudio.

## 2026-12-23 – Man in the middle: sei miglioramenti dopo la revisione
- Branch: `claude/project-thread-ue4t5x`
- Cosa:
  - Previsioni prima di vedere: «che cosa farà il telefono?» prima di *Accendi*, «che cosa vede Teo?» prima di *Sostituisci*, e una previsione prima di ogni verifica. Gli errori tolgono 2 punti.
  - Opzioni sbagliate credibili: `DataBar_Guest`, `DataBar_0spiti` (zero al posto della O), la password dell'anno scorso `caffe2025`, «in macchina davanti alla vetrina», «dietro al bancone accanto al router»; ognuna con la sua spiegazione. Note dei passi meno suggeritive.
  - Fase Correggi: si spuntano due difese e si applicano; il pulsante *Prova −1* mostra una difesa da sola e costa 1 punto (una volta per difesa).
  - Prova finale di 3 situazioni nuove fuori dal bar (aeroporto, sito in HTTP, avviso del certificato in hotel), con spiegazione per ogni risposta; il resoconto finale riporta le risposte giuste al primo tentativo.
  - Storia iniziale più corta: da 11 a 8 momenti (tolta la risposta di Marco cambiata).
  - Riquadro 3 più vivo: nel livello 1 i telefoni collegati al router del bar e alla rete finta; nel livello 2 «Che cosa ottieni» (password della banca, password della tessera, 10 € della ricarica). Nell'Osserva del livello 2 si aggiunge «L'indirizzo del telefono di Teo».
- Perché: claudio ha chiesto un parere esterno critico e poi di applicare tutte e sei le proposte (imparare prevedendo, scelte meno ovvie, correzione meno a tentativi, verifica finale, meno lettura all'inizio, riquadro 3 più utile).
- File: `game/src/minigames/bh_mitm/` (data.js, logic.js, logic.test.js, texts.js, index.js, style.css, MANUALE.md), `docs/blackhat_mitm.md`, `docs/STORY_BLACKHAT.md`.
- Regole applicate: `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md` (tutto nella cartella dell'attività, testi IT/EN con le stesse chiavi, nessun testo nel codice, CSS con `#mg-bh_mitm`, pulsanti di 44 px, Tab ed Esc); CLAUDE.md §6.3 (nuova logica con test), §6.6, §6.8 (situazioni e siti inventati).
- Controlli: `node --test "game/src/minigames/bh_mitm/*.test.js"` → 25 test superati (copertura di `logic.js` 100% righe, 98,6% rami); Playwright a 1280 × 720 e 844 × 390, italiano e inglese, solo tastiera (con un *Prova −1*), Esc, Esci e riavvio, clic veloci → COMPLETATA, controlli di `prova.html` tutti ✓, nessun errore in console.
- Da fare / aperto: provare con qualche compagno se previsioni e prova finale sono chiare; prova su uno smartphone vero; pull request verso `main` solo dopo la conferma di claudio.

## 2026-12-23 – Man in the middle: conto di prova DATABAR-07
- Branch: `claude/project-thread-ue4t5x`
- Cosa: il conto di prova su cui finisce la ricarica passa da `TU-666` a `DATABAR-07`, quasi uguale al conto vero del bar (`DATABAR-01`). Aggiornati la spiegazione del passo, il manuale e la specifica. Portate nel branch le novità di `main` (Malware Groove, `bh_phishing`): nessuna tocca `bh_mitm`.
- Perché: scelta di claudio. Un codice che sembra quello giusto insegna a controllare le cifre, come `DataBar_0spiti`; `TU-666` sembrava subito sospetto.
- File: `game/src/minigames/bh_mitm/` (data.js, texts.js, MANUALE.md), `docs/blackhat_mitm.md`, `docs/STORY_BLACKHAT.md`.
- Regole applicate: CLAUDE.md §6.4 (testo IT/EN), §6.8 (conti inventati).
- Controlli: 25 test superati; Playwright a 1280 × 720 (IT) e 844 × 390 (EN) → COMPLETATA, nessun errore.
- Da fare / aperto: pull request verso `main` solo dopo la conferma di claudio.

## 2026-12-23 – PR del Data Bar allineata alla PR del minigioco
- Branch: `claude/project-thread-mwmhh6`
- Cosa: unito nel branch dell'interno il branch del minigioco `bh_mitm` (`claude/project-thread-ue4t5x`, PR #27). Il solo conflitto era in questo file: tenute tutte le voci, prima quelle degli interni, poi quelle del minigioco.
- Perché: richiesta di claudio di allineare le due PR invece di aspettare l'unione della #27.
- File: `docs/STORY_BLACKHAT.md` (e i file della #27, che arrivano con l'unione).
- Regole applicate: §4 (unione invece di riscrivere la storia del branch).
- Controlli: `python3 tools/check_map.py` → come prima; `node --test` sui test di `bh_mitm` → superati.

## 2026-12-23 – Interno della banca dati Data (`house_bh_sqli`)
- Branch: `claude/project-thread-f6gw8n` (da `blackhat/interno-ssh` unito a `main`, perché il generatore degli interni non è ancora su `main`)
- Cosa:
  - **Generatore degli interni** `tools/gen_blackhat_interiors.py`: nuova funzione `interior_sqli` (`python3 tools/gen_blackhat_interiors.py sqli`), con i suoi pezzi in `PIECES` e la voce `sqli` in `INTERIORS`, ora scritto una voce per riga. `shell()` e `paint_floor()` accettano anche il foglio delle pareti e la ricolorazione; con i valori predefiniti l'interno SSH rigenerato resta identico (stesso SHA-1). La stanza può scrivere anche oggetti `terminal`.
  - **Mappa `house_bh_sqli`**, 14 × 11 tile, come Port22:
    - proprietà `title` "Data - Banca dati", `village` blackhat, `charScale` 32, `viewHeight` 540;
    - parete a circuiti (`Auto-tile-A4-walls-2` blocco 2,2) ricolorata verso il viola, il colore di SQLi sulla mappa esterna, con due neon viola e le telecamere;
    - pavimento a pannelli chiari (`Tile_A2-3` blocco 7,0), corridoio in lamiera davanti all'archivio (blocco 3,1) e circuito viola davanti al terminale (blocco 3,0, con la stessa ricolorazione dello spiazzo esterno);
    - archivio contro la parete: armadi con i cassetti e armadi con schermo, due piante e uno schermo grande con le tabelle al centro;
    - al centro la scrivania con gli ologrammi viola, che è il terminale di `bh_sqli`; a sinistra una scrivania con i grafici e una sedia; a destra un leggio con schermo, l'ologramma di un blocco di dati e l'ologramma del logo (inventato) di Boreale Archivi; stampante, cestino e una pianta vicino all'uscita. Niente rack e niente serbatoi: la stanza è un archivio, non una seconda server farm.
  - **Oggetti dell'interno:**
    - `terminal` (`id = terminal`) alla base della scrivania: `bh_sqli` parte da qui (guida dei minigiochi, §8 punto 4);
    - NPC **Iris**, responsabile dei dati di Boreale Archivi (nome dalla specifica, da confermare): `story = true`, `gender f`, `sprite = npc_segnaposto` (provvisorio), quattro battute in italiano che riprendono il tutorial della specifica (autorizzazione, solo `prova.boreale.example`, dati finti, tutto simulato);
    - spawn `default` appena dentro l'ingresso;
    - `exit` `exit_bh_sqli` nel varco del muro sud → `blackhat`, spawn `from_house_bh_sqli` (già davanti alla porta `door_bh_sqli`).
  - **Mappa esterna** (`tools/gen_blackhat_map.py`, rigenerata):
    - il terminale accanto alla porta di Data e il suo oggetto `terminal` sono tolti: il terminale ora è nell'interno, come propone la specifica `blackhat_sqli.md` (§13, punto 1);
    - al suo posto c'è un cartello col nome dell'edificio, come per Port22: pezzo `info_tall2` in (67, 33), oggetto `sign` `sign_data` con il testo "Data - Banca dati";
    - il cartello del villaggio non cambia ("SQL injection al terminale di Data" resta vero).
    - Cambiano solo 4 celle (decor e above in (67–68, 33–34)) e le tile corrispondenti dell'atlante `blackhat_props.png`, che resta 3072 × 1824 con 2130 tile: le altre posizioni non si spostano.
  - Atlante `assets/tilesets/house_bh_sqli_props.png` (768 × 240, 74 tile), in Git con la mappa (§6.1). 10 rettangoli di collisione.
- Perché: claudio ha chiesto l'interno dell'edificio della SQL injection; ambientazione e personaggio vengono dalla specifica del minigioco.
- File: `tools/gen_blackhat_interiors.py`, `tools/gen_blackhat_map.py`, `maps/house_bh_sqli.tmx`, `maps/house_bh_sqli.tmj`, `maps/tilesets/house_bh_sqli_props.tsx`, `assets/tilesets/house_bh_sqli_props.png`, `maps/blackhat.tmx`, `maps/blackhat.tmj`, `assets/tilesets/blackhat_props.png` (generati), `docs/STORY_BLACKHAT.md`.
- Regole applicate:
  - §7.3: solo pezzi di Cyberpunk City, nessun ingrandimento o riduzione (non serve l'approvazione del gruppo); pareti e pavimenti ricolorati (regola 4);
  - §7.4: atlante entro 4096 px;
  - §8.1: mappa e atlante generati insieme; rigenerando, atlante e `.tmj` restano identici (stesso SHA-1); la mappa esterna non era rifinita in Tiled, quindi si rigenera con `--force` (copia `.bak` non tenuta);
  - §8.2, §8.3: livelli e tipi di oggetti ammessi (`terminal` nel livello `interactive`, `sign` come punto alla base del cartello);
  - §8.4: `terminal` su una scrivania accanto all'NPC, `exit` che riporta davanti alla porta.
- Controlli: `python3 tools/check_map.py` → `house_bh_sqli.tmj: OK`, `house_bh_ssh.tmj: OK`; `blackhat.tmj` passa da 4 a 3 errori, tutti attesi (porte verso `house_bh_phishing`, `house_bh_mitm`, `house_bh_dos`, che non esistono ancora). Controllo 3 saltato: `assets.config.js` non esiste ancora. `npm test` non eseguibile: su `main` `game/` contiene solo `src/minigames/`, senza `package.json`. Resa statica della stanza per le proporzioni (anteprima nella cartella del progetto).
- Da fare / aperto:
  - nome di Iris da confermare (specifica, §13 punto 2) e sprite definitivo (ora `npc_segnaposto`);
  - traduzione inglese in `maptext.en.js`: titolo "Data - Banca dati", battute di Iris, cartello `sign_data` (§6.4);
  - `house_bh_sqli` in `MAPS` e `house_bh_sqli_props` in `TILED_TILESETS` di `assets.config.js`;
  - il §1 del CLAUDE.md dice "SQL injection (oggetto `terminal`)" senza dire dove: non serve cambiarlo, ma il gruppo deve sapere che il terminale non è più sulla mappa esterna;
  - il thread dell'interno MITM modifica lo stesso generatore e forse la mappa esterna: chi unisce per secondo risolve i conflitti del generatore (voci separate in `PIECES`, `INTERIORS` e in questo file) e rigenera `blackhat` con il generatore unito, invece di unire a mano le mappe (§8.1);
  - prova nel gioco, quando il motore ci sarà: movimento, collisioni, avvio di `bh_sqli` dal terminale, uscita.

## 2026-12-23 – Data, versione 2: interno rifatto da capo
- Branch: `claude/project-thread-f6gw8n`
- Cosa: `interior_sqli` riscritta. Restano solo gli oggetti (`terminal`, Iris con le stesse battute, `default`, `exit_bh_sqli`), il titolo e il cartello esterno della voce precedente.
  - **Stanza 18 × 12 tile** (prima 14 × 11), con l'uscita nell'angolo in basso a sinistra (x 2–3) invece che al centro.
  - **Stile opposto a Port22:** chiaro e ordinato come l'atrio di una banca. Pareti bianche imbottite (`Auto-tile-A4-walls-3` blocco 5,0) con una leggera tinta lavanda, pavimento a scacchi (`Tile_A2-3` blocco 6,3) ricolorato in lavanda e viola, insegna DATA sulla parete (la parte alta della vetrina esterna, `tile-B-02` col 4, riga 4), due neon viola e le telecamere.
  - **Caveau dell'archivio:** lungo la parete, a sinistra e a destra, armadi con cassetti e con schermo, su un pavimento di lamiera scura, dietro due parapetti di vetro (`tile-B-06`) con una pianta ciascuno.
  - **Al centro, contro la parete:** la piattaforma con l'ologramma di una scheda utente (`tile-B-04`, 4 × 4), il cuore della banca dati. Richiama la tabella `users` del minigioco.
  - **Atrio:** corridoio di lastre davanti al caveau; vicino all'ingresso, su un circuito viola, il leggio con schermo, la scrivania con gli ologrammi viola (il terminale di `bh_sqli`), Iris e una colonnina luminosa; al centro il bancone di vetro dell'accoglienza; a destra il salottino d'attesa con divanetti e tavolino di vetro.
  - `Room.put()` ha il parametro `base_h`: quante righe in basso del pezzo bloccano (predefinito 1, come prima). Lo usano l'ologramma e il salottino, che bloccano 3 righe. L'interno SSH rigenerato resta identico.
  - Atlante `house_bh_sqli_props.png` 768 × 384 (117 tile), 14 rettangoli di collisione.
- Perché: claudio ha trovato la prima versione troppo simile all'interno SSH e ha chiesto di stravolgerla.
- File: `tools/gen_blackhat_interiors.py`, `maps/house_bh_sqli.tmx`, `maps/house_bh_sqli.tmj`, `maps/tilesets/house_bh_sqli_props.tsx`, `assets/tilesets/house_bh_sqli_props.png`, `docs/STORY_BLACKHAT.md`.
- Regole applicate: come nella voce precedente (§7.3 solo Cyberpunk City senza ingrandimenti, ricolorazioni con la regola 4; §7.4; §8.1 mappa e atlante insieme, rigenerazione identica; §8.2–8.4).
- Controlli: `python3 tools/check_map.py` → `house_bh_sqli.tmj: OK`, `house_bh_ssh.tmj: OK`, `blackhat.tmj` con i 3 errori attesi. La stanza (864 × 576 px) è un po' più alta della visuale a 540: la camera scorre di mezza tile in verticale.
- Da fare / aperto: come nella voce precedente.

## 2026-12-23 – PR del Data Bar allineata a `main` dopo l'interno di Data
- Branch: `claude/project-thread-mwmhh6`
- Cosa: unito `main`, che nel frattempo ha ricevuto la #27 (minigioco `bh_mitm`) e la #28 (interno di Data, `house_bh_sqli`, con Port22).
  - `tools/gen_blackhat_interiors.py`: tenute la `shell()` di `main`, con `wall_sheet` e i toni, e `put()` con `base_h`; aggiunti `interior_mitm`, i suoi pezzi (tolto il doppione di `plant_blue`, uguale) e la sua voce in `INTERIORS`, una per riga.
  - `tools/gen_blackhat_map.py`: tenuti tutti e due i cartelli, `sign_databar` e `sign_data`.
  - `maps/blackhat.tmx` e `.tmj` rigenerati con il generatore unito, invece di risolvere a mano i conflitti della mappa (§8.1).
- Perché: la #28 è stata unita prima di questa PR.
- File: `tools/gen_blackhat_interiors.py`, `tools/gen_blackhat_map.py`, `maps/blackhat.tmx`, `maps/blackhat.tmj`, `docs/STORY_BLACKHAT.md`.
- Regole applicate: §4 (unione, nessuna riscrittura della storia del branch), §8.1 (mappa rigenerata, atlante invariato).
- Controlli: rigenerati tutti gli interni e la mappa esterna. `house_bh_ssh`, `house_bh_sqli` e i loro atlanti sono identici a `main`, come `blackhat_props.png`; `house_bh_mitm` è identico a prima. `blackhat.tmj` differisce da `main` solo per il cartello del Data Bar. `python3 tools/check_map.py` → interni OK; `blackhat.tmj` con 2 errori attesi (`house_bh_phishing`, `house_bh_dos`). 25 test di `bh_mitm` superati.
- Registro: in `main` mancavano le voci di Port22 e dell'interno di Data, perse nell'unione della #28. Qui restano quelle di Port22 e del Data Bar, e quelle di Data sono riprese così com'erano nel suo branch (commit `de5152c`).

## 2026-12-23 – Attività bh_sqli: percorso più corto, da 30 a 20 passi
- Branch: `claude/project-thread-86mz5r`, con `main` unito (tenute tutte le voci di questo file).
- Cosa:
  - tolti il primo passo della lezione (un solo pulsante; `SELECT` e `FROM` si spiegano nella nota del secondo), la prova senza guida sui pacchi con la sua difesa, e due pagine della revisione (recupero account e rapporto mensile);
  - la pagina muta diventa un livello **extra**: è fuori dal percorso, la sceglie chi ha già completato l'attività e il rapporto finale la ricorda;
  - i livelli del percorso sono 4: Impara SQL, La porta, Il catalogo, La revisione; riepiloghi, rapporto e testi aggiornati;
  - come si usano le tessere libere ora è spiegato nel catalogo;
  - voce dell'Enciclopedia: tolto il controllo delle richieste, che non è più nel percorso.
- Perché: claudio ha chiesto di ridurre il tempo di gioco e ha approvato questa versione. Le parti tolte ripetevano la porta o erano le più lunghe.
- File: `game/src/minigames/bh_sqli/*`, `docs/blackhat_sqli.md`, `docs/STORY_BLACKHAT.md`.
- Conseguenza: "Controllo nella pagina", approvata nella fase 2, era una difesa della prova sui pacchi e non c'è più.
- Durata: le parole da leggere nel percorso passano da circa 2540 a circa 1760 (−31%); stima 10–12 minuti, da misurare.
- Controlli: `node --test` → 36 su 36; 4178 query confrontate con SQLite, nessuna differenza; in Chromium percorso ed extra in italiano e inglese, partita perfetta e con ogni errore, partenza da ogni livello, codici 21 e 73, solo tastiera, clic veloci, 1280 × 720 e 844 × 390. Mappe non modificate.
- Da fare / aperto: fasi 3 e 4 della revisione esterna; prova su uno smartphone vero; durata misurata con chi non conosce SQL.

## 2026-12-23 – Interno del New Club (`house_bh_dos`) e cartello esterno
- Branch: `claude/project-thread-qvewfy` (branch dedicato assegnato alla sessione di Claude Code, da `main` dopo la #29)
- Cosa:
  - **Generatore degli interni** `tools/gen_blackhat_interiors.py`: nuova funzione `interior_dos` (`python3 tools/gen_blackhat_interiors.py dos`), con i suoi pezzi in `PIECES`, la voce `dos` in `INTERIORS` e la funzione `dance_floor()` per la pista. Port22, Data Bar e Data rigenerati restano identici (stesso SHA-1).
  - **Mappa `house_bh_dos`**, 20 × 11 tile, larga e bassa: con la visuale a 540 si vede tutta.
    - proprietà `title` "New Club", `village` blackhat, `charScale` 32, `viewHeight` 540;
    - stile diverso dagli altri tre interni: pareti di mattoni (`Auto-tile-A4-walls-2` blocco 5,1) scurite e tinte di magenta, il colore del DoS sulla mappa esterna; pavimento a pannelli scuri (`Tile_A2-3` blocco 6,0) tinto di rosa come il piazzale del club;
    - al centro la **pista da ballo** 6 × 4: le piastrelle bianche di `Tile_A2-2` (blocco 3,0) ricolorate una per una in magenta, azzurro e viola, in diagonale; quattro colonne luminose agli angoli;
    - contro la parete il **palco**: pedana del DJ con la consolle, due casse dell'impianto audio, i droni delle luci; sulla parete l'insegna NEW CLUB (la parte alta della vetrina esterna), neon e la scritta WELCOME;
    - a sinistra la **cabina tecnica**, su un grigliato, dietro una rete metallica con un varco: server dei biglietti, console del server, quadro elettrico e, sul muro, lo schermo con i grafici del traffico;
    - a destra la locandina olografica del concerto, il distributore delle bibite, un salottino; all'ingresso i tornelli dei biglietti (si attraversano) e il lettore dei biglietti; a sinistra una panca e una poltroncina.
  - **Oggetti dell'interno:**
    - `activity` `bh_dos` alla base della console, nella cabina tecnica;
    - NPC **Nadia**, gestrice del New Club, nella cabina accanto al server: `story = true`, `gender f`, `sprite = npc_segnaposto` (provvisorio). Le prime tre battute sono quelle proposte dal thread del minigioco (`blackhat_dos.md`), la quarta ricorda che è tutto simulato, come per Sally e Iris;
    - spawn `default` appena dentro l'ingresso;
    - `exit` `exit_bh_dos` nel varco del muro sud (x 15–16) → `blackhat`, spawn `from_house_bh_dos` (già davanti alla porta `door_bh_dos`).
  - Atlante `assets/tilesets/house_bh_dos_props.png` (768 × 336, 110 tile), in Git con la mappa (§6.1). 17 rettangoli di collisione.
  - **Mappa esterna** (`tools/gen_blackhat_map.py`, rigenerata): cartello del pack (`info_tall2`) in (46, 33), a **sinistra** della porta del New Club perché a destra c'è la coda; oggetto `sign` `sign_newclub` con il testo "New Club - Discoteca". Cambiano solo 2 celle (`decor` e `above` in (46, 33–34)); l'atlante `blackhat_props.png` resta identico (le tile esistevano già).
- Perché: claudio ha chiesto l'interno dell'edificio del DoS, ben diverso dagli altri interni; personaggio e punto di partenza concordati con il thread del minigioco "Creare il minigioco sul DoS".
- File: `tools/gen_blackhat_interiors.py`, `tools/gen_blackhat_map.py`, `maps/house_bh_dos.tmx`, `maps/house_bh_dos.tmj`, `maps/tilesets/house_bh_dos_props.tsx`, `assets/tilesets/house_bh_dos_props.png`, `maps/blackhat.tmx`, `maps/blackhat.tmj` (generati), `docs/STORY_BLACKHAT.md`.
- Regole applicate:
  - §7.3: solo pezzi di Cyberpunk City, nessun ingrandimento o riduzione (non serve l'approvazione del gruppo); pareti, pavimenti e piastrelle della pista solo ricolorati (regola 4);
  - §7.4: atlante entro 4096 px;
  - §8.1: nome `house_` + luogo, mappa e atlante generati insieme; la mappa esterna non è rifinita in Tiled e si rigenera con `--force` (copia `.bak` non tenuta);
  - §8.2, §8.3: livelli e tipi di oggetti ammessi, punti ai piedi per NPC e spawn, `sign` come punto alla base del cartello;
  - §8.4: `activity` su una console accanto all'NPC, `exit` che riporta davanti alla porta.
- Controlli: `python3 tools/check_map.py` → `house_bh_dos.tmj: OK`, gli altri interni OK; `blackhat.tmj` passa da 2 a 1 errore atteso (`house_bh_phishing` non esiste ancora). Controllo 3 saltato: `assets.config.js` non esiste ancora. `npm test` non eseguibile: `game/` non ha ancora `package.json`. Resa statica della stanza con un robot del pack al posto del personaggio, per le proporzioni (anteprima nella cartella del progetto).
- Da fare / aperto:
  - conferma di claudio su Nadia e sulle sue battute (in attesa anche nella specifica `blackhat_dos.md`); sprite definitivo (ora `npc_segnaposto`);
  - traduzione inglese in `maptext.en.js`: titolo "New Club", battute di Nadia, cartello `sign_newclub` (§6.4);
  - `house_bh_dos` in `MAPS` e `house_bh_dos_props` in `TILED_TILESETS` di `assets.config.js`;
  - prova nel gioco, quando il motore ci sarà: movimento, collisioni, tornelli, avvio di `bh_dos` dalla console, uscita.

## 2026-12-23 – Attività bh_sqli: rifacimento, passo 1, introduzione animata
- Branch: `claude/project-thread-86mz5r`, con `main` unito (tenute tutte le voci di questo file).
- Cosa:
  - piano di rifacimento approvato: una sola pagina e una sola missione, 8 passi in 2 parti al posto di 20 in 4 livelli, prova finale (specifica, §0);
  - introduzione animata al posto delle 3 schede del tutorial: Lena cerca «Mappe», qualcuno scrive un pezzo di domanda nella stessa casella, escono le email del personale; poi autorizzazione e missione;
  - ritratto di Iris disegnato, al posto del simbolo.
- Perché: claudio trova il minigioco dispersivo e poco chiaro; l'introduzione segue la strada di `bh_mitm`.
- File: `game/src/minigames/bh_sqli/` (nuovi `intro.js` e `scene.js`; `index.js`, `data.js`, `texts.js`, `style.css`, `MANUALE.md`), `docs/blackhat_sqli.md`, `docs/STORY_BLACKHAT.md`.
- Conseguenza: finché non c'è la parte 1, dopo l'introduzione si passano i livelli vecchi, che non corrispondono alla missione annunciata.
- Controlli: `node --test` → 36 su 36; in Chromium gli 8 momenti in italiano e inglese a 1280 × 720 e 844 × 390 (anche 1280 × 620, 740 × 360, 932 × 430 e 1920 × 1080 in italiano), solo tastiera, frecce veloci avanti e indietro, doppio clic, Esc, Esci, salto e riduci movimento. Mappe non modificate.
- Da fare / aperto: ok di claudio sull'introduzione, poi parte 1; prova su uno smartphone vero.

## 2026-12-23 – New Club: battute di Nadia per la dimostrazione del DoS
- Branch: `claude/project-thread-qvewfy` (ripartito da `main` dopo l'unione della #34)
- Cosa: in `interior_dos` cambiano solo le battute di Nadia. Il DoS non è più un minigioco ma una dimostrazione: il giocatore non fa un test di carico, guarda sulla console la ricostruzione di che cosa è successo al server del club. Nuove battute, proposte dal thread del DoS: "Benvenuto al New Club! Sono Nadia, la gestrice." | "L'ultima volta che ho aperto la vendita dei biglietti, il sito è caduto. Nessuno ha rubato niente, ma nessuno riusciva a comprare." | "Vuoi vedere che cosa è successo dentro il server? Ho ricostruito tutto sulla console, qui in cabina." | "È una ricostruzione: nessuna richiesta esce da questa cabina." Stanza, atlante, id `bh_dos`, posizione dell'`activity` e di Nadia non cambiano.
- Perché: claudio ha deciso che per il DoS basta una dimostrazione, sul modello del suo video.
- File: `tools/gen_blackhat_interiors.py`, `maps/house_bh_dos.tmx`, `maps/house_bh_dos.tmj` (rigenerati), `docs/STORY_BLACKHAT.md`.
- Regole applicate: §8.1 (mappa rigenerata dallo script, atlante identico), §8.3 (battute divise da `|`), §6.4 (testi della mappa in italiano).
- Controlli: `python3 tools/check_map.py maps/house_bh_dos.tmj` → OK; atlante `house_bh_dos_props.png` identico (stesso SHA-1).
- Da fare / aperto: conferma di claudio sulle battute; traduzione inglese in `maptext.en.js` con le nuove battute come chiavi (§6.4).

## 2026-12-23 – Minigioco SSH (`bh_ssh`): branch allineato a `main` e pull request
- Branch: `blackhat/bh_ssh`
- Cosa: unito `main` nel branch. Su `main` questo registro è stato spostato in `docs/STORY_BLACKHAT.md` (PR #17): le tre voci di `bh_ssh` (2026-12-15 e 2026-12-16) sono state portate qui, prima delle voci degli interni, senza toccare le altre. Aperta la pull request verso `main`, su richiesta di claudio.
- Perché: CLAUDE.md §4 (portare dentro le novità di `main` prima dell'unione) e §10.
- File: `docs/STORY_BLACKHAT.md`.
- Controlli: `node --test "game/src/minigames/bh_ssh/*.test.js"` → 26/26; `python3 tools/check_map.py` → vedi la pull request; il diff verso `main` tocca solo `game/src/minigames/bh_ssh/`, `docs/blackhat_ssh.md` e questo registro.
- Da fare / aperto: prova su uno smartphone vero; integrazione nel motore (manuale, §5).

## 2026-12-23 – Denial of Service: dimostrazione animata al posto del minigioco
- Branch: `claude/project-thread-lckwzy` (branch dedicato assegnato alla sessione di Claude Code)
- Cosa:
  - Nuova attività `bh_dos` in `game/src/minigames/bh_dos/`: una **dimostrazione animata di 2 minuti, senza parti da giocare**, con la stessa storia e gli stessi disegni del video "Denial of service" di claudio. Marco compra il biglietto per DJ Lena, arriva l'ondata, la coda si riempie, errore 503, registro, firewall, DDoS.
  - I disegni non sono un video: li genera il codice in tempo reale (`pixel/`, portato dal generatore del video e reso circa 2 volte più veloce).
  - Rispetto al video: versione inglese, 11 capitoli con *Indietro*, *Pausa* e *Avanti*, riepilogo finale in 4 punti con la frase di Nadia, immagini ferme con *riduci movimento*, sottotitoli per i lettori di schermo.
  - Il piano a due livelli con domande e difese (`blackhat_dos.md` nella cartella del progetto) è abbandonato.
- Perché: claudio ha chiesto per il DoS solo una dimostrazione, prendendo spunto dal suo video e tenendo lo stesso livello grafico.
- File: `game/src/minigames/bh_dos/` (nuova), `docs/STORY_BLACKHAT.md`.
- Regole applicate: `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md` (tutto nella cartella dell'attività, `play` e `prova.html` dal modello, nessuna richiesta esterna, nessun salvataggio, CSS con `#mg-bh_dos`, testi IT/EN con le stesse chiavi); CLAUDE.md §6.3 (logica e disegni senza DOM, con test), §6.4, §6.8 (attacco simulato, indirizzi IP riservati alla documentazione, nessun lampeggio oltre 3 al secondo, controllato da un test). Due scelte annotate nel manuale: disegno su `canvas` e font Jersey incluso con la sua licenza (OFL).
- Controlli: `node --test "game/src/minigames/bh_dos/*.test.js"` → 13 test superati (`logic.js` 100%); Playwright a 1280 × 720 e 844 × 390, italiano e inglese, solo tastiera, Esc, Esci e riavvio, clic veloci, riduci movimento → controlli di `prova.html` ✓, nessun errore in console. Fotogrammi al secondo: 30, che scendono a 12–15 con il processore rallentato 6 volte. Nessuna mappa toccata.
- Da fare / aperto: battute di Nadia in `house_bh_dos` (parlano ancora di un test di carico); prova su uno smartphone vero; audio; font Jersey in `CREDITS.md`; pull request verso `main` solo dopo la conferma di claudio.

## 2026-12-23 – Denial of Service: avanza il giocatore, non il tempo
- Branch: `claude/project-thread-lckwzy`
- Cosa: la dimostrazione `bh_dos` non scorre più da sola. È divisa in 20 passi: ogni passo mostra una breve animazione con la sua frase, poi si ferma finché il giocatore non preme *Avanti* (o frecce, Spazio, Invio, E, clic o tocco sul disegno). Mentre aspetta la scena resta viva. *Indietro* riapre il passo prima, *Rivedi la scena* ripete l'animazione; *Pausa* non serve più ed è stata tolta. Nuova frase sul titolo, la frase su Marco divisa in due, ritoccata quella sul firewall.
- Perché: claudio ha apprezzato la grafica, ma con lo scorrimento automatico non si riusciva a soffermarsi sulla lettura e sulla comprensione.
- File: `game/src/minigames/bh_dos/` (`data.js`, `logic.js`, `index.js`, `story.js`, `texts.js`, `style.css`, `logic.test.js`, `pixel/engine.js`, `MANUALE.md`), `docs/STORY_BLACKHAT.md`.
- Regole applicate: `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md`; CLAUDE.md §6.3 (regole dei passi in `logic.js`, senza DOM), §6.4, §6.7 (pulsanti da almeno 44 px, tutto anche con tastiera e tocco), §6.8 (lampeggi controllati anche durante le attese).
- Controlli: 14 test superati; Playwright a 1280 × 720 (italiano) e 844 × 390 (inglese), con tutte le animazioni guardate per intero: 19 fermate su 19, nessun passo avanza da solo. Provati anche solo tastiera, tocco, Esc, Esci e riavvio, 60 clic veloci, riduci movimento: nessun errore in console. Fotogrammi al secondo: 30, circa 12 con il processore rallentato 6 volte. Nessuna mappa toccata.
- Da fare / aperto: come nella voce precedente. Le nuove battute di Nadia sono pronte nel branch `claude/project-thread-qvewfy` ma non sono in `main`.

## 2026-12-23 – Denial of Service: frase finale senza nome
- Branch: `claude/project-thread-lckwzy`
- Cosa: nella frase finale di Nadia, in italiano e in inglese, non compare più il nickname del giocatore: "Adesso sai come proteggerlo."
- Perché: richiesta di claudio.
- File: `game/src/minigames/bh_dos/` (`texts.js`, `story.js`, `index.js`, `logic.test.js`, `MANUALE.md`), `docs/STORY_BLACKHAT.md`.
- Regole applicate: CLAUDE.md §6.4 (stesso testo nelle due lingue).
- Controlli: 14 test superati; dimostrazione completata nel browser a 1280 × 720 e 844 × 390, nessun errore in console.

## 2026-12-23 – Denial of Service: branch allineato a `main` e pull request
- Branch: `claude/project-thread-lckwzy`
- Cosa: uniti `main` e il branch `claude/project-thread-qvewfy`, con le nuove battute di Nadia, ora confermate da claudio. Gli unici conflitti erano in questo registro (voci aggiunte nello stesso punto): tenute tutte, nessuna riga persa. Tolto dal manuale di `bh_dos` il problema delle vecchie battute.
- Perché: claudio ha confermato le battute, come risolvere il conflitto e la pull request.
- File: `docs/STORY_BLACKHAT.md`, `game/src/minigames/bh_dos/MANUALE.md`; dal branch degli interni `maps/house_bh_dos.tmx`, `maps/house_bh_dos.tmj`, `tools/gen_blackhat_interiors.py`.
- Regole applicate: CLAUDE.md *Prima di iniziare* (conflitti risolti solo dopo la conferma), §4, §10.
- Controlli: 14 test di `bh_dos` superati; `python3 tools/check_map.py` → `house_bh_dos.tmj: OK`; restano i 2 errori già presenti in `main`, su mappe non toccate (`house_bh_phishing` e `house_rh_cyberlab` non esistono ancora).
- Da fare / aperto: prova su uno smartphone vero; audio; traduzione inglese delle battute di Nadia in `maptext.en.js`; font Jersey in `CREDITS.md`; integrazione nel motore.

## 2026-12-23 – Attività bh_sqli: rifacimento, passo 2, il PC che interroga davvero un database
- Branch: `claude/project-thread-86mz5r`
- Cosa: tolti l'introduzione animata e i 4 livelli. Al loro posto un PC simulato: sito di prova, registro del server e un piccolo database che esegue ogni query scritta dal giocatore. Prima, due schermate di allenamento dove i comandi si accendono uno alla volta su un database diverso, con una previsione su `--`. Poi una missione in 5 obiettivi, con aiuti a gradini, pezzi pronti e spiegazione di ogni errore. La casella di ricerca si svuota dopo ogni ricerca e ogni richiesta dice che cosa deve comparire. Branch allineato a `main`: conflitto solo in questo registro, tenute tutte le voci.
- Perché: per claudio l'introduzione animata non simulava la realtà, perché nessuno interrogava un database. Ha scelto il PC e approvato la prova giocabile, poi ha chiesto comandi spiegati, cinque miglioramenti, casella che si svuota e richieste più chiare.
- File: `game/src/minigames/bh_sqli/` (`index.js`, `logic.js`, `data.js`, `texts.js`, `style.css`, `logic.test.js`, `MANUALE.md`; nuovo `sql.js`; tolti `levels.js`, `state.js`, `intro.js`, `scene.js`), `docs/blackhat_sqli.md` riscritta, `docs/STORY_BLACKHAT.md`.
- Regole applicate: `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md` (solo file della cartella, `play` e `prova.html` non modificati, tutorial di 3 schermate); CLAUDE.md §6.3, §6.4, §6.7, §6.8.
- Controlli: 22 test superati; database confrontato con SQLite 3.55.0 su 12.525 query (12.466 risposte identiche, 57 con un messaggio d'errore diverso, 2 con un risultato diverso). Con Chromium: partita completa in italiano e inglese a 1280 × 720 e 844 × 390 (solo tocco), solo tastiera, Esci, Esc, "già completata", clic veloci: controlli di `prova.html` tutti superati. Nessuna mappa toccata.
- Da fare / aperto: la difesa sullo stesso PC e la prova finale; prova su uno smartphone vero e con chi non conosce SQL. Nessuna pull request finché manca la difesa.

## 2026-12-24 – Attività bh_sqli: rifacimento, passo 3, la difesa
- Branch: `claude/project-thread-86mz5r`
- Cosa: seconda parte sullo stesso PC. Il giocatore trova la riga del codice con il difetto, accende le correzioni e rilancia i suoi stessi attacchi; poi prevede e prova la ricerca «L'isola»; infine limita i danni di una vecchia pagina che non si può correggere. Quattro correzioni: query parametrizzata e permessi minimi servono, vietare parole e nascondere gli errori no. Il database ora conosce i segnaposto `?` e gli account limitati, quindi ogni esito è calcolato. Chi ha già completato l'attività può andare subito alla difesa.
- Perché: via di claudio ("procedi con la difesa"), sul piano in tre passi proposto il 2026-12-23. In più rispetto al piano: la vecchia pagina, perché con la sola ricerca corretta non si vedrebbe a che cosa servono i permessi minimi.
- File: `game/src/minigames/bh_sqli/` (`index.js`, `logic.js`, `data.js`, `sql.js`, `texts.js`, `style.css`, `logic.test.js`, `MANUALE.md`), `docs/blackhat_sqli.md`, `docs/STORY_BLACKHAT.md`.
- Regole applicate: `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md` (`play` e `prova.html` non modificati); CLAUDE.md §6.3, §6.4, §6.7, §6.8.
- Controlli: 31 test superati, con tutte le 16 combinazioni di correzioni. Confronto con SQLite 3.55.0 su 12.525 testi: con l'account limitato 12.462 risposte identiche, con la query parametrizzata tutte identiche e nessun documento riservato. Con Chromium: attacco e difesa completi in italiano e inglese a 1280 × 720 e 844 × 390, solo tastiera, Esci (anche durante il collaudo), Esc, clic veloci: controlli di `prova.html` tutti superati. Nessuna mappa toccata.
- Da fare / aperto: prova finale con 3 situazioni nuove; prova su uno smartphone vero e con chi non conosce SQL; campo `sqli` del salvataggio. Nessuna pull request senza conferma di claudio.

## 2026-12-24 – Attività bh_sqli: rifacimento, passo 4, la prova finale
- Branch: `claude/project-thread-86mz5r`
- Cosa: terza e ultima parte, tre pagine di tre siti inventati: accesso di una palestra, ricerca di una biblioteca già a posto, elenco ordinabile di un mercatino. Per ognuna si prova la pagina, si dà un verdetto (la riga con il difetto o «La pagina è a posto») e, se serve, si sceglie una correzione su tre e si rilanciano gli attacchi. Il database ora ordina anche per colonne non mostrate, e «Il server capisce» spiega anche ordine e limite. Chi ha già completato l'attività può andare subito alla prova finale.
- Perché: via di claudio ("si mi piace, prosegui"), con i tre casi proposti nel messaggio precedente.
- File: `game/src/minigames/bh_sqli/` (`final.js` e `final.test.js` nuovi, `index.js`, `logic.js`, `sql.js`, `texts.js`, `style.css`, `logic.test.js`, `MANUALE.md`), `docs/blackhat_sqli.md`, `docs/STORY_BLACKHAT.md`.
- Regole applicate: `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md` (`play` e `prova.html` non modificati); CLAUDE.md §6.3, §6.4, §6.7, §6.8.
- Controlli: 43 test superati. Confronto con SQLite 3.55.0: 12.467 risposte identiche su 12.525 e 9.833 su 10.603 query nuove; quasi tutte le altre cambiano solo nel messaggio d'errore. Con Chromium: partita completa in italiano e inglese a 1280 × 720 e 844 × 390, solo tastiera, Esci, Esc, clic veloci: controlli di `prova.html` tutti superati. Nessuna mappa toccata.
- Da fare / aperto: prova su uno smartphone vero e con chi non conosce SQL; campo `sqli` del salvataggio. Nessuna pull request senza conferma di claudio.

## 2026-12-23 – Interno della Cybernetics Clinic e porte attraversabili
- Branch: nessuno, solo in locale (valx)
- Cosa: `house_bh_phishing` (18 × 12 tile), clinica di facciata e laboratorio delle esche di Vera; il punto di `bh_phishing` passa dalla strada alla scrivania; cartello del villaggio con sei sfide; `coda_club_5` ha il nome mostrato Zoe. Il motore apre un varco nelle collisioni davanti a ogni `door`: prima nessuna porta del villaggio si poteva attraversare.
- Perché: mancava l'interno; la storia di `bh_phishing` si svolge lì.
- File: `maps/house_bh_phishing.*`, `maps/blackhat.*`, `assets/tilesets/house_bh_phishing_props.png`, `tools/gen_blackhat_interiors.py`, `tools/own_art.py`, `game/src/logic/tiled.js`.
- Regole applicate: CLAUDE.md §7.3 (pack principale; oggetti mancanti disegnati a grana 1 px, da approvare), §8.3, §8.4.
- Controlli: `check_map.py` senza errori; cinque porte provate in entrata e in uscita.

## 2026-12-25 – Interni ingranditi e animati
- Branch: nessuno, solo in locale (valx)
- Cosa: nuove misure, personaggi e animazioni dei cinque interni; dettagli in `STORY_MOTORE.md`, stessa data.

## 2026-12-25 – `bh_sqli` collegata al gioco
- Branch: `motore/gioco-completo-sqli` (valx)
- Cosa: l'attività parte dal terminale della banca dati DATA; dettagli in `STORY_MOTORE.md`, stessa data.

## 2026-12-27 – Attività bh_mitm: diventa una dimostrazione a passi, dal video
- Branch: `claude/project-thread-ue4t5x`
- Cosa: `bh_mitm` riproduce il video "Man in the middle" di claudio, diviso in 16 passi più un riepilogo. Ogni passo si ferma sulla sua frase e va avanti solo con *Avanti*, come `bh_dos`. Tolti storia iniziale, due livelli, punteggio e prova finale. Aggiunti rispetto al video: versione inglese, riepilogo in 4 punti, frase di Bruno. Aggiornati di conseguenza le ultime due battute di Bruno (invita a vedere la ricostruzione sul telefono del tavolino), il testo dell'obiettivo e gli aiuti di Ada. La voce dell'Enciclopedia non cambia.
- Perché: richiesta di claudio ("facciamo la stessa cosa che ho fatto con DoS … lo riproduci identico, ma diviso in scene"); alla domanda se sostituire solo la storia o tutto ha scelto "Tutto, come il DoS".
- File: `game/src/minigames/bh_mitm/` (riscritta; nuovi `story.js` e `pixel/`, tolto `scene.js`), `maps/house_bh_mitm.tmj` e `.tmx` (solo testi), `tools/gen_blackhat_interiors.py` (solo testi), `game/src/data/` (`maptext.en.js`, `it.js`, `en.js`, `hints.js`), `api/_knowledge.mjs` (rigenerato), `CREDITS.md` (font Micro 5), `docs/blackhat_mitm.md` (nota: superata), `docs/STORY_BLACKHAT.md`.
- Regole applicate: `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md` (`play` e `prova.html` non modificati); CLAUDE.md §6.4, §6.7 (aiuti e conoscenza di Ada), §6.8, §8.1. Eccezione, come per `bh_dos`: disegno su `canvas` e font incluso nella cartella.
- Controlli: disegni uguali a quelli del video (23 istanti confrontati, nessun pixel diverso, prima della divisione in passi); 12 test di `bh_mitm`; `npm test` 388 su 388; `python3 tools/check_map.py` senza errori. Con Chromium: italiano e inglese a 1280 × 720 e 844 × 390, animazioni guardate per intero, solo tastiera, tocco, Esci, Esc, clic veloci, "riduci movimento", e nel gioco dal tavolino del Data Bar.
- Da fare / aperto: prova su uno smartphone vero; audio. Nessuna pull request senza conferma di claudio.

## 2026-12-27 – Attività bh_sqli: tolta la prova finale
- Branch: `claude/project-thread-86mz5r`
- Cosa: via la terza parte (palestra, biblioteca, mercatino): dopo la difesa si torna al gioco. Chi aveva salvato l'arrivo alla prova finale (`sqli.part` = 2) riprende dalla difesa. Aggiornati gli aiuti di Ada e la scheda per la chat. Corretto un difetto: all'inizio della difesa la pagina del sito mostrava ancora le email uscite con l'attacco.
- Perché: richiesta di claudio ("leviamo la prova finale").
- File: `game/src/minigames/bh_sqli/` (tolti `final.js` e `final.test.js`; `index.js`, `texts.js`, `style.css`, `logic.test.js`, `MANUALE.md`), `game/src/minigames/index.js` e `game/src/logic/save.js` (commenti), `game/src/data/hints.js`, `api/_knowledge.mjs`, `docs/blackhat_sqli.md`.
- Regole applicate: CLAUDE.md §6.5, §6.7 (scheda della chat rigenerata con `tools/gen_chat_knowledge.mjs`); `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md`.
- Controlli: `npm test` 390 superati. Con Chromium: partita completa in italiano e inglese a 1280 × 720 e 844 × 390, solo tastiera, Esci, Esc, clic veloci, ripresa dalla difesa. Nessuna mappa toccata.
- Da fare / aperto: migliorare la difesa (proposta a claudio).

## 2026-12-27 – CLAUDE.md: tolta la prova finale di bh_sqli dal salvataggio
- Branch: `claude/project-thread-86mz5r`
- Cosa: nel §6.5 il campo `sqli` ha un solo valore, 1 = difesa.
- Perché: la prova finale non c'è più. Correzione confermata da claudio.
- File: `CLAUDE.md`, `docs/STORY_BLACKHAT.md`.
- Regole applicate: CLAUDE.md §10 (il file si aggiorna quando cambia un campo del salvataggio).
- Controlli: solo testo, nessun codice toccato.

## 2026-12-27 – Attività bh_sqli: difesa rifatta, «ripara la riga»
- Branch: `claude/project-thread-86mz5r`
- Cosa: la parte 2 ha una sola idea. Il giocatore toglie il testo dalla query, mette `?` al suo posto e manda il testo a parte; poi dal sito rifà i suoi due attacchi, che non fanno uscire più niente, e cerca «L'isola», che prima dava errore. Tolti le quattro correzioni da accendere, il collaudo, la previsione e la vecchia pagina; i permessi minimi restano in una riga del riepilogo. Il sito scrive «Nessun risultato» al posto di «0 risultati». Un pulsante già tolto dalla schermata non risponde più ai clic.
- Perché: richiesta di claudio, che voleva una difesa più semplice da capire e ha scelto questa tra tre proposte ("la 2 mi piace, vai con quella").
- File: `game/src/minigames/bh_sqli/` (`data.js`, `logic.js`, `sql.js`, `index.js`, `texts.js`, `style.css`, `logic.test.js`, `MANUALE.md`), `game/src/data/hints.js`, `api/_knowledge.mjs`, `docs/blackhat_sqli.md`.
- Regole applicate: CLAUDE.md §6.4, §6.6, §6.7 (scheda della chat rigenerata con `tools/gen_chat_knowledge.mjs`), §6.8; `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md`. `play()` e il contratto con il motore non sono toccati.
- Controlli: `npm test` 390 superati. Con Chromium: partita completa in italiano e inglese da computer (1280 × 680 e 1280 × 720) e in touch (844 × 350, 844 × 390), solo tastiera, Esci, Esc, clic veloci, ripresa dalla difesa. Nessuna mappa toccata.
- Da fare / aperto: prova su uno smartphone vero, nel gioco completo e con chi non conosce SQL. Pull request aperta il 2026-12-27 con la conferma di claudio, dopo aver unito `main` (`npm test` 377 superati).

## 2026-12-30 – Schermo intero: la richiesta non copre più il campo del nickname su iPad
- Branch: `claude/project-thread-gk5wwt`
- Cosa: mentre si scrive in un campo di testo (nickname, chat con Ada, minigiochi con campi da scrivere) la schermata che chiede orizzontale e schermo intero (`#gate`) non compare. Torna, se serve, quando il campo perde il focus o si chiude la finestra che lo contiene. Confermato il nickname, il campo perde il focus e la tastiera scende.
- Perché: segnalazione di claudio su iPad: dopo *Schermo intero*, toccando il campo del nickname la richiesta ricompariva sopra il campo e non si poteva scrivere. Causa: Safari su iPad non permette di scrivere nelle pagine a schermo intero (WebKit concede lo schermo intero senza tastiera fuori dal computer), quindi quando sale la tastiera esce dallo schermo intero e `screen.js` rimostrava subito `#gate`.
- File: `game/src/ui/screen.js`, `game/src/ui/start.js`, `docs/STORY_BLACKHAT.md`.
- Regole applicate: CLAUDE.md §6.7 (orizzontale e schermo intero). Tocca il motore (§2.1): da far vedere a chi ne è responsabile.
- Controlli: `npm test` 398 superati. Con Chromium in modalità touch (1180 × 820): con la versione di `main` la richiesta ricompare appena si esce dallo schermo intero con il campo attivo; con la correzione resta nascosta finché si scrive, ricompare dopo la conferma del nickname e *Schermo intero* riporta a schermo intero. Nessuna mappa toccata.
- Da fare / aperto: prova sull'iPad vero. Su iPad, dopo aver scritto (nickname, Ada, terminali), bisogna ritoccare *Schermo intero*: Safari non lo evita. Pull request #64 aperta da claudio il 2026-12-30.

## 2026-12-30 – Accademia di Crittografia (White Hat): collisioni della scalinata e dell'interno
- Branch: `claude/project-thread-88di2p`
- Cosa: fuori, due collisioni nuove sul bordo davanti della pedana (`crypto_scala_fronte`, `crypto_scala_bordo`): si sale solo dai gradini, che sono ai due lati, e non più scavalcando il bordo dal marciapiede. Dentro: la parte bassa del disco cifrante, la cattedra sotto la lavagna e il piano del tavolo con la macchina da scrivere passano da `above` a `furniture` (stesse tile, nessun atlante cambiato); le collisioni di disco, tavolo e busti arrivano fino a dove comincia `above`, quella della cattedra fino alla parete. Chi sta davanti a disco, cattedra e tavolo si vede intero; da dietro non si cammina più dentro busti, disco e tavolo.
- Perché: segnalazione di claudio: all'esterno si attraversava il bordo della pedana invece di salire dai gradini (una prima versione chiudeva per errore i gradini laterali, corretta lo stesso giorno su sua indicazione); dentro, il personaggio attraversava la statua da dietro e, un poco, il disco, la cattedra e il tavolo da davanti. Causa: parti dei mobili nel livello `above` troppo vicine alla base della collisione (11–42 px invece di almeno 50) e busti con la collisione solo sul gradino del piedistallo.
- File: `maps/whitehat.tmj`, `maps/whitehat.tmx`, `maps/house_wh_crypto.tmj`, `maps/house_wh_crypto.tmx`, `docs/STORY_BLACKHAT.md`.
- Regole applicate: CLAUDE.md §8.2 (mobili alti: `above` almeno 50 px sopra il bordo basso della collisione; mobile contro la parete con la collisione fino alla parete e niente in `above`), §8.3, §8.5. Le due mappe sono già rifinite in Tiled: modificati `.tmx` e `.tmj` insieme, generatori non toccati. Le collisioni nuove dell'interno sfiorano di 2 px al massimo le tile vicine, così la griglia degli NPC non cambia. Il salvataggio tiene solo mappa e punto di arrivo, nessuno dei quali è dentro le collisioni nuove: nessuna partita resta bloccata.
- Controlli: `python3 tools/check_map.py` → tutte OK (ingresso dell'Accademia raggiungibile da tutte e due le porte); `npm test` 398 superati. Con Chromium, camminando: dal marciapiede non si sale, dai gradini di sinistra e di destra sì, e da lì si entra da tutte e due le porte; interno caricato senza errori, il personaggio arriva davanti al disco, si vede intero e può avviare `wh_crypto`.
- Da fare / aperto: prova a mano in Tiled o nel gioco da PC e in touch. La mappa `whitehat` e il suo interno sono di chi cura White Hat: da far vedere a lei o a lui nella pull request.

## 2026-12-30 – Accesso SSH: la tastiera si apre solo toccando il campo
- Branch: `claude/project-thread-4uvs5l`
- Cosa: in `bh_ssh`, con il tocco, premere un comando o una scoperta non dà più il focus al campo di testo: il comando si scrive nel campo (o parte subito, come prima) e la tastiera a schermo si apre solo toccando il campo. Il focus va alla finestra dell'attività, così nessun tasto arriva al motore; se si sta già scrivendo nel campo, resta lì. Vale anche per l'avvio del terminale, per *Scrivilo nel terminale* del suggerimento e dopo la chiusura del pannello Missione. Con il mouse non cambia niente: dopo un clic si scrive subito.
- Perché: segnalazione di claudio su iPad: toccando i comandi si apriva subito la tastiera, che copre metà della finestra (e su iPad fa uscire dallo schermo intero).
- File: `game/src/minigames/bh_ssh/index.js` (funzione `focusInput`, stesso criterio `hover: hover` di `bh_sqli`), `game/src/minigames/bh_ssh/MANUALE.md`, `docs/STORY_BLACKHAT.md`.
- Regole applicate: CLAUDE.md §6.7 (touch, dove basta una scelta si usano pulsanti); `LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md` (modifiche solo nella cartella dell'attività, `play()` non toccata). Va d'accordo con la PR #64 (`screen.js`): senza focus sul campo la richiesta di schermo intero non scatta.
- Controlli: `npm test` 398 superati. Con Chromium: a 1280 × 720 col mouse il campo resta attivo dopo comandi e scoperte; come iPad Pro 11 in orizzontale (touch) il campo non prende il focus né all'avvio né dopo comandi e scoperte, e lo prende toccandolo.
- Da fare / aperto: prova sull'iPad vero. In `bh_sqli` il pulsante del suggerimento completo dà ancora il focus al campo anche con il tocco.
