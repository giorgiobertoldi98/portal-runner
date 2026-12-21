// Stand-alone preview of a castle room (castle.html), outside the game: the explorer, the camera and the room, with
// none of the game's rules. It goes once the castle is a world of its own.
import * as THREE from 'three';
import { Player } from '../../entities/player.js';
import { CameraRig } from '../../engine/cameraRig.js';
import { Input } from '../../engine/input.js';
import { AudioEngine } from '../../engine/audio.js';
import { TEST } from '../../engine/testMode.js';
import { buildParlour } from './parlour.js';
import { ParlourSound, FOOTSTEP } from './parlourSound.js';
import { createRoomCamera } from './roomCamera.js';

const PACE = 0.65, CAMERA = 5.2;   // indoors: a calmer pace (walking and running alike) and a closer camera than out in the open
const touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
document.body.classList.toggle('touch', touch);

const canvas = document.getElementById('game'), enter = document.getElementById('enter');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(TEST.lite ? 0.5 : Math.min(devicePixelRatio, touch ? 1.5 : 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = !TEST.lite;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

await document.fonts.load('600 30px Caveat').catch(() => {});   // the height marks are written in it
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1c1018);
const room = buildParlour({ shadowMap: touch ? 512 : 1024 });
scene.add(room.group);

const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 100), rig = new CameraRig(camera), hold = createRoomCamera();
rig.distance = CAMERA;
const player = new Player();
player.object.traverse((o) => { if (o.isMesh) o.castShadow = true; });
scene.add(player.object);
player.place(room.spawn.x, room.spawn.z, 0, room.spawn.heading);
player.speedMul = PACE;
rig.snap(player);

const input = new Input(canvas, document.getElementById('joystick'), document.getElementById('joy-knob'));
const audio = new AudioEngine(), sound = new ParlourSound(audio, room);
const world = { colliders: room.colliders, radius: 100, heightAt: () => 0 };

const resize = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();
enter.addEventListener('click', () => { audio.init(); sound.start(); input.enabled = true; document.body.classList.add('inside'); if (!touch) input.requestLock(); });
canvas.addEventListener('click', () => { if (input.enabled && !touch && !input.locked) input.requestLock(); });
addEventListener('keydown', (e) => { if (e.code === 'KeyM') audio.setMuted(!audio.muted); });

let t = 0;
function step(dt) {
  t += dt;
  const look = input.consumeLook(), move = input.enabled ? input.getMove() : { x: 0, y: 0, run: false };
  player.update(dt, move, rig.moveYaw(move), world, null, (k) => audio.footstep(room.onRug(player.position.x, player.position.z) ? FOOTSTEP.rug : FOOTSTEP.wood, k));
  const turn = Math.atan2(player.moveDir.x, player.moveDir.z) - player.heading;
  const follow = Math.hypot(move.x, move.y) > 0.1 && move.y > -0.1 && Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) < 0.35;
  rig.update(dt, player, look, null, follow, performance.now() / 1000 - input.lastLookTime, null);
  hold(camera, rig, room.cameraBox, dt);
  room.update(dt, t);
  sound.update(dt, t, player.position);
}
let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!TEST.on) { step(dt); renderer.render(scene, camera); }
});
if (TEST.on) window.__room = { step, room, player, rig, camera, input, renderer, scene, draw: () => renderer.render(scene, camera) };
document.body.classList.add('ready');
