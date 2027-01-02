/* LOWiSPIKE service worker · app shell opens from the phone when it is the live build (Oct 28), static files cache-first, offline fallback. */
const SHELL_BUILD = "20270102-122053";
const CACHE = "lowispike-updates-20270102-122053";
const STATIC = ["community-room.css", "room-table.css", "room-table-core.js", "room-table.js", "community-tg.css", "one-sheet.css", "cycle-world.css", "cycle-care-core.js", "cycle-world.js", "misty-say.css", "misty-peak.js", "ate-this.css", "ate-this.js", "body-stats.css", "body-stats-core.js", "body-stats.js", "weight-journey.css", "weight-journey-core.js", "weight-journey.js", "tutorial.css", "tutorial-steps.js", "tutorial.js", "home-visit.css", "home-visit.js", "world-notes.js", "scroll-chain-fix.js", "gym-room.css", "gym-room.js", "gym-player.css", "o8-icons.js", "nutri-stats.css", "nutri-stats-core.js", "nutri-stats.js", "scan-swap-core.js", "better-pick-core.js", "meal-result.js", "food-photo-ai.js", "meal-photo.js", "meal-photo.css", "meal-journal.js", "meal-journal.css", "grocery-bucket-core.js", "grocery-bucket.js", "grocery-bucket.css", "string-pov.js", "misty-pop.css", "clean-view-core.js", "clean-view.js", "move-estimate-core.js", "move-bubble.js", "move-bubble.css", "misty-hunt.js", "hunt-count.js", "hunt-count.css", "misty-scale.js", "misty-scale.css", "misty-hints.js", "adventure.js", "mirror-move.css", "mirror-move-core.js", "mirror-hinge-core.js", "mirror-hinge.js", "mirror-move.js", "move-finish.css", "move-finish-core.js", "move-finish.js", "app-voice.js", "app-voice-data.js", "scan-screens.css", "onboarding-world.css", "liquid-glass.css", "liquid-glass.js", "style-sweep.css", "scan-glass.css", "scan-glass.js", "gpt-open.js", "tiktok-open.js", "realm-backdrop.css", "realm-backdrop-core.js", "realm-backdrop.js", "misty-hub.css", "read-time-core.js", "misty-hub.js", "community-chat-core.js", "profile-share-core.js", "account-sync-core.js", "name-heal-core.js", "community-chat-cloud.js", "chat-stick-core.js", "community-chat.js", "community-chat.css", "community-galaxy.js", "community-galaxy.css", "community-composer.css", "community-composer.js", "community-energy.css", "community-voice.css", "community-energy.js", "finch-extras.js", "finch-extras.css", "meal-db-core.js", "spirit-core.js", "lowi-icons.js", "lowi-icons.css", "spirit.js", "spirit.css", "meal-time.js", "meal-time.css", "herb-quests-core.js", "herb-quests.js", "herb-quests.css", "wardrobe.css", "herb-config.js", "herb-core.js", "herb-tamagotchi-core.js", "herb-shop-core.js", "herb-shop.js", "herb-shop.css", "herb-identity-core.js", "starter-core.js", "companion-birth-core.js", "companion-birth.js", "companion-birth.css", "herb-start.js", "herb-start.css", "herb-identity.js", "herb-identity.css", "herb-tamagotchi.js", "herb-tamagotchi-polish.js", "herb-tamagotchi-mount-fix.js", "cell-world.js", "cell-world.css", "herb-tamagotchi.css", "body-core.js", "swaflo-config.js", "scan-sort-core.js", "swaflo-core.js", "swaflo.js", "swaflo.css", "discovery-config.js", "discovery-core.js", "discovery.js", "discovery.css", "apple-ui.js", "apple-ui.css", "recipe-book.js", "updates.css", "weather-sky-core.js", "weather-sky.js", "weather-sky.css", "fast-bubble.js", "fast-bubble.css", "herb-touch.js", "herb-touch.css", "wide-layout.css", "living-home.js", "living-home.css", "daily-ritual.js", "daily-ritual.css", "body-trips.js", "body-trips.css", "top-bar.js", "top-bar.css", "body-world-3d.js", "body-world-3d-scene.js", "power-saver.js", "body-world-3d.css", "world-health-core.js", "inside-row.js", "season-core.js", "season.js", "season.css", "atmosphere-core.js", "atmosphere.js", "atmosphere.css", "arrival-core.js", "arrival-cards.js", "fast-edit-core.js", "fast-edit.js", "fast-edit.css", "xp-tap-core.js", "xp-tap.js", "xp-tap.css", "calm-sound-core.js", "sound-strings.js", "sound-strings.css", "region-pals-core.js", "region-pals.js", "region-pals.css", "world-audio-core.js", "world-audio.js", "world-audio.css", "world-mood-core.js", "world-mood.js", "world-mood.css", "companion-core.js", "companion.js", "companion.css", "arrival-cards.css", "body-world-regions.js", "body-world-regions.css", "vendor/three-0.160.1.module.min.js", "sun-meter.js", "sun-meter.css", "praise.js", "micro-book-core.js", "micro-book.js", "micro-book.css", "cell-room-core.js", "cell-room.js", "cell-room.css", "vendor/supabase-2.117.3.js", "vendor/zxing-0.21.3.min.js", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "world-home-core.js", "world-home.js", "world-home.css", "nav-moves.js", "back-swipe.js", "nav-moves.css", "galaxy-zoom.js", "community-spirit.js", "community-spirit.css", "misty-pad.js", "misty-pad.css", "misty-flight.js", "misty-galaxy.js", "galaxy-bubbles.js", "move-durations.css", "move-player.css", "move-player.js", "fy-embed.css", "fy-embed.js", "community-standout.css", "glass-nav.css", "cook-shop.css", "today-sheet.css", "shop-scan.css", "shop-scan-core.js", "scan-snap-core.js", "shop-scan.js", "store-picks-core.js", "own-entries.js", "shop-plan-core.js", "shop-plan.js", "shop-plan.css", "seller-zone.css", "seller-zone-data.js", "seller-zone-core.js", "seller-zone.js", "grocery-hunt-core.js", "grocery-hunt.js", "grocery-hunt.css", "name-estimate-core.js", "ingredient-core.js", "food-policy-core.js", "food-knowledge-core.js", "food-assess-core.js", "food-engine-core.js", "spike-core.js", "spike-catch.js", "spike-catch.css", "label-photos-core.js", "label-photos.js", "label-photos.css", "food-card-core.js", "food-card.css", "living-bubbles.js", "living-bubbles.css", "sym-home.js", "sym-home.css", "home-orbit-v2.js", "home-orbit-v2.css", "home-settings-sleep-v2.js", "community-me.js", "community-me.css", "settings-hub.css", "home-settings-sleep-v2.css", "home-blooms-v2.js", "gap-view.css", "gap-view.js", "home-blooms-v2.css", "bloom-ring.js", "bloom-ring.css", "misty-turn.js", "misty-face.js", "misty-panels.css", "misty-bloom.js", "misty-bump.js", "adventure-tiers.js", "care-board-core.js", "ranking-core.js", "ranking.js", "ranking.css", "hidden-accounts.js", "bot-accounts.js", "chat-humans-core.js", "people-directory-core.js", "people-directory.js", "people-directory.css", "misty-explore.js", "section-nav.css", "section-nav.js", "pw-reset.js", "bottom-close.js", "circle-games.css", "circle-games.js", "bottom-close.css", "readability-fit.css", "world-sci-core.js", "world-sci.js", "world-sci.css", "install-guide.css", "install-guide.js", "lis-push.css", "lis-push.js", "true-black.css", "true-black-core.js", "true-black.js", "galaxy-still.css", "galaxy-still-core.js", "galaxy-still.js", "home-stream.js", "home-stream/ripple.webp", "stream-ride.js", "stream-ride-sound.js", "stream-ride.css", "stream-ride/liquid.webp", "stream-ride/cell.webp", "stream-ride/bub1.webp", "stream-ride/bub2.webp", "stream-ride/bub3.webp"];
/* Oct 15 clean start: files the page asks for with ?v=<this build> never change, so they come straight from this build's cache
   (filled at install, or on first use) instead of a network round trip per file on every launch. A page from another build
   (?v=other) still goes to the network first, so old and new files never mix. */
