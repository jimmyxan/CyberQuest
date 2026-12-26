# Prompt per le immagini di `rh_osint`

Un prompt per ogni file. Sono in inglese perché i generatori lo capiscono meglio. **Bastano le 8 del primo gruppo, da aggiungere tutte insieme** (con alcune vere e altre disegnate i confronti non tornano): tutto quello che manca resta disegnato.

## Stato (2026-12-26)
Già nel gioco: tutti gli indispensabili, il video e i numeri 10, 11, 13–19, 21, 24, 27, 28, 29. `avatar_sosia1`, `avatar_leo` e `avatar_marti` sono ritagliati da `post_old` e `post_selfie`; `post_band` (20) riusa `storia_musica`.

**Mancano, in ordine di utilità:**
1. profilo del ragazzo: 12 `post_skate`;
2. seguiti di Giada: 30 `avatar_aunt`, 31 `avatar_run`, 32 `avatar_prof`, 33 `avatar_clay`, 34 `avatar_vinyl`, 35 `avatar_cat`;
3. home e Cerca: 36 `post_gatto`, 37 `post_buongiorno`, 38 `post_premio`, 39 `post_tazza`, 40 `post_tramonto`;
4. bar: 22 `post_coffee`, 23 `post_tables`, 25 `storia_tavolini`, 26 `storia_insegna`.

Si mettono in `foto_OSINT/` (jpg, jpeg o png, con quel nome), poi `python3 tools/gen_osint_photos.py` le riduce e si aggiungono ad `ASSETS`.

## Come usarli
1. Genera per primo il **ritratto di riferimento** e allegalo a ogni prompt con «Allega: ragazzo». Senza riferimento il volto cambia da una foto all'altra e l'indagine non funziona.
2. Controlla ogni foto del ragazzo: **capelli ossigenati con ricrescita, orecchino, neo sempre sulla stessa guancia**. Se il neo manca o è specchiato, rigenera o correggi.
3. Il bomber con il fulmine compare **solo** nella foto di gruppo, nel fotogramma, nel video e appeso alla gruccia. Mai nella foto profilo.
4. Salva in `assets/osint/` con il nome indicato: JPG, 1080 × 1080 per i post, 400 × 400 per gli avatar.
5. Aggiungi ogni file ad `ASSETS` in `game/src/config/assets.config.js`, per esempio `osint_avatar_dax: '../assets/osint/avatar_dax.jpg'`. Poi metti in `CREDITS.md` lo strumento usato e avvisa il gruppo (CLAUDE.md §6.1).

Solo persone inventate e adulte, niente marchi, niente scritte. Restano disegnati apposta tutto ciò che riguarda il 67, la mappa della corsa di Bea e gli avatar di Tavolo sette e Premi Sicurissimi: numeri, animazioni e loghi verrebbero male in foto. Per il disco (`osint_post_record`, `osint_post_s_vinyl`) puoi riusare l'avatar di Vinili e polvere, ma nel reel non girerebbe più.

## Indispensabili

### 1. `riferimento_dax.png`
Ritratto di riferimento: non va nel gioco, si allega a tutti i prompt con il ragazzo.

```text
Studio reference portrait of a fictional 22-year-old Italian man, slim oval face, light olive skin, short messy bleached-blond hair with clearly visible dark brown roots, dark brown eyebrows, brown eyes, clean-shaven, one small dark mole on his right cheek (on the left side of the picture when he faces the camera), one silver hoop earring in his left ear (on the right side of the picture). Front view, head and shoulders, neutral expression, plain grey t-shirt, plain light grey background, soft even light, sharp focus on the mole and the earring. Square 1:1. No text, no logos, no brands, no watermark.
```

### 2. `post_gruppo.jpg`
Foto di gruppo di Giada, la sera del fatto. Chiave: `osint_post_gruppo`. Allega: ragazzo.

