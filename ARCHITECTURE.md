# LOWiSPIKE architecture

## Runtime overview

LOWiSPIKE is a static, browser-native PWA. It uses plain HTML, CSS, JavaScript, Web APIs, a service worker, and Supabase. There is no compilation step, router library, component framework, or package manager requirement.

```mermaid
flowchart TD
    A["index.html shell"] --> B["Core state and navigation"]
    B --> C["Today / Community / Scan / Cook / Move / Profile"]
    C --> D["Feature bridges"]
    D --> E["Herb / Discovery / Swaflo / Recipe Book"]
    B --> F["localStorage and IndexedDB"]
    B --> G["Supabase auth, data, storage"]
    A --> H["Service worker and GitHub Pages"]
```

The dependency direction should remain: pure logic/config → UI feature → host bridge. External feature files may use documented `window.*` bridges; they must not create a second copy of core state.

## Entrypoints and boot order

| Entry | Responsibility |
|---|---|
| `index.html` | Canonical document, inline CSS, application state, screen renderers, data catalogues, cloud client, and most interactions. Script order is significant. |
| `lowispike.html` | Compatibility redirect to `./`, preserving the URL hash. Do not add app logic here. |
| `manifest.webmanifest` | Standalone portrait PWA identity and icons. |
| `sw.js` | Network-first navigation, static fallback cache, push handling, and notification navigation. |
| `version.json` | Public build identifier and optional release news shown by the app. |

The document executes its inline modules in source order. Near the end it loads `recipe-book.js`, `appearance.js`, `apple-ui.js`, Discovery, and Swaflo. `apple-ui.js` then loads the herb files sequentially after `LowiR2` exists. Changing this order can break globals without a syntax error.

## Canonical state and navigation

The central mutable state is `S`, persisted under `lowispike.v2`. It owns the user profile, total XP, XP ledger, streak, quests, meal logs, saved swaps, health settings, local posts, reactions, and block/hide lists. `award()` is the only canonical XP write path.

The app does not use URL routes. `goTab()` changes the active DOM tab and calls one renderer from:

| Internal tab | User-facing destination | Renderer |
|---|---|---|
| `home` | Today | `renderHome` |
| `foryou` | Community | `renderCommunity` |
| `scan` | Scan | `renderScan` |
| `shelf` | Cook | `renderShelf` / Shelf and Cook layers |
| `move` | Move | `renderMoveTab` / `MOVE.showTab` |
| `profile` | Profile | `renderProfile`; normally opened from the header avatar |

Rendered tabs are cached and refreshed during idle time. A feature must tolerate being mounted again without adding duplicate listeners, nodes, rewards, or timers.

## Inline module catalogue

Most legacy modules are IIFEs or ordered script blocks inside `index.html`. Search for the listed comment or global rather than relying on line numbers.

### Shell, layout, and shared UI

| Global/module | Responsibility |
|---|---|
| `LowiLayout` | Viewport/layout state and `lowi:layout` event. |
| `LowiFit` | iOS standalone viewport correction and available-height fitting. |
| `LowiGlass` | Shared glass/background presentation behavior. |
| `LowiR2` | Core UI helpers, overlays/sheets, themes, toasts, and shared DOM utilities. |
| `LowiPF` | Reachable sticky sheet headers, close behavior, and swipe-down dismissal. |
| `LowiG2H`, `LowiG2C`, `LowiG2D`, `LowiG2E` | Phone-only compaction for Today, Cook, Community care board, and Profile. |
| `LowiCareBoard` | Care board math (`care-board-core.js`): sunbeams per week / month from the sun meter, tagged cloud keys, ranking. |
| `LowiLevels` | Misty's growth map: what Levels 1 to 6 give (her form, the Adventure reach, bubble glows), read from `LowiWorldHomeCore` and `LowiAdventureTiers`. |
| `LowiQ4b` | Hides the install prompt when another surface is active. |
| Header/profile-orb patch | Keeps the profile avatar current and gives the Scan button immediate press feedback. |

### Identity, onboarding, appearance, and language

| Global/module | Responsibility |
|---|---|
| `LowiAccess` | Free-account requirement and capability gating. |
| `LowiA1`, `LowiA2` | Intro/onboarding and install education. |
| Core onboarding | Name, birthday, avatar, goals/tags, and initial local state. |
| `LowiAuth`, `LOWI_CLOUD_X`, `LOWI_CLOUD` | Supabase authentication, session state, cloud API, and backup/restore. |
| `LowiLang` | English, German, and Spanish translation registry and DOM translation. |
| `LowiR3`, `LowiPF` | Rich profile/member presentation and profile sheets. |
| `appearance.js` | User-selected time, weather look, mood, and theme controls. It does not call location or weather services. |

### Today, fasting, quests, and reminders

| Global/module | Responsibility |
|---|---|
| `LowiFE` | Fasting timing and milestone text. |
| `LowiFast`, `LOWI_FAST`, `LowiFastStop` | Fasting state, card, start/stop flow, and end-fast reward sheet. |
| `LowiHome` | Home layout helpers. |
| `LowiF2` | Post-fast “what did you eat?” continuation and `lowi:meal-logged`. |
| `LowiMealDay` (`meal-day.js`, 9 Dec 2026) | "My day": a full page to enter today's or yesterday's meals with a time of day, no photo; logs/edits/deletes through `LowiVitalsBridge`, offers one explicit Gap tap. Pure helpers exported for `tests/meal-day.test.cjs`. |
| `LowiF3`, `LowiF3B` | Six-part Daily Quest board and Home narration/compaction. |
| `LowiE1` | End-of-day ritual and once-daily closing reward. |
| `LowiN1` | In-app nudges and reminder settings. Navigation-driven companion speech is forbidden even though this older nudge system exists. |
| `LowiN1P` | Web-push subscription and reminder snapshot sent to the `n1-push` edge function. |
| `LowiLevels` | Level map and Level 7/8/9 unlock surfaces. This is separate from the herb's six visual evolution stages. |

### Food analysis, recipes, Scan, and Cook

| Global/module | Responsibility |
|---|---|
| `MEALS`, `TIPS`, recipe catalogues | Curated food/meal content and qualitative LOWiSPIKE rebuilds. |
| Rules engine | Parses typed/scanned food into JA/SELTEN/NEIN policy and qualitative spike guidance. It must not invent glucose values or medical certainty. |
| `LowiK9` | Ingredient search across recipes and shopping matches. |
| `LowiK1` | Recipe browsing, grouping, counts, and quick-first ordering. |
| `LOWI_COOK`, `LowiAllRecipes`, `LowiR3G` | Recipe catalogue, cooking mode, localized steps, and step images/offline behavior. |
| `LowiP2` | Scan/Cook result sheets, brands, recipe details, and one-shop basket behavior. |
| `LOWI_SHELF` | Cook/Shelf library, ingredient groups, finds, votes, lists, and shelf state. “Shelf” is an internal name; the user-facing tab is Cook. |
| `LowiStoreList`, `LowiCart` | Store choices and shopping/cart surfaces. Prices are estimates or explicitly sourced reports, never invented live prices. |
| `LowiDex` | Barcode camera/photo/manual scan, product lookup, Pokédex/catches, and product reports. |
| `LowiFood`, `LowiSwipeSFX` | Food swipe deck, shared foods, shuffle pool, outcomes, and direction sounds. |
| `LowiSwafloBridge` | Connects the existing recipe/saved-swap state to external Swaflo modules. Swaflo is an internal engine name, not an acceptable unexplained CTA. |

