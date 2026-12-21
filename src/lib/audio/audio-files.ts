/** Loads and decodes audio files, each once. */
export class AudioFiles {
  private readonly buffers = new Map<string, Promise<AudioBuffer>>();

  constructor(private readonly ctx: BaseAudioContext) {}

  /** `path` is under `public/audio`, or a whole URL path if it starts with /. */
  load(path: string): Promise<AudioBuffer> {
    let buffer = this.buffers.get(path);
    if (!buffer) {
      buffer = fetch(path.startsWith("/") ? path : `/audio/${path}`)
        .then((response) => {
          if (!response.ok) {
            throw new Error(
              `${path}: ${response.status} ${response.statusText}`,
            );
          }
          return response.arrayBuffer();
        })
        .then((data) => this.ctx.decodeAudioData(data));
      // A failed load is retried next time rather than cached.
      buffer.catch(() => this.buffers.delete(path));
      this.buffers.set(path, buffer);
    }
    return buffer;
  }

  /** Forgets a file that has changed, so the next load fetches it again. */
  forget(path: string) {
    this.buffers.delete(path);
  }
}
