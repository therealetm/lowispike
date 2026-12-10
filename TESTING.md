# LOWiSPIKE testing guide

## Required automated checks

Run from the repository root:

```bash
node scripts/release-check.cjs
node --test tests/*.test.cjs
git diff --check
```

The suite uses Node's built-in test runner and VM/static checks. There is no install or build step. GitHub Actions (`.github/workflows/ci.yml`) runs the same three on every push and pull request as the job `Release check and tests`. That job is a required check in the `main` ruleset: a commit that has not passed it on another branch first is refused by `main` (`scripts/push-main.sh` handles this), and GitHub Pages deploys only from a `main` run where it passed.

`scripts/release-check.cjs` fails on: build ids that disagree, What's New missing a language, tracked stray or secret-looking files (`*.log`, `.env`, keys), merge conflict markers, files over 25 MB. It warns about big files (over 2 MB outside `vendor/` and `data/`), a `version.json` over 100 KB and assets with their own `?v=` tag. `tests/release-tooling.test.cjs` covers the gate, the build bump, the test floor and the CI file. `scripts/test-floor.cjs` fails when fewer tests pass than the newest `tests N/M` in the commit subjects; `scripts/release.sh` writes that count into every release commit.

## Current automated coverage

| File | Coverage |
|---|---|
| `tests/discovery.test.cjs` | Label completeness, zero values, EU/US fiber basis, tiers, evidence separation, identity, reward caps, price freshness, drafts, Scan integration, and syntax. |
| `tests/herb-body.test.cjs` | Stage thresholds, multi-stage evolution, no regression/XP loss, private health persistence, body observation validity, native care rewards, and duplicate replay. |
| `tests/herb-living.test.cjs` | Twelve zodiac profiles, time/mood, six tap reactions plus dizziness, five care effects, wilting/recovery, needs, session-unique voice, cosmetics, reminder quiet hours, and script parsing. |
| `tests/herb-tamagotchi.test.cjs` | Companion integration and expected source contracts. |
| `tests/mobile-shell.test.cjs` | Multi-image shuffle/deceleration, stale spin cancellation, reduced motion, Move pre-paint compaction, unified Scan capture, silent navigation, and inline-script syntax. |
| `tests/swaflo.test.cjs` | Recipe preservation, food adaptation, sweet lane, Cook/Buy filtering, shopping fallback, price integrity, immutable source recipes, and safe defaults. |
| `tests/swaflo-ui.test.cjs` | Clear food actions, explicit mode/category selection, legacy Cook entry, EN/DE/ES copy, saved-swap access, and profile cleanliness. |
| `tests/jelly-home.test.cjs` (world anchoring, 9 Dec 2026) | A turn of the view moves her the other way and a full turn brings her back to the same place; a point behind you is out of view; a tap is a direction with depth (the horizon is far, the water at your feet is near, far is drawn smaller); a pinch and the wheel ask `LowiHomeStream.zoom` before `world.zoom`; two taps on his home never zoom; the home's outside exists in the ride and flying into it exits. Browser check 9 Dec: Chromium 390x844 and 375x667, view turned by a drag (she leaves and swims back), tap near and far, tap on the sky (far pull, ride starts), wheel out on Home (the world's own zoom stays 1), two taps (camera distance unchanged), ride: outside shown after the portal, flying into it ends the ride and the menu returns. Not checked on a real phone. |
| `tests/home-in-game.test.cjs` (10 Dec 2026) | Home and the ride are one world: the page's world asks a painter for each frame's background and never while lent; Home's quad shows the game's buffer with a plain copy; the stream and strings are there the whole time and grow out only once; the galaxy comes up from Home's deep dark; the drops are one shader function for both; his water is never cut away (the pool); the start carries on from Home's camera in Home's canvas with no flash; the way home is a camera flight and the hand-over order (clock, stop, her body, draw); Home's clock setter and the inside-his-home box run for real; the game's world is freed when Home is away. |
| `tests/stream-ride-resume.test.cjs` (10 Dec 2026) | The ride goes on when you come back to the app: the loop and its starter run in a small sandbox (frames in view, a frame that lands while the page is hidden ends the loop, coming back starts it once), and the page's `visibilitychange` calls `resume()`, not only `size()`. |
| `tests/ride-autoplay-sign.test.cjs` (9 Dec 2026) | The autoplay's sign: 5 to 10 seconds (`SIGN_S`), then `.gone`; back after the card you called up steps aside; a touch still brings the card; the fade is CSS only. |
| `tests/ride-again-no-cut.test.cjs` (10 Dec 2026) | Again without a cut: the ride's restart code (`restart`, `relaunch`, `restartLight`, `again`, `autoNext`) run in a sandbox (the way home is flown, no flash, the same stream made again, the camera and she where they were a frame before, the autoplay stays an autoplay, Again during the autoplay's flight, the light only without Home's eye); the X taking over the flight; she stays in view the whole way home (the flight's own lines run with three.js at four camera turns, against the old way that lost her). |
| `tests/faces-where-she-goes.test.cjs` (10 Dec 2026) | She faces where she goes: `faceYaw` (away = her back, towards you = her face, a side = her side, no telling when still or going along her own axis), `turnTo` (the short way, never faster than allowed), `seen` (her face only where it is turned to you); the turn checked against her own turning code (`orient`) with three.js at eight headings; her real body made with three.js (from behind no part of her face is drawn, from her side only the near parts); the ride and Home wiring; her lean in depth handed over the right way round. |
| `tests/jelly-voice.test.cjs`, `tests/jelly-talk.test.cjs` | Her sounds at Home (nothing above 3 kHz, short, quiet, higher while small, one note per syllable, a question rises, follows Game sounds, no files, started inside a touch) and her speech (typed words cleaned and capped, 40 words, alien and broken words when small, EN/DE/ES sentences when grown, never the same line twice, only while free at Home, never uploaded or rewarded, shown as text). Browser check 9 Dec: Chromium 390x844, bubble, field, mirror; not a device test. |
| `tests/jelly-things.test.cjs` | Her things at Home (the pearl): what is kept and that junk is dropped, the pearl's water (rest, lift, floor, top, sides, carried, out of view), her nudge, your flick, her scenes and breaks, her lines in EN/DE/ES (short, no health talk, no guilt, no reward words), and a made-up aquarium that runs the whole discovery, 14 minutes alone, flick and fetch, night (a touch wakes her and she stays up until she is back), menu, crumb, touch, away from Home, key P; wiring, no XP, nothing sent, no markup. Browser check 10 Dec: Chromium 390x844 and 375x667 (discovery, nudge, chase, carry, a real touch and the fetch, night, look round, ride and back, reduced motion); not a device test.; the music shell: when it comes (a later day, a healthy day, once), where it lies, its tunes and notes, her finding it, your taps and her answer, her own tunes, "sing" with and without it |
| `tests/world-pov.test.cjs` (10 Dec 2026) | Her pearl keeps its place in his home (`toHome`/`fromHome` round trip, a turned view moves it the other way, behind = none, anchored it waits off screen, edges only stop its own push, fainter glass); Through her eyes: `povKeep` in a sandbox (free water, short of far and side walls, above the water), sliding on walls, stick/swipe/keys/hands-free wiring, tap does nothing, home restores her, CSS hides score, her page row in EN/DE/ES with the reason when off, no XP. |
| `tests/stone-letters.test.cjs` | Letters on stone: travel times and levels against the SQL and `STAGES`, Faster (sunbeams, credits), the text checks against the SQL word list, handles and the letter link, arrival words EN/DE/ES, RLS / grants / no drops in the SQL, the edge function's own checks, the public page `mail/`, wiring (loaded after the core, precached, Community card, her page's Letters row, no XP). The SQL itself was run in PGlite (scratchpad, not in the suite: no Postgres dependency in the repo). |
| `tests/jelly-garden.test.cjs` | Your garden at Home: what is kept and cleaned (`lowi.garden.v1`), sunbeams from the ledger (read only, a day never loses any, old days added once), the shop (prices, short of sunbeams, drops kept for good), growing over real days (healthy days twice as fast, never backwards), the ground under a tap and back, planting / moving / taking out, butterflies, EN/DE/ES words, wiring (loaded, precached, no XP, a full page, not at night or in the ride), the colour drops in both pictures of his home, her garden scenes. |
| `tests/jelly-say.test.cjs` | "Say something" at Home: your line made safe (no markup, 60 characters), the same 21 things understood in EN, DE and ES (a table), which one wins when a line says two, your language first, the one new word she keeps, her answers (short, three languages, alien while small, her name, never the same again), what she mirrors when she does not understand, every example in the field is something she does, no word means two things, no health talk or guilt, never sent or rewarded; the nap and the spoken ride in her aquarium. Her actions themselves run in the made-up aquarium of `tests/jelly-things.test.cjs`; the field's hint and your line on a stand-in page in `tests/jelly-chatter.test.cjs`. Browser check 10 Dec: Chromium 390x844 and 375x667; not a device test (the phone keyboard and the dictation mic were not tried). |
| `tests/jelly-film.test.cjs` | Film her at Home: the format picked per browser (MP4 first), the clip's size from the screen (upright, 1280 long, a wide screen's middle), the clock, bubble text wrapping, the file name, the corner mark, EN/DE/ES, 30 second limit, and the pins: no microphone, no network, nothing stored, no XP, it stops for the ride and in the background, only her words are filmed |
| `tests/studio-knowledge-clean.test.cjs` | Studio > Knowledge as one tidy page (9 Dec 2026): `knowledge.js` runs against a pretend page as owner, member and stranger: one chat and one Add button, every source once with kind and size, row buttons on tap, delete asked in the row, agent files added and deleted through `agent_file_save`, empty states in words, Rename only when the server offers it, every line in EN/DE/ES. |
| `tests/kitchen-look.test.cjs` | The Kitchen in the app's own look (9 Dec 2026): `#kgOv` is the `kitchen` door of `lowi-design.css`, the last layer of `fridge-kitchen.css` uses only the shared tokens (no brass, walnut or serif), every surface the kitchen opens is covered (top bar, fridge, cupboard, counter, round buttons, market, cooking, sheets, challenge), reduced motion stops its glows. Browser check: Chromium 390x844 and 375x667, every kitchen screen; not a device test. |
| `tests/cook-game.test.cjs` | The cooking game (9 Dec 2026, `cook-game.js`): the dish name picks bowl, glass, pan, pot, oven or air fryer; every recipe becomes real steps (heat and oil first in a pan, at most six prep steps, every ingredient once, the plate last); EN/DE/ES words; gestures, hint finger, sound switch, the big button, reduced motion; the upright clip; the kitchen hands over and keeps "I ate this", the list and the spending |

