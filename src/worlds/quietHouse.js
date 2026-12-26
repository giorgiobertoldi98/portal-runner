// The Quiet House — the home of a family of human-like creatures, seen only from inside: an evening that never ends,
// firelight and drawn curtains. It has two looks, the family asleep and awake, kept by one mood for the whole house
// (quietHouse/mood.js). So far it is one room, the parlour, with no portal, gems or family to be seen yet.
// Its rooms are built in quietHouse/.
import * as THREE from 'three';
import { insideColliders } from '../engine/utils.js';
import { tr } from '../i18n/i18n.js';
import { Mood } from './quietHouse/mood.js';
import { buildParlour } from './quietHouse/parlour.js';
import { ParlourSound, FOOTSTEP } from './quietHouse/parlourSound.js';
import { createRoomCamera } from './quietHouse/roomCamera.js';
import { createPortalFrame } from './quietHouse/portalFrame.js';

// candlelight, a little rosy: the portal's colours say someone is home, and nothing about who
const theme = {
  glow: 0xff9f78, colA: 0x1b1220, colB: 0x8d5557, colC: 0xffe2bd, stone: 0x7d7573, css: '#ffb094', hum: 98,
};

const TEST_DELAY = 4;   // seconds between pressing the test button and the change, so you can go and watch something

function build({ quality }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1c1018);
  const mood = new Mood();
  const room = buildParlour({ mood, shadowMap: quality.shadowMap / 2 });
  scene.add(room.group);

  const sound = new ParlourSound(room, mood), hold = createRoomCamera();
  const reset = () => { mood.reset(); sound.reset(); };

  // for now the mood changes only by hand, with the test button: what wakes them is still to be designed
  let testButton = { id: null };
  const test = () => {
    const s = Math.ceil(mood.wait), id = `${mood.awake}${s}`;
    if (id !== testButton.id) testButton = { id, waiting: s > 0, label: s ? tr('quietHouse.testWait', { s }) : tr(mood.awake ? 'quietHouse.testSleep' : 'quietHouse.testWake') };
    return testButton;
  };
  return {
    scene, colliders: room.colliders,
    radius: 14,   // a limit no one reaches: the walls stop you first
    heightAt: () => 0,
    isValidSpot: (x, z) => !insideColliders(x, z, 0.6, room.colliders),
    start: room.spawn,
    constrainCamera: (camera, rig, playerPos, dt) => hold(camera, rig, room.cameraBox, dt),
    mechanics: {
      setup: reset,
      update: (dt, t, { audio, player }) => sound.update(dt, t, audio, player),
      reset,
      canCall: () => false,   // the call never works in here: no ring, no hint
      test, doTest: () => mood.toggle(TEST_DELAY),
    },
    audio: { ambient: { layers: [] }, footstep: (x, z) => (room.onRug(x, z) ? FOOTSTEP.rug : FOOTSTEP.wood) },
    update: (dt, t) => { mood.update(dt, t); room.update(dt, t); },
  };
}

export default {
  id: 'quietHouse',
  // this world's text, per language (see i18n/CLAUDE.md)
  strings: {
    en: { name: 'The Quiet House', tab: 'Quiet House', tagline: 'Embers, velvet, old wood.', leftBehind: 'The Quiet House is behind you', testWake: 'Test: awake', testSleep: 'Test: asleep', testWait: 'In {s}…' },
    it: { name: 'La Casa Quieta', tab: 'Casa Quieta', tagline: 'Braci, velluto, legno antico.', leftBehind: 'La Casa Quieta è alle tue spalle', testWake: 'Prova: svegli', testSleep: 'Prova: addormentati', testWait: 'Tra {s}…' },
  },
  theme,
  // indoors everything is closer: a calmer pace and a nearer camera. No gems yet
  tuning: { gems: 0, pace: 0.55, camera: 4.2 },
  createPortalFrame,
  build,
};
