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
| `S.health.cyc.days[day].pe` | `cycle-widget.js` / `cycle-food-core.js` (20 Dec 2026) | `1` on the local day she tapped "Period ended" in the cycle widget ("Still on my period" removes it). With it the estimated period days of that cycle are over (the widget's phase reads "After your period"), and the days from the start to the day before that had no entry are saved as `p: 'light'`, so the next estimate learns her real period length. Lives in the existing cycle store, so it stays on the phone, goes only into the opt-in cycle sync like every other cycle day, and "Delete all cycle data" erases it. No new store. |
| `lowi.redesign.start` | `community-feed.js` start-tab block (12 Dec 2026) | `'community'` (default) or `'misty'`: which tab the app opens on under the redesign. Pet posts are ordinary Community messages whose caption starts with 🐾; Save recipe writes a `post:<message id>` recipe through `LowiBook.add` into the cookbook's own key. No new tables. Talk bar contract: in a mode other than 'misty' (`LowiTalkBar.setMode`) redesign-p2.js hands every send to the mode's `send` (also an empty one) and keeps dictation as a draft in the field; the public and private drafts are kept apart by community-feed.js. |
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
| `lowi.gate`, `lowi.a1.skip`, `lowi.a2hs` | Onboarding/install | Account gate, skipped intro, and dismissed install prompt. `lowi.gate`: "done" (an account), "try" (13 Dec 2026: trying the app without an account; the sign-in screen stays away), "skip" (the same, from before 10 Oct 2026). |
| `lowi.acask.v1` | `account-ask.js` (13 Dec 2026) | This phone only: `{ since, day, n, r }` = the first day it was seen trying the app, r = finished ride rounds as a guest (every second one asks), the last day the account was asked, how often. |
| `lowi.store.got` (sessionStorage) | `store-page.js` → `herb-start.js` (13 Dec 2026) | Open was tapped on the store page: the start opens once on the name step. |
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
| `lowi-studio-cam` / `kv` | Studio camera (`studio/cam.js`) | The photo and B-roll trays and the one in use (keys `tray.photo`, `tray.broll`, `sel.photo`, `sel.broll`; the first pass's `still`). This phone only. |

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
| `lowi:scan-verdict` | `{verdict: 'ok'\|'better'\|'spike', src?}` | Scanners with a verdict (`shop-scan.js`; `cam-sheet.js` with `src:'cam-sheet'` after a photo read and again after each correction or check again, 14 Dec 2026) | The companion's reaction and line (`companion.js`, `redesign-p2.js`) and the account ask's first-action check. Never pays XP; logging stays `lowi:meal-logged`. |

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

(27 Dec 2026: water is no longer written at all, see "Water and the fasting score" at the end of this file; what follows describes the stored shape, which stays.) Water retains `lowi_fast_v1.water` and adds stable `waterEvents`; the existing ledger awards 2 XP at most eight times daily. A replay does not increment glasses. Photos and unknown state fields are retained if storage fails; saves report failure instead of clearing images. Meal events add `{id,title,macros,xp,via,photo}`; `photo` is a boolean in events, not bytes. Spirit core merges remote and local feed IDs without discarding fallback media. No backend post deletion or storage migration is performed.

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
- Gifts for your cave (15 Dec 2026, `cave-gifts.js`): `localStorage["lowispike.cave.gifts.v1"]` = `{ v: 1, bag: { tree, snowman, star, lantern, bauble, gift } (how many of each you hold, 0 to 99; a kind with none is left out), placed: [{ id: "g1", k: one of the six kinds, x, z (metres on the ground of her home from where you sit, z < 0 ahead, the garden's own measure) }] (at most 24), n (the last id given, never reused), got (gifts ever opened), day ("YYYY-MM-DD": the last day a white bubble came up in the ride; the first ride of a new day always has one) }`. Written by `LowiCaveGifts.open(seed, i)` (the ride: a gift flown into), `.reached()` and the decorate bar at Home; cleaned on every read (`parse`: unknown kinds, broken places and doubled ids are dropped). A `lowispike.*` key, so it is in the general account backup (`user_state`) and comes back on another device. No XP, no ledger entry, nothing sold. Window event `lowi:cave-gifts` `{ bag, placed }` after each save.
- Companion camera (9 Dec 2026, `companion-cam.js`): `lowi.ccam.on` ('0' = she is off in the camera; anything else on; the Spoken camera shows her only when it is '1', i.e. turned on by hand), `lowi.ccam.sign` ('1' = the sign label shows), `lowi.ccam.hint` ('1' = the first-time hint was shown). `lowi.ccam.listen` ('0' = she does not listen; default on where the browser has speech recognition). What was said is kept only in memory with the take (`{ms, text, to: 'camera'|'other'}`), shown under the video and copied on request. Reads (never writes) `lowispike.v2` (xp, logs ts for care, user.bday) and `lowispike.companion.v1` (bday, name). The video stays in memory on the phone until Save or Share; nothing is uploaded.
- `lowi.portrait.v1` (9 Dec 2026, `companion-portrait.js`): `{v:1, sig, k:{"form:sign": dataURL}, o:[keys oldest first]}`, small pictures of the 3D companion body per form and star sign, at most 12; `sig` changes when `cell-jelly-3d.js` changes and empties the cache. Device only, no personal data.
- Film her (10 Dec 2026, `jelly-film.js`): stores nothing and sends nothing. The clip is a Blob in memory (object URL revoked when the sheet closes); the file leaves the app only through the phone's share sheet or a download the person starts. No microphone.
- Play without hands (9 Dec 2026, `ride-hands-free.js`): `localStorage["lowi.handsfree.v1"]` = `{ mode: "head" | "eyes" | "hand" | "finger" | "treadmill", sens: 1..5 }`, nothing else (never that the camera was on, never the lock-in: it lives in memory for the session only). Camera pictures are read on the phone by the vendored MediaPipe model and dropped; nothing is sent or stored, no XP. Not under the `lowispike.` prefix, so not in the cloud backup. `LowiStreamRide.steer({x: -1..1, go: bool, slow: bool} | null)` is the only way it reaches the ride, and since 15 Dec 2026 (Treadmill) also `LowiStreamRide.pace({v: 0..1} | null)` (your pace: her speed, 6 to 95, and how fast she swims) and `LowiStreamRide.shield(bool)` (weights up: red cells bounce off); each lets go after 0.6 s without a call and is ignored during autoplay. Pace and shield are never stored and pay no XP.
- Letters on stone (9 Dec 2026, `stone-letters.js`, `mail/`, `supabase/tx/stone_letters_20261209.sql`, edge function `stone-letter`): `public.letter_boxes` (`uid`, `handle` unique `^[a-z0-9][a-z0-9-]{2,30}[a-z0-9]$`, `name` the companion's name, `ca`/`cb` two colours, `open`), read own only, written by `stone_letter_box(name, ca, cb)` / `stone_letter_box_open(open)`. `public.stone_letters` (`id, to_uid, from_uid` (null = anonymous), `from_name` ≤ 30, `to_name` ≤ 40, `body` 1-500 / 12 lines, `via` app|web, `tier` 0-4, `sent_at, arrive_at` (server: now + 1/8/24/72/168 h by the sender's level), `state` new|kept|hidden, `x, z` (metres on her ground, ±15; since 9 Dec 2026 a letter kept at a tree is stored packed by `stone-carve.js` `pack`: |x| ≥ 11 marks it, `unpack` gives the tree spot back; since 15 Dec 2026 that tree's bark is where the letter is carved, `pageAt(x, z)`, and an old ground place goes to the bark in its direction; the server is unchanged), `read_at, reported_at, boost_sun, boost_credits, ip_hash` (salted SHA-256, never readable by members)). Members read only letters TO them that have arrived; every write is a function: `stone_letter_send(to, body, name, to_name)`, `stone_letters_sent()`, `stone_letter_boost(id, 'sun'|'credit')`, `stone_letter_keep(id, x, z)`, `stone_letter_hide(id)`, `stone_letter_block(id, report)`; `stone_letter_web` and `stone_letter_box_public` are for the edge function only. `public.stone_letter_blocks` (owner, blocked_uid or blocked_hash). Phone: `localStorage["lowi.stones.seen"]` (ids already announced / already fallen in) (`["lowi.stones.spots"]` is no longer used since 9 Dec 2026: the script stone and new stones lie on the left bank, `stone-carve.js` `mailSpot`). Answers `{ok, ...}` or `{error: empty|long|lines|link|number|words|name|limit|full|blocked|closed|who|self|signin|sun|credits|fastest|bad|busy}`.
- Race a friend (9 Dec 2026, `ride-race.js`): `localStorage["lowi.ride.races.v1:<uid or anon>"]` = up to 20 races of the last 14 days `[{ id: "seed.minutes.uid", seed, at (ms), with: { uid, name }, st: "sent" | "asked" | "on" | "no", mine, theirs: { score, st, time } | null, told, t, sid?, ans? }]` (`sid` = the race's `public.ride_races` id, `ans` = "yes" | "no", an answer the server has not taken yet). A race note is an ordinary `public.world_notes` row (280 characters): a plain sentence plus `https://therealetm.github.io/lowispike/?race=<code>`, code `i` invite, `a` I'm in, `n` not now, `r` a result (score, stars, time), `l` a link with a score to beat (no account, shared by the phone's share sheet or copied). `?race=open` opens the race page. Race notes pay no care points and no XP. `public.ride_races` (`supabase/proposals/ride_races_20261209.sql`) is live since 9 Dec 2026 and used by the app since the same day (beside the notes, which stay for older phones; a refused or missing table leaves the notes working alone): the invitation inserts `{id (crypto.randomUUID), to_uid, seed, starts_at}`; the phone reads its races of the last 14 days (40 rows at most) when the page opens, 10 s after start, every 2 minutes while in view and on return, lays them over its list (`LowiRideRaceCore.merge`: a race from another phone of the account shows too) and sends what it still owes (`owe`: a pending answer, a result inside its 48 h). People may read their own races, insert an invitation (`id, from_uid, to_uid, seed, starts_at` only), answer with `ride_race_answer(id, yes)` and write their own result once with `ride_race_result(id, score, stars, time)`.
- The ride's board for everyone (21 Dec 2026, `ride-board.js`): `public.ride_bests` (`uid` primary key, `name`, `score` 0 to 10,000,000, `stars`, `secs`, `at`): signed-in members read it, nobody writes it directly; `ride_best_put(p_score, p_stars, p_time, p_name)` raises only the caller's own row and returns their best. `localStorage["lowi.ride.best.sent.v1:<uid>"]` = the best this phone already sent. `localStorage["lowi.ride.asks.v1:<uid>"]` (`ride-race.js`) = which race cards were answered or put off.
- Snacks to buy: `localStorage["lowi.snackBuy.v1"]` = `[{id, n, at, got}]` (got = 0 while still to buy, else the time it was ticked). Device only.

## posts.meta.ai (25 Nov 2026)
Written by lowi-ai `fyfill` (service role) the first time anyone taps ✨ Words on a For You TikTok/YouTube post: `{transcript, onscreen, sum, video, t}` (transcript/onscreen in the video's language, `sum` 2–4 English sentences, `video` false when only the caption could be read). Read by fy-ai.js (shows it) and by lowi-ai `ask` (anonymous community notes for the companion, with public-room chat meals: `messages.meal` where `room = 'all'`, dish and verdict only).

## Studio: Clip, Spoken and the chat on this phone (10 Dec 2026)

- `localStorage['lowi.vm.v1']` (Clip, this phone only): `{sel, pl, lang, sess, cuts, used, pref, title}`. `pl` is what the texts learn from: `''` = the account's ⭐ Inspo, a playlist id, or `'*'` = the whole Swipe file (10 Dec 2026). `cuts[rollId]` are that B-roll's parts `{start, end, sec, style, text, x, y, size, look, …}`; a B-roll kept whole is one part from 0 to its end (at most 120 s), a custom cut has parts of 3 to 60 s. Old stored cuts stay valid.
- 9 Dec 2026 (one profile): `lowi.vm.v1` also keeps `len`, the part length (5, 6, 7, 8 or 10 s; anything else reads as 5). The account record keeps `vmTpl`, where the next New texts start in the list of examples (it goes round). A spoken text started from a part keeps the rest of the text as `notes` (bullets, at most 2000 characters). `studio-ai` `captions` may carry `mode: "remix"` with `clips[i].like` (1-based number of its example) and examples holding only `screen`; the server ignores them until LS-STUDIO-REMIX-SERVER is deployed.
- The account's `spPl` (Spoken, in the Studio's own account record) takes the same three kinds of value; `'*'` is not a playlist that went missing.
- The account's `spPos` `{x, y, s}` (Spoken): the place and size of all texts on screen, as parts of the 9:16 frame (`x` the centre, `y` the top line, `s` the size at a 390-wide frame, 12 to 40). Since 10 Dec 2026 `x` is where the text should be, not always where it is: each text is drawn at the nearest `x` that keeps its widest line between 0.095 and 0.905 of the width (`xIn` in `studio/spoken.js`). A take keeps the `spPos` it was recorded with. Old values (0.42 to 0.58) stay valid.
- `localStorage['lowi.studio.chat.remote']`: `'0'` = the remote under the chat is folded away, anything else = open. This phone only.
- `localStorage['lowi.studio.cam.v1']` (10 Dec 2026, `studio/cam.js`): the camera's state on this phone: `{mode: 'photo'|'broll'|'talk', text, look: 'classic'|'bold'|'neon'|'type', color: '#rrggbb', dual: bool, face: 'user'|'environment', stk: {on, x, y, s}, hy, cut: {pauses, fillers, repeats}, q: {user, environment}, wideSeen}` (`x`, `y` as parts of the 9:16 frame, `s` 0.4 to 2.6; since 12 Dec 2026: `hy` 0..1 = where the wide YouTube band sits in the upright picture, default 0.4; `cut` = the three auto-edit switches, all true by default; `q` = the picture size per camera, `'auto'` | `'hd'` | `'max'`; `wideSeen` = how often the Dual hint was shown, at most 2). Takes, clips and pictures are never stored: they live in memory until saved or shared. A take in memory is the camera's own file (4:3, nothing drawn in); a layer's track (`studio/cam-layers.js`) is plain JSON beside it and is never stored either. `localStorage['lowi.redesign.studioCam']`: `'0'` = the old Studio screen, anything else = the camera. Since 13 Dec 2026: `wide` (bool, the back camera's widest lens, default true) and `dual13` (Dual switched on once for everyone); `stk`, `hy` and `cut` stay in the object but nothing uses them. IndexedDB `lowi-studio-cam` (version 1, store `kv`): key `still` = the picture picked in PHOTO (a Blob), kept on this phone until another is picked; it reads the Spoken thumbnail (`lowi-spoken` / `thumb`, the account's `spThumbSel`) when nothing was picked here. Since the trays (13 Dec 2026): `tray.photo` (at most 12) and `tray.broll` (at most 8) = arrays of `{id, blob, thumb}` (`thumb` a 96 x 170 JPEG data URL, made once), newest first; a clip over 500 MB stays in memory only; `sel.photo` / `sel.broll` = the id in use (`''` = the live camera). `still` is only read once to fill an empty photo tray, then the Spoken thumbnail as before. Nothing in the trays leaves the phone. Since 14 Dec 2026 (DECISIONS.md "the camera's YouTube video is the raw band"): `ttx` (bool, default true: the hook on the TikTok video, the after-take Text on / off), `pip` (`null` or `{x, y, s}`: where the creator dragged the live YouTube window, `x` and `y` 0..1 of the free space, `s` its width as a part of the screen's), `pgSeen` (how often the "Swipe for your YouTube video" hint was shown, at most 2); `hy` is used again (the YouTube band, moved on the YouTube page). `localStorage['lowi.studio.cam.q.v1']` (14 Dec 2026): hooks written but not shown yet, `{'<account id>|<lang>': {t: ms, x: [text, ...]}}` (at most 12 per key, older than three days ignored, texts already seen or on screen dropped when read); New text takes the first, a quiet run writes six more when one or none is left. Never sent anywhere.
- IndexedDB `lowi-studio` (10 Dec 2026, crash fix): the `broll` store is read with a cursor that drops the `blob` (`bMeta`); a roll's video is read alone (`bGet`) when it is used; `made` is read per roll (`IDBKeyRange.bound(rollId + ':', rollId + ':\uffff')`), never all at once. The stored records are unchanged.
- The chat keeps no history and sends nothing to the server. Its Undo lives in memory until the next ask or a reload.
- `localStorage['lowi.studio.own']`: `'1'` once the server said this person is the owner (`is_app_owner`), removed when it says no. Only makes the owner's Agent file tab show at once on the next visit; it grants nothing (the server answers the Agent file to the owner alone). This phone only.
- `localStorage['lowi.door.return']` (`{u, at}`, written by `studio/member.js` when "Sign in or register" is tapped, kept 15 minutes): read by `door-return.js` (goes back to `u`, pages inside `studio/` on this site only) and, since 10 Dec 2026, by the app's sign-in screen (`fromStudio()` in `index.html`), which then opens on the account form instead of the start screen.
- What the chat adds to the Studio AI requests (no new action, no new field): the `bio` of `captions` and `spoken` may start with "TODAY'S REQUEST, in my own words …" or "TODAY'S JOB … remix ONE text … <<< the pasted text >>>", cut to the 3000 characters the server takes; `lang` is the language of a pasted text for a remix; `clips[].sec` stays within 3 to 60 (a whole part longer than 21 s asks for a 13 s text).

## Studio membership and the payment lock (3 Dec and 10 Dec 2026)

- A member is: `app_metadata.lowi_member_grant = true` (the owner let them in), or `app_metadata.lowi_member_until` in the future (paid; written by the `member` function from Stripe), or the owner (`public.app_admins`), or, while the payment lock is off, every signed-in person whose session is not a guest session (`is_anonymous`).
- `public.studio_settings` (`id` 'main', `open` boolean, `updated_at`): the payment lock. No direct access for anyone; `studio_open()` (everyone) reads it, `studio_open_set(p_open)` (owner only, checked in the database) writes it.
- 20 Dec 2026 (`supabase/tx/studio_price_20261220.sql`): `studio_settings` also holds `price_cents` (null = none set yet), `currency` (eur | usd | gbp | chf, default eur) and `stripe_price` (the Stripe price made for exactly that amount and currency). `studio_price()` (everyone) answers `{cents, currency, open}`, never the Stripe id; `studio_price_set(p_cents, p_currency, p_stripe_price)` (owner only, called by the `member` function with the owner's session). The `member` function: `{action:"price", amount, currency}` (old pages: `euros`) makes the Stripe price, sets it as the product's default, saves the row, answers `{ok, cents, currency, saved}` (`saved` false while the SQL is not live); `status` answers `currency` too and reads the row first; `checkout` charges the row's `stripe_price` (else Stripe's default price, as before). Client: `localStorage lowi.studio.want` `{k, step: 'door'|'pay', hub, at}` (2 hours, the wish before the door or the checkout) and `lowi.studio.reopen` (a time: the Studio page sent someone back to the app after paying; the app may open its Studio tab, see DECISIONS.md 20 Dec 2026).
- `public.is_studio_member()` decides by the session token (row level security on `studio_config` and `studio_cards_full`, `knowledge`, `knowledge-voice`). `public.studio_member_uid(uuid)` decides by id, fresh from the account (service role only: `studio-ai`, `ai_credit_take`).
- `public.ai_take(subject, feature, user_max, global_max)` only counts and limits: per subject and feature a day, and for the whole app `global_max` a day in three steps read from the subject by `public.ai_tier(subject)` (service role only): 0 = a guest session, an `ip:...` subject or anything that is not a person's id, stops at three quarters of `global_max`; 1 = a person with an account, stops at `global_max`; 2 = pays or was let in by the owner, goes on to `global_max` plus 60 for every paying member (`studio_paid_count()`). It never decides membership.
- Edge function `member` (POST, bearer token): `status` -> `{member, owner, cents, refresh, open, anon}`; `checkout` -> `{url}` (refused for guest sessions); owner only: `users`, `grant` `{uid, on}`, `price` `{euros}` (1 to 1000), `lock` `{open}` -> `{ok, open}`.
- 9 Dec 2026 (one writer): `studio-ai` `captions` and `spoken` read `brief` (the creator, at most 6000 characters), `pocket`, `onePov`, `taste` (liked texts, at most 12), `avoid` (at most 40, one line each), `say` (today's ask), `paste` (a text to remix) and `examples`; an older phone's `bio` still works (its batch rules are removed). `mode`/`like` are ignored. Answer `{texts, model}`. `selftest` (header `x-tick` = `tx_cfg.tick`, else 403) compares the old and new writer on synthetic data. `knowledge` answers carry `model`; its selftest adds `general` (numbers only).
- Edge function `studio-ai`: `captions`, `spoken`, `transcribe`, `edit`, `words` answer 401 `sign_in` when signed out and 403 `members_only` when signed in without membership (the page then opens the member sheet); `translate` and `profile` are counted by IP for everyone; `fill` is the owner's.
- 16 Dec 2026 (swipe-share, server code written, NOT deployed until the owner says so): `words` also answers `views` (the page's play count, 0 when unknown) and `handle`; new `remix` `{text (at most 3000), samples: [up to 5 own captions, at most 600 each]}` -> `{text}` (same meaning, length and language, in the person's voice), signed-in members (`who(req, "words")`), counted as feature `remix` with the words limit; an empty `text` answers 400 `bad_request` before anything is counted (the phone asks that way whether the action exists; a server without it answers `bad_action` and the phone hides In my words, remembered 12 h in `localStorage['lowi.studio.remix.no']`).
- Made with the camera (16 Dec 2026, creator space): IndexedDB `lowi-studio-cam` store `kv`, key `made` = the newest 60 of `{id 'm…', ts, kind: 'talk' | 'broll' | 'photo', text (the hook, at most 300 characters), thumb (a 180x320 JPEG data URL, or '')}`. Written by `studio/cam.js` `madeKeep` once per take when a Save or Post succeeded; read by `studio/space.js`. On this phone only, never uploaded, and never the video file (that goes to the phone's gallery as before). `studio/space.js` writes one key only: `sel.photo` / `sel.broll` (the tray item the camera should use) and the camera's own `lowi.studio.cam.v1` `mode` / `text` (Film it again). sessionStorage `lowi.studio.hubtab` now also takes `me`; `lowi.studio.cs.sub` = `pho` | `idea` | `sav` (Videos when unset).
- Deleting from the creator space (16 Dec 2026, space-delete, `studio/space.js` `remove`): the X of a tile writes at the source. `made`: the entry leaves `lowi-studio-cam` kv `made`. `clip` / `pic`: the entry (with its blob) leaves `tray.broll` / `tray.photo`; if it was the one in use, `sel.photo` becomes the next picture (the key is removed when none is left, together with the old single picture `still`) and `sel.broll` becomes `''`, as `studio/cam.js` `trayDrop` does; the camera no longer refills a picture tray whose key holds an empty list. `take`: the record leaves `lowi-spoken` / `takes` (raw video, finished copy and picture are one record) through `StudioSpoken.drop(id)`, which also drops the page's own copy and marks it `gone` so a background finish never writes it back. `roll`: `StudioVM.del(id)` (`lowi-studio` `broll` record with the file, its `made` parts, its cuts). Texts: `StudioAcc.textDel(text, spokenIds)` removes every `liked` / `wins` / `drafts` entry with those words (case and spacing ignored) and the named `spoken` entries, takes back the `studio_text_likes` rows, and adds marks to the account document: `textGone` = at most 400 of `{k: accountId + '|' + key, at}` where key is a short hash of the words (never the words) or `'#' + spoken id`. `merge` joins the marks of all copies and drops a liked / saved / noted text whose `ts` is not newer than its mark, and a marked text to film, so an older copy from another phone or the cloud cannot bring it back; liked again later, it stays. `card`: `STUDIO.shareDel(id)`: the person's own card via `StudioAcc.swipeDel` (`swipeGone`), the owner's link-saved card out of `studio_config` `swipe` via `studio_save`. Not deletable from the app: the video or photo file in the phone's gallery.
- Shared / pasted Swipe file card (16 Dec 2026, `studio/swipe-share.js`): `{id 'V…S', ts, src: 'share', link, creator, handle, views, caption, transcript, onscreen, transcribed, thumb, hook, strategy: [], why: '', tr?: {en|de|es: {transcript, onscreen, caption}}, remix?: {text, lang}}`. The owner's lives in `studio_config` `DOC.swipe`; everyone else's in their `studio_accounts` doc as top-level `swipe` (at most 60, each with `at` = last change; copies merge by id, the newest `at` wins) and `swipeGone` (removed ids, last 300), also in `localStorage['lowi.studio.accounts.v1']`. The person's own captions for In my words: `localStorage['lowi.studio.voice.v1']` (array, at most 5 strings of 600), this phone only.
- Any language (19 Dec 2026, `studio/langs.js`, server code written, deployed by the lead): `studio-ai` `translate` `{text, to}`: `to` is a code of the list ("ja", "zh-TW") or a full name of the list in any of its spellings ("Japanese", "japanisch", "日本語", "Türkçe"); the server looks it up in `studio-ai/langs.ts` and answers `{ok, text, lang: code}`, or 400 `bad_lang` (nothing counted) when it is not a language of the list; no `to` means the request's `lang` as before. The app sends `en` / `de` / `es` as codes and every other language by its English name (understood by the server before this change as well). A card's `tr` is now keyed by any code of the list (`tr: {ja: {transcript, onscreen, caption}}`). The last languages used: `localStorage['lowi.studio.langs.v1']` (array of codes, newest first, at most 5; phone only, never synced).
- Write like (16 Dec 2026, `studio/creator-style.js`, `studio/creator-style-core.js`): the choice lives on the Studio account as `writeLike: {k: 'h' (an @handle) | 'n' (a creator name without a handle) | 'pl' (a playlist), id, name} | null` (in `lowi.studio.accounts.v1` and the account's cloud copy, so it stays until changed). Words read by "Get the words" are kept per card on the phone in `localStorage['lowi.studio.style.words.v1'] = {cardId: {o (text on screen, max 1500), t (spoken, max 2000), c (caption, max 500), at, none? (the video gave no words: not asked again for 7 days)}}` (at most 250 cards, the oldest go first); where the person may change the card they are also written onto it once per run (`STUDIO.cardWords`: a member's own saved video through `StudioAcc.swipeSet`, the owner's Swipe file through one `studio_save`; only empty fields are filled). `lowi.studio.style.ok` / `lowi.studio.style.no` (timestamps): the server knew / did not know `style` (yes for 24 h, no for 12 h). Request `POST studio-ai {action:"style", text (max 2000), examples: [max 25 strings, each max 400: text on screen first, then hooks, then spoken openings, each tier most viewed first, no doubles, 6000 characters in all], notes? (spoken openings, max 3000), who? (the name shown), to? (en|de|es or a language name; without it the answer keeps the language of the text)}` -> `{ok, options: [1 to 3 strings]}`; `400 bad_request` for an empty text and `400 no_examples` without examples (both before anything is counted), `401 sign_in`, `403 members_only`, `429 limit` (30 a day per member, counted as `style`; the owner has no cap), `502 ai_failed`. **Not deployed** (it waits for the owner's go); an older server answers `400 bad_action` and the phone hides the feature. Get the words uses the deployed `words` action unchanged (its own 30 a day).
- Write like, second round (16 Dec 2026, style-2): `studio-ai` `{action:"style", …, near?: [up to 10 texts, each up to 300 characters, of OTHER creators from the playlist(s) the chosen creator is saved in]}` answers `{ok, options:[up to 3], voice}` (`voice`: how the creator writes, five lines `POV / ABOUT / TURN / SIZE / SURFACE`, up to 700 characters; the phone shows at most 5 lines). `near` is sent only when the creator has fewer than 3 texts AND the person switched it on (`lowi.studio.style.near` = `'1'`, this phone). The error codes are unchanged (`bad_request` for an empty text before anything is counted, `no_examples`, `sign_in`, `members_only`, `limit`, `ai_failed`). The queue of "Add more videos" lives on the phone in `lowi.studio.style.fill.v1`: `{v: 1, jobs: [{key: 'h:@name', h, name, at, items: [{l: link, s: 0 waits | 1 saved | 2 was there already | 3 could not be read, f, id}], wait (ms; after `limit` the next midnight UTC + 5 min, after no connection + 1 min), why: '' | 'limit' | 'net' | 'gate' | 'save' | 'pause', stop, netN, seen}]}`; `lowi.studio.style.fill.run` `{id, t}` says which open Studio is reading (older than 45 s = free). Each link is read with the existing `{action:"words", link}` (it counts for the day like any pasted link; `STUDIO.ai` retries a failing one twice, then it is given up) and saved with the existing `STUDIO.shareAdd(card)`: the same card fields as a pasted link (`src: 'share'`), no second store. A link `STUDIO.byLink` finds is skipped without a call. No server code lists a channel's videos.
- Manifests (16 Dec 2026): `manifest.webmanifest` and `studio/manifest.webmanifest` carry `share_target` `{action: studio/ (main) or ./ (Studio), method: GET, params: {title, text, url}}`. Since 20 Dec 2026 the main manifest's action is `share-in/` (For You); the Studio's stays `./`.

## Studio text engine: `studio-ai` write, run, stop, study (10 Dec 2026)

The contract between the Studio on the phone (`studio/live-core.js`, `studio/live.js`) and the edge function `studio-ai` (`supabase/functions/studio-ai/index.ts` routes, `engine.ts` pure, `run.ts` I/O). Sections 1 to 9 below are the agreed contract, copied verbatim from the 10 Dec 2026 design (§3.1 to §3.9 are "Engine 1" to "Engine 9" here; other section numbers point into that design: §4.x is the engine, described in ARCHITECTURE.md, §5.x the screen, in SCREEN_MAP.md). "As implemented" after them lists what the server does on top, and the two tables follow.

### Engine 1 `write`: request

```
POST {SBURL}/functions/v1/studio-ai
Headers: Content-Type: application/json · apikey: PUBKEY · Authorization: Bearer <session token> · Accept: text/event-stream
{
  "action": "write", "v": 1,
  "stream": true,                         // false = one JSON answer (§3.7)
  "run": "<uuid v4 made on the phone>",   // idempotency + recovery
  "kind": "broll" | "spoken",
  "lang": "en" | "de" | "es",             // language of the texts (account "Texts in"; a wish like "in German" overrides it on the server)
  "ui": "en" | "de" | "es",               // language of the Editor's reasons
  "targets": [ { "id": "r7:0", "sec": 10, "text": "current text or ''" } ],   // broll: parts of the shown B-roll in order, 1..12
  "n": 6,                                 // spoken only: 1..12 texts to say
  "account": { "id": "a1", "name": "≤80", "handle": "@≤60", "bio": "≤400", "about": "≤4000 (About you text)",
               "angles": ["≤20 × ≤80 (old pocket names)"], "followers": 0 },
  "liked": ["≤20 ♥ texts, ≤300 chars each"],      // taste: likes only, never saves
  "avoid": ["≤60 × ≤300: texts now on the targets, then on the roll's other parts (10 Dec 2026), then the last 40 replaced (vmSeen)"],   // code checks only, never in a prompt
  "ask": "optional wish, ≤500",
  "paste": "optional viral text to remix, ≤1200",
  "pool": [ Ex, … ≤60 ]
}
Ex = { "id": "V…", "who": "@creator", "views": 2100000, "pl": ["playlist names ≤5"], "fmt": "text" | "talk",
       "screen": "on-screen text ≤600", "hook": "≤300", "transcript": "≤800", "strategy": ["≤6 × ≤160"], "why": "≤300",
       "own": true?, "inspo": true? }
```

**How the phone builds `pool`** (de-duplicated by id, then by normalised text; capped at 60):
1. The account's own best videos (`a.myViral`, last 10, `own:true`).
2. Its Inspo pins (`inspo:true`).
3. Swipe items whose format matches the kind (broll: `fmt:"text"`, which means `onscreen` is not empty; spoken: hook or transcript), sorted by real views (views 0 last).
4. The rest of the swipe file, by views.

Trim every field to its cap before sending. The server trims again.

### Engine 2 Blueprint key: the same function on both server paths

- `engKey(ex) = "bp1:" + sha256hex(nk(screen) + "\n" + nk(hook) + "\n" + nk(transcript.slice(0, 800)))`.
- `nk` = lowercase, NFKD, accents stripped, every run of non-letters/digits turned into one space, trimmed (the same as write.ts `nk`).
- It is computed on the server **after** trimming to the §3.1 caps.
- `fill` does NOT make blueprints: at fill time the server has no on-screen text yet, so the key would differ. After Fill and Words have saved an item, the phone calls `study` (§3.6) with the full Ex.

### Engine 3 Answers before the stream (plain JSON, with an HTTP status)

| Status | Body | Phone does |
|---|---|---|
| 401 | `{error:"sign_in"}` | opens the Members page |
| 403 | `{error:"members_only"}` or `{error:"origin"}` | opens the Members page / shows the error line |
| 400 | `{error:"bad_action"}` (old server) | falls back to `captions`/`spoken` (§3.8) |
| 400 | `{error:"bad_request"}` | Live: fail line |
| 409 | `{error:"running"}` (same run id is still running) | calls `run` (§3.6) and follows it |
| 429 | `{error:"limit"}` | dock: "More texts tomorrow" |
| 503 | `{error:"not_configured"}` | Live: fail line |
| 200 | `{ok:true, run, done:{…}, events:[…]}` (same run id already finished; **not counted again**) | replays the events |

**Gate order on the server:**
1. Validate.
2. `who(req, kind==="spoken" ? "spoken" : "captions")`.
3. Look up the run id (owned by this subject): done → 200 replay; running → 409.
4. `take()`: one run counts **once**, whatever the number of model calls.
5. Insert the `studio_runs` row.
6. Open the stream.

### Engine 4 The stream

- `Content-Type: text/event-stream; charset=utf-8`, `Cache-Control: no-cache, no-transform`, `X-Accel-Buffering: no`, plus `cors(req)`.
- Frames: `event: <type>\ndata: <one-line JSON>\n\n`. Every `data` has `seq` (1, 2, …) and `t` (ms since the gate passed).
- `: ping\n\n` every 10 s.
- The engine runs inside `EdgeRuntime.waitUntil` (guarded). A closed connection does not stop it: it finishes, stores the result, and the phone recovers with `run`.

| type | payload (besides `seq`, `t`) | Live window |
|---|---|---|
| `start` | `{run, kind, n, lang, writer, editor}` (model names) | header starts its timer |
| `step` | `{id, state:"run"\|"ok"\|"warn"\|"fail", p:{…}, say}`. `say` = English fallback. The same `id` sent again updates its row. | one row per id (codes in §3.5) |
| `example` | `{i, id, who, views, pattern, beats:["hook","turn","payoff"], point, studied}` | child line under `read`/`plan`: "#1 @a · 2.1M · reframe: hook → twist → punchline" |
| `plan` | `{slots:[{slot, target, sec, max, pattern, donor, angle}], spares}`. Spare slots have `target:null`. | detail of the `plan` row |
| `thought` | `{who:"writer", step, text}` (≤240 chars, markdown removed, at most one per 800 ms) | grey "Thinking" line under the running row (last 3 kept) |
| `draft` | `{slot, cand, text, point}` | **Writer** line under `write` |
| `verdict` | `{slot, cand, pass, score, s:{hook,sense,payoff,complete,niche,voice,fresh}, safe, got, same, fails:[codes], reason, by:"editor"\|"code"}` | **Editor** line under `check`/`fix`: "✓ 1.1 · Sharp: the last line lands the point" or "✕ 2.1 · No punchline: …" (failed drafts struck through at 60%) |
| `repair` | `{slot, cand, text, point}` | **Writer** line under `fix` |
| `text` | `{slot, target, text, point, pattern, donor:{id,who,views}, score, s:{…}, checked, alts:[{text, point, score}], outline?:[…]}` | the tile `target` gets `text` now (spoken: card `slot`) |
| `done` | `{run, texts:[text payloads without seq/t], kept:[targets], dna:{niche, proof, audience, voice, angles, thin}, model, editor, calls, ms, drafts, passed, rewritten, dropped}` | folds to the summary row |
| `error` | `{error:"busy"\|"ai_failed"\|"timeout"\|"stopped", detail}` | fail line. Finals already applied stay; the other targets keep their old text. |

**Rules:**
- A `text` is only ever a text that passed every code check and the Editor. The single exception is `checked:false` after a `checkSkip` (§3.5), which the window states plainly.
- `done` may carry fewer texts than targets. The missing ones are listed in `kept`.
- `text` events can come in any slot order. `done.texts` is authoritative.
- The phone never retries a `write` after `start`. Before `start` it may retry once on a network error, with the same run id.

### Engine 5 Step ids, reason codes, names (BUILDER-UI ships the EN/DE/ES words, §10)

**Step ids:**

| id | When | `p` |
|---|---|---|
| `start` | first | `{n, handle, lang}` |
| `read` | the pool is read | `{n, studied}` |
| `study` | new donors studied (cached) | `{n}` |
| `you` | DNA cached or made | `{niche, thin}` |
| `thin` | DNA thin (warn) | `{}` |
| `wish` | a wish was given | `{wish}` |
| `only` | "like @x" / playlist filter applied, or ignored (warn) | `{who, n}` |
| `know` | Knowledge passages used | `{n, topic}` |
| `plan` | plan made | `{n, mix:{pattern:count}}` |
| `short` | parts too short for the best structures (warn) | `{s}` |
| `write` | Writer, run then ok | `{n}` (drafts) |
| `check` | Editor, run then ok | `{ok, bad, why:{code:count}}` |
| `checkSkip` | every Editor model failed (warn) | `{}` |
| `fix` | repair round, run then ok | `{n, d}` (rewritten, dropped) |
| `pick` | finals picked | `{n}` |
| `kept` | parts that keep their text (warn) | `{parts:[1-based part numbers]}` |
| `light` | fell back to a lite model (warn) | `{}` |
| `misty` | client-side only, for Ask (§5.5) | `{}` |

**Reason codes** in `fails[]`: `sense, payoff, complete, niche, voice, fresh, safe, hook, fit, short, marks, repeat, fragment`.

**Pattern codes:** `confession, realization, reframe, contrast, hot_take, question, pov, list, story, instruction, callout, nobody, comparison, identity, other`.

**Beat roles:** `hook, setup, tension, turn, payoff, cta`.

### Engine 6 Other actions

| Action | Request | Who | Answer |
|---|---|---|---|
| `run` | `{action:"run", id}` | the run's own subject (`who()` subject match) | `{ok:true, run:{status:"run"\|"done"\|"fail"\|"stop", events:[…], done:{…}\|null}}`, or 404 `{error:"not_found"}` |
| `stop` | `{action:"stop", id}` | own runs | `{ok:true}`. Sets `status='stop'`. The engine checks before every model call, sends what is already final, then `error:"stopped"` and `done`. |
| `study` | `{action:"study", pool:[Ex ≤40], compute?:true}` | members and owner: cached blueprints only, no AI<br>owner with `compute:true`: studies up to 40 uncached (batches of 8, 3 at a time) | `{ok:true, bps:{[id]: Blueprint}, missing:[ids], studied}`. Owner compute counts **once per request** as feature `study` (owner never capped). |
| `fill` (extended) | unchanged | owner | unchanged, plus `views` (`itemStruct.stats.playCount` when the page gave it, else 0) |
| `selftest` `v:2` | `{action:"selftest", v:2}` + `x-tick` | deploy check | §4.13 |
| `captions`, `spoken`, `selftest` (no v) | unchanged | unchanged | unchanged: the old writer, kept for installed old app versions (ticket LS-STUDIO-CAPTIONS-RETIRE) |

### Engine 7 JSON mode

- `stream:false` → `{ok:true, run, done:{…}, events:[…same objects as the stream, thoughts capped at 40…]}`.
- Errors are as in §3.3, or `{error:"busy"|"ai_failed"|"timeout"}` with status 429/502/504.
- The phone replays `events` into the Live window 50 ms apart, so nothing is lost.
- The phone uses `stream:false` when `Response.body.getReader` is missing.

### Engine 8 Phone fallbacks

1. **The stream breaks after `start`:**
   - show "Connection lost. Getting your texts…";
   - poll `{action:"run", id}` every 3 s for up to 90 s, then replay;
   - keep `{id, account, rollId, cutSig}` in `localStorage 'lowi.studio.run.v1'`, so reopening the Studio after a lock recovers once as well.
2. **Old server** (`400 bad_action`):
   - call today's `captions` / `spoken` with today's payload (the builder functions are kept only for this, in `live.js`);
   - show three synthetic steps: `read` ("Reading N viral videos" from the phone's own pool), `write`, then done;
   - no Editor lines, and the note "Live details need the newest server".
3. **Cut changed:** apply a `text` only if the B-roll's cut signature (`rollId + partSec + parts.length`) still matches the one the run started with. Otherwise discard it and show the warn row "The parts changed, texts not applied".

### Engine 9 Canonical stream (made-up creator; each builder commits its own copy of this text as its fixture)

This is an excerpt: the real stream has a `draft` and a `verdict` for every candidate.

```
event: start
data: {"seq":1,"t":0,"run":"00000000-0000-4000-8000-000000000001","kind":"broll","n":3,"lang":"en","writer":"gemini-3.5-flash","editor":"gemini-3.5-flash"}

event: step
data: {"seq":2,"t":110,"id":"read","state":"ok","p":{"n":14,"studied":12},"say":"Reading 14 viral videos"}

event: step
data: {"seq":3,"t":130,"id":"you","state":"ok","p":{"niche":"weight loss with type 2 diabetes","thin":false},"say":"Your niche: weight loss with type 2 diabetes"}

event: example
data: {"seq":4,"t":140,"i":1,"id":"V1","who":"@creator_a","views":2100000,"pattern":"reframe","beats":["hook","turn","payoff"],"point":"what looks like weakness is self-respect","studied":true}

event: example
data: {"seq":5,"t":141,"i":2,"id":"V2","who":"@creator_b","views":870000,"pattern":"confession","beats":["hook","setup","payoff"],"point":"the shortcut was the long way","studied":true}

event: example
data: {"seq":6,"t":142,"i":3,"id":"V3","who":"@creator_c","views":640000,"pattern":"question","beats":["hook","payoff"],"point":"the problem is not the one you think","studied":true}

event: plan
data: {"seq":7,"t":150,"slots":[{"slot":1,"target":"r7:0","sec":10,"max":32,"pattern":"reframe","donor":"V1","angle":"ordering at restaurants"},{"slot":2,"target":"r7:1","sec":10,"max":32,"pattern":"confession","donor":"V2","angle":"quick fixes"},{"slot":3,"target":"r7:2","sec":5,"max":17,"pattern":"question","donor":"V3","angle":"evening cravings"},{"slot":4,"target":null,"sec":10,"max":32,"pattern":"contrast","donor":"V4","angle":"family dinners"},{"slot":5,"target":null,"sec":10,"max":32,"pattern":"nobody","donor":"V5","angle":"grocery shopping"}],"spares":2}

event: step
data: {"seq":8,"t":151,"id":"plan","state":"ok","p":{"n":3,"mix":{"reframe":1,"confession":1,"question":1}},"say":"Plan: 3 texts"}

event: step
data: {"seq":9,"t":160,"id":"write","state":"run","p":{"n":10},"say":"Writing 10 drafts"}

event: thought
data: {"seq":10,"t":4100,"who":"writer","step":"write","text":"Slot 1: the last line has to flip the diet shame into self-respect."}

event: draft
data: {"seq":11,"t":9800,"slot":1,"cand":1,"text":"i'm not on a diet\ni just stopped eating like i hate myself","point":"eating well is self-respect, not punishment"}

event: draft
data: {"seq":12,"t":11200,"slot":2,"cand":1,"text":"i spent 10 years looking for a magic pill\nthen i tried taking a 20 minute walk","point":"simple habits beat shortcuts"}

event: step
data: {"seq":13,"t":19000,"id":"write","state":"ok","p":{"n":10},"say":"Wrote 10 drafts"}

event: step
data: {"seq":14,"t":19010,"id":"check","state":"run","p":{},"say":"Checking sense, punchline and niche"}

event: verdict
data: {"seq":15,"t":27000,"slot":1,"cand":1,"pass":true,"score":44.5,"s":{"hook":4,"sense":5,"payoff":5,"complete":5,"niche":5,"voice":4,"fresh":4},"safe":true,"got":"eating well is self-respect, not punishment","same":true,"fails":[],"reason":"Sharp: the last line lands the point.","by":"editor"}

event: verdict
data: {"seq":16,"t":27010,"slot":2,"cand":1,"pass":false,"score":31.5,"s":{"hook":4,"sense":4,"payoff":1,"complete":3,"niche":5,"voice":4,"fresh":3},"safe":true,"got":"walking is good","same":false,"fails":["payoff","complete"],"reason":"Stops at the setup: the walk has no result.","by":"editor"}

event: text
data: {"seq":17,"t":27020,"slot":1,"target":"r7:0","text":"i'm not on a diet\ni just stopped eating like i hate myself","point":"eating well is self-respect, not punishment","pattern":"reframe","donor":{"id":"V1","who":"@creator_a","views":2100000},"score":44.5,"s":{"hook":4,"sense":5,"payoff":5,"complete":5,"niche":5,"voice":4,"fresh":4},"checked":true,"alts":[{"text":"i don't skip dessert anymore\ni just stopped eating it standing up","point":"enjoying food on purpose beats sneaking it","score":41}]}

event: step
data: {"seq":18,"t":27030,"id":"check","state":"ok","p":{"ok":7,"bad":3,"why":{"payoff":2,"niche":1}},"say":"Checked: 7 passed, 3 failed"}

event: step
data: {"seq":19,"t":27040,"id":"fix","state":"run","p":{"n":1,"d":0},"say":"Rewriting 1"}

event: repair
data: {"seq":20,"t":36000,"slot":2,"cand":3,"text":"i spent 10 years looking for a magic pill\nturns out it was a 20 minute walk after dinner\nand nobody could sell it to me","point":"simple habits beat shortcuts"}

event: verdict
data: {"seq":21,"t":40100,"slot":2,"cand":3,"pass":true,"score":42.5,"s":{"hook":4,"sense":5,"payoff":4,"complete":5,"niche":5,"voice":4,"fresh":4},"safe":true,"got":"the simple habit was the answer all along","same":true,"fails":[],"reason":"Now it lands: the walk is the answer.","by":"editor"}

event: step
data: {"seq":22,"t":40110,"id":"fix","state":"ok","p":{"n":1,"d":0},"say":"Rewrote 1"}

event: text
data: {"seq":23,"t":40120,"slot":2,"target":"r7:1","text":"i spent 10 years looking for a magic pill\nturns out it was a 20 minute walk after dinner\nand nobody could sell it to me","point":"simple habits beat shortcuts","pattern":"confession","donor":{"id":"V2","who":"@creator_b","views":870000},"score":42.5,"s":{"hook":4,"sense":5,"payoff":4,"complete":5,"niche":5,"voice":4,"fresh":4},"checked":true,"alts":[]}

event: text
data: {"seq":24,"t":40130,"slot":3,"target":"r7:2","text":"what if you're not weak at night\nyou just skipped lunch","point":"evening cravings are often a skipped meal, not weakness","pattern":"question","donor":{"id":"V3","who":"@creator_c","views":640000},"score":40,"s":{"hook":4,"sense":5,"payoff":4,"complete":5,"niche":5,"voice":4,"fresh":4},"checked":true,"alts":[]}

event: step
data: {"seq":25,"t":40140,"id":"pick","state":"ok","p":{"n":3},"say":"Picked the best 3"}

event: done
data: {"seq":26,"t":40150,"run":"00000000-0000-4000-8000-000000000001","texts":[],"kept":[],"dna":{"niche":"weight loss with type 2 diabetes","proof":"","audience":"adults starting from zero","voice":"blunt, warm, lowercase","angles":["ordering at restaurants","evening cravings"],"thin":false},"model":"gemini-3.5-flash","editor":"gemini-3.5-flash","calls":5,"ms":40150,"drafts":10,"passed":8,"rewritten":1,"dropped":2}
```

In the real stream, `done.texts` repeats every final `text` payload. Here it is left empty only to keep the fixture short. Both parsers must accept it empty.

**Parser rules** (live-core.js and the engine stream tests):
- split on a blank line, accepting `\n\n` and `\r\n\r\n`;
- ignore lines starting with `:`;
- join several `data:` lines with `\n`;
- keep a partial frame across chunks;
- ignore unknown event types;
- unknown step ids show `say`.

### Engine: as implemented (server, 10 Dec 2026)

- **Stored and JSON events carry their type.** Every event in `studio_runs.events`, in the `run` answer, in the JSON mode `events` and in the 200 replay is `{type, seq, t, ...payload}`. On the stream the type is the `event:` line, so `data` is `{seq, t, ...payload}` without `type`. A row keeps at most 600 events and 40 `thought` events; the stream itself is not capped.
- **The phone reads both shapes** (integration, 10 Dec 2026). `studio/live-core.js` `evOf` turns a flat stored event `{type, seq, t, ...payload}` into the stream's `{type, data}` before it reaches the Live window, so JSON mode, the 200 replay, the `run` answer after a lost stream or a 409, and a dead run's rebuilt `done` all land their texts. A `run` answer of 400/401/403/404 ends the phone's polling at once. JSON mode errors that carry `events` (429 `busy`, 502, 504) are replayed too. The phone sends `who` as the creator's `@handle` when the creator line has one, because `like @handle` in the wish matches `who` on its own. `tests/studio-contract.test.cjs` runs the phone's `live.js` against this server code.
- **Extra fields** (parsers ignore what they do not know): `text` and `done.texts[]` also carry `reason` (the Editor's one sentence, in `ui`); spoken `draft`, `repair`, `text` carry `outline` (at most 5 beats, the last one lands the point). `done` also carries `tokens: {i, o}` (input tokens, output tokens with thinking). `step` `plan` also says `{s}` of the shortest part when `short` is warned.
- **`done.rewritten`** counts the parts whose final text came from the rewrite round (not the rewrites that passed). `dropped` = `drafts - passed`.
- **`kept`**: for B-roll the target ids that keep their old text; for spoken the line numbers (1-based) that got nothing.
- **Order guarantees** (tests/studio-engine-stream.test.cjs): `start` is first, `done` is last and only once, `seq` counts 1, 2, 3 without gaps, `t` never goes back, and every `text` comes after a passing `verdict` for exactly that draft. `error` comes just before `done`: `stopped` always after a Stop (finals already sent stay), other errors only when no text was made.
- **Status codes in JSON mode** when nothing was made: 429 `busy`, 504 `timeout`, 502 `ai_failed` (with `run`, `done` and `events` in the body). A Stop is 200.
- **Run ids:** a run id already used by another subject answers 400 `bad_request`.
- **A Supabase worker is stopped 150 s after it started, whatever runs in it** (the live self-test of 10 Dec 2026 lost a run that came 32 s into a worker's life: HTTP 546 at 118 s). So a run's deadline is the earlier of `STUDIO_RUN_MS` after its start and `STUDIO_WORKER_MS` (150000) minus 10 s after its worker started; at the deadline the open calls are aborted and what passed is picked and saved. The rewrite round only starts with 30 s left.
- **A run whose worker died anyway:** the row gets a heartbeat every 10 s (and one more save on `beforeunload`). A row still `run` that went quiet for 45 s is over: `run` answers it with `status` `done` (some texts) or `fail` (none), `done` rebuilt from its stored `text` events (the other parts in `kept`), and `events` ending with `error` `timeout` and that `done`; a `write` with its id replays the same instead of 409.
- **Retention:** each subject keeps its newest 20 runs (older rows are deleted when a new run starts); self-test runs (subject `selftest`, `uid` null) keep the last 10.
- **A paste remix** keeps the pasted frame on purpose: the Editor is told so (fresh fails only when a remix keeps the original's content), and two finals must differ only in the words the remix added.
- **Recent runs** steer the next one: the donors of the last 3 finished runs score lower and the angles of the last 2 are avoided.
- **Models:** Writer chain env `GEMINI_WRITE_MODEL` (default `gemini-3.5-flash,gemini-3-flash,gemini-2.5-flash`) then the lite models of `GEMINI_MODEL`; Editor chain env `GEMINI_JUDGE_MODEL` (default the same). 3.x models run at temperature 1.0 (Google's advice for them) with `thinkingLevel` high (Writer) or low (Editor, study, DNA); 2.5 models use `thinkingBudget` 4096/1024 and temperature 0.9 (Writer) or 0.2. A 400 about thinking retries without it; 404 and 429 move to the next model (the `light` step warns once a lite model answers); a stream that does not open is retried once as one plain call. A 429 whose `retryDelay` is at most 8 s (`STUDIO_429_WAIT_MS`) is waited out once on the same model when 40 s are left; a stream that sends nothing for 30 s (`STUDIO_IDLE_MS`) is cut and the next model tries; the short calls (Editor, study, DNA) are hedged: when the first model has not answered after 25 s (`STUDIO_HEDGE_MS`; 35 s for study, 20 s for DNA) or failed, the next models start too and the first good answer wins (the other is cancelled). Every call is bounded by the time the run has left.
- **Timing knobs** (env, for tests): `STUDIO_RUN_MS` (110000, the whole run; open calls are aborted), `STUDIO_FIX_MS` (75000, no rewrite after it), `STUDIO_PING_MS` (10000), `STUDIO_WORKER_MS` (150000, the platform's worker life).
- **Study budget per run:** the owner studies up to 8 uncached donors (7 when a paste also needs it); a member studies only their own videos (`own:true`, up to 3) plus a paste. Everything else is used unstudied (raw text, `pattern:"other"`). The `study` action with `compute:true` is the owner's only.
- **`selftest` v2 scenarios** (`scenario`): `study` (studies the made-up pool, returns `{studied, cachedBefore, cachedAfter, patterns, calls}`), `broll` (default: 9 parts, plus the 8 planted texts straight to the Editor and the old writer side by side), `paste` (3 parts, 5/7/10 s, remixing the made-up paste), `spoken` (3 lines). It answers `{made, wanted, offNicheFinals, medicalFinals, overMaxFinals, shortFinals, plantedBadCaught, plantedGoodPassed, calls, ms, writer, editor, error, stored, dna, drafts, passed, rewritten, kept, tokens, steps ("id:state@seconds"), finals, failedSample, planted, trail (each failed model call: what, model, status, seconds, Google's short message), legacy}`; the planted check runs before the engine: made-up fixture texts and counts only, never a person's data (the deploy log is public).
- **Offline look:** `node tools/studio-engine-eval.cjs` runs the real engine on the made-up creator with canned answers and prints the Live window as text, then the finals with their verdicts (`--live` with a key uses the real model, `--record`/`--replay` keep its answers).
- **Review 13 (10 Dec 2026, DECISIONS.md "review fixes for the one-screen Studio"):**
  - The Writer's schema is `{slot, cand, map, point, lines[]}` (`map`: one line naming the original's mechanism and the new one, "original: hook A → twist B; mine: A' → B'", written before the lines; `lines` joined with `\n` in code, an old `text` still read). A B-roll slot carries `lines` (the original's line count, at most 6) and 2 or 3 `angles` to choose from.
  - Code check codes add `lines` (the original has 2+ lines, the draft 1) and `beat` (an outline beat over 14 words). Every dropped draft counts once, under its main reason, in this order (server `ENG_PRI`, phone `mainFail`): safe, niche, payoff, complete, sense, fit, beat, short, lines, fragment, repeat, fresh, marks, hook, voice. `studio_runs.fails` holds those counts plus `_d`: `{donorId: {ok, bad}}`; the next runs score a donor lower when it keeps failing.
  - The Editor gets no Writer point; per draft it answers `got`, `punchline`, `twist`, `because`, `roles_ok`, `blame` before the scores (`same` is gone). `text` and `done.texts[]` `point` is the Editor's reading (`got`) when checked. `alts[]` entries are `{text, point, score, s, checked, pattern, donor}`.
  - Blueprint keys: the owner's and the self-test's studies write the shared `bp1:` keys; a member's own studies and pastes are kept under `bpm:<subject hash>:<hash of who, fmt, screen, hook, transcript, strategy, why>`. Lite-model blueprints are re-studied on the strong chain after an owner run (merge-duplicates, up to 8, only with 50 s of worker time left).
  - `done.dna.fallback: true` when the DNA came from the About text and general angles (empty account, or the DNA call failed); the phone then hides the "Your style" line.
  - `write` answers 503 `{error:"worker"}` before anything is charged when its worker has less than `STUDIO_MIN_LEFT_MS` (default 40 % of `STUDIO_WORKER_MS`) left; the phone retries the same run id twice (0.7 s, 2.8 s) and then shows the error. A member's run that made more than 4 model calls takes `ceil(calls / 4) - 1` more credits, at most 2 (never the owner).
  - The Editor runs with `thinkingLevel` high, 12000 output tokens, 60 s, hedged after 30 s (`STUDIO_EDITOR_THINK=low` reverts).
  - `selftest` v2: the planted texts are 5 held-out bad ones (a tautology, a moved frame, a simile with no because, blame, a medical promise) and 3 good ones; scenario `blind` (`{engine: [texts], legacy: [texts], niche}`, 400 when a list is empty) shuffles both under neutral ids, has the strong Editor chain score them without knowing which is which, and answers `{engine, legacy, model, n, trail, ms}` (mean scores). `supabase/tx-after.sh` on tx-deploy goes red when any scenario makes fewer than `wanted`, fewer than 4 of 5 bad texts are caught, or the engine's mean is more than 0.1 below the old writer's.

### Engine tables (`supabase/tx/studio_engine_20261210.sql`)


```sql
create table if not exists public.studio_blueprints (
  key text primary key,                                   -- 'bp1:<sha256>' | 'dna1:<sha256>'
  kind text not null check (kind in ('bp','dna')),
  src text, data jsonb not null, model text,
  created_at timestamptz not null default now());
alter table public.studio_blueprints enable row level security;          -- no policies: service role only
revoke all on public.studio_blueprints from anon, authenticated;

create table if not exists public.studio_runs (
  id uuid primary key, subject text not null, uid uuid,
  kind text not null check (kind in ('broll','spoken')),
  status text not null default 'run' check (status in ('run','done','fail','stop')),
  ask text, events jsonb not null default '[]'::jsonb, done jsonb,
  donors text[] not null default '{}', angles text[] not null default '{}',
  fails jsonb not null default '{}'::jsonb, model text, calls int not null default 0, ms int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.studio_runs enable row level security;
drop policy if exists studio_runs_own on public.studio_runs;
create policy studio_runs_own on public.studio_runs for select to authenticated using (uid = auth.uid());
revoke insert, update, delete on public.studio_runs from anon, authenticated;
create index if not exists studio_runs_subject_at on public.studio_runs (subject, created_at desc);
```

- **`_pre` and `_check` files:** print yes/no rows only: tables exist, RLS on, the policy exists, anon and authenticated hold no write grants. Never print row data (the workflow log is public).
- **`tools/sqltest/studio_engine.mjs`:** PGlite, using the pattern of `studio_lock.mjs`. Check as owner, member and anon: a member reads only their own run; anon reads nothing; nobody but the service role writes.

As applied: the policy reads `uid = (select auth.uid())` (the same rule, evaluated once per query), the revokes also cover `public`, `truncate`, `references` and `trigger`, `authenticated` keeps `select` on `studio_runs` only (under the policy), and there is one more index, `studio_runs_uid`. `tools/sqltest/studio_engine.mjs` checks it on PGlite: a member reads only their own run, a guest reads nothing, nobody but the service role writes either table or reads the blueprints.

## Reviews and the review ask (9 Dec 2026)

- `lowi.review.v3` (this phone): the state of the review ask, `{ shown, later, never, done }` as times. `lowi.review.v2` is only read to know whether the review XP was paid before. `lowi.review.draft3` plus IndexedDB `lowi-review` hold an unsent review (stars, words, voice note). `lowi.review.draft` (the old ask's draft) is removed on load.
- 24 Dec 2026: the ask is off (`review-ask.js` `ASK_OFF`), so `shown` / `later` / `never` are no longer written by a card; `later` is still written when the review page is left unsent, `done` when a review is saved. The draft keys are unchanged. `lowi.daily.seen` (Day card) and the `seen` day of the evening greeting are no longer written either (`DAY_CARD_OFF`, `GREET_OFF`).
- `lowi.review.marks` (the owner's phone): `{ <account id>: { at, del } }`, what the owner rejected or deleted and when, so a review changed afterwards waits again and a deleted one never comes back; `_files` lists voice files still to remove.
- `public.app_reviews`: one row per person. The owner reads all through `app_reviews_inbox()`, approves and hides by update, and deletes rows once `supabase/proposals/app_reviews_delete_20261209.sql` has run. Voice notes are public files `media/<account id>/review-<time>.<ext>`.

## Meal photo correction and the chat's speaker (14 Dec 2026)

- `LowiFoodAI.rescore(text, dishes, {lang}) -> Promise<read>` (`food-photo-ai.js`): scores a meal again from the person's words. First lowi-ai `{action:'mealfix', lang, text, dishes:[{name, portion, grams, kcal, protein, carbs, fiber}]}` (the photo's foods and portions, at most 8) through `LowiAsk.call`; its `{ok, dishes, note}` goes through `normalize` with `mode:'fix'` and `total`. If that is missing or fails it falls back to the food-photo name read (`analyseName`, `{text, lang, tz}`). It never sends the photo again (food-photo reads an image or a text, never both) and returns no `verdictBlock`, so the app's own verdict (`LowiMealResult.verdict`) scores the corrected foods. Needs AI consent. Errors carry `code`: `consent`, `limit`, `sign_in`, `off`, `busy`, `net`, `slow`, `failed`; an `isFood:false` read means the words were not food. mealfix counts against lowi-ai's own daily limit.
- Camera sheet (`cam-sheet.js`): one result per scan in `cur` (`url`, `ai` the prepared photo, `res`, `plate` the photo's dishes, `fix` the corrected words, `dishes`, `name`, `v`/`h`/`lvl`, `id`). A correction or a check again replaces `res`, `dishes`, `name` and the verdict but keeps `url` and `id` (`cam:<time><random>`, made at the first Log it), so `LowiVitalsBridge.logMeal` logs the corrected meal once and refuses a second Log of the same scan as a duplicate. Check again without a correction calls `analyse` without `reuse`, so the session cache of that photo is not used. `LowiMealSnap.remember` gets the corrected dishes and name, so Share uses them.
- `LowiVoice.sayNow(text, {lang, rate, onstart, onend}) -> handle|null` (`app-voice.js`): the phone's own voice, started synchronously (no voice data, no clip download first) so it runs inside a tap on iPhone Safari. Markdown and emoji are left out, the text is spoken in sentences, `LowiVoice.cancel()` and `LowiVoice.speaking()` cover it like `speak`. `null` when the device has no voice. `speak` keeps its recorded clips for app lines.
- `lowi.rd.spk` (the old "read answers aloud" switch of the chat's header speaker) is no longer read or written; a value left on a phone does nothing.
- 15 Dec 2026, her colours (`cell-jelly-3d.js` `palette(sign, nudge)` -> `{a, b, c, glow, deep}`, each `[r, g, b]` 0..1): `a` her main colour (the star sign's first colour in `companion-birth-core.js` SIGNS, hue within a few degrees), `b` her accent (the second colour), `c`, `glow`, `deep` shades of `a`. `nudge` (degrees, a person's own) is clamped to +-8 and only applies to a known sign. Unknown or empty sign: a calm pearl (`NONE`), never a sign's colours. `lowi.portrait.v1` keys are `form:sign[:look]` with `none` for no known sign (no longer `pisces`); the cache empties itself because `sig` changes with `cell-jelly-3d.js`. Device only, no personal data.
- 15 Dec 2026, second round: `LowiCellJelly.make(THREE, opts)` returns `{ group, update, dispose, form, look, height, ext }`; `ext` (added) = `[to a side, up, down, round her upper part, round her lower part]` in her own units from her middle at rest, her circling things included (`jelly-home.js` keeps all of her on the screen with it). `shine(sign, nudge)` -> `[r, g, b]` her main colour as light (halo, rays, veils); `figure(sign, form, nudge)` -> the average colour of a form. Nothing stored.
- 15 Dec 2026, team round 2: `LowiCellJelly.make(...).update(dt, o)` also takes `o.mood`: `''` (her face as always), `'happy'`, `'surprised'` or `'sleepy'`; a missing or unknown value is `''` (`moodOf()`, `MOODS`). A mood changes the same seven face parts (eyes, eye lights, cheeks, mouth), so code that finds her face as the group of seven meshes keeps working; `o.sleep` and her blink work as before. `plan(form, look)` -> what a form is made of (lobes, arms, tentacles, inner / outer / under petals, rays, wings, trails, veils, cells, planet, ring, crowns, lights, sparks, petals, parts); `CROWN` the crown's shared metal (gold, bronze rim, core). `ext[0]` (to a side) now holds for every turn (her depth counted too). Nothing stored.
- 15 Dec 2026, team round 2, second look: `LowiCellJelly.NUDGE` is 3 (was 8): `palette(sign, nudge)` and `shine(sign, nudge)` move her hue at most 3 degrees, and `BAND` (`{ leo, gemini, aquarius, pisces }: [lowest, highest]` hue) keeps those four inside the owner's numbers for every nudge. `TONE` changed for ten signs (Aries and Libra unchanged), so `cell-medusa.js` `TINT` needs the ten rows in `tests/sign-colour-forms-20261215.test.cjs` `TINT_R2` at the merge. New read-only exports: `BAND`, `BELL_A`, `TRAIL`, `RING_R`, `WING`, `INNER`. In `make()` the lotus cup, her heart and the trail tip stars carry `userData.lotus`, `userData.heart` and `userData.tips` (the planet `planet`, the ring halves `ring`, the wings `wings`, as before). `HEIGHT`, `make()`'s return, render orders, `look()`, `lookKey()`, `parseLook()`, `FORMS` and `formFor` are unchanged. Nothing stored.

- 15 Dec 2026, birthdays in the Community room: `LowiChatBirthday.todays({people, own, scope, ps, now, skip})` returns `[{uid, n, sign, me}]` (yourself first, then by name). It reads another person's birthday only as `LowiProfileShare.readPublic({bday}).md` (the shared `0004-MM-DD`), yours from `LowiCommunityHost.identity().bday`; it returns no date, no year and no age, and stores nothing. `LowiChatBirthday.sync({root, list, messages, isPhoto, face, lang, ps, open})` writes only `#crBday`, `.cb-pet` and `#cmPaneChat[data-bday]`. `people-directory.js`, the post line (`postWho`) and the person card pass the festive day (`LowiFestive.today()`) to `LowiProfileShare.next`.

- Her birth record from the profile (15 Dec 2026): `lowispike.companion.v1` may now be written by `companion-birth.js` `adopt` when it is missing or has no valid `bday` and the profile (`lowispike.v2` `user.bday`) has one: `{v:1, bday, btime, n:0, name, created, from:"profile", salt}`. `from` is only a mark of where it came from (a later save from the creator drops it). `salt` is `lowispike.companion.salt.v1` if set, else `uidSalt(account id)` (two hashes of the id, not the id), else random; it is also written to `lowispike.companion.salt.v1` when that is empty. A valid record is never rewritten by this. `lowi:companion` fires with `detail.adopted = true`.

- Your birthday (15 Dec 2026, `birthday.js`): `localStorage["lowi.bday.v1"]` = `{ sky: "YYYY-MM-DD" (the day the star-sign moment was shown), open: ["2026", ...] (birthdays whose present was opened on this phone; at most 8) }`. Never uploaded. The present's XP is one ledger entry in `lowispike.v2`: `{ src: "birthday", eventId: "birthday:<year>", amt, label, bday: 1 }` (the only writer is `LowiVitalsBridge.awardWith`; it travels with the ledger). `lowi.garden.v1` gained `gifts: ["bday:<year>", ...]` and, on a gift plant, `gift: "bday:<year>"` (full grown from the start; not counted in the 24 places; at most 20 gift plants). The wish on the tree stores only that it was seen carved: `lowi.stones.seen["c:bday-<year>@arch"] = 1`. No server table, column or RPC changed.

- Screen time (16 Dec 2026, `screen-time-core.js` / `screen-time.js`): `localStorage["lowi.screentime.v1"]` = `{ v: 1, limits: { "<app name, lower case>": minutes | -1 (no limit) }, days: { "YYYY-MM-DD": { apps: [{ n: name (max 28), c: kind (svideo, social, games, video, browser, chat, voice, work, other), m: minutes, h?: [24 numbers, minutes in each hour] }], src: "manual" | "shot" } }, night: { "YYYY-MM-DD" (the day the night ends on): [[from, to], ...] minutes since 23:00, 0 to 420, when LOWiSPIKE itself was open } }`. `clean()` drops everything else on every read, keeps at most 24 apps a day and 60 days. Private, health-like: this phone only. It is NOT a `lowispike.*` key on purpose, so `LowiSyncCore.synced()` is false and the account backup never carries it (the same promise as `health`, which `snapshot()` strips from `lowispike.v2`); sign-out and "start fresh" remove it with the other `lowi.*` keys. No XP, no ledger entry, nothing uploaded. Window event `lowi:screentime` (no detail) after every save. `world-mood-core.js` `read(state, now, wh, ext)` gained the optional `ext.screen = { haze: 0..0.3, lift: 0|1 }` and returns `screen` and `lift`; `look(level, lift)` gained `lift`; without `ext` both behave as before. A future reader answers `{ apps: [{ name, minutes, kind?, hours? }] }` (`fromReader`).

- 16 Dec 2026, she lives in the world (`jelly-home.js`): `LowiJellyHome.state()` also gives `away` (she is past her swim room and swims back), `follow` (she follows you to a place in front of you), `bk` (0..1: how much of her way this frame is her swim back) and `target` (`[x, y, z]`, screen half-heights). Pure helpers added to the module: `into(p, room, pad)`, `outside(p, room)`, `frontSpot(fullRoom, p, rnd)`, `carry(to, sp, out, tall, dt, over)`, constants `K.BACK`. The props env (`tick(dt, env)`) `food` now counts only crumbs in the picture. `jelly-things.js` adds pure `pearlGone(o, mx)` and `homeIn(x, mx, dt)`, constant `P.HOME_IN`. No storage key changed.

- 16 Dec 2026, the launch cover's picture (`index.html` `#lwShellJs`): `localStorage["lowi.launch.poster"]` = `{ v: 1, t, w, h, u: data URL, c: 1 }`; `c: 1` = taken of the view the app opens on (`LowiLaunchSave.asOpens(look, zoom, her, aspect)`: `LowiHomeStream.look().look` and `.lookUp` within 0.02, `homeZoom()` within 0.02 of 1, `LowiJellyHome.state()` not `away`, with a body, `p` inside 0.9 of the picture). A record without `c` is from before: since 16 Dec 2026 (open-view) the boot reader removes it at once, with `lowi.launch.her`, and uses only `c: 1`; `asOpens` also needs `look().yaw` (the tilt included) within 0.03 when present; each good picture taken is set at once as `--lw-poster` (Home's picture behind the world). `LowiHomeStream.view().cut` / `look().cut`: how many times the app came back (front(): looks ahead, zoom 1, tilt re-zeroed); `jelly-home.js` reads a changed `cut` as no turn (fromCut). `lowi.launch.her` is used only inside 0.9 of the picture.
- 16 Dec 2026, the quiet update (`index.html` `quietLoad` / `buildOnPhone`): with a service worker in control the page reloads (plain `location.reload()`, flag `sessionStorage["lowi.upd.q"]`, once per build through `localStorage["lowi.upd.quiet"]`) only when no worker is installing or waiting and the cache `lowispike-updates-<build>` holds a page whose `lowi-build` is that build; otherwise `registration.update()` and no reload. Without a controlling worker: `?v=<build>&r=&q=1` as before.

## Studio creators and their chats (19 Dec 2026)
- `knowledge` `{action:"creators"}` (member or owner) -> `{ok, level, now, wait, videos, creators:[{key, platform, name, handle, avatar, url, list, videos, failed, running, jobs:[{id, kind, what, status, total, done, failed, note, running, shared?}]}]}`. `key` is `yt:@handle`, `yt:UC…`, `yt:c:<name>`, `yt:n:<author name>`, `tt:@user`, `ig:@user`, `pl:<playlist id>` or `xx:other`. `avatar` is empty or an https address on `*.googleusercontent.com` / `*.ggpht.com` (checked on the server and again on the phone). No transcript text is in this answer. An older server answers `bad_action`.
- `knowledge` `{action:"creator", key}` -> `{ok, creator, items:[{title, url, how}], failed:[{job, title, url, error, how}]}` (`failed` only for the owner; `how: "fetch"` = already tried from the file). `{action:"creatortext", key}` -> `{ok, job:{title, source, kind:"creator", …}, items:[{pos, url, title, how, text, error}]}`, the shape of `tx` `text`.
- `knowledge` `ask` / `history` / `clear` take `only: "cr:<key>"`: the chat with one creator. It is saved in `public.knowledge_chats` under scope `cr:<key>` (per account; the newest 80 messages `{role: me|misty, text, cites?, at}`). `ask` also takes `history:[{role, text}]` from the phone; the server uses its own saved chat when it has one, else these, the last 8 turns of 1200 characters. A creator answer is `{ok, path:"creator", answer, cites:[{n, sid, title, sub, url, part}], saved}`.
- `tx` `{action:"fromvideo", id, url?}` (owner) -> `{ok, n}`: the failed videos of a job (or the one with this url, also a caption-only one) become `pending` with `how: "fetch"`. A finished one has `how: "video"`. `{action:"start", text, how:"video"}` starts new videos on that route and answers `how: "video"`; an older server answers `how` missing.
- `tx` `{action:"start", text, how:"full"}` (owner, 23 Dec 2026): the TikTok and Instagram videos of the job get `how: "full"` while they wait (YouTube stays `""`); the answer carries `how: "full"`. A finished one has `how: "spoken"` and its `text` is `CAPTION:\n<the caption>\n\nSPOKEN:\n…\nON SCREEN:\n…\nSHOWN:\n…` (the caption block is left out when there is none); without the file it is `how: "caption"` with the caption alone, as before.
- `tx` per video (owner, 23 Dec 2026): `{action:"items", id}` → `{status, now, items:[{pos, platform, url, title, status, how, tries, error}]}` (`now` = the position being worked on, 0 when idle; no texts); `{action:"skip", id, url}` → `failed` with `error:"skipped"` (409 `done` for a finished one); `{action:"retry", id, url}` → back to `pending`, 0 tries (also for one that has only its caption). `tx_items.tries` is counted before the work starts; the order is `tries, pos`; at 4 the item is `failed`, or `done`/`partial` when it already has text.
- `studio/inbox.json` (static, served with the Studio): `[{id, title:{en,de,es}, how?: "full", links:[https…]}]`, the owner's prepared lists (ids `[\w-]{1,60}`, at most 500 links a list; anything else is dropped on the phone). Phone: `localStorage` `lowi.studio.inbox.v1` = `{<list id>: {job?, hidden?}}`. Not in any backup; no personal data.
- `dl` `q: "voice"`: sound only, smallest track.
- `public.tx_creators` (`supabase/tx/tx_creators_20261219.sql`): `key` pk, `name`, `handle`, `avatar`, `url`, `same` (this key is that creator), `checked_at`. Service role only.
- Phone: `localStorage` `lowi.studio.crchat.v1` = `{<scope>: {t, m:[{role, text, at, cites?}]}}`, scope `all`, `cr:<key>` or (older server) `tx:<job>`; at most 80 messages a chat and about 700 kB in all (the chats opened longest ago are dropped first; the account still has them). Chat text is not health data and is not in the general backup.

- Weekly kitchen check (19 Dec 2026): `localStorage` `lowispike.kitchenproof.v1` = `{v:1, dow: 0..6 | null (weekday the person's week starts on, set by the first check; Sunday until then), proofs: [{at (ms), how: 'camera' | 'library', what: 'groceries' | 'receipt', n (products put in)}] (at most 160), off: 'YYYY-MM-DD' (put off for that day)}`. A `lowispike.*` key, so it travels with the account like the kitchen; not health data. No picture, no EXIF and no file name is stored. The essentials list stores nothing: it is worked out from `lowispike.kitchen.v1` (fridge, cab, bag, list) and `lowispike.weekshop.v1` `diet`. Event: `lowi:kitchen` on `window` with `detail {count, proof, weeks, checked? | added?}` after a check and after its products are put in. `lowi-ai` `{action: 'groceries', image (base64 JPEG), keys}` answers `{ok, receipts: [{store: '', date: '', items: [{name, qty, price: 0, total: 0, food, k, at}]}]}`; an older server answers 400 `bad_action`.

## Her needs (19 Dec 2026)

- `localStorage["lowispike.her.v1"]` (synced with the account like every `lowispike.*` key, merged per field; no server change): `{ v: 1, gen, start, born, xp0, led0, dead: null | { at, name, lv, from }, rite: 0 | 1 | 2, mark: null | { id, name, lv, from, to, sig }, past: [ the same, joined by id, at most 12 ] }`. `gen` is the generation (0 = the first companion, numbers keep the higher on merge); `start` = the day the rule reached the phone; `born` = the last birth; `sig` = the signature as packed strokes (at most 900 characters, 300 x 90 units).
- Device only (never synced): `lowi.her.seen.v1` (last seen care times, the time spent inside the app per need `iFed` / `iWell` / `iStrong` / `iAny`, the kitchen count), `lowi.her.applied` (the generation whose reset this phone has applied), `lowi.her.ate` (the last meal id she ate).
- `S.ledger` gains one kind of entry at a rebirth: `{ ts, day, amt: 0, label: 'Rebirth', src: 'rebirth', eventId: 'rebirth:<gen>', base, led, gen }`. No entry is removed. After it `S.xp` = the XP earned since that entry (`LowiHerNeedsCore.reconcile`), `S.herb.stageIndex` = 0, the herb prefs `highestStage` / `lastSeenStage` = 0 and `lowi.lvFloor` is removed.
- `lowispike.companion.v1` at a rebirth: the same `bday` / `btime` / `salt`, `n` + 1 (the next name of the pool), `created` = now. Window events fired: `lowi:companion` (`detail.reborn`), `lowi:state` (`detail.rebirth`), and `lowi:her-ate` after the feeding moment.
- What counts: Fed = an entry of `S.logs` with a `photo`; Well = a ledger entry with `amt > 0` whose `src` / `label` names a movement; Strong = a kitchen item's `at`; any of these, any other meal log or any ledger entry with `amt > 0` is "a real action" for life. Opening the app writes nothing here.
- Reminder config (IndexedDB, written by `herb-tamagotchi.js`): two more fields, `careAt` (time of the last real action) and `lvl`. `LowiHerbTamagotchiCore.reminder(config, now)` uses them for the fading line from day 5 at Level 2 and up; the cap (one a day, never at night) is unchanged.

### Follow someone's meals (19 Dec 2026, `supabase/tx/follow_meals_20261219.sql`; DECISIONS.md "follow what they cook")

- `public.meal_follows` (`follower`, `followee`, `created_at`; pk both): signed-in people read, insert and delete only rows where `follower` is themselves; the insert also needs `meal_follow_ok(follower, followee)` (not yourself, the other allows following, neither is removed, the other has not blocked you).
- `public.meal_follow_prefs` (`user_id` pk, `allow` default true, `share_shop` default false, `shop` jsonb `[{n,q}]` at most 60, `shop_at`): read own row only; written only through `meal_follow_prefs_set(p_allow, p_share)` (allow off deletes every follow of you; share off clears `shop`) and `meal_follow_shop_set(p_items)` (only while both are on).
- `public.meal_follow_bans` (`user_id`, `banned`): written through `meal_follow_ban(target, p_on)`, which also deletes the follow in both directions.
- Functions for signed-in people: `meal_follow_me()` -> `{allow, share, followers, following:[{id,name}]}`; `meal_follow_state(target)` -> `{following, followers, allow}`; `meal_follow_shops()` -> rows `{user_id, name, items, shop_at}` of people you follow who share.
- `public.meal_recipes` (`message_id` text, `lang`, `recipe` jsonb `{title, ing:[{n,q}], steps:[]}`; pk both): readable only while the message is; written by the service role; deleted with the message (trigger `meal_recipes_drop`).
- `public.n1_follow_done` (one row per message already announced) and `public.n1_follow_log` (`to_uid`, `from_uid`, `at`): service role only.
- Trigger `n1_follow_meal_push` on `messages` insert (room `all`, a meal photo, the poster has followers) calls `n1-push` `{a:"follow", id}`; a failure never blocks the post.
- `lowi-ai` `{action:"photorecipe", id, lang}` (signed in) -> `{ok, recipe:{title, ing:[{n,q}], steps}, lvl, cached?}`; 404 `not_found` (no such meal post, deleted, or a removed person's), 429 `limit`, 502 `ai_failed`; an older server answers `bad_action` and the phone shows the recognised foods instead. Daily limit 10 new recipes a person.
- `n1-push` `{a:"follow", id}` (database only) -> `{ok, sent, skipped}`. Push payload `{t:"LOWiSPIKE", b:"<name> cooked something: see the recipe", q:"follow", tag:"lowi-follow"}`; the app opens the Following page on `?n1go=follow`.
- 20 Dec 2026, meal ideas (`supabase/tx/idea_push_20261220.sql`): `public.n1_idea_log` (`to_uid`, `day` local `YYYY-MM-DD`, `message_id`, `from_uid`, `at`; pk `(to_uid, day)`: at most one idea a person a day), `n1_idea_posts(p_since)` and `n1_idea_ties(p_to, p_from)` (`{to_uid, from_uid, close, blocked}`): service role only. `n1-push` cron runs `ideas()`; `{a:"ideas", dry?, at?}` with the cron key -> `{ok, people, posts, sent, skipped, out}` (dry unless `dry:false`). Push payload `{t:<companion name>, b:"<name> made a 92 % lentil bowl. Want the idea?", q:"meal:<message id>", tag:"lowi-i"}`; the phone row records `"i"` in `sent_ids` for that day (the reminders read it). The switch is pillar `i` in `lowi.pushPillars` and `n1_push.pillars` (missing = on).
- Phone: `localStorage` `lowi.follow.v1.<account id>` = `{ids:{<id>:{n, at}}, pend:{<id>: 1|-1}}` (who you follow and what still waits to be sent). Not health data; not in the general backup (the server has it).
- Page event `lowi:kitchen-proof` (`detail.items`: names or `{n|name, q|qty}`), fired by the kitchen when a weekly shop is proven: `follow-meals.js` sends names and rough amounts to `meal_follow_shop_set` only while both switches are on. Nothing else of the event leaves the phone.

### Creator School (20 Dec 2026, DECISIONS.md "the Creator School")
- Tables (supabase/tx/school_20261220.sql), all with row level security: `school_settings` (one row `main`: `price_cents`, `currency` eur|usd|gbp|chf, `later_cents` or null, `selling`) and `school_lessons` (`pos`, `module`, `title`, `body`, `video` https or empty, `secs`, `steps` up to 12) are closed to everyone but the server; `school_access` (`user_id`, `how` paid|gift, `session`, `amount`, `currency`): a signed-in person may read their own row, nobody writes it from the app. No end date.
- `school` (no JWT check at the gateway; it checks the caller itself; without a session it answers as a visitor):
  - `{action:"home"}` -> `{ok, member, owner, signed, selling, cents, currency, later, lessons:[{id, module, title, secs, free, open, body?, video?, steps?}]}`; `body`, `video`, `steps` only where `open` (the first lesson for everyone; all of them with the keys or for the owner). The owner also gets `open` (the switch) and `stripe` (the server has the payment key). `selling` is true only when the switch is on and the key is there.
  - `{action:"checkout"}` -> `{ok, url}` (Stripe Checkout, `mode: payment`, the price from `school_settings`, metadata `uid` and `lowi_kind: "school"`); errors `sign_in` (401, also guest sessions), `closed` (409), `have` (409).
  - `{action:"confirm", cs}` -> `{ok, member}`: the session is read from Stripe; paid, `lowi_kind` school and this person's `uid` -> `school_paid_apply`.
  - Owner only (403 `owner_only` otherwise): `{action:"save", lesson:{id?, module, title, body, video, secs, steps}}` -> `{ok, id}`; `{action:"del", id}`; `{action:"order", ids}`; `{action:"settings", cents, currency, later, selling}` -> `{ok, cents, currency, later, open, selling, stripe}`; `{action:"give", uid, on}`; `{action:"people"}` -> `{ok, people:[{id, how}]}`.
  - Before the SQL is in: 503 `not_ready`. An older server has no such function (404): the app shows the School empty and closed.
- `stripe-webhook`: `checkout.session.completed` / `async_payment_succeeded`, paid, `mode: payment`, metadata `lowi_kind: "school"` and `uid` -> `school_paid_apply(session, uid, amount, currency)` (once per session; a gift becomes paid).
- Return addresses: `https://lowispike.com/studio/?school_cs={CHECKOUT_SESSION_ID}` (paid) and `https://lowispike.com/studio/#school` (cancelled, and after sign-in).
- Phone: `localStorage` `lowi.school.done.v1` = `{<lesson id>: time}`, `lowi.school.steps.v1` = `{<lesson id>: [step index]}`, `lowi.school.wish` = time ("Tell me when it opens"; never sent), `lowi.school.cache.v1` = `{uid, a}` (the last `home` answer of this account, for an instant first paint). Not health data; not in the general backup.

- Share into For You (20 Dec 2026, share-in; server written, NOT deployed): function `share-in`. Keyed: `POST {key, url, lang?, format?}` -> plain text such as `Posted to For You` for the Shortcut's notification (JSON `{ok, say, ...}` with `format: "json"`); errors `link` 400, `key` 401, `limit` 429, `off_topic` 422 (+`why`), `removed` 403, `fail` 502. Signed in (Bearer session): `{action: "post", url, lang}`, `key_status` -> `{has, created_at, used_at, uses}`, `key_new` -> `{key}` (the only answer that ever carries it), `key_revoke`, `shortcut` -> `{link}`, `shortcut_set {link}` (owner; only `https://www.icloud.com/shortcuts/<32 hex>` or empty). Unknown action -> `bad_action`. The row written is the app's own link post: `posts {id, user_id, who, plat, url, meta: {title, author, handle, thumb, vid?} | null, cap: "", photo_url: "", video_url: "", poster: "", w: 0, h: 0, dur: 0, rec: "", mine: false, art, lv}`. Tables (service role only, RLS on, no policies): `share_keys {user_id pk, key_hash (sha-256 hex of "lowi-share-in:" + key), created_at, used_at, uses}`, `share_in_config {k = 'shortcut', v, updated_at}`. The key grants nothing but this post.
- Phone: `localStorage['lowi.sharein.q']` = at most 10 `{u, t}` links (7 days) the share page could not post; the app posts them through New post when For You is on screen. The key is never stored on the phone.

### Their companions in your water (20 Dec 2026, `supabase/tx/friends_aquarium_20261220.sql`)

- `public.aquarium_prefs` (`user_id` pk, `visit` default true, `updated_at`): row level security on, no policy, no grant; read and written only through the functions.
- Functions for signed-in people: `aquarium_me()` -> `{visit}`; `aquarium_visit_set(p_on)` -> `{visit}`; `aquarium_visitors(p_ids uuid[])` -> rows `{id, name, look, lv, days, kin}`: of the asked people only those I follow, plus the family I joined trees with (`kin` true); never someone without a published look, with visiting off, who blocked me from following, a bot, a test account or a removed person; `days` = whole days since their app was last open, 0 to 30 or null; at most 24 rows, at most 40 ids read.
- Phone: `localStorage` `lowispike.aquarium.v1` = `{v:1, rel:{<id>: 'partner'|'family'|'friend'}, visit, pend}` (closeness per person, at most one partner; my switch and whether it still waits to be sent). Not health data; it is in the general account backup like every `lowispike.*` key.
- An older server (function missing): the app shows no visitors and keeps the switch on the phone until the server answers.
- Since later that day (aquarium-3d): the phone asks `aquarium_visitors` only about the people in the tree (`life_tree` rows with a `person`, read with the tree's own select or from its cache `lowispike.lifetree.v1:<uid>`, which this feature only reads) and shows only those; with nobody in the tree it does not ask at all. No new table, column or function. The function still answers only for people I follow or joined trees with; proposed, not applied: add `or exists (select 1 from public.life_tree t where t.owner = me and t.person = p.id)` to its `where`, so that a person in my tree visits without a follow.
- Meal page (20 Dec 2026): `LowiMeal.open(post, opts)`, post = `{id, uid, by, face (trusted HTML), src (https only), title, lvl, md (LowiMealDetailCore.clean), level, mine, source}`, opts = `{public, loadRecipe, onProfile, link, fix, at:'score', getUrl}`. Recipes: `LowiFollow.recipeData(id, lang, post)` (the existing cached `photorecipe` call). Saved: `lowi.chatSaved.v1` (LowiChatPost) plus the recipe book entry `post:<id>`. Nothing new on the server.
- Meal page list and LOWiSCORE percent (20 Dec 2026, later): `opts.list = [post, ...]` (posts of the same shape, the opened one among them; missing -> put first; fewer than two -> no pager) and `opts.per(post)` -> opts for that one meal. `LowiMeal.step(+1|-1)`, `LowiMeal.where()` -> `{i, n, id}`. The page keeps one back-list id `meal:<the id it was opened with>` while the meal shown changes. `LowiAmpel.pct(detail, lvl)` -> integer 0..100 or null (bands: low 80-100, mid 50-79, high 10-49; label only: 90 / 65 / 30); nothing new is stored: the number is recomputed from `md` (items' `v`, `verdict`, `drink`, `total`) and the post's level.
- `LowiCommunity.whoLine(uid)`: the sign / type / birthday line for a person page (the chat no longer shows it).
- Person page (20 Dec 2026, `profile-page.js`, server `supabase/tx/public_page_20261220.sql`, NOT applied): `profiles.handle` text (unique, `^[a-z0-9][a-z0-9._]{2,23}$`, not `page_reserved`), `profiles.page_public` boolean default false. RPCs: `page_me()` -> `{handle,on,ok}`; `page_handle_free(p_handle)` -> `ok|mine|taken|bad|reserved`; `page_set(p_on, p_handle)` -> `{ok,on,handle}` or `{ok:false,why}`; `page_link(target)` -> handle only when public; `public_page(p_handle)` (anon too) -> `{missing}` | `{private}` | `{handle, uid (signed in only), name, avatar (https), look, bday ('0004-MM-DD'), mbti, lv, followers, meals_n, meals:[{id,src,lvl,n,md,ts}] (60 newest, never the caption)}`; `public_recipe(p_id, p_lang)` (cached recipes of public pages only). Window API: `LowiProfilePage.open(uid, name, {from})`, `.openHandle(handle, {visitor, root})`, `.linkOf(uid)` -> Promise<url|''>, `.myLink()` -> url|'' (sync), `.close()`; `LowiPublicLink.profile(handle)` -> `https://lowispike.com/@handle`. Phone: `localStorage['lowi.follow.after']` = `{h, at}` (a visitor's Follow, done after sign-in, 7 days); the app reads `?u=<handle>`.
- Creator page kit (24 Dec 2026, `page-kit-core.js`, `page-kit.js`; server `supabase/tx/page_kit_20261224.sql`, applied 24 Dec 2026; it runs after `public_page_20261220.sql`): table `public.page_kits (user_id uuid pk -> auth.users, kit jsonb, updated_at)`, RLS on with NO policy and no rights for anon/authenticated (a table, not a `profiles` column, because members can read each other's `profiles` rows and a kit may hold a postal address). The kit, every part optional, unknown keys dropped: `{v:1, bio<=160, links:[{t<=60, u https, s?<=40, k? shop|news|podcast, ad? true, f? true (pinned, one), m? own meal photo URL}] (max 24), social:{instagram|tiktok|youtube|pinterest|facebook|x|threads|twitch|spotify|website: https}, contact:{email?, show? true (the address itself is shown: on the Contact tile and in the About box; until 24 Dec 2026, night, under the name), form? true (reserved for the relayed contact form)}, codes:[{brand<=40, code<=30, note?<=60, u? https}] (max 8), legal:{mode form|link|none, name<=80, stage<=60, biz? true, co<=80, street<=80, zip<=12, city<=60, country<=60, email, email_show? false, phone<=30, vat<=20, small? true, resp<=120, url? https (mode link), privacy_url? https}}`. Links are https only, <= 500 characters, plain URL characters (`URL_RE`); text is stored as text and escaped when drawn. ONE rule in two places that must stay equal: `LowiPageKitCore.clean(raw, {uid})` -> `{kit, errors:[{at, why}], ok}` and SQL `page_kit_clean(kit, uid)` (raises SQLSTATE `PKIT1`, message `page_kit|<at>|<why>`; why = long|url|mail|many|need|kind|photo|shape|big). RPCs: `page_kit_set(p_kit jsonb)` (members, `auth.uid()` only) -> `{ok:true, kit}` or `{ok:false, why, at}` (also why notallowed|noprofile); `page_kit_me()` -> `{kit, on, ok}`; `page_kit_of(target uuid)` (members) -> kit only while that page is public; `public_page(p_handle)` now also returns `kit` for a public page (the 20 Dec definition plus that one key). Window API: `LowiPageKitCore` (`clean, view, empty, hasLegal, advice, fixUrl, socialUrl, footHTML, legalHTML, LIM, TX, IC`, and since 24 Dec 2026, night, the bento box: `slots, recipeShape, bento, mosaic, bentoHTML, headHTML, tileHTML, socHTML, recipesHTML, boxWrap, boxHTML, gridHTML, allHTML, CAP, SIZE, isVideo, handleOf`; `hasLinks, pinned, introHTML, topHTML, linksHTML, tabsHTML` are gone with the stacked page. The bento box stores nothing new and calls nothing new: the same kit, the same functions), `LowiPageKit.edit()` (the editor "My page"), `.rowHTML()`, `.legal(kit, name, from)`, `.status()`; `LowiProfilePage.kitFor(el)`, `.kitSaved(kit)`, `.myMeals()`, `.feedLinksHTML()`; `LowiR2.sheet(html, {guard})`: `guard() === false` keeps a page open when Back is pressed (unsaved changes). Nothing is stored on the phone. No click counting, no XP. 25 Dec 2026: the server also keeps `g` and `p` on a link, see "Link pictures" below.
- My page guide (24 Dec 2026, `page-guide-core.js`, `page-guide.js`): writes the SAME kit through the same functions (`page_kit_me`, `page_kit_set`; `page_me` / `page_set` for "Let everyone see my page"); no new server data, `page_kit_20261224.sql` unchanged. What the guide writes differently from the old form: no `f` (the first link is the one on top; an old `f` link is moved to the first place when the kit is opened), `contact.show` only from the home's switch, `legal.biz: true` when she answers "Yes" to earning money. localStorage `lowi.pagekit.draft.v1` = `{v:1, uid, at, kit, ans:{src, imported}, stack:[view...]}`: the unsaved guide on this phone, read only for the same member and for 30 days (`C.read`), removed after the save; what an import found is never stored. It can hold a postal address typed for the Impressum, so it is local only and never part of a backup. 25 Dec 2026 (DECISIONS.md "the editor is the box"): the editor draws the box and changes what a tap does; the kit, a link's shape (`{t,u,s?,k?,ad?,f?,m?,p?,g?,c?}`), the functions and what the phone stores are unchanged. A tile's `ref` (`l<i>`, `l<i>.<j>`, `s:<net>`, `x:...`) exists only while the editor draws and is never stored. The draft's `stack` no longer holds `home` (an old draft drops it when read).
- Edge function `page-import` (24 Dec 2026, `supabase/functions/page-import/{index,handler,core}.ts`, deployed 24 Dec 2026, version 2 since 25 Dec 2026; `core.ts` is `page-import-core.js` between its `@core` marks, written by `node scripts/sync-page-import-core.cjs`, compared by `tests/page-guide-20261224.test.cjs`). Deploy like the other functions with JWT verification off (it checks the caller itself): add `page-import` to `supabase/tx-functions.txt`, or `supabase functions deploy page-import --no-verify-jwt`. Secrets: only the three every function has (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`); SQL: none new (it uses `fn_rate_take` from `rate_media_20261209.sql`; if that is missing the limit is not enforced, the function still works). Request: `POST {url, src?}` with the member's `Authorization: Bearer` (body at most 2,000 characters; `url` at most 200: a Linktree or Beacons link, or a bare name with `src` `linktree` | `beacons`). Answers: 200 `{ok:true, src, name, bio, email?, links:[{t,u,sub?}], social:[{k,u}]}` (at most 60 links, 20 profiles; text and https links only, no id; 25 Dec 2026: plus `links[].pic?`, `avatar?`, `picsSkipped`, see "Link pictures" below); otherwise `{ok:false, why}`: `signin` 401 (no session or a guest session), `link` 400 (not an address we read; costs nothing), `body` 400, `limit` 429 (10 an hour per member, 600 an hour in all), `notfound` / `empty` / `redirect` / `big` 422, `slow` 504, `fetch` 502, `method` 405. Never 404: to the app a 404 means "not deployed" and it carries on without the bring-over. The server only ever requests `https://linktr.ee/<name>` or `https://beacons.ai/<name>` (name `[a-z0-9._-]{1,60}`, built by the server, `redirect: 'manual'`, a redirect only to another name on the same host and at most twice, 8 s over headers and body, 1.5 MB, no cookies, a plain browser User-Agent), follows none of the links it finds, logs nothing and stores nothing (this action; the picture action below writes picture files). CORS: the app's origins only.
- Link pictures (25 Dec 2026; server side deployed and applied 25 Dec 2026; the app uses it since the same day, see "Link pictures, the app" below). (1) Kit: `supabase/tx/page_kit_pics_20261225.sql` (run after `page_kit_20261224.sql`; `create or replace` of `page_kit_clean` only; check: `supabase/tx/page_kit_pics_check_20261225.sql`, read-only, every answer `true`) keeps two more optional keys on a link: `p` = the link's picture in our storage, exactly `https://vnfwmifmsfecascwaody.supabase.co/storage/v1/object/public/media/<own member id>/link-[A-Za-z0-9_-]{4,80}.(jpg|jpeg|webp|png)` (anything else: `page_kit|links.<i>.p|photo`, i.e. `page_kit_set` answers `{ok:false, why:'photo', at:'links.<i>.p'}`); `g` = a label on the big tile, text, at most 16 characters (`why:'long'`, `at:'links.<i>.g'`). A link carries `m` or `p`; when both are sent `p` is kept (`m` is still checked). `LowiPageKitCore.clean` keeps both by the same rule since 25 Dec 2026 (`PIC_RE` is the SQL pattern as text, `LIM.tag` is 16; `tests/page-pics-app-20261225.test.cjs` compares them and replays the check file's cases). (2) Reader: `LowiPageImportCore.parse` / `run` and so the answer of `POST {url, src?}` also carry `links[].pic?` and `avatar?` (https addresses on a host of `PIC_HOSTS` in `page-import-core.js`: `{linktree: ['ugc.production.linktr.ee'], beacons: []}`, not yet confirmed against a live page; read from `links[].thumbnail`, `.thumbnailUrl`, `.modifiers.thumbnailUrl`, `.modifiers.thumbnailImage` and `account.profilePictureUrl`) and always `picsSkipped`, a number: pictures the page offered on a host the list misses. New in the core: `PIC_HOSTS`, `PIC_BASE`, `PIC_KINDS`, `picUrl(v, src?)` -> address or `''`, `picKind(bytes)` -> `'jpg'|'png'|'webp'|''`, `fetchPic(url, fetch, {ms?, max?})`, `LIM.pics` 24, `LIM.picBytes` 1,500,000, `LIM.picMs` 5,000, `LIM.picsAtOnce` 4, `LIM.picsMs` 20,000. (3) Edge function `page-import`, second action: `POST {pics: [address, ...]}` with the member's `Authorization: Bearer`, 1 to 24 strings, body at most 14,000 characters. Answer 200 `{ok:true, pics:[{from, to} | {from, why}]}`, one entry per address in the order sent (`from` = what was sent, cut at 500 characters; the same address twice is read once): `to` = `https://vnfwmifmsfecascwaody.supabase.co/storage/v1/object/public/media/<caller's member id>/link-<first 20 hex of the SHA-256 of the bytes>.<jpg|png|webp>` (exactly what `p` accepts); `why` = `link` (not https on a listed host: never requested) | `redirect` (none is followed) | `notfound` | `big` (over 1.5 MB) | `type` (not a JPEG, PNG or WebP by its first bytes; SVG and HTML are refused whatever the header says) | `fetch` | `slow` (5 s for one picture or the call's 20 s were over) | `store` (our storage did not take it). Otherwise `{ok:false, why}`: `signin` 401, `body` 400 (not a list of 1+ strings), `many` 400 (more than 24), `limit` 429, `method` 405. One call = one take of the bring-over's counter (`page-import:<hour>`, 10 an hour per member, 600 in all); a call in which no address is on the list costs nothing. Storage: bucket `media` (public), object `<member id>/link-<20 hex>.<ext>`, written with the service role, upsert, `cache-control: max-age=31536000`, the content type of the bytes; bytes unchanged. No table row, no log line. IO for tests (`handler.ts`): `io.pic(url, init)` = the picture host, `io.put(path, bytes, type)` -> boolean = the write; `pics(list, uid, io, {ms?, total?, max?})` is exported.
- A preview for podcast and video (25 Dec 2026, `page-kit-core.js`, `profile-page.js`; DECISIONS.md "a preview for podcast and video"). No new table, function, bucket, kit key or server call; nothing is stored. `mediaOf(u)` -> `{ svc: 'spotify' | 'youtube', kind, id, src }` or `null`: whole-string patterns on the link's own text (https, the host spelled out, the service's id alphabet and length, a plain query), `src` is always `https://open.spotify.com/embed/<show|episode|playlist|album|track>/<22>` or `https://www.youtube-nocookie.com/embed/<11>` / `.../embed/videoseries?list=<id>`. A tile's slot from `slots()` gains `media`, `mk: 'play:<n>'` and `own` (the person's second line) only for such a link without things inside; `boxHTML(B, 'play:<n>')` is the preview panel (no frame in it); `playerHTML(B, key, { l })` -> `{ svc, src, title, note, html }` or `null`, the frame made on the tap: `loading="lazy"`, a title, `sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation"`, `allow="autoplay; encrypted-media; fullscreen"` (YouTube also `picture-in-picture`), `referrerpolicy="no-referrer"` for Spotify and `strict-origin` for YouTube (its player refuses to play without a referrer; only the site's origin is sent, never the page's address). Third parties: after the tap the visitor's browser talks to Spotify or YouTube directly; before it, to neither. The pages carry no Content-Security-Policy, so none was changed.
- Link pictures, the app (25 Dec 2026, `page-kit-core.js`, `page-guide-core.js`, `page-guide.js`, `page-kit.js`; DECISIONS.md "every tile can have a picture"). No new table, function, bucket or kit key. (1) Kit rule: `LowiPageKitCore.PIC_RE` (a link picture; `[1]` = the member id of the folder), `ownPic(v)` (a link picture or a meal photo of our storage), `picOf(link)` = `p`, else `m`, else `''`; `clean(raw, {uid})` keeps `links[].p` only for `PIC_RE` and, when `uid` is given, only the person's own folder (`{at:'links.<i>.p', why:'photo'}`), drops `m` when `p` is kept, and keeps `links[].g` (text, `LIM.tag` = 16, `why:'long'`). Reading someone else's kit passes no `uid`: any member's folder of OUR storage draws, nothing else. `promote()` leaves a link with `p` a link. (2) Drawing: slot objects from `slots()` carry `pic` (was `m`) and, on the big tile only, `g`; a network group carries the `pic` of its first channel that has one (still in the data; since 25 Dec 2026 the page's network tile does not draw it, DECISIONS.md "network tiles are our own design"; a fourth or later network's ordinary tile has `pic: ''`). Markup: `<img class="pb-pic pb-lp">` in `.pb-hp` (big) or `.pb-th` (medium, small), `<img class="pb-bg pb-lp">` on a channel tile inside a network's opened box (until 25 Dec 2026 also on the page's network tile); the tray carries `--pb-high: <px>` (the big tile's height). `profile-page.js` listens once for `error` / `load` of `img.pb-lp` (capture): a failed one is removed with the tile's `has-pic`, a loaded one gets `is-in`. (3) Upload from the link sheet: `LowiPageKit.io.upload(path, blob)` -> `{ok:true, url}` | `{ok:false, why}` (`auth` | `path` | `store` | `net`), never throws; it sends only `path` = `<my member id>/link-<20 lowercase hex>.jpg` with a JPEG blob, through `storage.from('media').upload(path, blob, {contentType:'image/jpeg', upsert:false, cacheControl:'31536000'})` with the member's own session, and answers `getPublicUrl(path)`. The blob is made on the phone (`LowiPageGuideCore.PIC`: `side` 800, `q` 0.85, `max` 400,000 bytes, `steps`, `src` 25 MB = the biggest file opened, `ms` 25,000, `n` 24; helpers `picFit`, `picKind`, `picId`, `picPath`, `picIs`). The kit gets `p` only when the answer is the address of exactly that path in the person's own folder, and only with the sheet's Save (`page_kit_set`). Whether the storage policy of bucket `media` lets a member write `link-*` into their own folder is not in this repository (the chat's photo upload writes into the same folder with the same call); a refusal shows "The photo did not upload. Please try again." (4) Bring-over: `LowiPageGuideCore.found()` items carry `pic?` (the other page's address, for the one call only: never drawn, never stored, not part of the draft); `picAsk(items, off, ok)` -> the ticked links' addresses, each once, at most 24; ONE `POST {pics:[...]}` to `page-import` (25 s at most in the app, one more take of the 10 an hour); `picMap(answer, asked, uid)` -> `{map:{from:to}, asked, copied, failed}` counts only a `to` that is `PIC_RE` in the caller's own folder for a `from` that was asked; `absorb(kit, items, off, map)` sets `p`. `avatar` is ignored. Console: at most one `console.info('[page] pictures brought over', {asked, copied, failed, skipped})` per bring-over, only when `failed` or `skipped` is above 0, never an address. Nothing new in localStorage.
- Things inside a link (25 Dec 2026, DECISIONS.md "a link can open like a box"; server `supabase/tx/page_kit_box_20261225.sql`, NOT applied yet: it must be applied before the app release; run after `page_kit_20261224.sql` and `page_kit_pics_20261225.sql`; `create or replace` of `page_kit_clean` only; check: `supabase/tx/page_kit_box_check_20261225.sql`, read-only, one row of 29 answers, every one `true`). A link keeps one more optional key: `c` = 1 to 6 things `[{t<=60, u https, s?<=40, p? link picture in the own folder, m? own recipe photo, ad? true}]`; every other key of a thing is dropped, `p` wins over `m`, `c: []` / `null` store nothing. A thing may not carry `c` (`page_kit|links.<i>.c.<j>.c|shape`); more than 6 in a link or more than 24 on the whole page: `page_kit|links.<i>.c|many`; not a list: `links.<i>.c|shape`; a thing that is not an object: `links.<i>.c.<j>|shape`; its fields: `links.<i>.c.<j>.<t|u|s|m|p>` with `need`, `long`, `url`, `photo` as for a link. Things do not count towards the 24 links. No new table, function, grant, bucket or policy. App: `LowiPageKitCore.LIM.inside` = 6, `LIM.insideAll` = 24; `clean()` mirrors the checks in the same order and leaves a refused thing out; `promote()` leaves a link with `c` a link; `slots()` gives such a tile `c` (`[{t, s, u, icon, pic, ad}]`), `ck` = `in:<n>` (numbered in the page's order) and `line`; `hasIn(x)`; `boxHTML(B, 'in:<n>', {l})` draws its box (the link itself first, named "Website" or the known service's name). `page-guide-core.js`: `insideOf`, `insideN`, `insideRoom`, `insideFull` (`''|'link'|'page'`), `thingOf(v, {fresh})`, `setThing`, `dropThing`, `moveIn`, `foundIn(import, kit, i)`, `absorbIn(kit, i, items, off, pics)`. Public page: `history.state.pbBox` is `1` for a box and `2` for a box opened from inside "More links". No new localStorage key (the guide's draft holds the kit as before).
- The order of the networks' boxes (25 Dec 2026, DECISIONS.md "channels change places"; server `supabase/tx/page_kit_order_20261225.sql`, check `page_kit_order_check_20261225.sql`): one more optional key at the top of the kit, `no`: a list of network names (instagram, tiktok, youtube, pinterest, facebook, x, threads, twitch, spotify; never website), each once, read from the first 20 entries. Not a list is refused (`page_kit|no|shape`); an unknown name, a name twice or something that is not text is dropped without an error; an empty result stores nothing. The page shows the named networks first, in this order. On a kit that carries `no`, a plain account link that stands after another link of its network stays a link (it is not taken for the network's symbol), so the links' own order is the order of a network's channels. Written only by the editor's Move (`page-guide-core.js` `swap`).
- Old profile links (20 Dec 2026, one-door part A; server `supabase/tx/page_by_uid_20261220.sql`, NOT applied): `public.page_by_uid(p_uid uuid)` for anon and members answers `{handle}` only while that person's page is on, else `{private:true}` or `{missing:true}`. `localStorage["lowi.follow.after"]` is now `{h, at, f, m}`: `f:false` = do not follow (a recipe wish), `m` = the meal to open after sign-up; set only while the sign-up sheet is open on the visitor page. `localStorage["lowi.door.go"]` `{at, why, n, then}` (30 minutes): the wish the sheet keeps for the app.
- One door, part B (20 Dec 2026), this phone only: `localStorage lowi.door.go` = `{at, why, n, email, then}` (a wish and the typed email carried from a person's page into the app, 30 minutes, removed when used); `lowi.door.prov` = the sign-in providers the server reported (public settings, six hours); `lowi.install.asked` = time the one automatic Home Screen question was used; `sessionStorage lowi.door.auto` = the sheet already opened by itself this visit. `lowi.playfirst` "1" / "played" now only means "a visitor" (no store page). Server read: GET `auth/v1/settings` with the publishable key; no new table, function or write.

- 20 Dec 2026 (profile-one): no new storage and no new server call. Contracts used: `LowiMeal.open(post, { list: [post, ...] })` (list = the grid's meals in grid order; older meal pages ignore it); `LowiAmpel.pct(detail, lvl)` -> a number 0..100 or null (missing: the profile hides its percent cell); `LowiAmpel.html({ md, lvl }, { size: 'xs' })` for the tile chip. `posts.meta.ai` (above) is no longer written from the app: the ✨ Words button and fy-ai.js are gone; lowi-ai `fyfill` still exists on the server and `ask` still reads what is already stored.

- My days (20 Dec 2026, stats): reads only what the app keeps (see ARCHITECTURE.md). A photographed plate = an `S.logs` entry with `photo`, `ai` or `via: 'photo'`. One new key, this phone only (not `lowispike.*`, so it does not travel with the account): `localStorage["lowi.mystats.fy.v1"]` = `{ 'YYYY-MM-DD': 1 }`, the days a For You idea (a `.fy-slide`, not the end card) stayed on screen for two looks 4 s apart; at most 60 days. No XP, no server call, nothing sent.

- **Secret Santa organiser overview (22 Dec 2026):** `santa_overview(p_token, p_admin)` returns `{drawn, people:[{id, name, age, wishes, to, budget}]}` to the organiser only (the event's admin key or the signed-in creator); read-only, no PINs. `supabase/tx/santa_overview_20261222.sql`.

- **Rooms (24 Dec 2026):** three additions, this phone only, never sent anywhere. `localStorage['lowi.rooms.last']`: one word (`days` / `kitchen` / `move` / `cycle`), the room the fourth tab opens with. `localStorage['lowi.steps.said.v1']`: `{day, lvl}`, the steps range the person said last today. `S.health.cyc.later`: optional `1` ("I don't know") or `2` ("I have not had a period yet"), stays inside private `health`. Kitchen keys and shapes are unchanged. `LowiCycle.syncOff` switches a legacy cloud copy of the cycle off. New public calls: `LowiWardV3.room()`, `rooms()`, `focus(k)`; `LowiCycleWidget.canShow()`, `mount(slot)`, `isHidden()`, `back()`; `LowiKitchen.frontHTML()`, `icon(name)`.

### Creator pages: an account the owner prepares and hands over (25 Dec 2026, branch `creator-prep`, NOT deployed; DECISIONS.md "the owner prepares a creator's page and hands it over with one link")

- **Table `public.creator_preps`** (`supabase/tx/creator_prep_20261225.sql`): `user_id uuid` primary key (references `auth.users`, deleted with the account), `label text` (1 to 60, the name the owner typed), `username text` unique (3 to 30, `^[a-z0-9]+([._-][a-z0-9]+)*$`), `created_by uuid`, `created_at`, `claim_hash text` (64 hex or null, unique: the SHA-256 of the open hand-over link's token; the token itself is stored nowhere), `claim_lock timestamptz` (a hand-over in progress; runs out after 2 minutes), `handed_at timestamptz` (set once; then the row is closed). Row level security is on with NO policy and every right is revoked from `anon` and `authenticated`: only the function (service role) reads or writes it. No password, no e-mail of hers is in it.
- **`public.creator_prep_end_sessions(p_user uuid)`** (security definer, service role only): deletes the sign-ins of an account, and only of one that is listed in `creator_preps`.
- **`public.creator_prep_page(p_user uuid, p_name text, p_kit jsonb)`** (security definer, service role only): refuses (`{ok:false, why:'no'}`) unless `p_user` is listed and not handed over. Makes the account's `profiles` row when it is missing (`insert into public.profiles (id, name) values (p_user, <name, 60>) on conflict (id) do nothing`; an existing row is never changed). With `p_kit` null that is all (`{ok:true}`). With a kit: `page_person_ok(p_user)` must be true (`notallowed`), the kit goes through `page_kit_clean(p_kit, p_user)` and is stored in `page_kits` exactly like `page_kit_set` does (`{ok:true, kit}`, or the cleaner's refusal and nothing stored).
- **`page_reserved`** gets one more word: `claim` (the folder of the hand-over page can never be someone's link name; the same in `profile-page.js` `RESERVED`).
- **The account**: created through the admin API with `email = <username>@prep.lowispike.com`, `email_confirm: true`, `user_metadata {name: <label>}`, `app_metadata {lowi_prep: true, lowi_prep_label: <label>}`. No `lowi_test`. `app_metadata` can only be set by the server; the app reads it from the session to show "Prepared page: <label>" (`creator-prep-core.js` `prepOf`). At the hand-over: her e-mail (confirmed), her password, `app_metadata {lowi_prep: false, lowi_prep_label: null}`.
- **Edge function `creator-prep`** (`supabase/functions/creator-prep/{index,handler}.ts` plus four generated files, see below; verify_jwt off like the others; keys only from `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`; it logs nothing). `POST` JSON `{action, ...}`, at most 2000 bytes. HTTP status: 200 for every answer, except 405 `method`, 400 `body`, 403 `no`, 429 `limit`, 500 `fail`. Whoever is not allowed always gets the same `{ok:false, why:"no"}`.
  - Anyone with the link: `peek {t}` → `{ok:true, name, handle, public}` or `{ok:false}` (one answer for every link that is not good); `claim {t, email, password}` → `{ok:true}` or `why`: `link` · `email` · `password` (8 to 72) · `taken` (the e-mail has an account; the link stays good) · `busy` · `limit` · `fail`. Limits per hour: peek 60 per caller address, 30 per link, 600 in all; claim 20, 10, 300.
  - The signed-in prepared account itself: `claim_self {email, password}` → the same as `claim`, for the account of the caller's own token and no other (`no` for everyone else).
  - The owner (`is_app_owner()` asked with the caller's token): `create {label, username, linktree?}` → `{ok:true, id, label, username, password, links, pictures, why?}` (`why` only when a Linktree was given and did not come over: `limit` · `notfound` · `empty` · `redirect` · `big` · `slow` · `fetch` · `kit` · `notallowed` · `profile`); refusals `name` · `username` · `link` (the Linktree name is none; nothing is made) · `taken` · `full` (20 open pages) · `limit` (10 a day) · `fail`. `list` → `{ok:true, preps:[{id, label, username, created_at, handle, public, state: "ready"|"link"|"handed", handed_at}]}`. `newpass {id}` → `{ok:true, username, password}`. `handover {id}` → `{ok:true, link: "https://lowispike.com/claim/#t=<43 signs>"}`. `cancel {id}` → `{ok:true}`. `remove {id}` → `{ok:true}` (account, rows and pictures, through `lowi_delete_account`). `state` when the account is handed over or no longer ours; 120 owner calls an hour.
- **Generated files in the function's folder** (`node scripts/sync-creator-prep-core.cjs`, `--check` compares): `core.ts` (= `page-import/core.ts`), `page-import.ts` (= `page-import/handler.ts`), `kit-core.ts` (`page-kit-core.js`), `guide-core.ts` (`page-guide-core.js`). Run it after `scripts/sync-page-import-core.cjs` whenever one of the four sources changes, and redeploy both functions.
- **Phone keys** (`index.html`, cloud module; DECISIONS.md "one phone, two accounts, nothing crosses"): `lowi.data.owner` = the id of the account whose data lies on this phone (set when a real account's data is here; removed by sign-out with everything else); `lowi.acct.enter` = an account id, set by `claim/claim.js` right after it signed her in, read once at the app's start and removed (the start then loads that account's own copy). Neither is synced. `lowi.health.<account>` (existing) is now also written by the wall before it empties the phone.
- **The hand-over page** `claim/` (`index.html`, `claim.css`, `claim.js`; loads `creator-prep-core.js` and the vendored Supabase client; no build id on its files): talks only to the project's own host (its CSP allows nothing else), stores nothing but the session after a successful hand-over.

### Remix (27 Dec 2026, `studio/remix-core.js`; NOT deployed; DECISIONS.md "27 Dec 2026: Remix")

On this phone only (nothing of it is in the account, the backup or the cloud):

- localStorage `lowi.studio.remix.v1`: the remixes, newest first, at most 20. One remix: `{id 'rx…', ts, up, at: 'why' | 'thing' | 'you' | 'script' | 'frames' | 'clips' | 'done', auto, src: {id, link, creator, views}, words: {transcript, onscreen, caption}, read: {hook, hookKind, why, beats: [{k, what}] (3 to 5), voice: {pace, tone: [], how}, look, lookSay}, thing: '<id of a thing>', look, scenes: [{beat, act, say, pic: 'none' | 'busy' | 'ok' | 'fail', vid: 'none' | 'busy' | 'ok' | 'fail', op: '<the video job's name>', err}] (2 to 4), joined: '' | 'yes' | 'no'}`. Read back through `revive`: a picture or a video that was "busy" without a job name is "none" again; a video with its job name is fetched again; `at` is never later than what the remix holds.
- localStorage `lowi.studio.remix.things.v1`: "My things", at most 12: `[{id 'th…', name, gives, ts}]`.
- IndexedDB `lowi-remix`, store `files`: `thing:<id>` (the thing's photo, JPEG as base64), `pic:<remix>:<i>` (a scene's first picture, Blob), `clip:<remix>:<i>` (a scene's video, Blob), `final:<remix>` (the joined video, Blob). Deleting a remix or a thing deletes its files. Without IndexedDB the files live in memory for that visit.
- localStorage `lowi.ai.faces` (ai-media.js, unchanged): the person's own photos; Remix sends at most two.

Function `ai-media` (session required, origin list, the owner free; all as before). New:

- `{action: 'remix_read', words: {transcript, onscreen, caption}, lang}` → `{read}` (the shape above). Fewer than 8 words: 400 `too_few_words`. Members only (403 `members_only`); counted in `ai_usage` as `remix-read`, at most 40 Remix text requests a person a day (429 `limit`); no credits.
- `{action: 'remix_script', read, thing: {name, gives}, me: {about, bio, samples: []}, lang, src: '<the analysed video's words>'}` → `{scenes: [{beat, act, say}], dropped}`. `src` is never given to the AI: the answer is compared with it in code. Counted as `remix-script`; same membership and stop; no credits. 400 `bad_request`, 502 `ai_failed` after two tries.
- `{action: 'image', kind: 'scene', refs: [<the person's photos, 1 or 2>, <the thing's photo>], nMe, look, act, thing}` → `{image, mime, credits}`: 1 credit, back when no picture comes. Checked before the credit is taken (400 `bad_request`): a look from the list, 1 or 2 photos of the person plus exactly one of the thing, no health promise in `act`.
- `{action: 'video', kind: 'scene', image, mime, say, act, pace, tone: [], lang}` → `{op, credits}`: 20 credits, held by the job and back when it fails (as every `video`). Checked before the credits are taken: `say` has 1 to 20 words (400 `bad_request`) and makes no health promise and no customer's testimony (400 `claim`). `video_status` is unchanged.
- Every `video` request may carry `rid` (16 to 40 of a-z and 0-9, made by the phone and saved before it asks; lead's review, 27 Dec 2026). `{action: 'video_find', rid}` → `{op}`: the signed-in person's own job with that name, `''` when there is none; it costs nothing and tells nothing about other people's jobs. Stored as `public.ai_jobs.rid` (nullable; `supabase/tx/ai_jobs_rid_20261227.sql`, read-only check `ai_jobs_rid_check_20261227.sql`). On the phone a scene keeps `rid` and `ask` (when it asked) only while its video is being made without a job name yet, and `sps` (the ids of the Talking texts it was filmed with, at most 6).

No table, no column, no secret is new.

Second and third pass (27 Dec 2026, DECISIONS.md "27 Dec 2026: Make a video (AI)"; NOT deployed). The lines above still hold; these are added or changed:

- One video in `lowi.studio.remix.v1` also keeps: `kind: 'remix' | 'free'` (from a photo: `read` is `freeRead()`, `read.free: true`, `src` empty, it starts at `at: 'script'` and may have 1 scene), `noThing` + `topic` (no thing: what the video is about, at most 80 characters), `idea` (what happens, at most 200), `film: true` once "I film it" was chosen, `n` (scenes asked for, 2 to 4; 1 to 4 from a photo), `lookAi` + `lookWhy` (the look the script proposed and why), `lookSet` (the person chose a look themselves), `hooks: []` (first lines already tried, at most 8), `cap` (captions on, default true), `edit: '' | 'yes' | 'no'` (the cut with pauses removed exists), and per scene `cont: true` (its first picture is the last picture of the clip before). `read` also keeps `sec`, `wps`, `cuts: []`, `energy`, `frame` (the first picture's set-up in English, for the picture model), `frameSay` (the same in the creator's language, for the screen) and `from` / `to` per beat; all empty or 0 when the video could not be watched.
- IndexedDB `lowi-remix` also holds `cut:<video>:1` and `cut:<video>:0` (the finished video with pauses cut, with and without captions; each made once, on the phone). Deleting a video deletes them.
- Filmed takes are NOT stored here: they are Talking's takes (`studio/spoken.js`, its own stores), found by the scene's exact words (`StudioSpoken.load`, `takes(textId)`).
- `studio-ai` `words`: new optional `watch: true` → the answer also has `seen: {sec, timed: [{t, text}] (at most 80), cuts: [], energy: 'calm' | 'even' | 'lively' | 'high' | '', frame}`. Same request, same limits, same counting as `words`; without `watch` nothing changes.
- `ai-media` `remix_read`: also takes `seen` (the shape above, cleaned by `seenOf`: a cut after the end is dropped, every sentence of `frame` about who is in the picture is dropped) and answers the fields of `read` listed above. `wps` and the pace are counted from the words and `sec`, not taken from the AI.
- `ai-media` `remix_script`: also takes `n` (2 to 4; 1 only when `read.free`), `idea`, and `thing: {none: true, name: '<what the video is about>'}` instead of a thing; answers `{scenes, look, lookWhy}` (`look` '' when the answer is not a look that may be offered: without a thing only `hand`, `car`, `kitchen`, `drama`).
- `ai-media` `remix_hook` (new): `{read, thing, me, lang, scenes: [{say}], not: ['<first lines already tried>'], src, idea}` → `{say}`: only the first scene's words. Same membership, daily stop and counting as `remix_script` (`remix-script`); no credits; 502 `ai_failed` after two tries (a copied line, a claim or a line already tried is no answer).
- `ai-media` `image` kind `scene`: also takes `show` (false = no thing in this picture: then `refs` are only the person's photos; allowed for the looks that need no thing and for a mini drama, 400 `bad_request` otherwise) and `frame` (the set-up in words, scene 1 only). `thing` may be empty when `show` is false.
- What may not be said (`issues`, phone and server): also promised results, a body that changes (weight, sizes, skin) and other people noticing or asking, in EN / DE / ES: `result`, `review`.

Still no table, no column, no secret.

Evening (27 Dec 2026, DECISIONS.md "27 Dec 2026 (evening): one screen, a generator"; the server part NOT deployed by that change). The question pages became one screen; where these lines differ from the ones above, these hold:

- localStorage `lowi.studio.remix.v1`: what was made on the one screen, newest first, at most 20. One entry: `{id 'rx…', ts, up, kind: 'gen', mode: 'video' | 'photo', stage: 'watch' | 'write' | 'pics' | 'clips' | 'join' | 'done', run (a tap asked for it and it is not done), fail: '' | 'few' | 'limit' | 'claim' | 'credits' | 'off' | 'offv' | 'nokey' | 'busy' | 'pic' | 'picLost' | 'vid' | 'vid0' | 'gone' | 'paused' | 'ai', why (what Google said, at most 240, only with `fail`), prompt (the text as it was sent, for "Again"), typed (its words were typed, not written by the AI), n (the length asked for: 1 to 4 clips), src: {id, link, creator, views} (the "Like this" video, empty without one), words, read (as above, plus `moves: [{t, what}]`; `freeRead()` without a "Like this" video), look: 'own' | 'hand' | 'car' | 'kitchen' | 'drama' ('own' = none chosen), topic, idea, lookAi, lookWhy, hooks: [], cap, edit, joined, still (it began as a photo: "Make it move"), scenes: [{beat, act, say, pic, vid, op, err, cont, rid, ask, sps, pask (when its picture was asked for, kept only while no answer came)}] (a photo: 1; a video: 1 to 4), next: {scenes: [{beat, act, say}], look, hooks} (changes from "Change the words" that wait for "Make the video")}`. `stage` is worked out from what the entry holds (`stageOf`), never trusted from storage. `at`, `auto`, `thing`, `noThing`, `film` and `lookSet` are gone; an entry without `kind: 'gen'` (one of the question pages) is dropped when read, and its files are removed.
- localStorage `lowi.studio.remix.comp.v1`: the composer until it is sent: `{text, like: '<id of the Swipe file video>', mode: 'video' | 'photo', n (0 = the default length), cont: '<id of the video whose next 8 seconds are being written>'}`.
- localStorage `lowi.studio.remix.things.v1` ("My things") is removed when the screen opens; IndexedDB `thing:<id>` files go with it (every file whose entry is gone is deleted). No product photo is asked for, kept or sent.
- `studio-ai` `words` with `watch: true`: `seen` also has `moves: [{t, what}]` (what the body, the hands and the head do, in English, at most 12, `what` at most 90 characters, nothing about who is in the video).
- `ai-media` `remix_read`: `seen.moves` is cleaned by `seenOf` (a move with a word about who it is, out of order, after the end or making a claim is dropped) and answered as `read.moves`. `remix_script` and `remix_hook` take the read with them; the script prompt lists the moves scene by scene. `remix_script`: `n` is 1 to 4 for every video (the fewest scenes is 1).
- `ai-media` `image` kind `scene`: `look` may be `'own'` (only with `show: false`); `same: true` together with `frame` keeps the set-up's KIND of place (a car stays a car); `prev: true` (only with `show: false`) says the last entry of `refs` is this video's own first picture, so `refs` is the person's 1 or 2 photos plus that one. Any other number of photos: 400 `bad_request`. No picture of another video is accepted by any action.
- `ai-media` `video` kind `scene`: also takes `energy` ('calm' | 'even' | 'lively' | 'high'), `moves: ['<a move in words>']` (cleaned again, at most 4) and `silent: true` (then `say` may be empty: nobody speaks, `act` says what happens; with neither `act` nor `moves` the picture only comes alive).
- When Google refuses the app's key: 503 `{error: 'no_quota'}` (a 429 that names quota or billing, or a 400 / 403 that names billing, the free tier or a precondition; one rule, `off()`, for pictures, texts and videos), 503 `no_model` (no listed model exists), 503 `not_configured` (no key on the server), 429 `busy` (any other 429). Whatever was taken for that request is given back before the answer. The owner's answer also carries `detail` (Google's own sentence, at most 240 characters); nobody else gets it. The phone's `StudioAiMedia.call` puts both on the error it throws (`message`, `detail`).

Still no table, no column, no secret.


### Connect your AI (27 Dec 2026, evening; `studio/connect-core.js`, `supabase/functions/studio-mcp/`; NOT deployed; DECISIONS.md "27 Dec 2026 (evening): Connect your AI")

Tables (`supabase/tx/studio_connect_20261227.sql`; row level security on, no policies, nothing granted to `anon` or `authenticated`; only the function's service role reaches them):

- `studio_connect_links(id, uid → auth.users on delete cascade, token_hash, created_at, last_used, off_at, day, calls)`: `token_hash` is the SHA-256 of the link (64 hex characters, unique); the link itself is stored nowhere. At most one row per `uid` has `off_at` null. `day` / `calls` count that link's tool calls for the day. Links switched off for more than 30 days are forgotten when a new one is made.
- `studio_connect_queue(id, uid → auth.users on delete cascade, created_at, state, body)`: `state` is `waiting`, `taken` (the Studio took it) or `removed` (the assistant took it back); `body` is at most 16 KB. Rows that are no longer waiting go after two days.
- `body` of a queued script: `{v: 1, title, from: {id, link, creator, views} | null, look, lang, scenes: [{beat, act, say}], caption}`, already cleaned by the video maker's own rules.

Database functions (SECURITY DEFINER, `search_path` empty, execute for `service_role` only): `studio_connect_use(p_hash, p_max)` → `{uid, owner, over}` or null (unknown, switched off, or its person is no member), counting the call; `studio_connect_new(p_uid, p_hash, p_max)` → `{since}` or `{error: 'limit'}`; `studio_connect_off(p_uid)`; `studio_connect_state(p_uid)` → `{on, since, used, waiting}`; `studio_connect_queue_add(p_uid, p_body, p_waiting, p_day)` → `{id, waiting}` or `{error: 'full' | 'day' | 'bad'}`; `studio_connect_queue_set(p_uid, p_id, p_state)` → boolean. `supabase/tx/studio_connect_check_20261227.sql` reads the catalogue only and answers thirteen booleans.

Function `studio-mcp`, two doors told apart by the address:

- `POST /functions/v1/studio-mcp/<token>`, the assistant's door: the Model Context Protocol over HTTP, stateless, one JSON message in and one JSON answer out (no event stream, no session id). Revisions `2026-07-28`, `2025-11-25`, `2025-06-18`. A link that is not one → 404, empty, no headers. `OPTIONS` → 204 with open CORS (no cookies); an origin that is not `https` → 403; `GET` / `DELETE` → 405; over 64 KB → 413; a notification → 202; a batch → 400 `-32600`. In 2026-07-28: `server/discover`, the version and method headers must agree with the body (`-32020`), an unknown version → `-32022` with the supported list, an unknown method → 404 `-32601`. In the older two: `initialize` (answers with the client's version when it is one of the two, otherwise `2025-11-25`), `ping`, errors on HTTP 200.
- Tools, all answering `{content: [{type: 'text', text: <the same JSON>}], structuredContent, isError}`; a refusal or an argument that does not fit is `isError: true` with one plain sentence; an unknown tool is `-32602`:
  - `studio_overview()` → `{studio: {name, handle, niche, about, bio, language, voice_samples}, saved_videos, saved_with_words, backup: {state: 'ok' | 'missing', saved_at, own_videos, note}, rules: {clips, looks, languages, not_allowed, making}, queue: {waiting, max, per_day, scripts}, note}`
  - `swipe_search({query?, limit?})` → `{videos: [{id, link, creator, handle, views, hook, caption, transcript (excerpt), onscreen, saved, has_words, watched}], total, matched, note}`; strongest first by views; 10 by default, 20 at most.
  - `swipe_get({id})` → `{video: {..., transcript (full), watched?: {seconds, lines: [{t, text}], cuts, energy, first_frame, moves}}, note}`
  - `queue_video({title, from_id?, look, lang?, scenes: [{say, act, beat?}], caption?})` → `{id, title, scenes, waiting, message}`; `look` is one of `car, hand, drama, kitchen`; 1 to 4 scenes.
  - `queue_list()` → `{waiting, max, scripts: [{id, created, title, look, lang, scenes, from_id?, caption}]}`; `queue_remove({id})` → `{removed, id}`
  - `search({query})` → `{results: [{id, title, url}]}`; `fetch({id})` → `{id, title, text, url, metadata}`
  - Never in any answer: e-mail, photos, credits, payment data, the owner's notes on a video (`strategy`, `why`), another person's data.
- `POST /functions/v1/studio-mcp`, the Studio page's door, with the signed-in person's session (checked as `ai-media` does), members and the owner only: `{action: 'link_state'}` → `{on, since, used, waiting, saved, own, backed}`; `'link_new'` → the same plus `url` (the full link, this one time; any older link is switched off); `'link_off'` → `{on: false}`; `'queue_pull'` → `{rows: [{id, created_at, body}]}`; `'queue_done', id` → `{ok}`. Errors: 401 `sign_in`, 403 `members_only` / `origin`, 400 `bad_request` / `bad_action`, 413 `too_large`, 429 `limit` (20 new links a day), 503 `try_again`; no session at all → the same empty 404.
- Limits (`LIMITS` in `connect-core.js`): 600 tool calls a day per link, 20 scripts waiting and 50 queued a day per person, request body 64 KB (page door 4 KB).

For the video maker (`window.StudioConnect`, `studio/connect.js`): `pull()` → Promise of the waiting scripts as drafts, never rejects (signed out, no member, server away: `[]`); `done(id | draft | draft id)` → Promise of boolean. A draft comes from `StudioConnectCore.fromQueue(row, StudioRemixCore, now)`: id `'rxq' + the row's id without dashes` (the same every pull), the scenes with `say` and `act` and nothing made, `look`, `topic` (the title), no `src` (so nothing is watched or rewritten), and `queue: {id, title, caption, lang, at, from: {id, link, creator, views} | null}`; it passes the video maker's own `revive`. Nothing is written to the phone by `connect.js`: no key, no link.

No function that is already deployed changes. No new secret.

- The queue on the one screen (27 Dec 2026, evening, the lead's wiring): an entry in `lowi.studio.remix.v1` that came from the assistant's queue has id `rxq` + the queue row's id without dashes and carries `queue: {id, title, caption, lang, at, from, took}` (`remix-core.js` `queueOf` cleans it on every load: `id` must be the row's id, `from` is `{id, link, creator, views}` or null, `took` is true once the person made it, opened its words, opened it to film or deleted it). The composer's state `lowi.studio.remix.comp.v1` also keeps `gone`: the ids (`rxq…`, at most 40) of queued scripts the person deleted. `StudioConnect.queue()` → `{ok, list}` (`ok` false when the queue could not be asked; `pull()` is the list alone); `StudioConnect.done(entry)` marks the row `taken`. The screen calls `queue_pull` once when it opens and `queue_done` when the person acts on a script; neither spends anything.

- The person's own photos for AI pictures (27 Dec 2026, night; `studio/ai-media.js`): IndexedDB `lowi-ai`, store `kv`, key `faces` = at most 3 JPEG base64 strings; `localStorage['lowi.ai.faces']` holds the same list only when it has room (removed when it has not). On this phone only. `StudioAiMedia.onFaces(fn)` is called when the kept photos arrive after a start; `StudioAiMedia.pick(accept, capture)` puts its file field in the page. `StudioVM.blob(id)` gives a B-roll's clip file.

### Which model makes it, and your own key (27 Dec 2026, night; NOT deployed)

DECISIONS.md "27 Dec 2026 (night): which model makes it, and your own key". Everything above still holds; a request that names no model and sends no key is answered as before.

- `studio/remix-core.js` `MODELS`: `{id, provider: 'google' | 'fal', name, line: [EN, DE, ES], secs, usd, src, credits}` (+ `fal: {app, img, dur, more}` for marketplace models). `credits` is computed (`creditsOf`), never typed.
- `ai-media` `{action: 'models', own?}` -> `{ok, models: [{id, provider, name, secs, credits, picture, own}]}`: what is on for this person, in list order. Members and owner (403 `members_only` otherwise). Asks no provider, takes nothing.
- `ai-media` `video`: also takes `model` (an id of the list; none = `veo`; unknown = 400). Answers `{ok, op}` where `op` is OUR name for the job, `veo/<32 hex>` or `fal/<32 hex>` (within `[A-Za-z0-9/_.-]{3,300}`); jobs from before keep Google's own name and are still answered.
- `ai-media` `image` kind `scene`: also takes `model`; with a marketplace model the picture is made by the marketplace's picture model (2 credits; 1 at Google as before).
- `own` in the body of `image`, `video`, `video_status`, `models`: `{fal: '<key>'}` and/or `{google: '<key>'}`, the person's own key for that provider (`[A-Za-z0-9_.:-]{20,200}`). Used for that one request; never stored, logged or echoed. With it: 0 credits, the app's key untouched. A job started with one must be asked about with one (`video_status` without it: 401 `own_key`; the job is not lost). `video_find` needs no key.
- New refusals: 401 `own_key` (not a key, or the provider refused it; nothing taken), 402 `own_money` (the person's account there has no money; nothing taken), 403 `members_only` (an own key from someone who is no member). `no_quota` / `not_configured` (503) as before, now also for the marketplace's key; `not_configured` also for a model named in `AI_MODELS_OFF`.
- Table `ai_jobs` (service role only, RLS on, no policies): + `provider text`, `model text`, `own boolean not null default false`, `ref text` (the provider's address or name to ask about the job), `result text` (the provider's address of the result). No column holds a key. `supabase/tx/ai_jobs_provider_20261227.sql`, checked by `supabase/tx/ai_jobs_provider_check_20261227.sql`. A row is written before the provider is asked; closing it is one write that only succeeds while `state = 'running'`.
- Secrets: `FAL_KEY` (the marketplace; without it only the app's own model is on), optional `AI_MODELS_OFF` (ids with commas between them, switched off for the app's key).
- Phone: `localStorage` `lowi.studio.ownkey.v1` = `{fal?: '<key>', google?: '<key>', bad?: ['fal' | 'google']}` (studio/ai-media.js is the only file that reads or writes it; not in any backup, wiped at sign-out). `lowi.studio.remix.comp.v1` also keeps `model`. An entry in `lowi.studio.remix.v1` keeps `model` and `own: true` (yes or no, never a key) from the tap that started it.

- 27 Dec 2026 (night): `supabase/tx/ai_jobs_revoke_20261227.sql` was run: `ai_jobs` no longer carries the default grants for anon and authenticated (row security already kept phones out); the check now answers true on every line.
- XP ledger (27 Dec 2026, night): new src `ride-best`, event id `ride-best:<day>`, 1 to 30 XP, once a day, when a finished game beats the phone's own best (`stream-ride.js` `payRide`).
- XP ledger (27 Dec 2026, night, the owner's point system): `ride` has no limit a day and is multiplied by how the game was played (x2 body, x3 treadmill); `ride-best` event id is now `ride-best:<day>:<n>`, 2 to 100 (10 for a top-three score); new src `community-photo`, event id `community-photo:<day>`, 500 XP, once a day (`community-chat.js` `payPhoto`).

### Tab orders (27 Dec 2026; `bar-order.js`, `community-tab-order.js`, `cook-tab-order.js`; DECISIONS.md "tabs move everywhere")

All in `localStorage`, all under `lowispike.*`, so the account backup (`user_state`, `index.html` `syncedKey`) carries them. Each value is a JSON array of tab names. The Studio page is on the same site and writes the same store; its key reaches the account with the app's next backup.

| Key | Bar | Names (usual order) | Opens on the first? |
|---|---|---|---|
| `lowispike.bar.dock` | bottom bar | `foryou`, `home`, `widgets`, `studio` | no (`LowiLaunch` decides the opening screen) |
| `lowispike.bar.rooms` | widget room | `days`, `kitchen`, `move`, `cycle` | no (the room you left, `lowi.rooms.last`) |
| `lowispike.bar.studio-top` | Creator Studio top bar | `swipe`, `me`, `dl`, `school` | no (`lowi.studio.hubtab` for the visit, else Swipe file) |
| `lowispike.bar.<name>` | the older bars in `BARS` (`misty-sheet`, `misty-hub`, `micro-book`, `wardrobe`, `spike-catch`, `store-picks`, `studio`, `studio-profile`) | the bar's own names | no |
| `lowispike.community.tabs` | Community | `room`, `chat`, `fy`, `rank` | yes |
| `lowispike.cook.tabs` | Cook | `shuffle`, `swipe` | yes |

- Reading heals (`bar-order.js` `heal`, `order`; `normalize` in the other two): a name that is not a tab is dropped, doubles go, a tab the list does not know comes after the others, a broken value is the usual order. A tab that is away when an order is saved keeps its place (`keep`).
- A key is absent while the bar is in its usual order (a save equal to the usual order removes it). `LowiBarOrder.changed()` is true when any bar of the list, Community or Cook is not in its usual order; `LowiBarOrder.reset()` removes every `lowispike.bar.*` key and the two own keys and redraws; other windows of the app follow through the `storage` event.
- `lowispike.bar.weight` and `lowispike.bar.ritual` are no longer read (those two bars do not move any more); `reset()` removes them.

### Water and the fasting score (27 Dec 2026, DECISIONS.md "water logging is gone, and Today's day score is meals, moving, shopping")

- **Nothing is written.** `LowiVitalsBridge.water(id, kind)` returns 0 at its first line (`NO_WATER`): no change to `lowi_fast_v1`, no ledger entry, no `lowi:water` or `lowi:care` event. `LowiSpirit.water(kind)` returns `false`. `LowiWaterDoor.open()` returns `false`.
- **Nothing is deleted.** `lowi_fast_v1` keeps `water` (`{ 'YYYY-MM-DD': cups }`), `waterEvents`, `waterAmt`, `waterBottle` and `hist` as they were; `lowispike.water.bottle.v1` stays; the account backup still carries them. Old ledger entries with `src: "water"` keep their XP.
- **Nothing reads them into a number people see.** `my-stats-core.js` `collect()` reads `lowi_fast_v1.hist[].s` only to find a person's first day; `water` and the kept fasts are not read (`WATER_OFF`, `FAST_OFF`). A day's entry still has the fields `water: 0` and `fast: false`, always empty. `tiles()` has no `water`, `parts()` no `water` and no `fast`, `breakdown()` and `wholePoints()` have exactly `PARTS` = `meals`, `move`, `shop`.
- **The day score** (0 to 100, never stored, worked out per day on every draw): `WEIGHTS` = plates 25, quality 45, move 20, shop 10 (water 0, fast 0). Every day, old ones too, uses these weights.
- **Her energy** (`sun-meter.js` `ENERGY`): base 0.15, food 0.55, water 0, move 0.45; `energy()` reports `water: 0`, `parts.water: 0`, `known.water: false` whatever is stored. `misty-peak.js` `read()` makes no `water` row.
- **The inside of the body** (`world-health-core.js`): `PART_W` = food 0.57, move 0.15, water 0, macro 0.13, xp 0.15; `dayParts().water` is always 0; `tip()` and `strong()` never answer `water`. `arrival-core.js` `todayLine('brain', …)` no longer reads `t.water`.
- `?door=water` is not in the head script's `DOORS`: `window.LowiDoor` is not set and `sessionStorage["lowi.door"]` is removed.
