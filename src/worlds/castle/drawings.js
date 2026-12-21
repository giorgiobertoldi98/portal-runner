// The castle's drawn surfaces: wallpaper, rug, the family's paintings, the boys' height marks.
// Painted on canvases in the game's hand (ink outlines over watercolour washes), so no image files are needed.
// Pictures of the family take `awake`: the same picture as it looks once they are up, the paint gone cold (tone), the
// background dark, and the faces no longer the ones you remember (head).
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

// a head: pale, slightly pointed ears, a small closed smile. In an awake picture it is longer, waxen, hollow round the
// eyes, and smiling a little too widely.
function head(g, x, y, s, look) {
  if (!cold) return drawHead(g, x, y, s, look);
  g.save(); g.translate(x, y - 6 * s); g.scale(0.95, 1.17);
  drawHead(g, 0, 0, s, look);
  g.restore();
}
function drawHead(g, x, y, s, { hair, style, brow = 0, smile = 10, beard, glasses }) {
  const e = (dx, dy, rx, ry, rot) => oval(x + dx * s, y + dy * s, rx * s, ry * s, rot);
  if (style === 'updo') { shape(g, hair, e(0, -52, 26, 24)); shape(g, hair, e(0, -16, 47, 48)); }
  for (const d of [-1, 1]) shape(g, SKIN, poly([x + d * 33 * s, y - 8 * s], [x + d * 50 * s, y - 24 * s], [x + d * 35 * s, y + 14 * s]), 3);
  shape(g, SKIN, (c) => { c.moveTo(x - 36 * s, y - 14 * s); c.bezierCurveTo(x - 38 * s, y + 24 * s, x - 18 * s, y + 48 * s, x, y + 50 * s); c.bezierCurveTo(x + 18 * s, y + 48 * s, x + 38 * s, y + 24 * s, x + 36 * s, y - 14 * s); c.bezierCurveTo(x + 32 * s, y - 56 * s, x - 32 * s, y - 56 * s, x - 36 * s, y - 14 * s); });
  if (!cold) for (const d of [-1, 1]) shape(g, 'rgba(214,120,112,.28)', e(d * 20, 16, 10, 7), 0);
  else for (const d of [-1, 1]) {   // hollow cheeks, and eyes sunk in shadow
    shape(g, 'rgba(70,58,74,.3)', e(d * 25, 19, 7, 17, d * 0.35), 0);
    shape(g, 'rgba(92,72,88,.34)', e(d * 15, -1, 14, 13), 0); shape(g, 'rgba(58,36,50,.5)', e(d * 14.5, 0, 10.5, 9.5), 0);
  }
  // hair
  if (style === 'updo') shape(g, hair, (c) => { c.moveTo(x - 40 * s, y - 2 * s); c.quadraticCurveTo(x - 30 * s, y - 34 * s, x + 4 * s, y - 36 * s); c.quadraticCurveTo(x + 30 * s, y - 30 * s, x + 40 * s, y - 2 * s); c.quadraticCurveTo(x + 46 * s, y - 62 * s, x, y - 62 * s); c.quadraticCurveTo(x - 46 * s, y - 62 * s, x - 40 * s, y - 2 * s); });
  if (style === 'slick') shape(g, hair, (c) => { c.moveTo(x - 38 * s, y - 4 * s); c.lineTo(x - 30 * s, y - 26 * s); c.lineTo(x, y - 14 * s); c.lineTo(x + 30 * s, y - 26 * s); c.lineTo(x + 38 * s, y - 4 * s); c.quadraticCurveTo(x + 46 * s, y - 62 * s, x, y - 62 * s); c.quadraticCurveTo(x - 46 * s, y - 62 * s, x - 38 * s, y - 4 * s); });
  if (style === 'mop') shape(g, hair, (c) => { c.moveTo(x - 42 * s, y + 4 * s); for (let i = 0; i <= 6; i++) c.lineTo(x + (-36 + i * 12) * s, y + (i % 2 ? -12 : -26) * s); c.lineTo(x + 42 * s, y + 4 * s); c.quadraticCurveTo(x + 54 * s, y - 60 * s, x + 6 * s, y - 64 * s); c.quadraticCurveTo(x - 54 * s, y - 64 * s, x - 42 * s, y + 4 * s); });
  if (style === 'cowlick') shape(g, hair, (c) => { c.moveTo(x - 38 * s, y - 6 * s); c.quadraticCurveTo(x - 8 * s, y - 20 * s, x + 24 * s, y - 34 * s); c.lineTo(x + 38 * s, y - 6 * s); c.quadraticCurveTo(x + 44 * s, y - 56 * s, x + 12 * s, y - 60 * s); c.lineTo(x + 16 * s, y - 80 * s); c.lineTo(x - 6 * s, y - 60 * s); c.quadraticCurveTo(x - 46 * s, y - 56 * s, x - 38 * s, y - 6 * s); });
  if (style === 'bald') for (const d of [-1, 1]) shape(g, hair, e(d * 36, -4, 10, 19, d * 0.25), 3);
  // eyes, brows, nose
  for (const d of [-1, 1]) {
    if (cold) { shape(g, 'rgb(222,208,190)', e(d * 14, -2, 7.5, 5.2), 2.5); shape(g, 'rgb(34,8,12)', e(d * 14, -2, 4.3, 4.7), 0); shape(g, 'rgb(236,190,170)', e(d * 14 + 1.4, -3.6, 1, 1), 0); }
    else { shape(g, '#fff8ee', e(d * 14, -2, 8, 6.5), 2.5); shape(g, '#5a2a2a', e(d * 14, -1, 3.8, 4.4), 0); }
    line(g, [[x + d * 6 * s, y + (-15 + brow) * s], [x + d * 14 * s, y - 20 * s], [x + d * 23 * s, y - 14 * s]], 4 * s, style === 'bald' ? hair : INK);
  }
  line(g, [[x, y + 2 * s], [x + 5 * s, y + 12 * s], [x - 2 * s, y + 13 * s]], 3 * s, '#a98a86');
  if (glasses) for (const d of [-1, 1]) shape(g, null, e(d * 14, -1, 12, 11), 3 * s);
  if (beard) shape(g, beard, (c) => { c.moveTo(x, y + 16 * s); c.quadraticCurveTo(x + 26 * s, y + 14 * s, x + 36 * s, y + 28 * s); c.quadraticCurveTo(x + 16 * s, y + 32 * s, x, y + 24 * s); c.quadraticCurveTo(x - 16 * s, y + 32 * s, x - 36 * s, y + 28 * s); c.quadraticCurveTo(x - 26 * s, y + 14 * s, x, y + 16 * s); }, 3);
  if (!cold) { line(g, [[x - smile * s, y + 29 * s], [x, y + 36 * s], [x + smile * s, y + 28 * s]], 3.5 * s, '#8d3b3b'); return; }
  const m = Math.min(21, smile * 0.7 + 10);   // the smile, wider, and just open enough to show the teeth
  shape(g, 'rgb(52,10,16)', (c) => { c.moveTo(x - m * s, y + 21 * s); c.quadraticCurveTo(x, y + 33 * s, x + m * s, y + 21 * s); c.quadraticCurveTo(x, y + 42 * s, x - m * s, y + 21 * s); }, 2.5);
  shape(g, 'rgb(236,226,204)', (c) => { c.moveTo(x - m * 0.72 * s, y + 25.5 * s); c.quadraticCurveTo(x, y + 32.5 * s, x + m * 0.72 * s, y + 25.5 * s); c.quadraticCurveTo(x, y + 36.5 * s, x - m * 0.72 * s, y + 25.5 * s); }, 0);
  for (const d of [-1, 1]) shape(g, 'rgb(236,226,204)', poly([x + d * m * 0.56 * s, y + 27 * s], [x + d * m * 0.3 * s, y + 29 * s], [x + d * m * 0.42 * s, y + 35.5 * s]), 0);
}