STATIC.push("coach.css", "workout-room.css", "coach-core.js", "coach.js", "coach-library.json"); /* 30 Nov 2026 Start my day coach: own line, works offline */
STATIC.push("life-tree-core.js", "life-tree-art.js", "life-tree.js", "life-tree.css"); /* 29 Nov 2026 Tree of Life: own line */
STATIC.push("install-replay.js", "install-replay.css"); /* Nov 23 2026 Add to Home Screen replay */
STATIC.push("account-ask.js"); /* Dec 13 2026: the free account and the Home Screen, asked after the wow */
STATIC.push("play-first.js"); /* Dec 13 2026: a new visitor plays the game first */
STATIC.push("store-page.js", "store-page.css", "store/shot-1.webp", "store/shot-chat.webp", "store/shot-foryou.webp", "store/shot-circle.webp", "store/shot-studio.webp", "store/shot-mirror.webp", "store/shot-home.webp"); /* Nov 23 2026 store-style first page */
STATIC.push("door-return.js", "door-mode.js", "home-doors.js", "home-back.js", "sleep-door.js", "water-door.js", "fast-door.js", "cycle-door.js", "pmos-door.js", "camera-door.js", "door-live.js", "public-link.js"); /* 4 Dec 2026 focused doors: Studio as its own home-screen app, back to it after sign-in */
STATIC.push("lowi-design.css", "lowi-design.js"); /* 4 Dec 2026 shared design system for every door (DESIGN_SYSTEM.md) */
STATIC.push("meal-day.js"); /* 9 Dec 2026 "My day": a whole day of meals in the evening, no photo */
STATIC.push("review-ask.js", "review-ask.css", "review-voice/en.mp3", "review-voice/de.mp3", "review-voice/es.mp3"); /* Nov 23 2026 review ask */
STATIC.push("last-seen.js"); /* Nov 23 2026 when everyone was last online (People list): own line */
STATIC.push("store-ready.js", "privacy.html", "impressum.html"); /* Nov 3 App Store prep: AI consent, privacy policy + support page */
STATIC.push("foryou.css", "foryou-core.js", "inspo-core.js", "nibblo-core.js", "course.js", "video-recipes.js", "bento.css", "foryou.js", "foryou-stay.js"); /* Oct 24 For You: insulin-friendly rule + inspiration bot */
STATIC.push("rubberband.js", "spring.js"); /* Oct 25 iOS feel: shared springs + rubber band, own line */
STATIC.push("after-meal-checklist-core.js", "after-meal-checklist.js", "after-meal-checklist.css"); /* Oct 25 after-meal checklist: own line */
STATIC.push("evening-catchup-core.js", "evening-catchup.js", "evening-catchup.css"); /* Oct 26 evening catch-up (MAYA-HANDOFF 0.39): own line */
STATIC.push("meal-detail-core.js", "meal-detail.js", "meal-detail.css", "meal-edit.js", "meal-edit.css", "next-tap.js", "next-tap.css", "cook-film.js", "inside-film.js", "inside-worlds.js"); /* Oct 25 meal details on the spike label: own line */
STATIC.push("nibblo-idea-core.js", "nibblo-idea.js", "nibblo-idea.css"); /* Nov 11 Nibblo idea card (the bot left For You) */
STATIC.push("bot-recipe-core.js", "bot-recipe.js", "bot-recipe.css"); /* Oct 26 Community recipe cards: Open / Cook / Save / Add to kitchen (MAYA-HANDOFF 0.18) */
STATIC.push("community-remove-core.js", "community-remove.js", "community-remove.css"); /* Oct 25 admin Remove from community: own line */
STATIC.push("tutorial-demo.js", "tutorial-demo.css", "tutorial-flight.js"); /* Oct 25 short tour: the demo finger, the mocked Scan photo and her first flight */
STATIC.push("fresh-scrim.js"); /* Oct 25 bug hunt BH-025: a fresh backdrop ignores the 2nd tap of a double tap, own line */
STATIC.push("tutorial-voice.js", "tutorial-voice.css", "tutorial-voice-data.js", "tutorial-show.js", "tutorial-auto.js", "tutorial-resume.js"); /* Oct 26: the speaker on every tutorial card ships with the build, so a slow connection right after an update cannot leave a card without it */
STATIC.push("cook-tab-order.js"); /* Oct 26 Cook opens on its first tab, tabs held and moved like Community's (MAYA-HANDOFF 0.29): own line */
STATIC.push("cart-core.js"); /* Oct 26 Supermarket Cart (Warenkorb): own line */
STATIC.push("carousel-core.js"); /* Nov 6 carousel posts in For You (up to 6 photos): own line */
STATIC.push("last-meal-ask.js", "last-meal-ask.css"); /* Nov 6 2026 "Last meal today?" after Log as eaten: own line */
STATIC.push("missing-pulse.js", "missing-pulse.css"); /* Nov 6 2026 the Home bubble for what is missing pulses: own line */
STATIC.push("hold-ring.js", "hold-ring.css"); /* Nov 6 2026 the hold ring on Home: own line */
STATIC.push("chat-react-who.js", "chat-react-who.css"); /* Nov 7 2026 who reacted (long press on a reaction): own line */
STATIC.push("chat-photo-save.js", "chat-photo-save.css"); /* Nov 7 2026 hold a chat photo to save it: own line */
STATIC.push("food-names-core.js"); /* Oct 26 food names in the app language (cart + Give a hand): own line */
STATIC.push("meal-pop-core.js", "meal-pop.css"); /* 28 Dec the stats popup in the Community composer: own line */
STATIC.push("photo-box.js", "chat-send.css"); /* 28 Dec a chat photo waits here until it is really sent: own line */
STATIC.push("faw-core.js", "post-link-core.js", "foryou-rail.css", "carousel-review.js", "share-sheet.js", "haptics.js", "design-pass.css", "story-card.js", "onboarding-calm.css"); /* faw-core.js: the Kitchen's recipes, built by tools/fakeaway; the Fakeaway week itself is out of the app since 1 Jan 2027 */
STATIC.push("foryou-ig.css"); // Nov 21 2026: For You Instagram layout
STATIC.push("chat-meal-post.css"); // Nov 21 2026: meal photo posts in the chat
STATIC.push("chat-post-save.js"); // Nov 22 2026: save chat photo posts
STATIC.push("lowi-ask.js"); // Nov 22 2026: the app AI chat
STATIC.push("foryou-bar.js"); // Nov 21 2026: For You circle row comes back on scroll up
STATIC.push("mic-dictate.css", "mic-session.js", "mic-dictate-core.js", "mic-dictate.js"); /* Oct 26 mic dictation in text fields: own line */
STATIC.push("launch/home-poster.webp"); /* Dec 12 launch cover: the still picture of the companion's world (index.html #lwShellCss) */
STATIC.push("quick-tour.js", "quick-tour.css"); /* Oct 26 Quick tour video sheet (MAYA-HANDOFF 0.38): own line; the .mp4 itself is never precached */
STATIC.push("evo-card.js", "evo-card.css"); /* Nov 5 collectible evolution cards (opened from the Evolution path): own line */
STATIC.push("her-level.js"); /* 15 Dec 2026 her level on Home, one tap to her page and card: own line */
STATIC.push("cell-medusa.js", "cell-jelly-3d.js", "jelly-home.js", "room-frost.css", "jelly-voice.js", "jelly-talk.js", "jelly-things.js", "jelly-film.js", "jelly-garden.js", "companion-portrait.js"); /* Dec 8 his Cell Jellyfish forms (the companion art): own line */
STATIC.push("festive-core.js"); /* 15 Dec 2026: birthdays */
STATIC.push("chat-birthday.js", "chat-birthday.css"); /* 15 Dec 2026: birthdays in the Community room */

