// ─────────────────────────────────────────────────────────────────────────────
// WORLD REGISTRY — the order of this list IS the level order.
// To add a level: create a module in this folder and add it to the list.
//
// A world module default-exports:
// {
//   id,
//   strings: { en: { name, tab, tagline, hunter?, ... }, <lang>: {...} },   // this world's text, per language (i18n/CLAUDE.md):
//                                    //   name, its Settings tab, the arrival line, the hunter if it has one (as a sentence
//                                    //   subject),
//                                    //   leftBehind? (the title of the path not yet drawn after it; else a generic one)
//   tuning?: { gems?, gemClearance?, pace?, camera? },     // what differs here from the shared defaults (WORLD in config.js); each shows in its Settings tab
//   settings?: [{ id, text, unit?, min, max, step, get(), set(v), vars?() }]   // settings only this world has, shown after those (settings.js)
//   theme: { glow, colA, colB, colC, stone, css, hum },   // used by the portal LEADING here + HUD accent
//   gem?: { style: 'cluster' | 'geode' | 'rose', dark, col, glow, inner?, innerDark?, glowK?, mapCol? }   // this world's gems (entities/gemDesigns.js); none if tuning.gems is 0
//   createPortalFrame({ W, H }) -> THREE.Object3D          // frame for the portal that leads to this world
//   build({ quality }) -> {
//     scene, radius, heightAt(x, z), isValidSpot(x, z), colliders: [...],
//     portalSpots?: [{ x, z }, ...],  // the first spot holds this world's exit portal (your base). None: no portal yet
//     start?: { x, z, heading },      // where you start (default: in front of the portal); needed without a portal
//     createMonsterBody?() -> { object, animate(dt, speed, t), radius, hover },   // none: nothing hunts you here, so no safe zone or danger cues either
//     createMonsterBrain?() -> brain   // optional: the hunter's behaviour (default: plain chase, see hunters/chase.js)
//     mechanics?: {                    // optional: world-specific mechanics (e.g. the glacier's snow storms)
//       signals?,                      //   read by the brain every frame
//       setup({ world, rng, diff, portal, base, gems }), update(dt, t, ctx), reset(),
//       onGemInserted?(ctx),           //   called when a gem goes into the portal (not the last one)
//       // optional hooks read by main.js:
//       canCall?() -> bool,            //   false = the Resonance Call is silent (glacier: always)
//       introHint?(touch) -> string,   //   a toast: the first hint of the level (every string a hook returns is already translated, via tr())
//       hasMap?() -> bool, mapMarks?() -> { hole },     //   a map among your items (true once found), drawn from world.mapInfo
//       action?() -> { id, label, icon } | null, doAction?(ctx),   // a contextual action (Space / the action button),
//                                      //   e.g. taking the glacier's map from its crate; icon: the item's id when it
//                                      //   takes an item (the pill shows that item's own button icon), else 'hand'
//       test?() -> { id, label, waiting }, doTest?(),   // a button under the system ones (T on PC), only for trying out
//                                      //   something still being designed; the HUD redraws it when id changes
//       briefing?(touch) -> { image (SVG markup), text } | null,
//                                      //   a note: one of your items while non-null (note button / Space);
//                                      //   it is held up once when it first appears
//       grantAll?(),                   //   debug (Start with all items): every item the world lets you find is yours from the start
//       onRespawn?({ base, heading, player }) -> string | null,  // after being caught; the string is added to the catch toast
//     },
//     // optional physical hooks (glacier: the ice hole):
//     groundAt?(x, z),                 // the terrain alone (heightAt includes holes)
//     constrainMove?(pos, prevX, prevZ), constrainCamera?(camera, rig, playerPos, dt),   // rig.turned: see CameraRig.moveYaw
//     hunterKeepOut?: [{ x, z, r }], isSheltered?(pos),   // places hunters can't enter / where they lose you
//     fixedShot?(pos, active) -> { cam, look, exit } | null,   // a small room's fixed camera shot (engine/fixedShot.js)
//     mapInfo?: { title, kind(x, z), landmarks: [{ x, z, label }], trees: [{ x, z }] },   // labels already in the player's language
//     audio: { ambient, music?, footstep (or footstep(x, z), where the floor changes), growl? },
//     update(dt, t, camera, playerPos),
//   }
// }
// A world's portal leads to the next world in the list. The last one's leads to the path not yet drawn:
// there is no win, the way on is drawn as worlds are added.
// ─────────────────────────────────────────────────────────────────────────────
import glacier from './glacier.js';
import quietHouse from './quietHouse.js';
import alien from './alien.js';
import desert from './desert.js';
import { WORLD } from '../config.js';
import { tr, addStrings } from '../i18n/i18n.js';

export const WORLDS = [glacier, quietHouse, alien, desert];
WORLDS.forEach((def) => { addStrings(def.id, def.strings); def.tuning = { ...WORLD, ...def.tuning }; });

// one of a world's own strings, in the player's language
export const worldText = (def, key, vars) => tr(`${def.id}.${key}`, vars);