function torso(g, x, y, w, h, col, neck = SKIN_SHADE) {
  shape(g, neck, poly([x - w * 0.1, y - 24], [x + w * 0.1, y - 24], [x + w * 0.13, y + 26], [x - w * 0.13, y + 26]), 3);
  shape(g, col, (c) => { c.moveTo(x - w * 0.14, y); c.quadraticCurveTo(x - w * 0.5, y + 8, x - w * 0.52, y + h * 0.36); c.lineTo(x - w * 0.56, y + h); c.lineTo(x + w * 0.56, y + h); c.lineTo(x + w * 0.52, y + h * 0.36); c.quadraticCurveTo(x + w * 0.5, y + 8, x + w * 0.14, y); c.quadraticCurveTo(x, y + 26, x - w * 0.14, y); }, 5);
}

// the five of them, dressed up and slightly uncomfortable about it
export const familyPortrait = (awake) => canvas(1024, 768, (g, w, h) => {
  const rng = mulberry32(11);
  g.fillStyle = awake ? '#120c0d' : '#8a7350'; g.fillRect(0, 0, w, h);
  wash(g, rng, 0, 0, w, h, awake ? ['#4a2a26', '#0a0608', '#3a2c22', '#1c1a20'] : ['#c9a566', '#5d5238', '#a5814d', '#4a5a4c'], 110, 0.3);
  shape(g, '#6d2f3a', (c) => { c.moveTo(0, 0); c.lineTo(230, 0); c.quadraticCurveTo(170, 260, 40, 380); c.lineTo(0, 390); }, 5);   // a gathered curtain
  for (let i = 0; i < 4; i++) line(g, [[50 + i * 48, 0], [40 + i * 34, 180], [6 + i * 8, 330 - i * 12]], 3, '#4a1c28');
  // dad: tall, burgundy waistcoat
  torso(g, 668, 262, 230, 520, '#3a2c3e');
  shape(g, '#f1e6d2', poly([640, 266], [696, 266], [668, 400]), 3); shape(g, '#8f3038', poly([652, 292], [684, 292], [668, 312], [690, 330], [646, 330], [668, 312]), 3);
  head(g, 668, 184, 1.3, { hair: '#2a2028', style: 'slick', brow: 3, smile: 11 });
  // mom: teal dress, cameo
  torso(g, 372, 290, 206, 500, '#2f625f');
  shape(g, '#f1e6d2', (c) => { c.moveTo(332, 296); c.quadraticCurveTo(372, 352, 412, 296); c.quadraticCurveTo(372, 322, 332, 296); }, 3); shape(g, '#d8a44a', oval(372, 336, 10, 13), 3);
  head(g, 372, 212, 1.24, { hair: '#6b2f26', style: 'updo', smile: 13 });
  // grandpa, seated in the middle, in the scarf he knitted himself
  shape(g, '#7a4b30', (c) => { c.moveTo(392, 768); c.lineTo(398, 470); c.quadraticCurveTo(520, 380, 642, 470); c.lineTo(648, 768); }, 5);
  torso(g, 520, 500, 214, 300, '#6f6a55');
  for (let i = 0; i < 7; i++) shape(g, i % 2 ? '#d9a441' : '#a63c36', poly([462 + i * 17, 494 + Math.sin(i / 6 * 3.1) * 20], [480 + i * 17, 494 + Math.sin((i + 1) / 6 * 3.1) * 20], [480 + i * 17, 524 + Math.sin((i + 1) / 6 * 3.1) * 22], [462 + i * 17, 524 + Math.sin(i / 6 * 3.1) * 22]), 3);
  for (let i = 0; i < 5; i++) shape(g, i % 2 ? '#a63c36' : '#d9a441', poly([548, 540 + i * 30], [582, 538 + i * 30], [584, 568 + i * 30], [550, 570 + i * 30]), 3);
  head(g, 520, 424, 1.2, { hair: '#ddd6cc', style: 'bald', beard: '#ece6dc', glasses: true, brow: -2, smile: 8 });
  // the boys: one behaving, one not
  torso(g, 236, 582, 168, 260, '#7a8a5a'); shape(g, '#f1e6d2', poly([204, 590], [268, 590], [236, 622]), 3);
  head(g, 236, 512, 1.08, { hair: '#6b2f26', style: 'mop', smile: 17 });
  torso(g, 806, 566, 172, 280, '#b0713a'); shape(g, '#f1e6d2', poly([774, 574], [838, 574], [806, 606]), 3);
  head(g, 806, 494, 1.12, { hair: '#2a2028', style: 'cowlick', smile: 9 });
  shape(g, '#c98f4e', poly([318, 700], [330, 640], [352, 626], [372, 640], [358, 654], [352, 700]), 4);   // a toy horse, held up for the painter
  shape(g, SKIN, oval(320, 700, 20, 17), 4);
  // varnish
  g.globalCompositeOperation = 'multiply';
  const v = g.createRadialGradient(w / 2, h / 2, 220, w / 2, h / 2, 680); v.addColorStop(0, awake ? '#fff6ea' : '#fff3da'); v.addColorStop(1, awake ? '#7d6a66' : '#b8936a');
  g.fillStyle = v; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
}, { awake });

