# Onboarding: what a new person sees, and what each line is based on

E-man (Oct 17, 2026): always check that the onboarding is up to date with the newest changes: "the style, how it looks,
the design, the logos, the pictures you use, the wording, the explanation, everything."

This file is the source of truth for the first-run flow. `tests/onboarding-current.test.cjs` reads it and the code, and
fails when they drift apart. **Every release that changes something a new person would see or be told must update this
file and the onboarding copy in the same commit.**

## The flow, in order

| # | Screen | Code | Explains | Based on |
|---|--------|------|----------|----------|
| -2 | **One page to get in** (30 Dec 2026, DECISIONS.md "one page to get in"; before: one sheet since 20 Dec 2026, one door) | `one-door.js`, `one-door.css`, `index.html` `R2.showGate` / `R2.onboard` / `bdayPage`, `play-first.js` | Someone without an account is inside the app at once, on the Community chat; there is no "Get started" pill. The card **People talk here** says what the room is; in the chat's box and in the bar on Home, where a member types, stand two buttons: **Join free** (Kostenlos mitmachen / Únete gratis) and **Log in** (Anmelden / Entrar). Both open ONE full page, one question at a time, the field and its button above the keyboard, a bar at the top that fills up, one Back = one step. **New**: first name, birthday (three boxes with the number keys; the date and the sign stand under them in words), email, password (8 characters, it counts down), then the companion is born, then "What do you want?" (gender and what to look out for are folded), then the Home Screen (row 11). **Has an account**: email or username ("Email or username" / "E-Mail oder Benutzername" / "Correo o usuario"; a username never leads to a new account) and password on one page, "Forgot password?" and "New here? Create an account" under it. An email that has an account already goes over to logging in by itself and nothing typed is asked again. What does not work says so in a red box with a red button. Anything that needs an account (writing, the Studio, a scan, a heart, Follow, a recipe on a person's page) opens the page with one line that says why ("Join the chat", "Read the recipe") and the two choices **I'm new here** / **I have an account**. Inside TikTok's or Instagram's own browser it first offers to open Safari or Chrome. Apple and Google show only when they are on at the server. | `community-chat.js`, `redesign-p1.js`, `companion-birth.js`, `pw-reset.js`, `install-guide.js` |
| -1 | (not shown since 20 Dec 2026, row -2) The game, first (13 Dec 2026, later) | `play-first.js` | A new visitor in a browser lands in the app and the ride starts by itself: no page before it, no setup, no account. Leaving the ride, finishing it, or a tap on the bar or the tabs opens the store page (row 0) with **Register**; a later visit opens on that page. After Register and setup: the Home Screen question (row 11). | `stream-ride.js`, `store-page.js` |
| 0 | (not shown since 20 Dec 2026, row -2) Store page (new visitors in any browser, first) | `store-page.js` | App Store look. **Open** (Öffnen / Abrir) goes straight into the app, "Free · no download" (13 Dec 2026: nothing to install first, no account first). A small link "Or put it on your Home Screen" plays the install animation (`install-replay.js`) for whoever wants it first; not shown in an app's browser (TikTok, Instagram), where it cannot work | `store-page.js` |
| 1 | (not shown since 20 Dec 2026, row -2) What it is + why | `herb-start.js` step 0 | headline "Eat smarter. Become your healthiest self, as a game." (Oct 25, Eman: weight loss is a side effect, not the headline), the five habits (Shop & scan, Fuel, Water, Move, Intermittent fasting; Gap until 9 Dec 2026) power the companion. Button "Get started". Skipped after Open on the store page, which already said what the app is (13 Dec 2026) | `shop-scan.js`, `shop-scan-core.js`, Home bubbles |
| 2 | (not shown since 20 Dec 2026, row -2: the sheet asks the first name) Your first name | `herb-start.js` step 1 | the companion asks your name; first spark (+5 XP). Button "Continue", under it "Free. No account needed to try." (13 Dec 2026: it goes into setup, not to the account form) | `LowiHerbIdentityCore.cleanName`, `firstReward()` |
| 3 | (no account form here since 13 Dec 2026) | `index.html` `R2.tryApp` | the phone is marked trying (`lowi.gate` "try"); the sign-in screen stays away. "I already have an account" on screens 1 and 2 still opens Sign in | `index.html` (LOWI_CLOUD) |
| 4 | (Setup runs as a guest) | `index.html` `R2.onboard` | setup is the same for a guest, on the same page; there is no "You're all set" page at the end (30 Dec 2026) | `index.html` |
| 5 | Birthday | `index.html` `bdayPage` | birthday gives the companion its face and name; under the button: the card shows day and month, never the year | `companion-birth.js` |
| 6 | (not asked in setup since 9 Nov 2026) Photo | Profile | optional | |
| 7 | What do you want? | `paintOb` | goals, own words; folded: gender, cycle, what to look out for | `S.user.tags` |
| 8 | (not asked in setup since 9 Nov 2026) Grocery shopping | `shop-plan.js`, asked in the Shop and in Profile | the person picks a bubble: Once / Twice / 3 times / More per week, or It varies; optional weekdays pick the bubble for them; shop optional | `shop-plan-core.js` |
| 9 | Starter plan (optional) | `herb-start.js` `ivOpen` | up to 4 optional questions, first steps on Today | `starter-core.js` |
| 10 | Free account, asked later (since 20 Dec 2026 it is the one sheet of row -2, line "Save your progress"; closing it = Later) | `account-ask.js` | after the first real thing (a meal, a move, a scan, a fast; water until 27 Dec 2026, when water logging left the app) or when they come back on a later day: "Save your progress · A free account keeps {companion} and everything you log safe, on any phone." Create free account / Later / I already have an account. At most once a day, every third day after three Laters; never over setup, the tour or another sheet. Signing up upgrades the guest (same id, everything stays) | `account-ask.js`, `index.html` `doSignup` |
| 11 | Home Screen, the last step (once per phone, `lowi.install.asked`; also once after logging in on a new phone; Settings keeps "Put it on your Home Screen") | `one-door.js` steps `home` / `how`, `install-guide.js` | "Put LOWiSPIKE on your phone: then it opens like any app, and you stay logged in." **Show me how** plays the picture for exactly this phone and browser (nobody is asked which one), **Later** goes into the app. The icon carries the sign-in; if the app still asks, **Paste sign-in** (Anmeldung einfügen / Pegar acceso) does it. Not on a computer and not in the installed app | `index.html` `LowiHandoff.carry`, `daily-ritual.js` |

