// Outside the castle's rooms: the courtyard (the linden tree, the well, the washing line), the gateway, the forecourt
// on the cliff where the portal stands, the walled garden (the swing, the orchard, the vegetable beds, the pond), and
// the towers (the belfry, the telescope). Butterflies by day, bats at night.
import * as THREE from 'three';
import { m4, mergeParts, instanced, flatMat } from '../../engine/utils.js';
import { canvasTexture, swayMat, flagLine } from '../../engine/props.js';
import { mulberry32 } from '../../engine/noise.js';
import { TOWERS, LV, GARDEN_WALL } from './plan.js';
import { COL } from './architecture.js';
import { mixColor } from './mood.js';

const WOOD = 0x7a4e2c, WOOD_D = 0x4e321c, LEAF = 0x5a8a3a, LEAF_D = 0x3e6a2e;
const box = (w, h, d, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => ({ geo: new THREE.BoxGeometry(w, h, d), color, matrix: m4(x, y, z, rx, ry, rz) });
const cyl = (r0, r1, h, color, x = 0, y = 0, z = 0, seg = 8, rx = 0, rz = 0) => ({ geo: new THREE.CylinderGeometry(r0, r1, h, seg), color, matrix: m4(x, y, z, rx, 0, rz) });
const blob = (r, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => ({ geo: new THREE.IcosahedronGeometry(r, 1), color, matrix: m4(x, y, z, 0, 0, 0, sx, sy, sz) });

// a broad-leafed tree: trunk, a few boughs and rounded masses of leaves
function treeParts(rng, h = 7, r = 3.2, leaf = LEAF, trunk = 0x5a4030) {
  const p = [cyl(0.25 * r / 3, 0.4 * r / 3, h * 0.55, trunk, 0, h * 0.27, 0, 7)];
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + rng(); p.push(cyl(0.08, 0.14, h * 0.35, trunk, Math.cos(a) * 0.5, h * 0.55, Math.sin(a) * 0.5, 5, Math.sin(a) * 0.6, -Math.cos(a) * 0.6)); }
  for (let i = 0; i < 6; i++) {
    const a = i * 1.1 + rng(), d = r * (0.3 + rng() * 0.4), s = r * (0.45 + rng() * 0.25);
    p.push(blob(s, i % 2 ? leaf : LEAF_D, Math.cos(a) * d, h * 0.65 + rng() * h * 0.25, Math.sin(a) * d, 1, 0.8, 1));
  }
  p.push(blob(r * 0.6, leaf, 0, h * 0.95, 0, 1, 0.8, 1));
  return p;
}

export function buildGrounds(F) {
  const { B, scene, mood } = F;
  const rng = mulberry32(404);
  const place = (parts, x, y, z, ry = 0, kind = 'plain') => B.parts(parts, m4(x, y, z, 0, ry, 0), kind);
  const y0 = LV.ground;
  const lantern = (x, z, h = 3) => {   // an iron lantern on a post: lit only at night
    place([cyl(0.06, 0.08, h, COL.iron, 0, h / 2, 0, 6), box(0.3, 0.06, 0.3, COL.iron, 0, h, 0), box(0.26, 0.36, 0.26, 0x222226, 0, h + 0.22, 0), { geo: new THREE.ConeGeometry(0.24, 0.24, 4), color: COL.iron, matrix: m4(0, h + 0.52, 0, 0, Math.PI / 4, 0) }], x, y0, z, 0, 'metal');
    F.flame(x, y0 + h + 0.2, z, 'night');
    F.circle(x, z, 0.2);
  };
  const nightLight = (x, y, z, range = 12) => F.light(x, y, z, [0, 0], [0xffa060, 8], range);

  // ══ the courtyard ══
  // the linden tree with a round bench, in the middle of the east side
  const tree = (x, z, h, r, leaf) => {
    const g = new THREE.Group(); g.position.set(x, y0, z); scene.add(g);
    const m = new THREE.Mesh(mergeParts(treeParts(rng, h, r, leaf)), F.vmat); m.castShadow = m.receiveShadow = true; g.add(m);
    F.circle(x, z, 0.45 * r / 3 + 0.1);
    return g;
  };
  tree(22, 40, 10, 4.6, 0x6a9a40);
  {
    const ring = [];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ring.push(box(0.95, 0.08, 0.45, 0x9a6a3a, Math.cos(a) * 1.9, 0.48, Math.sin(a) * 1.9, 0, -a + Math.PI / 2, 0), box(0.08, 0.44, 0.08, WOOD_D, Math.cos(a) * 1.9, 0.22, Math.sin(a) * 1.9)); }
    place(ring, 22, y0, 40); F.circle(22, 40, 2.25, { low: true });
  }
  // the well
  {
    const s = [cyl(1.3, 1.4, 1, COL.stone, 0, 0.5, 0, 14), cyl(1.0, 1.0, 0.04, 0x20303a, 0, 0.8, 0, 14), box(0.15, 2.4, 0.15, WOOD, -1.1, 1.2, 0), box(0.15, 2.4, 0.15, WOOD, 1.1, 1.2, 0),
      { geo: new THREE.ConeGeometry(1.9, 1, 4), color: 0x7a3a2a, matrix: m4(0, 2.85, 0, 0, Math.PI / 4, 0, 1, 1, 0.6) }, cyl(0.08, 0.08, 2.3, WOOD_D, 0, 2.1, 0, 6, 0, Math.PI / 2), cyl(0.2, 0.17, 0.3, WOOD, 0, 1.3, 0, 8), cyl(0.01, 0.01, 0.6, 0x8a7a5a, 0, 1.75, 0, 3)];
    place(s, -20, y0, 36); F.circle(-20, 36, 1.45);
    F.flowers(-18.4, y0 + 1, 35.2, 0.9);
  }
  // the washing line: the family's clothes drying (two little shirts among them)
  {
    const a = { x: -30, y: y0 + 2.6, z: 52 }, b = { x: -16, y: y0 + 2.6, z: 56 };
    place([box(0.12, 2.8, 0.12, WOOD, 0, 1.4, 0)], a.x, y0, a.z); place([box(0.12, 2.8, 0.12, WOOD, 0, 1.4, 0)], b.x, y0, b.z);
    F.circle(a.x, a.z, 0.15); F.circle(b.x, b.z, 0.15);
    const line = flagLine(a, b, { count: 8, sag: 0.4, colors: [0xf2ead8, 0x8a2a3a, 0x3b6a9a, 0xf2ead8, 0x4a8a4a, 0xe8c070, 0xf2ead8], size: 0.8 });
    scene.add(line);
  }
  // the hay cart by the gate, flower pots by the hall's door, lanterns along the way in
  place([box(2.4, 0.12, 1.4, WOOD, 0, 0.8, 0), box(2.4, 0.5, 0.08, WOOD, 0, 1.1, 0.66), box(2.4, 0.5, 0.08, WOOD, 0, 1.1, -0.66), box(0.08, 0.5, 1.4, WOOD, -1.16, 1.1, 0),
    cyl(0.5, 0.5, 0.1, WOOD_D, 0.5, 0.5, 0.78, 10, Math.PI / 2), cyl(0.5, 0.5, 0.1, WOOD_D, 0.5, 0.5, -0.78, 10, Math.PI / 2), box(1.6, 0.06, 0.06, WOOD, 2, 0.6, 0.3, 0, 0, -0.25), box(1.6, 0.06, 0.06, WOOD, 2, 0.6, -0.3, 0, 0, -0.25),
    blob(0.9, 0xd8b860, -0.2, 1.3, 0, 1.3, 0.5, 0.75)], -22, y0, 59, 0.3);
  F.rect(-22, 59, 1.6, 1);
  for (const x of [-5, 5]) { place([cyl(0.45, 0.32, 0.6, 0xa85a3a, 0, 0.3, 0, 10), blob(0.5, LEAF_D, 0, 0.8, 0, 1, 0.7, 1)], x, y0, 18.5); F.flowers(x, y0 + 0.6, 18.5, 1.1, [0xe85a6a, 0xfff0a0, 0xf2a0b0]); F.circle(x, 18.5, 0.45); }
  for (const z of [28, 46]) for (const x of [-5, 5]) { lantern(x, z); }
  nightLight(0, y0 + 3.5, 37, 18);
  // a bench against the music room, where the grandparents sit in the sun
  place([box(2.2, 0.08, 0.55, WOOD, 0, 0.46, 0), ...[-0.95, 0.95].map((x) => box(0.08, 0.44, 0.5, WOOD_D, x, 0.22, 0)), box(2.2, 0.5, 0.06, WOOD, 0, 0.8, -0.26)], -34.6, y0, 28, Math.PI / 2);
  F.rect(-34.6, 28, 0.35, 1.1, { low: true });

  // ══ the gateway: the portcullis raised, the doors open, lanterns either side ══
  {
    const teeth = [];
    for (let i = 0; i < 7; i++) teeth.push(box(0.12, 3.2, 0.12, COL.iron, -3.3 + i * 1.1, 0, 0));
    for (let j = 0; j < 3; j++) teeth.push(box(7.6, 0.12, 0.12, COL.iron, 0, -1.2 + j * 1.1, 0));
    for (let i = 0; i < 7; i++) teeth.push({ geo: new THREE.ConeGeometry(0.1, 0.4, 4), color: COL.iron, matrix: m4(-3.3 + i * 1.1, -1.8, 0, Math.PI, 0, 0) });
    place(teeth, 0, y0 + 6.2, 70.5, 0, 'metal');
    for (const s of [-1, 1]) place([box(0.25, 4.8, 3.6, 0x5a3a22, 0, 2.4, 0), ...[0.8, 2.4, 4].map((y) => box(0.3, 0.12, 3.5, COL.iron, s * 0.02, y, 0))], s * 3.7, y0, 74.2, 0, 'wood');
    for (const s of [-1, 1]) { F.sconce(s * 4.3, y0 + 3.4, 76.6, 0, 'night'); F.sconce(s * 3.95, y0 + 3.2, 64, s * -Math.PI / 2, 'night', false); }
    nightLight(0, y0 + 3.5, 80, 14);
  }

  // ══ the forecourt: cypresses along the balustrade, benches facing the view, lanterns ══
  {
    const cyp = mergeParts([cyl(0.15, 0.2, 1, 0x5a4030, 0, 0.5, 0, 6), { geo: new THREE.ConeGeometry(1, 1, 8), color: 0x2f5232, matrix: m4(0, 4.2, 0, 0, 0, 0, 1.1, 7.5, 1.1) }, blob(1.05, 0x355a36, 0, 2.2, 0, 1, 2, 1)]);
    const items = [];
    for (const x of [-31, 31]) for (const z of [80, 92, 104, 116]) { items.push({ x, y: y0, z, s: 0.95 + rng() * 0.2, ry: rng() * 3 }); F.circle(x, z, 0.9); }
    const m = instanced(cyp, F.vmat, items); scene.add(m);
    for (const [x, z, ry] of [[-22, 118.5, 0], [22, 118.5, 0], [-32.5, 98, -Math.PI / 2], [32.5, 98, Math.PI / 2]]) {
      place([box(2.4, 0.12, 0.6, COL.stone, 0, 0.46, 0), box(0.4, 0.42, 0.5, COL.stone, -0.9, 0.2, 0), box(0.4, 0.42, 0.5, COL.stone, 0.9, 0.2, 0)], x, y0, z, ry, 'stone');
      F.rect(x, z, Math.abs(Math.cos(ry)) * 1.2 + Math.abs(Math.sin(ry)) * 0.3, Math.abs(Math.sin(ry)) * 1.2 + Math.abs(Math.cos(ry)) * 0.3, { low: true });
    }
    for (const x of [-12, 12]) for (const z of [84, 112]) lantern(x, z, 3.4);
    nightLight(0, y0 + 4, 96, 22);
  }

  // ══ the garden: a grassy enclosure inside the east walls ══
  const g0 = GARDEN_WALL.x1;
  {
    const grass = canvasTexture(256, 256, (g, w, h) => {
      g.fillStyle = '#6f8f44'; g.fillRect(0, 0, w, h);
      const r = mulberry32(8);
      for (let i = 0; i < 3500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(60,90,30,0.35)' : 'rgba(150,180,80,0.3)'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 3 + r() * 5); }
      for (let i = 0; i < 60; i++) { g.fillStyle = r() < 0.5 ? '#f2f0e0' : '#f2d050'; g.beginPath(); g.arc(r() * w, r() * h, 1.4, 0, 7); g.fill(); }
    }, { repeat: [12, 38] });
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(90 - g0, 151), new THREE.MeshStandardMaterial({ map: grass, roughness: 1 }));
    lawn.rotation.x = -Math.PI / 2; lawn.position.set((g0 + 90) / 2, y0 + 0.005, (-85 + 66) / 2); lawn.receiveShadow = true; scene.add(lawn);
    // gravel paths: from the garden gate along the wall, and across to the orchard
    const gravel = canvasTexture(128, 128, (g, w, h) => {
      g.fillStyle = '#c8b898'; g.fillRect(0, 0, w, h);
      const r = mulberry32(2);
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${90 + r() * 80},${80 + r() * 70},${60 + r() * 50},0.5)`; g.fillRect(r() * w, r() * h, 2, 2); }
    }, { repeat: [1, 20] });
    const path = (x0, x1, z0, z1) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshStandardMaterial({ map: gravel, roughness: 1 }));
      m.material.map = gravel.clone(); m.material.map.repeat.set((x1 - x0) / 3, (z1 - z0) / 3); m.material.map.needsUpdate = true;
      m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y0 + 0.012, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m);
    };
    path(g0, 82, 36.5, 39.5); path(58, 61, -78, 38); path(61, 84, 20, 23);
  }
  // the old oak with the boys' swing (it sways on its own at night)
  {
    tree(68, 4, 11, 5.4, 0x5e8a36);
    const sw = F.group(70.5, y0 + 6.6, 4.5);
    const rope = new THREE.MeshStandardMaterial({ color: 0xc8b088 });
    for (const s of [-0.45, 0.45]) F.mesh(new THREE.CylinderGeometry(0.02, 0.02, 5.6, 3), rope, sw, s, -2.8, 0, false);
    F.mesh(new THREE.BoxGeometry(1.1, 0.07, 0.4), new THREE.MeshStandardMaterial({ color: 0x9a6a3a, flatShading: true }), sw, 0, -5.6, 0);
    place([cyl(0.12, 0.16, 4.2, 0x5a4030, 0, 0, 0, 6, 0, Math.PI / 2)], 70.5, y0 + 6.6, 4.5);
    let ph = 0;
    F.animate((dt, t, k) => { ph += dt * 1.5; sw.rotation.x = Math.sin(ph) * (0.03 + 0.4 * k); });
  }
  // the orchard: apple trees in rows (the apples are red by day, they fall when the family wakes)
  {
    const apples = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const x = 66 + i * 8 + (j % 2) * 2, z = -76 + j * 9;
      tree(x, z, 5.5, 2.6, 0x6a9a3a);
      for (let a = 0; a < 7; a++) { const an = rng() * 6.3, d = 1.2 + rng() * 1.2; apples.push({ x: x + Math.cos(an) * d, y: y0 + 3 + rng() * 1.6, z: z + Math.sin(an) * d, s: 0.11 }); }
    }
    const am = new THREE.MeshStandardMaterial({ color: 0xd8322a, roughness: 0.5 });
    const fruit = instanced(new THREE.IcosahedronGeometry(1, 1), am, apples, { castShadow: false }); scene.add(fruit);
    const fallen = instanced(new THREE.IcosahedronGeometry(1, 1), am, apples.map((p) => ({ ...p, y: y0 + 0.1 })), { castShadow: false }); scene.add(fallen);
    mood.react((k) => { fruit.visible = k < 0.5; fallen.visible = k >= 0.5; mixColor(am.color, 0xd8322a, 0x5a1a1a, k); });
  }
  // the vegetable beds (pumpkins, cabbages, beanpoles) and the scarecrow keeping watch
  {
    const beds = [];
    for (let i = 0; i < 4; i++) {
      const z = -28 + i * 5.2;
      beds.push(box(10, 0.4, 3, 0x6a4a2a, 0, 0.2, z), box(9.8, 0.06, 2.8, 0x4a3420, 0, 0.42, z));
      for (let k = 0; k < 6; k++) {
        const x = -4 + k * 1.6;
        if (i === 0) beds.push(blob(0.35, 0xe88a2a, x, 0.6, z, 1.2, 0.8, 1.2), cyl(0.03, 0.03, 0.15, 0x4a6a2a, x, 0.9, z));
        else if (i === 1) beds.push(blob(0.36, 0x7aa84a, x, 0.65, z, 1, 0.8, 1));
        else if (i === 2) beds.push(cyl(0.025, 0.025, 2.2, WOOD, x, 1.5, z, 4), blob(0.25, 0x5a8a3a, x, 1.6, z, 0.8, 2.6, 0.8));
        else beds.push(blob(0.2, 0x4a7a3a, x, 0.55, z - 0.6), blob(0.2, 0x4a7a3a, x + 0.5, 0.55, z + 0.5));
      }
    }
    place(beds, 72, y0, 0);
    for (let i = 0; i < 4; i++) F.rect(72, -28 + i * 5.2, 5, 1.5, { low: true });
    // the scarecrow: a straw hat, a patched coat; awake its head hangs and a crow sits on its arm
    const sc = F.group(80, y0, -14, -0.4);
    const mat = (c) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 1 });
    F.mesh(new THREE.BoxGeometry(0.1, 2.4, 0.1), mat(WOOD), sc, 0, 1.2, 0);
    F.mesh(new THREE.BoxGeometry(1.8, 0.08, 0.08), mat(WOOD), sc, 0, 1.75, 0);
    F.mesh(new THREE.BoxGeometry(0.75, 0.9, 0.35), mat(0x5a6a8a), sc, 0, 1.55, 0);
    F.mesh(new THREE.BoxGeometry(0.25, 0.25, 0.37), mat(0xb84a3a), sc, 0.15, 1.4, 0.01);
    const head = new THREE.Group(); head.position.set(0, 2.25, 0); sc.add(head);
    F.mesh(new THREE.IcosahedronGeometry(0.24, 1), mat(0xe8d8a8), head, 0, 0, 0);
    F.mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.04, 12), mat(0xd8b860), head, 0, 0.16, 0);
    F.mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.22, 10), mat(0xd8b860), head, 0, 0.28, 0);
    const crow = new THREE.Group(); crow.position.set(0.75, 1.85, 0); sc.add(crow);
    F.mesh(new THREE.IcosahedronGeometry(0.12, 0), mat(0x18181c), crow, 0, 0.1, 0).scale.set(1, 1, 1.6);
    F.mesh(new THREE.IcosahedronGeometry(0.07, 0), mat(0x18181c), crow, 0, 0.22, 0.14);
    mood.react((k) => { head.rotation.z = k * 0.45; head.rotation.x = k * 0.25; crow.visible = k > 0.5; });
    F.circle(80, -14, 0.3);
  }
  // the pond with its lilies and a little wooden jetty
  {
    const water = new THREE.MeshStandardMaterial({ color: 0x4a7a8a, roughness: 0.08, metalness: 0.2 });
    const pond = new THREE.Mesh(new THREE.CircleGeometry(6, 28), water); pond.rotation.x = -Math.PI / 2; pond.position.set(76, y0 + 0.03, 44); pond.scale.set(1.3, 1, 1); scene.add(pond);
    const rim = [];
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; rim.push({ geo: new THREE.DodecahedronGeometry(0.5, 0), color: i % 2 ? 0x9a9082 : 0x7a7268, matrix: m4(Math.cos(a) * 7.9, 0.15, Math.sin(a) * 6.1, 0, a, 0, 1, 0.5, 1) }); }
    place(rim, 76, y0, 44);
    const lilies = [];
    for (let i = 0; i < 9; i++) { const a = rng() * 6.3, d = rng() * 4.5; lilies.push(cyl(0.4, 0.4, 0.02, 0x4a8a3a, Math.cos(a) * d * 1.3, 0.05, Math.sin(a) * d, 10), ...(i % 3 === 0 ? [blob(0.1, 0xf2c0d0, Math.cos(a) * d * 1.3, 0.12, Math.sin(a) * d)] : [])); }
    place(lilies, 76, y0, 44);
    mood.react((k) => mixColor(water.color, 0x4a7a8a, 0x101820, k));
    F.circle(76, 44, 6.5);
  }
  // beehives by the east wall, flowers along the garden wall
  {
    for (let i = 0; i < 3; i++) { place([box(0.8, 0.3, 0.8, WOOD_D, 0, 0.15, 0), cyl(0.5, 0.55, 0.3, 0xd8b860, 0, 0.45, 0, 10), cyl(0.45, 0.52, 0.3, 0xd8b860, 0, 0.75, 0, 10), cyl(0.36, 0.46, 0.3, 0xd8b860, 0, 1.05, 0, 10), { geo: new THREE.ConeGeometry(0.4, 0.4, 10), color: 0xc8a850, matrix: m4(0, 1.4, 0) }], 86, y0, -46 + i * 2.6); F.circle(86, -46 + i * 2.6, 0.55); }
    const bed = [];
    for (let z = 18; z < 64; z += 1.1) { if (z > 34 && z < 42) continue; bed.push(blob(0.4, rng() < 0.5 ? 0x4a7a3a : 0x5a8a3a, 0.9, 0.3, z, 1, 0.8, 1), blob(0.12, [0xe85a6a, 0xf2d050, 0xf2f0f0, 0xb87ad8][Math.floor(rng() * 4)], 0.9 + (rng() - 0.5) * 0.4, 0.68, z + (rng() - 0.5) * 0.4)); }
    place(bed, g0, y0, 0);
  }

  // ══ the towers: a bell in the belfry, a telescope on the north-east tower ══
  let bell = null;
  for (const tw of TOWERS) {
    const top = LV.walls;
    if (tw.belfry) {
      // four stone piers and a slate cap over the tower top
      const posts = [];
      for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; posts.push(box(1, 6.5, 1, COL.curtain, Math.cos(a) * 6.3, 3.25, Math.sin(a) * 6.3)); }
      place(posts, tw.x, top, tw.z, 0, 'stone');
      for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; F.circle(tw.x + Math.cos(a) * 6.3, tw.z + Math.sin(a) * 6.3, 0.75); }
      B.geo('stone', new THREE.CylinderGeometry(8.4, 8.4, 0.6, 16), m4(tw.x, top + 6.8, tw.z), COL.curtain);
      B.geo('roof', new THREE.ConeGeometry(8.6, 10, 16), m4(tw.x, top + 12.1, tw.z), COL.roof);
      B.geo('metal', new THREE.BoxGeometry(5.5, 0.3, 0.3), m4(tw.x, top + 6.2, tw.z), WOOD_D);
      bell = F.group(tw.x, top + 6, tw.z);
      const bronze = new THREE.MeshStandardMaterial({ color: 0x9a7a3a, metalness: 0.75, roughness: 0.35 });
      const prof = [[0, -2.2], [1.35, -2.2], [1.3, -2.0], [1.0, -1.4], [0.85, -0.7], [0.8, -0.3], [0.55, 0], [0, 0]].map(([r, h]) => new THREE.Vector2(r, h));
      F.mesh(new THREE.LatheGeometry(prof, 16), bronze, bell, 0, 0, 0).material.side = THREE.DoubleSide;
      F.mesh(new THREE.SphereGeometry(0.22, 8, 6), bronze, bell, 0, -2.1, 0);
    }
    if (tw.id === 'ne') {
      const tele = [cyl(0.05, 0.05, 1.4, WOOD_D, -0.35, 0.7, 0, 4, 0.25, 0), cyl(0.05, 0.05, 1.4, WOOD_D, 0.35, 0.7, 0, 4, 0.25, 0), cyl(0.05, 0.05, 1.4, WOOD_D, 0, 0.7, -0.4, 4, -0.3, 0),
        cyl(0.16, 0.11, 2, 0xb8883a, 0, 1.55, 0.3, 12, -1.0, 0), cyl(0.18, 0.18, 0.1, 0x2a2a2a, 0, 1.95, 1.05, 12, -1.0, 0)];
      place(tele, tw.x - 2, top, tw.z + 2, Math.PI * 0.8, 'metal');
      F.circle(tw.x - 2, tw.z + 2, 0.6);
    }
    F.flame(tw.x, top + 1.2, tw.z, 'night');
  }

  // ══ wildlife: butterflies in the garden by day, bats round the towers at night ══
  const wings = (n, color, size, area, night) => {
    const geo = new THREE.BufferGeometry();
    const v = new Float32Array([0, 0, 0, -size, 0, size * 0.5, -size * 0.8, 0, -size * 0.6, 0, 0, 0, size, 0, size * 0.5, size * 0.8, 0, -size * 0.6]);
    geo.setAttribute('position', new THREE.BufferAttribute(v, 3)); geo.setIndex([0, 1, 2, 3, 5, 4]); geo.computeVertexNormals();
    const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, fog: true });
    const flock = [];
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(geo.clone(), mat); scene.add(m);
      flock.push({ m, ph: rng() * 6, cx: area.x + (rng() - 0.5) * area.r, cz: area.z + (rng() - 0.5) * area.r, r: 2 + rng() * area.spread, y: area.y + rng() * area.h, sp: 0.4 + rng() * 0.6 });
    }
    mood.react((k) => { const on = night ? k > 0.5 : k < 0.5; for (const f of flock) f.m.visible = on; });
    F.animate((dt, t) => {
      if (!flock[0].m.visible) return;
      for (const f of flock) {
        const a = t * f.sp + f.ph, p = f.m.geometry.attributes.position.array, flap = Math.sin(t * (night ? 14 : 9) + f.ph) * 0.9;
        f.m.position.set(f.cx + Math.cos(a) * f.r, f.y + Math.sin(a * 2.3) * (night ? 1.5 : 0.6), f.cz + Math.sin(a) * f.r);
        f.m.rotation.y = -a;
        p[4] = p[13] = flap * size; p[7] = p[16] = flap * size * 0.8;
        f.m.geometry.attributes.position.needsUpdate = true;
      }
    });
  };
  wings(10, 0xf2c860, 0.12, { x: 70, z: 0, r: 40, spread: 4, y: 0.8, h: 1.5 }, false);
  wings(8, 0x101014, 0.35, { x: -74.5, z: -87.5, r: 10, spread: 10, y: 20, h: 8 }, true);
  wings(6, 0x101014, 0.35, { x: 0, z: 20, r: 20, spread: 14, y: 26, h: 6 }, true);

  return { bell };
}
