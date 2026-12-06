/**
 * Audio buffers computed in the browser: noise for Synths and the reverb's
 * impulse response. Cached per AudioContext, since noise is costly to make
 * and identical every time.
 */

export type NoiseColor = "white" | "pink" | "brown";

const NOISE_SECONDS = 12;
const noiseCache = new WeakMap<
  BaseAudioContext,
  Map<NoiseColor, AudioBuffer>
>();

/** A stereo noise loop whose two channels are independent. */
export function noiseBuffer(
  ctx: BaseAudioContext,
  color: NoiseColor,
): AudioBuffer {
  let byColor = noiseCache.get(ctx);
  if (!byColor)
    noiseCache.set(ctx, (byColor = new Map<NoiseColor, AudioBuffer>()));
  const cached = byColor.get(color);
  if (cached) return cached;

  const length = Math.floor(ctx.sampleRate * NOISE_SECONDS);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    fillNoise(buffer.getChannelData(channel), color);
  }
  const looped = seamless(ctx, buffer, Math.floor(ctx.sampleRate * 0.5));
  byColor.set(color, looped);
  return looped;
}

function fillNoise(data: Float32Array, color: NoiseColor) {
  if (color === "white") {
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return;
  }
  if (color === "brown") {
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = last * 3.5;
    }
    return;
  }
  // Pink noise, by Paul Kellet's economical filter.
  let b0 = 0,
    b1 = 0,
    b2 = 0,
    b3 = 0,
    b4 = 0,
    b5 = 0,
    b6 = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
    b6 = white * 0.115926;
  }
}

/**
 * Returns a copy of `buffer` that loops without a click: its last `fade`
 * samples are blended into its head and dropped, so the end runs straight
 * on into the start.
 */
export function seamless(
  ctx: BaseAudioContext,
  buffer: AudioBuffer,
  fade: number,
): AudioBuffer {
  const length = buffer.length - fade;
  const out = ctx.createBuffer(
    buffer.numberOfChannels,
    length,
    buffer.sampleRate,
  );
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const data = buffer.getChannelData(channel);
    const target = out.getChannelData(channel);
    target.set(data.subarray(0, length));
    for (let i = 0; i < fade; i++) {
      // Equal-power blend: the tail fades out as the head fades in.
      const t = (i / fade) * (Math.PI / 2);
      target[i] = data[i]! * Math.sin(t) + data[length + i]! * Math.cos(t);
    }
  }
  return out;
}

/**
 * Sparse random pops, for fire and rain. Each pop is a few milliseconds of
 * decaying noise, panned and pitched at random by its own short decay.
 */
export function crackleBuffer(
  ctx: BaseAudioContext,
  density: number,
): AudioBuffer {
  const seconds = 10;
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(2, Math.floor(rate * seconds), rate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  const pops = Math.round(density * seconds);
  for (let p = 0; p < pops; p++) {
    const start = Math.floor(Math.random() * (left.length - rate * 0.02));
    const length = Math.floor(rate * (0.0008 + Math.random() * 0.006));
    // Loudness varies a lot: most pops are faint, a few snap.
    const amp = Math.pow(Math.random(), 3) * 0.9 + 0.05;
    const pan = Math.random();
    for (let i = 0; i < length; i++) {
      const v = (Math.random() * 2 - 1) * amp * Math.exp((-6 * i) / length);
      left[start + i]! += v * (1 - pan);
      right[start + i]! += v * pan;
    }
  }
  return seamless(ctx, buffer, Math.floor(rate * 0.5));
}

/** A stereo reverb impulse: noise that decays over `decay` seconds. */
export function impulseResponse(
  ctx: BaseAudioContext,
  decay: number,
): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * decay);
  const buffer = ctx.createBuffer(2, length, rate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let smooth = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      // Later reflections are darker: smooth more as the tail goes on.
      const white = Math.random() * 2 - 1;
      smooth += (white - smooth) * (1 - 0.85 * t);
      data[i] = smooth * Math.pow(1 - t, 3);
    }
  }
  return buffer;
}
