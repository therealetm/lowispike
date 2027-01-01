# LOWiSPIKE ordered work queue

This is a handoff queue, not permission to start every item. An agent takes one ticket at a time unless the user explicitly authorizes parallel work. Before starting, confirm it is still relevant against the current app and remote `main`.

Status values: `proposed`, `ready`, `in progress`, `blocked`, `done`.

## LS-001 — Complete the screen and state inventory

- **Status:** done
- **Order:** 1
- **Depends on:** none
- **Scope:** Document every primary screen and its default, empty, loading, error, sheet, and reduced-motion states. Capture the intended hierarchy at 390x844 and identify the owning source files.
- **Acceptance:** Today, Community, Scan, Cook, Move, profile, herb home, evolution, and update flows are covered; each state has a reference image or precise layout description; no implementation changes are bundled.
- **Evidence:** `SCREEN_MAP.md`, `ARCHITECTURE.md`, `DATA_CONTRACTS.md`, `TESTING.md`, and `RELEASE.md` added on 2026-10-14.

## LS-002 — Run a real iPhone/PWA regression pass

- **Status:** proposed
- **Order:** 2
- **Depends on:** LS-001
- **Scope:** Test the installed PWA and browser experience on physical iPhone hardware, including 390x844, 375x812, and the smallest supported viewport available.
- **Acceptance:** Home, Scan, Cook, and Move show their essential controls without accidental page scroll or bottom-nav collision; safe areas, camera permissions, keyboard, offline launch, update behavior, and reduced motion are recorded with actual results and screenshots.

## LS-003 — Verify companion care end to end while signed in

- **Status:** proposed
- **Order:** 3
- **Depends on:** LS-002
- **Scope:** Exercise all five real care events using production-shaped data and verify the shared XP ledger.
- **Acceptance:** Meal, swap, movement, scan, and recipe completion each play the correct animation and award XP once; replay/navigation awards zero; wilting recovers after one action; 100 XP triggers Sprout evolution; a multi-stage jump produces one combined reveal.

## LS-004 — Validate herb reminders on an installed PWA

- **Status:** proposed
- **Order:** 4
- **Depends on:** LS-002
- **Scope:** Confirm reminder scheduling, copy, limits, quiet hours, permission denial, and tap destination using supported production notification behavior.
- **Acceptance:** At most one reminder is delivered per day, none is delivered at night, copy offers one easy action in the herb's voice, and tapping opens the herb experience. Denied permission produces no repeated prompt.

## LS-005 — Reduce `index.html` risk incrementally

- **Status:** proposed
- **Order:** 5
- **Depends on:** LS-001, LS-003
- **Scope:** Extract one well-tested boundary at a time from the large inline app, beginning with the Scan capture controller, Move pre-paint compaction, or Cook shuffle orchestration. Do not redesign behavior during extraction.
- **Acceptance:** One source of truth remains for each extracted feature; all existing tests pass; new boundary tests cover initialization and duplicate mounting; no visual or storage migration regression; the change is shipped separately from feature work.

## Ticket template

When adding a ticket, include:

- **Status** and **order**
- **Depends on**
- **User-visible outcome**
- **Files or subsystem in scope**
- **Explicitly out of scope**
- **Step-by-step implementation notes** only where order matters
- **Acceptance criteria** that can be observed or tested
- **Evidence required**: automated, visual, browser, simulator, physical device, or live deployment

## 2026-10-14 - Sign-in handoff follow-up

- [ ] Physical iPhone: sign in in Safari, tap "So geht's", add to Home Screen, open it, tap "Anmeldung einfügen" -> signed in as the same account. Note whether it signs in by itself (CacheStorage shared) on this iOS version.

## LS-COM-VERIFY — Community backend, privacy and device acceptance

- **Status:** blocked on project access/verification environment; frontend implementation provided separately.
- **Depends on:** Community branch integration review; current live schema/RLS export, realtime configuration and two dedicated authorized test accounts.
- **Outcome:** Establish actual shared delivery, owner authorization, moderation persistence and consent with screenshots and device evidence.
- **Scope:** Review the unapplied SQL proposal; audit/remediate old public birthdays/type/sign and old-client writes; run the opt-in two-account checker; assign report review/retention/abuse controls; verify block persistence across devices and local quiet controls. Test Community navigation, phone/iPad portrait/landscape, keyboard/safe areas, long history, Home/For You/companion/fasting regression and PWA offline upgrades.
- **Out of scope:** Home redesign, XP/evolution, fasting storage, scanner/cooking, product game, private messages and personality-based access rules.
- **Evidence:** actual backend/account results, browser console plus before/after captures, physical phone/iPad keyboard tests and release-owner build/Pages verification if deployed. `COMMUNITY_CHAT.md` records the implemented boundary and current blockers.

## LS-KITCHEN-DECOR — Kitchen: decorate and upgrade your kitchen with points

- **Status:** proposed (future idea from Emmanuel, Oct 26 2026; do not build until he asks)
- **Order:** after the Kitchen pantry game has been live for a while
- **Depends on:** Cook > Kitchen game (`kitchen-game.js`, `kitchen-game-core.js`), the shared points ledger (`LowiHost.award`)
- **User-visible outcome:** the points earned in the Kitchen (daily look, binning, healthy kitchen) can be spent to decorate and upgrade the fridge and cabinet: colours, magnets on the fridge, a nicer cabinet, extra shelf space.
- **Scope:** a small catalogue of cosmetic upgrades, a spend flow that uses the existing points (no new currency, no real money), saved per account, shown in the existing fridge and cabinet art.
- **Explicitly out of scope:** anything that changes the health bar, the scanner verdicts or nutrition advice; paid items; a second currency (Emmanuel removed confusing currency overlaps).
- **Acceptance:** an upgrade costs points once, shows right away, survives reload and a new device; Reduce Motion gets fades instead of animations; EN/DE/ES text.
- **Evidence:** unit tests for spending and caps, WebKit iPhone 13 (390x844) check with Reduce Motion in EN/DE/ES, live check after a quiet release.

## LS-V9 — v9 redesign, remaining slices (owner-approved 18 Nov 2026)
- **Source:** branch `design-v9-handoff`, folder `handoff/design-v9-20261118/` (HANDOFF.md = 17 screens, rules, owner decisions, release order; LOWiSPIKE-v9.pdf = the screens; overview.jpg). Owner override 18 Nov: "do everything to your desire ... I just want this app live."
- **Live already (Release 20261118-131906):** bottom button Back / Home instead of X, Ranking chip row gone + VS without period/Level rows, Baskets door parked, calm Snack shelf scan button.
- **Next, one quiet release each, in this order:** plate result (one verdict, one better pick, Log / Skip), barcode result first-find (log, skip, XP, legendary first find), Shop world (store + budget, Find food ranked best to spikes, Your list, Send list), This week planner (from Fakeaway), Lounge (For You + chat + who is online, Playroom door for games), Your body journey (fasting phase card, smaller Misty), Misty rings (Apple Watch style) and Worlds, Food-Dex, Settings as bubbles (VR stays).
- **Debt from slice 1:** tutorial card `fuel` and the `tutorial-show.js` fuel visual still name Baskets ("three places"); rewrite to two places and re-record EN/DE/ES with `tools/tutorial-voice/build.py` (edge-tts needs network the cloud sandbox lacks). Same for `new-cart-ask`, `new-give-hand`, `new-cart-swipe` in part 'new' (mention Baskets).
- **Rules:** Home galaxy unchanged; bubbles show symbols/numbers only; XP stops at 16 h fasting; no medical claims; EN/DE/ES; test count only goes up.

## Studio follow-ups (21 Nov 2026)
- Tour step for the For You tool row and Studio (part `new` in tutorial-steps.js, with recorded voice EN/DE/ES).
- Compact For You header (+ / title / heart) that returns while scrolling up; today the floating "+ Post" stays.
- Studio card text is German only; EN/ES translations if wanted.

## LS-BOOT-SIZE — Faster cold start: index.html is 3.7 MB (24 Nov 2026)
Emmanuel: "The goal is ... the fastest app opening in the world." The launch scene now hands over as soon as Home is ready, but the phone still reads and runs all of index.html (3.7 MB of inline data and scripts) before Home can be ready. Scope: measure on an iPhone where the time goes (parse, inline scripts, companion files, 3D world); move large inline data (food/recipe tables) into files loaded after Home shows, keeping the script order contract (AGENTS.md). One slice per release, each measured.

## LS-MISTY-CARD — Clean up Misty's card (25 Nov 2026)
Emmanuel: "this section, which we're going to have to clean up because I feel like there's a lot of things in there that's maybe unnecessary or overwhelming." Talk to {name} is now on top. Next: list every row on Today / History / {name}, mark what people use (or what the owner wants), fold or remove the rest; one slice per release, screenshots before and after.

## LS-STUDIO-LOCK-SERVER — Deploy the server part of the Studio payment lock (8 Dec 2026)

