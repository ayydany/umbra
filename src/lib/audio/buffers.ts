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

/**
 * Water lapping close by, as a seamless loop: short bursts of noise rung
 * through a resonant band that sweeps down as each lap breaks, sometimes
 * with a gurgle under it. Laps bunch together as each swell passes.
 */
export function lappingBuffer(
  ctx: BaseAudioContext,
  rate: number,
  tone: number,
  swell: number,
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  // A whole number of swells, so the loop's rhythm doesn't hiccup.
  const seconds = Math.max(Math.round(16 / swell), 1) * swell;
  // Half a second extra, which `seamless` folds back into the start.
  const buffer = ctx.createBuffer(
    2,
    Math.floor(sampleRate * (seconds + 0.5)),
    sampleRate,
  );
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  const rand = (min: number, max: number) => min + Math.random() * (max - min);

  let time = 0;
  while (time < seconds - 0.6) {
    // Laps come thickest just after each swell's crest.
    const phase = (time % swell) / swell;
    const crest = Math.pow(Math.sin(Math.PI * phase), 2);
    time += -Math.log(1 - Math.random()) / (rate * (0.3 + 1.7 * crest));
    if (time >= seconds - 0.6) break;

    const start = Math.floor(time * sampleRate);
    const length = Math.floor(rand(0.12, 0.45) * sampleRate);
    const amp = rand(0.25, 1) * (0.4 + 0.6 * crest);
    const pan = rand(0.15, 0.85);
    const from = tone * rand(0.6, 1.7);
    const to = from * rand(0.45, 0.75);
    const q = rand(3, 8);
    const attack = rand(0.015, 0.06) * sampleRate;

    // A band-pass biquad whose centre glides from `from` to `to`.
    let x1 = 0,
      x2 = 0,
      y1 = 0,
      y2 = 0;
    let b0 = 0,
      a1 = 0,
      a2 = 0,
      a0 = 1;
    for (let i = 0; i < length; i++) {
      if (i % 32 === 0) {
        const f = from * Math.pow(to / from, i / length);
        const w = (2 * Math.PI * f) / sampleRate;
        const alpha = Math.sin(w) / (2 * q);
        a0 = 1 + alpha;
        b0 = alpha;
        a1 = -2 * Math.cos(w);
        a2 = 1 - alpha;
      }
      const x = Math.random() * 2 - 1;
      const y = (b0 * x - b0 * x2 - a1 * y1 - a2 * y2) / a0;
      x2 = x1;
      x1 = x;
      y2 = y1;
      y1 = y;
      const envelope =
        i < attack ? i / attack : Math.exp((-5 * (i - attack)) / length);
      const v = y * envelope * amp * 2.5;
      left[start + i]! += v * (1 - pan);
      right[start + i]! += v * pan;
    }

    // Now and then a gurgle: a bubble of air pushed under and released.
    if (Math.random() < 0.3) {
      const at = start + Math.floor(rand(0.02, 0.15) * sampleRate);
      const glug = Math.floor(rand(0.05, 0.12) * sampleRate);
      const f0 = rand(160, 420);
      let phase = 0;
      for (let i = 0; i < glug && at + i < left.length; i++) {
        phase += (2 * Math.PI * f0 * (1 + (0.8 * i) / glug)) / sampleRate;
        const v =
          Math.sin(phase) * Math.exp((-4 * i) / glug) * amp * rand(0.15, 0.3);
        left[at + i]! += v * (1 - pan);
        right[at + i]! += v * pan;
      }
    }
  }
  return seamless(ctx, buffer, Math.floor(sampleRate * 0.5));
}
