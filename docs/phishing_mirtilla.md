# Phishing: le sfide di Mirtilla

Specifica delle quattro sfide di phishing, una per villaggio, **obbligatorie** per completarlo (decisione di valx, 2026-12-15). Parte da `docs/whitehat_attivita.md` §5 ed estende la stessa meccanica agli altri villaggi.

**Obiettivo didattico:** riconoscere un messaggio ingannevole spiegando perché lo è, e non gridare al phishing quando è legittimo.

## Come parte
1. Il giocatore esplora un villaggio e non è impegnato in nessuna attività. Dopo 20–60 s Mirtilla entra da fuori schermo e lo raggiunge. In alto compare l'obiettivo *Mirtilla ti sta cercando: aspettala*.
2. Quando è accanto: *Ascolta cosa Mirtilla ha da dirti*. Il giocatore le parla con il tasto azione.
3. Dopo il dialogo: *Aiuta Mirtilla a controllare la sua posta*, e si apre la sua posta.
4. Sfida superata: *Obiettivo completato*, Mirtilla ringrazia e svanisce: in quel villaggio non torna più. Se il giocatore esce prima, lei aspetta lì: *Torna da Mirtilla e controlla la sua posta*.

## La sfida
Un programma di posta con 2 o 3 messaggi, da giudicare in qualsiasi ordine. Il giocatore:
- **segna** le parti sospette toccandole (di nuovo per togliere il segno): mittente, oggetto, frasi, link, allegati, dettagli tecnici;
- **controlla** nella barra in basso dove porta un link o che tipo di file è un allegato, passandoci sopra o toccandolo;
- **giudica:** *È phishing* o *È affidabile*.

| Giudizio | Esito |
|---|---|
| phishing, con almeno 3 indizi diversi e al massimo 1 parte normale segnata | superato: indizi trovati e mancati, ognuno spiegato, e cosa sarebbe successo |
| phishing, con meno di 3 indizi | da riprovare |
| phishing, con 2 o più parti normali segnate | da riprovare: segnare tutto non basta |
| phishing giudicato affidabile | pericolo: cosa sarebbe successo, da riprovare |
| legittimo giudicato affidabile | superato, con il perché |
| legittimo giudicato phishing | falso allarme, con il perché; da rigiudicare |

Dal secondo errore sullo stesso messaggio compare un suggerimento su un indizio non ancora segnato. La sfida è completata quando tutti i messaggi sono giudicati correttamente.

## I messaggi
| Villaggio | Tema | Phishing | Legittimi |
|---|---|---|---|
| White Hat | le basi: mittente, saluto, fretta, link, allegato | NinjaPay, conto da verificare | NinjaPay, riepilogo mensile |
| Black Hat | fingersi qualcuno | corriere con 1,95 € da pagare; falso direttore e carte regalo | corriere, consegna prevista |
| Malware Groove | come entra il malware | fattura con macro; falso aggiornamento del browser | turni in PDF da una collega |
| Red Hat | truffe su misura, con i dettagli tecnici (Rispondi a, SPF, DKIM) | cambio di IBAN di un fornitore; falsa assistenza IT che chiede il codice 2FA | avviso di nuovo accesso |

Aziende, persone e siti sono inventati, i domini sono `.example`. I testi, in italiano e inglese, sono in `game/src/minigames/phishing/mails.js`.

## Enciclopedia
Ogni sfida sblocca una voce del capitolo Phishing (`ency.ph_*` in `it.js` ed `en.js`). È una differenza dal prototipo, dove il phishing non ne aveva.
