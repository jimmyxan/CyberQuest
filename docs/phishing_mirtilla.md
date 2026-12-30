# Phishing: le sfide di Mirtilla e del Capitano Ghost

Specifica delle due sfide di phishing, una a White Hat e una a Red Hat, **obbligatorie** per completare il villaggio. Parte da `docs/whitehat_attivita.md` §5. Dal 2026-12-28 (decisione di valx) la sfida non c'è a Black Hat e Malware Groove. A White Hat la porta Mirtilla, con una email di phishing; a Red Hat la porta il Capitano Ghost, con due email arrivate al campo: una del nemico (phishing) e una degli alleati (legittima).

**Obiettivo didattico:** riconoscere un messaggio ingannevole spiegando perché lo è, e non gridare al phishing quando è legittimo.

## Come parte
1. Il giocatore ha completato altre 2 sfide del villaggio (a White Hat questa è la terza, a Red Hat la penultima: dopo l'OSINT e i pacchetti, prima dell'allarme). Dopo 20–60 s di esplorazione Mirtilla (a Red Hat il Capitano Ghost, con lo stesso comportamento) entra da fuori schermo e lo raggiunge. In alto compare l'obiettivo *Mirtilla ti sta cercando: aspettala*. Se prova a entrare nell'edificio di un'altra sfida da fare non entra, compare *Aspetta! C'è qualcuno che sta arrivando da te* e Mirtilla arriva subito.
2. Quando è accanto: *Ascolta cosa Mirtilla ha da dirti*. Il giocatore le parla con il tasto azione.
3. Dopo il dialogo: *Aiuta Mirtilla a controllare la sua posta*, e si apre la sua posta.
4. Sfida superata: *Obiettivo completato*, Mirtilla ringrazia e svanisce: in quel villaggio non torna più. A Red Hat l'allarme parte almeno 20 s dopo. Se il giocatore esce prima, lei aspetta lì: *Torna da Mirtilla e controlla la sua posta*.

## La sfida
Un programma di posta con 1 messaggio a White Hat e 2 a Red Hat, da giudicare in qualsiasi ordine. Il giocatore:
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
| White Hat | le basi: mittente, saluto, fretta, link, allegato | NinjaPay, conto da verificare | nessuno |
| Red Hat | truffe su misura, con i dettagli tecnici (Rispondi a, SPF, DKIM) | «Avamposto Nord» cambia le coordinate di consegna di un convoglio | avviso di nuovo accesso del Comando Alleato |

Aziende, persone e siti sono inventati, i domini sono `.example`. I testi, in italiano e inglese, sono in `game/src/minigames/phishing/mails.js`.

## Enciclopedia
Ogni sfida sblocca una voce del capitolo Phishing (`ency.ph_*` in `it.js` ed `en.js`). È una differenza dal prototipo, dove il phishing non ne aveva.
