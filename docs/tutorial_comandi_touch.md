# Presentazione dei comandi su smartphone – piano

**Superato da [`tutorial_iniziale.md`](tutorial_iniziale.md)** (2026-12-22), implementato.

Stato: **da implementare**, dopo che i minigiochi sono pronti. Questo documento è solo il piano: nel gioco non c'è ancora nulla.
Riferimenti: CLAUDE.md §6.7 (comandi touch), §6.5 (salvataggio), §6.4 (testi); `STORY_MOTORE.md`, voci del 2026-12-21.

## 1. Obiettivo

Al primo avvio su smartphone, il giocatore vede in poche schermate come si gioca con il tocco e sceglie come muoversi: **joystick** o **tocca e vai**. Poi prova davvero i comandi nel villaggio White Hat, guidato dal riquadro **Obiettivo**. Su PC non cambia niente.

## 2. Cosa esiste già (da non rifare)

| Cosa | Dove | Uso nella presentazione |
|---|---|---|
| Modalità touch rilevata in automatico | `applyMode` in `src/ui/input.js` (`pointer: coarse`) | decide se mostrarla |
| Scelta del movimento e della mano | campi `move` (`stick` / `tap`) e `hand` (`right` / `left`) del salvataggio; `applyMode` li applica | la presentazione scrive `move`; `hand` resta `right` (predefinito) |
| Impostazioni del telefono | `settings` in `src/ui/phone.js` | da qui si cambia tutto dopo, e si rivede la presentazione |
| Schermata iniziale (lingua, nickname) | `runStart` in `src/ui/start.js`, `#start` in `index.html` | la presentazione ne riusa pannello, stile e transizioni |
| Riquadro Obiettivo | `objective(chiave, fatto)` in `src/ui/hud.js` | guida la prova nel villaggio |
| Icone pixel | `pixelIcon` in `src/ui/dom.js`, `ICONS` in `src/ui/hud.js` | le stesse icone di fumetto e tasti azione |
| Finestre aperte | `ctx.overlays` (`ctx.busy()`) | mentre la presentazione è aperta, Mirtilla e i tempi si fermano da soli |
| Avviso per ruotare il dispositivo | `#rotate` | la presentazione si vede solo in orizzontale, come il gioco |

## 3. Quando compare

- **Primo avvio:** dopo lingua e nickname, prima di entrare nel gioco, se `input.mode === 'touch'` (rilevata in automatico o impostata a mano).
- **Una volta sola:** nuovo campo del salvataggio `tour` (boolean, predefinito `false`, a `true` quando la presentazione finisce o si salta). Si aggiunge un campo senza toglierne né rinominarne: nessuna migrazione, `migrate()` mette il predefinito ai salvataggi vecchi.
- **Salvataggi già esistenti:** chi ha un salvataggio di prima e gioca da smartphone la vede al primo avvio successivo (`tour` mancante = `false`). Va bene: i comandi sono cambiati.
- **Passaggio a touch più tardi:** chi parte da PC e poi sceglie *Touch* nelle impostazioni la vede alla chiusura del telefono, se `tour` è ancora `false`.
- **A richiesta:** pulsante *Rivedi i comandi* nelle impostazioni del telefono, solo in modalità touch.
- **Mai su PC.** La legenda dei tasti c'è già (§6.7).

Regola pura, con test: `shouldShowTour(save, mode)` in `src/logic/tour.js` (`mode === 'touch' && !save.tour`).

## 4. Le schermate (al massimo 3, come i tutorial dei minigiochi – RNF-4.5)

Stesso pannello «telefono» della schermata iniziale, domande che entrano da destra, pulsanti *Indietro* e *Salta* sempre presenti. Testo grande (base 16–22 px, mai sotto .9em), pulsanti di almeno 44 × 44 px, contrasto 4,5:1.

1. **Come si gioca da smartphone** (panoramica). Un disegno dello schermo con quattro zone etichettate:
   - in basso a sinistra: il movimento (spiegato nella schermata 2);
   - in basso a destra: i tasti azione, che compaiono **solo quando servono** (*Parla*, *Leggi*, *Avvia*, *Colpisci*…);
   - sopra le cose: il fumetto, che si tocca per interagire;
   - in alto: il telefono (Enciclopedia, notifiche, impostazioni) e la minimappa (si tocca per la mappa intera).

   Una frase: «Il telefono a volte si apre da solo, quando un'attività lo richiede».
2. **Come vuoi muoverti?** Due grandi schede da toccare, ognuna con una piccola animazione in loop (ferma con *riduci movimento*, al suo posto un disegno con le frecce):
   - **Joystick:** «Appoggia il pollice a sinistra e trascina. Spingi oltre il bordo per correre.»
   - **Tocca e vai:** «Tocca un punto e il personaggio ci va da solo. Tocca un personaggio o un cartello e ci parla o lo legge.»

   Nessuna scheda preselezionata: si deve scegliere (o *Salta*, che lascia il joystick, il predefinito). La scelta scrive `ctx.save.move` e chiama `applyMode`. Sotto, in piccolo: «Mancino? Puoi spostare i comandi nelle impostazioni del telefono.»
