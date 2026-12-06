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
      level: 0.45,
      gain: 0,
      sound: { file: "lovecraftian-dredge/water.webm" },
    },
    {
      id: "the-hum-below",
      label: "The hum below",
      level: 0.8,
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
      label: "Creaks and chains",
      level: 0.55,
      // Each creak recording holds several creaks, so they come less often.
      variations: [
        ...[1, 2, 3].map((n) => ({
          file: `lovecraftian-dredge/creak-${n}.webm`,
        })),
        { file: "lovecraftian-dredge/chain-1.webm" },
        { file: "lovecraftian-dredge/chain-2.webm" },
        { file: "lovecraftian-dredge/rope-1.webm" },
      ],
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
      id: "foghorn",
      label: "Distant foghorn",
      level: 0.3,
      variations: [1, 2].map((n) => ({
        file: `lovecraftian-dredge/foghorn-${n}.webm`,
      })),
      gap: [50, 140],
      gain: [-22, -14],
      pitch: [0.85, 1],
      pan: [-0.9, -0.5],
    },
    {
      id: "whispers",
      label: "Whispers",
      level: 0.3,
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
      level: 0.45,
      // Whale calls slowed to under half speed: something far too big.
      variations: [1, 2, 3].map((n) => ({
        file: `lovecraftian-dredge/vast-${n}.webm`,
      })),
      gap: [60, 180],
      gain: [-14, -8],
      pitch: [0.4, 0.6],
      pan: [-0.4, 0.4],
    },
    {
      id: "it-rises",
      label: "It rises",
      level: 0.5,
      // A rare crescendo: a rumble builds for about 15 s, the water churns
      // and the hull strains, then something breaches right beside the boat.
      variations: [{ file: "lovecraftian-dredge/beast.webm" }],
      gap: [480, 1200],
      gain: [-6, -2],
      pitch: [0.92, 1.05],
      pan: [-0.2, 0.2],
    },
  ],
};
