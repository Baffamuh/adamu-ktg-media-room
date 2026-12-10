import { describe, expect, it } from "vitest";
import { backgroundTime, lyricProgress } from "@/lib/media/song-styles";

describe("reference song styles", () => {
  it("keeps performance backgrounds on absolute song time, including trimmed excerpts", () => {
    expect(backgroundTime(35, 120)).toBe(35);
    expect(backgroundTime(-3, 120)).toBe(0);
  });
  it("holds a short background's final frame instead of shortening or looping the song", () => {
    expect(backgroundTime(60, 10)).toBe(9.95);
    expect(backgroundTime(60, Infinity)).toBe(0);
  });
  it("progressively highlights lyrics within each timed line, without leaking into the next", () => {
    expect(lyricProgress(2, 2, 12)).toBe(0);
    expect(lyricProgress(6.5, 2, 12)).toBe(0.5);
    expect(lyricProgress(12, 12, 20)).toBe(0);
    expect(lyricProgress(40, 2, 12)).toBe(1);
  });
});