// a picnic, at the only hour that suits them
export const moonPicnic = (awake) => canvas(768, 512, (g, w, h) => {
  const rng = mulberry32(21);
  const sky = g.createLinearGradient(0, 0, 0, 340); sky.addColorStop(0, awake ? '#07070d' : '#26345a'); sky.addColorStop(1, awake ? '#35232c' : '#7d7f9c');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  wash(g, rng, 0, 0, w, 330, ['#4b5b86', '#1f2a4a', '#9c94b0'], 60, 0.25);
  for (let i = 0; i < 40; i++) shape(g, '#f4ead0', oval(rng() * w, rng() * 230, 2, 2), 0);
  shape(g, awake ? 'rgba(170,50,40,.28)' : 'rgba(255,240,200,.25)', oval(560, 110, 88, 88), 0); shape(g, awake ? 'rgb(176,74,58)' : '#fbeec4', oval(560, 110, 54, 54), 3);
  shape(g, '#56694f', (c) => { c.moveTo(0, 330); c.quadraticCurveTo(220, 240, 460, 310); c.quadraticCurveTo(640, 350, w, 280); c.lineTo(w, h); c.lineTo(0, h); }, 4);
  shape(g, '#738a5c', (c) => { c.moveTo(0, 410); c.quadraticCurveTo(300, 330, w, 390); c.lineTo(w, h); c.lineTo(0, h); }, 4);
  line(g, [[120, 390], [116, 270], [136, 170]], 18, '#4a3328'); for (const [x, y, r] of [[136, 150, 78], [76, 190, 54], [196, 190, 56]]) shape(g, '#3f5a4c', oval(x, y, r, r * 0.8), 4);
  shape(g, '#e9ddc4', poly([300, 420], [560, 412], [610, 470], [264, 480]), 4);
  for (let i = 0; i < 5; i++) line(g, [[322 + i * 54, 419], [300 + i * 66, 478]], 5, '#b4483f');
  const sit = (x, y, s, body, hair) => { shape(g, body, (c) => { c.moveTo(x - 34 * s, y); c.quadraticCurveTo(x - 24 * s, y - 70 * s, x, y - 70 * s); c.quadraticCurveTo(x + 24 * s, y - 70 * s, x + 34 * s, y); }, 4); shape(g, SKIN, oval(x, y - 88 * s, 18 * s, 20 * s), 3); shape(g, hair, (c) => { c.arc(x, y - 92 * s, 20 * s, Math.PI, 0); }, 3);
    // awake, they have all looked up from the picnic
    if (awake) { for (const d of [-1, 1]) shape(g, 'rgb(24,10,16)', oval(x + d * 7 * s, y - 86 * s, 4.6 * s, 5.4 * s), 0); line(g, [[x - 9 * s, y - 78 * s], [x, y - 71 * s], [x + 9 * s, y - 78 * s]], 2.5, 'rgb(110,16,20)'); } };
  sit(330, 424, 1, '#2f625f', '#6b2f26'); sit(520, 420, 1.08, '#3a2c3e', '#2a2028'); sit(424, 414, 0.95, '#8b8468', '#ddd6cc');
  sit(620, 452, 0.68, '#b0713a', '#2a2028'); sit(258, 462, 0.66, '#7a8a5a', '#6b2f26');
  shape(g, '#a56a3c', poly([416, 446], [466, 444], [462, 470], [420, 472]), 4); line(g, [[418, 446], [440, 414], [464, 444]], 4);
}, { awake });

