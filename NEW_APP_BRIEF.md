# LOWiSPIKE, the new app: starting brief

Written 6 Dec 2026 for a new chat that builds LOWiSPIKE again from a clean codebase. Paste this whole file into
the new chat, or put it at the root of the new repository as its brief. It replaces every older handoff for the
new app. When this brief and the owner disagree, the owner wins.

The owner is Emmanuel. He works in English, German and Spanish, thinks in pictures, and reviews work as
phone-format screenshots and screen recordings. Show him things; don't describe them.

---

## 1. Why a new app

The old app (`therealetm/lowispike`, live at `https://therealetm.github.io/lowispike/`) has 3 months of good product
work, but its code has been redesigned on top of itself many times:
- a 23,700-line `index.html` whose script order can't change;
- more than 300 loose JS files, several of them old versions of the same screen still loaded;
- old notes that pull every agent back toward the old look (the potted herb, the "Maya" handoffs).

The new app keeps the product, the rules, the backend and the users. It drops the old screens and their code.

**Do not edit the old repo** while building the new one, except to read from it. The old app stays live for its
members until the new one replaces it (section 9).

---

## 2. What LOWiSPIKE is (unchanged)

A mobile-first health and food app that turns everyday metabolic habits into a personal game:
- scan food;
- log meals and the gap between them;
- drink water;
- move, sleep and cook.

Real actions care for a companion that lives in its own glowing world and evolves. It's a mirror of your energy and
habits, not a clinical dashboard.

**Audience:** people who want gentler, clearer support around food, blood sugar and movement, without shame or medical
language. Often tired, often on an iPhone, sometimes on an older Android phone.

---

## 3. The look (decided in Nov–Dec 2026, from Emmanuel's own references)

**Reference files** (in the old repo, branch `claude/body-places-mockup-0he93r`):
- `mockups/art/stream-home.jpg`: **the Home picture.** This is the look. Emmanuel made it and chose it.
- `mockups/stream.html`, `mockups/stream.mp4`, `mockups/stream.pdf`: mockup v13. Home is built from the picture,
  and every other screen sits on it.
- Older mockups in `mockups/` are history and show what he rejected. Don't copy them.

### The world
- **Home is Misty's corner of the metabolic world:** a jellyfish-cell resting on a dark rock beside a glowing turquoise
  and gold stream, under arching vessel-trees that open into a galaxy. It's a cosy wallpaper people want to look at
  (his model for "cosy" is the way the cat focus app feels), but dark, cellular and never human. No furniture, rooms
  or people.
- **It lives.** The stream flows, sparks rise up the tunnel, stars twinkle, the galaxy turns slowly and Misty pulses.
  Everything stops under `prefers-reduced-motion`.
- **Every screen is an expansion of the Home world.** Each one sits on the same picture, blurred and darkened, so you
  can still see the home corner through it. Chat in mockup v13 is the example he likes.
- **Dark mode only.** The colours are deep navy-black, turquoise light and silver. Gold is a small accent only. No
  purple branding.

### The companion
- **One companion,** a see-through jellyfish-cell, **looking exactly like the one in the Home picture**, on every
  screen. Never a cartoon jellyfish, never the old drawn "Misty with a face", never a second creature.
- **Other jellyfish appear only in Ranking,** as other people's companions, and they evolve with level.
- **Tapping Misty swims you up the stream** into the galaxy, then into the body's places (section 3, The body).

### Controls
- **Clear glass bubbles,** round at rest, that squish like bubble wrap when tapped (a short spring). Liquid fills only
  bubbles that track something (water glasses, meal gap).
- **Home keeps its ring of eight bubbles around Misty,** clockwise from the top: Chat, Water, Move (Workout Lab), Scan,
  Studio, Sleep, Meal gap, Kitchen. In the Home picture they *are* the painted cell bubbles around the jellyfish.
- **Tabs and segmented controls** (for example Week / Rank / Circle) are **simple silver 3D bubbles.** Silver, not
  white, not gold.
- **No emojis anywhere in the UI.** Use drawn line symbols (inline SVG, so they never render black on Android).
- **No person or avatar bubble** in the top bar.

