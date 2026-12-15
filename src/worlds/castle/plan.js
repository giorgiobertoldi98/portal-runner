// The castle's floor plan: every place you can stand, as rectangles (and the round tower tops), and what the world
// reads from it: the floor height, whether a step is allowed, where the camera has room.
//
// The ground is one height per point, so the castle's floors are split levels side by side, never stacked: the
// crypt (below ground), the ground floor and courtyards, the upper floor, and the wall-walk on the curtain walls.
// Everything inside a building's footprint is solid except its rooms and doorways; walls are the gaps between them.
// You can't step up or down more than STEP, which is what keeps you out of walls, off parapets and the cliffs: no wall
// needs a collider. Region kinds:
//   room: a floor with a ceiling (rooms, doorways); out: open sky (courtyards, garden, wall-walk);
//   ramp: a sloping floor (stairs): height ya at its x0 (or z0) edge to yb at its x1 (or z1) edge, along `axis`;
//   rail: a strip whose top follows a ramp (+add): the balustrades along stairs;
//   solid: a mass you can't stand on (buildings, parapets), its top is `top`.
// The highest `pri` wins where regions overlap.

export const LV = { crypt: -7, ground: 0, upper: 7, walls: 11 };
export const STEP = 0.7;     // the most you can step up or down at once
const PROBE = 0.45;          // the explorer's radius: the whole body must fit where it stands

const regions = [];
const add = (r) => { regions.push(r); return r; };
const rect = (kind, x0, x1, z0, z1, o) => add({ kind, shape: 'rect', x0, x1, z0, z1, ...o });

// ── buildings (solid masses): their tops are what the camera can't pass below ──
export const BLOCKS = {
  hall: { x0: -36, x1: 24, z0: -18, z1: 16, eave: 15, ridge: 23, ridgeAxis: 'x', facade: { side: 'z1', at: [-16, -9, 9, 16], y: 2.8, w: 2, h: 5.6 } },
  kitchen: { x0: 24, x1: 44, z0: -18, z1: 16, eave: 9, ridge: 14, ridgeAxis: 'z' },
  north: { x0: -36, x1: 44, z0: -85, z1: -18, eave: 18, ridge: 25, ridgeAxis: 'x' },
  library: { x0: -36, x1: -8, z0: -82, z1: -44, eave: 24, ridge: 34, ridgeAxis: 'pyramid' },
  west: { x0: -72, x1: -36, z0: -28, z1: 56, eave: 12, ridge: 18, ridgeAxis: 'z' },
  northwest: { x0: -72, x1: -36, z0: -85, z1: -28, eave: 17, ridge: 22, ridgeAxis: 'x' },
  gate: { x0: -12, x1: 12, z0: 60, z1: 76, eave: 15, ridge: 15, ridgeAxis: 'flat' },
};
for (const [id, b] of Object.entries(BLOCKS)) rect('solid', b.x0, b.x1, b.z0, b.z1, { id, top: b.ridge, pri: id === 'library' ? 2.1 : 2 });

