// Testi dei sei profili. facts = righe della carta d'identità; options: id → [testo nella mail, reazione della persona].
export default {
  it: {
    pino: {
      name: 'Pino', full: 'Pino Baldi, 71 anni', job: 'Tranviere in pensione', teaser: 'Racconta tutto a tutti.',
      facts: {
        waits: 'Semi rari per l\'orto: arrivano martedì con RapidoPacco',
        contact: 'Il nipote Leo: telefona ogni sera, mai una mail',
        habit: 'Vede un pulsante colorato e lo preme',
        never: 'Telefona a sconosciuti o dà il numero della carta',
      },
      mail: {
        from: '{sender}', to: 'pino.baldi@tettiblu.example', subject: '{subject}',
        body: ['Gentile Pino Baldi,', 'per ricevere la consegna di martedì serve ancora una sua conferma. Senza risposta entro stasera, tutto torna al mittente.'],
        button: '{link}',
      },
      slots: {
        sender: { q: 'Da chi arriva la mail?', options: {
          courier: ['RapidoPacco <consegne@rapidopacco-avvisi.example>', 'RapidoPacco! Sono quelli dei miei semi.'],
          grandson: ['Leo <leo.baldi@posta.example>', 'Leo che scrive una mail? Ma se mi chiama ogni sera… Questo non è lui.'],
          bank: ['Banca Aurora <sicurezza@banca-aurora.example>', 'Banca Aurora? E chi li conosce, io con loro non ho niente.'],
        } },
        subject: { q: 'Quale oggetto gli fa aprire la mail?', options: {
          parcel: ['Il suo pacco è fermo in deposito', 'Fermo in deposito? I miei semi! Vediamo subito.'],
          invoice: ['Fattura n. 4471 non pagata', 'Una fattura? Io ho già pagato tutto. Si sono sbagliati.'],
          server: ['Aggiornamento del server aziendale', 'Server aziendale? Sono in pensione da dieci anni!'],
        } },
        link: { q: 'Cosa gli chiedi di fare?', options: {
          confirm: ['Conferma la consegna', 'Ecco il pulsante colorato. Questo lo so fare!'],
          call: ['Chiama il nostro operatore', 'Telefonare a uno sconosciuto? No, no, grazie.'],
          card: ['Inserisci il numero della carta', 'Il numero della carta? Quello non lo do a nessuno.'],
        } },
      },
      trap: {
        url: 'rapidopacco-avvisi.example/accedi', site: 'RapidoPacco', user: 'pino.baldi',
        lines: [
          { who: 'vera', text: 'Tre risposte giuste e ti ha aperto la porta di casa. Usa la stessa password per tutto, il vecchio.' },
          { who: 'you', text: 'Aspettava solo dei semi per l\'orto.' },
          { who: 'vera', text: 'E noi aspettavamo lui. Prossimo.' },
        ],
      },
      lesson: {
        signs: ['L\'indirizzo era rapidopacco-avvisi.example. Quello vero del corriere è rapidopacco.example.', '"Entro stasera": la fretta serve a non farti controllare.'],
        defence: 'Non premere il pulsante: apri da solo il sito del corriere e cerca lì il tuo pacco. E usa una password diversa per ogni sito.',
      },
    },
    dalia: {
      name: 'Dalia', full: 'Dalia Conti, 28 anni', job: 'Barista del chiosco Caffè Nove', teaser: 'Va sempre di fretta.',
      facts: {
        work: 'Apre il chiosco alle 6 e lavora da sola',
        waits: 'Il ricambio della macchina del caffè, ordinato da FerroVapore',
        habit: 'Legge le mail dal telefono, in dieci secondi, tra due clienti',
        worry: 'Restare senza macchina del caffè nel fine settimana',
        never: 'Scarica file o compila moduli: non ha tempo',
      },
      mail: {
        from: '{sender}', to: 'dalia@caffenove.example', subject: '{subject}',
        body: ['Ciao Dalia,', 'il ricambio per la tua macchina è in magazzino. {lever}'],
        button: '{link}',
      },
      slots: {
        sender: { q: 'Da chi arriva la mail?', options: {
          steam: ['FerroVapore <ordini@ferrovapore-ricambi.example>', 'FerroVapore, finalmente! Il mio ricambio.'],
          roaster: ['Torrefazione Luna <ordini@torrefazioneluna.example>', 'Una torrefazione che mi parla di ricambi? Cestino.'],
          tax: ['Ufficio Tributi <avvisi@tributi-cittadini.example>', 'Tributi? Adesso no, ho la fila. La cancello.'],
        } },
        subject: { q: 'Quale oggetto funziona in dieci secondi?', options: {
          short: ['Ricambio pronto: manca una conferma', 'Pronto! Che cosa devo confermare?'],
          long: ['Comunicazione relativa alle nuove condizioni generali di fornitura', 'Mi sono persa alla terza parola. Avanti il prossimo cliente.'],
          promo: ['Scopri le tazze della nuova stagione', 'Pubblicità. Via.'],
        } },
        lever: { q: 'Quale frase la fa agire subito?', options: {
          noon: ['Se confermi entro le 12 arriva domani, altrimenti lunedì.', 'Lunedì? E il fine settimana senza macchina? Confermo subito!'],
          calm: ['Rispondi pure con calma, entro fine mese.', 'Fine mese? Ci penso dopo. Anzi, me ne sono già scordata.'],
          police: ['Se non rispondi avviseremo le autorità.', 'Le autorità per un ricambio? Questa è una truffa.'],
        } },
        link: { q: 'Cosa le chiedi di fare?', options: {
          tap: ['Conferma con un tocco', 'Un tocco e torno al bancone. Fatto!'],
          file: ['Scarica il modulo da firmare', 'Scaricare, firmare, rispedire… Non ho tempo, lascio stare.'],
          form: ['Compila il questionario (4 pagine)', 'Quattro pagine? Ho sei caffè da fare!'],
        } },
      },
      trap: {
        url: 'ferrovapore-ricambi.example/conferma', site: 'FerroVapore', user: 'dalia',
        lines: [
          { who: 'vera', text: 'Dieci secondi, nemmeno uno per guardare l\'indirizzo. Adoro chi va di fretta.' },
          { who: 'you', text: 'Lavora da sola dalle sei del mattino.' },
          { who: 'vera', text: 'Appunto.' },
        ],
      },
      lesson: {
        signs: ['Sul telefono si vede spesso solo il nome: l\'indirizzo era ferrovapore-ricambi.example, quello vero è ferrovapore.example.', 'Una scadenza di poche ore, proprio su ciò che la preoccupa.'],
        defence: 'Tocca il nome del mittente per vedere l\'indirizzo completo. Se una mail ti mette fretta, chiama il fornitore al numero che hai già.',
      },
    },
    ivo: {
      name: 'Ivo', full: 'Ivo Renzi, 39 anni', job: 'Impiegato all\'archivio di TorreNord', teaser: 'Teme le scadenze e il capo.',
      facts: {
        work: 'Compila il rapporto presenze di TorreNord',
        contact: 'Il suo capo: la dottoressa Sala. Fredda, gli dà del lei, firma «R. Sala»',
        agenda: 'Oggi: consegnare il rapporto. Alle 17:30 Sala ha una riunione',
        worry: 'Deludere il capo',
        habit: 'Esegue subito gli ordini, poi fa le domande',
        never: 'Manda soldi o password per mail: glielo ha vietato il corso aziendale',
      },
      mail: {
        from: '{sender}', to: 'i.renzi@torrenord.example', subject: '{subject}',
        body: ['Buongiorno Ivo,', 'il documento di oggi non risulta consegnato. {lever}', '{sign}'],
        button: '{link}',
      },
      slots: {
        sender: { q: 'A chi obbedirebbe senza discutere?', options: {
          boss: ['R. Sala <r.sala@torrenord-uffici.example>', 'La dottoressa Sala! Che cosa ho sbagliato?'],
          mate: ['Gigi dell\'archivio <gigi@torrenord-uffici.example>', 'Ah, è solo Gigi. Gli rispondo dopo pranzo.'],
          chair: ['Il Presidente <presidente@torrenord-uffici.example>', 'Il presidente scrive a me? Non sa nemmeno che esisto.'],
        } },
        subject: { q: 'Quale oggetto lo tocca di più?', options: {
          report: ['Rapporto presenze: manca il suo', 'Il rapporto! Ero sicuro di averlo consegnato…'],
          prize: ['Un premio di 500 crediti per lei', 'La dottoressa Sala che regala premi? Impossibile.'],
          transfer: ['Bonifico da autorizzare', 'Un bonifico? Io mi occupo di presenze, non di soldi.'],
        } },
        lever: { q: 'Con quale frase gli metti pressione?', options: {
          five: ['Mi serve entro le 17, prima della riunione.', 'Prima della riunione, certo. Ho pochissimo tempo!'],
          week: ['Quando può, in settimana, ci dia un\'occhiata.', 'In settimana? Ma la riunione è oggi. C\'è qualcosa di strano.'],
          fired: ['Muoviti o sei licenziato!!!', 'Mi dà del tu e urla? La dottoressa non scrive così.'],
        } },
        sign: { q: 'Come si firma?', options: {
          sala: ['R. Sala', 'La sua firma, asciutta come sempre.'],
          rosa: ['Un abbraccio, Rosa', 'Un abbraccio?! Non è lei.'],
          office: ['Ufficio Premi', 'Scrive la dottoressa e firma l\'Ufficio Premi? Non torna.'],
        } },
        link: { q: 'Cosa gli ordini di fare?', options: {
          upload: ['Accedi e carica il rapporto', 'Lo carico subito, così è contenta.'],
          password: ['Rispondi con la tua password', 'La password per mail? Al corso ci hanno detto mai.'],
          gift: ['Compra buoni regalo per 200 crediti', 'Soldi? Al corso ci hanno messo in guardia.'],
        } },
      },
      trap: {
        url: 'torrenord-uffici.example/accesso', site: 'TorreNord', user: 'i.renzi',
        lines: [
          { who: 'vera', text: 'Basta la firma del capo e nessuno fa più domande. L\'obbedienza è la serratura più debole.' },
          { who: 'you', text: 'Lo rimprovereranno per colpa mia.' },
          { who: 'vera', text: 'Per colpa sua, diranno. Funziona sempre così.' },
        ],
      },
      lesson: {
        signs: ['L\'azienda usa torrenord.example: torrenord-uffici.example è un altro indirizzo.', 'Autorità e scadenza insieme: due pressioni per non farlo ragionare.'],
        defence: 'Se il capo chiede qualcosa di urgente, verifica con un altro canale: una telefonata o due passi fino al suo ufficio. Chi lavora bene non si offende.',
      },
    },
    nora: {
      name: 'Nora', full: 'Nora Vidal, 45 anni', job: 'Contabile dei Mercati Riuniti', teaser: 'Controlla ogni importo.',
      facts: {
        work: 'Paga i fornitori solo il giovedì, dal suo programma',
        contact: 'Fornitore di carta: CartaViva. Il referente è Elio Monti',
        agenda: 'Fattura CartaViva n. 208, 1.340 crediti',
        news: 'CartaViva annuncia: «Da questo mese le fatture sono su un nuovo portale»',
        habit: 'Confronta numeri e nomi uno per uno',
        dislikes: 'Toni allarmati e offerte: per lei sono segni di truffa',
        never: 'Cambia un conto o apre file senza telefonare',
      },
      mail: {
        from: '{sender}', to: 'n.vidal@mercatiriuniti.example', subject: '{subject}',
        body: ['Gentile Nora Vidal,', '{pretext} {detail}', '{sign}'],
        button: '{link}',
      },
      slots: {
        sender: { q: 'Quale mittente supera il suo controllo?', options: {
          elio: ['Elio Monti <e.monti@cartaviva-portale.example>', 'Monti, di CartaViva. Il portale nuovo, sì, lo avevano annunciato.'],
          free: ['CartaViva <cartaviva.fatture@postalibera.example>', 'Un fornitore con una casella gratuita? No.'],
          ink: ['InchiostroPiù <fatture@inchiostropiu.example>', 'InchiostroPiù non è tra i nostri fornitori.'],
          bank: ['Banca Aurora <avvisi@banca-aurora.example>', 'Con la banca parlo di persona. Cestino.'],
        } },
        subject: { q: 'Quale oggetto le sembra normale?', options: {
          right: ['Fattura n. 208 disponibile', 'La 208. È quella che ho in agenda.'],
          swapped: ['Fattura n. 280 disponibile', 'La 280? A me risulta la 208. Qualcosa non va.'],
          alarm: ['URGENTE: fattura n. 208 bloccata!', 'Tutto questo allarme per una fattura? Sospetto.'],
          offer: ['Fattura n. 208 scontata del 50%', 'Nessuno sconta una fattura già emessa.'],
        } },
        pretext: { q: 'Perché le scrivi?', options: {
          portal: ['Come annunciato, le fatture sono ora sul nuovo portale.', 'Sì, avevo letto l\'annuncio.'],
          iban: ['Abbiamo cambiato conto: usi il nuovo per pagare.', 'Un conto nuovo per mail? Prima telefono. E sento cosa dicono.'],
          virus: ['Il suo computer ha un virus e blocca le fatture.', 'E CartaViva come lo saprebbe? Vende carta.'],
          lost: ['Abbiamo perso i suoi dati e dobbiamo reinserirli.', 'Persi? Allora chiamo io, e subito.'],
        } },
        detail: { q: 'Quale importo indichi?', options: {
          exact: ['Importo: 1.340 crediti.', '1.340. Corrisponde al centesimo.'],
          swapped: ['Importo: 1.430 crediti.', '1.430? Sono 90 crediti di troppo. Non è la mia fattura.'],
          about: ['Importo: circa 1.300 crediti.', '"Circa"? In contabilità non esiste.'],
          later: ['L\'importo sarà visibile dopo l\'accesso.', 'Una fattura senza importo non la apro nemmeno.'],
        } },
        sign: { q: 'Come firmi?', options: {
          elio: ['Elio Monti, CartaViva', 'Stesso nome del mittente. Bene.'],
          elia: ['Elia Monti, CartaViva', 'Elia? Il referente è Elio. Chi sta scrivendo?'],
          team: ['Il team', 'Quale team? Monti si firma sempre.'],
          bank: ['Elio Monti, Banca Aurora', 'Da quando Monti lavora in banca?'],
        } },
        link: { q: 'Cosa le chiedi di fare?', options: {
          view: ['Consulta la fattura sul portale', 'Consultare non costa nulla. Accedo e controllo.'],
          pay: ['Paga subito 1.340 crediti', 'Io pago il giovedì, e dal mio programma.'],
          file: ['Scarica fattura_208.exe', 'Un file così non è una fattura.'],
          iban: ['Aggiorna il conto del fornitore', 'I conti non li cambio senza telefonare.'],
        } },
      },
      trap: {
        url: 'cartaviva-portale.example/fatture', site: 'CartaViva', user: 'n.vidal',
        lines: [
          { who: 'vera', text: 'Ha controllato ogni numero, ed erano tutti giusti. L\'unica cosa falsa era la porta.' },
          { who: 'you', text: 'Era attenta. Le abbiamo usato contro la sua precisione.' },
          { who: 'vera', text: 'Vedi che impari?' },
        ],
      },
      lesson: {
        signs: ['Il nuovo portale era stato annunciato, ma nessuno le aveva detto l\'indirizzo: andava verificato.', 'Numeri giusti non provano chi scrive: una fattura può essere vista o rubata.'],
        defence: 'Quando un fornitore cambia portale o conto, chiedi conferma al numero che usi da sempre, non a quello scritto nella mail.',
      },
    },
    samir: {
      name: 'Samir', full: 'Samir Haddad, 33 anni', job: 'Tecnico di rete di Orbita', teaser: 'Legge sempre gli indirizzi.',
      facts: {
        work: 'Turno di notte: controlla da solo i nodi della rete',
        habit: 'Conosce a memoria gli indirizzi di Orbita, lettera per lettera',
        news: 'Da ieri gli allarmi li manda Vedetta, un servizio esterno',
        contact: 'Gli allarmi chiamano i tecnici per sigla: la sua è SM-07',
        agenda: 'Stanotte il nodo 7 perde dati dalle 02:10',
        worry: 'Dopo 30 minuti di guasto parte la chiamata al responsabile. Sono le 02:32',
        dislikes: 'Messaggi vaghi: vuole nodo, ora e numeri',
        never: 'Installa programmi o dà codici a qualcuno',
      },
      mail: {
        from: '{sender}', to: 's.haddad@orbita.example', subject: '{subject}',
        body: ['{greeting}', '{pretext} {detail}', '{lever}'],
        button: '{link}',
      },
      slots: {
        sender: { q: 'Quale indirizzo non può riconoscere come falso?', options: {
          watch: ['Vedetta <allarmi@vedetta-monitor.example>', 'Vedetta, il servizio nuovo. L\'indirizzo non lo conosco ancora, ma sarà questo.'],
          one: ['Orbita <allarmi@orb1ta.example>', 'orb1ta, con il numero 1. Ci provano sempre.'],
          long: ['Orbita <allarmi@orbita.example.accessi.example>', 'Conta la fine: accessi.example. Non siamo noi.'],
          free: ['Vedetta <vedetta.allarmi@postalibera.example>', 'Un servizio di allarmi con una casella gratuita? No.'],
        } },
        subject: { q: 'Quale oggetto corrisponde alla sua notte?', options: {
          seven: ['Allarme: nodo 7 instabile', 'Il nodo 7. Lo sapevo che peggiorava.'],
          four: ['Allarme: nodo 4 instabile', 'Il nodo 4 è perfetto, lo sto guardando adesso.'],
          vague: ['Problema sulla rete', 'Quale problema? Quale nodo? Cestino.'],
          course: ['Hai vinto un corso di sicurezza', 'Il corso migliore è non aprire questa mail.'],
        } },
        greeting: { q: 'Come lo chiami?', options: {
          code: ['SM-07,', 'La mia sigla. È un allarme vero.'],
          dear: ['Caro Samir,', 'Un allarme automatico che mi chiama "caro"?'],
          other: ['SM-70,', 'SM-70 non sono io. Mail sbagliata, o falsa.'],
          client: ['Gentile cliente,', 'Cliente? Io qui ci lavoro.'],
        } },
        pretext: { q: 'Come descrivi il guasto?', options: {
          loss: ['Dati persi: 18%.', '18%. Un numero preciso, bene.'],
          bad: ['Qualcosa non funziona.', '"Qualcosa"? Un allarme serio dà i numeri.'],
          account: ['Il tuo account sarà cancellato.', 'E che cosa c\'entra con il nodo 7?'],
          phone: ['Virus rilevato sul tuo telefono.', 'Vedetta controlla i nodi, non i telefoni.'],
        } },
        detail: { q: 'Quando è iniziato?', options: {
          right: ['Inizio: 02:10.', 'Le 02:10. Coincide con i miei dati.'],
          day: ['Inizio: 14:10.', 'Alle 14:10 il nodo stava bene. Dati inventati.'],
          tonight: ['Inizio: stanotte.', 'Stanotte quando? Una macchina scrive l\'ora esatta.'],
          odd: ['Inizio: 02:70.', 'Le 02:70 non esistono.'],
        } },
        lever: { q: 'Sono le 02:32: quale avviso torna con i 30 minuti?', options: {
          eight: ['Chiamata al responsabile tra 8 minuti.', 'Alle 02:40, giusto. Devo sbrigarmi!'],
          hours: ['Chiamata al responsabile tra 2 ore.', 'Due ore? La regola è 30 minuti.'],
          past: ['Chiamata al responsabile tra 28 minuti.', 'Dalle 02:10 ne sono già passati 22. Il conto è sbagliato.'],
          fine: ['Multa di 500 crediti tra 8 minuti.', 'Una multa? Da un sistema di allarmi? Ridicolo.'],
        } },
        link: { q: 'Cosa gli chiedi di fare?', options: {
          graph: ['Apri il grafico del nodo 7', 'Guardo il grafico e intervengo. Accedo.'],
          four: ['Apri il grafico del nodo 4', 'L\'allarme era sul 7. Questo messaggio è fatto male.'],
          install: ['Installa la riparazione automatica', 'Installare qualcosa da una mail? Mai.'],
          code: ['Invia il tuo codice di accesso', 'I codici non si danno a nessuno.'],
        } },
      },
      trap: {
        url: 'vedetta-monitor.example/nodo-7', site: 'Vedetta', user: 'SM-07',
        lines: [
          { who: 'vera', text: 'Un tecnico. Di notte, da solo, con un guasto vero. Nessuno è esperto alle due e mezza.' },
          { who: 'you', text: 'Sapeva tutto quello che serviva per non cascarci.' },
          { who: 'vera', text: 'Sapere non basta. Bisogna averne il tempo.' },
        ],
      },
      lesson: {
        signs: ['Un servizio nuovo, con un indirizzo mai visto prima: era il momento di verificare.', 'Un guasto vero rendeva credibile il messaggio, e i pochi minuti toglievano il tempo di pensare.'],
        defence: 'Apri il servizio dai preferiti, mai dalla mail. E usa una chiave di sicurezza: su un sito falso non funziona, anche se tu ci caschi.',
      },
    },
    kern: {
      name: 'Kern', full: 'Ada Kern, 58 anni', job: 'Direttrice dell\'Archivio Civico', teaser: 'Non si fida di nessuno.',
      facts: {
        work: 'Pagamenti, allegati e viaggi li gestisce il suo assistente Tullio',
        agenda: 'Giovedì 18, ore 11:30: parla al convegno «Memoria e Rete». L\'anno scorso era alle 10:00',
        news: 'Titolo del suo intervento: «Carte che non muoiono»',
        contact: 'Il convegno è della professoressa Riva; alle diapositive dei relatori pensa Olmo Fabbri, segreteria',
        habit: 'Vuole essere chiamata «dottoressa», mai «direttrice»',
        worry: 'L\'anno scorso hanno proiettato la versione sbagliata delle sue diapositive',
        dislikes: 'Complimenti, minacce e punti esclamativi',
        never: 'Risponde a caselle gratuite o a chi non conosce il programma',
      },
      mail: {
        from: '{sender}', to: 'a.kern@archiviocivico.example', subject: '{subject}',
        body: ['{greeting}', '{pretext} {detail}', '{lever}', '{sign}'],
        button: '{link}',
      },
      slots: {
        sender: { q: 'Chi avrebbe un motivo per scriverle?', options: {
          office: ['Segreteria Memoria e Rete <fabbri@memoria-rete-relatori.example>', 'La segreteria del convegno. Fabbri, sì.'],
          riva: ['Adele Riva <adele.riva@postalibera.example>', 'La professoressa Riva da una casella gratuita? No.'],
          tullio: ['Tullio <tullio@archivio-clvico.example>', '"clvico", con la L. E Tullio è nella stanza accanto.'],
          award: ['Premio Eccellenza <giuria@premio-eccellenza.example>', 'Un premio che non ho chiesto. Cestino.'],
        } },
        subject: { q: 'Quale oggetto merita la sua attenzione?', options: {
          slides: ['Giovedì 18: verifica delle sue diapositive', 'Le diapositive. Meglio controllare, dopo l\'anno scorso.'],
          wrong: ['Giovedì 11: verifica delle sue diapositive', 'Il convegno è il 18. Chi scrive non conosce il programma.'],
          praise: ['Una relatrice straordinaria!', 'Complimenti e punto esclamativo. Vogliono qualcosa.'],
          travel: ['Giovedì 18: rimborso del suo viaggio', 'I viaggi li segue Tullio. Non è per me.'],
        } },
        greeting: { q: 'Come ti rivolgi a lei?', options: {
          doctor: ['Gentile dottoressa Kern,', 'Corretto. Continuo a leggere.'],
          director: ['Gentile direttrice Kern,', 'La segreteria sa come voglio essere chiamata.'],
          friend: ['Cara Ada,', 'Non ci siamo mai visti.'],
          flattery: ['Illustrissima dottoressa Kern,', 'Illustrissima? L\'adulazione è sempre un cattivo segno.'],
        } },
        pretext: { q: 'Quale motivo sfrutta un suo timore reale?', options: {
          versions: ['abbiamo ricevuto due versioni delle sue diapositive.', 'Due versioni? Di nuovo?'],
          missing: ['ci serve il numero di conto per il suo compenso.', 'Per i pagamenti c\'è Tullio, e la segreteria lo sa.'],
          hacked: ['il suo account è stato violato.', 'E me lo dice la segreteria di un convegno?'],
          album: ['vorremmo inserirla in un albo prestigioso.', 'Altri complimenti. No, grazie.'],
        } },
        detail: { q: 'Quale dettaglio prova che conosci il programma?', options: {
          right: ['Si tratta di «Carte che non muoiono», ore 11:30.', 'Titolo e orario sono giusti.'],
          old: ['Si tratta di «Carte che non muoiono», ore 10:00.', 'Le 10:00 erano l\'anno scorso. Informazioni vecchie.'],
          title: ['Si tratta di «Carte che non dormono», ore 11:30.', 'Il titolo è sbagliato. La segreteria lo ha da mesi.'],
          vague: ['Si tratta del suo intervento.', 'Quale? A che ora? Chi non è preciso non sa.'],
        } },
        lever: { q: 'Come la spingi ad agire senza insospettirla?', options: {
          first: ['Senza indicazioni proietteremo la prima ricevuta.', 'La prima? Era la bozza! Non succederà un\'altra volta.'],
          now: ['Risponda SUBITO!', 'Non prendo ordini in maiuscolo.'],
          threat: ['Altrimenti perderà il posto tra i relatori.', 'Una minaccia? La segreteria non si permetterebbe.'],
          after: ['Può controllare anche dopo il convegno.', 'Dopo non servirebbe a niente. Che messaggio assurdo.'],
        } },
        sign: { q: 'Chi firma?', options: {
          olmo: ['Olmo Fabbri, segreteria dei relatori', 'Fabbri si occupa proprio di questo.'],
          riva: ['Adele Riva, segreteria dei relatori', 'Riva organizza il convegno, non fa la segreteria.'],
          pay: ['Olmo Fabbri, ufficio pagamenti', 'Fabbri segue le diapositive, non i pagamenti.'],
          nobody: ['La segreteria', 'Nessun nome? Chi non firma ha qualcosa da nascondere.'],
        } },
        link: { q: 'Cosa le chiedi di fare?', options: {
          compare: ['Confronta le due versioni', 'Guardo di persona e scelgo quella giusta.'],
          file: ['Scarica l\'allegato', 'Gli allegati li apre Tullio.'],
          fee: ['Versa la quota dei relatori', 'Pagare per parlare? E comunque, c\'è Tullio.'],
          password: ['Rispondi con la tua password', 'La mia password? Conversazione finita.'],
        } },
      },
      trap: {
        url: 'memoria-rete-relatori.example/diapositive', site: 'Memoria e Rete', user: 'a.kern',
        lines: [
          { who: 'vera', text: 'Kern. Tre anni che ci provavo. Otto pezzi, nessuno fuori posto.' },
          { who: 'you', text: 'Non si fidava di nessuno. Ha avuto paura di un solo errore.' },
          { who: 'vera', text: 'Tutti hanno paura di qualcosa. Anche tu.' },
        ],
      },
      lesson: {
        signs: ['Ogni dettaglio era pubblico: programma, titolo e nomi sul sito del convegno. Conoscerli non prova niente.', 'L\'indirizzo vero del convegno è memoria-rete.example; memoria-rete-relatori.example è di chiunque lo abbia registrato.'],
        defence: 'Più una mail è precisa, più va verificata con un altro canale. Una telefonata a Fabbri sarebbe bastata. E segnalala: protegge anche gli altri.',
      },
    },
  },
  en: {
    pino: {
      name: 'Pino', full: 'Pino Baldi, 71', job: 'Retired tram driver', teaser: 'Tells everything to everyone.',
      facts: {
        waits: 'Rare seeds for his garden: they arrive on Tuesday with RapidoPacco',
        contact: 'His grandson Leo: phones every evening, never emails',
        habit: 'Sees a coloured button and presses it',
        never: 'Phones strangers or gives his card number',
      },
      mail: {
        from: '{sender}', to: 'pino.baldi@tettiblu.example', subject: '{subject}',
        body: ['Dear Pino Baldi,', 'we still need your confirmation for Tuesday\'s delivery. Without a reply by tonight, everything goes back to the sender.'],
        button: '{link}',
      },
      slots: {
        sender: { q: 'Who is the email from?', options: {
          courier: ['RapidoPacco <deliveries@rapidopacco-avvisi.example>', 'RapidoPacco! They are the ones with my seeds.'],
          grandson: ['Leo <leo.baldi@posta.example>', 'Leo writing an email? He calls me every evening… This is not him.'],
          bank: ['Banca Aurora <security@banca-aurora.example>', 'Banca Aurora? Never heard of them, I have nothing with them.'],
        } },
        subject: { q: 'Which subject makes him open it?', options: {
          parcel: ['Your parcel is stuck at the depot', 'Stuck at the depot? My seeds! Let me see.'],
          invoice: ['Invoice no. 4471 unpaid', 'An invoice? I have paid everything. They got it wrong.'],
          server: ['Company server update', 'Company server? I retired ten years ago!'],
        } },
        link: { q: 'What do you ask him to do?', options: {
          confirm: ['Confirm the delivery', 'There is the coloured button. This I can do!'],
          call: ['Call our operator', 'Phone a stranger? No, no, thank you.'],
          card: ['Enter your card number', 'My card number? Nobody gets that.'],
        } },
      },
      trap: {
        url: 'rapidopacco-avvisi.example/login', site: 'RapidoPacco', user: 'pino.baldi',
        lines: [
          { who: 'vera', text: 'Three right answers and he opened his front door. The old man uses the same password for everything.' },
          { who: 'you', text: 'He was only waiting for some seeds.' },
          { who: 'vera', text: 'And we were waiting for him. Next.' },
        ],
      },
      lesson: {
        signs: ['The address was rapidopacco-avvisi.example. The courier\'s real one is rapidopacco.example.', '"By tonight": the hurry is there to stop you checking.'],
        defence: 'Do not press the button: open the courier\'s site yourself and look for your parcel there. And use a different password for every site.',
      },
    },
    dalia: {
      name: 'Dalia', full: 'Dalia Conti, 28', job: 'Barista at the Caffè Nove kiosk', teaser: 'Always in a hurry.',
      facts: {
        work: 'Opens the kiosk at 6 and works alone',
        waits: 'The spare part for her coffee machine, ordered from FerroVapore',
        habit: 'Reads emails on her phone, in ten seconds, between two customers',
        worry: 'Being without a coffee machine at the weekend',
        never: 'Downloads files or fills in forms: she has no time',
      },
      mail: {
        from: '{sender}', to: 'dalia@caffenove.example', subject: '{subject}',
        body: ['Hi Dalia,', 'the spare part for your machine is in stock. {lever}'],
        button: '{link}',
      },
      slots: {
        sender: { q: 'Who is the email from?', options: {
          steam: ['FerroVapore <orders@ferrovapore-ricambi.example>', 'FerroVapore, at last! My spare part.'],
          roaster: ['Torrefazione Luna <orders@torrefazioneluna.example>', 'A coffee roaster writing about spare parts? Bin.'],
          tax: ['Tax Office <notices@tributi-cittadini.example>', 'Taxes? Not now, there is a queue. Deleted.'],
        } },
        subject: { q: 'Which subject works in ten seconds?', options: {
          short: ['Spare part ready: confirmation needed', 'Ready! What do I have to confirm?'],
          long: ['Notice concerning the new general terms and conditions of supply', 'I got lost at the third word. Next customer, please.'],
          promo: ['Discover this season\'s new cups', 'Advertising. Gone.'],
        } },
        lever: { q: 'Which sentence makes her act now?', options: {
          noon: ['Confirm by 12 and it arrives tomorrow, otherwise on Monday.', 'Monday? A weekend without the machine? I will confirm right now!'],
          calm: ['Take your time, reply by the end of the month.', 'End of the month? Later, then. In fact, I have already forgotten.'],
          police: ['If you do not reply we will inform the authorities.', 'The authorities, for a spare part? This is a scam.'],
        } },
        link: { q: 'What do you ask her to do?', options: {
          tap: ['Confirm with one tap', 'One tap and back to the counter. Done!'],
          file: ['Download the form to sign', 'Download, sign, send back… No time, forget it.'],
          form: ['Fill in the survey (4 pages)', 'Four pages? I have six coffees to make!'],
        } },
      },
      trap: {
        url: 'ferrovapore-ricambi.example/confirm', site: 'FerroVapore', user: 'dalia',
        lines: [
          { who: 'vera', text: 'Ten seconds, and not one spent on the address. I love people in a hurry.' },
          { who: 'you', text: 'She has been working alone since six in the morning.' },
          { who: 'vera', text: 'Exactly.' },
        ],
      },
      lesson: {
        signs: ['Phones often show only the name: the address was ferrovapore-ricambi.example, the real one is ferrovapore.example.', 'A deadline of a few hours, on the very thing that worries her.'],
        defence: 'Tap the sender\'s name to see the full address. If an email rushes you, call the supplier on the number you already have.',
      },
    },
    ivo: {
      name: 'Ivo', full: 'Ivo Renzi, 39', job: 'Archive clerk at TorreNord', teaser: 'Fears deadlines and his boss.',
      facts: {
        work: 'Fills in the attendance report at TorreNord',
        contact: 'His boss: Dr Sala. Cold, always formal, signs as "R. Sala"',
        agenda: 'Today: hand in the report. Sala has a meeting at 17:30',
        worry: 'Letting his boss down',
        habit: 'Follows orders at once, asks questions later',
        never: 'Sends money or passwords by email: the company course forbids it',
      },
      mail: {
        from: '{sender}', to: 'i.renzi@torrenord.example', subject: '{subject}',
        body: ['Good morning Ivo,', 'today\'s document has not been handed in. {lever}', '{sign}'],
        button: '{link}',
      },
      slots: {
        sender: { q: 'Who would he obey without arguing?', options: {
          boss: ['R. Sala <r.sala@torrenord-uffici.example>', 'Dr Sala! What did I do wrong?'],
          mate: ['Gigi from the archive <gigi@torrenord-uffici.example>', 'Oh, it is only Gigi. I will reply after lunch.'],
          chair: ['The Chairman <chairman@torrenord-uffici.example>', 'The chairman writing to me? He does not even know I exist.'],
        } },
        subject: { q: 'Which subject hits him hardest?', options: {
          report: ['Attendance report: yours is missing', 'The report! I was sure I had handed it in…'],
          prize: ['A 500-credit bonus for you', 'Dr Sala giving bonuses? Impossible.'],
          transfer: ['Bank transfer to authorise', 'A transfer? I do attendance, not money.'],
        } },
        lever: { q: 'Which sentence puts pressure on him?', options: {
          five: ['I need it by 17:00, before the meeting.', 'Before the meeting, of course. I have so little time!'],
          week: ['Have a look at it some time this week.', 'This week? But the meeting is today. Something is odd.'],
          fired: ['Move or you are fired!!!', 'Shouting? Dr Sala does not write like that.'],
        } },
        sign: { q: 'How is it signed?', options: {
          sala: ['R. Sala', 'Her signature, as dry as ever.'],
          rosa: ['Hugs, Rosa', 'Hugs?! That is not her.'],
          office: ['Bonus Office', 'Dr Sala writes and the Bonus Office signs? That does not add up.'],
        } },
        link: { q: 'What do you order him to do?', options: {
          upload: ['Log in and upload the report', 'Uploading it now, so she will be happy.'],
          password: ['Reply with your password', 'My password by email? The course said never.'],
          gift: ['Buy gift cards for 200 credits', 'Money? The course warned us about this.'],
        } },
      },
      trap: {
        url: 'torrenord-uffici.example/login', site: 'TorreNord', user: 'i.renzi',
        lines: [
          { who: 'vera', text: 'The boss\'s signature is enough and nobody asks questions. Obedience is the weakest lock.' },
          { who: 'you', text: 'He will be blamed because of me.' },
          { who: 'vera', text: 'Because of him, they will say. It always works like that.' },
        ],
      },
      lesson: {
        signs: ['The company uses torrenord.example: torrenord-uffici.example is a different address.', 'Authority and a deadline together: two pressures to stop him thinking.'],
        defence: 'If your boss asks for something urgent, check through another channel: a phone call or a short walk to their office. Good managers do not mind.',
      },
    },
    nora: {
      name: 'Nora', full: 'Nora Vidal, 45', job: 'Accountant at Mercati Riuniti', teaser: 'Checks every amount.',
      facts: {
        work: 'Pays suppliers only on Thursdays, from her own program',
        contact: 'Paper supplier: CartaViva. Her contact is Elio Monti',
        agenda: 'CartaViva invoice no. 208, 1,340 credits',
        news: 'CartaViva announces: "From this month invoices are on a new portal"',
        habit: 'Compares numbers and names one by one',
        dislikes: 'Alarmed tones and special offers: to her they mean fraud',
        never: 'Changes an account or opens files without phoning',
      },
      mail: {
        from: '{sender}', to: 'n.vidal@mercatiriuniti.example', subject: '{subject}',
        body: ['Dear Nora Vidal,', '{pretext} {detail}', '{sign}'],
        button: '{link}',
      },
      slots: {
        sender: { q: 'Which sender passes her check?', options: {
          elio: ['Elio Monti <e.monti@cartaviva-portale.example>', 'Monti, from CartaViva. The new portal, yes, they announced it.'],
          free: ['CartaViva <cartaviva.invoices@postalibera.example>', 'A supplier with a free mailbox? No.'],
          ink: ['InchiostroPiù <invoices@inchiostropiu.example>', 'InchiostroPiù is not one of our suppliers.'],
          bank: ['Banca Aurora <notices@banca-aurora.example>', 'I talk to the bank in person. Bin.'],
        } },
        subject: { q: 'Which subject looks normal to her?', options: {
          right: ['Invoice no. 208 available', '208. The one in my diary.'],
          swapped: ['Invoice no. 280 available', '280? I have 208. Something is wrong.'],
          alarm: ['URGENT: invoice no. 208 blocked!', 'All this alarm over an invoice? Suspicious.'],
          offer: ['Invoice no. 208 with 50% off', 'Nobody discounts an invoice already issued.'],
        } },
        pretext: { q: 'Why are you writing to her?', options: {
          portal: ['As announced, invoices are now on the new portal.', 'Yes, I read the announcement.'],
          iban: ['We have changed account: use the new one to pay.', 'A new account by email? I phone first. Let us hear what they say.'],
          virus: ['Your computer has a virus that blocks invoices.', 'How would CartaViva know? They sell paper.'],
          lost: ['We lost your data and need to enter it again.', 'Lost? Then I will call them, right now.'],
        } },
        detail: { q: 'Which amount do you state?', options: {
          exact: ['Amount: 1,340 credits.', '1,340. It matches exactly.'],
          swapped: ['Amount: 1,430 credits.', '1,430? That is 90 credits too many. Not my invoice.'],
          about: ['Amount: about 1,300 credits.', '"About"? There is no such thing in accounting.'],
          later: ['The amount will be visible after login.', 'I do not even open an invoice without an amount.'],
        } },
        sign: { q: 'How do you sign it?', options: {
          elio: ['Elio Monti, CartaViva', 'Same name as the sender. Good.'],
          elia: ['Elia Monti, CartaViva', 'Elia? My contact is Elio. Who is writing?'],
          team: ['The team', 'Which team? Monti always signs.'],
          bank: ['Elio Monti, Banca Aurora', 'Since when does Monti work at a bank?'],
        } },
        link: { q: 'What do you ask her to do?', options: {
          view: ['View the invoice on the portal', 'Viewing costs nothing. I will log in and check.'],
          pay: ['Pay 1,340 credits now', 'I pay on Thursdays, from my own program.'],
          file: ['Download invoice_208.exe', 'A file like that is not an invoice.'],
          iban: ['Update the supplier\'s account', 'I do not change accounts without phoning.'],
        } },
      },
      trap: {
        url: 'cartaviva-portale.example/invoices', site: 'CartaViva', user: 'n.vidal',
        lines: [
          { who: 'vera', text: 'She checked every number, and they were all right. The only fake thing was the door.' },
          { who: 'you', text: 'She was careful. We used her precision against her.' },
          { who: 'vera', text: 'See? You are learning.' },
        ],
      },
      lesson: {
        signs: ['The new portal had been announced, but nobody had told her its address: it needed checking.', 'Correct numbers do not prove who is writing: an invoice can be seen or stolen.'],
        defence: 'When a supplier changes portal or account, ask for confirmation on the number you have always used, not the one in the email.',
      },
    },
    samir: {
      name: 'Samir', full: 'Samir Haddad, 33', job: 'Network technician at Orbita', teaser: 'Always reads the addresses.',
      facts: {
        work: 'Night shift: watches the network nodes alone',
        habit: 'Knows Orbita\'s addresses by heart, letter by letter',
        news: 'Since yesterday alarms come from Vedetta, an outside service',
        contact: 'Alarms call technicians by code: his is SM-07',
        agenda: 'Tonight node 7 has been losing data since 02:10',
        worry: 'After 30 minutes of fault the manager gets a call. It is 02:32',
        dislikes: 'Vague messages: he wants node, time and numbers',
        never: 'Installs programs or gives codes to anyone',
      },
      mail: {
        from: '{sender}', to: 's.haddad@orbita.example', subject: '{subject}',
        body: ['{greeting}', '{pretext} {detail}', '{lever}'],
        button: '{link}',
      },
      slots: {
        sender: { q: 'Which address can he not recognise as fake?', options: {
          watch: ['Vedetta <alarms@vedetta-monitor.example>', 'Vedetta, the new service. I do not know the address yet, but this must be it.'],
          one: ['Orbita <alarms@orb1ta.example>', 'orb1ta, with the number 1. They always try.'],
          long: ['Orbita <alarms@orbita.example.accessi.example>', 'The end is what counts: accessi.example. Not us.'],
          free: ['Vedetta <vedetta.alarms@postalibera.example>', 'An alarm service with a free mailbox? No.'],
        } },
        subject: { q: 'Which subject matches his night?', options: {
          seven: ['Alarm: node 7 unstable', 'Node 7. I knew it was getting worse.'],
          four: ['Alarm: node 4 unstable', 'Node 4 is perfect, I am looking at it now.'],
          vague: ['Network problem', 'Which problem? Which node? Bin.'],
          course: ['You won a security course', 'The best course is not opening this email.'],
        } },
        greeting: { q: 'What do you call him?', options: {
          code: ['SM-07,', 'My code. This is a real alarm.'],
          dear: ['Dear Samir,', 'An automatic alarm calling me "dear"?'],
          other: ['SM-70,', 'SM-70 is not me. Wrong email, or a fake one.'],
          client: ['Dear customer,', 'Customer? I work here.'],
        } },
        pretext: { q: 'How do you describe the fault?', options: {
          loss: ['Data lost: 18%.', '18%. A precise number, good.'],
          bad: ['Something is not working.', '"Something"? A serious alarm gives numbers.'],
          account: ['Your account will be deleted.', 'And what has that got to do with node 7?'],
          phone: ['Virus detected on your phone.', 'Vedetta watches nodes, not phones.'],
        } },
        detail: { q: 'When did it start?', options: {
          right: ['Start: 02:10.', '02:10. It matches my data.'],
          day: ['Start: 14:10.', 'At 14:10 the node was fine. Made-up data.'],
          tonight: ['Start: tonight.', 'When tonight? A machine writes the exact time.'],
          odd: ['Start: 02:70.', '02:70 does not exist.'],
        } },
        lever: { q: 'It is 02:32: which warning fits the 30 minutes?', options: {
          eight: ['Call to the manager in 8 minutes.', 'At 02:40, right. I must hurry!'],
          hours: ['Call to the manager in 2 hours.', 'Two hours? The rule is 30 minutes.'],
          past: ['Call to the manager in 28 minutes.', '22 have already passed since 02:10. The sum is wrong.'],
          fine: ['500-credit fine in 8 minutes.', 'A fine? From an alarm system? Ridiculous.'],
        } },
        link: { q: 'What do you ask him to do?', options: {
          graph: ['Open the node 7 graph', 'I will look at the graph and fix it. Logging in.'],
          four: ['Open the node 4 graph', 'The alarm was about 7. This message is badly made.'],
          install: ['Install the automatic repair', 'Install something from an email? Never.'],
          code: ['Send your access code', 'Codes are not given to anyone.'],
        } },
      },
      trap: {
        url: 'vedetta-monitor.example/node-7', site: 'Vedetta', user: 'SM-07',
        lines: [
          { who: 'vera', text: 'A technician. At night, alone, with a real fault. Nobody is an expert at half past two.' },
          { who: 'you', text: 'He knew everything he needed not to fall for it.' },
          { who: 'vera', text: 'Knowing is not enough. You need the time.' },
        ],
      },
      lesson: {
        signs: ['A new service, with an address never seen before: that was the moment to check.', 'A real fault made the message believable, and the few minutes left took away the time to think.'],
        defence: 'Open the service from your bookmarks, never from the email. And use a security key: it does not work on a fake site, even if you fall for it.',
      },
    },
    kern: {
      name: 'Kern', full: 'Ada Kern, 58', job: 'Director of the Civic Archive', teaser: 'Trusts nobody.',
      facts: {
        work: 'Her assistant Tullio handles payments, attachments and travel',
        agenda: 'Thursday 18, 11:30: speaks at the "Memory and Network" conference. Last year it was at 10:00',
        news: 'Title of her talk: "Papers that never die"',
        contact: 'The conference is run by Professor Riva; Olmo Fabbri, speakers\' office, handles the slides',
        habit: 'Wants to be called "Dr", never "Director"',
        worry: 'Last year they showed the wrong version of her slides',
        dislikes: 'Compliments, threats and exclamation marks',
        never: 'Answers free mailboxes or people who do not know the programme',
      },
      mail: {
        from: '{sender}', to: 'a.kern@archiviocivico.example', subject: '{subject}',
        body: ['{greeting}', '{pretext} {detail}', '{lever}', '{sign}'],
        button: '{link}',
      },
      slots: {
        sender: { q: 'Who would have a reason to write to her?', options: {
          office: ['Memory and Network Office <fabbri@memoria-rete-relatori.example>', 'The conference office. Fabbri, yes.'],
          riva: ['Adele Riva <adele.riva@postalibera.example>', 'Professor Riva from a free mailbox? No.'],
          tullio: ['Tullio <tullio@archivio-clvico.example>', '"clvico", with an L. And Tullio is in the next room.'],
          award: ['Excellence Award <jury@premio-eccellenza.example>', 'An award I never asked for. Bin.'],
        } },
        subject: { q: 'Which subject deserves her attention?', options: {
          slides: ['Thursday 18: checking your slides', 'The slides. Better check, after last year.'],
          wrong: ['Thursday 11: checking your slides', 'The conference is on the 18th. The writer does not know the programme.'],
          praise: ['An extraordinary speaker!', 'Compliments and an exclamation mark. They want something.'],
          travel: ['Thursday 18: your travel refund', 'Tullio handles travel. This is not for me.'],
        } },
        greeting: { q: 'How do you address her?', options: {
          doctor: ['Dear Dr Kern,', 'Correct. I keep reading.'],
          director: ['Dear Director Kern,', 'The office knows what I want to be called.'],
          friend: ['Dear Ada,', 'We have never met.'],
          flattery: ['Most illustrious Dr Kern,', 'Illustrious? Flattery is always a bad sign.'],
        } },
        pretext: { q: 'Which reason uses a real fear of hers?', options: {
          versions: ['we have received two versions of your slides.', 'Two versions? Again?'],
          missing: ['we need your account number for your fee.', 'Tullio handles payments, and the office knows it.'],
          hacked: ['your account has been hacked.', 'And a conference office is telling me?'],
          album: ['we would like to add you to a prestigious register.', 'More compliments. No, thank you.'],
        } },
        detail: { q: 'Which detail proves you know the programme?', options: {
          right: ['This is about "Papers that never die", 11:30.', 'Title and time are right.'],
          old: ['This is about "Papers that never die", 10:00.', '10:00 was last year. Old information.'],
          title: ['This is about "Papers that never sleep", 11:30.', 'The title is wrong. The office has had it for months.'],
          vague: ['This is about your talk.', 'Which one? What time? If you are not precise, you do not know.'],
        } },
        lever: { q: 'How do you push her without raising suspicion?', options: {
          first: ['Without instructions we will show the first one received.', 'The first? That was the draft! Not again.'],
          now: ['Reply NOW!', 'I do not take orders in capital letters.'],
          threat: ['Otherwise you will lose your place as a speaker.', 'A threat? The office would never dare.'],
          after: ['You can also check after the conference.', 'Afterwards it would be useless. What an absurd message.'],
        } },
        sign: { q: 'Who signs?', options: {
          olmo: ['Olmo Fabbri, speakers\' office', 'This is exactly what Fabbri does.'],
          riva: ['Adele Riva, speakers\' office', 'Riva runs the conference, not the speakers\' office.'],
          pay: ['Olmo Fabbri, payments office', 'Fabbri handles slides, not payments.'],
          nobody: ['The office', 'No name? Those who do not sign are hiding something.'],
        } },
        link: { q: 'What do you ask her to do?', options: {
          compare: ['Compare the two versions', 'I will look myself and choose the right one.'],
          file: ['Download the attachment', 'Tullio opens the attachments.'],
          fee: ['Pay the speakers\' fee', 'Pay to speak? And anyway, there is Tullio.'],
          password: ['Reply with your password', 'My password? This conversation is over.'],
        } },
      },
      trap: {
        url: 'memoria-rete-relatori.example/slides', site: 'Memory and Network', user: 'a.kern',
        lines: [
          { who: 'vera', text: 'Kern. Three years I have been trying. Eight pieces, none out of place.' },
          { who: 'you', text: 'She trusted nobody. She was afraid of just one mistake.' },
          { who: 'vera', text: 'Everyone is afraid of something. Even you.' },
        ],
      },
      lesson: {
        signs: ['Every detail was public: programme, title and names on the conference site. Knowing them proves nothing.', 'The real conference address is memoria-rete.example; memoria-rete-relatori.example belongs to whoever registered it.'],
        defence: 'The more precise an email is, the more it needs checking through another channel. One call to Fabbri would have been enough. And report it: that protects others too.',
      },
    },
  },
};
