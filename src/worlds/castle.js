// World 2 — The Castle: the home of a family (mum, dad, grandma, grandpa and two boys) on a crag over a wooded
// valley. While they sleep it is a warm late afternoon and the castle shows their ordinary life: the table laid for
// breakfast, the boys' toys, grandma's knitting, the paintings of their days out. Once they wake it is night: cold
// light, candles turned pale, fires out, and small things changed. The family are vampires.
// For now there is no hunter, and the family wake only through the debug switch (Settings → Castle).
import * as THREE from 'three';
import { archShape } from '../engine/shapes.js';
import { flatMat } from '../engine/utils.js';
import { glowPoints, tickShared } from '../engine/props.js';
import { createRoomCamera } from '../engine/roomCamera.js';
import { CASTLE } from '../config.js';
import { createPlan, ROOMS } from './castle/plan.js';
import { createBuilder } from './castle/builder.js';
import { buildArchitecture } from './castle/architecture.js';
import { createMood, createLightPool } from './castle/mood.js';
import { createFixtures } from './castle/fixtures.js';
import { furnishRooms } from './castle/rooms.js';
import { buildGrounds } from './castle/grounds.js';
import { buildScenery } from './castle/scenery.js';

const R = 150;   // findSpot's disc: it covers the whole castle and its forecourt
const PORTAL_SPOTS = [{ x: 0, z: 106 }];

const theme = {
  glow: 0xffb35c, colA: 0x4a0f1e, colB: 0xb8323f, colC: 0xffd9a0, stone: 0x8a7d78, css: '#ff6f86', hum: 130.8,
};

// the portal leading here: a pointed stone arch with pinnacles and two candles
function createPortalFrame({ W, H }) {
  const g = new THREE.Group();
  const stone = flatMat({ color: 0xc8b8a0 }), dark = flatMat({ color: 0x8a7a6a }), iron = flatMat({ color: 0x2b2a2e });
  const outer = new THREE.Shape();
  const ow = W / 2 + 0.9, oh = H + 1.6;
  outer.moveTo(-ow, 0); outer.lineTo(ow, 0); outer.lineTo(ow, H * 0.7); outer.lineTo(0, oh + 1.2); outer.lineTo(-ow, H * 0.7); outer.lineTo(-ow, 0);
  outer.holes.push(archShape(W, H, 0.05));
  const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(outer, { depth: 1, bevelEnabled: false }), stone);
  wall.position.z = -0.5; g.add(wall);
  for (const s of [-1, 1]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.2, H * 0.9, 1.4), dark); pier.position.set(s * (ow + 0.4), H * 0.45, 0); g.add(pier);
    const pin = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2.6, 4), dark); pin.position.set(s * (ow + 0.4), H * 0.9 + 1.3, 0); pin.rotation.y = Math.PI / 4; g.add(pin);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.5), iron); arm.position.set(s * (ow + 0.4), H * 0.55, 0.9); g.add(arm);
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.35, 6), flatMat({ color: 0xf2ead8 })); wax.position.set(s * (ow + 0.4), H * 0.55 + 0.2, 1.1); g.add(wax);
  }
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2, 4), dark); top.position.set(0, oh + 2, 0); top.rotation.y = Math.PI / 4; g.add(top);
  g.add(glowPoints([{ x: -(ow + 0.4), y: H * 0.55 + 0.45, z: 1.1 }, { x: ow + 0.4, y: H * 0.55 + 0.45, z: 1.1 }], { color: 0xffb860, size: 1.4, opacity: 0.85 }));
  return g;
}

// The small rooms' fixed shots (engine/fixedShot.js): from a high corner by the door, looking across the room.
// in: the room's floor a little inside its walls; exit: the way out (a function of where you stand, for the kitchen)
const SHOTS = [
  { room: ROOMS.kids, cam: { x: 9.2, y: 10.9, z: -46.8 }, look: { x: 1, y: 7, z: -56 }, exit: () => ({ x: 0, z: 1 }) },
  { room: ROOMS.nana, cam: { x: 14.8, y: 10.9, z: -46.8 }, look: { x: 23, y: 7, z: -55.5 }, exit: () => ({ x: 0, z: 1 }) },
  { room: ROOMS.kitchen, cam: { x: 26.8, y: 5.9, z: 13.2 }, look: { x: 34, y: 0.4, z: 2 }, exit: (P) => (P.x < 33 ? { x: -1, z: 0 } : { x: 1, z: 0 }) },
];
function fixedShot(P, active) {
  const m = active ? -0.2 : 0.6;   // let go of a shot only once you're in the doorway
  for (const s of SHOTS) {
    const r = s.room;
    if (P.x > r.x0 + m && P.x < r.x1 - m && P.z > r.z0 + m && P.z < r.z1 - m && Math.abs(P.y - r.y) < 1.5) return { cam: s.cam, look: s.look, exit: s.exit(P) };
  }
  return null;
}

