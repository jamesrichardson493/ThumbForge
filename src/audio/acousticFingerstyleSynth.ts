/**
 * Acoustic steel-string fingerstyle synthesizer using damped Karplus-Strong synthesis.
 * Produces distinct timbres for palm-muted thumbpick bass, open bass, finger-plucked treble,
 * hammer/pull slurs, natural harmonics, and percussive thumb-slap knocks.
 * Buffers are cached per (sampleRate, midiNote, variant) for zero-latency scheduling.
 */
export type SynthVariant =
  | 'bass-pm'
  | 'bass-open'
  | 'treble'
  | 'treble-slur'
  | 'treble-harmonic'
  | 'slap';

const bufferCache = new Map<string, AudioBuffer>();

function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function makeSeededRand(seedInit: number): () => number {
  let seed = seedInit >>> 0;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };
}

export function getFingerstyleBuffer(
  ctx: AudioContext,
  midiNote: number,
  variant: SynthVariant
): AudioBuffer {
  const cacheKey =
    variant === 'slap' ? `${ctx.sampleRate}:slap` : `${ctx.sampleRate}:${midiNote}:${variant}`;
  const existing = bufferCache.get(cacheKey);
  if (existing) return existing;

  const sampleRate = ctx.sampleRate;

  if (variant === 'slap') {
    const durationSec = 0.14;
    const totalSamples = Math.floor(sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, totalSamples, sampleRate);
    const data = buffer.getChannelData(0);
    const rand = makeSeededRand(987654321);

    let lp = 0;
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const bodyThump = Math.sin(2 * Math.PI * (125 - t * 420) * t) * Math.exp(-t * 48);
      const stringClick = rand() * Math.exp(-t * 95);
      lp = lp * 0.55 + stringClick * 0.45;
      data[i] = Math.max(-1, Math.min(1, bodyThump * 0.72 + lp * 0.65));
    }
    bufferCache.set(cacheKey, buffer);
    return buffer;
  }

  const durationSec =
    variant === 'bass-pm'
      ? 0.38
      : variant === 'treble-slur'
        ? 1.15
        : variant === 'treble-harmonic'
          ? 1.85
          : variant === 'bass-open'
            ? 1.5
            : 1.6;

  const totalSamples = Math.floor(sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, totalSamples, sampleRate);
  const data = buffer.getChannelData(0);

  const freq =
    variant === 'treble-harmonic' ? midiToFrequency(midiNote) * 2 : midiToFrequency(midiNote);
  const period = Math.max(2, Math.floor(sampleRate / freq));
  const ring = new Float32Array(period);
  const rand = makeSeededRand((midiNote * 2654435761 + variant.length * 97) >>> 0);

  if (variant === 'treble-harmonic') {
    // Pure bell-like sine + soft 2nd overtone
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const env = Math.exp(-t * 2.2) * (1 - Math.exp(-t * 280));
      data[i] =
        (Math.sin(2 * Math.PI * freq * t) * 0.8 +
          Math.sin(2 * Math.PI * freq * 2.001 * t) * 0.18 * Math.exp(-t * 5)) *
        env *
        0.52;
    }
    bufferCache.set(cacheKey, buffer);
    return buffer;
  }

  // Excitation brightness shaped per voice & thumbpick character
  const brightness =
    variant === 'bass-pm'
      ? 0.42
      : variant === 'bass-open'
        ? 0.56
        : variant === 'treble-slur'
          ? 0.32
          : 0.68;

  let prevNoise = 0;
  for (let i = 0; i < period; i++) {
    const raw = rand();
    const filtered = prevNoise * (1 - brightness) + raw * brightness;
    prevNoise = filtered;
    const windowEnv = Math.sin((Math.PI * i) / period);
    // Subtle celluloid thumbpick transient snap for bass voices
    const pickSnap =
      variant === 'bass-pm' || variant === 'bass-open'
        ? Math.sin((Math.PI * 2 * i) / period) * 0.18
        : 0;
    ring[i] = filtered * (0.42 + 0.58 * windowEnv) + pickSnap;
  }

  // Palm-muted thumbpick bass decays tightly and warmly
  const damping =
    variant === 'bass-pm'
      ? 0.976
      : variant === 'bass-open'
        ? 0.9964 - Math.max(0, midiNote - 45) * 0.0001
        : 0.9958 - Math.max(0, midiNote - 55) * 0.00015;

  const bodyAlpha =
    variant === 'bass-pm' ? 0.36 : variant === 'bass-open' ? 0.48 : 0.66;

  let idx = 0;
  let prev = ring[period - 1];
  let bodyState = 0;

  for (let i = 0; i < totalSamples; i++) {
    const current = ring[idx];
    const next = damping * 0.5 * (current + prev);
    prev = current;
    ring[idx] = next;
    idx = (idx + 1) % period;

    bodyState = bodyState + bodyAlpha * (current - bodyState);

    // Warm low-end thumbpick punch right at the attack of palm-muted bass
    const t = i / sampleRate;
    const thump =
      variant === 'bass-pm'
        ? Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 16) * 0.42
        : 0;

    const tailProgress = i / totalSamples;
    const tailFade = tailProgress > 0.78 ? (1 - tailProgress) / 0.22 : 1;
    const gainScale =
      variant === 'bass-pm'
        ? 0.95
        : variant === 'bass-open'
          ? 0.88
          : variant === 'treble-slur'
            ? 0.68
            : 0.85;

    data[i] = Math.max(-1, Math.min(1, (bodyState + thump) * tailFade * gainScale));
  }

  bufferCache.set(cacheKey, buffer);
  return buffer;
}

export function clearFingerstyleBufferCache(): void {
  bufferCache.clear();
}
