import type { SoundscapeInput } from "../../types/soundscape";

export const alchemistsTowerInAStorm: SoundscapeInput = {
  slug: "alchemists-tower-in-a-storm",
  title: "Alchemist's Tower in a Storm",
  description:
    "The top room of a crooked tower. Rain drives against the shutters, the hearth is banked high, and something on the bench is quietly coming to the boil.",
  accent: "peach",
  look: "storm",
  room: { decay: 1.8, wet: 0.22 },
  beds: [
    {
      id: "rain",
      label: "Rain on the shutters",
      level: 0.6,
      gain: -1,
      sound: {
        synth: { type: "crackle", density: 450, tone: 3800, body: 0.55 },
      },
    },
    {
      id: "wind",
      label: "Wind",
      level: 0.45,
      gain: 0,
      sound: {
        synth: {
          type: "noise",
          color: "pink",
          filter: { type: "bandpass", frequency: 420, q: 0.7 },
          swell: { rate: 0.07, depth: 0.8 },
        },
      },
    },
    {
      id: "hearth",
      label: "Hearth",
      level: 0.5,
      gain: 0,
      sound: {
        synth: { type: "crackle", density: 9, tone: 1200, body: 0.5 },
      },
    },
  ],
  events: [
    {
      id: "thunder",
      label: "Thunder",
      level: 0.5,
      variations: [5, 7, 9].map((duration) => ({
        synth: { type: "thunder", duration },
      })),
      gap: [25, 90],
      gain: [-14, -5],
      pitch: [0.7, 1.2],
      pan: [-0.7, 0.7],
    },
    {
      id: "bubbling-flask",
      label: "Bubbling flask",
      level: 0.45,
      variations: [
        { synth: { type: "bubble", frequency: 520, count: 3 } },
        { synth: { type: "bubble", frequency: 640, count: 5 } },
        { synth: { type: "bubble", frequency: 440, count: 2 } },
      ],
      gap: [0.6, 3.5],
      gain: [-22, -12],
      pitch: [0.85, 1.2],
      pan: [0.2, 0.5],
    },
    {
      id: "glass-clinks",
      label: "Glass clinks",
      level: 0.35,
      variations: [1568, 1760, 2093].map((frequency) => ({
        synth: { type: "chime", frequency, decay: 1.2 },
      })),
      gap: [14, 50],
      gain: [-20, -11],
      pitch: [0.95, 1.05],
      pan: [0, 0.6],
    },
    {
      id: "creaking-timbers",
      label: "Creaking timbers",
      level: 0.35,
      variations: [
        { synth: { type: "creak", frequency: 45, tone: 650, duration: 1.1 } },
        { synth: { type: "creak", frequency: 35, tone: 500, duration: 1.8 } },
      ],
      gap: [20, 60],
      gain: [-18, -9],
      pitch: [0.9, 1.1],
      pan: [-0.8, 0.8],
    },
    {
      id: "turning-pages",
      label: "Turning pages",
      level: 0.35,
      variations: [0.7, 1.1].map((duration) => ({
        synth: { type: "rustle", duration },
      })),
      gap: [30, 90],
      gain: [-18, -10],
      pan: [-0.3, 0.1],
    },
  ],
};
