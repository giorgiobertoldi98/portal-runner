// The castle's two moods: the family asleep (late afternoon, warm and homely) and the family awake (night: cold
// light, candles turned pale, small things changed). One value, k, goes from 0 (asleep) to 1 (awake) over a few
// seconds; everything that changes with the mood registers a reaction to it.
//
// The light pool: the castle has many lamps, candles and fires, but only a few real lights follow you around,
// taken each frame by the sources nearest to you, so the cost per frame stays the same however many there are.
import * as THREE from 'three';
import { smoothstep } from '../../engine/utils.js';

export const WAKE_TIME = 9;   // seconds the castle takes to change mood

export function createMood() {
  const reactions = [];
  let raw = 0, target = 0, shown = -1;
  const mood = {
    k: 0,
    get awake() { return target === 1; },
    // fn(k): called whenever k changes (and once at the start)
    react(fn) { reactions.push(fn); fn(0); },
    set(awake, instant = false) {
      target = awake ? 1 : 0;
      if (instant) raw = target;
      mood.update(0);
    },
    update(dt) {
      raw += Math.sign(target - raw) * Math.min(Math.abs(target - raw), dt / WAKE_TIME);
      mood.k = smoothstep(0, 1, raw);
      if (mood.k !== shown) { shown = mood.k; for (const fn of reactions) fn(mood.k); }
    },
  };
  return mood;
}

const ca = new THREE.Color(), cb = new THREE.Color();
export const mixColor = (out, a, b, k) => out.copy(ca.set(a)).lerp(cb.set(b), k);

// sources: { x, y, z, asleep: [color, intensity], awake: [color, intensity], range, flicker? }
export function createLightPool(scene, count = 4) {
  const lights = [];
  for (let i = 0; i < count; i++) {
    const l = new THREE.PointLight(0xffffff, 0, 20, 1.6);
    scene.add(l); lights.push(l);
  }
  const sources = [];
  const scored = [];
  return {
    add(s) { s.col = new THREE.Color(); s.power = 0; sources.push(s); return s; },
    // the mood sets each source's colour and strength; then the nearest bright ones take the lights
    update(P, k, t) {
      scored.length = 0;
      for (const s of sources) {
        const p = s.asleep[1] * (1 - k) + s.awake[1] * k;
        if (p <= 0.01) continue;
        const d = Math.hypot(s.x - P.x, (s.y - P.y) * 1.5, s.z - P.z);
        if (d > s.range * 1.6) continue;
        s.d = d; s.p = p;
        scored.push(s);
      }
      scored.sort((a, b) => a.d - b.d);
      for (let i = 0; i < lights.length; i++) {
        const l = lights[i], s = scored[i];
        if (!s) { l.intensity = 0; continue; }
        // fade a light in as its source comes into range, so lights never pop on or off
        const fade = 1 - smoothstep(s.range * 1.1, s.range * 1.6, s.d);
        const flick = s.flicker ? 1 + Math.sin(t * 11 + s.x) * 0.06 + Math.sin(t * 23.7 + s.z) * 0.04 : 1;
        l.position.set(s.x, s.y, s.z);
        mixColor(l.color, s.asleep[0], s.awake[0], k);
        l.intensity = s.p * fade * flick;
        l.distance = s.range;
      }
    },
  };
}
