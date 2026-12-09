# LOWiSPIKE data and event contracts

## Canonical app state

`lowispike.v2` is the canonical local state. Its current shape is initialized by `fresh()` in `index.html`:

```js
{
  v: 2,
  onboarded: false,
  user: {name: "", bday: "", avatar: "", tags: []},
  xp: 0,
  ledger: [],
  streak: {count: 0, best: 0, last: "", days: {}, shields: 1},
  quests: {day: "", done: {}},
  logs: [],
  saved: [],
  trig: [],
  glow: [],
  health: {cycleOn: false, irregular: false, lastPeriod: "", cycleLen: 28, manualPhase: "", weight: ""},
  posts: [],
  reacts: {},
  hidden: [],
  blocked: []
}
```

Runtime modules may add compatible fields such as `herb`, `health.body`, `health.cyc`, daily plan state, or profile preferences. Always default missing fields on read. Never clear unknown fields during a migration.

## XP contract

- `S.xp` is the single total.
- `S.ledger` is the single reward history.
- Any repeatable or asynchronous completion must supply a stable `eventId`.
- `award()` returns `0` if an event ID is already in the ledger.
- The herb derives its stage from `S.xp`; it does not maintain or deduct a second XP total.
- Welcome energy (2026-10-19, `sun-meter.js` `WELCOME`): a new account's energy starts at 100% and eases out over its first 24 h (12 h full, 12 h fade). It is derived only from the ledger entry `eventId: 'herb-first:planted'` (written once by `herb-start.js`), never stored separately; an account with any ledger entry or meal log older than that planting (minus 1 h) never gets it. Do not rename, re-date or delete that entry.
- Only canonical `award(amt, label, el, src, eventId, opts?)` writes XP; `opts.quiet` (2026-10-15) skips only its own toast.
- Mounting, animation replay, notification display, restoring a view, taps (trusted or not), tab switches, opening sheets and navigation award zero. Since 2026-10-15 15:00 (user decision) `xp-tap.js` pays only completed actions that had no reward yet, via `award()` with eventIds: `discover:region-<id>` (5 XP, once ever), `care-sent:<day>:<n>` (5 XP, max 3/day), `fast-edit:<day>:0` (3 XP, max 1/day), and the streak bonus `combo:<day>:<n>`. `LowiTapXPCore.category(entry)` names the category of any ledger entry (src first; Move srcs are always `move`). Old src `tap` entries remain in the ledger and stay minor. Since 2026-10-16 the microbe buddies and the microbe collection are gone: `load()` in index.html removes ledger entries with src `buddy-add` / `buddy-bond:*`, subtracts their XP from S.xp (herb stage never regresses), and deletes S.buddies and S.microbes.

