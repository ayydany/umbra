import { z } from "zod";

import raw from "./credits.json";

const creditSchema = z.object({
  /** The prepared file, as a Soundscape names it, such as `dungeon/drip-1.webm`. */
  file: z.string(),
  title: z.string(),
  author: z.string(),
  source: z.url(),
  license: z.enum(["CC0", "CC-BY 4.0", "CC-BY 3.0"]),
});

export type Credit = z.infer<typeof creditSchema>;

/** Who made each recorded sound, and its licence. Drives `/credits`. */
export const credits: readonly Credit[] = z.array(creditSchema).parse(raw);

/** Each recording once, however many files it is used in. */
export const recordings: readonly Credit[] = [
  ...new Map(credits.map((credit) => [credit.source, credit])).values(),
];
