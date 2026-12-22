// Building kit for the Quiet House's rooms: solid pieces are collected and merged into one mesh (one draw call per room),
// with a slight tone change from piece to piece so wood and stone never look like flat plastic.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeParts, m4, flatMat } from '../../engine/utils.js';

const shift = new THREE.Color();

export class Kit {
  constructor(rng, parts = [], base = new THREE.Matrix4()) { this.rng = rng; this.parts = parts; this.base = base; }

  // the same kit seen from a piece of furniture's own origin and heading
  at(x, y, z, ry = 0, s = 1) { return new Kit(this.rng, this.parts, this.base.clone().multiply(m4(x, y, z, 0, ry, 0, s))); }

  add(geo, color, matrix = m4(), vary = 0.05) {
    shift.set(color).multiplyScalar(1 + (this.rng() - 0.5) * 2 * vary);
    this.parts.push({ geo, color: shift.getHex(), matrix: this.base.clone().multiply(matrix) });
    return this;
  }

  // a box, its edges chamfered by r
  box(w, h, d, x, y, z, color, { rx = 0, ry = 0, rz = 0, r = 0.02, vary } = {}) {
    const k = Math.min(r, w / 2.1, h / 2.1, d / 2.1);
    return this.add(r ? new RoundedBoxGeometry(w, h, d, 1, k) : new THREE.BoxGeometry(w, h, d), color, m4(x, y, z, rx, ry, rz), vary);
  }

  // something stuffed: a cushion, an arm, a sack
  soft(w, h, d, x, y, z, color, o = {}) {
    const k = Math.min(w, h, d) * 0.46;
    return this.add(new RoundedBoxGeometry(w, h, d, 2, k), color, m4(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0), 0.03);
  }

  rod(r0, r1, h, x, y, z, color, { rx = 0, ry = 0, rz = 0, n = 7 } = {}) { return this.add(new THREE.CylinderGeometry(r1, r0, h, n), color, m4(x, y, z, rx, ry, rz)); }
  ball(r, x, y, z, color, sx = 1, sy = 1, sz = 1, detail = 1) { return this.add(new THREE.IcosahedronGeometry(r, detail), color, m4(x, y, z, 0, 0, 0, sx, sy, sz)); }
  ring(r, tube, x, y, z, color, { rx = 0, ry = 0, n = 16 } = {}) { return this.add(new THREE.TorusGeometry(r, tube, 5, n), color, m4(x, y, z, rx, ry, 0)); }

  // turned wood: profile = [[radius, height], ...]
  turned(profile, x, y, z, color, n = 9) { return this.add(new THREE.LatheGeometry(profile.map(([a, b]) => new THREE.Vector2(a, b)), n), color, m4(x, y, z)); }

  mesh() {
    const m = new THREE.Mesh(mergeParts(this.parts), flatMat({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }));
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}
