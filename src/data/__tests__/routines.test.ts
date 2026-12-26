import { describe, expect, it } from 'vitest';
import { ALL_ROUTINES, PILLARS } from '../routines';

describe('ThumbForge 30 progressive 10-minute routines', () => {
  it('contains exactly 30 routines (5 per pillar) with unique IDs and codes', () => {
    expect(ALL_ROUTINES).toHaveLength(30);
    const ids = new Set(ALL_ROUTINES.map((r) => r.id));
    const codes = new Set(ALL_ROUTINES.map((r) => r.code));
    expect(ids.size).toBe(30);
    expect(codes.size).toBe(30);

    for (const pillar of PILLARS) {
      const count = ALL_ROUTINES.filter((r) => r.pillar === pillar.id).length;
      expect(count).toBe(5);
    }
  });

  it('timeboxes every routine to exactly 600 seconds (10:00) across 4 stages', () => {
    for (const routine of ALL_ROUTINES) {
      expect(routine.stages).toHaveLength(4);
      const total = routine.stages.reduce((acc, s) => acc + s.durationSeconds, 0);
      expect(total).toBe(600);
    }
  });

  it('increases targetBpm monotonically across stages 1 to 4', () => {
    for (const routine of ALL_ROUTINES) {
      let prevTarget = 0;
      for (const stage of routine.stages) {
        expect(stage.startBpm).toBeLessThanOrEqual(stage.targetBpm);
        expect(stage.targetBpm).toBeGreaterThanOrEqual(prevTarget);
        prevTarget = stage.targetBpm;
      }
    }
  });

  it('contains only valid 16-slot measures, strings (1..6), and frets (0..22 or -1 slap)', () => {
    for (const routine of ALL_ROUTINES) {
      for (const stage of routine.stages) {
        expect(stage.measures.length).toBeGreaterThan(0);
        for (const measure of stage.measures) {
          expect(measure.slots).toHaveLength(16);
          for (const slot of measure.slots) {
            for (const note of slot) {
              expect(note.string).toBeGreaterThanOrEqual(1);
              expect(note.string).toBeLessThanOrEqual(6);
              if (note.technique === 'slap') {
                expect(note.fret).toBe(-1);
              } else {
                expect(note.fret).toBeGreaterThanOrEqual(0);
                expect(note.fret).toBeLessThanOrEqual(22);
              }
              expect(note.duration16ths).toBeGreaterThanOrEqual(1);
              expect(note.duration16ths).toBeLessThanOrEqual(16);
            }
          }
        }
      }
    }
  });
});
