// Tutti i testi visibili. {nick} = nickname del giocatore; {sender}, {subject}… = spazi della mail.
import targets from './targets.js';

export default {
  it: {
    title: "L'esca perfetta",
    place: 'Cybernetics Clinic',
    exit: 'Esci',
    next: 'Avanti',
    back: 'Indietro',
    skip: "Salta l'introduzione",
    begin: 'Apri la bacheca',
    vera: 'Vera',
    you: '{nick}',
    intro: [
      {
        title: 'Oltre il Varco',
        lines: [
          { who: 'none', text: 'Il Varco ti ha lasciato in un futuro senza regole. Qui chi non sa attaccare resta ai margini, e nessuno risponde alle tue domande.' },
          { who: 'none', text: "Una porta però si apre: la Cybernetics Clinic. L'insegna è quella di una clinica. Dentro, nessuno cura nessuno." },
        ],
      },
      {
        title: 'Il patto',
        lines: [
          { who: 'vera', text: 'Mi chiamo Vera. So cose sui programmi che si copiano da soli, quelli che cerchi tu. Ma io non regalo niente: prima dimostra che servi a qualcosa.' },
          { who: 'you', text: 'E se rifiuto?' },
          { who: 'vera', text: 'La porta è dietro di te. Le risposte restano qui.' },
        ],
      },
      {
        title: 'Il lavoro',
        lines: [
          { who: 'vera', text: 'Sei persone, sei caselle di posta. Scegline una, studia cosa racconta di sé e completa la mail. Me ne basta una che ci caschi.' },
          { who: 'you', text: "Non mi piace. Ma il telefono del laboratorio registra tutto: ogni trucco che imparo qui, a casa diventerà una difesa." },
        ],
      },
    ],
    board: {
      title: 'Bacheca dei bersagli',
      hint: 'Scegli una persona. Più è difficile, più sta attenta.',
      level: 'Difficoltà: {n} su 6',
      study: 'Studia',
      again: 'Rigioca',
      fooled: 'Mail riuscita',
      finish: 'Concludi il lavoro',
    },
    card: {
      kicker: "Carta d'identità",
      compose: 'Scrivi la mail',
      board: 'Bacheca',
      facts: { work: 'Lavoro', waits: 'Aspetta', contact: 'Contatti', habit: 'Abitudine', agenda: 'In agenda', news: 'Novità', worry: 'Teme', dislikes: 'Non sopporta', never: 'Non lo fa mai' },
    },
    compose: {
      title: 'Nuova mail',
      from: 'Da',
      to: 'A',
      subject: 'Oggetto',
      gap: 'da scegliere',
      hint: 'Tocca uno spazio per cambiarlo.',
      progress: 'Spazi completati: {n} su {max}',
      send: 'Invia',
    },
    read: {
      title: '{name} legge la mail',
      all: 'Mostra tutto',
      binned: 'Mail nel cestino: {name} non si fida.',
      clicked: '{name} ha premuto il pulsante.',
      retry: 'Correggi la mail',
      go: 'Guarda cosa succede',
    },
    trap: {
      title: 'La pagina finta',
      warn: 'Indirizzo falso',
      user: 'Utente',
      pass: 'Password',
      sent: 'Dati inviati a: Vera',
      next: 'Come poteva salvarsi?',
    },
    lesson: {
      title: 'Registrato dal telefono',
      signs: 'I segnali da notare',
      defence: 'La difesa giusta',
      other: 'Prova un altro profilo',
    },
    end: {
      title: 'Lavoro concluso',
      lines: [
        { who: 'vera', text: 'Hai mantenuto la tua parte. Avrai le tue informazioni. Ora sai cosa guardare quando la mail arriva a te.' },
        { who: 'you', text: "Dietro ogni mail c'è una persona. Questo nel rapporto al laboratorio lo scrivo per primo." },
      ],
      recap: [
        'Ogni dettaglio pubblico può diventare un\'esca.',
        'Fretta, paura e premi servono a non farti pensare.',
        'Controlla l\'indirizzo e raggiungi il sito da solo, mai dal link.',
      ],
      close: 'Torna al gioco',
    },
    targets: targets.it,
  },
  en: {
    title: 'The perfect bait',
    place: 'Cybernetics Clinic',
    exit: 'Exit',
    next: 'Next',
    back: 'Back',
    skip: 'Skip the introduction',
    begin: 'Open the board',
    vera: 'Vera',
    you: '{nick}',
    intro: [
      {
        title: 'Beyond the Gate',
        lines: [
          { who: 'none', text: 'The Gate has left you in a future without rules. Here, those who cannot attack are pushed aside, and nobody answers your questions.' },
          { who: 'none', text: 'One door does open: the Cybernetics Clinic. The sign says clinic. Inside, nobody is healing anybody.' },
        ],
      },
      {
        title: 'The deal',
        lines: [
          { who: 'vera', text: 'My name is Vera. I know things about programs that copy themselves, the ones you are looking for. But I give nothing away: first prove you are useful.' },
          { who: 'you', text: 'And if I refuse?' },
          { who: 'vera', text: 'The door is behind you. The answers stay here.' },
        ],
      },
      {
        title: 'The job',
        lines: [
          { who: 'vera', text: 'Six people, six inboxes. Pick one, study what they share about themselves and complete the email. I only need one of them to fall for it.' },
          { who: 'you', text: 'I do not like this. But the lab phone records everything: every trick I learn here will become a defence back home.' },
        ],
      },
    ],
    board: {
      title: 'Target board',
      hint: 'Choose a person. The harder they are, the more careful.',
      level: 'Difficulty: {n} out of 6',
      study: 'Study',
      again: 'Play again',
      fooled: 'Email worked',
      finish: 'Finish the job',
    },
    card: {
      kicker: 'Identity card',
      compose: 'Write the email',
      board: 'Board',
      facts: { work: 'Work', waits: 'Waiting for', contact: 'Contacts', habit: 'Habit', agenda: 'Diary', news: 'News', worry: 'Fears', dislikes: 'Dislikes', never: 'Never does' },
    },
    compose: {
      title: 'New email',
      from: 'From',
      to: 'To',
      subject: 'Subject',
      gap: 'to choose',
      hint: 'Tap a gap to change it.',
      progress: 'Gaps filled: {n} of {max}',
      send: 'Send',
    },
    read: {
      title: '{name} reads the email',
      all: 'Show all',
      binned: 'Email binned: {name} is not convinced.',
      clicked: '{name} pressed the button.',
      retry: 'Fix the email',
      go: 'See what happens',
    },
    trap: {
      title: 'The fake page',
      warn: 'Fake address',
      user: 'User',
      pass: 'Password',
      sent: 'Data sent to: Vera',
      next: 'What could have saved them?',
    },
    lesson: {
      title: 'Recorded by the phone',
      signs: 'The signs to notice',
      defence: 'The right defence',
      other: 'Try another profile',
    },
    end: {
      title: 'Job done',
      lines: [
        { who: 'vera', text: 'You kept your side of the deal. You will get your information. Now you know what to look for when the email comes to you.' },
        { who: 'you', text: 'There is a person behind every email. That goes first in my report to the lab.' },
      ],
      recap: [
        'Any public detail can become bait.',
        'Hurry, fear and prizes are there to stop you thinking.',
        'Check the address and go to the site yourself, never from the link.',
      ],
      close: 'Back to the game',
    },
    targets: targets.en,
  },
};
