import { describe, expect, it } from "vitest";
import { clampTrim, fadeAt, outputSize } from "@/lib/media/editor";

describe("video editor rules", () => {
  it("outputs correct aspect ratios", () => {
    expect(outputSize("16:9", 0, 0, 1080)).toEqual({ w: 1920, h: 1080 });
    expect(outputSize("9:16", 0, 0, 1080)).toEqual({ w: 1080, h: 1920 });
    expect(outputSize("1:1", 0, 0, 720)).toEqual({ w: 720, h: 720 });
    expect(outputSize("4:5", 0, 0, 1080)).toEqual({ w: 1080, h: 1350 });
    expect(outputSize("original", 1440, 1080, 720)).toEqual({ w: 960, h: 720 });
  });
  it("keeps trim inside the source", () => {
    expect(clampTrim(-2, 50, 30)).toEqual({ start: 0, end: 30, length: 30 });
    expect(clampTrim(10, 5, 30).start).toBe(10);
    expect(clampTrim(10, 5, 30).end).toBeCloseTo(10.2);
  });
  it("fades in and out", () => {
    expect(fadeAt(0, 10, 1, 1)).toBe(0);
    expect(fadeAt(0.5, 10, 1, 1)).toBe(0.5);
    expect(fadeAt(5, 10, 1, 1)).toBe(1);
    expect(fadeAt(10, 10, 1, 1)).toBe(0);
  });
});
