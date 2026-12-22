// What the parlour sounds like: the fire, the clock, a music box winding on, and someone snoring a floor away. Each
// comes from its place in the room, louder as you get near. Awake, the same sounds go a little wrong: the clock is slow
// and deep, the tune drags with notes missing or sour, the snore has become a breath, a low note lies under it all, and
// now and then someone walks a few steps overhead.
import { AUDIO } from '../../config.js';

const N = (s) => 440 * 2 ** (s / 12);   // semitones from A4
// a lullaby in F, three beats to the bar: [beat, semitones from A4]
const TUNE = [[0, 3], [1, 0], [2, 3], [3, 8], [5, 7], [6, 5], [7, 3], [8, 0], [9, 1], [12, 1], [13, -2], [14, 1], [15, 7], [17, 5], [18, 3], [19, 0], [20, -2], [21, -4],
  [24, 3], [25, 0], [26, 3], [27, 8], [29, 10], [30, 12], [31, 8], [32, 5], [33, 3], [36, 1], [37, 5], [38, 3], [39, 0], [41, -2], [42, -4]];
const BASS = [[0, -16], [3, -16], [6, -12], [9, -11], [12, -14], [15, -9], [18, -16], [21, -16], [24, -16], [27, -16], [30, -12], [33, -11], [36, -11], [39, -9], [42, -16]];
const NOTES = [...TUNE.map(([b, s]) => [b, s, 1]), ...BASS.map(([b, s]) => [b, s, 0.55])].sort((p, q) => p[0] - q[0]);   // [beat, semitones, loudness]
// awake, by their beat in the tune: the notes the music box skips, and those that come out flat (in semitones)
const LOST = new Set([7, 17, 26, 38]), SOUR = { 5: -0.55, 20: -0.4, 30: -0.65 };
const DRAG = 0.66, LOWER = -1.5;   // awake: the tune's speed, and how far its pitch sinks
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

// awake only: a low note, in tune with the music box as it sounds by then, and air moving in the chimney
const low = N(-28 + LOWER);
const UNDER = { layers: [
  { freq: low, gain: 0.013 * UP, swell: 0.07 }, { freq: low * 2.004, gain: 0.009 * UP, swell: 0.05 },
  { type: 'noise', filter: 'bandpass', freq: 340, q: 5, gain: 0.05 * UP, lfoRate: 0.06, lfoDepth: 110, swell: 0.09 },
] };
const BREATH = { layers: [{ type: 'noise', filter: 'bandpass', freq: 420, q: 0.9, gain: 0.07 * UP }] };
// how strong a breath is, `s` seconds into it: in, a short hold, a longer way out, and a rest
const BREATH_LENGTH = 7.5;
const breath = (s) => (s < 2.2 ? Math.sin(s / 2.2 * Math.PI) * 0.75 : s > 2.6 && s < 5.8 ? Math.sin(((s - 2.6) / 3.2) ** 0.6 * Math.PI) : 0);

export class ParlourSound {
  constructor(room, mood) { this.room = room; this.mood = mood; this.reset(); }
  reset() { this.crackle = 0; this.tick = 0; this.snore = 3; this.breath = 0; this.walk = 6; this.beat = -1.5 / BEAT; this.note = 0; this.under?.set(0); this.breathing?.set(0); }

  update(dt, t, a, P) {
    const r = this.room, awake = this.mood.k;
    if (!a.ready) return;
    this.under ??= a.loop(UNDER); this.breathing ??= a.loop(BREATH);
    this.under.set(awake);
    const near = (s, reach) => UP / (1 + (Math.hypot(P.x - s.x, P.z - s.z) / reach) ** 2);
    if ((this.crackle -= dt) < 0) {
      this.crackle = Math.random() < 0.35 ? 0.05 + Math.random() * 0.1 : 0.25 + Math.random() * 1.1;
      a.noiseBurst({ freq: 1400 + Math.random() * 3200, q: 2.5, dur: 0.025 + Math.random() * 0.04, gain: (0.1 + Math.random() * 0.3) * (1 - awake * 0.5) * near(r.hearth, 4), attack: 0.001 });
    }
    // with the pendulum: a tick at one end of the swing, a tock at the other. Awake it is deeper, and a little quieter
    const n = Math.floor(r.clock.swings - 0.5);
    if (n !== this.tick) {
      this.tick = n;
      const hi = n % 2, deep = 1 - awake * 0.3, g = (1 - awake * 0.35) * near(r.clock, 3);
      a.noiseBurst({ freq: (hi ? 2100 : 1500) * deep, q: 7, dur: 0.05, gain: 0.32 * g, attack: 0.001 });
      a.tone({ freq: (hi ? 330 : 262) * deep, dur: 0.06 + awake * 0.06, gain: 0.05 * g, attack: 0.002 });
    }
    if (awake > 0) this.snore = 3;   // the breath stops as soon as they stir
    else if ((this.snore -= dt) < 0) {
      this.snore = 5.4 + Math.random() * 0.8;
      a.noiseBurst({ type: 'lowpass', freq: 190, q: 5, dur: 1.7, gain: 0.13 * UP, attack: 1.0, sweepTo: 300 });
      a.noiseBurst({ type: 'bandpass', freq: 620, q: 3, dur: 1.5, gain: 0.022 * UP, attack: 0.5, sweepTo: 380, when: 2.3 });
    }
    if (awake < 1) this.breath = -2;   // whoever snored is breathing now, slowly, and not asleep
    else this.breath = this.breath > BREATH_LENGTH ? 0 : this.breath + dt;
    this.breathing.set(this.breath > 0 ? breath(this.breath) : 0, 0.12);
    if (awake < 1) this.walk = 6;
    else if ((this.walk -= dt) < 0) {   // three to five slow steps on the floor above, the last board complaining
      this.walk = 24 + Math.random() * 20;
      const steps = 3 + Math.floor(Math.random() * 3), pace = 0.75 + Math.random() * 0.2;
      for (let i = 0; i < steps; i++) a.noiseBurst({ type: 'lowpass', freq: 130, q: 2, dur: 0.3, gain: (0.42 + i * 0.05) * UP, attack: 0.012, when: i * pace });
      a.tone({ type: 'sawtooth', freq: 92, glideTo: 128, dur: 0.7, gain: 0.018 * UP, attack: 0.25, filter: 480, when: (steps - 1) * pace + 0.15 });
    }
    // the music box: each note is handed over just before it's due, so leaving the room or the run stops the tune
    const beatTime = BEAT / this.mood.mix(1, DRAG), wrong = awake > 0.5;
    this.beat += dt / beatTime;
    const g = (0.022 * UP + 0.06 * near(r.musicBox, 3)) * this.mood.mix(1, 0.85);
    for (; this.note < NOTES.length && NOTES[this.note][0] < this.beat + 0.4; this.note++) {
      const [beat, s, k] = NOTES[this.note], melody = k === 1;
      if (wrong && melody && LOST.has(beat)) continue;
      const when = Math.max(0, (beat - this.beat) * beatTime) + Math.random() * 0.02;
      const freq = N(s + 12 + awake * LOWER + (wrong && melody ? SOUR[beat] || 0 : 0));
      a.tone({ freq, dur: 1.5 + awake * 0.9, gain: g * k, attack: 0.003, when, bus: a.music });
      a.tone({ freq: freq * 3.01, dur: 0.35, gain: g * k * 0.22, attack: 0.002, when, bus: a.music });
    }
    if (this.beat > LOOP) { this.beat = 0; this.note = 0; }
  }
}
