// Builds the castle's static geometry into a handful of merged meshes, one per surface (stone, plaster, planks...),
// each with a painted texture mapped in world space, so a wall of any size shows blocks of the same size and the
// whole castle costs a few draw calls. Faces are flat-shaded, like the rest of the game's low-poly look.
import * as THREE from 'three';
import { mulberry32 } from '../../engine/noise.js';
import { canvasTexture } from '../../engine/props.js';

const shade = (g, x, y, w, h, base, spread, r) => {
  const v = Math.round(base + (r() - 0.5) * spread);
  g.fillStyle = `rgb(${v},${v},${v})`;
  g.fillRect(x, y, w, h);
};
const speckle = (g, w, h, r, n, alpha, size = 2) => {
  for (let i = 0; i < n; i++) {
    const v = r() < 0.5 ? 0 : 255;
    g.fillStyle = `rgba(${v},${v},${v},${alpha * r()})`;
    g.fillRect(r() * w, r() * h, size * (0.5 + r()), size * (0.5 + r()));
  }
};

// Each texture is greyscale-ish detail; the colour comes from the vertex colours (so one stone texture serves the
// honey-coloured outer walls and the darker crypt). scale = metres the texture spans.
const TEXTURES = {
  // ashlar: courses of squared blocks of uneven length
  ashlar: { scale: 4, draw(g, w, h) {
    const r = mulberry32(11), rows = 7, rh = h / rows;
    g.fillStyle = '#6b6560'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < rows; j++) {
      let x = -r() * 60;
      while (x < w) {
        const bw = 70 + r() * 90;
        shade(g, x + 3, j * rh + 3, bw - 6, rh - 6, 206, 46, r);
        // a soft highlight on top, shadow below: each block reads as carved
        g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x + 3, j * rh + 3, bw - 6, 5);
        g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(x + 3, (j + 1) * rh - 9, bw - 6, 6);
        x += bw;
      }
    }
    speckle(g, w, h, r, 2600, 0.18);
  } },
  plaster: { scale: 3, draw(g, w, h) {
    const r = mulberry32(12);
    g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      const x = r() * w, y = r() * h, s = 30 + r() * 90, grd = g.createRadialGradient(x, y, 0, x, y, s);
      const v = r() < 0.5 ? '0,0,0' : '255,255,255';
      grd.addColorStop(0, `rgba(${v},0.06)`); grd.addColorStop(1, `rgba(${v},0)`);
      g.fillStyle = grd; g.fillRect(x - s, y - s, s * 2, s * 2);
    }
    speckle(g, w, h, r, 900, 0.08);
  } },
  // flagstones: large irregular slabs
  flags: { scale: 5, draw(g, w, h) {
    const r = mulberry32(13);
    g.fillStyle = '#8a837a'; g.fillRect(0, 0, w, h);
    const rows = 4, rh = h / rows;
    for (let j = 0; j < rows; j++) {
      let x = -r() * 80;
      while (x < w) { const bw = 90 + r() * 110; shade(g, x + 2, j * rh + 2, bw - 4, rh - 4, 196, 40, r); x += bw; }
    }
    speckle(g, w, h, r, 3000, 0.2);
  } },
  planks: { scale: 3, draw(g, w, h) {
    const r = mulberry32(14), n = 10, pw = w / n;
    for (let i = 0; i < n; i++) {
      let y = -r() * h;
      while (y < h) {
        const len = 160 + r() * 260;
        shade(g, i * pw, y, pw, len, 196, 50, r);
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(i * pw, y, pw, 2); g.fillRect(i * pw, y, 2, len);
        for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.06})`; g.fillRect(i * pw + 4 + r() * (pw - 8), y, 1.2, len); }
        y += len;
      }
    }
  } },
  cobbles: { scale: 4, draw(g, w, h) {
    const r = mulberry32(15);
    g.fillStyle = '#8a8070'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const x = r() * w, y = r() * h, s = 7 + r() * 6, v = Math.round(190 + (r() - 0.5) * 50);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.beginPath(); g.ellipse(x, y, s * (1 + r() * 0.4), s, r() * 3, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.ellipse(x - 2, y - 3, s * 0.6, s * 0.4, 0, 0, 7); g.fill();
    }
    speckle(g, w, h, r, 1500, 0.15);
  } },
  slates: { scale: 3, draw(g, w, h) {
    const r = mulberry32(16), rows = 10, rh = h / rows;
    g.fillStyle = '#3b3b40'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < rows; j++) {
      const off = (j % 2) * 26;
      for (let x = -off; x < w; x += 52) {
        shade(g, x + 2, j * rh + 2, 48, rh - 2, 175, 40, r);
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 2, (j + 1) * rh - 6, 48, 5);
      }
    }
  } },
  grain: { scale: 1.5, draw(g, w, h) {
    const r = mulberry32(17);
    g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      g.strokeStyle = `rgba(0,0,0,${0.05 + r() * 0.08})`; g.lineWidth = 1 + r() * 2;
      const y = r() * h; g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 6);
      g.stroke();
    }
  } },
};

const KINDS = {
  stone: { tex: 'ashlar', roughness: 0.95 },
  plaster: { tex: 'plaster', roughness: 1 },
  flag: { tex: 'flags', roughness: 0.9 },
  plank: { tex: 'planks', roughness: 0.75 },
  cobble: { tex: 'cobbles', roughness: 1 },
  roof: { tex: 'slates', roughness: 0.8 },
  wood: { tex: 'grain', roughness: 0.8 },
  plain: { roughness: 0.85 },        // furniture, cloth: vertex colours only
  metal: { roughness: 0.45, metalness: 0.6 },
};

const texCache = new Map();
function texture(name) {
  if (!texCache.has(name)) {
    const t = TEXTURES[name];
    const tex = canvasTexture(512, 512, t.draw);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    texCache.set(name, tex);
  }
  return texCache.get(name);
}
export const textureScale = (name) => TEXTURES[name].scale;

const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), tmpC = new THREE.Vector3(), nrm = new THREE.Vector3();
const col = new THREE.Color();

export function createBuilder() {
  const buckets = new Map();
  const bucket = (kind) => {
    if (!buckets.has(kind)) buckets.set(kind, { pos: [], nor: [], uv: [], col: [] });
    return buckets.get(kind);
  };
  // Adds a geometry (with an optional matrix) to a surface kind, in a colour. UVs come from world positions,
  // projected along each face's main axis, so textures keep their scale on any shape.
  function geo(kind, g, matrix = null, color = 0xffffff) {
    const src = g.index ? g.toNonIndexed() : g;
    const p = src.attributes.position;
    const b = bucket(kind), K = KINDS[kind], s = K.tex ? 1 / TEXTURES[K.tex].scale : 0;
    col.set(color);
    for (let i = 0; i < p.count; i += 3) {
      tmpA.fromBufferAttribute(p, i); tmpB.fromBufferAttribute(p, i + 1); tmpC.fromBufferAttribute(p, i + 2);
      if (matrix) { tmpA.applyMatrix4(matrix); tmpB.applyMatrix4(matrix); tmpC.applyMatrix4(matrix); }
      nrm.subVectors(tmpC, tmpB).cross(tmpA.clone().sub(tmpB)).normalize();
      const ax = Math.abs(nrm.x), ay = Math.abs(nrm.y), az = Math.abs(nrm.z);
      for (const v of [tmpA, tmpB, tmpC]) {
        b.pos.push(v.x, v.y, v.z); b.nor.push(nrm.x, nrm.y, nrm.z); b.col.push(col.r, col.g, col.b);
        if (ay >= ax && ay >= az) b.uv.push(v.x * s, v.z * s);
        else if (ax >= az) b.uv.push(v.z * s, v.y * s);
        else b.uv.push(v.x * s, v.y * s);
      }
    }
    if (src !== g) src.dispose();
  }
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const m = new THREE.Matrix4();
  // an axis-aligned box between two corners
  function box(kind, x0, x1, y0, y1, z0, z1, color) {
    if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3 || z1 - z0 < 1e-3) return;
    m.makeScale(x1 - x0, y1 - y0, z1 - z0).setPosition((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    geo(kind, unit, m, color);
  }
  // furniture: parts [{ geo, color, matrix?, kind? }] placed with one matrix
  const pm = new THREE.Matrix4();
  function parts(list, matrix, kind = 'plain') {
    for (const p of list) {
      pm.copy(matrix); if (p.matrix) pm.multiply(p.matrix);
      geo(p.kind || kind, p.geo, pm, p.color);
    }
  }
  // one mesh per surface, added to the scene
  function finish(scene) {
    const meshes = {};
    for (const [kind, b] of buckets) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
      g.computeBoundingSphere();
      const K = KINDS[kind];
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: K.roughness, metalness: K.metalness ?? 0, map: K.tex ? texture(K.tex) : null });
      const mesh = new THREE.Mesh(g, mat);
      mesh.castShadow = true; mesh.receiveShadow = true;
      scene.add(mesh);
      meshes[kind] = mesh;
    }
    buckets.clear();
    return meshes;
  }
  return { geo, box, parts, finish };
}
