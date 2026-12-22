# The Explorer — the game

> The game as designed: its ideas, principles, mechanics and tuning, as the player experiences them. It describes the current state only (git history is the changelog), and holds no implementation: how things are built lives in the code and in the notes beside it (see `CLAUDE.md`, Documentation).

## The worlds' own files
What belongs to one world alone is in that world's file: its look, places, hunter, mechanics, items, toasts, and the settings and values that differ from the shared ones. **Read a world's file only when the work concerns that world**; this document is enough for everything else.
- `docs/worlds/glacier.md`: The Frozen Peaks. The Yeti and its speeds, the note, the ice hole and the explorers' map, the snow storms.
- `docs/worlds/quietHouse.md`: The Quiet House. Its two looks (asleep and awake), the parlour.
- `docs/worlds/alien.md` and `docs/worlds/desert.md`: their gem and hunter; the rest is still to be designed.

A rule moves here once a second world shares it.

## Concept
The Explorer is a personal 3D game played in the browser. You are the explorer, the one the title names. It has polished graphics and sound. It must be fun but not impossible.

## Design principles
General principles that guide every design decision. New ones are added here as they come up.
- **Show, don't tell.** When the game wants you to do something (open a new item, take something, notice a tool), it prompts visually (a glow, a pulse, the item's name beside it) rather than with a toast. Toasts are for what can't be shown. Highlighting the thing itself is enough: no arrows pointing at it. A prompt carries at most one or two plain words (the item's name, "Take the note").
- **Let the player work it out.** Hints and toasts suggest rather than explain: short and a little cryptic. It's fine if a player doesn't get it straight away: figuring it out is part of the fun.
- **The voice.** One voice speaks to you throughout: the toasts, the notes you find and the tools left for you to take all come from the same unseen person. It is as if they had prepared everything for you (the worlds, the tools, the hunters): they know what is here, what is happening and what lies ahead. They are on your side even while they set you challenges: behind their words, mystery and a challenge, but also delight that you are here living it. They are also a little mischievous: now and then they may mislead the explorer on purpose (a hint that points the wrong way, a calm line before something surprising), or lead them close to peril, because they love watching the explorer in such adventures. It is never cruel: the peril is always one the explorer can get out of, and the tone stays fond. They never say they prepared the worlds, the hunters or the challenges; at most, now and then, they own up to something small of their own (their refuge).
- **Don't spoil.** A world's arrival line (shown as you start) gives only its atmosphere, in a few words and no verbs: never what is there or what hunts you.
- **One drawn look.** Every screen, card and illustration (menu, Settings, pause, end, notices, held items, future documents and art) is drawn like the explorers' note: ink outlines and watercolour washes on warm paper. Screens are that drawing at dusk, with darker vibes: pale ink on a deep violet sheet, where the worlds' colours glow (dark, never black). Things you hold up to read stay dark ink on light paper. Only the 3D world and the HUD over it (translucent dark panels, so the world shows through) look different. Anything new follows the same look.
- **Keep the HUD quiet.** Few toasts, small and out of the way, in the HUD's own style; nothing covers the middle of the screen unless you asked for it (a held item).
- **What you find stays with you in that world.** Items gather as you find them and stay until you leave the world through its portal; being caught doesn't take them away.
- **Small rooms get a fixed camera.** In a clearly bounded small room (one you can see all of from one spot) the camera stops following and holds one shot that shows the whole room, and you only walk there; it eases in as you enter and swings behind you as you leave. Passages and open ground keep the following camera.
- **Tension comes from what you carry, not from a timer.** The decision that matters is how many gems to risk carrying at once. Speeds are fixed per state and never ramp up over time.

