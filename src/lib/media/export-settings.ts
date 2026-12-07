/** A null length means the entire remaining source, never a fixed preview segment. */
export function segmentLength(duration: number, start: number, requested: number | null) {
  const remaining = Math.max(0, duration - start);
  return requested === null ? remaining : Math.max(0, Math.min(requested, remaining));
}

/** Estimate source bitrate without reading a large file into memory. Not a lossless copy. */
export function sourceBitrate(bytes: number, duration: number) {
  return Math.round(Math.max(6_000_000, Math.min(100_000_000, bytes * 8 / Math.max(1, duration))));
}

export function durationMatches(actual: number, expected: number) {
  return Number.isFinite(actual) && Math.abs(actual - expected) <= Math.max(1.5, expected * 0.005);
}