// ── rooms ──
// floor: what it's paved with; walls: what its walls are dressed in (see architecture.js)
const room = (id, x0, x1, z0, z1, y, ceil, o = {}) => rect('room', x0, x1, z0, z1, { id, y, ceil, pri: 3, gems: true, ...o });
export const ROOMS = {
  hall: room('hall', -22, 22, -16, 14, LV.ground, 13, { floor: 'flag', walls: 'stone', ceiling: 'beams' }),
  kitchen: room('kitchen', 26, 40, -4, 14, LV.ground, 6.5, { floor: 'flag', walls: 'plaster', ceiling: 'beams', tint: 0xf1e2c4 }),
  stairs: room('stairs', -8, 8, -31, -18, LV.ground, 13, { floor: 'flag', walls: 'stone', ceiling: 'plaster' }),
  gallery: room('gallery', -34, 36, -43, -31, LV.upper, 12, { floor: 'plank', walls: 'plaster', ceiling: 'plaster', tint: 0xe9d6b8 }),
  library: room('library', -34, -10, -78, -46, LV.upper, 17, { floor: 'plank', walls: 'plaster', ceiling: 'beams', tint: 0xcdb08c }),
  kids: room('kids', -6, 10, -62, -46, LV.upper, 11.5, { floor: 'plank', walls: 'plaster', ceiling: 'plaster', tint: 0xbfd6e8 }),
  nana: room('nana', 14, 30, -62, -46, LV.upper, 11.5, { floor: 'plank', walls: 'plaster', ceiling: 'plaster', tint: 0xe8c9c4 }),
  passage: room('passage', -71, -46, -42, -32, LV.walls, 15.5, { floor: 'flag', walls: 'stone', ceiling: 'plaster' }),
  music: room('music', -64, -42, 30, 52, LV.ground, 8, { floor: 'plank', walls: 'plaster', ceiling: 'plaster', tint: 0xd9e3c8 }),
  crypt: room('crypt', -62, -46, -20, 12, LV.crypt, -0.8, { floor: 'flag', walls: 'stone', ceiling: 'vault' }),
  gateway: room('gateway', -4, 4, 59.5, 76.5, LV.ground, 7, { floor: 'cobble', walls: 'stone', ceiling: 'vault', gems: false }),
};
// doorways: short rooms through the walls, reaching 0.5 m into the rooms on both sides. axis: the way through
const door = (id, x0, x1, z0, z1, y, h, axis) => rect('room', x0, x1, z0, z1, { id, y, ceil: y + h, pri: 3, axis, door: true });
export const DOORS = [
  door('hallMain', -3, 3, 13.5, 16.5, LV.ground, 5.5, 'z'),
  door('hallKitchen', 21.5, 26.5, 2, 6, LV.ground, 3.4, 'x'),
  door('kitchenGarden', 39.5, 44.5, 6, 10, LV.ground, 3.2, 'x'),
  door('hallStairs', -7, 7, -18.5, -15.5, LV.ground, 9, 'z'),
  door('library', -24, -20, -46.5, -42.5, LV.upper, 3.6, 'z'),
  door('kids', 0, 4, -46.5, -42.5, LV.upper, 3.4, 'z'),
  door('nana', 20, 24, -46.5, -42.5, LV.upper, 3.4, 'z'),
  door('galleryPassage', -36.5, -33.5, -40, -34, LV.upper, 3.6, 'x'),
  door('passageWalk', -73, -70.5, -39, -35, LV.walls, 3.4, 'x'),
  door('music', -42.5, -35.5, 37, 43, LV.ground, 4.2, 'x'),
  door('crypt', -57, -51, 27.5, 30.5, LV.ground, 3.6, 'z'),
  door('gardenGate', 43.5, 46, 35, 41, LV.ground, 3.6, 'x'),
];
for (const d of DOORS) d.gems = false;

// ── stairs ──
const ramp = (id, x0, x1, z0, z1, axis, ya, yb, o = {}) => add({ kind: 'ramp', shape: 'rect', id, x0, x1, z0, z1, axis, ya, yb, pri: 3.5, ...o });
export const RAMPS = {
  // the grand stair from the hall up to the gallery (rising northwards: low end at z1)
  grand: ramp('grand', -3, 3, -31, -18, 'z', LV.upper, LV.ground, { ceil: 13 }),
  // up from the gallery to the wall-walk, through the north-west passage (rising westwards)
  passage: ramp('passageUp', -46, -36, -42, -32, 'x', LV.walls, LV.upper, { ceil: 15.5 }),
  // down to the crypt from the music room (descending northwards)
  crypt: ramp('cryptDown', -57, -51, 12, 28, 'z', LV.crypt, LV.ground, { ceilAbove: 4 }),
  // up the inside of the east curtain wall, from the garden to the wall-walk
  rampart: ramp('rampart', 84, 90, 22, 46, 'z', LV.walls, LV.ground, { ceil: Infinity }),
};
const rail = (x0, x1, z0, z1, of, h = 1) => add({ kind: 'rail', shape: 'rect', x0, x1, z0, z1, of, add: h, pri: 4 });
rail(-3.5, -3, -31, -18, RAMPS.grand); rail(3, 3.5, -31, -18, RAMPS.grand);
rail(83.4, 84, 22, 46, RAMPS.rampart);