### Movement, body, and private health

| Global/module | Responsibility |
|---|---|
| `MOVE`, `LowiFit`, `LowiG2` | Movement catalogue, timers, accessible in-bed/seated/walking sessions, and the compact Move screen. |
| `R3W`, `T` | “Learn while you move” audiobook, session progress, speech, and evidence list. |
| `LowiCycle` | Period/cycle education and optional isolated `cycle_sync`. No diagnosis, fertility, or contraception claims. |
| `body-core.js` | Pure derivation for self-reported feelings, sleep, weight, movement context, and early personal patterns. It does not produce glucose curves or causal claims. |
| `body-companion.js` | Deleted Oct 19 (old-design purge): never loaded by `index.html`. |

### Community and social

| Global/module | Responsibility |
|---|---|
| `TRIBE`, `FYV`, `LowiFig` | Community/For You data, media feed, posting, and figure/media presentation. |
| Core chat and `cm*` functions | Chat messages, replies, mentions, reactions, and local fallback state. |
| Cloud community module | Maps Supabase posts, likes, messages, reactions, and profiles into local presentation. |
| `LowiR3F` | Community tabs and unified “New post” flow. |
| `LowiG2D` | Compact care board with the full ranking sheet and a Misty's growth tile. For You remains a scroll feed. |
| Community ordering module | Drag-reorders inner Community sections and keeps Profile ordering in sync. |
| `LOWI_BOTS` | Clearly local demo members/content. Never upload or misrepresent them as real users. |

### Audio and feedback

| Global/module | Responsibility |
|---|---|
| `LowiAudio` | Shared speech/toast audio behavior. |
| `LowiSFX` | Synthesized Web Audio reward/interaction kit and stored volume preference. |
| `LowiSwipeSFX` | Cook swipe-specific direction feedback using the shared sound preference. |
| `LowiCalmSoundCore` (`calm-sound-core.js`) | Pure calm-sound helpers (2026-10-16): singing-bowl strike plan, the timer chime that replaced the Move/guided-session beeps, and the string-pad maths (lanes, strums, loudness by height, bend by sliding, voice stealing, vibration). |
| `LowiSoundStrings`, `LowiCalmChime` (`sound-strings.js`, `sound-strings.css`) | The Sound panel's glass string pad (seven glowing strings, canvas 2D, drawn only while moving) played through `LowiWorldAudio.instrument()`; and `LowiCalmChime(ac, f, d)`, the soft bowl chime both timer `beep()` functions in `index.html` call. Silent when `LowiSFX.on()` is false. |
| `LowiWorldAudio` (`world-audio-core.js`, `world-audio.js`) | Opt-in world sound. Since 2026-10-16: soft pad + singing bowls (no noise band, no pulse); stormy-world cue is a deeper pad and slow low bowl. The panel opens with the string pad. `instrument()` hands the pad the audio context inside a user gesture. |

## External feature files

