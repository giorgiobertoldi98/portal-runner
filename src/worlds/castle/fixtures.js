// What the castle's rooms are dressed with, shared by every room: windows, paintings, rugs, candles, fireplaces and
// chandeliers. Each one knows how it looks asleep and awake (see mood.js); the rooms (rooms.js, grounds.js) only
// say where things go.
import * as THREE from 'three';
import { mergeParts, m4, softTexture } from '../../engine/utils.js';
import { canvasTexture, createFire, glowPoints } from '../../engine/props.js';
import { paintingCanvases } from './paintings.js';
import { mixColor } from './mood.js';
import { COL } from './architecture.js';

const WARM = 0xffb860, COLD = 0xa9c4ff;

export function createFixtures({ B, scene, mood, pool, colliders }) {
  const anims = [];   // fn(dt, t, k) every frame
  const F = { B, scene, mood, pool, colliders, anims };
  F.animate = (fn) => anims.push(fn);
  F.at = (x, y, z, ry = 0, s = 1) => m4(x, y, z, 0, ry, 0, s);
  F.circle = (x, z, r, o = {}) => colliders.push({ x, z, r, ...o });
  F.rect = (x, z, hx, hz, o = {}) => colliders.push({ type: 'box', x, z, hx, hz, ...o });
  F.group = (x, y, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); return g; };
  F.mesh = (geo, mat, parent, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; };
  F.vmat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 });

  // ── flames: every candle, lamp and lantern flame in the castle, as glowing points in three sets ──
  // stay: they burn on, turning pale and cold; out: they go out as the family wakes; night: lit only at night
  const flames = { stay: [], out: [], night: [] };
  F.flame = (x, y, z, set = 'stay') => flames[set].push({ x, y, z });
  F.finishFlames = () => {
    const make = (list, size, opacity) => { const p = glowPoints(list.length ? list : [{ x: 0, y: -999, z: 0 }], { color: WARM, size, opacity }); scene.add(p); return p; };
    const core = (list) => { const p = glowPoints(list.length ? list : [{ x: 0, y: -999, z: 0 }], { color: 0xfff2c0, size: 0.35, opacity: 1 }); scene.add(p); return p; };
    const sets = Object.entries(flames).map(([k, list]) => ({ k, halo: make(list, 1.4, 0.75), core: core(list) }));
    mood.react((k) => {
      for (const s of sets) {
        const on = s.k === 'stay' ? 1 : s.k === 'out' ? 1 - k : k;
        mixColor(s.halo.material.color, WARM, COLD, s.k === 'out' ? 0 : k);
        mixColor(s.core.material.color, 0xfff2c0, 0xe8f0ff, s.k === 'out' ? 0 : k);
        s.halo.material.opacity = 0.75 * on * (s.k === 'stay' ? 1 - k * 0.35 : 1);
        s.core.material.opacity = on;
        s.halo.visible = s.core.visible = on > 0.01;
      }
    });
  };

  // a candle (wax and wick) with its flame
  const candleGeo = new THREE.CylinderGeometry(0.045, 0.05, 1, 6);
  F.candle = (x, y, z, h = 0.3, set = 'stay', color = 0xf6eed8) => {
    B.geo('plain', candleGeo, m4(x, y + h / 2, z, 0, 0, 0, 1, h, 1), color);
    F.flame(x, y + h + 0.06, z, set);
  };

  // ── light: a source in the pool (see mood.js) ──
  F.light = (x, y, z, asleep, awake, range = 14, flicker = true) => pool.add({ x, y, z, asleep, awake, range, flicker });

  // ── windows: leaded panes, lit from outside by the sky (inside) or from inside by the lamps (outside) ──
  const leadTex = canvasTexture(128, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(40,40,50,0.85)'; g.lineWidth = 3;
    for (let i = -8; i < 16; i++) { g.beginPath(); g.moveTo(i * 24, 0); g.lineTo(i * 24 + h * 0.5, h); g.stroke(); g.beginPath(); g.moveTo(i * 24, h); g.lineTo(i * 24 + h * 0.5, 0); g.stroke(); }
    g.lineWidth = 8; g.strokeRect(0, 0, w, h);
  });
  const paneShape = (w, h) => {
    const s = new THREE.Shape(), r = w / 2, sh = h - w * 0.75;
    s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, sh);
    s.quadraticCurveTo(r, sh + w * 0.5, 0, h); s.quadraticCurveTo(-r, sh + w * 0.5, -r, sh); s.lineTo(-r, 0);
    return s;
  };
  const panes = { inner: [], outerLit: [], outerDark: [] };
  // { x, y (bottom), z, w, h, nx, nz (the way the glass faces), outside?, lit? }
  F.window = (o) => {
    const g = new THREE.ShapeGeometry(paneShape(o.w, o.h), 3);
    const uv = g.attributes.uv, p = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / o.w + 0.5, p.getY(i) / o.h);
    const yaw = Math.atan2(o.nx, o.nz);
    g.applyMatrix4(m4(o.x, o.y, o.z, 0, yaw, 0));
    (o.outside ? (o.lit ? panes.outerLit : panes.outerDark) : panes.inner).push(g);
    // a stone surround: jambs, sill and a keystone
    const c = o.outside ? COL.stone : COL.stoneIn, fw = 0.22, d = 0.18;
    const fx = (dx, dy, sx, sy) => B.geo('stone', new THREE.BoxGeometry(sx, sy, d), m4(o.x + Math.cos(yaw) * dx, o.y + dy, o.z - Math.sin(yaw) * dx, 0, yaw, 0), c);
    fx(-o.w / 2 - fw / 2, o.h * 0.42, fw, o.h * 0.84); fx(o.w / 2 + fw / 2, o.h * 0.42, fw, o.h * 0.84);
    fx(0, -0.08, o.w + fw * 2 + 0.2, 0.16); fx(0, o.h + 0.05, 0.3, 0.4);
  };
  F.finishWindows = () => {
    const merged = (list, mat) => {
      if (!list.length) return null;
      const g = mergeParts(list.map((geo) => ({ geo, color: 0xffffff })));
      const uvs = []; for (const geo of list) { const n = geo.index ? geo.index.count : geo.attributes.position.count; const src = geo.index ? geo.toNonIndexed() : geo; for (let i = 0; i < n; i++) uvs.push(src.attributes.uv.getX(i), src.attributes.uv.getY(i)); }
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      const m = new THREE.Mesh(g, mat); scene.add(m); return m;
    };
    const mat = (c) => new THREE.MeshBasicMaterial({ map: leadTex, color: c, side: THREE.DoubleSide, fog: true });
    const inner = mat(0xffe6b8), lit = mat(0x5a4020), dark = mat(0x3a3a44);
    merged(panes.inner, inner); merged(panes.outerLit, lit); merged(panes.outerDark, dark);
    mood.react((k) => {
      mixColor(inner.color, 0xffe2ad, 0x24305a, k);     // daylight, then moonlight, through the glass
      mixColor(lit.color, 0x4a3a2a, 0xc0583a, k);       // from outside: dark in the day, red-amber lamplight at night
      mixColor(dark.color, 0x45464e, 0x121420, k);
    });
  };

  // ── paintings: the asleep canvas, with the awake one fading in over it ──
  F.painting = (name, x, y, z, w, h, yaw, frame = COL.gold) => {
    const [a, b] = paintingCanvases(name, 512, Math.round(512 * h / w));
    const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
    const geo = new THREE.PlaneGeometry(w, h);
    const g = F.group(x, y, z, yaw);
    F.mesh(geo, new THREE.MeshStandardMaterial({ map: tex(a), roughness: 0.7 }), g, 0, 0, 0.04, false);
    const night = new THREE.MeshStandardMaterial({ map: tex(b), roughness: 0.7, transparent: true, opacity: 0 });
    const top = F.mesh(geo, night, g, 0, 0, 0.05, false);
    mood.react((k) => { night.opacity = k; top.visible = k > 0.001; });
    // the frame
    const fw = Math.min(w, h) * 0.07, fm = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
    B.parts([
      { geo: new THREE.BoxGeometry(w + fw * 2, fw, 0.12), color: frame, matrix: m4(0, h / 2 + fw / 2, 0.03) },
      { geo: new THREE.BoxGeometry(w + fw * 2, fw, 0.12), color: frame, matrix: m4(0, -h / 2 - fw / 2, 0.03) },
      { geo: new THREE.BoxGeometry(fw, h, 0.12), color: frame, matrix: m4(-w / 2 - fw / 2, 0, 0.03) },
      { geo: new THREE.BoxGeometry(fw, h, 0.12), color: frame, matrix: m4(w / 2 + fw / 2, 0, 0.03) },
    ], fm, 'metal');
  };

  // ── rugs: a woven pattern on the floor ──
  const rugTex = (base, border, motif, seed) => canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = border; g.fillRect(0, 0, w, h);
    g.fillStyle = base; g.fillRect(18, 18, w - 36, h - 36);
    g.strokeStyle = motif; g.lineWidth = 4; g.strokeRect(30, 30, w - 60, h - 60);
    g.fillStyle = motif;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const x = 52 + i * 38, y = 52 + j * 38; g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x + 10, y); g.lineTo(x, y + 10); g.lineTo(x - 10, y); g.fill(); }
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    void seed;
  });
  const rugMats = {
    red: new THREE.MeshStandardMaterial({ map: rugTex('#8a1f24', '#d8b25a', '#e0c070'), roughness: 1 }),
    blue: new THREE.MeshStandardMaterial({ map: rugTex('#3b6a9a', '#f0e0b0', '#f2d470'), roughness: 1 }),
    green: new THREE.MeshStandardMaterial({ map: rugTex('#4a6a3a', '#a8442a', '#e8c878'), roughness: 1 }),
    rose: new THREE.MeshStandardMaterial({ map: rugTex('#b86a70', '#5a2a30', '#f2d0b0'), roughness: 1 }),
  };
  F.rug = (x, y, z, w, d, kind = 'red', round = false) => {
    const geo = round ? new THREE.CircleGeometry(w / 2, 28) : new THREE.PlaneGeometry(w, d);
    const m = new THREE.Mesh(geo, rugMats[kind]); m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.02, z); m.receiveShadow = true; scene.add(m);
    if (round) m.scale.set(1, d / w, 1);
  };

  // ── fireplaces: a stone hearth with a fire that burns low and cold-blue (or dies) when the family wakes ──
  F.fireplace = (x, y, z, yaw, { w = 3, h = 2.6, depth = 1.2, breast = 6, scale = 1, dies = false, light = 22 } = {}) => {
    const mm = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z), c = COL.stoneIn;
    B.parts([
      { geo: new THREE.BoxGeometry(w + 1.6, 0.3, depth + 0.4), color: 0x8a8278, matrix: m4(0, 0.15, depth / 2) },
      { geo: new THREE.BoxGeometry(0.8, h, depth), color: c, matrix: m4(-w / 2 - 0.4, h / 2, depth / 2) },
      { geo: new THREE.BoxGeometry(0.8, h, depth), color: c, matrix: m4(w / 2 + 0.4, h / 2, depth / 2) },
      { geo: new THREE.BoxGeometry(w + 2, 0.35, depth + 0.3), color: c, matrix: m4(0, h + 0.17, depth / 2 + 0.1) },
      { geo: new THREE.BoxGeometry(w + 1.4, breast - h, depth * 0.8), color: c, matrix: m4(0, h + (breast - h) / 2 + 0.3, depth * 0.4) },
      { geo: new THREE.BoxGeometry(w, h, 0.1), color: 0x1e1a18, matrix: m4(0, h / 2, 0.08) },
    ], mm, 'stone');
    const fire = createFire({ scale, light: false, smoke: false });
    fire.group.position.set(x + Math.sin(yaw) * depth * 0.45, y + 0.3, z + Math.cos(yaw) * depth * 0.45);
    scene.add(fire.group);
    const flames = [], halos = [];
    fire.group.traverse((o) => { if (o.isMesh && o.material.toneMapped === false) flames.push(o); if (o.isPoints) halos.push(o); });
    const src = F.light(fire.group.position.x + Math.sin(yaw) * 1.2, y + 1.6 * scale, fire.group.position.z + Math.cos(yaw) * 1.2, [0xff9a4a, 55 * scale], dies ? [0x401008, 0] : [0x6a8cff, 12 * scale], light);
    void src;
    mood.react((k) => {
      const s = dies ? 1 - k : 1 - k * 0.65;
      for (const f of flames) { f.visible = s > 0.02; mixColor(f.material.color, f.userData.c0 ?? (f.userData.c0 = f.material.color.getHex()), dies ? 0x401008 : (f.material.transparent ? 0x3a6cff : 0xbfd4ff), k); }
      for (const p of halos) { p.visible = s > 0.02; mixColor(p.material.color, 0xff7a1a, 0x4a7aff, k); }
      fire.group.scale.setScalar(scale * Math.max(0.02, s));
    });
    F.animate((dt, t) => fire.update(dt, t));
    F.rect(x + Math.sin(yaw) * depth / 2, z + Math.cos(yaw) * depth / 2, Math.abs(Math.cos(yaw)) * (w / 2 + 0.8) + Math.abs(Math.sin(yaw)) * depth / 2, Math.abs(Math.sin(yaw)) * (w / 2 + 0.8) + Math.abs(Math.cos(yaw)) * depth / 2, { low: true });
    return fire;
  };

  // ── a chandelier: an iron ring of candles on a chain ──
  F.chandelier = (x, y, z, r = 1.5, n = 8, ceil = y + 3) => {
    const iron = COL.iron;
    B.geo('metal', new THREE.TorusGeometry(r, 0.06, 5, 24), m4(x, y, z, Math.PI / 2, 0, 0), iron);
    B.geo('metal', new THREE.TorusGeometry(r * 0.45, 0.05, 5, 16), m4(x, y + 0.5, z, Math.PI / 2, 0, 0), iron);
    B.geo('metal', new THREE.CylinderGeometry(0.03, 0.03, ceil - y, 4), m4(x, (y + ceil) / 2, z), iron);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; B.geo('metal', new THREE.CylinderGeometry(0.025, 0.025, r * 1.2, 4), m4(x + Math.cos(a) * r * 0.5, y + 0.3, z + Math.sin(a) * r * 0.5, 0, -a, 1.1), iron); }
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; F.candle(x + Math.cos(a) * r, y + 0.05, z + Math.sin(a) * r, 0.28); }
    F.light(x, y - 0.4, z, [0xffc070, 30], [0x9ab4ff, 9], 18);
  };
  // a candle sconce on a wall (yaw: the way it faces)
  F.sconce = (x, y, z, yaw, set = 'stay', light = true) => {
    const mm = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
    B.parts([
      { geo: new THREE.BoxGeometry(0.25, 0.5, 0.08), color: COL.iron, matrix: m4(0, 0, 0.04) },
      { geo: new THREE.BoxGeometry(0.06, 0.06, 0.4), color: COL.iron, matrix: m4(0, -0.15, 0.24) },
      { geo: new THREE.CylinderGeometry(0.12, 0.06, 0.08, 8), color: COL.iron, matrix: m4(0, -0.1, 0.42) },
    ], mm, 'metal');
    const cx = x + Math.sin(yaw) * 0.42, cz = z + Math.cos(yaw) * 0.42;
    F.candle(cx, y - 0.06, cz, 0.26, set);
    if (light) F.light(cx + Math.sin(yaw) * 0.6, y + 0.3, cz + Math.cos(yaw) * 0.6, [0xffb060, 9], set === 'out' ? [0, 0] : [0x9ab4ff, 4], 10);
  };

  // soft additive beams of light slanting in through a window; warm by day, faint and pale by night
  const beamTex = canvasTexture(64, 256, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, 'rgba(255,255,255,0.9)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    const side = g.createLinearGradient(0, 0, w, 0);
    side.addColorStop(0, 'rgba(0,0,0,1)'); side.addColorStop(0.3, 'rgba(0,0,0,0)'); side.addColorStop(0.7, 'rgba(0,0,0,0)'); side.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = side; g.fillRect(0, 0, w, h);
  });
  const beamMat = new THREE.MeshBasicMaterial({ map: beamTex, color: 0xffd9a0, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  mood.react((k) => { mixColor(beamMat.color, 0xffd59a, 0x8aa8ff, k); beamMat.opacity = 0.2 - k * 0.13; });
  F.beam = (x, y, z, w, len, yaw, tilt) => {
    const g = new THREE.PlaneGeometry(w, len); g.translate(0, -len / 2, 0);
    for (const rot of [0, Math.PI / 2]) {
      const m = new THREE.Mesh(g, beamMat);
      m.position.set(x, y, z); m.rotation.set(0, yaw, 0); m.rotateX(tilt); m.rotateY(rot);
      scene.add(m);
    }
  };

  // dust motes drifting in the sunlight (they fade away at night)
  F.motes = (x, y, z, sx, sy, sz, n) => {
    const pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos[i * 3] = x + (Math.random() - 0.5) * sx; pos[i * 3 + 1] = y + Math.random() * sy; pos[i * 3 + 2] = z + (Math.random() - 0.5) * sz; seed[i] = Math.random() * 10; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0xffe2a8, size: 0.06, map: softTexture(), transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const pts = new THREE.Points(geo, mat); scene.add(pts);
    mood.react((k) => { mat.opacity = 0.8 * (1 - k); pts.visible = k < 0.99; });
    F.animate((dt, t) => {
      if (!pts.visible) return;
      for (let i = 0; i < n; i++) {
        pos[i * 3 + 1] += Math.sin(t * 0.3 + seed[i]) * dt * 0.08;
        pos[i * 3] += Math.cos(t * 0.21 + seed[i]) * dt * 0.06;
      }
      geo.attributes.position.needsUpdate = true;
    });
  };

  // a vase of flowers that wilts and darkens as the family wakes: the vase and one merged bouquet (two draw calls)
  F.flowers = (x, y, z, s = 1, colors = [0xf2a0b0, 0xfff0a0, 0xffffff, 0xe85a6a]) => {
    const g = F.group(x, y, z);
    g.scale.setScalar(s);
    F.mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.35, 8), new THREE.MeshStandardMaterial({ color: 0x6a8ab8, roughness: 0.3 }), g, 0, 0.175, 0);
    const parts = [];
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9, tilt = 0.15 + (i % 3) * 0.12;
      const stem = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.cos(a) * tilt, 0, Math.sin(a) * tilt)).setPosition(0, 0.33, 0);
      parts.push({ geo: new THREE.CylinderGeometry(0.012, 0.012, 0.45, 3), color: 0x4a7a3a, matrix: stem.clone().multiply(m4(0, 0.22, 0)) });
      parts.push({ geo: new THREE.IcosahedronGeometry(0.075, 0), color: colors[i % colors.length], matrix: stem.clone().multiply(m4(0, 0.47, 0)) });
    }
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.8 });
    const bunch = F.mesh(mergeParts(parts), mat, g, 0, 0, 0, false);
    mood.react((k) => {   // the bouquet droops and fades to a dead mauve
      bunch.rotation.set(k * 0.35, 0, k * 0.2);
      bunch.scale.set(1 + k * 0.15, 1 - k * 0.3, 1 + k * 0.15);
      mixColor(mat.color, 0xffffff, 0x4a3442, k);
    });
    return g;
  };

  // things only there while they sleep (or only once they're awake)
  F.showWhile = (obj, awake) => mood.react((k) => { obj.visible = awake ? k > 0.5 : k < 0.5; });

  return F;
}
