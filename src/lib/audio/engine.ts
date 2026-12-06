import { isFile, type Soundscape } from "@/types/soundscape";

import { impulseResponse, seamless } from "./buffers";
import { startBedSynth, type Voice } from "./bed-synths";
import { playEventSynth } from "./event-synths";
import { createOutput } from "./output";
import { EventSchedule, type Play } from "./schedule";

const CROSSFADE = 3;
const LOOKAHEAD = 2;
const TICK_MS = 250;
/** Seconds blended across a recorded Bed's loop seam. */
const BED_LOOP_FADE = 2;

/** Slider position 0..1 to gain: squared, so the travel feels even. */
export const levelToGain = (level: number) => level * level;
const dbToGain = (db: number) => Math.pow(10, db / 20);

/**
 * Plays one Soundscape at a time through Web Audio. Switching fades the old
 * one out while the new one fades in. Output goes through an <audio>
 * element so the browser treats it as media: lock-screen controls and
 * background playback then work.
 */
export class Engine {
  private readonly ctx = new AudioContext({ latencyHint: "playback" });
  private readonly master = this.ctx.createGain();
  private readonly element = new Audio();
  private current: Session | undefined;
  private masterGain = levelToGain(0.8);
  private readonly files = new Map<string, Promise<AudioBuffer>>();

  constructor() {
    const stream = this.ctx.createMediaStreamDestination();
    this.master.connect(createOutput(this.ctx, stream));
    this.element.srcObject = stream.stream;
  }

  get playingSlug(): string | undefined {
    return this.current?.soundscape.slug;
  }

  /** Must run from a user gesture: browsers block audio otherwise. */
  async play(soundscape: Soundscape, levels: Record<string, number>) {
    await this.resume();
    if (this.current?.soundscape.slug === soundscape.slug) return;
    const now = this.ctx.currentTime;
    this.current?.stop(now, CROSSFADE);
    this.current = new Session(this.ctx, soundscape, levels, this.master, (p) =>
      this.loadFile(p),
    );
    this.current.start(now, CROSSFADE);
  }

  async resume() {
    await this.ctx.resume();
    await this.element.play().catch(() => {
      // Without the element (some browsers refuse a MediaStream source),
      // play straight to the speakers instead.
      this.master.disconnect();
      this.master.connect(createOutput(this.ctx, this.ctx.destination));
    });
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(this.masterGain, now, 0.1);
  }

  async pause() {
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(0, now, 0.08);
    await new Promise((resolve) => setTimeout(resolve, 400));
    this.element.pause();
    await this.ctx.suspend();
  }

  /** Fades everything out over `seconds`, then stops. */
  async fadeOutAndStop(seconds: number) {
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(0, now + seconds);
    await new Promise((resolve) => setTimeout(resolve, seconds * 1000));
    this.stop();
    await this.pause();
  }

  stop() {
    this.current?.stop(this.ctx.currentTime, 0.2);
    this.current = undefined;
  }

  setMasterLevel(level: number) {
    this.masterGain = levelToGain(level);
    this.master.gain.setTargetAtTime(
      this.masterGain,
      this.ctx.currentTime,
      0.05,
    );
  }

  setLevel(soundId: string, level: number) {
    this.current?.setLevel(soundId, level);
  }

  private loadFile(path: string): Promise<AudioBuffer> {
    let buffer = this.files.get(path);
    if (!buffer) {
      buffer = fetch(`/audio/${path}`)
        .then((response) => {
          if (!response.ok) throw new Error(`${path}: ${response.status}`);
          return response.arrayBuffer();
        })
        .then((data) => this.ctx.decodeAudioData(data));
      // A failed load is retried next time rather than cached.
      buffer.catch(() => this.files.delete(path));
      this.files.set(path, buffer);
    }
    return buffer;
  }
}

/** One Soundscape playing: its Beds, its Event schedule and its room. */
class Session {
  private readonly output: GainNode;
  private readonly bus: GainNode;
  private readonly channels = new Map<string, GainNode>();
  private readonly voices: Voice[] = [];
  private schedule: EventSchedule | undefined;
  private timer: ReturnType<typeof setInterval> | undefined;
  private stopped = false;
  private readonly levels: Record<string, number> = {};

