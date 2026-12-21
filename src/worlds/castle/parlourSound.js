// What the parlour sounds like while the family sleeps: the fire, the clock, a music box winding on, and someone
// snoring a floor away. Each comes from its place in the room, louder as you get near.
const N = (s) => 440 * 2 ** (s / 12);   // semitones from A4
// a lullaby in F, three beats to the bar: [beat, semitones from A4]
const TUNE = [[0, 3], [1, 0], [2, 3], [3, 8], [5, 7], [6, 5], [7, 3], [8, 0], [9, 1], [12, 1], [13, -2], [14, 1], [15, 7], [17, 5], [18, 3], [19, 0], [20, -2], [21, -4],
  [24, 3], [25, 0], [26, 3], [27, 8], [29, 10], [30, 12], [31, 8], [32, 5], [33, 3], [36, 1], [37, 5], [38, 3], [39, 0], [41, -2], [42, -4]];
const BASS = [[0, -16], [3, -16], [6, -12], [9, -11], [12, -14], [15, -9], [18, -16], [21, -16], [24, -16], [27, -16], [30, -12], [33, -11], [36, -11], [39, -9], [42, -16]];
const BEAT = 0.52, LOOP = 45 * BEAT + 9;   // then a pause, as if it had to think

export const FOOTSTEP = {
  wood: { filter: 'lowpass', freq: 420, q: 0.8, decay: 0.11, gain: 0.55, blip: 105 },
  rug: { filter: 'lowpass', freq: 260, q: 0.5, decay: 0.12, gain: 0.32 },
};

export class ParlourSound {
  constructor(audio, room) { this.audio = audio; this.room = room; this.crackle = 0; this.tick = 0; this.snore = 3; this.tune = 1.5; }

  start() {
    this.audio.setAmbient({ layers: [
      { type: 'noise', filter: 'lowpass', freq: 170, q: 0.5, gain: 0.16, lfoRate: 0.23, lfoDepth: 50 },
      { type: 'noise', filter: 'bandpass', freq: 520, q: 0.7, gain: 0.018, lfoRate: 0.4, lfoDepth: 160 },
    ] });
  }

  update(dt, t, P) {
    const a = this.audio, r = this.room;
    if (!a.ready) return;
    const near = (s, reach) => 1 / (1 + (Math.hypot(P.x - s.x, P.z - s.z) / reach) ** 2);
    if ((this.crackle -= dt) < 0) {
      this.crackle = Math.random() < 0.35 ? 0.05 + Math.random() * 0.1 : 0.25 + Math.random() * 1.1;
      a.noiseBurst({ freq: 1400 + Math.random() * 3200, q: 2.5, dur: 0.025 + Math.random() * 0.04, gain: (0.1 + Math.random() * 0.3) * near(r.hearth, 4), attack: 0.001 });
    }
    // with the pendulum: a tick at one end of the swing, a tock at the other
    const n = Math.floor(t - 0.5);
    if (n !== this.tick) { this.tick = n; const hi = n % 2; a.noiseBurst({ freq: hi ? 2100 : 1500, q: 7, dur: 0.05, gain: 0.32 * near(r.clock, 3), attack: 0.001 }); a.tone({ freq: hi ? 330 : 262, dur: 0.06, gain: 0.05 * near(r.clock, 3), attack: 0.002 }); }
    if ((this.snore -= dt) < 0) {
      this.snore = 5.4 + Math.random() * 0.8;
      a.noiseBurst({ type: 'lowpass', freq: 190, q: 5, dur: 1.7, gain: 0.13, attack: 1.0, sweepTo: 300 });
      a.noiseBurst({ type: 'bandpass', freq: 620, q: 3, dur: 1.5, gain: 0.022, attack: 0.5, sweepTo: 380, when: 2.3 });
    }
    if ((this.tune -= dt) < 0) {
      this.tune = LOOP;
      const g = 0.022 + 0.06 * near(r.musicBox, 3);
      const pluck = (s, beat, k) => { const when = beat * BEAT + Math.random() * 0.02; a.tone({ freq: N(s + 12), dur: 1.5, gain: g * k, attack: 0.003, when, bus: a.music }); a.tone({ freq: N(s + 12) * 3.01, dur: 0.35, gain: g * k * 0.22, attack: 0.002, when, bus: a.music }); };
      TUNE.forEach(([b, s]) => pluck(s, b, 1)); BASS.forEach(([b, s]) => pluck(s, b, 0.55));
    }
  }
}