```text
Casual smartphone photo, natural skin texture, realistic light. Group photo of four friends squeezed together in a small cosy Italian cocktail bar at night, dark plum walls, wooden shelves full of plain glasses, warm amber pendant lights, all smiling at the camera, taken with on-camera flash. From left to right: a fictional 24-year-old Italian man, short brown hair, full short brown beard, burgundy shirt; a fictional 23-year-old Italian woman, long straight copper-red hair, fair skin with light freckles, green eyes, teal shirt; a fictional 23-year-old Italian woman, brown skin, black hair in a high bun, round black glasses, mustard-yellow sweater; and on the far right a fictional 22-year-old Italian man, slim oval face, light olive skin, short messy bleached-blond hair with clearly visible dark brown roots, dark brown eyebrows, brown eyes, clean-shaven, one small dark mole on his right cheek (on the left side of the picture when he faces the camera), one silver hoop earring in his left ear (on the right side of the picture), wearing an olive green bomber jacket with a yellow lightning bolt patch on the chest over a black t-shirt. His cheek mole, earring and lightning patch are all clearly visible and nothing covers them. Square 1:1. No text, no logos, no brands, no watermark.
```

### 3. `avatar_dax.jpg`
Foto profilo del ragazzo: ALTRI vestiti rispetto alla serata. Chiave: `osint_avatar_dax`. Allega: ragazzo.

```text
Casual smartphone photo, natural skin texture, realistic light. Profile picture of a fictional 22-year-old Italian man, slim oval face, light olive skin, short messy bleached-blond hair with clearly visible dark brown roots, dark brown eyebrows, brown eyes, clean-shaven, one small dark mole on his right cheek (on the left side of the picture when he faces the camera), one silver hoop earring in his left ear (on the right side of the picture), big open smile, wearing a plain burgundy hoodie, no jacket. Outdoor skate park in the late afternoon, blurred blue-grey background. Face fills most of the frame, mole and earring clearly visible. Square 1:1. No text, no logos, no brands, no watermark.
```

### 4. `dax_compleanno.jpg`
Compleanno: è la conferma del passo 6. Chiave: `osint_dax_compleanno`. Allega: ragazzo.

```text
Casual smartphone photo, natural skin texture, realistic light. A fictional 22-year-old Italian man, slim oval face, light olive skin, short messy bleached-blond hair with clearly visible dark brown roots, dark brown eyebrows, brown eyes, clean-shaven, one small dark mole on his right cheek (on the left side of the picture when he faces the camera), one silver hoop earring in his left ear (on the right side of the picture), laughing, wearing a plain white t-shirt, sitting behind a pink and white birthday cake with three lit candles. Home party at night, purple wall, a few yellow balloons. Mole and earring clearly visible. No numbers on the cake or the balloons. Square 1:1. No text, no logos, no brands, no watermark.
```

### 5. `avatar_giada.jpg`
Foto profilo di Giada: la stessa ragazza della foto di gruppo. Chiave: `osint_avatar_giada`. Allega: foto di gruppo.

```text
Casual smartphone photo, natural skin texture, realistic light. Profile picture of a fictional 23-year-old Italian woman, long straight copper-red hair, fair skin with light freckles, green eyes, teal shirt, slight smile, soft window light, pale peach wall behind her. Face fills most of the frame. Square 1:1. No text, no logos, no brands, no watermark.
```

### 6. `avatar_sosia1.jpg`
Sosia 1 (biondo.a.meta): stessi capelli e orecchino, ma niente neo. Chiave: `osint_avatar_sosia1`.

```text
Casual smartphone photo, natural skin texture, realistic light. Profile picture of a fictional 24-year-old Italian man, square face, tanned skin, short bleached-blond hair with dark roots, silver hoop earring in his left ear, no moles or marks on his cheeks, wearing a plain grey hoodie, half smile, mauve wall behind him. He must look like a different person from the reference. Both cheeks clearly visible and clean. Square 1:1. No text, no logos, no brands, no watermark.
```

