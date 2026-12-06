# LOWiSPIKE world (app2)

The new, simple app. **Home is Emmanuel's stream picture, alive** (see-through jelly, painted bubbles, meal-gap
countdown, wallpaper mode). **All apps** opens all 13 apps over the blurred world. The old app in the repo root stays
live and untouched until this one replaces it.

Plain classic scripts, global namespace `L`, no build, no modules. Works from file://, GitHub Pages and the artifact preview.

## Run it
`python3 -m http.server 8123` from the repo root, then open `http://localhost:8123/app2/index.html`.
Live frames (bridged apps) only load on localhost, lowispike.com and therealetm.github.io (`L.canFrame` in `js/core.js`);
anywhere else a bridged app opens a landing page with a link out. `L.liveUrl` assumes this page sits next to the old doors
(`../kitchen/`, `../studio/` ...); change it when the new app moves to the site root.

## Files
| File | What it holds |
|---|---|
| `index.html` | layers: `#world`, chips, `#hub`, `#app`, `#live`, `#run`, sheet, night, level-up, toast |
| `css/app.css` | all styling (glass bubbles, tabs, wide-window phone stage, reduced motion) |
| `js/core.js` | state `lowi3`, `L.award/revoke/spend/cap`, looks/places, icons, **`L.APPS` registry**, `L.canFrame` |
| `js/world.js` | Home picture layers, bubbles, fx, jelly lines, wallpaper mode |
| `js/ui.js` | router and back stack, hub, sheet, toast, level-up, boot |
| `js/apps.js` | bridge to the working apps, landing page, live frame |
| `js/native-a.js` | Gap, Water, Companion, Shop |
| `js/native-b.js` | Sleep (night mode), PMOS, Spike Camera (food name) |
| `js/surf.js` | the game: Home turns 3D under your finger and the jelly rides out into the metabolic world (three.js) |
| `vendor/three.min.js` | three.js r160 (MIT, `three.LICENSE`); do not hand-edit |
| `art/` | plate (stream without jelly), jelly, glass bubbles, galaxy; the ride's skies (`sky-*`), water (`caustic`), walls (`comb`), cells (`cell`) and roots (`bark`), all cut from Emmanuel's Gemini pictures |
| `data/` | 142 everyday foods, 7 organ lessons (from the old app's data) |

## Rules kept from the old app
Light/XP once per event id (taps and navigation earn nothing); fasts never rewarded past 16 h; levels 0/100/300/700/1500/3000
never regress; short warm copy, no guilt; qualitative non-medical health education only; health data stays on the device;
dark mode only, no emojis (drawn icons), no purple, no humans; reduced motion respected; cheap animations (Android).

## Native or bridged
Native: Companion, Gap, Water, Sleep night mode, PMOS check-in and cycle log, Spike Camera food-name check, Shop (looks and
places), the surf, All-apps hub.
Bridged (the old app inside the world's frame): Studio, Kitchen Hub, Workout Lab, BeHealthy, FHP, My Store, DAC, plus live scan,
photo, gallery and barcode, sleep sound clips and AI review, hormone-friendly meals.

To rebuild a bridged app: set `kind: 'native'` on its `L.APPS` entry, add `L.mods.<id> = { open(body, app) { ... } }` in a new
script (load it before `vendor/three.min.js`), keep `liveFeat` for the pieces that still bridge. Navigation, back button and the `live-<id>`
route already handle both kinds.

## Decisions (6 Dec 2026, Emmanuel)
- One repo for now. The new app lives in `app2/`; the old front-end code is not copied. The old app is the spec (its backend,
  data, rules and what each screen does); every screen is rebuilt fresh in this design. A private repo can be split off any time.
- Bridged apps are a stopgap, not the new app. Rebuild natively in this order: Kitchen Hub, Workout Lab, FHP, then BeHealthy,
  My Store, DAC, Studio (these lean on the backend).
- The game is the world, not a bubble. No Play bubble: tap the jelly, it wakes, and you steer it through the world; the app
  bubbles are cells you swim into; the tunnel mouth leads into the run. This needs new art, because the jelly is painted into
  the picture and cannot move without leaving a ghost: (a) the scene without jelly and bubbles, high resolution, (b) the jelly
  alone, (c) more places down the stream.
- The game is a fast surf, not a slow swim (6 Dec 2026, from his Sled Surfers video: "people could just fly around it really
  slow. It was quite boring... the homepage should be a viral screen recorder"). Tap the jelly: a 3D ride down the glowing stream
  with a chase camera. Pull back and let go (slingshot), drag left and right to steer up the walls, golden ramps throw you over
  gaps, a spiral tube rolls the camera, light dots and glass bubbles to catch, about 30 s to the finish. Light from it is capped
  at 40 a day (`L.cap('run')`). The course is generated from a seed; without WebGL it says so, and X goes back.
- Home is the game's first frame (6 Dec 2026, Emmanuel: "the home screen is supposed to be the game at the same time ... the
  moment the user clicks on the companion ... the bubbles disappear, and then they are moving through the metabolic world";
  "your world looks quite empty"). Tap the jelly: the same picture turns 3D (the painting is laid on a funnel of depth around its
  light), the bubbles fade, the camera flies into the painting behind the jelly and through its light onto the stream. No
  slingshot, no separate screen. The world has four parts after his storyboard: the departure (roots, mushrooms), the garden
  of cells and crystals, the golden nerve trail, open space out through a ring of light. Each part has its own painted sky cut
  from his pictures, only the parts without a jelly in them (one companion, never two). A light bloom makes it glow.
- Glass like Apple's lock screen (6 Dec 2026, from Emmanuel's wallpaper screenshots). Tap empty space on Home for the wallpaper
  view: the date, a big glass clock, and two rings like phone widgets (Gap and Water, symbol and number only). Chips, cards and
  sheets are lighter, more saturated glass with a bright top rim, so the world glows through. A web app cannot add real iPhone
  widgets; that needs the App Store version.
- Home must look more high-quality than a single picture: better art first, then motion. Higgsfield is connected but the
  balance is 0 credits (about 0.75 per image); Gemini also works for the pictures.

## Not done yet
Sign-in and cloud sync (same Supabase later), payments, German and Spanish, migration of the old app's data (`lowispike.v2`,
kitchen and move keys), reminders, a physical-device run (Android and iPhone), a visual pass with reduced motion on.

`world-tour.mp4` is an 87 s walkthrough. `preview.mp4` is the older first prototype.