- **Status:** done 9 Dec 2026 (tx-deploy 2986c4ca, run green: look before showed the bug, SQL without error, look after all true except `open_now` false, `member` and `studio-ai` HTTP 201). Left for the owner: flip the switch once on the live site.
- **Order:** before any other server change; later server work joins this one deploy
- **Depends on:** nothing else; the pages are live and wait for it
- **User-visible outcome:** Studio > Members > Payment lock becomes a working switch (today it says "Not ready yet"); the app's own AI (ask, meal fix, translate, voice review, receipt, For You fill) answers people who are not Studio members again; a non-member in the Studio is told "members only" instead of "daily limit reached"; the daily AI stop gets its three steps (guests 300, accounts 400, paying members 60 more a day each).
- **Files in scope:** `supabase/tx/studio_lock_pre_20261208.sql`, `supabase/tx/studio_lock_20261208.sql`, `supabase/tx/studio_lock_check_20261208.sql`, `supabase/functions/member/index.ts`, `supabase/functions/studio-ai/index.ts`, and the three lists `supabase/tx-sql.txt`, `supabase/tx-functions.txt`, `supabase/tx-delete.txt` (on `main` they already name exactly this deploy).
- **Explicitly out of scope:** opening the Studio. The deploy leaves it locked; only the owner's switch opens it.
- **Steps:** 1. On a checkout of `origin/tx-deploy`, bring the tree up to `main` (`git checkout origin/main -- .`), keep the branch's own `supabase/tx-after.sh` (`exit 0`), check that the three lists are the ones from `main`. 2. `node --test tests/*.test.cjs` and `node scripts/release-check.cjs` on that tree. 3. Commit, `git push origin HEAD:tx-deploy`. 4. Read the run of "Transcribe server deploy" (`gh api "repos/therealetm/lowispike/actions/runs?branch=tx-deploy&per_page=2"`, then the job log).
- **Acceptance:** the log shows the look before (`limiter_refused_non_members` true is the bug, seen live), no SQL error, the look after with every answer true except `open_now` (false), and `HTTP 20x` for `member` and `studio-ai`. In the Studio the owner's Members panel shows the switch without the "Not ready yet" line; flipping it changes "Members · locked" to "Members · open" and back.
- **Evidence required:** the deploy log; the panel on the live site as the owner. Then update the status paragraph in `DECISIONS.md` (10 Dec 2026 entry) and set this ticket to done.
- **Rollback:** list `supabase/proposals/studio_members_20261203.sql` and `supabase/proposals/studio_tighten_20261203.sql` in `tx-sql.txt` and deploy `member` and `studio-ai` from commit 6b1c4a30. That brings back the state of 3 Dec, including the bug.

## LS-STUDIO-CHAT-AI — Let the AI understand what is said to the Studio chat (8 Dec 2026)

