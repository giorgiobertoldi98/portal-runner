// The family's paintings, drawn on canvases: scenes of their simple life (a portrait in the garden, fishing with
// grandpa, the boys' kite, a kitchen still life, the grandparents' wedding, and a child's crayon drawing). Each is
// drawn twice from the same composition: asleep as painted, awake with a few small changes that make sense for a
// family of vampires (night falls, the skin pales, the eyes redden, the reflections are gone, the garlic is gone).
import { mulberry32 } from '../../engine/noise.js';

// the family: the same faces in every painting
const FAMILY = {
  dad: { skin: '#e9b48f', hair: '#3a2416', style: 'short', top: '#3d5a80', bottom: '#2b2f3a', h: 1 },
  mum: { skin: '#f0c3a0', hair: '#7a3b1e', style: 'long', top: '#b5485d', bottom: '#b5485d', dress: true, h: 0.93 },
  nonno: { skin: '#e2ae8c', hair: '#e8e8e8', style: 'bald', top: '#6b7f4a', bottom: '#4a4038', h: 0.9, cane: true },
  nonna: { skin: '#eebfa0', hair: '#f2f2f2', style: 'bun', top: '#8a6aa8', bottom: '#8a6aa8', dress: true, h: 0.82 },
  big: { skin: '#f2c6a4', hair: '#5a3418', style: 'short', top: '#e0a43a', bottom: '#3d4a66', h: 0.6 },
  small: { skin: '#f4caa8', hair: '#c98a3a', style: 'curly', top: '#5aa06a', bottom: '#3d4a66', h: 0.48 },
};
const PALE = '#d9dde4';

