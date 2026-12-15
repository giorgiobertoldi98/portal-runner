// The castle's masonry, built from the plan: floors, walls and ceilings of every room, the buildings' outer walls and
// roofs, the curtain walls with their wall-walk and towers, the stairs and the open grounds.
// Openings (doors, the gallery over the stair hall, the gateway) are found from the plan itself: wherever a wall has
// a walkable place behind it, it opens between the two floors' heights, so the masonry always matches where you can go.
import * as THREE from 'three';
import { mulberry32 } from '../../engine/noise.js';
import { REGIONS, BLOCKS, ROOMS, DOORS, RAMPS, OUTSIDE, CURTAIN, TOWERS, TOWER_R, TOWER_WALK, PARAPETS, BALUSTRADE, GARDEN_WALL, LV, regionAt, levelOf } from './plan.js';
import { m4 } from '../../engine/utils.js';

export const COL = {
  stone: 0xdcc6a0,      // honey limestone, outside
  stoneIn: 0xd3bd97,    // the same inside, a touch deeper
  curtain: 0xcbb690,
  crypt: 0x9c9182,
  roof: 0x66707e,       // blue-grey slate
  flag: 0xc0ae92, flagCrypt: 0x8c8378, plank: 0xb07a46, cobble: 0xbaa88a,
  beam: 0x6b4a2e, ceiling: 0xefe4cf, gold: 0xc9a14a, iron: 0x2b2a2e,
};
const T = 0.5;   // room walls stand this thick outside their room's floor

const walkable = (r) => r && (r.kind === 'room' || r.kind === 'out' || r.kind === 'ramp');
const floorAt = (r, x, z) => levelOf(r, x, z);
const ceilAt = (r, x, z) => (r.ceilAbove ? levelOf(r, x, z) + r.ceilAbove : r.ceil ?? Infinity);

// Runs along a line, grouping sample points by what lies there: [{ a, b, v }] where v is the value of fn
function runs(a, b, fn, step = 0.25) {
  const out = [];
  let cur = null;
  for (let s = a + step / 2; s < b; s += step) {
    const v = fn(s);
    const key = v ? `${v.lo}|${v.hi}` : '';
    if (cur && cur.key === key) cur.b = s + step / 2;
    else { cur = { a: Math.max(a, s - step / 2), b: s + step / 2, v, key }; out.push(cur); }
  }
  if (cur) cur.b = b;
  return out;
}