| `tests/ride-hands-free.test.cjs` (9 Dec 2026) | Play without hands: the steering maths fed made-up face and body landmarks (tilt, lean, bow, eye scores, irises, a raised hand; dead zone, sensitivity 1 to 5, smoothing at 10/30/60 pictures a second, the rest, the held go move, a blink, nobody there), what is stored, privacy (front camera, nothing sent, no picture shown, model in the repo), the page and its words in three languages, the dot, the wiring, and the ride's `steerBy` / `extTick` run in a sandbox (with slow since the second round). |
| `tests/ride-hands-free-calib.test.cjs` (9 Dec 2026) | Play without hands, second round: the lock-in (`calib`) for all four ways, the eyes' gaze map fitted from a made-up person looking at the five dots (she goes where you look on the screen, squint faster, eyes wide slower, looking at one place is a retry), hands from the hand model (the palm whatever the fingers do, a high five, one finger, the locked hand kept when another is in view), slow, and the lock-in screen, its words and the pill by source. |
| `tests/ride-hands-free-3.test.cjs` (10 Dec 2026) | Play without hands, round 3: three quick taps on her turn it on (two are the menu, a moment later; slow or far taps nothing), her bubble's tap waits so three taps never start the ride, the lock-in's seconds left, "play" heard in EN/DE/ES starts the ride (the gesture only where it cannot listen), the mic only while on and shown in the pill, the in-place switcher re-locks only the new way. |
| `tests/bug-sweep-20261210.test.cjs` (10 Dec 2026) | Bug sweep round 2 (Kitchen and Move walked in EN/DE/ES at 390x844 and 320x568): the short Scan name placeholder, the Kitchen price placeholder per language, nutrient names wrapping in their column, the Move week letters in the app language, the step names kept whole at 320 px. |
| `tests/ride-turn-phone.test.cjs` (9 Dec 2026) | Turning the phone: the ride checks its size every frame and after a turn; Home measures again after a turn. |
| `tests/bug-sweep-20261209.test.cjs` (9 Dec 2026) | The bug sweep's fixes: Water reads the app's language on every open; the letter page's German arrival line has no double dot; the Continue tutorial pill never shows over the ride; Next on the first tutorial card closes her card (a page since 9 Dec). |
| `tests/ride-race-server.test.cjs` (9 Dec 2026) | Race a friend on the server (`public.ride_races`): the invitation writes only the columns the SQL grants; the rows become the phone's list (sent, asked, on, no, both results, a race from another phone of the account); a note and its row are one race, junk rows are dropped; what the phone still owes (a pending answer, a result inside 48 h); the RPC parameter names match the SQL; the race push (`q: "race"`) opens the race page through the service worker and `go()` on any tab. |
| `tests/ride-race.test.cjs` (9 Dec 2026) | Race a friend: the code that travels in a note (round trip, junk refused, under 280 characters in EN/DE/ES, the words readable without the link), a whole race on two phones (invite, I'm in, the time comes, both results, who won, nothing counted twice), no / late / unknown answers, a link race, the list's limits, the times offered, who can be asked (friends first, never a bot, test account, yourself or someone blocked); by source: Play with on the score card, the page is a full page with Back and pays no XP, race notes are quiet world notes and Home shows them with Open, load order and offline cache. `tests/ride-again-no-cut.test.cjs` adds: a race keeps its stream also where the light covers the restart. |
| `tests/studio-write.test.cjs` | The Studio's text writer and Misty (9 Dec 2026): `write.ts` cleaning (no dashes, slashes, hashtags, labels; hyphenated words stay), the checks (fragments, copies, repeats, length), the prompt (swipe file as real examples, no " / " joins, no batch rules), reading JSON or paragraphs (never cut at "---"); the `studio-ai` function runs for real with recorded Gemini answers: a busy model hands over, missing texts are asked for once, a length-only miss still fills the card; Spoken uses the same writer; the self-test needs the tick; Misty's routes, prompt and plain answer. `tests/lib-edge-source.cjs` inlines a function's local `./x.ts` imports so tests can run multi-file functions. |
| `tests/studio-lock.test.cjs` | The Studio's payment lock (10 Dec 2026): the `member` and `studio-ai` functions run for real (types stripped) against a pretend backend: only the owner flips the lock and it works while Stripe is down; locked, only members are in; open, every real account and never a guest session; a guest cannot buy; subscriber 251 is found; members are let in without asking Stripe; the Studio AI answers `members_only` (never "limit") and counts nothing for non-members. The SQL's rules as text, the lowest sensible price (`floor()`), the owner's panel, EN/DE/ES. The SQL itself runs on a local Postgres by hand: `tools/sqltest/studio_lock.mjs` (55 checks, not part of `node --test`). Browser check 10 Dec: Chromium 390x844 with a pretend server; no real payment, no device. |
| `tests/server-deploy.test.cjs` | Server deploys of 9 Dec 2026: every file and function the tx-deploy lists name exists; the read-only looks (`review_delete_check`, `ride_races_check`, `hardening_check`) only read; the review delete and hardening SQL drop no data and can run twice; `ai-media` plan is counted before Gemini; the race push sits in n1-push's cron before `AUTO_OFF` and the deploy script sends every `.ts` of a folder. The SQL itself runs on a local Postgres by hand: `tools/sqltest/ride_races.mjs` (21 checks) and `tools/sqltest/hardening.mjs` (17 checks). |
| `tests/security-scale-1209.test.cjs` | Security part 2 (9 Dec 2026): media links only from our own Supabase project (chat photo, voice, post link, shop label photos); `tiktok-meta` counted per caller and for everyone before TikTok is asked, https only; `food-photo` app-wide stop and database counts for names/translations; the looks only read; profiles polled every 3 minutes instead of pushed live. The counter SQL runs on a local Postgres by hand: `tools/sqltest/rate_media.mjs`. |
| `tests/ipad-layout-1209.test.cjs` | iPad pass (9 Dec 2026): no 248 px sidebar reserve on iPad on its side, Workout Lab centred column / two columns on its side, chat and Circle in one centred column (beats community-tg.css margin:0). Scope (phones untouched) is checked by `tests/wide-layout.test.cjs`. |
| `tests/community-rooms-park.test.cjs` | Scale part 3 (9 Dec 2026): a phone in the background for the park delay leaves the Community room and rejoins (SUBSCRIBED, chat reload) when it comes back; others see it go and come back; chat reaches only looking phones; same one channel; presence painted at most every 250 ms. Uses `tools/sim/rooms-node.cjs` `parkMs`, `p.hide()`, `p.show()`. |
| `tests/studio-one-profile.test.cjs` | The one-profile Studio (9 Dec 2026), its client pins moved on 10 Dec 2026 to the one screen: the order hero, B-roll | Talking, which video, seconds, Live, parts, Save all, rows; one action for a new person (the gold button adds a video); 7 s parts and 5/10/15 with empty parts after a re-cut; the look (size, Plain | Box, line on top, drag with magnets) and the texts' language on About you; the Part page (♥, ↻, Save, Why this text, Record); hook and bullet notes; the `write` request; plain-words failures and the Members page; no AI chat. The two server tests run `studio-ai/index.ts` unchanged with its types stripped. |
| `tests/studio-chat.test.cjs` | Rewritten 10 Dec 2026 (the chat and its parser are deleted): `intentOf` in English, German and Spanish (questions with and without ?, ¿, accented question words, write verbs, wishes, pastes on one and two lines, the 40-word limit, empty input), the gold button's words (`goLabel`: add, stop, ask, remix, write, Talking, one text), the dock (one field, Enter, the microphone), the Ask flow run for real against a pretend server (`tests/lib-studio-live.cjs`: knowledge `ask`, the answer and its sources, the Members page, a failure, Write texts about this), `answerHTML`, `poolOf` and `payloadOf` (♥ only in liked, saved texts never, avoid at most 60 with the parts' texts first), and that chat.js, kn-chat.css and the words "AI chat" are gone. |
| `tests/studio-live.test.cjs` | The Live window (10 Dec 2026): `sseFeed` on `tests/fixtures/studio-live-sample.sse` (SPEC §3.9) in 300 random splits, CRLF and CR, pings, half frames, several data lines, bad JSON; `liveReduce` rows, examples, the plan, Writer / Editor / Check lines (a failed draft struck through), tiles with why and alts, German and Spanish, unknown codes falling back to the server's words, done / kept / not checked / stopped / errors; `doneRow`; every word in EN/DE/ES. `studio/live.js` runs for real against a pretend server (`tests/lib-studio-live.cjs`): a streamed run, `stream:false` replay, the old server (`bad_action` → `captions` / `spoken`), recovery after a broken stream and after 409, reopening the Studio, Stop, the cut-signature guard, 401/403/429 and errors before the stream, one retry with the same run id, the log role. |
| `tests/studio-one-screen.test.cjs` | The one Studio screen (10 Dec 2026): one `#st.ld-shell[data-ld-door=studio]`, lowi-design before st.css, true black, one `.st-go` and one field, the seg, 5/7/10/15, the parts and rows, everything old gone (tabs, pills, ☰, the strip, the old views, the AI chat, Texts and style, 📚), Write includes saved parts and goes in runs of 12, a re-cut starts empty, Save is not taste, ↻ uses `alts` first, every page on the stack, every word of home.js in EN/DE/ES; `studio/pages.js` runs for real in a tiny pretend page: one history step per page, Back goes exactly one page, the phone's Back and Escape, a page again redrawn in place, `S.dlg` as a page. |
| `tests/studio-broll-newtexts.test.cjs`, `tests/studio-spoken-newtexts.test.cjs` | Never an old text again (2 Dec 2026, rewritten 10 Dec 2026): the server's repeat rule (`write.ts` `problems`, read only) on near-same texts in English and German, what the phone sends to avoid (the texts on the parts, the replaced ones, at most 60, liked only as taste, saved never), a replaced or re-cut text remembered, the Live window showing the examples it used, the example pool. |
| `tests/studio-first-time.test.cjs` | A new person's first minute in the Studio (10 Dec 2026): `fromStudio()` run on fresh, old and foreign return notes; the app boots on the account form with its line in three languages; the Studio's sheet wording; the line under the tabs; the Agent tab for the owner only (and nobody left on it); the owner's AI page saying which part costs money, with the server's prices. The Clip screen's own first steps are the "first time" tests in `tests/studio-chat.test.cjs`. |
| `tests/studio-spoken-remote.test.cjs` | Spoken's one text remote (10 Dec 2026): the limits against a tall phone's proportions, `xIn` run on short, wide and too-wide texts, the same step in the joystick, the camera's row and the chat, grid / camera / saved video using one place, no press into nothing, Settings staying closed under the chat, and Spoken's wording (no name twice, every name used exists). |
| `tests/pw-reset.test.cjs` | Forgot password (19 Nov 2026) and the reset link's question (10 Dec 2026): the link says whose account it is for and asks before it signs in; "No, stop" changes nothing; guest phones are asked, the same account is not; an unreadable link is asked about; the sheet's texts, focus and buttons on a pretend page; every sentence in EN/DE/ES. |
| `tests/scan-jelly-dock.test.cjs` | The camera's glass dock (9 Dec 2026): Snap and Focus are moved into one row with Type number and Phone camera, typing the number works inside the live camera and from the no-barcode card, each typing field has its question in EN/DE/ES, tiles are static (never placed next to an X), no empty band, reduced motion. |
| `tests/sleep-hours.test.cjs` | Sleep hours by hand (9 Dec 2026): the hours land in the one `sleepDays` record with the band worked out from them, one entry per night, nonsense refused, the Home bubble shows them, no goal / progress / XP on the page, EN/DE/ES with the same keys, the last 7 nights and "Use my recording". |
| `tests/meal-day.test.cjs` | My day (9 Dec 2026): the four times of day and their clock times, the pre-picked next time, exact time never in the future, a day's meals in eating order, the Gap plan (start at the last meal / update a Gap from last night / already right), EN/DE/ES keys; the real `mealAt` + `mealDup` from `index.html` (a meal entered for an earlier time is not a duplicate of the same food near the clock time; yesterday is yesterday; a barcode log never takes a picked time); wiring (script, offline cache, Log meal button, design shell, no XP of its own). |
| `tests/jelly-chatter.test.cjs` | Her rhythm when left alone (10 Dec 2026): inside a run a new line about every two seconds, runs of 2 to 5 lines, breaths of 5 s and more, calmer after minutes alone, a line stays long enough to read; the real module on a stand-in page with a hand-moved clock: first line 2 to 4 s after stillness, quiet while a finger is down, in the menu, asleep, pulled, in the ride, in the tour and hidden, the teach hint only on the first line of a run, single lines with reduced motion. Browser check 10 Dec: Chromium 390x844 and 375x667; not a device test. |
| `tests/jelly-talk-top.test.cjs` | Talking to her (9 Dec 2026, later): the field and your line at the top of the screen (never at the bottom where the keyboard comes, under the film pill while filming), `liftFor()` keeps her whole between field and keyboard, her speech a jelly bubble with small bubbles leading to her, a thought with rising bubbles, send/film/close as symbol cells with spoken names in EN/DE/ES, reduced motion, the film drawing the same bubbles. |
| `tests/weather-sky.test.cjs` | Live weather sky: rain/drizzle/storm, sun/clouds/fog/snow codes, real sunrise/sunset day-night with dawn/dusk, rain at night without stars, cold/freezing/hot bands, missing and stale reading fall back to the clock, fresh-only `is_day`, Open-Meteo parsing, layer first in `#app`, no location request from the sky, event repaint, Night/Cloud preserved and Sunrise following the real sun, off/on switch, loader/offline-cache/reduced-motion wiring. |
| `tests/update.test.cjs` | No false update prompt, explicit refresh semantics, retry cooldown, build verification, URL preservation, in-flight dedupe, notice exclusivity, and version alignment. |