3. **Pronto!** Riepilogo della scelta e «Puoi cambiare tutto nel telefono, in *Impostazioni*». Pulsante *Gioca*: chiude e avvia la prova nel villaggio (§5).

Le animazioni delle schede sono CSS (dito che trascina, personaggio che si sposta su una griglia), senza asset nuovi: niente da aggiungere in `assets.config.js` o `CREDITS.md`.

## 5. Prova guidata nel villaggio (facoltativa, saltabile)

Subito dopo, a White Hat, il riquadro **Obiettivo** propone tre passi brevi. Ognuno si completa facendo la cosa, poi mostra la spunta (`objective(chiave, true)`):

1. «Muoviti fino al cartello del villaggio» (con il metodo scelto): completo quando il cartello del villaggio è a portata (`REACH`).
2. «Leggi il cartello: tocca *Leggi* o il fumetto»: completo quando si chiude il dialogo del cartello.
3. «Apri il telefono»: completo all'apertura del telefono.

Poi parte il benvenuto di sempre (`ctx.notify({ key: 'welcome' })`, oggi in `main.js` subito dopo la creazione del salvataggio), che va spostato **dopo** la prova, così banner e telefono non si sovrappongono alla guida. Mirtilla non disturba: il suo tempo scorre solo a gioco libero.

Da decidere (vedi §9) se la prova serve davvero o bastano le schermate.

## 6. File da toccare

| File | Modifica |
|---|---|
| `src/logic/tour.js` (nuovo) + `tests/tour.test.js` | `shouldShowTour`, ed eventuale avanzamento dei passi della prova (logica pura, CLAUDE.md §6.3) |
| `src/logic/save.js` + `tests/save.test.js` | campo `tour: false` in `newSave`; controllo del tipo in `migrate` |
| `src/ui/tour.js` (nuovo) | apre le 3 schermate, scrive `move` e `tour`, poi avvia la prova; restituisce una Promise come `runStart` |
| `index.html` | markup `#tour` (dentro o accanto a `#start`, stesso stile) e CSS delle schede animate |
| `src/main.js` | dopo `runStart`: se `shouldShowTour`, `await runTour()`; `welcome` spostato dopo la prova |
| `src/ui/phone.js` | pulsante *Rivedi i comandi* nelle impostazioni (solo touch); alla chiusura, controllo del passaggio a touch |
| `src/scenes/WorldScene.js` | segnali per la prova: cartello a portata, dialogo chiuso (meglio come eventi `ctx.emit`, senza logica nuova nella scena) |
| `src/data/it.js`, `en.js` | testi `tour.*` (titoli, descrizioni, pulsanti, obiettivi), stesse chiavi nelle due lingue |
| `CLAUDE.md` | §6.5 campo `tour`; §6.7 presentazione; §6.9 parametro di debug `?tour` (la mostra anche se già vista) |
| `STORY_MOTORE.md` | voce del giorno |

## 7. Prove

- `npm test`: `shouldShowTour` (touch e non vista → sì; vista → no; tastiera → no), campo `tour` nei salvataggi vecchi.
- Playwright a 844 × 390 in touch: primo avvio con lingua, nickname, 3 schermate, scelta *Tocca e vai*, prova guidata completa; *Salta* lascia il joystick; *Rivedi i comandi* dalle impostazioni; ricarica: non ricompare.
- Playwright a 1280 × 720: in modalità automatica da PC non compare mai.
- Inglese, *riduci movimento* (animazioni ferme), dispositivo in verticale (prima l'avviso di rotazione).
- **Smartphone veri**, iPhone e Android: leggibilità, animazioni, scelta con il pollice.

## 8. Perché aspettare i minigiochi

La presentazione cita tasti e fumetto (*Avvia*, *Usa*…) e la prova usa il cartello di White Hat: conviene scriverla quando attività, testi dei cartelli e ordine dei villaggi sono definitivi, così non va riscritta. Nel frattempo i comandi sono documentati in CLAUDE.md §6.7.

## 9. Domande aperte (da decidere prima di implementare)

1. **Prova guidata nel villaggio:** sì (consigliata: si impara facendo) oppure solo le 3 schermate?
2. **Mano:** chiederla nella schermata 2 o lasciarla solo nelle impostazioni (scelta attuale: destrorso predefinito, modificabile nelle impostazioni)?
3. **PC:** basta la legenda dei tasti o serve anche una schermata di benvenuto con i comandi da tastiera?
4. **Combattimento:** citarlo già nella presentazione (*Colpisci* su piante e alcuni personaggi) o lasciarlo scoprire?
5. **Tablet:** con la rilevazione automatica risultano touch; va bene la stessa presentazione?
