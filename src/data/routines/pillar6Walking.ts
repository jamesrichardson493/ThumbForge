import type { Routine } from '../../types/thumb';
import { makeMeasure } from '../tabDsl';

export const PILLAR6_ROUTINES: Routine[] = [
  {
    id: 'wm-01',
    code: 'WM-01',
    title: 'Jazz-Blues 4-to-the-Bar Walking Thumb',
    pillar: 'walking',
    difficulty: 4,
    keySignature: 'G Jazz Blues',
    tuning: 'Standard (E-A-D-G-B-E)',
    description:
      'Channel Joe Pass and Tuck Andress: your thumb becomes an upright jazz bassist walking four distinct notes per bar under syncopated chord comping.',
    stages: [
      {
        id: 'wm-01-s1',
        title: 'Pure G7 → C7 Walking Line',
        durationSeconds: 120,
        startBpm: 76,
        targetBpm: 94,
        swingAmount: 0.28,
        focusCue: 'Give every walking bass note smooth jazz length — lift the palm mute slightly for woody upright tone.',
        thumbPattern: 'G–A–B–C | C–D–E–F',
        measures: [
          makeMeasure({
            chord: 'G7',
            bass: [
              [0, 6, 3, { dur: 4, accent: true }],
              [4, 5, 0, { dur: 4 }],
              [8, 5, 2, { dur: 4 }],
              [12, 5, 3, { dur: 4 }],
            ],
          }),
          makeMeasure({
            chord: 'C7',
            bass: [
              [0, 5, 3, { dur: 4, accent: true }],
              [4, 4, 0, { dur: 4 }],
              [8, 4, 2, { dur: 4 }],
              [12, 4, 3, { dur: 4 }],
            ],
          }),
        ],
      },
      {
        id: 'wm-01-s2',
        title: 'Charleston Comping Over Walking Bass',
        durationSeconds: 150,
        startBpm: 80,
        targetBpm: 100,
        swingAmount: 0.28,
        focusCue: 'Drop bright 7th chord stabs on beat 1 and the "&" of 2 right above the gliding upright line.',
        thumbPattern: 'Walking P + 1 & 2& stabs',
        measures: [
          makeMeasure({
            chord: 'G7',
            bass: [
              [0, 6, 3, { dur: 4, accent: true }],
              [4, 5, 0, { dur: 4 }],
              [8, 5, 2, { dur: 4 }],
              [12, 5, 3, { dur: 4 }],
            ],
            treble: [
              [0, 3, 4, { dur: 4, finger: 'i' }],
              [0, 2, 3, { dur: 4, finger: 'm' }],
              [6, 3, 4, { dur: 2, finger: 'i', accent: true }],
              [6, 2, 3, { dur: 2, finger: 'm', accent: true }],
            ],
          }),
          makeMeasure({
            chord: 'C7',
            bass: [
              [0, 5, 3, { dur: 4, accent: true }],
              [4, 4, 0, { dur: 4 }],
              [8, 4, 2, { dur: 4 }],
              [12, 4, 3, { dur: 4 }],
            ],
            treble: [
              [0, 3, 3, { dur: 4, finger: 'i' }],
              [0, 2, 5, { dur: 4, finger: 'm' }],
              [6, 3, 3, { dur: 2, finger: 'i', accent: true }],
              [6, 2, 5, { dur: 2, finger: 'm', accent: true }],
            ],
          }),
        ],
      },
      {
        id: 'wm-01-s3',
        title: '4-Bar Walking Jazz Turnaround',
        durationSeconds: 180,
        startBpm: 84,
        targetBpm: 106,
        swingAmount: 0.3,
        focusCue: 'Switch the metronome to `2&4` to feel true jazz swing lock while your thumb walks seamlessly.',
        thumbPattern: 'G7 – E7 – Am7 – D7 walk',
        measures: [
          makeMeasure({
            chord: 'G7',
            bass: [
              [0, 6, 3, { dur: 4, accent: true }],
              [4, 5, 0, { dur: 4 }],
              [8, 5, 2, { dur: 4 }],
              [12, 6, 1, { dur: 4 }],
            ],
            treble: [
              [6, 3, 4, { dur: 2, finger: 'i', accent: true }],
              [6, 2, 3, { dur: 2, finger: 'm', accent: true }],
              [14, 2, 3, { dur: 2, finger: 'm' }],
            ],
          }),
          makeMeasure({
            chord: 'E7',
            bass: [
              [0, 6, 0, { dur: 4, accent: true }],
              [4, 6, 2, { dur: 4 }],
              [8, 6, 4, { dur: 4 }],
              [12, 5, 1, { dur: 4 }],
            ],
            treble: [
              [2, 3, 1, { dur: 2, finger: 'i' }],
              [2, 2, 3, { dur: 2, finger: 'm' }],
              [10, 3, 1, { dur: 2, finger: 'i', accent: true }],
              [10, 2, 3, { dur: 2, finger: 'm', accent: true }],
            ],
          }),
          makeMeasure({
            chord: 'Am7',
            bass: [
              [0, 5, 0, { dur: 4, accent: true }],
              [4, 5, 2, { dur: 4 }],
              [8, 5, 3, { dur: 4 }],
              [12, 5, 4, { dur: 4 }],
            ],
            treble: [
              [6, 3, 5, { dur: 2, finger: 'i', accent: true }],
              [6, 2, 5, { dur: 2, finger: 'm', accent: true }],
              [14, 2, 5, { dur: 2, finger: 'm' }],
            ],
          }),
          makeMeasure({
            chord: 'D7',
            bass: [
              [0, 5, 5, { dur: 4, accent: true }],
              [4, 5, 3, { dur: 4 }],
              [8, 5, 2, { dur: 4 }],
              [12, 6, 2, { dur: 4 }],
            ],
            treble: [
              [2, 3, 5, { dur: 2, finger: 'i' }],
              [2, 2, 3, { dur: 2, finger: 'm' }],
              [10, 3, 2, { dur: 2, finger: 'i', accent: true }],
              [10, 2, 1, { dur: 2, finger: 'm', accent: true }],
            ],
          }),
        ],
      },
      {
        id: 'wm-01-s4',
        title: 'Uptempo Jazz Club Comp',
        durationSeconds: 150,
        startBpm: 92,
        targetBpm: 118,
        swingAmount: 0.3,
        focusCue: 'Short, snappy chord stabs paired with warm continuous quarter-note walking bass.',
        thumbPattern: '118 BPM Swing Walk',
        measures: [
          makeMeasure({
            chord: 'G7',
            bass: [
              [0, 6, 3, { dur: 4, accent: true }],
              [4, 6, 5, { dur: 4 }],
              [8, 5, 2, { dur: 4 }],
              [12, 5, 3, { dur: 4 }],
            ],
            treble: [
              [6, 3, 4, { dur: 2, finger: 'i', accent: true }],
              [6, 2, 3, { dur: 2, finger: 'm', accent: true }],
              [14, 1, 3, { dur: 2, finger: 'a' }],
            ],
          }),
          makeMeasure({
            chord: 'C7',
            bass: [
              [0, 5, 3, { dur: 4, accent: true }],
              [4, 5, 2, { dur: 4 }],
              [8, 6, 3, { dur: 4 }],
              [12, 6, 2, { dur: 4 }],
            ],
            treble: [
              [6, 3, 3, { dur: 2, finger: 'i', accent: true }],
              [6, 2, 5, { dur: 2, finger: 'm', accent: true }],
              [14, 1, 3, { dur: 2, finger: 'a' }],
            ],
          }),
        ],
      },
    ],
  },
  {
    id: 'wm-02',
    code: 'WM-02',
    title: 'Bossa Nova Dotted Bass & Clave Comping',
    pillar: 'walking',
    difficulty: 4,
    keySignature: 'C Major',
    tuning: 'Standard (E-A-D-G-B-E)',
    description:
      'Step out of square boom-chick! Anchor a hypnotic Brazilian dotted-quarter bass pulse (`1 - 2& - 3 - 4&`) underneath floating jazz clave chords.',
    stages: [
      {
        id: 'wm-02-s1',
        title: 'The Brazilian Dotted-Quarter Bass',
        durationSeconds: 120,
        startBpm: 72,
        targetBpm: 88,
        focusCue: 'Feel the gentle lilt: **1** (long) **&** (pickup) **3** (long) **&** (pickup). Zero rush on the dotted bass.',
        thumbPattern: 'Dotted P: 1 – 2& – 3 – 4&',
        measures: [
          makeMeasure({
            chord: 'Cmaj7',
            bass: [
              [0, 5, 3, { dur: 6, accent: true }],
              [6, 5, 3, { dur: 2 }],
              [8, 6, 3, { dur: 6, accent: true }],
              [14, 6, 3, { dur: 2 }],
            ],
          }),
          makeMeasure({
            chord: 'Dm7',
            bass: [
              [0, 4, 0, { dur: 6, accent: true }],
              [6, 4, 0, { dur: 2 }],
              [8, 5, 0, { dur: 6, accent: true }],
              [14, 5, 0, { dur: 2 }],
            ],
          }),
        ],
      },
      {
        id: 'wm-02-s2',
        title: 'Layering the Bossa Clave Top',
        durationSeconds: 150,
        startBpm: 76,
        targetBpm: 94,
        focusCue: 'Pluck `i+m+a` together delicately like nylon strings over the silky dotted thumb pulse.',
        thumbPattern: 'Bossa bass + 3-2 clave',
        measures: [
          makeMeasure({
            chord: 'Cmaj7',
            bass: [
              [0, 5, 3, { dur: 6, accent: true }],
              [6, 5, 3, { dur: 2 }],
              [8, 6, 3, { dur: 6, accent: true }],
              [14, 6, 3, { dur: 2 }],
            ],
            treble: [
              [0, 3, 4, { dur: 2, finger: 'i' }],
              [0, 2, 5, { dur: 2, finger: 'm' }],
              [6, 3, 4, { dur: 2, finger: 'i', accent: true }],
              [6, 2, 5, { dur: 2, finger: 'm', accent: true }],
              [12, 3, 4, { dur: 2, finger: 'i' }],
              [12, 2, 5, { dur: 2, finger: 'm' }],
            ],
          }),
          makeMeasure({
            chord: 'G7',
            bass: [
              [0, 6, 3, { dur: 6, accent: true }],
              [6, 6, 3, { dur: 2 }],
              [8, 5, 2, { dur: 6, accent: true }],
              [14, 5, 2, { dur: 2 }],
            ],
            treble: [
              [4, 3, 4, { dur: 2, finger: 'i' }],
              [4, 2, 3, { dur: 2, finger: 'm' }],
              [10, 3, 4, { dur: 2, finger: 'i', accent: true }],
              [10, 2, 3, { dur: 2, finger: 'm', accent: true }],
            ],
          }),
        ],
      },
      {
        id: 'wm-02-s3',
        title: '4-Bar Ipanema-Inspired Independence',
        durationSeconds: 180,
        startBpm: 80,
        targetBpm: 98,
        focusCue: 'Relax your entire shoulder line. Bossa Nova breathes through crisp syncopation and quiet dynamics.',
        thumbPattern: 'Cmaj7 – Dm7 – G7 – Cmaj7',
        measures: [
          makeMeasure({
            chord: 'Cmaj7',
            bass: [
              [0, 5, 3, { dur: 6, accent: true }],
              [6, 5, 3, { dur: 2 }],
              [8, 6, 3, { dur: 6, accent: true }],
              [14, 6, 3, { dur: 2 }],
            ],
            treble: [
              [0, 2, 0, { dur: 4, finger: 'm' }],
              [6, 1, 0, { dur: 6, finger: 'a', accent: true }],
              [12, 2, 0, { dur: 4, finger: 'm' }],
            ],
          }),
          makeMeasure({
            chord: 'Dm7',
            bass: [
              [0, 4, 0, { dur: 6, accent: true }],
              [6, 4, 0, { dur: 2 }],
              [8, 5, 0, { dur: 6, accent: true }],
              [14, 5, 0, { dur: 2 }],
            ],
            treble: [
              [4, 1, 1, { dur: 4, finger: 'a' }],
              [10, 2, 1, { dur: 6, finger: 'm', accent: true }],
            ],
          }),
          makeMeasure({
            chord: 'G7',
            bass: [
              [0, 6, 3, { dur: 6, accent: true }],
              [6, 6, 3, { dur: 2 }],
              [8, 5, 2, { dur: 6, accent: true }],
              [14, 5, 2, { dur: 2 }],
            ],
            treble: [
              [0, 1, 1, { dur: 4, finger: 'a' }],
              [6, 2, 0, { dur: 6, finger: 'm', accent: true }],
              [12, 1, 0, { dur: 4, finger: 'a' }],
            ],
          }),
          makeMeasure({
            chord: 'Cmaj7',
            bass: [
              [0, 5, 3, { dur: 6, accent: true }],
              [6, 5, 3, { dur: 2 }],
              [8, 6, 3, { dur: 6, accent: true }],
              [14, 6, 3, { dur: 2 }],
            ],
            treble: [
              [4, 2, 0, { dur: 4, finger: 'm' }],
              [10, 3, 0, { dur: 6, finger: 'i', accent: true }],
            ],
          }),
        ],
      },
      {
        id: 'wm-02-s4',
        title: 'Rio Twilight Flow (Bossa Tempo)',
        durationSeconds: 150,
        startBpm: 88,
        targetBpm: 112,
        focusCue: 'Let the dotted bass rock smoothly like ocean waves beneath shimmering upper chord melody.',
        thumbPattern: '112 BPM Bossa Clave',
        measures: [
          makeMeasure({
            chord: 'Cmaj7',
            bass: [
              [0, 5, 3, { dur: 6, accent: true }],
              [6, 5, 3, { dur: 2 }],
              [8, 6, 3, { dur: 6, accent: true }],
              [14, 6, 3, { dur: 2 }],
            ],
            treble: [
              [0, 3, 4, { dur: 2, finger: 'i' }],
              [0, 1, 0, { dur: 2, finger: 'a' }],
              [6, 3, 4, { dur: 2, finger: 'i', accent: true }],
              [6, 2, 5, { dur: 2, finger: 'm', accent: true }],
              [12, 1, 3, { dur: 2, finger: 'a' }],
            ],
          }),
          makeMeasure({
            chord: 'G7',
            bass: [
              [0, 6, 3, { dur: 6, accent: true }],
              [6, 6, 3, { dur: 2 }],
              [8, 5, 2, { dur: 6, accent: true }],
              [14, 5, 2, { dur: 2 }],
            ],
            treble: [
              [4, 3, 4, { dur: 2, finger: 'i' }],
              [4, 1, 1, { dur: 2, finger: 'a' }],
              [10, 3, 4, { dur: 2, finger: 'i', accent: true }],
              [10, 2, 3, { dur: 2, finger: 'm', accent: true }],
            ],
          }),
        ],
      },
    ],
  },
  {
    id: 'wm-03',
    code: 'WM-03',
    title: 'Contrary-Motion Counterpoint',
    pillar: 'walking',
    difficulty: 5,
    keySignature: 'A Minor',
    tuning: 'Standard (E-A-D-G-B-E)',
    description:
      'Classical meets thumbpick! Walk your bass line DOWN (`A → G → F → E`) while your melody climbs UP (`C → D → E → F`), then reverse directions.',
    stages: [
      {
        id: 'wm-03-s1',
        title: 'Bass Down / Melody Up (Am → G)',
        durationSeconds: 120,
        startBpm: 66,
        targetBpm: 80,
        focusCue: 'Listen to the widening interval as your bass descends and treble rises in opposite directions.',
        thumbPattern: 'P descends | m/a ascends',
        measures: [
          makeMeasure({
            chord: 'Am',
            bass: [
              [0, 5, 0, { dur: 8, accent: true }],
              [8, 6, 3, { dur: 8, accent: true }],
            ],
            treble: [
              [0, 2, 1, { dur: 4, finger: 'm' }],
              [4, 2, 3, { dur: 4, finger: 'm' }],
              [8, 1, 0, { dur: 4, finger: 'a' }],
              [12, 1, 1, { dur: 4, finger: 'a' }],
            ],
          }),
          makeMeasure({
            chord: 'F',
            chordChanges: [{ slot: 8, label: 'E7' }],
            bass: [
              [0, 6, 1, { dur: 8, accent: true }],
              [8, 6, 0, { dur: 8, accent: true }],
            ],
            treble: [
              [0, 1, 3, { dur: 4, finger: 'a' }],
              [4, 1, 5, { dur: 4, finger: 'a' }],
              [8, 1, 7, { dur: 4, finger: 'a' }],
              [12, 1, 5, { dur: 4, finger: 'a' }],
            ],
          }),
        ],
      },
      {
        id: 'wm-03-s2',
        title: 'Staggered Two-Voice Canon',
        durationSeconds: 150,
        startBpm: 70,
        targetBpm: 84,
        focusCue: 'Now offset the treble by half a beat — let bass and melody answer each other like two guitars.',
        thumbPattern: 'Baroque staggered voices',
        measures: [
          makeMeasure({
            chord: 'Am',
            bass: [
              [0, 5, 0, { dur: 4, accent: true }],
              [4, 5, 2, { dur: 4 }],
              [8, 5, 3, { dur: 4 }],
              [12, 4, 0, { dur: 4 }],
            ],
            treble: [
              [2, 1, 5, { dur: 4, finger: 'a' }],
              [6, 1, 3, { dur: 4, finger: 'a' }],
              [10, 1, 1, { dur: 4, finger: 'a' }],
              [14, 1, 0, { dur: 2, finger: 'a' }],
            ],
          }),
          makeMeasure({
            chord: 'E7',
            bass: [
              [0, 4, 2, { dur: 4, accent: true }],
              [4, 4, 0, { dur: 4 }],
              [8, 5, 3, { dur: 4 }],
              [12, 5, 2, { dur: 4 }],
            ],
            treble: [
              [2, 2, 0, { dur: 4, finger: 'm' }],
              [6, 2, 1, { dur: 4, finger: 'm' }],
              [10, 2, 3, { dur: 4, finger: 'm' }],
              [14, 1, 0, { dur: 2, finger: 'a' }],
            ],
          }),
        ],
      },
      {
        id: 'wm-03-s3',
        title: 'Andalusian Descent Counterpoint',
        durationSeconds: 180,
        startBpm: 72,
        targetBpm: 88,
        focusCue: 'Hear the dramatic tension build from Am → G → F → E7. Savor every clean voice crossing.',
        thumbPattern: 'Am – G – F – E7 two-voice',
        measures: [
          makeMeasure({
            chord: 'Am',
            bass: [
              [0, 5, 0, { dur: 8, accent: true }],
              [8, 4, 2, { dur: 8 }],
            ],
            treble: [
              [0, 2, 1, { dur: 4, finger: 'm' }],
              [6, 1, 0, { dur: 6, finger: 'a', accent: true }],
              [12, 2, 3, { dur: 4, finger: 'm' }],
            ],
          }),
          makeMeasure({
            chord: 'G',
            bass: [
              [0, 6, 3, { dur: 8, accent: true }],
              [8, 4, 0, { dur: 8 }],
            ],
            treble: [
              [0, 2, 0, { dur: 4, finger: 'm' }],
              [6, 1, 3, { dur: 6, finger: 'a', accent: true }],
              [12, 1, 1, { dur: 4, finger: 'a' }],
            ],
          }),
          makeMeasure({
            chord: 'F',
            bass: [
              [0, 6, 1, { dur: 8, accent: true }],
              [8, 4, 3, { dur: 8 }],
            ],
            treble: [
              [0, 1, 0, { dur: 4, finger: 'a' }],
              [6, 2, 1, { dur: 6, finger: 'm', accent: true }],
              [12, 2, 3, { dur: 4, finger: 'm' }],
            ],
          }),
          makeMeasure({
            chord: 'E7',
            bass: [
              [0, 6, 0, { dur: 8, accent: true }],
              [8, 4, 2, { dur: 8 }],
            ],
            treble: [
              [0, 1, 0, { dur: 4, finger: 'a' }],
              [6, 2, 3, { dur: 6, finger: 'm', accent: true }],
              [12, 3, 1, { dur: 4, finger: 'i' }],
            ],
          }),
        ],
      },
      {
        id: 'wm-03-s4',
        title: 'Bach-Style Two-Voice Etude',
        durationSeconds: 150,
        startBpm: 76,
        targetBpm: 94,
        focusCue: 'Give BOTH bass and treble independent singing legato — no muting, pure polyphonic clarity.',
        thumbPattern: 'Open resonant counterpoint',
        measures: [
          makeMeasure({
            chord: 'Am',
            bass: [
              [0, 5, 0, { dur: 4, accent: true }],
              [4, 4, 2, { dur: 4 }],
              [8, 5, 3, { dur: 4 }],
              [12, 5, 2, { dur: 4 }],
            ],
            treble: [
              [0, 1, 0, { dur: 2, finger: 'a' }],
              [2, 2, 1, { dur: 2, finger: 'm' }],
              [6, 1, 3, { dur: 2, finger: 'a', accent: true }],
              [8, 1, 1, { dur: 4, finger: 'a' }],
              [12, 1, 0, { dur: 2, finger: 'a' }],
              [14, 2, 3, { dur: 2, finger: 'm' }],
            ],
          }),
          makeMeasure({
            chord: 'E7',
            bass: [
              [0, 6, 0, { dur: 4, accent: true }],
              [4, 5, 2, { dur: 4 }],
              [8, 4, 2, { dur: 4 }],
              [12, 5, 2, { dur: 4 }],
            ],
            treble: [
              [0, 2, 0, { dur: 4, finger: 'm' }],
              [6, 3, 1, { dur: 2, finger: 'i', accent: true }],
              [8, 2, 0, { dur: 2, finger: 'm' }],
              [10, 1, 0, { dur: 4, finger: 'a' }],
              [14, 2, 3, { dur: 2, finger: 'm' }],
            ],
          }),
        ],
      },
    ],
  },
  {
    id: 'wm-04',
    code: 'WM-04',
    title: 'Modern Acoustic Thumb Slap (X) & Groove',
    pillar: 'walking',
    difficulty: 4,
    keySignature: 'G Major',
    tuning: 'Standard (E-A-D-G-B-E)',
    description:
      'Add crisp percussion to your thumbpick toolkit! Drop snappy string slaps (`X`) on beats 2 and 4 while keeping chord melody bright and flowing.',
    stages: [
      {
        id: 'wm-04-s1',
        title: 'Clean Thumb-Slap Backbeat (2 & 4)',
        durationSeconds: 120,
        startBpm: 72,
        targetBpm: 88,
        focusCue: 'Let the side of your thumbpick fall gently onto string 6 on beats 2 & 4 for a tight snare snap.',
        thumbPattern: '1(Bass) 2(X) 3(Bass) 4(X)',
        measures: [
          makeMeasure({
            chord: 'G',
            bass: [
              [0, 6, 3, { dur: 4, accent: true }],
              [4, 6, -1, { dur: 4, tech: 'slap', accent: true }],
              [8, 5, 2, { dur: 4 }],
              [12, 6, -1, { dur: 4, tech: 'slap', accent: true }],
            ],
            treble: [
              [0, 2, 0, { dur: 4, finger: 'm' }],
              [8, 1, 3, { dur: 4, finger: 'a' }],
            ],
          }),
        ],
      },
      {
        id: 'wm-04-s2',
        title: 'Slap + Simultaneous Treble Melody',
        durationSeconds: 150,
        startBpm: 76,
        targetBpm: 92,
        focusCue: 'Keep melody notes floating smoothly off the backbeat while your thumb delivers beats 2 & 4 slap.',
        thumbPattern: 'Bass/Slap + offbeat melody',
        measures: [
          makeMeasure({
            chord: 'G',
            bass: [
              [0, 6, 3, { dur: 4, accent: true }],
              [4, 6, -1, { dur: 4, tech: 'slap', accent: true }],
              [8, 5, 2, { dur: 4 }],
              [12, 6, -1, { dur: 4, tech: 'slap', accent: true }],
            ],
            treble: [
              [2, 1, 3, { dur: 4, finger: 'a' }],
              [6, 2, 0, { dur: 4, finger: 'm' }],
              [10, 1, 0, { dur: 4, finger: 'a' }],
              [14, 2, 3, { dur: 2, finger: 'm' }],
            ],
          }),
          makeMeasure({
            chord: 'Cadd9',
            bass: [
              [0, 5, 3, { dur: 4, accent: true }],
              [4, 6, -1, { dur: 4, tech: 'slap', accent: true }],
              [8, 4, 2, { dur: 4 }],
              [12, 6, -1, { dur: 4, tech: 'slap', accent: true }],
            ],
            treble: [
              [2, 1, 0, { dur: 4, finger: 'a' }],
              [6, 2, 3, { dur: 4, finger: 'm' }],
              [10, 1, 3, { dur: 4, finger: 'a' }],
              [14, 2, 3, { dur: 2, finger: 'm' }],
            ],
          }),
        ],
      },
      {
        id: 'wm-04-s3',
        title: 'Modern Pop-Folk 4-Bar Groove',
        durationSeconds: 180,
        startBpm: 80,
        targetBpm: 96,
        focusCue: 'Make G – Em7 – Cadd9 – D sound like a full acoustic trio (bass, snare, and lead guitar).',
        thumbPattern: 'Full acoustic band pocket',
        measures: [
          makeMeasure({
            chord: 'G',
            bass: [
              [0, 6, 3, { dur: 4, accent: true }],
              [4, 6, -1, { dur: 4, tech: 'slap', accent: true }],
              [8, 6, 3, { dur: 2 }],
              [10, 5, 2, { dur: 2 }],
              [12, 6, -1, { dur: 4, tech: 'slap', accent: true }],
            ],
            treble: [
              [0, 1, 3, { dur: 4, finger: 'a' }],
              [6, 2, 0, { dur: 4, finger: 'm', accent: true }],
              [14, 1, 0, { dur: 2, finger: 'a' }],
            ],
          }),
          makeMeasure({
            chord: 'Em7',
            bass: [
              [0, 6, 0, { dur: 4, accent: true }],
              [4, 6, -1, { dur: 4, tech: 'slap', accent: true }],
              [8, 5, 2, { dur: 2 }],
              [10, 4, 2, { dur: 2 }],
              [12, 6, -1, { dur: 4, tech: 'slap', accent: true }],
            ],
            treble: [
              [0, 1, 0, { dur: 4, finger: 'a' }],
              [6, 2, 3, { dur: 4, finger: 'm', accent: true }],
              [14, 2, 0, { dur: 2, finger: 'm' }],
            ],
          }),
          makeMeasure({
            chord: 'Cadd9',
            bass: [
              [0, 5, 3, { dur: 4, accent: true }],
              [4, 6, -1, { dur: 4, tech: 'slap', accent: true }],
              [8, 4, 2, { dur: 2 }],
              [10, 5, 3, { dur: 2 }],
              [12, 6, -1, { dur: 4, tech: 'slap', accent: true }],
            ],
            treble: [
              [0, 2, 3, { dur: 4, finger: 'm' }],
              [6, 1, 0, { dur: 4, finger: 'a', accent: true }],
              [14, 2, 3, { dur: 2, finger: 'm' }],
            ],
          }),
          makeMeasure({
            chord: 'D',
            bass: [
              [0, 4, 0, { dur: 4, accent: true }],
              [4, 6, -1, { dur: 4, tech: 'slap', accent: true }],
              [8, 5, 0, { dur: 2 }],
              [10, 6, 2, { dur: 2 }],
              [12, 6, -1, { dur: 4, tech: 'slap', accent: true }],
            ],
            treble: [
              [0, 1, 2, { dur: 4, finger: 'a' }],
              [6, 2, 3, { dur: 4, finger: 'm', accent: true }],
              [14, 1, 0, { dur: 2, finger: 'a' }],
            ],
          }),
        ],
      },
      {
        id: 'wm-04-s4',
        title: 'Percussive Soloist Speed Run',
        durationSeconds: 150,
        startBpm: 84,
        targetBpm: 104,
        focusCue: 'Keep the slap light and surgical so your thumb immediately bounces cleanly back to the next bass root.',
        thumbPattern: 'Snappy slap-groove finish',
        measures: [
          makeMeasure({
            chord: 'G',
            bass: [
              [0, 6, 3, { dur: 4, accent: true }],
              [4, 6, -1, { dur: 4, tech: 'slap', accent: true }],
              [8, 5, 2, { dur: 4 }],
              [12, 6, -1, { dur: 4, tech: 'slap', accent: true }],
            ],
            treble: [
              [2, 1, 3, { dur: 2, finger: 'a' }],
              [6, 1, 0, { dur: 2, finger: 'a', accent: true }],
              [10, 2, 3, { dur: 2, finger: 'm' }],
              [14, 2, 0, { dur: 2, finger: 'm', accent: true }],
            ],
          }),
          makeMeasure({
            chord: 'Cadd9',
            bass: [
              [0, 5, 3, { dur: 4, accent: true }],
              [4, 6, -1, { dur: 4, tech: 'slap', accent: true }],
              [8, 4, 2, { dur: 4 }],
              [12, 6, -1, { dur: 4, tech: 'slap', accent: true }],
            ],
            treble: [
              [2, 1, 0, { dur: 2, finger: 'a' }],
              [6, 2, 3, { dur: 2, finger: 'm', accent: true }],
              [10, 1, 3, { dur: 2, finger: 'a' }],
              [14, 1, 0, { dur: 2, finger: 'a', accent: true }],
            ],
          }),
        ],
      },
    ],
  },
  {
    id: 'wm-05',
    code: 'WM-05',
    title: 'The 10-Minute Thumbpick Master Gauntlet',
    pillar: 'walking',
    difficulty: 5,
    keySignature: 'C / G / E',
    tuning: 'Standard (E-A-D-G-B-E)',
    description:
      'Put every skill to the ultimate test across four nonstop style shifts: zero-pinch offbeats, banjo roll cascades, walking jazz-blues, and percussive slap closer.',
    stages: [
      {
        id: 'wm-05-s1',
        title: 'Phase 1: Zero-Pinch Syncopated Engine',
        durationSeconds: 120,
        startBpm: 84,
        targetBpm: 102,
        focusCue: 'Lock straight in with crisp palm-muted alternating bass and zero simultaneous pinches.',
        thumbPattern: 'Alt P + pure offbeat fire',
        measures: [
          makeMeasure({
            chord: 'C',
            palmMuteBass: true,
            bass: [
              [0, 5, 3, { dur: 4, accent: true }],
              [4, 4, 2, { dur: 4 }],
              [8, 6, 3, { dur: 4 }],
              [12, 4, 2, { dur: 4 }],
            ],
            treble: [
              [2, 1, 0, { dur: 2, finger: 'a', accent: true }],
              [6, 2, 1, { dur: 4, finger: 'm' }],
              [10, 1, 3, { dur: 2, finger: 'a', accent: true }],
              [14, 2, 1, { dur: 2, finger: 'm' }],
            ],
          }),
          makeMeasure({
            chord: 'G7',
            palmMuteBass: true,
            bass: [
              [0, 6, 3, { dur: 4, accent: true }],
              [4, 4, 0, { dur: 4 }],
              [8, 5, 2, { dur: 4 }],
              [12, 4, 0, { dur: 4 }],
            ],
            treble: [
              [2, 1, 1, { dur: 2, finger: 'a', accent: true }],
              [6, 2, 0, { dur: 4, finger: 'm' }],
              [10, 1, 0, { dur: 2, finger: 'a', accent: true }],
              [14, 2, 3, { dur: 2, finger: 'm' }],
            ],
          }),
        ],
      },
      {
        id: 'wm-05-s2',
        title: 'Phase 2: 3+3+2 Thumbpick Banjo Roll',
        durationSeconds: 150,
        startBpm: 86,
        targetBpm: 106,
        focusCue: 'Shift seamlessly into sparkling 3-note Scruggs roll cycles across G and C.',
        thumbPattern: 'P(1), P(2&), P(4) roll',
        measures: [
          makeMeasure({
            chord: 'G',
            bass: [
              [0, 6, 3, { dur: 2, accent: true }],
              [6, 4, 0, { dur: 2, accent: true }],
              [12, 5, 2, { dur: 2, accent: true }],
            ],
            treble: [
              [2, 3, 0, { dur: 2, finger: 'i' }],
              [4, 2, 0, { dur: 2, finger: 'm' }],
              [8, 3, 0, { dur: 2, finger: 'i' }],
              [10, 1, 3, { dur: 2, finger: 'a' }],
              [14, 2, 0, { dur: 2, finger: 'm' }],
            ],
          }),
          makeMeasure({
            chord: 'C',
            bass: [
              [0, 5, 3, { dur: 2, accent: true }],
              [6, 4, 2, { dur: 2, accent: true }],
              [12, 6, 3, { dur: 2, accent: true }],
            ],
            treble: [
              [2, 3, 0, { dur: 2, finger: 'i' }],
              [4, 2, 1, { dur: 2, finger: 'm' }],
              [8, 3, 0, { dur: 2, finger: 'i' }],
              [10, 1, 0, { dur: 2, finger: 'a' }],
              [14, 2, 1, { dur: 2, finger: 'm' }],
            ],
          }),
        ],
      },
      {
        id: 'wm-05-s3',
        title: 'Phase 3: Walking Jazz-Blues Comp',
        durationSeconds: 180,
        startBpm: 90,
        targetBpm: 112,
        swingAmount: 0.26,
        focusCue: 'Relax into deep swing! Keep every quarter-note bass step smooth under tight 7th-chord pops.',
        thumbPattern: 'Walking G7–C7 swing',
        measures: [
          makeMeasure({
            chord: 'G7',
            bass: [
              [0, 6, 3, { dur: 4, accent: true }],
              [4, 5, 0, { dur: 4 }],
              [8, 5, 2, { dur: 4 }],
              [12, 5, 3, { dur: 4 }],
            ],
            treble: [
              [6, 3, 4, { dur: 2, finger: 'i', accent: true }],
              [6, 2, 3, { dur: 2, finger: 'm', accent: true }],
              [14, 1, 3, { dur: 2, finger: 'a' }],
            ],
          }),
          makeMeasure({
            chord: 'C7',
            bass: [
              [0, 5, 3, { dur: 4, accent: true }],
              [4, 4, 0, { dur: 4 }],
              [8, 4, 2, { dur: 4 }],
              [12, 4, 3, { dur: 4 }],
            ],
            treble: [
              [6, 3, 3, { dur: 2, finger: 'i', accent: true }],
              [6, 2, 5, { dur: 2, finger: 'm', accent: true }],
              [14, 1, 3, { dur: 2, finger: 'a' }],
            ],
          }),
        ],
      },
      {
        id: 'wm-05-s4',
        title: 'Phase 4: Slap & Melody Victory Closer',
        durationSeconds: 150,
        startBpm: 94,
        targetBpm: 116,
        focusCue: 'Finish strong! Crisp backbeat slaps, singing high strings, total right-hand freedom.',
        thumbPattern: 'Bass/Slap + syncopated lead',
        measures: [
          makeMeasure({
            chord: 'E',
            bass: [
              [0, 6, 0, { dur: 4, accent: true }],
              [4, 6, -1, { dur: 4, tech: 'slap', accent: true }],
              [8, 5, 2, { dur: 4 }],
              [12, 6, -1, { dur: 4, tech: 'slap', accent: true }],
            ],
            treble: [
              [2, 1, 0, { dur: 2, finger: 'a' }],
              [6, 2, 0, { dur: 2, finger: 'm', accent: true }],
              [10, 1, 4, { dur: 2, finger: 'a', accent: true }],
              [14, 1, 0, { dur: 2, finger: 'a' }],
            ],
          }),
          makeMeasure({
            chord: 'A',
            bass: [
              [0, 5, 0, { dur: 4, accent: true }],
              [4, 6, -1, { dur: 4, tech: 'slap', accent: true }],
              [8, 4, 2, { dur: 4 }],
              [12, 6, -1, { dur: 4, tech: 'slap', accent: true }],
            ],
            treble: [
              [2, 1, 0, { dur: 2, finger: 'a' }],
              [6, 2, 2, { dur: 2, finger: 'm', accent: true }],
              [10, 1, 5, { dur: 2, finger: 'a', accent: true }],
              [14, 1, 0, { dur: 2, finger: 'a' }],
            ],
          }),
        ],
      },
    ],
  },
];
