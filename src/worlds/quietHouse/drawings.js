// The Quiet House's drawn surfaces: wallpaper, rug, the family's paintings, the boys' height marks.
// Painted on canvases in the game's hand (ink outlines over watercolour washes), so no image files are needed.
// Pictures of the family take `awake`. Asleep, the people in them doze, leaning on each other. Awake, it is the same
// picture with the same small smiles, only the paint has gone cold (tone), they have sat up and their eyes are open.
import * as THREE from 'three';
import { mulberry32 } from '../../engine/noise.js';

const INK = '#2c1a1c';

// the paint of an awake picture: colours drained, reds the last to go, and everything that isn't pale sunk into the dark
let cold = false;
function tone(col) {
  if (!cold || col?.[0] !== '#') return col;
  const v = parseInt(col.slice(1), 16), [r, g, b] = [v >> 16, (v >> 8) & 255, v & 255];
  const lum = 0.3 * r + 0.59 * g + 0.11 * b, k = 0.42 + 0.6 * lum / 255;
  const out = (c, keep) => Math.round(Math.max(0, Math.min(255, (lum + (c - lum) * keep) * k)));
  return `rgb(${out(r, 0.62)},${out(g, 0.3)},${out(b, 0.3)})`;
}

function canvas(w, h, draw, { repeat, awake = false } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  cold = awake;
  draw(c.getContext('2d'), w, h);
  cold = false;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

// ---------- brushes ----------

// pools of slightly different tone, like paint drying unevenly
function wash(g, rng, x, y, w, h, colors, n = 60, alpha = 0.1) {
  for (let i = 0; i < n; i++) {
    const r = (0.1 + rng() * 0.3) * Math.min(w, h), px = x + rng() * w, py = y + rng() * h;
    const grd = g.createRadialGradient(px, py, 0, px, py, r);
    grd.addColorStop(0, tone(colors[Math.floor(rng() * colors.length)]));
    grd.addColorStop(1, 'transparent');
    g.globalAlpha = alpha * (0.5 + rng());
    g.fillStyle = grd;
    g.fillRect(px - r, py - r, r * 2, r * 2);
  }
  g.globalAlpha = 1;
}

// a filled shape with an ink outline; `path` draws into the context
function shape(g, fill, path, line = 4) {
  g.beginPath(); path(g);
  if (fill) { g.fillStyle = tone(fill); g.fill(); }
  if (line) { g.strokeStyle = INK; g.lineWidth = line; g.lineJoin = g.lineCap = 'round'; g.stroke(); }
}
const oval = (x, y, rx, ry, rot = 0) => (g) => g.ellipse(x, y, rx, ry, rot, 0, 7);
const poly = (...p) => (g) => { p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
const line = (g, pts, w = 4, col = INK) => {
  g.strokeStyle = tone(col); g.lineWidth = w; g.lineCap = g.lineJoin = 'round';
  g.beginPath(); g.moveTo(...pts[0]);
  if (pts.length === 3) g.quadraticCurveTo(...pts[1], ...pts[2]); else pts.slice(1).forEach((p) => g.lineTo(...p));
  g.stroke();
};

// ---------- wallpaper and rug ----------

function batPath(g, x, y, s) {
  g.moveTo(x, y + 9 * s);
  g.quadraticCurveTo(x + 5 * s, y + 3 * s, x + 11 * s, y + 6 * s);
  g.quadraticCurveTo(x + 15 * s, y + 1 * s, x + 23 * s, y + 4 * s);
  g.quadraticCurveTo(x + 18 * s, y - 7 * s, x + 7 * s, y - 5 * s);
  g.lineTo(x + 4 * s, y - 10 * s); g.lineTo(x, y - 6 * s); g.lineTo(x - 4 * s, y - 10 * s); g.lineTo(x - 7 * s, y - 5 * s);
  g.quadraticCurveTo(x - 18 * s, y - 7 * s, x - 23 * s, y + 4 * s);
  g.quadraticCurveTo(x - 15 * s, y + 1 * s, x - 11 * s, y + 6 * s);
  g.quadraticCurveTo(x - 5 * s, y + 3 * s, x, y + 9 * s);
}

// a damask that turns out to be bats and leaves once you look closely
export const wallpaper = (repeat) => canvas(256, 256, (g, w, h) => {
  g.fillStyle = '#46607a'; g.fillRect(0, 0, w, h);
  const motif = (x, y) => {
    g.fillStyle = '#587590';
    g.beginPath(); batPath(g, x, y, 1.35); g.fill();
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      g.beginPath(); g.ellipse(x + s * (10 + i * 7), y + 28 + i * 9 - (i * i) * 3.4, 9 - i, 4, s * (0.9 - i * 0.5), 0, 7); g.fill();
    }
    g.beginPath(); g.ellipse(x, y + 40, 4, 11, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(x, y - 32, 4, 0, 7); g.fill();
  };
  for (const [x, y] of [[64, 52], [192, 180]]) motif(x, y);
}, { repeat });

export const rug = () => canvas(1024, 768, (g, w, h) => {
  const rng = mulberry32(4);
  const band = (m, col) => { g.fillStyle = col; g.fillRect(m, m, w - 2 * m, h - 2 * m); };
  band(0, '#53222c'); band(26, '#d9b97e'); band(38, '#7e2f36'); band(112, '#d9b97e'); band(122, '#44303f');
  // border: a row of diamonds and dots
  const mark = (x, y) => {
    shape(g, '#d9b97e', poly([x, y - 22], [x + 16, y], [x, y + 22], [x - 16, y]), 0);
    shape(g, '#2f5a58', poly([x, y - 11], [x + 8, y], [x, y + 11], [x - 8, y]), 0);
  };
  for (let i = 0; i < 15; i++) for (const y of [75, h - 75]) mark(75 + i * (w - 150) / 14, y);
  for (let i = 1; i < 10; i++) for (const x of [75, w - 75]) mark(x, 75 + i * (h - 150) / 10);
  // field: stars round a medallion with a crescent moon
  for (let i = 0; i < 70; i++) {
    const x = 160 + rng() * (w - 320), y = 160 + rng() * (h - 320);
    if (Math.hypot(x - w / 2, y - h / 2) < 215) continue;
    shape(g, i % 3 ? '#a98a68' : '#d9b97e', oval(x, y, i % 3 ? 4 : 6, i % 3 ? 4 : 6), 0);
  }
  for (const [r, c] of [[196, '#d9b97e'], [186, '#2f5a58'], [140, '#d9b97e'], [132, '#7e2f36']]) shape(g, c, oval(w / 2, h / 2, r, r), 0);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; shape(g, '#d9b97e', oval(w / 2 + Math.cos(a) * 163, h / 2 + Math.sin(a) * 163, 12, 6, a), 0); }
  shape(g, '#ecd7a4', oval(w / 2, h / 2, 82, 82), 0);
  shape(g, '#7e2f36', oval(w / 2 + 34, h / 2 - 14, 70, 70), 0);
  // worn from centuries of feet
  wash(g, rng, 0, 0, w, h, ['#c9a88a', '#2b1820'], 90, 0.1);
});

// ---------- the family ----------

const SKIN = '#ecdfd2', SKIN_SHADE = '#cdb8b4';

// A head, 36 units to each side of its middle, `s` its size: soft, pale, slightly pointed ears, a small smile. `tilt` is
// how far it leans while dozing. Its open eyes are painted apart (gaze), after the dark, so that they shine in it.
function head(g, [x, y, s, look]) {
  g.save(); g.translate(x, y); if (!cold) g.rotate(look.tilt || 0); g.scale(s, s);
  drawHead(g, look);
  g.restore();
}
const FACE = (c) => { c.moveTo(-37, -4); c.bezierCurveTo(-39, 27, -18, 46, 0, 46); c.bezierCurveTo(18, 46, 39, 27, 37, -4); c.bezierCurveTo(37, -40, 22, -54, 0, -54); c.bezierCurveTo(-22, -54, -37, -40, -37, -4); };
function drawHead(g, { hair, style, smile = 9, beard, glasses, hat }) {
  const both = (fn) => { fn(-1); fn(1); };
  if (style === 'updo') { shape(g, hair, oval(0, -66, 19, 17), 3); shape(g, hair, oval(0, -12, 45, 47), 3); }
  both((d) => shape(g, SKIN, (c) => { c.moveTo(d * 33, -10); c.quadraticCurveTo(d * 42, -14, d * 48, -23); c.quadraticCurveTo(d * 49, 4, d * 34, 13); }, 3));
  shape(g, SKIN, FACE, 3);
  if (cold) {   // one side in shadow
    const dark = g.createLinearGradient(-20, 0, 40, 0); dark.addColorStop(0, 'rgba(18,10,26,0)'); dark.addColorStop(1, 'rgba(18,10,26,.7)');
    g.beginPath(); FACE(g); g.fillStyle = dark; g.fill();
  }
  else both((d) => shape(g, 'rgba(222,112,98,.3)', oval(d * 22, 16, 10, 7), 0));
  if (beard) {
    shape(g, beard, (c) => { c.moveTo(-37, 0); c.quadraticCurveTo(-28, 20, -12, 17); c.lineTo(12, 17); c.quadraticCurveTo(28, 20, 37, 0); c.quadraticCurveTo(44, 40, 20, 58); c.quadraticCurveTo(0, 74, -20, 58); c.quadraticCurveTo(-44, 40, -37, 0); }, 3);
    both((d) => line(g, [[d * 14, 44], [d * 13, 54], [d * 7, 60]], 2, '#b9aca0'));
  }
  // hair
  if (style === 'updo') shape(g, hair, (c) => { c.moveTo(-39, 2); c.quadraticCurveTo(-32, -26, 10, -40); c.quadraticCurveTo(32, -26, 39, 2); c.quadraticCurveTo(48, -60, 0, -60); c.quadraticCurveTo(-48, -60, -39, 2); }, 3);
  if (style === 'slick') shape(g, hair, (c) => { c.moveTo(-38, -4); c.quadraticCurveTo(-33, -32, -20, -33); c.quadraticCurveTo(-6, -32, 0, -23); c.quadraticCurveTo(6, -32, 20, -33); c.quadraticCurveTo(33, -32, 38, -4); c.quadraticCurveTo(46, -62, 0, -62); c.quadraticCurveTo(-46, -62, -38, -4); }, 3);
  if (style === 'mop') { shape(g, hair, oval(0, -40, 36, 22), 3); for (const [x, y, r] of [[-37, -14, 11], [37, -14, 11], [-32, -34, 14], [32, -34, 14], [-17, -50, 15], [17, -50, 15], [0, -56, 15], [-17, -31, 11], [4, -33, 12], [21, -30, 10]]) shape(g, hair, oval(x, y, r, r), 2); }
  if (style === 'cowlick') shape(g, hair, (c) => { c.moveTo(-38, -2); c.quadraticCurveTo(-10, -16, 20, -36); c.quadraticCurveTo(34, -24, 38, -2); c.quadraticCurveTo(46, -56, 14, -61); c.quadraticCurveTo(14, -74, 22, -80); c.quadraticCurveTo(-2, -80, -6, -61); c.quadraticCurveTo(-46, -58, -38, -2); }, 3);
  if (style === 'bald') both((d) => { for (const [x, y, r] of [[37, -14, 10], [40, 0, 11]]) shape(g, hair, oval(d * x, y, r, r), 2.5); });
  // brows, eyes (closed; the open ones come later), nose, mouth
  both((d) => {
    line(g, [[d * 8, -15], [d * 15, -20], [d * 23, -15]], beard ? 5 : 3, beard || hair);
    if (cold) return;
    line(g, [[d * 7, 0], [d * 15, 8], [d * 23, 0]], 3);
    if (style === 'updo') { line(g, [[d * 21, 3], [d * 26, 6]], 2.2); line(g, [[d * 17, 5], [d * 20, 10]], 2.2); }
  });
  line(g, [[-3, 12], [1, 16], [5, 12]], 2.6, '#a97f78');
  if (glasses && !cold) both((d) => shape(g, null, oval(d * 15, 1, 12.5, 12), 2.5));
  if (glasses && !cold) line(g, [[-3, 0], [3, 0]], 2.5);
  if (beard) both((d) => shape(g, beard, (c) => { c.moveTo(0, 18); c.quadraticCurveTo(d * 16, 14, d * 27, 28); c.quadraticCurveTo(d * 12, 32, 0, 25); }, 2.5));
  const my = beard ? 32 : 27;
  line(g, [[-smile, my], [0, my + 7], [smile, my]], 3, '#8d3b3b');
  if (hat) { const y = cold ? -36 : 3, up = cold ? 56 : 82; shape(g, '#c9a566', (c) => { c.moveTo(-43, y); c.bezierCurveTo(-43, y - up, 43, y - up, 43, y); }, 3.5); shape(g, '#8f3038', (c) => c.rect(-42, y - 14, 84, 12), 2.5); shape(g, '#c9a566', oval(0, y, 68, 12), 3.5); }   // dozing, it has slipped over his eyes
}

// the dark, before the eyes are lit in it
function dim(g, w, h) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#b8a6aa'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }

// the open eyes of a head: round, a little too wide, catching a light that isn't in the picture, and fixed on you
function gaze(g, [x, y, s, { glasses }]) {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const d of [-1, 1]) {
    const halo = g.createRadialGradient(d * 15, 0, 2, d * 15, 0, 24);
    halo.addColorStop(0, 'rgba(255,150,60,.5)'); halo.addColorStop(1, 'rgba(255,110,40,0)');
    g.fillStyle = halo; g.fillRect(d * 15 - 24, -24, 48, 48);
    shape(g, 'rgb(255,214,130)', oval(d * 15, 0, 8.5, 7.8), 2.6);
    shape(g, 'rgb(20,6,10)', oval(d * 15, 0, 2.4, 2.8), 0);
    if (glasses) shape(g, null, oval(d * 15, 0, 13, 12.5), 2.5);
  }
  if (glasses) line(g, [[-2, 0], [2, 0]], 2.5);
  g.restore();
}