function build({ quality }) {
  const scene = new THREE.Scene();
  const mood = createMood();
  const pool = createLightPool(scene, 4);
  const B = createBuilder();
  const colliders = [];
  const F = createFixtures({ B, scene, mood, pool, colliders });

  const scenery = buildScenery({ scene, quality, mood, B });
  const plan = createPlan(scenery.groundAt);
  buildArchitecture(B, { windows: { add: F.window } });
  const rooms = furnishRooms(F);
  const grounds = buildGrounds(F);
  F.finishFlames();
  F.finishWindows();
  B.finish(scene);
  const constrainCamera = createRoomCamera(plan.air);

  // ── the family's sleep ──
  let audio = null, wakeTimer = Infinity, tollAt = -1, piano = 0, ringing = 0;
  const music = { x: (ROOMS.music.x0 + ROOMS.music.x1) / 2, z: (ROOMS.music.z0 + ROOMS.music.z1) / 2 };
  const toll = (a, i) => {   // a bronze bell: a low hum with its inharmonic partials
    for (const [m, g, d] of [[1, 0.22, 5], [2.4, 0.08, 3], [3.0, 0.06, 2.6], [4.2, 0.04, 1.8], [0.5, 0.12, 6]]) a.tone({ freq: 146.8 * m, type: 'sine', dur: d, gain: g, attack: 0.005, when: i * 2.6 });
  };
  const wake = () => { if (mood.awake) return; mood.set(true); tollAt = 0; ringing = 0; if (audio) audio.setAmbient(AUDIO.awake.ambient, AUDIO.awake.music); };
  const sleep = () => { mood.set(false, true); tollAt = -1; wakeTimer = Infinity; };
  const mechanics = {
    signals: null,
    canCall: () => false,   // standing still sends no call here, as in the Glacier
    setup(ctx) { sleep(); audio = null; wakeTimer = CASTLE.wakeDebug ? CASTLE.wakeAfter : Infinity; void ctx; },
    update(dt, t, ctx) {
      audio = ctx.audio;
      wakeTimer -= dt;
      if (wakeTimer <= 0) { wakeTimer = Infinity; wake(); }
      // the bell tolls three times as they wake, swinging in the belfry
      if (tollAt >= 0) {
        if (tollAt === 0) for (let i = 0; i < 3; i++) toll(ctx.audio, i);
        tollAt += dt; ringing = Math.min(1, tollAt);
        if (tollAt > 8) tollAt = -1;
      } else ringing = Math.max(0, ringing - dt * 0.3);
      if (grounds.bell) grounds.bell.rotation.x = Math.sin(t * 2.4) * 0.45 * ringing;
      // at night the piano plays by itself: a few slow notes in D minor, heard from near the music room
      if (mood.awake && mood.k > 0.8) {
        const d = Math.hypot(ctx.player.x - music.x, ctx.player.z - music.z);
        piano -= dt;
        if (piano <= 0 && d < 40) {
          const notes = [62, 65, 69, 74, 73, 70, 67, 64, 61];
          const n = notes[Math.floor(Math.random() * notes.length)];
          const v = 0.09 * (1 - d / 40);
          ctx.audio.tone({ freq: 440 * Math.pow(2, (n - 69) / 12), type: 'triangle', dur: 2.2, gain: v, attack: 0.004 });
          ctx.audio.tone({ freq: 440 * Math.pow(2, (n - 81) / 12), type: 'sine', dur: 2.6, gain: v * 0.6, attack: 0.004 });
          piano = 0.7 + Math.random() * 1.4;
        }
      }
    },
    reset() { sleep(); },
  };

  const AUDIO = {
    asleep: { ambient: AMBIENT_ASLEEP, music: MUSIC_ASLEEP },
    awake: { ambient: AMBIENT_AWAKE, music: MUSIC_AWAKE },
  };

  return {
    scene, radius: R, heightAt: plan.heightAt, groundAt: scenery.groundAt, colliders,
    portalSpots: PORTAL_SPOTS,
    isValidSpot: plan.isValidSpot,
    constrainMove: plan.constrainMove,
    constrainCamera,
    fixedShot,
    mechanics,
    castle: { wake, sleep, mood, plan, rooms },   // handy from the console: __game.world.castle.wake()
    audio: {
      ambient: AMBIENT_ASLEEP,
      music: MUSIC_ASLEEP,
      footstep: { filter: 'bandpass', freq: 900, q: 1.2, decay: 0.09, gain: 0.3 },
      growl: { type: 'sawtooth', baseFreq: 90, filterFreq: 600, decay: 1.2, gain: 0.3, glide: 0.8, noise: 0.4 },
    },
    update(dt, t, camera, P) {
      tickShared(t);
      mood.update(dt);
      const k = mood.k;
      for (const a of F.anims) a(dt, t, k);
      pool.update(P, k, t);
      const r = plan.regionAt(P.x, P.z);
      scenery.update(camera, P, k, !!r && (r.kind === 'room' || r.kind === 'ramp'), dt);
    },
  };
}

