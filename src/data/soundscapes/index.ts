import { soundscapeSchema, type Soundscape } from "../../types/soundscape";

import { alchemistsTowerInAStorm } from "./alchemists-tower-in-a-storm";
import { lovecraftianDredge } from "./lovecraftian-dredge";
import { theWayfarersGlade } from "./the-wayfarers-glade";
import { wizardInADungeon } from "./wizard-in-a-dungeon";

/** Every Soundscape, in the order the home page lists them. */
export const soundscapes: readonly Soundscape[] = [
  wizardInADungeon,
  lovecraftianDredge,
  alchemistsTowerInAStorm,
  theWayfarersGlade,
].map((input) => soundscapeSchema.parse(input));

export function findSoundscape(slug: string): Soundscape | undefined {
  return soundscapes.find((soundscape) => soundscape.slug === slug);
}