  constructor(
    private readonly ctx: AudioContext,
    readonly soundscape: Soundscape,
    levels: Record<string, number>,
    destination: AudioNode,
    private readonly loadFile: (path: string) => Promise<AudioBuffer>,
  ) {
    this.output = ctx.createGain();
    this.output.connect(destination);
    this.bus = ctx.createGain();
    this.bus.connect(this.output);

    const reverb = new ConvolverNode(ctx, {
      buffer: impulseResponse(ctx, soundscape.room.decay),
    });
    const wet = ctx.createGain();
    wet.gain.value = soundscape.room.wet;
    this.bus.connect(reverb).connect(wet).connect(this.output);

    for (const sound of [...soundscape.beds, ...soundscape.events]) {
      const level = levels[sound.id] ?? sound.level;
      this.levels[sound.id] = level;
      const channel = ctx.createGain();
      channel.gain.value = levelToGain(level);
      channel.connect(this.bus);
      this.channels.set(sound.id, channel);
    }
  }

  start(at: number, fade: number) {
    this.output.gain.setValueAtTime(0, at);
    this.output.gain.linearRampToValueAtTime(1, at + fade);

    for (const bed of this.soundscape.beds) {
      const channel = this.channels.get(bed.id)!;
      const trim = this.ctx.createGain();
      trim.gain.value = dbToGain(bed.gain);
      trim.connect(channel);
      if (isFile(bed.sound)) {
        void this.startFileBed(bed.sound.file, trim);
      } else {
        this.voices.push(startBedSynth(this.ctx, bed.sound.synth, trim, at));
      }
    }

    this.schedule = new EventSchedule(
      this.soundscape.events,
      at,
      (id) => (this.levels[id] ?? 0) > 0,
    );
    const tick = () => {
      for (const play of this.schedule!.due(this.ctx.currentTime + LOOKAHEAD)) {
        void this.playEvent(play);
      }
    };
    tick();
    this.timer = setInterval(tick, TICK_MS);
  }

  private async startFileBed(path: string, out: AudioNode) {
    const buffer = await this.loadFile(path).catch((error: unknown) => {
      console.warn("Bed audio failed to load", error);
    });
    if (!buffer || this.stopped) return;
    const source = this.ctx.createBufferSource();
    // Recordings don't end where they start: crossfade the seam so the loop
    // runs on without a click or a jump in the sound.
    const fade = Math.min(BED_LOOP_FADE * buffer.sampleRate, buffer.length / 4);
    source.buffer = seamless(this.ctx, buffer, Math.floor(fade));
    source.loop = true;
    source.connect(out);
    source.start(this.ctx.currentTime, Math.random() * buffer.duration);
    this.voices.push(source);
  }

  private async playEvent(play: Play) {
    const event = this.soundscape.events.find((e) => e.id === play.eventId)!;
    const variation = event.variations[play.variation]!;
    const gain = this.ctx.createGain();
    gain.gain.value = dbToGain(play.gain);
    const pan = new StereoPannerNode(this.ctx, { pan: play.pan });
    gain.connect(pan).connect(this.channels.get(event.id)!);

    let end: number;
    if (isFile(variation)) {
      const buffer = await this.loadFile(variation.file).catch(() => undefined);
      // A file that arrives too late is skipped rather than played off-beat.
      if (!buffer || this.stopped || play.time < this.ctx.currentTime) return;
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = play.pitch;
      source.connect(gain);
      source.start(play.time);
      end = play.time + buffer.duration / play.pitch;
    } else {
      end = playEventSynth(
        this.ctx,
        variation.synth,
        gain,
        play.time,
        play.pitch,
      );
    }
    // Free the per-play nodes once the sound and its reverb have passed.
    const delay = (end - this.ctx.currentTime + 1) * 1000;
    setTimeout(() => pan.disconnect(), delay);
  }

  setLevel(soundId: string, level: number) {
    this.levels[soundId] = level;
    this.channels
      .get(soundId)
      ?.gain.setTargetAtTime(levelToGain(level), this.ctx.currentTime, 0.05);
  }

  stop(at: number, fade: number) {
    this.stopped = true;
    clearInterval(this.timer);
    this.output.gain.cancelScheduledValues(at);
    this.output.gain.setValueAtTime(this.output.gain.value, at);
    this.output.gain.linearRampToValueAtTime(0, at + fade);
    const end = at + fade + 0.05;
    for (const voice of this.voices) voice.stop(end);
    const delay = (fade + this.soundscape.room.decay + 0.5) * 1000;
    setTimeout(() => this.output.disconnect(), delay);
  }
}