- **Status:** ready to build, ships with the next server update (see LS-STUDIO-LOCK-SERVER: server deploys wait for the owner's go)
- **Depends on:** LS-STUDIO-LOCK-SERVER (one deploy for both)
- **User-visible outcome:** the Studio chat also understands sentences its on-phone patterns do not (today those are asked about with buttons, or taken as a wish for new texts). Same answers, same Undo.
- **Files in scope:** `supabase/functions/studio-ai/index.ts` (a new action `chat`: the message, the names of the playlists and styles, the number and length of the B-rolls in; one intent in the shape `StudioChatCore.parse` returns out, validated field by field on the server and again on the phone; counted against the person's daily `captions` limit), `studio/chat.js` (ask the server only when `parse` found nothing or asked `'line'`; fall back to today's behaviour on any error), `tests/studio-chat.test.cjs`, `tests/studio-lock.test.cjs`.
- **Explicitly out of scope:** letting the AI act on its own (it only returns an intent; the phone does the work and keeps Undo), a chat history, any new stored data.
- **Acceptance:** ten free sentences the patterns miss (in EN/DE/ES) come back as the right intent in the function's test; a made-up field or an out-of-range number from the AI is dropped; with the function failing the chat behaves exactly as today.
- **Evidence required:** the function's tests, the deploy log, three sentences tried on the live site.

## LS-REVIEW-DELETE-SQL — Let the owner delete reviews for good on the server (9 Dec 2026)

- **Status:** done 9 Dec 2026 (deployed through tx-deploy 2986c4ca with `supabase/tx/review_delete_check_20261209.sql` before and after: delete right, voice read and delete policies false before, true after; still exactly one policy that can delete, the owner's). The inbox finishes earlier local deletes by itself the next time it opens.
- **User-visible outcome:** in Settings > Feedback inbox > Reviews, Delete erases a review and its voice file on the server. Today the server refuses, so the app takes the review off the website and out of the inbox on that phone, and waits.
- **Files in scope:** `supabase/proposals/app_reviews_delete_20261209.sql` (delete right on `public.app_reviews` for the owner policy; owner-only select and delete policies for `media/<account>/review-*` files; the guard trigger also puts a rejected review back to waiting when its writer changes it).
- **Steps:** paste the file into the Supabase SQL editor and run it once (safe to run again). Then open the inbox: reviews deleted before are erased by themselves.
- **Acceptance:** Delete on a review says "Deleted for good."; the row is gone from `app_reviews` and its `review-*` file from the `media` bucket; a member still cannot delete or unhide.
- **Explicitly out of scope:** deleting feedback (already works since 5 Nov), any change to who may read reviews.

## LS-REVIEW-VOICE — New recordings for the review ask (9 Dec 2026)

- **Status:** proposed (needs the paid voice tool, `tools/review-voice.py`)
- **User-visible outcome:** the review card gets its Listen button back, speaking the new words (`SAY` in `review-ask.js`, EN/DE/ES) in the tutorial's voices.
- **Why it is off:** the files in `review-voice/` speak the old ask ("what could be better"), which made a member write a private complaint as her public review.
- **Acceptance:** three new files, the button back on the card, `tests/review-ask.test.cjs` updated; never the device voice.

## LS-KNOWLEDGE-RENAME — Deploy "rename a PDF" for Studio > Knowledge (9 Dec 2026)

- **Status:** done 9 Dec 2026 (tx-deploy 2986c4ca, `knowledge` HTTP 201; the list answer now carries `can: ["rename"]`, so the page shows Rename by itself)
- **Depends on:** LS-STUDIO-LOCK-SERVER (one deploy for all)
- **User-visible outcome:** in Studio > Knowledge the owner's PDF rows get a Rename button (today it is not shown, because the live server does not offer it yet).
- **Files in scope:** `supabase/functions/knowledge/index.ts` (new owner-only action `rename` for `pdf:` ids; the list answer carries `can: ["rename"]`). No SQL.
- **Explicitly out of scope:** renaming video sources (their name is the transcription job's; the queue is only read by this function).
- **Acceptance:** after the deploy the owner sees Rename on a PDF row, saves a new name, and the list and Misty's source lines show it.
- **Evidence required:** the deploy log (`HTTP 20x` for `knowledge`), one rename on the live site.
- **Rollback:** deploy the previous `knowledge` function; the page hides Rename again by itself.

## LS-STUDIO-REMIX-SERVER — New texts as remixes of the playlist, on the server (9 Dec 2026)

- **Status:** done 9 Dec 2026 (`studio-ai` with mode `remix` deployed with the payment lock, tx-deploy 2986c4ca, HTTP 201).
- **User-visible outcome:** ✨ New texts in the one-profile Studio come back shaped like the viral texts in the playlist (same lines, length and point of view, new subject), not averaged into one style.
- **Files in scope:** `supabase/functions/studio-ai/index.ts` (`captions` with `mode: "remix"`: every clip carries `like`, the number of its example; each text is written as a remix of that example only; no style list and no seconds rule; without `mode`, or when an example is missing, the old prompt answers unchanged), `tests/studio-one-profile.test.cjs`.
- **Until it is deployed:** the phone already sends `mode`, `like` and one example per text, and puts the same rule (`REMIX_RULE`) at the top of the brief, so today's server follows it as far as its old prompt lets it.
- **Acceptance:** the function's tests pass; on the live site three taps of New texts give fifteen different texts, each with the line count of its example.
- **Evidence required:** the function's tests, the deploy log, three taps tried on the live site.

## LS-GARDEN-MORE — The garden, next steps (9 Dec 2026)

- **Status:** proposed (the first slice is in: `jelly-garden.js`, DECISIONS.md "your home grows")
- **User-visible outcome:** things she collects on rides and between galaxies can be planted in her garden; a "virus" drop that spreads a colour slowly over the stones; more seeds (glow grass that climbs the veins, cell trees) and drops; mixing two drops into a new colour; optionally buying sunbeam packs or items with real money.
- **Files in scope:** `jelly-garden.js` (+ tests); a small hook in `stream-ride.js` for ride finds (owned by the ride's slice); payments need a server and a store decision (owner).
- **Explicitly out of scope:** XP for buying or tapping; a second companion; anything sent to the server without the owner's go.
- **Acceptance:** a ride find shows in the bag and can be planted; the virus spreads over days and can be stopped; real-money items only after the owner picks the price and the store.

## LS-RIDE-RACE-SERVER — Race a friend: push at race time, the list on every phone, results kept once (9 Dec 2026)

- **Status:** SQL part done 9 Dec 2026 (tx-deploy 6f2e0bf0: table, RLS, `ride_race_answer`, `ride_race_result` live; the deploy review took every right back but select and the invitation columns, and moved the daily count into `ride_races_sent_today()` because Postgres refuses a policy that reads its own table, `tools/sqltest/ride_races.mjs`). The push is live too (9 Dec 2026: `supabase/functions/n1-push/races.ts`, called by the 5-minute cron; `supabase/tx-deploy.sh` now sends every `.ts` of a function's folder; the repo's n1-push was the same as commit 8a37c917, the live one of 28 Nov). App part done 9 Dec 2026 (ride slice): `ride-race.js` writes the race row beside the note, reads its rows (`sync`), calls `ride_race_answer` / `ride_race_result`, and `?n1go=race` opens the race page; checked with the server faked in Chromium (`tests/ride-race-server.test.cjs`). Still open: the acceptance below on two real test accounts and phones (the pushes, the rows), which needs the owner's phones.
- **Depends on:** the live app part (`ride-race.js`, world notes) shipping first; nothing on the server today
- **User-visible outcome:** when a race opens, both phones get one push ("It's time: your race with Lina is open."), a tap opens the race page; a race shows on every phone of the account; each rider's result is kept once by the server.
- **Files in scope:** `supabase/proposals/ride_races_20261209.sql` (table `public.ride_races`, RLS, `ride_race_answer`, `ride_race_result`), `supabase/proposals/ride_races_push_20261209.ts` (move into `supabase/functions/n1-push/`, call `races()` from the cron branch of `index.ts`), `ride-race.js` (write the race row beside the note, read the rows on open, call the two functions; keep the notes as they are so older phones still get the words), `tests/ride-race.test.cjs`.
- **Explicitly out of scope:** rankings, XP, rewards, races with more than two people, checking that a score is real.
- **Acceptance:** two test accounts: an invitation creates one row; I'm in sets it on; at the time both test phones get one push (none in quiet hours, none twice); each result is accepted once, a second one is refused; a blocked or kicked sender is refused.
- **Evidence required:** the deploy log, the two phones' pushes, the rows.
- **Rollback:** `drop table public.ride_races cascade;` and remove the `races` call from n1-push; the app keeps working on notes alone.

## LS-NO-POPUPS — Turn the remaining sheets into pages (9 Dec 2026)

- **Status:** mostly done 9 Dec 2026 (every `LowiR2.sheet`, the classic `#sheet`, People, Body sound and the rules card are pages; what is left is LS-NO-POPUPS-2)
- **Owner's words:** "I actually don't want any pop-ups anymore."
- **Done on 9 Dec:** Settings is a page and everything it opens shows as a page (`community-me.js/.css`); Kitchen Spending, List and Receipt are pages (`fridge-kitchen.css`).
- **Still a pop-up, slide-up or drawer (file: what opens it):**
  - `index.html` `LowiR2.sheet` (about 28 calls) and the classic `sheet()` / `#sheetwrap`: product card after a scan (`b3-ov`), search (`b3-search-ov`), Log a meal / meal steps (`g2-ov`, `g2h-ov`, `g2c-ov`, `g2h-qov`), recipe and check sheets (`p2-recov`, `p2-ckov`, `r3-ov`, `r3-lbov`), person card in Community (`cs-overlay`), cycle info (`cy-ov`), onboarding step sheet (`r2-obov`), profile edit and the classic sheets (Notifications when not opened from Settings).
  - `meal-detail.js` (spike label on a meal post), `meal-journal.js` (a logged meal's picture and estimate, share), `nutri-stats.js` (Today's stats), `label-photos.js` (missing label photos on the scan card), `grocery-bucket.js` (bucket on the product card), `spike-catch.js` (spike lists), `recipe-book.js` (recipe book sheets), `swaflo.js` (swap result), `discovery.js` (discovery history / appeal), `shop-plan.js` (shopping form), `day-recap.js` (Day recap), `misty-hub.js` (Misty's sheet), `spirit.js`, `sym-home.js`, `world-home.js`, `inside-row.js`, `owner-admin.js` (owner tools).
  - `people-directory.js` (People, when not opened from Settings), `world-audio.js` (Body sound from Home's HUD), `community-rooms-ui.js` (Community rules card from Community), `atmosphere.js` / `cycle-world.js` / `galaxy-still.js` / `home-settings-sleep-v2.js` About (when not opened from Settings: they are pages only from Settings today).
  - `fridge-kitchen.js` small sheets in the kitchen game: a food (`item`), a shop's products (`prods`, `prod`), the plate after cooking (`plate`).
- **Files out of scope today (other agents):** `studio/*`, `jelly-*.js`, `stream-ride.js`, `ride-race*.js`, `meal-day.js`.
- **Approach:** the cheapest general step is `LowiR2.sheet` itself: give it a page mode (full screen, Back top left, no grab or scrim) like `.cme-sub` in `community-me.css`, then turn it on per screen and walk each journey in the browser (AGENTS.md "Update the whole journey").
- **Acceptance:** no bottom sheet, scrim or grab handle left in the app; every page has Back top left that returns where you were; Android back works; EN/DE/ES.
## LS-NO-POPUPS-2 — The overlays that are still not pages (9 Dec 2026)

- **Status:** done 9 Dec 2026 (DECISIONS.md "9 Dec 2026: the last pop-ups are pages"); what is left is LS-NO-POPUPS-3
- **Done:** the companion card (`.cf-ov`), the Gap card (`.gv-ov`, the Fast buttons' `#fstSheet` live in it), the fast-start fix on its own (`.fe-ov`), the support page (`herb-shop.js` `.hs-ov`), the Shop panel, the baskets and Shop finds (`.stp-ov`, `.gh-ov`), "Same item at other stores" (`#rsSheet`), every kitchen sheet (a food, a shop's products, one product, the plate, the weekly challenge's recipe), a friend's home (`cell-room.js` `.cr-ov`), "Your clip" (`jelly-film.js`), and the Studio's copy fallback, Swipe file library and members sheet. Escape / the phone's Back now work on the kitchen, My day, "Your clip" and "Same item at other stores" (they left the app before). Misty's line sits in a page's top band (it covered the last row at 320 px).
- **Already pages, checked:** the starter interview (`herb-start.js`, an R2 page; `.hs-ov` is the support page in `herb-shop.js`), `#f2Sheet` (classic sheet), My day, the Feedback pages, the garden page (`jelly-garden.js`), the ride's race page (`ride-race.js`).
- **Kept on purpose:** the ride's end card and its autoplay sign (`stream-ride.js`: part of the game, drawn over the ride), the talk line and bubbles at the top of Home (`jelly-talk.js`, the world's own chat), the review ask (`review-ask.js`, a card by design), a friend's invitation card (`.cr-ov-inv`, a yes / no question).

## LS-NO-POPUPS-3 — Smaller overlays found in the sweep (9 Dec 2026)

- **Status:** done 9 Dec 2026 (DECISIONS.md "9 Dec 2026: the smaller overlays are pages too"; walked at 390x844 and 320x568)
- **Still a sheet or card (file: class):** the gym room's cards and drawer (`gym-room.js` `.gy-card`, `.gy-drawer`), the life tree's sheet (`life-tree.js` `.tol-sh`), the Santa pane in Circle (`circle-games.js` `.csp-santa-pane`), the install guide card (`install-guide.js` `.ig-ovcard`), Shop's quick views of the cart and a product (`store-picks.js` `qv`, only reachable when the kitchen is missing).
- **Phone Back in the Studio:** the Studio's sheets close on Back and Escape; the phone's Back there follows the Studio's own history (#view), not these three pages.
- **Approach:** the same page look in `sheet-page.css`, Back relabelled, Escape stepping back; walk each journey in the browser.
- **Acceptance:** no bottom sheet, scrim or grab handle left; Back top left returns where you were; Android back works.

## LS-SECURITY-2026-12 — Security and scale: what the 9 Dec 2026 review left open

- **Status:** open (done the same day and live on the server: see DECISIONS.md "9 Dec 2026: security and scale review")
- **Found live (read-only look, answer encrypted for the public log):** row level security is on for every table; health tables (`cycle_sync`, `user_state`) are own-rows only; 1,779 accounts of which 1,621 are guest sessions; email sign-up confirms itself (`mailer_autoconfirm` on), no captcha, guest sign-in limit 30 an hour per address.
- **Open, ranked:**
  1. **AI daily stop at 10,000 people (owner: money).** `lowi-ai`, `studio-ai`, `ai-media` share one stop of 400 AI requests a day for the whole app (`ai_take`, `APP_DAY` / `p_global_max`). With thousands of players it is used up in the morning and everyone hears "limit". Decide a daily budget (Flash-Lite costs about 0.1-0.2 cent a request) and raise the number in the three functions, or tie it to paying members (60 a day each already).
  2. **Captcha and email confirmation (owner: dashboard).** Supabase Auth > Attack Protection: Turnstile captcha for sign-up and guest sign-in; Auth > Email: confirm email on. Without them a script mints guest or fake-email accounts that each get their own AI and storage allowance.
  3. **Community realtime does not scale.** *(Part done 9 Dec 2026: phones no longer get every profile write live; they fetch changed profiles every 3 minutes while visible. The start load is small today: 441 named profiles, no inline avatars, 64 likes, 82 reactions. Part 3 done 9 Dec 2026: a phone whose app has been in the background for 90 s leaves the room (no presence, chat INSERTs or energy balls for a phone nobody looks at) and joins again when it comes back, which reloads the chat; presence syncs are painted at most every 250 ms. Same channel and payloads, so older app versions keep working. Still open, needs a live test with two real accounts before it ships: shard the one room channel and its presence (older versions keep `lowi-room-all` until they age out, so new phones would have to be in both or older phones would see an empty room), or make "online" a `last_seen` heartbeat read by friends/current room instead of presence for everyone; send new messages as broadcast from the database (private channel, `realtime.messages` policy) instead of `postgres_changes`; park the `lowi-all` shared-data channel (reactions, posts, likes, deletes) in the background too, with a refresh on return; page the 2,000-profile start load once there are more people; old app versions still listen to profiles until they update, after which `public.profiles` can leave the `supabase_realtime` publication.)* `community-rooms.js` puts everyone in one channel (`lowi-room-all`) with presence and `postgres_changes` on `messages`: every message is checked against row level security once per listener and every join resends the presence list. Shard the room (for example 100 people a channel) and send new messages as broadcast from the database instead of `postgres_changes`. Also: `index.html` loads up to 2,000 profiles (with inline avatar pictures up to 120 KB each) on start; page it and keep avatars as files.
  4. *(Done 9 Dec 2026: food-photo stops at 3,000 Gemini asks a day for everyone together, its own counter `public.fn_rate_take`; names and translations 60 a day per person in the database.)* **food-photo had no app-wide stop** (per person 10 a day, kept in app_metadata, read-then-write) and its name/translate modes count in worker memory only. Move it to `ai_take` like the others.
  5. *(Done 9 Dec 2026: images, audio and video only, 20 MB a file. Guest uploads of voice notes stay allowed: guests can chat.)* **`media` bucket:** public, 50 MB a file, any file type, guests may upload into their own folder. Set `allowed_mime_types` (images, audio, video) and a 10 MB limit after checking every uploader (`community-chat.js` mediaUpload, `review-ask.js`, `tiktok-meta`).
  6. *(Done 9 Dec 2026, also `shop-scan-core.js` label photos; tests updated with dated notes.)* **Media links from other Supabase projects:** `community-chat-core.js` (PHOTO_RE, VOICE_RE, ALBUM_RE, MEAL_RE) and `post-link-core.js` accept `https://<any>.supabase.co/.../media/...`, so a chat photo can load from a stranger's server (sees every viewer's address). Pin to `vnfwmifmsfecascwaody`; the community tests use placeholder hosts and must be updated with it.
  7. *(Done 9 Dec 2026: 60 new TikTok looks an hour per caller by the Cloudflare address, 1,500 an hour for everyone, https links only; it stays open without sign-in because the Studio page asks without an account.)* **Unauthenticated `tiktok-meta`** (CORS `*`, service role, no rate limit): require a session and a per-person limit. `credits-buy` and `n1-push` can now be deployed through tx-deploy (it sends every file of a folder).
  8. **No Content-Security-Policy.** A meta CSP with `'unsafe-inline'` scripts (305 inline blocks) still blocks foreign script hosts and `object-src`; draft in the 9 Dec review notes; try it on a preview build first, one broken host blanks the app.
  9. Smaller: translate without sign-in keys its limit on a header the caller sets (since 9 Dec such callers stop at 300 of the 400, so they cannot use up the AI for people with accounts); `delete-my-account` removes any push subscription named in the request; `knowledge` list shows the library's titles and source links to signed-out visitors (teaser by design?); the owner is also recognised by display name in rankings (`ranking-core.js` OWN_NAME, a tested owner decision).
- **Out of scope:** paid content already in public git history (`studio/cards.json` before b23a18fd); moving DECISIONS.md out of the public repo.

## Letters row on her page says "Soon" (9 Dec 2026, companion-room)
The Letters row on her page says "Soon" until letters on stone expose `window.LowiLetters.open()`. (Her look page and its cards moved to the six forms on 9 Dec 2026, look-forms.)

## LS-TOUR-PROFILE-WORD — The Settings tour card names the old round profile button (9 Dec 2026)

**Done 9 Dec 2026:** the card now says Profile, the last word of Community's top row (EN/DE/ES), its three clips were recorded again with `tools/tutorial-voice/build.py` in the approved voices, tutorial `VERSION` 55.

Since 9 Dec 2026 Community's row is Chat · For You · Circle · Feed · Profile (DECISIONS.md "Community: Feed is your Instagram profile"). The tour card `settings` in `tutorial-steps.js` still says "Tap Community, then the round profile button at the top right" (EN/DE/ES). Every card has a clip recorded in the approved voice from its exact words (`tests/tutorial-voice*.test.cjs`), so the text can only change together with new clips.
- New text: EN "Tap Community, then Profile at the end of the row at the top. ...", DE "Tipp auf Community und dann oben in der Leiste ganz rechts auf Profil. ...", ES "Toca Comunidad y luego Perfil, al final de la fila de arriba. ...", the rest unchanged.
- Record the three clips with the approved voice, update the text, bump `VERSION`.
## LS-STONE-LETTERS-MORE — Letters on stone: what the first slice left out (9 Dec 2026)
- **Status:** open (the first slice is DECISIONS.md "letters on stone")
- **Cave graffiti:** friends draw a small picture on her cave wall, the receiver approves it (Emmanuel's idea in the same message). Needs a drawing page, a `cave_drawings` table like `stone_letters` (approve before it shows) and a wall spot in `home-stream.js`.
- **A push when a stone arrives** (n1-push cron: letters with `arrive_at` just passed, once each, quiet hours), and a note to the sender that it arrived.
- **Unblock** (a list of blocked writers on the Letters page) and an **owner view of reported stones** (`reported_at is not null`).
- **Captcha** for the public page if the rate limits are not enough (the project has none today; Cloudflare Turnstile would need a site key and a secret on the edge function).
- **Her reaction** to a new stone (a scene in `jelly-things.js`: "!", she swims to it) and the stone sitting on the cave floor rather than on the water line.

## LS-CCAM-2 — The companion in every camera (9 Dec 2026)
Slice 1 (Studio > Profile > Camera, her on your shoulder, record and save), slice 2 (listening) and slice 3 (her toggle in the Spoken camera, the Video tile in Scan's live camera) are live. Check on a real iPhone: pose speed on the CPU, the recorded file's sound, Share, speech recognition together with the recorder's microphone (if not, the take keeps its sound and listening stops), the Spoken take with her (its picture is at most 1280 px on the long side while she is on), the world's borrowed renderer after the scan camera. Later, optional and paid through credits: smart reactions to the words (server AI).

## LS-STUDIO-WRITER — One simple text writer; Misty like a custom GPT (9 Dec 2026)

- **Status:** done 9 Dec 2026: server tx-deploy b33aa063 (studio-ai v19, knowledge v11, HTTP 201; self-tests: 10/10 new texts on gemini-3.5-flash, 0 with dashes or slashes, 0 dropped; Misty answered a general question on gemini-3.5-flash, not refused); client build 20261209-222828. Not yet tried: the live page by a signed-in member (no test account on production).
- **User-visible outcome:** ✨ New texts and Spoken give plain, complete sentences shaped like the swipe file, without dashes, slashes or fragments; Misty answers normal questions from her own knowledge and the files.
- **Files in scope:** `supabase/functions/studio-ai/{index,write,legacy}.ts`, `supabase/functions/knowledge/index.ts`, `studio/accounts.js`, `studio/video-machine.js`, `studio/spoken.js`, `tests/studio-write.test.cjs`.
- **Acceptance:** tests pass; the deploy's self-tests show the new texts without dashes or slashes and Misty answering a general question without refusing.
- **Later:** done 30 Dec 2026: `legacy.ts` and the self-test are gone (the old prompt lives on as `tests/studio-legacy-writer.ts` for one comparison).

## LS-STUDIO-ENGINE — The Studio's text engine: a Writer and an Editor, built on viral structure (10 Dec 2026)

- **Status:** server deployed 10 Dec 2026, tx-deploy run 48460319780 green (studio-ai v22, the engine SQL applied and checked yes/no). Self-test v2 on the made-up creator: B-roll 7 of 9 made, 4 of 4 planted bad texts caught, 3 of 3 good ones passed, 0 off-niche, 0 medical, 0 over the word limit; paste 3 of 3; spoken 3 of 3. Not done until the files are on main (the integrator merges branch `studio-engine` with the UI).
- **Owner step (quality):** the Gemini key answers `gemini-3.5-flash` with 429 "You exceeded your current quota, please check your plan and billing details", and `gemini-3-flash` / `gemini-2.5-flash` with 404, so most live texts were written and judged by `gemini-3.5-flash-lite` (the Live window says "Busy: using the lighter model"). Billing or a higher quota for `gemini-3.5-flash` on that key gives the Writer and the Editor the strong model; `GEMINI_WRITE_MODEL` / `GEMINI_JUDGE_MODEL` can name other models without a code change.
- **User-visible outcome:** Write studies the hook, setup, turn and punchline of the swipe file's viral videos, writes two drafts per part in the creator's niche and voice, and a second model (the Editor) checks every draft for sense, punchline, completeness, niche, voice, freshness and safety; failures are rewritten once or dropped. Only passing texts replace the text on the chosen B-roll; the Live window shows every step, the Writer's thinking, every draft and every verdict.
- **Files in scope:** `supabase/functions/studio-ai/{engine,run}.ts` (new), `index.ts` and `legacy.ts` (additions), `supabase/tx/studio_engine{,_pre,_check}_20261210.sql`, `tools/sqltest/studio_engine.mjs`, `tools/studio-engine-eval.cjs`, `tests/studio-engine.test.cjs`, `tests/studio-engine-stream.test.cjs`, `tests/fixtures/studio-engine-sample.sse`; on `tx-deploy`: `tx-sql.txt`, `tx-functions.txt`, `tx-after.sh`.
- **Contract:** DATA_CONTRACTS.md "Studio text engine".
- **Acceptance (done when):** the tx-deploy run is green; self-test v2 catches at least 3 of the 4 planted bad texts, passes at least 2 of the 3 good ones, makes at least 6 of 9 texts, and no final is off-niche, medical or over its word limit; `node --test tests/*.test.cjs` passes above 5821; the files are on main.

## LS-STUDIO-ONE-SCREEN — The Studio is one screen; the AI works in the open (10 Dec 2026)

- **Status:** in progress (BUILDER-UI)
- **Scope:** the one Studio screen of the 10 Dec 2026 design: the dock field as the only AI input, the Live window, Write replacing the texts on the chosen B-roll (♥ and Save are the only ways to keep a text), every page a full page with the round Back, the old surfaces deleted.
- **Acceptance (done when):** the browser walk at 390×844 and 320×568 is complete (open, every tap, back out, screenshots) and it is released.

## LS-CAM-AWAKE — The camera companion never falls asleep (10 Dec 2026)

- **Status:** in progress (BUILDER-UI)
- **Scope:** the companion in the Studio camera stays awake while the camera is open (design part D).
- **Acceptance (done when):** the simulation test passes and it is released. Still open after that: a check on a real iPhone.

## LS-STUDIO-CAPTIONS-RETIRE — Route the old captions and spoken through the engine (10 Dec 2026)

- **Status:** proposed (not before 7 days after both the engine and the one screen are live)
- **Scope:** `studio-ai` `captions` and `spoken` (the old writer in write.ts, kept for installed old app versions) answer through the engine once no old client calls them; the old `selftest` (no `v`) goes with them.
- **Acceptance:** their tests are rewritten to the engine, never deleted (the test count only goes up); old clients that still call them get texts.

## LS-STUDIO-TIKTOK-LOGIN — A creator's own TikTok videos and views (10 Dec 2026)

- **Status:** blocked (owner steps first)
- **Scope:** TikTok's Display API (Login Kit, `video.list`) so a creator links their TikTok account and the engine learns from their own best videos with real views (the pool's `own:true`).
- **Owner steps:** a TikTok developer app, its review, and a client secret stored as an edge function secret (never in the repo).
- **Acceptance:** a linked account's own videos appear in the pool with views; unlinking removes them; no token is stored on the phone.

## LS-STUDIO-SHORTS-SWIPE — YouTube Shorts into the swipe file (10 Dec 2026)

- **Status:** proposed
- **Scope:** let the YouTube channel import (`tx`) send Shorts to the swipe file, followed by a `study` step so their structure is learned.
- **Acceptance:** an imported Short shows in the swipe file with its transcript and, after the owner's "Study the rest", its structure.

## LS-STUDIO-RUNS-ADMIN — The owner's "Last runs" list (10 Dec 2026)

- **Status:** proposed
- **Scope:** an owner-only list of the last engine runs from `public.studio_runs`: counts, timings, models and the Editor's reason codes for everyone; the texts only for the owner's own runs. Needs an owner-only read path (edge action or a security definer function), not a wider policy.
- **Acceptance:** the owner sees why runs failed (reason code counts) without seeing members' texts.

## LS-TUTORIAL-STUDIO — The tutorial's Studio step after the one screen (10 Dec 2026)

- **Status:** blocked (tutorial updates are paused)
- **Scope:** when tutorials resume, the `studio` step in `tutorial-steps.js` must say "type in the field, tap Write" instead of the chat, in EN/DE/ES, with new voice clips and a `VERSION` bump.
- **Acceptance:** `tests/tutorial-steps.test.cjs` and `tests/onboarding-current.test.cjs` pass with the new text.

## LS-STUDIO-REFUND-EMPTY — Give the credit back when a run makes nothing (10 Dec 2026)

- **Status:** proposed (left from the review of owner message 13)
- **Scope:** a member's `write` that ends with no text for a server reason (`timeout`, `ai_failed`, a dead worker) still keeps the credit it took (and the extra call-weighted ones). Give them back in `run.ts` when `done.texts` is empty and the user did not press Stop, through a `give back` call next to `take` (service role only, idempotent per run id).
- **Acceptance:** a member's run that times out with no texts leaves their count for the day where it was; a Stop or a run with texts is still counted; `tests/studio-engine-review13.test.cjs` gets the case.

## LS-STUDIO-WORKER-FRESH — Long runs that do not depend on a worker's age (10 Dec 2026)

- **Status:** proposed
- **Scope:** `write` now refuses to start (503 `worker`, nothing charged) when its worker has less than 40 % of its 150 s left, and the phone retries twice, but a retry can land on the same aged worker. Run the engine as a background task (or a queued job the phone follows through `run`) so a run never starts on an old worker.
- **Acceptance:** in the live self-test no run is cut by the platform (no HTTP 546) and no member sees the `worker` error after its retries.

## LS-STUDIO-BLUEPRINT-EVICT — The owner can study one Swipe-file video again (10 Dec 2026)

- **Status:** proposed
- **Scope:** shared blueprints are written only by the owner and the self-test now, and lite-model ones are re-studied after owner runs, but a wrong blueprint from a strong model stays for good. Add an owner-only `study` option `{again: [ids]}` that replaces those rows (merge-duplicates), and a "Study again" button on a Swipe-file video.
- **Acceptance:** after "Study again" the next run's example event shows the new point; members cannot call it (403).

## LS-STUDIO-EDITOR-ECHO — An Editor reading copied onto another draft (10 Dec 2026)

- **Status:** done 10 Dec 2026 (server tx-deploy 4a8c00d2, run 48484760473, HTTP 201: the broll self-test had 6 checked finals with 6 distinct readings and no draft failed as a copied reading; `tests/studio-followups-1210.test.cjs`). Still open and not from this change: that self-test made 6 of 9 texts (the deploy before made 8 of 9) with gemini-3.5-flash over its free daily quota (429), so the rewrite fell back to the lite model.
- **Scope:** on `gemini-3.5-flash-lite` the Editor gave broll parts 2 and 3 the same `got` and the same reason although their texts differ ("feeling good matters more than losing fast" against "i just stopped eating the old way"), so part 3 was passed without its own reading. In `run.ts` `judge`, treat a verdict whose `got` (normalised) equals another verdict's of the same batch for a different text as not judged: send those drafts to the Editor once more on their own, and fail them (`sense`) if the second answer echoes again.
- **Acceptance:** a pretend Editor that copies one verdict onto two drafts gets asked again for the second; the self-test log shows a distinct reading for every final.

## LS-AI-BUDGET — Beta AI paid by the owner: daily budget, notice, support button (10 Dec 2026)

- **Status:** proposed (owner request 10 Dec 2026)
- **Why:** once Gemini billing is on, every member's Studio/AI call costs the owner money. During the beta he pays; after launch this changes.
- **Scope:**
  1. A total daily spend cap for everyone but the owner (a setting the owner can change, start at a small amount), on top of the per-person caps that already exist in `supabase/functions/studio-ai/index.ts` (`PER`, `take`). Estimate cost per call from the model's token counts. When the day's pot is used up, members get a friendly "back tomorrow" message; nothing breaks.
  2. The owner stays unlimited (`is_app_owner()`, already counted but never stopped).
  3. A short, always-visible beta notice where members use the AI: the AI is paid out of the founder's pocket during the beta. EN/DE/ES. Warm, no guilt-tripping wording that sounds like alarm.
  4. A "Support the beta" button: pay what you want, once or monthly, through the existing Stripe setup (`credits-buy`, `stripe-webhook`). Optional, never a wall.
  5. All of this sits behind one beta switch so it can be turned off at launch.
- **Acceptance:** a member run after the pot is used up is refused with the friendly message and costs nothing; the owner is never refused; the notice shows in all three languages; the support button opens a Stripe page; tests cover the cap and the owner bypass.

## LS-STUDIO-ONE — One clip, one text, "New text" (owner idea 10 Dec 2026, decide first)

- **Status:** proposed; the owner wants to settle the design in pictures before building
- **Idea (owner):** stop generating 6-9 texts at once. Upload a video, pick the seconds you want (e.g. 5 s), tap Generate: one text on that one clip. Then Save picture, Save B-roll, or Record (spoken), and post. One "New text" button for another try. Less overwhelming, one AI call per tap instead of nine, and all the model's effort goes into one text.
- **Related owner ideas to weigh with it:**
  1. **Free hook library without AI per use:** extract each Swipe-file video's structure once (owner-paid study, or by hand), and let people fill a chosen structure with their own words (like the old Notion hook templates). Works offline and costs nothing per use; AI "make it sharper" stays a paid extra. A creator's 20-25 most viral videos could be studied in bulk, like the YouTube-to-PDF Knowledge flow.
  2. **Share from TikTok into the app:** Android can receive shares from an installed PWA (Web Share Target in `manifest.webmanifest`); an iPhone Home Screen app cannot, so offer an iOS Shortcut that opens `lowispike.com/?share=<link>`. The same path can save recipes.
  3. **On-device AI:** Chrome desktop and some Android phones have a built-in small model; on iPhone only native apps can use Apple's on-device model, not a web app. Too weak for punchlines; at most for offline drafts.

## LS-STUDIO-CAM-3D — the companion in real 3D / AR on the Studio camera (10 Dec 2026)

- **Status:** TODO (the handoff leaves 3D/AR open). Today the 3D button puts the user's companion on the picture as a 2D sticker (drag, pinch) and draws it into the picture and the videos (`studio/cam.js`).
- **Scope when decided:** the companion's live 3D body (`companion-cam.js` already has one with the pose model) placed in the scene and recorded into the 9:16 and 16:9 videos; still only the user's own companion, never a second one; nothing heavy before the tap.

## LS-CAM-MAKER — the camera's own video maker (12 Dec 2026)

- **Status:** in work on branch `cam-maker` (`studio/cam-maker.js`, not merged). Until then the videos are made as DECISIONS.md "12 Dec 2026: the Studio camera films its own picture" says.
- **Scope:** `StudioCamMaker.make()` decodes every frame of the take and encodes the 9:16 and 16:9 videos at full size as MP4, makes the voice loud and clear, and lets the take's recorder use a higher bitrate. Add its script tag after `cam-layers.js`, before `cam.js`; keep the old makers as the fallback when a phone cannot decode or encode.
- **Done when:** a 3 minute take saves on a real iPhone without running out of memory, both videos play in the Photos app and upload to TikTok and YouTube, and the sound is as loud as a normal phone video.

## LS-CAM-LAYERS — the living companion and the holograms in the camera (12 Dec 2026)

- **Status:** in work on branches `cam-pet` and `cam-holo` (built on `studio/cam-layers.js`, not merged).
- **Scope (owner):** the user's own companion in the picture, doing something about every two seconds; holograms that appear with a finger snap; the companion OR the holograms, one at a time (the 3D button becomes a chooser). Never a second companion. Both are drawn into each video at that video's own size.

## LS-CAM-BACKGROUNDS — each camera mode keeps its own background (12 Dec 2026)

- **Status:** mostly done 13 Dec 2026 (DECISIONS.md "the camera's trays"): PHOTO and B-ROLL take several, kept in a tray on the phone, the chosen one stays after reopening. Left: TALK has no tray (it is one take each time); the photo tray's chosen picture shows behind the text in TALK while the camera is off.
- **Scope:** PHOTO, B-ROLL and TALK each keep their own picked background; several can be picked and wait in a small tray in a corner; the pick is still there after the camera is closed and opened again. Also: opening the microphone for TALK must not drop a picked B-roll.

## LS-CAM-IPHONE — the camera checked on the owner's iPhone (12 Dec 2026)

- **Status:** open. Everything in the 12 Dec camera release was checked in Chromium only.
- **Check on the phone:** a TALK take has a voice and plays back with sound; the picture is sharp (badge HD or HD+); Dual's window shows the wide picture and the saved YouTube video matches it; a 3 minute take saves; Save to phone and Post open the share sheet.

## LS-RD-GLASS — the mockups' glowing teal glass on every redesign surface (owner, 13 Dec 2026)

His seven mockups are the visual target: frosted teal glass with a glowing edge (`--rd-glass`, `--rd-glass-line`, `--rd-glow` in `redesign-p1.css`, on the Talk bar so far). Still in the flat dark look: the widget room (`redesign-ward.css`: bigger tiles, Feelings faces on top, Move with the companion and a timer, Sleep bars, Shopping checklist), the camera sheet and result card (`cam-sheet.css`), the answer / voice panel (`redesign-p2.css`). Also open: his own tab 3 idea (Discover / Yours inside the creator room) and a tab row inside `studio/` to come back.
- 13 Dec 2026 progress: tab capsule, Community chat room and widget room done (teal kept under Dark via `data-tb-keep`). Left: tab row inside the camera room (studio/), the camera sheet and result card (mockups 2-3), the answer and voice panels (5-7).
- 14 Dec 2026 progress: the camera sheet with every card (camera view, busy, result, name editor, not food, failed; `cam-sheet.css`) and the chat answer panel (question or voice pill, answer, source card, actions and the one speaker, thinking; `redesign-p2.css`) are in the teal glass, look only, scoped `html:not([data-tb-keep])`, walked in Chromium with Dark on at 390 x 844 and 320 x 568 (not on a real iPhone). Left: the tab row inside the camera room (`studio/`); the old fallback camera sheet `#rdCam` (`redesign-p2.css` Phase 3, only shown when the food photo check is missing) is still the flat look; the recording row in the Talk bar was not re-checked (it lives in the bar, which already has the glass); a look on the owner's iPhone.

## LS-CAM-LONG — a very long take is made in the phone's memory (13 Dec 2026)

- **Status:** fixed in code 14 Dec 2026 (DECISIONS.md "a long take is made in pieces"), checked in Chromium only. Left: the check on the owner's iPhone with a 10-minute video (a camera take stops at 3 minutes, so pick a 10-minute video from Photos in TALK; both pages made, saved to Photos, played to the end with the voice on the lips).
- **What:** `studio/spoken.js` `bakeDec` read the whole take into memory (`demux`: `blob.arrayBuffer()`) and built each video in memory (mp4-muxer `ArrayBufferTarget`, `fastStart: 'in-memory'`). A take of a few minutes is fine; a take of ten minutes or more (several hundred MB) may run an iPhone out of memory, and the page reloads with the take lost.
- **Done:** the take is read in 4 MB pieces (`demux` with mp4box `discardMdatData`, only where each sample is; `rdr` / `eachS` read the bytes a few MB at a time), each video is written in 4 MB pieces into a Blob (`sink`: mp4-muxer `StreamTarget`, `fastStart: false`, the index at the end of the file), the queues stay at 8 pictures (the fallback `bakeWC` feeds its sound in steps), `joinParts` the same, and `bakeOld` (it decodes the whole sound) refuses a take over 360 MB with `big`. Measured in headless Chromium with a 10-minute take (1.06 GB): the page's process peaked at 5.0 GB before, 0.96 GB after (flat from start to end); `tests/studio-cam-long-20261214.test.cjs`.
- **Still open:** on an iPhone nothing is measured: where Safari keeps the Blob pieces of the finished video (outside the page's process in Chromium: its browser process, about the file's size at the end) is not known. Talking's own recorder (the old screen, `?owner`) still reads a whole take to check its voice (`review` → `audioOf`) and for Edit by transcript; the camera uses neither.

## LS-HER-SHARP — keep her sharp under load (15 Dec 2026, companion team round 2)

- **Status:** open, needs its own pass (not part of round 2: it touches `body-world-3d-scene.js`, which round 2 may not edit).
- **What:** when the phone is slow (avg frame over 1/38 s for 2 s), `body-world-3d-scene.js` lowers the pixel ratio of the whole world in 0.25 steps down to `dprFloor` (1.5 on retina screens, 1 elsewhere), and battery saver caps it at 1.5x (`LowiPower.dprCap`). She is drawn by the same renderer into the same canvas, so her face, her eyes and the pearl on her head get softer with everything else, and at Home she is the one thing people look at.
- **Idea:** draw her (the `cell-jelly` group and her pearl) at the top pixel ratio while the world behind her steps down: e.g. the world into a lower-resolution target and her on top at full resolution, or a second small canvas for her alone. Check the cost on an older iPhone in Low Power Mode first; nothing may flicker when the step changes.
- **White specks:** looked for on Home frames of round 2 (Chromium, SwiftShader): see DECISIONS.md "15 Dec 2026 (round 2): her moves" (the same specks on the build before this round: they come from the world, not from her files).

## LS-HER-BLINK — a short blink in her own file (15 Dec 2026, companion team round 2, second pass)

- **Status:** open, for the artist (it touches `cell-jelly-3d.js`, which the movement pass may not edit).
- **What:** `cell-jelly-3d.js` `update()` squashes her whole face (eyes, blush, smile) to 0.15 of its height while `Math.sin(t * 0.9) > 0.985`: about 0.38 s every 7 s. Because a squashed face read as two black slashes in a 0.1 s frame strip, facing you or turned, `jelly-home.js` (`blinkOff`, `fadeFace`) no longer draws that blink at Home, in flight or on the ride (sleep's closed eyes stay), so at the moment she does not blink there. Her card, her page and the evolution draw her once and are not affected.
- **Done when:** the blink in `cell-jelly-3d.js` is about 0.12 to 0.15 s and drawn as closed eyes (curved lids, not a squashed face), shown only while her face is turned to you, so `blinkOff` can go; `tests/her-moves-r2-20261215.test.cjs` pins `blinkOff` and its wiring and changes with it.

## LS-PAGE-KIT-NEXT — the creator page after v1 (24 Dec 2026)

- **Status:** open, in this order. v1 (links, social, codes, contact, Impressum) is in `page-kit-core.js`, `page-kit.js`, `supabase/tx/page_kit_20261224.sql`.
- **1. Relayed contact form:** a form on the page that sends the message to the creator without showing their e-mail (their reference Impressum has one). Needs a server mail relay with rate limits. The kit already keeps `contact.form`; once it exists, the "an Impressum needs a fast way to reach you" hint (`advice` `wReach`) is satisfied by it.
- **2. Bring my Linktree / Beacons over:** paste the old link and the page fills itself. Needs a server fetch (an edge function with an allowlist of hosts); the result goes through `clean()` like anything typed.
- **3. Owner's numbers:** how often each link and code was tapped. Needs a counter on the server and a decision on what is counted about visitors (no personal data).
- **4. Upload a picture for a link:** DONE in the app, 25 Dec 2026 (DECISIONS.md "every tile can have a picture"): the link sheet's row "Picture" uploads a photo made small on the phone to `media/<member id>/link-<20 hex>.jpg`; the server accepts it as `p`. Open: see LS-PAGE-PICS below.
- **5. Later, each its own decision:** e-mail collection (newsletter sign-up on the page), a shop, themes, a media kit.
- **Also open:** in the own Feed tab the footer (Impressum / Privacy) shows under the Meals grid only; the SQL has been run only on a local throwaway Postgres 16, not on the project.

### My page guide: what is left (24 Dec 2026)
- **Status:** open. The guide, the home and the function's code are in (`page-guide.js`, `page-guide-core.js`, `page-import-core.js`, `supabase/functions/page-import`).
- **1. Deploy `page-import`** (add it to `supabase/tx-functions.txt`; no SQL, no new secret) and then bring one real Linktree page and one real Beacons page over by hand: the parser was only run against fixtures. If Beacons draws its links only in the browser, its pages will answer "I could not read that page" and need their own reader.
- **2. Pictures from the other page:** DONE in the app, 25 Dec 2026: the ticked links' pictures are copied into our own storage in one call and become the links' pictures (nothing is hot-linked). Open: see LS-PAGE-PICS below.
- **3. A physical phone:** the keyboard was only imitated by shrinking the viewport; check iOS Safari and an Android phone once.
- **4. Other services** (Stan, Komi, a plain website): the same function with one more allowed host each, each its own decision.

### LS-PAGE-PICS — a picture for every link: what is left (25 Dec 2026)
- **Status:** the server half is deployed and applied (25 Dec 2026); the app half is built and tested on branch `page-pics-app` (DECISIONS.md "every tile can have a picture", `tests/page-pics-app-20261225.test.cjs`), not released yet. Items 3 to 6 are DONE; open: 2, 7 and the list under "Still open after the app half". The server half as it was written: `supabase/tx/page_kit_pics_20261225.sql`, `supabase/tx/page_kit_pics_check_20261225.sql`, `supabase/functions/page-import` (second action `POST {pics:[...]}`), `page-import-core.js` (`pic`, `avatar`, `picsSkipped`). DECISIONS.md "a link's picture comes over and lives in our storage"; shapes in DATA_CONTRACTS.md "Link pictures".
- **1. Deploy (the lead, on `tx-deploy`):** `supabase/tx-sql.txt` = `supabase/tx/page_kit_pics_20261225.sql` then `supabase/tx/page_kit_pics_check_20261225.sql` (the kit SQL of 24 Dec is already applied); `supabase/tx-functions.txt` = `page-import` (all three `.ts` files are sent). No new secret. Done when the check's answers are all `true` and the function shows `HTTP 20x`.
- **2. Confirm the host list against ONE real page after the deploy.** `PIC_HOSTS` in `page-import-core.js` holds only `ugc.production.linktr.ee`, taken from the fixtures. Bring one real Linktree page over as a member: if `picsSkipped` is above 0, or links that have a picture there come back without `pic`, read which host and which key the page uses (counts and key names only, as on 24 Dec), add the host to the ONE list, run `node scripts/sync-page-import-core.cjs`, deploy again. Also look once at a stored picture's response headers (content type, cache) and at how large the pictures are: an original above 1.5 MB is answered `big`.
- **3. Client, the kit rule (DONE 25 Dec 2026; the comparison with the SQL lives in `tests/page-pics-app-20261225.test.cjs`):** `page-kit-core.js` `clean()` must keep `p` (the same pattern as the SQL, the person's own folder) and `g` (16), and `tests/page-kit-20261224.test.cjs` must compare both with `page_kit_pics_20261225.sql`. Until then the app's own check drops them before `page_kit_set`.
- **4. Client, show `p` (DONE 25 Dec 2026):** a tile draws `p` (else `m`, else the icon by the address) and `g` on the big tile; only ever our own storage address, never `pic` from an import answer.
- **5. Client, the guide takes pictures along (DONE 25 Dec 2026, without `avatar`):** after "Bring my links over", send the ticked links' `pic` (and `avatar`, if wanted) in ONE `POST {pics:[...]}` (at most 24; it is one more take of the 10 an hour), set `p` = `to` on each link whose answer has `to`, and carry on without a picture for every `why`. A 404, an old function or any error must leave the bring-over working exactly as today.
- **6. Client, upload your own picture in the link sheet (DONE 25 Dec 2026 in the app; the storage policy is still unchecked, see below):** the same folder and name shape (`media/<member id>/link-<name>.<jpg|jpeg|webp|png>`), so `p` accepts it. Needs a decision on how the phone uploads (the app's existing media upload, resized on the phone) and whether the storage policy lets a member write `link-*` into their own folder; nothing was changed in storage policies here.
- **7. Not decided:** deleting a copied picture when its link is removed or replaced (today it stays in her folder), and what `avatar` is used for.
- **Still open after the app half (25 Dec 2026):** (a) check on the project that a member may write `link-*` into their own folder of bucket `media` (the app uses the same storage call as the chat's photo upload, `upsert: false`; if the policy refuses, the sheet says "The photo did not upload. Please try again." and nothing else breaks); (b) the profile photo from the old page (`avatar` comes back from the function and is ignored); (c) deleting a copied picture when its link is removed, replaced or the bring-over is left with Back during the wait (the files stay in her folder); (d) confirming the picture host against a real page (item 2); (e) a network that is only a symbol (no link) cannot be given a picture in the editor: its tile gets one only from the bring-over or from a link to that account; when some accounts have pictures and others are bare symbols, the symbols' tiles come first; (f) a physical phone: the photo picker, a HEIC photo, and how a very large photo behaves on an old phone were only walked in headless Chromium; (g) a network tile whose first channel's picture does not load shows the symbol, it does not try the next channel's picture.
- **Could not be checked without the live server:** the write to storage (the `cache-control: max-age=31536000` header on a raw upload, upsert of an existing object, the public address), what Linktree's picture host answers to a server's request (it may refuse, like Beacons refuses the page), and the real key names of a link's picture.

### Weight on other people's profiles and on the visitor page (24 Dec 2026)
- **Status:** open, needs the owner's decision and a server change. Nothing was added to any server answer.
- **Today:** my own profile shows "Start" and "Now" from this phone. Another member's page shows "Now" only when their community profile already carries the weight (`w`), which the app sends only while their "Show my weight in Community" switch is on. The visitor page (`u/`, `public_page`) never shows a weight.
- **1. Start weight for other members:** only the current weight is sent today. Showing "Start" needs one more field next to `w`, sent under the same switch (decide first whether the switch's sentence then has to say "start and current weight").
- **2. The visitor page:** `public_page` would have to return the weight for members whose switch is on. That makes it public to anyone with the link, which is more than "in Community": it needs its own switch or a changed sentence, and SQL.
- **3. Check on the project:** whether the member list a person page reads (`people()`) carries `w` for every member; where it does not, the number simply does not show.
- **Also left as it is:** the Following page still says how many people follow my meals (next to its two switches); the small text in the meal tiles (12 px name, 12.5 px percent) and the Feed's five-tab bar on a 320 px phone (10.5 px) were not part of this change.

## LS-PAGE-BENTO-NEXT — the bento page after its first build (24 Dec 2026, night)

- **Status:** 1 and 2 are DONE (25 Dec 2026, branch `page-pics-app`, DECISIONS.md "every tile can have a picture"); 3 is BUILT (25 Dec 2026, branch `page-box`, DECISIONS.md "a link can open like a box"; its SQL is not applied and the app is not released yet); 4 is open and needs the owner's go and server work. The first build (`page-kit-core.js` `slots` / `bento`, `profile-page.js`, DECISIONS.md "the page is one bento box") stores nothing new.
- **1. A picture per link (DONE 25 Dec 2026).** Before: a tile's picture is one of the creator's own recipe photos, else a symbol by the address. Needed: an upload (its own storage path and rules, sizes, a check of what is uploaded), a place for it in the link's small screen, and for pages brought over from another link page the pictures copied into OUR storage (never hot-linked). Then the big tile, the network tiles and the small tiles can wear real pictures as in the approved preview.
- **2. A small label on the big tile (DONE 25 Dec 2026: per link, kit key `g`, 16 characters, shown on the big tile only)** ("My brand", "New", "My shop"): one short optional text per page or per link, shown as a tag in the tile's corner. A new field in the kit, so the rule in `clean()` and in SQL changes together.
- **3. A box the creator fills by hand (BUILT 25 Dec 2026 as things inside a link, kit key `c`; see "A link can open like a box: what is left" below):** (the approved preview shows three product pictures on the big tile: that is this box) one tile that opens a box of their own links (brand = website + shop + one product), like the network boxes. Needs a way to group links in the kit and in the editor ("Put these together").
- **4. A private page for a creator + claim link (a page the owner prepares for a creator):** built privately (not public, not tied to an account that signed up), plus a claim link the creator opens to take it over. Needs server tables and rules of its own; decide first what the creator sees before they claim it and what happens to a page nobody claims.
- **A link can open like a box: what is left (25 Dec 2026).** (a) **Deploy first (the lead, on `tx-deploy`):** `supabase/tx-sql.txt` = `supabase/tx/page_kit_box_20261225.sql` then `supabase/tx/page_kit_box_check_20261225.sql`; done when the check's one row shows 29 times `true`. Only then release the app: the function that is live today drops `c` without a word, so a saved box would be gone after the next load. (b) Moving a link that is already on the page into a box ("put this inside") is not built: today a thing is added by hand or by the bring-over. (c) The bring-over into a link also lists links that are already on the page as links of their own (only the link itself and what is already inside are left out); decide whether they should be hidden or moved. (d) A thing's replaced or removed picture stays in the person's folder, as a link's does (LS-PAGE-PICS 7). (e) On a 320 px phone the big tile's name is 16 px with three squares and a long name is cut with "…"; in a three-across box tile a long address is cut. (f) No numbers per thing (LS-PAGE-KIT-NEXT 3). (g) Not checked on a physical phone; in my Feed's Links tab the opened box's top edge can sit under the Feed's own tab bar, as the channel boxes do.
- **Also open with the pictures (details in LS-PAGE-PICS above):** the profile photo from the old page; deleting a copied picture when its link is removed; confirming the picture host against a real page.
- **Also open from this build:** not checked on a physical phone (only headless Chromium at fixed sizes; safe areas were only calculated); a creator with exactly one or two links and no recipes has a short tray and an empty lower half of the screen; the second line of a small tile is spoken but not shown; with eight or more ordinary links plus codes, Contact moves into "+N more"; the Feed tab's five-tab bar on a 320 px phone (11.5 px) was left as it was; `one-door.css` still names the removed `.pv-get` pill in a comment.

## LS-CREATOR-PREP — creator pages: deploy and what is left (25 Dec 2026)

- **Status:** built and tested on branch `creator-prep` (DECISIONS.md "the owner prepares a creator's page and hands it over with one link", "one phone, two accounts, nothing crosses"). Nothing deployed, nothing released, no account made, the project never called.
- **1. Server first (the lead, on `tx-deploy`), BEFORE the app release:** `supabase/tx-sql.txt` = `supabase/tx/creator_prep_20261225.sql` then `supabase/tx/creator_prep_check_20261225.sql` (every column of the check must say true; the SQL also replaces `page_reserved` with the same list plus `claim`). `supabase/tx-functions.txt` = `page-import` (its `core.ts` changed: the slogan and "Podcast" rules) then `creator-prep` (new; all six `.ts` files of its folder are sent). No new secret: the function reads `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` like the others.
- **2. App release after that:** new shipped files `creator-prep-core.js`, `creator-prep.js`, `creator-prep.css` (script and link tags in `index.html` after `owner-admin.js`, written with the build id that was current on the branch; the release bumps them like every other tag) and the folder `claim/` (`index.html`, `claim.css`, `claim.js`, no build id). Changed shipped files: `index.html`, `one-door.js`, `pw-reset.js`, `page-import-core.js`, `profile-page.js`.
- **3. First real use = the test of everything that could not be tested without the project** (do it with one page of his own before a creator's): create with a Linktree; the answer must say `links` above 0 and `pictures` above 0 (if `pictures` is 0, see LS-PAGE-PICS item 2, the picture host list); sign in with the username on a phone; save a change to the page (if it says not allowed, the account got a test mark: see item 6); hand over with the link to a second e-mail of his; check that the username no longer signs in and the first phone is signed out.
- **4. DNS:** `prep.lowispike.com` should publish a null MX (`0 .`) and no other record, so mail to a placeholder address is refused at once instead of tried. Nothing in the app sends mail there (reset is refused for usernames in the app), but the auth server would try if someone called it directly.
- **5. Assumptions about the admin API, storage and the database that only the live project can confirm** (each call is written in `supabase/functions/creator-prep/index.ts`): create with `email_confirm: true` on our domain; the wording of "this e-mail exists" (422 / `email_exists`); update with e-mail + `email_confirm` + password + `app_metadata` in one call, and that `null` removes a key; that a password change ends the other sign-ins (the function also deletes them through `creator_prep_end_sessions`); deleting `auth.sessions` from a definer function; `lowi_delete_account` callable by the service role; the storage delete of a folder; the PostgREST filters on `claim_lock`; `app_metadata` in the phone's session; the caller address header for the limits; the plain insert into `profiles` (every other column must be nullable or have a default).
- **6. An automated browser marks the account it opens as a test account** (`lowiAnonOpts`, `bot-accounts.js`), and a test account's page cannot be saved. The function never sets that mark, but signing in to a prepared account from an automated browser may. Check a prepared account only from a real phone or browser; if a page says not allowed, look at `profiles.test` for that account.
- **7. Not built:** her own photo (`avatar`) is not brought over (not decided, LS-PAGE-PICS item 7). The owner cannot rename a page or change its username (remove and make it again). No "sign in as" switch: the owner signs out and in, by design (two real sign-ins, nothing shared). The old fallback sign-in form (`index.html` `formSheet("in")`, only reachable when the sign-in sheet module is missing) still asks for an e-mail only. The link name (`handle`) and "public" are set by the owner in the prepared account like any member; the function does not set them.
- **8. Known and accepted:** the e-mail typed at the hand-over is not confirmed by mail; a sign-in token from before the hand-over lives until it runs out (about an hour); the phone's language travels into a prepared page's backup; a guest's own data on a phone is dropped when that phone signs in to a prepared account.

## LS-INSIDE-NEXT — the world inside you, after the four films (31 Dec 2026)

- **Status:** the four films are on the meal page (DECISIONS.md "films of the world inside you, made with code"), and the same four places stand live in the ride's planets (DECISIONS.md "the world inside you, inside the game", 31 Dec 2026). Open:
- **1. The seven old cell worlds** (`body-world-regions.js`, `world-sci*.js`: brain, lungs, heart, liver, pancreas, gut, muscle) cannot be reached from today's Home or ride and look flat next to the new places. Either their true things and sentences move into planets of the ride in the new look (liver storing sugar and the gut first), or the code goes. Deleting needs the owner's yes.
- **2. The meal just logged colours the ride:** a slow meal = a calm stream with the net, a fast one = a wave of cubes. Uses only the score the meal already has; no invented glucose numbers.
- **3. The app tour:** a card with a film (its words need a recording first, `voices/README.md`). The School is about making videos, not about the body: no film there.
- **4. More films when needed:** `tools/inside-film/README.md` (20 to 30 minutes each on two processor cores). Wanted next: sleep, and vinegar or protein before the meal, each only after its sentence is checked against `world-sci-core.js` sources.
- **5. Known weak spots of the first four:** "rush" is the softest picture (sugar flatter than in the others); in "move" it takes the sentence to see that it is a muscle. The live places are not tried on a real phone yet.

## AXIOM-ON — the overnight 3D video is on (1 Jan 2027, night); what is left

- **Status:** live as "Code animation" with engine 1.0.1 (the owner had it shown before point 3). Points 1 and 2 are done. Open: 3, the lesson of 4, and real sculptures for food: the engine has no bread and no jar (it raised a book and a tower for them), so those two names are not offered.
- **1. Check the pack:** licences, nobody's figure, names or voice in it, `run.py check` in an empty folder, stop and go on, two figures in two worlds.
- **2. Serve it:** `studio/axiom/axiom-<version>.zip` and the five world pictures; `studio/axiom.js` shows those pictures instead of the drawn worlds.
- **3. One real video** from the page to the finished film with a real assistant. Then `AX.pack` and a server deploy of `studio-mcp`.
- **4. With the same release:** School lesson "Axiom Animator: your overnight video", with the line "Set it going before bed. Post it after breakfast."; ONBOARDING.md and the pay page's list; the privacy page (the figure's settings are kept in the account, the photo is not uploaded).
## KITCHEN-QUICK — the quick way to talk to the Kitchen, for when it is paid for (1 Jan 2027)
- **State:** parked. `eat-talk.js` (record, type, receipt photo, bank file) is in the repository and not loaded; `lowi-ai` has the reading (`action: 'eat'`) behind `EAT_ON = false`.
- **To switch on:** decide who may use it (for example members), set `EAT_ON`, load `eat-talk.js`, give it a box in `eat-kitchen.js`, put Google back into the Kitchen lines of `privacy.html`, and show the limit before the tap.
- **COOK-PICTURES** (1 Jan 2027, night): step photos arrive on branch `cook-pictures` (`fy-img/steps-new/`), product photos on `shop-pictures` (`fy-img/shop-new/`). Look at each, make webp into `fy-img/steps/` and `fy-img/shop/`, add the numbers to `STEPS` in `eat-pics.js` and the names to `HAVE` in `eat-shop.js`, release. The everyday meals (`fy-img/usual-new/usual-<kind>.jpg`) become `fy-img/usual/<kind>.webp`, names into `USUAL` in `eat-pics.js`.
- **VLOG-EXAMPLE** (1 Jan 2027, night): when a real finished vlog is in and its person agreed, let it play after a tap in the Kitchen's vlog box for somebody who has none yet.
