import type { Cue } from "@/types/cue";
import {
  isFile,
  MUSIC_ID,
  partEvents,
  type Bed,
  type Soundscape,
  type Variation,
} from "@/types/soundscape";

import type { AudioFiles } from "./audio-files";
import { startBedSynth, type Voice } from "./bed-synths";
import { impulseResponse, seamless } from "./buffers";
import { playEventSynth } from "./event-synths";
import { dbToGain, levelToGain } from "./gain";
import {
  EventSchedule,
  type Play,
  type Recurring,
  type Roll,
} from "./schedule";

const LOOKAHEAD = 2;
const TICK_MS = 250;
/** Seconds blended across a recorded Bed's loop seam. */
const BED_LOOP_FADE = 2;
/** Seconds to fade a single sound in or out, so it never clicks. */
const DECLICK = 0.08;

/** One Soundscape playing: its Beds, Events, Music and room. */
export class Session {
  private readonly output: GainNode;
  private readonly bus: GainNode;
  private readonly channels = new Map<string, GainNode>();
  /** The Events, and the Music's Parts, which share its one channel. */
  private readonly events: readonly Recurring[];
  private readonly voices = new Set<Voice>();
  private schedule: EventSchedule | undefined;
  private timer: ReturnType<typeof setInterval> | undefined;
  private stopped = false;
  private readonly levels: Record<string, number> = {};

  private readonly manualId: string | undefined;
  private readonly onCue: ((cue: Cue) => void) | undefined;

  /**
   * `manualId` names a Bed or Event that stays silent until it is played by
   * hand, with `playBed` or `playVariation`. `onCue` hears of every Event
   * that is about to play by itself, up to `LOOKAHEAD` seconds before.
   */
  constructor(
    private readonly ctx: AudioContext,
    readonly soundscape: Soundscape,
    levels: Record<string, number>,
    destination: AudioNode,
    private readonly files: AudioFiles,
    options: {
      manualId?: string;
      onCue?: ((cue: Cue) => void) | undefined;
    } = {},
  ) {
    this.manualId = options.manualId;
    this.onCue = options.onCue;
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

    const { beds, events, music } = soundscape;
    const parts = partEvents(soundscape);
    this.events = [
      ...events,
      ...parts.map((part, i) => ({
        ...part,
        part: i === 0 ? ("lead" as const) : ("other" as const),
      })),
    ];
    for (const { id, level } of [...beds, ...events]) {
      this.addChannel(id, levels[id] ?? level);
    }
    if (music) {
      const channel = this.addChannel(
        MUSIC_ID,
        levels[MUSIC_ID] ?? music.level,
      );
      for (const part of parts) this.channels.set(part.id, channel);
    }
  }

  private addChannel(id: string, level: number): GainNode {
    this.levels[id] = level;
    const channel = this.ctx.createGain();
    channel.gain.value = levelToGain(level);
    channel.connect(this.bus);
    this.channels.set(id, channel);
    return channel;
  }

  start(at: number, fade: number) {
    this.output.gain.setValueAtTime(0, at);
    this.output.gain.linearRampToValueAtTime(1, at + fade);

    for (const bed of this.soundscape.beds) {
      if (bed.id !== this.manualId) this.playBed(bed, at);
    }

    const partIds = new Set(
      this.events.filter((event) => event.part).map((event) => event.id),
    );
    this.schedule = new EventSchedule(this.events, at, (id) => {
      const level = this.levels[partIds.has(id) ? MUSIC_ID : id] ?? 0;
      return id !== this.manualId && level > 0;
    });
    const tick = () => {
      for (const play of this.schedule!.due(this.ctx.currentTime + LOOKAHEAD)) {
        void this.playEvent(play);
      }
    };
    tick();
    this.timer = setInterval(tick, TICK_MS);
  }

