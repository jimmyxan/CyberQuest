# LEGGIMI prima di creare un minigioco

> **Agente AI:** se ti chiedono di creare o modificare un minigioco (attività), leggi **tutto** questo file **prima** di scrivere codice.

Questa guida è per l'**agente** (Claude Code o simili) di ogni membro del gruppo. Spiega come scrivere un'attività (minigioco) di CyberQuest, provarla e consegnarla **senza toccare il motore di gioco**. L'integrazione nel gioco la fa dopo, a mano, il responsabile del motore.

**Precedenza.** Valgono tutte le regole del `CLAUDE.md`. Solo su questi punti, e solo per le attività, vale questa guida:

| `CLAUDE.md` | Qui |
|---|---|
| finestra in `game/index.html` (§6.6) | la crea il modulo dell'attività |
| testi in `it.js` / `en.js`, dati in `src/data/` (§5, §6.4) | nella cartella dell'attività |
| logica e test in `src/logic/` e `game/tests/` (§5, §6.3) | nella cartella dell'attività |
| oggetto nella mappa, salvataggio, Enciclopedia (§6.6) | li aggiunge chi integra |

**Prompt da dare al proprio agente:**

```text
Leggi CLAUDE.md e LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md. Devi realizzare l'attività <id>. Segui la guida:
dove differisce dal CLAUDE.md, per le attività vale la guida. Prima di scrivere codice mostrami il piano.
```

---

## 1. Le regole

1. **Una cartella per attività:** `game/src/minigames/<id>/`. Crei e modifichi **solo** file lì dentro. Se `game/` ancora non esiste nella repository, la crei con questo percorso.
2. **Niente fuori dalla cartella:** né motore, né `index.html`, né mappe, né `CLAUDE.md`, né altre attività. Se ti serve qualcosa dal motore **non farla**: scrivila nel manuale (§6), alla voce "Richieste al motore", e vai avanti con una soluzione provvisoria.
3. **Niente dall'esterno:** nessun pacchetto, CDN, font, immagine o richiesta di rete. Niente immagini dei pack. Disegna con HTML, CSS e SVG.
4. **Niente salvataggi:** non usare `localStorage`. Le password digitate non si salvano e non si scrivono in console.
5. **Niente effetti fuori dalla finestra:** nessuna variabile globale, nessun `alert`/`confirm`/`prompt`, ogni regola CSS comincia con `#mg-<id>`.
6. **Il manuale è parte del lavoro:** senza `MANUALE.md` completo l'attività non è consegnata.
7. **Non dichiarare ciò che non hai provato.** Se non puoi aprire un browser, chiedi la prova alla persona e segna nel manuale "non provato".

### Id delle attività