tests/studio-engine.test.cjs and tests/studio-engine-stream.test.cjs run the engine on recorded Gemini answers (no network). The deploy self-test (`selftest` v2 in supabase/tx-after.sh) writes for a made-up creator on a multi-niche pool and fails the run when fewer than 3 of 4 planted bad texts are caught, fewer than 2 of 3 good ones pass, fewer than 6 of 9 texts are made, or any final is off-niche, medical or over its word limit.

The one Studio screen was walked in Chromium (Playwright, 10 Dec 2026) at 390x844, at 320x568 and once with reduced motion, with a pretend member session and a pretend server that streams the §3.9 events with real delays: the empty state, adding a B-roll, the seconds, Write with the Live window and Stop, the Part page (♥, ↻, Why this text, the look, drag, Back), Save all, Your texts, About you, Accounts, the Swipe file and a video page, Knowledge and a question answered in Live, the owner's pages, This B-roll, Talking with its cards and recordings, a non-member's Write (the member gate) and the old-server path. The camera pages cannot be opened in headless Chromium (it crashes with a fake camera, on main too); a real iPhone check is still to do.

When changing a module, run the whole suite. The app's global ordering means an apparently isolated edit can invalidate another screen.

## Visual fixtures

| Fixture | Use |
|---|---|
| `tests/mobile-layout-qa.html` | Primary regression fixture for compact Today, Scan, Cook, and Move. |
| `tests/mobile-layout.html` + `tests/mobile-layout.js` | Shared isolated shell/state behind mobile QA. |
| `tests/herb-visual-qa.html` | Six stages, zodiac appearance, effects, cosmetics, evolution, and room presentation. |
| `tests/herb-iphone.html` | Companion at a realistic phone viewport. |
| `tests/herb-fixture.js` | Deterministic time/state and care/reward fixture. |
| `tools/design-audit/fast-live.cjs` | Live WebKit (iPhone SE, iPhone 13, iPad Pro 11, Berlin time, local fixture): fasting sheet end button on screen and uncovered, close X clear of the last row, Edit start tap area, Edit start around both clock changes. Exit 1 on a failure. |
| `tools/design-audit/shots.cjs` | Screenshots plus measurements (off-screen primary action, small tap targets, tiny or faint text, sideways overflow) of the Gap bubble, fasting sheet and Community, running fast / no meal / offline. Reports, does not judge. |