  /** Plays a Bed on its channel until stopped, once its file has loaded. */
  playBed(bed: Bed, at = this.ctx.currentTime): Voice {
    const trim = this.ctx.createGain();
    trim.gain.value = 0;
    trim.connect(this.channels.get(bed.id)!);
    const fadeIn = (from: number) => {
      trim.gain.setValueAtTime(0, from);
      trim.gain.linearRampToValueAtTime(dbToGain(bed.gain), from + DECLICK);
    };

    let source: Voice | undefined;
    let ended = false;
    if (isFile(bed.sound)) {
      void this.files
        .load(bed.sound.file)
        .then((buffer) => {
          if (ended || this.stopped) return;
          fadeIn(this.ctx.currentTime);
          source = this.loopRecording(buffer, trim);
        })
        .catch((error: unknown) => {
          console.warn("Bed audio failed to load", error);
        });
    } else {
      fadeIn(at);
      source = startBedSynth(this.ctx, bed.sound.synth, trim, at);
    }

    const voice: Voice = {
      stop: (end) => {
        ended = true;
        this.voices.delete(voice);
        trim.gain.setTargetAtTime(0, Math.max(end - DECLICK, 0), DECLICK / 5);
        source?.stop(end);
      },
    };
    this.voices.add(voice);
    return voice;
  }

  private loopRecording(buffer: AudioBuffer, out: AudioNode): Voice {
    const source = this.ctx.createBufferSource();
    // Recordings don't end where they start: crossfade the seam so the loop
    // runs on without a click or a jump in the sound.
    const fade = Math.min(BED_LOOP_FADE * buffer.sampleRate, buffer.length / 4);
    source.buffer = seamless(this.ctx, buffer, Math.floor(fade));
    source.loop = true;
    source.connect(out);
    source.start(this.ctx.currentTime, Math.random() * buffer.duration);
    return source;
  }

  private async playEvent(play: Play) {
    const event = this.events.find((e) => e.id === play.eventId)!;
    const variation = event.variations[play.variation]!;
    let buffer: AudioBuffer | undefined;
    if (isFile(variation)) {
      buffer = await this.files.load(variation.file).catch(() => undefined);
      if (!buffer || this.stopped) return;
      // An Event's file that arrives too late is skipped rather than played
      // off-beat. A Phrase comes in late instead, or the Music would open
      // with a long silence.
      if (play.time < this.ctx.currentTime && !event.part) return;
    }
    const time = Math.max(play.time, this.ctx.currentTime);
    const { end } = this.playVariation(event.id, variation, play, time, buffer);
    if (event.part) return;
    // Bluetooth headphones can be a good fraction of a second behind the
    // clock. Not every browser says by how much.
    const latency = this.ctx.outputLatency || 0;
    this.onCue?.({
      eventId: event.id,
      startsIn: time - this.ctx.currentTime + latency,
      duration: end - time,
      gain: play.gain,
      pan: play.pan,
    });
  }

  /**
   * Plays one Variation on its Event's channel at `time`. A recorded one
   * needs its loaded `buffer`. Returns when it ends and a way to cut it short.
   */
  playVariation(
    eventId: string,
    variation: Variation,
    roll: Roll,
    time: number,
    buffer?: AudioBuffer,
  ): Voice & { end: number } {
    const gain = this.ctx.createGain();
    gain.gain.value = dbToGain(roll.gain);
    const pan = new StereoPannerNode(this.ctx, { pan: roll.pan });
    gain.connect(pan).connect(this.channels.get(eventId)!);

    let end: number;
    if (isFile(variation)) {
      if (!buffer) throw new Error(`${variation.file} is not loaded`);
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = roll.pitch;
      source.connect(gain);
      source.start(time);
      end = time + buffer.duration / roll.pitch;
    } else {
      end = playEventSynth(this.ctx, variation.synth, gain, time, roll.pitch);
    }
    // Free the per-play nodes once the sound and its reverb have passed.
    const delay = (end - this.ctx.currentTime + 1) * 1000;
    setTimeout(() => pan.disconnect(), delay);
    return {
      end,
      stop: (at) =>
        gain.gain.setTargetAtTime(0, Math.max(at - DECLICK, 0), DECLICK / 5),
    };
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
    for (const voice of [...this.voices]) voice.stop(end);
    const delay = (fade + this.soundscape.room.decay + 0.5) * 1000;
    setTimeout(() => this.output.disconnect(), delay);
  }
}