### The body
- The "Your body" view drawn as a glowing line on a glass outline is rejected as boring.
- Rebuild it from the more impressive body references Emmanuel sent (a realistic, glowing anatomical body with depth).
  **Ask him for those images again at the start;** don't guess.
- The body's places stay: Brain = Sleep, Heart = Water, Liver = Meal gap, Gut = Kitchen, Muscles = Move,
  Pancreas = Scan, Lung = Breath.

### Screen rules
- **Nothing covers the main subject** (Misty, a food, a dish, a figure). Text and chips sit beside it, never on it.
- **Home bubbles show only a symbol plus at most a real number** ("3/6", "17:48"). What the bubble is goes in its
  spoken label (aria-label) and on the screen it opens.
- **Each screen fits an iPhone without page scrolling** for its main action. Detail goes in sheets.
- **Every screen must look good screen-recorded.** Distribution is short-form video (TikTok, Reels). If a screen
  wouldn't make someone stop scrolling, it isn't finished.

---

## 4. Launch scope: small on purpose

Start with what makes people come back daily. Bring everything else over one screen at a time **after** launch.

**Version 1**
1. **Home:** the living picture, Misty, the ring and the level bar.
2. **Misty:** evolution by level, a tap reaction, a short line after a real action (never on navigation).
3. **Meal gap:** the time since your last meal, first-meal logging and the fasting circle.
4. **Water:** glasses today, log a sip, a glass or a bottle, and the last 7 days.
5. **Scan:** barcode and meal photo in one capture screen, with manual barcode entry inside it.
6. **Sign in** with the existing accounts, plus cloud backup.

**After launch, in order unless Emmanuel says otherwise:**
- Kitchen (fridge, pantry, receipts, the kitchen game).
- Workout Lab (gym, player, Start my day).
- Sleep.
- Chat, For You, Circle (Billiards, Ranking, Family tree), Feed.
- Studio (Profile, Knowledge, Spoken, AI pictures and video).
- Settings, Tutorial.

Each screen keeps its **layout and content** from the old app (Emmanuel: "Each interface is very valuable") and gets
the new look. His 16 screenshots of the current screens are the layout reference: ask him for them again.

---

## 5. Product rules that stay

These come from the old `AGENTS.md`, `CONTEXT.md`, `DATA_CONTRACTS.md` and `DECISIONS.md`, minus what has expired.

### Companion and XP
- **One companion.** It's named Misty for Emmanuel only. Everyone else gets their own name from their star sign.
- **The star sign visibly shapes** the companion's colour and personality, but clarity beats decoration.
- **Speech is event-driven:** after a deliberate tap on Misty, a completed care action, an evolution or an allowed
  reminder. Never on navigation, page load or every click.
- **XP has one source of truth:**
  - one total (`xp`) and one ledger;
  - every repeatable reward has a stable `eventId`, and the same `eventId` never pays twice;
  - taps, tab switches, opening sheets and navigation earn 0 XP;
  - XP comes only from completed actions with an eventId or a per-day cap;
  - never reward longer fasts: fasting XP stops at 16 h.
- **Levels** are the `STAGES` list in old `world-home-core.js`: 25 levels from Spark (0 XP) to Cosmos (87,500 XP).
  - The first six keep the old thresholds: 0, 100, 300, 700, 1500, 3000.
  - Evolutions happen at 1500, 14000, 33500, 58000 and 87500.
  - Names and descriptions exist in EN/DE/ES. Copy the list as it is.
  - Levels never go down.
- **Wilting is gentle** and reversed by one real healthy action. Never a punishment.

### Words
- **The grandma test:** would a tired grandma understand this screen in two seconds, including what she gets by
  tapping?
  - Every empty state says in words what's missing.
  - Every option list shows its question.
  - Subtitles say the benefit, not how it works.
- **Keep Emmanuel's feature names** (Fuel, Gap, Scan, Move, Epic) and explain them beside the name.
- **Copy is short, warm, playful** and doesn't repeat within a session. No guilt, alarm, vague poetry or medical claims.
- **English, German and Spanish** for every piece of UI text, from day one.

### Health and privacy
- **Medical boundaries:** qualitative education only. No invented glucose numbers, no diagnosis, no treatment
  promises, no fertility claims, no causal conclusions from self-reported data. This also applies to any future game
  about blood sugar, PCOS or PMS.