Minimum browser viewport matrix for a UI change:

- 390 × 844 — modern iPhone baseline.
- 375 × 812 — smaller common iPhone.
- 375 × 667 — short viewport stress case.
- One tablet/desktop width when the changed module has a separate non-phone layout.

Check both `prefers-reduced-motion: reduce` and the default. If translucent UI changes, also check increased contrast/reduced transparency where the browser supports it.

## Manual critical-path matrix

### Shell and navigation

- First launch, onboarding skip/finish, sign-in gate, and returning session.
- Every tab changes without stale-screen flash, stray companion speech, duplicate listener, or scroll-position leakage.
- Header/profile and bottom navigation remain reachable above safe areas and the keyboard.
- Only one modal/sheet owns focus; Escape/close returns focus to the trigger.

### Today and rewards

- Daily Quest completes each task once and all-six bonus once.
- Fast start/stop and post-fast meal continuation work.
- Repeating, refreshing, going offline/online, or reopening does not duplicate XP.
- Current XP, profile level, leaderboard total, and herb stage agree.

### Herb

- Idle motion is present; reduced motion is calm/static but understandable.
- At least six tap reactions cycle; rapid taps become dizzy; taps award no XP.
- Meal, swap, movement, scan, and recipe completion produce water, sunlight, dance, vitamin, and bloom respectively.
- 100 XP reaches Sprout with one evolution reveal; a multi-stage jump reveals the final stage once.
- All six forms are distinct; zodiac changes palette/constellation; one real action reverses wilting.
- Navigation produces no speech bubble and no line repeats within a session.