STATIC.push("birthday.js"); /* 15 Dec 2026: your own birthday at Home (the star-sign moment, the present, the garden) */

STATIC.push("screen-time-core.js", "screen-time.js", "screen-time.css"); /* 16 Dec 2026: the Screen time room of the widget room */
STATIC.push("her-needs-core.js", "her-needs.js"); /* 19 Dec 2026: her needs, her death and the next one */
STATIC.push("chat-card-companion.js", "chat-card-companion.css"); /* 19 Dec 2026: the sender's companion roams the free space of a chat card */
STATIC.push("follow-meals-core.js", "follow-meals.js", "follow-meals.css"); /* 19 Dec 2026: follow what others cook, a recipe from a meal photo */
STATIC.push("share-in.css", "share-in-core.js", "share-in.js", "share-in/index.html"); /* 20 Dec 2026: a shared video link into For You (share sheet page, Paste link, the shortcut key) */
STATIC.push("friends-aquarium-core.js", "friends-aquarium.js"); /* 20 Dec 2026: their companions in your water */
STATIC.push("lowi-ampel.js", "lowi-ampel.css"); /* 20 Dec 2026: the LOWiSCORE strip */
STATIC.push("profile-page.js", "profile-page.css"); /* 20 Dec 2026: a person's page, their link-in-bio food feed */
STATIC.push("avatar-photo.js"); /* 29 Dec 2026: the profile picture, kept the way it was uploaded */
STATIC.push("page-kit-core.js", "page-kit.js", "page-kit.css"); /* 24 Dec 2026: the creator page: links, social, codes, contact, Impressum */
STATIC.push("page-import-core.js", "page-guide-core.js", "page-guide.js"); /* 24 Dec 2026: My page is a guide, and links come over from Linktree */

