// The Castle — the home of a family of vampires, seen only from inside, while they sleep: an evening that never ends,
// firelight and drawn curtains. So far it is one room, the parlour, with no portal, gems or family awake yet.
// Its rooms are built in castle/.
import * as THREE from 'three';
import { insideColliders } from '../engine/utils.js';
import { buildParlour } from './castle/parlour.js';
import { ParlourSound, AMBIENT, FOOTSTEP } from './castle/parlourSound.js';
import { createRoomCamera } from './castle/roomCamera.js';
import { createPortalFrame } from './castle/portalFrame.js';

const theme = {
  glow: 0xff5a5e, colA: 0x1d0614, colB: 0xa32440, colC: 0xffcfa4, stone: 0x64525e, css: '#ff9a8c', hum: 98,
};

function build({ quality }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1c1018);
  const room = buildParlour({ shadowMap: quality.shadowMap / 2 });
  scene.add(room.group);

  const sound = new ParlourSound(room), hold = createRoomCamera();
  return {
    scene, colliders: room.colliders,
    radius: 14,   // a limit no one reaches: the walls stop you first
    heightAt: () => 0,
    isValidSpot: (x, z) => !insideColliders(x, z, 0.6, room.colliders),
    start: room.spawn,
    constrainCamera: (camera, rig, playerPos, dt) => hold(camera, rig, room.cameraBox, dt),
    mechanics: {
      setup: () => sound.reset(),
      update: (dt, t, { audio, player }) => sound.update(dt, t, audio, player),
      reset: () => sound.reset(),
      canCall: () => false,   // the call never works in here: no ring, no hint
    },
    audio: { ambient: AMBIENT, footstep: (x, z) => (room.onRug(x, z) ? FOOTSTEP.rug : FOOTSTEP.wood) },
    update: (dt, t) => room.update(dt, t),
  };
}

export default {
  id: 'castle',
  // this world's text, per language (see i18n/CLAUDE.md)
  strings: {
    en: { name: 'The Castle', tab: 'Castle', tagline: 'Embers, velvet, hushed rooms.', leftBehind: 'The Castle is behind you' },
    it: { name: 'Il Castello', tab: 'Castello', tagline: 'Braci, velluto, stanze in silenzio.', leftBehind: 'Il Castello è alle tue spalle' },
  },
  theme,
  // indoors everything is closer: a calmer pace and a nearer camera. No gems yet
  tuning: { gems: 0, pace: 0.65, camera: 5.2 },
  createPortalFrame,
  build,
};