### Scan, Cook, and Move

- Camera allowed/denied/unavailable, barcode photo fallback, number entry, meal photo, and typed product all remain reachable.
- Product result, insufficient evidence, offline, and not-found states are clear.
- Cook/Buy and Meal/Sweet snack selections can be changed repeatedly.
- Shuffle visibly cycles through at least two candidates and settles; a second spin cancels the first completion.
- Move's compact screen appears on first paint, and cancel versus completion are rewarded correctly.

### PWA/update/notifications

- Online and offline navigation, fresh install, stale service-worker cache, and explicit refresh.
- Build notice appears only when served HTML is truly older than `version.json`.
- Notification permission denial is respected; no repeated prompt.
- Herb reminder is at most daily and not at night; tapping focuses/opens the herb.

### Weather sky

- With location allowed, the background matches outside: rain, snow, fog, clouds, sun or stars; frost edges when cold.
- After real sunset, Sunrise mode turns dark even before 19:00; Night and Cloud never change on their own.
- With location denied or offline, no weather is shown, day/night follows the clock, and no prompt repeats.
- The sky never covers text or takes touches; it is hidden while the scan camera is open and holds still under Reduce Motion.

### Settings page (9 Dec 2026)

`tests/settings-page-20261209.test.cjs` pins the page (no sheet, Back top left, row kinds, sheets shown as pages, Back on the delete question). Browser walk: open Settings at 390x844 and 320x568, tap every row, leave each by the round back button, by Escape and by `history.back()` (Android), and check Settings comes back at the same scroll position.

