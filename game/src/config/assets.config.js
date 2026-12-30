// Unico posto con percorsi, dimensioni dei frame e delle tile (CLAUDE.md §6.1).
// I percorsi sono relativi a game/index.html.

export const TILE = 48;

// Fogli leggeri, per la memoria video degli smartphone: White Hat e Red Hat con le sole tile usate, Mirtilla con le sole
// pose che usa. Per tornare a prima: `true` -> `false`. Per confrontare senza toccare niente: ?full nell'indirizzo.
export const LIGHT = true && !new URLSearchParams(globalThis.location?.search).has('full');

const TS = '../assets/tilesets/';
const CH = '../assets/characters/';

// Immagini (tileset e sfondi), per nome logico.
const OS = '../assets/osint/';
export const ASSETS = {
  tileset_me_terrains: TS + 'me_terrains.png',
  tileset_me_city_terrains: TS + 'me_city_terrains.png',
  tileset_whitehat_props: TS + 'whitehat_props.png',
  tileset_blackhat_props: TS + 'blackhat_props.png',
  tileset_house_mg_adware_props: TS + 'house_mg_adware_props.png',
  tileset_house_mg_ransomware_props: TS + 'house_mg_ransomware_props.png',
  tileset_house_mg_botnet_props: TS + 'house_mg_botnet_props.png',
  tileset_house_mg_worm_props: TS + 'house_mg_worm_props.png',
  tileset_house_bh_phishing_props: TS + 'house_bh_phishing_props.png',
  tileset_house_bh_dos_props: TS + 'house_bh_dos_props.png',
  tileset_house_bh_mitm_props: TS + 'house_bh_mitm_props.png',
  tileset_house_bh_ssh_props: TS + 'house_bh_ssh_props.png',
  tileset_house_bh_sqli_props: TS + 'house_bh_sqli_props.png',
  tileset_malwaregroove_props: TS + 'malwaregroove_props.png',
  tileset_house_mg_podio_props: TS + 'house_mg_podio_props.png',
  tileset_redhat_props: TS + 'redhat_props.png',
  tileset_house_rh_cyberlab: TS + 'house_rh_cyberlab.png',
  tileset_house_wh_password: TS + 'house_wh_password_props.png',
  tileset_house_rh_hq: TS + 'house_rh_hq_props.png',
  tileset_house_wh_protocols: TS + 'house_wh_protocols_props.png',
  tileset_house_wh_crypto: TS + 'house_wh_crypto_props.png',
  tileset_house_rh_serverdepot_props: TS + 'house_rh_serverdepot_props.png',
  tileset_house_rh_hospital_props: TS + 'house_rh_hospital_props.png',
  tileset_house_wh_home: TS + 'house_wh_home_props.png',
  tileset_house_wh_firestation: TS + 'house_wh_firestation_props.png',
  tileset_house_wh_lab: TS + 'house_wh_lab_props.png',
  tileset_house_bh_base: TS + 'house_bh_base_props.png',
  tileset_varco: TS + 'varco_props.png',                     // il Varco nelle mappe esterne (tools/varco_art.py)
  tileset_whitehat_compact: TS + 'whitehat_compact.png',       // LIGHT
  tileset_blackhat_compact: TS + 'blackhat_compact.png',
  tileset_malwaregroove_compact: TS + 'malwaregroove_compact.png',
  tileset_redhat_compact: TS + 'redhat_compact.png',
  // oggetti animati delle mappe (MAP_ANIMS in animations.config.js), dal pack Modern Exteriors
  anim_turbine: '../assets/objects/wind_turbine.png',
  anim_fountain: '../assets/objects/fountain.png',
  // creati da tools/gen_objects.py
  anim_barrier: '../assets/objects/barrier.png',
  anim_flag: '../assets/objects/flag.png',
  anim_windmill: '../assets/objects/windmill.png',
  anim_campfire: '../assets/objects/campfire.png',
  anim_brazier: '../assets/objects/brazier.png',
  anim_crow: '../assets/objects/crow.png',
  anim_pigeon: '../assets/objects/pigeon.png',
  // foto e video dell'indagine rh_osint (tools/gen_osint_photos.py): quelli che mancano restano disegni
  osint_avatar_bar: OS + 'avatar_bar.jpg',
  osint_avatar_dax: OS + 'avatar_dax.jpg',
  osint_avatar_giada: OS + 'avatar_giada.jpg',
  osint_avatar_leo: OS + 'avatar_leo.jpg',
  osint_avatar_marti: OS + 'avatar_marti.jpg',
  osint_avatar_sosia1: OS + 'avatar_sosia1.jpg',
  osint_avatar_sosia2: OS + 'avatar_sosia2.jpg',
  osint_cctv: OS + 'cctv.mp4',
  osint_dax_compleanno: OS + 'dax_compleanno.jpg',
  osint_frame: OS + 'frame.jpg',
  osint_post_cocktail: OS + 'post_cocktail.jpg',
  osint_post_counter: OS + 'post_counter.jpg',
  osint_post_gig: OS + 'post_gig.jpg',
  osint_post_gruppo: OS + 'post_gruppo.jpg',
  osint_post_jacket: OS + 'post_jacket.jpg',
  osint_post_night: OS + 'post_night.jpg',
  osint_post_old: OS + 'post_old.jpg',
  osint_post_open: OS + 'post_open.jpg',
  osint_post_plate: OS + 'post_plate.jpg',
  osint_post_sea: OS + 'post_sea.jpg',
  osint_post_selfie: OS + 'post_selfie.jpg',
  osint_post_s_music: OS + 'storia_musica.jpg',
  osint_post_band: OS + 'storia_musica.jpg',             // stessa serata, stessa foto
  osint_avatar_aunt: OS + 'avatar_aunt.jpg',
  osint_avatar_cat: OS + 'avatar_cat.jpg',
  osint_avatar_clay: OS + 'avatar_clay.jpg',
  osint_avatar_prof: OS + 'avatar_prof.jpg',
  osint_avatar_run: OS + 'avatar_run.jpg',
  osint_avatar_vinyl: OS + 'avatar_vinyl.jpg',
  osint_post_skate: OS + 'post_skate.jpg',
  osint_post_coffee: OS + 'post_coffee.jpg',
  osint_post_tables: OS + 'post_tables.jpg',
  osint_post_meow: OS + 'post_gatto.jpg',
  osint_post_s_cat: OS + 'post_gatto.jpg',
  osint_post_morning: OS + 'post_buongiorno.jpg',
  osint_post_s_aunt: OS + 'post_buongiorno.jpg',
  osint_post_ad: OS + 'post_premio.jpg',
  osint_post_crooked: OS + 'post_tazza.jpg',
  osint_post_sunset: OS + 'post_tramonto.jpg',
  osint_post_s_crowd: OS + 'storia_tavolini.jpg',
  osint_post_s_sign: OS + 'storia_insegna.jpg',
  // musiche: una per villaggio e quella dell'allarme di Red Hat (tools/gen_music.py, ui/audio.js)
  music_whitehat: '../assets/audio/whitehat.mp3',
  music_blackhat: '../assets/audio/blackhat.mp3',
  music_malwaregroove: '../assets/audio/malwaregroove.mp3',
  music_redhat: '../assets/audio/redhat.mp3',
  music_alarm: '../assets/audio/alarm.mp3',
  // farfuglio degli NPC, voci vere rimescolate (tools/gen_voices.py)
  voice_f: '../assets/audio/voice_f.mp3',
  voice_m: '../assets/audio/voice_m.mp3',
  wallpaper_adware: '../assets/wallpapers/bliss.jpg',     // sfondo del desktop in mg_adware e mg_ransomware
};

