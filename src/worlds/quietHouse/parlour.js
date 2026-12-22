// The family parlour: a long, quiet evening kept indoors behind drawn curtains. It is built as it is while they sleep;
// what changes when they wake is said beside each thing (mood.js).
// x runs west (-) to east (+), z north (-, the hearth) to south (+, the door). Floor at y = 0.
import * as THREE from 'three';
import { mulberry32 } from '../../engine/noise.js';
import { m4, flatMat, softTexture } from '../../engine/utils.js';
import { Kit } from './kit.js';
import * as draw from './drawings.js';

const W = 12, D = 10, H = 6.2, X = W / 2, Z = D / 2;
const HEARTH = { w: 3.8, z: -Z + 1 };                 // chimney breast: its width and the z of its face
const WOOD = 0x68452f, DARK = 0x452a1e, PLANK = 0x86603f, STONE = 0x75675f, GOLD = 0xcf9d4a, CREAM = 0xeadbbb;
const TEAL = 0x3d7470, WINE = 0x7c3a42, OCHRE = 0xc98f3c, PLUM = 0x5a3a56;

const FIRE = 34;   // the hearth's strength; everything else is set against it
const glowMat = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });

export function buildParlour({ mood, shadowMap = 1024 }) {
  const rng = mulberry32(77), group = new THREE.Group(), kit = new Kit(rng);
  const colliders = [], animated = [];
  const solid = (x, z, hx, hz) => colliders.push({ type: 'box', x, z, hx, hz });
  const round = (x, z, r) => colliders.push({ x, z, r, low: true });   // all lower than the camera ever goes (cameraBox.y0)
  const add = (o) => { group.add(o); return o; };

  // ---------- shell ----------
  const nCol = 26, pw = W / nCol;
  for (let i = 0; i < nCol; i++) for (let z = -Z - rng() * 2.4; z < Z;) {
    const l = 2.2 + rng() * 1.6;
    kit.box(pw - 0.012, 0.1, l - 0.012, -X + pw * (i + 0.5), -0.05, z + l / 2, PLANK, { r: 0.012, vary: 0.17 });
    z += l;
  }
  kit.box(W, 0.02, D, 0, -0.1, 0, 0x2a1810, { r: 0 });

  // walls: papered above, panelled below. Each is built facing +z and turned into place.
  for (const [len, x, z, ry, gap] of [[W, 0, -Z, 0, HEARTH.w], [W, 0, Z, Math.PI, 2.0], [D, -X, 0, Math.PI / 2, 0], [D, X, 0, -Math.PI / 2, 0]]) {
    const wall = add(new THREE.Mesh(new THREE.PlaneGeometry(len, H), new THREE.MeshStandardMaterial({ map: draw.wallpaper([len / 1.5, H / 1.5]), roughness: 1 })));
    wall.position.set(x, H / 2, z); wall.rotation.y = ry; wall.receiveShadow = true;
    const k = kit.at(x, 0, z, ry);
    for (const side of gap ? [-1, 1] : [0]) {
      const l = gap ? (len - gap) / 2 : len, cx = side * (gap / 2 + l / 2);
      k.box(l, 1.5, 0.06, cx, 0.75, 0.03, WOOD);
      k.box(l, 0.24, 0.13, cx, 0.12, 0.065, DARK);
      k.box(l, 0.1, 0.17, cx, 1.53, 0.085, DARK);
      const n = Math.round(l / 1.0);
      for (let i = 0; i < n; i++) k.box(l / n - 0.22, 0.98, 0.07, cx - l / 2 + (i + 0.5) * l / n, 0.86, 0.06, WOOD, { r: 0.05, vary: 0.1 });
    }
    k.box(len, 0.22, 0.2, 0, H - 0.11, 0.1, DARK); k.box(len, 0.1, 0.1, 0, H - 0.27, 0.05, WOOD);
  }
  // corners behind the furniture that you could only get stuck in
  solid(-X + 0.4, -Z + 1.1, 0.4, 0.7); solid(X - 0.4, Z - 0.3, 0.6, 0.4); solid(-X + 0.2, Z - 0.8, 0.3, 0.9);
  // corner posts, ceiling boards, beams on carved braces
  for (const x of [-1, 1]) for (const z of [-1, 1]) kit.box(0.34, H, 0.34, x * (X - 0.1), H / 2, z * (Z - 0.1), DARK, { r: 0.05 });
  for (let i = 0; i < 20; i++) kit.box(W / 20 - 0.02, 0.08, D, -X + (i + 0.5) * W / 20, H + 0.04, 0, 0x55362a, { r: 0.01, vary: 0.14 });
  for (const z of [-3.1, 0, 3.1]) {
    kit.box(W, 0.36, 0.34, 0, H - 0.2, z, DARK, { r: 0.05 });
    for (const s of [-1, 1]) { kit.box(1.35, 0.2, 0.22, s * (X - 0.5), H - 0.78, z, DARK, { rz: s * 0.8, r: 0.04 }); kit.box(0.18, 1.3, 0.28, s * (X - 0.09), H - 1, z, DARK, { r: 0.04 }); }
  }

  // ---------- the hearth ----------
  const FZ = HEARTH.z, OW = 1.9, OH = 1.5;
  solid(0, -Z + 0.5, HEARTH.w / 2 + 0.05, 0.55);
  kit.box(HEARTH.w - 0.1, H - 2, 0.85, 0, 2 + (H - 2) / 2, -Z + 0.45, 0x7d6e66);
  for (const s of [-1, 1]) kit.box((HEARTH.w - OW) / 2 - 0.05, 2, 0.85, s * (OW / 2 + (HEARTH.w - OW) / 4), 1, -Z + 0.45, 0x7d6e66);
  kit.box(OW + 0.2, 0.5, 0.8, 0, OH + 0.3, -Z + 0.45, 0x7d6e66);
  kit.box(OW + 0.1, OH + 0.3, 0.1, 0, 0.85, -Z + 0.08, 0x2a1a18, { r: 0 });
  // faces of hewn stone, laid in courses round the opening
  const course = 0.42;
  for (let row = 0; row * course < H - 0.3; row++) {
    const y = row * course;
    for (let x = -HEARTH.w / 2; x < HEARTH.w / 2 - 0.02;) {
      let w = Math.min(0.42 + rng() * 0.5, HEARTH.w / 2 - x);
      if (HEARTH.w / 2 - x - w < 0.25) w = HEARTH.w / 2 - x;
      const inside = y < OH + 0.1;
      if (inside) { if (x < -OW / 2 && x + w > -OW / 2) w = -OW / 2 - x; if (x >= -OW / 2 - 0.01 && x < OW / 2) { x = OW / 2; continue; } }
      if (w > 0.04) kit.box(w - 0.025, course - 0.025, 0.2 + rng() * 0.08, x + w / 2, y + course / 2, FZ - 0.06, STONE, { r: 0.045, vary: 0.13, rz: (rng() - 0.5) * 0.015 });
      x += w;
    }
  }
  for (let i = 0; i < 7; i++) {   // the arch over the fire
    const a = (i / 6 - 0.5) * 1.5;
    kit.box(0.34, 0.5, 0.36, Math.sin(a) * 1.32, 0.62 + Math.cos(a) * 1.08, FZ + 0.02, i === 3 ? 0x9a887a : 0x84756a, { rz: -a, r: 0.05, vary: 0.08 });
  }
  kit.box(HEARTH.w + 0.5, 0.17, 0.62, 0, 2.16, FZ + 0.12, WOOD, { r: 0.04 });
  kit.box(HEARTH.w + 0.3, 0.1, 0.46, 0, 2.03, FZ + 0.1, DARK, { r: 0.03 });
  for (const s of [-1, 1]) kit.box(0.26, 0.42, 0.34, s * 1.62, 1.8, FZ + 0.16, DARK, { r: 0.06 });
  for (let i = 0; i < 5; i++) kit.box(0.85, 0.09, 0.95, -1.76 + i * 0.88, 0.02, FZ + 0.5, STONE, { r: 0.03, vary: 0.1 });

  // fire: irons, logs, flames, sparks
  for (const s of [-1, 1]) { kit.box(0.06, 0.5, 0.06, s * 0.6, 0.3, FZ - 0.16, 0x2b2526); kit.ball(0.07, s * 0.6, 0.6, FZ - 0.16, GOLD); }
  for (const [x, y, z, ry, l] of [[0, 0.17, -0.55, 0.06, 1.35], [0.08, 0.17, -0.32, -0.08, 1.25], [-0.04, 0.38, -0.44, 0.24, 1.15]]) kit.rod(0.12, 0.11, l, x, y, FZ + z, 0x3a211a, { rz: Math.PI / 2, ry });
  const flameGeo = new THREE.ConeGeometry(0.15, 1, 5); flameGeo.translate(0, 0.5, 0);
  const flames = [], flameMats = [glowMat(0xe2551c), glowMat(0xff9a2e), glowMat(0xffdf86)];
  [0xb02414, 0xdc5a1c, 0xf0a040].forEach((c, i) => mood.tint(flameMats[i].color, c));
  for (const [mat, n, h, w] of [[flameMats[0], 7, 0.72, 1.25], [flameMats[1], 6, 0.52, 0.95], [flameMats[2], 4, 0.33, 0.7]]) for (let i = 0; i < n; i++) {
    const f = add(new THREE.Mesh(flameGeo, mat));
    f.position.set((i / (n - 1) - 0.5) * 1.0 * w + (rng() - 0.5) * 0.1, 0.24, FZ - 0.42 + (rng() - 0.5) * 0.2 + (0.72 - h) * 0.35);
    flames.push({ f, h: h * (1.15 - Math.abs(f.position.x) * 0.9), w: 0.7 + rng() * 0.5, p: rng() * 9 });
  }
  add(new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.07, 0.4), glowMat(0xd8420f))).position.set(0, 0.09, FZ - 0.42);
  const halo = (x, y, z, s, color, opacity) => {
    const h = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending })));
    h.position.set(x, y, z); h.scale.setScalar(s); return h;
  };
  const fireHalo = halo(0, 0.75, FZ + 0.1, 3.4, 0xff6a20, 0.34);
  const sparkGeo = new THREE.BufferGeometry(), sparks = Array.from({ length: 14 }, () => ({ t: rng() * 3, x: 0, s: 1 }));
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sparks.length * 3), 3));
  add(new THREE.Points(sparkGeo, new THREE.PointsMaterial({ color: 0xffb14a, size: 0.05, map: softTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))).frustumCulled = false;

  const fire = add(new THREE.PointLight(0xffa15e, FIRE, 18, 1.15));
  mood.tint(fire.color, 0xff8a4c); mood.tint(fireHalo.material.color, 0xe04416);
  fire.position.set(0, 1.05, FZ + 0.85); fire.castShadow = true; fire.shadow.mapSize.set(shadowMap, shadowMap);
  fire.shadow.bias = -0.004; fire.shadow.normalBias = 0.04; fire.shadow.radius = 5; fire.shadow.camera.near = 0.15;
  animated.push((dt, t) => {
    const k = 1 + Math.sin(t * 7.3) * 0.045 + Math.sin(t * 12.7 + 1) * 0.035 + Math.sin(t * 3.1) * 0.05;
    fire.intensity = mood.light(FIRE, FIRE * 0.6) * k; fireHalo.material.opacity = mood.light(0.34, 0.3) * k;
    const low = mood.mix(1, 0.72);
    fire.position.x = Math.sin(t * 5.1) * 0.035;
    for (const { f, h, w, p } of flames) { f.scale.set(w, h * low * (0.85 + Math.sin(t * 8 + p) * 0.16 + Math.sin(t * 13 + p * 3) * 0.1), w); f.rotation.set(Math.sin(t * 4 + p) * 0.08, t * 0.6 + p, Math.sin(t * 5 + p * 2) * 0.13); }
    const a = sparkGeo.attributes.position;
    sparks.forEach((s, i) => { s.t += dt; if (s.t > 2.6) { s.t = -Math.random() * 3; s.x = (Math.random() - 0.5) * 0.9; } const u = Math.max(0, s.t); a.setXYZ(i, s.x + Math.sin(u * 5 + i) * 0.07, s.t < 0 ? -1 : 0.3 + u * 0.55, FZ - 0.35 + u * 0.03); });
    a.needsUpdate = true;
  });

  // ---------- pictures ----------
  // a painting facing +z in its own space; ry turns it to its wall
  // paint(awake) draws it: the second one lies over the first and comes through as they wake
  const picture = (paint, w, h, x, y, z, ry, { frame = 0.13, color = GOLD, tilt = 0, glow = 0.16 } = {}) => {
    const canvas = (awake) => {
      const map = paint(awake), off = awake ? 0.064 : 0.06;
      const c = add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.9, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: glow, transparent: awake })));
      c.position.set(x + Math.sin(ry) * off, y, z + Math.cos(ry) * off); c.rotation.set(0, ry, tilt, 'YXZ');
      return c;
    };
    const p = canvas(false), over = canvas(true);
    mood.follow((k) => { over.material.opacity = k; over.visible = k > 0; });
    if (!frame) return p;
    const k = new Kit(rng, kit.parts, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), p.quaternion, new THREE.Vector3(1, 1, 1)));
    for (const s of [-1, 1]) {
      k.box(w + frame * 2, frame, 0.12, 0, s * (h + frame) / 2, 0.05, color, { r: 0.035 }); k.box(frame, h + frame, 0.12, s * (w + frame) / 2, 0, 0.05, color, { r: 0.035 });
      if (frame > 0.1) for (const q of [-1, 1]) k.ball(frame * 0.75, s * (w + frame) / 2, q * (h + frame) / 2, 0.07, color, 1, 1, 0.6);
    }
    return p;
  };
  picture(draw.familyPortrait, 2.6, 1.95, 0, 3.62, FZ + 0.06, 0, { frame: 0.18, glow: 0.42 });
  picture(draw.moonPicnic, 1.75, 1.17, 3.4, 2.9, Z, Math.PI);
  picture(draw.grandpaFishing, 0.95, 1.19, X, 2.95, -2.7, -Math.PI / 2, { tilt: 0.025, color: 0x7a5232 });
  picture(draw.boysDrawing, 0.72, 0.54, -4.75, 2.0, Z - 0.02, Math.PI, { frame: 0, tilt: -0.07, glow: 0.12 });

  // ---------- furniture ----------
  const shade = new THREE.MeshBasicMaterial({ map: softTexture(), color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false });
  // the soft dark a thing leaves where it meets the floor
  const ground = (x, z, w, d, ry = 0, y = 0.012) => { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(w, d), shade)); m.rotation.set(-Math.PI / 2, 0, ry); m.position.set(x, y, z); m.renderOrder = 1; };

  const rugMesh = add(new THREE.Mesh(new THREE.BoxGeometry(6, 0.03, 4.5), [0, 1, 2, 3, 4, 5].map((i) => (i === 2 ? new THREE.MeshStandardMaterial({ map: draw.rug(), roughness: 1 }) : flatMat({ color: 0x53222c })))));
  rugMesh.position.set(0, 0.015, -0.55); rugMesh.receiveShadow = true;
  for (const s of [-1, 1]) for (let i = 0; i < 38; i++) kit.box(0.045, 0.012, 0.17, s * 3.08, 0.01, -2.74 + i * 0.1185, CREAM, { ry: Math.PI / 2 + (rng() - 0.5) * 0.4, r: 0 });

  // a wing chair, facing +z in its own space
  const wingChair = (x, z, ry, color, trim = DARK, s = 1.1) => {
    const k = kit.at(x, 0, z, ry, s);
    ground(x, z, 2.3 * s, 2.2 * s, ry, 0.034); round(x, z, 0.62 * s);
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.turned([[0.03, 0], [0.055, 0.06], [0.035, 0.12], [0.06, 0.24]], a * 0.42, 0, b * 0.36, trim, 7);
    k.box(1.02, 0.24, 0.92, 0, 0.34, 0, color, { r: 0.05 });
    k.soft(0.8, 0.22, 0.86, 0, 0.53, 0.06, color);
    k.soft(0.94, 1.12, 0.26, 0, 0.98, -0.38, color, { rx: -0.14 });
    k.soft(0.6, 0.72, 0.16, 0, 0.98, -0.26, color, { rx: -0.14 });
    for (const a of [-1, 1]) {
      k.soft(0.22, 0.44, 0.9, a * 0.47, 0.6, 0.02, color);
      k.soft(0.27, 0.2, 0.94, a * 0.48, 0.82, 0.03, color);
      k.soft(0.16, 0.66, 0.46, a * 0.46, 1.2, -0.27, color, { rx: -0.14, ry: a * 0.22 });
      k.rod(0.075, 0.075, 0.03, a * 0.48, 0.82, 0.5, trim, { rx: Math.PI / 2, n: 8 });
    }
    return k;
  };
  // mum's and dad's, either side of the fire
  const mum = wingChair(-2.35, -1.35, 1.05, TEAL);
  mum.soft(0.46, 0.44, 0.18, 0.12, 0.84, -0.12, OCHRE, { rx: -0.35, rz: 0.2 });
  const dad = wingChair(2.35, -1.35, -1.05, WINE);
  dad.box(0.3, 0.05, 0.4, 0.02, 0.67, 0.12, 0x35506b, { ry: 0.3 }); dad.box(0.28, 0.02, 0.38, 0.02, 0.705, 0.12, CREAM, { ry: 0.3 }); dad.box(0.3, 0.03, 0.4, 0.02, 0.73, 0.12, 0x35506b, { ry: 0.3 });   // the book he fell asleep on

  // grandpa's: the oldest, the closest to the lamp
  const gp = wingChair(4.5, -3.2, -0.75, 0x7d7a52, 0x3a241a, 1.18);
  const patch = [0xa63c36, 0xd9a441, 0x3d7470, 0xeadbbb, 0x6d5378];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) {   // a patchwork blanket thrown over one arm
    const [y, x, rz] = j < 3 ? [0.38 + j * 0.2, -0.655, Math.PI / 2] : j < 5 ? [0.945, -0.57 + (j - 3) * 0.19, 0] : [0.85 - (j - 5) * 0.16, -0.31, Math.PI / 2];
    gp.box(0.2, 0.035, 0.2, x, y, -0.2 + i * 0.2, patch[(i * 2 + j * 3) % 5], { rz, r: 0.012 });
  }
  // his knitting: a scarf still on the needles, and the ball that rolled away
  for (let i = 0; i < 6; i++) gp.box(0.34, 0.035, 0.1, 0.1, 0.66 - (i > 3 ? (i - 3) * 0.09 : 0), 0.1 + Math.min(i, 4) * 0.1, i % 2 ? 0xd9a441 : 0xa63c36, { r: 0.012, rx: i > 3 ? 1.3 : 0 });
  for (const s of [-1, 1]) { gp.rod(0.011, 0.011, 0.5, 0.1 + s * 0.05, 0.74, 0.06, CREAM, { rz: Math.PI / 2 + s * 0.35, n: 5 }); gp.ball(0.026, 0.1 + s * 0.05 - 0.235, 0.74 + 0.085 * s, 0.06, DARK); }
  kit.ball(0.13, 3.05, 0.13, -2.45, 0xa63c36); kit.ring(0.115, 0.02, 3.05, 0.13, -2.45, 0xc4574c, { rx: 0.6, ry: 0.4 }); kit.ring(0.115, 0.02, 3.05, 0.13, -2.45, 0xc4574c, { rx: 1.8, ry: 0.9 });
  const yarn = new THREE.CatmullRomCurve3([[3.12, 0.04, -2.5], [3.4, 0.04, -2.2], [3.65, 0.04, -2.45], [3.9, 0.1, -2.55], [4.05, 0.62, -2.75]].map((p) => new THREE.Vector3(...p)));
  kit.add(new THREE.TubeGeometry(yarn, 20, 0.014, 4), 0xa63c36);
  // slippers, left exactly where he steps into them: gone when he's up
  const slippers = new Kit(rng);
  for (const s of [-1, 1]) { const k = slippers.at(3.72 + s * 0.13, 0, -1.92 + s * 0.12, -0.75 + s * 0.1); k.soft(0.17, 0.07, 0.4, 0, 0.04, 0, 0x6d3f2c); k.soft(0.19, 0.14, 0.22, 0, 0.09, 0.1, 0x9a4a3a); k.ball(0.045, 0, 0.17, 0.13, CREAM); }
  mood.either(add(slippers.mesh()), null);

  // the game they left halfway, and the boys' cushions
  const T = { x: 0, z: -0.5 }, tb = kit.at(T.x, 0, T.z);
  round(T.x, T.z, 0.72); ground(T.x, T.z, 2.3, 2.3, 0, 0.034);
  tb.turned([[0.34, 0], [0.3, 0.05], [0.12, 0.1], [0.09, 0.22], [0.14, 0.32], [0.3, 0.42]], 0, 0.03, 0, DARK, 10);
  tb.rod(0.78, 0.78, 0.07, 0, 0.48, 0, WOOD, { n: 18 }); tb.rod(0.72, 0.72, 0.02, 0, 0.52, 0, 0x80502f, { n: 18 });
  const bd = tb.at(-0.06, 0.54, 0.04, 0.22);
  bd.box(0.76, 0.04, 0.76, 0, 0, 0, DARK);
  for (let i = 0; i < 64; i++) bd.box(0.084, 0.012, 0.084, ((i % 8) - 3.5) * 0.085, 0.024, (Math.floor(i / 8) - 3.5) * 0.085, (i + Math.floor(i / 8)) % 2 ? 0x5a3426 : CREAM, { r: 0, vary: 0.02 });
  const piece = (on, c, r, big, col) => { const k = on.at((c - 3.5) * 0.085, 0.03, (r - 3.5) * 0.085); k.turned([[0.03, 0], [0.028, 0.02], [0.013, 0.04], [0.012, big ? 0.1 : 0.06], [0.024, big ? 0.115 : 0.07], [0, big ? 0.13 : 0.075]], 0, 0, 0, col, 6); k.ball(big ? 0.022 : 0.02, 0, big ? 0.145 : 0.085, 0, col, 1, 1, 1, 0); };
  const game = new Kit(rng, [], bd.base);
  for (const [c, r, b] of [[0, 7, 1], [4, 7, 1], [6, 6, 0], [5, 6, 0], [0, 5, 0], [3, 4, 0], [2, 4, 1], [5, 5, 1]]) piece(game, c, r, b, 0xf3e6c8);
  for (const [c, r, b] of [[1, 0, 1], [4, 0, 1], [6, 1, 0], [5, 2, 0], [0, 1, 0], [3, 3, 0], [6, 3, 1]]) piece(game, c, r, b, 0x8c2f36);
  // awake, someone has played on: red has closed in, and the pale king is down
  const later = new Kit(mulberry32(9), [], bd.base);
  for (const [c, r, b] of [[0, 7, 1], [6, 6, 0], [0, 5, 0], [2, 4, 1]]) piece(later, c, r, b, 0xf3e6c8);
  for (const [c, r, b] of [[4, 5, 1], [3, 6, 1], [6, 1, 0], [5, 2, 0], [0, 1, 0], [5, 6, 1]]) piece(later, c, r, b, 0x8c2f36);
  for (let i = 0; i < 4; i++) piece(later, 8.6, 1.4 + i * 1.1, i % 2, 0xf3e6c8);   // the ones it took, stood in a row
  const fallen = later.at(0.02, 0.055, 0.29); fallen.rod(0.028, 0.016, 0.13, 0, 0, 0, 0xf3e6c8, { rz: Math.PI / 2, n: 6 }); fallen.ball(0.022, -0.08, 0, 0, 0xf3e6c8);
  mood.either(add(game.mesh()), add(later.mesh()));
  const mug = (k, x, z, col, drink) => { k.rod(0.055, 0.062, 0.13, x, 0.6, z, col, { n: 9 }); k.ring(0.04, 0.012, x + 0.075, 0.6, z, col, { n: 8 }); k.rod(0.05, 0.05, 0.01, x, 0.662, z, drink, { n: 9 }); };
  mug(tb, 0.52, 0.2, 0x5f8a86, 0x8e1f28); mug(tb, -0.5, -0.32, 0xd9a441, 0x8e1f28);
  tb.rod(0.1, 0.15, 0.03, 0.42, 0.55, -0.36, CREAM, { n: 12 }); for (const [x, z] of [[0.4, -0.4], [0.46, -0.33], [0.38, -0.31]]) tb.rod(0.045, 0.045, 0.02, x, 0.575, z, 0xb87a3e, { n: 8, rx: 0.2 });
  for (const [x, z, c, r] of [[-0.75, 0.75, OCHRE, 0.2], [0.8, 0.85, PLUM, -0.3]]) { kit.soft(0.72, 0.3, 0.72, x, 0.18, z, c, { ry: r }); kit.ball(0.045, x, 0.33, z, CREAM, 1, 0.6, 1); round(x, z, 0.4); ground(x, z, 1.2, 1.2, 0, 0.034); }

  // the cat, who isn't a vampire and doesn't care
  const cat = new Kit(rng);
  cat.ball(0.3, 0, 0.14, 0, 0x2b2430, 1.15, 0.62, 0.95); cat.ball(0.145, 0.25, 0.16, 0.16, 0x322a38, 1, 0.85, 1);
  for (const s of [-1, 1]) cat.add(new THREE.ConeGeometry(0.05, 0.1, 4), 0x2b2430, m4(0.27 + s * 0.06, 0.3, 0.16 - s * 0.06, 0, 0.6, 0));
  cat.add(new THREE.TorusGeometry(0.31, 0.055, 5, 14, 3.6), 0x322a38, m4(0, 0.07, 0.02, Math.PI / 2, 0, -0.6)); cat.ring(0.12, 0.018, 0.2, 0.15, 0.1, OCHRE, { ry: 0.9 });
  const catMesh = add(cat.mesh()); catMesh.position.set(-0.75, 0.03, -2.35); catMesh.rotation.y = 0.5; round(-0.75, -2.35, 0.34); ground(-0.75, -2.35, 1, 0.9, 0, 0.034);
  animated.push((dt, t) => catMesh.scale.set(1, 1 + Math.sin(t * 1.5) * 0.035, 1));

  // ---------- west: the library ----------
  const L = 4.6, BZ = -0.9, BH = 4.1, lib = kit.at(-X, 0, BZ, Math.PI / 2);   // its own x runs along the wall
  solid(-X + 0.3, BZ, 0.3, L / 2 + 0.05); ground(-X + 0.6, BZ, 1.4, L + 0.6);
  lib.box(L, BH, 0.06, 0, BH / 2, 0.08, 0x38211a);
  lib.box(L + 0.2, 0.3, 0.6, 0, 0.15, 0.3, DARK); lib.box(L + 0.26, 0.16, 0.66, 0, BH + 0.05, 0.32, DARK, { r: 0.05 }); lib.box(L + 0.12, 0.2, 0.56, 0, BH - 0.1, 0.28, WOOD);
  const BAYS = 3, bw = L / BAYS, SH = [0.3, 0.98, 1.6, 2.22, 2.82, 3.4];
  for (let b = 0; b <= BAYS; b++) lib.box(0.12, BH, 0.54, -L / 2 + b * bw, BH / 2, 0.27, WOOD, { r: 0.03 });
  const books = [0x7d2f35, 0x2f5a58, 0xb07a35, 0x4a3a5c, 0x5e6b45, 0x8a4a30, 0x34486a, 0xcbb68c];
  for (let b = 0; b < BAYS; b++) SH.forEach((y, s) => {
    lib.box(bw - 0.1, 0.06, 0.5, -L / 2 + (b + 0.5) * bw, y, 0.27, WOOD);
    const x1 = -L / 2 + (b + 1) * bw - 0.09, top = (SH[s + 1] ?? BH - 0.2) - y - 0.1;
    let x = -L / 2 + b * bw + 0.09;
    const gap = [[0, 2], [1, 3], [2, 1], [1, 1], [2, 4]].findIndex(([p, q]) => p === b && q === s);
    if (gap >= 0) {   // a thing they cared about, among the books
      const k = lib.at(x + 0.24, y + 0.03, 0.32);
      if (gap === 0) { k.turned([[0.12, 0], [0.1, 0.03], [0.025, 0.06], [0.02, 0.12]], 0, 0, 0, GOLD); k.ball(0.15, 0, 0.27, 0, 0x5f8a86); k.ring(0.17, 0.012, 0, 0.27, 0, GOLD, { ry: 0.5 }); }
      if (gap === 1) { k.soft(0.2, 0.24, 0.17, 0, 0.12, 0, 0xa8703f); k.ball(0.1, 0, 0.31, 0, 0xa8703f); for (const e of [-1, 1]) k.ball(0.04, e * 0.08, 0.39, 0, 0x8a5830); }
      if (gap === 2) { k.box(0.3, 0.07, 0.2, 0, 0.09, 0, 0x7a4b30); k.rod(0.008, 0.008, 0.34, 0, 0.28, 0, DARK, { n: 4 }); k.box(0.2, 0.2, 0.012, 0.02, 0.29, 0.01, CREAM, { r: 0, ry: 0.2 }); }
      if (gap === 3) { k.rod(0.08, 0.09, 0.24, 0, 0.12, 0, 0x8fb0a4, { n: 9 }); k.rod(0.095, 0.07, 0.05, 0, 0.265, 0, DARK, { n: 9 }); }
      if (gap === 4) { k.turned([[0.09, 0], [0.05, 0.03], [0.04, 0.1], [0.11, 0.2], [0.12, 0.3], [0.06, 0.36]], 0, 0, 0, 0xa63c36); }
      x += 0.48;
    }
    let lean = rng() < 0.45 ? x1 - 0.25 - rng() * 0.5 : 99;
    while (x < x1 - 0.05) {
      const w = Math.min(0.055 + rng() * 0.075, x1 - x), h = Math.min(top, 0.32 + rng() * 0.2), d = 0.26 + rng() * 0.09, c = books[Math.floor(rng() * books.length)];
      if (x > lean) { lib.box(w, h, d, x + 0.1, y + 0.025 + h / 2, 0.3, c, { rz: 0.24, r: 0, vary: 0.14 }); break; }
      lib.box(w - 0.006, h, d, x + w / 2, y + 0.03 + h / 2, 0.34 - d * 0.15, c, { r: 0, vary: 0.16 });
      if (rng() < 0.4) lib.box(w - 0.002, 0.025, d + 0.006, x + w / 2, y + 0.03 + h * 0.78, 0.34 - d * 0.15, GOLD, { r: 0 });
      x += w;
    }
  });
  // the ladder on its rail
  lib.rod(0.025, 0.025, L, 0, 3.32, 0.62, GOLD, { rz: Math.PI / 2 });
  const lad = lib.at(1.1, 0, 0);
  for (const s of [-1, 1]) lad.box(0.07, 3.5, 0.09, s * 0.25, 1.7, 0.83, 0x80502f, { rx: -0.12 });
  for (let i = 0; i < 9; i++) lad.box(0.5, 0.045, 0.1, 0, 0.3 + i * 0.36, 1.0 - i * 0.0434, 0x80502f);
  solid(-X + 0.9, BZ - 1.1, 0.22, 0.34);

  // ---------- east: the window nobody opens, the clock ----------
  const WZ = 0.75, WH = 3.3, WY = 1.25;
  const win = kit.at(X, 0, WZ, -Math.PI / 2);
  const gapLight = add(new THREE.Mesh(new THREE.PlaneGeometry(0.16, WH), glowMat(0xffe0a0)));
  gapLight.position.set(X - 0.1, WY + WH / 2, WZ); gapLight.rotation.y = -Math.PI / 2;
  win.box(2.1, 0.14, 0.2, 0, WY - 0.12, 0.1, DARK, { r: 0.04 }); for (const s of [-1, 1]) win.box(0.16, WH + 0.2, 0.2, s * 0.92, WY + WH / 2, 0.1, DARK, { r: 0.04 });
  win.rod(0.045, 0.045, 2.7, 0, WY + WH + 0.24, 0.36, GOLD, { rz: Math.PI / 2 }); for (const s of [-1, 1]) win.ball(0.1, s * 1.38, WY + WH + 0.24, 0.36, GOLD);
  for (const s of [-1, 1]) {   // heavy cloth, not quite meeting in the middle
    const g = new THREE.PlaneGeometry(1.2, WH + 1.35, 22, 7), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), v = 0.5 - p.getY(i) / (WH + 1.35);
      p.setZ(i, Math.sin(x * 21 + s) * (0.055 + v * 0.04) + Math.sin(x * 9 + v * 2) * 0.03);
      p.setX(i, x * (0.93 + v * 0.07) + (s * x < -0.5 ? s * 0.035 * Math.sin(v * 6) : 0));
    }
    win.add(g, 0x743450, m4(s * 0.645, (WH + 1.35) / 2 + 0.05, 0.4));
    for (let i = 0; i < 7; i++) win.ring(0.062, 0.014, s * (0.12 + i * 0.17), WY + WH + 0.2, 0.36, GOLD, { ry: Math.PI / 2, n: 8 });
  }
  ground(X - 0.3, WZ, 1, 3);
  // the one blade of afternoon that gets in: a thin sheet of light from the gap down to the floor, and its dust.
  // Awake, it's the moon's
  const beam = new THREE.BufferGeometry(), sheets = [], tint = [];
  const top = [X - 0.38, WY + WH - 0.1], low = [X - 0.38, WY], fall = 0.72, drift = 0.24;
  const foot = ([x, y]) => [x - y / fall, 0.04, WZ + (y / fall) * drift];
  for (const o of [-1, 0, 1]) {
    const [a, b, c, d] = [[...top, WZ], [...low, WZ], foot(low), foot(top)].map(([x, y, z], i) => [x, y, z + o * (i > 1 ? 0.075 : 0.02)]);
    for (const [v, k] of [[a, 0.012], [b, 0.05], [c, 0.03], [a, 0.012], [c, 0.03], [d, 0]]) { sheets.push(...v); tint.push(k, k, k); }
  }
  const [f0, f1] = [foot(low), foot(top)];   // where it lands
  for (const [v, k] of [[[f0[0], 0.045, f0[2] - 0.05], 0.5], [[f0[0], 0.045, f0[2] + 0.05], 0.5], [[f1[0], 0.045, f1[2] + 0.13], 0], [[f0[0], 0.045, f0[2] - 0.05], 0.5], [[f1[0], 0.045, f1[2] + 0.13], 0], [[f1[0], 0.045, f1[2] - 0.13], 0]]) { sheets.push(...v); tint.push(k, k, k); }
  beam.setAttribute('position', new THREE.Float32BufferAttribute(sheets, 3)); beam.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffc870, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  add(new THREE.Mesh(beam, beamMat)).renderOrder = 2;
  const motes = 46, dustGeo = new THREE.BufferGeometry(), seeds = Array.from({ length: motes }, () => [rng(), rng(), rng() * 9]);
  dustGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(motes * 3), 3));
  const dustMat = new THREE.PointsMaterial({ color: 0xffd79a, size: 0.045, map: softTexture(), transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending });
  add(new THREE.Points(dustGeo, dustMat));
  for (const m of [gapLight.material, beamMat, dustMat]) mood.tint(m.color, 0x86a8ff);
  animated.push((dt, t) => {
    const p = dustGeo.attributes.position;
    seeds.forEach(([u, v, s], i) => {
      const y0 = WY + v * WH, r = (((u + t * 0.006) % 1) * y0) / fall;
      p.setXYZ(i, top[0] - r, y0 - r * fall + Math.sin(t * 0.3 + s) * 0.05, WZ + r * drift + Math.sin(t * 0.4 + s * 2) * 0.07);
    });
    p.needsUpdate = true;
  });

  // the tall clock
  const ck = kit.at(X, 0, 3.55, -Math.PI / 2);
  solid(X - 0.3, 3.55, 0.3, 0.45); ground(X - 0.4, 3.55, 1.3, 1.5);
  ck.box(0.86, 0.6, 0.56, 0, 0.3, 0.3, DARK, { r: 0.04 }); ck.box(0.66, 1.4, 0.44, 0, 1.28, 0.26, WOOD, { r: 0.04 }); ck.box(0.84, 0.86, 0.54, 0, 2.38, 0.29, DARK, { r: 0.05 });
  ck.add(new THREE.CylinderGeometry(0.42, 0.42, 0.5, 14, 1, false, -Math.PI / 2, Math.PI), DARK, m4(0, 2.8, 0.29, -Math.PI / 2, 0, 0)); ck.ball(0.09, 0, 3.27, 0.3, GOLD);
  ck.box(0.42, 1.14, 0.03, 0, 1.28, 0.475, 0x1d1210, { r: 0.01 });
  ck.rod(0.33, 0.33, 0.04, 0, 2.42, 0.57, GOLD, { rx: Math.PI / 2, n: 20 }); ck.rod(0.29, 0.29, 0.05, 0, 2.42, 0.575, 0xf6e8c4, { rx: Math.PI / 2, n: 20 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ck.box(0.022, 0.06, 0.012, Math.sin(a) * 0.235, 2.42 + Math.cos(a) * 0.235, 0.604, DARK, { rz: -a, r: 0 }); }
  ck.box(0.03, 0.17, 0.014, 0.045, 2.485, 0.608, DARK, { rz: -0.6, r: 0 }); ck.box(0.022, 0.23, 0.014, -0.075, 2.5, 0.612, DARK, { rz: 0.75, r: 0 });
  const pend = new Kit(rng); pend.rod(0.012, 0.012, 0.8, 0, -0.4, 0, GOLD, { n: 5 }); pend.rod(0.105, 0.105, 0.03, 0, -0.82, 0, GOLD, { rx: Math.PI / 2, n: 14 });
  const swing = add(pend.mesh()); swing.position.set(X - 0.51, 1.82, 3.55); swing.rotation.order = 'YXZ'; swing.rotation.y = -Math.PI / 2;
  // `swings` counts them, and the sound ticks by it: one a second, one every two once they are awake
  const clock = { x: X - 0.3, z: 3.55, swings: 0 };
  animated.push((dt) => { clock.swings += dt * mood.mix(1, 0.5); swing.rotation.z = Math.sin(clock.swings * Math.PI) * 0.12; });

  // ---------- south: door, mirror, sideboard, the boys' corner ----------
  const door = kit.at(0, 0, Z, Math.PI);
  door.box(1.66, 2.9, 0.12, 0, 1.45, 0.06, 0x5c3524);
  for (let i = 0; i < 5; i++) door.box(0.31, 2.86, 0.06, -0.66 + i * 0.33, 1.44, 0.13, 0x75472f, { r: 0.03, vary: 0.12 });
  for (const y of [0.55, 2.25]) { door.box(1.5, 0.11, 0.04, 0, y, 0.175, 0x2f282a); for (let i = 0; i < 5; i++) door.ball(0.035, -0.6 + i * 0.3, y, 0.2, 0x4a4042, 1, 1, 1, 0); }
  door.ring(0.1, 0.02, 0.55, 1.3, 0.2, GOLD); door.box(0.09, 0.2, 0.03, 0.55, 1.38, 0.17, 0x2f282a);
  for (const s of [-1, 1]) { door.box(0.34, 3.05, 0.26, s * 1.0, 1.52, 0.13, DARK, { r: 0.04 }); door.box(0.4, 0.3, 0.32, s * 1.0, 0.15, 0.15, DARK, { r: 0.04 }); }
  door.box(2.56, 0.3, 0.32, 0, 3.12, 0.16, DARK, { r: 0.05 }); door.box(2.2, 0.16, 0.22, 0, 3.35, 0.12, WOOD, { r: 0.05 });
  const marks = add(new THREE.Mesh(new THREE.PlaneGeometry(0.29, 1.74), new THREE.MeshStandardMaterial({ map: draw.heightMarks(), roughness: 1 })));
  marks.position.set(1.0, 1.32, Z - 0.268); marks.rotation.y = Math.PI;
  kit.soft(1.5, 0.05, 0.8, 0, 0.02, Z - 0.75, 0x6f7a52);

  // a mirror this family has no use for, under a sheet
  const mir = kit.at(-2.75, 0, Z, Math.PI);
  mir.box(1.15, 2.3, 0.1, 0, 1.4, 0.3, GOLD, { rx: -0.07, r: 0.04 }); mir.ball(0.16, 0, 2.62, 0.22, GOLD, 1.5, 1, 0.6); mir.box(0.95, 2.05, 0.02, 0, 1.4, 0.36, 0x8fa9ae, { rx: -0.07, r: 0 });
  for (const s of [-1, 1]) mir.box(0.1, 0.5, 0.5, s * 0.5, 0.2, 0.35, DARK, { r: 0.03 });
  const sheet = new THREE.PlaneGeometry(1.42, 1.95, 16, 12), sp = sheet.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), v = 0.5 - sp.getY(i) / 1.95;
    sp.setZ(i, 0.05 + Math.sin(x * 9 + v * 2) * 0.05 * v + Math.sin(x * 17) * 0.02 * v - Math.pow(Math.abs(x) / 0.71, 6) * 0.12);
    sp.setY(i, sp.getY(i) - v * (x * 0.26 + Math.cos(x * 5) * 0.07));
  }
  mir.add(sheet, 0xd8cdb8, m4(0, 1.68, 0.4, -0.07, 0, 0)); mir.soft(1.36, 0.1, 0.3, 0, 2.62, 0.27, 0xd8cdb8);
  solid(-2.75, Z - 0.3, 0.65, 0.35); ground(-2.75, Z - 0.35, 1.9, 1.2);

  // sideboard: lamp, music box, three small photographs
  const sb = kit.at(3.4, 0, Z, Math.PI);
  solid(3.4, Z - 0.32, 1.25, 0.34); ground(3.4, Z - 0.4, 3.1, 1.4);
  sb.box(2.4, 0.74, 0.54, 0, 0.55, 0.32, WOOD, { r: 0.04 }); sb.box(2.54, 0.08, 0.64, 0, 0.96, 0.33, DARK, { r: 0.03 });
  for (const s of [-1, 1]) for (const q of [0.12, 0.54]) sb.rod(0.03, 0.05, 0.2, s * 1.08, 0.1, q, DARK);
  for (const i of [-1, 0, 1]) { sb.box(0.7, 0.22, 0.05, i * 0.77, 0.77, 0.595, 0x80502f, { r: 0.03 }); sb.ball(0.03, i * 0.77, 0.77, 0.64, GOLD); sb.box(0.7, 0.36, 0.05, i * 0.77, 0.43, 0.595, 0x80502f, { r: 0.03 }); }
  const musicBox = { x: 3.4, y: 1.0, z: Z - 0.36 };
  sb.box(0.42, 0.18, 0.3, 0, 1.09, 0.36, WINE, { r: 0.02 }); sb.box(0.42, 0.3, 0.03, 0, 1.32, 0.2, WINE, { rx: -0.2 }); sb.box(0.34, 0.22, 0.02, 0, 1.32, 0.22, OCHRE, { rx: -0.2 });
  const dancer = new Kit(rng); dancer.rod(0.06, 0.012, 0.13, 0, 0.075, 0, CREAM); dancer.ball(0.028, 0, 0.17, 0, 0xecdfd2); dancer.rod(0.07, 0.07, 0.01, 0, 0.005, 0, GOLD);
  for (const s of [-1, 1]) dancer.box(0.075, 0.05, 0.008, s * 0.045, 0.13, -0.015, 0x3a2c3e, { rz: s * 0.5, r: 0 });   // with little bat wings
  const twirl = add(dancer.mesh()); twirl.position.set(3.4, 1.18, Z - 0.38); animated.push((dt) => { twirl.rotation.y += dt * mood.mix(0.9, 0.55); });   // awake, she slows down with the tune
  for (const [x, w, h, c] of [[-0.42, 0.2, 0.26, GOLD], [-0.68, 0.26, 0.2, 0x7a5232]]) { sb.box(w, h, 0.03, x, 1.0 + h / 2, 0.34, c, { rx: -0.16 }); sb.box(w - 0.06, h - 0.06, 0.01, x, 1.0 + h / 2, 0.358, 0xd8c6a0, { rx: -0.16, r: 0 }); sb.ball(0.035, x, 1.02 + h / 2, 0.36, 0x4a3a3a, 1, 1.2, 0.3, 0); }

  // the boys' corner: a toy chest of the shape they know best, a horse, a castle of blocks
  const chest = kit.at(-4.75, 0, Z - 0.62, Math.PI);
  const six = (s) => { const o = new THREE.Shape(); [[-0.3, 0.85], [0.3, 0.85], [0.44, 0.4], [0.27, -0.85], [-0.27, -0.85], [-0.44, 0.4]].forEach(([x, y], i) => (i ? o.lineTo(x * s, y * s) : o.moveTo(x * s, y * s))); return o; };
  const slab = (s, h, bevel = 0.02) => new THREE.ExtrudeGeometry(six(s), { depth: h, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 });
  chest.add(slab(0.98, 0.46), 0x4a6f8a, m4(0, 0.05, 0, -Math.PI / 2, 0, Math.PI / 2)); chest.add(slab(0.9, 0.03), 0x2a2024, m4(0, 0.5, 0, -Math.PI / 2, 0, Math.PI / 2));
  chest.add(slab(1.02, 0.05), 0x5a83a0, m4(0.05, 0.9, -0.42, -0.35, 0, Math.PI / 2));   // the lid, propped against the wall
  for (const [x, y, s] of [[-0.45, 0.95, 0.09], [0.1, 0.85, 0.07], [0.5, 1.0, 0.06]]) chest.add(new THREE.OctahedronGeometry(s), 0xf0d28a, m4(x, y, -0.33, 0, 0, 0, 1, 1, 0.3));
  chest.soft(0.26, 0.3, 0.22, 0.3, 0.6, 0.05, 0xa8703f); chest.ball(0.13, 0.3, 0.83, 0.07, 0xa8703f); for (const e of [-1, 1]) { chest.ball(0.05, 0.3 + e * 0.1, 0.94, 0.05, 0x8a5830); chest.ball(0.016, 0.3 + e * 0.045, 0.86, 0.19, INKY); }
  chest.ball(0.15, -0.2, 0.62, 0.02, 0xb4483f); chest.box(0.08, 0.5, 0.03, -0.5, 0.7, 0, 0x9a6a3c, { rz: 0.5 }); chest.box(0.24, 0.05, 0.05, -0.43, 0.58, 0, 0x7a4b30, { rz: 0.5 });
  solid(-4.75, Z - 0.62, 0.95, 0.5); ground(-4.75, Z - 0.62, 2.6, 1.7);

  const hs = new Kit(rng);
  for (const s of [-1, 1]) { hs.add(new THREE.TorusGeometry(0.95, 0.035, 5, 12, 1.3), 0xa63c36, m4(s * 0.17, 0.98, 0, 0, Math.PI / 2, 0).multiply(m4(0, 0, 0, 0, 0, -Math.PI / 2 - 0.65))); for (const q of [-1, 1]) hs.rod(0.04, 0.055, 0.44, s * 0.14, 0.27, q * 0.27, 0xd8b98a, { rx: -q * 0.24 }); }
  hs.soft(0.34, 0.34, 0.8, 0, 0.6, 0, 0xe2c79a); hs.soft(0.2, 0.52, 0.26, 0, 0.88, 0.38, 0xe2c79a, { rx: 0.45 }); hs.soft(0.18, 0.2, 0.42, 0, 1.1, 0.6, 0xe2c79a, { rx: 0.4 });
  for (let i = 0; i < 5; i++) hs.box(0.06, 0.13, 0.12, 0, 1.18 - i * 0.1, 0.34 - i * 0.045, 0x6b3a2a, { rx: 0.4 }); hs.soft(0.1, 0.42, 0.12, 0, 0.55, -0.44, 0x6b3a2a, { rx: 0.35 });
  for (const s of [-1, 1]) { hs.add(new THREE.ConeGeometry(0.04, 0.1, 4), 0xe2c79a, m4(s * 0.06, 1.24, 0.46)); hs.ball(0.018, s * 0.088, 1.13, 0.6, INKY); }
  hs.soft(0.38, 0.09, 0.36, 0, 0.77, -0.02, 0x3d7470);
  const horse = add(hs.mesh()); horse.position.set(-4.55, 0, 2.55); horse.rotation.set(0, 0.7, 0, 'YXZ');
  animated.push((dt, t) => { horse.rotation.x = Math.sin(t * 2.1) * 0.075 * mood.k; });   // awake, it is still rocking a little, as if someone had just got off
  round(-4.55, 2.55, 0.5); ground(-4.55, 2.55, 1.2, 1.7, 0.7);

  const bl = kit.at(-2.75, 0, 2.75, 0.35), bc = [0xc4574c, 0xd9a441, 0x4a7f7a, 0xe2c79a, 0x5a83a0];
  const block = (x, y, z, c, w = 0.17) => bl.box(w, 0.17, 0.17, x, y + 0.085, z, bc[c], { r: 0.015, ry: (rng() - 0.5) * 0.16 });
  const cone = (x, y, z, c) => bl.add(new THREE.ConeGeometry(0.12, 0.2, 4), bc[c], m4(x, y + 0.1, z, 0, Math.PI / 4, 0));
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) block(s * 0.3, i * 0.17, 0, (i + (s > 0 ? 2 : 0)) % 5); cone(s * 0.3, 0.51, 0, 0); }
  block(0, 0.17, 0, 3, 0.44); block(-0.12, 0, 0, 1); block(0.12, 0, 0, 4); block(0, 0.34, 0, 1); cone(0, 0.51, 0, 2);
  block(0.7, 0, 0.3, 0); block(-0.55, 0, 0.42, 2); round(-2.75, 2.75, 0.42); ground(-2.75, 2.75, 1.3, 0.9, 0.35);

  // ---------- by the hearth: firewood, and what stands on the mantel ----------
  for (let r = 0; r < 4; r++) for (let i = 0; i < 5 - r; i++) kit.rod(0.105, 0.1, 0.62, -3.3 + (i + r / 2) * 0.215, 0.13 + r * 0.185, -Z + 0.45, i % 2 ? 0x7a5236 : 0x8a6040, { rx: Math.PI / 2, n: 7 });
  solid(-2.85, -Z + 0.42, 0.6, 0.38); ground(-2.85, -Z + 0.45, 1.8, 1.3);
  // the gramophone, its last record still on
  const gr = kit.at(-4.55, 0, -Z + 0.42, 0.12);
  solid(-4.6, -Z + 0.45, 0.85, 0.5); ground(-4.55, -Z + 0.45, 1.9, 1.5);
  gr.box(1.0, 0.76, 0.6, 0, 0.5, 0, WOOD, { r: 0.04 }); gr.box(1.1, 0.07, 0.68, 0, 0.91, 0, DARK, { r: 0.03 });
  for (const s of [-1, 1]) { gr.box(0.44, 0.6, 0.04, s * 0.235, 0.5, 0.31, 0x7d5136, { r: 0.03 }); gr.ball(0.025, s * 0.05, 0.52, 0.345, GOLD); for (const q of [-1, 1]) gr.rod(0.03, 0.045, 0.14, s * 0.42, 0.07, q * 0.22, DARK); }
  gr.box(0.52, 0.16, 0.46, 0, 1.03, 0.02, 0x7d5136, { r: 0.03 }); gr.rod(0.2, 0.2, 0.02, 0, 1.125, 0.04, 0x1d1618, { n: 20 }); gr.rod(0.065, 0.065, 0.024, 0, 1.126, 0.04, WINE, { n: 12 });
  gr.box(0.03, 0.03, 0.22, 0.17, 1.16, -0.04, GOLD, { ry: 0.5 }); gr.rod(0.012, 0.012, 0.16, 0.33, 1.02, 0.05, GOLD, { rz: Math.PI / 2 });
  gr.add(new THREE.LatheGeometry([[0.028, 0], [0.035, 0.16], [0.06, 0.3], [0.13, 0.42], [0.27, 0.5], [0.31, 0.5]].map(([a, b]) => new THREE.Vector2(a, b)), 9), GOLD, m4(0.16, 1.13, -0.16, 0.75, 0, 0.12));

  const M = 2.245, candle = (k, x, y, z, h) => {
    k.turned([[0.075, 0], [0.07, 0.02], [0.02, 0.04], [0.022, 0.1], [0.05, 0.12]], x, y, z, GOLD, 8); k.rod(0.032, 0.032, h, x, y + 0.12 + h / 2, z, 0xf3e6c8);
  };
  const wick = (x, y, z, s = 1) => {
    const f = add(new THREE.Mesh(flameGeo, glowMat(0xffc25a))); f.position.set(x, y, z);
    const h = halo(x, y + 0.05, z, 0.75 * s, 0xffa040, 0.4), p = rng() * 9;
    mood.follow(() => { h.material.opacity = mood.light(0.4, 0.26); });
    animated.push((dt, t) => { f.scale.set(0.14, 0.12 * (1 + Math.sin(t * 9 + p) * 0.12), 0.14); f.rotation.z = Math.sin(t * 3 + p) * 0.12; });
  };
  for (const [x, h] of [[-1.72, 0.26], [-1.5, 0.15], [1.62, 0.2]]) { candle(kit, x, M, FZ + 0.16, h); wick(x, M + 0.12 + h, FZ + 0.16); }
  kit.rod(0.09, 0.11, 0.2, 1.3, M + 0.1, FZ + 0.16, 0x5f8a86, { n: 9 }); for (let i = 0; i < 7; i++) { const a = i * 0.9; kit.rod(0.006, 0.006, 0.36, 1.3 + Math.sin(a) * 0.07, M + 0.34, FZ + 0.16 + Math.cos(a) * 0.05, 0x7a6a42, { rz: -Math.sin(a) * 0.35, rx: Math.cos(a) * 0.2, n: 4 }); kit.ball(0.045, 1.3 + Math.sin(a) * 0.135, M + 0.52, FZ + 0.16 + Math.cos(a) * 0.09, i % 2 ? 0xa63c36 : 0xb7655a, 1, 0.8, 1, 0); }

  // ---------- lamps ----------
  const shadeMat = new THREE.MeshStandardMaterial({ color: 0xf2c98a, emissive: 0xff9c42, emissiveIntensity: 0.95, flatShading: true, side: THREE.DoubleSide, roughness: 1 });
  mood.tint(shadeMat.color, 0xa8743c); mood.tint(shadeMat.emissive, 0xc8501c);
  animated.push(() => { shadeMat.emissiveIntensity = mood.light(0.95, 0.5) * mood.flicker; });
  const lamp = (x, y, z, r, intensity, dist = 8) => {
    const s = add(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r, r * 1.05, 10, 1, true), shadeMat)); s.position.set(x, y, z);
    const h = halo(x, y, z, r * 6, 0xffa850, 0.2), l = add(new THREE.PointLight(0xffb068, intensity, dist, 1.4));
    mood.tint(l.color, 0xf0924c);
    animated.push(() => { l.intensity = mood.light(intensity, intensity * 0.42) * mood.flicker; h.material.opacity = mood.light(0.2, 0.1) * mood.flicker; });
    l.position.set(x - Math.sign(x) * 0.3, y + 0.1, z - Math.sign(z) * 0.3);   // a little into the room, so it doesn't burn out the wall behind
  };
  // standing over grandpa's shoulder
  kit.turned([[0.24, 0], [0.22, 0.05], [0.04, 0.1], [0.03, 0.9], [0.05, 0.95], [0.028, 1.0], [0.025, 1.95]], 5.35, 0, -4.35, GOLD); lamp(5.35, 2.15, -4.35, 0.36, 15, 9); round(5.35, -4.35, 0.25);
  // on the sideboard
  kit.turned([[0.13, 0], [0.12, 0.03], [0.05, 0.06], [0.13, 0.2], [0.11, 0.32], [0.03, 0.4], [0.02, 0.5]], 4.25, 1.0, Z - 0.36, 0x5f8a86); lamp(4.25, 1.66, Z - 0.36, 0.27, 12, 9);
  // on a bracket in the corner by the books
  kit.box(0.14, 0.4, 0.08, -4.1, 2.45, -Z + 0.06, DARK); kit.rod(0.02, 0.02, 0.32, -4.1, 2.4, -Z + 0.2, GOLD, { rx: Math.PI / 2 }); lamp(-4.1, 2.62, -Z + 0.36, 0.2, 11, 9);

  // an iron ring of candles overhead: most have burned out
  const CH = { x: 0, y: 4.95, z: 0.2 };
  kit.ring(0.85, 0.04, CH.x, CH.y, CH.z, 0x3a3032, { rx: Math.PI / 2, n: 20 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, x = CH.x + Math.cos(a) * 0.85, z = CH.z + Math.sin(a) * 0.85, h = 0.07 + rng() * 0.13; kit.rod(0.05, 0.08, 0.05, x, CH.y + 0.05, z, 0x3a3032); kit.rod(0.035, 0.035, h, x, CH.y + 0.07 + h / 2, z, 0xf3e6c8); if (i % 3 === 0) wick(x, CH.y + 0.07 + h, z, 0.9); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; kit.rod(0.012, 0.012, 1.2, CH.x + Math.cos(a) * 0.42, CH.y + 0.43, CH.z + Math.sin(a) * 0.42, 0x3a3032, { rz: Math.cos(a) * 0.78, rx: -Math.sin(a) * 0.78, n: 4 }); }
  kit.rod(0.02, 0.02, H - CH.y - 0.85, CH.x, (H + CH.y + 0.85) / 2, CH.z, 0x3a3032);

  // what the lamps leave is never black: a warm dusk, and a cold one when they're awake
  const dusk = add(new THREE.HemisphereLight(0xd9b8ae, 0x8a6048, 1.75));
  mood.tint(dusk.color, 0x9a9cb8); mood.tint(dusk.groundColor, 0x5e4a50); mood.follow(() => { dusk.intensity = mood.light(1.75, 1.45); });
  add(kit.mesh());

  // the walls come last, so furniture can never push you into them
  for (const [x, z, hx, hz] of [[-X - 1, 0, 1, D], [X + 1, 0, 1, D], [0, -Z - 1, W, 1], [0, Z + 1, W, 1]]) solid(x, z, hx, hz);
  return {
    group, colliders, musicBox,
    clock, hearth: { x: 0, z: FZ },
    spawn: { x: 0, z: 2.6, heading: Math.PI },
    onRug: (x, z) => Math.abs(x) < 3 && Math.abs(z + 0.55) < 2.25,
    cameraBox: { x0: -X + 0.75, x1: X - 0.75, z0: FZ + 0.35, z1: Z - 0.35, y0: 1.95, y1: 4.5 },
    update(dt, t) { for (const f of animated) f(dt, t); },
  };
}
const INKY = 0x1d1518;
