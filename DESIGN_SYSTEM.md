# LOWiSPIKE design system

Emmanuel, 4 Dec 2026: every app door (Studio, Kitchen, Move, Chat, Gap, Sleep, Water and the world) should look like it was designed by the same studio: different apps, same design logic.

**Files:** `lowi-design.css` (tokens and components) and `lowi-design.js` (`window.LowiDesign`: shell, header, back button, icons). Both load in `index.html` and are precached in `sw.js`. On their own they change nothing: every token is `--ld-*`, every class is `.ld-*`, and a screen uses them only when its redesign opts in.

**Stable API.** Door redesigns run in parallel on top of these names. Add new tokens or classes; never rename, remove or change the meaning of an existing one. Door-specific styling stays in the door's own file.

## The look

Black-blue space with faint stars (`--ld-bg`, `--ld-space`), dark translucent glass with a thin cyan rim (Misty's membrane as a still picture, from the Home bubbles), white bold titles and grey secondary text in the system font (For You), cards and rows like Feed. Each door has **one accent colour**, taken from its home-screen icon; everything else is shared.

## Door accents

Set `data-ld-door` on the door's root: `world` cyan `#8fe7ff` · `studio` gold `#e8bf5e` · `kitchen` orange `#ffa25e` · `move` green `#47e091` · `chat` blue `#5aa1fb` · `gap` turquoise `#4fd6e6` · `sleep` violet `#a08bff` · `water` blue `#5fa8ff`. Use `var(--ld-accent)`, `--ld-accent-2` (darker end of gradients), `rgba(var(--ld-accent-rgb), a)` and `--ld-on-accent` (text on an accent button). Never hard-code a door colour.

## Tokens

- **Type:** `--ld-font`; sizes `--ld-fs-display` 34, `-title` 28, `-h2` 20, `-body` 16, `-sub` 14, `-cap` 12, `-num` 44 (the one big number). Nothing under 11 px. Fields stay 16 px (no iPhone zoom).
- **Ink:** `--ld-ink` white, `--ld-ink-2` secondary, `--ld-ink-3` hints; `--ld-good` / `--ld-mid` / `--ld-bad` for spike status; brand `--ld-cyan`, `--ld-blue`, `--ld-violet`.
- **Glass:** `--ld-glass-fill`, `--ld-glass-flat`, `--ld-glass-press`, `--ld-glass-blur`, `--ld-rim`, `--ld-rim-strong`, `--ld-rim-grad`, `--ld-glass-sh`, `--ld-glow`.
- **Shape:** `--ld-r-xl` 28, `-lg` 24, `-md` 18, `-sm` 14, `-pill`.
- **Spacing:** 4 px grid `--ld-s1`…`--ld-s10`, `--ld-gutter` 16, `--ld-max` 520 (content column), `--ld-tap` 44 (minimum tap target), `--ld-safe-t` / `--ld-safe-b`.
- **Motion:** `--ld-ease` (soft spring), `--ld-fast`, `--ld-med`; reduced motion turns animations off.
- **Layers:** `--ld-z-shell`, `--ld-z-sheet`.

## Components

- **App shell:** `.ld-shell[data-ld-door]` > `.ld-head` + `.ld-main` > `.ld-col`. Full screen over the world, safe areas handled, accent glow at the top.
- **Header:** `.ld-head` with `.ld-icon-btn.ld-back` left, `.ld-head-title` centre, one `.ld-icon-btn` or `.ld-spacer` right. Big page title under it: `.ld-hero` > `.ld-display` + `.ld-sub`.
- **Text:** `.ld-display`, `.ld-title`, `.ld-h2`, `.ld-label` (small caps section label in the accent), `.ld-sub`, `.ld-cap`, `.ld-num`, `.ld-accent-text`.
- **Cards:** `.ld-card`, `--hero` (accent rim and glow, one per screen), `--flat`, `--rim` (the Home-bubble gradient rim).
- **Rows:** `.ld-list` > `.ld-row` > `.ld-row-ico` + `.ld-row-tx` (`b` + `small`) + `.ld-row-end` / `.ld-chev`.
- **Buttons:** `.ld-btn` + `--primary` (accent gradient, one per screen) / `--glass` / `--quiet` / `--danger`, sizes `--lg`, `--block`. Round: `.ld-icon-btn`. Big equal choices: `.ld-choices` > `.ld-choice` (icon, label, `small`).
- **Controls:** `.ld-chips` > `.ld-chip.is-on`; `.ld-seg` > `button.is-on`; `.ld-field`.
- **Data:** `.ld-stats` > `.ld-stat` (`b` + `small`); `.ld-progress` > `i` with `style="--ld-p:40%"`; `.ld-bars` > `.ld-bar` > `i` with `--ld-p`, `.is-today`.
- **Other:** `.ld-empty`, `.ld-note`, `.ld-divider`, `.ld-scrim` + `.ld-sheet` > `.ld-grabber`, `.ld-in` (entry animation).

## Icons

One style everywhere: 24 px grid, 1.8 stroke, round caps and joins, `currentColor`, no fills except dots. `LowiDesign.icon('water')` returns the SVG. Names: back, close, chev, more, plus, undo, check, share, settings, water, gap, sleep, move, kitchen, chat, studio.

## JS shell

```js
var s = LowiDesign.shell({ door: 'water', title: 'Water', back: goHome,
  action: { icon: 'settings', label: 'Settings', onClick: openSettings } });
s.col.innerHTML = '<div class="ld-hero"><h2 class="ld-display">Water</h2><p class="ld-sub">3 of 6 glasses</p></div>';
document.body.appendChild(s.root);
```

## Rules for door redesigns

1. Root is `.ld-shell` with the door's `data-ld-door`.
2. One `--primary` button and at most one `--hero` card per screen.
3. Colours, radii, spacing and type come from tokens only.
4. Back button top left, always the same.
5. Tap targets at least 44 px.
6. Don't edit `lowi-design.css` from a door task; if something is missing, add it in a small separate change, never by renaming.

## The Kitchen (9 Dec 2026)

The Kitchen game (`fridge-kitchen.js`, its own `#kgOv`, not an `.ld-shell`) sets `data-ld-door="kitchen"` and its look comes from these tokens through one layer at the end of `fridge-kitchen.css` ("the kitchen in the app's own look"): `--ld-frost` backdrop, glass cards, buttons and sheets with `--ld-rim`, white system type, `--ld-ink-2` secondary text, the kitchen accent for the main button, labels and highlights. The old brass, walnut, cream and serif titles are gone. Real objects keep their own colours (food, steel bin and baskets, fire, cutting board, plates). `tests/kitchen-look.test.cjs` guards it. In the Dark (true black) look, `true-black.js` turns its dark blues neutral like everywhere else.
