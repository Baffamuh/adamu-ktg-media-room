import { durationMatches } from "./export-settings";

/** Remux packets locally: no decoding, upload or codec change. Writes duration, cues/sample tables. */
export async function finalizeRecording(blob: Blob, expectedDuration: number, signal?: AbortSignal, progress?: (p: number) => void) {
  const { Input, BlobSource, ALL_FORMATS, Output, BufferTarget, WebMOutputFormat, Mp4OutputFormat, Conversion } = await import("mediabunny");
  const input = new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });
  let conversion: Awaited<ReturnType<typeof Conversion.init>> | undefined;
  const abort = () => { void conversion?.cancel(); };
  try {
    if (signal?.aborted) throw new Error("Export cancelled");
    // Packet timestamps, not a guessed duration or a live-stream Infinity header.
    const recordedDurationMs = Math.round((await input.computeDuration()) * 1000);
    if (!durationMatches(recordedDurationMs / 1000, expectedDuration)) throw new Error("Recording did not contain the complete selected clip. No partial download was saved.");
    const target = new BufferTarget();
    const output = new Output({ target, format: blob.type.startsWith("video/mp4") ? new Mp4OutputFormat({ fastStart: "in-memory" }) : new WebMOutputFormat() });
    conversion = await Conversion.init({ input, output, copy: { mode: "forced" }, video: { alpha: "keep" }, showWarnings: false });
    if (!conversion.isValid || conversion.discardedTracks.length) throw new Error("The browser's recorded format could not be finalized without losing a track. Try another browser; no incomplete file was saved.");
    signal?.addEventListener("abort", abort, { once: true });
    if (signal?.aborted) throw new Error("Export cancelled");
    conversion.onProgress = p => progress?.(0.98 + p * 0.01);
    await conversion.execute();
    if (signal?.aborted) throw new Error("Export cancelled");
    if (!target.buffer) throw new Error("Video finalization did not produce a file.");
    return new Blob([target.buffer], { type: blob.type });
  } finally {
    signal?.removeEventListener("abort", abort);
    input.dispose();
  }
}
