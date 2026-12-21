import type { EventSynth } from "@/types/soundscape";

import { noiseBuffer } from "./buffers";

/**
 * Brings each Synth to a peak near -3 dBFS, measured by rendering them
 * offline, so an Event's dB range means the same thing whatever its Synth.
 */
const CALIBRATION: Record<EventSynth["type"], number> = {
  drip: 1,
  chime: 1,
  bubble: 1,
  creak: 2.6,
  thunder: 1,
  roar: 0.45,
  chant: 1.7,
  whisper: 3,
  rustle: 1.3,
  chain: 2,
  splash: 1.3,
  pad: 1,
  pluck: 1,
};

/**
 * Plays one Event Variation's Synth into `out`, starting at `t` with every
 * frequency scaled by `pitch`. Returns when it has fallen silent. Its nodes
 * stop themselves and are then garbage-collected.
 */
export function playEventSynth(
  ctx: BaseAudioContext,
  synth: EventSynth,
  destination: AudioNode,
  t: number,
  pitch: number,
): number {
  const out = new GainNode(ctx, { gain: CALIBRATION[synth.type] });
  out.connect(destination);
  switch (synth.type) {
    case "drip":
      return drip(ctx, out, t, synth.frequency * pitch);
    case "chime":
      return chime(ctx, out, t, synth.frequency * pitch, synth.decay);
    case "bubble":
      return bubble(ctx, out, t, synth.frequency * pitch, synth.count);
    case "creak":
      return creak(ctx, out, t, synth, pitch);
    case "thunder":
      return thunder(ctx, out, t, synth.duration, pitch);
    case "roar":
      return roar(ctx, out, t, synth.frequency * pitch, synth.duration);
    case "chant":
      return chant(ctx, out, t, synth, pitch);
    case "whisper":
      return whisper(ctx, out, t, synth.duration, pitch);
    case "rustle":
      return rustle(ctx, out, t, synth.duration, pitch);
    case "chain":
      return chain(ctx, out, t, synth.count, pitch);
    case "splash":
      return splash(ctx, out, t, synth.tone * pitch, synth.duration);
    case "pad":
      return pad(ctx, out, t, synth, pitch);
    case "pluck":
      return pluck(ctx, out, t, synth, pitch);
  }
}

const rand = (min: number, max: number) => min + Math.random() * (max - min);

/** A gain node that rises to `peak` over `attack` and decays over `decay`. */
function envelope(
  ctx: BaseAudioContext,
  t: number,
  attack: number,
  peak: number,
  decay: number,
): GainNode {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(peak, t + attack);
  gain.gain.setTargetAtTime(0, t + attack, decay / 4);
  return gain;
}

function noise(
  ctx: BaseAudioContext,
  color: "white" | "pink" | "brown",
  t: number,
  duration: number,
) {
  const buffer = noiseBuffer(ctx, color);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.start(t, Math.random() * buffer.duration);
  source.stop(t + duration);
  return source;
}

function tone(
  ctx: BaseAudioContext,
  type: OscillatorType,
  frequency: number,
  t: number,
  duration: number,
) {
  const osc = new OscillatorNode(ctx, { type, frequency });
  osc.start(t);
  osc.stop(t + duration);
  return osc;
}

/** A water drop: a resonant plink whose pitch sweeps up as it rings. */
function drip(ctx: BaseAudioContext, out: AudioNode, t: number, f: number) {
  const osc = tone(ctx, "sine", f, t, 0.4);
  osc.frequency.setValueAtTime(f, t);
  osc.frequency.exponentialRampToValueAtTime(f * 2.2, t + 0.08);
  osc.connect(envelope(ctx, t, 0.002, 0.8, 0.12)).connect(out);
  return t + 0.4;
}

/** Struck glass or metal: inharmonic partials, the high ones fading first. */
function chime(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  f: number,
  decay: number,
) {
  const partials = [1, 2.76, 5.4, 8.93];
  partials.forEach((ratio, i) => {
    const length = decay / (1 + i * 0.8);
    tone(ctx, "sine", f * ratio, t, length + 0.1)
      .connect(envelope(ctx, t, 0.002, 0.35 / (i + 1), length))
      .connect(out);
  });
  return t + decay + 0.1;
}

