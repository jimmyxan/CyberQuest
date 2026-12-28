// Messaggi da giudicare, per villaggio: a White Hat uno di phishing (posta di Mirtilla), a Red Hat uno di phishing e uno legittimo (posta del Capitano Ghost). Contenuti soltanto: nessuna logica.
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

  // ---------- nemico o alleato? Servono anche i dettagli tecnici ----------
  redhat: [
    {
      time: '14:21',
      from: ['Logistica Avamposto Nord', 'North Outpost Logistics'],
      address: p('logistica@avamposto-n0rd.example', 'logistics@north-0utpost.example', 'sender'),
      subject: p('Re: Convoglio 2291, nuove coordinate di consegna', 'Re: Convoy 2291, new delivery coordinates'),
      headers: [
        row('replyTo', 'logistica.nord@postalibera.example', 'logistics.north@postalibera.example', 'replyTo'),
        row('auth', 'SPF: non superato · DKIM: assente', 'SPF: failed · DKIM: missing', 'auth'),
      ],
      body: [
        text(p('Capitano Ghost,', 'Captain Ghost,')),
        text(p('riprendo la nostra conversazione sui rifornimenti.', 'following up on our conversation about the supplies.'),
          p('Abbiamo spostato il punto di incontro: per il convoglio 2291 usate le nuove coordinate qui sotto.', 'We have moved the meeting point: for convoy 2291 please use the new coordinates below.', 'request')),
        text(p('Coordinate: settore 00, quadrante 42', 'Coordinates: sector 00, quadrant 42')),
        text(p('Serve la conferma entro oggi, altrimenti il convoglio non parte.', 'We need confirmation today, otherwise the convoy will not leave.', 'urgency')),
        text(p('La radio è in manutenzione: rispondete solo a questa email.', 'Our radio is under maintenance: please reply to this email only.', 'secrecy')),
        text(p('Tenente Paola Riva', 'Lieutenant Paola Riva')),
      ],
      clues: {
        sender: ['In «n0rd» c\'è la cifra 0 al posto della O. Nelle email precedenti era avamposto-nord.example.', 'In «0utpost» the digit 0 replaces the O. In earlier emails it was north-outpost.example.'],
        replyTo: ['Le risposte andrebbero a una casella gratuita, non all\'avamposto.', 'Replies would go to a free mailbox, not to the outpost.'],
        auth: ['SPF e DKIM dicono se il server può scrivere per quel dominio: qui la prova fallisce.', 'SPF and DKIM show whether the server may send for that domain: here the check fails.'],
        request: ['Coordinate cambiate via email: come un nuovo IBAN, si verificano a voce, con un contatto che hai già.', 'Coordinates changed by email: like new bank details, check them by voice, using a contact you already have.'],
        urgency: ['Entro oggi, o il convoglio non parte: pressione per saltare i controlli.', 'Today, or the convoy does not leave: pressure to skip the checks.'],
        secrecy: ['Ti toglie l\'unico controllo che la smaschera: una chiamata via radio.', 'It takes away the one check that would expose it: a radio call.'],
      },
      why: ['Il convoglio sarebbe finito in mano al nemico, e l\'avamposto vero avrebbe aspettato i rifornimenti invano.', 'The convoy would have ended up in enemy hands, and the real outpost would have waited for its supplies in vain.'],
    },
    {
      brand: { name: 'Comando Alleato', color: '#0f766e', mark: 'A' }, time: '13:50',
      from: ['Comando Alleato, Sicurezza', 'Allied Command, Security'],
      address: p('sicurezza@comando-alleato.example', 'security@comando-alleato.example'),
      subject: p('Nuovo accesso al tuo account', 'New login to your account'),
      headers: [
        row('replyTo', 'sicurezza@comando-alleato.example', 'security@comando-alleato.example'),
        row('auth', 'SPF: superato · DKIM: valido (comando-alleato.example)', 'SPF: passed · DKIM: valid (comando-alleato.example)'),
      ],
      body: [
        text(p('Capitano Ghost,', 'Captain Ghost,')),
        text(p('c\'è stato un accesso al tuo account da un nuovo terminale, oggi alle 13:48.', 'there was a login to your account from a new terminal, today at 13:48.')),
        text(p('Se sei stato tu, non devi fare nulla.', 'If it was you, there is nothing to do.')),
        text(p('Altrimenti cambia la password dal terminale della base, in Impostazioni, Sicurezza.', 'Otherwise change your password from the base terminal, under Settings, Security.')),
        text(p('Per la tua sicurezza in questa email non ci sono link.', 'For your safety, this email contains no links.')),
      ],
      why: ['Parla di un accesso, ma non mette fretta, non ha link e ti manda al terminale della base. Dominio, SPF e DKIM sono a posto: è degli alleati. Un avviso di sicurezza non è per forza phishing.', 'It mentions a login, but it does not rush you, has no links and sends you to the base terminal. Domain, SPF and DKIM are fine: it is from our allies. A security alert is not always phishing.'],
    },
  ],
};
