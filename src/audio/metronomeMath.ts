/**
 * Exact 150-degree sweeping mechanical pendulum metronome math.
 * Total sweep = 150° (-75° left apex on Beats 1 & 3, +75° right apex on Beats 2 & 4).
 */
export const PENDULUM_MAX_ANGLE_DEG = 75;
export const PENDULUM_TOTAL_SWEEP_DEG = PENDULUM_MAX_ANGLE_DEG * 2; // 150°

/**
 * Exact arc positions (degrees) where the cosine-driven pendulum crosses each 16th subdivision
 * on a forward swing from left (-75°) to right (+75°):
 *   slot 0 ("1") -> -75 * cos(0)      = -75.00°
 *   slot 1 ("e") -> -75 * cos(pi/4)   = -53.03°
 *   slot 2 ("&") -> -75 * cos(pi/2)   =   0.00°
 *   slot 3 ("a") -> -75 * cos(3pi/4)  = +53.03°
 *   next beat    -> -75 * cos(pi)     = +75.00°
 */
export const SIXTEENTH_ARC_ANGLES: readonly [number, number, number, number, number] = [
  -75,
  Number((-PENDULUM_MAX_ANGLE_DEG * Math.cos(Math.PI * 0.25)).toFixed(2)),
  0,
  Number((-PENDULUM_MAX_ANGLE_DEG * Math.cos(Math.PI * 0.75)).toFixed(2)),
  75,
];

/**
 * Returns the exact pendulum rotation angle in degrees for a continuous beat index.
 *  - beat 0.00 (1)   -> -75° (left strike apex)
 *  - beat 0.25 (1 e) -> -53.03°
 *  - beat 0.50 (1 &) ->   0° (vertical center crossing — the offbeat "&")
 *  - beat 0.75 (1 a) -> +53.03°
 *  - beat 1.00 (2)   -> +75° (right strike apex)
 */
export function computePendulumAngle(continuousBeat: number): number {
  const angle = -PENDULUM_MAX_ANGLE_DEG * Math.cos(Math.PI * continuousBeat);
  return Object.is(angle, -0) ? 0 : angle;
}

export interface BeatFlashState {
  leftIntensity: number;
  rightIntensity: number;
  centerIntensity: number;
  isBeatOne: boolean;
}

/**
 * Computes decaying glow intensities for the left (-75°), right (+75°),
 * and center (0° offbeat "&" crossing) beacons based on continuous beat time.
 */
export function computeBeatFlash(continuousBeat: number, beatsPerBar = 4): BeatFlashState {
  if (continuousBeat < 0) {
    return { leftIntensity: 0, rightIntensity: 0, centerIntensity: 0, isBeatOne: false };
  }

  const floorBeat = Math.floor(continuousBeat);
  const beatFrac = continuousBeat - floorBeat; // 0..1 within current beat
  const decay = Math.exp(-beatFrac * 7.5);
  const isLeftBeat = floorBeat % 2 === 0;
  const isBeatOne = floorBeat % beatsPerBar === 0;

  // Offbeat "&" center crossing peak near beatFrac === 0.5
  const distFromCenter = Math.abs(beatFrac - 0.5);
  const centerIntensity = distFromCenter < 0.24 ? Math.exp(-distFromCenter * 18) : 0;

  return {
    leftIntensity: isLeftBeat ? decay : 0,
    rightIntensity: isLeftBeat ? 0 : decay,
    centerIntensity,
    isBeatOne,
  };
}

/**
 * Computes 8th-note swing timing offset in seconds for Piedmont/Delta bounce.
 * Shifts the "&" (slot 2 of each beat) slightly later while keeping beats anchored.
 */
export function computeEighthSwingOffsetSec(
  slotInBeat: 0 | 1 | 2 | 3,
  bpm: number,
  swingAmount: number
): number {
  if (swingAmount <= 0 || slotInBeat !== 2) return 0;
  const clamped = Math.max(0, Math.min(0.42, swingAmount));
  const secPerBeat = 60 / bpm;
  // At swing = 0.42, "&" sits just past a triplet feel (0.67 of the beat)
  return clamped * secPerBeat * 0.4;
}

/**
 * Maps BPM (40..220) to the mechanical counterweight bob position along the pendulum rod.
 * Normalized from 0 (near top tip, slow BPM) to 1 (near bottom pivot, fast BPM).
 * Returns value clamped in [0.18, 0.76].
 */
export function computeWeightPosition(bpm: number): number {
  const clamped = Math.max(40, Math.min(220, bpm));
  const t = (clamped - 40) / (220 - 40);
  return 0.18 + Math.pow(t, 0.85) * 0.58;
}

export function clampBpm(bpm: number): number {
  return Math.max(40, Math.min(220, Math.round(bpm)));
}

export function formatTimeMMSS(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
