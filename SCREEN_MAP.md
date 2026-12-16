# LOWiSPIKE screen and flow map

## Global shell

The app is a single document with a persistent header and bottom navigation. The center Scan control has the companion bubble above it. The header avatar opens Profile; the atmosphere button controls visual appearance. A primary tab is a game screen, while secondary material opens in a bottom sheet or focused full-screen layer.

On phones, essential content should fit between the safe-area header and bottom navigation. Tablet/desktop may retain multi-column or longer layouts. The bottom navigation must never cover tappable content.

## Primary destinations

### Today (`tab-home`)

Purpose: show the user's living status and one clear next action.

Phone hierarchy:

1. Compact living-herb strip with stage, name, zodiac treatment, XP progress, and one current line.
2. Date/greeting.
3. Daily Quest board with the next unfinished quest.
4. Fasting card when active.
5. Six compact entry tiles: Check-ins, Meals, Your plate, Medicine, Shopping, Extras.

Secondary content opens through `LowiG2H` sheets. “All quests” is a sheet. The herb strip and floating Scan bubble represent the same companion; never show two creatures.

States: first-time/onboarding, signed out, no active fast, active fast, all quests complete, evening close-day invitation, storage unavailable, and update/install notice.

### Community (`tab-foryou`)

Inner sections are Chat, For You, and Leaderboard. Their order may be customized.

Since 9 Dec 2026 the top row is Chat · For You · Circle · Feed · Profile (Profile opens the Settings page, `community-me.js`); + New post is the round + at the bottom right of For You only. Feed is a full-width page like an Instagram profile: bubble, name and counts, sign line, Edit profile / Share profile / Edit posts, Photos / Links / Saved, the grid, then "About you" (level, weight journey, birthday, sign, option buttons) under it.