function torso(g, x, y, w, h, col, neck = SKIN_SHADE) {
  shape(g, neck, poly([x - w * 0.1, y - 24], [x + w * 0.1, y - 24], [x + w * 0.13, y + 26], [x - w * 0.13, y + 26]), 3);
  shape(g, col, (c) => { c.moveTo(x - w * 0.14, y); c.quadraticCurveTo(x - w * 0.5, y + 8, x - w * 0.52, y + h * 0.36); c.lineTo(x - w * 0.56, y + h); c.lineTo(x + w * 0.56, y + h); c.lineTo(x + w * 0.52, y + h * 0.36); c.quadraticCurveTo(x + w * 0.5, y + 8, x + w * 0.14, y); c.quadraticCurveTo(x, y + 26, x - w * 0.14, y); }, 5);
}

// the five of them, who sat down to be painted and nodded off, a blanket over their knees and the cat on top
export const familyPortrait = (awake) => canvas(1024, 768, (g, w, h) => {
  const rng = mulberry32(11);
  g.fillStyle = awake ? '#120c0d' : '#94703f'; g.fillRect(0, 0, w, h);
  wash(g, rng, 0, 0, w, h, awake ? ['#4a2a26', '#0a0608', '#3a2c22', '#1c1a20'] : ['#dcae62', '#7a5a34', '#c08a4a', '#8a6a3c'], 110, 0.3);
  shape(g, '#6d2f3a', (c) => { c.moveTo(0, 0); c.lineTo(230, 0); c.quadraticCurveTo(170, 260, 40, 380); c.lineTo(0, 390); }, 5);   // a gathered curtain
  for (let i = 0; i < 4; i++) line(g, [[50 + i * 48, 0], [40 + i * 34, 180], [6 + i * 8, 330 - i * 12]], 3, '#4a1c28');
  const mum = [418, 206, 1.32, { hair: '#7a3526', style: 'updo', smile: 10, tilt: 0.2 }];
  const dad = [622, 176, 1.38, { hair: '#2f242c', style: 'slick', smile: 10, tilt: -0.17 }];
  const grandpa = [520, 408, 1.3, { hair: '#e4ddd2', style: 'bald', beard: '#efe9df', glasses: true, smile: 7, tilt: 0.1 }];
  const elder = [300, 474, 1.2, { hair: '#7a3526', style: 'mop', smile: 9, tilt: 0.3 }];
  const younger = [742, 484, 1.16, { hair: '#2f242c', style: 'cowlick', smile: 8, tilt: -0.32 }];
  torso(g, 632, 258, 240, 520, '#4a3550');
  shape(g, '#f1e6d2', poly([604, 262], [660, 262], [632, 396]), 3); shape(g, '#a8383e', poly([612, 282], [632, 292], [652, 282], [652, 306], [632, 298], [612, 306]), 3);
  torso(g, 408, 288, 216, 500, '#357069');
  shape(g, '#f1e6d2', (c) => { c.moveTo(368, 294); c.quadraticCurveTo(408, 350, 448, 294); c.quadraticCurveTo(408, 320, 368, 294); }, 3); shape(g, '#d8a44a', oval(408, 334, 10, 13), 3);
  head(g, dad); head(g, mum);
  // grandpa in his armchair, a boy against each side of him
  shape(g, '#8a5535', (c) => { c.moveTo(382, 768); c.lineTo(388, 470); c.quadraticCurveTo(520, 340, 652, 470); c.lineTo(658, 768); }, 5);
  torso(g, 520, 488, 220, 300, '#7d7658');
  torso(g, 292, 552, 178, 280, '#86975e'); shape(g, '#f1e6d2', poly([260, 560], [324, 560], [292, 590]), 3);
  torso(g, 750, 558, 176, 280, '#c07a3c'); shape(g, '#f1e6d2', poly([718, 566], [782, 566], [750, 596]), 3);
  head(g, elder); head(g, younger); head(g, grandpa);
  // the patchwork blanket
  const edge = (x) => 668 + Math.sin(x / 130) * 10;
  for (let i = 0; i < 11; i++) for (let j = 0; j < 2; j++) {
    const x = 170 + i * 62, y = j * 56;
    shape(g, ['#b4483f', '#e0b45c', '#3f7a74', '#d98a4a', '#6b5a86'][(i * 2 + j * 3) % 5], poly([x, edge(x) + y], [x + 62, edge(x + 62) + y], [x + 62, edge(x + 62) + y + 56], [x, edge(x) + y + 56]), 3);
  }
  // the cat, curled up; awake it has raised its head
  const cat = awake ? [566, 628] : [562, 652];
  shape(g, '#2a2228', oval(520, 664, 66, 30), 3); line(g, [[462, 672], [480, 700], [530, 690]], 11, '#2a2228');
  for (const d of [-1, 1]) shape(g, '#2a2228', poly([cat[0] + d * 6, cat[1] - 16], [cat[0] + d * 19, cat[1] - 34], [cat[0] + d * 23, cat[1] - 6]), 3);
  shape(g, '#2a2228', oval(...cat, 25, 21), 3);
  if (!awake) for (const d of [-1, 1]) line(g, [[cat[0] + d * 5, cat[1]], [cat[0] + d * 10, cat[1] + 5], [cat[0] + d * 15, cat[1]]], 2.5, '#d9b97e');
  // varnish: a warm glow, or the dark coming in from the edges
  g.globalCompositeOperation = 'multiply';
  const v = g.createRadialGradient(w / 2, 380, 180, w / 2, 400, 640); v.addColorStop(0, awake ? '#e8dcd4' : '#fff6e2'); v.addColorStop(1, awake ? '#3a2a30' : '#bd9468');
  g.fillStyle = v; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
  if (awake) for (const p of [mum, dad, grandpa, elder, younger, [...cat, 0.6, {}]]) gaze(g, p);
}, { awake });

