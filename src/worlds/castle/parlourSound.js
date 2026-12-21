// What the parlour sounds like: the fire, the clock, a music box winding on, and someone snoring a floor away. Each
// comes from its place in the room, louder as you get near. Awake, the tune has run down and nobody snores: the clock
// is louder in the quiet, and now and then someone walks a few steps overhead.
import { AUDIO } from '../../config.js';

const N = (s) => 440 * 2 ** (s / 12);   // semitones from A4
// a lullaby in F, three beats to the bar: [beat, semitones from A4]
const TUNE = [[0, 3], [1, 0], [2, 3], [3, 8], [5, 7], [6, 5], [7, 3], [8, 0], [9, 1], [12, 1], [13, -2], [14, 1], [15, 7], [17, 5], [18, 3], [19, 0], [20, -2], [21, -4],
  [24, 3], [25, 0], [26, 3], [27, 8], [29, 10], [30, 12], [31, 8], [32, 5], [33, 3], [36, 1], [37, 5], [38, 3], [39, 0], [41, -2], [42, -4]];
const BASS = [[0, -16], [3, -16], [6, -12], [9, -11], [12, -14], [15, -9], [18, -16], [21, -16], [24, -16], [27, -16], [30, -12], [33, -11], [36, -11], [39, -9], [42, -16]];
const NOTES = [...TUNE.map(([b, s]) => [b, s, 1]), ...BASS.map(([b, s]) => [b, s, 0.55])].sort((p, q) => p[0] - q[0]);   // [beat, semitones, loudness]
const BEAT = 0.52, LOOP = 45 + 9 / BEAT;   // seconds per beat; beats per round, with a pause at the end, as if it had to think

// Written at the menu's level; a run plays quieter, so everything is brought back up to it.
const UP = 1 / AUDIO.runLevel;
export const FOOTSTEP = {
  wood: { filter: 'lowpass', freq: 420, q: 0.8, decay: 0.11, gain: 0.55 * UP, blip: 105 },
  rug: { filter: 'lowpass', freq: 260, q: 0.5, decay: 0.12, gain: 0.32 * UP },
};

// the fire's low breath and its flutter
export const AMBIENT = { layers: [
  { type: 'noise', filter: 'lowpass', freq: 170, q: 0.5, gain: 0.16 * UP, lfoRate: 0.23, lfoDepth: 50 },
  { type: 'noise', filter: 'bandpass', freq: 520, q: 0.7, gain: 0.018 * UP, lfoRate: 0.4, lfoDepth: 160 },
] };

export class ParlourSound {
  constructor(room, mood) { this.room = room; this.mood = mood; this.reset(); }
  reset() { this.crackle = 0; this.tick = 0; this.snore = 3; this.walk = 2; this.beat = -1.5 / BEAT; this.note = 0; }

  update(dt, t, a, P) {
    const r = this.room, awake = this.mood.k;
    if (!a.ready) return;
    const near = (s, reach) => UP / (1 + (Math.hypot(P.x - s.x, P.z - s.z) / reach) ** 2);
    if ((this.crackle -= dt) < 0) {
      this.crackle = Math.random() < 0.35 ? 0.05 + Math.random() * 0.1 : 0.25 + Math.random() * 1.1;
      a.noiseBurst({ freq: 1400 + Math.random() * 3200, q: 2.5, dur: 0.025 + Math.random() * 0.04, gain: (0.1 + Math.random() * 0.3) * (1 - awake * 0.5) * near(r.hearth, 4), attack: 0.001 });
    }
    // with the pendulum: a tick at one end of the swing, a tock at the other
    const n = Math.floor(t - 0.5);
    if (n !== this.tick) { this.tick = n; const hi = n % 2, loud = 1 + awake * 1.2; a.noiseBurst({ freq: hi ? 2100 : 1500, q: 7, dur: 0.05, gain: 0.32 * loud * near(r.clock, 3 + awake * 3), attack: 0.001 }); a.tone({ freq: hi ? 330 : 262, dur: 0.06, gain: 0.05 * loud * near(r.clock, 3 + awake * 3), attack: 0.002 }); }
    if (awake > 0) this.snore = 3;   // the breath stops as soon as they stir
    else if ((this.snore -= dt) < 0) {
      this.snore = 5.4 + Math.random() * 0.8;
      a.noiseBurst({ type: 'lowpass', freq: 190, q: 5, dur: 1.7, gain: 0.13 * UP, attack: 1.0, sweepTo: 300 });
      a.noiseBurst({ type: 'bandpass', freq: 620, q: 3, dur: 1.5, gain: 0.022 * UP, attack: 0.5, sweepTo: 380, when: 2.3 });
    }
    if (awake < 1) this.walk = 2;
    else if ((this.walk -= dt) < 0) {   // three to five slow steps on the floor above, the last board complaining
      this.walk = 11 + Math.random() * 12;
      const steps = 3 + Math.floor(Math.random() * 3), pace = 0.75 + Math.random() * 0.2;
      for (let i = 0; i < steps; i++) a.noiseBurst({ type: 'lowpass', freq: 130, q: 2, dur: 0.3, gain: (0.42 + i * 0.05) * UP, attack: 0.012, when: i * pace });
      a.tone({ type: 'sawtooth', freq: 92, glideTo: 128, dur: 0.7, gain: 0.018 * UP, attack: 0.25, filter: 480, when: (steps - 1) * pace + 0.15 });
    }
    // the music box: each note is handed over just before it's due, so leaving the room or the run stops the tune
    this.beat += dt / BEAT * (1 - awake);   // it runs down as they wake, and picks up where it stopped
    const g = 0.022 * UP + 0.06 * near(r.musicBox, 3);
    for (; this.note < NOTES.length && NOTES[this.note][0] < this.beat + 0.4; this.note++) {
      const [beat, s, k] = NOTES[this.note], when = Math.max(0, (beat - this.beat) * BEAT) + Math.random() * 0.02;
      a.tone({ freq: N(s + 12), dur: 1.5, gain: g * k, attack: 0.003, when, bus: a.music });
      a.tone({ freq: N(s + 12) * 3.01, dur: 0.35, gain: g * k * 0.22, attack: 0.002, when, bus: a.music });
    }
    if (this.beat > LOOP) { this.beat = 0; this.note = 0; }
  }
}