### 7. `avatar_sosia2.jpg`
Sosia 2 (stella.di.quartiere): bomber simile, ma toppa a stella. Chiave: `osint_avatar_sosia2`.

```text
Casual smartphone photo, natural skin texture, realistic light. Profile picture of a fictional 22-year-old Italian man, tanned skin, short dark hair, dark eyes, no earring, no moles, olive green bomber jacket with a white star patch on the chest, relaxed look, outdoor basketball court on a cloudy day. Star patch and both cheeks clearly visible. Square 1:1. No text, no logos, no brands, no watermark.
```

### 8. `frame.jpg`
Fotogramma del video con il volto (1280 × 720): è l'immagine dei confronti. Chiave: `osint_frame`. Allega: ragazzo.

```text
Frame from a colour CCTV camera mounted high in the corner of a small cosy Italian cocktail bar at night, dark plum walls, wooden shelves full of plain glasses, warm amber pendant lights. Medium close-up of a fictional 22-year-old Italian man, slim oval face, light olive skin, short messy bleached-blond hair with clearly visible dark brown roots, dark brown eyebrows, brown eyes, clean-shaven, one small dark mole on his right cheek (on the left side of the picture when he faces the camera), one silver hoop earring in his left ear (on the right side of the picture), wearing an olive green bomber jacket with a yellow lightning bolt patch on the chest over a black t-shirt, turning his face towards the camera. Broken glass on the counter behind him. Slight noise and compression, but the mole, the earring and the patch are clearly readable. Landscape 16:9. No on-screen text, no timestamp, no logos.
```

## Consigliato: il video

### 9. `cctv.mp4`
Video della telecamera: 8–12 s, 1280 × 720, H.264, senza audio, sotto i 4 MB. Chiave: `osint_cctv`. Allega: ragazzo; `frame.jpg` come ultima immagine, se lo strumento lo permette.

```text
Fixed high-angle colour CCTV shot of a small cosy Italian cocktail bar at night, dark plum walls, wooden shelves full of plain glasses, warm amber pendant lights, nobody else in the room. A fictional 22-year-old Italian man, slim oval face, light olive skin, short messy bleached-blond hair with clearly visible dark brown roots, dark brown eyebrows, brown eyes, clean-shaven, one small dark mole on his right cheek (on the left side of the picture when he faces the camera), one silver hoop earring in his left ear (on the right side of the picture), wearing an olive green bomber jacket with a yellow lightning bolt patch, walks in, climbs on the counter, pushes a shelf of glasses that falls and breaks on the floor, pulls down a pink neon sign shaped like a sundial, jumps down, then turns and looks towards the camera so that his mole, earring and patch are clearly visible, and runs out. Static camera, no cuts, no zoom, no flashing lights, nobody is hurt. 10 seconds, 16:9. No text, no timestamp, no logos.
```

## Facoltative: profilo del ragazzo e di Giada

### 10. `post_gig.jpg`
Il ragazzo a un concerto, vestito in un altro modo ancora. Chiave: `osint_post_gig`. Allega: ragazzo.

```text
Casual smartphone photo, natural skin texture, realistic light. Selfie of a fictional 22-year-old Italian man, slim oval face, light olive skin, short messy bleached-blond hair with clearly visible dark brown roots, dark brown eyebrows, brown eyes, clean-shaven, one small dark mole on his right cheek (on the left side of the picture when he faces the camera), one silver hoop earring in his left ear (on the right side of the picture), wearing a blue denim jacket over a plain yellow t-shirt, in the front row of a small indoor concert, pink and yellow stage lights, blurred crowd. Mole and earring clearly visible. Square 1:1. No text, no logos, no brands, no watermark.
```

### 11. `post_jacket.jpg`
Il bomber appeso: è l'indizio in più sul suo profilo. Chiave: `osint_post_jacket`. Allega: foto di gruppo, per la giacca.

