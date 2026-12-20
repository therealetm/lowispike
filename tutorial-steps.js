/* tutorial-steps.js: THE one data file of the replayable tutorial (Oct 19 2026, Emmanuel: "There should be a tutorial button
   ... our companion takes you through everything from the beginning, as if you were new ... with every new update, the tutorial
   also needs to be updated"). tutorial.js only plays what is written here; nothing about the tour's content lives anywhere else.

   KEEP IT CURRENT (TUTORIAL.md, AGENTS.md, RELEASE.md):
   - Every release's news.json carries "tutorial": "<step id>" (that step explains it; update its text when the feature changed)
     or "tutorial": {"none": "why no step is needed"}. scripts/bump-build.cjs refuses a release without it.
   - Every Home ring control (home-orbit-v2.js ORDER) and every Settings row (home-settings-sleep-v2.js pageGroups + MORE) is in
     some step's `covers` or in NO_TUTORIAL with a reason. tests/tutorial-steps.test.cjs fails otherwise.
   - When you change a step, bump VERSION.
   - Every gesture the app answers to (tap, hold, drag, pinch, double or triple tap, swipe, push) is in GESTURES below, and every
     GESTURES entry is in some step's `teaches`. tests/tutorial-gestures.test.cjs scans the app's code for gesture handlers and
     fails when a file with one is neither in GESTURES nor in GESTURE_EXEMPT with a reason (Oct 21 2026, Emmanuel: "So many
     gestures are not even explained in the tutorial ... Pinch, click, long click, press, all this stuff, how are people supposed
     to know? Needs to be in the tutorial.").

   Step fields:
     id       unique, lower-case
     area     steps of one area are skipped together by "Skip" (Skip all ends the tour)
     target   CSS selectors tried in order; the first one that is on screen gets the spotlight. No target: a centred card.
     when     optional condition name, evaluated by tutorial.js (claimReady: no own companion AND LowiBirthCompanion.claim exists)
     action   optional: 'claim' opens the claim-your-own-companion step (built by the own-companion task, not here)
     covers   feature ids this step explains (ring controls, Settings rows, other features)
     teaches  GESTURES ids this step teaches
     where    the section the step is shown in: 'home' (default), 'community' or 'scan'. tutorial.js takes the user there.
     rm       optional Community top tab for the step: 'room', 'chat', 'create' or 'aff'
     tryIt    { how, anywhere? }: the user does the gesture instead of only reading about it. how is tap, hold, drag, pinch,
              double, triple or swipe; anywhere: the gesture counts anywhere on screen, not only on the target. Touches go
              through the dimmed screen on these steps. If the gesture opened something, the tour waits and moves on once it
              is closed; otherwise it moves on by itself. Next still skips it.
     practice { how, look }: the gesture can't safely be done on the real control in that moment (it would change data,
              ask for the mic, or the place isn't on screen), so the card gets a practice pad: a small look-alike (look) the
              user does the gesture on (how: tap, hold, touch, double, drag, swipe or pinch). Nothing in the app changes.
              Touches do NOT go through the dimmed screen. Same timing as tryIt in hands-free mode.
     later    'tap' | 'hold' | 'double' | 'drag' | 'swipe' | 'pinch': the card describes something the user does after the
              tour (inside a world, Scan, a chat, when they eat...). Its text must say so in every language (LATER_MARK:
              After the tour / Nach der Tour / Después del recorrido) and the card plays a small animation of that motion.
     info     a reason, for a card whose words mention a gesture but don't ask for one now (tests/tutorial-doable.test.cjs).
              Every card that asks for a gesture is tryIt, practice or later (item 38).
     title / text / cta   { en, de, es }; {name} is the companion's name */
