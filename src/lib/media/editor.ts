import { clamp01, easeOut } from "./brand";

export type Aspect = "original" | "16:9" | "9:16" | "1:1" | "4:5";
export const ASPECTS: [Aspect, string][] = [["original", "Original"], ["16:9", "16:9 Landscape"], ["9:16", "9:16 Vertical"], ["1:1", "1:1 Square"], ["4:5", "4:5 Portrait"]];

const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);

/** Output size: `short` is the length of the shorter side; dimensions are even (encoder requirement). */
export function outputSize(aspect: Aspect, srcW: number, srcH: number, short: number): { w: number; h: number } {
  let r: number;
  if (aspect === "original") r = srcW && srcH ? srcW / srcH : 16 / 9;
  else {
    const [a, b] = aspect.split(":").map(Number);
    r = (a ?? 16) / (b ?? 9);
  }
  return r >= 1 ? { w: even(short * r), h: even(short) } : { w: even(short), h: even(short / r) };
}

/** Clamps a trim range to the source and enforces a minimum clip length. */
export function clampTrim(start: number, end: number, duration: number, min = 0.2) {
  const d = Number.isFinite(duration) ? Math.max(0, duration) : 0;
  const s = Math.max(0, Math.min(Number.isFinite(start) ? start : 0, Math.max(0, d - min)));
  const e = Math.min(d, Math.max(Number.isFinite(end) ? end : d, s + min));
  return { start: s, end: e, length: e - s };
}

export type TextAnim = "none" | "fade" | "slide" | "pop" | "typewriter";
export type Overlay = { id: string; text: string; start: number; end: number; x: number; y: number; size: number; color: string; box: boolean; anim: TextAnim };

/** Animation state of an overlay at clip time t, or null when hidden. */
export function overlayState(o: Overlay, t: number) {
  if (t < o.start || t > o.end) return null;
  const local = t - o.start;
  const k = o.anim === "none" ? 1 : Math.min(easeOut(local / 0.5), easeOut((o.end - t) / 0.4));
  const alpha = o.anim === "typewriter" ? 1 : k;
  const dy = o.anim === "slide" ? (1 - k) * 40 : 0;
  const chars = o.anim === "typewriter" ? Math.floor(local * 20) : o.text.length;
  const p = clamp01(local / 0.4);
  const back = 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2); // ease-out-back
  const scale = o.anim === "pop" ? 0.5 + 0.5 * back : 1;
  return { alpha, dy, scale, text: o.text.slice(0, chars) };
}

/** Fade multiplier for fade-in/out transitions at clip time t. */
export function fadeAt(t: number, length: number, fadeIn: number, fadeOut: number) {
  const a = fadeIn > 0 ? clamp01(t / fadeIn) : 1;
  const b = fadeOut > 0 ? clamp01((length - t) / fadeOut) : 1;
  return Math.min(a, b);
}
