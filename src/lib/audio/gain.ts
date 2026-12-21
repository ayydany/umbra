/** Slider position 0..1 to gain: squared, so the travel feels even. */
export const levelToGain = (level: number) => level * level;

export const dbToGain = (db: number) => Math.pow(10, db / 20);
