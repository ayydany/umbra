import type { SoundscapeInput } from "../../types/soundscape";

export const lovecraftianDredge: SoundscapeInput = {
  slug: "lovecraftian-dredge",
  title: "Lovecraftian Dredge",
  description:
    "A small boat on black, windless water, nets out over a trench nobody has sounded. The hull complains. Something very large is turning over, far beneath.",
  accent: "teal",
  backdrop: "water",
  room: { decay: 6, wet: 0.3 },
  beds: [
    {
      id: "black-water",
      label: "Lapping water",
      level: 0.6,
      gain: 0,
      sound: { file: "lovecraftian-dredge/water.webm" },
    },
    {
      id: "the-hum-below",
      label: "The hum below",
      level: 0.35,
      gain: -4,
      sound: {
        synth: {
          type: "drone",
          // A minor second apart: they grind against each other.
          frequencies: [36.7, 38.9, 73.4],
          waveform: "sawtooth",
          cutoff: 130,
        },
      },
    },
  ],
  events: [
    {
      id: "hull-creaks",
      label: "Hull creaks",
      level: 0.55,
      // Each recording holds several creaks, so they come less often.
      variations: [1, 2, 3].map((n) => ({
        file: `lovecraftian-dredge/creak-${n}.webm`,
      })),
      gap: [10, 30],
      gain: [-18, -9],
      pitch: [0.85, 1.15],
      pan: [-0.6, 0.6],
    },
    {
      id: "water-slaps",
      label: "Water slapping the hull",
      level: 0.5,
      variations: [1, 2, 3, 4].map((n) => ({
        file: `lovecraftian-dredge/slap-${n}.webm`,
      })),
      gap: [2.5, 9],
      gain: [-22, -12],
      pitch: [0.8, 1.2],
      pan: [-0.8, 0.8],
    },
    {
      id: "rope-and-chain",
      label: "Rope and chain",
      level: 0.4,
      variations: [
        { file: "lovecraftian-dredge/chain-1.webm" },
        { file: "lovecraftian-dredge/chain-2.webm" },
        { file: "lovecraftian-dredge/rope-1.webm" },
      ],
      gap: [15, 50],
      gain: [-20, -11],
      pitch: [0.85, 1.1],
      pan: [-0.5, 0.5],
    },
    {
      id: "bell-buoy",
      label: "Bell buoy",
      level: 0.3,
      variations: [
        { synth: { type: "chime", frequency: 196, decay: 7 } },
        { synth: { type: "chime", frequency: 185, decay: 7 } },
      ],
      gap: [40, 120],
      gain: [-20, -12],
      pan: [-0.9, -0.5],
    },
    {
      id: "whispers",
      label: "Whispers",
      level: 0.2,
      variations: [1.2, 2, 2.8].map((duration) => ({
        synth: { type: "whisper", duration },
      })),
      gap: [60, 200],
      gain: [-20, -12],
      pitch: [0.85, 1.1],
      pan: [-1, 1],
    },
    {
      id: "something-vast",
      label: "Something vast",
      level: 0.35,
      variations: [
        { synth: { type: "roar", frequency: 27, duration: 10 } },
        { synth: { type: "roar", frequency: 33, duration: 7 } },
      ],
      gap: [90, 260],
      gain: [-18, -11],
      pitch: [0.8, 1.05],
      pan: [-0.4, 0.4],
    },
  ],
};