```text
Casual smartphone photo, natural skin texture, realistic light. An olive green bomber jacket on a wire hanger against a beige wall, with a round dark patch with a yellow lightning bolt sewn on the chest, slightly uneven hand stitching. No people. Square 1:1. No text, no logos, no brands, no watermark.
```

### 12. `post_skate.jpg`
Skateboard sulla rampa. Chiave: `osint_post_skate`.

```text
Casual smartphone photo, natural skin texture, realistic light. A red skateboard in mid-air above a concrete ramp, blue sky, motion blur. No people visible. Square 1:1. No text, no logos, no brands, no watermark.
```

### 13. `post_night.jpg`
La città di notte. Chiave: `osint_post_night`.

```text
Casual smartphone photo, natural skin texture, realistic light. Empty street of a southern Italian town at two in the morning, a few lit windows, full moon, wet asphalt. No people. Square 1:1. No text, no logos, no brands, no watermark.
```

### 14. `post_sea.jpg`
Tramonto sul mare di Giada. Chiave: `osint_post_sea`.

```text
Casual smartphone photo, natural skin texture, realistic light. Orange sunset over a calm sea in August, seen from the water's edge. No people. Square 1:1. No text, no logos, no brands, no watermark.
```

### 15. `post_plate.jpg`
Il piatto vuoto di Giada. Chiave: `osint_post_plate`.

```text
Casual smartphone photo, natural skin texture, realistic light. Top view of an empty white plate with a few smears of tomato sauce, fork and knife beside it, wooden table. Square 1:1. No text, no logos, no brands, no watermark.
```

## Facoltative: il bar e i clienti

### 16. `post_open.jpg`
Il bar chiuso il giorno dopo (si vede anche nella prima scheda del tutorial). Chiave: `osint_post_open`.

```text
Casual smartphone photo, natural skin texture, realistic light. Closed grey metal shutter of a small bar in the morning, broken glass swept into a pile on the pavement. No people, no signs. Square 1:1. No text, no logos, no brands, no watermark.
```

### 17. `post_selfie.jpg`
Marti con il sosia dalla toppa a stella. Chiave: `osint_post_selfie`. Allega: foto di gruppo e sosia 2.

```text
Casual smartphone photo, natural skin texture, realistic light. Selfie of two friends in a small cosy Italian cocktail bar at night, dark plum walls, wooden shelves full of plain glasses, warm amber pendant lights: a fictional 23-year-old Italian woman, brown skin, black hair in a high bun, round black glasses, mustard-yellow sweater; and a fictional 22-year-old Italian man, tanned skin, short dark hair, dark eyes, no earring, no moles, olive green bomber jacket with a white star patch on the chest. He points at the star patch. Square 1:1. No text, no logos, no brands, no watermark.
```

### 18. `post_old.jpg`
Una settimana prima: Leo con il sosia biondo. Chiave: `osint_post_old`. Allega: foto di gruppo e sosia 1.

```text
Casual smartphone photo, natural skin texture, realistic light. Two friends at a table in a small cosy Italian cocktail bar at night, dark plum walls, wooden shelves full of plain glasses, warm amber pendant lights: a fictional 24-year-old Italian man, square face, tanned skin, short bleached-blond hair with dark roots, silver hoop earring in his left ear, no moles or marks on his cheeks, wearing a plain grey hoodie; and a fictional 24-year-old Italian man, short brown hair, full short brown beard, burgundy shirt. Square 1:1. No text, no logos, no brands, no watermark.
```

### 19. `post_cocktail.jpg`
Il cocktail di Leo. Chiave: `osint_post_cocktail`.

```text
Casual smartphone photo, natural skin texture, realistic light. An orange cocktail with a slice of orange on the wooden counter of a small cosy Italian cocktail bar at night, dark plum walls, wooden shelves full of plain glasses, warm amber pendant lights. No people. Square 1:1. No text, no logos, no brands, no watermark.
```