export function buildArchitecture(B, { windows }) {
  const rng = mulberry32(404);

  // a vertical wall slab along one side, with an opening between lo and hi wherever `opening(s)` says so
  // side: { along: 'x' | 'z', at, out (±1), a, b }, from y0 to y1, thickness t outward
  function wall(kind, side, y0, y1, t, color, opening, inward = false) {
    for (const run of runs(side.a, side.b, opening)) {
      const pieces = run.v ? [[y0, Math.max(y0, run.v.lo)], [Math.min(y1, run.v.hi), y1]] : [[y0, y1]];
      for (const [p0, p1] of pieces) {
        if (p1 - p0 < 0.02) continue;
        const o = inward ? -side.out : side.out;   // inward: a lining on the room's side of the wall
        const w0 = o > 0 ? side.at : side.at - t, w1 = o > 0 ? side.at + t : side.at;
        if (side.along === 'x') B.box(kind, run.a, run.b, p0, p1, w0, w1, color);
        else B.box(kind, w0, w1, p0, p1, run.a, run.b, color);
      }
    }
  }
  const sidesOf = (r) => [
    { along: 'x', at: r.z0, out: -1, a: r.x0 - T, b: r.x1 + T },
    { along: 'x', at: r.z1, out: 1, a: r.x0 - T, b: r.x1 + T },
    { along: 'z', at: r.x0, out: -1, a: r.z0, b: r.z1 },
    { along: 'z', at: r.x1, out: 1, a: r.z0, b: r.z1 },
  ];
  const facadeOf = (b, side) => b.facade && b.facade.side === (side.along === 'x' ? 'z' : 'x') + (side.out > 0 ? 1 : 0) ? b.facade : null;
  const pt = (side, s, off) => (side.along === 'x' ? [s, side.at + side.out * off] : [side.at + side.out * off, s]);

  // ── rooms and doorways ──
  const wallCol = (r) => (r.id === 'crypt' ? COL.crypt : r.walls === 'plaster' ? r.tint : COL.stoneIn);
  const floorKind = { flag: 'flag', plank: 'plank', cobble: 'cobble' };
  const floorCol = (r) => (r.id === 'crypt' ? COL.flagCrypt : r.floor === 'plank' ? COL.plank : r.floor === 'cobble' ? COL.cobble : COL.flag);
  for (const r of [...Object.values(ROOMS), ...DOORS]) {
    const y0 = r.y, y1 = r.ceil;
    // a doorway's floor and ceiling stop where the rooms begin (it reaches 0.5 m into them)
    const sx = r.door && r.axis === 'x' ? 0.5 : 0, sz = r.door && r.axis === 'z' ? 0.5 : 0;
    B.box(floorKind[r.floor] || 'flag', r.x0 + sx, r.x1 - sx, y0 - 0.3, y0, r.z0 + sz, r.z1 - sz, r.door ? COL.flag : floorCol(r));
    if (r.door) B.box('stone', r.x0 + sx, r.x1 - sx, y1, y1 + 0.4, r.z0 + sz, r.z1 - sz, COL.stoneIn);
    else B.box(r.ceiling === 'beams' || r.walls === 'plaster' ? 'plaster' : 'stone', r.x0 - T, r.x1 + T, y1, y1 + 0.4, r.z0 - T, r.z1 + T, r.id === 'crypt' ? COL.crypt : COL.ceiling);
    for (const side of sidesOf(r)) {
      // what lies just behind this wall: another walkable place opens the wall between the two floors
      wall(r.walls === 'plaster' ? 'plaster' : 'stone', side, y0 - 0.3, y1, T, r.door ? COL.stoneIn : wallCol(r), (s) => {
        const [x, z] = pt(side, s, 0.25);
        const q = regionAt(x, z);
        if (!walkable(q) || q === r) return null;
        return { lo: Math.max(y0, floorAt(q, x, z)), hi: Math.min(y1, ceilAt(q, x, z)) };
      });
    }
  }
  // the wainscot in the painted rooms: a band of panelled wood along the foot of the walls
  for (const r of Object.values(ROOMS)) {
    if (r.walls !== 'plaster') continue;
    for (const side of sidesOf(r)) {
      wall('wood', side, r.y, r.y + 1.1, 0.08, 0x7a5434, (s) => {
        const [x, z] = pt(side, s, 0.25);
        const q = regionAt(x, z);
        return walkable(q) && q !== r ? { lo: r.y - 1, hi: r.y + 9 } : null;
      }, true);
    }
  }
  // ceilings with beams: dark timbers across the short way
  for (const r of Object.values(ROOMS)) {
    if (r.ceiling !== 'beams') continue;
    const alongX = r.x1 - r.x0 < r.z1 - r.z0;   // beams span the short side
    const big = r.id === 'hall';
    const [a, b] = alongX ? [r.z0, r.z1] : [r.x0, r.x1];
    for (let s = a + 2.5; s < b - 1; s += big ? 5.5 : 2.6) {
      const h = big ? 0.9 : 0.35, w = big ? 0.6 : 0.3;
      if (alongX) B.box('wood', r.x0, r.x1, r.ceil - h, r.ceil, s - w / 2, s + w / 2, COL.beam);
      else B.box('wood', s - w / 2, s + w / 2, r.ceil - h, r.ceil, r.z0, r.z1, COL.beam);
      if (big) {
        // the great hall's trusses rest on stone corbels at both ends
        const [e0, e1] = alongX ? [r.x0, r.x1] : [r.z0, r.z1];
        for (const [a0, a1] of [[e0, e0 + 0.7], [e1 - 0.7, e1]]) {
          if (alongX) B.box('stone', a0, a1, r.ceil - 2.2, r.ceil - h, s - 0.5, s + 0.5, COL.stoneIn);
          else B.box('stone', s - 0.5, s + 0.5, r.ceil - 2.2, r.ceil - h, a0, a1, COL.stoneIn);
        }
      }
    }
  }
  // the crypt's vault: stone ribs arching across it
  {
    const r = ROOMS.crypt, span = r.x1 - r.x0;
    const rib = new THREE.TorusGeometry(span / 2, 0.35, 5, 18, Math.PI);
    for (let z = r.z0 + 2; z < r.z1 - 1; z += 4) B.geo('stone', rib, m4((r.x0 + r.x1) / 2, r.ceil - 0.15 - (span / 2) * 0.32, z, 0, 0, 0, 1, 0.32, 1), COL.crypt);
    const g = ROOMS.gateway, rib2 = new THREE.TorusGeometry(4, 0.4, 5, 14, Math.PI);
    for (let z = g.z0 + 1.5; z < g.z1; z += 3.2) B.geo('stone', rib2, m4(0, g.ceil - 1.6, z, 0, 0, 0, 1, 0.38, 1), COL.stone);
  }

  // ── stairs: steps on a solid base, balustrades along the grand stair ──
  for (const r of Object.values(RAMPS)) {
    const along = r.axis, len = along === 'x' ? r.x1 - r.x0 : r.z1 - r.z0;
    const n = Math.round(len / 0.5), d = len / n;
    const low = Math.min(r.ya, r.yb), base = r.id === 'cryptDown' ? LV.crypt - 0.3 : r.id === 'passageUp' ? LV.upper - 0.3 : -0.3;
    const kind = r.id === 'rampart' ? 'stone' : 'flag';
    for (let i = 0; i < n; i++) {
      const s0 = (along === 'x' ? r.x0 : r.z0) + i * d, s1 = s0 + d;
      const y = Math.max(r.ya + (r.yb - r.ya) * ((i + 0.5) / n), low);   // the step's top at its middle: the slope you walk
      if (along === 'x') B.box(kind, s0, s1, base, y, r.z0, r.z1, r.id === 'cryptDown' ? COL.flagCrypt : COL.flag);
      else B.box(kind, r.x0, r.x1, base, y, s0, s1, r.id === 'cryptDown' ? COL.flagCrypt : r.id === 'rampart' ? COL.curtain : COL.flag);
    }
    // the stairs that run through the buildings' masses get their own walls and ceiling (the crypt's slopes down with it)
    if (r.id === 'cryptDown' || r.id === 'passageUp') {
      const c = r.id === 'cryptDown' ? COL.crypt : COL.stoneIn;
      for (let i = 0; i < n; i++) {
        const s0 = (along === 'x' ? r.x0 : r.z0) + i * d, f = r.ya + (r.yb - r.ya) * ((i + 0.5) / n), y = r.ceilAbove ? f + r.ceilAbove : r.ceil;
        if (along === 'z') {
          B.box('stone', r.x0 - T, r.x1 + T, y, y + 0.6, s0, s0 + d, c);
          for (const x of [r.x0 - T, r.x1]) B.box('stone', x, x + T, f - 1, y, s0, s0 + d, c);
        } else {
          B.box('stone', s0, s0 + d, y, y + 0.6, r.z0 - T, r.z1 + T, c);
          for (const z of [r.z0 - T, r.z1]) B.box('stone', s0, s0 + d, f - 1, y, z, z + T, c);
        }
      }
    }
  }
  // sloping balustrades: a handrail on posts, following the stair
  const sloped = (x, z0, z1, y0, y1, w, h, color, kind = 'wood') => {
    const len = Math.hypot(z1 - z0, y1 - y0), ang = Math.atan2(y1 - y0, z1 - z0);
    B.geo(kind, new THREE.BoxGeometry(w, h, len), m4(x, (y0 + y1) / 2, (z0 + z1) / 2, -ang, 0, 0), color);
  };
  {
    const r = RAMPS.grand;
    for (const x of [-3.25, 3.25]) {
      sloped(x, r.z1, r.z0, r.yb + 1.05, r.ya + 1.05, 0.22, 0.14, 0x5a3a22);
      sloped(x, r.z1, r.z0, r.yb + 0.15, r.ya + 0.15, 0.4, 0.3, COL.stoneIn, 'stone');
      for (let z = r.z1 - 0.3; z > r.z0; z -= 1.1) {
        const y = levelOf(r, x < 0 ? -2 : 2, z);
        B.box('wood', x - 0.06, x + 0.06, y, y + 1.0, z - 0.06, z + 0.06, 0x5a3a22);
      }
      for (const z of [r.z1 - 0.25, r.z0 + 0.25]) { const y = levelOf(r, 0, z); B.box('stone', x - 0.25, x + 0.25, y, y + 1.4, z - 0.25, z + 0.25, COL.stoneIn); }
    }
    // the gallery's railing over the stair hall
    for (const [a, b] of [[-8, -3], [3, 8]]) {
      B.box('wood', a, b, LV.upper + 0.95, LV.upper + 1.08, -31.4, -31.1, 0x5a3a22);
      for (let x = a + 0.3; x < b; x += 0.55) B.box('wood', x - 0.05, x + 0.05, LV.upper, LV.upper + 1, -31.3, -31.2, 0x5a3a22);
    }
    const q = RAMPS.rampart;
    sloped(83.7, q.z1, q.z0, q.yb + 0.5, q.ya + 0.5, 0.6, 1.6, COL.curtain, 'stone');
    B.box('stone', 83.4, 84, 10.4, 12, 13.4, 22, COL.curtain); B.box('stone', 83.4, 90, 10.4, 12, 13.4, 14, COL.curtain);
    B.box('flag', 84, 90, 10.7, 11, 14, 22, COL.flag);
    B.box('stone', 84, 90, -0.3, 10.7, 14, 22, COL.curtain);   // the landing's mass
  }

  // ── buildings: outer walls (open where a doorway passes through), roofs and windows ──
  for (const [id, b] of Object.entries(BLOCKS)) {
    const top = b.eave, sides = sidesOf(b).map((s) => ({ ...s, a: s.along === 'x' ? b.x0 : b.z0, b: s.along === 'x' ? b.x1 : b.z1 }));
    for (const side of sides) {
      // what stands outside this face decides how much of it shows: from the ground, the wall-walk or a lower roof
      const shown = runs(side.a, side.b, (s) => {
        const [xi, zi] = pt(side, s, -0.25), [xo, zo] = pt(side, s, 0.25);
        const inn = regionAt(xi, zi), q = regionAt(xo, zo);
        // a doorway through (a stair can reach into it, so the two sides needn't be the same region)
        if (walkable(inn) && walkable(q)) { const d = q.door ? q : inn.door ? inn : q, [xd, zd] = d === q ? [xo, zo] : [xi, zi]; return { lo: -99, hi: -98, door: { lo: floorAt(d, xd, zd), hi: ceilAt(d, xd, zd) } }; }
        if (!q) return { lo: -12, hi: top };
        if (q.kind === 'solid' && !q.balustrade && !q.parapet) return q.top >= top ? null : { lo: q.top, hi: top };
        return { lo: q.kind === 'out' && q.y > 5 ? q.y : Math.min(floorAt(q, xo, zo), 0) - 3, hi: top };   // from the wall-walk, or from below the ground
      }, 0.5);
      for (const run of shown) {
        if (!run.v) continue;
        const sub = { ...side, a: run.a, b: run.b };
        if (run.v.door) wall('stone', sub, -3, top, 0.4, COL.stone, () => ({ lo: run.v.door.lo, hi: run.v.door.hi }));
        else {
          wall('stone', sub, run.v.lo, top, 0.4, COL.stone, () => null);
          // windows in rows, glowing from within
          if (id === 'gate' || facadeOf(b, side)) continue;
          const rows = top >= 14 ? [4.5, 11.5] : [4.5];
          for (const y of rows) {
            if (y < run.v.lo + 1 || y + 3 > top - 0.8) continue;
            for (let s = run.a + 3.2; s < run.b - 3; s += 6.8) {
              const [x, z] = pt(side, s, 0.42);
              windows.add({ x, y, z, w: 1.3, h: 2.6, nx: side.along === 'z' ? side.out : 0, nz: side.along === 'x' ? side.out : 0, outside: true, lit: rng() < 0.55 });
            }
          }
        }
      }
    }
    // a facade with its own windows, lined up with the room's windows inside
    for (const side of sides) {
      const f = facadeOf(b, side);
      if (f) for (const s of f.at) { const [x, z] = pt(side, s, 0.42); windows.add({ x, y: f.y, z, w: f.w, h: f.h, nx: side.along === 'z' ? side.out : 0, nz: side.along === 'x' ? side.out : 0, outside: true, lit: true }); }
    }
    // the cornice, then the roof
    B.box('stone', b.x0 - 0.3, b.x1 + 0.3, top - 0.5, top, b.z0 - 0.3, b.z1 + 0.3, COL.stone);
    if (b.ridgeAxis === 'flat') {
      B.box('stone', b.x0, b.x1, top - 0.6, top + 0.1, b.z0, b.z1, COL.stone);
      merlons(b.x0, b.x1, b.z0, b.z1, top, 1.6);
    } else roof(b, top);
  }

  function roof(b, eave) {
    const o = 0.8, h = b.ridge - eave;
    const x0 = b.x0 - o, x1 = b.x1 + o, z0 = b.z0 - o, z1 = b.z1 + o;
    const g = new THREE.BufferGeometry();
    let p;
    if (b.ridgeAxis === 'pyramid') {
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, t = [cx, eave + h, cz];
      p = [x0, eave, z1, x1, eave, z1, ...t, x1, eave, z1, x1, eave, z0, ...t, x1, eave, z0, x0, eave, z0, ...t, x0, eave, z0, x0, eave, z1, ...t];
    } else if (b.ridgeAxis === 'x') {
      const zm = (z0 + z1) / 2, y = eave + h;
      p = [x0, eave, z1, x1, eave, z1, x1, y, zm, x0, eave, z1, x1, y, zm, x0, y, zm,
        x1, eave, z0, x0, eave, z0, x0, y, zm, x1, eave, z0, x0, y, zm, x1, y, zm,
        x0, eave, z0, x0, eave, z1, x0, y, zm, x1, eave, z1, x1, eave, z0, x1, y, zm];
    } else {
      const xm = (x0 + x1) / 2, y = eave + h;
      p = [x1, eave, z1, x1, eave, z0, xm, y, z0, x1, eave, z1, xm, y, z0, xm, y, z1,
        x0, eave, z0, x0, eave, z1, xm, y, z1, x0, eave, z0, xm, y, z1, xm, y, z0,
        x0, eave, z1, x1, eave, z1, xm, y, z1, x1, eave, z0, x0, eave, z0, xm, y, z0];
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    B.geo('roof', g, null, COL.roof);
  }

  function merlons(x0, x1, z0, z1, y, h, color = COL.stone) {
    const put = (x, z, sx, sz) => B.box('stone', x - sx / 2, x + sx / 2, y, y + h, z - sz / 2, z + sz / 2, color);
    for (let x = x0 + 0.6; x < x1 - 0.4; x += 1.8) { put(x, z0 + 0.35, 1, 0.7); put(x, z1 - 0.35, 1, 0.7); }
    for (let z = z0 + 0.6; z < z1 - 0.4; z += 1.8) { put(x0 + 0.35, z, 0.7, 1); put(x1 - 0.35, z, 0.7, 1); }
  }

  // ── curtain walls ──
  {
    const { x0, x1, z0, z1, t, walk } = CURTAIN, c = COL.curtain;
    const body = (a0, a1, b0, b1) => { B.box('stone', a0, a1, -24, walk - 0.3, b0, b1, c); B.box('flag', a0, a1, walk - 0.3, walk, b0, b1, COL.flag); };
    body(x0 - t, x0, z0 - t, z1 + t); body(x1, x1 + t, z0 - t, z1 + t);
    body(x0, x1, z0 - t, z0); body(x0, -12, z1, z1 + t); body(12, x1, z1, z1 + t);
    for (const p of PARAPETS) {
      const [a0, a1, b0, b1, top] = p, outer = top > 12.3;
      B.box('stone', a0, a1, walk, outer ? 12.0 : top, b0, b1, c);
      if (!outer) continue;
      // merlons along the outer parapet
      const alongX = a1 - a0 > b1 - b0, [s0, s1] = alongX ? [a0, a1] : [b0, b1];
      for (let s = s0 + 0.5; s < s1 - 0.9; s += 1.9) {
        if (alongX) B.box('stone', s, s + 1.1, 12, top, b0, b1, c);
        else B.box('stone', a0, a1, 12, top, s, s + 1.1, c);
      }
    }
    // towers: a drum, a walkable top behind a crenellated ring
    const drum = new THREE.CylinderGeometry(TOWER_R, TOWER_R * 1.06, 1, 20, 1);
    for (const tw of TOWERS) {
      B.geo('stone', drum, m4(tw.x, (walk - 0.3 - 24) / 2, tw.z, 0, 0, 0, 1, walk - 0.3 + 24, 1), c);
      B.geo('flag', new THREE.CylinderGeometry(TOWER_R, TOWER_R, 0.3, 20), m4(tw.x, walk - 0.15, tw.z), COL.flag);
      const n = 26;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        if (tw.gaps.some((g) => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < 0.4)) continue;
        const rm = (TOWER_R + TOWER_WALK) / 2, x = tw.x + Math.cos(a) * rm, z = tw.z + Math.sin(a) * rm;
        const seg = (2 * Math.PI * rm) / n + 0.05;
        B.geo('stone', new THREE.BoxGeometry(TOWER_R - TOWER_WALK, i % 2 ? 1 : 1.7, seg), m4(x, walk + (i % 2 ? 0.5 : 0.85), z, 0, -a, 0), c);
      }
      // a ring of corbels under the parapet
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        B.box('stone', tw.x + Math.cos(a) * (TOWER_R + 0.2) - 0.35, tw.x + Math.cos(a) * (TOWER_R + 0.2) + 0.35, walk - 1.6, walk - 0.4, tw.z + Math.sin(a) * (TOWER_R + 0.2) - 0.35, tw.z + Math.sin(a) * (TOWER_R + 0.2) + 0.35, c);
      }
    }
  }

  // ── open grounds ──
  B.box('cobble', -36, 44, -0.3, 0, 16, 66, COL.cobble); B.box('cobble', -72, -36, -0.3, 0, 56, 66, COL.cobble);
  B.box('cobble', -36, 36, -0.3, 0, 66, 122, COL.cobble);
  // the forecourt's balustrade on the cliff edge: a base, little columns, a rail, urns on the posts
  for (const [a0, a1, b0, b1] of BALUSTRADE) {
    const alongX = a1 - a0 > b1 - b0;
    B.box('stone', a0, a1, -0.3, 0.2, b0, b1, COL.stone);
    B.box('stone', a0 - 0.05, a1 + 0.05, 0.9, 1.1, b0 - 0.05, b1 + 0.05, COL.stone);
    const [s0, s1] = alongX ? [a0, a1] : [b0, b1], mid = alongX ? (b0 + b1) / 2 : (a0 + a1) / 2;
    const col = new THREE.CylinderGeometry(0.09, 0.13, 0.7, 6);
    for (let s = s0 + 0.3; s < s1; s += 0.42) B.geo('stone', col, alongX ? m4(s, 0.55, mid) : m4(mid, 0.55, s), COL.stone);
    for (let s = s0; s <= s1 + 0.01; s += 6) {
      B.box('stone', ...(alongX ? [s - 0.4, s + 0.4] : [mid - 0.4, mid + 0.4]), -0.3, 1.2, ...(alongX ? [mid - 0.4, mid + 0.4] : [s - 0.4, s + 0.4]), COL.stone);
      B.geo('stone', new THREE.SphereGeometry(0.32, 7, 5), alongX ? m4(s, 1.45, mid) : m4(mid, 1.45, s), COL.stone);
    }
  }
  // the garden wall and its arched gate
  {
    const w = GARDEN_WALL, c = COL.curtain;
    B.box('stone', w.x0, w.x1, -0.3, w.top, w.z0, w.gate[0], c); B.box('stone', w.x0, w.x1, -0.3, w.top, w.gate[1], w.z1, c);
    B.box('stone', w.x0 - 0.1, w.x1 + 0.1, w.top, w.top + 0.25, w.z0, w.gate[0], c); B.box('stone', w.x0 - 0.1, w.x1 + 0.1, w.top, w.top + 0.25, w.gate[1], w.z1, c);
    const arch = new THREE.TorusGeometry(3, 0.5, 6, 14, Math.PI);
    B.geo('stone', arch, m4((w.x0 + w.x1) / 2, 3.4, (w.gate[0] + w.gate[1]) / 2, 0, Math.PI / 2, 0, 1, 0.8, 1.6), c);
    for (const z of w.gate) B.box('stone', w.x0 - 0.3, w.x1 + 0.3, -0.3, 3.6, z - 0.3, z + 0.3, c);
  }
}
