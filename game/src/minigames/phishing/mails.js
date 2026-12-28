// Posta di Mirtilla: i messaggi da giudicare, per villaggio: a White Hat uno di phishing, a Red Hat uno di phishing e uno legittimo. Contenuti soltanto: nessuna logica.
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
  snapmatic: { name: 'Snapmatic', color: '#0f766e', mark: 'S' },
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
  ],
};
