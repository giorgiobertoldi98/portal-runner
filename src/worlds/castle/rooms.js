// The castle's rooms, dressed for the family's ordinary life: the great hall laid for breakfast, the kitchen, the
// stair hall, the gallery, the library, the boys' room, the grandparents' room, the music room and, below, the crypt
// where the six of them sleep. Few things, chosen to say who lives here; each room changes a little when they wake.
import * as THREE from 'three';
import { m4 } from '../../engine/utils.js';
import { canvasTexture } from '../../engine/props.js';
import { mulberry32 } from '../../engine/noise.js';
import { ROOMS, RAMPS, LV, levelOf } from './plan.js';
import { COL } from './architecture.js';
import { mixColor } from './mood.js';

const WOOD = 0x7a4e2c, WOOD_D = 0x4e321c, WOOD_L = 0xa8743e, CLOTH = 0xf2eadb;

// furniture as parts: [{ geo, color, matrix }]
const box = (w, h, d, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => ({ geo: new THREE.BoxGeometry(w, h, d), color, matrix: m4(x, y, z, rx, ry, rz) });
const cyl = (r0, r1, h, color, x = 0, y = 0, z = 0, seg = 8, rx = 0, rz = 0) => ({ geo: new THREE.CylinderGeometry(r0, r1, h, seg), color, matrix: m4(x, y, z, rx, 0, rz) });
const ball = (r, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => ({ geo: new THREE.IcosahedronGeometry(r, 1), color, matrix: m4(x, y, z, 0, 0, 0, sx, sy, sz) });
const legs = (w, d, h, color, t = 0.08) => [-1, 1].flatMap((sx) => [-1, 1].map((sz) => box(t, h, t, color, sx * (w / 2 - t), h / 2, sz * (d / 2 - t))));
const table = (w, d, h = 0.8, color = WOOD) => [box(w, 0.08, d, color, 0, h - 0.04, 0), ...legs(w * 0.94, d * 0.9, h - 0.08, color, 0.1)];
const chair = (color = WOOD, back = 1, seat = 0.48, size = 1) => [
  box(0.48 * size, 0.06, 0.46 * size, color, 0, seat, 0), ...legs(0.46 * size, 0.44 * size, seat, color, 0.05),
  box(0.48 * size, back, 0.06, color, 0, seat + back / 2, -0.21 * size), box(0.4 * size, 0.1, 0.07, 0xb23a3a, 0, seat + back - 0.15, -0.2 * size),
];
// a high chair for the youngest: longer legs, a little foot rest
const highChair = (color) => [...chair(color, 0.6, 0.85, 0.85), box(0.4, 0.04, 0.12, color, 0, 0.35, 0.2)];
const armchair = (color) => [
  box(0.9, 0.42, 0.85, color, 0, 0.32, 0), box(0.9, 0.85, 0.2, color, 0, 0.75, -0.35), box(0.16, 0.6, 0.8, color, -0.43, 0.55, 0), box(0.16, 0.6, 0.8, color, 0.43, 0.55, 0),
  box(0.66, 0.14, 0.6, 0xe8d8b8, 0, 0.58, 0.08), ...legs(0.85, 0.8, 0.12, WOOD_D, 0.08),
];
const bookTex = canvasTexture(256, 256, (g, w, h) => {
  const r = mulberry32(5);
  const cols = ['#7a2a2a', '#2a4a6a', '#3a5a2a', '#6a4a2a', '#8a6a2a', '#4a2a4a', '#2a2a2a', '#a8803a', '#5a2a1a'];
  g.fillStyle = '#3a2414'; g.fillRect(0, 0, w, h);
  for (let row = 0; row < 4; row++) {
    let x = 0;
    const y0 = row * 64;
    g.fillStyle = '#5a3a22'; g.fillRect(0, y0 + 58, w, 6);
    while (x < w) {
      const bw = 6 + r() * 10, bh = 36 + r() * 20, c = cols[Math.floor(r() * cols.length)];
      if (r() < 0.06) { x += bw * 2; continue; }
      g.fillStyle = c; g.fillRect(x, y0 + 58 - bh, bw - 1, bh);
      g.fillStyle = 'rgba(230,200,120,0.6)'; g.fillRect(x + 1, y0 + 58 - bh + 6, bw - 3, 2); g.fillRect(x + 1, y0 + 58 - 12, bw - 3, 2);
      x += bw;
    }
  }
});
bookTex.wrapS = bookTex.wrapT = THREE.RepeatWrapping;
const bookMat = new THREE.MeshStandardMaterial({ map: bookTex, roughness: 0.9 });

export function furnishRooms(F) {
  const { B, mood } = F;
  const place = (parts, x, y, z, ry = 0, kind = 'plain') => B.parts(parts, m4(x, y, z, 0, ry, 0), kind);

  // ══ the great hall: a long table laid for six, the fire, the family portrait ══
  {
    const H = ROOMS.hall, y = H.y;
    // the fireplace on the west wall with the portrait above it
    F.fireplace(-22, y, -1, Math.PI / 2, { w: 4.2, h: 3.2, depth: 1.5, breast: H.ceil - y, scale: 1.7, light: 26 });
    F.painting('portrait', -20.72, y + 7.6, -1, 4.6, 3.45, Math.PI / 2);
    F.rug(-16.5, y, -1, 6, 8, 'green');
    place(armchair(0x8a2a2a), -16, y, -5.2, Math.PI * 0.75); F.circle(-16, -5.2, 0.6, { low: true });
    place(armchair(0x8a2a2a), -16, y, 3.2, Math.PI * 0.25); F.circle(-16, 3.2, 0.6, { low: true });
    place([...table(0.7, 0.7, 0.55, WOOD_D), box(0.3, 0.05, 0.22, 0x6a2a2a, 0.05, 0.58, 0)], -17.2, y, -1);   // with a book on it
    // the long table: plates for six, and what they eat (by day: bread, fruit and milk; at night: six goblets)
    const tx = 2, tz = -1, tl = 14;
    F.rug(tx, y, tz, tl + 6, 4.6, 'red');
    place([...table(tl, 2.2, 0.85), box(tl + 0.3, 0.02, 2.5, CLOTH, 0, 0.86, 0)], tx, y, tz);
    F.rect(tx, tz, tl / 2, 1.1, { low: true });
    const seats = [   // [x, z, facing, who]
      [tx - tl / 2 - 0.7, tz, Math.PI / 2, 'dad'], [tx + tl / 2 + 0.7, tz, -Math.PI / 2, 'mum'],
      [tx - 3, tz - 1.6, 0, 'nonno'], [tx + 1, tz - 1.6, 0, 'nonna'], [tx - 3, tz + 1.6, Math.PI, 'big'], [tx + 1, tz + 1.6, Math.PI, 'small'],
    ];
    const plates = [], goblets = new THREE.Group(), food = new THREE.Group();
    F.scene.add(goblets, food);
    const gobletMat = new THREE.MeshStandardMaterial({ color: 0xc9a14a, metalness: 0.7, roughness: 0.35 });
    const wineMat = new THREE.MeshStandardMaterial({ color: 0x5a0610, roughness: 0.2, emissive: 0x200004 });
    for (const [x, z, ry, who] of seats) {
      const kid = who === 'big' || who === 'small';
      if (who === 'small') place(highChair(WOOD_L), x, y, z, ry);
      else if (who === 'dad' || who === 'mum') place(chair(WOOD_D, 1.6, 0.5, 1.2), x, y, z, ry);
      else place(chair(WOOD, kid ? 0.8 : 1.1), x, y, z, ry);
      F.circle(x, z, 0.35, { low: true });
      const px = x + Math.sin(ry) * 0.75, pz = z + Math.cos(ry) * 0.75;
      plates.push({ geo: new THREE.CylinderGeometry(0.2, 0.17, 0.03, 12), color: 0xf6f2ea, matrix: m4(px, y + 0.885, pz) });
      const gx = px + Math.cos(ry) * 0.3, gz = pz - Math.sin(ry) * 0.3;
      F.mesh(new THREE.CylinderGeometry(0.06, 0.03, 0.18, 8), gobletMat, goblets, gx, y + 1.06, gz, false);
      F.mesh(new THREE.CylinderGeometry(0.01, 0.06, 0.12, 6), gobletMat, goblets, gx, y + 0.92, gz, false);
      F.mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.02, 8), wineMat, goblets, gx, y + 1.12, gz, false);
      F.mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.12, 8), new THREE.MeshStandardMaterial({ color: kid ? 0xf8f8f0 : 0xe8c890, roughness: 0.4 }), food, gx, y + 0.95, gz, false);   // milk for the boys, tea for the rest
    }
    B.parts(plates, new THREE.Matrix4());
    // bread, a bowl of fruit, a jug of milk
    const fruit = [cyl(0.32, 0.2, 0.14, 0xd8c8a8, 0, 0.07, 0, 12), ball(0.09, 0xd8322a, 0.1, 0.18, 0), ball(0.09, 0xe8b830, -0.1, 0.18, 0.05), ball(0.09, 0xd8322a, 0, 0.2, -0.1), ball(0.08, 0x6aa040, 0.02, 0.27, 0.04)];
    const bread = [ball(0.28, 0xc8883a, 0, 0.1, 0, 1.4, 0.55, 0.8), box(0.7, 0.03, 0.4, WOOD_L, 0, 0.015, 0)];
    const jug = [cyl(0.1, 0.13, 0.3, 0xf2eee6, 0, 0.15, 0, 10), cyl(0.07, 0.1, 0.06, 0xf2eee6, 0, 0.33, 0, 10)];
    for (const [parts, x] of [[fruit, tx + 3.5], [bread, tx - 4.8], [jug, tx + 5.8]]) {
      const g = new THREE.Group(); g.position.set(x, y + 0.87, tz); food.add(g);
      for (const p of parts) { const m = new THREE.Mesh(p.geo, new THREE.MeshStandardMaterial({ color: p.color, flatShading: true, roughness: 0.7 })); m.applyMatrix4(p.matrix); g.add(m); }
    }
    F.showWhile(food, false); F.showWhile(goblets, true);
    F.flowers(tx - 0.8, y + 0.87, tz, 1.3);
    for (const dx of [-6, 8.5]) { place([cyl(0.08, 0.12, 0.3, COL.gold, 0, 0.15, 0), cyl(0.03, 0.03, 0.12, COL.gold, 0, 0.36, 0)], tx + dx, y + 0.87, tz, 0, 'metal'); F.candle(tx + dx, y + 1.29, tz, 0.32); }
    // two chandeliers over the table
    F.chandelier(tx - 3.5, y + 8.2, tz, 1.6, 10, H.ceil - 0.9); F.chandelier(tx + 4.5, y + 8.2, tz, 1.6, 10, H.ceil - 0.9);
    // the windows on the courtyard side, with the day (or the moon) slanting in
    for (const x of [-16, -9, 9, 16]) {
      F.window({ x, y: y + 2.8, z: H.z1 - 0.06, w: 2, h: 5.6, nx: 0, nz: -1 });
      F.beam(x, y + 7.8, H.z1 - 0.2, 2.2, 13, 0, -0.95);
    }
    F.motes(-4, y + 0.5, 4, 36, 7, 14, 260);
    // banners with the family's crest (a tree in the sun) beside the arch to the stairs
    const crest = canvasTexture(128, 256, (g, w, h) => {
      g.fillStyle = '#8a1f24'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#d8b25a'; g.fillRect(0, 0, w, 12); g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h);
      g.beginPath(); g.moveTo(0, h); g.lineTo(w / 2, h - 34); g.lineTo(w, h); g.fill();
      g.fillStyle = '#f2d470'; g.beginPath(); g.arc(w / 2, 70, 26, 0, 7); g.fill();
      g.fillStyle = '#e8c060'; g.fillRect(w / 2 - 5, 110, 10, 70);
      for (const [dx, dy, r] of [[0, 100, 30], [-22, 116, 20], [22, 116, 20]]) { g.beginPath(); g.arc(w / 2 + dx, dy, r, 0, 7); g.fill(); }
    });
    const banner = new THREE.MeshStandardMaterial({ map: crest, roughness: 1, side: THREE.DoubleSide });
    for (const x of [-13, 13]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.2), banner); m.position.set(x, y + 8, H.z0 + 0.08); F.scene.add(m);
      B.box('metal', x - 1.5, x + 1.5, y + 10.6, y + 10.7, H.z0 + 0.02, H.z0 + 0.14, COL.iron);
    }
    // the grandfather clock: its pendulum swings while they sleep and stops when they wake
    const cx = H.x1 - 0.4, cz = -10;
    place([box(0.6, 2.5, 0.9, WOOD_D, 0, 1.25, 0), box(0.62, 0.5, 1.0, WOOD, 0, 2.6, 0), box(0.62, 0.2, 1.0, WOOD_D, 0, 0.1, 0)], cx, y, cz);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20), new THREE.MeshStandardMaterial({ color: 0xf2e8d0, roughness: 0.5 }));
    face.position.set(cx - 0.32, y + 2.6, cz); face.rotation.y = -Math.PI / 2; F.scene.add(face);
    B.box('metal', cx - 0.34, cx - 0.33, y + 2.58, y + 2.82, cz - 0.015, cz + 0.015, COL.iron); B.box('metal', cx - 0.34, cx - 0.33, y + 2.585, y + 2.615, cz - 0.17, cz, COL.iron);
    const pend = F.group(cx - 0.32, y + 2.1, cz);
    F.mesh(new THREE.BoxGeometry(0.02, 1.1, 0.03), new THREE.MeshStandardMaterial({ color: COL.gold, metalness: 0.7, roughness: 0.3 }), pend, 0, -0.55, 0);
    F.mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 14), new THREE.MeshStandardMaterial({ color: COL.gold, metalness: 0.7, roughness: 0.3 }), pend, 0, -1.1, 0).rotation.z = Math.PI / 2;
    let swing = 0;
    F.animate((dt, t, k) => { swing += dt * 2.6; pend.rotation.x = Math.sin(swing) * 0.22 * (1 - k); });
    F.rect(cx, cz, 0.4, 0.5);
  }

  // ══ the kitchen: the hearth with a pot on, a table for baking, garlic hanging from the beams ══
  {
    const K = ROOMS.kitchen, y = K.y;
    F.fireplace(33, y, K.z0, 0, { w: 3.4, h: 2.4, depth: 1.4, breast: K.ceil - y, scale: 1.1, dies: true, light: 16 });
    const pot = F.group(33, y + 0.9, K.z0 + 0.75);
    F.mesh(new THREE.SphereGeometry(0.42, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), new THREE.MeshStandardMaterial({ color: 0x2a2a2e, metalness: 0.5, roughness: 0.6, side: THREE.DoubleSide }), pot, 0, 0, 0).rotation.x = Math.PI;
    B.box('metal', 32.98, 33.02, y + 0.9, y + 2.4, K.z0 + 0.73, K.z0 + 0.77, COL.iron);
    const plume = makeSteam(F, 33, y + 1.15, K.z0 + 0.75);
    mood.react((k) => { plume.strength = 1 - k; });
    place([...table(4, 1.6, 0.9, WOOD_L)], 33, y, 6); F.rect(33, 6, 2, 0.8, { low: true });
    // a pie cooling, a loaf, a rolling pin and a bowl of flour
    place([cyl(0.3, 0.26, 0.08, 0xd89a4a, 0, 0.04, 0, 14), cyl(0.31, 0.31, 0.02, 0xc8803a, 0, 0.09, 0, 14)], 32, y + 0.9, 5.8);
    place([ball(0.25, 0xc8883a, 0, 0.08, 0, 1.3, 0.55, 0.8)], 34.2, y + 0.9, 6.3);
    place([cyl(0.04, 0.04, 0.6, WOOD_L, 0, 0.04, 0, 6, 0, Math.PI / 2), cyl(0.25, 0.15, 0.16, 0xf0eee8, 0.8, 0.08, -0.4, 12)], 33.5, y + 0.9, 5.4);
    for (const x of [32, 34]) { place(chair(WOOD_L, 0.6), x, y, 4.9, 0); place(chair(WOOD_L, 0.6), x, y, 7.1, Math.PI); }
    // garlic braids and bundles of herbs hanging from a beam (the garlic is gone when they're awake)
    const garlic = new THREE.Group(); F.scene.add(garlic);
    const bulb = new THREE.MeshStandardMaterial({ color: 0xf2ecdf, flatShading: true }), str = new THREE.MeshStandardMaterial({ color: 0xb89a6a });
    for (const x of [28.5, 30, 36.5]) {
      F.mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 3), str, garlic, x, K.ceil - 1.2, 9, false);
      for (let i = 0; i < 6; i++) F.mesh(new THREE.IcosahedronGeometry(0.11, 0), bulb, garlic, x + (i % 2 ? 0.08 : -0.08), K.ceil - 0.65 - i * 0.2, 9, false);
    }
    F.showWhile(garlic, false);
    for (const x of [32, 33.6, 35]) place([cyl(0.02, 0.02, 0.6, 0x6a5a3a, 0, -0.3, 0, 3), cyl(0.14, 0.05, 0.45, 0x5a8a3a, 0, -0.75, 0, 5)], x, K.ceil - 0.6, 9);
    // copper pans on the wall
    for (let i = 0; i < 4; i++) place([cyl(0.18 + i * 0.03, 0.18 + i * 0.03, 0.06, 0xc8703a, 0, 0, 0.05, 12, Math.PI / 2), box(0.05, 0.4, 0.04, 0xc8703a, 0, 0.35, 0.05)], 37.5 - i * 0.6, y + 2.2 - i * 0.05, K.z1 - 0.05, Math.PI, 'metal');
    // barrels and sacks in the corner, the still life on the wall, a window on the garden
    place([cyl(0.45, 0.4, 1, WOOD, 0, 0.5, 0, 10), cyl(0.46, 0.46, 0.06, COL.iron, 0, 0.25, 0, 10), cyl(0.46, 0.46, 0.06, COL.iron, 0, 0.75, 0, 10)], 38.8, y, 12.6); F.circle(38.8, 12.6, 0.5);
    place([ball(0.4, 0xc8b088, 0, 0.35, 0, 1, 0.9, 0.8), ball(0.35, 0xb8a078, 0.55, 0.3, 0.2, 1, 0.85, 0.8)], 37.4, y, 13);
    F.painting('stillLife', K.x0 + 0.07, y + 2.6, 10.4, 1.6, 1.2, Math.PI / 2, WOOD_D);
    F.window({ x: K.x1 - 0.06, y: y + 1.6, z: 0.5, w: 1.3, h: 2.6, nx: -1, nz: 0 });
    F.candle(33.8, y + 0.9, 7, 0.25, 'out');
    F.light(33.5, y + 2, 6.5, [0xffb060, 8], [0, 0], 10);
  }

  // ══ the stair hall and the gallery above it ══
  {
    const r = RAMPS.grand;
    // a red runner up the middle of the stair
    const len = Math.hypot(r.z1 - r.z0, r.ya - r.yb);
    B.geo('plain', new THREE.BoxGeometry(2.4, 0.04, len), m4(0, (r.ya + r.yb) / 2 + 0.04, (r.z0 + r.z1) / 2, -Math.atan2(r.ya - r.yb, r.z1 - r.z0), 0, 0), 0x8a1f24);
    for (const x of [-7.7, 7.7]) F.sconce(x, 4.5, -24.5, x < 0 ? Math.PI / 2 : -Math.PI / 2);
    // a suit of armour each side of the arch, standing guard
    for (const x of [-6, 6]) {
      const st = 0x9aa0a8;
      place([box(0.7, 0.3, 0.7, COL.stoneIn, 0, 0.15, 0), cyl(0.12, 0.1, 0.9, st, -0.13, 0.75, 0, 6), cyl(0.12, 0.1, 0.9, st, 0.13, 0.75, 0, 6), cyl(0.3, 0.24, 0.8, st, 0, 1.55, 0, 8), ball(0.36, st, 0, 1.95, 0, 1, 0.5, 0.8),
        ball(0.2, st, 0, 2.25, 0), box(0.3, 0.04, 0.02, 0x1a1a1a, 0, 2.27, 0.19), cyl(0.07, 0.06, 0.75, st, -0.4, 1.5, 0, 6, 0, 0.15), cyl(0.07, 0.06, 0.75, st, 0.4, 1.5, 0, 6, 0, -0.15), cyl(0.025, 0.025, 2.6, 0x5a3a22, 0.48, 1.3, 0.1, 4), { geo: new THREE.ConeGeometry(0.1, 0.4, 4), color: st, matrix: m4(0.48, 2.75, 0.1) }], x, 0, -19.4, Math.PI, 'metal');
      F.circle(x, -19.4, 0.5);
    }
    const G = ROOMS.gallery, y = G.y;
    F.rug(1, y, (G.z0 + G.z1) / 2 - 1.5, 60, 2.4, 'red');
    for (const x of [-28, -12, 12, 28]) F.sconce(x, y + 2.6, G.z0 + 0.05, 0);
    F.window({ x: G.x1 - 0.06, y: y + 1.2, z: (G.z0 + G.z1) / 2, w: 1.8, h: 3.6, nx: -1, nz: 0 });
    place([box(0.6, 1.1, 0.6, COL.stoneIn, 0, 0.55, 0)], 34, y, -41.5); F.flowers(34, y + 1.1, -41.5, 1.4, [0xf2d0a0, 0xe8a0b0, 0xffffff]); F.circle(34, -41.5, 0.5);
    place([box(2.2, 0.08, 0.6, WOOD, 0, 0.45, 0), ...legs(2.1, 0.5, 0.42, WOOD, 0.08), box(2.2, 0.6, 0.08, WOOD, 0, 0.8, -0.27)], -6, y, G.z0 + 0.5); F.rect(-6, G.z0 + 0.5, 1.1, 0.35, { low: true });
  }

  // ══ the library: tall shelves, a globe, grandpa's chess game, the painting of fishing on the lake ══
  {
    const L = ROOMS.library, y = L.y, h = 6.2;
    const shelf = (x0, x1, z0, z1, face) => {
      B.box('wood', x0, x1, y, y + h, z0, z1, WOOD_D);
      B.box('wood', x0 - 0.05, x1 + 0.05, y + h, y + h + 0.25, z0 - 0.05, z1 + 0.05, WOOD);
      const w = Math.max(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(w - 0.3, h - 0.4);
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 2.6, uv.getY(i) * (h - 0.4) / 2.6);
      const m = new THREE.Mesh(g, bookMat);
      m.position.set(face.x, y + h / 2, face.z); m.rotation.y = face.yaw; m.receiveShadow = true; F.scene.add(m);
    };
    shelf(L.x0, L.x0 + 0.6, L.z0 + 0.4, L.z1 - 1, { x: L.x0 + 0.62, z: (L.z0 + L.z1) / 2 - 0.3, yaw: Math.PI / 2 });
    shelf(L.x1 - 0.6, L.x1, L.z0 + 0.4, L.z1 - 1, { x: L.x1 - 0.62, z: (L.z0 + L.z1) / 2 - 0.3, yaw: -Math.PI / 2 });
    shelf(L.x0 + 0.6, -24.5, L.z0, L.z0 + 0.6, { x: (L.x0 + 0.6 - 24.5) / 2, z: L.z0 + 0.62, yaw: 0 });
    shelf(-19.5, L.x1 - 0.6, L.z0, L.z0 + 0.6, { x: (-19.5 + L.x1 - 0.6) / 2, z: L.z0 + 0.62, yaw: 0 });
    F.rect(L.x0 + 0.3, (L.z0 + L.z1) / 2, 0.35, (L.z1 - L.z0) / 2); F.rect(L.x1 - 0.3, (L.z0 + L.z1) / 2, 0.35, (L.z1 - L.z0) / 2);
    // a tall window between the north shelves, a ladder leaning on a shelf
    F.window({ x: -22, y: y + 1.5, z: L.z0 + 0.06, w: 3.2, h: 7.5, nx: 0, nz: 1 });
    F.beam(-22, y + 8.5, L.z0 + 0.3, 3.2, 12, Math.PI, -0.7);
    B.parts([box(0.06, 5.5, 0.06, WOOD_L, 0, 2.75, -0.3), box(0.06, 5.5, 0.06, WOOD_L, 0, 2.75, 0.3), ...[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((v) => box(0.05, 0.04, 0.6, WOOD_L, 0, v, 0))], m4(L.x0 + 1.6, y, -64, 0, 0, 0.18));
    // the reading corner: two armchairs, a lamp, a big globe
    F.rug(-22, y, -60, 9, 7, 'blue');
    place(armchair(0x2f5a46), -24.5, y, -58, Math.PI * 0.85); F.circle(-24.5, -58, 0.6, { low: true });
    place(armchair(0x2f5a46), -19.5, y, -58, -Math.PI * 0.85); F.circle(-19.5, -58, 0.6, { low: true });
    place([...table(0.8, 0.8, 0.6, WOOD_D), cyl(0.05, 0.08, 0.7, COL.gold, 0, 0.95, 0, 6), cyl(0.12, 0.28, 0.35, 0xe8d0a0, 0, 1.45, 0, 10)], -22, y, -57);
    F.light(-22, y + 2, -57, [0xffc070, 14], [0x9ab4ff, 5], 13);
    const globe = F.group(-27, y, -66);
    B.parts([cyl(0.08, 0.35, 0.9, WOOD_D, 0, 0.45, 0), { geo: new THREE.TorusGeometry(0.62, 0.03, 4, 24), color: COL.gold, matrix: m4(0, 1.5, 0, 0, Math.PI / 2, 0.4) }], m4(-27, y, -66), 'metal');
    const sphere = F.mesh(new THREE.SphereGeometry(0.56, 16, 12), new THREE.MeshStandardMaterial({ map: globeTexture(), roughness: 0.6 }), globe, 0, 1.5, 0);
    sphere.rotation.z = 0.4;
    F.circle(-27, -66, 0.6);
    // grandpa's chess game, left half-played
    place([...table(0.9, 0.9, 0.75, WOOD_D)], -17, y, -69); place(chair(WOOD), -17, y, -70, 0); place(chair(WOOD), -17, y, -68, Math.PI); F.circle(-17, -69, 0.7, { low: true });
    const board = canvasTexture(64, 64, (g) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#3a2414' : '#e8d8b0'; g.fillRect(i * 8, j * 8, 8, 8); } });
    const bm = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.56), new THREE.MeshStandardMaterial({ map: board })); bm.rotation.x = -Math.PI / 2; bm.position.set(-17, y + 0.76, -69); F.scene.add(bm);
    const pieces = [];
    for (let i = 0; i < 14; i++) { const px = -17.24 + ((i * 3) % 8) * 0.07, pz = -69.24 + Math.floor(i * 0.57) * 0.07; pieces.push(cyl(0.018, 0.025, 0.07 + (i % 3) * 0.02, i < 7 ? 0xf2ecdc : 0x2a2420, px + 17, 0.8 + (i % 3) * 0.01, pz + 69, 6)); }
    place(pieces, -17, y, -69);
    // the writing desk under the window, with an open book and a candelabrum
    place([...table(2.2, 1, 0.8, WOOD_D), box(0.5, 0.04, 0.35, 0xf2ead8, 0, 0.82, 0), cyl(0.06, 0.1, 0.5, COL.gold, 0.8, 1.05, 0.2, 6)], -22, y, -75.5);
    F.candle(-21.2, y + 1.32, -75.3, 0.22); F.candle(-21.0, y + 1.32, -75.3, 0.22);
    F.light(-21.2, y + 1.8, -74.5, [0xffb060, 10], [0x9ab4ff, 4], 11);
    place(chair(WOOD), -22, y, -74.4, Math.PI); F.rect(-22, -75.5, 1.1, 0.5, { low: true });
    F.painting('fishing', -15, y + 2.8, L.z1 - 0.07, 3, 2.25, Math.PI);
  }

  // ══ the boys' room: two little beds, a rocking horse, toys; the kite on the wall ══
  {
    const K = ROOMS.kids, y = K.y;
    const bed = (x, quilt) => {
      place([box(1.2, 0.35, 2.2, WOOD_L, 0, 0.35, 0), box(1.2, 1.1, 0.12, WOOD_L, 0, 0.55, -1.1), box(1.2, 0.6, 0.12, WOOD_L, 0, 0.3, 1.1), ...legs(1.15, 2.15, 0.2, WOOD_L),
        box(1.1, 0.14, 1.5, quilt, 0, 0.58, 0.28), box(0.7, 0.14, 0.4, 0xffffff, 0, 0.6, -0.75), box(1.12, 0.08, 0.3, 0xffffff, 0, 0.6, -0.42)], x, y, K.z0 + 1.25);
      F.rect(x, K.z0 + 1.25, 0.65, 1.15, { low: true });
    };
    bed(-2.5, 0x3b6a9a); bed(6.5, 0x4a8a4a);
    place([box(1.3, 0.7, 0.7, 0xb85a3a, 0, 0.35, 0), box(1.34, 0.08, 0.74, 0x8a3a22, 0, 0.72, 0)], 2, y, K.z0 + 0.5); F.rect(2, K.z0 + 0.5, 0.65, 0.35, { low: true });
    // the night light on the toy chest: a little star lantern
    place([cyl(0.12, 0.14, 0.05, COL.gold, 0, 0.03, 0), ball(0.12, 0xfff0b0, 0, 0.18, 0)], 2, y + 0.76, K.z0 + 0.5);
    F.flame(2, y + 0.95, K.z0 + 0.5, 'out');
    F.light(2, y + 1.6, K.z0 + 1.2, [0xffd090, 9], [0, 0], 11);
    // the rocking horse (it rocks on its own when they're awake)
    const horse = F.group(5.5, y, -50.5, -0.6);
    const hm = (geo, c, x, yy, z, rx = 0, rz = 0) => { const m = F.mesh(geo, new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.8 }), horse, x, yy, z); m.rotation.set(rx, 0, rz); return m; };
    for (const s of [-1, 1]) hm(new THREE.TorusGeometry(0.9, 0.04, 4, 16, Math.PI * 0.5), 0x8a4a2a, s * 0.22, 0.95, 0, 0, 0).rotation.set(0, Math.PI / 2, Math.PI * 1.25);
    hm(new THREE.BoxGeometry(0.34, 0.36, 0.9), 0xe8d8c0, 0, 0.75, 0); hm(new THREE.BoxGeometry(0.22, 0.5, 0.26), 0xe8d8c0, 0, 1.0, 0.45, 0.4); hm(new THREE.BoxGeometry(0.2, 0.22, 0.36), 0xe8d8c0, 0, 1.25, 0.6);
    hm(new THREE.BoxGeometry(0.06, 0.4, 0.3), 0x6a3a1a, 0, 1.15, 0.35, 0.4); hm(new THREE.BoxGeometry(0.38, 0.06, 0.4), 0xc83a3a, 0, 0.95, -0.05);
    for (const s of [-1, 1]) for (const f of [-1, 1]) hm(new THREE.BoxGeometry(0.07, 0.4, 0.07), 0xe8d8c0, s * 0.12, 0.45, f * 0.32, f * 0.25);
    hm(new THREE.BoxGeometry(0.08, 0.3, 0.08), 0x6a3a1a, 0, 0.8, -0.48, -0.6);
    F.circle(5.5, -50.5, 0.6, { low: true });
    let ph = 0;
    F.animate((dt, t, k) => { ph += dt * 2.2 * k; horse.rotation.x = Math.sin(ph) * 0.16 * k; horse.position.y = y + Math.abs(Math.sin(ph)) * 0.02 * k; });
    // a tower of wooden blocks, a wooden sword and shield on the wall
    const bc = [0xd8322a, 0x3a7ac8, 0xe8b830, 0x4a9a4a];
    place([0, 1, 2, 3, 4, 5].map((i) => box(0.28, 0.28, 0.28, bc[i % 4], (i % 2) * 0.05, 0.14 + i * 0.28, 0, 0, i * 0.3, 0)).concat([box(0.28, 0.28, 0.28, bc[1], 0.5, 0.14, 0.3, 0, 0.7, 0), box(0.28, 0.28, 0.28, bc[3], 0.3, 0.14, 0.6, 0, 0.2, 0)]), -3.5, y, -51.5);
    place([box(0.08, 1, 0.02, 0xb8b8b8, 0, 0.5, 0), box(0.35, 0.06, 0.04, WOOD, 0, 0.05, 0), box(0.06, 0.25, 0.04, WOOD, 0, -0.1, 0), cyl(0.4, 0.4, 0.05, 0xc83a3a, 0.7, 0.3, 0, 12, Math.PI / 2), cyl(0.15, 0.15, 0.06, 0xe8b830, 0.7, 0.3, 0.02, 8, Math.PI / 2)], K.x0 + 0.06, y + 1.6, -55, Math.PI / 2);
    F.rug(2, y, -53.5, 5, 4, 'blue', true);
    // a mobile of stars and a moon over the beds, turning slowly while they're awake
    const mob = F.group(2, K.ceil - 0.2, -58);
    const gold = new THREE.MeshStandardMaterial({ color: 0xf2d470, metalness: 0.4, roughness: 0.4, emissive: 0x302000 });
    F.mesh(new THREE.CylinderGeometry(0.01, 0.01, 1, 3), gold, mob, 0, -0.5, 0, false);
    for (let i = 0; i < 5; i++) { const a = i * 1.256; F.mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6 + i * 0.1, 3), gold, mob, Math.cos(a) * 0.6, -1.3 - i * 0.05, Math.sin(a) * 0.6, false); F.mesh(i === 0 ? new THREE.TorusGeometry(0.12, 0.04, 4, 10, Math.PI * 1.3) : new THREE.OctahedronGeometry(0.1, 0), gold, mob, Math.cos(a) * 0.6, -1.7 - i * 0.1, Math.sin(a) * 0.6, false); }
    F.animate((dt, t, k) => { mob.rotation.y += dt * (0.05 + 0.4 * k); });
    F.painting('kite', K.x1 - 0.07, y + 2.6, -54, 2.2, 1.65, -Math.PI / 2, WOOD_L);
    F.window({ x: K.x0 + 0.06, y: y + 1.2, z: -48.5, w: 1.3, h: 2.8, nx: 1, nz: 0 });
  }

  // ══ the grandparents' room: grandma's rocking chair by the fire, the cat asleep, their wedding on the wall ══
  {
    const N = ROOMS.nana, y = N.y;
    F.fireplace(N.x1, y, -54, -Math.PI / 2, { w: 2, h: 1.8, depth: 0.9, breast: N.ceil - y, scale: 0.8, dies: true, light: 12 });
    // the rocking chair (it rocks by itself once they're awake), with grandma's knitting
    const rc = F.group(26.6, y, -54, -Math.PI / 2 + 0.4);
    const wood = new THREE.MeshStandardMaterial({ color: WOOD, flatShading: true, roughness: 0.8 });
    for (const s of [-1, 1]) {
      const rocker = F.mesh(new THREE.TorusGeometry(1.2, 0.04, 4, 14, 0.9), wood, rc, s * 0.3, 1.25, 0); rocker.rotation.set(0, Math.PI / 2, -Math.PI / 2 - 0.45);
      F.mesh(new THREE.BoxGeometry(0.05, 0.55, 0.05), wood, rc, s * 0.3, 0.32, 0.2); F.mesh(new THREE.BoxGeometry(0.05, 1.3, 0.05), wood, rc, s * 0.3, 0.7, -0.28).rotation.x = -0.18;
    }
    F.mesh(new THREE.BoxGeometry(0.62, 0.06, 0.55), wood, rc, 0, 0.58, 0);
    for (let i = 0; i < 5; i++) F.mesh(new THREE.BoxGeometry(0.04, 0.9, 0.03), wood, rc, -0.24 + i * 0.12, 1.05, -0.36).rotation.x = -0.18;
    F.mesh(new THREE.BoxGeometry(0.62, 0.08, 0.06), wood, rc, 0, 1.5, -0.44);
    F.mesh(new THREE.BoxGeometry(0.5, 0.08, 0.45), new THREE.MeshStandardMaterial({ color: 0xb86a70, roughness: 1 }), rc, 0, 0.64, 0.02);
    F.circle(26.6, -54, 0.6, { low: true });
    let rph = 0;
    F.animate((dt, t, k) => { rph += dt * 1.6 * k; rc.rotation.x = Math.sin(rph) * 0.12 * k; });
    place([cyl(0.3, 0.25, 0.35, 0xa8803a, 0, 0.17, 0, 10), ball(0.12, 0xc84a5a, 0.08, 0.38, 0), ball(0.11, 0x4a7ac8, -0.1, 0.36, 0.08), cyl(0.008, 0.008, 0.5, 0xd8d8d8, 0, 0.5, 0, 3, 0.6, 0)], 25.6, y, -52.6);
    F.rug(25.5, y, -54, 4.5, 3.5, 'rose', true);
    // the family cat, asleep on a cushion by the fire; awake it sits up and its eyes catch the light
    const cat = F.group(27.6, y, -51.6, -2.2);
    F.mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.12, 12), new THREE.MeshStandardMaterial({ color: 0x8a3a4a, roughness: 1 }), cat, 0, 0.06, 0);
    const fur = new THREE.MeshStandardMaterial({ color: 0x3a3a3e, flatShading: true, roughness: 1 });
    const body = F.mesh(new THREE.IcosahedronGeometry(0.22, 1), fur, cat, 0, 0.26, 0); body.scale.set(1, 0.7, 1.35);
    const head = new THREE.Group(); head.position.set(0, 0.28, 0.26); cat.add(head);
    F.mesh(new THREE.IcosahedronGeometry(0.11, 1), fur, head, 0, 0, 0);
    for (const s of [-1, 1]) F.mesh(new THREE.ConeGeometry(0.04, 0.08, 4), fur, head, s * 0.06, 0.1, 0);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xc8e060, toneMapped: false });
    const eyes = [-1, 1].map((s) => F.mesh(new THREE.SphereGeometry(0.018, 6, 4), eyeMat, head, s * 0.045, 0.02, 0.095, false));
    const tail = F.mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.45, 5), fur, cat, -0.2, 0.2, -0.1); tail.rotation.set(Math.PI / 2, 0, 0.9);
    mood.react((k) => {
      head.position.set(0, 0.26 + k * 0.22, 0.26 - k * 0.06); head.rotation.x = 0.5 * (1 - k);
      body.scale.set(1, 0.7 + k * 0.35, 1.35 - k * 0.3); body.position.y = 0.26 + k * 0.06;
      for (const e of eyes) e.visible = k > 0.35;
      mixColor(eyeMat.color, 0xc8e060, 0xff4a2a, k);
    });
    F.animate((dt, t, k) => { tail.rotation.z = 0.9 + Math.sin(t * (0.6 + k * 2)) * (0.08 + k * 0.25); head.rotation.y = k * Math.sin(t * 0.7) * 0.5; });
    // their bed, with the wedding painting above it
    place([box(2.2, 0.4, 2.4, WOOD, 0, 0.35, 0), box(2.3, 1.6, 0.14, WOOD_D, 0, 0.8, -1.2), ...legs(2.15, 2.35, 0.2, WOOD_D), box(2.1, 0.18, 1.7, 0xe8e0d0, 0, 0.62, 0.3), box(2.1, 0.2, 1.4, 0xb86a70, 0, 0.66, 0.45), box(0.8, 0.16, 0.45, 0xffffff, -0.5, 0.66, -0.85), box(0.8, 0.16, 0.45, 0xffffff, 0.5, 0.66, -0.85)], 19, y, N.z0 + 1.35);
    F.rect(19, N.z0 + 1.35, 1.15, 1.25, { low: true });
    F.painting('wedding', 19, y + 3, N.z0 + 0.07, 2, 2.4, 0);
    place([...table(0.6, 0.5, 0.65, WOOD_D), cyl(0.04, 0.07, 0.4, COL.gold, 0, 0.85, 0, 6), cyl(0.1, 0.2, 0.25, 0xf0d8c0, 0, 1.15, 0, 8)], 16.6, y, N.z0 + 0.6);
    F.light(16.6, y + 1.6, N.z0 + 1.2, [0xffc080, 8], [0x9ab4ff, 3], 10);
    F.window({ x: N.x0 + 0.06, y: y + 1.2, z: -49, w: 1.3, h: 2.8, nx: 1, nz: 0 });
  }

  // ══ the music room: the piano (it plays by itself at night), a sofa, tea for two ══
  {
    const M = ROOMS.music, y = M.y;
    const piano = [
      box(1.5, 0.35, 2.1, 0x161418, 0, 0.95, 0), box(1.5, 0.08, 0.5, 0xf2f0ea, 0, 0.92, 1.15), box(1.5, 0.02, 0.2, 0x161418, 0, 0.97, 1.3),
      cyl(0.06, 0.06, 0.8, 0x161418, -0.6, 0.4, 0.9, 6), cyl(0.06, 0.06, 0.8, 0x161418, 0.6, 0.4, 0.9, 6), cyl(0.06, 0.06, 0.8, 0x161418, 0, 0.4, -0.85, 6),
      box(1.45, 0.04, 1.9, 0x161418, -0.1, 1.55, -0.2, 0, 0, 0.6), box(0.6, 0.5, 0.03, 0xf2ead8, 0, 1.3, 1.0, -0.3, 0, 0),
    ];
    place(piano, -55, y, 44, Math.PI); F.rect(-55, 44, 0.8, 1.15, { low: true });
    place([box(1.1, 0.08, 0.45, 0x161418, 0, 0.5, 0), ...legs(1.05, 0.4, 0.46, 0x161418, 0.05)], -55, y, 42.1);
    place([cyl(0.1, 0.16, 0.45, COL.gold, 0, 0.22, 0, 8), cyl(0.04, 0.04, 0.35, COL.gold, 0, 0.55, 0, 4), box(0.6, 0.04, 0.04, COL.gold, 0, 0.7, 0)], -55.3, y + 1.13, 44.6, 0, 'metal');
    F.candle(-55.6, y + 1.85, 44.6, 0.24); F.candle(-55, y + 1.85, 44.6, 0.24);
    F.light(-55.3, y + 2.4, 43.5, [0xffb060, 10], [0x9ab4ff, 5], 12);
    // the sofa and a low table with a tea set
    place([box(2.6, 0.45, 0.95, 0x5a7a6a, 0, 0.35, 0), box(2.6, 0.9, 0.25, 0x5a7a6a, 0, 0.75, -0.4), box(0.25, 0.65, 0.95, 0x5a7a6a, -1.3, 0.55, 0), box(0.25, 0.65, 0.95, 0x5a7a6a, 1.3, 0.55, 0), ...legs(2.6, 0.9, 0.12, WOOD_D, 0.08)], -47, y, 36, -Math.PI / 2);
    F.rect(-47, 36, 0.5, 1.4, { low: true });
    place([...table(1.4, 0.8, 0.45, WOOD), cyl(0.12, 0.14, 0.2, 0xf6f2ea, 0, 0.55, 0, 10), cyl(0.06, 0.05, 0.06, 0xf6f2ea, 0.35, 0.48, 0.15, 8), cyl(0.06, 0.05, 0.06, 0xf6f2ea, -0.35, 0.48, -0.1, 8)], -49, y, 36);
    F.rug(-50, y, 37, 6, 5, 'green');
    F.flowers(-45.2, y + 0.9, 49.5, 1.2); place([...table(0.6, 0.6, 0.9, WOOD_D)], -45.2, y, 49.5);
    // a cello on its stand, a music stand, tall plants in the corners
    place([ball(0.3, 0x8a4a22, 0, 0.55, 0, 1, 1.25, 0.45), ball(0.24, 0x8a4a22, 0, 1.05, 0, 1, 1.1, 0.42), box(0.06, 0.8, 0.05, 0x1a1a1a, 0, 1.55, 0.06), box(0.05, 0.05, 0.05, 0x1a1a1a, 0, 0.12, 0)], -61.5, y, 47, 0.4);
    place([cyl(0.02, 0.03, 1.2, 0x1a1a1a, 0, 0.6, 0, 4), box(0.5, 0.35, 0.03, 0x1a1a1a, 0, 1.25, 0, -0.3, 0, 0), box(0.45, 0.3, 0.01, 0xf2ead8, 0, 1.26, 0.02, -0.3, 0, 0)], -60.5, y, 45.5, 0.4);
    for (const [x, z] of [[-62.8, 31.2], [-62.8, 50.8], [-43.2, 31.2]]) { place([cyl(0.35, 0.28, 0.6, 0xa85a3a, 0, 0.3, 0, 10), cyl(0.04, 0.04, 1, 0x4a3a2a, 0, 1, 0, 4), ball(0.6, 0x3a6a3a, 0, 1.7, 0, 1, 1.3, 1), ball(0.45, 0x4a7a3a, 0.25, 2.2, 0.1)], x, y, z); F.circle(x, z, 0.4); }
    F.chandelier(-53, y + 5.6, 41, 1.1, 8, M.ceil);
    for (const z of [33.5, 48]) F.window({ x: M.x1 - 0.06, y: y + 1.3, z, w: 1.4, h: 3.4, nx: -1, nz: 0 });
  }

  // ══ the crypt: six coffins, the family asleep; awake the lids are open and the coffins empty ══
  const coffins = [];
  {
    const C = ROOMS.crypt, y = C.y;
    const shape = (len, w) => {   // the coffin's six-sided outline, wider at the shoulders
      const s = new THREE.Shape();
      s.moveTo(-w * 0.35, -len / 2); s.lineTo(w * 0.35, -len / 2); s.lineTo(w / 2, len * 0.22); s.lineTo(w * 0.38, len / 2); s.lineTo(-w * 0.38, len / 2); s.lineTo(-w / 2, len * 0.22); s.lineTo(-w * 0.35, -len / 2);
      return s;
    };
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x3a2218, roughness: 0.6, flatShading: true });
    const satin = new THREE.MeshStandardMaterial({ color: 0x8a0a1a, roughness: 0.35, side: THREE.DoubleSide });
    const rows = [[-57, 'nonno', -14], [-51, 'nonna', -14], [-57, 'dad', -6], [-51, 'mum', -6], [-57, 'big', 2.5], [-51, 'small', 2.5]];
    for (const [x, who, z] of rows) {
      const kid = who === 'big' || who === 'small', len = who === 'small' ? 1.3 : kid ? 1.6 : 2.15, w = kid ? 0.6 : 0.78;
      place([box(w + 0.5, 0.8, len + 0.5, COL.crypt, 0, 0.4, 0), box(w + 0.7, 0.12, len + 0.7, COL.crypt, 0, 0.82, 0)], x, y, z, 0, 'stone');
      F.rect(x, z, (w + 0.7) / 2, (len + 0.7) / 2, { low: true });
      const g = F.group(x, y + 0.88, z);
      const boxGeo = new THREE.ExtrudeGeometry(shape(len, w), { depth: 0.5, bevelEnabled: false }); boxGeo.rotateX(Math.PI / 2); boxGeo.translate(0, 0.5, 0);
      F.mesh(boxGeo, woodMat, g, 0, 0, 0);
      const lining = new THREE.ShapeGeometry(shape(len * 0.92, w * 0.85)); lining.rotateX(-Math.PI / 2);
      F.mesh(lining, satin, g, 0, 0.08, 0, false);
      const lidGeo = new THREE.ExtrudeGeometry(shape(len + 0.04, w + 0.04), { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }); lidGeo.rotateX(Math.PI / 2); lidGeo.translate(0, 0.08, 0);
      const lid = new THREE.Group(); lid.position.y = 0.5; g.add(lid);
      F.mesh(lidGeo, woodMat, lid, 0, 0, 0);
      // a brass cross-bar and name plate on each lid
      F.mesh(new THREE.BoxGeometry(w * 0.5, 0.02, 0.12), new THREE.MeshStandardMaterial({ color: COL.gold, metalness: 0.7, roughness: 0.3 }), lid, 0, 0.12, len * 0.1, false);
      coffins.push({ lid, w, x, who, side: x < -54 ? -1 : 1 });
    }
    mood.react((k) => {
      for (const c of coffins) {   // the lids slide off to the aisle side and lean against the plinth
        c.lid.position.set(-c.side * k * (c.w + 0.3), 0.5 - k * 0.55, 0);
        c.lid.rotation.z = c.side * k * 0.55;
      }
    });
    // flowers on the parents' and grandparents' lids, a teddy bear on the youngest's, and the boys' drawing
    for (const [x, z] of [[-57, -6], [-51, -6], [-57, -14], [-51, -14]]) F.flowers(x + (x < -54 ? 0.9 : -0.9), y + 0.88, z + 1, 0.9, [0xffffff, 0xf2d0a0, 0xe8a0b0]);
    const ted = F.group(-51 - 0.75, y + 0.88, 3.4, 0.6);
    const tm = new THREE.MeshStandardMaterial({ color: 0xa8743e, flatShading: true, roughness: 1 });
    F.mesh(new THREE.IcosahedronGeometry(0.16, 1), tm, ted, 0, 0.16, 0).scale.set(1, 1.2, 0.9);
    F.mesh(new THREE.IcosahedronGeometry(0.12, 1), tm, ted, 0, 0.4, 0);
    for (const s of [-1, 1]) { F.mesh(new THREE.IcosahedronGeometry(0.05, 0), tm, ted, s * 0.09, 0.5, 0); F.mesh(new THREE.IcosahedronGeometry(0.06, 0), tm, ted, s * 0.13, 0.06, 0.06); F.mesh(new THREE.IcosahedronGeometry(0.06, 0), tm, ted, s * 0.16, 0.22, 0.02); }
    place([box(0.06, 1.1, 0.06, WOOD, -0.3, 0.55, 0, 0.2), box(0.06, 1.1, 0.06, WOOD, 0.3, 0.55, 0, 0.2), box(0.06, 1.1, 0.06, WOOD, 0, 0.5, -0.3, -0.35), box(0.7, 0.04, 0.06, WOOD, 0, 0.55, 0.1)], -54, y, 5.6);
    F.painting('crayon', -54, y + 0.92, 5.72, 0.8, 0.6, 0, 0xf2ead8);
    // tall iron candle stands, an altar with the family's crest at the end
    for (const [x, z] of [[-59.5, -10], [-48.5, -10], [-59.5, 6], [-48.5, 6], [-54, -2]]) {
      place([cyl(0.25, 0.3, 0.08, COL.iron, 0, 0.04, 0, 6), cyl(0.04, 0.05, 1.6, COL.iron, 0, 0.8, 0, 5), cyl(0.16, 0.08, 0.08, COL.iron, 0, 1.6, 0, 6)], x, y, z, 0, 'metal');
      F.candle(x, y + 1.64, z, 0.3, 'stay', 0xf2ead8); F.circle(x, z, 0.3);
    }
    place([box(3.2, 1.1, 1.2, COL.crypt, 0, 0.55, 0), box(3.4, 0.12, 1.4, COL.crypt, 0, 1.16, 0), box(1.4, 0.05, 1.0, 0x8a1f24, 0, 1.25, 0)], -54, y, C.z0 + 0.9, 0, 'stone');
    F.rect(-54, C.z0 + 0.9, 1.7, 0.7, { low: true });
    for (const dx of [-1.2, 1.2]) F.candle(-54 + dx, y + 1.22, C.z0 + 0.9, 0.4, 'stay');
    F.flowers(-54, y + 1.22, C.z0 + 0.9, 1.1, [0xffffff, 0xf2d0a0]);
    F.light(-54, y + 2.6, -10, [0xffb060, 20], [0x7a9aff, 9], 15);
    F.light(-54, y + 2.6, 5, [0xffb060, 18], [0x7a9aff, 8], 15);
    F.light(-54, y + 2.4, -18, [0xffb060, 8], [0x7a9aff, 4], 8);
    // a sconce on the stair down
    F.sconce(-51.05, -3.5 + 2.4, 20, -Math.PI / 2);
  }

  // the passage to the wall-walk: sconces
  { const P = ROOMS.passage; F.sconce(-58, P.y + 2.6, P.z0 + 0.05, 0); F.sconce(-58, P.y + 2.6, P.z1 - 0.05, Math.PI); }

  return { coffins, level: levelOf };
}