// a picnic, at the only hour that suits them, and the nap after it
export const moonPicnic = (awake) => canvas(768, 512, (g, w, h) => {
  const rng = mulberry32(21);
  const sky = g.createLinearGradient(0, 0, 0, 340); sky.addColorStop(0, awake ? '#07070d' : '#26345a'); sky.addColorStop(1, awake ? '#35232c' : '#8a86a8');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  wash(g, rng, 0, 0, w, 330, ['#4b5b86', '#1f2a4a', '#9c94b0'], 60, 0.25);
  for (let i = 0; i < 40; i++) shape(g, '#f4ead0', oval(rng() * w, rng() * 230, 2, 2), 0);
  shape(g, awake ? 'rgba(170,50,40,.28)' : 'rgba(255,240,200,.25)', oval(620, 100, 84, 84), 0); shape(g, awake ? 'rgb(176,74,58)' : '#fbeec4', oval(620, 100, 52, 52), 3);
  shape(g, '#56694f', (c) => { c.moveTo(0, 330); c.quadraticCurveTo(220, 240, 460, 310); c.quadraticCurveTo(640, 350, w, 280); c.lineTo(w, h); c.lineTo(0, h); }, 4);
  shape(g, '#738a5c', (c) => { c.moveTo(0, 410); c.quadraticCurveTo(300, 330, w, 390); c.lineTo(w, h); c.lineTo(0, h); }, 4);
  line(g, [[100, 390], [96, 270], [116, 170]], 18, '#4a3328'); for (const [x, y, r] of [[116, 140, 78], [56, 180, 54], [176, 180, 56]]) shape(g, '#3f5a4c', oval(x, y, r, r * 0.8), 4);
  shape(g, '#e9ddc4', poly([210, 420], [620, 412], [690, 486], [160, 494]), 4);
  for (let i = 0; i < 6; i++) line(g, [[250 + i * 66, 419], [214 + i * 84, 491]], 5, '#b4483f');
  const people = [   // x, ground, size, coat, look
    [330, 442, 0.68, '#357069', { hair: '#7a3526', style: 'updo', tilt: 0.24 }], [424, 440, 0.72, '#4a3550', { hair: '#2f242c', style: 'slick', tilt: -0.2 }],
    [540, 446, 0.68, '#7d7658', { hair: '#e4ddd2', style: 'bald', beard: '#efe9df', glasses: true, smile: 7, tilt: 0.16 }],
    [250, 470, 0.54, '#86975e', { hair: '#7a3526', style: 'mop', tilt: 0.3 }], [622, 472, 0.54, '#c07a3c', { hair: '#2f242c', style: 'cowlick', tilt: -0.34 }],
  ].map(([x, y, s, coat, look]) => {
    shape(g, coat, (c) => { c.moveTo(x - 62 * s, y); c.quadraticCurveTo(x - 50 * s, y - 104 * s, x, y - 104 * s); c.quadraticCurveTo(x + 50 * s, y - 104 * s, x + 62 * s, y); c.closePath(); }, 3.5);
    return [x + (awake ? 0 : look.tilt * 26 * s), y - 134 * s, s, look];
  });
  for (const p of people) head(g, p);
  shape(g, '#a56a3c', poly([452, 456], [502, 454], [498, 480], [456, 482]), 4); line(g, [[454, 456], [476, 424], [500, 454]], 4);
  if (awake) { dim(g, w, h); for (const p of people) gaze(g, p); }
}, { awake });