// Nome del tileset dentro Tiled -> chiave in ASSETS (CLAUDE.md §8.1).
export const TILED_TILESETS = {
  me_terrains: 'tileset_me_terrains',
  me_city_terrains: 'tileset_me_city_terrains',
  whitehat_props: 'tileset_whitehat_props',
  blackhat_props: 'tileset_blackhat_props',
  house_mg_adware_props: 'tileset_house_mg_adware_props',
  house_mg_ransomware_props: 'tileset_house_mg_ransomware_props',
  house_mg_botnet_props: 'tileset_house_mg_botnet_props',
  house_mg_worm_props: 'tileset_house_mg_worm_props',
  house_bh_phishing_props: 'tileset_house_bh_phishing_props',
  house_bh_dos_props: 'tileset_house_bh_dos_props',
  house_bh_mitm_props: 'tileset_house_bh_mitm_props',
  house_bh_ssh_props: 'tileset_house_bh_ssh_props',
  house_bh_sqli_props: 'tileset_house_bh_sqli_props',
  malwaregroove_props: 'tileset_malwaregroove_props',
  house_mg_podio_props: 'tileset_house_mg_podio_props',
  redhat_props: 'tileset_redhat_props',
  house_rh_cyberlab: 'tileset_house_rh_cyberlab',
  house_wh_password_props: 'tileset_house_wh_password',
  house_rh_hq_props: 'tileset_house_rh_hq',
  house_wh_protocols_props: 'tileset_house_wh_protocols',
  house_wh_crypto_props: 'tileset_house_wh_crypto',
  house_rh_serverdepot_props: 'tileset_house_rh_serverdepot_props',
  house_rh_hospital_props: 'tileset_house_rh_hospital_props',
  house_wh_home_props: 'tileset_house_wh_home',
  house_wh_firestation_props: 'tileset_house_wh_firestation',
  house_wh_lab_props: 'tileset_house_wh_lab',
  house_bh_base_props: 'tileset_house_bh_base',
  varco_props: 'tileset_varco',
  whitehat_compact: 'tileset_whitehat_compact',
  blackhat_compact: 'tileset_blackhat_compact',
  malwaregroove_compact: 'tileset_malwaregroove_compact',
  redhat_compact: 'tileset_redhat_compact',
};

