# CyberQuest

Gioco educativo 2D sulla cybersecurity (Ingegneria del Software, Politecnico di Bari).

> **Devi creare un minigioco?** Prima di scrivere codice leggi **[LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md](LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md)**. Vale per le persone e per gli agenti AI.

Prima di iniziare leggi **[CLAUDE.md](CLAUDE.md)**: regole per codice, mappe, asset e pubblicazione (Claude Code lo legge in automatico).

## Avviare il gioco dopo aver clonato la repository

**Cosa serve:** Git, Python 3 e un browser. Node.js 22 o successivo solo per i test. Non c'è niente da compilare e nessun pacchetto da installare.

1. **Clona la repository** (se ce l'hai già: `git checkout main`, poi `git pull`):
   ```bash
   git clone https://github.com/jimmyxan/CyberQuest.git
   cd CyberQuest
   ```
   Scarica anche gli asset (personaggi, oggetti, sfondi e tileset, circa 30 MB): non c'è niente da copiare a mano.
2. **Avvia il server** dalla cartella `CyberQuest` e lascia aperto il terminale:
   ```bash
   python3 serve.py
   ```
   Su Windows: `py serve.py`.
3. **Apri il gioco:** http://localhost:8000/game/. Non aprire `index.html` con un doppio clic: il gioco funziona solo dal server. Per fermare il server: Ctrl+C.

**Controllare che ci sia tutto** (facoltativo):
```bash
cd game
npm test
```

### Se qualcosa non va

| Problema | Cosa fare |
|---|---|
| Mancano i personaggi, il gioco non parte, o `npm test` segnala file mancanti | La copia non è completa o aggiornata: `git checkout main`, poi `git pull`. Se un file di `assets/` risulta cancellato in `git status`, recuperalo con `git restore <file>` |
| `Address already in use` all'avvio | Il server è già acceso in un altro terminale: usa quello o chiudilo |
| Ada non risponde alle domande scritte (errore 501 in console) | È normale in locale: la chat con l'AI funziona solo online. I pulsanti con gli aiuti funzionano |
| Vuoi ricominciare da capo | Apri http://localhost:8000/game/?reset (cancella il salvataggio) |

Comandi principali: frecce o WASD per muoversi, Shift per correre, E per interagire, T per il telefono, M per la mappa.

## Asset e licenze

Gli asset usati dal gioco sono nella repository come **eccezione temporanea**. Sono di terze parti e hanno licenze proprie, elencate in [CREDITS.md](CREDITS.md): non si possono riusare o ridistribuire fuori dal progetto.

Un asset nuovo o cambiato va in Git insieme al codice o alla mappa che lo usa, e uno che non serve più si toglie (CLAUDE.md §6.1). `npm test` segnala quelli mancanti e quelli di troppo. I pack originali non si caricano.

## File utili

- `tools/check_map.py`: controllo delle mappe (`python3 tools/check_map.py`).
- `tools/gen_redhat_map.py`: generatore della mappa Red Hat, esempio di mappa costruita da script (richiede Pillow e i pack originali).
- `tools/gen_malwaregroove_map.py`: generatore della mappa Malware Groove (richiede Pillow e il pack Green Apocalypse).
- `maps/redhat.tmj` / `.tmx`: mappa Red Hat, riferimento per le altre.
- `maps/malwaregroove.tmj` / `.tmx`: mappa Malware Groove (foresta, `charScale` 32).

I pack originali (servono solo agli script di `tools/`, non per giocare) non sono nella repository: si copiano dalla cartella condivisa (CLAUDE.md §2.2, §3).