- Stream ride points (2026-12-07, `stream-ride.js` `payRide`, DECISIONS.md): a ride finished to the end pays `clamp(round(score / 200), 1, 10)` XP through `LowiVitalsBridge.awardWith(xp, 'Stream ride · <score>', 'ride', 'ride:<day>:<n>', {score}, true)`, n = 1..3: only the first three rides of a day pay (counted from today's src `ride` entries). A ride left with the X, the autoplay and every tap pay nothing.

An XP ledger entry is:

```js
{ts, day, amt, label, src, eventId?}
```

Do not change the meaning of an existing `src` or `eventId` prefix without migration and replay tests.

Home Move step range (2026-10-23, `move-estimate-core.js`, replay tests in `tests/move-steps.test.cjs`): src `move:est` keeps its meaning (`mq` = quarters 0..4 of today's Move part, read by `sun-meter.js`, `world-health-core.js`, `world-mood-core.js`). New entries are one per day, `eventId: 'move:est:<day>:steps'`, with `lvl` `casual` | `steady` | `epic`, `steps` `lt5k` | `5to10k` | `10kplus` (under 5,000 / 5,000 to 9,999 / 10,000 or more, read off the user's own step counter, never verified), `mq` 4/3, 8/3 or 4 (fractions allowed) and 5 / 11 / 16 XP. Picking another range unawards today's `move:est` entries (the old Oct 17 `move:est:<day>:<n>` guesses included) and awards the new one; the same range again writes nothing. Older days' entries are never touched. A Move-page log (no `mq`) still fills the day and a range adds nothing on top.

## Local storage inventory

| Key | Owner | Contents/lifetime |
|---|---|---|
| `lowispike.v2` | Core | Canonical profile, XP, ledger, streak, quests, logs, saved items, health container, and local social state. |
| `lowi.auth` | Supabase client | Persisted authentication session. Never parse it as app state except for boot gating/migration. |
| `lowi_fast_v1` | Fast modules | Fast start/end/goal and history-related state. The Intermittent fasting page (`fast-door.js`, 9 Dec 2026) reads `last`/`off`/`hist` and writes only `target` (goal 12, 14 or 16 h); start and end go through `LowiFastStop.firstMeal`/`end` and a start fix through `LowiFastEdit.save`. |
| `lowi.timer.front` | `cycle-door.js` (9 Dec 2026) | Which page the Home timer bubble opens: `'cycle'` (Period) or `'fast'` (Intermittent fasting). Set by the switch at the top of both pages. Without it, women (`user.gender === 'f'`) who never used the fasting timer get Period first, everyone else fasting. Ignored for people who chose "man": they always get fasting. Cycle data itself stays in `S.health.cyc` through `LowiCycle` (health is never in the general backup). |
| `lowispike.foryou.v1` | For You | Local feed posts, likes, saved, hidden/reported/blocked, filter, and seed. |
| `lowispike.move.v1` | Move | Sessions, steps, step rewards, goal, equipment, format, duration, audio/safety settings. |
| `lowi.coach.v1` | Start my day coach (`coach.js`, 30 Nov 2026) | profile (goal, age, height, weight, waist, equip, limits, mode, level, agreed, cooldown, hang), tests [{at, floor, balL/balR(+s), sts, steps, bars}], sessions [{at, day, kind, level, dur, items [{id, sets [{reps, w, rating, hold}]}]}], prog {id: {w, target, last, best}}, splitNext A/B, voice, shape {fat, muscle, at}, photos (last 6, small JPEG). This phone only; a finished session is also saved through `MOVE.record` (fmt `coach`) for the week, history and XP. |
| `lowi.coach.lib` | Start my day coach | The last good copy of `coach-library.json` (fetched fresh when online, so the workout content changes without an app update). |
| `lowispike.chat.v1` | Chat | Local/fallback chat state. |
| `lowispike.shelf.v1` | Shelf/Cook | Products, votes, shopping/list state, swipes, shelf XP metadata, reports, and name. |
| `lowispike.r5.v1` | Food swipe | Liked/skipped/never/today state, last result, audio/notification preferences, MBTI. |
| `lowispike.swipe.shared.v1` | Shared food | Community-fed food swipe records cached on the device. |
| `lowi.xptap.v1` | xp-tap.js (retired) | Old per-day tap XP state. Removed on boot since build 20261015-150000; pending tap points are dropped, never paid. |
| `lowi.dex.v1` | Scan/Pokédex | Scan/catch view state and local scan data. |
| `lowi.camok` | Scan | Whether camera access previously succeeded; not permission authority. |
| `lowi.swaflo.prefs` | Swaflo | `{mode: "cook"|"buy", snack: boolean}`. |
| `lowi.swaflo.last-buy` | Swaflo | Last selected Buy product ID. |
| `lowi.recipe-book.<account>` | Recipe Book | Up to 250 normalized saved recipes, scoped to cloud UID or `local`. |
| `lowi.discovery.v1:<scope>` | Discovery | Records, contributions, flags, events, and discovery ledger per UID/phone. |
| `lowi.herb.tamagotchi.v2:<scope>` | Herb UI | Name, star sign/personality overrides, care history, highest/last-seen stage, equipment, and last action. |
| `lowi.health.<uid>` | Health migration/private state | Account-scoped health state on this device. Excluded from general cloud backup. |
| `lowi.appearance` | Appearance | Selected hour, weather look, and mood look. |
| `lowi.weather.v1` | `spirit.js` weather chip | Last Open-Meteo reading `{temp, code, ts, isDay?, sunrise?, sunset?}`; sunrise/sunset are epoch ms for the reading's location. Reused for 30 minutes; the weather sky ignores the condition after 6 hours. Only written when location permission is already granted or the user tapped the chip. |
| `lowi.sky.off` | Weather sky | `'1'` when the user switched the live weather sky off in Appearance; absent means on. |
| `lowi.ride.best.v1` | Stream ride end card (`stream-ride.js` `bestsAdd`, 2026-12-07) | The best finished rides on this phone, best first, at most 5: `[{s: score, d: epoch ms, m: medal 0 bronze .. 3 diamond}]`. Never the ride's time. |
| `lowi.theme` | UI | `dark`, `light`, or `sunrise`. |
| `lowispike.lang` | i18n | `en`, `de`, or `es`. |
| `lowi_sfx` | Audio | `{on, vol}` shared by reward and swipe sound systems. |
| `lowi.g1`, `lowi.g1.go`, `lowi.g1.bn`, `lowi.g1.auto` | Legacy guide/news | Guide progress, destination, seen release news, and automatic behavior. Do not use it for routine companion speech. |
| `lowi.gate`, `lowi.a1.skip`, `lowi.a2hs` | Onboarding/install | Account gate, skipped intro, and dismissed install prompt. |
| `lowi.f2.v1` | Meal continuation | Seen/completed post-fast meal continuation state. |
| `lowi.guides.v1` | Cell guides (`region-pals.js`) | `{v:1, met:{<world id>: firstMeetingMs}, lastBack:<index>, told:{<world id>: [lesson numbers]}, ok:{<world id>: [lesson numbers]}, since:{<world id>: visits}}`: which cell guides you have met on this device (each says hello only the first time), the last welcome-back line (never said twice in a row), which lessons each guide told you, which ones you answered Yes to in its "Remember?" check (never asked again), and later visits since its last question. Device only, not backed up. |
| `lowi-misty-held-bag` | Weak Misty pulled back in at a world's rings (`misty-hunt.js` `heldSay`) | `{left:[<line index>...], last:<index>}`: the shuffle bag of her held-back lines (every line once before any comes back, never the same twice in a row). Device only, not backed up. |
| `lowi.f3.open`, `lowi.f3.paid`, `lowi.f3.morn` | Daily Quest | Expansion, awarded quest IDs/bonus, and compact check-in section state. |
| `lowi.e1` | End of day | Daily close ritual and once-per-day reward state. |
| `lowi.n1`, `lowi.n1.log`, `lowi.n1p` | Reminders/push | In-app reminder settings/log and push subscription/settings snapshot. |
| `lowi.build`, `lowi.upd.failed` | Update system | Seen build and failed-refresh cooldown. |
| `lowi.demobots.t0`, `lowi.demobots.off` | Demo community | Local timing/control for demo members. Never cloud-sync as users. |

Session-only keys include `lowi.herb.voice.v3:<scope>` for non-repeating herb lines, `lowi.upd`/`lowi.updn` for update state, and `r2.welcome` for sign-in welcome behavior. Session keys must not become durable health or reward state.

## IndexedDB inventory

| Database/store | Owner | Purpose |
|---|---|---|
| `lowispike-media` / `videos` | For You media | Local video blobs, capped by the media subsystem. |
| `lowi-discovery-images` / `images` | Discovery | Account-scoped label/draft photos; keys are prefixed by the current scope. |
| `lowi-herb-reminders` / `state` | Herb + service worker | Current reminder configuration and last delivered local day. |

Do not move large media into `localStorage`. Do not expose one account scope's image under another scope.

## Browser event contracts

| Event | Detail | Producer | Consumers/invariant |
|---|---|---|---|
| `lowi:reward` | `{entry, beforeXP, afterXP}` | Canonical `award()` | Herb care mapping/evolution and UI refresh. It fires after state persistence. |
| `lowi:care` | `{kind, id}` | Completion bridges when no XP is awarded | Herb visual care only. `id` must be stable and deduplicated. |
| `lowi:state` | Feature-defined refresh signal | Host/state modules | Herb/body refresh. It must not itself award XP. |
| `lowi:meal-logged` | `{lvl, via, photo, xp, title}` | Meal continuation/logging | Quest/follow-up surfaces. No raw photo bytes in the event. |
| `lowi:layout` | `{lay}` | `LowiLayout` | Responsive modules. It communicates layout state only. |
| `lowi:weather` | The painted reading (`lowi.weather.v1` shape) | `spirit.js` `paintWeather()` | Weather sky repaints at once. Read-only; no XP. |
| `lowi:sky` | `LowiSkyCore.sky()` result `{src, cond, temp, day, phase, lightSrc, wet, stars}` | `weather-sky.js` when the look changes | Optional listeners. Read-only; no XP. |

If a new cross-module event is necessary, document its exact payload here and add a replay/idempotence test.

## Supported global bridges

Many older globals exist, but new external modules should prefer these bounded bridges:

| Global | Contract |
|---|---|
| `LowiR2` | DOM helpers, toast, theme, sheet/open/close, cloud accessor. |
| `LowiHost` | Navigation, canonical reward access, image resize, and app integration. |
| `LowiVitalsBridge` | Read canonical state/profile, initialize herb state, route meal care, and complete deduplicated care actions. |
| `LowiSwafloBridge` | Read the existing recipe catalogue, register adapted recipes, access saved swaps, and save once into core state. |
| `LOWI_CLOUD_X` | Supabase client and normalized auth/live state. |
| `LowiLang` | Current language, translation lookup, and registration. |
| `LowiSFX` | Shared sound preference and event sounds. |
| `LowiHerbTamagotchi` | Open/close/refresh companion, derive current model, render plant, tap/care/evolution controls. |

Do not introduce another global state store when one of these bridges can carry the behavior. Do not call internal renderer functions from a feature when a bridge exists.

## Cloud data used by the client

The client currently references these Supabase resources:

| Resource | Use |
|---|---|
| `profiles` | Public/member profile and care board fields (see below). |
| `user_state` | General per-user backup/restore after private keys are removed. |
| `posts`, `post_likes` | Community posts and likes. |
| `messages`, `reactions` | Community chat and reactions. |
| `swipe_foods` | Shared food swipe submissions. |
| `products`, `product_catches`, `product_reports` | Product catalogue, Pokédex catches, and reports. |
| `app_admins` | Checks administrative access for gated management UI. |
| `vip_messages`, `course_modules`, `mentoring_requests` | No longer used by the client: the Level 7/8/9 unlocks were removed on Oct 17, 2026. Data left in place. |
| `cycle_sync` | Explicit opt-in cycle synchronization, separate from general state. |
| Storage bucket `media` | Community photo/video uploads. |
| Edge function `n1-push` | Saves/removes push subscriptions and reminder snapshots. |

Server authorization depends on Supabase Row Level Security and edge-function validation. Client-side hiding is not authorization. Schema/RLS changes are not present in this repository; confirm the live backend before changing a payload.

### Care board fields on `profiles` (since Oct 17, 2026)

The XP leaderboard and the Bronze / Silver / Gold unlocks (VIP channel, courses and video modules, 1:1 mentoring at Levels 7 to 9, which nobody could reach because levels stop at 6) were removed. The board in Move ranks care instead: the sunbeams Misty got from you, the same daily points as her sun on Today (`sun-meter.js` `model()`, at most 12 a day). `care-board-core.js` (`LowiCareBoard`) holds the math.

No column was added. `xp_week` / `xp_month` carry this week's / this month's sunbeams, and `wk` / `mo` carry `care1:<period>:<full-sun days>` (period `YYYY-MM-DD` for the Monday, `YYYY-MM` for the month). A row whose key is not tagged for the current period counts 0, so builds before the care board (bare-date keys, weekly XP) and new builds never mix numbers. `xp` (all-time XP) and `lv` are unchanged and still drive levels. The client stops writing these four fields until the sun meter has loaded, so an early push never blanks a good row.

The server tables `vip_messages`, `course_modules` and `mentoring_requests` were left untouched; no screen reads or writes them any more.

## Privacy boundaries

- `health` is removed from `lowispike.v2` before general `user_state` backup.
- Body diary data lives under `S.health.body` and remains local through that exclusion.
- Sleep log (Home ring Sleep bubble, home-settings-sleep-v2.js): `S.health.sleepDays = { 'YYYY-MM-DD': { band: 'under6'|'6to7'|'7plus', ts } }`, written only through `LowiVitalsBridge.state()/save()`, 120 days kept, local through the same exclusion. It pays no XP and no sun energy. The shell's earlier fallback key `lowi.sleep.v1` (`good`/`ok`/`short`) is left as it was and is never converted into hours. Document event `lowi:sleep` `{day, band|null, hours|null, value, source}` on every change. Since 9 Dec 2026 the Sleep page (`sleep-door.js`) logs exact hours by hand into the same record: `{ band, hours, ts }` (`hours` 0.5 to 16 in quarter hours, `band` always worked out from them; `LowiHomeSettingsSleepV2.sleep.setHours(hours, day)`, `.get(day)`, `.clear(day)`; `day` is the morning the night ended on). A band tap on Home replaces the entry and drops `hours`. Still one entry per night, no XP. The tracker's recorded nights stay in `lowi.sleep.nights.v1` (this phone only) and are only copied into `sleepDays` when the user taps "Use my recording".
- Cycle sync is off by default and isolated in `cycle_sync`; enabling it must be explicit.
- Camera and notification permissions are requested in context, never on every launch.
- Photos/videos can be large or identifying. Upload only after the user explicitly posts or contributes them.
- Never infer a diagnosis, glucose value, fertility state, or causal health conclusion from these records.

## Migration rules

1. Read old data defensively and add defaults without deleting unknown keys.
2. Never reset `xp`, `ledger`, `streak`, or herb `highestStage` during a UI migration.
3. Preserve stable IDs and event IDs across refresh, retry, offline restore, and cloud replay.
4. Migrate account-scoped keys explicitly when a local user signs in; never merge one UID's private records into another.
5. Test a missing-field state, current state, malformed JSON, blocked storage, and duplicate-event replay.


## Spirit contracts

`LowiVitalsBridge.logMeal({id,t,macros,photo,via})` adds one canonical log with `eventId=meal:<id>`, awards existing 15-XP meal care at most five times daily and returns `{log,xp}`. Retrying returns the original log and zero XP. Editing macros awards zero meal XP. Missing macro values are `null`, never zero. `user.macroGoals` stores optional protein/fiber/sugar goals. Bonus IDs are `macro-goal:<local-day>:<field>` and award 20 XP once; sugar needs explicit day completion and sugar values for every logged meal.

Water retains `lowi_fast_v1.water` and adds stable `waterEvents`; the existing ledger awards 2 XP at most eight times daily. A replay does not increment glasses. Photos and unknown state fields are retained if storage fails; saves report failure instead of clearing images. Meal events add `{id,title,macros,xp,via,photo}`; `photo` is a boolean in events, not bytes. Spirit core merges remote and local feed IDs without discarding fallback media. No backend post deletion or storage migration is performed.

## Sign-in handoff (Safari -> Home Screen app), since 20261014-232000

- Table `public.auth_handoff(code_hash text pk, user_id uuid -> auth.users on delete cascade, created_at, expires_at, used_at)`. RLS on, no policies, no grants to anon/authenticated: only the `auth-handoff` edge function (service role) touches it. Rows older than a day are deleted on issue.
- Edge function `auth-handoff` (verify_jwt off, checks the bearer itself; CORS: therealetm.github.io + localhost): `issue` (account bearer) -> `{code, expires_in:1800}`, retires that user's older open codes, max 30/hour; `redeem {code}` -> `{token_hash}` (atomic single use, expiry checked) for `auth.verifyOtp({token_hash, type:"magiclink"})`; `revoke` (bearer) retires open codes.
- Client: `window.LowiHandoff` (script `#hofjs`). Clipboard text `... LOWI-XXXX-XXXX-XXXX`. CacheStorage `lowi-handoff` / `./__lowi_handoff__` holds `{c, exp}`; sw.js keeps that cache across updates. Nothing goes into URLs, the manifest or logs.


## World-first Home
Home reads canonical XP, companion and fasting state through the existing bridges. `lowi.aura` stores the selected XP-unlocked aura; invalid or locked values fall back to the default. Opening sheets, zooming and navigating do not award XP. Existing fasting-start editing and persistence are unchanged.
## Community chat (pending integration, 2026-10-15)

- `lowi.community.draft.v1:<auth uid>`: `{draft:{text,reply,retryId?},outbox:[{id,uid,by,t,ts,re,status,rx}]}`. Stable IDs survive reload/ambiguous responses; pending records reopen as unconfirmed. No automatic resends or general cloud backup. Newer text is not overwritten by a failed older send.
- `lowi.community.prefs.v1:<auth uid>`: quiet-hour controls (default 22–08, device clock), `readAt`, and `blocks` keyed by blocked UID (`blocked,name,dirty`). Dirty block/unblock operations override a stale account snapshot and retry on reconnect. Device-only persistence is named if sync is unavailable.
- `lowi.community.cache.v1:<auth uid>`: recent shared messages only, no birthday/health/profile fields. Signed-out/other-account drafts are never merged. Existing `lowispike.chat.v1` remains a legacy bridge/cache; it is not the draft/outbox store and never seeds a real room.
- `window.LowiCommunityHost`: bounded read/write adapter for the existing cloud arrays/client, own safe identity, existing bubble rendering, sheets and activation. `window.LowiCommunity`: idempotent UI/messaging entrypoints; owns no XP or health state.
- Document event `lowi:chat`: `{type,id}` where type is `auth`, `ready`, `reconnect`, `status`, `message`, `reaction` or `delete`; ID is a message ID where relevant. No health, birthday or credentials in events. Replays reconcile by ID, without another channel/listener.
- Unapplied optional tables: `community_identities` (explicitly shared personality/sign, never birthday/health), `community_blocks` (private account list), `community_reports` (reason/message ID, own acknowledged reports). Existing `messages`/`reactions` use the original shared-room contracts. Actual RLS/realtime/schema remain unverified. `supabase/proposals/community_chat_20261015.sql` is a review proposal, not a completed backend deployment.
- Future legacy public profile writes clear birthday/type/sign; the private local profile is unchanged. Older published records and old clients require server-side privacy remediation before acceptance. See `COMMUNITY_CHAT.md`.

## Shopping rhythm (`lowispike.shopplan.v1`, Oct 17 2026)

`{v:1, every: int 1..60 | null, days: int[0..6] (0 = Sunday), store: string <= 60, updated: ms, skipped: bool}`. Written only by `LowiShopPlan.set` (shop-plan.js) after normalisation by `LowiShopPlanCore.normalize`. `every` is only what the person typed; `null` means not set. Event `lowi:shopplan` fires after each save. `LowiShopPlanCore.dueState(plan, lastCheckInMs, nowMs)` returns `unset | fresh | due | grace | lapsed`; it never records check-ins itself. Included in the cloud backup through the `lowispike.` prefix.

## Store ranges (`data/shop/<range>.json`, Oct 17-18 2026)

`{chain, name, country, source, sourceUrl, scope, note, built, count, cols:[n,b,k,c,s,f,p,fat,kcal,u,q,g,im], rows:[[...]], images:{source, base, withPhoto, built, note?}}`. Built by `tools/shop-data/build.py`, then `tools/shop-data/add-images.py` fills `im`: the Open Food Facts front photo for barcode `g`, stored without `https://images.openfoodfacts.org/images/products/` and `.200.jpg` (only the file part when the folder is the usual 3/3/3 barcode split). `LowiStorePicksCore.photo(p, 200|400)` turns it back into the exact URL OFF returned and accepts nothing else; `link(p, data)` gives the OFF product page; `explain(r)` gives the numbers behind Best/Good. Ranges are chain-wide catalogue tags, never one shop's stock. Store-picks state `lowi.storePicks.v1` is unchanged.

## Meal slot (Oct 19, 2026, Log meal: Breakfast / Lunch / Dinner / Snacks)
- `S.logs[i].slot`: optional, one of `"breakfast" | "lunch" | "dinner" | "snack"`. Missing = unknown (older logs, plan meals, other entry points).
- Set by `LowiVitalsBridge.logMeal()` from `data.slot`, else from `window.LowiMealSlot` (`{slot, at}`, set when the user picks a slot in Log meal; valid for 10 minutes so the Scan and Snap flows log into it).
- `mealDup()`: the same food in a different slot today is not a duplicate; a log without a slot matches any slot.
- `lowi:meal-logged` event detail carries `slot` ("" when none).
- Words taught to the companion (9 Dec 2026, `jelly-talk.js`): `localStorage["lowi.jelly.words"]` = `[{w, n, t}]` (the word as typed and cleaned to letters, digits, spaces, apostrophe and hyphen, at most 24 characters; times taught; when), at most 40. `localStorage["lowi.jelly.taught"]` counted the first three teachings (the old "Tap to teach a word" line; still written by `LowiJellyTalk.teach`, no longer read). Since 10 Dec 2026 the field takes a whole line ("Say something", at most 60 characters): the line itself is never stored, she keeps one new word from it in `lowi.jelly.words`, and `localStorage["lowi.jelly.said"]` counts your first three lines (the "Tap to talk" line). Device only, never uploaded, not in the cloud backup.
- Her things at Home (10 Dec 2026, `jelly-things.js`): `localStorage["lowi.things.v1"]` = `{ v: 1, got: { pearl: "YYYY-MM-DD" }, met: { pearl: 1 }, n: { pearl: 12 } }` (the day a thing came, that she has found it, how often she fetched it). Only the ids in `IDS` are kept; anything else in the value is dropped on read. Device only, never uploaded, not in the cloud backup, no XP. Since the music shell (10 Dec 2026) `got`, `met` and `n` may also hold `shell`; unknown ids are dropped on read. The module reads `LowiSun.live().raw` (the day's sun) to know that something healthy was done today and writes nothing there.
- Your garden at Home (9 Dec 2026, `jelly-garden.js`): `localStorage["lowi.garden.v1"]` = `{ v: 1, plants: [{ id: "p1", k: "flower"|"fern"|"moss"|"coral", x, z (metres on the ground from where you sit, z < 0 ahead), g (growth steps), at, last, hb ("YYYY-MM-DD": planted, growth last counted, last healthy step), s (the stage she has seen, -1 = not yet) }], bag: { flower, fern, moss, coral }, flies (0-6), own: ["water:rose", ...], on: { water, stone, leaf } (a drop name you own or ""), spent (sunbeams spent), bank: { base, days: { "YYYY-MM-DD": sunbeams }, cut }, n (next plant number) }`. At most 24 plants; anything odd is cleaned on read (`parse`). Sunbeams are recounted from the XP ledger (`LowiVitalsBridge.state().ledger` through `LowiSun.model()`), read only: nothing is written to the ledger or to `S.xp`. Days older than 45 are added into `base` once. Device only, never uploaded, not in the cloud backup.
- Companion camera (9 Dec 2026, `companion-cam.js`): `lowi.ccam.on` ('0' = she is off in the camera; anything else on; the Spoken camera shows her only when it is '1', i.e. turned on by hand), `lowi.ccam.sign` ('1' = the sign label shows), `lowi.ccam.hint` ('1' = the first-time hint was shown). `lowi.ccam.listen` ('0' = she does not listen; default on where the browser has speech recognition). What was said is kept only in memory with the take (`{ms, text, to: 'camera'|'other'}`), shown under the video and copied on request. Reads (never writes) `lowispike.v2` (xp, logs ts for care, user.bday) and `lowispike.companion.v1` (bday, name). The video stays in memory on the phone until Save or Share; nothing is uploaded.
- `lowi.portrait.v1` (9 Dec 2026, `companion-portrait.js`): `{v:1, sig, k:{"form:sign": dataURL}, o:[keys oldest first]}`, small pictures of the 3D companion body per form and star sign, at most 12; `sig` changes when `cell-jelly-3d.js` changes and empties the cache. Device only, no personal data.
- Film her (10 Dec 2026, `jelly-film.js`): stores nothing and sends nothing. The clip is a Blob in memory (object URL revoked when the sheet closes); the file leaves the app only through the phone's share sheet or a download the person starts. No microphone.
- Play without hands (9 Dec 2026, `ride-hands-free.js`): `localStorage["lowi.handsfree.v1"]` = `{ mode: "head" | "eyes" | "hand" | "finger", sens: 1..5 }`, nothing else (never that the camera was on, never the lock-in: it lives in memory for the session only). Camera pictures are read on the phone by the vendored MediaPipe model and dropped; nothing is sent or stored, no XP. Not under the `lowispike.` prefix, so not in the cloud backup. `LowiStreamRide.steer({x: -1..1, go: bool, slow: bool} | null)` is the only way it reaches the ride.
- Letters on stone (9 Dec 2026, `stone-letters.js`, `mail/`, `supabase/tx/stone_letters_20261209.sql`, edge function `stone-letter`): `public.letter_boxes` (`uid`, `handle` unique `^[a-z0-9][a-z0-9-]{2,30}[a-z0-9]$`, `name` the companion's name, `ca`/`cb` two colours, `open`), read own only, written by `stone_letter_box(name, ca, cb)` / `stone_letter_box_open(open)`. `public.stone_letters` (`id, to_uid, from_uid` (null = anonymous), `from_name` ≤ 30, `to_name` ≤ 40, `body` 1-500 / 12 lines, `via` app|web, `tier` 0-4, `sent_at, arrive_at` (server: now + 1/8/24/72/168 h by the sender's level), `state` new|kept|hidden, `x, z` (metres on her ground, ±15; since 9 Dec 2026 a stone kept under a tree is stored packed by `stone-carve.js` `pack`: |x| ≥ 11 marks it, `unpack` gives the tree spot back), `read_at, reported_at, boost_sun, boost_credits, ip_hash` (salted SHA-256, never readable by members)). Members read only letters TO them that have arrived; every write is a function: `stone_letter_send(to, body, name, to_name)`, `stone_letters_sent()`, `stone_letter_boost(id, 'sun'|'credit')`, `stone_letter_keep(id, x, z)`, `stone_letter_hide(id)`, `stone_letter_block(id, report)`; `stone_letter_web` and `stone_letter_box_public` are for the edge function only. `public.stone_letter_blocks` (owner, blocked_uid or blocked_hash). Phone: `localStorage["lowi.stones.seen"]` (ids already announced / already fallen in) (`["lowi.stones.spots"]` is no longer used since 9 Dec 2026: the script stone and new stones lie on the left bank, `stone-carve.js` `mailSpot`). Answers `{ok, ...}` or `{error: empty|long|lines|link|number|words|name|limit|full|blocked|closed|who|self|signin|sun|credits|fastest|bad|busy}`.
- Race a friend (9 Dec 2026, `ride-race.js`): `localStorage["lowi.ride.races.v1:<uid or anon>"]` = up to 20 races of the last 14 days `[{ id: "seed.minutes.uid", seed, at (ms), with: { uid, name }, st: "sent" | "asked" | "on" | "no", mine, theirs: { score, st, time } | null, told, t, sid?, ans? }]` (`sid` = the race's `public.ride_races` id, `ans` = "yes" | "no", an answer the server has not taken yet). A race note is an ordinary `public.world_notes` row (280 characters): a plain sentence plus `https://therealetm.github.io/lowispike/?race=<code>`, code `i` invite, `a` I'm in, `n` not now, `r` a result (score, stars, time), `l` a link with a score to beat (no account, shared by the phone's share sheet or copied). `?race=open` opens the race page. Race notes pay no care points and no XP. `public.ride_races` (`supabase/proposals/ride_races_20261209.sql`) is live since 9 Dec 2026 and used by the app since the same day (beside the notes, which stay for older phones; a refused or missing table leaves the notes working alone): the invitation inserts `{id (crypto.randomUUID), to_uid, seed, starts_at}`; the phone reads its races of the last 14 days (40 rows at most) when the page opens, 10 s after start, every 2 minutes while in view and on return, lays them over its list (`LowiRideRaceCore.merge`: a race from another phone of the account shows too) and sends what it still owes (`owe`: a pending answer, a result inside its 48 h). People may read their own races, insert an invitation (`id, from_uid, to_uid, seed, starts_at` only), answer with `ride_race_answer(id, yes)` and write their own result once with `ride_race_result(id, score, stars, time)`.
- Snacks to buy: `localStorage["lowi.snackBuy.v1"]` = `[{id, n, at, got}]` (got = 0 while still to buy, else the time it was ticked). Device only.

## posts.meta.ai (25 Nov 2026)
Written by lowi-ai `fyfill` (service role) the first time anyone taps ✨ Words on a For You TikTok/YouTube post: `{transcript, onscreen, sum, video, t}` (transcript/onscreen in the video's language, `sum` 2–4 English sentences, `video` false when only the caption could be read). Read by fy-ai.js (shows it) and by lowi-ai `ask` (anonymous community notes for the companion, with public-room chat meals: `messages.meal` where `room = 'all'`, dish and verdict only).

## Studio: Clip, Spoken and the chat on this phone (10 Dec 2026)

- `localStorage['lowi.vm.v1']` (Clip, this phone only): `{sel, pl, lang, sess, cuts, used, pref, title}`. `pl` is what the texts learn from: `''` = the account's ⭐ Inspo, a playlist id, or `'*'` = the whole Swipe file (10 Dec 2026). `cuts[rollId]` are that B-roll's parts `{start, end, sec, style, text, x, y, size, look, …}`; a B-roll kept whole is one part from 0 to its end (at most 120 s), a custom cut has parts of 3 to 60 s. Old stored cuts stay valid.
- 9 Dec 2026 (one profile): `lowi.vm.v1` also keeps `len`, the part length (5, 6, 7, 8 or 10 s; anything else reads as 5). The account record keeps `vmTpl`, where the next New texts start in the list of examples (it goes round). A spoken text started from a part keeps the rest of the text as `notes` (bullets, at most 2000 characters). `studio-ai` `captions` may carry `mode: "remix"` with `clips[i].like` (1-based number of its example) and examples holding only `screen`; the server ignores them until LS-STUDIO-REMIX-SERVER is deployed.
- The account's `spPl` (Spoken, in the Studio's own account record) takes the same three kinds of value; `'*'` is not a playlist that went missing.
- The account's `spPos` `{x, y, s}` (Spoken): the place and size of all texts on screen, as parts of the 9:16 frame (`x` the centre, `y` the top line, `s` the size at a 390-wide frame, 12 to 40). Since 10 Dec 2026 `x` is where the text should be, not always where it is: each text is drawn at the nearest `x` that keeps its widest line between 0.095 and 0.905 of the width (`xIn` in `studio/spoken.js`). A take keeps the `spPos` it was recorded with. Old values (0.42 to 0.58) stay valid.
- `localStorage['lowi.studio.chat.remote']`: `'0'` = the remote under the chat is folded away, anything else = open. This phone only.
- The chat keeps no history and sends nothing to the server. Its Undo lives in memory until the next ask or a reload.
- `localStorage['lowi.studio.own']`: `'1'` once the server said this person is the owner (`is_app_owner`), removed when it says no. Only makes the owner's Agent file tab show at once on the next visit; it grants nothing (the server answers the Agent file to the owner alone). This phone only.
- `localStorage['lowi.door.return']` (`{u, at}`, written by `studio/member.js` when "Sign in or register" is tapped, kept 15 minutes): read by `door-return.js` (goes back to `u`, pages inside `studio/` on this site only) and, since 10 Dec 2026, by the app's sign-in screen (`fromStudio()` in `index.html`), which then opens on the account form instead of the start screen.
- What the chat adds to the Studio AI requests (no new action, no new field): the `bio` of `captions` and `spoken` may start with "TODAY'S REQUEST, in my own words …" or "TODAY'S JOB … remix ONE text … <<< the pasted text >>>", cut to the 3000 characters the server takes; `lang` is the language of a pasted text for a remix; `clips[].sec` stays within 3 to 60 (a whole part longer than 21 s asks for a 13 s text).

## Studio membership and the payment lock (3 Dec and 10 Dec 2026)

- A member is: `app_metadata.lowi_member_grant = true` (the owner let them in), or `app_metadata.lowi_member_until` in the future (paid; written by the `member` function from Stripe), or the owner (`public.app_admins`), or, while the payment lock is off, every signed-in person whose session is not a guest session (`is_anonymous`).
- `public.studio_settings` (`id` 'main', `open` boolean, `updated_at`): the payment lock. No direct access for anyone; `studio_open()` (everyone) reads it, `studio_open_set(p_open)` (owner only, checked in the database) writes it.
- `public.is_studio_member()` decides by the session token (row level security on `studio_config` and `studio_cards_full`, `knowledge`, `knowledge-voice`). `public.studio_member_uid(uuid)` decides by id, fresh from the account (service role only: `studio-ai`, `ai_credit_take`).
- `public.ai_take(subject, feature, user_max, global_max)` only counts and limits: per subject and feature a day, and for the whole app `global_max` a day in three steps read from the subject by `public.ai_tier(subject)` (service role only): 0 = a guest session, an `ip:...` subject or anything that is not a person's id, stops at three quarters of `global_max`; 1 = a person with an account, stops at `global_max`; 2 = pays or was let in by the owner, goes on to `global_max` plus 60 for every paying member (`studio_paid_count()`). It never decides membership.
- Edge function `member` (POST, bearer token): `status` -> `{member, owner, cents, refresh, open, anon}`; `checkout` -> `{url}` (refused for guest sessions); owner only: `users`, `grant` `{uid, on}`, `price` `{euros}` (1 to 1000), `lock` `{open}` -> `{ok, open}`.
- 9 Dec 2026 (one writer): `studio-ai` `captions` and `spoken` read `brief` (the creator, at most 6000 characters), `pocket`, `onePov`, `taste` (liked texts, at most 12), `avoid` (at most 40, one line each), `say` (today's ask), `paste` (a text to remix) and `examples`; an older phone's `bio` still works (its batch rules are removed). `mode`/`like` are ignored. Answer `{texts, model}`. `selftest` (header `x-tick` = `tx_cfg.tick`, else 403) compares the old and new writer on synthetic data. `knowledge` answers carry `model`; its selftest adds `general` (numbers only).
- Edge function `studio-ai`: `captions`, `spoken`, `transcribe`, `edit`, `words` answer 401 `sign_in` when signed out and 403 `members_only` when signed in without membership (the page then opens the member sheet); `translate` and `profile` are counted by IP for everyone; `fill` is the owner's.

## Reviews and the review ask (9 Dec 2026)

- `lowi.review.v3` (this phone): the state of the review ask, `{ shown, later, never, done }` as times. `lowi.review.v2` is only read to know whether the review XP was paid before. `lowi.review.draft3` plus IndexedDB `lowi-review` hold an unsent review (stars, words, voice note). `lowi.review.draft` (the old ask's draft) is removed on load.
- `lowi.review.marks` (the owner's phone): `{ <account id>: { at, del } }`, what the owner rejected or deleted and when, so a review changed afterwards waits again and a deleted one never comes back; `_files` lists voice files still to remove.
- `public.app_reviews`: one row per person. The owner reads all through `app_reviews_inbox()`, approves and hides by update, and deletes rows once `supabase/proposals/app_reviews_delete_20261209.sql` has run. Voice notes are public files `media/<account id>/review-<time>.<ext>`.