STATIC.push("keyboard-fit.js", "keyboard-fit.css"); /* 20 Dec 2026: every text field fits the phone's keyboard (its place, the Studio frame, the send tap) */
STATIC.push("friends-aquarium-3d.js"); /* 20 Dec 2026: the visitors swim in the cave as real bodies */

STATIC.push("one-door.js", "one-door.css"); /* 20 Dec 2026: the one sign-up sheet and the visitor page it serves */
STATIC.push("ai-photo-core.js", "ai-photo.css"); /* 29 Dec 2026 is this picture made by AI (the label): own line */
STATIC.push("food-points-core.js"); /* 29 Dec 2026: what a food photo pays: own line */
STATIC.push("my-stats-core.js", "my-stats.js", "my-stats.css"); /* 20 Dec 2026: My days, the self-care stats in the widget room */
STATIC.push("ward-box.css"); /* 30 Dec 2026: the widget room as bento boxes */
STATIC.push("instant.css"); /* 30 Dec 2026: every page, sheet and tab is there the moment you tap */
STATIC.push("page-flags.js"); /* 30 Dec 2026: what is open, as marks on html (no html:has rules) */
STATIC.push("launch-shot.js"); /* 30 Dec 2026: the picture of the chat the next opening starts with */
STATIC.push("bento-app.css"); /* 30 Dec 2026: Chat, For You and Ranking as boxes */
STATIC.push("ai-share.js"); /* 30 Dec 2026: what is still free from the app's AI today, chat and Studio */
STATIC.push("copied.js", "copied.css", "invite.js", "invite.css", "media/muse-friends.webp"); /* 1 Jan 2027: "Copied! Now paste it", app and Studio */
STATIC.push("notice.js", "notice.css"); /* 30 Dec 2026: the one notice and the red box, app and Studio */
STATIC.push("settings-box.css"); /* 30 Dec 2026: the pages behind Settings as bento boxes */

STATIC.push("cycle-food-core.js", "cycle-widget.js"); /* 20 Dec 2026: the cycle widget in the widget room */
STATIC.push("cycle-room.css"); /* 24 Dec 2026: the Cycle room's look (the rules moved out of cycle-widget.js) */
STATIC.push("eat-kitchen.js", "eat-kitchen.css", "cook-bento.css", "cook-slides.js", "cook-slides.css", "eat-core.js", "eat-recipes.js", "eat-pics.js", "eat-shop.js", "eat-gift.js"); /* 1 Jan 2027: the Kitchen, in place of the Food room */
STATIC.push("stone-letters-core.js", "stone-carve.js", "stone-letters.js", "fonts/caveat-600.woff2"); /* Dec 9 letters on stone (the public page mail/ is not precached: it is for visitors) */
STATIC.push("ride-hands-free-core.js", "ride-hands-free.js", "ride-race-core.js", "ride-race.js", "ride-board.js", "ride-lobby.js"); /* Dec 9 play without hands (the model files in vendor/mediapipe-0.10.14 stay out: the browser cache keeps them) */
STATIC.push("misty-sheet-core.js", "misty-sheet.js", "misty-history.js"); /* Nov 5 Misty sheet Today/History tabs: own line */
STATIC.push("day-recap-core.js", "day-recap.js", "day-recap.css"); /* Oct 26 Day recap (MAYA-HANDOFF 0.40): own line */
STATIC.push("meal-sheet.css"); /* Oct 27 calm Log meal sheet: own line */
STATIC.push("crash-log.js"); /* Oct 28 item 29 light crash log (Profil > Über & Hinweise): own line */
STATIC.push("you-stats-core.js", "you-stats.js", "you-stats.css"); /* Oct 27 You & companion stats: own line */
STATIC.push("feedback-core.js", "feedback.js", "feedback.css"); /* Nov 5 2026 Settings feedback + owner Feedback inbox: own line */
STATIC.push("back-stack.js"); /* 9 Dec 2026: Back = one step, own line */
STATIC.push("companion-cam-scan.js", "companion-cam-core.js", "companion-cam.js", "companion-cam.css"); /* 9 Dec 2026 her in the main camera (Scan Video tile): own line */
STATIC.push("sheet-page.css"); /* 9 Dec 2026: every sheet is a page, own line */
STATIC.push("sheet-style.css"); /* Nov 5 2026 shared pop-up shell, loaded after every older style sheet: own line */
STATIC.push("photo-penalty.js"); /* 31 Dec 2026: the same meal twice, own line */
STATIC.push("video-ready.js"); /* 29 Dec 2026: "your video is ready", in the app and in the Studio */
STATIC.push("kitchen-core.js"); /* Oct 24 Kitchen in Shop: on its own line so it never collides with the build stamp next to the STATIC line */
const OWN = STATIC.filter(f => /\.(js|css)$/.test(f) && f.indexOf("vendor/") !== 0), PLAIN = STATIC.filter(f => OWN.indexOf(f) < 0);
/* 7 Dec 2026 his home in 3D (home-stream.js): its panorama, kept for offline the first time Home shows it (the page asks for it at
   once, so it is never downloaded twice), and its still picture for a phone without the 3D world */