- **Health data is private by default.** General cloud backup removes `health`. Cycle sync is a separate, explicit
  opt-in (`cycle_sync` table).
- **Permissions are asked in context:** camera and notifications only when needed, never on launch.
- **Reminders:** at most one a day, never at night, in the companion's voice, pointing to one easy action.

### Accessibility and devices
- Safe areas, real labels, contrast, 44 px touch targets, keyboard access and `prefers-reduced-motion`.
- **Test on Android too.** Emmanuel's dad's Xiaomi found real bugs: slow bubble taps and icons rendered black. Keep
  animations cheap (CSS transforms and opacity, one canvas at most per screen).

### Working with Emmanuel
- **"When you update something, you update everything."** A redesign isn't done until every screen it opens, and the
  one that leads to it, matches. Walk the whole journey in a browser and screenshot each step.
- **Releases are silent.** No What's New pop-ups or update notices to users. Tell Emmanuel in the chat what shipped.
- **Finished means live.** He gave standing approval to release once tests pass. Only a change you've verified live
  counts as done.
- **The repo is public.** Other people's names and photos in mockups and tests are stand-ins, marked with `*`. Never
  put Emmanuel's email in content, commits or requests to outside services.
- **No AI model names** in commits, code or docs.
- **Don't spend paid AI credits** (Higgsfield and the like) without his OK.

---

## 6. Backend and accounts: shared, not rebuilt

The new app connects to the **same Supabase project** as the old one, so every member keeps their account and data.

- **Project URL:** `https://vnfwmifmsfecascwaody.supabase.co`.
- **Publishable key:** the browser key in old `store-page.js`. It's a public client identifier.
- **Service-role keys** never go in the app or the repo.
- **Tables the old client uses:**

  | Table | Holds |
  |---|---|
  | `profiles` | Member profile plus care board fields |
  | `user_state` | General backup, without `health` |
  | `posts`, `post_likes`, `messages`, `reactions` | Community |
  | `products`, `product_catches`, `product_reports` | Product catalogue |
  | `swipe_foods` | Shared food swipes |
  | `app_admins` | Admin access |
  | `cycle_sync` | Opt-in cycle sync |

  Storage bucket `media`.
- **Edge functions** live in old `supabase/functions/`: `n1-push`, `food-photo`, `lowi-ai`, `studio-ai`, `ai-media`,
  `knowledge`, `knowledge-voice`, `member`, `auth-handoff`, `credits-buy`, `stripe-webhook`, `delete-my-account`,
  `owner-delete-account`, `feedback-transcribe`, `tiktok-meta`, `legacy-notify`, `tx`.
  - Move that folder into the new repo **as it is.** It's backend, not old UI.
  - Check the live functions before changing any payload.
- **Security** comes from Row Level Security and edge-function checks. What the app hides is not security.
- **Local data:**
  - The old app's main state is `localStorage['lowispike.v2']`: `xp`, `ledger`, `streak`, `logs`, `health`, `user`,
    and more. The full shape is in old `DATA_CONTRACTS.md`.
  - Feature keys include `lowispike.kitchen.v1`, `lowispike.move.v1`, `lowispike.companion.v1` and
    `lowispike.shopplan.v1`.
  - The new app reads these on first start, keeps unknown fields, and never resets `xp`, `ledger`, `streak` or the
    companion's highest stage.
  - On the same website address the browser shares this storage. An iPhone Home Screen app has its own storage, so
    members there get their data back by signing in and restoring from `user_state`.
  - Write migration tests for these cases: a missing field, a current state, broken JSON, storage blocked, and a
    replayed duplicate event.

---

## 7. What to carry over from the old code

**The rule:** copy *logic*, never *screens*.
- Before reusing a file, read it fully. Keep it only if it's self-contained (no DOM, no reaching into `index.html`
  globals) and its old tests pass.
- Otherwise, rewrite it from its tests and the contract docs.

**Good candidates** (files ending in `-core.js` are mostly pure logic and have tests in old `tests/`):

