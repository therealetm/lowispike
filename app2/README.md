# LOWiSPIKE world (app2)

The new, simple app. **Home is Emmanuel's stream picture taken apart in 3D and breathing** (the jelly stands on his stream,
glass bubbles round it, meal-gap countdown, wallpaper mode); tap the jelly and the same picture becomes the ride. **All apps** opens all 13 apps over the blurred world. The old app in the repo root stays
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
| `js/world.js` | Home: the bubbles' icons and numbers, placed round his picture's portal and stream (`CELLS`), jelly lines, wallpaper mode; the painted plate when WebGL is missing |
| `js/ui.js` | router and back stack, hub, sheet, toast, level-up, boot |
| `js/apps.js` | bridge to the working apps, landing page, live frame |
| `js/native-a.js` | Gap, Water, Companion, Shop |
| `js/native-b.js` | Sleep (night mode), PMOS, Spike Camera (food name) |
| `js/surf.js` | the world: one live three.js scene. Home is his picture projected onto its own depth (ground, tunnel, portal); the portal is a window into the ride's own cosmos; the ride runs along strings of his water (jumps between strings, bad cells, swipe speed, hold the jelly to fly fast, energy, stars) |
| `vendor/three.min.js` | three.js r160 (MIT, `three.LICENSE`); do not hand-edit |
| `art/` | `stream-clean` (his stream picture, the 3D Home), `home-mask` (where its water flows, where it sparkles, the portal opening), `liquid` (the water the strings are made of, cut seamless from his liquid picture), plate (the fallback Home), jelly, glass bubbles, galaxy; the ride's skies (`sky-cosmos`, `sky-core`, `sky-trail`), the water (`caustic`) and cells (`cell`), all cut from Emmanuel's pictures (`bark`, `comb`, `sky-depart` are unused now) |
| `data/` | 142 everyday foods, 7 organ lessons (from the old app's data) |

## Rules kept from the old app
Light/XP once per event id (taps and navigation earn nothing); fasts never rewarded past 16 h; levels 0/100/300/700/1500/3000
never regress; short warm copy, no guilt; qualitative non-medical health education only; health data stays on the device;
dark mode only, no emojis (drawn icons), no purple, no humans; reduced motion respected; cheap animations (Android).

## Native or bridged
Native: Companion, Gap, Water, Sleep night mode, PMOS check-in and cycle log, Spike Camera food-name check, Shop (looks and
places), the ride (Home's own 3D world), All-apps hub.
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
- Home and the game are one live 3D world (6 Dec 2026, after the InCell VR video: "you are truly driving around or floating
  around your inner world ... this spinal, and you can go around it, and you have to dodge this and do that, and you get points
  ... make it modern"; and "our home screen should actually be almost like a 3D world, where it feels like it's one continuation
  from the home screen to the game"). Home is the scene at rest: the jelly floats over the start of a glowing stream, the app
  bubbles hang in the same space (glass drawn in 3D, icons and numbers drawn on top, at different depths so they drift apart
  as the camera breathes), and a drag on empty space turns the view round the jelly. Tap the jelly: the bubbles burst off and
  the camera drops in behind it, the ride starts from that frame. Nothing fades. The ride (about 50 s): the jelly rides the
  outside of the stream; drag left and right to circle it, and the world rolls so the jelly is always on top. Catch the gold
  stars (the shape of the light you earn), a combo of 10 doubles them and 24 triples them; glass bubbles are worth 5; gold
  arrows give a burst of speed; red sugar spikes (singles, slaloms, spirals, a ring with one way through) only slow you down
  and reset the combo, no fail state. Up to 3 stars at the end (how much light you caught, how few spikes you hit). Out through
  the ring of light, a white flash, and you are back in the same corner with a new stream waiting. Light stays capped at 40 a
  day. Home renders at 30 frames a second and stops while an app covers it; with reduced motion Home is a still picture, the
  launch is short and there is no shake. Without WebGL, Home is the painted plate and the ride says it needs a newer browser.
  The old slingshot, half-pipe walls, ramps and the painting-funnel are gone.
- Home is his picture taken apart, and its water is the ride (6 Dec 2026, Emmanuel, with his stream picture: "take everything
  apart, since that home screen is supposed to be 3-dimensional ... everything is supposed to be kind of like breathing";
  "the Zylinder can just be made of this water ... similar to that one penguin game, just that our water is more cylindrical";
  "bad cell, like actual bad cell ... growing out of that water"; "long press on my companion, it gets really, really fast ...
  the more energies that I gather, the faster that I can go"; "swipe back, then it gets a bit slower"; "jump from string to
  string ... Our version has more strings of water"; "make it longer"; "it begins from this perspective in the image ... the
  beginning of our game is our wallpaper, which is also where the interface lives in"). Home is his exact picture, laid onto
  its own depth (the ground, the tunnel walls, the arch with the portal), so the view breathes in 3D: the camera drifts, his
  water ripples, the sparkles twinkle, motes drift, the jelly stands on his stream.
  The glass bubbles sit round the portal and the stream, never on them. Tap the jelly: his stream rises into a string of water
  under it, the camera dives low through the tunnel and the portal into the cosmos (the window and the liquid: next entry). The ride is about 3.5 km of
  water strings: side strings branch off, braid round the main one and flow back; tap to jump to the string above you (the
  world rolls over), or to hop over a bad cell when no string is there. Bad cells grow out of the water ahead of you and slow
  you down. Swipe up for more speed, down for less; swipe sideways to steer round the string. Hold the jelly to fly fast; the
  more energy you caught (light, gold, glass bubbles), the faster and the longer; flying fast smashes bad cells. Light stays
  capped at 40 a day. With reduced motion Home is a still picture, the launch is short, no speed lines, no shake.
- The portal is a window, and the strings are his liquid (6 Dec 2026, Emmanuel, from his phone, with two pictures of glowing
  liquid: "the background disappears all of a sudden out of nowhere ... the cut out can just be a window to the game so that the
  transition seamless"; "it's not fluid ... Look at the liquid in our image. You should have just expanded on that"; "in the outer
  galaxy ... we can now slide around it full circle ... when they're on the other side ... that they're actually on their head").
  The cut-out portal shows the ride's own cosmos from Home on: the real sky, the planets and galaxy his painting has there, and
  the string flowing away into the bright heart of the portal. Nothing is swapped or hidden while you can see it and there is no
  flash: you fly through the window and the picture is put away once it is behind you. The strings are made of his liquid
  (`art/liquid.webp`, cut seamless from his picture): see-through water with light threads and gold veins that flow along, a
  rippling surface, sparkles. At the launch his stream comes alive under the jelly: the liquid spreads from under it, runs flat
  along his painted stream, lifts and goes through the window, and rounds out into a string past it. On his stream you ride
  straight; past the window you can slide all the way round the string. A galaxy glows far below in the cosmos, so on the far
  side of the string it hangs over your head and you feel upside down. Up close, his picture is blurred softly instead of
  showing its pixels.
- Glass like Apple's lock screen (6 Dec 2026, from Emmanuel's wallpaper screenshots). Tap empty space on Home for the wallpaper
  view: the date, a big glass clock, and two rings like phone widgets (Gap and Water, symbol and number only). Chips, cards and
  sheets are lighter, more saturated glass with a bright top rim, so the world glows through. A web app cannot add real iPhone
  widgets; that needs the App Store version.
- Home must look more high-quality than a single picture: better art first, then motion. Higgsfield is connected but the
  balance is 0 credits (about 0.75 per image); Gemini also works for the pictures.

## Not done yet
Sign-in and cloud sync (same Supabase later), payments, German and Spanish, migration of the old app's data (`lowispike.v2`,
kitchen and move keys), reminders, a physical-device run (Android and iPhone; the 3D Home and ride were only checked in a desktop browser at phone sizes,
with and without reduced motion).

`world-tour.mp4` is an 87 s walkthrough. `preview.mp4` is the older first prototype.