/** A few bubbles rising through liquid, each a quick upward chirp. */
function bubble(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  f: number,
  count: number,
) {
  let at = t;
  for (let i = 0; i < count; i++) {
    const pitch = f * rand(0.75, 1.35);
    const osc = tone(ctx, "sine", pitch, at, 0.12);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.6, at + 0.05);
    osc.connect(envelope(ctx, at, 0.004, rand(0.3, 0.7), 0.06)).connect(out);
    at += rand(0.04, 0.18);
  }
  return at + 0.15;
}

/**
 * Wood under strain: a judder of stick-slip pulses through a resonance,
 * the judder rate wandering as the load shifts.
 */
function creak(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  synth: Extract<EventSynth, { type: "creak" }>,
  pitch: number,
) {
  const { duration } = synth;
  const osc = tone(ctx, "sawtooth", synth.frequency * pitch, t, duration + 0.1);
  osc.frequency.setValueAtTime(synth.frequency * pitch, t);
  for (let at = t + 0.03; at < t + duration; at += rand(0.03, 0.09)) {
    osc.frequency.linearRampToValueAtTime(
      synth.frequency * pitch * rand(0.7, 1.35),
      at,
    );
  }
  const body = new BiquadFilterNode(ctx, {
    type: "bandpass",
    frequency: synth.tone * pitch,
    Q: 5,
  });
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t);
  for (let at = t + 0.05; at < t + duration; at += rand(0.06, 0.2)) {
    gain.gain.linearRampToValueAtTime(rand(0.2, 1), at);
  }
  gain.gain.linearRampToValueAtTime(0, t + duration);
  osc.connect(body).connect(gain).connect(out);
  return t + duration + 0.1;
}

/** A crack, then a rumble that rolls and swells as it fades. */
function thunder(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  duration: number,
  pitch: number,
) {
  const source = noise(ctx, "brown", t, duration);
  const filter = new BiquadFilterNode(ctx, { type: "lowpass", Q: 0.5 });
  filter.frequency.setValueAtTime(2400 * pitch, t);
  filter.frequency.exponentialRampToValueAtTime(
    120 * pitch,
    t + duration * 0.4,
  );
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(1, t + 0.03);
  let level = 0.9;
  for (let at = t + 0.3; at < t + duration; at += rand(0.25, 0.7)) {
    level *= rand(0.7, 1.05);
    gain.gain.linearRampToValueAtTime(level * rand(0.6, 1), at);
  }
  gain.gain.linearRampToValueAtTime(0, t + duration);
  source.connect(filter).connect(gain).connect(out);
  return t + duration;
}

/** Something huge and far off: a low growl that sinks as it fades. */
function roar(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  f: number,
  duration: number,
) {
  const end = t + duration;
  const osc = tone(ctx, "sawtooth", f, t, duration);
  osc.frequency.setValueAtTime(f, t);
  osc.frequency.linearRampToValueAtTime(f * 0.75, end);
  const growl = noise(ctx, "brown", t, duration);
  const filter = new BiquadFilterNode(ctx, {
    type: "lowpass",
    frequency: f * 4,
    Q: 2,
  });
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(1, t + duration * 0.4);
  gain.gain.linearRampToValueAtTime(0, end);
  osc.connect(filter);
  growl.connect(filter);
  filter.connect(gain).connect(out);
  return end;
}

/** Vowel formants in Hz, with their relative strengths. */
const VOWELS = {
  ah: [
    [700, 1],
    [1220, 0.5],
    [2600, 0.25],
  ],
  oo: [
    [300, 1],
    [870, 0.4],
    [2240, 0.15],
  ],
  eh: [
    [530, 1],
    [1840, 0.45],
    [2480, 0.25],
  ],
} as const;

