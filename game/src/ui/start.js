// Primo avvio: scelta della lingua, poi del nickname (CLAUDE.md §1).
// Dietro al titolo scorrono piano i villaggi, uno dopo l'altro, disegnati dalle loro mappe con le stesse tile del gioco.
import { ctx } from '../context.js';
import { isValidNick } from '../logic/save.js';
import COMPACT from '../data/compact.js';
import { compactTiles } from '../logic/tiled.js';
import { LIGHT, ASSETS, TILED_TILESETS, TILE, mapPath } from '../config/assets.config.js';
import { $, fillTexts } from './dom.js';

const BG_MAPS = ['whitehat', 'blackhat', 'redhat'];   // si parte da uno a caso, poi in quest'ordine
const SHRINK = 3;                       // la mappa si disegna a 1/3 (grana 1 px) e si ingrandisce ×ZOOM con pixel nitidi
const PAN_MS = 90_000;                  // una traversata della carrellata
const SHOW_MS = 12_000;                 // quanto resta ogni villaggio
const FADE_MS = 1200;                   // dissolvenza: la stessa di .st-map in index.html
const SLICE_MS = 8;                     // disegno: quanto si lavora prima di ridare il controllo alla pagina
const LAYERS = ['ground', 'path', 'water', 'decor', 'above'];
const wait = ms => new Promise(ok => setTimeout(ok, ms));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Ritorna una Promise con { lang, nick }. skipLang: lingua già data da ?lang=.
export function runStart({ corrupt = false, skipLang = false } = {}) {
  const root = $('start'), langStep = $('start-lang'), form = $('start-nick'), err = $('nick-error');
  root.hidden = false;
  $('start-corrupt').hidden = !corrupt;
  fillTexts();
  const stopMap = drawBackground(root.querySelector('.st-map'));

  // Cambio di domanda: quella vecchia esce a sinistra, la nuova entra da destra.
  let current = null;
  function go(step, focus) {
    const old = current;
    current = step;
    const enter = () => {
      if (old) { old.hidden = true; old.classList.remove('leave'); }
      step.hidden = false;
      step.classList.remove('in'); void step.offsetWidth; step.classList.add('in');
      focus().focus();
    };
    if (!old || reduced()) return enter();
    old.classList.add('leave');
    old.addEventListener('animationend', enter, { once: true });
  }

  return new Promise(resolve => {
    const toNick = () => { fillTexts(); go(form, () => $('nick')); };
    const toLang = () => go(langStep, () => langStep.querySelector('button'));
    for (const b of langStep.querySelectorAll('[data-lang]'))
      b.addEventListener('click', () => { ctx.lang = b.dataset.lang; toNick(); });
    form.querySelector('.st-back').hidden = skipLang;
    form.querySelector('.st-back').addEventListener('click', toLang);
    form.addEventListener('submit', e => {
      e.preventDefault();
      const nick = $('nick').value.trim();
      if (!isValidNick(nick)) { err.hidden = false; $('nick').setAttribute('aria-invalid', 'true'); return; }
      $('nick').blur();                                // via la tastiera; su iPad torna la richiesta di schermo intero (screen.js)
      const end = () => { root.hidden = true; stopMap(); resolve({ lang: ctx.lang, nick }); };
      if (reduced()) return end();
      root.classList.add('out');                       // dissolvenza verso il gioco
      root.addEventListener('transitionend', end, { once: true });
    });
    if (skipLang) toNick();
    else toLang();
  });
}

// Disegna le mappe sul canvas, una alla volta, e le fa scorrere. Se una non si carica resta quella di prima, o lo sfondo del CSS.
// Con «riduci movimento» ne mostra una sola, ferma.
// Ritorna la funzione che ferma l'animazione.
function drawBackground(canvas) {
  let anim = null, stopped = false;
  // Titolo e pannello stanno entrando: finché non hanno finito si scarica soltanto, perché disegnare farebbe andare a scatti l'entrata.
  const entered = Promise.allSettled($('start').getAnimations({ subtree: true }).map(a => a.finished));
  async function show(name) {
    const map = await (await fetch(mapPath(name))).json();
    if (LIGHT) compactTiles(map, name, COMPACT[name]);
    const sets = await Promise.all(map.tilesets.map(async ts => {
      const img = new Image();
      img.src = ASSETS[TILED_TILESETS[ts.name]];
      await img.decode();
      return { ...ts, img };
    }));
    sets.sort((a, b) => b.firstgid - a.firstgid);   // il primo con firstgid <= gid è il suo
    await entered;
    if (stopped) return;
    // Si disegna fuori schermo e a pezzi: tutto insieme bloccherebbe la pagina mentre si scrive il nickname.
    // willReadFrequently: senza, il browser rimanda il disegno e lo fa poi tutto in una volta.
    const px = TILE / SHRINK;
    const pic = document.createElement('canvas');
    pic.width = map.width * px;
    pic.height = map.height * px;
    const g = pic.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingEnabled = false;
    let since = performance.now();
    for (const layer of map.layers) {
      if (layer.type !== 'tilelayer' || !LAYERS.includes(layer.name)) continue;
      for (const [i, raw] of layer.data.entries()) {
        if (i % map.width === 0 && performance.now() - since > SLICE_MS) { await wait(0); since = performance.now(); if (stopped) return; }
        const gid = raw & 0x1fffffff;                  // senza i bit di ribaltamento (li usa solo il prato di Red Hat: non si nota)
        const ts = gid && sets.find(s => s.firstgid <= gid);
        if (!ts) continue;
        const id = gid - ts.firstgid, sp = ts.spacing ?? 0, mg = ts.margin ?? 0;
        g.drawImage(ts.img, mg + (id % ts.columns) * (ts.tilewidth + sp), mg + Math.floor(id / ts.columns) * (ts.tileheight + sp),
          ts.tilewidth, ts.tileheight, (i % map.width) * px, Math.floor(i / map.width) * px, px, px);
      }
    }
    if (canvas.classList.contains('on')) { canvas.classList.remove('on'); await wait(FADE_MS); }
    if (stopped) return;                              // da qui in poi niente attese: chi ferma lo sfondo svuota il canvas
    anim?.cancel();
    canvas.width = pic.width;
    canvas.height = pic.height;
    canvas.getContext('2d').drawImage(pic, 0, 0);
    // ingrandimento intero (pixel nitidi): le tile appaiono grandi come nel gioco, o un po' meno sugli schermi bassi
    // (di più se lo schermo è più grande della mappa, così la copre sempre)
    const zoom = Math.max(innerHeight >= 600 ? SHRINK : 2, Math.ceil(innerWidth / canvas.width), Math.ceil(innerHeight / canvas.height));
    const W = canvas.width * zoom, H = canvas.height * zoom;
    const at = (fx, fy) => `translate(${-Math.max(0, W - innerWidth) * fx}px, ${-Math.max(0, H - innerHeight) * fy}px) scale(${zoom})`;
    canvas.style.transform = at(.3, .35);
    canvas.classList.add('on');
    if (!reduced()) anim = canvas.animate([{ transform: at(.3, .35) }, { transform: at(.55, .5) }, { transform: at(.4, .62) }],
      { duration: PAN_MS, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
  }
  (async () => {
    for (let i = Math.floor(Math.random() * BG_MAPS.length); !stopped; i++) {
      await show(BG_MAPS[i % BG_MAPS.length]).catch(e => console.warn('schermata iniziale: sfondo non disponibile', e));
      if (reduced()) return;
      await wait(SHOW_MS);
    }
  })();
  return () => { stopped = true; anim?.cancel(); canvas.width = canvas.height = 0; };   // libera la memoria
}
