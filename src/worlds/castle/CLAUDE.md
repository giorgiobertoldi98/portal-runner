# The Castle — how its parts fit together

What the castle's modules must keep. The castle as the player sees it is in `docs/GAME.md` (The Castle).

- **One height per point.** The ground is a heightfield, so floors are split levels side by side (crypt, ground, upper, wall-walk), never stacked. `plan.js` is the single source of where you can stand: rectangles and discs with a kind (room, out, ramp, rail, solid) and a priority; the highest priority wins. Everything else (architecture, rooms, spots for gems) reads it.
- **Walls come from heights, not colliders.** You can't step up or down more than `STEP` anywhere under your body, so a solid block, a parapet or a drop stops you by itself; colliders are only for furniture and props. Keep every wall at least `PROBE` thick in the plan, and doorways reaching 0.5 m into the rooms on both sides, or the explorer squeezes through or snags.
- **The drawn castle follows the plan.** `architecture.js` builds floors, walls (opened wherever a walkable place lies just beyond), ceilings, stairs, roofs and the curtain walls from the plan's regions, so moving a room in the plan moves its walls; dress rooms with fixed positions only in `rooms.js` / `grounds.js`, and recheck them when a room moves.
- **The terrain stays below every floor**, and is dug out under the crypt and its stair (`scenery.js`), or it would show through the vault.
- **The camera's air** (`plan.air`) treats a room as open between floor and ceiling and anything above a building's roof as open sky; `engine/roomCamera.js` uses it. A new room needs its `ceil`.
- **Moods.** Everything that changes when the family wakes registers `mood.react(k)` (k: 0 asleep → 1 awake) or reads k in `F.animate`; react is called only when k changes, so keep per-frame work in animate. Lights go through the pool (`mood.js`: 4 real lights taken by the nearest sources), never as new PointLights.
- **Draw calls.** Static geometry goes through the builder (`B.box`, `B.geo`, `B.parts`: merged per surface kind). A separate mesh only for something that moves or changes on its own, and keep those few.