// Mappe disponibili (CLAUDE.md §8.1).
export const MAPS = ['whitehat', 'blackhat', 'malwaregroove', 'redhat', 'house_wh_home', 'house_wh_lab', 'house_wh_firestation', 'house_bh_base', 'house_wh_password', 'house_rh_cyberlab', 'house_rh_serverdepot', 'house_rh_hospital', 'house_rh_hq', 'house_wh_protocols', 'house_wh_crypto', 'house_mg_podio', 'house_mg_adware', 'house_mg_ransomware', 'house_mg_botnet', 'house_mg_worm', 'house_bh_phishing', 'house_bh_dos', 'house_bh_mitm', 'house_bh_ssh', 'house_bh_sqli'];
export const mapPath = name => `../maps/${name}.tmj`;

// Personaggi del Character Generator di LimeZu: stessa disposizione dei frame a 48 e a 32 (§7.2).
// body = corpo per le collisioni, solo sui piedi; face = riquadro del volto nel frame, per i dialoghi.
const LIMEZU = {
  48: { frameWidth: 48, frameHeight: 96, body: { w: 28, h: 16, x: 10, y: 76 }, face: { x: 4, y: 32, w: 40, h: 40 } },
  32: { frameWidth: 32, frameHeight: 64, body: { w: 18, h: 10, x: 7, y: 51 }, face: { x: 3, y: 21, w: 27, h: 27 } },
};
// Foglio degli NPC (tools/gen_characters.py): solo questi fotogrammi del foglio completo, uno dopo l'altro.
// [riga, prima colonna, quanti]: ferma, respiro, camminata, seduta, telefono, libro, seduta con il libro. Uguale a FRAMES dello script.
export const NPC_SHEET = [[0, 0, 4], [1, 0, 24], [2, 0, 24], [4, 0, 18], [6, 3, 6], [7, 0, 6], [5, 0, 6]];
// cols = colonne del foglio completo; pack = NPC_SHEET per i fogli degli NPC.
const limezu = (name, pack = null) => ({
  cols: 57, pack,
  48: { path: `${CH}${name}_48.png`, ...LIMEZU[48] },
  32: { path: `${CH}${name}_32.png`, ...LIMEZU[32] },
});