function makeSteam(F, x, y, z) {
  const pts = [];
  for (let i = 0; i < 18; i++) pts.push({ life: Math.random(), s: Math.random() * 10 });
  const pos = new Float32Array(pts.length * 3);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: 0xf2f2f2, size: 0.5, transparent: true, opacity: 0.3, depthWrite: false });
  const p = new THREE.Points(geo, mat); p.position.set(x, y, z); p.frustumCulled = false; F.scene.add(p);
  const api = { strength: 1 };
  F.animate((dt, t) => {
    p.visible = api.strength > 0.02;
    if (!p.visible) return;
    pts.forEach((q, i) => { q.life = (q.life + dt * 0.35) % 1; pos[i * 3] = Math.sin(q.s + t) * 0.15 * q.life; pos[i * 3 + 1] = q.life * 1.6; pos[i * 3 + 2] = Math.cos(q.s * 2 + t) * 0.15 * q.life; });
    geo.attributes.position.needsUpdate = true;
    mat.opacity = 0.3 * api.strength;
  });
  return api;
}

function globeTexture() {
  return canvasTexture(256, 128, (g, w, h) => {
    g.fillStyle = '#5a7a9a'; g.fillRect(0, 0, w, h);
    const r = mulberry32(3);
    g.fillStyle = '#c8b07a';
    for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(r() * w, 20 + r() * (h - 40), 10 + r() * 30, 6 + r() * 18, r() * 3, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(40,30,20,0.4)'; g.lineWidth = 1;
    for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, i * h / 6); g.lineTo(w, i * h / 6); g.stroke(); }
    for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo(i * w / 12, 0); g.lineTo(i * w / 12, h); g.stroke(); }
  });
}