Since 1 Jan 2027 nothing follows the last step: the Community no longer opens its own welcome, questions or profile page. Its rules are named in the sign-up line (row -2) and open there.

A guest's profile stays private (no Community card, no ranking) until they make the account (13 Dec 2026). Existing users never see this flow again (`S.setupDone`). Their shopping rhythm is set or changed in
Profile > About you > Grocery shopping (`shop-plan.js` card), never forced.

## Facts the copy must keep true

- **Shopping rhythm:** only what the person picked: a times-per-week bubble or It varies, plus optional weekdays (picked days
  are the frequency). No default, no guess. The glow timing (`every`) is derived (1x = 7 days, 2x = 4, 3x = 3, More = 2, days =
  longest gap, It varies = none); old typed numbers migrate on read to a bubble that is never stricter, and 8 to 60 days stay
  as they were under It varies. Missing a shop never means someone ate badly. Stored in `lowispike.shopplan.v1`; read it through `LowiShopPlan` / `LowiShopPlanCore` only.
- **Tree of Life** (`life-tree.js`, 29 Nov 2026): People > My family tree (also Your details and every person card). A family tree (everyone alive hangs as an ornament in the crown, a row per generation, you in your own row; the people who passed away rest in the roots, the oldest deepest; one title per person: Mom, Dad, Sister, Cousin, Great-grandma ...; family on the app can be asked to join trees, then both see each other's family) and, one tap on the open Family tree tab away, a separate Friends tree. Pinch to zoom, one finger moves it. Family members on the app are keepers unless switched off. In My last words the user's own companion reads each question aloud with ideas (30 Nov 2026), and voice messages can be recorded like a diary and played back in the app (30 Nov 2026, evening). My last words: burial and farewell wishes, messages, videos and files, locked on the server until keepers report a passing and the person does not answer I'm still here (7 days, or 2 days after a second keeper). Never promise more than that: the project's database admins could technically read the rows.
- **Kitchen** (`eat-kitchen.js`, `eat-core.js`, `eat-recipes.js`, `eat-pics.js`, 1 Jan 2027): Widgets > Kitchen. The person taps what they usually eat, or tells their own Muse once by voice, words or receipts; no AI of the app is used. From then on one page shows everything: first and brightest the food vlog (Make my vlog), then the next meal (one button, Show me how), the day two ways (day, week, month, year), every meal with its better one, weight, food money, Change my meals. How old somebody is, allergies, illness, what they never eat and the budget are asked once, one at a time, and can wait. Under 18 or pregnant: nothing is swapped for less. It has no tour card: the screen says what it is. The three tabs are Today, Kitchen and Gym; the cycle is the last box on Today. Under the video stands the shopping list of the week (`eat-shop.js`): whole packs with estimated prices, ticked off in the shop, each with the photo of its dish. A Kitchen can also arrive filled in by the owner (`eat-gift.js`): then the tiles step is skipped and a line says so. The first box is always the food vlog, before and after (1 Jan 2027, night): the person picks a photo of their own face, side and body if they like. Every copy for the assistant is followed by the page "Copied! Now paste it". Since 2 Jan 2027 every meal stands there as two plates, "You eat this now" and "Eat this instead", with "Do you eat other things too?" right below; the vlog's preview says that it is only the preview.
- **Grocery Run** (`grocery-run.js`): not loaded since 1 Jan 2027, file kept.
- **Shopping glow + hunt** (`grocery-hunt-core.js`, `grocery-hunt.js`): two different products caught on one day (barcode
  in the shopping scanner or a fresh product photo) is a shopping check-in. The worlds glow brighter for the rhythm plus a day,
  then fade over one rhythm back to the normal look, never below it. Pause and "couldn't scan" exist. The hunt reads the
  rhythm from `LowiShopPlan`; without a typed rhythm it uses a quiet weekly timing and shows no number. Shop finds and power
  combos (e.g. Speisequark + kiwi + almonds) work on this phone; sharing with other shoppers needs the proposed Supabase
  tables and the person's consent, so the copy must not promise other people's finds yet.
- **Grocery bucket** (`grocery-bucket-core.js`, `grocery-bucket.js`, since 23 Oct 2026): after a product check the card offers
  Add to bucket or Skip. Today's bucket is kept per day on this phone (`lowi.bucket.v1`, 14 days), with Undo and a small list
  to remove items. The list has a shop pick, each item's spike points and price (typed or real reports, never invented) and
  totals. "Today's groceries + what to cook" opens a sheet with what was bought, up to 3 Cook recipes that use it, and
  "What you cooked": type it (Log it) or Snap a photo, with chips for the groceries that went in. That meal goes into the
  normal meal journal (same XP cap and same-food-once rule); the bucket only links it to the items used. The Log meal scan
  and the shopping camera's own cart don't show the bucket row.
- **Scanner:** Scan opens a chooser (5 Nov 2026): live barcode scan (keeps reading product after product: Add to cart or
  Skip), a photo of your food (the phone's camera; a barcode in it is read for free, otherwise the AI checks the food) and
  Deep analyze; typed barcode or food name under it. Results are *estimates* from the label, not medical
  advice and never a promise of "no spike". The Deep analyze link opens the LOWiSPIKE GPT; the photo upload there is manual
  and nothing comes back into the app automatically.
- **Controls:** drag the controller to fly, 2 taps = back, 3 taps = autopilot, double tap with a second finger while flying
  = her shot. Hold (since 5 Nov 2026, `misty-pad.js`): on Home, holding the middle of the controller still for about half a
  second opens every bubble at once (hold again to fold them); holding it while she is out flying or inside a world, or
  pressing its rim and holding, = forward. In Calm mode the controller only opens every bubble (any hold; dragging does
  nothing). No timed exploring trips any more (since 5 Nov 2026, `sun-meter.js` `TIMED_TRIPS = false`): a full sun no
  longer offers "Send her exploring", and a trip that was still out comes home on the next open with its find.
- **Before the birthday step the companion is not called Misty** (`tests/onboarding-misty.test.cjs`).
- **Gender (since 23 Oct 2026, Emmanuel):** four choices in setup (About you) and in Profile > About you, in this order:
  Frau / Mann / Nichtbinär / Keine Angabe (Woman / Man / Non-binary / Prefer not to say; Mujer / Hombre / No binario /
  Prefiero no decirlo). Stored as `S.user.gender` `f` / `m` / `n` / `x`; old `f` / `m` / `x` values stay as they are. They/them
  are pronouns, not a fifth choice. Nothing about the body is guessed from `n` or `x`: PCOS follows the person's own pick for
  everyone except `m`, the cycle is switched on by itself only for `f` (`isFem`) and stays a free opt-in in Profile for
  everyone else (since 20 Dec 2026 also from the cycle widget, the first widget of the widget room: "Track your period?" with Yes / Not for me; never shown for `m`), and the body fat estimate treats `n` / `x` as unknown (wider range). List: `LowiR2.GENDERS`.
- **Own condition (since 23 Oct 2026):** under the condition chips, one optional line "Something else? Type it here" (e.g.
  sickle cell disease), max 120 characters, also in Edit profile (since 24 Dec 2026 its own small screen "Health notes", `page-guide.js`) and listed in Your details. Stored in `S.health.condNote`,
  so it stays on this phone like all health data (`PRIVATE_KEYS`): no account backup, no Community, no server. It changes no
  tips; the hint says it is a note, not medical advice. Tests: `tests/onboarding-gender-condnote.test.cjs`; browser check:
  `tools/check-onboarding-gender-note.cjs [url] [lang] [device] [prefix] [light]`.

## Look

Same see-through blue glass as the Move panel: `onboarding-world.css`, `herb-start.css`, `shop-plan.css`. Round bubble
controls, light buttons keep dark text, no screenshots or stock pictures (the companion is drawn live, so it never shows an
old version of the app). The wordmark is the live `LOWiSPIKE` text, not an image.

## Release checklist (onboarding)

1. Did this release add, rename or remove anything a new person is told about? Update the copy (EN, DE, ES) and this file.
2. Did it change a control, a bubble name or a world? Controls are taught in the app (`misty-hints.js`, `misty-pad.js`, the tutorial), not before the account (21 Oct 2026, simpler conversion screens). Check the habit chips on screen 1.
3. Run `node --test tests/onboarding-current.test.cjs`.

## Replay tutorial (19 Oct 2026)

Settings > Tutorial replays a guided tour (`tutorial.js`, steps ONLY in `tutorial-steps.js`) as if the person were new, without touching their data. Since 1 Jan 2027 it is seven cards along the bar at the bottom: she says hello, Scan product, Today, Workout, Community, Studio, all set; each opens the real room and is read aloud in EN, DE and ES (`TUTORIAL.md`). The notes below about single tour cards are older and describe cards that are gone. When onboarding copy changes, check that the matching tutorial step says the same.

Hello card (6 Dec 2026): the companion says a tap on her rides the stream (the stream ride, `stream-ride.js`) and holding her opens her card, in EN, DE and ES, voice re-recorded.

Inside the ride (6 Dec 2026, planets): no new tour card. The ride teaches itself with one short hint at a time, now also "Tap a planet to fly there" when a planet is in good view and "Drag to fly. Tap a stream to ride again" on the first flight, in EN, DE and ES; the arrow back to the stream is named "Back to the stream" for screen readers.

Inside the ride (6 Dec 2026, the galaxy view): still no tour card. One more hint, once a ride after the planet hint: "Pinch out to see the whole galaxy" (with a mouse: "Scroll down to see the whole galaxy"), and in the view "Tap to ride on", in EN, DE and ES.

Home in 3D (7 Dec 2026): his home is now a real 3D place (built in Blender from his painting): a swipe or a tip of the phone looks all the way round and up and down, and the ride starts inside it, following her up through the arch into the galaxy. No new tour card and no new words: the same swipe and tilt as before, they just reach further.

Move card (23 Oct 2026): the tour tells people to check the step counter on their own phone at the end of the day, tap Move and pick Casual, Steady or Epic (under 5k, 5k to 10k, 10k plus steps), in EN, DE and ES, with a new voice clip. The Move page step says today's step range is at the top. LOWiSPIKE does not count steps itself.

- **Start my day** (`coach.js`, 30 Nov 2026): the big gold button on the Move gym. First tap: a 45-second setup (goal, body, gear, limitations, Daily or Split, the doctor note) and 4 checks (floor sit-and-rise, one-leg balance, 30-second sit-to-stand, 3-minute walk) that set level 1 to 3; then a voice coach runs the whole session station by station (Easy / Right / Hard after each set). Checks again every 30 days. My body shows this week's muscle map and a body shape that is always labelled Simulation.

Aquarium Home (8 Dec 2026): Home is the companion's aquarium. With the 3D world live, the cell jelly is a real 3D body that swims, rests, eats drifting plankton and sleeps at night. One finger on the water drops a crumb for her, one finger on her pets her. The bubbles (the menu) are there for 10 seconds every time Home opens, then fade (9 Dec 2026). Tapping twice anywhere on Home (or once with two fingers) shows or hides them, and a line on Home says "Tap twice for the menu" until it was done three times. A long press on the water pulls her to that spot, she dips into the water and the stream carries her: the stream ride starts. A tap on the open sky in the arch starts the ride the same way (13 Dec 2026: every start from Home is her going into the water and the stream carrying her; she never flies off on her own from Home). She belongs to the home, not the screen: look round and she stays where she was, then swims to where you look. A pinch on Home only zooms his home a little (it never opens the galaxy view). In the ride his home stands behind the start; flying into it brings you Home, and the bubbles show for 10 seconds again. She has a small voice (a plip for a crumb, a trill when petted; Settings > Game sounds turns it off) and, left alone, chatters in a speech bubble (short lines about two seconds apart, with breaths; a touch stops her): alien at first, then the words she picks up from you. Tapping the bubble opens one field, "Say something" (10 Dec 2026; it was "Teach a word"): type or dictate a line (the field is at the top of the screen, so the keyboard never covers it), it shows at the top of the picture, and she answers and does it: come here, dance, bring your pearl, good night, who are you, let's go. The field shows a new example each time. She keeps one new word from every line; her words stay on the phone. The tour shows the menu while it runs. Without the 3D world Home keeps the painted companion and its bubbles as before. Film her (10 Dec 2026): in the field where you talk to her there is "Film her"; it makes a short upright clip of her with her bubble and voice that you can share or save. It stays on the phone. Music shell (10 Dec 2026): removed from Home on 13 Dec 2026 (Emmanuel: "Mach die Muschel weg"); it is never shown.

Her things (10 Dec 2026): a new person sees a pearl of light sink into her water a few seconds after the menu has gone, and sees her find it. Nothing to learn and nothing to read: one finger on the pearl flicks it away and she brings it back. No reward, no tour card (`tutorial-steps.js` `GESTURE_EXEMPT`).

Your garden (9 Dec 2026; no Home bubble since the evening of 9 Dec: "Her garden" on her page opens it): the Garden page: sunbeams (from meals, Moves, scans and rides; water until 27 Dec 2026) buy seeds, cell butterflies and colour drops for the water, the stones and the leaves. A first seed is a gift. "Plant a seed", then one tap on the ground; plants grow over real days, faster on a healthy day, and she notices them. No tour card: the page and the plant bar say what to do (`tutorial-steps.js` `GESTURE_EXEMPT`).

Home in the game (10 Dec 2026): nothing new to learn and no new words. The same touches as before (long press on the water, a touch on the open sky, the X) now happen in one world with one moving camera, with no flash between Home and the ride; a long press works with the menu showing too. No tour card changed.

Play without hands (9 Dec 2026): not in the tour and not in the hello card (an accessibility setting, `GESTURE_EXEMPT` in `tutorial-steps.js`). Two quick taps on the companion with the menu gone open its page; the page explains itself in EN, DE and ES, and Start shows its own lock-in screen with what to do (second round, 9 Dec 2026).

Race a friend (9 Dec 2026): not in the tour (`news.json` for its release: `"tutorial": {"none": "a button on the ride's own score card that explains itself on its page"}`). Play with sits on the score card beside Again; its page says what it does in EN, DE and ES.


13 Dec 2026, later: the store page (row 0) shows only its button, like the App Store (no "Free · no download", no Home Screen link); after the game the button says Register and opens the account form. Row 11 now asks two things first: "What phone do you have?" and "Which browser are you using right now?", then opens the guide for exactly that phone and browser.

Her card (15 Dec 2026): a small round number top left on Home is her level; one tap opens her page with her card. Not in the tour and no new tour step (tutorial updates are paused; the button has a spoken label in EN, DE and ES, and her page and card explain themselves). Evolving into a new form now ends on "See her card" or "Continue".

Her card, round 2 (15 Dec 2026): the level ring stays top left on Home, a little lower and further in than before (clear of the glass orb), and fades away while she swims under it or speaks there. Evolving into a new form is now a full-screen moment that ends on "See her card" or "Continue". No tour step changes.

After onboarding (20 Dec 2026, chat-first): set-up still ends on the companion and the tour still starts and runs there. From the next opening on, a person who has finished set-up (and has no tour waiting) opens on the Community chat, the first tab; the companion is the second tab. Nothing in the onboarding copy or the tutorial steps names a tab's position, so no copy changed.

One door (20 Dec 2026, DECISIONS.md "one door"): there is no start screen, no store page and no separate sign-in page any more. A person without an account is inside the app; the Community chat shows the card "People talk here" with **Create free account** and **I have an account** (27 Dec 2026; before: a pill "Get started" top right); every way to an account is the same sheet (`one-door.js`), in EN, DE and ES. The tour and the setup are unchanged and still start after the account exists.
- **Invite code** (`invite.js`, 2 Jan 2027): a new person sees one slim box "Get Muse with this code" first in the Studio, nowhere else; its X puts it away, and it goes by itself once the assistant has worked for them. Nothing opens by itself.

- 2 Jan 2027: on an iPhone outside Safari the door first asks to open LOWiSPIKE in Safari (or copy the link, or stay). The coach's question "What do you have at home?" includes Bike.
