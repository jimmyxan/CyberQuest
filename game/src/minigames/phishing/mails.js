// Posta di Mirtilla: i messaggi da giudicare, per villaggio. Contenuti soltanto: nessuna logica.
// Ogni testo è [italiano, inglese]. Un messaggio con almeno un indizio è phishing, senza indizi è legittimo.
// p(it, en, indizio) = parte che si può segnare; `indizio` è una chiave di `clues` (spiegazione) e di `hints` in texts.js.
// Aziende, persone e siti sono inventati; i domini sono `.example`, riservati agli esempi.
const p = (it, en, clue) => ({ text: [it, en], clue });
const text = (...parts) => ({ kind: 'text', parts });
const link = (it, en, href, clue) => ({ kind: 'link', part: { text: [it, en], clue, href } });         // indirizzo scritto nel testo
const button = (it, en, href, clue) => ({ kind: 'button', part: { text: [it, en], clue, href } });
const file = (name, size, type, clue) => ({ kind: 'file', part: { text: [name, name], clue, size, type } });   // type: chiave di texts.types
const row = (label, it, en, clue) => ({ label, value: p(it, en, clue) });                              // label: chiave di texts.headers

const BRANDS = {
  ninjapay: { name: 'NinjaPay', color: '#4338ca', mark: 'N' },
  corripacco: { name: 'CorriPacco', color: '#b45309', mark: '»' },
  lunari: { name: 'Tipografia Lunari', color: '#334155', mark: 'L' },
  volpina: { name: 'Volpina Browser', color: '#c2410c', mark: 'V' },
  snapmatic: { name: 'Snapmatic', color: '#0f766e', mark: 'S' },
  foglia: { name: 'Fogliaverde', color: '#166534', mark: 'F' },
};

