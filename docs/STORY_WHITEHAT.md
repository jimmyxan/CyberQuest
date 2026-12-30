# STORY – Diario delle modifiche (branch `mappa-white-hat`)

Una voce per ogni modifica, la più recente in fondo. Formato: data, cosa, file, controlli.

---

## 2026-12-09 – Verifica della repository e preparazione
- **Stato verificato:** remoto `origin` = https://github.com/jimmyxan/CyberQuest.git, branch locale `mappa-white-hat` partito da `main` (`ceea740`), working tree pulito. Nessun push.
- **Struttura attuale del repo:** solo `CLAUDE.md`, `README.md`, `.gitignore`, `.vercelignore`, `maps/` (`redhat.tmj`, `redhat.tmx`, `tilesets/*.tsx`) e `tools/` (`check_map.py`, `gen_redhat_map.py`). La cartella `game/` (motore Phaser) **non esiste ancora**.
- Sul remoto c'è la PR #2 aperta (`setup/tileset-redhat`): mette in Git i 3 tileset di Red Hat come eccezione. Non ancora in `main`.
- **Creati:**
  - `CLAUDE.local.md`: obiettivo personale (mappa White Hat), divieto di push, riepilogo delle regole per la mappa. Escluso da Git tramite `.git/info/exclude` (non tocca il `.gitignore` condiviso).
  - `STORY.md`: questo file.
- **Non modificato** `CLAUDE.md` del gruppo: le regole su mappe, asset e livelli ci sono già; la richiesta "Phaser 4 / .json" è in conflitto con il §5 (Phaser 3.80.1 / `.tmj`) ed è segnalata in `CLAUDE.local.md`.
- **Controlli:** `python tools/check_map.py` → `redhat.tmj: OK`.
- **Nota:** `STORY.md` non è in `.vercelignore`; se va committato, andrà aggiunto lì (modifica da concordare).

## 2026-12-09 – Controllo dei pack copiati
- Copiati nella radice: `modernexteriors-win/`, `Green Apocalypse/`, `Cyberpunk City-5/`. Tutti ignorati da Git (`!!` in `git status --ignored`).
- `Green Apocalypse` 18/18 file e `Cyberpunk City-5` 28/28 file, uguali agli originali.
- `modernexteriors-win/` completo (16x16, 32x32, 48x48, licenza, READ_ME, palette: 40.483 file, nessun file vuoto); presenti i fogli e le cartelle Singles usati da `gen_redhat_map.py` e la versione 32.
- **Problema:** `modernexteriors-win/modernexteriors-win/` è una seconda copia identica (355 MB) → cancellata (verificata identica con `diff -rq` prima di cancellarla). Restano 40.483 file nella copia buona.
- `assets/` non esiste ancora: normale, verrà creata con i tileset di White Hat.
- Pillow non installato (`pip install pillow`), necessario per gli script di `tools/`.

## 2026-12-09 – Ambiente pronto
- Installato Pillow 13.0.0 (`python -m pip install pillow`). Ambiente: Python 3.14.7, Node 26.13.1, npm 11.20.0, Git 2.56.
- Su Windows si usa `python` (non `python3`).
- `python tools/check_map.py` → `redhat.tmj: OK`.

## 2026-12-09 – Base della mappa White Hat (generata da script)
- **Nuovo script** `tools/gen_whitehat_map.py`, sul modello di `gen_redhat_map.py`. Senza `--force` non sovrascrive `maps/whitehat.tmx`; con `--force` salva prima un `.bak`.
- **Generati:**
  - `maps/whitehat.tmj` (tileset incorporati) e `maps/whitehat.tmx` (per Tiled), 60 × 44 tile da 48 px.
  - `maps/tilesets/whitehat_props.tsx`. I `.tsx` di `me_terrains` e `me_city_terrains` esistevano già e non sono stati toccati.
  - `assets/tilesets/me_terrains.png` e `me_city_terrains.png`: copie identiche dal pack, le stesse di Red Hat.
  - `assets/tilesets/whitehat_props.png`: atlante dei soli pezzi usati, 3840 × 720 px, entro il limite di 4096 px.
