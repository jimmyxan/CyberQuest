# Crediti

Elenco ufficiale degli asset di terze parti (CLAUDE.md §6.1). La schermata dei crediti del gioco lo riprende.

| Pack | Autore | Link | Licenza | Usato per |
|---|---|---|---|---|
| Modern Exteriors | LimeZu | https://limezu.itch.io/ | licenza del pack (`modernexteriors-win/Modern_Exteriors_License.pdf`) | tileset di Red Hat; barelle in `house_rh_hospital_props.png`; pacchi, lettere e cassette in `house_wh_protocols_props.png`; oggetti animati (`assets/objects/`); personaggi `scout1`–`scout6`, `postman1`–`postman3` (segnaposto, §11); divise e cappelli degli NPC (`npc_*`) |
| Modern Interiors (versione free) | LimeZu | https://limezu.itch.io/ | licenza free: solo uso non commerciale (`Modern tiles_Free/LICENSE.txt`) | pareti (ricolorate) e zerbino in `house_rh_cyberlab.png` e `house_rh_hq_props.png`; pareti, zerbino, finestre, piante e parte dei mobili (divani, banchi, sedie, scaffali, camino, mappamondo, orologio) in `house_wh_password_props.png`, `house_wh_crypto_props.png` e `house_wh_protocols_props.png`; pareti, zerbino, divano, piante, bacheca, finestra e scatole in `house_rh_serverdepot_props.png` e `house_rh_hospital_props.png`; persone di base degli NPC (`npc_*`), ricolorate da `tools/gen_characters.py` |
| Green Apocalypse | da completare | da completare | da recuperare (§11) | pezzi in `redhat_props.png` |
| Cyberpunk City | da completare | da completare | da recuperare (§11) | pezzi in `redhat_props.png`, i cinque `house_bh_*_props.png`, rack e colonnine in `house_rh_serverdepot_props.png` |
| Foto «Bliss» (sfondo di Windows XP) | Charles O'Rear, © Microsoft | https://archive.org/details/bliss-600dpi_202006 | **nessuna licenza libera**: eccezione decisa da valx per uso didattico | sfondo del desktop in `mg_adware`, `mg_ransomware` e `mg_trojan` (`assets/wallpapers/bliss.jpg`) |
| Foto e video di `rh_osint` | generati dal gruppo con ChatGPT (OpenAI) e Gemini (Google); le 16 foto facoltative del 2026-12-29 con Gemini | https://chatgpt.com, https://gemini.google.com | immagini generate dall'AI, persone inventate; condizioni d'uso dei due servizi | `assets/osint/`: foto dei profili di Snapmatic e video della telecamera |
| Jersey 10, 15 e 25 (font) | The Soft Type Project Authors | https://github.com/scfried/soft-type-jersey | SIL Open Font License 1.1 (`game/src/minigames/bh_dos/pixel/OFL-Jersey.txt`) | scritte nei disegni di `bh_dos` e `bh_mitm` |
| Micro 5 (font) | The Soft Type Project Authors | https://github.com/scfried/soft-type-micro | SIL Open Font License 1.1 (`game/src/minigames/bh_mitm/pixel/OFL-Micro5.txt`) | scritte piccole nei disegni di `bh_mitm` |
| Phaser 3.80.1 | Phaser Studio | https://phaser.io | MIT | motore (`game/vendor/phaser.min.js`) |

Ricavati dai pack con `tools/gen_objects.py`, in `assets/objects/`: bandiera, mulino, falò, corvo e piccione fermo (Modern Exteriors), fiamma dei bracieri (dalla mappa di Malware Groove). I fotogrammi del piccione in volo sono disegnati dal gruppo.

Disegnati dal gruppo, nessun materiale di terzi (`tools/own_art.py`): bacheca dei bersagli, scrivania, insegna con l'amo, croce e monitor della Cybernetics Clinic; computer dell'accampamento di Malware Groove; arredi del deposito server e dell'ospedale di Red Hat (`RED_HAT`); arredi e pavimento del laboratorio cyber (`tools/cyberlab_art.py`); arredi della base operativa e insegne «RED HAT HQ» e «PASSWORD» (`tools/hq_art.py`); arredi dei tre interni di White Hat (`tools/gen_house_wh_*.py`); cucina, tavolo, bacheca e oggetti della casa del giocatore (`tools/gen_story_interiors.py`) e insegna «HOME» (`tools/hq_art.py`); arredi della Caserma dei Pompieri (`tools/gen_house_wh_firestation.py`; camion di Modern Exteriors); il Varco, il portone del laboratorio e il cancello di Trevor (`tools/varco_art.py`); porta del Varco 22 e casse del New Club (`tools/own_art.py`).

Interni di Malware Groove, disegnati dal gruppo (`tools/ruins_art.py`): televisori, computer e sagome dell'agenzia pubblicitaria; scrivania, archivi incatenati, ritratto, finestre, camino e tappeti della casa del sindaco; mappa dei quartieri, postazioni e generatori della centrale; schermo della rete e terminale del server dati.