## Evidence language

Report exactly what was performed:

- **Automated:** name the command and pass/fail count.
- **Fixture/browser:** name the viewport and fixture/live URL.
- **Simulator:** name the device/OS.
- **Physical device:** name the actual device/OS and installed/browser mode.
- **Live:** give the commit SHA, build identifier, Pages result, and served build verification.

Never convert fixture success into “tested on iPhone.” Never report deployment based only on a local edit or GitHub commit.

## Adding tests

- Put pure transformations in a `*-core.js` file that supports CommonJS and browser globals, then test it directly.
- For inline modules, isolate the smallest source range or use source-contract tests; always retain a full inline-script syntax check.
- Add duplicate initialization and duplicate-event replay tests for any new listener or reward path.
- A visual bug fix needs an automated structural assertion where possible and a fixture state that reproduces the original screenshot.


## Spirit release checks

`tests/spirit.test.cjs` exercises the native reward/meal bridge, duplicate capture and water retry, shared six-stage levels, optional/unknown macros, once-daily bonuses, gradual dehydration/recovery, throw boundaries/velocity, date/personality names, German/Spanish voice and non-destructive feed merging. With the original regressions the suite contains 50 passing tests. `tests/spirit-qa.html` supplies 390×844, 375×812 and 375×667 isolated component fixtures with real Spirit UI and reward functions. Fixtures deliberately do not exercise a real camera, signed-in backend or payment. They are not physical-device evidence.


