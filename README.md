# ThumbForge

A focused **fingerstyle thumbpick independence practice studio** for intermediate+ acoustic guitarists — featuring **120 standalone single lessons** (grouped across 30 progressive 4-part series), **playable dual-voice Guitar Pro–style tablature**, and an exact **150° sweeping mechanical brass pendulum metronome**.

## Features

- **120 Standalone Single Lessons (6 Pillars × 5 Series × 4 Parts)** — one focused topic per screen with individual mastery check-off (`Mark as Mastered` ↔ `✓ Mastered`), grouped under clean module series headers in the Lesson Library:
  - **Boom-Chick & Thumb Anchor** (`BC-01`–`BC-05`, 20 lessons) — palm-muted alternating bass, root-fifth string switching, dead-thumb blues stamina, wide string jumps, and zero-pinch separation
  - **Syncopation & Offbeat Treble** (`SY-01`–`SY-05`, 20 lessons) — `"2&"` melody pushes, all-four-`"&"` displacement, across-the-barline `"4&"` ties, country sixths, and 16th-note sparks
  - **Travis Picking & Americana** (`TP-01`–`TP-05`, 20 lessons) — Merle Travis cannonball groove, Chet Atkins chimes & walk-downs, Tommy Emmanuel boom-chick pop, thumbpick banjo rolls, and walking turnarounds
  - **Piedmont Blues & Ragtime** (`PB-01`–`PB-05`, 20 lessons) — Mississippi John Hurt rolling C rag, Freight Train, East Coast swing in E & A, circle-of-fifths ragtime bounce, and swung Delta blues
  - **Polyrhythms & Dynamics** (`PR-01`–`PR-05`, 20 lessons) — 3-over-2 cross-rhythms, hammer/pull ornaments over steady thumb, dynamic voice separation, independent scalar runs, and 5/8 melodic drift
  - **Walking Bass & Modern Style** (`WM-01`–`WM-05`, 20 lessons) — 4-to-the-bar jazz-blues walking thumb, bossa nova dotted bass & clave, contrary-motion counterpoint, thumb slap (`X`), and the Master Gauntlet
- **Single-Lesson Mastery Practice Studio**: Zero stacked stage tabs and zero forced auto-jumps. Every lesson has its own focused screen, elapsed practice timer (`elapsed / rec target`), `Save PB` button, coaching cue, `75% / 85% / 100%` speed presets, `← Prev` / `Next →` navigation, and post-mastery `Next Lesson →` banner.
- **Grouped Checklist Lesson Library**: "Next Lesson to Master" hero spotlight, pillar tabs with `done/20` counts, status filters (`All / To Master / Mastered / Saved`), difficulty filters (`1★–5★`), search, series progress bars, and direct inline `○` / `✓` mastery checkboxes.
- **Playable Dual-Voice Guitar Pro Tablature**: Separate stems-up **Treble Melody** (amber `i/m/a`) and stems-down **Thumbpick Bass** (emerald `P`), primary 8th & secondary 16th beams, curved tie arcs, `P.M.` bracket, `X` thumb slaps, pinch sync connectors, toggleable `P/i/m/a` fingering & counts, and click-to-loop bar playback.
- **Karplus-Strong Fingerstyle Audio & Voice Isolation**: Distinct synthesized timbres for palm-muted thumbpick bass, open bass, finger-plucked treble, slurs, natural harmonics, and percussive slaps — with **Voice Isolation** (`Both` / `Thumb P` / `i/m/a`) and independent Thumb / Treble / Click volume faders.
- **Exact 150° Sweeping Pendulum Metronome**: Smooth 60fps brass pendulum arc (`-75°` to `+75°`) with `0°` center offbeat beacon, sliding BPM counterweight bob, `Wood / Rim / 2&4 / Thumb / Mute` kits, `1/4 / 1/8 / 1/16` subdivisions, Piedmont/Delta swing toggle, Tap Tempo, 4-beat count-in, and Auto-Ramp (`+2/+4 BPM` every `4/8` bars).
- **Custom Independence Lab & Progress Tracking**: Interactive 1-bar groove matrix rendered live in playable Guitar Pro tab, plus local-first `completedLessonIds` mastery tracking, Personal Best BPMs, daily streaks, clickable practice log, zero-data-loss legacy migration, and JSON export/import backup.

## Keyboard Shortcuts (Practice Studio)

| Key | Action |
|---|---|
| `Space` | Play / Pause |
| `C` | Toggle Mastered check-off |
| `←` / `→` | Previous / Next single lesson |
| `↑` / `↓` (or `]` / `[`) | BPM ±2 |
| `R` | Restart from Bar 1 |
| `G` | Toggle guitar reference audio |
| `M` | Mute / unmute metronome click |
| `B` / `T` / `V` | Bass-only / Treble-only / Both voices |

## How to Run

```bash
npm install
npm run dev
```

- **Live App (GitHub Pages):** https://jamesrichardson493.github.io/ThumbForge/
- **Repository:** https://github.com/jamesrichardson493/ThumbForge
- **Local URL:** `http://localhost:5178`
- **Tests:** `npm test`
- **Production Build:** `npm run build`