// grandpa's proudest day
export const grandpaFishing = (awake) => canvas(512, 640, (g, w, h) => {
  const rng = mulberry32(31);
  g.fillStyle = awake ? '#1d1719' : '#a7a184'; g.fillRect(0, 0, w, h);
  wash(g, rng, 0, 0, w, 330, awake ? ['#5a3a34', '#120d10', '#3a3032'] : ['#d8c491', '#7f8b7c', '#c49a6a'], 60, 0.3);
  shape(g, '#5c7568', (c) => { c.moveTo(0, 300); c.quadraticCurveTo(120, 210, 250, 290); c.quadraticCurveTo(380, 230, w, 300); c.lineTo(w, 360); c.lineTo(0, 360); }, 4);
  shape(g, '#4d7480', (c) => c.rect(0, 340, w, 300), 4);
  wash(g, rng, 0, 345, w, 290, awake ? ['#2a2226', '#0d0a0e', '#6a2a28'] : ['#85a7a4', '#2d5061', '#d8c491'], 50, 0.3);
  for (let i = 0; i < 12; i++) { const x = rng() * w, y = 370 + rng() * 240; line(g, [[x, y], [x + 24, y - 6], [x + 50, y]], 3, '#a9c4bd'); }
  shape(g, '#7a4b30', (c) => { c.moveTo(90, 470); c.lineTo(400, 470); c.quadraticCurveTo(380, 550, 320, 552); c.lineTo(160, 552); c.quadraticCurveTo(110, 550, 90, 470); }, 6);
  torso(g, 236, 330, 150, 142, '#6f6a55');
  shape(g, '#a63c36', (c) => c.rect(196, 326, 80, 24), 4);
  head(g, 236, 268, 0.98, { hair: '#ddd6cc', style: 'bald', beard: '#ece6dc', glasses: true, smile: 14 });
  shape(g, '#c9a566', oval(236, 220, 70, 14), 4); shape(g, '#c9a566', (c) => { c.arc(236, 218, 38, Math.PI, 0); }, 4);
  line(g, [[290, 410], [360, 300], [440, 210]], 6); line(g, [[440, 210], [444, 320]], 2.5);
  if (awake) {   // what is left of it
    shape(g, '#e6dcc4', oval(444, 328, 8, 9), 3); line(g, [[444, 336], [444, 366]], 3.5, '#e6dcc4');
    for (let i = 0; i < 4; i++) line(g, [[436 + i, 342 + i * 6], [452 - i, 342 + i * 6]], 3, '#e6dcc4');
    line(g, [[435, 373], [444, 364], [453, 373]], 3, '#e6dcc4');
  } else { shape(g, '#d98a4a', (c) => { c.ellipse(444, 338, 11, 18, 0, 0, 7); }, 3); shape(g, '#d98a4a', poly([444, 354], [434, 370], [454, 370]), 3); }   // a very small fish
}, { awake });