## Design rules
- One calibrated game mode: no difficulty levels, no stamina. Tuning happens through Settings.
- Every speed is a fixed fraction of the running speed V, times the pace of the world you're in (see Speeds).
- Whatever differs from world to world is set for each world on its own (gems needed, pace, camera distance…), never shared.
- No level numbers shown to the player: worlds are referred to by name only.
- Landscape only, on every device (see Screens and orientation).
- Every build works on touch (phone) and on PC.
- PC is played with keyboard and mouse together: WASD to move, the mouse to look. No arrow keys and no keyboard-only path (hints and guides assume a mouse).
- Your items are kept together in one bar; Drop gem is a separate control, since gems are not items. Both stay apart from the system buttons (pause, sound, controls) but share their look.
- Items you hold up to read are kept per world and picked from one place; adding a new kind of item never takes another item's place.
- Anything you hold up to read (a map, a note, future documents) is a held item (see Held items).
- The map's arrow always shows the explorer's heading, never the camera's.
- Gems are heard only with a gem-finding tool: without one, in any world, they are silent and only glimmer when you're right next to them (see Gems).
- Toasts are rare and terse; see Design principles and the list under Toasts.

## Screens and orientation
- **Landscape only**, on mobile and on PC. Every screen (menu, Settings, the run, the note, the map, the controls card, pause and end screens) is designed for a screen wider than it is tall.
- On a screen taller than it is wide (a phone held upright, or a PC window narrower than it is tall) a full-screen notice covers everything: a phone icon turning sideways, "This game plays sideways" and, on touch, "Turn your device to landscape. If it doesn't rotate, switch off rotation lock" (on PC: "Make the window wider than it is tall"). Nothing is drawn behind it. A run in progress pauses, so turning the phone back shows the pause screen and nothing happens until you press Resume.
- Browsers don't let a page lock the orientation (outside fullscreen), which is why the game blocks portrait with the notice instead of rotating itself.
- The interface grows and shrinks with the screen and keeps its proportions, from a phone to a large monitor (on touch screens it never gets smaller than on a laptop, so it stays easy to tap).
- Every screen must look right on small and large screens alike, and on a phone whether or not the browser's bars (address bar, status bar) are showing: nothing overlaps, is cut off or scrolls where it shouldn't, and controls stay comfortable to reach on touch.

