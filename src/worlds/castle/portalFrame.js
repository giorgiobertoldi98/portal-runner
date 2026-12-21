// The portal that leads to the castle, as the world before it shows it: a Gothic doorway of dark stone under a steep
// gable, a rose window lit from behind, lanterns left burning on both sides.
import * as THREE from 'three';
import { mulberry32 } from '../../engine/noise.js';
import { archPath } from '../../engine/shapes.js';
import { Kit } from './kit.js';

const STONE = 0x6a5864, PALE = 0x8a7680, DARK = 0x3a2c38, IRON = 0x1f1a22, WINE = 0x8c2438;
const CANDLE = new THREE.MeshBasicMaterial({ color: 0xffb45e, toneMapped: false });
const GLASS = new THREE.MeshBasicMaterial({ color: 0xff5a4a, toneMapped: false });

export function createPortalFrame({ W, H }) {
  const g = new THREE.Group(), kit = new Kit(mulberry32(41));
  const lit = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); };

  // the arch: two rings of cut stones, the outer one set back, and a keystone
  for (const [off, depth, size, z, tones] of [[0.32, 1.3, 0.62, 0, [STONE, PALE]], [0.95, 0.9, 0.66, -0.08, [DARK, STONE]]]) {
    const { pts, normals } = archPath(W, H, off, 26);
    pts.forEach((p, i) => {
      const next = pts[Math.min(i + 1, pts.length - 1)], prev = pts[Math.max(i - 1, 0)];
      kit.box(size, prev.distanceTo(next) / (i && i < pts.length - 1 ? 2 : 1) - 0.03, depth, p.x, p.y, z, tones[i % 2], { rz: Math.atan2(normals[i].y, normals[i].x), r: 0.06, vary: 0.1 });
    });
  }
  // the gable, steep, over the arch, with leaves of stone climbing its edges and an iron bat at the top
  const eave = H - 0.9, half = W / 2 + 1.75, peak = H + 4.1, len = Math.hypot(half, peak - eave), slope = Math.atan2(peak - eave, half);
  for (const s of [-1, 1]) {
    kit.box(len + 0.3, 0.42, 1.0, s * half / 2, (eave + peak) / 2, -0.1, STONE, { rz: -s * slope, r: 0.06 });
    kit.box(len + 0.3, 0.16, 1.25, s * (half / 2 + 0.2), (eave + peak) / 2 + 0.2, -0.1, PALE, { rz: -s * slope, r: 0.04 });
    for (let i = 1; i < 6; i++) { const k = i / 6; kit.ball(0.2, s * (half * (1 - k) + 0.32), eave + (peak - eave) * k + 0.32, -0.1, PALE, 0.8, 1.5, 0.8, 0); }
  }
  // the wall between the arch and the gable's peak
  const wall = new THREE.Shape([[-1.75, H + 0.75], [1.75, H + 0.75], [0, peak - 0.2]].map(([x, y]) => new THREE.Vector2(x, y)));
  kit.add(new THREE.ExtrudeGeometry(wall, { depth: 0.3, bevelEnabled: false }), DARK, new THREE.Matrix4().makeTranslation(0, 0, -0.3));
  // the rose window
  const ry = H + 1.75;
  lit(new THREE.CircleGeometry(0.62, 16), GLASS, 0, ry, 0.06);
  lit(new THREE.CircleGeometry(0.62, 16).rotateY(Math.PI), GLASS, 0, ry, -0.34);
  for (const z of [0.1, -0.38]) {
    kit.ring(0.68, 0.12, 0, ry, z, PALE, { n: 16 }); kit.ball(0.14, 0, ry, z, PALE);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; kit.rod(0.045, 0.045, 0.6, Math.sin(a) * 0.36, ry + Math.cos(a) * 0.36, z, PALE, { rz: -a, n: 5 }); }
  }
  // buttresses with spires, a banner and a lantern on each
  for (const s of [-1, 1]) {
    const x = s * (W / 2 + 1.95), k = kit.at(x, 0, -0.1);
    k.box(1.25, 1.0, 1.5, 0, 0.35, 0, DARK, { r: 0.08 });
    for (let i = 0; i < 6; i++) k.box(0.95 - (i % 2) * 0.05, 1.04, 1.15, 0, 1.35 + i * 1.06, 0, i % 2 ? STONE : PALE, { r: 0.07, vary: 0.1 });
    k.box(1.25, 0.3, 1.4, 0, 7.3, 0, PALE, { r: 0.05 });
    k.rod(0.68, 0.02, 3.0, 0, 8.9, 0, DARK, { n: 4, ry: Math.PI / 4 }); k.ball(0.15, 0, 10.45, 0, PALE);
    for (const [cx, cz] of [[-0.48, 0.5], [0.48, 0.5], [-0.48, -0.5], [0.48, -0.5]]) k.rod(0.14, 0.01, 0.95, cx, 7.9, cz, PALE, { n: 4 });
    for (const f of [-1, 1]) {
      k.box(0.62, 2.3, 0.05, 0, 5.5, f * 0.62, WINE, { r: 0.01 }); k.box(0.78, 0.08, 0.08, 0, 6.68, f * 0.64, IRON);
      for (const e of [-1, 1]) k.box(0.4, 0.4, 0.045, e * 0.12, 4.36, f * 0.62, WINE, { rz: Math.PI / 4 + e * 0.12, r: 0.01 });
      // the lantern hangs from an iron arm
      const lz = f * 1.05, ly = 3.0;
      k.rod(0.04, 0.04, 0.75, 0, ly + 0.62, f * 0.8, IRON, { rx: Math.PI / 2 }); k.rod(0.02, 0.02, 0.3, 0, ly + 0.45, lz, IRON);
      k.rod(0.3, 0.04, 0.24, 0, ly + 0.32, lz, IRON, { n: 6 }); k.rod(0.16, 0.24, 0.08, 0, ly - 0.26, lz, IRON, { n: 6 });
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.rod(0.022, 0.022, 0.44, Math.sin(a) * 0.22, ly, lz + Math.cos(a) * 0.22, IRON, { n: 4 }); }
      lit(new THREE.IcosahedronGeometry(0.15, 1).scale(0.8, 1.25, 0.8), CANDLE, x, ly, lz - 0.1);
    }
  }
  // the bat, wings open against the sky
  const wing = new THREE.Shape([[0, 0.12], [0.35, 0.5], [1.15, 0.62], [1.5, 0.2], [1.1, 0.16], [0.85, -0.12], [0.55, 0.0], [0.25, -0.3], [0, -0.22]].map(([x, y]) => new THREE.Vector2(x, y)));
  const by = peak + 0.75, geo = new THREE.ExtrudeGeometry(wing, { depth: 0.07, bevelEnabled: false });
  for (const s of [0, Math.PI]) kit.add(geo, IRON, new THREE.Matrix4().makeRotationY(s).setPosition(0, by, s ? 0 : -0.07));
  kit.ball(0.2, 0, by, -0.03, IRON, 0.8, 1.4, 0.8); kit.ball(0.17, 0, by + 0.32, -0.03, IRON);
  for (const s of [-1, 1]) kit.rod(0.07, 0.005, 0.2, s * 0.1, by + 0.52, -0.03, IRON, { n: 4, rz: -s * 0.2 });
  kit.rod(0.06, 0.06, 0.7, 0, peak + 0.25, -0.03, IRON);
  g.add(kit.mesh());
  return g;
}