// grandpa's proudest day, most of it slept through
export const grandpaFishing = (awake) => canvas(512, 640, (g, w, h) => {
  const rng = mulberry32(31);
  g.fillStyle = awake ? '#1d1719' : '#b3a47c'; g.fillRect(0, 0, w, h);
  wash(g, rng, 0, 0, w, 330, awake ? ['#5a3a34', '#120d10', '#3a3032'] : ['#ecc98a', '#9a9a80', '#d6a066'], 60, 0.3);
  shape(g, '#5c7568', (c) => { c.moveTo(0, 300); c.quadraticCurveTo(120, 210, 250, 290); c.quadraticCurveTo(380, 230, w, 300); c.lineTo(w, 360); c.lineTo(0, 360); }, 4);
  shape(g, '#4d7480', (c) => c.rect(0, 340, w, 300), 4);
  wash(g, rng, 0, 345, w, 290, awake ? ['#2a2226', '#0d0a0e', '#6a2a28'] : ['#85a7a4', '#2d5061', '#d8c491'], 50, 0.3);
  for (let i = 0; i < 12; i++) { const x = rng() * w, y = 370 + rng() * 240; line(g, [[x, y], [x + 24, y - 6], [x + 50, y]], 3, '#a9c4bd'); }
  torso(g, 226, 330, 176, 190, '#7d7658');
  shape(g, '#7a4b30', (c) => { c.moveTo(74, 478); c.lineTo(400, 478); c.quadraticCurveTo(380, 566, 320, 568); c.lineTo(154, 568); c.quadraticCurveTo(100, 566, 74, 478); }, 6);
  shape(g, '#a63c36', (c) => c.rect(182, 322, 88, 26), 4);
  const him = [226, 252, 1.3, { hair: '#e4ddd2', style: 'bald', beard: '#efe9df', glasses: true, smile: 8, tilt: 0.16, hat: true }];
  head(g, him);
  line(g, [[286, 430], [366, 310], [444, 210]], 6); line(g, [[444, 210], [446, 320]], 2.5);
  if (awake) {   // what is left of it
    shape(g, '#e6dcc4', oval(446, 328, 8, 9), 3); line(g, [[446, 336], [446, 366]], 3.5, '#e6dcc4');
    for (let i = 0; i < 4; i++) line(g, [[438 + i, 342 + i * 6], [454 - i, 342 + i * 6]], 3, '#e6dcc4');
    line(g, [[437, 373], [446, 364], [455, 373]], 3, '#e6dcc4');
    dim(g, w, h); gaze(g, him);
  } else { shape(g, '#d98a4a', (c) => { c.ellipse(446, 338, 11, 18, 0, 0, 7); }, 3); shape(g, '#d98a4a', poly([446, 354], [436, 370], [456, 370]), 3); }   // a very small fish
}, { awake });