function sky(g, w, h, awake, y1 = h) {
  const grd = g.createLinearGradient(0, 0, 0, y1);
  if (awake) { grd.addColorStop(0, '#0c1030'); grd.addColorStop(0.7, '#2a2a5a'); grd.addColorStop(1, '#4a3a66'); }
  else { grd.addColorStop(0, '#7fb6e6'); grd.addColorStop(0.7, '#cfe4f2'); grd.addColorStop(1, '#f6e3b8'); }
  g.fillStyle = grd; g.fillRect(0, 0, w, y1);
}
function sunOrMoon(g, x, y, r, awake) {
  const glow = g.createRadialGradient(x, y, r * 0.5, x, y, r * 3);
  glow.addColorStop(0, awake ? 'rgba(230,235,255,0.45)' : 'rgba(255,240,170,0.7)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = glow; g.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
  g.fillStyle = awake ? '#eef0ff' : '#ffe58a'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  if (awake) { g.fillStyle = 'rgba(160,165,190,0.5)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.2, r * 0.25, 0, 7); g.arc(x + r * 0.35, y + r * 0.3, r * 0.18, 0, 7); g.fill(); }
}
function stars(g, w, h, r, n = 60) {
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(255,255,240,${0.4 + r() * 0.6})`; g.fillRect(r() * w, r() * h, 1.6, 1.6); }
}
function cloud(g, x, y, s, awake) {
  g.fillStyle = awake ? 'rgba(90,90,130,0.55)' : 'rgba(255,255,255,0.85)';
  for (const [dx, dy, r] of [[0, 0, 1], [0.9, 0.15, 0.8], [-0.9, 0.2, 0.75], [0.35, -0.45, 0.75]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, 7); g.fill(); }
}
function hill(g, w, y, amp, col, phase = 0) {
  g.fillStyle = col; g.beginPath(); g.moveTo(0, g.canvas.height);
  for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * 0.008 + phase) * amp + Math.sin(x * 0.021 + phase * 2) * amp * 0.4);
  g.lineTo(w, g.canvas.height); g.fill();
}

// a person standing with feet at (x, y), `s` pixels tall
function person(g, who, x, y, s, awake, { wave = false, hold = null } = {}) {
  const P = FAMILY[who], H = s * P.h, skin = awake ? PALE : P.skin;
  const headR = H * 0.11, shoulder = y - H * 0.78, hip = y - H * 0.42;
  g.lineCap = 'round';
  // legs or skirt
  if (P.dress) {
    g.fillStyle = P.bottom; g.beginPath(); g.moveTo(x - H * 0.1, shoulder + H * 0.12); g.lineTo(x + H * 0.1, shoulder + H * 0.12); g.lineTo(x + H * 0.19, y - H * 0.04); g.lineTo(x - H * 0.19, y - H * 0.04); g.fill();
    g.fillStyle = '#2a201a'; g.fillRect(x - H * 0.09, y - H * 0.05, H * 0.07, H * 0.05); g.fillRect(x + H * 0.02, y - H * 0.05, H * 0.07, H * 0.05);
  } else {
    g.strokeStyle = P.bottom; g.lineWidth = H * 0.085;
    g.beginPath(); g.moveTo(x - H * 0.05, hip); g.lineTo(x - H * 0.06, y - H * 0.03); g.moveTo(x + H * 0.05, hip); g.lineTo(x + H * 0.06, y - H * 0.03); g.stroke();
    g.fillStyle = '#2a201a'; g.fillRect(x - H * 0.11, y - H * 0.04, H * 0.09, H * 0.04); g.fillRect(x + H * 0.02, y - H * 0.04, H * 0.09, H * 0.04);
  }
  // body
  g.fillStyle = P.top; g.beginPath();
  g.moveTo(x - H * 0.12, shoulder); g.lineTo(x + H * 0.12, shoulder); g.lineTo(x + H * 0.1, hip + H * 0.04); g.lineTo(x - H * 0.1, hip + H * 0.04); g.fill();
  // arms
  g.strokeStyle = P.top; g.lineWidth = H * 0.07;
  g.beginPath(); g.moveTo(x - H * 0.12, shoulder + H * 0.03); g.lineTo(x - H * 0.17, hip); g.stroke();
  g.beginPath(); g.moveTo(x + H * 0.12, shoulder + H * 0.03);
  const hand = wave ? [x + H * 0.28, shoulder - H * 0.12] : hold || [x + H * 0.17, hip];
  g.lineTo(hand[0], hand[1]); g.stroke();
  g.fillStyle = skin; g.beginPath(); g.arc(x - H * 0.17, hip, H * 0.035, 0, 7); g.arc(hand[0], hand[1], H * 0.035, 0, 7); g.fill();
  if (P.cane) { g.strokeStyle = '#5a3a22'; g.lineWidth = H * 0.025; g.beginPath(); g.moveTo(x - H * 0.17, hip); g.lineTo(x - H * 0.2, y); g.stroke(); }
  // neck and head
  const hy = shoulder - headR * 1.05;
  g.fillStyle = skin; g.fillRect(x - H * 0.03, shoulder - H * 0.04, H * 0.06, H * 0.05);
  g.beginPath(); g.arc(x, hy, headR, 0, 7); g.fill();
  // hair
  g.fillStyle = P.hair;
  if (P.style === 'short') { g.beginPath(); g.arc(x, hy - headR * 0.15, headR * 1.02, Math.PI * 1.05, Math.PI * 1.95); g.fill(); }
  if (P.style === 'curly') for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i * 0.13); g.beginPath(); g.arc(x + Math.cos(a) * headR, hy + Math.sin(a) * headR, headR * 0.38, 0, 7); g.fill(); }
  if (P.style === 'long') { g.beginPath(); g.arc(x, hy - headR * 0.1, headR * 1.08, Math.PI * 0.95, Math.PI * 2.05); g.fill(); g.fillRect(x - headR * 1.08, hy - headR * 0.1, headR * 0.45, headR * 2.1); g.fillRect(x + headR * 0.63, hy - headR * 0.1, headR * 0.45, headR * 2.1); }
  if (P.style === 'bun') { g.beginPath(); g.arc(x, hy - headR * 0.2, headR * 1.02, Math.PI * 1.0, Math.PI * 2.0); g.fill(); g.beginPath(); g.arc(x, hy - headR * 1.15, headR * 0.45, 0, 7); g.fill(); }
  if (P.style === 'bald') { g.fillRect(x - headR * 1.02, hy - headR * 0.3, headR * 0.3, headR * 0.6); g.fillRect(x + headR * 0.72, hy - headR * 0.3, headR * 0.3, headR * 0.6); g.fillStyle = '#e8e8e8'; g.fillRect(x - headR * 0.4, hy + headR * 0.35, headR * 0.8, headR * 0.18); }
  // face: eyes (red and a little glowing when awake), a smile, two small fangs
  const ex = headR * 0.38, ey = hy - headR * 0.05;
  if (awake) {
    const glow = g.createRadialGradient(x, ey, 0, x, ey, headR * 0.9);
    glow.addColorStop(0, 'rgba(255,40,40,0.25)'); glow.addColorStop(1, 'rgba(255,40,40,0)');
    g.fillStyle = glow; g.fillRect(x - headR, ey - headR, headR * 2, headR * 2);
  }
  g.fillStyle = awake ? '#e01828' : '#2a1a12';
  g.beginPath(); g.arc(x - ex, ey, headR * 0.12, 0, 7); g.arc(x + ex, ey, headR * 0.12, 0, 7); g.fill();
  g.strokeStyle = awake ? '#7a2030' : '#8a3a2a'; g.lineWidth = Math.max(1, headR * 0.1);
  g.beginPath(); g.arc(x, hy + headR * 0.22, headR * 0.35, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
  if (awake) {
    g.fillStyle = '#ffffff';
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * headR * 0.2, hy + headR * 0.5); g.lineTo(x + s * headR * 0.12, hy + headR * 0.5); g.lineTo(x + s * headR * 0.16, hy + headR * 0.72); g.fill(); }
  } else {
    g.fillStyle = 'rgba(230,110,110,0.35)'; g.beginPath(); g.arc(x - ex * 1.3, hy + headR * 0.25, headR * 0.18, 0, 7); g.arc(x + ex * 1.3, hy + headR * 0.25, headR * 0.18, 0, 7); g.fill();
  }
  return { headX: x, headY: hy, headR };
}

// painterly finish: dabs of colour over everything, then a varnish that darkens the edges
function finish(g, w, h, r, awake) {
  const img = g.getImageData(0, 0, w, h).data;   // read once: the dabs take the colour under them
  for (let i = 0; i < w * h / 90; i++) {
    const x = r() * w, y = r() * h, k = ((Math.min(h - 1, y | 0) * w) + Math.min(w - 1, x | 0)) * 4;
    g.fillStyle = `rgba(${img[k] + (r() - 0.5) * 30},${img[k + 1] + (r() - 0.5) * 30},${img[k + 2] + (r() - 0.5) * 30},0.35)`;
    g.save(); g.translate(x, y); g.rotate(r() * 3); g.fillRect(-4, -1.5, 8 + r() * 6, 3); g.restore();
  }
  const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, awake ? 'rgba(10,0,20,0.55)' : 'rgba(60,30,0,0.35)');
  g.fillStyle = v; g.fillRect(0, 0, w, h);
}

function tree(g, x, y, s, awake, fruit = false) {
  g.fillStyle = awake ? '#3a2a22' : '#6a4428'; g.fillRect(x - s * 0.07, y - s * 0.55, s * 0.14, s * 0.55);
  const leaves = awake ? ['#1c2a26', '#24342c', '#2a3a30'] : ['#4f8a3a', '#62a046', '#3f7a32'];
  [[0, -0.75, 0.38], [-0.28, -0.6, 0.3], [0.3, -0.62, 0.3], [0, -0.95, 0.28]].forEach(([dx, dy, r], i) => { g.fillStyle = leaves[i % 3]; g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, 7); g.fill(); });
  if (fruit) for (let i = 0; i < 9; i++) { g.fillStyle = awake ? '#7a1020' : '#d8322a'; g.beginPath(); g.arc(x + Math.sin(i * 2.3) * s * 0.35, y - s * (0.6 + Math.cos(i * 1.7) * 0.25), s * 0.035, 0, 7); g.fill(); }
}

const DRAW = {
  // the family in the garden, all six, under the old tree: over the hall's fireplace
  portrait(g, w, h, awake, r) {
    sky(g, w, h, awake, h * 0.7);
    if (awake) stars(g, w, h * 0.5, r);
    sunOrMoon(g, w * 0.82, h * 0.18, h * 0.07, awake);
    if (!awake) { cloud(g, w * 0.2, h * 0.2, h * 0.05, false); cloud(g, w * 0.55, h * 0.12, h * 0.04, false); }
    hill(g, w, h * 0.58, h * 0.03, awake ? '#22303a' : '#8fb070', 1);
    hill(g, w, h * 0.68, h * 0.02, awake ? '#1a2620' : '#6f9a4f', 3);
    tree(g, w * 0.14, h * 0.92, h * 0.9, awake);
    // the castle far away on its hill
    g.fillStyle = awake ? '#3a3448' : '#d8c4a0'; g.fillRect(w * 0.62, h * 0.47, w * 0.1, h * 0.1); g.fillRect(w * 0.64, h * 0.4, w * 0.025, h * 0.08); g.fillRect(w * 0.69, h * 0.42, w * 0.02, h * 0.06);
    if (awake) { g.fillStyle = '#ffd27a'; g.fillRect(w * 0.645, h * 0.43, 3, 4); }
    const S = h * 0.62, y = h * 0.95;
    person(g, 'nonno', w * 0.3, y, S, awake); person(g, 'nonna', w * 0.4, y, S, awake);
    person(g, 'dad', w * 0.53, y, S, awake); person(g, 'mum', w * 0.63, y, S, awake);
    person(g, 'big', w * 0.74, y, S, awake, { wave: true }); person(g, 'small', w * 0.83, y, S, awake);
    // flowers in the grass: closed and grey at night
    for (let i = 0; i < 40; i++) { g.fillStyle = awake ? '#5a5866' : ['#f2d14a', '#f08aa0', '#ffffff'][i % 3]; g.beginPath(); g.arc(r() * w, h * (0.78 + r() * 0.2), awake ? 1.6 : 2.6, 0, 7); g.fill(); }
  },
  // grandpa and the boys fishing from a rowing boat; the lake mirrors them (not when they're awake)
  fishing(g, w, h, awake, r) {
    const water = h * 0.55;
    sky(g, w, h, awake, water);
    if (awake) stars(g, w, water * 0.7, r);
    sunOrMoon(g, w * 0.25, h * 0.2, h * 0.06, awake);
    g.fillStyle = awake ? '#2c2c4a' : '#8aa0c0';
    g.beginPath(); g.moveTo(0, water); [[0.15, 0.3], [0.32, 0.42], [0.5, 0.22], [0.7, 0.4], [0.85, 0.28], [1, 0.38]].forEach(([a, b]) => g.lineTo(w * a, h * b)); g.lineTo(w, water); g.fill();
    g.fillStyle = awake ? '#eef0ff' : '#ffffff';
    for (const [a, b] of [[0.5, 0.22], [0.85, 0.28]]) { g.beginPath(); g.moveTo(w * a, h * b); g.lineTo(w * (a - 0.04), h * (b + 0.06)); g.lineTo(w * (a + 0.04), h * (b + 0.06)); g.fill(); }
    // the lake
    const wg = g.createLinearGradient(0, water, 0, h);
    wg.addColorStop(0, awake ? '#1a2040' : '#6aa0c8'); wg.addColorStop(1, awake ? '#0a1020' : '#2f6a90');
    g.fillStyle = wg; g.fillRect(0, water, w, h - water);
    const bx = w * 0.52, by = h * 0.72, S = h * 0.42;
    const scene = (mirror) => {
      g.save();
      if (mirror) { g.translate(0, by * 2); g.scale(1, -1); g.globalAlpha = 0.35; }
      if (!mirror || !awake) {   // vampires have no reflection: only the boat shows in the water at night
        person(g, 'nonno', bx - w * 0.06, by, S, awake, { hold: [bx + w * 0.02, by - S * 0.45] });
        person(g, 'big', bx + w * 0.05, by, S, awake); person(g, 'small', bx + w * 0.12, by, S, awake, { wave: true });
        if (!mirror) { g.strokeStyle = '#4a3020'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx + w * 0.02, by - S * 0.45); g.lineTo(bx + w * 0.2, by - S * 0.85); g.stroke(); g.strokeStyle = 'rgba(240,240,240,0.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(bx + w * 0.2, by - S * 0.85); g.lineTo(bx + w * 0.26, by + h * 0.05); g.stroke(); }
      }
      g.fillStyle = awake ? '#4a3020' : '#8a5a30';
      g.beginPath(); g.moveTo(bx - w * 0.16, by - h * 0.04); g.lineTo(bx + w * 0.2, by - h * 0.04); g.lineTo(bx + w * 0.16, by + h * 0.02); g.lineTo(bx - w * 0.12, by + h * 0.02); g.fill();
      g.restore();
    };
    scene(true); scene(false);
    g.strokeStyle = awake ? 'rgba(200,210,255,0.25)' : 'rgba(255,255,255,0.35)'; g.lineWidth = 1.5;
    for (let i = 0; i < 26; i++) { const y = water + r() * (h - water), x = r() * w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 12 + r() * 30, y); g.stroke(); }
  },
  // the two boys flying a kite on a hill; at night the kite has turned into a bat
  kite(g, w, h, awake, r) {
    sky(g, w, h, awake);
    if (awake) stars(g, w, h * 0.6, r, 80);
    sunOrMoon(g, w * 0.15, h * 0.18, h * 0.07, awake);
    if (!awake) { cloud(g, w * 0.45, h * 0.15, h * 0.05); cloud(g, w * 0.8, h * 0.3, h * 0.04); }
    hill(g, w, h * 0.7, h * 0.06, awake ? '#1e2a24' : '#7ab45a', 0.5);
    const kx = w * 0.72, ky = h * 0.22;
    g.strokeStyle = awake ? 'rgba(220,220,230,0.6)' : 'rgba(60,40,30,0.8)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(w * 0.42, h * 0.62); g.quadraticCurveTo(w * 0.62, h * 0.5, kx, ky + h * 0.06); g.stroke();
    if (awake) {
      g.fillStyle = '#16121c';
      g.beginPath(); g.moveTo(kx, ky + h * 0.04);
      g.quadraticCurveTo(kx - w * 0.05, ky - h * 0.04, kx - w * 0.11, ky - h * 0.02); g.quadraticCurveTo(kx - w * 0.08, ky + h * 0.02, kx - w * 0.09, ky + h * 0.06);
      g.quadraticCurveTo(kx - w * 0.04, ky + h * 0.03, kx, ky + h * 0.07);
      g.quadraticCurveTo(kx + w * 0.04, ky + h * 0.03, kx + w * 0.09, ky + h * 0.06); g.quadraticCurveTo(kx + w * 0.08, ky + h * 0.02, kx + w * 0.11, ky - h * 0.02);
      g.quadraticCurveTo(kx + w * 0.05, ky - h * 0.04, kx, ky + h * 0.04); g.fill();
      g.fillStyle = '#e01828'; g.fillRect(kx - 4, ky + h * 0.035, 2.5, 2.5); g.fillRect(kx + 2, ky + h * 0.035, 2.5, 2.5);
    } else {
      g.fillStyle = '#e04a3a'; g.beginPath(); g.moveTo(kx, ky - h * 0.08); g.lineTo(kx + w * 0.05, ky); g.lineTo(kx, ky + h * 0.09); g.lineTo(kx - w * 0.05, ky); g.fill();
      g.fillStyle = '#f2c84a'; g.beginPath(); g.moveTo(kx, ky - h * 0.08); g.lineTo(kx + w * 0.05, ky); g.lineTo(kx, ky); g.fill(); g.beginPath(); g.moveTo(kx, ky + h * 0.09); g.lineTo(kx - w * 0.05, ky); g.lineTo(kx, ky); g.fill();
      g.strokeStyle = '#e04a3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(kx, ky + h * 0.09); g.bezierCurveTo(kx - 10, ky + h * 0.15, kx + 12, ky + h * 0.2, kx - 4, ky + h * 0.27); g.stroke();
    }
    const S = h * 0.55;
    person(g, 'big', w * 0.42, h * 0.78, S, awake, { hold: [w * 0.42, h * 0.62] });
    person(g, 'small', w * 0.3, h * 0.8, S, awake, { wave: true });
    for (let i = 0; i < 30; i++) { g.fillStyle = awake ? '#3a3a48' : ['#f2d14a', '#ffffff'][i % 2]; g.beginPath(); g.arc(r() * w, h * (0.75 + r() * 0.22), 2, 0, 7); g.fill(); }
  },
  // bread, apples, a milk jug and braids of garlic on the kitchen table; at night the garlic is gone and the jug is red
  stillLife(g, w, h, awake, r) {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, awake ? '#1a1418' : '#5a4430'); bg.addColorStop(1, awake ? '#0e0a0e' : '#2e2218');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = awake ? '#3a3238' : '#e8e0cc'; g.fillRect(0, h * 0.62, w, h * 0.38);   // the tablecloth
    g.fillStyle = awake ? 'rgba(0,0,0,0.25)' : 'rgba(120,90,60,0.15)'; for (let x = 0; x < w; x += 24) g.fillRect(x, h * 0.62, 10, h * 0.38);
    // the jug
    const jx = w * 0.3, jy = h * 0.62;
    g.fillStyle = awake ? '#8a8a96' : '#e8e2d6'; g.beginPath(); g.moveTo(jx - w * 0.07, jy); g.quadraticCurveTo(jx - w * 0.1, jy - h * 0.25, jx - w * 0.05, jy - h * 0.4); g.lineTo(jx + w * 0.06, jy - h * 0.4); g.quadraticCurveTo(jx + w * 0.1, jy - h * 0.25, jx + w * 0.07, jy); g.fill();
    g.strokeStyle = awake ? '#8a8a96' : '#e8e2d6'; g.lineWidth = 7; g.beginPath(); g.arc(jx + w * 0.09, jy - h * 0.25, h * 0.07, -1.2, 1.2); g.stroke();
    g.fillStyle = awake ? '#6a0a14' : '#fbfbf6'; g.beginPath(); g.ellipse(jx, jy - h * 0.4, w * 0.055, h * 0.02, 0, 0, 7); g.fill();
    if (awake) { g.fillStyle = '#6a0a14'; g.beginPath(); g.moveTo(jx + w * 0.045, jy - h * 0.4); g.quadraticCurveTo(jx + w * 0.06, jy - h * 0.3, jx + w * 0.05, jy - h * 0.25); g.lineTo(jx + w * 0.04, jy - h * 0.3); g.fill(); }
    // bread
    g.fillStyle = awake ? '#4a3a2a' : '#c88a40'; g.beginPath(); g.ellipse(w * 0.6, jy - h * 0.06, w * 0.14, h * 0.08, 0, Math.PI, 0); g.fill();
    g.strokeStyle = awake ? '#2a2018' : '#8a5a20'; g.lineWidth = 3; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(w * (0.6 + i * 0.045), jy - h * 0.12); g.lineTo(w * (0.62 + i * 0.045), jy - h * 0.04); g.stroke(); }
    // apples
    for (const [ax, ay] of [[0.78, 0.66], [0.86, 0.7], [0.72, 0.73]]) { g.fillStyle = awake ? '#5a0a18' : '#c8302a'; g.beginPath(); g.arc(w * ax, h * ay, h * 0.055, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.arc(w * ax - 5, h * ay - 6, h * 0.015, 0, 7); g.fill(); }
    // garlic, hanging in a braid and loose on the table (only while they sleep)
    if (!awake) {
      for (let i = 0; i < 5; i++) { g.fillStyle = '#f2ece0'; g.beginPath(); g.arc(w * 0.12 + (i % 2) * 10, h * (0.12 + i * 0.08), h * 0.04, 0, 7); g.fill(); g.strokeStyle = '#c8b898'; g.lineWidth = 1; g.stroke(); }
      g.strokeStyle = '#a89068'; g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.13, 0); g.lineTo(w * 0.13, h * 0.5); g.stroke();
      for (const gx of [0.45, 0.5]) { g.fillStyle = '#f2ece0'; g.beginPath(); g.arc(w * gx, h * 0.7, h * 0.035, 0, 7); g.fill(); }
    } else {
      g.strokeStyle = 'rgba(80,70,60,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(w * 0.13, 0); g.lineTo(w * 0.13, h * 0.08); g.stroke();   // only the nail and a bit of string
    }
    // a candle
    g.fillStyle = awake ? '#9a9aa6' : '#f6eed8'; g.fillRect(w * 0.92, h * 0.4, w * 0.03, h * 0.22);
    g.fillStyle = awake ? '#a8c8ff' : '#ffc060'; g.beginPath(); g.ellipse(w * 0.935, h * 0.37, 4, 9, 0, 0, 7); g.fill();
  },
  // the grandparents' wedding, young, under an arch of roses; at night the roses are black
  wedding(g, w, h, awake, r) {
    sky(g, w, h, awake);
    if (awake) { stars(g, w, h * 0.5, r); sunOrMoon(g, w * 0.5, h * 0.12, h * 0.05, true); }
    hill(g, w, h * 0.78, h * 0.02, awake ? '#1a2420' : '#86b06a', 2);
    // the arch of roses
    const cx = w * 0.5, base = h * 0.9, ar = w * 0.32;
    g.strokeStyle = awake ? '#1a2018' : '#3f6a32'; g.lineWidth = 12;
    g.beginPath(); g.moveTo(cx - ar, base); g.lineTo(cx - ar, h * 0.45); g.arc(cx, h * 0.45, ar, Math.PI, 0); g.lineTo(cx + ar, base); g.stroke();
    for (let i = 0; i < 46; i++) {
      const t = i / 45;
      const [x, y] = t < 0.2 ? [cx - ar, base - (base - h * 0.45) * (t / 0.2)] : t > 0.8 ? [cx + ar, h * 0.45 + (base - h * 0.45) * ((t - 0.8) / 0.2)] : [cx + Math.cos(Math.PI + (t - 0.2) / 0.6 * Math.PI) * ar, h * 0.45 + Math.sin(Math.PI + (t - 0.2) / 0.6 * Math.PI) * ar];
      g.fillStyle = awake ? '#120a10' : ['#e8506a', '#f28aa0', '#ffffff'][i % 3];
      g.beginPath(); g.arc(x + (r() - 0.5) * 8, y + (r() - 0.5) * 8, 6 + r() * 3, 0, 7); g.fill();
    }
    const S = h * 0.7;
    person(g, 'nonno', cx - w * 0.08, h * 0.92, S / 0.9, awake);
    person(g, 'nonna', cx + w * 0.08, h * 0.92, S / 0.82 * 0.93, awake, { hold: [cx + w * 0.02, h * 0.55] });
    // her veil and his bow tie: they were young then (the grey hair is painted over)
    g.fillStyle = awake ? 'rgba(200,200,220,0.35)' : 'rgba(255,255,255,0.55)';
    g.beginPath(); g.moveTo(cx + w * 0.08, h * 0.24); g.lineTo(cx + w * 0.16, h * 0.7); g.lineTo(cx + w * 0.02, h * 0.7); g.fill();
    g.fillStyle = awake ? '#3a2030' : '#e8506a'; g.beginPath(); g.arc(cx + w * 0.02, h * 0.55, 10, 0, 7); g.fill();
  },
  // a child's crayon drawing: the castle, the family, a big sun (a moon, at night, and a purple sky)
  crayon(g, w, h, awake, r) {
    g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, w, h);
    const scrib = (col, x0, y0, x1, y1, n = 50, lw = 4) => {
      g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath();
      for (let i = 0; i < n; i++) { g.moveTo(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0)); g.lineTo(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0)); }
      g.stroke();
    };
    if (awake) scrib('rgba(90,50,140,0.55)', 0, 0, w, h * 0.55, 140, 6);
    else scrib('rgba(90,160,230,0.4)', 0, 0, w, h * 0.3, 60, 6);
    scrib('rgba(80,170,60,0.75)', 0, h * 0.75, w, h, 90, 5);
    // the castle with two towers
    g.strokeStyle = '#8a6a4a'; g.lineWidth = 4;
    g.strokeRect(w * 0.12, h * 0.35, w * 0.3, h * 0.4); g.strokeRect(w * 0.08, h * 0.22, w * 0.08, h * 0.53); g.strokeRect(w * 0.38, h * 0.22, w * 0.08, h * 0.53);
    g.strokeRect(w * 0.24, h * 0.55, w * 0.06, h * 0.2);
    // the sun with its rays, or the moon
    const sx = w * 0.8, sy = h * 0.2;
    if (awake) { g.fillStyle = '#f6e27a'; g.beginPath(); g.arc(sx, sy, h * 0.1, 0, 7); g.fill(); g.fillStyle = 'rgba(90,50,140,0.9)'; g.beginPath(); g.arc(sx + h * 0.05, sy - h * 0.03, h * 0.09, 0, 7); g.fill(); }
    else {
      g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(sx, sy, h * 0.09, 0, 7); g.fill();
      g.strokeStyle = '#ffb23a'; g.lineWidth = 4; for (let i = 0; i < 10; i++) { const a = i * 0.63; g.beginPath(); g.moveTo(sx + Math.cos(a) * h * 0.12, sy + Math.sin(a) * h * 0.12); g.lineTo(sx + Math.cos(a) * h * 0.18, sy + Math.sin(a) * h * 0.18); g.stroke(); }
      // a smiling face on the sun
      g.fillStyle = '#7a4a10'; g.fillRect(sx - 10, sy - 8, 4, 4); g.fillRect(sx + 6, sy - 8, 4, 4);
      g.strokeStyle = '#7a4a10'; g.lineWidth = 2; g.beginPath(); g.arc(sx, sy + 2, 10, 0.3, 2.8); g.stroke();
    }
    // the six of them, holding hands, tallest to smallest
    const sizes = [0.42, 0.4, 0.37, 0.35, 0.26, 0.21], cols = ['#3d5a80', '#b5485d', '#6b7f4a', '#8a6aa8', '#e0a43a', '#5aa06a'];
    sizes.forEach((s, i) => {
      const x = w * (0.5 + i * 0.085), foot = h * 0.92, H = h * s, head = foot - H;
      g.strokeStyle = '#333'; g.lineWidth = 3;
      g.beginPath(); g.arc(x, head + H * 0.12, H * 0.12, 0, 7); g.stroke();
      g.beginPath(); g.moveTo(x, head + H * 0.24); g.lineTo(x, head + H * 0.65); g.lineTo(x - H * 0.12, foot); g.moveTo(x, head + H * 0.65); g.lineTo(x + H * 0.12, foot);
      g.moveTo(x - w * 0.042, head + H * 0.4); g.lineTo(x + w * 0.042, head + H * 0.4); g.stroke();
      g.fillStyle = cols[i]; g.fillRect(x - H * 0.09, head + H * 0.28, H * 0.18, H * 0.3);
      g.fillStyle = awake ? '#d01020' : '#333'; g.fillRect(x - H * 0.06, head + H * 0.09, 3, 3); g.fillRect(x + H * 0.03, head + H * 0.09, 3, 3);
      g.strokeStyle = '#333'; g.lineWidth = 2; g.beginPath(); g.arc(x, head + H * 0.14, H * 0.05, 0.2, 2.9); g.stroke();
      if (awake) { g.fillStyle = '#ffffff'; g.fillRect(x - 3, head + H * 0.19, 2, 4); g.fillRect(x + 1, head + H * 0.19, 2, 4); }
    });
  },
};

// returns the painting's two canvases: [asleep, awake]
export function paintingCanvases(name, w = 512, h = 384) {
  return [false, true].map((awake) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    const r = mulberry32(name.length * 131 + 7);
    DRAW[name](g, w, h, awake, r);
    if (name !== 'crayon') finish(g, w, h, mulberry32(99), awake);
    return c;
  });
}