| Villaggio | Id |
|---|---|
| White Hat | `wh_password`, `wh_crypto`, `wh_protocols`, `wh_2fa` |
| Black Hat | `bh_ssh`, `bh_mitm`, `bh_dos`, `bh_phishing`, `bh_sqli` |
| Malware Groove (il podio non è un'attività) | `mg_adware`, `mg_trojan`, `mg_ransomware`, `mg_botnet`, `mg_worm` |
| Red Hat (provvisori) | `rh_osint`, `rh_packets`, `rh_logs`, `rh_incident` |
| Phishing di Mirtilla (già fatte, un modulo solo: `phishing/`) | `ph_whitehat`, `ph_redhat` |

Non inventarne altri e non rinominarli: se ne serve uno nuovo, chiedi.

**Casi particolari.** Scrivi comunque l'attività come le altre e annota nel manuale cosa manca:
- `wh_2fa` parte da una notifica del telefono: simulala dentro la finestra.
- `bh_sqli` ricorda l'ultima parte raggiunta (campo `sqli` del salvataggio).
- `mg_botnet`: i cartelli della mappa parlano di tre postazioni; mettile nella stessa finestra.
- Le sfide di Mirtilla esistono già: per cambiare o aggiungere messaggi basta `phishing/mails.js`, vedi il suo `MANUALE.md`. Il chatbot non segue questa guida: chiedi prima.

---

## 2. Come procedere

1. **Parti da `main` aggiornato** e crea il branch `<villaggio>/<id>` (es. `whitehat/wh_password`).
2. **Cerca la specifica** in `docs/`. Se non c'è, chiedi alla persona cosa deve insegnare l'attività e come si vince.
3. **Proponi un piano breve** e aspetta l'ok: obiettivo didattico, schermate, come si vince, come si sbaglia.
4. **Crea la cartella** copiando il modello del §4, così com'è, e controlla che funzioni prima di cambiarlo.
5. **Crea subito `MANUALE.md`** dal modello del §6. Aggiornalo a ogni sessione di lavoro.
6. **Scrivi l'attività:** prima la logica con i test, poi la finestra.
7. **Verifica** (§5), completa il manuale e **consegna** (§7).

---

## 3. Il contratto con il motore

`index.js` esporta **una sola** funzione, che il motore chiama quando il giocatore avvia l'attività:

```
play({ lang, done, nick })  →  Promise<boolean>
```

| Parametro | Valore |
|---|---|
| `lang` | `'it'` o `'en'` |
| `done` | `true` se l'attività è già stata completata: il tutorial si può saltare |
| `nick` | nickname del giocatore |
| `timer` | facoltativo, solo per le attività a tempo (oggi `rh_incident`): `{ left() → ms, penalize(ms) }`, il countdown dell'allarme partito sulla mappa (CLAUDE.md §6.7). `left()` può essere negativo (tempo supplementare). Se manca, l'attività usa un countdown suo |

| Cosa succede | Cosa fa `play` |
|---|---|
| il giocatore completa l'attività | restituisce `true` |
| preme *Esci* o il tasto Esc | restituisce `false` |
| un errore all'avvio | lancia un'eccezione: il motore avvisa il giocatore |

In tutti e tre i casi, quando `play` finisce la finestra non c'è più e non resta nessun timer o ascoltatore attivo. Il modello del §4 lo fa già.

Salvataggio, voce dell'Enciclopedia, notifiche e ritorno alla mappa **li fa il motore**: non simularli.

### Cosa deve avere ogni attività
- Tutorial di **al massimo 3 schermate**, saltabile se `done` è `true`.
- Pulsante **Esci** sempre visibile.
- **Italiano e inglese**, con le stesse chiavi. Nessun testo visibile dentro `index.js`.
- Si gioca **con il solo mouse, con il solo tocco e con la tastiera**. Niente che funzioni solo passando sopra col mouse. Pulsanti di almeno 44 × 44 px.
- Si vede bene a **1280 × 720** e a **844 × 390** (smartphone in orizzontale); se il contenuto è più alto, scorre. Prova anche **810 × 330**, lo spazio che resta con le barre del browser: lì i pulsanti per andare avanti si devono vedere senza scorrere. Sotto i 500 px di altezza il motore porta il testo di base a **14 px** (su PC resta 16–22) e stringe la colonna di *Esci* a 76 px: usa misure in `em`, così il tuo minigioco si adegua da solo. Nel gioco, su smartphone, la riga che contiene *Esci* diventa da sola una colonna a destra (`game/index.html`): mettici solo pulsanti e testi brevi. `prova.html` non lo mostra.
- **Su computer la finestra non copre tutto lo schermo**, se il contenuto non lo richiede. Il contenuto sta in un riquadro al centro, largo al massimo circa 1120 px e alto quanto serve (al massimo lo schermo, poi scorre). Dietro si vede il gioco, bloccato, scurito e sfocato poco (`backdrop-filter: blur(3px)`). Su smartphone in orizzontale il riquadro usa tutto lo schermo. **Su computer, da 1280 × 720 in su, nessuna schermata deve far scorrere:** usa le due colonne (testo, comandi e dettagli accanto alla scena, non sotto), scene alte quanto lo spazio libero (es. `height: clamp(220px, calc(100dvh - 330px), 460px)`), campo e pulsanti sulla stessa riga. Sullo smartphone lo scorrimento è ammesso. L'elemento `#mg-<id>` resta comunque a schermo intero, così copre e blocca il gioco: il riquadro è un elemento al suo interno. Esempio: `.app` nello `style.css` delle attività di White Hat (`wh_password`, …), con `@media (min-width: 900px) and (min-height: 500px)`.
- **Testo grande:** almeno 16 px, meglio fino a 22 px su computer; nessuna etichetta sotto 0,9 volte il testo base. Un testo piccolo affatica: piuttosto fai scorrere la finestra.
- Contrasto del testo almeno **4,5:1**; il colore non è mai l'unico segnale (aggiungi testo o icona).
- Nessun lampeggio oltre 3 volte al secondo.
- Attacchi **solo simulati**; marchi, siti e persone **inventati** (domini `.example`).
- Chi sbaglia riceve una **spiegazione** e può riprovare: non si resta mai bloccati.

---

## 4. Il modello da copiare

Cinque file di codice, più il manuale. Puoi aggiungerne altri nella stessa cartella (es. `data.js` per domande e messaggi).

```
game/src/minigames/<id>/
├── index.js        finestra e schermate (contiene play)
├── logic.js        regole e punteggi: niente DOM, niente testi
├── logic.test.js   test della logica
├── texts.js        testi in italiano e inglese
├── style.css       aspetto
├── prova.html      pagina di prova (non modificarla)
└── MANUALE.md      manuale (§6)
```

**`index.js`**: la funzione `play` resta com'è; cambia `start` e ciò che segue.

```js
// Finestra dell'attività. Contratto: LEGGIMI_PRIMA_DI_CREARE_UN_MINIGIOCO.md §3.
import texts from './texts.js';
import { isCorrect } from './logic.js';

const ID = new URL('.', import.meta.url).pathname.split('/').at(-2);   // nome della cartella

// ---------- non modificare ----------
export async function play({ lang, done, nick }) {
  const root = document.createElement('section');
  root.id = `mg-${ID}`;
  root.tabIndex = -1;
  root.hidden = true;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  // I tasti premuti qui dentro non devono arrivare al motore. Esc = esci.
  root.addEventListener('keydown', e => { e.stopPropagation(); if (e.code === 'Escape') finish(false); });
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('./style.css', import.meta.url).href;
  const end = new AbortController();
  let finish = () => {};
  try {
    await new Promise((ok, ko) => {
      css.onload = ok;
      css.onerror = () => ko(new Error('style.css non caricato'));
      document.head.append(css);
      document.body.append(root);
    });
    root.hidden = false;
    root.focus();
    return await new Promise((resolve, reject) => {
      finish = resolve;
      try { start({ root, t: texts[lang], done, nick, finish, signal: end.signal }); } catch (e) { reject(e); }
    });
  } finally {
    end.abort();
    root.remove();
    css.remove();
  }
}

// Crea un elemento: el('button', { class: 'x', onclick }, 'testo', altroElemento)
function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  e.append(...children);
  return e;
}

// ---------- la tua attività ----------
// finish(true) = completata, finish(false) = uscita.
// Timer e ascoltatori fuori da root vanno fermati con signal:
//   const id = setInterval(...); signal.addEventListener('abort', () => clearInterval(id));
//   window.addEventListener('resize', fn, { signal });
function start({ root, t, done, nick, finish, signal }) {
  const body = el('div', { class: 'body' });
  root.append(
    el('header', {}, el('h2', {}, t.title), el('button', { type: 'button', onclick: () => finish(false) }, t.exit)),
    body);
  const show = (...nodes) => { body.replaceChildren(...nodes); root.focus(); };

  const tutorial = () => show(
    el('p', {}, t.tutorial.replace('{nick}', nick)),
    el('button', { type: 'button', onclick: question }, done ? t.skip : t.begin));

  const question = () => show(
    el('p', {}, t.question),
    ...t.options.map((text, i) => el('button', { type: 'button', onclick: () => (isCorrect(i) ? win() : wrong()) }, text)));

  const wrong = () => show(el('p', {}, `✗ ${t.wrong}`), el('button', { type: 'button', onclick: question }, t.retry));
  const win = () => show(el('p', {}, `✓ ${t.win}`), el('button', { type: 'button', onclick: () => finish(true) }, t.close));

  tutorial();
}
```

**`logic.js`**

```js
// Regole dell'attività, senza DOM e senza testi.
export const CORRECT = 1;                     // indice della risposta giusta
export const isCorrect = i => i === CORRECT;
```

**`logic.test.js`**

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isCorrect } from './logic.js';
import texts from './texts.js';

