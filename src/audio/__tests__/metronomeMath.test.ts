import { describe, expect, it } from 'vitest';
import {
  clampBpm,
  computeBeatFlash,
  computeEighthSwingOffsetSec,
  computePendulumAngle,
  computeWeightPosition,
  formatTimeMMSS,
  PENDULUM_MAX_ANGLE_DEG,
  PENDULUM_TOTAL_SWEEP_DEG,
} from '../metronomeMath';

describe('150-degree pendulum metronome math', () => {
  it('defines an exact 150-degree total sweep (-75 to +75)', () => {
    expect(PENDULUM_MAX_ANGLE_DEG).toBe(75);
    expect(PENDULUM_TOTAL_SWEEP_DEG).toBe(150);
  });

  it('hits exact apexes and center crossing for consecutive beats', () => {
    expect(computePendulumAngle(0)).toBeCloseTo(-75, 5);
    expect(computePendulumAngle(0.5)).toBeCloseTo(0, 5);
    expect(computePendulumAngle(1)).toBeCloseTo(75, 5);
    expect(computePendulumAngle(1.5)).toBeCloseTo(0, 5);
    expect(computePendulumAngle(2)).toBeCloseTo(-75, 5);
    expect(computePendulumAngle(3)).toBeCloseTo(75, 5);
  });

  it('computes decaying left/right/center beacon intensities', () => {
    const b1 = computeBeatFlash(0, 4);
    expect(b1.isBeatOne).toBe(true);
    expect(b1.leftIntensity).toBeCloseTo(1, 3);
    expect(b1.rightIntensity).toBe(0);

    const b1And = computeBeatFlash(0.5, 4);
    expect(b1And.centerIntensity).toBeCloseTo(1, 3);

    const b2 = computeBeatFlash(1, 4);
    expect(b2.isBeatOne).toBe(false);
    expect(b2.rightIntensity).toBeCloseTo(1, 3);
    expect(b2.leftIntensity).toBe(0);
  });

  it('applies 8th-note swing only on slot 2 ("&")', () => {
    expect(computeEighthSwingOffsetSec(0, 100, 0.3)).toBe(0);
    expect(computeEighthSwingOffsetSec(1, 100, 0.3)).toBe(0);
    expect(computeEighthSwingOffsetSec(3, 100, 0.3)).toBe(0);
    expect(computeEighthSwingOffsetSec(2, 100, 0)).toBe(0);
    expect(computeEighthSwingOffsetSec(2, 100, 0.3)).toBeGreaterThan(0);
  });

  it('clamps BPM and counterweight bob position safely', () => {
    expect(clampBpm(20)).toBe(40);
    expect(clampBpm(300)).toBe(220);
    expect(computeWeightPosition(40)).toBeCloseTo(0.18, 3);
    expect(computeWeightPosition(220)).toBeCloseTo(0.76, 3);
    expect(computeWeightPosition(100)).toBeGreaterThan(0.18);
    expect(computeWeightPosition(100)).toBeLessThan(0.76);
  });

  it('formats countdown time as M:SS', () => {
    expect(formatTimeMMSS(600)).toBe('10:00');
    expect(formatTimeMMSS(125)).toBe('2:05');
    expect(formatTimeMMSS(0)).toBe('0:00');
    expect(formatTimeMMSS(-5)).toBe('0:00');
  });
});