## World-first Home release
The recovered Home patch includes `tests/world-home.test.cjs`, covering aura unlocks, stage thresholds, camera/zoom helpers, loader/cache wiring and use of the existing renderer. The full Node suite passes 445 tests. Cross-device visual, signed-in browser, service-worker upgrade and physical-device checks remain unverified for this release; the user requested publication for their own visual review.
## Community chat checks (pending integration)

`node --test tests/community-chat*.test.cjs` covers scoped draft/outbox recovery, explicit consent, quiet windows, positive presets, blocking persistence, duplicate send/realtime reconciliation, owner-scoped delete acknowledgement, reaction rollback, account changes, UI/IME guards and synthetic viewport geometry. These are Node/VM tests with mocked transport, not real Supabase policy or device evidence.

`tests/community-chat-qa.html` provides clearly labeled simulated chat/backend controls and 375×667, 390×844, 768×1024 and 1024×768 isolated viewport presets. `tests/community-chat-live.cjs` is opt-in: without two dedicated test-account tokens and explicit secure test-write configuration it skips without requests. Whole-app browser console/navigation, before/after captures, 375×812, installed-PWA offline upgrades and physical phone/iPad keyboard/safe-area checks remain required. The managed preview supervisor was unavailable during this assignment. Detailed results/access limits: `COMMUNITY_CHAT.md`.

