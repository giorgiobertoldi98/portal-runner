// The following camera indoors. A room gives the box the camera may be in (its walls less what stands against them);
// the orbit is simply held inside it. Holding a point inside a box moves it smoothly whatever the player does, so
// walls never make the camera jump. The closer a wall brings it, the more it becomes a view over your shoulder:
// lower, a little to one side, looking past you into the room.
// The view and the controls always share one heading (rig.yaw): when a wall forces the view round, the yaw itself turns,
// and rig.fixedView tells the rig to hold your walking direction meanwhile (CameraRig.moveYaw), so your path never bends.
// Whatever stands in the middle of a room must be lower than `box.y0`, so nothing there can come in the way.
import { clamp, damp, lerp } from '../../engine/utils.js';

const NEAREST = 1.35;     // never closer to you than this, seen from above: it slides along the wall instead
const SHOULDER = 2.45;    // height of the view over the shoulder
const AHEAD = 0.75;       // how much the gaze levels out (metres further on) per metre of distance lost
const IN_FRAME = [0.5, 0.36];   // radians from the middle of the view, across and down, within which you must stay
const TURN = 0.9;         // how readily it drifts round to the open room once a wall is right behind it
const TURN_MAX = 2.6;     // rad/s: the fastest the gaze turns by itself
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createRoomCamera() {
  // eased, so a change of wall or of side never shows: the slide along the walls, and the gaze's tilt
  let side = 0, slideX = 0, slideZ = 0, tilt = null;

  return function hold(camera, rig, box, dt) {
    const c = camera.position, t = rig.target;
    let x = clamp(c.x, box.x0, box.x1), z = clamp(c.z, box.z0, box.z1);
    const lostX = Math.abs(c.x - x), lostZ = Math.abs(c.z - z), lost = Math.hypot(lostX, lostZ);
    const near = Math.hypot(x - t.x, z - t.z);

    // along the wall behind it, towards the longer side; the side is kept until you're clear of the wall
    const alongX = lostZ > lostX, a = alongX ? t.x : t.z, mid = alongX ? (box.x0 + box.x1) / 2 : (box.z0 + box.z1) / 2;
    if (!side || near > NEAREST * 1.3) side = a > mid ? -1 : 1;
    const want = near < NEAREST ? side * Math.sqrt(NEAREST * NEAREST - near * near) : 0;
    slideX = damp(slideX, alongX ? want : 0, 5, dt); slideZ = damp(slideZ, alongX ? 0 : want, 5, dt);
    x = clamp(x + slideX, box.x0, box.x1); z = clamp(z + slideZ, box.z0, box.z1);
    const y = clamp(lerp(c.y, t.y + SHOULDER, clamp(lost / rig.distance, 0, 1)), box.y0, box.y1);
    c.set(x, y, z);

    // the gaze goes where the player points it, turned just enough (yaw and all) to keep the explorer in the picture
    const flat = Math.hypot(x - t.x, z - t.z), away = wrap(Math.atan2(t.x - x, t.z - z) - (rig.yaw + Math.PI));
    const turn = clamp(Math.sign(away) * Math.max(0, Math.abs(away) - IN_FRAME[0]) * (1 - Math.exp(-7 * dt)), -TURN_MAX * dt, TURN_MAX * dt);
    rig.yaw += turn;
    rig.fixedView = Math.abs(turn) > 1e-4;
    const level = Math.atan2(t.y + 1.35 - y, flat + lost * AHEAD), head = IN_FRAME[1] - Math.atan2(y - t.y - 1.7, flat);
    const down = Math.min(level, head);
    tilt = tilt === null ? down : damp(tilt, down, 12, dt);
    const h = rig.yaw + Math.PI, up = tilt + (rig.lookLift ? Math.atan2(rig.lookLift, rig.distance) : 0);
    camera.lookAt(x + Math.sin(h), y + Math.tan(up), z + Math.cos(h));

    if (near < NEAREST * 1.6 && rig.sinceLook > 1) {
      rig.fixedView = true;
      const open = Math.atan2((box.x0 + box.x1) / 2 - t.x, (box.z0 + box.z1) / 2 - t.z);
      rig.yaw += clamp(wrap(open - rig.yaw), -1, 1) * TURN * (1 - near / (NEAREST * 1.6)) * dt;
    }
  };
}