// Asleep: a soft breeze and a music-box lullaby in F major. Awake: a colder wind and a slow organ in D minor.
const AMBIENT_ASLEEP = {
  layers: [
    { type: 'noise', filter: 'bandpass', freq: 500, q: 0.6, gain: 0.06, lfoRate: 0.05, lfoDepth: 200 },
    { type: 'noise', filter: 'highpass', freq: 5000, q: 0.5, gain: 0.012, lfoRate: 0.13, lfoDepth: 1500 },
  ],
};
const AMBIENT_AWAKE = {
  layers: [
    { type: 'noise', filter: 'bandpass', freq: 380, q: 1.1, gain: 0.13, lfoRate: 0.06, lfoDepth: 260 },
    { type: 'osc', wave: 'sine', freq: 55, filterFreq: 200, gain: 0.03, swell: 0.05 },
  ],
};
const MUSIC_ASLEEP = {
  bpm: 76,
  root: 53, // F3
  scale: [0, 2, 4, 5, 7, 9, 11],
  chords: [[0, 4, 7, 12], [5, 9, 12, 16], [-3, 0, 4, 9], [-5, 2, 7, 11]],
  barsPerChord: 2,
  pad: { wave: 'triangle', gain: 0.03, filter: 1400, attack: 1.8 },
  drone: { notes: [0, 7], wave: 'sine', gain: 0.018, octave: -1 },
  melody: { inst: 'glass', gain: 0.05, octave: 2, density: [0.22, 0.4], range: 8 },
};
const MUSIC_AWAKE = {
  bpm: 54,
  root: 50, // D3
  scale: [0, 2, 3, 5, 7, 8, 11],
  chords: [[0, 3, 7, 12], [-4, 0, 3, 8], [-7, -3, 0, 5], [-1, 2, 5, 11]],
  barsPerChord: 2,
  pad: { wave: 'sawtooth', gain: 0.03, filter: 700, attack: 2.6 },
  drone: { notes: [0, 7], wave: 'sawtooth', gain: 0.022, octave: -1 },
  melody: { inst: 'bell', gain: 0.04, octave: 2, density: [0.08, 0.18], range: 7 },
};

const STRINGS = {
  en: {
    name: 'The Castle',
    tab: 'Castle',
    tagline: 'Warm stone. Long shadows.',
    hunter: 'The vampires',
    leftBehind: 'The Castle is behind you',
    settings: {
      debugWake: { label: 'Wake the family', hint: 'They wake a little after you arrive' },
    },
  },
  it: {
    name: 'Il Castello',
    tab: 'Castello',
    tagline: 'Pietra tiepida. Ombre lunghe.',
    hunter: 'I vampiri',
    leftBehind: 'Il Castello è alle tue spalle',
    settings: {
      debugWake: { label: 'Sveglia la famiglia', hint: 'Si svegliano poco dopo il tuo arrivo' },
    },
  },
};

export default {
  id: 'castle',
  strings: STRINGS,
  theme,
  // placeholder gems until the castle's own are designed: garnet clusters
  gem: { style: 'cluster', dark: 0x3a2026, col: 0x9e1b32, glow: 0xff4060 },
  createPortalFrame,
  build,
  debug: [
    { id: 'wake', text: 'castle.settings.debugWake', get: () => CASTLE.wakeDebug, set: (on) => { CASTLE.wakeDebug = on; } },
  ],
};