- **Proprietà della mappa:** `title` = "White Hat", `village` = `whitehat`, `charScale` = 48.
- **Livelli:** `ground`, `path`, `decor`, `above` e `collisions`, `spawn`, `interactive`, `objects`.
- **Disposizione:**
  - piazza centrale con fontana, 4 alberi in vaso, 4 lampioni, panchine e aiuole, circondata da un anello d'asfalto;
  - bracci ovest, est e sud, più una strada sud;
  - parco a nord;
  - 5 ville decorative;
  - bordo di 2 tile con alberi e cespugli, non calpestabile.
- **Edifici delle attività** (Modern Exteriors `Condo_5_1/2/3`, un colore ciascuno): ognuno ha davanti un piazzale in cemento e accanto alla porta un cartello (solo grafica). Il gradino davanti alla porta resta calpestabile.
  - `wh_password`: condominio blu, a nord-ovest;
  - `wh_crypto`: condominio grigio, a nord-est;
  - `wh_protocols`: condominio giallo, a sud-ovest.
- **Segnaposto:**
  - `spawn`: `default` (piazza, a sud della fontana), `from_blackhat` (fine della strada est), `from_house_wh_password/crypto/protocols` (davanti alle porte);
  - `interactive`: `activity` `wh_password`, `wh_crypto`, `wh_protocols` (punti sul piazzale, sotto la porta); `sign` `whitehat_village_sign`, con `text` in italiano. `wh_2fa` non è sulla mappa (§1).
- **Controlli:**
  - `python tools/check_map.py` → `redhat.tmj: OK`, `whitehat.tmj: OK` (controllo 3 saltato: `game/` non esiste);
  - anteprima resa a immagine: collisioni solo alle basi, tutto raggiungibile;
  - `git status`: `assets/` ignorata.

**Ancora da fare / da concordare**
- **Interni `house_wh_*`:** quando ci saranno, le attività si spostano dentro come `activity` più `exit`, e qui al loro posto va una `door` sul gradino (§8.4). Gli spawn `from_house_*` sono già pronti.
- **Passaggio verso Black Hat:** la strada est arriva al bordo (x 58–59, y 21–22) ma è chiusa da una collisione. Il `portal` (`targetMap` = `blackhat`, `targetSpawn` = da concordare, per esempio `entrance`) va aggiunto quando esisterà `maps/blackhat.tmj`: `check_map.py` rifiuta un portal verso una mappa che non c'è. Il villaggio Black Hat dovrà avere un portal di ritorno con `targetSpawn` = `from_blackhat`.
- **Testi:**
  - la traduzione inglese del titolo e del testo del cartello va in `game/src/data/maptext.en.js` (che non esiste ancora);
  - i testi dei cartelli davanti agli edifici sono da definire.
- **Altri elementi:**
  - NPC con `wander` (2–3) e Mirtilla (`phishingNpc`): non ancora inseriti;
  - `breakable` per alberi e cespugli: non ancora inseriti.
- **Crediti:** `CREDITS.md` non esiste ancora; Modern Exteriors richiede il credito a https://limezu.itch.io/ (§7.3).
- **Da confermare col gruppo:** pack principale e `charScale` 48 di White Hat (§7.2).

