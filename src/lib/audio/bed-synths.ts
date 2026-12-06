import type { BedSynth } from "@/types/soundscape";

import { crackleBuffer, lappingBuffer, noiseBuffer } from "./buffers";

/** Something playing that can be stopped at an audio-clock time. */
export type Voice = { stop(at: number): void };

/** Starts a Bed's Synth into `out`; it runs until stopped. */
export function startBedSynth(
  ctx: BaseAudioContext,
  synth: BedSynth,
  out: AudioNode,
  at: number,
): Voice {
  switch (synth.type) {
    case "noise":
      return startNoise(ctx, synth, out, at);
    case "drone":
      return startDrone(ctx, synth, out, at);
    case "crackle":
      return startCrackle(ctx, synth, out, at);
    case "lapping":
      return startLapping(ctx, synth, out, at);
  }
}

function loop(ctx: BaseAudioContext, buffer: AudioBuffer, at: number) {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  // Start each loop at a random point so two Beds sharing a buffer differ.
  source.start(at, Math.random() * buffer.duration);
  return source;
}

/**
 * Two slow sine waves at unrelated rates add up to swells that never
 * quite repeat, like gusts or waves. `target` then moves between
 * `peak * (1 - depth)` and `peak`.
 */
function swell(
  ctx: BaseAudioContext,
  target: AudioParam,
  peak: number,
  rate: number,
  depth: number,
  at: number,
): OscillatorNode[] {
  target.value = peak * (1 - depth / 2);
  return [rate, rate * 1.618].map((frequency) => {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = frequency;
    const amount = ctx.createGain();
    amount.gain.value = (peak * depth) / 4;
    lfo.connect(amount).connect(target);
    lfo.start(at);
    return lfo;
  });
}

function startNoise(
  ctx: BaseAudioContext,
  synth: Extract<BedSynth, { type: "noise" }>,
  out: AudioNode,
  at: number,
): Voice {
  const source = loop(ctx, noiseBuffer(ctx, synth.color), at);
  const filter = new BiquadFilterNode(ctx, {
    type: synth.filter.type,
    frequency: synth.filter.frequency,
    Q: synth.filter.q,
  });
  const level = ctx.createGain();
  source.connect(filter).connect(level).connect(out);
  const lfos = synth.swell
    ? swell(ctx, level.gain, 1, synth.swell.rate, synth.swell.depth, at)
    : [];
  // Swells also open the filter a little, as louder gusts are brighter.
  if (synth.swell) {
    for (const lfo of lfos) {
      const amount = ctx.createGain();
      amount.gain.value = synth.filter.frequency * 0.25 * synth.swell.depth;
      lfo.connect(amount).connect(filter.frequency);
    }
  }
  return {
    stop(time) {
      source.stop(time);
      lfos.forEach((lfo) => lfo.stop(time));
    },
  };
}

function startDrone(
  ctx: BaseAudioContext,
  synth: Extract<BedSynth, { type: "drone" }>,
  out: AudioNode,
  at: number,
): Voice {
  const filter = new BiquadFilterNode(ctx, {
    type: "lowpass",
    frequency: synth.cutoff,
    Q: 1.5,
  });
  const level = ctx.createGain();
  filter.connect(level).connect(out);

  const { motion } = synth;
  // Each tone is a pair of slightly detuned oscillators, so it beats slowly.
  const oscillators = synth.frequencies.flatMap((frequency) =>
    [-4, 4].map((cents) => {
      const osc = new OscillatorNode(ctx, {
        type: synth.waveform,
        frequency,
        detune: (cents + (Math.random() - 0.5) * 3) * motion,
      });
      osc.connect(filter);
      osc.start(at);
      return osc;
    }),
  );
  // The cutoff and loudness drift, so the drone breathes.
  const drift = swell(
    ctx,
    level.gain,
    // Calibrated offline to sit near the noise Beds' loudness.
    0.25 / synth.frequencies.length,
    0.031,
    0.4 * motion,
    at,
  );
  const cutoffDrift = ctx.createOscillator();
  cutoffDrift.frequency.value = 0.017;
  const cutoffAmount = ctx.createGain();
  cutoffAmount.gain.value = synth.cutoff * 0.4 * motion;
  cutoffDrift.connect(cutoffAmount).connect(filter.frequency);
  cutoffDrift.start(at);

  return {
    stop(time) {
      [...oscillators, ...drift, cutoffDrift].forEach((osc) => osc.stop(time));
    },
  };
}

function startCrackle(
  ctx: BaseAudioContext,
  synth: Extract<BedSynth, { type: "crackle" }>,
  out: AudioNode,
  at: number,
): Voice {
  const pops = loop(ctx, crackleBuffer(ctx, synth.density), at);
  const popFilter = new BiquadFilterNode(ctx, {
    type: "bandpass",
    frequency: synth.tone,
    Q: 0.6,
  });
  pops.connect(popFilter).connect(out);

  const rush = loop(ctx, noiseBuffer(ctx, "brown"), at);
  const rushFilter = new BiquadFilterNode(ctx, {
    type: "lowpass",
    frequency: Math.min(synth.tone / 2, 1200),
  });
  const rushLevel = ctx.createGain();
  rush.connect(rushFilter).connect(rushLevel).connect(out);
  const flicker = swell(ctx, rushLevel.gain, synth.body * 0.6, 0.4, 0.5, at);

  return {
    stop(time) {
      pops.stop(time);
      rush.stop(time);
      flicker.forEach((lfo) => lfo.stop(time));
    },
  };
}

function startLapping(
  ctx: BaseAudioContext,
  synth: Extract<BedSynth, { type: "lapping" }>,
  out: AudioNode,
  at: number,
): Voice {
  const laps = loop(
    ctx,
    lappingBuffer(ctx, synth.rate, synth.tone, synth.swell),
    at,
  );
  // Calibrated offline to sit near the other Beds' loudness.
  laps.connect(new GainNode(ctx, { gain: 2 })).connect(out);

  // The wash: the low hiss of the whole surface moving, rising with each
  // swell, and filtered so it never turns into surf.
  const wash = loop(ctx, noiseBuffer(ctx, "brown"), at);
  const filter = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 380 });
  const level = ctx.createGain();
  wash.connect(filter).connect(level).connect(out);
  const swells = swell(
    ctx,
    level.gain,
    synth.body * 0.5,
    1 / synth.swell,
    0.6,
    at,
  );

  return {
    stop(time) {
      laps.stop(time);
      wash.stop(time);
      swells.forEach((lfo) => lfo.stop(time));
    },
  };
}