export default {
  // ---------- le basi: mittente, saluto, urgenza, link, allegato ----------
  whitehat: [
    {
      brand: BRANDS.ninjapay, time: '09:12',
      from: ['Supporto NinjaPay', 'NinjaPay Support'],
      address: p('assistenza@nlnjapay.example', 'support@nlnjapay.example', 'sender'),
      subject: p('URGENTE: verifica il tuo account', 'URGENT: verify your account', 'urgency'),
      body: [
        text(p('Gentile cliente,', 'Dear customer,', 'greeting')),
        text(p('abbiamo rilevato un accesso sospetto al suo conto.', 'we have detected suspicious access to your account.'),
          p('Se non verifica la sua identità entro 24 ore, il conto verrà sospeso definitivamente.', 'If you do not verify your identity within 24 hours, your account will be permanently suspended.', 'urgency')),
        text(p('Per verificare adesso clicchi qui:', 'To verify now, click here:')),
        link('www.ninjapay.example/verifica', 'www.ninjapay.example/verify', 'http://ninjapay-verifica.example/login', 'link'),
        text(p('Cordiali saluti, il team Sicurezza NinjaPay', 'Kind regards, the NinjaPay Security team')),
        file('Fattura_0482.pdf.exe', '1,2 MB', 'exe', 'attachment'),
      ],
      clues: {
        sender: ['Il dominio è imitato: «nlnjapay» ha una L minuscola al posto della prima I. Guarda l\'indirizzo, non solo il nome.', 'The domain is a fake: «nlnjapay» has a lowercase L instead of the first I. Look at the address, not just the name.'],
        greeting: ['Saluto generico: un servizio che ha il tuo conto ti chiama per nome.', 'Generic greeting: a service that holds your account calls you by name.'],
        urgency: ['Urgenza e minaccia: ti mette fretta per farti agire senza pensare.', 'Urgency and threats: it rushes you so you act without thinking.'],
        link: ['Il testo mostra ninjapay.example, ma il link porta a ninjapay-verifica.example, un altro sito.', 'The text shows ninjapay.example, but the link leads to ninjapay-verifica.example, a different site.'],
        attachment: ['Doppia estensione «.pdf.exe»: è un programma travestito da PDF.', 'Double extension «.pdf.exe»: it is a program disguised as a PDF.'],
      },
      why: ['Su quel sito falso Mirtilla avrebbe consegnato la password del suo conto ai truffatori.', 'On that fake site Mirtilla would have handed her account password to the scammers.'],
    },
    {
      brand: BRANDS.ninjapay, time: '08:30',
      from: ['NinjaPay', 'NinjaPay'],
      address: p('noreply@ninjapay.example', 'noreply@ninjapay.example'),
      subject: p('Il riepilogo di settembre è pronto', 'Your September summary is ready'),
      body: [
        text(p('Ciao Mirtilla,', 'Hi Mirtilla,')),
        text(p('il riepilogo mensile del tuo conto è disponibile nell\'app.', 'your monthly account summary is available in the app.'),
          p('Non ti chiediamo mai password o codici via email.', 'We never ask for passwords or codes by email.')),
        text(p('Per consultarlo apri l\'app oppure visita:', 'To view it, open the app or visit:')),
        link('www.ninjapay.example/riepilogo', 'www.ninjapay.example/summary', 'https://www.ninjapay.example/riepilogo'),
        text(p('A presto, il team NinjaPay', 'See you soon, the NinjaPay team')),
      ],
      why: ['Il dominio è quello giusto (ninjapay.example), ti chiama per nome, non mette fretta, non chiede dati e il link porta proprio all\'indirizzo scritto.', 'The domain is the right one (ninjapay.example), it calls you by name, does not rush you, asks for no data, and the link leads exactly to the address shown.'],
    },
  ],

  // ---------- fingersi qualcuno: il corriere, il capo ----------
  blackhat: [
    {
      brand: BRANDS.corripacco, time: '18:47',
      from: ['CorriPacco Consegne', 'CorriPacco Delivery'],
      address: p('avvisi@corripacco.example.ritiro-pacchi.example', 'alerts@corripacco.example.ritiro-pacchi.example', 'sender'),
      subject: p('Il tuo pacco è fermo in deposito', 'Your parcel is on hold at the depot'),
      body: [
        text(p('Gentile destinatario,', 'Dear recipient,', 'greeting')),
        text(p('non siamo riusciti a consegnare il tuo pacco.', 'we were unable to deliver your parcel.'),
          p('Per sbloccarlo serve un contributo di 1,95 €, da pagare con carta.', 'To release it, a fee of €1.95 must be paid by card.', 'request')),
        button('Paga 1,95 € e sblocca', 'Pay €1.95 and release', 'http://corripacco.example.ritiro-pacchi.example/carta', 'link'),
        text(p('Hai tempo fino a mezzanotte: poi il pacco torna al mittente.', 'You have until midnight: then the parcel goes back to the sender.', 'urgency')),
        text(p('CorriPacco, consegne in tutta la regione', 'CorriPacco, deliveries across the region')),
      ],
      clues: {
        sender: ['Conta la fine del dominio: qui è ritiro-pacchi.example. «corripacco.example» messo davanti serve solo a ingannarti.', 'The end of the domain is what counts: here it is ritiro-pacchi.example. «corripacco.example» in front is only there to fool you.'],
        greeting: ['Non sa come ti chiami e non cita nessun numero di spedizione.', 'It does not know your name and gives no tracking number.'],
        request: ['Una cifra piccola sembra innocua: lo scopo è avere i dati della carta.', 'A small amount looks harmless: the goal is to get your card details.'],
        link: ['Il pulsante porta a ritiro-pacchi.example, non al sito del corriere.', 'The button leads to ritiro-pacchi.example, not to the courier\'s site.'],
        urgency: ['La scadenza a mezzanotte serve a non farti controllare.', 'The midnight deadline is there to stop you from checking.'],
      },
      why: ['Per 1,95 € Mirtilla avrebbe dato ai truffatori il numero della sua carta.', 'For €1.95 Mirtilla would have given the scammers her card number.'],
    },
    {
      brand: BRANDS.corripacco, time: '17:05',
      from: ['CorriPacco', 'CorriPacco'],
      address: p('avvisi@corripacco.example', 'alerts@corripacco.example'),
      subject: p('Spedizione CP48213: consegna domani', 'Shipment CP48213: delivery tomorrow'),
      body: [
        text(p('Ciao Mirtilla,', 'Hi Mirtilla,')),
        text(p('il pacco spedito da Libreria Girasole arriva domani tra le 10 e le 12.', 'the parcel sent by Girasole Bookshop arrives tomorrow between 10 and 12.')),
        text(p('Se non ci sei, lo lasciamo al punto di ritiro: non devi fare né pagare nulla.', 'If you are not in, we will leave it at the pick-up point: there is nothing to do or pay.')),
        button('Segui la spedizione', 'Track the shipment', 'https://www.corripacco.example/traccia/CP48213'),
        text(p('Spedizione CP48213, 1 collo, 0,8 kg', 'Shipment CP48213, 1 parcel, 0.8 kg')),
      ],
      why: ['Il dominio finisce con corripacco.example, anche nel pulsante. Cita il tuo nome, il negozio e il numero di spedizione, e non chiede soldi né dati.', 'The domain ends with corripacco.example, in the button too. It gives your name, the shop and the tracking number, and asks for no money or data.'],
    },
    {
      time: '16:58',
      from: ['Bruno Ferri (direttore)', 'Bruno Ferri (director)'],
      address: p('direzione.ferri@postalibera.example', 'director.ferri@postalibera.example', 'sender'),
      subject: p('Sei in ufficio?', 'Are you in the office?'),
      body: [
        text(p('Ciao Mirtilla,', 'Hi Mirtilla,')),
        text(p('mi serve un favore veloce.', 'I need a quick favour.'),
          p('Compra 5 carte regalo da 100 € e mandami la foto dei codici.', 'Buy 5 gift cards worth €100 each and send me a photo of the codes.', 'request')),
        text(p('Servono entro 20 minuti per un cliente importante.', 'I need them within 20 minutes for an important client.', 'urgency')),
        text(p('Sono in riunione: non chiamarmi e non parlarne con i colleghi.', 'I am in a meeting: do not call me and do not mention it to your colleagues.', 'secrecy')),
        text(p('Ti rimborso stasera. Bruno', 'I will pay you back tonight. Bruno')),
      ],
      clues: {
        sender: ['Il nome è del direttore, ma l\'indirizzo è una casella gratuita: quelli dell\'ufficio finiscono con fogliaverde.example.', 'The name is the director\'s, but the address is a free mailbox: office addresses end with fogliaverde.example.'],
        request: ['Le carte regalo sono come contanti: chi ha la foto dei codici le spende subito.', 'Gift cards are like cash: whoever has a photo of the codes can spend them at once.'],
        urgency: ['Venti minuti: il tempo di comprare, non quello di pensare.', 'Twenty minutes: time to buy, not time to think.'],
        secrecy: ['Ti isola: se potessi chiamarlo o chiedere a un collega, la truffa finirebbe subito.', 'It isolates you: if you could call him or ask a colleague, the scam would end right there.'],
      },
      why: ['Mirtilla avrebbe perso 500 €. Davanti a una richiesta strana del capo, si chiama il capo.', 'Mirtilla would have lost €500. When your boss asks for something odd, call your boss.'],
    },
  ],

  // ---------- come entra il malware: allegati e programmi ----------
  malwaregroove: [
    {
      brand: BRANDS.lunari, time: '11:26',
      from: ['Tipografia Lunari', 'Lunari Print Shop'],
      address: p('tipografia.lunari@postalibera.example', 'lunari.printshop@postalibera.example', 'sender'),
      subject: p('Fattura non pagata: ultimo avviso', 'Unpaid invoice: final notice', 'urgency'),
      body: [
        text(p('Spettabile cliente,', 'Dear Sir or Madam,', 'greeting')),
        text(p('in allegato trova la fattura scaduta.', 'please find the overdue invoice attached.'),
          p('Senza pagamento entro oggi passeremo la pratica all\'avvocato.', 'If it is not paid today, we will hand the matter to our lawyer.', 'urgency')),
        text(p('Se il documento appare vuoto, prema «Abilita contenuto» in alto.', 'If the document looks empty, press «Enable content» at the top.', 'request')),
        text(p('Ufficio contabilità', 'Accounting office')),
        file('Fattura_2207.docm', '184 kB', 'docm', 'attachment'),
      ],
      clues: {
        sender: ['Una tipografia con un suo nome scrive da una casella gratuita: sospetto.', 'A print shop with its own name writing from a free mailbox: suspicious.'],
        greeting: ['Se ti avesse davvero fatto una fattura, saprebbe come ti chiami.', 'If it had really invoiced you, it would know your name.'],
        urgency: ['L\'avvocato serve a spaventarti, così apri il file senza chiederti cos\'hai comprato.', 'The lawyer is there to scare you, so you open the file without asking what you bought.'],
        request: ['«Abilita contenuto» avvia le macro, cioè programmi dentro il documento. È così che il malware parte.', '«Enable content» starts the macros, programs inside the document. That is how the malware runs.'],
        attachment: ['«.docm» è un documento con macro: può eseguire programmi. Una fattura normale è un PDF.', '«.docm» is a document with macros: it can run programs. A normal invoice is a PDF.'],
      },
      why: ['Aperto il file e abilitate le macro, un ransomware avrebbe cifrato tutti i documenti di Mirtilla.', 'With the file open and macros enabled, ransomware would have encrypted all of Mirtilla\'s documents.'],
    },
    {
      time: '10:40',
      from: ['Irene Sala', 'Irene Sala'],
      address: p('irene.sala@fogliaverde.example', 'irene.sala@fogliaverde.example'),
      subject: p('Turni di aprile', 'April shifts'),
      body: [
        text(p('Ciao Mirtilla,', 'Hi Mirtilla,')),
        text(p('come d\'accordo stamattina in negozio, ti mando i turni di aprile.', 'as we agreed in the shop this morning, here are the April shifts.')),
        text(p('Il 14 ti ho messa di pomeriggio, come mi avevi chiesto.', 'On the 14th I put you on the afternoon, as you asked.')),
        text(p('Se qualcosa non torna, passa pure da me. Irene', 'If anything looks wrong, just drop by. Irene')),
        file('Turni_aprile.pdf', '96 kB', 'pdf'),
      ],
      why: ['Irene scrive dall\'indirizzo dell\'ufficio, l\'allegato era atteso ed è un vero PDF, e cita cose che sapete solo voi due. Non tutti gli allegati sono pericolosi.', 'Irene writes from the office address, the attachment was expected and is a real PDF, and she mentions things only you two know. Not every attachment is dangerous.'],
    },
    {
      brand: BRANDS.volpina, time: '10:02',
      from: ['Volpina Browser', 'Volpina Browser'],
      address: p('sicurezza@volpina-aggiornamenti.example', 'security@volpina-aggiornamenti.example', 'sender'),
      subject: p('Aggiornamento di sicurezza obbligatorio', 'Mandatory security update'),
      body: [
        text(p('Caro utente,', 'Dear user,', 'greeting')),
        text(p('abbiamo trovato 3 virus sul tuo computer.', 'we found 3 viruses on your computer.', 'fear'),
          p('Installa subito la correzione per non perdere i tuoi file.', 'Install the fix now or you will lose your files.', 'urgency')),
        text(p('Prima di installare, disattiva l\'antivirus: potrebbe bloccare l\'aggiornamento.', 'Before installing, turn off your antivirus: it may block the update.', 'request')),
        button('Scarica la correzione', 'Download the fix', 'http://volpina-aggiornamenti.example/correzione.exe', 'link'),
        text(p('Il team Volpina, volpina.example', 'The Volpina team, volpina.example')),
      ],
      clues: {
        sender: ['Il sito vero è volpina.example: questo è un altro dominio, che chiunque può registrare.', 'The real site is volpina.example: this is a different domain, which anyone can register.'],
        greeting: ['«Caro utente»: la stessa email è partita verso migliaia di persone.', '«Dear user»: the same email went out to thousands of people.'],
        fear: ['Chi ti scrive un\'email non può vedere i virus sul tuo computer: è una bugia per spaventarti.', 'Whoever emails you cannot see viruses on your computer: it is a lie to scare you.'],
        urgency: ['Subito, o perdi tutto: la fretta è il suo strumento.', 'Now, or you lose everything: haste is its tool.'],
        request: ['Nessun aggiornamento vero chiede di spegnere l\'antivirus.', 'No real update asks you to turn off your antivirus.'],
        link: ['Scarica un programma «.exe». I browser si aggiornano dalle loro impostazioni.', 'It downloads an «.exe» program. Browsers update from their own settings.'],
      },
      why: ['La «correzione» era un trojan: Mirtilla lo avrebbe installato da sola, con l\'antivirus spento.', 'The «fix» was a trojan: Mirtilla would have installed it herself, with her antivirus off.'],
    },
  ],

  // ---------- truffe curate: servono anche i dettagli tecnici ----------
  redhat: [
    {
      time: '14:21',
      from: ['Vetreria Colombo, amministrazione', 'Colombo Glassworks, accounts'],
      address: p('amministrazione@vetreria-co1ombo.example', 'accounts@vetreria-co1ombo.example', 'sender'),
      subject: p('Re: Fattura 2291, nuove coordinate bancarie', 'Re: Invoice 2291, new bank details'),
      headers: [
        row('replyTo', 'pagamenti.colombo@postalibera.example', 'payments.colombo@postalibera.example', 'replyTo'),
        row('auth', 'SPF: non superato · DKIM: assente', 'SPF: failed · DKIM: missing', 'auth'),
      ],
      body: [
        text(p('Ciao Mirtilla,', 'Hi Mirtilla,')),
        text(p('riprendo la nostra conversazione sui vasetti di vetro.', 'following up on our conversation about the glass jars.'),
          p('Abbiamo cambiato banca: per la fattura 2291 usa il nuovo IBAN qui sotto.', 'We have changed bank: for invoice 2291 please use the new IBAN below.', 'request')),
        text(p('IBAN: XX00 0000 0000 0000 0042', 'IBAN: XX00 0000 0000 0000 0042')),
        text(p('Serve il bonifico entro oggi, altrimenti la consegna slitta.', 'We need the transfer today, otherwise the delivery will be delayed.', 'urgency')),
        text(p('Il centralino è in manutenzione: rispondi solo a questa email.', 'Our switchboard is under maintenance: please reply to this email only.', 'secrecy')),
        text(p('Grazie, Paola Colombo', 'Thank you, Paola Colombo')),
      ],
      clues: {
        sender: ['In «co1ombo» c\'è la cifra 1 al posto della L. Nelle email precedenti era vetreria-colombo.example.', 'In «co1ombo» the digit 1 replaces the L. In earlier emails it was vetreria-colombo.example.'],
        replyTo: ['Le risposte andrebbero a una casella gratuita, non alla vetreria.', 'Replies would go to a free mailbox, not to the glassworks.'],
        auth: ['SPF e DKIM dicono se il server può scrivere per quel dominio: qui la prova fallisce.', 'SPF and DKIM show whether the server may send for that domain: here the check fails.'],
        request: ['Un nuovo IBAN via email è una truffa classica: si verifica al telefono, con il numero che hai già.', 'A new IBAN by email is a classic scam: check by phone, using the number you already have.'],
        urgency: ['Entro oggi, o la consegna slitta: pressione per saltare i controlli.', 'Today, or the delivery slips: pressure to skip the checks.'],
        secrecy: ['Ti toglie l\'unico controllo che la smaschera: una telefonata.', 'It takes away the one check that would expose it: a phone call.'],
      },
      why: ['Il bonifico sarebbe finito ai truffatori, e la vetreria vera avrebbe ancora voluto i suoi soldi.', 'The transfer would have gone to the scammers, and the real glassworks would still have wanted its money.'],
    },
    {
      brand: BRANDS.snapmatic, time: '13:50',
      from: ['Snapmatic Sicurezza', 'Snapmatic Security'],
      address: p('sicurezza@snapmatic.example', 'security@snapmatic.example'),
      subject: p('Nuovo accesso al tuo account', 'New login to your account'),
      headers: [
        row('replyTo', 'sicurezza@snapmatic.example', 'security@snapmatic.example'),
        row('auth', 'SPF: superato · DKIM: valido (snapmatic.example)', 'SPF: passed · DKIM: valid (snapmatic.example)'),
      ],
      body: [
        text(p('Ciao Mirtilla,', 'Hi Mirtilla,')),
        text(p('c\'è stato un accesso al tuo account da un nuovo dispositivo, oggi alle 13:48.', 'there was a login to your account from a new device, today at 13:48.')),
        text(p('Se sei stata tu, non devi fare nulla.', 'If it was you, there is nothing to do.')),
        text(p('Altrimenti apri l\'app e cambia la password da Impostazioni, Sicurezza.', 'Otherwise open the app and change your password from Settings, Security.')),
        text(p('Per la tua sicurezza in questa email non ci sono link.', 'For your safety, this email contains no links.')),
      ],
      why: ['Parla di un accesso, ma non mette fretta, non ha link e ti manda nell\'app. Dominio, SPF e DKIM sono a posto. Un avviso di sicurezza non è per forza phishing.', 'It mentions a login, but it does not rush you, has no links and sends you to the app. Domain, SPF and DKIM are fine. A security alert is not always phishing.'],
    },
    {
      brand: BRANDS.foglia, time: '13:15',
      from: ['Assistenza IT Fogliaverde', 'Fogliaverde IT Support'],
      address: p('assistenza.it@fogliaverde.example', 'it.support@fogliaverde.example'),
      subject: p('La tua password scade oggi', 'Your password expires today', 'urgency'),
      headers: [
        row('replyTo', 'helpdesk@login-aziendale.example', 'helpdesk@login-aziendale.example', 'replyTo'),
        row('auth', 'SPF: non superato · inviata da 203.0.113.80', 'SPF: failed · sent from 203.0.113.80', 'auth'),
      ],
      body: [
        text(p('Ciao Mirtilla,', 'Hi Mirtilla,')),
        text(p('la password della posta scade oggi.', 'your mail password expires today.'),
          p('Dopo le 18 perderai l\'accesso a tutti i messaggi.', 'After 6 pm you will lose access to all your messages.', 'urgency')),
        text(p('Per confermarla inserisci la password attuale e il codice a 6 cifre che ricevi sul telefono.', 'To confirm it, enter your current password and the 6-digit code you receive on your phone.', 'request')),
        link('intranet.fogliaverde.example/password', 'intranet.fogliaverde.example/password', 'http://fogliaverde.login-aziendale.example/password', 'link'),
        text(p('Assistenza IT, interno 204', 'IT Support, extension 204')),
      ],
      clues: {
        auth: ['L\'indirizzo sembra giusto, ma il mittente si può falsificare: SPF non superato vuol dire che non arriva dal server di Fogliaverde.', 'The address looks right, but the sender can be forged: a failed SPF means it does not come from Fogliaverde\'s server.'],
        replyTo: ['Le risposte vanno a login-aziendale.example, un dominio esterno.', 'Replies go to login-aziendale.example, an outside domain.'],
        request: ['Il codice a 6 cifre è il secondo fattore: con quello e la password entrano al posto tuo. Nessuna assistenza lo chiede.', 'The 6-digit code is the second factor: with it and the password they log in as you. No support team asks for it.'],
        link: ['Il testo mostra l\'intranet, ma il link porta a login-aziendale.example.', 'The text shows the intranet, but the link leads to login-aziendale.example.'],
        urgency: ['Oggi alle 18 perdi tutto: fretta costruita apposta.', 'At 6 pm today you lose everything: manufactured haste.'],
      },
      why: ['Con password e codice i truffatori sarebbero entrati nella posta di Mirtilla, superando anche la 2FA.', 'With the password and the code the scammers would have got into Mirtilla\'s mailbox, even past 2FA.'],
    },
  ],
};
