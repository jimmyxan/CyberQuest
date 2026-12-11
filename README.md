# CyberQuest

Gioco educativo 2D sulla cybersecurity (Ingegneria del Software, Politecnico di Bari).

> **Devi creare un minigioco?** Prima di scrivere codice leggi **[LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md](LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md)**. Vale per le persone e per gli agenti AI.

Prima di iniziare leggi **[CLAUDE.md](CLAUDE.md)**: regole per codice, mappe, asset e pubblicazione (Claude Code lo legge in automatico).

- `tools/check_map.py`: controllo delle mappe (`python3 tools/check_map.py`).
- `tools/gen_redhat_map.py`: generatore della mappa Red Hat, esempio di mappa costruita da script (richiede Pillow e i pack originali).
- `tools/gen_malwaregroove_map.py`: generatore della mappa Malware Groove (richiede Pillow e il pack Green Apocalypse).
- `maps/redhat.tmj` / `.tmx`: mappa Red Hat, riferimento per le altre.
- `maps/malwaregroove.tmj` / `.tmx`: mappa Malware Groove (foresta, `charScale` 32).

Gli asset pack **non** sono nella repository: si copiano dalla cartella condivisa (CLAUDE.md §2.2, §3).
