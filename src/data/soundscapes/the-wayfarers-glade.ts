import type { SoundscapeInput } from "../../types/soundscape";

const file = (name: string) => ({ file: `the-wayfarers-glade/${name}.webm` });

export const theWayfarersGlade: SoundscapeInput = {
  slug: "the-wayfarers-glade",
  title: "The Wayfarer's Glade",
  description:
    "A spring wells up in a sunlit clearing the old forest keeps for travellers. Packs are down, boots are off, and something in the light between the trees is glad you came.",
  accent: "green",
  look: "glade",
  // Open air: a short, light tail rather than a room.
  room: { decay: 1.6, wet: 0.12 },
  beds: [
    {
      id: "forest",
      label: "Forest",
      level: 0.55,
      gain: -6,
      sound: file("forest"),
    },
    {
      id: "the-brook",
      label: "The brook",
      level: 0.25,
      gain: -11,
      sound: file("brook"),
    },
    {
      id: "enchantment",
      label: "Enchantment",
      level: 0.3,
      gain: -13,
      sound: {
        synth: {
          type: "drone",
          // D major, high and soft: the glade itself, humming.
          frequencies: [293.7, 370, 440, 587.3],
          waveform: "sine",
          cutoff: 2000,
          // Steady, with only a faint shimmer: an enchantment, not a pulse.
          motion: 0.1,
        },
      },
    },
  ],
  events: [
    {
      id: "songbirds",
      label: "Songbirds",
      level: 0.4,
      variations: [1, 2, 3, 4, 5, 6].map((n) => file(`bird-${n}`)),
      gap: [12, 35],
      gain: [-16, -6],
      pitch: [0.95, 1.05],
      pan: [-0.9, 0.9],
    },
    {
      id: "sprites",
      label: "Sprites",
      level: 0.4,
      // Bells on a D major pentatonic, between recorded sparkles.
      variations: [
        ...[1174.7, 1318.5, 1480, 1760, 1975.5].map((frequency) => ({
          synth: { type: "chime" as const, frequency, decay: 3 },
        })),
        ...[1, 2, 3, 4].map((n) => file(`sparkle-${n}`)),
      ],
      gap: [10, 35],
      gain: [-22, -12],
      pitch: [0.95, 1.1],
      pan: [-1, 1],
    },
    {
      id: "breeze-and-chimes",
      label: "Breeze and chimes",
      level: 0.35,
      // The gusts are prepared 16 dB under the chimes: barely-there wind.
      variations: [
        file("chimes-1"),
        file("chimes-2"),
        file("gust-1"),
        file("gust-2"),
      ],
      gap: [40, 110],
      gain: [-20, -12],
      pitch: [0.97, 1.03],
      pan: [-0.6, 0.6],
    },
    {
      id: "the-grove-sings",
      label: "The grove sings",
      level: 0.3,
      variations: [file("choir-1"), file("choir-2")],
      gap: [120, 300],
      gain: [-22, -14],
      pitch: [0.98, 1.02],
      pan: [-0.3, 0.3],
    },
    {
      id: "lute",
      label: "A lute nearby",
      level: 0.35,
      variations: [file("lute")],
      gap: [90, 240],
      gain: [-18, -10],
      pan: [0.2, 0.5],
    },
  ],
};