test('solo la risposta giusta è accettata', () => {
  assert.ok(isCorrect(1));
  assert.ok(!isCorrect(0));
});

// Da tenere in ogni attività: stesse chiavi, stesse lunghezze, nessun testo vuoto.
test('italiano e inglese hanno gli stessi testi', () => {
  const shape = x => {
    if (typeof x === 'string') { assert.ok(x.trim(), 'testo vuoto'); return 'testo'; }
    return Array.isArray(x) ? x.map(shape) : Object.fromEntries(Object.keys(x).sort().map(k => [k, shape(x[k])]));
  };
  assert.deepEqual(shape(texts.en), shape(texts.it));
});
```

**`texts.js`**

```js
export default {
  it: {
    title: 'Attività di esempio',
    exit: 'Esci',
    tutorial: 'Ciao {nick}! Scegli la password più sicura.',
    begin: 'Inizia',
    skip: 'Salta il tutorial',
    question: 'Quale password è più sicura?',
    options: ['gatto123', 'luna-treno-sasso-viola'],
    wrong: 'È corta e prevedibile: si indovina in pochi secondi.',
    retry: 'Riprova',
    win: 'Giusto: è lunga e difficile da indovinare.',
    close: 'Torna al gioco',
  },
  en: {
    title: 'Sample activity',
    exit: 'Exit',
    tutorial: 'Hi {nick}! Choose the strongest password.',
    begin: 'Start',
    skip: 'Skip the tutorial',
    question: 'Which password is stronger?',
    options: ['kitten123', 'moon-train-stone-purple'],
    wrong: 'It is short and predictable: it can be guessed in seconds.',
    retry: 'Try again',
    win: 'Right: it is long and hard to guess.',
    close: 'Back to the game',
  },
};
```

**`style.css`**: sostituisci `ID` con l'id dell'attività.

```css
/* Ogni regola comincia con #mg-ID: non deve cambiare nulla fuori dalla finestra. */
#mg-ID { position: fixed; inset: 0; z-index: 45; display: flex; flex-direction: column; outline: none;
         padding: 0 env(safe-area-inset-right) 0 env(safe-area-inset-left);
         background: #0b1020; color: #f1f5f9; font: 18px/1.5 system-ui, sans-serif; }