## Structure
- The game is a sequence of themed worlds. World order: **Glacier → The Quiet House → Alien → Desert**.
- There is no win: the run ends either when you're caught with no lives left or at the path not yet drawn (see below), beyond the last open world, since more worlds will be added. Only the first world is open for now: stepping through its portal leads to the path not yet drawn. The menu still shows every world's portal.
- Each world can bring its own hunter behaviour, its own mechanics (e.g. the Glacier's snow storms) and its own settings. A hunter without its own behaviour gets the plain chase, and a world may have no hunter at all.
- **Still being built**: The Quiet House has one room so far (see its file), seen with the family asleep or awake, with no gems, portal or hunter yet. It is played from its tab in Settings and left from the pause card.
- Default rules: 3 lives; 3 gems needed in each world that has gems. Each world holds exactly the number of gems it needs: no spares. All values in this document are defaults and can be changed in Settings.

## Main menu (landing view)
- **Drawn, not rendered**: the menu (like Settings and the loading screen) is a page in the same hand-drawn style as the explorers' note (ink outlines and watercolour washes), drawn at dusk: pale ink on deep violet paper. It sets the look for the game's illustrations.
- The drawing shows the void between worlds: a winding chain of floating islands climbs into the distance, each carrying a portal (one per world) washed in its world's colours, its swirl turning slowly, with no name on it. The nearest is large and clear; the farther ones are smaller and paler, so you only glimpse what's coming. A dotted route links them like a path on a map. Dark gems, sketched in each world's design, drift past and glint now and then; tiny stars twinkle. The islands bob gently. A new world appears here automatically. With reduced motion on, everything is still.
- It names no specific world: the copy is about the expedition as a whole. The title is inked in the worlds' colours, mixed with the pale ink, drifting slowly (still when reduced motion is on).
- Layout: the text sits on the left, vertically centred; the drawing fills the rest of the screen on the right and never sits under the text. The title, "The Explorer", stays on one line beside the drawing, growing and shrinking with the screen.
- **The menu never scrolls**: everything fits on one screen.
- From top to bottom: the title; a handwritten tagline ("Discover worlds, hunt gems, jump into portals… but be careful on your way"); then the buttons **Begin the expedition** (inked) and **Settings**, and below them, with less weight, **Controls** as a quiet text link with a small "?" (the HUD's controls icon). No summary of the rules: the tagline says enough, and the rest is found by playing. The copy doesn't describe how gems are found. The menu doesn't list the controls itself: **Controls** opens the controls card over the dimmed menu, and closing it (× or Esc) returns to the menu (see HUD and camera).
- **Sound**: one calm background track shared by the main menu, Settings and the path not yet drawn, belonging to no single world: a slow C-major pad, a low drone, a rare glass note and a faint airy hush. Browsers allow sound only after a gesture, so it fades in on the first touch, click or key. A run plays at a lower overall level so the game doesn't jump out at you after the menu. Returning to the menu crossfades back to the menu track and silences all in-game sounds (gem hum, portal hum, heartbeat).

## Settings
- Opened from the main menu. Changes apply from the next run and are remembered in the browser. **Reset to defaults** restores the values in this document (on / off switches stay as they are).
- **Layout** (landscape): a paper page like the menu. On the left, the title, the tabs in a column (General, then one per world, named after it with a dab of its colour, no numbers) and, at the bottom, "Changes apply from the next run", **Done** and **Reset to defaults**. On the right, the chosen tab's name and its settings, in two columns where there is room, starting with a **Play this world** button (it begins a run in that world alone, with the usual rules: its portal always leads to the path not yet drawn) and then the tab's own **Debug** section (switches for testing, set apart by a dashed rule); only that side scrolls when they don't fit, never the page (on a very short screen the list of tabs scrolls too, so Done and Reset always stay in view). Esc also closes it.
- **General**: language (see below), base speed V (12 m/s), speed lost per gem (15% of V per gem carried, 0–30%; never below 45% of V), portal safe radius (13 m), lives (3).
- **Debug** (every switch off by default, remembered on its own and left alone by Reset to defaults):
  - General, **Start with all items**: every world starts with all the items it lets you find already among your items, quietly: none glows or opens by itself, and the first one is selected (without showing it); they are no longer lying in the world. Everything else plays as normal. It applies from the next world you enter.
  - Every world with gems, **Start with all gems**: that world starts with you carrying every gem its portal needs (none lie on the ground), at the usual carrying speed.
- **Language**: the game starts in Italian, whatever the browser's language, until you choose another (the choice is remembered). The choice appears only once the game speaks more than one language: each language named in itself, and choosing one restarts the game at the menu in that language (settings are kept). Reset to defaults leaves it alone. Key names are written as that language's keyboards print them (in Italian, Shift is Maiusc and Space is Spazio); the rest (WASD, Q, Esc, M, A / D) are the same in every language.
- Hints that quote your carrying speeds update to match the speed lost per gem.
- **Worlds** (each in its own tab; the defaults here hold unless the world's file gives its own, and settings only one world has are listed there):
  - Every world: pace (100%, 40–150; see Speeds) and camera distance (7.5 m, 3–12).
  - Every world with gems: gems needed (3, range 1–12; exactly this many gems are hidden in the world), and gem distance from the safe zone (50 m, 0–150; see Gems).

## Controls
- **Touch**: the left thumb moves with a joystick (it jumps to where the thumb lands anywhere on the left side); directions are relative to the camera, the explorer turns to face the way it walks, and pushing to the edge runs. The right side of the screen moves the camera (drag sideways to look around, up and down to tilt). Tapping an item's button holds it up.
- **PC**: keyboard and mouse together. WASD moves (relative to the camera), Shift runs, the mouse moves the camera (drag, or move once the pointer is locked by a click). Q drops a gem. Space takes things when something is within reach and otherwise holds up the selected item (Space again puts it away). The mouse wheel (or 1–9) picks one of your items. Esc pauses (and resumes), M mutes. The controls card (the "?") lists the main ones (see HUD and camera).
- **Holding an item up** (see Held items): the game's own controls stop: you can't walk, run or move the camera, and both touch pads are hidden. Whatever an item lets you do, it does on itself.
- An item's own controls work while it's open (the map's are in the Glacier's file). With the map closed the camera never turns the explorer.
- **In a room with a fixed camera**, the direction you walk in is kept while you keep moving that way, so the camera switching never bends your path.
- Standing still (letting go of the joystick, or no movement key held) is what sends the Resonance Call in worlds that allow it.

## HUD and camera
- **Pause, controls and end screens** are paper cards in the menu's drawn style (pale ink on the dusk paper, an inked flourish under the title), held up over the dimmed world like the note, always straight (never tilted). The end title is soft red. On a phone held sideways the end card goes wide and short: the stats in one row, the buttons side by side; the pause card keeps its buttons stacked, as on PC.
- The HUD, the arrival banner and the end screen name the world only (e.g. "The Frozen Peaks"). The end screen (caught with no lives left) shows time, gems delivered and catches, plus the world you were caught in.
- **Play again** (on the end screen and the path not yet drawn) starts a new run in the world the last one ended in, the same kind of run: a world played alone stays alone; a run begun from the menu goes on through the portals from there. Only **Begin the expedition** starts from the first world.
- **Top left**: the system buttons, in this order: pause, sound and controls (a "?"), on PC and touch alike. They are not game tools. Sound and controls are also on the pause card, as two small round buttons under Resume and Quit to menu: on PC the mouse is busy looking around during a run, and it's free once the game is paused (Esc).
- **Top right**: your lives (hearts), then, in the corner, one compact chip, the same design on every screen: the world name, then the gem icon (a snapshot of that world's own gem in its revealed colours, with a soft glow) with "0 / 3 in the portal" (the label always stays, so it is clear the count is gems already inserted). The gems you carry are counted only on Drop gem. In a world without gems the chip shows the name alone. The portal opening is shown by the chip's glowing border (in the first world also by a toast; see Toasts). The hearts sit just left of the chip, outside it, aligned with its top. On a narrow screen the world's name shortens before the chip reaches the system buttons.
- **Controls card**: the "?" (on the HUD or on the pause card) or **Controls** on the main menu holds up a card titled "Controls" listing the main controls for the device in use, in two short columns of a key or gesture and what it does, with a round close button (×) in its top-right corner (Esc too). Opened from the HUD it pauses the run and closing resumes it; opened from the pause card closing returns there; opened from the main menu it returns to the menu. It covers moving, running, looking around, taking things and opening items, pause and sound, and nothing about a single tool (no Drop gem) or a world's mechanics (no Resonance Call): those are still learned in play. PC: WASD move, Shift run, the mouse looks around, "Scroll to select an item" (the mouse wheel), "Collect or use an item" (Space), and, last, the three system buttons' icons with "Pause, sound, controls". Touch: left side moves (push to the edge to run), right side looks around, "Tap the buttons on the right to use your items" (a book icon), and the same last row as on PC: the three system buttons' icons with "Pause, sound, controls". It never opens by itself.
- **Toasts**: one short line in a small chip in the HUD's style (translucent panel, thin border, a dot in the world's colour), centred just below the top row so it never meets the world chip. It fades in with a slight drop. While an item is held up it sits on the item's top edge. Only one shows at a time: a toast that comes while another is showing waits its turn, appearing a second after the previous one has faded out (several waiting show in the order they came). The full list is under Toasts.
- **Tools**: the same layout on PC and touch.
  - **The action** (e.g. "Take the map" next to the crate, "Take the note") is a pill at the bottom centre of the screen that glows and pulses so it's noticed; taking an item, it shows that item's own icon, the one its button will have; it always shows its label, and on PC its key (Space). On PC it sits right on top of the tools row (the item's name label and the Space hint under the bar step aside meanwhile, since Space now takes), or in the row's place when the row is empty; on touch it sits low between the two pads and is tapped.
  - **Items** (things you hold up to read: the note, the map, future documents) form a slot bar: at the bottom centre on PC; on touch in a row right above the look pad, centred on it, within the right thumb's reach (as many side by side as fit on screen; more wrap into new rows above, so the first row stays next to the pad): icon buttons in the look of the system buttons, with nothing written on them. No slot looks selected while you leave them alone: only for a moment after you pick one (the wheel, 1–9) is the selected slot ringed in the world's colour, the others dimmed, and a small label above the bar names it. Space still opens the last one picked. The mouse wheel picks (1–9 work too, but aren't shown); Space, a click or a tap holds one up. On PC a quiet hint just left of the bar (the bar itself stays centred), with no words: the mouse-wheel icon (once there is more than one item) and Space. Nothing is written under it on touch. Items gather in the order you find them and stay until you leave the world through its portal (being caught doesn't take them). A newly found item is selected and held up straight away, as if you had tapped it, so you see it at once; the first time you put it away, its name shows above the bar for a few seconds and its button glows briefly, so you see where it went. From then on it opens only by hand. (Should it ever be unable to open at that moment, it glows with a slow, repeating pulse until you first hold it up.)
  - **Drop gem** (while carrying) is a separate round button showing that world's gem, in its colour, with the number of gems you carry. On PC it sits to the right of the item bar, a little apart, with its key (Q) just below it; on touch it sits just left of the look pad, level with its centre, as far from the pad as the item bar is. Its name shows beside it for a few seconds the first time it appears.
- **Touch pads**: compact, without labels, low in the bottom corners, the same size and the same distance from their side of the screen: the joystick on the left, the look pad on the right. On phones held sideways everything shrinks a little and the Resonance Call chip moves low, just above the action's spot at the bottom centre.
- **Camera**: a third-person orbit (62° field of view, 7.5 m behind the explorer, or the distance set for that world). Dragging turns it; dragging up looks up. While you walk without touching the camera for over a second, it swings gently behind the explorer, except while you walk backward: then the explorer turns and walks straight towards the camera instead of circling. The camera never swings much below the explorer's head height (it would dig into the ground): past that point the gaze tilts upward instead, up to about 24°, keeping the explorer in the lower part of the view.

## The path not yet drawn
- What you find stepping through the portal of the last open world, or of a world played alone (from its tab in Settings): the run ends there, as if the way on were still being drawn. It names no world ahead.
- **Background**: the inside of the portal you stepped into, washed in its colours, its arms turning slowly, with specks of light drifting (still when reduced motion is on). The screen fades in from that portal's colour.
- **Card**: wide and low, in the menu's drawn style. On the left, a drawing in the menu's hand: the island of the world you crossed, fully inked and washed, with a little orange flag planted on its rim (three of its gems stitched on it); the dotted route goes on to two more islands, only pencilled in (dashed, faint, breathing) and no world in particular, so the drawing is the same after any world, and a quill rests where the ink stops. On the right: the title in gold, "The Peaks are behind you" (each world has its own), the handwritten line "The way on isn't drawn yet… someone is still inking it.", three stats (time, gems delivered, caught) and **Play again** and **Menu**.
- **Sound**: the portal's whoosh, then a rising glass arpeggio as the card appears, and the menu's calm track fades in.

## Held items (the map, the note)
- Things you hold up to read share one behaviour. They open **almost full screen**, inset by a thin border where the world stays visible, so their proportions always follow the screen's. Each fills its own shape with its own background: the map's square chart sits on an unrolled scroll, the note's sketch on a handwritten page.
- While one is open, the HUD steps aside (world chip and hearts, pause / sound / controls, tools, Resonance Call chip, arrival banner and both touch pads are hidden), and the game's own controls stop (see Controls). On PC the pointer is released so the cursor can reach the controls, and taken back as soon as the item is put away, so the mouse looks again with no extra click.
- **Each item decides** whether the game pauses while it's open, and brings any controls of its own (zoom, turning), shaped for that item and working only on the item itself. No current item pauses the game.
  - **Map**: zooms, moves and turns you (see The map in the Glacier's file), the game keeps running.
  - **Note**: nothing to do but read, the game keeps running.
- A round close button in the top-right corner, on every item.
- Closing: the close button on both, or Space; the map also with Esc; the note also with Esc / Enter. Opening one item puts the other away; being caught or leaving the world puts both away (they stay among your items).

## Toasts
Every toast shared by the worlds (see Design principles: anything that can be shown instead isn't a toast); a world's own are in its file:
- **"Stand still… and listen. They answer."** (touch and PC), how to send the Resonance Call: once per run, 3.8 s after the first world that allows the call opens (the Alien world in a full run). A world's own intro hint replaces it; a world where the call is silent (the Glacier) skips it.
- **"Jump in, my friend"**: the moment the last gem goes into the first world's portal and it opens (other worlds' portals open without it).
- **"Heavier than it looks, huh?"**: the first time you pick up a gem in the first world, once per run (not again after dropping it or being caught).
- **"<Hunter> caught you — n lives left · m gems dropped"**: after a catch with lives left; the gems part only if you were carrying some (plus a world's own respawn note, if it has one).

## Scale
- The player is 1.8 m tall.

## The explorer (player character)
- A low-poly explorer in a slim, belted trench coat: cool explorer vibes rather than a space suit. Palette: a light leaf-green coat (deeper green on lapels, collar, hood peak, cuffs and hem), brown leather (belt, straps, gloves, pack, boots), warm taupe trousers, orange trims (scarf, boot collars and toe caps, pack pocket, antenna base, wrist scanner) and cyan suit lights. The green is light enough to stay green in shade, and the orange keeps the figure readable against snow, sand and the alien ground alike.
- Hood up, black wraparound sports goggles and an orange scarf pulled up to the nose: the face is never shown.
- The coat hangs a little below the knee, split front and back on each side, so it swings with the legs and opens at the sides and back as you run instead of hiding the stride.
- The back, which the game camera sees most, carries a compact leather pack: an orange pocket, a glowing light column, a bedroll underneath, a whip antenna that sways with movement, and a gem emitter on top that the carried gems orbit above. A wrist scanner sits on the left forearm.
- Suit lights (along the lapels, the coat's hem, the belt buckle, the goggles' brow, the pack, the wrist scanner, the boot soles) glow steadily while moving and brighten with a slow pulse while you stand still, matching the moment you search for gems.

## Speeds
Every speed is a fixed fraction of the player's running speed **V = 12 m/s**. Changing V rescales the whole game. Each world also has its own **pace**, a share of V that slows or quickens you and its hunter alike, so what you carry weighs the same everywhere. The table is at a pace of 100%. Hunter speeds depend only on the hunter's state, never on time spent in the world.

| Who / state | Speed | m/s |
|---|---|---|
| Player walking | 0.5 V | 6 |
| Player running | V | 12 |
| Player running with n gems | (1 − 0.15·n) V, never below 0.45 V (0.15 = speed lost per gem, editable) | 10.2 / 8.4 / 6.6 with 1 / 2 / 3 gems |
| Plain-chase hunters (Alien, Desert) | 0.65 V | 7.8 |
| Plain-chase hunters while you're in the portal safe zone (moving away) | 0.4 V | 4.8 |

A hunter with its own behaviour has its speeds, and the reasons for them, in its world's file.

Why these values:
- **Hunter speeds sit between your carrying speeds** rather than rising over time, so what you carry decides the danger.
- **Plain chase (0.65 V)** is gentler because those hunters always know where you are. You outrun them carrying up to 2 gems (only just with 2); with all 3 they are faster than you.

## Core loop (per world)
1. Explore the world looking for **dark gems**. The world holds exactly as many as the portal needs, so every gem counts.
2. Pick up gems and carry them to the portal.
3. Insert the gems into the portal to activate it. Gems go in one every 0.35 s while you're within 7.5 m of the portal.
4. The portal to the next world appears only once the current world is completed. It never names the world it leads to: the next world is a surprise.

## Gems
- Dark gems are hidden. In most worlds they are found by **standing still** (the Resonance Call): a ring of light illuminates nearby gems, and a trail points toward the closest one. A world can silence the call: in the Glacier it never works, and the explorers' map shows the gems instead.
- **Proximity hum**, the same rule in every world: a gem only hums once you hold a gem-finding tool. Without one, a gem on the ground is silent and glimmers (turning its colour) only within 4 m, barely beyond the 1.9 m pickup reach, so you can't find gems by wandering around; the glimmer only confirms a gem you're practically touching. With one, it hums and glimmers from within 14 m, louder and brighter as you close in. The tools: the explorers' map in the Glacier, and the Resonance Call in the worlds where it works (for now the call counts as a tool you always hold there).
- The first hint explaining how to send the call appears the first time the call is available in a run (see Toasts).
- Gems are hidden well away from the portal: at least 50 m beyond the edge of its safe zone by default (63 m from the portal with the default 13 m zone; set separately for each world in Settings), and at least 40 m from each other. This is a soft rule: if a world has no spot that satisfies it, the gem goes in the best one available.
- Gems can be carried, at the speed cost above. A carried gem can be dropped (Q, or the Drop gem tool) and picked up again. It is set down about 1 m behind you.
- If the hunter catches you, the gems you were carrying drop around where you were caught, about 2.5 m apart. Every dropped gem lands on ground you can walk back to: never inside a prop, off the map, or past a height step of more than 1 m (into the ice hole, onto a cliff); if no spot nearby qualifies, it lands where you stood. Gems already in the portal stay there. Since there are no spares, a dropped gem must be fetched again. A dropped gem goes back to its hidden look, as if never found: only a gem-finding tool or standing right next to it lights it again.
- **Look**: every world has its own gem: a solid (not transparent), rough, faceted crystal about 1.6 m across its longest side, floating and turning slowly. Hidden it shows a dark tone; close by (the proximity hum) it glimmers and turns its colour; revealed by the call it turns its full colour, glows and sends up a plume of particles in its glow colour. A dropped gem looks hidden again.
  - Each world's design is in its file. The gems you carry (orbiting the backpack) and the ones in the portal sockets are small versions of the same shape, in the world's revealed colour (the geode's is its pink core). The portal has one socket per gem needed, grouped in one cluster floating in the middle of its opening, above head height so you walk through beneath it: one gem alone in the middle, two side by side, three or more evenly round a faint ring of light in the portal's colour that brightens as they fill (with many gems the ring stops growing and the gems get smaller). An empty socket is that gem in dark smoked glass, full 3D and turning like a filled one, its facets catching the light and its outline glowing faintly in the portal's colour; the gem takes its place when it goes in. The menu's drawn gems mix all the designs.

## Enemies
- A world has one hunter or none, and each hunter's behaviour is custom to its world. Where nothing hunts you there is no safe zone and there are no danger cues.
- Hunters aim slightly ahead of where you're running rather than at where you are.
- Hunters walk round rocks, trees and ruins rather than pressing into them, and never squeeze into gaps too narrow for them: they take the nearer way round and keep to it, trying the other side only if it leads nowhere.
- **Portal safe zone (every world with a hunter)**: within 13 m of the portal (beyond the 7.5 m insertion range, so you can always feed gems in safely), no hunter can follow you, whatever its distance or state, storms included. While you're inside, it stops chasing, can't enter the zone and can't reach you from its edge, and the danger cues are off. Once you step out, its normal behaviour resumes straight away. Each hunter decides what it does meanwhile (the Yeti goes back to searching, heading away from you; plain-chase hunters walk away from the portal). A radius of 0 turns the safe zone off.
- You start each level (and respawn after being caught) facing the middle of the world, just inside the edge of the safe zone (1.5 m in from the ring), never on the portal platform. If that spot isn't walkable, the start swings around the portal at the same distance, then a little closer.
- The zone is marked by a faint ring on the ground in the portal's glow colour. It follows the terrain, breathes gently and fades out when the portal opens.
- The hunter vanishes once the portal is activated (last needed gem inserted).
- Danger cues (red screen-edge vignette and heartbeat) tell you the hunter is close. Each hunter defines what "close" means; by default it is within 55 m, getting stronger as it nears. On a phone the heartbeat is also felt: each beat vibrates as two short pulses with the two thumps, longer as the hunter nears, even with the sound off (where the phone allows vibration).
