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
