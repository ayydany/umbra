import type { SoundscapeInput } from "../../types/soundscape";

export const wizardInADungeon: SoundscapeInput = {
  slug: "wizard-in-a-dungeon",
  title: "Wizard in a Dungeon",
  description:
    "A vaulted stone chamber far below the keep. A torch gutters, water finds its way down the walls, and somewhere deeper the old wards hum.",
  accent: "mauve",
  look: "dungeon",
  room: { decay: 4.5, wet: 0.4 },
  // A minor, over the A and E that the old wards already hum.
  music: {
    level: 0.5,
    parts: [
      {
        id: "pads",
        label: "Pads",
        phrases: [1, 2, 3, 4].map((n) => ({
          file: `wizard-in-a-dungeon/pad-${n}.webm`,
        })),
        gap: [16, 34],
        gain: [-16, -12],
      },
      {
        id: "zither",
        label: "Zither",
        phrases: [1, 2, 3, 4, 5].map((n) => ({
          file: `wizard-in-a-dungeon/zither-${n}.webm`,
        })),
        gap: [25, 70],
        gain: [-14, -8],
        pan: [-0.3, 0.3],
      },
    ],
  },
  beds: [
    {
      id: "dungeon-air",
      label: "Dungeon air",
      level: 0.6,
      gain: -20,
      sound: { file: "wizard-in-a-dungeon/dungeon-air.webm" },
    },
    {
      id: "torch",
      label: "Torch",
      level: 0.55,
      gain: -20,
      sound: { file: "wizard-in-a-dungeon/torch.webm" },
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
      variations: [1, 2, 3, 4].map((n) => ({
        file: `wizard-in-a-dungeon/drip-${n}.webm`,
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
      variations: [1, 2, 3].map((n) => ({
        file: `wizard-in-a-dungeon/page-${n}.webm`,
      })),
      gap: [18, 55],
      gain: [-20, -13],
      pitch: [0.9, 1.1],
      pan: [-0.3, 0.3],
    },
    {
      id: "the-cells",
      label: "Somewhere in the cells",
      level: 0.4,
      // A jailer's walk now and then, between chains shifting in the dark.
      variations: [
        ...[1, 2, 3, 4].map((n) => ({
          file: `wizard-in-a-dungeon/chain-${n}.webm`,
        })),
        { file: "wizard-in-a-dungeon/footsteps.webm" },
      ],
      gap: [20, 60],
      gain: [-22, -12],
      pitch: [0.9, 1.05],
      pan: [-0.8, 0.8],
    },
    {
      id: "distant-chanting",
      label: "Distant chanting",
      level: 0.35,
      variations: [
        { file: "wizard-in-a-dungeon/chant-1.webm" },
        { file: "wizard-in-a-dungeon/chant-2.webm" },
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
        { file: "wizard-in-a-dungeon/roar-1.webm" },
        { file: "wizard-in-a-dungeon/roar-2.webm" },
      ],
      gap: [120, 320],
      gain: [-14, -6],
      pitch: [0.85, 1.1],
      pan: [-0.9, 0.9],
    },
  ],
};