| Area | Old modules |
|---|---|
| Levels and XP | `world-home-core.js` (`STAGES`), `xp-tap-core.js`, `care-board-core.js`, `ranking-core.js`, and the `award()` contract in old `DATA_CONTRACTS.md` |
| Meal gap | `fast-edit-core.js`, `spike-core.js`, `meal-db-core.js`, `meal-detail-core.js`, `quick-add-core.js` |
| Food and Scan | `food-engine-core.js`, `food-assess-core.js`, `food-knowledge-core.js`, `food-names-core.js`, `food-policy-core.js`, `ingredient-core.js`, `scan-snap-core.js`, `scan-sort-core.js`, `scan-swap-core.js`, `better-pick-core.js`, and the `data/` folder |
| Water, sleep, move | `move-estimate-core.js`, `move-finish-core.js`, the sun meter's `model()` in `sun-meter.js`, `world-health-core.js` |
| Kitchen (later) | `kitchen-core.js`, `cart-core.js`, `grocery-*-core.js`, `shop-plan-core.js`, `week-basket-core.js` |
| Account | `account-sync-core.js` (backup without `health`), `cycle-care-core.js` |
| Community (later) | `community-chat-core.js`, `community-rooms-core.js`, `chat-humans-core.js`, `life-tree-core.js`, `people-directory-core.js` |
| Third-party | `vendor/` (ZXing barcode reader and others). Copy, never hand-edit. |
| iOS | `capacitor.config.json` and `ios/` (the Capacitor iPhone build) |

**Leave behind:**
- `index.html`, every `herb-*` file, `misty-*.js`, `home-*`, `living-*`, `liquid-glass*`, `apple-ui*`, `design-pass`,
  `style-sweep`, `true-black` and all the old CSS.
- The tutorial (rebuild it once the new screens exist).
- `MAYA-HANDOFF.md` and the `HANDOFF-*.md` files.

The old `DECISIONS.md` stays readable as history. This brief is what's current.

**Tests are the spec.** Port each old test that covers a module you carry over. The new suite starts from those, and
the test count only goes up.

---

## 8. How to build it

- **New repository** for the app. Ask Emmanuel for the name and whether it's public.
  - GitHub Pages hosting on a private repo needs a paid GitHub plan.
- **Stack:** plain JavaScript ES modules with Vite as the dev server and build, one folder per screen
  (`src/screens/home`, `src/screens/gap`, …), shared code in `src/core` (logic, no DOM), `src/ui` (bubbles, sheets,
  glass) and `src/world` (the living Home picture).
  - No framework: the carried-over modules are plain JS, and the old app proves the PWA approach works.
  - PWA: manifest plus a service worker. Wrap with Capacitor for the App Store when ready.
- **One file, one job.** No screen is allowed to patch another screen's DOM. That's how the old app grew ghosts.
- **Tests:** Node's built-in runner for `src/core`, Playwright (pre-installed Chromium) for screen checks at 390×844
  and one smaller iPhone size, plus an Android-sized check.
- **Show Emmanuel every screen** as a phone-format PDF plus an mp4 screen recording before calling it done.
- **The Home picture** is 768×1364, enough for a phone but soft on large iPhones. Ask Emmanuel for a higher-resolution
  version, ideally with Misty and the bubbles on separate layers so they can move on their own.
  - Until then, mockup v13's method works: lift each bubble and Misty out of the picture with a feathered mask and
    animate that piece.
- **Keep docs short:** one `README.md` (what it is and how to run it), one `DECISIONS.md` (dated, newest first) and
  this brief. Don't let them grow into the old 2,200-line log.

---

## 9. Switching members over

1. Build and test the new app at its own address. The old app keeps running.
2. Emmanuel and a few testers use the new app with their real accounts. Since both apps share Supabase, data is the
   same in both.
3. When version 1 is ready, the old address (`therealetm.github.io/lowispike/`) redirects to the new app. Its service
   worker must be updated once so installed Home Screen apps pick up the redirect.
4. Keep the old repo read-only as an archive. Don't delete it.

---

## 10. Open questions for Emmanuel (ask these first)

1. The new repo's name, and public or private?
2. Version 1 scope: are Meal gap, Water and Scan the right first three, or is another screen his members' daily habit?
3. The body references he liked (send again), and his 16 screenshots of the current screens.
4. Can he get a higher-resolution, layered version of the Home picture?
5. App Store from day one (Capacitor), or web app first?
6. The stream runner game (gliding down the stream toward the galaxy, from the Misty tap): after launch, or part of
   version 1?
