# Specifica: Indagine OSINT (`rh_osint`, Red Hat)

Stato: **realizzata il 2026-12-26**, dal piano `docs/piano_rh_osint.md` (storia, passi, file da generare). Qui ci sono solo le regole che valgono; i testi completi, in italiano e inglese, sono in `game/src/minigames/rh_osint/texts.js`, soluzione e dettagli tecnici nel `MANUALE.md` della stessa cartella.

## Obiettivo didattico
- Username ed email riutilizzati collegano account che sembravano separati.
- Parlano di noi anche le foto e le liste di amici degli altri.
- I vestiti non identificano una persona: contano i tratti che restano (capelli, orecchino, neo).
- Chi indaga guarda e non tocca: like, follow e messaggi avvertono la persona.
- Un indizio non è una prova: servono conferme, e gli omonimi esistono.
- L'OSINT richiede uno scopo lecito: il nome va a chi indaga, non sui social.

## Regole
- Obbligatoria per completare Red Hat. Si avvia dalla postazione degli analisti in `house_rh_cyberlab`.
- 6 passi nell'ordine del piano (§4), con 3 suggerimenti ciascuno; l'ultimo passo ha tre compiti: conferma, nome, scelta finale.
- Nessun tempo limite, nessuna penalità, nessun salvataggio a metà.
- Tutto è simulato: nessuna ricerca vera, siti ed email `.example`, persone inventate e adulte.
- Foto e video sono facoltativi: senza, l'attività usa i suoi disegni. Prompt per generarli: `docs/prompt_immagini_osint.md`.

## Snapmatic
Disposizione dei social fotografici (home, storie, reel, ricerca, profili a schede), con logo, nome e colori nostri. Le sorprese non contengono indizi e non servono per completare.

## Eccezioni a CLAUDE.md §6.8, decise da valx
- Logo di **Peregram**: cerchio blu come Telegram, con una pera al posto dell'aeroplanino.
- Il bot si chiama **Sherlock**, come lo strumento vero. Il rapporto finale dice che quello vero cerca solo username.

## Differenze dal piano
Elenco nel `MANUALE.md`, §8. La principale: la titolare del bar si chiama Marina, perché Nora è già un NPC del laboratorio.