// ── open ground ──
const out = (id, x0, x1, z0, z1, y, o = {}) => rect('out', x0, x1, z0, z1, { id, y, ceil: Infinity, pri: 1, gems: true, ...o });
export const OUTSIDE = {
  courtyard: out('courtyard', -72, 44, 16, 66, LV.ground),
  garden: out('garden', 44, 90, -85, 66, LV.ground),
  forecourt: out('forecourt', -36, 36, 71, 122, LV.ground),
  landing: out('landing', 84, 90, 14, 22, LV.walls, { pri: 3.5 }),
};
const solid = (x0, x1, z0, z1, top, o = {}) => rect('solid', x0, x1, z0, z1, { top, pri: 4, ...o });
// the garden wall, with its gate
export const GARDEN_WALL = { x0: 44, x1: 45.5, z0: 16, z1: 66, gate: [35, 41], top: 3.2 };
solid(44, 45.5, 16, 35, 3.2); solid(44, 45.5, 41, 66, 3.2);
// the forecourt's balustrade, on the edge of the cliff
export const BALUSTRADE = [[-36, 36, 121.4, 122], [-36, -35.4, 71, 122], [35.4, 36, 71, 122]];
for (const b of BALUSTRADE) solid(...b, 1.1, { balustrade: true });
// the gallery's railing over the stair hall
solid(-8, -3, -31.5, -31, 8); solid(3, 8, -31.5, -31, 8);
// the rampart stair's landing
solid(83.4, 84, 13.4, 22, 12); solid(83.4, 90, 13.4, 14, 12);