/** Distant voices holding a note, a fifth and an octave together. */
function chant(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  synth: Extract<EventSynth, { type: "chant" }>,
  pitch: number,
) {
  const { duration } = synth;
  const end = t + duration;
  const f = synth.frequency * pitch;
  const voices = ctx.createGain();
  for (const ratio of [1, 1, 1.5, 2]) {
    const osc = tone(ctx, "sawtooth", f * ratio, t, duration);
    osc.detune.value = rand(-12, 12);
    // A slow, slightly different vibrato for each singer.
    const vibrato = tone(ctx, "sine", rand(4.2, 5.6), t, duration);
    const depth = ctx.createGain();
    depth.gain.value = rand(4, 9);
    vibrato.connect(depth).connect(osc.detune);
    osc.connect(voices);
  }
  const mouth = ctx.createGain();
  for (const [frequency, strength] of VOWELS[synth.vowel]) {
    const formant = new BiquadFilterNode(ctx, {
      type: "bandpass",
      frequency,
      Q: 9,
    });
    const level = ctx.createGain();
    level.gain.value = strength * 0.6;
    voices.connect(formant).connect(level).connect(mouth);
  }
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(1, t + Math.min(2, duration * 0.3));
  gain.gain.setValueAtTime(1, end - Math.min(2.5, duration * 0.4));
  gain.gain.linearRampToValueAtTime(0, end);
  mouth.connect(gain).connect(out);
  return end;
}

/** Breathy syllables with no voice behind them. */
function whisper(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  duration: number,
  pitch: number,
) {
  const source = noise(ctx, "white", t, duration);
  const formant = new BiquadFilterNode(ctx, { type: "bandpass", Q: 6 });
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t);
  const vowels = Object.values(VOWELS);
  for (let at = t; at < t + duration - 0.15; at += rand(0.12, 0.3)) {
    const vowel = vowels[Math.floor(Math.random() * vowels.length)]!;
    formant.frequency.setTargetAtTime(vowel[1][0] * pitch, at, 0.03);
    gain.gain.linearRampToValueAtTime(rand(0.3, 1), at + 0.04);
    gain.gain.linearRampToValueAtTime(rand(0, 0.15), at + 0.1);
  }
  gain.gain.linearRampToValueAtTime(0, t + duration);
  source.connect(formant).connect(gain).connect(out);
  return t + duration;
}

/** Paper being handled: bright noise in a few quick flutters. */
function rustle(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  duration: number,
  pitch: number,
) {
  const source = noise(ctx, "white", t, duration);
  const filter = new BiquadFilterNode(ctx, {
    type: "bandpass",
    frequency: 3200 * pitch,
    Q: 0.8,
  });
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t);
  for (let at = t; at < t + duration - 0.05; at += rand(0.03, 0.12)) {
    gain.gain.linearRampToValueAtTime(rand(0.1, 0.8), at + 0.015);
    gain.gain.linearRampToValueAtTime(rand(0, 0.2), at + 0.04);
  }
  gain.gain.linearRampToValueAtTime(0, t + duration);
  source.connect(filter).connect(gain).connect(out);
  return t + duration;
}

/** Links of chain shifting: a run of small metallic clinks. */
function chain(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  count: number,
  pitch: number,
) {
  let at = t;
  for (let i = 0; i < count; i++) {
    const f = rand(1800, 3400) * pitch;
    for (const ratio of [1, 1.47, 2.09]) {
      tone(ctx, "sine", f * ratio, at, 0.15)
        .connect(envelope(ctx, at, 0.001, rand(0.08, 0.2) / ratio, 0.09))
        .connect(out);
    }
    at += rand(0.05, 0.22);
  }
  return at + 0.15;
}

/**
 * Water slapping a wooden hull: a hollow thunk through the planks, the
 * slosh of the water itself rung through a sweeping resonance, then a few
 * drops falling back.
 */
