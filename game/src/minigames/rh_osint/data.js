// Dati dell'indagine, uguali in tutte le lingue. I testi (didascalie, bio, commenti) stanno in texts.js, con le stesse chiavi.

// Video della telecamera: scritte in sovrimpressione.
export const CAM = { label: 'CAM 2', date: '12-12-2026', from: 23 * 3600 + 41 * 60 + 2 };

// Account di Snapmatic: chiave -> nome utente, follower, seguiti e, per i profili privati, numero di post.
export const ACCOUNTS = {
  bar: ['bar.meridiana', 1840, 96],
  giada: ['giada.fuoricampo', 412, 12],
  leo: ['leo.sottovoce', 268, 301],
  marti: ['marti_lunastorta', 530, 447],
  table: ['tavolo_sette', 77, 120],
  blond: ['biondo.a.meta', 195, 210, 48],
  clay: ['ceramica_storta', 903, 188],
  aunt: ['zia.pinuccia', 34, 51],
  star: ['stella.di.quartiere', 341, 298, 27],
  cat: ['gatto_in_affitto', 2210, 14],
  dax: ['nottambulo_dax', 156, 203],
  run: ['corri.con.bea', 618, 540],
  vinyl: ['vinili_e_polvere', 1075, 322],
  prof: ['prof.tramonto', 89, 73],
  six: ['sei.sette', 67676, 67],
  ad: ['premi.sicurissimi', 3, 0],
};
export const handleOf = id => ACCOUNTS[id][0];

// I 12 seguiti di Giada, nell'ordine dell'elenco.
export const FOLLOWING = ['leo', 'clay', 'blond', 'bar', 'aunt', 'star', 'marti', 'cat', 'dax', 'run', 'vinyl', 'prof'];

// Post e storie. bar = compare nella pagina del bar; him = c'è il ragazzo; tags = persone taggate.
export const POSTS = {
  open: { by: 'bar', at: '2026-12-13T09:20', likes: 64, bar: true },
  group: { by: 'giada', at: '2026-12-12T23:12', likes: 58, bar: true, him: true, tags: ['giada', 'leo', 'marti'] },
  selfie: { by: 'marti', at: '2026-12-12T22:48', likes: 41, bar: true, tags: ['marti', 'star'] },
  band: { by: 'bar', at: '2026-12-12T22:05', likes: 92, bar: true },
  cocktail: { by: 'leo', at: '2026-12-12T21:40', likes: 23, bar: true },
  counter: { by: 'bar', at: '2026-12-12T19:30', likes: 37, bar: true },
  coffee: { by: 'bar', at: '2026-12-10T08:15', likes: 45, bar: true },
  old: { by: 'table', at: '2026-12-05T23:05', likes: 19, bar: true },
  tables: { by: 'bar', at: '2026-11-28T18:00', likes: 51, bar: true },
  sea: { by: 'giada', at: '2026-08-21T19:44', likes: 77 },
  plate: { by: 'giada', at: '2026-10-04T13:10', likes: 39 },
  night: { by: 'dax', at: '2026-11-07T02:31', likes: 12 },
  skate: { by: 'dax', at: '2026-09-19T17:20', likes: 28 },
  gig: { by: 'dax', at: '2026-10-24T22:10', likes: 21, him: true },
  jacket: { by: 'dax', at: '2026-10-11T16:45', likes: 17 },
  bday: { by: 'dax', at: '2026-03-14T21:00', likes: 34, him: true },
  meow: { by: 'cat', at: '2026-12-13T18:07', likes: 6767 },
  km: { by: 'run', at: '2026-12-13T07:06', likes: 67 },
  ad: { by: 'ad', at: '2026-12-13T03:33', likes: 2 },
  morning: { by: 'aunt', at: '2026-12-13T06:07', likes: 12 },
  record: { by: 'vinyl', at: '2026-12-12T16:20', likes: 133 },
  crooked: { by: 'clay', at: '2026-12-11T11:00', likes: 208 },
  sunset: { by: 'prof', at: '2026-12-10T16:32', likes: 31 },
  six: { by: 'six', at: '2026-12-06T07:06', likes: 676767 },
};
// Le tre storie del bar sono «in evidenza» nel suo profilo; le altre stanno in cima alla home.
export const STORIES = {
  s_music: { by: 'bar', at: '2026-12-12T22:30' },
  s_crowd: { by: 'bar', at: '2026-12-12T23:02' },
  s_sign: { by: 'bar', at: '2026-12-12T23:30' },
  s_six: { by: 'six', at: '2026-12-14T06:07' },
  s_cat: { by: 'cat', at: '2026-12-14T07:15' },
  s_aunt: { by: 'aunt', at: '2026-12-14T06:30' },
  s_vinyl: { by: 'vinyl', at: '2026-12-14T08:02' },
};

// Post nella home, post mostrati anche come reel, avvisi dell'app.
export const FEED = ['open', 'meow', 'km', 'ad', 'morning', 'record', 'crooked', 'sunset', 'six'];
export const REELS = ['six', 'meow', 'record', 'crooked'];
export const ACTIVITY = ['six', 'aunt', 'cat', 'prof'];

// Tratti dell'identikit: ok = si riconosce anche in una foto di un altro giorno, con altri vestiti.
export const TRAITS = [
  { id: 'fast', ok: false }, { id: 'hair', ok: true }, { id: 'jacket', ok: false },
  { id: 'earring', ok: true }, { id: 'counter', ok: false }, { id: 'mole', ok: true },
];

// Risposte del bot. Nel passo 4 conta l'email, nel passo 5 il nome utente.
export const EMAIL = 'dax.notturno@postalibera.example';
export const DANE = 'mads.holm@nordpost.example';
export const BY_USER = [
  { site: 'pixelforo', mail: EMAIL }, { site: 'suonomio', mail: EMAIL }, { site: 'cinelista', mail: null },
  { site: 'fjordspil', mail: DANE }, { site: 'ruotalibera', mail: EMAIL }, { site: 'vendotutto', mail: EMAIL },
];
export const REAL = 'dario.velmonti14';
export const BY_EMAIL = [
  { site: 'pixelforo', user: 'nottambulo_dax' }, { site: 'mappamangia', user: 'dax_mangia' }, { site: 'vendotutto', user: 'dax.vende' },
  { site: 'lavoroqui', user: REAL }, { site: 'suonomio', user: 'nottambulo_dax' },
];

export const NAMES = ['Dax Notturno', 'Dario Velmonti', 'Mads Holm'];
export const CHOICES = ['post', 'police', 'write'];