// ── curtain walls: a wall-walk on top, parapets on both sides, a round tower at each corner ──
export const CURTAIN = { x0: -72, x1: 90, z0: -85, z1: 66, t: 5, walk: LV.walls, outer: 12.7, inner: 12 };
export const TOWERS = [
  { id: 'sw', x: -74.5, z: 68.5 }, { id: 'se', x: 92.5, z: 68.5 },
  { id: 'nw', x: -74.5, z: -87.5, belfry: true }, { id: 'ne', x: 92.5, z: -87.5 },
];
export const TOWER_R = 8.5, TOWER_WALK = 7;
{
  const { x0, x1, z0, z1, t, walk } = CURTAIN;
  out('walkW', x0 - t, x0, z0 - t, z1 + t, walk, { pri: 1.5 });
  out('walkE', x1, x1 + t, z0 - t, z1 + t, walk, { pri: 1.5 });
  out('walkN', x0 - t, x1 + t, z0 - t, z0, walk, { pri: 1.5 });
  out('walkS', x0 - t, x1 + t, z1, z1 + t, walk, { pri: 1.5 });
}
// parapet strips between the towers: [x0, x1, z0, z1, top]; inner ones leave gaps where a door or stair arrives
export const PARAPETS = [];
{
  const { x0, x1, z0, z1, t, outer, inner } = CURTAIN, r = TOWER_R, w = 0.7, wi = 0.5;
  const zs = z0 - t / 2, zn = z1 + t / 2, xw = x0 - t / 2, xe = x1 + t / 2;   // the tower centres' lines
  const span = (a, b, gaps = []) => {   // [a, b] minus the gaps
    const out = []; let s = a;
    for (const [g0, g1] of gaps) { out.push([s, g0]); s = g1; }
    out.push([s, b]);
    return out;
  };
  for (const [a, b] of span(xw + r, xe - r)) PARAPETS.push([a, b, z0 - t, z0 - t + w, outer], [a, b, z0 - wi, z0, inner]);   // north
  for (const [a, b] of span(xw + r, -12)) PARAPETS.push([a, b, z1 + t - w, z1 + t, outer], [a, b, z1, z1 + wi, inner]);   // south, west of the gate
  for (const [a, b] of span(12, xe - r)) PARAPETS.push([a, b, z1 + t - w, z1 + t, outer], [a, b, z1, z1 + wi, inner]);   // south, east of the gate
  for (const [a, b] of span(zs + r, zn - r)) PARAPETS.push([x0 - t, x0 - t + w, a, b, outer]);
  for (const [a, b] of span(zs + r, zn - r, [[-39, -35]])) PARAPETS.push([x0 - wi, x0, a, b, inner]);
  for (const [a, b] of span(zs + r, zn - r)) PARAPETS.push([x1 + t - w, x1 + t, a, b, outer]);
  for (const [a, b] of span(zs + r, zn - r, [[14, 22]])) PARAPETS.push([x1, x1 + wi, a, b, inner]);
  for (const p of PARAPETS) solid(...p.slice(0, 4), p[4], { parapet: true });
}
for (const tw of TOWERS) {
  // the gaps in a tower's parapet ring: towards the two wall-walks that meet there
  const toX = tw.x < 0 ? 0 : Math.PI, toZ = tw.z < 0 ? Math.PI / 2 : -Math.PI / 2;
  tw.gaps = [toX, toZ];
  add({ kind: 'solid', shape: 'disc', id: `tower-${tw.id}`, cx: tw.x, cz: tw.z, r0: 0, r1: TOWER_R, top: LV.walls, pri: 2.6 });
  add({ kind: 'out', shape: 'disc', id: `top-${tw.id}`, cx: tw.x, cz: tw.z, r0: 0, r1: TOWER_WALK, y: LV.walls, pri: 3.2, gems: true,
    ceil: tw.belfry ? 17.5 : Infinity, top: tw.belfry ? 28 : undefined });
  add({ kind: 'solid', shape: 'ring', cx: tw.x, cz: tw.z, r0: TOWER_WALK, r1: TOWER_R, top: CURTAIN.outer, pri: 4, gaps: tw.gaps, gapHalf: 0.36 });
}

// ── queries ──
const inside = (r, x, z) => {
  if (r.shape === 'rect') return x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
  const dx = x - r.cx, dz = z - r.cz, d2 = dx * dx + dz * dz;
  if (d2 < r.r0 * r.r0 || d2 > r.r1 * r.r1) return false;
  if (r.gaps) {
    const a = Math.atan2(dz, dx);
    for (const g of r.gaps) if (Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < r.gapHalf) return false;
  }
  return true;
};
const rampY = (r, x, z) => {
  const t = r.axis === 'x' ? (x - r.x0) / (r.x1 - r.x0) : (z - r.z0) / (r.z1 - r.z0);
  return r.ya + (r.yb - r.ya) * Math.min(1, Math.max(0, t));
};
const bounds = (r) => (r.shape === 'rect' ? r : { x0: r.cx - r.r1, x1: r.cx + r.r1, z0: r.cz - r.r1, z1: r.cz + r.r1 });

// regions filed by area, highest priority first, so a lookup only tests the few around a point
const CELL = 4, GX0 = -90, GZ0 = -100, GN = 60;
const grid = Array.from({ length: GN * GN }, () => []);
for (const r of regions) {
  const b = bounds(r);
  for (let i = Math.floor((b.x0 - GX0) / CELL); i <= Math.floor((b.x1 - GX0) / CELL); i++)
    for (let j = Math.floor((b.z0 - GZ0) / CELL); j <= Math.floor((b.z1 - GZ0) / CELL); j++)
      if (i >= 0 && j >= 0 && i < GN && j < GN) grid[j * GN + i].push(r);
}
for (const list of grid) list.sort((a, b) => b.pri - a.pri);
// a room's roof: the top of the building around it, which the camera can't pass below from outside
for (const r of regions) {
  if (r.kind === 'room' || r.kind === 'ramp') {
    const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
    r.top = Math.max(r.ceil ?? 0, ...Object.values(BLOCKS).filter((b) => cx >= b.x0 && cx <= b.x1 && cz >= b.z0 && cz <= b.z1).map((b) => b.ridge));
  }
}