| Files | Ownership |
|---|---|
| `herb-config.js` | Six stage definitions, dim timing, and body-observation constants. |
| `herb-core.js` | Pure stage, zodiac, flavor, state synchronization, and ledger helpers. Reads canonical XP; owns no ledger. |
| `herb-tamagotchi-core.js` | Pure companion model: zodiac looks, moods, needs, copy pools, tap reactions, cosmetics, and reminder rules. |
| `herb-tamagotchi.js` | Companion DOM, Home card, Scan bubble, room, taps, care effects, evolution, naming, cosmetics, and reminder configuration. |
| `herb-tamagotchi.css` | Companion world, stage art, animation, responsive, and reduced-motion styles. |
| `herb-tamagotchi-polish.js`, `herb-tamagotchi-mount-fix.js` | Deliberately tiny compatibility shims. Do not grow them into parallel implementations. |
| `discovery-config.js`, `discovery-core.js` | Discovery constants and pure label/evidence/tier/price validation. |
| `discovery.js`, `discovery.css` | Discovery UI, product evidence, reports, drafts, photos, and field guide. |
| `swaflo-config.js`, `swaflo-core.js` | Adaptation defaults and pure matching/filtering/shopping logic. |
| `swaflo.js`, `swaflo.css` | Cook/Buy/Sweet-snack controls and result UI. |
| `recipe-book.js` | Per-account local recipe favorites and recipe-book sheet. |
| `apple-ui.js`, `apple-ui.css` | Sheet physics, focus management, accessibility polish, responsive nav, and herb asset loader. |
| `appearance.js` | Atmosphere/theme UI. |
| `weather-sky-core.js`, `weather-sky.js`, `weather-sky.css` | Live weather sky. Pure rules turn the Open-Meteo reading that `spirit.js` already caches (`lowi.weather.v1`) into condition, temperature band and real day/night (sunrise/sunset first, fresh `is_day` next, local clock last). One `#wxSky` layer, first child of `#app`, z-index 0, `pointer-events: none`, hidden while the scan camera is open, still under reduced motion. Sunrise theme mode follows the real sun through a wrapper on `LowiR2.themeEffective`; Night and Cloud stay as chosen. Loaded by the `apple-ui.js` herb loader before `spirit.js`. Never requests location itself. |
| `updates.css` | Install/update banners and related shell styling. |
| `store-page.js`, `store-page.css`, `store/shot-*.webp` (seven real screens since 2026-11-25) | App-Store-style first page on lowispike.com (2026-11-23) for a new visitor in a browser only: not in the installed app, not for someone who already uses it, not on a deep link, once per session. Sections: screenshots, What's New, real reviews (`app_reviews_public`), App Privacy, Accessibility, Information, Impressum/Privacy. Get starts the install flow (iPhone: the replay below; Android: the browser's own install prompt first; in-app browsers: Open in Safari; computer: straight into the app). `index.html` `lockApp` never makes `#lspStore` inert. |
| `feedback-core.js`, `feedback.js`, `feedback.css`, `review-ask.js`, `review-ask.css` | Feedback and reviews. `LowiFeedback.open()` is the Send feedback page (Settings); `openInbox()` / `openReviews()` is the owner's inbox, one page with the tabs Feedback and Reviews (Waiting, On the website, Rejected; approve, reject, delete; the app's own voice-note player). `review-ask.js` shows the public-review ask as a card on Home after 5 minutes of use, once, and its form as a page. All are full pages with Back top-left since 2026-12-09 (`DECISIONS.md`). Pure rules for tests live in `feedback-core.js` and in the exports of `review-ask.js`. |
| `grocery-run.js`, `grocery-run.css` | Grocery Run (2026-11-24): the game the cart bubble on Home opens (home-blooms-v2.js shop()), replacing the Supermarket / Seller Zone / Baskets panel (store-picks.js, still in the build, unreachable from Home). Budget reel or own budget, chain pick, aisles from `data/shop/<chain>.json` rated by store-picks-core, estimated prices (≈), missions, receipt with stars, then a real shopping checklist. State on the phone only (`lowi.grun.v1`). Pure helpers (kgOf, price, totals, missions, score) are tested in node. |
| `list/index.html` | The shared Grocery Run page (2026-11-24): picks, cart, kitchen or today's menu sent from grocery-run.js. The data rides in the link after `#` (base64url JSON), so it opens at once with no server, sign-in or data file; photos only from the Open Food Facts image host. |
| `studio/member.js` | Studio membership (3 Dec 2026) and the owner's payment lock (10 Dec 2026): the gate and the sheets for people outside, the checkout, and the owner's Members panel (payment lock switch, monthly price with the lowest sensible price from `floor()`, free access per person). Talks to the `member` edge function; every decision is the server's (`supabase/tx/studio_lock_20261208.sql`, `DATA_CONTRACTS.md` "Studio membership and the payment lock"). |
| `studio/video-machine.js` | 9 Dec 2026: the one profile's body (`mount`: the B-rolls, the parts grid, the part page, the strip and buttons it fills in `#oneAct` / `#oneStrip`, New texts as remixes, the AI chat page `chatOpen`, ☰ > Texts and style `settings`). Before: Studio > Profile > 🎬 Clip (`W.StudioVM`: `mount`, `core`; started 2026-11-24 as the "Video machine"): B-rolls kept on the phone (IndexedDB `lowi-studio`), the cut plan (8/13/5/21 s, or since 10 Dec 2026 whole or into your own seconds: `plan(dur, {whole}/{lens})`), AI text per part for members and the owner (studio-ai `captions`), the editor with safe zone and centre magnets, and the clip made on the phone (WebCodecs + `vendor/mp4-muxer`, MediaRecorder where WebCodecs is missing; no sound) and saved through the share sheet. Its state on the phone: `lowi.vm.v1` (DATA_CONTRACTS.md). The chat dock above it talks to it through its `CHAT` adapter (`ctx`, `run`, `hello`, `tips`, `tip`). |
| `studio/chat.js` | Studio > Clip and Studio > Spoken, the chat on top (10 Dec 2026): one dock per screen (`StudioChat.place(kind, host, api)`), placed right above the screen's own box and never redrawn by it. Holds the answer, the line to type or speak into (Web Speech where the browser has it), ready-made asks, and the screen's remote for all texts (`StudioChat.remote(kind, html)`; taps on it go to the screen's own handlers). `StudioChatCore.parse(text, ctx)` understands one message on the phone (EN/DE/ES): B-rolls, whole or cut seconds, counts, playlist / whole Swipe file (`'*'`) / Inspo, style, language, the remote by words, own text, a pasted text to remix. The screens do the work (`CHAT.run(intent)` in `video-machine.js` and `spoken.js`, each returning `{lines, undo}`); writing is their own `captions` / `spoken` request with `core.brief()` at the head of the bio. Sends nothing to the server itself; loads before the two screens. |
| `studio/index.html` | The Studio page, its own home-screen app (own manifest, 4 Dec 2026). One inline script holds the page (`window.STUDIO`: `t`, `L`, `esc`, `ai`, `setTab`, `render`, `sb`, ...): the tabs Swipe file, Agent file (the owner's, hidden for everyone else since 10 Dec 2026), Profile and Knowledge, one line under the tabs that says what the open tab is for (`#tabsub`), the Swipe file's playlists and video pages, the owner's Edit, + and Client links. Built-in cards come from `studio/cards.json`; the owner's cards and edits live in `public.studio_config` (people outside read the reduced `studio_preview`). The module scripts load after it and their order matters: `member.js`, `../bar-order.js`, `accounts.js`, `chat.js`, `spoken-edit.js`, `spoken.js`, `ai-media.js`, `video-words.js`, `ai-use.js`, `knowledge.js`, `video-machine.js`, `../home-back.js`. Each has its own `?v=` number, bumped when the file changes. |
| `studio/accounts.js` | Studio > Profile (`window.StudioAcc`, 22 Nov 2026; 9 Dec 2026: the TikTok-like head and the ☰ page, no section buttons): the Instagram-like profile head, several accounts with a style each, the round section buttons (Drafts, Clip, Spoken, Inspo, Food, AI photo), the inspo grid picked from the Swipe file, and the "text brain" both video screens write from (examples, pockets, POV styles, likes). Saved on the phone (`lowi.studio.accounts.v1`) and, signed in, in `public.studio_accounts` (one row per person). An account with nothing in it opens on Clip (10 Dec 2026). |
| `studio/spoken.js`, `studio/spoken-edit.js` | Studio > Profile > 🎙 Spoken (`W.StudioSpoken`; 9 Dec 2026: in the one profile only the camera (`record(acc, {text, notes})`), review, edit and the recorded videos as more grid tiles, `mount(host, acc, true)`): the thumbnail shelf (own photos, kept in IndexedDB `lowi-spoken`), AI texts for talking videos (studio-ai `spoken`), the camera recorder with the text on screen, the baked MP4 (WebCodecs + `vendor/mp4-muxer`), Save image, and Edit by transcript (studio-ai `transcribe`). `spoken-edit.js` is the auto-edit brain: pure functions that mark fillers, pauses, stutters and worse retakes; it calls no AI. The chat dock talks to Spoken through its `CHAT` adapter. |
| `studio/knowledge.js`, `studio/kn-chat.css` | Studio > Knowledge (`W.StudioKnowledge`, 5 Dec 2026): every transcript and PDF, and "Talk to Misty about content" (the `knowledge` function answers from them; voice in and read-aloud). `kn-chat.css` is generated from the food chat's look by `scripts/kn-chat-css.js`; do not edit it by hand. 9 Dec 2026: the tab is one tidy page drawn and styled by `knowledge.js` alone (classes `kx-*`, its own `<style id="kxCss">`, nothing in `studio/index.html`): one chat button, one Add button, one row per source grouped Videos / PDFs / Agent files (owner only; `agent_file_mine` / `agent_file_save` called directly), row buttons on tap, delete asked in the row, and the full Add page `#kxpage` (PDF, Words from a video mounted there, agent file form) with one history entry per step. |
| `studio/video-words.js` | "Words from a video" inside Knowledge (`W.StudioWords`): a video or channel link becomes text (studio-ai `words`, the `tx` function's queue for the owner), with Translate and Copy. |
| `studio/ai-media.js` | "AI photo of me" and "Food video" (`W.StudioAiMedia`, 30 Nov 2026): pictures and short videos from the `ai-media` function. The owner needs no credits; everyone else pays with AI credits (1 a picture, 20 a video, bought with Stripe through `credits-buy`). Google charges the app's key for each one, so they need Google billing on. |
| `studio/ai-use.js` | The owner's "AI use" page (`W.StudioAiUse`, rpc `ai_overview`): today's AI requests against the app's own daily stop, who used what, the last 14 days, and what costs money (texts: nothing on Google's free plan; pictures and videos: charged by Google). |
| `studio/cards.json` | The built-in Swipe file cards (German text). |
| `install-replay.js`, `install-replay.css` | The Add to Home Screen replay that Get plays (2026-11-23): a full-screen loop drawn like the phone's own screens, in the phone's language, tapped by a touch circle (Safari 26 ≡ or •••, Safari 15-18, Chrome/Firefox/Edge on iPhone, Android Chrome), with step and tap counts, then Your turn / Watch again / My phone looks different / Continue in the browser. Changes nothing on the phone; no page can open Safari's own share menu. API `LowiInstallReplay.open(host, {variant, lang, onBrowser, onClose})`, `.variantFor(ua)`. |

| `region-pals-core.js`, `region-pals.js`, `region-pals.css` | Region companions (2026-10-16): one small glass creature per region (Brain Spark, Lungs Puff, Heart Pulse, Liver Hexa, Pancreas Isla, Gut Villo, Muscles Flex) on the world host (`.bw3-full` or `#whHud`). Says a greeting, the `arrival-core.js` facts and today's line in a Misty-blue speech bubble; tap for the next line. Follows drags (passive window listeners) and `lowi:region-steer` `{vx, vy}`. `arrival-cards.js` defers to `LowiRegionPals.takes(id)`, so regions show no gold card or Daily Quest line; the cell ride keeps its card. No XP, no storage, no collection, no microbes. |

## Assets and vendored code

- `steps/*.webp` contains recipe hero and numbered cooking-step images. Naming uses the recipe ID plus `_hero` or `_0..._5`.
- `icon-180.png`, `icon-192.png`, and `icon-512.png` are PWA icons referenced by the manifest and notifications.
- `vendor/supabase-2.117.3.js` and `vendor/zxing-0.21.3.min.js` are pinned third-party browser bundles. Never hand-edit them.
- `.agents/skills/apple-design/SKILL.md` is the repository design/motion instruction set. Use it for gesture and fluid-interface work.

## External services

- Supabase project: authentication, community data, profile/state backup, product catalogue/catches/reports, media storage, level unlock services, optional cycle sync, and push subscription handling.
- Open Food Facts: barcode fallback for product label data.
- ChatGPT custom GPT link: opens the separate LOWiSPIKE GPT experience.
- GitHub Pages: static production hosting.

The public Supabase browser key and VAPID public key are expected client-side public identifiers. Never add a service-role key or another secret to the repository.

## Known structural risk

The app accumulated chronological inline patches. Several modules wrap or rearrange earlier DOM rather than replacing it. That makes initialization order, idempotence, node identity, and event delegation critical. When extracting code from `index.html`, move one boundary without changing behavior, preserve its global API, add tests first, and ship extraction separately from a visual redesign.


## Spirit integration

`spirit-core.js` is pure logic for macros, local-day bonuses, gentle vitality, generated names, feed merging and elliptical physics. `spirit.js` owns one DOM creature moved between Home and the world, camera hosting, in-world sheets, meal forms, four-tap personality setup, generated SVG symbols and star-sign color presentation. The ordered herb loader loads herb config/core, Spirit core, herb model/UI and finally Spirit UI. `LowiVitalsBridge` owns native meal logging/editing, water logging, bonuses and the existing GPT URL. Level 1–6 now follows the herb milestones; legacy course/community unlock services remain a separate backend capability.

## Sign-in handoff module (`#hofjs`, end of index.html)

Self-contained IIFE, `window.LowiHandoff`. Hooks: R2 `startHTML()` (Paste block on the Home Screen start screen; also injected if the gate rendered first), R2 `signOut()`/`startFresh()` (revoke before sign-out), and it adapts the browser note `#lcA2hs` (owned by the update-notes module) for signed-in iPhone accounts. Backend: `supabase/functions/auth-handoff`. Tests: `tests/handoff.test.cjs` (offline), `tests/handoff-live.cjs` (backend, needs a service key in env).


## World-first Home
`world-home-core.js`, `world-home.js` and `world-home.css` load last through the existing ordered companion loader. Home reuses `LowiWorld3D` and its canvas; Today moves the existing status/log nodes into a sheet. Companion, fasting and appearance controls retain their existing bridges. No second renderer is created.
Since 2026-12-06 Home's background is Emmanuel's stream picture: `home-stream.js` (loaded after `living-bubbles.js`) draws one full-screen quad into `LowiWorld3D.scene` (renderOrder -50, after the solid bloodstream, before the glass) from the art in `home-stream/` (since 2026-12-07 his home rebuilt in 3D as a panorama with its maps, and a ripple texture; see "His home rebuilt in 3D" below), and tells the world how much it covers through `LowiWorld3D.setCover(k)`. `body-world-3d-scene.js` stays picture-free: covered, it skips the solid cells, fades the glow drawn after the picture and ignores taps on hidden places. Probes: `LowiHomeStream.look()`, `LowiWorld3D.coverLook()`. Without the 3D world `body-world-3d.css` shows `home-stream/home-still.webp`, one still view of it.

Since 2026-12-06 a tap on the companion on the stream Home starts the stream ride: `stream-ride.js` (loaded after `home-stream.js`, its CSS `stream-ride.css` injected by the script) asks `world-home.js` for the tap (after the hold check, before the pet), borrows the one WebGL canvas and renderer with `LowiWorld3D.lend(host)` / `unlend()` (`body-world-3d.js` never moves a lent canvas; `body-world-3d-scene.js` `lend()` idles the world, blocks its resizes, and on return restores its size and sharpness and draws at once), builds the ride's own three.js scene from the mockup's `surf.js` (art in `stream-ride/` and `home-stream/`, decoded on the first touch, everything dropped a minute after the ride) and draws it in its own layer `#lwRide`. Probes: `LowiStreamRide.look()`, `.state()`, `.course()`; tests `tests/stream-ride.test.cjs`.

The ride's sound (2026-12-06): `stream-ride-sound.js` (loaded just before `stream-ride.js`) is `window.LowiRideSound`, its own Web Audio context made inside the tap that starts the ride (`SND('prime')` in `tap()`), suspended between rides and closed when the ride is freed. A drone tuned to A = 432 Hz (root and fifth in two octaves, one chord per part of the world, all on A major pentatonic) plus a slow 0.7 Hz beat of two high sines; bells on the same scale for caught light (one step up per light in the streak, at most one per 60 ms), a singing bowl for a glass bubble, a soft glide for a jump, a low soft thump for a bad cell, bowls for the window and the end. Output low-passed at 3 kHz with a limiter, no noise. It follows `LowiSFX` (Settings > Game sounds, on and volume) and its own speaker in the ride's top bar (`.lr-snd`, stored in `lowi.rideSound`, on by default); while it plays it holds `lowi:media` (`id: 'stream-ride'`) so `world-audio.js` steps aside. It never sets the audio session, so like every app sound it respects the iPhone's silent switch. Tests: `tests/stream-ride-sound.test.cjs`.

One galaxy (2026-12-06): no painted sky anywhere. `body-world-3d-scene.js` `skyDraw(cam, target, t)` draws the world's own spirit world (the glass worlds, the strings between them, their cells, the stars) for any camera placed in the galaxy's own frame, alone, into a render target, and puts every visibility, the background and the fog back in a `finally`; `skyWorlds()` lists the worlds. `LowiWorld3D.sky` / `skyWorlds` / `skyWarm` / `skyReady` expose them. It writes the colours the screen shows (the galaxy's shaders write display values), so the two users decode them to linear light first. `home-stream.js` cuts his window out of the picture (mask B) and fills it from a window-sized target drawn about 20 times a second from the picture's own camera placed just outside our bubble: `skyPose()` / `pickView(worlds)` pick, once per layout, the place and heading with the most of the galaxy in the window (worlds big enough to see, none filling it, a bonus for two joined by a string); until the galaxy is readied (a quiet moment about a second after Home opens, never during a ride) the window is its deep dark. `stream-ride.js` maps its course into the same galaxy from that same place (`skyMap`: ride metres times about 0.2, scaled per course between 0.14 and 0.32 to keep the course clear of the worlds), draws the galaxy first each frame (`skyPass`, a 0.75-scale target decoded into the glow buffer) and the ride over it; at its Home the string past the window and the rest of its world are hidden (`grow`, `veil`) so the first frame matches Home's window, and they grow and fade in with the launch. The painted sky bands, the ride's own stars, the galaxy floor and the planet and galaxy sprites are gone, with their art.

*History, replaced by "His home rebuilt in 3D" below (the files it names are gone):* His iPad picture (2026-12-06): `home-stream.js` `SETS` holds two pictures, `tall` (`stream.jpg`, `mask.webp`, `flow.webp`) and `wide` (`stream-wide.jpg`, `mask-wide.webp`, `flow-wide.webp`), each with its camera (`PIC`: size, focal length, the water's horizon), its windows (`WIN`: the box the galaxy is drawn for and the ellipses of its openings, weighted, for `pickView`) and what the ride needs (`jpx`, `aim`, `heart`, `wall`). `pick(aspect, was)` chooses wide above about square (hysteresis 0.95 to 1.05); only the chosen picture's files load, the other's when the screen turns (`files`, `useSet`), and a wide picture that fails gives way to the tall one. The shader takes the picture's size (`uPx`) and keeps the water, ripples and sparkles sized in the tall picture's pixels (`du`, `tu`). `LowiHomeStream.set()` names the picture on screen; `stream-ride.js` loads that picture's files and builds its course, camera and 3D picture from it (`homeSet`, `make(..., SET)`), and makes the ride again when the screen turned since the last one. `sw.js` caches the wide files on first use (`ON_USE`), never ahead.

*History, replaced by "His home rebuilt in 3D" below (the files it names are gone):* His picture, sharp, on every screen (2026-12-06, later): `SETS.wide.map` is `stream-wide-hd.webp`, his 10K upscale at 3840 x 2144 (about 680 KB; under every phone's 4096 texture limit). Its camera, windows and the ride's numbers stay in the 1920 x 1072 frame (`PIC`), since it is the same picture at twice the size and everything is sampled in UV. `pick()` is always `wide`; the tall set only stands in when the wide files fail. The tilt: Home's VR (`body-world-3d.js` gyro, `rig.gy`) slides the picture by `uPan.x` within `room` (half the part of the picture off screen, from the screen and picture aspects and `uZ`), a soft curve that reaches the side at about 0.55 rad, smoothed (`panX`). `center()` holds it in the middle (also while `lr-wait` or `lr-on` is on `<html>`) and returns how long the glide takes. `stream-ride.js` `tap()` waits for it before `begin()` (`homeMiddle`), and draws Home's own texture of the big picture (`LowiHomeStream.tex(name)`, `homeTex`, `picTex`) rather than loading and uploading a second one; it never disposes it. `skyPose()` caches per picture and per part of it a resting Home shows (`shown()`): on a screen narrower than the picture, the windows off its sides do not count in `pickView(ws, top, S, band)`, so a phone's arch has the galaxy in it. In the ride's picture shader, a fragment stretched past about 6 times in its most stretched direction (`st`, low over his water near the arch in the launch) fades into the galaxy behind instead of showing its pixels as blocks. The still picture without the 3D world (`body-world-3d.css`) is the same file on every screen.

*History, replaced by "His home rebuilt in 3D" below (the files it names are gone):* His home in 3D (2026-12-07): `home-stream/depth-wide.webp` (1920 x 1072 grey, near = white; Depth Anything V2 Small run once offline, edges laid on the picture's own) gives every point of the wide picture a nearness. The fragment shader marches from near to far (10 steps) and shows the nearest point whose place lands on each pixel, so near rock and water slide past far ones (`uPar`: looking to a side; `uDol`: a slow breath); his windows are sampled at the far plane (`uf = uv0 + Po * uD0`), shaded by the window mask blurred (mip bias 3.5) and lit at their rim; painted branches inside a window are darkened to silhouettes. Without the depth file the picture shows flat (`uHasD` 0). Look-around: `LowiHomeStream.wants/drag/release` take one-finger swipes from `body-world-3d.js` `bindGestures` while Home shows the picture (decided once per swipe; elsewhere the world takes it); `L.x` is the look in picture widths, flung with friction, soft-stopped at `room` (the picture's spare width at that screen shape). The tilt reads gravity only (`devTilt(alpha, beta, gamma, screen angle)`: tipped left = +h, leaning back = v; alpha ignored), relative to a base that recentres after 1.5 s held still (8 s), listened to only while the picture shows and Calm < 2; iOS permission is checked quietly at Home start and asked on a touchend of the canvas itself (`lowi.home.tilt`: yes / no / no2, never asked after two no's). Drops: three procedural layers spawned only on water (flow B), slow arcs (6.5 to 11.5 s). The deep sky (`body-world-3d-scene.js` `deepSky()`: a baked equirect nebula on a dome plus four spiral-galaxy billboards in the cosmos group) is drawn in colour in the window (`skyDraw`, Dark mode too) and grey in the Dark-mode galaxy view; `skyAim(dir)` turns its brightest galaxy into the middle window of the chosen view (`home-stream.js` `skyDir`). `pickView` now counts side windows at 0.3 on a narrow screen and penalises any world over 170 px across that overlaps the window box.

His home rebuilt in 3D (2026-12-07): `tools/home3d/home3d.py` builds his painting as a Blender scene (x right, y into the arch, z up, metres; the eye 1.6 m over the water at the origin) and path traces it with Cycles from where you sit, in strips; `tools/home3d/pack.py` packs the renders into `home-stream/`: `home-front.webp` (lon -80..80, lat -62..56 degrees, 3840 x 2832, 24 px a degree), `home-round.webp` (the whole sphere, 3072 x 1536), both RGBA with alpha 0 where the galaxy shows, and `-aux` maps at half and a third of that size (R his water, G the glowing veins, B the distance, log, 0.5 m at 0 to 150 m at 254, 255 = the galaxy); `home-still.webp` is one still view. `home-stream.js` `PANO` names the files, the band, the eye and the arch; `GLSL` (`panoLook(dir)`: the front band where it covers, blended into the round one at its edges, the water's flow, caustics and ripples from R, the vein pulses from G) is shared with the ride through `pano()` (`{ name, tex, band, eye, arch, exp, glsl, rest, time }`, one copy of each texture on the GPU). Home draws the full-screen quad by direction: yaw all the way round (`wrapA`), pitch -50 to +45 degrees (`PMIN`, `PMAX`, soft stops), the swipe (`wants/drag/release`) and the tilt adding to it; the openings are cut by the panorama's alpha and filled by the live galaxy (`skyPose`, `SKY`/`open()`: which 5-degree cells are open, for `pickView`). `stream-ride.js` `makeHome()` turns the same panorama into a 3D shell: a lon/lat grid (0.75 degree steps in the front band, coarser round it) from the eye pushed out to the distance in B (`panoDepth()`: the aux maps read once on a canvas, min over 3x3; water on the plane y = 0; the galaxy at 400 m), drawn with `PFS`, which looks every fragment up by its direction from the eye (`hc`), so from the eye it is exactly Home's picture; a fragment stretched more than about 4 to 9 times fades into the galaxy behind. The launch keeps the camera at Home's eye: it turns to follow her up the stream (0.45 s) with a lens that keeps her about 13% of the screen high and narrows as she nears the arch; past the arch (`C.sp + 4`) `portal()` hides the home and the camera jumps behind her, wider, with a flash. Tests: `tests/home-stream.test.cjs` (files, sizes, shader, look limits, tilt), `tests/stream-galaxy.test.cjs` (the ride starts from Home's view, one galaxy), `tests/stream-ride.test.cjs` (six images, gates).

Planets and flight in the ride (2026-12-06): `stream-ride.js` maps the galaxy's worlds into ride metres once per course (`worldsInRide`, the inverse of `skyPass`: `HC + q⁻¹·(galaxy − o) / s`; `skyWorlds()` now also gives each world's two glass colours) and keeps every string's middle every 3 m (`stringPts`, only past his window and before the finish). A quick tap goes to `tapAt(x, y)`: in his picture, mid-jump or with a bad cell just ahead (`dangerNear`) it is the old `jump()`; otherwise a stream under the finger (`streamAt`, projected, a finger's width round the water) is a jump across when it runs beside her (`reach`) or a flight to it; a world under the finger (`worldAt`, its disc on the screen) pulls her in (`pullIn`); anything else jumps. A flight is mode `pull` (`startPull`, a cubic curve from her to the end, the camera carried along behind; `pullTick`) ending in `arrive()`: in a world, mode `fly` (`flyTick`: yaw and pitch from drags and arrow keys, hold or Shift to fly fast; `nearStream` each frame for the ring `aimS`, the edge arrow `.lr-way` (`wayTick`) and the catch under 24 m), on a stream, mode `ride` again at that place. In flight the fog opens (`FOGW`: 34/230 m to 180/1600 m) and the camera sees 3 km; inside a world a back-faced sphere in its colours (`inner`, `innerTick`) is its glass. Hints carry a name so the ones dropped by a flight come again (`hint(t, secs, key)`, `hintsDrop`). `stream-ride-sound.js` adds `pull()`.

The galaxy view in the ride (2026-12-06): mode `view` in `stream-ride.js`. `askView()` → `enterView()` (a two-finger pinch together: `pinchStart` / `pinchMove`, ratio under 0.7; the wheel: `wheel`, 140 px down with at most 600 ms between steps, a trackpad pinch (`ctrlKey`) counting three times; the minus key; when it is refused mid-jump, in the launch or in a pull, `viewAsk` keeps it for 1.6 s and the step opens the view as soon as it can) saves the camera's pose, holds the ride (`G.v = 0`) and adds `lr-view` to the layer (the CSS fades progress, score, energy and combo). `viewTick` flies the camera from that pose to an orbit round the galaxy's heart (`HC − q⁻¹·o / s`, at `VIEW.d` galaxy units over `MAP.s`; near and far planes and the field of view follow), turns it slowly (drag and arrow keys turn it, the wheel zooms it between `VIEW.dMin` and `dMax`) and shows `vdots` (every other point of `STRP`, fixed-size points) and `vyou` (a fixed-size light at her). `leaveView()` (pinch apart, wheel up past the nearest, plus, Space, Enter or a tap) flies back and puts the mode, speed and camera back exactly. The fog stays open in the view (`FOGW`). Before the portal, Home's picture (`homeG`) hides once the camera is a third of the way out, and shows again on the way back.

The ride's finish (2026-12-07, `stream-ride.js`):
- **Clock:** `G.time` runs from the end of the launch to `finish()` (`clockTick`, the `.lr-time` chip, `fmtT`).
- **Bump:** `hit()` takes `min(score, 3 + floor(score / 500))` light (`G.lost`, `spill()`).
- **Respawn:** every catch and bump stamps `it.gt = G.age`. `respawnTick` puts items back 45 s later: motes at `it.p0`, cells re-placed with their glow at `it.g0`, bubbles shown again. It skips anything within 70 m of her on her string. `arrive()` resets `G.ip`/`G.cg` so what came back behind her can be caught.
- **`finish(quit)`:** sets `G.endC`, then works out the medal (`st` stars; `md` 0..3, 3 = diamond). It then calls `bestsAdd(res, quit)` (`lowi.ride.best.v1`), `payRide(res)` (not when quit) and `endCard(res)`; `showEnd(true)` follows after 1.1 s.
- **End camera:** mode `end` uses `endCam`, not `rideCam`. It orbits her with the world's up, looks at her, and is turned by `setFromUnitVectors` so she shows at the spot `endSpot()` picks from the card's layout box (`offsetTop`/`offsetLeft`, so not its slide-in). `endSpot()` runs at the finish, on a resize and when the card shows or hides.
- **Fireworks:** `firework`/`fwTick`/`fwClear` use their own 720-point pool (`mats.fw`, the star sprite), placed by `fwSpot` behind and beside her as the camera sees her.
- **Autoplay:**
  - `endTick` counts `G.idleT` while the card shows; at 9 s `autoStart()` sets `AUTO`, requests the Wake Lock, toggles `.lr-autoplay` and calls `autoNext()`.
  - `autoNext()` calls `fresh()`, sets `G.auto = true` and `launch(null)`.
  - `autoTick` drives the player's own controls (`key.*`, `jump`, `jumpTarget`, `pullIn(autoWorld())`, `toStream`, `enterView`, `leaveView`).
  - An autoplay finish only shows fireworks and goes on to the next ride after 4.5 s.
  - The sign `.lr-auto` (9 Dec 2026): `step` counts `AUTO.sign`; past `SIGN_S` (7 s) `signGone(true)` adds `.gone` (a slow fade). `showEnd(false)` during an autoplay calls `signGone(false)`: the sign shows again and counts from 0.
  - `down`/`keyDown`/`wheel` with `AUTO` show the card. `again()` and `stop()` call `autoOff()`. `closeX` never ends an autoplay ride.
- **Sounds:** `LowiRideSound.medal()`, `firework()` and `lose()`; the buzzes `medal` and `lose` are forced like `hit`/`finish`.
## Isolated Community chat module (pending integration, 2026-10-15)

`community-chat-core.js`, `community-chat-cloud.js`, `community-chat.js` and `community-chat.css` own Spirit square. The ordered `index.html` bridge exposes the existing authenticated client, message/reaction arrays and safe bubble renderer; `lowi:chat` invalidates the view. The existing cloud channel remains the only realtime subscription. Legacy chat seeds/render/send fallback no longer represent real activity. Replies, mentions, allowed reactions and owner deletion are provided by the module. Public identity comes only from consent-controlled `community_identities`; birthday/health are excluded. See `COMMUNITY_CHAT.md` for access blockers, unapplied backend proposal and verification limits.

### The companion's look: his Cell Jellyfish (8 Dec 2026)

`cell-medusa.js` loads (in `apple-ui.js`'s list) just before `herb-tamagotchi.js`. Once `cell-world.js` and `companion.js` have wrapped `LowiHerbTamagotchi.plantHTML` (`.cell`, `.cf`), it adds the last wrapper (`.cm`). That wrapper keeps the outer `<svg>` tag and draws one of his five forms inside it as an inline data: image, hue-turned by star sign (`LowiBirthCompanion.get().sign`).
- Without `opts.cfStage`, the form comes from the level (`formFor`); with it, the ten-form sheet uses `formForStage`.
- `opts.crop` passes through untouched.
- `herb-tamagotchi.js` `skinReady()` waits for `.cm` while the module is present.
- Pure helpers and checks: `tests/cell-medusa.test.cjs`.

### Aquarium Home and the 3D cell jelly (8 Dec 2026)

`jelly-voice.js` (`LowiJellyVoice.prime()` inside a touch, `.play(kind, {form, n, ask})`) makes her sounds live with Web Audio; `jelly-talk.js` (`LowiJellyTalk`) shows her speech bubble above `LowiJellyHome.px()` and keeps the words she is taught; both load right after `jelly-home.js` (apple-ui.js) and do nothing without the aquarium Home. `jelly-things.js` (`LowiJellyThings`, 10 Dec) puts her things into her water: it registers each one with `LowiJellyHome.props.add({ p, tick(dt, env), off(), hit(), tap() })`, is called once a frame after she is placed, leads her through a scene with `LowiJellyHome.play({ to, want, near })` (mode `play` in `decide()`), shows marks with `.mark('!')`, wakes her with `.awake(s)` and speaks through `LowiJellyTalk.tell(text)`. Her things are sprites in the world's own scene (`lwKeep`, `calmKeep`), hidden by `propsOff()` away from Home and while the ride has her. What you say to her (10 Dec): `LowiJellyTalk.sayTo(text)` runs `understand(text, lang)` (keyword lists in `ACTS`, EN/DE/ES, pure) and `answer(act, ...)`, shows your line (`#jtYou`, at the top like the field `#jtForm`; with the keyboard open `liftFor()` lifts the world picture by a CSS transform so she stays between field and keyboard) and calls `LowiJellyThings.act(act, { line })`, whose `ACT` table holds one scene per thing she understands; those scenes use `LowiJellyHome.play`, `.nap(s)` (sleep by day, ended by a touch on the water) and `.ride()` (the long press on the water). `stream-ride.js` calls `LowiRideBody(scene, camera, sprite, THREE)` (jelly-home.js) before it draws her layer, so the ride shows the same 3D body.
`jelly-film.js` (`LowiJellyFilm.can() / start() / stop() / close() / state()`, 10 Dec 2026) films her water: `LowiWorld3D.onDrawn(fn)` runs right after each drawn frame and `LowiWorld3D.picture()` is the world's canvas; the film copies it onto its own 2D canvas with her bubble, your line and a corner mark, and records that canvas with MediaRecorder plus `LowiJellyVoice.tap()` (her voice as a MediaStream). `html.jf-on` while it films (the world then draws every frame). The button lives in the talk field of `jelly-talk.js`. Nothing is stored or sent.

Play without hands (9 Dec 2026): `ride-hands-free-core.js` (`LowiHandsFreeCore`, pure: `read.head / read.eyes / read.hand` turn MediaPipe landmarks into measures, `create({mode, sens}).step(measure, dt)` gives `{x, go, seen, ready}` with rest calibration, dead zone, sensitivity, smoothing, the held go move and letting go) and `ride-hands-free.js` (`LowiHandsFree.open() / close() / start() / off() / look()`): the page `#hfPage`, the camera pill `#hfDot` (top of the screen), the front camera, the face model (`vendor/mediapipe-0.10.14/face_landmarker.task`, Head and Eyes) or the hand model (`hand_landmarker.task`, Hand and Finger), loaded only after Start. Second round (9 Dec 2026): Start opens the lock-in `#hfScan` (`LowiHandsFreeCore.calib(mode)`: Head holds still, Eyes follows five dots and `fitGaze` fits a ridge least-squares map from eye scores, iris position and head pose to the screen point, Hand a high five, Finger one pointing finger; `pickHand` keeps to the locked hand) and hands its rest and gaze map to `create().lock()`; `step()` then also gives `slow` and, for the eyes, `sx / sy` (where on the screen you look). The lock-in is kept for the session (re-locked on resume). `jelly-home.js` calls `LowiHandsFree.open()` on two quick taps on her while the menu is hidden; if it returns false the two taps are the menu as before. In the ride it calls `LowiStreamRide.steer({x, go, slow})` every frame (`stream-ride.js` `steerBy` / `extTick`: writes the arrow keys' own `key.dx / dy / b`, jumps red cells, Again on the card after the go move was held 1.2 s, lets go after 0.6 s without a call, never during autoplay). At Home it uses `LowiJellyHome.play()` (never while a scene of her things leads her) and `LowiJellyHome.ride()`. The camera is released when the document is hidden or neither Home nor the ride shows for 3 s, and re-acquired when back. Turning the phone (9 Dec 2026): `stream-ride.js` checks every frame that `RUN`'s size is the size it draws at (`size()` otherwise) and measures again 60 / 250 / 600 ms after `orientationchange`; `body-world-3d.js` re-runs its resize (`reflow`) after a turn and on `visualViewport` resize.

Race a friend (9 Dec 2026): `ride-race-core.js` (`LowiRideRaceCore`, pure: the code that travels in a note `kind.seed.minutes[.score.stars.time]` base 36, `note / fromText / fromSearch`, the phone's list `apply / clean / stage / winner`, `slots / typed / when`, `friends`) and `ride-race.js` (`LowiRideRace`: the full page `#rrPage`, `open / close / note / ingest / look`). Both load from `apple-ui.js` after the ride. The score card's "Play with" (`stream-ride.js`) opens the page; invitations, answers and results are world notes (`world-notes.js` `send(uid, text, quiet=true)`: no care points); `home-visit.js` asks `LowiRideRace.note(text)` and shows a race note's own words with Open. `LowiStreamRide.race(code, seed)` starts the race's ride (from the card: Again on the same stream; another stream out: home first, then the race), `raceOn()` says which race the running ride belongs to, and the finished ride sends `lowi:ride-finish` `{score, st, md, time, hits, quit, race}`. Server part: `supabase/proposals/ride_races_20261209.sql` is live (9 Dec 2026, not used by the app yet); the push is `supabase/functions/n1-push/races.ts` (live; the tap opens `?n1go=race`), waiting for `ride-race.js` to write rows (TICKETS.md LS-RIDE-RACE-SERVER).
Her things (`jelly-things.js`) are props of `LowiJellyHome.props`: the pearl and, since 10 Dec 2026, the music shell (its sprite is only created once it has come). One director runs one scene at a time for both; a scene's target is the pearl unless its name starts with `shell` or its beat list carries `.o`. `due(st, day, healthy)` decides which new thing may come; `LowiJellyThings.bring('shell')` brings it now (tests, Studio).

Letters on stone (`stone-letters-core.js` pure rules shared with `mail/mail.js` and the tests, `stone-letters.js` `LowiStoneLetters` / `LowiLetters`, 9 Dec 2026) is another prop of `LowiJellyHome.props`: stones are sprites at ground points (`LowiJellyGarden.ground/project`), each with an invisible button in `#slMarks` for screen readers; pages are a `LowiDesign.shell` stack (Back and Escape go back one page). Data through `LOWI_CLOUD_X.client()` (RLS select + RPCs); the public page `mail/` calls only the edge function `stone-letter`, which calls the service-role-only SQL functions.

Your garden (`jelly-garden.js`, `LowiJellyGarden`, 9 Dec 2026) is one more prop of `LowiJellyHome.props`: its `tick` draws the plants and butterflies as sprites in `LowiWorld3D.scene` (one canvas picture per kind and stage, shared), its `hit`/`tap` take taps in plant mode (ground point from `LowiHomeStream.view()` by `ground()`), and it asks `LowiJellyThings.garden('seed'|'grew', o)` for her scene; `LowiJellyThings` asks `LowiJellyGarden.seen()` / `.visit()` for her visits. Colour drops go to `LowiHomeStream.tint({ water, stone, leaf })`, uniforms shared by Home's own shader and `PAINT_FS` (the ride's painted picture of his home). The Garden page is a `LowiDesign.shell` page appended to the body; the plant bar `#jgBar` sits on the body too (Home's layout script tidies away unknown children of `#tab-home`).

She lives in the home, not on the screen (9 Dec 2026, night): `jelly-home.js` keeps her place `S.p` in screen half-heights but shifts it (and her target and every crumb) each frame by how far `LowiHomeStream.view()` turned (`turnPoint`: the horizontal angle of the point is kept and wraps past ±1.45 rad as `S.over`, so a point behind you comes back from the right side); out of view (`inView`) she wanders to a new spot in view. A tap becomes a direction in the home (`tapDir` → lon, lat) and a depth (`tapDepth`: low on the water is near, the horizon is `FAR_Z`), drawn smaller by `farScale(z)`. A tap where `LowiHomeStream.open(lon, lat)` says open sky, or a long press, ends in `LowiStreamRide.tap({x, y, h})` from her place and drawn height. `home-stream.js` `zoom(f)` (called first by the pinch and wheel handlers in `body-world-3d.js`) scales the home's own field of view (`HZ`, 0.62 to 1.5) and returns true while `wants()`, so `world.zoom` (the pull back into the bloodstream and galaxy) is not called on Home; `onDouble` returns early there too. `stream-ride.js` `makeHomeOutside()` builds the home's outside in ride metres (centre `HXC`, radius `HXR`; shown by `portal()`, hidden by `setHome()`); in fly mode, coming within `HXR * 0.55` of `HXC` calls `exit()`. `jelly-home.js` watches `html.lr-on`: when it goes, the menu shows for its 10 s.

Home in the game (10 Dec 2026): one world for Home and the ride. `body-world-3d-scene.js` `setPainter(fn)` (through `LowiWorld3D.setPainter`) calls `fn(dt)` before every frame the page's world draws, never while its canvas is lent. `stream-ride.js` registers `homePaint`: while `LowiHomeStream.inHome()` (his home covers the world wholly; not with reduced motion, Calm 2+, the tour's own canvas or during a ride) it makes the ride's world in a quiet moment (`homeMake`) and then `R.paint(dt, LowiHomeStream.view())` draws that world from Home's own view (`viewCam`: yaw, pitch, the tangents of the zoom, the eye's small offset) into the buffer `BL.out`, already encoded for the screen, without her body or any sound; `LowiHomeStream.painted(tex)` makes Home's one quad show that buffer with a plain copy shader (null: Home's own shader again). So his stream past the arch and the galaxy's strings are in view the whole time (`setHome`: `veil(1)`, `U.grow = C.len + 10`; `grown(dt)` brings them up over 1.5 s only when the world is first made, or inside the launch where Home was not painted). `start(from)` carries on from that camera (`cont`), the canvas stays in Home's stage (`LowiWorld3D.lend(host, { stay: true })`, class `lr-stay`), and the launch lerps the camera from Home's view to the ride's (`CAM.position.lerpVectors(G.hp, CP, go)`), no flash. `exit()` asks Home for the view it will show (`LowiHomeStream.ahead()` + `view()`) and where she will be (`LowiJellyHome.homeSpot()`), `goHome` / `homingTick` fly there, and `landed()` hands over in one frame: Home's clock takes the ride's (`LowiHomeStream.time`), `R.stop(true)` keeps the buffers, `LowiJellyHome.arrive()` puts her body back into Home's scene, then `unlend()` lets the world draw at once. Free flight: `LowiStreamRide.fly(at, { lon, lat })` → `flyOut`; back inside the box `inHome(p)` after having been out is `exit()`. Shared shader pieces live in `home-stream.js` `GLSL` (`pano().glsl`): `panoLook` and, since this change, `panoDrops`; `pano()` also gives `time()`, `sky()` and `drops()`. The ride's world is freed about a minute after Home last drew with it (`freeLater`); a used course is rebuilt unseen (`renew`, same seed). Again and the autoplay's next ride (10 Dec, later) use that same flight: `restart` asks the page for Home's eye (`hooks.home` = `homeEye`), `goHome(v, spot, relaunch, true)` flies there, `relaunch` makes the game again (`renew`, same seed) with the camera and her kept, and `launch` follows in the same frame; `goHome` called again during such a flight (the X) only swaps its ending. On every way home her place is interpolated in camera space (`c0` to `c1`), so she never leaves the picture.

`cell-jelly-3d.js` (`LowiCellJelly.make(THREE, {form, sign})` -> `{group, update(dt, {pulse, speed, vel, sleep}), dispose}`) builds her body from own shaders (no textures except one soft dot, no lights). `jelly-home.js` adds it to `LowiWorld3D.scene` and drives it from `LowiWorld3D.onFrame`: Since 10 Dec 2026 she faces where she goes: her front is +Z, `faceYaw(up, vel)` (pure, viewer's frame) gives the turn about her own axis that brings it to her way, `turnTo` eases it (`K.FACE_TURN` rad/s, state `S.face`, shared by Home and the ride), `orient(group, heading, baseQ, S.spin + S.face)` applies it, and `update(dt, {eye})` draws each part of her face only where it is turned to the viewer (`seen`). Home keeps her heading with depth into the picture; `seenH` flips it to the viewer's frame for `orient` and for the hand-over to `rideBody`.
- **At Home** (`#tab-home.active`, world not full screen) it sets `html.aq-on`, places her through the camera's own projection, and runs her life (`decide`, `steer`, `swimStep`). Crumbs, symbols and the hint are DOM in `#aqLayer`.
- **The hologram** is CSS only: without `html.aq-holo`, Home's `.sp-top`, the children of `.sp-heroes` (never `.bw3-stage`), `#whHud` and `#whToday` are at opacity 0 with no pointer events (living-bubbles.js follows their opacity), and the scene's glass cell group is hidden. `LowiJellyHome.holo(on)` and the event `lowi:aq-holo` expose it.
- **Out in the world** it takes the place of the sprites `wh-misty-out` and `wh-misty` (their materials stop writing colour, the misty-face plane too) and turns to their measured velocity.
Probe: `LowiJellyHome.state()`.

**Frosted rooms (8 Dec 2026):** `room-frost.css` holds colour-only overrides that put the Kitchen (`#tab-shelf`, `#cookHoloScrim`), the Workout Lab (`#mv-screen.gym`, `.gy-*`, `.co-*`, `.wm-rack`) and the Community (`#tab-foryou`) on the shared frosted-glass look. It repeats the `--ld-*` values as `--rf-*` because `lowi-design.css` loads lazily.

- 9 Dec 2026: `fast-door.js` (`LowiFastDoor`, loaded after `water-door.js`) is the Intermittent fasting page; `gap-view.js` `open()` hands to it unless asked for the phases view (`{phases:true,page:true}`). Start/end/edit still go through `LowiFastStop` and `LowiFastEdit` in index.html.