### 20. `post_band.jpg`
La serata di musica. Chiave: `osint_post_band`.

```text
Casual smartphone photo, natural skin texture, realistic light. An acoustic guitar on a stand and a microphone on a tiny stage in a small cosy Italian cocktail bar at night, dark plum walls, wooden shelves full of plain glasses, warm amber pendant lights, purple spotlights. No people. Square 1:1. No text, no logos, no brands, no watermark.
```

### 21. `post_counter.jpg`
Il bancone prima della serata. Chiave: `osint_post_counter`.

```text
Casual smartphone photo, natural skin texture, realistic light. Polished wooden counter of a small cosy Italian cocktail bar at night, dark plum walls, wooden shelves full of plain glasses, warm amber pendant lights, a tidy row of clean glasses, nobody there yet. Square 1:1. No text, no logos, no brands, no watermark.
```

### 22. `post_coffee.jpg`
Caffè in una mattina di pioggia. Chiave: `osint_post_coffee`.

```text
Casual smartphone photo, natural skin texture, realistic light. A steaming white cup of coffee on a wooden bar table, rain on the window behind. Square 1:1. No text, no logos, no brands, no watermark.
```

### 23. `post_tables.jpg`
I nuovi tavolini. Chiave: `osint_post_tables`.

```text
Casual smartphone photo, natural skin texture, realistic light. New small round wooden tables with teal metal chairs outside a bar, sunny late afternoon. No people. Square 1:1. No text, no logos, no brands, no watermark.
```

### 24. `storia_musica.jpg`
Storia delle 22:30. Chiave: `osint_post_s_music`.

```text
Casual smartphone photo, natural skin texture, realistic light. Hands playing an acoustic guitar under purple light in a small cosy Italian cocktail bar at night, dark plum walls, wooden shelves full of plain glasses, warm amber pendant lights, crowd as dark silhouettes. No recognisable faces. Vertical 4:5. No text, no logos, no brands, no watermark.
```

### 25. `storia_tavolini.jpg`
Storia delle 23:02. Chiave: `osint_post_s_crowd`.

```text
Casual smartphone photo, natural skin texture, realistic light. Crowded tables in a small cosy Italian cocktail bar at night, dark plum walls, wooden shelves full of plain glasses, warm amber pendant lights, people seen from behind, blurred, no recognisable faces, nobody with blond hair. Vertical 4:5. No text, no logos, no brands, no watermark.
```

### 26. `storia_insegna.jpg`
Storia delle 23:30: l'insegna. Chiave: `osint_post_s_sign`.

```text
Casual smartphone photo, natural skin texture, realistic light. A pink neon sign shaped like a rising sun over a sundial, glowing on a dark plum wall. No letters or numbers. Vertical 4:5. No text, no logos, no brands, no watermark.
```

### 27. `avatar_bar.jpg`
Logo del bar. Chiave: `osint_avatar_bar`.

```text
Flat minimal logo: a yellow sundial shaped like a rising sun on a dark plum background, centred, thick rounded lines. Square 1:1. No text, no logos, no brands, no watermark.
```

## Facoltative: gli altri account

### 28. `avatar_leo.jpg`
Leo. Chiave: `osint_avatar_leo`. Allega: foto di gruppo.

```text
Casual smartphone photo, natural skin texture, realistic light. Profile picture of a fictional 24-year-old Italian man, short brown hair, full short brown beard, burgundy shirt, light grey wall. Square 1:1. No text, no logos, no brands, no watermark.
```

### 29. `avatar_marti.jpg`
Marti. Chiave: `osint_avatar_marti`. Allega: foto di gruppo.

```text
Casual smartphone photo, natural skin texture, realistic light. Profile picture of a fictional 23-year-old Italian woman, brown skin, black hair in a high bun, round black glasses, mustard-yellow sweater, looking away, green wall. Square 1:1. No text, no logos, no brands, no watermark.
```