export function regionAt(x, z) {
  const i = Math.floor((x - GX0) / CELL), j = Math.floor((z - GZ0) / CELL);
  if (i < 0 || j < 0 || i >= GN || j >= GN) return null;
  for (const r of grid[j * GN + i]) if (inside(r, x, z)) return r;
  return null;
}

// the floor (or the top of a mass) at a point of a region
export function levelOf(r, x, z) {
  if (r.kind === 'ramp') return rampY(r, x, z);
  if (r.kind === 'rail') return rampY(r.of, x, z) + r.add;
  if (r.kind === 'solid') return r.top;
  return r.y;
}

// The castle's ground: its floors, or `terrain` outside the castle
export function createPlan(terrain) {
  const heightAt = (x, z) => { const r = regionAt(x, z); return r ? levelOf(r, x, z) : terrain(x, z); };
  const walkable = (r) => r && (r.kind === 'room' || r.kind === 'out' || r.kind === 'ramp');

  // can the explorer stand here, coming from a floor at height `from`?
  const fits = (x, z, from) => {
    const h = heightAt(x, z);
    if (Math.abs(h - from) > STEP) return false;
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4;
      if (Math.abs(heightAt(x + Math.cos(a) * PROBE, z + Math.sin(a) * PROBE) - h) > STEP) return false;
    }
    return true;
  };
  const SLIDE = [0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2];

  // is a camera point in open air: above the floor and under the ceiling of a room, or out under the sky?
  const air = (x, y, z) => {
    const r = regionAt(x, z);
    if (!r) return y > terrain(x, z) + 0.4;
    if (r.kind === 'solid' || r.kind === 'rail') return y > levelOf(r, x, z) + 0.25;
    const f = levelOf(r, x, z);
    const ceil = r.ceilAbove ? f + r.ceilAbove : r.ceil;
    return (y > f + 0.3 && y < ceil - 0.3) || (r.top !== undefined && y > r.top + 0.3);
  };

  return {
    heightAt,
    air,
    regionAt,
    // a spot for gems and the start: well inside a floor that lets gems lie on it, with room all round
    isValidSpot(x, z) {
      const r = regionAt(x, z);
      if (!walkable(r) || !r.gems || r.kind === 'ramp') return false;
      const h = levelOf(r, x, z);
      for (const [dx, dz] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6], [1.2, 1.2], [-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2]]) {
        const q = regionAt(x + dx, z + dz);
        if (!walkable(q) || Math.abs(levelOf(q, x + dx, z + dz) - h) > 0.05) return false;
      }
      return true;
    },
    // walls, parapets and drops stop you: a step that doesn't fit glides along the wall instead (the smallest turn
    // that works, keeping the forward part of the step)
    constrainMove(pos, px, pz) {
      const from = heightAt(px, pz);
      if (fits(pos.x, pos.z, from)) return;
      const dx = pos.x - px, dz = pos.z - pz;
      if (dx * dx + dz * dz > 1e-10) {
        for (const a of SLIDE) {
          const c = Math.cos(a), s = Math.sin(a);
          const nx = px + (dx * c - dz * s) * c, nz = pz + (dx * s + dz * c) * c;
          if (fits(nx, nz, from)) { pos.x = nx; pos.z = nz; return; }
        }
      }
      pos.x = px; pos.z = pz;
    },
  };
}

export { regions as REGIONS };
