/**
 * The last stage before the speakers: makeup gain, then a limiter so a
 * thunderclap over a loud Mix never clips. Returns the node to feed.
 */
export function createOutput(
  ctx: BaseAudioContext,
  destination: AudioNode,
): AudioNode {
  // Soundscapes are balanced with Beds well below full scale, leaving room
  // for Events on top; this brings the whole back up to a sensible level.
  const makeup = new GainNode(ctx, { gain: 3.2 });
  const limiter = new DynamicsCompressorNode(ctx, {
    threshold: -6,
    knee: 4,
    ratio: 12,
    attack: 0.003,
    release: 0.3,
  });
  makeup.connect(limiter).connect(destination);
  return makeup;
}