#mg-ID header { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 16px; background: #121a2e; }
#mg-ID h2 { margin: 0; font-size: 20px; }
#mg-ID .body { flex: 1; overflow-y: auto; touch-action: pan-y; padding: 16px; display: grid; gap: 12px; justify-items: center; align-content: safe center; }
#mg-ID p { margin: 0; max-width: 640px; }
#mg-ID button { min-height: 44px; min-width: 44px; padding: 0 18px; border: 1px solid #64748b; border-radius: 8px; background: #1b2540; color: #f1f5f9; font: inherit; }
#mg-ID button:focus-visible { outline: 3px solid #7dd3fc; outline-offset: 2px; }
#mg-ID input, #mg-ID textarea { user-select: text; -webkit-user-select: text; }
```

**`prova.html`**: fa la parte del motore e controlla il contratto. Non va modificata.

```html
<!DOCTYPE html>
<html lang="it">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Prova attività</title>
<style>
  /* come nella pagina del gioco */
  * { box-sizing: border-box; }
  html, body { margin: 0; height: 100%; background: #000; color: #f1f5f9; font: 16px/1.4 system-ui, sans-serif; overflow: hidden; touch-action: none; user-select: none; }
  [hidden] { display: none !important; }
  button { font: inherit; color: inherit; cursor: pointer; }
  #bench { height: 100%; overflow: auto; padding: 24px; touch-action: pan-y; user-select: text; }
  #bench button { min-height: 44px; padding: 0 16px; margin-right: 8px; background: #1b2540; }
</style>
<div id="bench">
  <h1>Prova: <span id="name"></span></h1>
  <p><label>Lingua <select id="lang"><option>it</option><option>en</option></select></label>
     <label><input id="done" type="checkbox"> già completata</label></p>
  <p><button id="go">Avvia</button><button id="phone">Apri a misura di smartphone</button></p>
  <h2 id="result">Non ancora avviata</h2>
  <ul id="checks"></ul>
</div>
<script type="module">
  const $ = id => document.getElementById(id);
  const name = location.pathname.split('/').at(-2);
  $('name').textContent = document.title = name;
  $('phone').onclick = () => open(location.href, '', 'width=844,height=390');

  const errors = [];
  let keys = 0;
  addEventListener('error', e => errors.push(e.message || 'file non caricato'), true);
  addEventListener('unhandledrejection', e => errors.push(String(e.reason)));
  addEventListener('keydown', () => { keys++; });
  const styleOf = () => [document.body, $('bench'), $('go'), $('result')].map(e => {
    const s = getComputedStyle(e);
    return [s.color, s.backgroundColor, s.font, s.margin, s.padding, s.display, s.overflow].join();
  }).join('|');
  const pageState = () => [...document.head.children, ...document.body.children].length;

  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  let play;
  try { ({ play } = await import('./index.js')); }
  catch (e) { $('result').textContent = `✗ index.js non si carica: ${e.message}`; throw e; }

  $('go').onclick = async () => {
    errors.length = 0;
    $('go').blur();
    $('checks').replaceChildren();
    const before = { page: pageState(), store: { ...localStorage }, globals: Object.keys(window), style: styleOf() };
    let value, styleDuring = before.style, visible = false;
    const timer = setInterval(() => {
      const root = document.getElementById(`mg-${name}`);
      visible ||= !!root && root.getBoundingClientRect().height >= innerHeight - 1;
      if (styleOf() !== before.style) styleDuring = 'cambiato';
    }, 50);
    $('result').textContent = 'In corso…';
    keys = 0;
    try { value = await play({ lang: $('lang').value, done: $('done').checked, nick: 'Prova_1' }); }
    catch (e) { errors.push(`play: ${e.message}`); }
    clearInterval(timer);
    const leaked = keys;
    $('result').textContent = value === true ? 'Risultato: COMPLETATA' : value === false ? 'Risultato: USCITA' : `Risultato: NON VALIDO (${value})`;
    const list = [
      ['nessun errore', !errors.length, errors.join(' · ')],
      ['play restituisce true o false', typeof value === 'boolean'],
      [`la finestra #mg-${name} copre lo schermo`, visible, 'controlla l\'id in style.css'],
      ['la finestra è stata tolta alla fine', pageState() === before.page],
      ['nessun tasto arriva al motore', leaked === 0, `${leaked} tasti: il focus era fuori dalla finestra`],
      ['il CSS non cambia il resto della pagina', styleDuring === before.style],
      ['nessun salvataggio', same({ ...localStorage }, before.store)],
      ['nessuna variabile globale', same(Object.keys(window), before.globals)],
      ['nessuna richiesta esterna', performance.getEntriesByType('resource').every(r => r.name.startsWith(location.origin))],
    ];
    for (const [text, ok, why] of list) {
      const li = document.createElement('li');
      li.textContent = `${ok ? '✓' : '✗'} ${text}${!ok && why ? ` (${why})` : ''}`;
      $('checks').append(li);
    }
  };
</script>
</html>
```

---

## 5. Verifica

**Test automatici**, dalla radice (serve Node 22.7 o successivo):

```bash
node --test "game/src/minigames/<id>/*.test.js"
```

**Prova nel browser**, dalla radice:

```bash
python3 -m http.server 8000
```

poi apri `http://localhost:8000/game/src/minigames/<id>/prova.html`. La pagina va aperta dal server, non come file. Se su Windows la console segnala un errore di tipo MIME, usa `npx --yes http-server -p 8000 -c-1`. Se non vedi le modifiche, ricarica svuotando la cache.

Fai **tutte** queste prove. Alla fine di ognuna la pagina mostra i controlli: devono essere **tutti ✓**.

| # | Prova | Risultato atteso |
|---|---|---|
| 1 | gioca bene fino alla fine, in italiano | COMPLETATA |
| 2 | lo stesso in inglese | COMPLETATA, nessun testo in italiano |
| 3 | pulsante *Esci* a metà, poi riavvia | USCITA, poi riparte da capo |
| 4 | tasto Esc a metà | USCITA |
| 5 | sbaglia apposta in ogni punto | spiegazione, mai bloccato |
| 6 | "già completata" attivo | il tutorial si può saltare |
| 7 | solo tastiera (Tab, Invio, Spazio) | si arriva in fondo |
| 8 | 844 × 390, solo clic | tutto raggiungibile e leggibile |
| 9 | clic ripetuti e veloci sui pulsanti | nessun errore, nessun passo saltato |

Poi leggi il tuo codice un'ultima volta cercando: testi scritti in `index.js`, timer mai fermati, `console.log` dimenticati, marchi reali.

---

## 6. Il manuale dell'attività

`MANUALE.md` serve a chi integra e perfeziona l'attività **senza averla scritta**. Lo scrivi tu, agente: crealo all'inizio, aggiornalo mentre lavori, rileggilo alla fine confrontandolo con il codice.

- **Sii onesto:** un problema segnalato fa risparmiare ore, uno taciuto le fa perdere.
- **Sii preciso:** indica file e funzione, e come riprodurre il problema.
- **Non cancellare sezioni.** Se una è vuota scrivi "Nessuno".

Modello da copiare:

````markdown
# Manuale: <nome dell'attività> (`<id>`)

- **Autore:** <nickname GitHub>
- **Stato:** bozza | giocabile | pronta
- **Aggiornato il:** AAAA-MM-GG
- **Specifica:** <file in docs/ oppure "nessuna, concordata a voce">

## 1. In breve
Cosa impara il giocatore, cosa fa, quanto dura. Massimo 5 righe.

## 2. Come si gioca
Schermate in ordine. Come si vince, come si sbaglia, cosa succede quando si sbaglia.
**Soluzione completa**, passo per passo, per chi deve provarla in fretta.

## 3. Com'è fatta
| File | Cosa contiene |
|---|---|

Come si passa da una schermata all'altra e quali funzioni contano.

## 4. Cosa si può regolare
Valori da cambiare per perfezionare l'attività senza riscriverla.
| Cosa | Dove (file, nome) | Valore attuale | Effetto |
|---|---|---|---|

## 5. Per l'integrazione
- **Nome:** italiano / inglese
- **Voce dell'Enciclopedia**, massimo 60 parole per lingua:
  - IT:
  - EN:
- **Dove metterla nella mappa:** villaggio, edificio o punto, e perché
- **Richieste al motore:** cosa servirebbe che il motore oggi non fa, e la soluzione provvisoria usata
- **Crediti:** materiale di terzi usato, con licenza

## 6. ⚠️ Attenzione
Punti fragili, difetti noti, dubbi sui contenuti, parti complicate. Prima i più gravi.
| Gravità | Problema | Dove | Come riprodurlo | Idea per risolverlo |
|---|---|---|---|---|
| alta / media / bassa | | | | |

## 7. Da completare
- [ ] Cosa manca e cosa andrebbe migliorato

## 8. Scelte e differenze dalla specifica
Decisioni prese e perché. Cosa è diverso dalla specifica o dal modello della guida.

## 9. Verifiche
| Prova (guida §5) | Esito | Chi e quando | Note |
|---|---|---|---|
| Test automatici | ✅ / ❌ / non provato | | |
| 1. Fino alla fine, italiano | | | |
| 2. Inglese | | | |
| 3. Esci e riavvia | | | |
| 4. Esc | | | |
| 5. Errori | | | |
| 6. Già completata | | | |
| 7. Solo tastiera | | | |
| 8. 844 × 390 | | | |
| 9. Clic veloci | | | |
````

**Stato:** *bozza* = non si arriva in fondo; *giocabile* = si arriva in fondo ma qualche prova fallisce o manca; *pronta* = tutte le prove passate.

---

## 7. Consegna

1. Controlla di non aver toccato altro. Questo comando deve elencare **solo** file della tua cartella:
   ```bash
   git fetch origin && git diff --name-only origin/main...HEAD
   ```
2. `git push -u origin <villaggio>/<id>`
3. Apri una pull request verso `main`, **una per attività**. Titolo: `Attività <id>: <nome>`. Nella descrizione: stato, una riga su come si gioca e le voci di gravità **alta** del manuale.
4. **Non unirla.** La unisce e la perfeziona il responsabile del motore.

---

## 8. Per chi integra

Da fare a mano, quando l'attività è pronta:

1. `src/minigames/index.js`: importa `play` e aggiungi a `MINIGAMES` la riga
   ```js
   wh_password: ctx => play({ lang: ctx.language, done: !!ctx.save.act.wh_password, nick: ctx.save.nick }),
   ```
2. `src/data/it.js` ed `en.js`: `act.<id>`, `ency.<id>.title`, `ency.<id>.body` (dal manuale, §5); `quest.<id>` (dove andare) e `goal.<id>` (cosa fare), al massimo 64 caratteri: sono l'obiettivo a schermo. Per White Hat e Black Hat esistono già.
3. `src/logic/progress.js`: per Malware Groove e Red Hat aggiungi l'id ad `ACTIVITIES`. Solo ora: un id senza minigioco blocca il villaggio.
4. Mappa: oggetto `activity` con quell'`id` (`bh_sqli` usa `terminal`).
5. Leggi le sezioni 6 e 7 del manuale e prova l'attività dentro il gioco.
6. `.vercelignore`: escludi `game/src/minigames/*/prova.html`, `MANUALE.md` e i test.
7. Ada, l'assistente AI: aggiungi i cinque aiuti dell'attività, in italiano e inglese, in `src/data/hints.js`, poi dalla radice `node tools/gen_chat_knowledge.mjs`. Lo script legge le sezioni 1 e 2 del manuale: devono essere aggiornate.