function splash(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  f: number,
  duration: number,
) {
  // The hull: a low, quickly damped knock.
  const hull = tone(ctx, "sine", rand(95, 150), t, 0.35);
  hull.frequency.exponentialRampToValueAtTime(70, t + 0.3);
  hull.connect(envelope(ctx, t, 0.004, 0.55, 0.16)).connect(out);

  // The slosh: noise through a narrow band that falls as the water drains.
  const source = noise(ctx, "white", t, duration + 0.1);
  const filter = new BiquadFilterNode(ctx, { type: "bandpass", Q: 4 });
  filter.frequency.setValueAtTime(f * 1.3, t);
  filter.frequency.exponentialRampToValueAtTime(f * 0.45, t + duration);
  const wash = new BiquadFilterNode(ctx, { type: "lowpass", frequency: f * 3 });
  source
    .connect(filter)
    .connect(wash)
    .connect(envelope(ctx, t, 0.03, 1, duration * 0.9))
    .connect(out);

  // Drops falling back onto the surface.
  let end = t + duration;
  const drops = Math.floor(rand(1, 4));
  for (let i = 0; i < drops; i++) {
    const at = t + duration * rand(0.4, 1.3);
    const pitch = rand(1100, 2300);
    const drop = tone(ctx, "sine", pitch, at, 0.12);
    drop.frequency.exponentialRampToValueAtTime(pitch * 1.8, at + 0.04);
    drop.connect(envelope(ctx, at, 0.002, rand(0.05, 0.15), 0.06)).connect(out);
    end = Math.max(end, at + 0.12);
  }
  return end;
}

/**
 * A chord that swells in and dies away. Each note is a detuned pair spread
 * across the stereo field, entering a little apart from the others, and the
 * whole brightens and darkens with the swell.
 */
function pad(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  synth: Extract<EventSynth, { type: "pad" }>,
  pitch: number,
) {
  const { frequencies, duration } = synth;
  const end = t + duration;
  const cutoff = synth.cutoff * pitch;
  const filter = new BiquadFilterNode(ctx, { type: "lowpass", Q: 0.4 });
  filter.frequency.setValueAtTime(cutoff * 0.35, t);
  filter.frequency.linearRampToValueAtTime(cutoff, t + duration * 0.45);
  filter.frequency.linearRampToValueAtTime(cutoff * 0.3, end);
  filter.connect(out);

  frequencies.forEach((note, i) => {
    const start = t + (i ? rand(0, duration * 0.1) : 0);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, start);
    // Higher notes sit further back, as in a small choir.
    const peak = 0.5 / Math.sqrt(frequencies.length) / (1 + i * 0.25);
    gain.gain.linearRampToValueAtTime(peak, t + duration * rand(0.35, 0.5));
    gain.gain.linearRampToValueAtTime(peak * 0.6, t + duration * 0.7);
    gain.gain.linearRampToValueAtTime(0, end);
    gain.connect(filter);
    for (const side of [-1, 1]) {
      const osc = tone(ctx, "triangle", note * pitch, start, end - start);
      osc.detune.value = side * rand(3, 6);
      const pan = new StereoPannerNode(ctx, { pan: side * rand(0.2, 0.7) });
      osc.connect(pan).connect(gain);
    }
  });
  return end;
}

/** Notes plucked one after another on soft strings, each left to ring. */
function pluck(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  synth: Extract<EventSynth, { type: "pluck" }>,
  pitch: number,
) {
  const { frequencies, spacing, decay } = synth;
  let at = t;
  frequencies.forEach((note, i) => {
    if (i) at += spacing * rand(0.85, 1.2);
    const f = note * pitch;
    const touch = rand(0.65, 1);
    // A string's partials: the higher ones quieter, and gone sooner.
    [1, 2, 3, 4, 5].forEach((partial) => {
      const length = decay / partial;
      // A stiff string's partials run slightly sharp.
      const sharp = Math.sqrt(1 + 0.0004 * partial * partial);
      tone(ctx, "sine", f * partial * sharp, at, length + 0.1)
        .connect(
          envelope(ctx, at, 0.006, (0.5 * touch) / partial ** 1.6, length),
        )
        .connect(out);
    });
  });
  return at + decay + 0.1;
}