// ponytail: personaggi premade del pack come segnaposto, finché non arrivano quelli del Character Generator (§11).
export const CHARACTERS = Object.fromEntries([
  ...['scout1', 'scout2', 'scout3', 'scout4', 'scout5', 'scout6', 'postman1', 'postman2', 'postman3']
    .map(n => [n, limezu(n)]),
  // NPC delle mappe, disegnati da tools/gen_characters.py
  ...['npc_assistente', 'npc_cittadina', 'npc_sportiva', 'npc_cittadino', 'npc_pescatore', 'npc_guardia', 'npc_studente', 'npc_bambino',
    'npc_claudio', 'npc_alessandro', 'npc_valerio', 'npc_trevor', 'npc_michael', 'npc_franklin', 'npc_joel', 'npc_ellie', 'npc_price', 'npc_ghost', 'npc_gaz', 'npc_mason', 'npc_soap', 'npc_rh_analista', 'npc_rh_veterana', 'npc_rh_recluta',
    'npc_venditrice', 'npc_postino', 'npc_pompiera', 'npc_pompiere', 'npc_centralinista', 'npc_segnaposto', 'npc_sally', 'npc_nadia', 'npc_barista', 'npc_vera', 'npc_iris', 'npc_club1',
    'npc_club2', 'npc_club3', 'npc_club4', 'npc_runner', 'npc_tecnico', 'npc_superstite1', 'npc_superstite2', 'npc_superstite3',
    'npc_esploratrice', 'npc_meccanica', 'npc_ragazzo', 'npc_soldato1', 'npc_soldato2', 'npc_generale', 'npc_analista', 'npc_medico', 'npc_forense', 'npc_ricercatore', 'npc_tirocinante', 'npc_infermiera', 'npc_infermiera2', 'npc_infermiera3', 'npc_accettazione', 'npc_dottore', 'npc_hq_comandante', 'npc_hq_piantone', 'npc_hq_tenente', 'npc_hq_operatrice', 'npc_hq_radio', 'npc_hq_impiegato', 'npc_hq_archivista', 'npc_operaio', 'npc_mirtilla',
    'npc_nonna', 'npc_corridore', 'npc_giardiniere', 'npc_bambina', 'npc_professore', 'npc_turista',
    'npc_fattorino', 'npc_gamer', 'npc_artista', 'npc_musicista', 'npc_guardianotte',
    'npc_bh_sistemista', 'npc_bh_manutentrice', 'npc_bh_cliente1', 'npc_bh_cliente2', 'npc_bh_cliente3', 'npc_bh_cliente4', 'npc_bh_dj', 'npc_bh_ballo1', 'npc_bh_ballo2', 'npc_bh_ballo3', 'npc_bh_ballo4', 'npc_bh_buttafuori', 'npc_bh_paziente', 'npc_bh_assistente', 'npc_bh_archivista', 'npc_bh_visitatrice',
    'npc_mg_pubblicitaria', 'npc_mg_custode', 'npc_mg_sindaco', 'npc_mg_segretaria', 'npc_mg_impiegato', 'npc_mg_responsabile', 'npc_mg_elettricista', 'npc_mg_radioamatore', 'npc_mg_tecnico', 'npc_mg_archivista', 'npc_mg_manovale',
    'npc_cuoca', 'npc_boscaiolo', 'npc_erborista', 'npc_bimbo', 'npc_sentinella',
    'npc_wh_direttrice', 'npc_wh_fabbro', 'npc_wh_custode', 'npc_wh_cliente', 'npc_wh_preside', 'npc_wh_bibliotecaria', 'npc_wh_allievo', 'npc_wh_allieva', 'npc_wh_impiegata', 'npc_wh_smistatore', 'npc_wh_signora', 'npc_wh_spedizioniere',
    'npc_soldato3', 'npc_soldato4', 'npc_soldato5', 'npc_soldato6', 'npc_soldato7', 'npc_soldato8', 'npc_soldato9', 'npc_soldato10', 'npc_soldato11', 'npc_pilota', 'npc_cadetta', 'npc_elettricista', 'npc_scienziata', 'npc_cuoco']
    .map(n => [n, limezu(n, NPC_SHEET)]),
]);

export const DEFAULT_CHAR_SCALE = 48;
export const charKey = (name, scale) => `char_${name}_${scale}`;

// Aspetti scelti nell'armadio; il primo è quello iniziale.
export const PLAYER_SKINS = ['scout1', 'scout2', 'scout3', 'scout4', 'scout5', 'scout6'];

// Mirtilla, l'NPC del phishing: raggiunge lei il giocatore (scenes/mirtilla.js).
export const PHISHING_NPC = {     // per villaggio (PHISHING_VILLAGES); key = prefisso dei testi
  whitehat: { key: 'mirtilla', sprite: LIGHT ? 'npc_mirtilla' : 'postman2', gender: 'f' },
  redhat: { key: 'ghost', sprite: 'npc_ghost', gender: 'm' },
};