Since 12 Dec 2026 (redesign Phase 5, flag `lowi.redesign.p5`, `community-feed.js`): Community is the start tab and one full-screen feed `#cfFeed` over the chat pane: big title "Community", your avatar (opens the profile sheet `#cfProfile`) and a ⋯ menu (Your profile, Community settings; Secret Santa left the app 13 Dec 2026) top right; who posted today; posts newest first with photo/meal pill/pet label, a heart with the likers' faces (hearts only since 13 Dec 2026, no counts, no times), comments and Save recipe. The dock's pill is public here (`LowiTalkBar` mode 'public': globe, "Write to everyone", white Send arrow, "Everyone in Community sees this" while writing; typing and recording are the bar's own states); Home <-> Community cross-fades while the dock stays put. The old top row, composer and For You are hidden, not deleted.

- Chat: internally scrolling message list, replies, mentions, reactions, member profiles, and composer above the bottom navigation.
- Einkaufen > Supermarkt: since 11 Nov 2026 a game market with four stations (Regale, Korb, Kühlschrank, Tisch; `market-game.js`); "Einfache Liste" shows the plain list.
- For You: intentionally scrollable media/feed surface and unified New Post sheet. People only since 11 Nov 2026 (no bot posts); the bot's meal ideas open as one card from a notification (`nibblo-idea.js`). Since 13 Dec 2026 every post is the Chat's photo post on the norm (`fy-norm.css`): card 358 / radius 20 / 12 apart, picture 4:5, name and the creator credit with the round heart (opens the original) on its lower edge, the poster's words under it; + New post is the round 44 accent button in the strip above the navigation, and the New post page wears the same teal.
- Leaderboard: compact current progress, period selector, podium, visible ranks, Full ranking sheet, and Unlocks sheet.

Demo bots are local examples only. They must stay visibly non-deceptive and must never be uploaded as real community content.

States: offline/local fallback, loading cloud data, empty feed, blocked/hidden items, own post actions, media upload failure, and signed-out account gate.

### Scan (`tab-scan`)

Purpose: one obvious capture surface, not multiple competing scanners.

Phone hierarchy:

1. Heading and brief promise.
2. Product/Pokédex progress summary.
3. Unified capture card with explicit Barcode and Meal photo modes.
4. In Barcode mode: camera, photo-of-barcode fallback, manual number entry, and typed product search remain reachable.
5. Recent/community catches in a bounded secondary region or detail sheet.

Product results open as detail sheets. Barcode lookup checks the app/Supabase catalogue and may fall back to Open Food Facts. A completed real scan emits one care/reward event; opening the scanner or switching modes does not.

States: camera not requested, permission granted, permission denied, no camera support, decoding, lookup, not found, insufficient label evidence, result, reported/caught, offline, and manual entry.

### Cook (`tab-shelf`)

“Shelf” is the internal module name; the user-facing destination is Cook.

Phone hierarchy:

1. Preparation choice: Cook/Bake or Buy.
2. Category choice: Meals or Sweet snacks.
3. Clear input/action describing the result, never the unexplained internal word “Swaflo.”
4. Shuffle result hero.
5. Secondary tiles: Swipe foods, All recipes, My Recipe Book, By ingredient, LOWiSPIKE GPT, plus saved/current piles when populated.

Shuffle must cycle through multiple real candidates and settle visibly. Reduced motion may skip the reel but must still show a clear result change. Recipe and ingredient details open in sheets; cooking mode is a focused step experience.

States: empty query, no complete adaptation, Cook result, Buy result, sweet-snack result, shuffle in progress, settled result, no candidates, saved swap, recipe book empty/search/result, and offline step images.

### Move (`tab-move`)

Purpose: start an accessible session immediately.

Phone hierarchy:

0. Mirror mode hero card (Oct 22 2026, mirror-move.js `heroHTML`): one-line pitch, animated outline preview, Start opens the
   routine chooser. Oct 23: Mirror left the Move bloom (the bloom is the step ranges only); hold Move on Home opens this page, and the
   tutorial's `mirror` card comes right after the basic Misty gestures.
1. Recommended session hero and duration.
2. Duration chips.
3. Alternative session grid/list including in-bed, seated, and walking options.
4. Secondary tiles/sheets: equipment, audiobook, weekly activity, and history.
5. Safety access remains reachable.

The compact structure must exist before first paint so the old long page never flashes. A completed movement session—not merely opening it—cares for the herb and awards any applicable XP once.

States: first use/safety, idle, session countdown, paused, completed, audiobook on/off, no equipment, history empty, and reduced motion/sound off.

### Profile (`tab-profile`, opened from header avatar)

Phone hierarchy:

1. Avatar/bubble, name, age/sign/personality/weight summary, Edit profile, and “How others see you.”
2. Level progress and next unlock.
3. Streak/shields/activity summary.
4. Focused tiles: Community, My swaps, Your glow, About you, Health, Account, Look & sound, Settings, plus incomplete-profile work.

`LowiG2E` turns each tile into a focused internal page with Back. Do not add stray buttons whose meaning depends on an internal feature name.

States: incomplete profile, local-only use, signed in, signed out, storage unavailable, private health present/empty, account error, and edit/photo removal.

## Companion surfaces

**Her look since 8 Dec 2026:** everywhere she appears (Home bubble, her room, the level-up card, the world sprite, the ride, the evolution cards) she is drawn from his Cell Jellyfish picture; since 14 Dec 2026 (the Puffcell egg is gone) Jellybud (levels 1-4), Bloomedusa (5-9), Floramedusa (10-14), Celestial Bloom (15-19), Radiant Celestial Bloom (20-24) and the new Aurora Medusa (25). Her star sign sets the colours (`cell-medusa.js`); since 14 Dec 2026 her own look code (`cell-jelly-3d.js` `look()`) also sets her shade, the shape of her bell and arms, her eyes and the little things circling her, the same in every form and on every phone. **Her look page (`companion.js`, 9 Dec 2026):** her picture, name of her form, "Level N · form X of 6 · sign", XP to the next form and its level; "Her forms": the six forms (Form 1 to 6, the level each opens at, "Now", ??? until reached) drawn by `companion-portrait.js`; tapping a reached form opens its card (`evo-card.js`, "No. 02/6", one pip per form).

**Aquarium Home (8 Dec 2026, later):** with the 3D world live, Home shows no interface: only his home and the 3D cell jelly living in it (swimming, resting, eating, sleeping at night). One finger on the water feeds her, one finger on her pets her, a swipe looks round. Since 9 Dec the stream ride shows this same 3D body (not the painted sprite). Since 9 Dec she has sounds at Home (`jelly-voice.js`: crumb, notice, eat, pet, pull, sleep, talk) and a speech bubble above her (`jelly-talk.js`, `#jtBubble` on the body, z 40; since 10 Dec left alone she chatters: short lines about two seconds apart in runs of 2 to 5, then a breath, calmer the longer nobody touches the screen, quiet while a finger is down); tapping it opens the one field `#jtForm` (since 10 Dec "Say something to {name}", Say, ×, the app's dictation mic, a touch beside it closes it; key T on a computer; until then it was "Teach a word"). What you say shows as your line at the top, under the field (`#jtYou`; since 9 Dec 2026 later the field `#jtForm` is at the top of the screen too, so the keyboard covers neither, and her water is lifted while it is open so she stays between them), she answers in her bubble and does it in her water (`jelly-things.js` ACT: come, far, up, down, left, right, dance, sing, nap, wake, bring the pearl, her name, the stream ride and a few more, in EN/DE/ES); what she does not understand she mirrors. States: no words yet (alien, or a request for a word once grown), words known, bubble showing, field open, your line showing, her act running, napping (a touch on the water wakes her). Since 9 Dec the menu is there for 10 s each time Home opens and then fades; a double tap (or a two-finger tap) shows or hides it, and a long press on the water pulls her there and starts the stream ride from where she is. A two-finger tap shows or hides the menu (all Home bubbles); while it shows she sits in her bubble. Since 9 Dec (night) she belongs to the home, not the screen: turn the view and she slides out of it with the rocks, then swims back to where you look; a tap lands near or far (far away she is small); a tap on the open sky in the arch starts the stream ride (13 Dec 2026: like every start from Home she dips into the water and the stream carries her; she never flies off free from Home); a long press on the water pulls her there, then the stream carries her to the arch and the ride starts. A pinch (or the wheel) on Home zooms his home in and out a little and never opens the bloodstream and galaxy view; two taps never zoom. In the ride his home stands behind the start as a glowing shape; flying into it ends the ride at Home, and after every ride the menu shows for 10 s. Out in the world the same 3D body flies bell-first (`jelly-home.js`, `cell-jelly-3d.js`). Since 10 Dec her first thing lives in her water (`jelly-things.js`): a pearl of light in her colours, a sprite in the world itself (`aq-pearl`). First visit: it sinks in a few seconds after the menu has gone and she finds it ("!", a question, a nudge, "!?"). After that it rests low in the water and she plays with it about once a minute (nudge, chase, carry), less often the longer nobody touches the screen. One finger on the pearl flicks it and she brings it back (key P). States: not there yet, resting, her own scene, flicked and fetched, faded with the menu, asleep at night (the pearl glows, a touch on it wakes her), out of sight in the ride, not drawn without the 3D world. **Film her (10 Dec 2026, `jelly-film.js`):** the talk field has a button "Film her". It films her water with her bubble, your line and her voice for up to 30 seconds (red dot with seconds at the top, tap to stop), then the sheet "Your clip" plays it with Share, Save and Film again. Nothing is uploaded or stored. **Music shell (10 Dec 2026):** removed from Home on 13 Dec 2026 (Emmanuel: "Mach die Muschel weg"); it is never shown and her page has no row for it. **Tab return (13 Dec 2026):** Home from the tab bar is exactly as it was (no warp, dive, fade or new look). **Letter stones (13 Dec 2026):** they stand on the rock the picture shows and stay on it as the eye moves.

**Home without the 3D world (15 Dec 2026, second round):** with Reduce Motion, no WebGL or Save-Data, Home (the clean Home of the redesign) shows her painted portrait (`#spBubble`, `cell-medusa.js`) in her sign colour with her face, fully above the Home bar, and no name pill (no words in a bubble); before this the clean Home hid it and left an empty river. In lists (Ranking, chat) the painted stand-in has her face too until her 3D picture exists.

**Her page (9 Dec 2026, `misty-hub.js` html, opened from her own bubble on Home):** one column in the dark glass page (no tabs): her picture (the new body, `companion-portrait.js`), name, level and XP to the next level; "Now" (what she is doing, in plain words); one primary button "Say something" (her talk field at the top of Home, `jelly-talk.js`; the AI chat only without the aquarium); Her things (pearl, music shell, her garden, letters: "Soon" until letters on stone are live, `W.LowiLetters.open`); Her look (forms `companion.js`, Aura shop and Levels open in place, rename); Today with you (plain words from `misty-sheet-core.js`) and Earlier days (`misty-history.js` in place); Her place (rank pill); Say goodnight at night.

**Letters carved in trees (9 Dec 2026, carved since 15 Dec 2026, `stone-letters.js`, `stone-carve.js`):** no stones any more: every letter is cut into the bark of his picture itself (the texture Home and the ride draw), so it never moves against the world. The right leg of the arch (in view at Home) carries his alien script (a tap opens the Letters page) and under it the new letters, glowing in her colour, writing themselves the first time they are seen; a tap opens the letter page (the letter on a piece of bark; Keep it on a tree, then a tap on a ring of light on a tree's bark carves it there; Not now; Block; Report). Kept letters stay on their tree (both legs of the arch and four trunks further round) and open with a tap. "Letters" on her page (`LowiLetters.open()`) and `#letters` open the Letters page (letter link with Copy / Share and the open switch, new letters, on your trees, on the way with Faster: 5 sunbeams or 3 credits; Buy credits opens the packs page). A Community card's "Letter" opens the writing page (live bark preview, Send, then Faster). Public: `mail/#<handle>` (`mail/index.html`): companion, bark preview, letter, optional name, Send, "Want your own companion?"; unknown handle and closed box say so in words. All full pages with Back.

**Garden (9 Dec 2026, `jelly-garden.js`):** "Her garden" on her page (`misty-hub.js`; the Home sprout bubble is gone since the evening of 9 Dec, `GARDEN_BUBBLE = false`) opens the Garden page (full page, Back): sunbeams, "Plant a seed", seeds, cell butterflies, colour drops for water / stones / leaves. "Plant a seed" shows the plant bar at the bottom of Home (question line, the seeds in your bag, Take out when a plant is picked, Done); taps on the ground plant, taps on a plant pick it up. Plants grow over real days on the ground of his home; butterflies circle them.

**Through her eyes (10 Dec 2026, `stream-ride.js` mode `pov`):** a row on her page (above Her pearl) puts the camera in her eyes inside his home: stick lower left (swim, turn), swipe up/down (rise, sink), keys, play without hands. No score or clock; she stops short of the walls. X, Escape or Back go back to Home. Off (row says why) without the moving 3D home. Her pearl keeps its place in his home when the phone turns (`jelly-things.js`).

**Taps on her (15 Dec 2026, DECISIONS.md "taps on her"):** one tap tickles her at once (heart, wiggle); two taps open her page (`.cf-ov`, the same as the level ring) after a wait of 220 to 420 ms for a possible third; three taps turn on Play without hands and never leave her page open. Two taps on the open water are still the menu.

**Her sign without a question (15 Dec 2026):** her page shows "No sign yet · Add your birthday" only when there is no birthday anywhere; a profile birthday is taken by her on her own (`companion-birth.js` adopt). After the one birthday sheet her page opens again in her colours.

**Widget room, top (15 Dec 2026):** the room starts below the safe area (`redesign-ward.css`); Settings is the first card, 48 px high, then its chips.

**Play without hands, round 3 (10 Dec 2026, supersedes the two-tap opening below):** three quick taps on her (menu up or not) turn it on and open the lock-in `#hfScan` with the seconds left; it closes itself once locked, back to Home. The pill `#hfDot` (way name + mic mark, Stop) opens the in-place switcher `#hfSw` (Head / Eyes / Hand / Finger, Settings). The ride starts only on a real tap or on "play"/"spielen"/"los"/"jugar" said aloud (see DECISIONS.md 10 Dec 2026).

**Play without hands (9 Dec 2026):** two quick taps on the companion while the menu is hidden open the full page `#hfPage` (`ride-hands-free.js`): "What do you steer with?" Head / Eyes / Hand / Finger (2 by 2, the chosen way explained under them), "How small a move is enough?" a 1 to 5 slider, Start / Turn camera off / Lock in again, a try-out bar while the camera is on, one privacy line, every camera problem in words. Start opens the lock-in `#hfScan` over everything (like Face ID: a ring of ticks that fills, the points the model found as glowing dots, never the picture; Eyes: five dots to follow, the middle then the corners; Hand: "High five!"; Finger: "Point one finger"; then a green ring, a check and "Locked in" with how to steer, and back to Home). Its round Back button cancels and turns the camera off. Back on the page (the round button, Escape, Android back) returns to Home with the camera still on. While it is on, a pill `#hfDot` sits at the top middle of Home (and under the ride's top rows in the ride): green light, the way's icon, Stop (amber light: it does not see you); one tap turns the camera off. Eyes: a faint ring shows where it thinks you look, and she swims there. Two taps anywhere else are still the menu; one tap on her still pets her. Treadmill (15 Dec 2026): a fifth way, a full-width row under the four with its benefit ("Walk or run: she goes ten times as fast. Hold your weights up: a shield."; on screens under 700 px high just its name), the same in the pill's switcher; its lock-in says "Start walking"; in the ride a glowing shield shows in front of her while the weights are up and the pill shows a shield icon.

**Race a friend (9 Dec 2026):** the ride's score card has three pills, Back / Play with / Again. Play with opens the full page `#rrPage` (`ride-race.js`, Back top left, Escape): "Your races" (each with its line and its button: I'm in / Not now, Ride now, Remove), "Who do you race?" (Your friends, then Community; signed out: "Sign in to invite a friend. A link works without an account."), "When?" (In 10 minutes, this evening, tomorrow evening, Another time), Send invitation, and "Or race someone who is not in the list": Send a link. A friend's invitation arrives at their Home as a world-note visit with the race words and an Open button that opens the same page. After a race ride the score card says "You: 150 light. Waiting for Omar." and, once theirs is in, "You 150 · Omar 130. You won!". Since 9 Dec 2026 (the server part) tapping the race-time push opens this page on any tab, and a race sent or answered on another phone of the account shows here too.

### Floating herb bubble

Persistent above Scan and recognizable on every primary tab. It is a compact doorway, not a notification generator. Navigation is silent. Tap opens the herb home; direct tapping of the creature may produce a reaction without XP.

### Home herb strip

Compact, alive, and tappable. It shows the current form and next-form progress without taking over Today. Its line reflects time/progress and must not repeat within the session.

### Herb home (`tmgScreen`)

Full-screen terrarium/windowsill world with the large animated herb, current mood/need, real-action care routes, six-stage evolution path, cosmetics, naming, star-sign/personality settings, and next unlock.

### Evolution (`lhEvolution`)

Short modal reveal after crossing one or more stage thresholds. A large XP jump produces one combined reveal of the final reached form. It respects reduced motion and does not award more XP.

## Major modal and sheet systems

| Surface | Owner/use |
|---|---|
| `.r2-ov > .r2-sh` | Shared shell through `LowiR2.sheet`. Since 9 Dec 2026 every one opens as a full PAGE (`.r2-page`, `sheet-page.css`): dark glass, Back top left, no grab, no scrim, no slide; Back / Escape / phone Back step back one page (`R2.pageBack`), a page opened from a page parks it and it comes back at the same scroll. `apple-ui.js` gives pages keys and focus only; `LowiPF` swipe-down skips them. |
| `#sheetwrap / #sheet` | Older shared sheet for core actions; a full page too since 9 Dec 2026 (`sheet-page.css`). |
| Module overlays (LS-NO-POPUPS-2, 9 Dec 2026) | Pages in the same shell (`sheet-page.css`): companion card `.cf-ov`, Gap card `.gv-ov` (its Fast buttons `#fstSheet`), fast-start fix `.fe-ov`, support page `.hs-ov`, Shop / baskets / Shop finds `.stp-ov` / `.gh-ov`, "Same item at other stores" `#rsSheet`, every kitchen sheet `.kg-sheet`, "Your clip" `#jfSheet`; Studio: copy fallback `#fb`, Swipe file library `.vm-lib`, members sheet `.ml-admin`. Their close is Back top left; Escape and the phone's Back step back one page. |
| Smaller overlays (LS-NO-POPUPS-3, 9 Dec 2026) | Pages in the same shell (`sheet-page.css`): the gym room's machine cards and drawers `.gy-card` / `.gy-drawer`, the life tree's inner pages `.tol-sh` (inside Circle on the body, `.tol-shb`), the Christmas tab in Circle `#cspSanta` (Secret Santa under the Back band; Back returns to the Circle tab it came from), the install guide `#igOv`, Shop's quick views of the cart and a product `.stp-qv`. Back top left, Escape and the phone's Back step back. Studio: the phone's Back closes `#fb`, `#vmLib`, `.ml-admin` before `#view` (one history step per page). |
| `#rsSheet` | Cart/store sheet. |
| `#fstSheet` | Fast-ending flow. |
| `#f2Sheet` | Post-fast meal continuation. |
| `#cySheet` | Cycle information/settings. |
| `#fyvSheet` | For You/new-post media flow. |
| `#shModal` | Shelf/Cook modal surface. |
| `#tmgScreen` | Herb home dialog. |
| `#lhEvolution` | Evolution dialog. |

Only the top active modal owns focus. Escape/back and a reachable close control must work. Opening a second surface must close or intentionally stack with the first; it must never leave an invisible overlay blocking input.

## Cross-feature flows

### Meal and fasting

Active fast → user ends fast → `LowiFastStop` reward/result → `LowiF2` asks for meal → photo/barcode/text analysis → log with stable event ID → canonical XP award once → Daily Quest updates → herb water care effect.

**My day (9 Dec 2026, `meal-day.js`):** Log meal > "Enter my whole day" (any `[data-md-open]`, `LowiMealDay.open()`) → full page in the design shell (`#mdPage`, Back = the universal round button): Today | Yesterday, the day's meals in the order eaten (tap one to change its name or time, or delete it), "What did you eat?" + "When?" (Breakfast 08:00, Lunch 12:30, Afternoon 15:30, Dinner 19:00, Exact time) + Save meal; the page stays open for the next meal. Under it the Gap card: "Start Gap at 19:00" or "Update my Gap" (one explicit tap; eating never moves the Gap by itself). Logs through `LowiVitalsBridge.logMeal/editMeal/deleteMeal`.

### Product scan

Open Scan → choose Barcode → camera/photo/manual input → decode/lookup → evidence/result sheet → catch/report if applicable → stable scan completion → vitamin sparkle and any XP once.

### Food adaptation

Open Cook → choose Cook/Buy and Meal/Sweet snack → type request or shuffle → Swaflo/core resolves without replacing the cultural identity of the dish → view recipe/product → save swap once → sunlight reaction and one reward.

### Movement

Open Move → choose accessible format and duration → complete timer/session → store session → quest/XP update → dance reaction. Canceling or merely viewing awards nothing.

### Community posting

Community → New Post → video/photo/link/text → validate/preview → publish through cloud when signed in or local fallback where supported → refresh feed → post quest completion once.

### Grocery Run (cart bubble on Home)

One tap on the cart bubble opens the Grocery Run game (`grocery-run.js`): start (spin a budget or type one, pick the chain), shop (aisles, budget bar, three missions, cart), receipt (stars, score), and the shopping list to tick off in the real shop. ✕ closes it back to Home. The old Supermarket panel is no longer reachable from Home.

### First visit in a browser (store page and install replay)

A new visitor who opens lowispike.com in a phone browser sees the store page (`store-page.js`, `#lspStore`) above the sign-in screen, once per session; not in the installed app, not for someone who already uses it, not on a deep link. Get on an iPhone plays the Add to Home Screen replay (`install-replay.js`): Safari's own screens, tapped by themselves, step by step, then "Your turn" with an arrow at the real browser button, Watch again, My phone looks different, Continue in the browser. On Android Get opens the browser's own install window when it offers one, else the replay. Instagram/TikTok browsers get Open in Safari + Copy link. Continue in the browser closes the page and goes to sign-up (skipping the old A1 install guide).

**Since 13 Dec 2026 (try first):** the button is **Open** (Öffnen / Abrir), "Free · no download", and goes straight into the app on every phone and inside every app's browser: the start opens on "What's your name?" (the intro is skipped, the store page already said what the app is), Continue goes into setup (birthday, the companion is born, About you), then Home, as a guest with no account. The replay above is now behind a small link under Open, "Or put it on your Home Screen" (iPhone and Android browsers only). In an app's browser the page follows the same rule as everywhere (new visitors only). The free account is asked later by `account-ask.js` (a sheet: Save your progress · Create free account / Later / I already have an account) after the first real thing or on a later day, never over another screen; right after the account exists the same file offers the Home Screen (Show me how / Not now; in an app's browser: Open in Safari / Copy link). Back from the account form, opened from inside the app, goes back into the app.

### Account and restore

Local state may precede account creation. Auth through Supabase preserves the session in `lowi.auth`; cloud restore/backup must retain local-private health exclusions and must not overwrite newer work silently.


## Spirit surfaces (supersedes compact-strip and separate-room descriptions)

Home uses the herb and fasting water bubbles, a clear status/action, Yesterday/Today/Tomorrow strip, habit dots and existing quest/live tiles. Opening Home’s herb bubble expands the same creature into `spWorld`. Scan opens that world in capture mode, with the native scanner inside its stage. The former `tmgScreen` and floating duplicate dock are removed after Spirit loads. Four capture actions are Scan, Food photo, Meal and Water. Wardrobe, collection, profile and sealed evolution use internal sheets. Food picks expose ingredient, macro and rationale views with Cook/Log actions. Physical iPhone camera and production signed-in feed verification remain required.


## World-first Home
Home presents the shared body world and the single companion. Compact water, fasting, Today and zoom controls remain reachable. Today opens the existing log/status sheet; the companion opens its detail sheet. The shared round close control dismisses the active sheet; primary navigation is retained.
Since 6 Dec 2026 the background behind the companion and her ring is Emmanuel's stream picture (cave, stream, window into the cosmos); its water flows forward along the stream into the window, its sparkles twinkle, the rocks stay still. Pinch out (until 9 Dec 2026): the picture faded into the bloodstream, its glowing places and the galaxy. Since 9 Dec a pinch on Home only zooms his home a little; the bloodstream and galaxy view open only when she flies out of her cell. While the companion flies out of her cell, inside a place and out in the galaxy the picture is away; back home it returns. Reduced motion, no WebGL or Save-Data: the same picture, still. Calm 2+: the water stops; Calm 3+: no background.

Since 6 Dec 2026 a tap on the companion there starts the stream ride (`stream-ride.js`, full-screen layer `#lwRide`): Home's bubbles burst, the water carries her through the window into the cosmos. On the ride: progress bar and light caught at the top, energy (hold her to fly fast) and the multiplier under it, one hint at a time at the bottom; swipe left or right to steer round the string, up or down for speed, tap to jump (to the other string, over the red cells). The X is the app's one close button. End card: stars, the light caught, Back (Home; since 10 Dec 2026 the camera flies back, no flash) and Again (a new stream). Holding her still opens her card; with reduced motion, no 3D world or Calm mode a tap pets her as before.

Since 10 Dec 2026 Home and the ride are one world. At Home you already see his stream run out through the arch and the galaxy's strings beyond it. When the ride starts (a long press on the water, also with the menu up, or the companion's bubble) nothing fades or flashes: she slips onto the stream where she is and the camera flies after her, out through the arch; the ride's controls fade in over it. A touch on the open sky sends her flying out of the home, free. The X, the end card's Back, or flying back in through the arch bring the camera back to Home's view in one flight, and the menu is there again for 10 seconds. (The end card's Again still restarts through a flash. With reduced motion or Calm 2+ Home is its own still picture and the ride starts from it as before.)

The ride has sound (6 Dec 2026, `stream-ride-sound.js`): a calm drone and soft bells for each light caught. The speaker at the top right of the ride turns it off or on (remembered); Settings > Game sounds off keeps it quiet, and pressing the speaker turns it back on. The iPhone's silent switch silences it like every app sound.

The ride's finish (7 Dec 2026, `stream-ride.js`): a clock chip under the progress bar shows the ride's time in tenths. It is never kept. A bump on a red cell costs some light: the score flashes red and "−3" floats from it. Light, cells and bubbles come back 45 s after they were caught, so flying out and back always finds more. At the finish she glides on and fireworks open round her, while the camera turns slowly round her. The card rises low on the screen (on its side, at the right), with her whole in the room above it (on its side, left of it). The card shows, from the top:
- a medal (bronze, silver, gold, or a diamond for all the light and no bump), the stars and "New best!";
- the light counting up;
- the time, the light caught and the bumps with the light they cost;
- "+N to your total" with "Level n of 6" and the bar (or "Level n reached!", or "Today's ride points are in" after three rides);
- "Your best rides" (this phone's top 3, this ride highlighted, or added below them);
- Back and Again. Since 10 Dec 2026 Again flies the camera back to the start of his stream (the same flight as the X, she in view the whole way) and she rides it again from there: no flash, the same stream with its light and cells back.

Left alone for 9 s the card steps aside and the ride plays itself ("Autoplay · tap to see your score" at the bottom for the first 7 s, then it fades so a screen recording looks played; a touch brings the card and, after it, the sign again: 9 Dec 2026): his stream again and again (back to its start with the camera, no flash), showing every way to play with the game's own hints. A touch brings the card back while it plays on behind it.

His window is open (6 Dec 2026): through the window in his picture, Home shows the world's own galaxy, live (glass worlds, the strings between them, their cells), never the painted one; the ride flies into the same galaxy from the same place, so the planets you see from Home are the ones she rides past. Until the galaxy is ready, a second or two after the world opens, the window is its deep dark. Without the 3D world (reduced motion, no WebGL, Save-Data) Home stays the still picture.

*History, replaced by "His home in 3D" below:* His iPad picture (6 Dec 2026): on a screen wider than tall (an iPad on its side, a computer) Home is his wide stream picture: the stream runs from you into an arch, the galaxy shows live through the arch, the window on the left behind its branches and the big window on the right. Turn the iPad upright and the tall picture comes back. Tapping the companion starts the ride from whichever picture is showing.

*History, replaced by "His home in 3D" below:* His picture, sharp, on every screen (6 Dec 2026, later the same evening): Home is his wide picture on every screen now, phones and an upright iPad included, from the 10K upscale he sent (3840 x 2144 on screen). A phone shows its middle: the arch the stream runs into, with the live galaxy in it. With VR on (the VR bubble on Home, or Settings), turning the phone slides the picture to its left or right side, as far as it goes, and back with the phone; the companion and her ring stay where they are. Tapping her while it is turned: the picture glides back to the middle in a moment, then the ride starts from it.

*History, replaced by "His home in 3D" below:* Looking round his home (7 Dec 2026): on Home, a one-finger swipe on the picture (not on a bubble) looks left and right across his whole picture, with a fling and a soft stop at its sides; tipping the phone does the same, like his iOS wallpaper (tipped left shows the left, leaned back a little more of the top), with no button; an iPhone asks for motion once per launch on the first touch of the picture. Held still, it comes back to the middle. Near rocks slide past far ones, the galaxy in the openings is the farthest layer (a nebula band with a spiral galaxy in the middle arch), and drops float slowly off the water. A tap on the companion glides back to the middle before the ride starts. Calm 2+: no tilt, no drops.

His home in 3D (7 Dec 2026, later): Home is his home rebuilt as a real 3D place from his painting (Blender, path traced): dark trunks with glowing veins arching over his stream, wet stones with gold in them, the stream running away from you into the arch, and the live galaxy in every opening. A one-finger swipe on it (not on a bubble) looks all the way round, even behind you, and from 50 degrees down to 45 up, with a fling; tipping the phone looks round too, with no button (an iPhone asks once per launch, on the first touch of the picture). Held still, it comes back ahead. The water flows into the arch with light under it, the veins pulse, drops float off the water. A tap on the companion glides back ahead, then the ride starts inside the same place: the view turns to follow her up the stream and draws in on her as she nears the arch, then bursts out behind her into the galaxy. Reduced motion, no WebGL or Save-Data: one still view of it. Calm 2+: the water stops and the tilt is off; Calm 3+: no background.

Planets in the ride (6 Dec 2026): while she rides, a tap on a planet pulls her across into that world, through its glass; inside she flies free (drag to steer, hold her to fly fast) with the world's glass glowing round her and the streams far off. A ring marks the nearest stream and an arrow at the screen's edge points to it while it is off the screen; tapping the arrow, tapping a stream or flying close to one takes her back, and she rides on from there. A tap on a stream beside her jumps across to it, on one further off flies her there. With a bad cell just ahead a tap is always the jump.

The whole galaxy from the ride (6 Dec 2026): pinch out with two fingers (on a computer: scroll down, or the minus key) and the ride holds while the camera pulls far back until the whole galaxy turns slowly before you, with the ride's streams as a line of light and her as a warm light on it; only the X and the speaker stay. Leave it as a background as long as you like, drag to turn it. Pinch in, scroll up or tap, and the camera flies back to her and she rides on from the same place.
## Community Spirit square (isolated branch, pending integration)

Community → Chat retains the existing pager and opens a compact luminous shared square, with one shared-room marker, private personality identity/consent controls, truthful connection state, scrolling history and reachable draft composer. Sender bubbles use the existing profile renderer with consent-filtered metadata. Report/block, privacy and quiet controls open a sheet. Pending/unconfirmed messages expose recovery and stable-ID retry. No bot/seed participants or presence counts. Home, For You and Leaderboard keep their existing navigation and owners. Browser/physical viewport acceptance and screenshots are still pending; see `COMMUNITY_CHAT.md`.

## Studio: the camera (10 Dec 2026, redesign phase 6)

`studio/` opens on ONE camera screen (`studio/cam.js`, `studio/cam.css`; DECISIONS.md "10 Dec 2026: the Studio is one camera"). The hook text stays; only the background changes. Full screen 9:16, true black around it. Top to bottom at 390x844:
- Top left the round X (Back: one step; on the camera itself it leaves the Studio). A pill shows REC and the time while recording, "3D {name} is in your video" with the sticker, "Dual 9:16 + 16:9" with Dual. **Done** top right while editing the text. Top right otherwise (12 Dec 2026): the picture-size badge (**HD** 1440x1920 held upright, **HD+** 1920x2560 where the phone has it and stays smooth; a tap says the size, or changes it where there is a choice), in TALK the microphone with three bars that move with your voice (a tap opens it again when the phone took it away, and says why when it is blocked), and after a take the sound button (on / off; "Tap for sound" when the phone refused to play it).
- The hook text at 22 % of the height, in one of four looks (Classic, Bold, Neon, Typewriter) and six colours. Tap it to type in place (like Instagram): the looks and colours on top, the chips **New text**, **Shorter**, the next language (Deutsch / Español / English), ♥ and Save above the keyboard.
- The right rail: **New text** (one hook from the existing studio-ai write run, `studio/live.js`; it replaces the text, ♥ / Save keep the old one), **Edit**, **3D** (the user's companion as a 2D sticker, drag and pinch; real 3D/AR is a TODO), **Dual** (12 Dec 2026: one take makes TikTok 9:16 and the real wide YouTube 16:9. The wide picture is the upright picture's whole width, a band the creator moves: a dashed band on the picture and a small live 16:9 window bottom left, labelled YouTube, show it while filming; drag the window up or down, or use the arrow keys. On phones that cannot, a hint says it and only 9:16 is made), **Flip**.
- Under it the modes, swiped on the picture or tapped: **PHOTO** (a still from the camera or the phone, saved as a 9:16 picture with the text, as large as the picture is: 1080x1920 up to 2160x3840), **B-ROLL** (pick a video: 8 frames in a strip, a gold frame to drag, seconds 5 / 7 / 10 / 15; or film one, at most 15 s; silent), **TALK** (the front camera, mirrored, with the text; at most 3 min).
- Bottom row: the phone's pictures and videos, the shutter (white for PHOTO, gold for B-ROLL, red for TALK; a red square while recording), ♥ your liked texts.
- "Turn on the camera" when the phone has not allowed it yet: the camera starts only on that tap (or at once when the phone already allowed it).
- After a TALK take (12 Dec 2026) the take plays at once with its sound (the microphone is let go so it plays loud; a tap on the picture pauses it) and a sheet rises over the lower half: "Reading your words… {p} %", then **✓ Auto-edited by AI** with the time before and after (0:06 → 0:03). **Cut out:** one switch per kind that was found, with its count: **Pauses 3 ✓**, **Ums 5 ✓**, **Repeats 1 ✓** (tap to keep that kind; the choice stays for the next take). The words: cut words red and struck through, ums and repeats with a small mark, each pause as a chip with its length ("1.3 s"); tap a word or a pause to cut it or keep it (your tap always wins over the switches). The sound line (cut parts red). The formats **TikTok** / **YouTube**; with YouTube chosen, its small picture beside them (drag it up or down). **Edit manually** (the words big; its button then says Done), **Save** and **Post**, under them **Retake** and **Save the original** (the take as the camera filmed it). While a video is made: one line "Making your video… {p} %" with a bar, then "Ready ✓" and the buttons say **Save to phone** / **Post now** (the phone's share sheet; a second tap because the phone wants a fresh tap). The four endings are told apart: the words were read; "The words could not be read this time."; "No voice found in this take. Save keeps all of it."; "The microphone was silent in this take. Save keeps the picture." (also "The sound of this take could not be read here."). A video that could not be made: "Try again, or save the original.".
- PHOTO and B-ROLL end on a review: the picture or the clip, **Retake**, **Save**, **Post**.
- The owner's page: `studio/owner.html` (= `studio/?owner`) shows the old one-screen Studio below with the owner's private tools (Swipe file, Agent file, accounts, Knowledge with Words from a video and the link saver, About you, Members). Anyone who is not the owner is sent back to the camera. A shared Swipe-file link (`?s=`) also opens the old screen.
- Off switch: `localStorage['lowi.redesign.studioCam'] = '0'` brings the old screen back for everyone on that phone.
- **Since 13 Dec 2026** (DECISIONS.md "the Studio camera films the whole picture and just records"; this replaces the 3D, Auto-edited and drag-the-band lines above): the 9:16 frame is whole on the screen (black above and below on a tall phone), the camera's whole picture inside it. No **3D** in the rail (New text, Edit, Dual, Flip). Double tap on the picture flips front / back. On the back camera a round **0.5×** / **1×** chip above the shutter. While filming with Dual the big 16:9 window at the top shows the YouTube video with the whole picture (nothing to drag). After a TALK take the sheet shows **Your video** and the length, the TikTok 9:16 / YouTube 16:9 chips, "Getting it ready… {p} %" then "Ready ✓", **Save**, **Post**, and **Retake** / **Save the original**. The picked PHOTO picture stays after closing (and is behind the text in B-ROLL and TALK while the camera is off).
- **Trays (13 Dec 2026, DECISIONS.md "the camera's trays")**: in PHOTO and B-ROLL the gallery takes several at once; they sit in a row of small pictures above the seconds strip (`#cmTray`: + to add, tap to use, the one in use in gold with a small x, tap it again for the live camera). Kept on the phone and back at the next open; hidden while filming and on a result.
- **14 Dec 2026** (DECISIONS.md "the camera's YouTube video is the raw band"; replaces the 13 Dec YouTube lines above): with Dual, a small 16:9 window low on the left shows the YouTube video raw (the picture's whole width, no text); drag it anywhere, two fingers or two taps size it, the buttons stay above it. After a take the sheet has two tabs, **TikTok 9:16 | YouTube 16:9** (or swipe the picture), the length, under them **Text on / Text off** (TikTok) or "Drag the picture up or down: that part goes on YouTube" (YouTube, the video big across the screen), the progress line, **Save** and **Post** for that video only, then Retake and Save the original. New text shows a waiting hook at once; "Writing a hook…" only when none waits.

## Studio in the app's third tab: the top bar (13 Dec 2026, fourth pass)

`studio/?hub=1` in the frame of the app's third tab (`studio-frame.js`; DECISIONS.md "13 Dec 2026: Studio top bar: Swipe file first, Camera, Download"). Drawn by `studio/home.js` `hubPaint` (styles `studio/hub.css`). Top to bottom at 390x844:
- The top bar, sticky, like Community's rail: **Swipe file** (open when you come in), **Camera** (opens the camera screen above at once), **Download**, and the round picture at the end (**You**). The tab you were on is kept for the visit (sessionStorage `lowi.studio.hubtab`).
- **Swipe file:** the search ("Search the Swipe file") and the sort chip (Most views / Newest) in one row; for the owner the chips **＋ Add viral videos**, **Edit**, **Study the rest · N**; then each playlist as a row of big thumbnails (name and count, › opens the whole playlist), then **More**. Each thumbnail shows the creator's short name and its views; a tap opens the video page as before. Non-members see each playlist's top 3.
- **Download:** "Paste a link: YouTube, TikTok or Instagram" (others: "Paste a TikTok or Instagram link"), the field with **Paste** and ×, one line saying what the link is, then the cards with a big symbol: **A whole YouTube channel** (Download the channel, Ask your channels), **Transcript of any video** (Get the words), **Download any video** (Save the video: to the phone through the share sheet), and the row **Your transcripts and PDFs** (Knowledge). Only the owner sees the channel card, the video card and Knowledge; everyone else sees only the transcript card for TikTok and Instagram. A card that cannot use the pasted link is dimmed. Each card opens its own page with the round Back and the link already in.
- **You:** the account row (picture, name, handle), About you; YOUR WORK: Text on a video, Talking, Your texts; for the owner ONLY YOU: Agent file, Members, AI use.
- The last card or row ends above the app's floating navigation (`--nav-b` from `studio-frame.js`).

## Studio: one screen (10 Dec 2026)

`studio/` (DECISIONS.md "10 Dec 2026: the Studio is one screen; the AI works in the open; the camera companion never sleeps"; replaces "the one profile" of 9 Dec 2026). One page in the app's design (`lowi-design.css`, the Studio's gold, true black), drawn by `studio/home.js` into `<main id="st" class="ld-shell" data-ld-door="studio">`. Top to bottom at 390x844:

- The round Back top left (on the main screen it leaves the Studio; on a page it goes back one page).
- **Account card** (`.ld-card--hero`): the picture (tap: About you), the name ▾ (tap: Accounts), "@handle · followers" (or "Tap your picture to add your TikTok"), "10 parts · 3 liked".
- **On-screen text | Talking** (`.ld-seg`, kept per account).
- On-screen text: **WHICH VIDEO?** a strip of 9:16 tiles, the first one "＋" (one or many videos), the picked one with a gold rim and its seconds; **HOW LONG IS EACH PART?** 5 · 7 · 10 · 15 seconds (new B-rolls 7; another length cuts again with empty parts, "No text yet"; an older 6 or 8 s cut shows "now 8 s"); the **Live** window; **YOUR {n} PARTS** with ⋯ (This B-roll) and the grid (3 columns, the text drawn as in the saved video, ♥ on each, ↓ once saved); **Save all {n} videos** → "Making {k} of {n}…" → **Save {n} to your phone** (the share sheet).
- Talking: **HOW MANY TEXTS?** 3 · 6 · 9; the Live window; **READ, THEN TALK** and the text cards (the text, its outline, ♥, the round gold Record, "▶ {k}" when takes exist); empty: "No texts to say yet. Tap the gold button below and the AI writes them."
- **Rows** (`.ld-list`, 56 px, icon, title, one line what you get, chevron): in Talking first Your recordings · {n} and Film with {name}; then About you, Swipe file, Knowledge, Your texts, AI pictures; the owner also Agent file, Members, AI use.
- A note: "AI writes these from your Swipe file. Read them before you post."
- **The dock** pinned at the bottom: one field ("Optional: a topic, or paste a viral text"; a question works too; a microphone where the phone can listen, × to clear) and the one gold button, whose words say what it will do: **Write {n} texts** / From your Swipe file · in {language}; a pasted text: **Remix into {n} texts**; a question: **Ask your Knowledge**; Talking: **Write {n} texts to say**; while it writes: **Stop** / "{k} of {n} ready · {s} s"; with no video: **Add a B-roll video** (the field hidden). Under a filled field, three small chips (Topic / Viral text / Question, 10 Dec 2026 review) show the guess and let you choose; the choice holds until the field is emptied; while a question is read the button says so (never "0 of n ready"). On a phone keyboard Enter is a new line; Enter never stops a run. After a Write the parts scroll into view when they sit under the dock. Smaller than 360 px the field hint is the short one ("A topic, or a viral text").
- **Empty (no B-roll):** one card "Add a video to write on" and "Upload a calm video, 10 to 60 seconds. It is cut into parts and each part gets a text."

**The Live window** (`studio/live.js`, a log a screen reader follows): the header (spinner, the current step, a clock), one row per step (Reading the examples, Your niche, Plan, Writing drafts, Checking, Rewriting, Picking), under them the examples ("#1 @creator · 2.1M · reframe: hook → twist → punchline"), the Writer's drafts (gold tag) and the Editor's verdicts (✓ / ✕ with the reason; "Check" for code checks), "Thinking · …" lines (the last 3, tap for all). The page scrolls to it when Write starts; each text lands on its part at once (a gold flash). When done it folds to one row ("✓ 9 new texts · 1 rewritten · 41 s"), tap to unfold. A broken connection says "Connection lost. Getting your texts…"; parts that got nothing good: "{k} parts kept their text"; a re-cut during a run: "The parts changed, texts not applied"; an old server: "Live details need the newest server". A question in the dock shows "Reading your Knowledge", the answer with its numbered sources as chips, and **Write texts about this**.

**Pages** (`studio/pages.js`, each a full page with the title at the top and the round Back, which goes back exactly one page; the phone's Back and Escape too):
- **Part page** (a tile): "Part 3 · 10 s", ‹ › to flip parts, the 9:16 preview (drag the text: it snaps to the centre lines; a tap goes to the text field), the text field, ♥ Like · ↻ New text (the next version at once, then a one-part run with one line under the preview) · ↓ Save, **Why this text** (the example it followed, its views, the pattern and beats, the point, the Editor's scores, or "Not checked by the Editor"), LOOK: Plain | Box, A− / A+, "Line on top" On/Off, "Drag the text to move it. Size and look count for every part.", **Record yourself saying it**.
- **About you** (the picture or its row): TikTok link and Refresh from TikTok, Name, @handle, Bio, HOW YOU WRITE, YOUR BEST VIDEOS (links), TEXTS IN EN / DE / ES, the line on top, WHAT THE AI KNOWS ABOUT YOU (read-only), Save, and last a quiet "Delete this account" (tap twice).
- **Accounts** (the name ▾): one row per account (✓ current), Add an account, Share profile.
- **Your texts**: Liked | Saved, each with Copy; empty states in words.
- **This B-roll** (⋯): how much space the B-rolls use on this phone ("Made videos go to your gallery, not here."), and "Delete this B-roll and its {n} parts" (a second tap confirms).
- **Your recordings** (Talking): the takes grid and its feed, Save all.
- **AI pictures**: AI photo of me, Food video (AI), AI credits.
- **Swipe file**, its **video page**, **Knowledge**, **Agent file**, **Members**, the **member gate** (a page with one gold button, no centred card), **AI use**: the same pages as before, on the same stack.
- A non-member's Write or Ask opens the member gate.

Gone (deleted, not hidden): the four tabs, the pill row, the ☰ menu, the size / language / arrow strip, Texts and style (Learn from, styles, pockets, topic, point of view), the AI chat page and its chips, the Misty chat page, the 25 Nov editor and Library, For You, Ideas, Save picture, "Make N videos". Checked in Chromium at 390x844 and 320x568 and with reduced motion (TESTING.md); not yet on a real iPhone.

## Companion camera (9 Dec 2026, `companion-cam.js` / `companion-cam-core.js` / `companion-cam.css`)

Opened by **Film with {name}** in Studio > Talking (10 Dec 2026; before: **Camera** on Studio > Profile). A full page (`#ccamPage`), no pop-up: the front camera, mirrored on screen; your companion's live 3D body sits on your shoulder (pose model, `vendor/mediapipe-0.10.14` pose_landmarker_lite) and does her things by star sign and care (DECISIONS.md "9 Dec 2026: the companion in the camera"). Top left the round Back (one step: recording -> stop, the video -> the camera, the camera -> the Studio; the phone's Back closes the page). Right column: her face (she is in the picture, pressed; off = the plain camera), the sign glyph (shows "Leo energy" in the picture and the video, off by default), switch camera. The microphone (listening, on by default where the phone can): a "Listening" pill at the top while it is on, what you say shows for a moment above Record, and "What you said" (with times, Copy text) under the video afterwards. Bottom: the red Record button, the time while recording, "Stays on your phone until you share it." After Stop: the video, **Save video**, **Share** (where the phone can), **Record again**.

**She never sleeps in the camera (10 Dec 2026, owner message 13: "she should be flying off ... being active, bringing me things").** No sleep act; care changes what she does, never how much. Rests are short and she fidgets on the perch (looks left and right, glances into the lens, small hops). While you talk she stays on your shoulder with small moves and saves the big ones (fly and fetch, show, peek, beg, circle) for your pauses. If nobody pays attention she escalates: a glance and a hop, then begging or a nudge, then a present held beside your face, then her sign's showpiece; hearing her name resets it with a happy spin. At least one fetch every 25 s in silence (40 s while you talk), items from things she has met first. A pause is half a second of quiet after she has listened 1.2 s; if you never pause she still slips away every 40 s, and after a fetch she sometimes lands on your other shoulder (the lively pass of the same day). She faces where she flies and keeps clear of the tool column, the said line, the sign chip and the hint. Her name is your companion's name; the hint reads "{name} sits on your shoulder and brings you things". Reduced motion: she perches, eyes open, and an item fades in now and then.

**Both formats from one take (9 Dec 2026, Emmanuel: "It records TikTok format and YouTube format at the same time").** The page asks the camera for its whole picture (4:3, the lens at its widest zoom; never a 9:16 slice, which was the "zoomed in" picture: `camAsk`, `zoomOut`). The screen shows the vertical 9:16 part (`crops().v`, the video and her layer are sized and moved so that part fills the screen). A small window at the top centre, under the Listening pill, shows the wide 16:9 part live; a tap slides it shut into a small "16:9" tab, a tap on the tab opens it again. Record makes two videos at once (two canvases, two recorders, the same microphone sound): the review page has **Vertical · TikTok** / **Wide · YouTube** to switch, **Save video** and **Share** for the one shown, and **Save both** (or **Share both** where the phone can share files). The gear in the tool column opens **Video settings**, a page inside the camera page with its own round Back: "Vertical and wide" or "Vertical only", 1080p or 720p, 30 pictures a second. A phone that cannot run two recorders gets the vertical video only, said in words on the settings page and on the review page. Close selfie: when the pose model sees nobody, the face model (`face_landmarker`) finds the face; she sits beside the face, under the chin or low in the corner on her side (the shoulder), never on the eyes, at a fifth to a third of the screen's width, seen a little from above with a soft shadow.

Also in two other cameras (9 Dec 2026): the **Spoken camera** (Studio, her face in the tool column under Flip camera; off until turned on; only before the first part) and **Scan's live camera** (a **Video** tile with her face in the tile row after Snap / Type number / Phone camera / Focus; it opens this page, whose Back goes back to the scan camera, `companion-cam-scan.js`).

## Studio: the owner's Members panel (10 Dec 2026)

`studio/` > the button "Members · locked" or "Members · open" (owner only, `studio/member.js`). The sheet holds, top to bottom: **Payment lock** (a switch with its state in words: on = only members open videos and use the AI; off = everyone with an account uses the Studio free; turning it off first asks "Open the Studio for everyone, free?"), **Monthly price in €** (the field shows the lowest sensible price faded inside it, "min. 9", one line under it says where that comes from, and a saved price under it gets a plain warning), then the search and the list of people with "Let in free". States: locked, asking, open, saving failed ("That didn't work. Please try again."), price saved, price under the minimum, and **not ready yet** (the pages are live before the server knows the switch: the card adds "Not ready yet: the server update is waiting for your OK." and the switch rests; it wakes by itself once the server answers). Someone without an account who opens a locked video or the AI gets the sign-in sheet; while the lock is off its text is "The Studio is open for everyone right now. A free account is all you need."

## Studio: the chat on top of Clip and Spoken (10 Dec 2026)

(Replaced 9 Dec 2026 by "Studio: the one profile", and on 10 Dec 2026 by "Studio: one screen": there is no chat at all; the dock field is the only AI input.)

`studio/` > Profile > 🎬 Clip and 🎙 Spoken. Top to bottom on both: the profile head and its round tools, then **the chat dock** (`studio/chat.js`): what you said and ↩ Undo in one line, the answer, the line to type into with "Aa" (folds the remote) on its left and the round button on its right (a microphone while the line is empty and the browser can listen, else the send arrow), the ready-made asks (✨ New texts, ✂︎ Length in Clip only, ✎ My own text, ↻ Remix a text, What can I say?), and the remote "All texts" (A−, size, A+, in Clip the look, and the five-way joystick). Under the dock the screen's own box as before: the shelf (B-rolls with their number in Clip, thumbnails in Spoken), Settings, "Built from", Grid / For You, the videos. The bar with ✨ New texts and Make / Save (Clip) or Record (Spoken) stays at the bottom of the screen.

Scrolled, the dock holds on to the top of the screen and is smaller (no ready-made asks until you tap into the line); the videos pass under it. After an ask the videos come up right under the dock. A question from the chat (what to do with a pasted text; how long the parts should be) shows as a row of buttons in the dock. Nothing opens over the page. Checked at 390x844 and 375x667.

## Studio: what a new person sees first (10 Dec 2026)

(Profile, chat and tabs replaced 10 Dec 2026 by "Studio: one screen": a new person sees the empty card and the one gold button "Add a B-roll video". The sign-in and member steps below still hold.)

- **`studio/` signed out or not a member:** search, three tabs (Swipe file, Profile, Knowledge; the Agent file tab is the owner's), under them one line ("Videos that worked: tap one to see why. Make your own in Profile."), the sort pill and the videos. A tapped video opens the sheet "Sign in or register to view more" (not signed in) or "Become a member" (signed in, not a member).
- **"Sign in or register"** opens the app page, which shows the account form at once ("Create your account · For the Studio. You go straight back after.", with "Already have one? Sign in" and the back arrow to the app's start screen). With an account, `door-return.js` goes back to the Studio page they came from.
- **Profile, an account with nothing in it:** (replaced 9 Dec 2026, see "Studio: the one profile": one action, ＋ Upload a video) opens on 🎬 Clip. The chat says "Start by adding a video from your phone: tap ＋ Add B-roll below. Then tell me what to make of it." and its first ready-made ask is "＋ Add B-roll" (the phone's video picker). Under the empty shelf: "1. Add a video (a B-roll). 2. Tell the chat what to write on it. 3. 🎬 Make, then 📲 Save." After the first video the chat's usual asks are back. ⭐ Inspo, empty: what Inspo is for and "＋ Pick videos".
- **The owner** sees four tabs; on Agent file the line reads "The prompts your clients' agents read. Clients get them through Client links."

## Studio > Spoken: where the text on screen can go (10 Dec 2026)

(The remote under the chat is gone since 10 Dec 2026: the look is set on the Part page and in the camera's own row.)

One place for all texts of the account, set by the remote under the chat (A−, size, A+, and the five-way joystick), by the camera's row (rail > Text: A− A+ · ← ↑ ↓ → · ⟲), by a finger on the text in the camera (two fingers size it), or by words in the chat. Each text is shown as close to that place as it fits inside what a tall phone shows of the 9:16 picture: the grid tiles, the For You feed, the camera, the saved video and the saved image agree. The title on screen keeps its own fixed place at the top.

## Settings is a page (9 Dec 2026)

Settings (`community-me.js`, `#cmePage`; opened by Community > Settings, the Circle header name, `openSettings`) is a full page in the design system's shell (`lowi-design.css` `.ld-shell`): Back top left, the title, your card (opens Your details), then You, Circle, App, Help & info and Delete account. No sheet, no grab handle, no scrim, no slide-up. Switches (Aura, VR, Language), Support (a link), Invite friends (copies the link, "Link copied" at the bottom) and the delete question work on the page itself. Every other row leaves the page and opens its own page; a sheet it opens (My cycle, Privacy & quiet hours, Look & time of day, Calm mode, About, Notifications, People, Body sound, Community rules) is shown full screen while it is up (`.cme-sub`, `html.cme-sub-host`, `community-me.css`). Back from there (the round back button top left, Escape, the phone's Back) brings Settings back at the same scroll position. Back on the delete question answers No. The tutorial row starts the tour and does not come back.

## Feedback and reviews (9 Dec 2026)

All full pages above everything else, header with Back top-left, no pop-up and no slide-up (`feedback.js`, `review-ask.js`):
- **Send feedback** (Settings > Send feedback): screenshots, one big voice-note button, a text box, "Send without my name", Send. Done state: a thank-you with Done.
- **Feedback inbox** (owner only, Settings > Feedback inbox): tabs Feedback and Reviews. Feedback: New / All, select, Transcribe, Copy, Download package, Mark done, Delete. Reviews: Waiting / On the website / Rejected; a card shows name, stars, date, words, the voice note in the app's player and what was said; Approve and Reject while waiting, "Take off the website" when public, "Back to waiting" when rejected, Delete (two taps) always. Empty states say in words what is missing.
- **The review ask**: a card on Home, low on the screen so the companion stays in view, after 5 minutes of use, once. It says it is a public review like a Google review, and that a problem or a wish goes to Feedback (button). Later / No thanks.
- **Your public review**: the lead, the Feedback note, 1. stars, 2. words or a voice note (record, listen, record again, delete), Send. Done state: thank-you (with the XP the first time). Back keeps what was written as a draft.

**Intermittent fasting (9 Dec 2026, `fast-door.js`, was "Meal gap"):** the Gap bubble on Home (and the `gap/` door) opens `LowiFastDoor` (`#fstDoor`), a full page in the design shell like Sleep and Water: timer ring with the goal, one line why (insulin rest), "When did you last eat?" / "When did you eat?" time tiles (now, 30 min ... 3 h, or another time), Change start time (−1 h / +1 h / −30 / +30), goal tiles 12/14/16 h, last 7 days bars, recent fasts, and "What happens after a meal" (the old phases view as a page, `LowiGapView.open({phases:true,page:true})`). Back = the universal round button. Ending under 4 h records nothing (existing rule); the result shows on the page, no pop-up.

**Period (9 Dec 2026, `cycle-door.js`, `#cycDoor`):** the same timer bubble opens Period instead of fasting when Period is in front (her pick in the switch at the top of both pages, Period | Intermittent fasting; default Period for women who never used the fasting timer). The bubble then shows a pink drop and the cycle day. The page: the switch, a hero card (cycle day of the cycle length, the estimated next-period window, only an estimate), "When did your period start?" (Today, Yesterday, 2, 3 days ago, Other day), how she feels today (chips), her average cycle and period length once she has two starts, calm meal ideas, Calendar and settings (My cycle, `cycle-world.js`). `LowiFastDoor.open/isOpen/close` are wrapped, so the gap door (`door-live.js`, `door-mode.js`) and Back see one page. People who chose "man" never see any of it (no switch, no Period, no My cycle, no Misty card section); `?door=pmos` shows this page too.

**Scan page (9 Dec 2026, `scan-glass.css`):** the camera bubble's photo-first chooser (`.b3-cam.b3-pick`) is a full page: header "Scan", one hero card with the question, "Pick one" and three tiles (Barcode, Food name, Photo). Typing a barcode or a food name and the result card sit at the top under the header. The live camera and its modes are unchanged (one capture surface, Barcode and Meal photo, barcode photo and manual entry inside).

**Back (9 Dec 2026, `back-stack.js`):** every Back is one step. Doors from Home bubbles: Kitchen > Spending / List / Receipt / Market / Cook > recipe > cooking each step back to the page before, then the Kitchen, then Home. Workout Lab > player (End) / done screen (Done) / coach / Mirror > Workout Lab > Home. Water, Sleep, Intermittent fasting (> What happens after a meal) > Home. Camera: typing or a result > the chooser > Home.

## The camera sheet's result card and the chat's speaker (14 Dec 2026)

- **Result card** (`cam-sheet.js` / `cam-sheet.css`, opened by the camera in the Home bar, also while the chat with the companion is open): the photo, the badge (Insulin-friendly / Not insulin-friendly), the food name as a button with a pencil, the carbs line with its advice, then Log it, Share and ↻ "Check again". Tap the name: "What is it really?" and a field with the whole name selected (the app's dictation mic inside it, mic-dictate.js), Update and Cancel; Enter updates, Escape cancels, a swipe never closes the sheet while typing, and the card rides on the keyboard. Update and ↻ show "Checking…" (a photo read again: "Looking again…") on the badge and disable the buttons; then the card shows the new read with one line under it ("Updated from your words." / "Checked again.", or why it did not work, with the old result kept). ↻ checks the corrected words again when there is a correction, else the same photo afresh. Retake on the "not food" and "failed" cards still goes back to the camera. Look (14 Dec 2026, LS-RD-GLASS): the sheet, the camera view, the busy, result, not-food and failed cards are the widget room's frosted teal glass with a soft glowing teal edge (teal primary button, #1A3D4A buttons); the verdict pill and the notes keep their green / amber / red.
- **Chat speaker** (`redesign-p2.js` / `redesign-p2.css`): one round 44 px speaker under each answer, next to thumbs up and down. A tap reads that answer with the phone's voice at once; while it reads, the same button is lit and says "Stop reading", and a tap stops it. The panel header has only the close arrow. Answers are not read aloud on their own; closing the chat or asking again stops the voice. Look (14 Dec 2026, LS-RD-GLASS): the answer panel is the Talk bar's frosted teal glass with its glowing edge; the question bubble, voice pill and source card are teal, the speaker is lit teal while it reads.

**Widget room, Workout Lab widget (14 Dec 2026, `redesign-ward.js` STAGE, `redesign-ward.css` "the Workout Lab's stage"):** the gym (`#mv-screen`) stands open in the widget. Every page it opens plays in a window at the top of the widget (`.w3-pslot[data-slot="player"]`), the same element moved in, never full screen and never another page: the workout player `#mv-player` (End question, done screen) with the finish celebration `.mf-celebrate` laid over it, Mirror mode `#mmOv` (chooser, set-up, camera, without camera, done sheet, deadlift), the coach's pages `.co-ov` (Start my day, My body, Coach settings). The machines step aside while a page is open. A machine's card (`.gy-card`) opens under its row. Back: the page's X / Back / Done / Escape / the phone's Back is one step back to the machines (scrolled to the machine that was tapped), then the next Back leaves the widget room. Machines: Mirror (card > Start > Mirror mode), Chair, Bench, Treadmill, Dumbbells, Bed (card > minutes > Start > player), Barbell (card > Start > deadlift set-up in Mirror mode), "Just ate? Move 10 minutes" (after a meal, player), Start my day (coach), My body and Coach settings (coach, once the profile exists). The fridge widget's pages (Shopping list, Spending) keep the teal bar.

**Her card (15 Dec 2026, `her-level.js`, `companion.js`, `evo-card.js`, `herb-tamagotchi.js`):** Home top left: the level ring (`#herLevel`, 48 pt glass, her level number, a ring to the next level in her sign's colour, gold at 25; label "{name}, level {n}. Open her card"). Tap → her page (`.cf-ov`): her name, her current card (`.cf-cardhero`, tap → card viewer), "Level N · form", sign glyph + sign + colour name, XP bar "X XP to level N+1", next-form line, Her forms (reached: her picture; locked: her silhouette, ???, Level N, XP to go; every row opens its card), style, sharing. Card viewer (`.evc-ov`): one card at a time, arrows and swipe through six, Save picture, Back "‹ {name}" one step (card → page → Home). Evolution into a new form (`#lhEvolution.lh-evo-form`): old form → flash → new bigger form, "{name} evolved!", form name, "Level N", what it is, "See her card" (→ card viewer at the new form; Back → Home) or "Continue". Misty's card: the door "Her card" opens the same page.

**Her card, round 2 (15 Dec 2026):** the Home ring sits at top left 66 / 34 px under the safe area and fades aside (`hl-aside`) while she or her speech bubble covers it. Card viewer: the card ≈92% wide, `.evc-navrow` (‹, "Form N of 6", ›) under it, Save under that; sealed cards hide Save. Evolution into a new form (`#lhEvolution.lh-evo-form`) is full screen with a sign-tinted veil: "{name} is evolving…" over the old form, flash, the new form big, then "{name} became", form name, "Level N", one line, "See her card" / "Continue"; the app Back (`#lwBX`) is hidden meanwhile. Reduced motion: the new form big, the old form in a small "Before" chip.

**Her card, third round (15 Dec 2026):** the card (`evo-card.js`, 900 x 1260, saved at 1.2x) is her world edge to edge in her sign's colours (water, rays from above, constellation, bubbles), her body 68% (form 1) to 94% (form 6) of the art window between a glass top band (form name, her name, "Now", the big level number with "LV", the sign gem and element) and a glass bottom panel (the form's line, her own details line from `look()`, stat tiles, LOWiSPIKE, POWER pips, No.). Viewer: a holo shine follows a drag and the phone's tilt (still under Reduce Motion, never in the PNG); Save is disabled until the PNG is ready, then opens the share sheet in the same tap (phone without file sharing: "press and hold"; computer: download). Her page (`.cf-ov`) and her hub (`#mistyHub`, `misty-hub.js` through `LowiCompanion.header`) open with the same header `.cf-hd`: her card left (tap → viewer, Back → where you were), name, "Level N · form", sign line or "No sign yet" + "Add your birthday" (tap → her page closes, the birthday question opens), the XP bar in her sign's colours, "X XP to level N+1", "New form at level N", what makes her grow. Her page then shows "Her forms" as ONE row `.cf-evo` (six forms at their true relative sizes, bottoms aligned, "Now" under the current one, "Level N" under the others, locked ones as glowing outlines round a dim inside; each picture at its true share even where its 30px tap target is taller; each opens its card), the hint, Style, sharing. Evolution: "{name} is evolving…" with the new form's glowing outline standing behind the old form before the flash; the line under the form name in the phone's language.

**Her card, fourth round (15 Dec 2026):** each card is sized by her head (`evo-card.js` `ladder`: head about 28% of the card width on card 1 to 45% on card 6, head and eye span +9% every flip, she stays whole), and her world on it levels up: water and bubbles, + light rays (form 2), + petals (3), + a starlight trail (4), + a sunburst behind her head (5), + aurora ribbons in two colours across the top (6). Details line: "4 stars around her · big eyes" (no arm words). Sealed card and the locked forms in the row on her page: a crisp dark silhouette with a sharp outline in her colour (6 px on the card, 2 px in the row), no face. Viewer: a rainbow shine band with a hole round her head; Save turns into "Saved ✓" for 2 s (no toast); the hint line under the card carries the press-and-hold hint. Header copy: "and she keeps every form". Evolution: her new form's glowing rim (her colour, white core) pulses three times round the old form while light rises from the bottom; the new form appears in the rim's place. Reduce Motion: one row above her name, small "Before" → big "Now", her card stills.

**A birthday in the Community room (15 Dec 2026):** on the day of someone's birthday the room (`#cgThread`) carries `#crBday` between its header and `#cmList`: a row of cards (`chat-birthday.js` `topHTML`, `data-chat="profile"`, so a tap opens the existing person card), one per birthday person, yourself included, also for people who wrote nothing. That person's companion drifts on their newest picture (`.cb-pet` inside the post's `.cs-photo` or `.cs-album`, no taps), and their name carries a small cake (`.cb-mark`). `#cmPaneChat[data-bday]` holds the number of birthdays. Styles: `chat-birthday.css`. Nothing of this exists on an ordinary day.

- Your birthday at Home (15 Dec 2026, `birthday.js`): on your own birthday, once a day, the star-sign moment `#bdSky` (a full-screen button: your constellation in an astronomer's ring in your sign's colours, a jellyfish and a starfish; ends by itself or with one tap), then her greeting in her own bubble (once per app open), then the present box `#bdBox` above the Talk bar on the right (a symbol; left when she swims under it). One tap: `#bdOpen` (two seconds of light), the XP present, the app's own evolution moment, the birthday garden on both banks of the stream, and her line about it. During the birthday month a wish is cut along the left leg of the arch (`#slMarks [data-slm="bday-<year>"]`, a tap makes her say it). Nothing of this shows on any other day.
