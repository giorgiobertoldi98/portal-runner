// The portal that leads to the Quiet House, as the world before it shows it. It must not give the house away: just an old
// stone doorway, ivy grown over one side, with a lantern someone keeps lit on each.
import * as THREE from 'three';
import { mulberry32 } from '../../engine/noise.js';
import { archPath } from '../../engine/shapes.js';
import { Kit } from './kit.js';

const STONES = [0x8d8580, 0x7b7370, 0x99908a], EDGE = [0x625b5c, 0x6e6666], IRON = 0x24222a, IVY = [0x4d6b4a, 0x5e7d52, 0x3f5a44];
const CANDLE = new THREE.MeshBasicMaterial({ color: 0xffc27a, toneMapped: false });

export function createPortalFrame({ W, H }) {
  const g = new THREE.Group(), rng = mulberry32(41), kit = new Kit(rng);

  // the arch: a ring of worn stones, none quite like the next, and a thinner course round it set further back
  for (const [off, depth, size, n, tones, wear] of [[0.42, 1.5, 0.85, 22, STONES, 0.09], [1.02, 1.0, 0.45, 30, EDGE, 0.05]]) {
    const { pts, normals } = archPath(W, H, off, n);
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[i + 1], m = normals[i].clone().add(normals[i + 1]).normalize(), out = (rng() - 0.3) * wear;
      kit.box(size + rng() * wear, a.distanceTo(b) - 0.03, depth + rng() * wear * 2, (a.x + b.x) / 2 + m.x * out, (a.y + b.y) / 2 + m.y * out, 0,
        tones[Math.floor(rng() * tones.length)], { rz: Math.atan2(m.y, m.x), r: 0.09, vary: 0.08 });
    }
  }
  kit.box(0.95, 1.5, 1.75, 0, H + 0.55, 0, STONES[2], { r: 0.12 });   // the keystone

  for (const s of [-1, 1]) {
    const x = s * (W / 2 + 0.75);
    kit.box(1.75, 0.6, 2.0, x, 0.2, 0, EDGE[0], { r: 0.1 });
    kit.box(1.5, 0.3, 1.8, x, 0.62, 0, STONES[1], { r: 0.08 });
    // a lantern hangs from an iron arm on both faces
    for (const f of [-1, 1]) {
      const k = kit.at(x, 0, 0), lz = f * 1.35, ly = 3.3;
      k.rod(0.045, 0.045, 0.85, 0, ly + 0.66, f * 1.05, IRON, { rx: Math.PI / 2 }); k.rod(0.02, 0.02, 0.3, 0, ly + 0.5, lz, IRON);
      k.rod(0.32, 0.05, 0.24, 0, ly + 0.34, lz, IRON, { n: 6 }); k.rod(0.18, 0.26, 0.08, 0, ly - 0.28, lz, IRON, { n: 6 });
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.rod(0.022, 0.022, 0.5, Math.sin(a) * 0.24, ly, lz + Math.cos(a) * 0.24, IRON, { n: 4 }); }
      const flame = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1).scale(0.8, 1.25, 0.8), CANDLE);
      flame.position.set(x, ly, lz); g.add(flame);
    }
  }

  // ivy up the left side and over the shoulder of the arch, thinning out as it climbs
  const { pts, normals } = archPath(W, H, 0.95, 100);
  for (let i = 0; i < 52; i++) {
    const thin = 1 - i / 60;
    for (let k = 0; k < 4; k++) {
      if (rng() > thin) continue;
      const p = pts[i], side = rng() - 0.45, r = (0.13 + rng() * 0.15) * (0.6 + thin * 0.5), z = (rng() < 0.7 ? 1 : -1) * (0.45 + (0.3 - Math.abs(side) * 0.2));
      kit.ball(r, p.x + normals[i].x * side * 0.8 + (rng() - 0.5) * 0.2, p.y + normals[i].y * side * 0.8 + rng() * 0.15, z, IVY[Math.floor(rng() * 3)], 1, 0.8, 0.6, 0);
    }
  }
  g.add(kit.mesh());
  return g;
}
