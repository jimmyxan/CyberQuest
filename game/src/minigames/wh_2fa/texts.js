// Testi di wh_2fa. Fonte: docs/whitehat_attivita.md, appendice (2FA, Voci dell'Enciclopedia). Snapmatic è un social inventato.
// Chiavi aggiunte rispetto alla spec: locale (formato dell'ora), title, exit, next, finish, now, page, win, summary.
export default {
  it: {
    locale: 'it',
    title: 'Autenticazione a due fattori',
    exit: 'Esci',
    next: 'Avanti',
    finish: 'Torna al villaggio',
    now: 'ora',
    page: '{n} di {tot}',
    notifications: {
      wh_2fa: {
        app: 'Snapmatic',
        title: 'Nuovo accesso al tuo account',
        body: 'Qualcuno ha inserito la tua password su un dispositivo sconosciuto, in un\'altra città. Per entrare serve la tua conferma. Sei stato tu?',
        buttons: { yes: 'Sì, sono io', no: 'No, non sono io' },
      },
      wh_2fa_ok: { app: 'Snapmatic', title: 'Accesso bloccato ✔', body: 'Il dispositivo sconosciuto non è entrato.' },
      wh_2fa_bad: { app: 'Snapmatic', title: 'Attenzione!', body: 'Non eri tu: confermando hai fatto entrare chi ha rubato la tua password.' },
    },
    tfa: {
      name: 'Snapmatic',
      ok: [
        'Qualcuno aveva la tua password, ma non è riuscito a entrare. Ti ha protetto l\'autenticazione a due fattori: oltre alla password serve una seconda prova che sei tu.',
        'Il secondo fattore può essere una conferma come questa, un codice via SMS, un\'app di autenticazione con un codice di 6 cifre che cambia ogni 30 secondi, o una chiave di sicurezza fisica.',
        'Attiva la 2FA su tutti i tuoi account, non condividere mai i codici e non confermare accessi che non hai fatto. E cambia subito la password: l\'attaccante la conosce.',
      ],
      bad: ['Le richieste di conferma servono proprio a fermare chi conosce la tua password. Se non stai accedendo tu, rispondi sempre di no.'],
      codeLabel: 'Codice di esempio',
      seconds: '{n} s',
    },
    win: 'Accesso protetto! Ecco cosa hai imparato:',
    summary: 'Con la 2FA, per entrare non basta la password: serve anche un secondo elemento, come una conferma sul telefono, un codice, un\'app di autenticazione o una chiave fisica. Così un attaccante che ruba la password resta fuori. Non condividere mai i codici e non confermare accessi che non hai fatto tu.',
  },
  en: {
    locale: 'en',
    title: 'Two-factor authentication',
    exit: 'Exit',
    next: 'Next',
    finish: 'Back to the village',
    now: 'now',
    page: '{n} of {tot}',
    notifications: {
      wh_2fa: {
        app: 'Snapmatic',
        title: 'New sign-in to your account',
        body: 'Someone entered your password on an unknown device, in another city. Your confirmation is needed to sign in. Was it you?',
        buttons: { yes: 'Yes, it\'s me', no: 'No, it\'s not me' },
      },
      wh_2fa_ok: { app: 'Snapmatic', title: 'Sign-in blocked ✔', body: 'The unknown device did not get in.' },
      wh_2fa_bad: { app: 'Snapmatic', title: 'Warning!', body: 'It wasn\'t you: by confirming you let in whoever stole your password.' },
    },
    tfa: {
      name: 'Snapmatic',
      ok: [
        'Someone had your password, but couldn\'t get in. Two-factor authentication protected you: besides the password, a second proof that it\'s really you is needed.',
        'The second factor can be a confirmation like this one, a code by SMS, an authenticator app with a 6-digit code that changes every 30 seconds, or a physical security key.',
        'Turn on 2FA for all your accounts, never share codes and never confirm sign-ins you didn\'t make. And change your password right away: the attacker knows it.',
      ],
      bad: ['Confirmation requests exist precisely to stop someone who knows your password. If you are not the one signing in, always answer no.'],
      codeLabel: 'Sample code',
      seconds: '{n} s',
    },
    win: 'Account protected! Here is what you learned:',
    summary: 'With 2FA, a password is not enough to log in: you also need a second element, such as a confirmation on your phone, a code, an authenticator app or a physical key. So an attacker who steals your password stays out. Never share codes and never confirm logins you did not make.',
  },
};