### 30. `avatar_aunt.jpg`
Zia Pinuccia. Chiave: `osint_avatar_aunt`.

```text
Casual smartphone photo, natural skin texture, realistic light. Profile picture, slightly crooked framing, of a fictional 68-year-old Italian woman, short grey hair, glasses, purple cardigan, warm smile, pink kitchen wall. Square 1:1. No text, no logos, no brands, no watermark.
```

### 31. `avatar_run.jpg`
Bea, che corre. Chiave: `osint_avatar_run`.

```text
Casual smartphone photo, natural skin texture, realistic light. Profile picture of a fictional 35-year-old Italian woman, brown ponytail, plain orange running top, park in the morning. Square 1:1. No text, no logos, no brands, no watermark.
```

### 32. `avatar_prof.jpg`
Prof. Tramonto. Chiave: `osint_avatar_prof`.

```text
Casual smartphone photo, natural skin texture, realistic light. Profile picture of a fictional 58-year-old Italian man, grey hair, short grey beard, dark blue jacket, orange sunset behind him. Square 1:1. No text, no logos, no brands, no watermark.
```

### 33. `avatar_clay.jpg`
Ceramica storta. Chiave: `osint_avatar_clay`.

```text
Casual smartphone photo, natural skin texture, realistic light. A handmade teal ceramic cup, visibly crooked, on a beige background. Square 1:1. No text, no logos, no brands, no watermark.
```

### 34. `avatar_vinyl.jpg`
Vinili e polvere. Chiave: `osint_avatar_vinyl`.

```text
Casual smartphone photo, natural skin texture, realistic light. A black vinyl record with a blank yellow label on a red background, top view. Square 1:1. No text, no logos, no brands, no watermark.
```

### 35. `avatar_cat.jpg`
Gatto in affitto. Chiave: `osint_avatar_cat`.

```text
Casual smartphone photo, natural skin texture, realistic light. An orange cat staring at the camera with a very serious face, mint green wall. Square 1:1. No text, no logos, no brands, no watermark.
```

### 36. `post_gatto.jpg`
Post, reel e storia del gatto (stessa foto: aggiungi anche la chiave `osint_post_s_cat`). Chiave: `osint_post_meow`. Allega: avatar del gatto.

```text
Casual smartphone photo, natural skin texture, realistic light. The same orange cat lying on its back in the middle of a sofa, taking all the space, head tilted, tenant who refuses to leave. Square 1:1. No text, no logos, no brands, no watermark.
```

### 37. `post_buongiorno.jpg`
Il BUONGIORNISSIMO di zia Pinuccia (vale anche per `osint_post_s_aunt`). Chiave: `osint_post_morning`.

```text
Kitsch good-morning greeting picture: a steaming cup of coffee surrounded by red roses, sparkles and a huge rising sun, oversaturated pink and gold, early-2000s chain-message style. Square 1:1. No text, no logos, no brands, no watermark.
```

### 38. `post_premio.jpg`
La finta pubblicità. Chiave: `osint_post_ad`.

```text
Tacky online advert picture: a huge shiny red gift box with a white bow, golden rays and confetti, cheap and suspicious look. Square 1:1. No text, no logos, no brands, no watermark.
```

### 39. `post_tazza.jpg`
La tazza in pendenza. Chiave: `osint_post_crooked`. Allega: avatar di Ceramica storta.

```text
Casual smartphone photo, natural skin texture, realistic light. A handmade teal cup so crooked that the coffee is about to spill, on a wooden shelf. Square 1:1. No text, no logos, no brands, no watermark.
```

### 40. `post_tramonto.jpg`
Il tramonto numero 404. Chiave: `osint_post_sunset`.

```text
Casual smartphone photo, natural skin texture, realistic light. Purple and orange sunset behind layered mountains. No people. Square 1:1. No text, no logos, no brands, no watermark.
```