## 2026-12-09 – Mappa White Hat 90×75 e arricchimento (punti 1–9)
- Rigenerata con `python tools/gen_whitehat_map.py --force`. La versione precedente (60×44) è salvata in `maps/whitehat.tmx.bak`, che Git ignora.
- **Nuova disposizione:**
  - una griglia di vie (nord, sud, ovest, est), più i viali nord/sud/ovest/est che portano alla piazza centrale (anello d'asfalto attorno a una piazza pavimentata 18×18);
  - parco nord con laghetto;
  - parco sud con parcheggio;
  - 4 isolati, con i 3 edifici delle attività e 5 ville.
- **Livelli di tile:** si aggiunge `water`. Ora sono `ground`, `path`, `water`, `decor`, `above`.
- **Punti applicati:**
  1. Marciapiedi in pavimentazione chiara (motivo 2×2 di `me_city_terrains`, colonne 9–10, righe 0–1) su tutti i lati delle strade, più 6 strisce pedonali. Niente cordoli: le tile del cordolo del pack sono per isole spartitraffico e ripetute lascerebbero delle tacche.
  2. Laghetto 14×6 (`me_terrains`, blocco 3×3 alle coordinate 0–2, 35–37) nel livello `water`; collisione chiamata `pond`; oggetto `fx` `pond_sparkle` con `kind` = `sparkle`.
  3. 45 oggetti `breakable` (alberi `tree` con hp 3, cespugli `bush` con hp 1), con `layers` = `decor,above` e i rettangoli `tx/ty/tw/th`, `cx/cy/cw/ch`. Non sono colpibili gli alberi del bordo e quelli in vaso della piazza.
  4. NPC segnaposto:
     - `Ada`, l'assistente: `story` = true, accanto al chiosco informazioni;
     - `Sara` (al laghetto), `Luca` (parco sud), `Giulia` (parco nord): passeggiano (`wander`), con `hp`, `angry` e `tip`;
     - il punto `phishingNpc` di Mirtilla, nella piazza;
     - gli sprite sono nomi provvisori: `npc_cittadino`, `npc_assistente`.
  5. Sbarra alzata (`Stop_Barrier_Up_Front`) e cartello `sign_to_blackhat` in fondo al viale est. La collisione resta (x 86–87, y 35–38); lo spawn `from_blackhat` è appena prima della sbarra.
  6. Arredo urbano: 20 lampioni, 4 idranti, 5 cestini, 4 cassette delle lettere, 5 auto nel parcheggio. La cabina telefonica è stata scartata perché ricorda un operatore reale (§6.8).
  7. Siepi davanti alle ville, con un varco davanti alla scaletta.
  8. Cartelli delle attività come oggetti `sign` con testo: `sign_wh_password` "Centro Password", `sign_wh_crypto` "Laboratorio di Crittografia", `sign_wh_protocols` "Ufficio Protocolli".
  9. Chiosco informazioni (`Kiosk_Infopoint_1`) nella piazza.
- **Atlante** `whitehat_props.png`: 3840 × 816 px. Tutti i pezzi vengono da Modern Exteriors.
- **Controlli:**
  - `python tools/check_map.py` → `redhat.tmj: OK`, `whitehat.tmj: OK`;
  - anteprima controllata: collisioni solo alle basi, piazzale del parcheggio raggiungibile, nessuna sovrapposizione.

**Testi in italiano da tradurre** in `maptext.en.js` (quando esisterà `game/`): i cartelli (5), le battute di Ada, Sara, Luca e Giulia (`lines`, `angry`, `tip`) e il titolo.

**Da concordare col gruppo:**
- i nomi degli NPC: una volta in uso nei salvataggi non si cambiano più;
- i nomi degli sprite in `CHARACTERS`;
- come il gioco riconosce l'NPC assistente: per ora è un normale `npc` `story` chiamato `Ada`;
- il tipo `fx` `sparkle`, che deve esistere in `animations.config.js`.

## 2026-12-09 – Controllo dopo il salvataggio da Tiled
- `maps/whitehat.tmj` risaved da Tiled 1.12.2 alle 17:48. `maps/whitehat.tmx` **non** è stato salvato: è fermo alla generazione delle 17:17.
- `python tools/check_map.py` → `redhat.tmj: OK`, `whitehat.tmj: OK`.
- **Tileset:**
  - tutti e 3 incorporati (`me_terrains`, `me_city_terrains`, `whitehat_props`);
  - immagini presenti in `assets/tilesets/`, con dimensioni uguali a quelle dichiarate;
  - `firstgid` coerenti; nessuna tile fuori intervallo.
- **Oggetti** (regole del §8.3): tipi ammessi in ogni livello e proprietà obbligatorie presenti.
  - Spawn: 5 `player` con `id` = nome, tra cui `default`; 4 `npc`; 1 `point` (`phishingNpc`).
  - Interattivi: 3 `activity` (`wh_password`, `wh_crypto`, `wh_protocols`) e 5 `sign` con `text`.
  - Oggetti: 45 `breakable` con tutte le proprietà, 1 `fx`.
  - Collisioni: 130.
- **Confronto con la versione generata** (rigenerata in una cartella temporanea, atlante identico): **nessuna modifica di contenuto**.
  - Tile dei 5 livelli e oggetti dei 4 livelli sono identici.
  - Cambia solo il formato del file: versione di Tiled, ordine delle proprietà della mappa, campo `opacity` negli oggetti.
- **Da fare:** se c'erano modifiche, non sono finite nel file. Aprire `maps/whitehat.tmx` (non il `.tmj`), modificare, salvare con Ctrl+S ed esportare con Ctrl+E.

## 2026-12-10 – Mappa White Hat 120×100: piazza centrale e 8 quartieri
- **Copia della versione precedente (90×75)** in `maps/varianti/`: `whitehat_90x75.tmx`, `whitehat_90x75.tmj` e lo script `gen_whitehat_map_90x75.py.txt`. Il suo atlante è in `assets/varianti/whitehat_props_90x75.png`, perché è grafica del pack e non deve finire in Git. Copie di sicurezza anche in `maps/whitehat.tmx.bak` e `maps/whitehat.tmj.bak`, entrambe ignorate da Git.
- **Script riscritto** `tools/gen_whitehat_map.py`, rigenerato con `--force`.
  - Pezzi trovati per nome in tutti i "Singles" di Modern Exteriors; ritagli dai fogli RPG Maker per gli altri pack.
  - Atlante impacchettato "a skyline": 83 pezzi, 3840 × 2496 px, entro il limite di 4096.
- **Disposizione:** griglia 3×3 con la piazza al centro (pavimentata 24×18, anello d'asfalto). Rete stradale non a griglia:
  - strada nord e strada sud;
  - 4 viali verso la piazza;
  - raccordo est tra il viale est e la strada sud;
  - il Borgo si raggiunge a piedi, da vicoli di ciottoli;
  - 11 strisce pedonali.
- **Quartieri** (punto di riferimento in grassetto):
  - **NO – Centro Password** (`wh_password`): **palazzo per uffici** (`Office_Example_2`, insegna inventata "G-NERIC CORP"), piazzale, parcheggio con 3 auto, guardiola e sbarra automatica abbassata; boschetto selvatico lungo il bordo.
  - **N – Parco del Lago:** laghetto 20×9 (collisione `pond`, `fx` `sparkle`), anello di terra battuta, **pontile da pesca**, tavoli da picnic, barbecue, casette per uccelli, panchine.
  - **NE – Accademia di Crittografia** (`wh_crypto`): scuola con scalinata, **torre dell'orologio**, giardino in ghiaia con statua dell'angelo e bandiera.
  - **O – Borgo delle Ville:** case tutte diverse (casa di campagna, casa a un piano, villetta a schiera, 2 ville con siepe), **casa sull'albero**, trampolino, sabbiera, banchetto della limonata, staccionata, piazzetta e vicoli di ciottoli.
  - **Piazza:** fontana, chiosco informazioni con Ada, statua, lampioni, panchine, aiuole, cartello del villaggio e spawn `default`.
  - **E – Mercato:** 3 negozi sul viale, **chiosco del gelato**, piazza a spina di pesce con bancarelle, insegna dell'usato e carrelli, altri 2 negozi a sud. In fondo al viale la sbarra verso Black Hat con 2 ologrammi.
  - **SO – Ufficio Protocolli** (`wh_protocols`): **ufficio postale**, piazzale con furgone postale, pacchi e cassette rosse e blu; una villa.
  - **S – Zona Sport:** fondo in sabbia, **campo da basket e campo da calcio**, tribune, fari dello stadio.
  - **SE – Caserma dei Pompieri:** caserma, **camion dei pompieri**, idranti con manichetta, piazzale; una villa.
- **Terreni:** prato, asfalto e marciapiedi, pavimentazione chiara, ciottoli, spina di pesce, ghiaia, sabbia, terra battuta. Sono tutte tile di `me_terrains` e `me_city_terrains`.
- **Pezzi da altri pack** (§7.3: usati come sono, senza ingrandirli, perché non hanno una taglia riconoscibile; **da approvare dal gruppo**, con immagine accanto al personaggio nella PR):
  - Cyberpunk City `tile-B-06`: 2 ologrammi su piedistallo, senza scritte, accanto alla sbarra per Black Hat;
  - Green Apocalypse `tile-B-01/02`: felci, rocce con muschio, cespugli selvatici ed erba alta, nel boschetto a nord-ovest.
  - Scartati: insegne al neon con scritte, funghi luminosi e piante carnivore (più adatti a Black Hat e Malware Groove), il chiosco del caffè (somiglia a un marchio reale, §6.8), il palazzo "LIME CORP".
- **NPC:** 11.
  - Ada (`story`) in piazza.
  - Nel Parco: Sara, Giulia e Nino, il pescatore, sul pontile.
  - Uno per quartiere: Luca (sport), Bruno (guardia del Centro Password), Elena (studentessa), Tommaso (bambino), Marta (venditrice), Paolo (postino), Vittoria (pompiera).
  - Mirtilla (`phishingNpc`) al Mercato.
  - Ognuno ha un consiglio legato al proprio quartiere. Sprite provvisori: `npc_cittadino`, `npc_assistente`, `npc_pescatore`, `npc_guardia`, `npc_studente`, `npc_bambino`, `npc_venditrice`, `npc_postino`, `npc_pompiera`.
- **Cartelli:** 10, tutti con testo:
  - il cartello del villaggio e quello verso Black Hat;
  - 3 cartelli delle attività ("Centro Password", "Accademia di Crittografia", "Ufficio Protocolli");
  - 5 cartelli dei quartieri.
- **Oggetti:** 158 collisioni, 42 `breakable` (alberi e cespugli del Modern Exteriors), 1 `fx`.
- **Controlli:**
  - `python tools/check_map.py` → `redhat.tmj: OK`, `whitehat.tmj: OK`. Il controllo 3 è saltato: `game/` non esiste ancora;
  - nessun pezzo si sovrappone e nessuna base solida blocca una strada (lo script si ferma in quel caso);
  - tutti gli 83 pezzi dell'atlante compaiono nella mappa;
  - NPC con `sprite`, `lines`, `gender` e `hp`;
  - porte, scalinata e punti delle attività controllati ingrandendo l'anteprima.
- **Verifica rispetto alle proposte:** tutti i punti sono presenti. Cosa cambia rispetto a quanto proposto:
  - **dimensione 120×100** al posto di "circa 110×90", per far stare la scuola (24×23) e la caserma;
  - **un solo atlante**: non è servito dividerlo;
  - **il Mercato** ha bancarelle e un'insegna dell'usato, ma non i negozi dell'usato: nel pack sono fatti di pezzi modulari;
  - **i confini dei quartieri:** siepi, staccionata, filari di alberi, laghetto, recinti dei campi. Niente ruscello né muretto.

**Testi in italiano da tradurre** in `maptext.en.js` (quando esisterà `game/`): 10 cartelli, battute e consigli di 11 NPC, titolo.

**Da concordare col gruppo:**
- i pezzi da altri pack;
- i nomi dei nuovi NPC e degli sprite;
- `charScale` 48;
- l'insegna "G-NERIC CORP" (inventata).

## 2026-12-10 – Modifiche fatte in Tiled riportate nello script
- L'utente ha modificato la mappa in Tiled e l'ha salvata come `maps/whitehat.2.2.tmx`. Le modifiche, trovate confrontando i file casella per casella, sono state **riportate in `tools/gen_whitehat_map.py`**: lo script resta la fonte della mappa.
  - **Faro** in più a ovest del campo da basket: parte alta nelle colonne 44–45, righe 78–81 (`above`); base nella riga 82 (`decor`). Aggiunta la **collisione** della base (44, 82, 2×1), che in Tiled mancava.
  - **Sabbia** della Zona Sport allargata di una colonna: ora va da x 44 a x 77.
  - Ciuffo d'erba nella casella (43, 81).
- **Non riportate**, perché involontarie:
  - la metà bassa del cartello "Zona Sport" (57, 73) cancellata;
  - due tile di prato (62, 73–74) cambiate sotto la sabbia, dove non si vedono.
- **Ciuffi d'erba:** ora ogni casella usa un proprio seme (le sue coordinate). Aggiungere o spostare un pezzo non sposta più i ciuffi nel resto della mappa. I ciuffi sono stati ridistribuiti una volta, con la stessa densità.
- **Copie della mappa** create per sbaglio in Tiled (`whitehat.2.tmx`, `whitehat.2.tmj`, `whitehat.2.2.tmx`): spostate in `maps/varianti/`. `check_map.py` le leggeva come mappe vere e segnalava le attività ripetute.
- Rigenerata con `python tools/gen_whitehat_map.py --force`.
- **Controlli:** `python tools/check_map.py` → `redhat.tmj: OK`, `whitehat.tmj: OK`; anteprima della Zona Sport controllata: tre fari, ognuno con la collisione alla base.

## 2026-12-10 – Barbecue e casette per uccelli visibili, nuovo controllo nello script
- **Problema segnalato:** nel Parco del Lago il barbecue e le casette per uccelli non si vedevano.
  - Il barbecue (66, 23) stava nella stessa colonna di un lampione: la testa del lampione (livello `above`) copriva il barbecue (livello `decor`). Il controllo delle sovrapposizioni guardava un livello alla volta e non se n'era accorto.
  - Le casette erano pali larghi una sola tile, lontani dal sentiero.
- **Correzioni nel Parco:**
  - barbecue spostato accanto al primo tavolo (57, 23), più un secondo barbecue accanto all'altro tavolo (65, 22);
  - 2 casette in più, rosa (49, 12) e marrone (70, 13), sulla riva del lago accanto al sentiero. In tutto le casette sono 4.
- **Stesso problema trovato in altri 3 punti**, ora corretti:
  - cespuglio sotto un lampione nel parco (53, 26 → 51, 26);
  - angolo del chiosco del gelato sotto la sbarra (x 108 → 107);
  - albero sotto un lampione nel Borgo (43, 62 → 43, 61).
- **Nuovo controllo in `tools/gen_whitehat_map.py`:** lo script si ferma se un pezzo finisce sotto la parte alta di un altro pezzo, cioè stessa casella su livelli diversi. Il bordo di alberi è escluso, perché è fatto apposta così. Provato rimettendo il barbecue al vecchio posto: lo script si ferma con `lamp in (66,24) e bbq si coprono a vicenda nella casella (66,24)`.
- Rigenerata con `--force`. **Controlli:**
  - `python tools/check_map.py` → `redhat.tmj: OK`, `whitehat.tmj: OK`;
  - nessun pezzo coperto da un altro;
  - anteprima del Parco controllata.

## 2026-12-10 – 2FA collegato alla Caserma dei Pompieri (solo racconto, opzione A)
- **Decisione:** `wh_2fa` resta una notifica sul telefono, come prevede `CLAUDE.md` §1. Nessun oggetto `activity` sulla mappa e nessuna regola cambiata. La Caserma dei Pompieri (SE) diventa il luogo che **racconta** la verifica in due passaggi: il camion esce solo con due conferme, la chiave del caposquadra e il codice sul telefono.
- **Testi cambiati** in `tools/gen_whitehat_map.py`:
  - cartello `sign_pompieri`: "Caserma dei Pompieri: il camion esce solo con due conferme, la chiave del caposquadra e il codice sul telefono. Proprio come la verifica in due passaggi!";
  - NPC Vittoria, `lines`: "Per far partire il camion serve la mia chiave...|...e il codice che mi arriva sul telefono.";
  - NPC Vittoria, `tip`: "Attiva la verifica in due passaggi: anche se rubano la password, senza il codice non entrano.".
- **Proposta per il gruppo** (opzione B, da decidere): rendere `wh_2fa` un'attività vera nella caserma, con una sfida in ogni angolo del villaggio. Richiede di cambiare il §1 di `CLAUDE.md`.
- Rigenerata con `--force`. **Controlli:** `python tools/check_map.py` → `redhat.tmj: OK`, `whitehat.tmj: OK`.
- Da tradurre in `maptext.en.js`: il nuovo testo del cartello e le nuove battute di Vittoria.

## 2026-12-10 – Documento dei quartieri
- **Nuovo file** `docs/whitehat_mappa.md`, per il gruppo. Contiene:
  - la tabella degli 8 quartieri più la piazza (zona, edificio principale, altri elementi, idea), ricavata dallo stato attuale dello script;
  - il riassunto dei collegamenti tra argomenti e NPC;
  - l'elenco di ciò che resta da fare.
- `docs/` è la cartella prevista da `CLAUDE.md` per i documenti ed è esclusa da Vercel (`.vercelignore`).

## 2026-12-10 – Tabella dei quartieri in PDF
- **Nuovo file** `maps/whitehat_quartieri.pdf`: una pagina A4 orizzontale con la tabella dei quartieri (quartiere, zona, edificio principale, altri elementi, idea), la stessa di `docs/whitehat_mappa.md`. Creato con `reportlab`; controllato trasformando la pagina in immagine (`pypdfium2`). Le due librerie sono state installate con `python -m pip`.
- **Attenzione:** `.vercelignore` esclude da `maps/` solo `*.tmx`, `tilesets/` e `varianti/`. Un PDF in `maps/` verrebbe quindi pubblicato su Vercel, mentre `CLAUDE.md` §9 vuole in `maps/` solo i `.tmj`. Prima della pubblicazione il PDF va spostato (in `docs/` o in `maps/varianti/`), oppure va aggiunta una regola a `.vercelignore`, d'accordo con il gruppo.

## 2026-12-10 – Primo commit locale del lavoro su White Hat
- Autore Git impostato **solo per questo repo** (`git config` locale): Alessandro Lops.
- Il PDF è stato rigenerato con i dati compressi in forma binaria. Prima Git lo prendeva per testo e su Windows avrebbe potuto cambiarne gli a-capo e rovinarlo; ora lo tratta come file binario. Il contenuto è lo stesso.
- **Commit locale** su `mappa-white-hat`, **nessun push**. File inclusi:
  - `maps/whitehat.tmx`, `maps/whitehat.tmj`, `maps/tilesets/whitehat_props.tsx`;
  - `tools/gen_whitehat_map.py`;
  - `docs/whitehat_mappa.md`, `maps/whitehat_quartieri.pdf`;
  - `STORY.md`.
- **Esclusi:**
  - `maps/varianti/`: copie di riserva, restano solo sul computer;
  - `assets/`, i pack e i `.bak`, ignorati da Git.

---

## 2026-12-11 – Preparazione della pull request
- **Branch** rinominato da `mappa-white-hat` a `whitehat/mappa` (CLAUDE.md §4: `<villaggio>/<argomento>`).
- **Registro** rinominato da `STORY.md` a `STORY_WHITEHAT.md`, come `STORY_BLACKHAT.md` di Black Hat, per evitare il conflitto sullo stesso file.
- **Unito `main` aggiornato** (`a6bc9c4`): mappa Black Hat, regola sugli atlanti in Git, `.gitignore` aggiornato. Nessun conflitto.
- **Atlante in Git:** `assets/tilesets/whitehat_props.png` (3840 × 2496), come chiede la nuova regola del §6.1. `me_terrains.png` e `me_city_terrains.png` restano fuori: sono fogli del pack Modern Exteriors condivisi con Red Hat, non atlanti costruiti per la mappa.
- **Non fatto, per scelta:** `portal` verso `blackhat`, attività dentro interni `house_wh_…`, spostamento di `maps/whitehat_quartieri.pdf`.
- **File:** `STORY_WHITEHAT.md`, `assets/tilesets/whitehat_props.png`.
- **Controlli:** `python tools/check_map.py` → `whitehat.tmj: OK`, `redhat.tmj: OK`; `blackhat.tmj` ha 6 errori già presenti su `main` (interni `house_bh_…` e `malwaregroove` non ancora esistenti), non legati a White Hat. Nessun push.

## 2026-12-11 – Push del branch
- `maps/whitehat_quartieri.pdf` tolto dalla pull request (resta solo in locale, escluso in `.git/info/exclude`).
- Push di `whitehat/mappa` su `origin`, su richiesta esplicita, per aprire la pull request verso `main`.
- **File:** `STORY_WHITEHAT.md`; rimosso da Git `maps/whitehat_quartieri.pdf`.
- **Controlli:** `python tools/check_map.py` → `whitehat.tmj: OK`.

## 2026-12-11 – Pull request aperta
- Installato GitHub CLI 2.106.1 (`winget`), login con l'account `alelop5`.
- Aperta la PR #7 `whitehat/mappa` → `main`: https://github.com/jimmyxan/CyberQuest/pull/7
- **File:** `STORY_WHITEHAT.md`. Commit solo locale, non ancora caricato.

## 2026-12-29 – Casa del giocatore: riconoscibile da fuori, arredata dentro
- **Fuori:** insegna «HOME» con una casetta sopra la porta e cartello accanto (`sign_home`, tile 31,67, con la sua collisione). L'insegna sta nelle tile della facciata, come «PASSWORD».
- **Dentro** (`house_wh_home`): angolo cottura, tavolo della colazione con tappeto, bacheca che si legge (`home_board`), poster, zaino, pallone. Letto, armadio, computer, uscita e punti di arrivo non sono cambiati. Arredi disegnati da noi a grana 3 px, da approvare (CLAUDE.md §7.3).
- **Script:** `gen_story_interiors.py arreda` aggiunge i mobili alla stanza già fatta, perché su questo computer manca il pack `Modern tiles_Free/`; `hq_art.py insegna casa` scrive l'insegna.
- **File:** `maps/whitehat.*`, `maps/house_wh_home.*`, `maps/tilesets/house_wh_home_props.tsx`, atlanti `whitehat_props`, `whitehat_compact`, `house_wh_home_props`, `tools/gen_story_interiors.py`, `tools/hq_art.py`, `game/src/data/maptext.en.js`, `api/_knowledge.mjs` (generato), `CREDITS.md`.
- **Controlli:** `check_map.py` OK, `npm test` 385 su 385. Nel browser, a 1280 × 720 in italiano e 844 × 390 touch in inglese: lettura di bacheca e cartello, uscita e rientro.
- **Pubblicazione:** branch `whitehat/interni`, pull request verso `main` su richiesta di Alessandro.

## 2026-12-29 – «Casa tua» sulla mappa e sulla minimappa
- **Cosa:** casetta arancione con il nome sulla porta di casa, nella mappa intera e nella minimappa, più la voce nella legenda (solo dove c'è la casa). Modifica al motore fatta con l'ok di Alessandro.
- **File:** `game/src/ui/minimap.js`, `game/src/logic/minimap.js` (`doorMarker`), `game/tests/minimap.test.js`, `game/index.html`, `it.js`/`en.js` (`map.home`), `docs/chatbot_base.md`, `api/_knowledge.mjs` (generato), CLAUDE.md §6.7.

## 2026-12-29 – Interno della Caserma dei Pompieri
- **Cosa:** `house_wh_firestation`, visita facoltativa senza attività. Racconta la verifica in due passaggi: il camion parte solo con la chiave e il codice sul telefono. Disposta come si vede da fuori: ingresso in basso a sinistra, garage con camion e consolle a destra; poi spogliatoio, centralino, zona riposo; tre cartelli; Ivo (autista) e Nina (centralinista).
- **Fuori:** porta sull'ingresso con le ante scorrevoli, spawn `from_house_wh_firestation`, collisione dello zoccolo del muro.
- **Personaggi nuovi:** `npc_pompiere` e `npc_centralinista` (righe in `gen_characters.py`, divisa senza casco). Manca Modern Interiors free: i fogli sono ricavati da quelli di Joel e dell'analista, con la divisa del pack sopra. I 4 PNG sono in Git con `git add -f`, come i personaggi della PR #53; vanno messi anche nella cartella condivisa.
- **File:** `tools/gen_house_wh_firestation.py`, `maps/house_wh_firestation.*`, il suo atlante e `.tsx` (nuovi); `maps/whitehat.*`, `tools/gen_characters.py`, `assets.config.js`, `maptext.en.js`, `CREDITS.md`.
- **Controlli:** `check_map.py` OK, `npm test` 388 su 388. Browser, 1280 × 720 in italiano e 844 × 390 touch in inglese: ingresso, tre cartelli, due dialoghi, uscita. L'errore 404 in console è solo `favicon.ico`.
- **Mappa e minimappa:** telefono viola con il nome «Doppia verifica (2FA)» sulla porta della caserma, voce «Sfida sul telefono» nella legenda, che ora va a capo se non ci sta; completata `wh_2fa`, bollino verde. Motore: `minimap.js`, `game.config.js` (`MINIMAP.phone`), `index.html`, `it.js`/`en.js`.
- **Aperto:** arredi e personaggi da approvare (CLAUDE.md §7.3). Branch `whitehat/caserma`, che parte da `whitehat/interni` (PR #54).

## 2026-12-30 – Nomi di White Hat ispirati a Pokémon
- **Cosa:** ogni villaggio richiama un gioco famoso nei nomi; per White Hat è Pokémon. Otto NPC mostrano un nome nuovo: Aldo → Professor Oak, Sara → Misty, Tommaso → Ash, Luca → Brock, Marta → Erika, Irma → Agatha, Elena → Sabrina, Ivo (caserma) → Blaine. Bruno resta com'è. Solo i nomi: niente immagini o loghi.
- **Come:** proprietà `label` (CLAUDE.md §8.3). Il nome dell'oggetto non cambia, quindi salvataggi, carattere degli NPC e codice restano uguali.
- **File:** `maps/whitehat.*`, `maps/house_wh_firestation.*`.
- **Controlli:** `check_map.py` 25 su 25, `npm test` 405 su 405. Nel browser: dialogo con tutti e otto.
- **Branch:** `whitehat/nomi-npc`, pull request verso `main` su richiesta di Alessandro.
