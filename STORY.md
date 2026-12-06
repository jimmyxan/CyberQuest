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
