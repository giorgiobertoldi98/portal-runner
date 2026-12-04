// Switches for checking the game while developing it, read from the URL; players never set them, so with none of them
// nothing changes. Imported first by main.js, so the seed is in place before any module draws a random number.
//   ?seed=123  every random choice in the game repeats: each run starts the sequence afresh, so the same seed lays
//              out the same worlds (gems, the ice hole, storm devices) and, with step(), plays out the same run
//   ?lite      half resolution and no shadows: draws several times faster, for checking behaviour, not looks
//   ?test      enables Game.step(seconds), which runs the game in fixed steps without drawing
import { mulberry32 } from './noise.js';

const q = new URLSearchParams(location.search);
export const TEST = { on: q.has('test'), lite: q.has('lite'), seed: q.get('seed') };

// Sound keeps the unseeded generator: how much it draws depends on real time (music, how long the menu is open),
// which would otherwise shift every gameplay choice after it.
export const soundRandom = Math.random;

// One stable function whose sequence restarts, so modules that kept a reference to Math.random restart with it.
let seeded = null;
export function reseed() {
  if (TEST.seed !== null) seeded = mulberry32(Number(TEST.seed) || 0);
}
reseed();
if (seeded) Math.random = () => seeded();
