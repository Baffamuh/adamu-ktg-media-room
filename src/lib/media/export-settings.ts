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
export type ExportQuality = "source" | "high" | "compact";
export function exportBitrate(quality: ExportQuality, bytes: number, duration: number, fps: number) {
  return quality === "source" ? sourceBitrate(bytes, duration) : (quality === "high" ? 20_000_000 : 6_000_000) * fps / 30;
}
export function estimatedOutputBytes(duration: number, bitrate: number) {
  return Math.ceil(Math.max(0, duration) * (bitrate + 192_000) / 8 * 1.03);
}
/** Conservative working budget, not a guarantee of free device memory. */
export function recordingBudget(memoryGB = 4) {
  return Math.min(768, Math.max(128, memoryGB * 64)) * 1024 * 1024;
}
export function deviceWarnings(bytes: number, width: number, height: number, memoryGB: number, estimatedBytes: number) {
  const warnings: string[] = [];
  if (bytes >= 500 * 1024 * 1024) warnings.push("Large source: decoding may be slow. The original stays on your device; only the preview is reduced.");
  if (width * height >= 3840 * 2160 && memoryGB <= 4) warnings.push("4K footage can overload this device. Try Safe export (up to 1080p, 30 fps, compact quality).");
  if (estimatedBytes > recordingBudget(memoryGB) * 0.7) warnings.push("The estimated output approaches this device’s conservative memory budget. Use compact quality, a smaller frame rate, or explicitly trim into separate clips.");
  return warnings;
}
export function recoveryAllowed(attempts: number) { return attempts < 3; }