`tests/galaxy-bubbles-stage.html` loads the real 3D world with `misty-galaxy.js` and `galaxy-bubbles.js` and a stand-in flight loop; `tests/galaxy-bubbles-live.cjs` (optional, needs Playwright's Chromium via NODE_PATH) checks a current carries Misty, with vs against the flow, going into and out of a bubble, the way home out of one, and no page errors at 390×844, 375×667, 844×390, 820×1180 and 1180×820. It is a simulated flight in headless Chromium, not a device test.

`node --test tests/store-picks-quickview.test.cjs` covers the grocery quick view (photo URL round trip, link, why-rating numbers, photo column in every range, lazy thumbnails, honest limits in EN/DE/ES). `tests/store-picks-quickview-live.cjs` (optional, Playwright + network) opens What can I buy here? on Lidl in Chromium 390×844 and WebKit iPhone 13, taps products, checks the photo, link, Back/Escape/outside tap, kept scroll and search, and that only the photos near the screen load; `BASE=<url>` runs it against the live site. A fresh test browser is not signed in, so the script hides the sign-in gate for the panel only.

`node --test tests/cook-store-crash.test.cjs` holds the bounds set after the Oct 18 "Cook -> What can I buy? -> app reset" report: 15 rows per group when the list opens and 40 more per "Show more" tap (never the whole range), no 3D world frames while the panel covers the screen (`html.stp-open`), and nothing of the rows kept after closing. `tests/cook-store-crash-live.cjs` (optional, Playwright) taps Cook -> What can I buy here? (Lidl) -> Show more -> scroll -> X -> Home six times in Chromium 390x844 and WebKit iPhone 13 and fails on a reload, a page error, the sign-in screen, a group over 15 rows, a tap adding over 40, more than 2,600 panel elements, or any WebGL draw under the panel. It is isolated: only GETs to the app's own host pass, every Supabase request, other host and non-GET is aborted, and the session is a local fixture, so it never writes to the real database; `--url https://therealetm.github.io/lowispike/` runs it on the live files. It cannot reproduce an iPhone memory kill; it proves the bounds.

`node --test tests/no-fake-fast.test.cjs` (Oct 19) keeps new accounts honest about fasting: no meal known = no gap (no invented 8 PM start in `lowi_fast_v1`), the first real meal (Gap sheet or Log meal) starts the clock, a running clock is never restarted by Log meal, the old guess is set aside once per device, and genuine starts/history/points are untouched. Browser companion (optional, needs the bug-hunt playtest lib): `node tests/no-fake-fast-live.cjs --view iphone13 --lang de` (also `--url` for the live site).

`node --test tests/fasting-page.test.cjs` (9 Dec 2026) guards the Intermittent fasting page (`fast-door.js`): its model and time choices, goals capped at 16 h, EN/DE/ES strings without "Gap", its wiring (Home bubble, door, tutorial, sw.js), the universal tile buttons and the Scan page CSS/markup.

`node --test tests/cycle-door.test.cjs` (9 Dec 2026) guards the Period page behind the timer bubble (`cycle-door.js`): never for men, which page is in front (her pick, then the women default), EN/DE/ES with the same keys and no fertility, ovulation or hormone words, universal tiles and chips, saves only through `LowiCycle`, no XP, and the wiring (the wrapped `LowiFastDoor`, the bubble face in `spirit.js`, the switch in `fast-door.js`, the PMOS door).

`tests/reviews-clean.test.cjs` (9 Dec 2026) covers the review ask (when it is due, the words in EN/DE/ES, the withdrawn old ask) and the owner's Feedback inbox (the three review lists, delete with a made-up server, the page shell and Back, the voice player). The browser pass for these pages uses made-up data: stub `LOWI_CLOUD_X`, `LOWI_CLOUD.live` and `LowiOwnerAdmin.isOwner`, open with `LowiFeedback.openReviews()`, and bring the ask forward with `LowiReviewAsk._skip(300000)`.

`tests/no-popups-20261209.test.cjs` (9 Dec 2026) pins "every sheet is a page": `LowiR2.sheet` adds `.r2-page` (no grab, X = Back in EN/DE/ES, no backdrop close), Back / Escape step back one page and the parked page keeps its scroll, the classic `#sheet` is a page, `sheet-page.css` is linked before `sheet-style.css` and precached. `tests/sheet-replace.test.cjs` runs the stack in both modes (its older tests with `pageMode: false`).

`tests/no-popups-2-20261209.test.cjs` (9 Dec 2026, LS-NO-POPUPS-2) pins the module overlays as pages: the shared page look in `sheet-page.css`, `page: true` in R2's FOREIGN list (their own close steps back one page), every close relabelled Back (EN/DE/ES), no pull-down on the companion card or the Gap card, `#rsSheet` closing on Escape, every kitchen `.kg-sheet` a page with Escape / phone Back stepping back (`data-back-step` for back-swipe.js), "Your clip" and My day hearing Escape, the Studio's three sheets as pages, and Misty's line in the page's top band. `tests/sheet-replace.test.cjs` runs a module page closing itself (the parent page comes back).

`node --test tests/back-stack.test.cjs` (9 Dec 2026) guards Back = one step: the shared list, a door from a Home bubble stepping back to Home only from its first page, its screen closing itself ending it, the Home button as the round Back's floor, workout Done without the galaxy flight, Scan typing/result steps.

`node --test tests/kitchen-es-coach-voice.test.cjs` (9 Dec 2026 sweep) guards the Spanish names and steps of the Kitchen's week recipes (`faw-core.js`, built from `tools/fakeaway/src`), the recipe names that stayed English in German and Spanish, the Start my day coach lines in the app voice (`tools/app-voice/phrases.cjs` now harvests `coach.js`) and the Kitchen product page order (How many and Into my basket above Share).

- `tests/companion-cam-dual.test.cjs` (9 Dec 2026): both formats from one take (`crops`, `camAsk`, `zoomOut`, `dualOK`), the close-selfie face anchors and her size and corner, the camera page's settings page and review switch in EN/DE/ES, and the Studio's round Back replacing the "‹ Home" pill. Browser check: Chromium with a fake camera (`--use-file-for-fake-video-capture`, 4:3 upright, 16:9 and close-selfie files) at 390x844 and 320x568, reduced motion too; both videos recorded (540x960 and 720x404 from a 720x960 camera). The real iPhone zoom range, the stream's shape when held upright, two recorders' speed and MP4 output still need a phone.
