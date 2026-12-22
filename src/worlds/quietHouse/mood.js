// The Quiet House's mood: the family asleep (0) or awake (1), one for the whole house. A room is built once, and says beside
// each thing that differs what it becomes when they wake; every room given the same mood changes together.
// Things that can move from one look to the other blend (lights, colours, paintings); things that can't (a piece that
// moved, slippers that are gone) change halfway, when the lights are at their lowest.
import * as THREE from 'three';
import { clamp, lerp } from '../../engine/utils.js';

const CHANGE = 2.4;   // seconds from one look to the other
const DIP = 0.75;     // how far the lights sink on the way

export class Mood {
  constructor() {
    this.k = 0;          // where it is now, 0..1
    this.awake = false;  // where it's heading
    this.wait = 0;       // seconds before a change that was asked for begins (0 = none)
    this.flicker = 1;    // multiply a lamp's light by this: steady while they sleep, uncertain once awake
    this.followers = [];
  }

  // ---- for the rooms ----

  // a value between its two looks, for what is worked out every frame anyway
  mix(asleep, awake) { return lerp(asleep, awake, this.k); }
  // the same for the strength of a light, which also sinks while the mood changes
  light(asleep, awake) { return this.mix(asleep, awake) * (1 - DIP * Math.sin(this.k * Math.PI)); }
  // fn(k) runs now, and whenever the mood moves
  follow(fn) { this.followers.push(fn); fn(this.k); }
  // a colour that turns into another (it keeps the one it has while they sleep)
  tint(color, awake) { const from = color.clone(), to = new THREE.Color(awake); this.follow((k) => color.lerpColors(from, to, k)); }
  // one thing in the place of another; either can be null
  either(asleep, awake) { this.follow((k) => { if (asleep) asleep.visible = k < 0.5; if (awake) awake.visible = k >= 0.5; }); }

  // ---- for the house ----

  // change after `delay` seconds; asking again while it waits calls it off
  toggle(delay = 0) { if (this.wait > 0) this.wait = 0; else if (delay > 0) this.wait = delay; else this.awake = !this.awake; }
  reset() { this.awake = false; this.wait = 0; this.set(0); }
  set(k) { if (k === this.k) return; this.k = k; for (const fn of this.followers) fn(k); }

  update(dt, t) {
    if (this.wait > 0 && (this.wait -= dt) <= 0) { this.wait = 0; this.awake = !this.awake; }
    this.set(clamp(this.k + (this.awake ? dt : -dt) / CHANGE, 0, 1));
    // now and then the light catches, as if the current had faltered
    const falter = Math.max(0, Math.sin(t * 0.9) * Math.sin(t * 2.3 + 1) - 0.45) * (0.6 + 0.4 * Math.sin(t * 31));
    this.flicker = 1 - this.k * (0.05 + 0.04 * Math.sin(t * 13) + falter * 0.9);
  }
}