const ON_USE = ["home-stream/home-front.webp", "home-stream/home-front-aux.webp", "home-stream/home-round.webp", "home-stream/home-round-aux.webp", "home-stream/home-still.webp"];
self.addEventListener("install", e => {
  self.skipWaiting();
  /* Oct 15: the page itself goes into this build's cache too, so an offline launch right after an update
     still opens the app (activate deletes the old cache that held the last page). */
  e.waitUntil(caches.open(CACHE).then(c => Promise.all([c.addAll(PLAIN).catch(() => {}),
    fetch(scopePath, {cache:"no-cache", credentials:"same-origin"}).then(r => r && r.ok ? c.put(scopePath, r) : null).catch(() => {})].concat(OWN.map(f => {
    const u = f + "?v=" + SHELL_BUILD;
    return fetch(u, {cache:"no-cache"}).then(r => r && r.ok ? Promise.all([c.put(u, r.clone()), c.put(f, r)]) : null).catch(() => {});
  })))));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.indexOf("lowispike-steps") !== 0 && k !== "lowi-handoff").map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const scopePath = new URL(self.registration.scope).pathname;
const PAGE_WAIT = 1500; /* ms a launch waits for the network before it opens the saved page */
const LIVE_WAIT = 700; /* Oct 28: ms a launch waits to hear which build is live before it opens the saved page */
/* Oct 28 fast launch: the live build id is version.json's first key, so 64 bytes are enough (GitHub Pages answers 206). */
function liveBuild(){
  return fetch("version.json?t=" + Date.now(), {cache:"no-store", headers:{Range:"bytes=0-63"}}).then(r => {
    if (!r || !(r.ok || r.status === 206) || !r.body) return null;
    const rd = r.body.getReader(), dec = new TextDecoder(); let txt = "";
    const step = () => rd.read().then(({done, value}) => {
      if (value) txt += dec.decode(value, {stream:true});
      const m = /"build"\s*:\s*"(\d{8}-\d{6})"/.exec(txt);
      if (m || done || txt.length > 4096) { try { rd.cancel(); } catch (x) {} return m ? m[1] : null; }
      return step();
    });
    return step();
  }).catch(() => null);
}
/* the build the saved page belongs to: <meta name="lowi-build"> sits in its first kilobyte */
function pageBuild(res){
  try {
    const rd = res.clone().body.getReader(), dec = new TextDecoder(); let txt = "";
    const step = () => rd.read().then(({done, value}) => {
      if (value) txt += dec.decode(value, {stream:true});
      const m = /name="lowi-build"\s+content="(\d{8}-\d{6})"/.exec(txt);
      if (m || done || txt.length > 16384) { try { rd.cancel(); } catch (x) {} return m ? m[1] : null; }
      return step();
    });
    return step().catch(() => null);
  } catch (x) { return Promise.resolve(null); }
}
/* Oct 21 (affiliate blueprint): only the app shell address is "the page". Before, every navigation counted, so opening another
   page of the site (blueprint.html, 404.html) saved THAT page as the app shell, and the next slow or offline launch opened it
   instead of the app. Other pages now go straight to the network, untouched by this worker. */
/* 2 Jan 2027 (somebody tapped "Your Kitchen is filled in" and stood in the old, empty kitchen of days ago: the saved page opens first and the
   new one only the next time). Two rules for who was away: a push brings the newest build onto the phone before it is tapped (freshen), and a
   saved page older than two days lets a newer one go first, for FRESH_WAIT at most. Who opens the app every day keeps the instant start. */
const OLD_PAGE = 48 * 3600000, FRESH_WAIT = 4000;
const buildAge = b => { const m = /^(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)/.exec(String(b || "")); return m ? Date.now() - Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]) : 0; };
function freshen(){ try { return Promise.resolve(self.registration.update()).catch(() => null); } catch (x) { return Promise.resolve(null); } }
function isShell(url){ return url.pathname === scopePath || url.pathname === scopePath + "index.html"; }
function isPage(req, url){ return isShell(url); }
async function stampPage(res){
  // The loaded HTML is authoritative; never relabel stale HTML as a new app build.
  return res;
}
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url); if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith("/version.json") || url.pathname.endsWith("/sw.js")) return;
  /* Oct 26 (MAYA-HANDOFF 0.38): video goes straight to the network. Safari plays <video> with Range requests, and a cached
     or re-wrapped 200 answer breaks playback on iPhone; the Quick tour mp4 is also too big to cache. */
  if (/\.(mp4|m4v|webm|mov)$/i.test(url.pathname)) return;
  if (/\/school-audio\/(?:[^/]+\/)?[^/]+\.mp3$/.test(url.pathname)) return;   /* 29 Dec 2026: the School's voice notes, for the same reason */
  if (/\/tour-voice\/[^/]+\/[^/]+\.mp3$/.test(url.pathname)) return;   /* 30 Dec 2026: the Studio tour's voice, fetched whole by the page */
  if (url.searchParams.get("v") === SHELL_BUILD && /\.(js|css)$/.test(url.pathname)) {
    e.respondWith(caches.open(CACHE).then(c => c.match(req).then(hit => hit || fetch(req).then(res => { if (res && res.ok) c.put(req, res.clone()); return res; }).catch(() => caches.match(url.origin + url.pathname).then(r => r || Response.error())))));
    return;
  }
  /* 12 Dec 2026 (rd-launch): a file asked for with any ?v= stamp never changes under that exact address (true-black.css, galaxy-still.js
     in <head> are stamped with their own older build), so it comes from the phone too: before, these render-blocking head files went
     to the network on every launch. Kept under its full address in this build's cache. */
  if (url.searchParams.has("v") && /\.(js|css)$/.test(url.pathname)) {
    e.respondWith(caches.open(CACHE).then(c => c.match(req).then(hit => hit || fetch(req).then(res => { if (res && res.ok) c.put(req, res.clone()); return res; }))).catch(() => fetch(req)));
    return;
  }
  if (["body-stats.css", "body-stats-core.js", "body-stats.js", "weight-journey.css", "weight-journey-core.js", "weight-journey.js", "nutri-stats.css", "nutri-stats-core.js", "nutri-stats.js", "tutorial.css", "tutorial-steps.js", "tutorial.js", "home-visit.css", "home-visit.js", "community-room.css", "community-tg.css", "misty-pop.css", "clean-view-core.js", "clean-view.js", "move-estimate-core.js", "move-bubble.js", "move-bubble.css", "onboarding-world.css", "liquid-glass.css", "liquid-glass.js", "style-sweep.css", "scan-glass.css", "scan-glass.js", "community-chat-core.js", "community-chat-cloud.js", "chat-stick-core.js", "community-chat.js", "community-chat.css", "community-galaxy.js", "community-galaxy.css", "community-composer.css", "community-composer.js", "community-energy.css", "community-voice.css", "community-energy.js", "meal-db-core.js", "spirit-core.js", "lowi-icons.js", "lowi-icons.css", "spirit.js", "spirit.css", "meal-time.js", "meal-time.css", "herb-quests-core.js", "herb-quests.js", "herb-quests.css", "wardrobe.css", "herb-config.js", "herb-core.js", "herb-tamagotchi-core.js", "herb-shop-core.js", "herb-shop.js", "herb-shop.css", "herb-identity-core.js", "starter-core.js", "companion-birth-core.js", "companion-birth.js", "companion-birth.css", "herb-start.js", "herb-start.css", "herb-identity.js", "herb-identity.css", "herb-tamagotchi.js", "herb-tamagotchi-polish.js", "herb-tamagotchi-mount-fix.js", "cell-world.js", "cell-world.css", "herb-tamagotchi.css", "body-core.js", "swaflo-config.js", "scan-sort-core.js", "swaflo-core.js", "swaflo.js", "swaflo.css", "discovery-config.js", "discovery-core.js", "discovery.js", "discovery.css", "apple-ui.js", "apple-ui.css", "recipe-book.js", "updates.css", "weather-sky-core.js", "weather-sky.js", "weather-sky.css", "fast-bubble.js", "fast-bubble.css", "herb-touch.js", "herb-touch.css", "wide-layout.css", "living-home.js", "living-home.css", "daily-ritual.js", "daily-ritual.css", "body-trips.js", "body-trips.css", "top-bar.js", "top-bar.css", "body-world-3d.js", "body-world-3d-scene.js", "power-saver.js", "body-world-3d.css", "world-health-core.js", "inside-row.js", "season-core.js", "season.js", "season.css", "atmosphere-core.js", "atmosphere.js", "atmosphere.css", "arrival-core.js", "arrival-cards.js", "fast-edit-core.js", "fast-edit.js", "fast-edit.css", "xp-tap-core.js", "xp-tap.js", "xp-tap.css", "calm-sound-core.js", "sound-strings.js", "sound-strings.css", "region-pals-core.js", "region-pals.js", "region-pals.css", "world-audio-core.js", "world-audio.js", "world-audio.css", "world-mood-core.js", "world-mood.js", "world-mood.css", "companion-core.js", "companion.js", "companion.css", "arrival-cards.css", "body-world-regions.js", "body-world-regions.css", "sun-meter.js", "sun-meter.css", "praise.js", "micro-book-core.js", "micro-book.js", "micro-book.css", "cell-room-core.js", "cell-room.js", "cell-room.css", "/", "world-home-core.js", "world-home.js", "world-home.css", "nav-moves.js", "back-swipe.js", "nav-moves.css", "galaxy-zoom.js", "shop-scan.css", "shop-scan-core.js", "scan-snap-core.js", "shop-scan.js", "store-picks-core.js", "own-entries.js", "shop-plan-core.js", "shop-plan.js", "shop-plan.css", "seller-zone.css", "seller-zone-data.js", "seller-zone-core.js", "seller-zone.js", "grocery-hunt-core.js", "grocery-hunt.js", "grocery-hunt.css", "name-estimate-core.js", "ingredient-core.js", "food-policy-core.js", "food-knowledge-core.js", "food-assess-core.js", "food-engine-core.js", "spike-core.js", "spike-catch.js", "spike-catch.css", "label-photos-core.js", "label-photos.js", "label-photos.css", "food-card-core.js", "food-card.css", "living-bubbles.js", "living-bubbles.css", "glass-nav.css", "misty-panels.css", "misty-bloom.js", "true-black.css", "true-black-core.js", "true-black.js", "galaxy-still.css", "galaxy-still-core.js", "galaxy-still.js"].some(s => url.pathname.endsWith("/" + s))) {
    e.respondWith(fetch(req, {cache:"no-cache"}).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return res; }).catch(() => caches.match(req).then(r => r || Response.error())));
    return;
  }
  /* Oct 23 (Seller Zone photos): a product photo never changes under its name, so once loaded it comes from the phone, also
     offline and after updates (the cache name starts with lowispike-steps, which activate keeps). No repeat downloads. */
  if (url.pathname.indexOf("/seller-zone-img/") >= 0) {
    e.respondWith(caches.open("lowispike-steps-seller-img").then(c => c.match(req).then(hit => hit || fetch(req).then(res => { if (res && res.ok) c.put(req, res.clone()); return res; }))).catch(() => fetch(req)));
    return;
  }
  /* Nov 8 2026: the shared Fakeaway week (fakeaway/) is its own page, never the app: network first, the last copy offline */
  if (url.pathname.indexOf("/fakeaway/") >= 0 && req.method === "GET") {
    const key = url.origin + url.pathname.replace(/index\.html$/, "");
    e.respondWith(fetch(req, {cache:"no-cache"}).then(res => { if (res && res.ok && res.type !== "opaque") { const cp = res.clone(); caches.open("lowispike-steps-fakeaway").then(c => c.put(key, cp)); } return res; })
      .catch(() => caches.open("lowispike-steps-fakeaway").then(c => c.match(key)).then(r => r || Response.error())));
    return;
  }
  /* 20 Dec 2026 (share-in): the page the system share sheet opens (manifest share_target -> share-in/?url=...). It is its own tiny page,
     never the app: the copy from this build's cache opens at once (the shared link rides in the address, which the cache ignores), so
     sharing works on a bad connection too; without a copy it comes from the network. The worker reads nothing from the address. */
  if (req.mode === "navigate" && /\/share-in\/(index\.html)?$/.test(url.pathname)) {
    e.respondWith(caches.match(scopePath + "share-in/index.html").then(hit => hit || fetch(scopePath + "share-in/index.html", {cache:"no-cache"})).catch(() => fetch(req)));
    return;
  }
  if (req.mode === "navigate" && !isShell(url)) return;
  if (isPage(req, url)) {
    /* Oct 21 (open instantly; Oct 28 below goes further): still network first, but a launch no longer waits on a slow or half-dead connection. If the network
       has not answered within PAGE_WAIT, the copy of the page saved on the phone opens, and the network answer still refreshes that
       copy in the background. The opened page names its own build, so the usual "New version" check takes it from there. A tapped
       update (?v=<build>) and a first launch with nothing saved still wait for the network. */
    /* Oct 28 (Emmanuel: "Die Öffnung der App dauert zu lange, es ist so 2 Sekunden weiß"): the page is about 1.7 MB on the wire, and
       every launch downloaded all of it before the app could start. Now the worker only asks the server which build is live (the first
       64 bytes of version.json, one tiny request). Same build as the page saved on the phone: that saved page opens straight away,
       nothing is downloaded. A newer build (a release since the last launch): the new page comes from the network as before, so
       "close and reopen" still brings every update. No answer within LIVE_WAIT (offline, bad signal): the saved page opens and the
       network refreshes it in the background for next time. A tapped update (?v=<build>) and a first launch still use the network. */
    const netGo = () => fetch(url.pathname + url.search, {cache:"no-cache", credentials:"same-origin"}).then(stampPage).then(res => {
      if (res && res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(scopePath, cp)); }
      return res;
    });
    const saved = () => caches.match(scopePath).then(r => r || Response.error());
    if (url.searchParams.has("v")) { e.respondWith(netGo().catch(saved)); return; }
    /* 12 Dec 2026 (rd-launch, owner's launch video: about a second of black before anything): the app shell is cache-first. The page
       saved on the phone opens at once, without waiting for any answer from the network; the build check runs beside it and, when a
       newer build is live (or no answer comes within LIVE_WAIT), the new page is downloaded in the background for the next launch.
       Releases are silent, so an update now arrives one launch later (or quietly after 10 minutes away, index.html quietLoad). */
    e.respondWith(caches.match(scopePath).then(hit => {
      if (!hit) return netGo().catch(saved);
      let t = 0; const slow = new Promise(r => { t = setTimeout(() => r(null), LIVE_WAIT); });
      let known = null; const old = new Promise(r => { known = r; });   /* as soon as it is clear which page to open: the new one on its way, or null */
      const check = Promise.all([Promise.race([liveBuild(), slow]), pageBuild(hit)]).then(([live, have]) => {
        clearTimeout(t);
        if (live && have && live <= have) { known(null); return null; }
        const fresh = netGo().catch(() => null); known(live && buildAge(have) > OLD_PAGE ? fresh : null);
        return fresh;
      }).catch(() => { known(null); return null; });
      try { e.waitUntil(check); } catch (x) {}
      if (buildAge(SHELL_BUILD) <= OLD_PAGE) return hit;
      return Promise.race([old.then(r => (r && r.ok ? r : hit)), new Promise(r => setTimeout(() => r(hit), FRESH_WAIT))]);
    }).catch(() => netGo().catch(saved)));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res && res.ok && (STATIC.some(s => url.pathname.endsWith("/" + s)) || ON_USE.some(s => url.pathname.endsWith("/" + s)))) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
    return res;
  })));
});
const N1P_FN = "https://vnfwmifmsfecascwaody.supabase.co/functions/v1/n1-push";
const N1P_PUB = "BLNmn2O2yRpMS7JukbXrgnYu157fNv317XnjgtVWzEyLuWMBupmX4Q1a0wid-4r6p0uGk8sVI0gMdl2uzlAREsA";
if(typeof importScripts==="function")importScripts("world-home-core.js","herb-config.js","herb-core.js","herb-tamagotchi-core.js");
function herbReminderClaim(now){
  return new Promise(resolve=>{
    if(typeof indexedDB==="undefined"){resolve(null);return;}
    const request=indexedDB.open("lowi-herb-reminders",1);
    request.onupgradeneeded=()=>request.result.createObjectStore("state");
    request.onerror=()=>resolve(null);
    request.onsuccess=()=>{
      const db=request.result,tx=db.transaction("state","readwrite"),store=tx.objectStore("state"),c=store.get("config");let delivery=null;
      c.onsuccess=()=>{const config=c.result;if(!config||!config.tz||!self.LowiHerbTamagotchiCore)return;
        const r=store.get("delivered");r.onsuccess=()=>{const window=self.LowiHerbTamagotchiCore.reminderWindow(now,config.tz,r.result);
          if(window.allowed){store.put(window.day,"delivered");delivery=config;}};};
      tx.oncomplete=()=>{db.close();resolve(delivery);};tx.onerror=()=>{db.close();resolve(null);};tx.onabort=()=>resolve(null);
    };
  });
}
/* 20 Dec 2026: a meal idea from someone else (n1-push idea.ts, tag "lowi-i") is the day's one reminder, so the companion's own daily
   reminder (above) counts as given for today on this phone. q may now carry a message id ("meal:<id>"), so it keeps up to 80 characters. */
