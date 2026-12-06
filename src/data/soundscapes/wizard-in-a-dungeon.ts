import type { SoundscapeInput } from "../../types/soundscape";

export const wizardInADungeon: SoundscapeInput = {
  slug: "wizard-in-a-dungeon",
  title: "Wizard in a Dungeon",
  description:
    "A vaulted stone chamber far below the keep. A torch gutters, water finds its way down the walls, and somewhere deeper the old wards hum.",
  accent: "mauve",
  room: { decay: 4.5, wet: 0.4 },
  beds: [
    {
      id: "cavern-air",
      label: "Cavern air",
      level: 0.6,
      gain: -6,
      sound: {
        synth: {
          type: "noise",
          color: "brown",
          filter: { type: "lowpass", frequency: 320, q: 0.7 },
          swell: { rate: 0.05, depth: 0.35 },
        },
      },
    },
    {
      id: "torch",
      label: "Torch",
      level: 0.55,
      gain: -2,
      sound: {
        synth: { type: "crackle", density: 14, tone: 1600, body: 0.35 },
      },
    },
    {
      id: "old-wards",
      label: "Old wards",
      level: 0.35,
      gain: -6,
      sound: {
        synth: {
          type: "drone",
          frequencies: [55, 82.4, 110.3],
          waveform: "triangle",
          cutoff: 380,
        },
      },
    },
  ],
  events: [
    {
      id: "dripping-water",
      label: "Dripping water",
      level: 0.55,
      variations: [700, 880, 1040, 1250].map((frequency) => ({
        synth: { type: "drip", frequency },
      })),
      gap: [2.5, 11],
      gain: [-18, -8],
      pitch: [0.85, 1.25],
      pan: [-0.85, 0.85],
    },
    {
      id: "turning-pages",
      label: "Turning pages",
      level: 0.45,
      variations: [0.6, 0.9, 1.3].map((duration) => ({
        synth: { type: "rustle", duration },
      })),
      gap: [18, 55],
      gain: [-20, -13],
      pitch: [0.9, 1.1],
      pan: [-0.3, 0.3],
    },
    {
      id: "arcane-chime",
      label: "Arcane chime",
      level: 0.35,
      variations: [523, 622, 784].map((frequency) => ({
        synth: { type: "chime", frequency, decay: 4 },
      })),
      gap: [35, 100],
      gain: [-18, -10],
      pitch: [0.98, 1.02],
      pan: [-0.6, 0.6],
    },
    {
      id: "distant-chanting",
      label: "Distant chanting",
      level: 0.35,
      variations: [
        { synth: { type: "chant", frequency: 98, vowel: "ah", duration: 9 } },
        { synth: { type: "chant", frequency: 87, vowel: "oo", duration: 12 } },
        { synth: { type: "chant", frequency: 110, vowel: "eh", duration: 8 } },
      ],
      gap: [45, 130],
      gain: [-20, -12],
      pitch: [0.95, 1.05],
      pan: [-0.7, 0.7],
    },
    {
      id: "something-below",
      label: "Something below",
      level: 0.3,
      variations: [
        { synth: { type: "roar", frequency: 38, duration: 6 } },
        { synth: { type: "roar", frequency: 45, duration: 4.5 } },
      ],
      gap: [120, 320],
      gain: [-14, -6],
      pitch: [0.85, 1.1],
      pan: [-0.9, 0.9],
    },
  ],
};
