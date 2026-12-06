import { describe, expect, it } from "vitest";
import { activeLine, parseLyrics, toLrc } from "@/lib/media/lyrics";

describe("lyrics sync", () => {
  it("parses LRC timestamps", () => {
    const l = parseLyrics("[00:05.50] First\n[01:02.00] Second\nUntimed");
    expect(l).toEqual([{ time: 5.5, text: "First" }, { time: 62, text: "Second" }, { time: null, text: "Untimed" }]);
  });
  it("picks the line whose time has passed", () => {
    const l = parseLyrics("[00:01.00] A\n[00:04.00] B");
    expect(activeLine(l, 0.5)).toBe(-1);
    expect(activeLine(l, 2)).toBe(0);
    expect(activeLine(l, 4)).toBe(1);
  });
  it("round-trips to LRC", () => {
    expect(toLrc([{ time: 65.25, text: "Hi" }])).toBe("[01:05.25] Hi");
  });
});
