// Keeps the following camera in open air in a world of rooms and walls (the castle): given air(x, y, z), which says
// whether a point is open space, the camera's boom shortens when a wall or ceiling comes between you and it, and a
// camera blocked by a wall swings round you towards open space once you stop turning it yourself.
// The boom eases in (no faster than PULL_IN) and out more slowly, so it never lurches; only if the eased spot would be
// inside a wall does it come in at once, as far as it must. Runs after the rig's update (world.constrainCamera); a
// room's fixed shot (engine/fixedShot.js) takes over after it.
import { damp } from './utils.js';

const PULL_IN = 9;       // m/s at most while easing in
const STEER = [0.35, 0.7, 1.05, 1.4, 1.75];   // yaw offsets tried when the camera is blocked
const SAMPLE = 0.15;     // metres between the points tested along the boom

export function createRoomCamera(air) {
  let boom = 1, steerSide = 0;

  // how far the camera can sit from `look` towards `c` before something solid gets in the way
  function clearance(look, c) {
    const dx = c.x - look.x, dy = c.y - look.y, dz = c.z - look.z, len = Math.hypot(dx, dy, dz);
    for (let s = SAMPLE; s <= len; s += SAMPLE) {
      if (!air(look.x + dx * s / len, look.y + dy * s / len, look.z + dz * s / len)) return Math.max(0.3, s - 0.35);
    }
    return len;
  }

  return function constrainCamera(camera, rig, P, dt) {
    if (rig.fixedView) { boom = 1; return; }   // a fixed shot frames the room itself
    const look = { x: rig.target.x, y: rig.target.y + 1.5, z: rig.target.z };
    if (!air(look.x, look.y, look.z)) return;
    // swing towards open space when the wall leaves the camera too little room (not while you turn it yourself)
    const yieldTo = Math.min(1, Math.max(0, (rig.sinceLook - 0.3) / 0.4));
    const ideal = rig.spotAt(rig.yaw), full = Math.hypot(ideal.x - look.x, ideal.y - look.y, ideal.z - look.z);
    const here = clearance(look, ideal);
    if (yieldTo > 0 && here < full * 0.7) {
      let best = 0, bestScore = here;
      for (const a of STEER) {
        let open = false;
        for (const off of [a * (steerSide || 1), -a * (steerSide || 1)]) {
          const room = clearance(look, rig.spotAt(rig.yaw + off));
          const score = room - Math.abs(off) * 0.8 + (steerSide && Math.sign(off) === steerSide ? 0.3 : 0);
          if (score > bestScore + 0.1) { best = off; bestScore = score; }
          if (room > full * 0.95) open = true;
        }
        if (open) break;   // a wider turn can't free up more
      }
      if (best) steerSide = Math.sign(best);
      rig.yaw += Math.sign(best) * Math.min(Math.abs(best) * (1 - Math.exp(-2.5 * dt)), 1.6 * dt) * yieldTo;
    } else if (here >= full * 0.95) steerSide = 0;

    // the boom: as long as the way is clear, eased
    const c = rig.spotAt(rig.yaw), dx = c.x - look.x, dy = c.y - look.y, dz = c.z - look.z, len = Math.hypot(dx, dy, dz);
    if (len < 0.01) return;
    const want = clearance(look, c) / len;
    boom = want < boom ? Math.max(damp(boom, want, 9, dt), boom - PULL_IN * dt / len) : damp(boom, want, 3, dt);
    if (boom > 0.999) boom = 1;
    let f = boom;
    while (f > 0.06 && !air(look.x + dx * f, look.y + dy * f, look.z + dz * f)) f -= 0.02;
    if (f < boom) boom = f;
    // always placed from the orbit here (not the rig's own spot, which lifts itself over the tops of walls)
    camera.position.set(look.x + dx * f, look.y + dy * f, look.z + dz * f);
    camera.lookAt(look.x, look.y + (rig.lookLift || 0) * f, look.z);
  };
}