// the boys' own version of the family portrait. Awake, there is someone new in it: a green coat, an orange scarf
export const boysDrawing = (awake) => canvas(512, 384, (g, w, h) => {
  const rng = mulberry32(5);
  g.fillStyle = awake ? '#cbbfa8' : '#f0e4c8'; g.fillRect(0, 0, w, h);
  wash(g, rng, 0, 0, w, h, ['#d9c49a', '#fff6e0'], 30, 0.25);
  const crayon = (pts, col, wd = 7) => { for (let k = 0; k < 2; k++) line(g, pts.map(([x, y]) => [x + rng() * 5, y + rng() * 5]), wd, col); };
  const guy = (x, y, s, col, tall) => {
    crayon([[x, y - tall], [x, y - 28 * s]], col, 13);
    crayon([[x, y - 28 * s], [x - 16 * s, y]], col); crayon([[x, y - 28 * s], [x + 16 * s, y]], col);
    crayon([[x - 26 * s, y - tall * 0.62], [x, y - tall * 0.8], [x + 26 * s, y - tall * 0.62]], col);
    shape(g, null, oval(x, y - tall - 20 * s, 20 * s, 20 * s), 6);
    if (awake) { for (let i = 0; i < 7; i++) line(g, [[x + (-14 + i * 4) * s, y - tall - (i % 2 ? 7 : 16) * s], [x + (-10 + i * 4) * s, y - tall - (i % 2 ? 16 : 7) * s]], 3.5, '#a63c36'); for (const d of [-1, 1]) shape(g, INK, oval(x + d * 8 * s, y - tall - 26 * s, 5.5 * s, 6.5 * s), 0); return; }
    line(g, [[x - 9 * s, y - tall - 14 * s], [x, y - tall - 5 * s], [x + 9 * s, y - tall - 14 * s]], 4, '#a63c36');
    for (const d of [-1, 1]) { shape(g, INK, oval(x + d * 7 * s, y - tall - 25 * s, 2.5, 3), 0); line(g, [[x + d * 5 * s, y - tall - 10 * s], [x + d * 4 * s, y - tall - 3 * s]], 3); }
  };
  crayon([[10, 336], [250, 328], [502, 338]], '#6f8f4a', 12);
  guy(90, 330, 1, '#2f7a74', 120); guy(180, 330, 1.05, '#5b3f7a', 140); guy(268, 330, 1, '#8a7a4a', 104); guy(344, 332, 0.8, '#d9822b', 76); guy(414, 332, 0.75, '#4a8a3a', 64);
  if (awake) {   // you: in colours still fresh, drawn after everyone else
    cold = false;
    crayon([[478, 250], [478, 302]], '#5f9a4a', 17); crayon([[478, 302], [468, 332]], '#5f9a4a'); crayon([[478, 302], [489, 332]], '#5f9a4a'); crayon([[458, 280], [478, 264], [498, 280]], '#5f9a4a');
    shape(g, '#5f9a4a', oval(478, 232, 17, 18), 5); shape(g, INK, oval(478, 228, 12, 5), 0); crayon([[464, 247], [492, 247]], '#e07a2a', 8);
    cold = true;
  }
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