function herbReminderSpend(now){
  return new Promise(resolve=>{
    if(typeof indexedDB==="undefined"){resolve(false);return;}
    const request=indexedDB.open("lowi-herb-reminders",1);
    request.onupgradeneeded=()=>request.result.createObjectStore("state");
    request.onerror=()=>resolve(false);
    request.onsuccess=()=>{
      const db=request.result,tx=db.transaction("state","readwrite"),store=tx.objectStore("state"),c=store.get("config");let done=false;
      c.onsuccess=()=>{const config=c.result;if(!config||!config.tz||!self.LowiHerbTamagotchiCore)return;
        const day=self.LowiHerbTamagotchiCore.reminderWindow(now,config.tz,null).day;if(day){store.put(day,"delivered");done=true;}};
      tx.oncomplete=()=>{db.close();resolve(done);};tx.onerror=()=>{db.close();resolve(false);};tx.onabort=()=>resolve(false);
    };
  });
}
/* 25 Oct 2026 (phone notifications, four pillars): the push handler shows what the server sends. Since Oct 14 it ignored
   every payload and stayed silent unless a herb reminder was due, so no companion push was ever seen (and iOS takes the
   subscription away after silent pushes). Payload from n1-push: {t: title, b: body, q: where a tap goes, tag}. A push
   without a payload still runs the herb reminder, and if that has nothing either, shows a plain line instead of nothing. */