(function (root) {
    'use strict';
    const VERSION = 59;  /* 59: Dec 11 2026, redesign Phases 2-5 (redesign-p2.js): the home step names the swipe down to the widgets. 58: Dec 11 2026, redesign Phase 1 (redesign-p1.js): the home step names the talk bar and the camera. 57: Dec 9 2026 (d), shop-week describes the rebuilt cooking game (slice, stir, flip with a finger) and its short video (cook-game.js); voice re-recorded. 56: Dec 9 2026 (c), the Settings card names Profile, the last word of Community's top row (the round profile button is gone); 55: Dec 9 2026 (b), Gap is Intermittent fasting (gap, new-meal-curve, new-meal-speaker reworded; voice re-recorded). 54: Dec 9 2026, new-misty-tabs describes her rebuilt page (no tabs; her things, garden, look, today). 53: Dec 10 2026, the tour matches the app again: gap and day open their real pages (the tour stopped on card 3), mirror is the Workout Lab on one tap, community names the tabs, studio points at its Home bubble, settings open from Community's profile button, and the last card is her home ('home', where the aquarium is live) or the plain ending ('done'); voice re-recorded. 52: Dec 6 2026, hello names the stream ride (a tap on the companion on the stream Home). 51: Nov 30 2026, new-tree-of-life names the Friends tree and the companion reading the last words; community: a tap opens its bubbles. 50: Nov 29 2026, new-tree-of-life (family tree and last words). 49: Nov 28 2026, fuel names the receipt and the spending. 48: Nov 28 2026, fuel + shop-week describe the kitchen game. 47: Nov 25 2026, hello names the talk button, community names the billiards and the cross-platform For You, new base card studio, new-humans updated. 46: Nov 24 2026, fuel + shop-week describe the Grocery Run game. 45: Nov 5 2026, new-misty-tabs (Misty's card: Today / History / {name}) and the hello card names the card's new content. 44: Nov 5 2026, every card's words rewritten as whole spoken sentences in EN/DE/ES (owner: the voice read fragments and
       sounded broken, as if words were missing), voice re-recorded; plus the Mirror mode card from the Move lane */
    /* 43: Nov 5 2026, new-people points at Ranking (Members, the round button there, opens People; the Community heading is gone, the round profile button at the end of the tabs opens Settings); 42: Nov 5 2026, new-look-weather in part 'new' (App theme lives inside Look, time of day & weather; Dark for everyone) and the settings card names the look row; 41: Nov 5 2026, new-cart-total in part 'new' (Cart: real quantities and the whole total, I'll buy it / Someone else pays, Give a hand asks for the cart total, never €5; Plan my week says plainly when the budget is too small); 40: Nov 5 2026, new-my-day in part 'new' (My day: a Today card and short lists; a photo with no food offers Retake photo); 39: Nov 5 2026, new-still-galaxy in part 'new' (Settings > Still galaxy); 38: Nov 5 2026, the complete new tutorial (Emmanuel: "a complete new one that is up to date with our version"): Scan with photo, barcode, Log as eaten and Add to cart; Water / Move / Sleep in one card; Shopping with its three doors and Supermarkt with Plan my week; Settings from the Community name (the hold on the bubble does nothing since Oct 29); flying out into the galaxy on the last card. Old step ids water / move / sleep land on day (MOVED). 37: Oct 28 2026, 22:54, Gap blooms Letzte / Erste Mahlzeit (the old Essenspause window is not what a tap opens); 36: Oct 28 2026, new-humans now says the chat is people only too (bot posts live in For You); 35: Oct 27 2026, new-day-recap in part 'new' (Day recap from the companion card and My day: the day read back, care sent, one journal line; shows after the evening catch-up Save); 34: Oct 26 2026, new-evening-catchup in part 'new' (Catch up on today: the evening bubble checklist, first row in Settings); 33: Oct 26 2026, new-quick-tour in part 'new' (the 45-second video tour, Settings row after Tutorial); 32: Oct 26 2026, new-cart-ask in part 'new' (Someone else pays: the whole Cart as a Give a hand basket); 31: Oct 26 2026, new-mic-dictation in part 'new' (a small mic in text fields: speak instead of typing; Home Screen app on iPhone uses the keyboard's mic); 30: Oct 26 2026, new-cook-tabs (Cook opens on Kitchen, the first tab; hold a Cook tab to move it) and new-kitchen no longer says next to Swipe; 29: Oct 26 2026, new-scan-why in part 'new' (the scanner card's curve, How often and Why?); 28: Oct 26 2026, new-kitchen rewritten (Kitchen is a game in Cook next to Shuffle and Swipe) and new-give-hand opens Shop on Seller Zone (Kitchen left Shop); 27: Oct 25 2026, new-give-hand in part 'new' (Give a hand is its own Shop tab next to Kitchen); 26: Oct 25 2026, the short base tour (11 cards, auto demo, What's New never in the base tour); 25: Oct 24 2026, new-meal-curve in part 'new' (Gap: After your meal, five phases and how to lower the spike); 24: Oct 24 2026, Circles removed (new-rooms step gone, cm-name says People; Emmanuel: "nuke Circle ... we just have one chat"); 23: Oct 24 2026, Water card names Size (the bottle size picker), cup is a glass in English; 22: Oct 24 2026, new-kitchen in part 'new' (Shop > Kitchen: at home + shopping cart); 21: Oct 24 2026, new-voice-speed in part 'new' (the 1× / 1.5× / 2× speed pill next to Pause); 20: Oct 24 2026, Hold Scan card (every bubble at once) replaces the Two fingers card, plus new-scan-hold in part 'new'; 19: Oct 23 2026, part 'new' (the newest features, the What's New mini tour plays these); 18: Oct 23 2026, Gap reads h:mm and Log meal is Meal or Snack with a Today list; 17: Oct 23 2026, Water by sips / cup / bottle, hold = take the last one back; 16: Oct 23 2026, the pinch-into-the-galaxy card is gone (no pinch shortcut between Home and Community); 15: Oct 23 2026, Inside Scan says you can type a food name; 14: Oct 22 2026, Mirror mode card right after the basic gestures */
    const AREAS = ['you', 'home', 'food', 'shop', 'play', 'companion', 'together', 'settings', 'extras', 'new', 'end'];
    const STEPS = [
        /* ---------- the base tour (Oct 25 2026, Emmanuel: "far too long ... only the essentials, at most 12 steps"). One card per
           place, one short sentence each. demo: the brown finger (tutorial-demo.js) taps or holds the REAL bubble (g), then the tour
           opens the real place read-only (open: a route in tutorial.js OPEN, or 'scan-demo' = the mocked Scan screen, never the
           camera) and moves on by itself when the voice and the demo are done. No Try it now, no practice, no "After the tour".
           New features never go here: they go into part 'new' (What's New), which the base tour does NOT play.
           tests/tutorial-short.test.cjs fails when the base tour grows past MAX_BASE. ---------- */
        {
            /* HOOK (claim-your-own-companion): OFF until the own-companion task ships LowiBirthCompanion.claim(opts).
               tutorial.js only plans this step when that function exists (ctx.claimReady), so the tour never depends on it. */
            id: 'claim', area: 'you', when: 'claimReady', hook: 'own-companion-claim', action: 'claim', target: null, covers: ['companion-claim'], info: 'the claim form opens right on this card; ‘type’ is the personality type',
            title: { en: 'Make me yours', de: 'Mach mich zu deinem Begleiter', es: 'Hazme tuyo' },
            text: {
                en: 'Tell me your birthday, and I become your very own companion.',
                de: 'Sag mir deinen Geburtstag, dann werde ich dein ganz eigener Begleiter.',
                es: 'Dime tu cumpleaños y me convierto en tu propio compañero.'
            },
            cta: { en: 'Let’s do it', de: 'Los geht’s', es: '¡Vamos!' }
        },
        {
            /* Nov 5 2026 (new tutorial, Emmanuel: "a complete new one that is up to date with our version"): the base tour follows a
               day: who Misty is, scanning food, meal times, the small daily bubbles, shopping, Community, Settings, then flying. */
            id: 'hello', area: 'you', target: ['[data-home-misty]', '#spBubble'], demo: { g: 'hold', open: 'misty-card' },
            covers: ['companion', 'misty', 'companion-card', 'energy', 'mood', 'energy-peak', 'welcome-energy', 'forms', 'evolution', 'care-room', 'cell-room', 'rename', 'aura'],
            teaches: ['misty-hold'],
            title: { en: 'Hi, I’m {name}', de: 'Hi, ich bin {name}', es: 'Hola, soy {name}' },
            text: {
                /* Nov 25 2026: the card's top button opens the chat with the companion (lowi-ask.js); no {name} in the words, so the
                   recorded voice never says another person's companion name */
                /* 10 Dec 2026: "Tap me, and we ride the stream" left this card. In her aquarium a tap on her is a pet and the ride
                   starts with a hold on the water (jelly-home.js); the last card ('home') says so where it is true, and the plain
                   last card ('done') keeps the tap for Homes without the 3D world. The hold on her bubble still opens her card. */
                en: 'I’m your companion. Hold me, and my card opens. It has a talk button to ask me about food, and it shows your day, my level and the world.',
                de: 'Ich bin dein Begleiter. Halt mich gedrückt, dann öffnet sich meine Karte. Dort fragst du mich übers Essen und siehst deinen Tag, mein Level und die Welt.',
                es: 'Soy tu compañero. Mantenme pulsado y se abre mi tarjeta. Ahí me preguntas lo que quieras sobre comida y ves tu día, mi nivel y el mundo.'
            }
        },
        {
            /* Scan in the tour NEVER calls the camera (no iOS permission prompt): 'scan-demo' is a mocked Scan screen with a sample
               photo; the finger presses its shutter and a verdict marked Demo appears. The camera is asked at the first REAL scan.
               Nov 5 2026: food photo AND packaged product (barcode) in one card, and what comes after the verdict: the verdict card
               has "Log as eaten" and "Add to cart" (shop-scan.js T.ate / T.add). */
            id: 'scan', area: 'food', target: ['#whHud .o8-scan'], demo: { g: 'tap', open: 'scan-demo' }, sayTitle: { es: false },
            covers: ['scan', 'barcode', 'deep-analyze', 'fix-food', 'snap-food', 'photo-checks', 'log-meal'], teaches: ['scan-tap', 'scan-buttons'],
            title: { en: 'Scan', de: 'Scannen', es: 'Escanear' },
            text: {
                en: 'Tap Scan and point the camera at your meal or at a product. I show you how big the spike is. Then you log it as eaten or put it in your cart.',
                de: 'Tipp auf Scannen und richte die Kamera auf dein Essen oder auf ein Produkt. Ich zeige dir, wie groß der Spike ist. Dann trägst du es als gegessen ein oder legst es in den Korb.',
                es: 'Toca Escanear y apunta la cámara a tu comida o a un producto. Te digo cuánto te sube el azúcar. Luego lo anotas como comido o lo pones en el carrito.'
            }
        },
        {
            /* Oct 28 2026, 22:54 (Emmanuel: "They're supposed to be bubbles ... nuke that window"): a tap blooms Letzte / Erste Mahlzeit */
            /* 10 Dec 2026: since 4 Dec a tap opens the Meal gap page (no bloom). The demo still asked for the bloom, the page opened
               instead, the tour took it for someone else's window, hid, and never moved on: the first-time tour stopped here, on
               card 3 (seen in Chromium). The demo now opens that page as its own stage ('gap-view') and closes it again. */
            id: 'gap', area: 'home', target: ['#spFast'], demo: { g: 'tap', open: 'gap-view' }, covers: ['home-ring', 'gap', 'fasting'], teaches: ['gap-tap'],
            /* 9 Dec 2026: Gap is Intermittent fasting (fast-door.js): start, timer, goal, end, history on one page */
            title: { en: 'Intermittent fasting', de: 'Intervallfasten', es: 'Ayuno intermitente' },
            text: {
                en: 'Tap the timer when you finish eating and pick when you last ate. Your fast starts. When you eat again, pick that time.',
                de: 'Tipp auf den Timer, wenn du fertig gegessen hast, und wähl, wann du zuletzt gegessen hast. Dein Fasten startet. Wenn du wieder isst, wähl diese Zeit.',
                es: 'Toca el temporizador al terminar de comer y elige cuándo comiste. Tu ayuno empieza. Cuando vuelvas a comer, elige esa hora.'
            }
        },
        {
            /* Nov 5 2026 (new tutorial): Water, Move and Sleep are one card. All three are a tap and a pick (home-blooms-v2.js,
               home-settings-sleep-v2.js); the finger shows it on Water. The old ids water / move / sleep land here (MOVED). */
            /* 10 Dec 2026: each of the three opens its own page since 4 Dec (water-door.js, the gym, sleep-door.js); the demo opens the
               real Water page ('water-page'), not the old bloom, and the words name what each page asks for */
            id: 'day', area: 'home', target: ['#whHud .wh-water'], demo: { g: 'tap', open: 'water-page' },
            covers: ['water', 'hydration', 'move', 'move-page', 'workouts-page', 'sleep'], teaches: ['water-tap', 'move-tap', 'sleep-tap'],
            title: { en: 'Water, Move and Sleep', de: 'Wasser, Bewegung und Schlaf', es: 'Agua, Movimiento y Sueño' },
            text: {
                en: 'Tap Water to log 10 sips, a glass or a bottle. Tap Move to pick Casual, Steady or Epic steps. Tap Sleep before bed to start sleep mode.',
                de: 'Tipp auf Wasser für 10 Sips, ein Glas oder eine Flasche. Tipp auf Bewegung und wähl deine Schritte, von Locker bis Episch. Vor dem Schlafen tippst du auf Schlaf und startest den Schlafmodus.',
                es: 'Toca Agua para anotar 10 sorbos, un vaso o una botella. Toca Movimiento y elige Tranquilo, Constante o Épico para tus pasos. Antes de dormir, toca Sueño e inicia el modo de sueño.'
            }
        },
        {
            /* Nov 5 2026 (owner: the tour never said that holding Move opens Mirror mode, the camera workout, "the most impressive part").
               The real way in, checked in the code: hold Move on Home (home-blooms-v2.js hold -> LowiMoveBubble.page) = the Move page,
               Mirror mode is its first card (mirror-move.js hero), workouts below it. The finger holds the real Move bubble, then the
               tour opens the real Move page read-only and goes back Home. */
            /* 10 Dec 2026: one tap opens the gym since 1 Dec (the hold is gone, a slow press is a tap); the page is the Workout Lab
               (door-live.js), its machines start a workout and Mirror is the first (gym-room.js). The finger taps. */
            id: 'mirror', area: 'home', target: ['#whHud .wh-move'], demo: { g: 'tap', open: 'move-page' },
            covers: ['mirror-mode', 'workout-lab'], teaches: ['move-tap'],
            title: { en: 'Workout Lab', de: 'Workout Lab', es: 'Workout Lab' },
            text: {
                en: 'Tap Move to open your Workout Lab. Tap a machine to start a workout. Mirror is the first one. You copy the moves with your camera, and your coach counts with you.',
                de: 'Tipp auf Bewegung, dann öffnet sich dein Workout Lab. Tipp auf ein Gerät und dein Training startet. Der Spiegel ist das erste. Du machst die Bewegungen vor der Kamera nach, und dein Coach zählt mit.',
                es: 'Toca Movimiento y se abre tu Workout Lab. Toca una máquina para empezar un entreno. El Espejo es la primera. Copias los movimientos con la cámara y tu coach cuenta contigo.'
            }
        },
        {
            /* Oct 28 2026 food plan: this bubble is Einkaufen. Nov 5 2026 (Phase B item 3): a tap blooms three doors with their purpose
               lines (store-picks.js doors()): Supermarkt (Einkauf & Wochenplan), Seller Zone (Fertige Snacks), Hilf mit (Mitbezahlen). */
            id: 'fuel', area: 'shop', target: ['#whHud .wh-meals'], demo: { g: 'tap', open: 'kitchen' }, covers: ['fuel', 'shop', 'seller-zone', 'give-hand'], teaches: ['fuel-tap'],
            title: { en: 'Shopping', de: 'Einkaufen', es: 'Compras' },
            text: {
                /* 24 Nov 2026: the cart bubble opens the Grocery Run game (grocery-run.js); the old Supermarket, Seller Zone and Baskets are gone */
                /* 28 Nov 2026: the cart bubble opens the kitchen game (fridge-kitchen.js) */
                en: 'Tap Shopping to open your kitchen. Add a photo of your receipt, and your food goes onto the shelves with its price. You see what you spend each week, month and year.',
                de: 'Tipp auf Einkaufen, dann öffnet sich deine Küche. Füg ein Foto vom Kassenbon hinzu, dann kommt dein Essen mit Preis in die Regale. Du siehst, was du pro Woche, Monat und Jahr ausgibst.',
                es: 'Toca Compras y se abre tu cocina. Añade una foto del ticket y tu comida va a los estantes con su precio. Ves lo que gastas cada semana, mes y año.'
            }
        },
        {
            /* Nov 5 2026 (new tutorial): inside Supermarkt. + on a product row puts it in the Cart (quick-add-core.js); Meine Woche
               planen (Phase B: the old Zu Hause tab) plans dinners, a budget and a shopping list. Opens Shop read-only on that tab. */
            id: 'shop-week', area: 'shop', target: ['#whHud .wh-meals'], demo: { g: 'tap', open: 'kitchen' }, covers: ['quick-add', 'week-shop', 'cart'], teaches: ['fuel-tap'],
            /* 9 Dec 2026 (d): Cook opens the cooking game (cook-game.js): one gesture per step, then a short video of the dish */
            title: { en: 'Used up and cooking', de: 'Aufgebraucht und kochen', es: 'Se acabó y a cocinar' },
            text: {
                en: 'Something used up? Throw it in the bin and it goes on your shopping list. Tap Cook to slice, stir and flip with your finger, then share a short video of your dish.',
                de: 'Etwas aufgebraucht? Wirf es in den Müll, dann kommt es auf deine Einkaufsliste. Tipp auf Kochen, schneide, rühre und wende mit dem Finger, und teil dann ein kurzes Video von deinem Gericht.',
                es: '¿Se acabó algo? Tíralo a la basura y pasa a tu lista de la compra. Toca Cocinar para cortar, remover y dar la vuelta con el dedo, y luego comparte un vídeo corto de tu plato.'
            }
        },
        {
            id: 'community', area: 'together', target: ['#whHud .o8-settings'], demo: { g: 'tap', open: 'community-tab' },
            covers: ['community', 'community-tabs', 'person-card', 'community-post', 'community-chat', 'voice-message', 'photo-message', 'community-tab-order', 'community-energy'],
            teaches: ['community-tap', 'cm-tabs'],
            title: { en: 'Community', de: 'Community', es: 'Comunidad' },
            text: {
                /* Nov 25 2026: the billiards table (Circle tab; the word stays off cards, tests/one-chat-no-circles.test.cjs) and the cross-platform For You */
                /* 10 Dec 2026: since 1 Dec Community's places are one row of tabs at its top (no bubbles to pick from) */
                en: 'Tap Community and pick a tab at the top. Chat with everyone, play billiards with their companions, or watch food videos from TikTok, YouTube and Instagram in For You.',
                de: 'Tipp auf Community und wähl oben einen Tab. Chatte mit allen, spiel Billard mit ihren Begleitern, oder schau in Für dich Essensvideos von TikTok, YouTube und Instagram.',
                es: 'Toca Comunidad y elige una pestaña arriba. Chatea con todos, juega al billar con sus compañeros, o mira en Para ti vídeos de comida de TikTok, YouTube e Instagram.'
            }
        },
        {
            /* Nov 25 2026 (Emmanuel: "update the tutorial ... so everyone can ... understand the full app now"): the Studio, opened from
               For You's Create circle (index.html fyToolsHTML, studio/); its video machine cuts a clip into short videos and writes their
               text on screen (studio-ai captions, every signed-in person since Nov 25 2026). The finger shows the tap on For You's Create
               circle (the demo never clicks); the tour never opens the Studio itself. */
            /* 10 Dec 2026: the Studio opens from its own Home bubble, the clapperboard in the old joystick slot (4 Dec,
               home-orbit-v2.js .o8-studio); For You has no Create circle any more, so the old card pointed at nothing. The finger
               taps the bubble; the tour never leaves the app for the Studio page. Its chat is the interface (studio/chat.js, 10 Dec). */
            id: 'studio', area: 'together', target: ['#whHud .o8-studio'], demo: { g: 'tap', open: null },
            covers: ['studio', 'video-machine', 'video-words', 'joy', 'studio-chat'], teaches: ['studio-tap'],
            title: { en: 'Studio', de: 'Studio', es: 'Studio' },
            text: {
                en: 'Tap the clapperboard to open the Studio. Add a video and tell the chat what to write on it. You get short videos with text on screen, ready to save and post.',
                de: 'Tipp auf die Filmklappe, dann öffnet sich das Studio. Lad ein Video hoch und sag dem Chat, was draufstehen soll. Du bekommst kurze Videos mit Text, fertig zum Speichern und Posten.',
                es: 'Toca la claqueta para abrir el Studio. Sube un vídeo y dile al chat qué texto ponerle. Recibes vídeos cortos con texto, listos para guardar y publicar.'
            }
        },
        {
            /* Nov 5 2026 (new tutorial): the hold on the Community bubble opens the one Settings page again (home-settings-sleep-v2.js
               holdIntent, owner Nov 5: "Add a long-press gesture on the Community section that opens Settings"); the same page also
               opens from the round profile button at the end of Community's tabs (community-rooms-ui.js .rm-pf / .rm-menu-btn). The finger holds the bubble.
               Settings rows (community-me.js): Look, time of day & weather (Day / Dark / Night / Auto inside it since Nov 5 2026; the
               separate App theme row is gone), Still galaxy, language, Body sound (Körperklang), VR, Tutorial. */
            /* 10 Dec 2026: the hold on Community is gone since 1 Dec (holdIntent answers null) and Community has no name to tap; Settings
               open from the round profile button at the top right of Community (community-rooms-ui.js .rm-menu-btn, "Profile &
               settings"). The finger taps Community, the tour then shows the Settings page. */
            id: 'settings', area: 'settings', target: ['#whHud .o8-settings'], demo: { g: 'tap', open: 'settings-sheet' },
            covers: ['settings', 'cook', 'theme', 'language', 'day-night', 'me', 'look', 'account', 'deleteAccount', 'body', 'weight', 'bmi', 'care', 'workouts', 'foryou', 'hunt', 'tutorial', 'quickTour', 'back-x', 'home-visit', 'day-card', 'whats-new', 'update', 'true-black', 'koerperklang', 'vr'],
            teaches: ['community-tap', 'cm-name'],
            title: { en: 'Settings', de: 'Einstellungen', es: 'Ajustes' },
            text: {
                en: 'Tap Community, then Profile, the last word in the row at the top. In Settings, you change the look and weather, your aura, the language, Body sound and VR. You can also send feedback there.',
                de: 'Tipp auf Community und dann oben in der Leiste ganz rechts auf Profil. In den Einstellungen änderst du Design und Wetter, Aura, Sprache, Körperklang und VR. Dort kannst du auch Feedback senden.',
                es: 'Toca Comunidad y luego Perfil, la última palabra de la fila de arriba. En Ajustes cambias aspecto y tiempo, tu aura, el idioma, Sonido del cuerpo y RV. Ahí también envías comentarios.'
            }
        },
        /* ---------- part: new (Oct 23 2026, Emmanuel: "every time I do an update it's not in the tutorial style ... take them to the
           place where you updated it and show them around"). The newest features, last in the tour. A release's What's New plays
           only its own steps from here (news.json "tour"), as a mini tour in this same card style: it opens the place (open),
           points at the new thing, and goes back home at the end. open: a route in tutorial.js OPEN (move, shop, kitchen, rooms). New
           features add a step here; when this part grows past ~8 steps, move the oldest into their own area. ---------- */
        {
            id: 'new-intro', area: 'new', target: null, covers: ['whats-new-tour'],
            title: { en: 'New in this update', de: 'Neu in diesem Update', es: 'Novedades de esta versión' },
            text: {
                en: 'There are a few new things. I’ll show you where they are, and you can skip at any time.',
                de: 'In diesem Update gibt es ein paar neue Sachen. Ich zeige dir, wo sie sind, und du kannst jederzeit überspringen.',
                es: 'Hay algunas novedades. Te enseño dónde están, y puedes saltarlo cuando quieras.'
            },
            cta: { en: 'Let’s go', de: 'Los geht’s', es: 'Vamos' }
        },
        /* Nov 5 2026 (owner: "just have the app theme be inside of the time of day and weather ... like Apple would" and "make dark
           mode the universal mode for everyone"): one Settings row 'sky' opens Look / Time of day / World; true black Dark for all. */
        {
            id: 'new-look-weather', area: 'new', target: ['.cme-ov [data-cme="sky"]'], open: 'settings-sheet', covers: ['sky', 'theme', 'true-black'],
            title: { en: 'Look, time of day and weather', de: 'Design, Tageszeit und Wetter', es: 'Aspecto, hora y tiempo' },
            text: {
                en: 'Dark is now the look for everyone. You also find Day, Night and Auto here, together with the time of day and the weather.',
                de: 'Dunkel ist jetzt das Design für alle. Hier findest du auch Tag, Nacht und Auto, zusammen mit der Tageszeit und dem Wetter.',
                es: 'Oscuro es ahora el aspecto para todos. Aquí también tienes Día, Noche y Auto, junto con la hora del día y el tiempo.'
            }
        },
        /* Nov 5 2026: Calm mode (galaxy-still.js, Settings row 'galaxyStill', was Still galaxy) */
        {
            id: 'new-still-galaxy', area: 'new', target: null, open: 'settings-sheet', covers: ['galaxyStill'],
            title: { en: 'Calm mode', de: 'Ruhemodus', es: 'Modo calma' },
            text: {
                en: 'Calm mode is new in Settings, right under the look. Step by step, the world stays put, the background goes still or away, and in the end nothing moves. Your taps always keep working.',
                de: 'Der Ruhemodus ist neu in den Einstellungen, direkt unter dem Design. Stufe für Stufe bleibt die Welt stehen, der Hintergrund ruht oder verschwindet, und am Ende steht alles still. Tippen geht immer.',
                es: 'El Modo calma es nuevo en Ajustes, justo debajo del aspecto. Paso a paso, el mundo se queda fijo, el fondo se calma o desaparece, y al final nada se mueve. Tocar sigue funcionando siempre.'
            }
        },
        {
            /* Nov 5 2026 (Emmanuel: "nuke the bloat" in My day; a toothpaste photo offered Log as meal): misty-hub.js dayHtml, food-photo-ai.js sayNone */
            id: 'new-my-day', area: 'new', target: null, open: 'settings-sheet', covers: ['myday', 'photo-nofood'],
            title: { en: 'A simpler My day', de: 'Mein Tag ist einfacher', es: 'Mi día es más simple' },
            text: {
                en: 'My day is now one calm page. It starts with a Today card, followed by short lists. If a photo isn’t food, you simply get the option to retake it.',
                de: 'Mein Tag ist jetzt eine ruhige Seite. Oben steht eine Heute-Karte, darunter kommen kurze Listen. Ist auf einem Foto kein Essen, machst du einfach ein neues Foto.',
                es: 'Mi día es ahora una página tranquila. Arriba hay una tarjeta Hoy y debajo, listas cortas. Si una foto no es comida, solo te ofrece repetirla.'
            }
        },
        {
            /* Nov 5 2026 (owner walkthrough: the €5 ask, 1 instead of 3 cucumbers, halloumi left out, €83.77 plan on a €40 budget):
               store-picks.js cartHTML, gift-basket.js fromCart, week-basket.js budget fit */
            id: 'new-cart-total', area: 'new', where: 'home', open: 'shop', target: ['.stp-card .stp-cartbtn', '.stp-card'], covers: ['supermarket-cart', 'give-hand', 'week-budget'],
            title: { en: 'The whole cart with the real total', de: 'Der ganze Warenkorb mit der echten Summe', es: 'Todo el carrito con el total real' },
            text: {
                en: 'The Cart now keeps every food with its real amount. When you tap Someone else pays, it asks for the cart’s total, and never for five euros.',
                de: 'Der Warenkorb behält jetzt jedes Essen mit der echten Menge. Wenn du auf Jemand anderes zahlt tippst, geht es um die ganze Summe und nie mehr um fünf Euro.',
                es: 'El carrito ahora guarda cada alimento con su cantidad real. Si tocas Que pague otra persona, pide el total del carrito y nunca cinco euros.'
            }
        },
        {
            /* Nov 5 2026 (owner: "your world stats, your companion stats and your human stats ... a nice experience to open"):
               misty-hub.js tabsHtml / todayTab, misty-sheet.js, misty-history.js.
               9 Dec 2026: her page was rebuilt without tabs (misty-hub.js html: Now, Say something, her things, her garden, her look,
               today in plain words, earlier days); the card says so. Its recorded voice is the old text, so the device voice reads it
               until it is recorded again (tutorial-voice.js: a changed card uses the device voice). */
            id: 'new-misty-tabs', area: 'new', where: 'home', open: 'misty-card', target: ['#mistyHub .mh2-hero', '#mistyHub'], covers: ['misty-today', 'misty-history', 'misty-sheet-tabs', 'misty-page', 'garden-page'],
            title: { en: 'My page', de: 'Meine Seite', es: 'Mi página' },
            text: {
                en: 'Tap me to open my page. It shows what I am doing now, my pearl and my shell, my garden, my look, and what you did today.',
                de: 'Tipp mich an, dann öffnet sich meine Seite. Da steht, was ich gerade mache, meine Perle und meine Muschel, mein Garten, mein Aussehen und was du heute gemacht hast.',
                es: 'Tócame para abrir mi página. Muestra lo que hago ahora, mi perla y mi concha, mi jardín, mi aspecto y lo que hiciste hoy.'
            }
        },
        {
            id: 'new-meal-curve', area: 'new', where: 'home', target: ['#spFast'], covers: ['gap'],
            info: 'points at the Gap bubble on Home; the After your meal strip is at the top of the Gap card once it is open',
            title: { en: 'After your meal', de: 'Nach dem Essen', es: 'Después de comer' },
            text: {
                en: 'Intermittent fasting has something new. It shows what your blood sugar typically does after a meal, phase by phase, and easy ways to lower the spike.',
                de: 'Im Intervallfasten gibt es etwas Neues. Du siehst, was dein Blutzucker nach dem Essen typischerweise macht, Phase für Phase, und einfache Wege, den Spike zu senken.',
                es: 'Hay algo nuevo en Ayuno intermitente. Ves lo que suele hacer tu azúcar después de comer, fase a fase, y formas fáciles de bajar el pico.'
            }
        },
        {
            id: 'new-meal-speaker', area: 'new', where: 'home', target: ['#spFast'], covers: ['gap'],
            info: 'points at the Gap bubble on Home; each After your meal phase card inside Gap has a round speaker next to its title (Oct 24 2026)',
            title: { en: 'Listen instead of reading', de: 'Hören statt lesen', es: 'Escuchar en vez de leer' },
            text: {
                en: 'In Intermittent fasting, tap the speaker on an After your meal card, and the tutorial voice reads it to you. Tap it again to stop.',
                de: 'Du kannst Karten jetzt hören statt lesen. Tipp im Intervallfasten bei einer Nach-dem-Essen-Karte auf den Lautsprecher, dann wird sie vorgelesen. Tipp noch mal, um zu stoppen.',
                es: 'En Ayuno intermitente, toca el altavoz de una tarjeta de Después de comer y la voz del tutorial te la lee. Toca otra vez para parar.'
            }
        },
        {
            id: 'new-cart-swipe', area: 'new', where: 'home', open: 'shop', target: ['.stp-card .stp-cartbtn', '.stp-card'], covers: ['supermarket-cart', 'give-hand-swipe'],
            info: 'Oct 26 2026 (MAYA-HANDOFF 0.22): the Supermarket tab in Shop has a Cart (Warenkorb / Carrito; cart-core.js, store-picks.js cartHTML) with quantities and an estimate from reported prices; the Seller Zone strip left the Supermarket (Seller Zone keeps its own tab); Give a hand is a swipe deck (gift-basket.js deckHTML): right = pay for these groceries, left = skip.',
            title: { en: 'Your cart', de: 'Dein Warenkorb', es: 'Tu carrito' },
            text: {
                en: 'The Supermarket has a Cart with amounts and a total. In Baskets, swipe a basket right to open its pay link, or left to skip it.',
                de: 'Im Supermarkt gibt es einen Warenkorb mit Mengen und Summe. Unter Körbe wischst du einen Korb nach rechts, um den Zahlungslink zu öffnen, oder nach links, um ihn zu überspringen.',
                es: 'En el súper tienes un carrito con cantidades y total. En Cestas, desliza una cesta a la derecha para abrir su enlace de pago, o a la izquierda para saltarla.'
            }
        },
        {
            id: 'new-quick-add', area: 'new', where: 'home', open: 'supermarket', target: ['.stp-card .stp-qa', '.stp-card'], covers: ['quick-add'],
            info: 'Oct 26 2026 (MAYA-HANDOFF 0.35, quick-add-core.js): a quick + on every Supermarket product row. + puts it in the Cart and turns into - 1 +, the house puts it straight into the Kitchen, nothing opens',
            title: { en: 'Add while you scroll', de: 'Beim Scrollen hinzufügen', es: 'Añade mientras bajas' },
            text: {
                en: 'While you scroll through the Supermarket, tap the plus sign on any product, and it goes into your Cart. If you already have it at home, tap the house.',
                de: 'Beim Scrollen durch den Supermarkt tippst du bei einem Produkt auf das Plus, dann landet es im Warenkorb. Hast du es schon zu Hause, tipp auf das Haus.',
                es: 'Mientras bajas por el súper, toca el signo más en cualquier producto y va a tu carrito. Si ya lo tienes en casa, toca la casita.'
            }
        },
        /* Nov 8 2026: the 'new-week-shop' card (Meine Woche planen) went with the week planner itself (Emmanuel: "Dieses meine Woche,
           ich schmeiß das komplett raus"); the tour no longer points at a row that does not exist. */
        {
            id: 'new-one-scanner', area: 'new', where: 'home', target: ['#whHud .o8-scan'], covers: ['scan'],
            title: { en: 'One scanner everywhere', de: 'Ein Scanner überall', es: 'Un solo escáner en todas partes' },
            text: {
                en: 'Every scan now shows the same short card. It gives you one verdict, a better pick when that helps, and everything else under Details.',
                de: 'Jeder Scan zeigt jetzt dieselbe kurze Karte. Du bekommst ein Urteil, eine bessere Wahl, wenn sie hilft, und alles andere unter Details.',
                es: 'Cada escaneo muestra ahora la misma tarjeta corta. Te da un veredicto, una opción mejor cuando ayuda, y todo lo demás en Detalles.'
            }
        },
        {
            id: 'new-shop-finds', area: 'new', where: 'home', open: 'shop', target: ['.gh-entry', '.stp-card'], covers: ['scan'],
            info: 'Oct 26 2026 (MAYA-HANDOFF 0.32, grocery-hunt.js): Shop finds made simple. One plain line, Power combos first, Caught today with the scanner card words, the shop picked once (reuses Supermarket), and one short line on the scanner card only when a scan earned something',
            title: { en: 'Simpler shop finds', de: 'Einfachere Ladenfunde', es: 'Hallazgos más simples' },
            text: {
                en: 'Shop finds is simpler now. Scan food while you shop to earn XP for your companion. Power combos are right at the top.',
                de: 'Ladenfunde ist jetzt einfacher. Scanne Essen beim Einkaufen und sammle XP für deinen Begleiter. Die Power-Kombis stehen ganz oben.',
                es: 'Hallazgos es ahora más simple. Escanea comida mientras compras y gana XP para tu compañero. Los combos de poder están arriba del todo.'
            }
        },
        {
            id: 'new-scan-why', area: 'new', where: 'home', target: ['#whHud .o8-scan'], covers: ['scan'],
            info: 'Oct 26 2026 scan-why: the scanner card shows a tiny estimated blood sugar curve, How often in numbers and a Why? button (shop-scan.js verdictHTML)',
            title: { en: 'How often, and why', de: 'Wie oft und warum', es: 'Cada cuánto y por qué' },
            text: {
                en: 'When you scan a food, a small curve shows the estimated rise. How often tells you how often it fits, and the Why button explains it in plain words.',
                de: 'Wenn du ein Essen scannst, zeigt eine kleine Kurve den geschätzten Anstieg. Unter Wie oft siehst du, wie oft es passt, und der Button Warum erklärt es in einfachen Worten.',
                es: 'Cuando escaneas un alimento, una curva pequeña muestra la subida estimada. En Cada cuánto ves cuántas veces encaja, y el botón Por qué te lo explica con palabras sencillas.'
            }
        },
        {
            id: 'new-mic-dictation', area: 'new', where: 'home', target: ['#whHud .o8-scan'], covers: ['mic-dictation'],
            info: 'Oct 26 2026 mic-dictate.js: a small glass mic inside the right edge of free-text fields (food names, searches, Kitchen add, snacks, captions, chat). It uses only the phone\u2019s own free speech recognition; in the Home Screen app on iPhone it opens the keyboard and points at the keyboard\u2019s dictation mic',
            title: { en: 'Speak instead of typing', de: 'Sprechen statt tippen', es: 'Habla en vez de escribir' },
            text: {
                en: 'Do you see the small mic in a text field? Tap it and just say your food, and I write it down. In the Home Screen app, tap the mic on your keyboard instead.',
                de: 'Siehst du das kleine Mikro im Textfeld? Tipp drauf und sag einfach dein Essen, dann schreibe ich es auf. In der App auf dem Home-Bildschirm tippst du stattdessen auf das Mikro der Tastatur.',
                es: '¿Ves el pequeño micro en el campo de texto? Tócalo y di tu comida, y yo la escribo. En la app de la pantalla de inicio, toca mejor el micro del teclado.'
            }
        },
        {
            id: 'new-cart-ask', area: 'new', where: 'home', open: 'shop', target: ['.stp-card .stp-cartbtn', '.stp-card'], covers: ['supermarket-cart'],
            info: 'Oct 26 2026 (MAYA-HANDOFF 0.34): the Supermarket Cart sheet covers the whole Shop card with a blurred page behind it and compact matching buttons; "Someone else pays" turns the whole cart (items + amounts, low-spike foods only) into a Give a hand basket (gift-basket.js fromCart / cartBasketHTML)',
            title: { en: 'Someone else pays', de: 'Jemand anderes zahlt', es: 'Que pague otra persona' },
            text: {
                en: 'In your Cart, tap Someone else pays, and the whole cart becomes a basket in Baskets. It asks for the cart’s total. Add your pay link and share it.',
                de: 'Tipp im Warenkorb auf Jemand anderes zahlt, dann landet der ganze Warenkorb unter Körbe. Er fragt nach der Summe des Warenkorbs. Füg deinen Zahlungslink hinzu und teile ihn.',
                es: 'En tu carrito, toca Que pague otra persona y todo el carrito pasa a ser una cesta en Cestas. Pide el total del carrito. Añade tu enlace de pago y compártela.'
            }
        },
        {
            id: 'new-give-hand', area: 'new', where: 'home', open: 'shop', target: ['.stp-card .stp-tab[data-stp-tab="gift"]', '.stp-card'], covers: ['give-a-hand'],
            info: 'Oct 25 2026: the Give a hand tab in Shop (store-picks.js giftDoor); it shows once the server has the basket table, otherwise the card points at Shop. Oct 26: the Kitchen tab left Shop for Cook, so the card opens Shop on Seller Zone and Give a hand sits right beside it',
            title: { en: 'Baskets', de: 'Körbe', es: 'Cestas' },
            text: {
                en: 'Baskets now has its own tab in the shop, right next to Seller Zone. You can pay for someone’s healthy groceries, or share your own basket.',
                de: 'Körbe hat jetzt einen eigenen Tab im Shop, direkt neben der Seller Zone. Du kannst jemandem gesunde Lebensmittel bezahlen oder deinen eigenen Korb teilen.',
                es: 'Cestas tiene ahora su propia pestaña en la tienda, junto a Seller Zone. Puedes pagar la compra sana de alguien o compartir tu propia cesta.'
            }
        },
        {
            id: 'new-voice-speed', area: 'new', target: null, covers: ['tutorial-voice-speed'],
            info: 'the speed pill is on this very card, right after Pause while the voice is on, so the card itself is where you tap it',
            title: { en: 'Voice speed', de: 'Sprechtempo', es: 'Velocidad de voz' },
            text: {
                en: 'Tap my picture, and I read aloud. Tap the speed next to Pause, and I talk one and a half or two times as fast, like a voice note. I remember your choice.',
                de: 'Tipp auf mein Bild, dann lese ich vor. Tipp auf das Tempo neben Pause, dann spreche ich anderthalbmal oder doppelt so schnell, wie bei einer Sprachnachricht. Ich merke mir deine Wahl.',
                es: 'Toca mi imagen y leo en voz alta. Toca la velocidad junto a Pausa y hablo una vez y media o el doble de rápido, como una nota de voz. Recuerdo tu elección.'
            }
        },
        {
            id: 'new-move-finish', area: 'new', where: 'move', open: 'move', target: ['.mm-hero', '.mm-hero-dl'], covers: ['move-finish'],
            info: 'Oct 26 2026 (MAYA-HANDOFF 0.37, move-finish-core.js / move-finish.js): every finished Move session, Mirror mode and Kreuzheben included, is saved to This week and History, pays the biggest reward in the app (150 + 5 per minute, up to 60 min, 3 a day) and ends with a grand finish.',
            title: { en: 'Finish strong', de: 'Stark ins Ziel', es: 'Termina a lo grande' },
            text: {
                en: 'When you finish any Move session, including Mirror mode and Deadlift, you get the biggest reward in the app and a big celebration.',
                de: 'Wenn du eine Bewegungs-Einheit beendest, auch im Spiegel-Modus oder beim Kreuzheben, bekommst du die größte Belohnung der App und ein großes Fest.',
                es: 'Cuando terminas cualquier sesión de Movimiento, también en modo espejo o con peso muerto, recibes la mayor recompensa de la app y una gran celebración.'
            }
        },
        {
            id: 'new-day-recap', area: 'new', where: 'home', open: 'misty-card', target: ['[data-mh="t-recap"]'], scroll: true, covers: ['day-recap', 'dayRecap'],
            info: 'Oct 26 2026 (MAYA-HANDOFF 0.40, day-recap.js): Day recap, your companion\'s read-only look back at today (meals with their likely blood sugar spike verdicts, longest gap, Move, water, XP, level up), one takeaway and one nudge for tomorrow, care sent today, an optional journal line (type or speak, saved on the phone); shows once after the evening catch-up Save. On the companion card (Your day bubble, glows from 6 PM) and in My day. Otherwise never opens by itself, no notification.',
            title: { en: 'Looking back on your day', de: 'Dein Tag im Rückblick', es: 'Tu día en resumen' },
            text: {
                en: 'Open My day in Settings and tap Day recap. You see your meals, your longest gap, Move and care, one tip for tomorrow and a line for your journal.',
                de: 'Öffne in den Einstellungen Mein Tag und tipp auf Tagesrückblick. Du siehst deine Mahlzeiten, deine längste Pause, Bewegung und Fürsorge, einen Tipp für morgen und eine Zeile fürs Tagebuch.',
                es: 'Abre Mi día en Ajustes y toca Resumen del día. Ves tus comidas, tu pausa más larga, el movimiento y el cuidado, un consejo para mañana y una línea para tu diario.'
            }
        },
        {
            id: 'new-quick-tour', area: 'new', where: 'home', target: ['#whHud .o8-settings'], covers: ['quickTour', 'quick-tour'],
            info: 'Oct 26 2026 (MAYA-HANDOFF 0.38, quick-tour.js): the promo video (one VIDEO config, easy to swap) as a Quick tour, on the first onboarding screen and as a Settings row right after Tutorial. Muted first, Tap for sound, Skip any time; lazy-loaded, never cached by the service worker.',
            title: { en: 'Quick tour', de: 'Kurze Tour', es: 'Tour rápido' },
            text: {
                en: 'The quick tour shows the whole app in one short video. You find it on the very first screen when you set up the app. It starts muted, so tap it for sound.',
                de: 'Die kurze Tour zeigt die ganze App in einem kurzen Video. Du findest sie auf dem ersten Bildschirm, wenn du die App einrichtest. Sie startet ohne Ton, also tipp drauf, um sie zu hören.',
                es: 'El tour rápido muestra toda la app en un vídeo corto. Lo encuentras en la primera pantalla cuando configuras la app. Empieza sin sonido, así que tócalo para oírlo.'
            }
        },
        {
            id: 'new-evening-catchup', area: 'new', where: 'home', target: ['#whHud .o8-settings'], covers: ['catchUp', 'evening-catchup'],
            info: 'Oct 26 2026 (MAYA-HANDOFF 0.39, evening-catchup.js): for people who can only open the app at night. A gentle evening greeting and the first Settings row open a calm checklist: one big bubble at a time (Breakfast, Lunch, Dinner, Snacks, Water, Movement), big choices, Something else or Skip, points on every pick, one Save at the end.',
            title: { en: 'Catch up on today', de: 'Heute nachtragen', es: 'Completar hoy' },
            text: {
                en: 'Couldn’t log during the day? Open My day in Settings and tap Catch up on today. You get one big bubble at a time, tap what you had, and then tap Save.',
                de: 'Bist du tagsüber nicht zum Eintragen gekommen? Öffne in den Einstellungen Mein Tag und tipp auf Heute nachtragen. Tipp in jeder großen Blase an, was du hattest, und am Ende auf Speichern.',
                es: '¿No pudiste anotar durante el día? Abre Mi día en Ajustes y toca Completar hoy. Verás una burbuja grande cada vez. Toca lo que tomaste y luego Guardar.'
            }
        },
        {
            id: 'new-deadlift', area: 'new', where: 'move', open: 'move', target: ['.mm-hero-dl'], covers: ['deadlift-mirror'],
            title: { en: 'Deadlift in Mirror mode', de: 'Kreuzheben im Spiegel-Modus', es: 'Peso muerto en modo espejo' },
            text: {
                en: 'For a deadlift in Mirror mode, stand sideways to your phone. The glowing outline shows you the move and counts every clean rep.',
                de: 'Für Kreuzheben im Spiegel-Modus stellst du dich seitlich zum Handy. Der leuchtende Umriss macht dir die Bewegung vor und zählt jede saubere Wiederholung.',
                es: 'Para el peso muerto en modo espejo, ponte de lado al móvil. La silueta brillante te enseña el movimiento y cuenta cada repetición limpia.'
            }
        },
        {
            id: 'new-seller', area: 'new', where: 'home', open: 'shop', target: ['.stp-card .stp-tab[data-stp-tab="sz"]', '.stp-card'], covers: ['seller-zone'],
            title: { en: 'Seller Zone', de: 'Seller Zone', es: 'Seller Zone' },
            text: {
                en: 'In Seller Zone, you can order real snacks, like chips, chocolate and gummies. Every snack is strictly checked and has a photo and a price. Shops near you come first.',
                de: 'In der Seller Zone bestellst du echte Snacks, etwa Chips, Schokolade und Gummibärchen. Jeder Snack ist streng geprüft und hat ein Foto und einen Preis. Shops in deiner Nähe kommen zuerst.',
                es: 'En Seller Zone puedes pedir snacks de verdad, como patatas, chocolate y gominolas. Cada uno está revisado a fondo y tiene foto y precio. Primero salen las tiendas cerca de ti.'
            }
        },
        {
            id: 'new-sleep', area: 'new', where: 'home', target: ['#whHud .o8-sleep'], covers: ['sleep-ring'],
            title: { en: 'Sleep in your ring', de: 'Schlaf in deinem Ring', es: 'El sueño en tu anillo' },
            text: {
                en: 'Sleep now lives in the ring with your other bubbles, in the same lively style.',
                de: 'Schlaf wohnt jetzt mit deinen anderen Blasen im Ring, im selben lebendigen Stil.',
                es: 'El sueño ahora vive en el anillo con tus otras burbujas, con el mismo estilo vivo.'
            }
        },
        {
            id: 'new-people', area: 'new', where: 'community', target: ['.rm-tab[data-rm="rank"]', '.rm-tabs'], covers: ['people-directory'], /* 5 Nov 2026: People opens from Ranking's round Members button (ranking.js) */
            title: { en: 'Everyone in LOWiSPIKE', de: 'Alle bei LOWiSPIKE', es: 'Todos en LOWiSPIKE' },
            text: {
                en: 'In the Ranking, there is a new round button called Members. It opens People, with everyone in the app, even when they are offline, and who is online right now.',
                de: 'In der Rangliste gibt es einen neuen runden Knopf namens Mitglieder. Er öffnet Leute, mit allen in der App, auch wenn sie offline sind, und wer gerade online ist.',
                es: 'En el Ranking hay un botón redondo nuevo llamado Miembros. Abre Personas, con todos en la app, también sin conexión, y quién está en línea ahora.'
            }
        },
        {
            id: 'new-humans', area: 'new', where: 'community', target: null, covers: ['humans-only-ranking'],
            title: { en: 'Only real people', de: 'Nur echte Menschen', es: 'Solo personas reales' },
            text: {
                /* Nov 25 2026: For You is people only since Nov 11 2026; Nibblo's ideas arrive as a notification (nibblo-idea.js) */
                en: 'The Ranking, Add a friend, the chat and For You show only real people. Nibblo’s meal ideas come as a notification.',
                de: 'Das Ranking, Freund hinzufügen, der Chat und Für dich zeigen nur echte Menschen. Nibblos Essensideen kommen als Benachrichtigung.',
                es: 'El Ranking, Añadir un amigo, el chat y Para ti muestran solo personas reales. Las ideas de comida de Nibblo llegan como notificación.'
            }
        },
        {
            /* 29 Nov 2026 (Emmanuel: "turn the tree into a family tree app ... the last message ... how they want to be buried"): life-tree.js */
            id: 'new-tree-of-life', area: 'new', where: 'home', open: 'tree', target: ['.tol-tabs', '.tol-ov'], covers: ['tree-of-life', 'family-tree', 'last-words'],
            title: { en: 'Your Tree of Life', de: 'Dein Baum des Lebens', es: 'Tu Árbol de la vida' },
            text: {
                en: 'Open People and tap My family tree. Add your family. Tap Family tree again for your friends. In My last words, your companion reads each question to you. They stay locked until you have passed away.',
                de: 'Öffne Leute, tipp auf Mein Familienbaum, füg deine Familie hinzu. Nochmal tippen zeigt deine Freunde. In Meine letzten Worte liest dein Begleiter dir jede Frage vor. Alles bleibt verschlossen.',
                es: 'Abre Personas y toca Mi árbol familiar. Añade a tu familia. Toca otra vez para tus amigos. En Mis últimas palabras, tu compañero te lee cada pregunta. Se quedan cerrados hasta que hayas fallecido.'
            }
        },
        {
            id: 'new-sync', area: 'new', where: 'home', target: null, covers: ['account-sync'],
            title: { en: 'iPhone and iPad in sync', de: 'iPhone und iPad synchron', es: 'iPhone y iPad sincronizados' },
            text: {
                en: 'If you are signed in on your iPhone and your iPad, your companion, your level and your logs stay in sync on both.',
                de: 'Bist du auf iPhone und iPad angemeldet, dann bleiben dein Begleiter, dein Level und deine Einträge auf beiden synchron.',
                es: 'Si inicias sesión en tu iPhone y en tu iPad, tu compañero, tu nivel y tus registros se quedan sincronizados en los dos.'
            }
        },
        {
            /* 10 Dec 2026: the last card, where Home is her aquarium (jelly-home.js, the 3D world live). The joystick this slot used
               to show is hidden since 4 Dec, so the old card pointed at nothing and described a flight that no longer exists. This
               card shows what Home is today: the menu steps aside for it (jelly-home.js lets it fade on this card), the finger
               drags across his home and the view really turns with it (home-stream.js drag, a look only, nothing is logged), and
               the words name the three touches a person cannot guess: a tap on the water, a hold on the water, two taps for the
               bubbles. when: 'aquarium' = only where that Home is live (tutorial.js passes it). */
            id: 'home', area: 'end', when: 'aquarium', target: ['#bw3Stage', '#tab-home'], demo: { g: 'drag', open: null, look: true },
            covers: ['aquarium', 'stream-ride', 'home-menu', 'zoom', 'fly-out', 'worlds', 'galaxy', 'spirit-world', 'worldSound'],
            teaches: ['world-drag', 'home-water-tap', 'home-water-hold', 'home-menu', 'rd-wardrobe'],
            title: { en: 'My home', de: 'Mein Zuhause', es: 'Mi casa' },
            text: {
                en: 'Drag to look around my home, tap the water to send me there, or hold it for a ride. Talk to me in the bar below or tap the camera to scan food. Swipe down from the top for your widgets.',
                de: 'Zieh, um dich in meinem Zuhause umzusehen, tipp aufs Wasser, dann schwimme ich hin, oder halt es für eine Fahrt. Red mit mir unten in der Leiste oder scann Essen mit der Kamera. Wisch von oben nach unten für deine Widgets.',
                es: 'Arrastra para mirar mi casa, toca el agua para mandarme ahí o mantenla para un viaje. Háblame en la barra de abajo o toca la cámara para escanear comida. Desliza desde arriba para ver tus widgets.'
            },
            cta: { en: 'Done', de: 'Fertig', es: 'Listo' }
        },
        {
            /* Oct 28 2026 (slim structure, batch 10): the old 'fly' card is merged in here.
               10 Dec 2026: the joystick is hidden since 4 Dec (home-orbit-v2.css), so this card no longer shows it. It is the last
               card where Home has no aquarium (reduced motion, no WebGL, Save-Data, Calm: the still picture, the bubbles always
               there, her painted in her bubble): a tap on her plays (the stream ride where it can run, else a pet), a hold opens
               her card. when: '!aquarium' = every Home without the live 3D world, and plan({}) in the tests. */
            id: 'done', area: 'end', when: '!aquarium', target: ['[data-home-misty]', '#spBubble'], demo: { g: 'tap', open: null },
            covers: ['joy-hold', 'autopilot', 'half-energy', 'tour-again'], teaches: ['misty-play'],
            title: { en: 'You’re all set', de: 'Du bist startklar', es: 'Todo listo' },
            text: {
                en: 'That’s the tour. Tap me to play, and hold me for my card. You find this tour again in Settings, under Tutorial.',
                de: 'Das war die Tour. Tipp mich an zum Spielen, und halt mich gedrückt für meine Karte. Du findest die Tour jederzeit in den Einstellungen unter Tutorial.',
                es: 'Ese es el recorrido. Tócame para jugar y mantenme pulsado para ver mi tarjeta. Lo encuentras otra vez en Ajustes, en Tutorial.'
            },
            cta: { en: 'Done', de: 'Fertig', es: 'Listo' }
        }
    ];
    /* features that exist but need no step of their own (say why) */
    const NO_TUTORIAL = {
        gift: 'Gift of the day announces itself on Home when there is one; nothing to learn',
        weather: 'Weather is a read-only extra in Settings; self-explanatory',
        notifications: 'Mitteilungen in Settings opens the notification sheet with its own labels (slim batch 9); nothing to learn',
        about: 'About & info in Settings is a read-only info sheet (slim batch 9); nothing to learn',
        support: 'Pay what you want in Settings opens the existing voluntary support view (X-16, Oct 28); nothing to learn',
        feedback: 'Send feedback in Settings (Nov 5 2026, feedback.js) explains itself on its own page (voice note first); the tutorial task may turn this into a step',
        feedbackInbox: 'Feedback inbox (Nov 5 2026) is shown only to the app owner; not part of the user tour',
        garden: 'Garden (9 Dec 2026, jelly-garden.js; since the evening of 9 Dec no Home bubble, it opens from her page, "Her garden"): its page says what you get (seeds, butterflies, colour drops, your sunbeams) and its plant bar says "tap the ground"; found by playing, like her pearl and shell'
    };

    /* Every gesture the app answers to (Oct 21 2026 audit). src: the files whose handlers do it; the test checks they exist and
       that every gesture handler the code scan finds sits in one of these files or in GESTURE_EXEMPT. how: tap, hold, drag,
       pinch, double, triple, swipe, push or tilt. Each id must be in some step's teaches. */
    const G = (id, where, how, src, what) => ({ id, where, how, src, what });
    const GESTURES = [
        G('give-hand-swipe', 'home', 'swipe', ['gift-basket.js'], 'Give a hand: swipe a grocery basket right to pay for it, left to skip (Oct 26; shown by What\u2019s New new-cart-swipe)'),
        G('misty-tap', 'home', 'tap', ['body-world-3d.js'], 'tap Misty: she plays'),
        G('misty-hold', 'home', 'hold', ['world-home.js', 'body-world-3d.js'], 'hold her in her bubble: her card (talk, your day, level, world); in her aquarium her card opens only from that bubble (10 Dec 2026)'),
        G('misty-play', 'home', 'tap', ['world-home.js', 'stream-ride.js'], 'tap her in her bubble: the stream ride starts where it can run, else she is petted (6 Dec 2026)'),
        G('misty-squish', 'home', 'hold', ['herb-touch.js', 'spirit.js', 'living-bubbles.js'], 'press Misty: her bubble squishes under your finger'),
        G('misty-turn', 'home', 'drag', ['misty-turn.js'], 'drag starting on Misty: she turns'),
        G('ring-still', 'home', 'hold', ['sym-home.js', 'home-orbit-v2.js'], 'touch an orbiting bubble: the ring stops'),
        G('water-tap', 'home', 'tap', ['home-blooms-v2.js', 'water-door.js'], 'tap Water: the Water page (10 sips, a glass or a bottle, undo, the last 7 days; 4 Dec 2026)'),
        G('fuel-tap', 'home', 'tap', ['home-blooms-v2.js', 'sym-home.js'], 'tap Einkaufen (the old Fuel bubble): Shop opens (Oct 28 food plan; a hold only squishes)'),
        G('move-tap', 'home', 'tap', ['home-blooms-v2.js', 'move-bubble.js'], 'tap Move: the Workout Lab (today\'s steps Casual, Steady, Epic; the machines, Mirror first; 1 Dec 2026, no hold)'),
        G('gap-tap', 'home', 'tap', ['home-blooms-v2.js', 'fast-bubble.js', 'gap-view.js', 'fast-door.js'], 'tap the timer: the Intermittent fasting page (one tap on a time starts the fast, one ends it; 9 Dec 2026)'),
        G('sleep-tap', 'home', 'tap', ['home-settings-sleep-v2.js', 'sleep-door.js'], 'tap Sleep: the Sleep page (start sleep mode for the night; 4 Dec 2026)'),
        G('scan-tap', 'home', 'tap', ['home-orbit-v2.js'], 'tap Scan: the Scan screen'),
        /* Oct 24 2026: hold Scan opens every bubble at once (replaces the taught two-finger tap on Misty; bloom-ring.js still answers a
           two-finger tap on Misty as a quiet duplicate of this shortcut, untaught on Emmanuel's word: the tour teaches hold Scan) */
        G('community-tap', 'home', 'tap', ['home-settings-sleep-v2.js'], 'tap Community: Community (a slow press is the same tap; the hold for Settings is gone since 1 Dec 2026)'),
        G('studio-tap', 'home', 'tap', ['home-orbit-v2.js'], 'tap the clapperboard, the bottom bubble: the Studio opens (4 Dec 2026, the old joystick slot)'),
        /* 10 Dec 2026: her aquarium Home (jelly-home.js), taught by the last card where that Home is live */
        G('home-water-tap', 'home', 'tap', ['jelly-home.js'], 'tap the water in her home: a crumb lands there and she swims to it; a tap on her pets her; a tap on the open sky sends her flying out'),
        G('home-water-hold', 'home', 'hold', ['jelly-home.js', 'stream-ride.js'], 'hold the water in her home: she is pulled there and the stream ride starts from where she is'),
        G('rd-wardrobe', 'home', 'swipe', ['redesign-p2.js', 'redesign-ward.js'], 'redesign Phase 4 (11 Dec 2026): swipe down from the grab handle at the top of Home: the widget wardrobe drops in and works in place (feelings, water, fasting, sleep, move, shopping list, cookbook, videos); swipe up at its end closes it; a two-finger tap during the ride takes Misty home'),
        G('home-menu', 'home', 'double', ['jelly-home.js'], 'tap twice on her home (or with two fingers at once): the bubbles show or hide; they show for 10 s when Home opens'),
        G('theme-tap', 'home', 'tap', ['top-bar.js'], 'tap the moon/sun: day or night'),
        G('theme-triple', 'home', 'triple', ['top-bar.js', 'atmosphere.js'], 'tap the moon/sun three times: Day & night adjuster'),
        G('world-drag', 'home', 'drag', ['body-world-3d.js', 'home-stream.js', 'world-home.js', 'body-world-3d-scene.js'], 'drag the world: look around (on Home, Dec 7 2026: his home in 3D, all the way round and up and down)'),
        G('world-pinch', 'home', 'pinch', ['body-world-3d.js'], 'pinch: zoom in and out'),
        G('clean-tap', 'home', 'tap', ['clean-view.js'], 'tap the screen while flying: the buttons come back'),
        G('edge-push', 'home', 'push', ['misty-galaxy.js', 'misty-flight.js'], 'push Misty into the edge of her world: out into the galaxy'),
        G('galaxy-bubble', 'home', 'push', ['galaxy-bubbles.js'], 'fly into a glowing bubble: visit that world'),
        G('place-tap', 'world', 'tap', ['body-world-3d.js', 'body-world-regions.js'], 'tap a glowing place: fly there'),
        G('world-inside', 'world', 'double', ['body-world-3d.js', 'body-world-regions.js'], 'inside a world: pinch or double-tap to zoom into a spot'),
        G('region-pal', 'world', 'tap', ['region-pals.js'], 'tap the little creature: next fact'),
        G('arrival-x', 'world', 'tap', ['arrival-cards.js'], 'tap X: close the gold card'),
        G('tilt', 'home', 'tilt', ['home-stream.js', 'body-world-3d.js'], 'tip the phone on Home: look round his home in 3D (Dec 7 2026: no button; an iPhone asks once, on a touch of the picture)'),
        G('sound-strings', 'world', 'swipe', ['sound-strings.js', 'world-audio.js', 'calm-sound-core.js'], 'Sound panel: touch a string, swipe across to strum, slide to bend'),
        G('scan-buttons', 'scan', 'tap', ['shop-scan.js', 'scan-glass.js'], 'Scan: barcode, type, photo'),
        G('scan-deep', 'scan', 'tap', ['shop-scan.js'], 'Deep analyze: one tap opens the LOWiSPIKE GPT in ChatGPT'),
        G('fix-field', 'scan', 'tap', ['meal-result.js'], 'What is it really?: tap a suggestion, set pieces'),
        G('page-swipe', 'home', 'swipe', ['liquid-glass.js', 'community-spirit.js'], 'swipe sideways: between Home and Community'),
        G('back-swipe', 'any', 'swipe', ['back-swipe.js', 'section-nav.js', 'companion.js'], 'swipe in from the left edge: back'),
        G('sheet-drag', 'any', 'drag', ['apple-ui.js', 'gap-view.js', 'people-directory.js', 'store-picks.js', 'companion.js'], 'drag a sheet\'s top bar down: close it'),
        G('cm-tabs', 'community', 'tap', ['community-rooms-ui.js'], 'tap Circle, Chat, For You, Ranking'),
        G('cm-tab-order', 'community', 'hold', ['community-tab-order.js', 'bar-order.js'], 'hold a Community tab until it wiggles, slide it: new tab order (25 Nov 2026: the same hold works in the other tab bars, bar-order.js)'),
        G('cm-name', 'community', 'tap', ['community-rooms-ui.js', 'community-me.js'], 'tap Profile, the last word in Community\'s top row: your profile and Settings'),
        G('cm-pan', 'community', 'drag', ['community-chat.js'], 'drag the galaxy: move around'),
        G('cm-zoom', 'community', 'pinch', ['community-chat.js'], 'pinch or double-tap the galaxy: zoom'),
        G('cm-hold', 'community', 'hold', ['community-chat.js'], 'hold a companion or a name: their person card'),
        G('cm-room', 'community', 'tap', ['community-rooms-ui.js'], 'tap the room chip: rooms'),
        G('cm-mic', 'community', 'hold', ['community-chat.js'], 'tap the mic: record a voice note, tap the arrow to send (13 Dec 2026); hold it: record, let go to send, slide left to cancel'),
        G('cm-photo', 'community', 'tap', ['community-chat.js'], 'tap the camera: send a photo'),
        G('cm-energy', 'community', 'drag', ['community-energy.js', 'room-table.js'], 'drag the small joystick and let go: send energy; on the Billardtisch (Oct 28) pull back on the table and let go: energy blast'),
        G('aff-card', 'community', 'tap', ['community-rooms-ui.js'], 'Affiliates: tap a card for its script, copy it'),
        G('cook-swipe', 'home', 'swipe', ['nav-moves.js', 'swaflo.js'], 'Cook Swipe: swipe the cards'),
        G('ck-tab-order', 'home', 'hold', ['cook-tab-order.js', 'community-tab-order.js'], 'hold a Cook tab until it wiggles, slide it: new order, Cook opens on the first'),
        G('foryou-swipe', 'community', 'swipe', ['community-rooms-ui.js', 'fy-embed.js'], 'For You (Community tab): swipe up and down'),
        G('visit-reply', 'home', 'tap', ['home-visit.js'], 'a visiting companion: tap Reply'),
        G('mic-dictate', 'any', 'tap', ['mic-dictate.js'], 'tap the small mic in a text field and speak; tap again to stop (Oct 26; shown by What\u2019s New new-mic-dictation)')
    ];
    /* files the gesture scan matches that teach nothing new, with the reason */
    /* Oct 25 2026 (Emmanuel: "only the essentials, at most 12 steps"): gestures the short base tour deliberately does NOT teach.
       They are discovered in place (hints, chips, the companion card) or shown by a release's What's New. A NEW gesture must be
       either taught by a base card or listed here, so nothing is forgotten silently (tests/tutorial-gestures.test.cjs). */
    const SHORT_SKIP_WHY = 'not in the short base tour (Oct 25 2026, max 12 cards): found in place or shown by What\u2019s New';
    const SHORT_SKIPS = {};
    ['mic-dictate', 'give-hand-swipe', 'ck-tab-order', 'misty-tap', 'misty-squish', 'misty-turn', 'ring-still', 'theme-tap', 'theme-triple', 'world-pinch', 'clean-tap', 'edge-push', 'galaxy-bubble', 'place-tap', 'world-inside', 'region-pal', 'arrival-x', 'tilt', 'sound-strings', 'scan-deep', 'fix-field', 'page-swipe', 'back-swipe', 'sheet-drag', 'cm-tab-order', 'cm-pan', 'cm-zoom', 'cm-hold', 'cm-room', 'cm-mic', 'cm-photo', 'cm-energy', 'aff-card', 'cook-swipe', 'foryou-swipe', 'visit-reply'].forEach(id => { SHORT_SKIPS[id] = SHORT_SKIP_WHY; });
    const GESTURE_EXEMPT = {
    'meal-detail.js': 'the meal page: a sideways swipe goes to the next meal, and the two arrows under the photo with "3 / 17" between them do the same in plain sight; nothing to learn first',
        'her-needs.js': 'the return after a death names each gesture on the screen itself (touch her, wipe the cave, sign); the tour does not teach a death',
        'kitchen-proof.js': 'the weekly check is buttons inside the Kitchen; its page says what to do',
        'keyboard-fit.js': 'no gesture: it only keeps the field focused when its send button is pressed, so the keyboard stays',
        'community-feed.js': 'Community feed (redesign Phase 5, 12 Dec 2026): every action is a labelled tap (react, comment, Save recipe, Post your meal, the pill\u2019s Send); its pointerdown only keeps the pill focused while a dock button is tapped. No gesture to teach; the tutorial is paused by owner 9 Dec 2026 until the app is finished.',
        'cam-sheet.js': 'Camera sheet (redesign B, 11 Dec 2026): every action is a labelled button on the sheet (UPLOAD, PHOTO, BARCODE, the round shutter, Log it, Share, Check again, Retake, Close; since 14 Dec 2026 the food name with its pencil opens a field with Update and Cancel). Swiping sideways between the three modes and swiping the sheet down to close are shortcuts for those same buttons, so nothing is reachable only by a gesture; the tour never opens the camera.',
        'cook-game.js': 'The cooking game in Cook (9 Dec 2026): each recipe step says its one gesture in words under the picture (swipe across to slice, hold to pour, stir in circles, flick up to flip, swipe down to serve), a finger shows it after a moment of nothing, and one big labelled button under it does the same step with a plain tap (or Enter), so no tour card is needed',
        'stone-letters.js': 'Letters (9 Dec 2026; carved into his trees since 15 Dec 2026, no stones): one tap on a letter carved into a tree opens it, one tap on the carved script opens the Letters page; after "Keep it on a tree" one tap on a ring of light on a tree\'s bark carves it there (the bar says so, Cancel is a button). Plain taps the tour already teaches; the carvings are found by looking at her home',
        'jelly-garden.js': 'Your garden at Home (9 Dec 2026): one tap on "Her garden" on her page opens its page (the Home bubble is gone, 9 Dec); in plant mode one tap on the ground plants the seed, one tap on a plant picks it up (the bar under it says so each time, "Take out" and "Done" are buttons); outside plant mode a tap on a plant only makes it shiver. Plain taps the tour already teaches',
        'ride-race.js': 'Race a friend (9 Dec 2026): no gesture of its own. Its full page stops pointer events so a tap on it never steers or jumps the ride underneath; every action is a labelled button (Play with on the score card, I\'m in, Not now, Ride now, Send invitation, Send a link, Back).',
        'ride-hands-free.js': 'Play without hands (9 Dec 2026; the lock-in screen tells each way what to do: follow the dots, high five, point one finger): two quick taps on the companion at Home (menu gone) open a full page that asks its two questions in words (what do you steer with, how small a move is enough) and has one Start button; the steering itself is done with the head, the eyes or a raised hand in front of the camera, not on the screen, and the page shows a try-out dot that follows you before anything is steered. An accessibility setting, no reward, so no tour step.',
        'jelly-things.js': 'Her things at Home (10 Dec 2026): her pearl is a toy, found by playing (her music shell is not shown since 13 Dec 2026). One finger on the pearl flicks it away and she brings it back; it answers at once under the finger, no reward, nothing to learn first, so no tour card',
        'jelly-talk.js': 'Her speech bubble at Home (9 Dec 2026; 10 Dec: the field is "Say something"): the bubble itself says "Tap to talk" under her line until you have said three things to her, and the one field that opens has its question above it and an example in it; no reward, found by reading the bubble, so no tour card',
        'misty-pad.js': 'The joystick is hidden everywhere since 4 Dec 2026 (home-orbit-v2.css: #whPad, #whPadChip display none; its slot is the Studio bubble). Its code stays, nothing shows it, so its drag, hold, three taps and energy shot are no longer listed or taught (10 Dec 2026)',
        'home-doors.js': 'One tap on a Home bubble opens that bubble\'s own full-screen app (4 Dec 2026); the same tap the tour already teaches, no new gesture',
        'water-door.js': 'The Water door (4 Dec 2026): today\'s glasses, 10 sips / a glass / a bottle, undo and the last 7 days; three big buttons, no tour card needed',
        'sleep-door.js': 'The Sleep door sleep screen: hold anywhere for a second to wake up (4 Dec 2026); the dark screen itself says "Hold to wake up", no tour card needed',
        'life-tree-art.js': 'The Tree of Life picture: one finger moves it, two fingers zoom, a double tap zooms (30 Nov 2026); the screen says so itself, no tour card needed',
        'life-tree.js': 'Holding the Family tree tab flips to the Friends tree, the same as tapping it again (30 Nov 2026); the tour card names the tap',
        'scroll-chain-fix.js': 'Nov 28 2026 only lets an ordinary swipe scroll the sheet it is in on Android (a box with nothing to scroll no longer takes it); no gesture of its own, nothing to learn',
        'chat-photo-save.js': 'Nov 7 2026 hold a picture in the chat to save it, the way every messenger does it (right-click on a computer); the tap on a picture keeps opening it',
        'chat-react-who.js': 'Nov 7 2026 a long press on a reaction under a chat message shows who left it (right-click on a computer); the tap on it keeps its own job, so nothing to learn',
        'hold-ring.js': 'Nov 6 2026 the hold ring on Home: only a picture of a hold the bubbles already have (Move, Gap, Water, Community, each taught by its own card); it never takes or changes a tap or a hold',
        'last-meal-ask.js': 'Nov 6 2026 "Last meal today?" after Log as eaten: a tap anywhere else (or Escape) just means Not yet; the card has its own two plain buttons',
        'evo-card.js': 'Nov 5 2026 evolution card viewer: swiping between forms is only a shortcut; the arrow buttons on both sides of the card do it with a plain tap, and tapping a form on the Evolution path opens it',
        'bloom-ring.js': 'Oct 28 2026 slim structure (S-02 deleted): the old hold-Scan helpers stay as code only, nothing wires them; a hold on Scan is a plain tap that opens the one scanner',
        'fridge-kitchen.js': 'Cook > Kitchen: dragging something that ran out onto the bin is only a shortcut; the Ran out: bin it button on the same card does it with a plain tap, and the shelf says so',
        'mirror-move.js': 'camera workout: it tells you each move out loud while you do it',
        'mirror-move-core.js': 'camera workout: it tells you each move out loud while you do it',
        'community-energy-core.js': 'math for the energy joystick taught by cm-energy',
        'room-table-core.js': 'billiard physics for the Billardtisch shot taught by cm-energy (Oct 28)',
        'ate-this.js': 'only pauses the I just ate this bar from hiding while a finger rests on it; its buttons are plain taps',
        'finch-extras.js': 'only watches touches to retire a first-use hint; it adds no gesture of its own',
        'misty-bloom.js': 'only remembers where a finger touched so a panel can grow out of that spot; no gesture of its own',
        'tutorial.js': 'the tour itself: it watches try-it gestures passively and never adds one'
    };
    /* which detected gesture satisfies a tryIt.how (a swipe is also a drag) */
    function tryMatch(how, kind) { return how === kind || how === 'touch' || (how === 'drag' && kind === 'swipe'); }
    /* "Try it now" button (Oct 22 2026, Emmanuel: "There is a try it now button that does nothing. Wiggle when try it now is said so
       they click on it which closes the tutorial for them to try it."). TRY_CUE: the words in a card's voice-over that make the button
       wiggle (longest first). tryResume: where the tour picks up after Try it now, in the shape tutorial-resume.js stores in
       lowi.tutorial.v1 .resume (fin: true = the card was done, so the next card). */
    const TRY_CUE = { en: ['try it now', 'try it'], de: ['probier’s jetzt', 'probiers jetzt', 'probier es jetzt', 'probier’s'], es: ['pruébalo ahora', 'pruébalo'] };
    function tryResume(ids, i, now) {
        const list = Array.isArray(ids) ? ids : [];
        return { at: list[i] || '', i, n: list.length, next: list[i + 1] || '', fin: true, t: now || Date.now(), via: 'tryit' };
    }

    const UI = {
        en: { next: 'Next', back: 'Back', skip: 'Skip', skipAll: 'Skip all', of: '{i} of {n}', label: 'Tutorial', newsLabel: 'New', newsSkip: 'Skip', newsDone: 'Got it', newsFull: 'Take the full tour', newsTitle: 'New in this update', guide: 'Your companion', tryIt: 'Try it now', nice: 'Nice, that’s it.', pause: 'Pause', play: 'Play',
            practice: 'Practise here. Nothing in your app changes.', laterTag: 'After the tour', how: { tap: 'Tap', hold: 'Hold', touch: 'Touch', double: 'Tap twice', drag: 'Drag', swipe: 'Swipe', pinch: 'Pinch' }, looks: { ring: 'Bubbles', water: 'Water · 3', world: 'World', fade: 'Buttons', companion: 'Companion', mic: 'Mic', joystick: 'Joystick', galaxy: 'Galaxy', sun: 'Day', sheet: 'Window', edge: 'Page', cards: 'Cards' }, done: { water: 'Water · 0', sun: 'Night', fade: 'Back again', mic: 'Sent', sheet: 'Closed', edge: 'Home', ring: 'Stopped' },
            peek: { title: 'Scan a barcode', aim: 'Hold the barcode inside the frame', field: 'Barcode number', barcode: 'Barcode', deep: 'Deep analyze', deepS: 'Opens the LOWiSPIKE GPT in ChatGPT', note: 'A look inside. The camera stays off.' },
            areas: { you: 'Me', home: 'Your day', food: 'Scan', shop: 'Shopping', play: 'Flying', companion: 'My card', together: 'Community', settings: 'Settings', extras: 'Good to know', new: 'New', end: 'Done' } },
        de: { next: 'Weiter', back: 'Zurück', skip: 'Überspringen', skipAll: 'Alles überspringen', of: '{i} von {n}', label: 'Tutorial', newsLabel: 'Neu', newsSkip: 'Überspringen', newsDone: 'Alles klar', newsFull: 'Ganze Tour ansehen', newsTitle: 'Neu in diesem Update', guide: 'Dein Begleiter', tryIt: 'Probier’s jetzt', nice: 'Super, genau so.', pause: 'Pause', play: 'Abspielen',
            practice: 'Hier üben. In deiner App ändert sich nichts.', laterTag: 'Nach der Tour', how: { tap: 'Tippen', hold: 'Halten', touch: 'Berühren', double: 'Zweimal tippen', drag: 'Ziehen', swipe: 'Wischen', pinch: 'Zwei Finger' }, looks: { ring: 'Blasen', water: 'Wasser · 3', world: 'Welt', fade: 'Knöpfe', companion: 'Begleiter', mic: 'Mikro', joystick: 'Joystick', galaxy: 'Galaxie', sun: 'Tag', sheet: 'Fenster', edge: 'Seite', cards: 'Karten' }, done: { water: 'Wasser · 0', sun: 'Nacht', fade: 'Wieder da', mic: 'Gesendet', sheet: 'Zu', edge: 'Home', ring: 'Steht' },
            peek: { title: 'Barcode scannen', aim: 'Halte den Barcode in den Rahmen', field: 'Barcode-Nummer', barcode: 'Barcode', deep: 'Deep analyze', deepS: 'Öffnet den LOWiSPIKE GPT in ChatGPT', note: 'Ein Blick hinein. Die Kamera bleibt aus.' },
            areas: { you: 'Ich', home: 'Dein Tag', food: 'Scan', shop: 'Einkaufen', play: 'Fliegen', companion: 'Meine Karte', together: 'Community', settings: 'Einstellungen', extras: 'Gut zu wissen', new: 'Neu', end: 'Fertig' } },
        es: { next: 'Siguiente', back: 'Atrás', skip: 'Saltar', skipAll: 'Saltar todo', of: '{i} de {n}', label: 'Tutorial', newsLabel: 'Nuevo', newsSkip: 'Saltar', newsDone: 'Entendido', newsFull: 'Ver el tour completo', newsTitle: 'Novedades de esta versión', guide: 'Tu compañero', tryIt: 'Pruébalo ahora', nice: 'Bien, así es.', pause: 'Pausa', play: 'Reproducir',
            practice: 'Practica aquí. En tu app no cambia nada.', laterTag: 'Después del recorrido', how: { tap: 'Toca', hold: 'Mantén', touch: 'Toca', double: 'Toca dos veces', drag: 'Arrastra', swipe: 'Desliza', pinch: 'Pellizca' }, looks: { ring: 'Burbujas', water: 'Agua · 3', world: 'Mundo', fade: 'Botones', companion: 'Compañero', mic: 'Micro', joystick: 'Joystick', galaxy: 'Galaxia', sun: 'Día', sheet: 'Ventana', edge: 'Página', cards: 'Tarjetas' }, done: { water: 'Agua · 0', sun: 'Noche', fade: 'Ya están', mic: 'Enviado', sheet: 'Cerrada', edge: 'Inicio', ring: 'Parado' },
            peek: { title: 'Escanear código', aim: 'Pon el código dentro del marco', field: 'Número del código', barcode: 'Código', deep: 'Deep analyze', deepS: 'Abre el GPT de LOWiSPIKE en ChatGPT', note: 'Un vistazo dentro. La cámara sigue apagada.' },
            areas: { you: 'Yo', home: 'Tu día', food: 'Scan', shop: 'Compras', play: 'Volar', companion: 'Mi tarjeta', together: 'Comunidad', settings: 'Ajustes', extras: 'Bueno saber', new: 'Nuevo', end: 'Listo' } }
    };

    /* pure helpers (tests + tutorial.js) */
    const L = l => (l === 'de' || l === 'es') ? l : 'en';
    const fill = (s, v) => String(s || '').replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? String(v[k]) : m));
    function text(step, field, lang, vars) { const o = step && step[field]; if (!o) return ''; return fill(o[L(lang)] || o.en, vars); }
    /* the steps this person gets: condition names are resolved by ctx (e.g. { claimReady: true }) */
    /* the base tour: never the What's New part (Oct 25 2026: new features go into What's New, never into the base tour) and never
       more than MAX_BASE cards (tests/tutorial-short.test.cjs) */
    const MAX_BASE = 12;
    function base() { return STEPS.filter(s => s.area !== 'new'); }
    /* 10 Dec 2026: when: '!name' = only when that condition is NOT true (the plain last card where Home has no aquarium), so a
       context without the name (plan({})) keeps the card */
    const whenOk = (w, c) => !w || (w.charAt(0) === '!' ? !c[w.slice(1)] : !!c[w]);
    function plan(ctx) { const c = ctx || {}; return base().filter(s => whenOk(s.when, c)); }
    /* Skip: jump past the rest of this step's area */
    function skipIndex(list, i) { const a = list[i] && list[i].area; let j = i + 1; while (j < list.length && list[j].area === a) j++; return j; }
    function covered() { const m = {}; STEPS.forEach(s => (s.covers || []).forEach(f => { m[f] = s.id; })); Object.keys(NO_TUTORIAL).forEach(f => { if (!m[f]) m[f] = 'none'; }); return m; }
    /* a news.json / version.json news entry's tutorial field: a step id that exists, or {none: 'reason'} */
    function newsOk(tut) {
        if (typeof tut === 'string') return STEPS.some(s => s.id === tut);
        return !!(tut && typeof tut === 'object' && typeof tut.none === 'string' && tut.none.trim().length >= 8);
    }


    /* What's New as a mini tour (Oct 23 2026). news.json / version.json news "tour": [step ids] (falls back to [tutorial] when that
       is a step id). Returns the existing ids, in order, without repeats; the player puts new-intro first. */
    function tourOf(news) {
        const n = news || {}, raw = Array.isArray(n.tour) ? n.tour : (typeof n.tutorial === 'string' ? [n.tutorial] : []);
        const out = []; raw.forEach(id => { if (typeof id === 'string' && id !== 'new-intro' && STEPS.some(s => s.id === id && !s.when) && out.indexOf(id) < 0) out.push(id); });
        return out;
    }
    /* ONE What's New per launch (Oct 23 2026, Emmanuel: "keeps reappearing in a loop"): the news entry plus its history (bump-build
       keeps the last releases' {id, tour}), minus the ids this phone has seen, folded into one entry: every unseen id (all of them get
       marked seen together) and the union of their tours, newest release first. seen(id) -> true when already seen. null = nothing new. */
    function unseenNews(news, seen) {
        const n = news || {}, is = typeof seen === 'function' ? seen : () => false;
        if (!n.id) return null;
        const hist = (Array.isArray(n.history) ? n.history : []).filter(h => h && h.id);
        const all = [{ id: n.id, tour: tourOf(n) }].concat(hist.filter(h => h.id !== n.id).map(h => ({ id: h.id, tour: tourOf({ tour: h.tour }) })));
        const open = all.filter(h => !is(h.id));
        if (!open.length) return null;
        const tour = []; open.forEach(h => h.tour.forEach(id => { if (tour.indexOf(id) < 0) tour.push(id); }));
        return Object.assign({}, n, { ids: open.map(h => h.id), tour, history: undefined });
    }
    /* a release with no step of its own (a fix): one card in the same style with the start of its own news text */
    function newsCard(news) {
        const n = news || {}, t = {}, title = {}, cta = {};
        ['en', 'de', 'es'].forEach(l => {
            let s = String(((n.text || {})[l] || (n.text || {}).en || '')).split(/\n\s*\n/)[0].trim();
            /* sentences end at . ! ? followed by a space (Oct 24 2026: "How are you today?, plus ..." used to lose its first sentence,
               so the card started with ", plus") */
            const parts = s.replace(/([.!?\u2026])\s+/g, '$1\n').split('\n').filter(Boolean); let o = '';
            for (const p of parts) { if ((o + ' ' + p).trim().length > 200 && o) break; o = (o ? o + ' ' : '') + p; }
            o = o.trim(); if (o.length > 220) o = o.slice(0, 217).replace(/\s+\S*$/, '') + '…';
            t[l] = o; title[l] = UI[l].newsTitle; cta[l] = UI[l].newsDone;
        });
        return { id: 'news-card', area: 'new', target: null, covers: [], title, text: t, cta };
    }

    /* item 38: what a card asks of the user. try = the real control (tryIt), practice = a practice pad on the card,
       later = done after the tour (worded so), info = no gesture asked for now */
    const PRACTICE_HOW = ['tap', 'hold', 'touch', 'double', 'drag', 'swipe', 'pinch'];
    const LATER_MARK = { en: /\bafter the tour\b/i, de: /\bnach der Tour\b/i, es: /después del recorrido/i };
    /* words that ask for a gesture (EN text); a card matching this must be try, practice or later, or carry an info reason */
    const INSTRUCTION = /\b(tap|taps|hold|swipe|drag|pinch|slide|press|push|pushing|pull|steer|spread|touch|scan|snap|post|fly me|type|decorate)\b/i;
    function kind(s) { return s.tryIt ? 'try' : s.practice ? 'practice' : s.later ? 'later' : 'info'; }

    /* GESTURES id -> the step id that teaches it */
    function taught() { const m = {}; STEPS.forEach(s => (s.teaches || []).forEach(g => { if (!m[g]) m[g] = s.id; })); return m; }

    /* OFF (Oct 29 2026, Emmanuel on a call: remove the current tutorial for now, no update and no rebuild; he asks for a new one once
       the app is finished): while true, users cannot reach the guided tour anywhere. tutorial.js start() returns false, the
       auto start for new accounts (tutorial-auto.js) and the "Continue tutorial" pill (tutorial-resume.js) are not loaded, the
       Settings > Tutorial row and the Community welcome's Walkthrough card are hidden. What's New (news()) is not the tour and
       stays. The steps below are parked as they are: do not update, extend or replace them until he asks.
       ON again (4 Nov 2026, Emmanuel: "Restore the first-time guided tutorial for newly signed-in users ... Preserve a way to restart
       or continue it"): the auto start for new accounts, the Continue tutorial pill, Settings > Tutorial and the Community
       Walkthrough card are back. Accounts that finished setup before this build are still never forced into it. */
    const OFF = false;
    /* Nov 5 2026 (new tutorial): step ids that were merged or renamed. A tour left halfway on an old card (tutorial-auto.js / the
       Continue tutorial pill keep the step id in the account) continues on the card that took it over, not from the start. */
    const MOVED = { water: 'day', move: 'day', sleep: 'day' };
    function moved(id) { return (id && MOVED[id]) || id || ''; }
    /* 10 Dec 2026: the tour's last card is 'home' or 'done' depending on the Home it runs on; a tour left on the one continues on the
       other when the Home changed in between (reduced motion switched, another phone) */
    const LAST = ['home', 'done'];
    function lastIn(list, id) { if (LAST.indexOf(id) < 0) return -1; for (let k = (list || []).length - 1; k >= 0; k--) if (LAST.indexOf(list[k].id) >= 0) return k; return -1; }
    const api = { OFF, VERSION, MOVED, moved, LAST, lastIn, AREAS, STEPS, MAX_BASE, base, SHORT_SKIPS, NO_TUTORIAL, GESTURES, GESTURE_EXEMPT, UI, text, fill, plan, skipIndex, covered, newsOk, tourOf, newsCard, unseenNews, tryMatch, taught, TRY_CUE, tryResume, kind, PRACTICE_HOW, LATER_MARK, INSTRUCTION };
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) root.LowiTutorialSteps = api;
})(typeof window !== 'undefined' ? window : null);
