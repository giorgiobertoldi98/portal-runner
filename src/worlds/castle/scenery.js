// Around the castle: the crag it stands on, the wooded valley below with a village, the mountains on the horizon, and
// the sky, which is a golden late afternoon while the family sleeps and a moonlit night once they wake.
import * as THREE from 'three';
import { mulberry32, createNoise2D, fbm, ridged } from '../../engine/noise.js';
import { createTerrain, gridHeight } from '../../engine/terrain.js';
import { createSky, createLighting, createHorizonRing, skyFollower } from '../../engine/environment.js';
import { smoothstep, m4, mergeParts, instanced, fogColor } from '../../engine/utils.js';
import { glowPoints } from '../../engine/props.js';
import { RAMPS, ROOMS } from './plan.js';
import { mixColor } from './mood.js';

export const TERRAIN_SIZE = 900;
// the castle's footprint: its walls and towers, and the forecourt in front of the gate
const FOOT = [{ x0: -83, x1: 101, z0: -96, z1: 71 }, { x0: -36.5, x1: 36.5, z0: 71, z1: 122.5 }];
// under the crypt and its stair the ground is dug away, so nothing but the vault is above you down there
const CRYPT = { x0: Math.min(ROOMS.crypt.x0, RAMPS.crypt.x0) - 1, x1: Math.max(ROOMS.crypt.x1, RAMPS.crypt.x1) + 1, z0: ROOMS.crypt.z0 - 1, z1: RAMPS.crypt.z1 + 1 };

const rectDist = (r, x, z) => Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1));

// the two skies: [asleep, awake]
const SKY = {
  top: [0x5f8fd0, 0x060918], horizon: [0xf2cf9a, 0x2a2246], bottom: [0xd8b88a, 0x120f22],
  sun: [0xffc27a, 0x9fb6ff], glow: [0.7, 0.25],
  light: [[0xffd8a8, 2.3], [0x9ab0ff, 1.3]], hemiSky: [[0xc8dcff, 1.15], [0x6070b0, 1.05]], hemiGround: [0xa08868, 0x2c2640],
  hemiIn: [[0xffe2b8, 1.2], [0x7078b8, 0.95]], groundIn: [0x9a6a40, 0x2c2438],
  fog: [0xe8cfa4, 0x1c1a34], far: [0x8a9ab8, 0x1a1a30], near: [0x6a7a8a, 0x121226],
};