self.addEventListener("push", e => {
  e.waitUntil(freshen());
  let d = null;
  try { d = e.data ? e.data.json() : null; } catch (x) { d = null; }
  if (d && typeof d.t === "string" && d.t) {
    const tag = typeof d.tag === "string" && d.tag ? d.tag.slice(0, 40) : "lowi-n1";
    e.waitUntil(self.registration.showNotification(d.t.slice(0, 80), {
      body: typeof d.b === "string" ? d.b.slice(0, 240) : "", tag, renotify: true,
      icon: "icon-192.png", badge: "icon-192.png", lang: typeof d.l === "string" ? d.l : undefined,
      data: { q: typeof d.q === "string" ? d.q.slice(0, 80) : "", tab: d.q === "foryou" ? "foryou" : "" }
    }).then(() => tag === "lowi-i" ? herbReminderSpend(Date.now()) : null));
    return;
  }
  e.waitUntil(herbReminderClaim(Date.now()).then(config => {
    if (config) return self.registration.showNotification(config.name || "Your companion", { body: self.LowiHerbTamagotchiCore.reminder(config), icon: "icon-192.png", badge: "icon-192.png", tag: "lowi-herb-daily", data: { q: "", herbHome: true } });
    /* fallback: never a silent push */
    return self.registration.showNotification("LOWiSPIKE", { body: "\u{1FAE7}", tag: "lowi-n1", icon: "icon-192.png", badge: "icon-192.png", data: { q: "home" } });
  }).catch(() => self.registration.showNotification("LOWiSPIKE", { body: "\u{1FAE7}", tag: "lowi-n1", icon: "icon-192.png", data: { q: "home" } })));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const d = e.notification.data || {};
  /* Oct 28 2026: an older chat notification (q "", tab "foryou") opens Community chat, not Home */
  const q = typeof d.q === "string" && d.q ? d.q : d.tab === "foryou" ? "community" : "";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    for (const c of list) {
      if ("focus" in c) {
        try { c.postMessage(d.herbHome ? { n1go: "", herbHome: true } : { n1go: q }); } catch (x) {}
        return c.focus();
      }
    }
    /* cold start: keep where the push wanted to go (before 25 Oct this always opened ?herb=1 and lost it) */
    return self.clients.openWindow(self.registration.scope + (d.herbHome ? "?herb=1" : q ? "?n1go=" + encodeURIComponent(q) : ""));
  }));
});
self.addEventListener("pushsubscriptionchange", e => {
  const k = N1P_PUB.replace(/-/g, "+").replace(/_/g, "/"), r = atob(k + "=".repeat((4 - k.length % 4) % 4)), key = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) key[i] = r.charCodeAt(i);
  e.waitUntil(self.registration.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: key}).then(sub =>
    fetch(N1P_FN, {method: "POST", headers: {"Content-Type": "text/plain;charset=UTF-8"}, body: JSON.stringify({a: "save", sub: sub.toJSON(), st: {}})})).catch(() => {}));
});

