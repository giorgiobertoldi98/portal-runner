---
paths:
  - "index.html"
  - "style.css"
  - "src/ui/**"
---

# Layout — screens, HUD placement and responsiveness

How every screen is laid out so it works on a phone held sideways and on a PC. This spans the markup, the stylesheet and the UI modules, so it lives here rather than in one folder.

- **Drawn look** (GAME.md, One drawn look): every screen or card outside the in-game HUD is a page surface (`.screen.paper`, `.card.paper`, `#rotate`) built from the tokens in `style.css`. Page surfaces redefine `--ink`, `--ink-soft`, `--ink-line` and `--on-ink` to the dusk palette (`--page-ink` on `--page-1` / `--page-2`, which set how light or dark the screens are), so anything coloured from `var(--ink)` (the shared `.paper …` controls, mixes via `color-mix`) works on both page and held-item paper. Never hard-code an ink or paper colour; mix from the tokens. `ui/menuArt.js` reads `--page-ink` and `--page-base`.
- **Landscape only.** Portrait has no layouts: the rotate notice (`#rotate`, shown by an `orientation: portrait` media query) covers everything, and `main.js` pauses a run and draws nothing while it matches. That query is the only orientation rule; every other responsive rule is written by height and width.
- **Responsive by screen height first.** Phones held sideways are short, not narrow: their rules use `max-height: 500px`, and `max-height: 360px` for the same phone with the browser's bars showing (about 270px tall), which every screen must survive too. Reuse the breakpoints already in `style.css` before adding a new one.
- **Size to the visible area**: full-screen layers use `position: fixed; inset: 0` or `height: 100%` (which follow the bars as they show and hide), never `100vh`, which on phones is the height without the bars; where a height must come from the viewport, use `svh`.
- **The UI dial `--u`**: one pixel of interface, 1px on a 1280×720 screen, following the screen between 0.8px and 1.6px (never below 1px on touch), and pinned at 1px by the `max-height: 500px` rules. Base rules write lengths as multiples of it (`calc(40 * var(--u))`, also the bounds of a `clamp()`), so the whole interface keeps its proportions on any screen; the phone rules stay in px (the dial is 1px there). Hairlines (≤ 2px), shadows and blurs stay in px. An icon whose size comes from its SVG attributes gets a CSS size on the dial too. JS that sizes layout measures the elements rather than assuming px (the map reserves room for what its side pages hold).
- **Relative and safe-area aware**: sizes in `clamp()`, `vmin` and the like rather than fixed assumptions; anything at an edge adds the matching `env(safe-area-inset-*)`.
- **Touch gutters**: the system buttons (pause, sound, controls) sit top left and the world chip with the hearts top right, on every device; on touch the two pads mirror each other, the same size, height and distance from their side of the screen (`--pad`, `--pad-y`, `--side`); the item bar (centred above the look pad) and Drop gem (left of it, level with its centre) are placed from those and keep the same `--gap` from the pad, so everything follows the pads when they shrink. Tool buttons share the system buttons' size and panel look.
- **Held items** are inset by `--held-m` on every side, so their proportions follow the screen's; they fill their own shape rather than a fixed aspect.
- **Room for longer text**: translations run up to ~35% longer; labels wrap or shrink rather than clip, and no width is sized to the English words. Check with `?lang=pseudo`.
- **Nothing scrolls** unless meant to: the menu never does (`overflow: hidden` is only a safeguard; the short-screen rules must make it fit).
- **Check before calling it done**: screenshot the screens the change touches at 1280×720, and at 667×375 and 667×270 with touch emulated, and look for overlap, clipping and unwanted scrolling. The full check, `task screens` (every screen at those sizes plus laptop, tablet and large monitors; it reports anything off screen, clipped, overlapping or scrolling and saves screenshots to look over), runs only when Giorgio asks for proper checks.