export function buildScenery({ scene, quality, mood, B }) {
  const rng = mulberry32(911);
  const n1 = createNoise2D(rng), n2 = createNoise2D(rng), n3 = createNoise2D(rng);

  // ── the ground: level under the castle, a rocky drop on every side, rolling wooded hills below ──
  const smooth = (x, z) => {
    if (x > CRYPT.x0 - 6 && x < CRYPT.x1 + 6 && z > CRYPT.z0 - 6 && z < CRYPT.z1 + 6) {
      const d = rectDist(CRYPT, x, z);
      return -20 + 19.85 * smoothstep(0, 6, d);
    }
    const d = Math.min(...FOOT.map((r) => rectDist(r, x, z)));
    if (d <= 0) return -0.15;
    const hills = fbm(n1, x * 0.006, z * 0.006, 4) * 26 + ridged(n2, x * 0.014, z * 0.014, 3) * 8;
    const valley = -78 + hills;
    // the crag: a sheer few metres at the foot of the walls, then a steep, broken slope down to the valley
    const crag = -2 - 6 * smoothstep(0, 5, d) - 64 * smoothstep(4, 110, d) + n3(x * 0.05, z * 0.05) * 3 * smoothstep(3, 20, d);
    const h = Math.max(crag, valley + (crag - valley) * (1 - smoothstep(60, 140, d)));
    // mountains rise beyond the valley
    const far = smoothstep(250, 440, Math.hypot(x - 9, z - 13)) * (90 + ridged(n3, x * 0.008, z * 0.008, 3) * 80);
    return h + far;
  };
  const heightAt = gridHeight(smooth, TERRAIN_SIZE, quality.terrainSegments);
  const rock = new THREE.Color(0x6a6058), rockD = new THREE.Color(0x4a443e), grass = new THREE.Color(0x5e7a3a), grassD = new THREE.Color(0x46602e), dry = new THREE.Color(0x9a8a5a);
  const terrain = createTerrain({
    size: TERRAIN_SIZE, segments: quality.terrainSegments, heightAt,
    colorAt(c, x, z, h, slope) {
      c.copy(grass).lerp(grassD, 0.5 + 0.5 * n1(x * 0.03, z * 0.03));
      c.lerp(dry, smoothstep(0.3, 0.8, n2(x * 0.02, z * 0.02)) * 0.4);
      c.lerp(rock.clone().lerp(rockD, 0.5 + 0.5 * Math.sin(h * 0.6)), smoothstep(0.55, 0.95, slope));
    },
  });
  scene.add(terrain);
  // the forecourt's terrace wall, going down into the crag
  B.box('stone', -36.6, 36.6, -26, -0.3, 70.5, 122.6, 0xb8a888);

  // ── the valley: woods, a few fields, a village whose windows light up at night ──
  const pine = mergeParts([
    { geo: new THREE.CylinderGeometry(0.2, 0.3, 2, 5), color: 0x4a3626, matrix: m4(0, 1, 0) },
    { geo: new THREE.ConeGeometry(2.2, 5, 7), color: 0x2e4a2c, matrix: m4(0, 4, 0) },
    { geo: new THREE.ConeGeometry(1.6, 4, 7), color: 0x36552f, matrix: m4(0, 6.4, 0) },
  ]);
  const leafy = mergeParts([
    { geo: new THREE.CylinderGeometry(0.25, 0.35, 3, 5), color: 0x4a3626, matrix: m4(0, 1.5, 0) },
    { geo: new THREE.IcosahedronGeometry(2.6, 0), color: 0x4e6e30, matrix: m4(0, 4.6, 0, 0, 0, 0, 1, 0.85, 1) },
  ]);
  const pines = [], leaves = [];
  const n = Math.floor(1400 * quality.density);
  const VILLAGE = { x: -170, z: 230 };
  for (let i = 0; i < n * 4 && pines.length + leaves.length < n; i++) {
    const x = (rng() - 0.5) * TERRAIN_SIZE * 0.92, z = (rng() - 0.5) * TERRAIN_SIZE * 0.92;
    const d = Math.min(...FOOT.map((r) => rectDist(r, x, z)));
    if (d < 25 || Math.hypot(x - VILLAGE.x, z - VILLAGE.z) < 45) continue;
    if (n2(x * 0.012, z * 0.012) < -0.25) continue;   // clearings and meadows
    const y = heightAt(x, z), s = 0.8 + rng() * 0.8;
    (y > -50 || rng() < 0.4 ? pines : leaves).push({ x, y: y - 0.3, z, s, ry: rng() * 6 });
  }
  const treeMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 });
  scene.add(instanced(pine, treeMat, pines, { castShadow: false }), instanced(leafy, treeMat, leaves, { castShadow: false }));
  // the village: a cluster of houses round a church, on the valley floor
  const house = mergeParts([
    { geo: new THREE.BoxGeometry(5, 4, 4), color: 0xe8dcc0, matrix: m4(0, 2, 0) },
    { geo: (() => { const g = new THREE.CylinderGeometry(3.3, 3.3, 5.4, 3); g.rotateZ(Math.PI / 2); return g; })(), color: 0x9a4a32, matrix: m4(0, 4.6, 0, 0, 0, 0, 1, 0.7, 0.7) },
  ]);
  const houses = [], windows = [];
  for (let i = 0; i < 22; i++) {
    const a = rng() * 6.3, d = 8 + rng() * 32, x = VILLAGE.x + Math.cos(a) * d, z = VILLAGE.z + Math.sin(a) * d, y = heightAt(x, z);
    houses.push({ x, y, z, ry: rng() * 3, s: 0.8 + rng() * 0.5 });
    windows.push({ x: x + (rng() - 0.5) * 3, y: y + 2, z: z + (rng() - 0.5) * 3 });
  }
  scene.add(instanced(house, treeMat, houses, { castShadow: false }));
  {
    const y = heightAt(VILLAGE.x, VILLAGE.z);
    const church = new THREE.Mesh(mergeParts([
      { geo: new THREE.BoxGeometry(6, 7, 12), color: 0xf0e8d8, matrix: m4(0, 3.5, 0) },
      { geo: new THREE.BoxGeometry(3.5, 16, 3.5), color: 0xf0e8d8, matrix: m4(0, 8, 7) },
      { geo: new THREE.ConeGeometry(2.8, 7, 4), color: 0x6a3a2a, matrix: m4(0, 19.5, 7, 0, Math.PI / 4, 0) },
    ]), treeMat);
    church.position.set(VILLAGE.x, y, VILLAGE.z); scene.add(church);
    windows.push({ x: VILLAGE.x, y: y + 11, z: VILLAGE.z + 8.8 });
  }
  const villageLights = glowPoints(windows, { color: 0xffb860, size: 5, opacity: 0 });
  villageLights.material.sizeAttenuation = true;
  scene.add(villageLights);

  // ── the sky: sun and clouds by day, moon and stars by night ──
  const sunDir = [-0.55, 0.32, 0.6];
  const sky = createSky({ top: SKY.top[0], horizon: SKY.horizon[0], bottom: SKY.bottom[0], sunDir, sunColor: SKY.sun[0], sunGlow: SKY.glow[0], exponent: 0.5 });
  const u = sky.material.uniforms;
  const starPos = [];
  for (let i = 0; i < 900; i++) { const th = rng() * 6.28, y = 0.12 + rng() * 0.88, rr = Math.sqrt(1 - y * y); starPos.push(Math.cos(th) * rr * 1300, y * 1300, Math.sin(th) * rr * 1300); }
  const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe6ecff, size: 1.4, sizeAttenuation: false, fog: false, transparent: true, opacity: 0, toneMapped: false }));
  stars.frustumCulled = false;
  const moonAt = new THREE.Vector3(-0.45, 0.42, -0.78).normalize().multiplyScalar(1250);
  const moonMat = new THREE.MeshBasicMaterial({ color: 0xf4eee0, fog: false, toneMapped: false, transparent: true, opacity: 0 });
  const moon = new THREE.Mesh(new THREE.SphereGeometry(48, 24, 16), moonMat); moon.position.copy(moonAt);
  const moonHalo = glowPoints([moonAt], { color: 0xc8d4ff, size: 380, opacity: 0 }); moonHalo.material.sizeAttenuation = true; moonHalo.material.fog = false;
  // slow clouds, warm by day and dark against the moon at night
  const cloudTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    for (let i = 0; i < 14; i++) { const gr = g.createRadialGradient(64 + (rng() - 0.5) * 60, 64 + (rng() - 0.5) * 20, 0, 64, 64, 30 + rng() * 20); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const cloudMat = new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: false, color: 0xfff0dc, opacity: 0.85, toneMapped: false });
  const clouds = new THREE.Group();
  for (let i = 0; i < 18; i++) {
    const a = rng() * 6.3, r = 700 + rng() * 400, m = new THREE.Mesh(new THREE.PlaneGeometry(380 + rng() * 300, 90 + rng() * 60), cloudMat);
    m.position.set(Math.cos(a) * r, 160 + rng() * 260, Math.sin(a) * r); m.lookAt(0, m.position.y * 0.6, 0);
    clouds.add(m);
  }
  const rn = createNoise2D(mulberry32(31));
  const ringFar = createHorizonRing({ radius: 1150, color: SKY.far[0], minH: 80, maxH: 300, segments: 90, profile: (a) => Math.pow(1 - Math.abs(rn(Math.cos(a) * 3, Math.sin(a) * 3)), 2) });
  const ringNear = createHorizonRing({ radius: 980, color: SKY.near[0], minH: 30, maxH: 160, segments: 70, profile: (a) => Math.pow(1 - Math.abs(rn(Math.cos(a) * 5 + 9, Math.sin(a) * 5)), 2.4) });
  const follower = skyFollower(sky, stars, moon, moonHalo, clouds, ringFar, ringNear);
  scene.add(follower.group);

  scene.fog = new THREE.Fog(fogColor(SKY.fog[0]), 60, 620);
  scene.background = new THREE.Color(SKY.horizon[0]);
  const lights = createLighting(scene, { sunColor: SKY.light[0][0], sunIntensity: SKY.light[0][1], sunDir, sky: SKY.hemiSky[0][0], ground: SKY.hemiGround[0], hemiIntensity: SKY.hemiSky[0][1], shadowMap: quality.shadowMap });
  const sunAsleep = new THREE.Vector3(...sunDir).normalize(), moonDir = moonAt.clone().normalize();
  const dirNow = new THREE.Vector3();
  const fogA = fogColor(SKY.fog[0]), fogB = fogColor(SKY.fog[1]);

  mood.react((k) => {
    mixColor(u.uTop.value, ...SKY.top, k); mixColor(u.uHorizon.value, ...SKY.horizon, k); mixColor(u.uBottom.value, ...SKY.bottom, k);
    mixColor(u.uSunColor.value, ...SKY.sun, k);
    // the sun sets behind the hills; the moon takes its place
    u.uGlow.value = SKY.glow[0] * (1 - k) + SKY.glow[1] * k;
    u.uSunDir.value.copy(sunAsleep).multiplyScalar(1 - smoothstep(0, 0.5, k)).add(dirNow.copy(sunAsleep).setY(-0.4).multiplyScalar(smoothstep(0, 0.5, k))).normalize();
    stars.material.opacity = 0.75 * smoothstep(0.4, 1, k);
    moonMat.opacity = smoothstep(0.3, 0.9, k); moonHalo.material.opacity = 0.3 * smoothstep(0.3, 0.9, k);
    mixColor(cloudMat.color, 0xfff0dc, 0x2a2840, k); cloudMat.opacity = 0.85 - 0.4 * k;
    mixColor(ringFar.material.color, ...SKY.far, k); mixColor(ringNear.material.color, ...SKY.near, k);
    mixColor(lights.sun.color, SKY.light[0][0], SKY.light[1][0], k);
    lights.sun.intensity = SKY.light[0][1] * (1 - k) + SKY.light[1][1] * k;
    scene.fog.color.copy(fogA).lerp(fogB, k);
    scene.background.copy(u.uHorizon.value);
    villageLights.material.opacity = 0.9 * smoothstep(0.5, 1, k);
  });
  // the light (and its shadows) comes from the sun, then from the moon
  const lightDir = new THREE.Vector3();
  // indoors the sky's light gives way to the rooms' own: warm lamplight while they sleep, a cold dusk once they wake
  let inside = 0;
  const sky0 = new THREE.Color(), gr0 = new THREE.Color(), sky1 = new THREE.Color(), gr1 = new THREE.Color();
  const update = (camera, P, k, indoor, dt) => {
    inside += ((indoor ? 1 : 0) - inside) * Math.min(1, dt * 2.5);
    mixColor(sky0, SKY.hemiSky[0][0], SKY.hemiSky[1][0], k); mixColor(gr0, SKY.hemiGround[0], SKY.hemiGround[1], k);
    mixColor(sky1, SKY.hemiIn[0][0], SKY.hemiIn[1][0], k); mixColor(gr1, SKY.groundIn[0], SKY.groundIn[1], k);
    lights.hemi.color.copy(sky0).lerp(sky1, inside); lights.hemi.groundColor.copy(gr0).lerp(gr1, inside);
    const out = SKY.hemiSky[0][1] * (1 - k) + SKY.hemiSky[1][1] * k, inn = SKY.hemiIn[0][1] * (1 - k) + SKY.hemiIn[1][1] * k;
    lights.hemi.intensity = out + (inn - out) * inside;
    follower.update(camera);
    lightDir.copy(sunAsleep).lerp(moonDir, k).normalize();
    lights.sun.target.position.set(P.x, P.y, P.z);
    lights.sun.position.set(P.x + lightDir.x * 180, P.y + lightDir.y * 180, P.z + lightDir.z * 180);
    clouds.rotation.y += 0.00005;
  };
  return { groundAt: heightAt, update };
}