// the boys' own version of the family portrait
export const boysDrawing = (awake) => canvas(512, 384, (g, w, h) => {
  const rng = mulberry32(5);
  g.fillStyle = awake ? '#cbbfa8' : '#f0e4c8'; g.fillRect(0, 0, w, h);
  wash(g, rng, 0, 0, w, h, ['#d9c49a', '#fff6e0'], 30, 0.25);
  const crayon = (pts, col, wd = 7) => { for (let k = 0; k < 2; k++) line(g, pts.map(([x, y]) => [x + rng() * 5, y + rng() * 5]), wd, col); };
  const guy = (x, y, s, col, tall) => {
    crayon([[x, y - tall], [x, y - 28 * s]], col, 13);
    crayon([[x, y - 28 * s], [x - 16 * s, y]], col); crayon([[x, y - 28 * s], [x + 16 * s, y]], col);
    crayon([[x - 26 * s, y - tall * 0.62], [x, y - tall * 0.8], [x + 26 * s, y - tall * 0.62]], col);
    const fy = y - tall - 20 * s;
    shape(g, '#f6ead2', oval(x, fy, 21 * s, 21 * s), 6);
    line(g, [[x - 9 * s, fy + 6 * s], [x, fy + 15 * s], [x + 9 * s, fy + 6 * s]], 4, '#a63c36');
    for (const d of [-1, 1]) {   // asleep, shut; awake, wide open and coloured in hard
      if (awake) { shape(g, 'rgb(20,6,10)', oval(x + d * 8 * s, fy - 4 * s, 6.5 * s, 7 * s), 0); shape(g, 'rgb(240,150,50)', oval(x + d * 8 * s, fy - 4 * s, 2.8 * s, 2.8 * s), 0); }
      else line(g, [[x + d * 4 * s, fy - 5 * s], [x + d * 8 * s, fy - 1 * s], [x + d * 13 * s, fy - 5 * s]], 3);
    }
  };
  crayon([[10, 336], [250, 328], [502, 338]], '#6f8f4a', 12);
  guy(90, 330, 1, '#2f7a74', 120); guy(180, 330, 1.05, '#5b3f7a', 140); guy(268, 330, 1, '#8a7a4a', 104); guy(344, 332, 0.8, '#d9822b', 76); guy(414, 332, 0.75, '#4a8a3a', 64);
  shape(g, '#f3c13a', oval(446, 62, 32, 32), 0); shape(g, awake ? 'rgb(203,191,168)' : '#f0e4c8', oval(458, 54, 27, 27), 0);
  g.fillStyle = '#2c1a1c'; for (const [x, y] of [[70, 60], [330, 70]]) { g.beginPath(); batPath(g, x, y, 1.3); g.fill(); }
}, { awake });

// the door post: two boys measured over a few centuries, and not much taller for it
export const heightMarks = () => canvas(128, 768, (g, w, h) => {
  const rng = mulberry32(8);
  g.fillStyle = '#8a5a3a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { const x = rng() * w; line(g, [[x, 0], [x + rng() * 16 - 8, h / 2], [x + rng() * 10 - 5, h]], 1.5, i % 2 ? '#74482c' : '#9c6c48'); }
  g.textBaseline = 'bottom'; g.font = '600 30px Caveat, cursive';
  const marks = (x, col, list) => list.forEach(([year, y]) => { line(g, [[x, y], [x + 46, y - 2 + rng() * 4]], 4, col); g.fillStyle = col; g.fillText(year, x, y - 1); });
  marks(10, '#f0e0b8', [['1612', 520], ['1688', 474], ['1750', 440], ['1831', 412], ['1904', 390], ['1987', 374]]);
  marks(70, '#efb98a', [['1640', 610], ['1702', 562], ['1766', 530], ['1849', 506], ['1922', 488], ['2009', 474]]);
});
