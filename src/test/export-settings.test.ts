import { describe, expect, it } from "vitest";
import { durationMatches, segmentLength, sourceBitrate } from "@/lib/media/export-settings";
import { clampTrim, outputSize } from "@/lib/media/editor";
import { tickerOffset } from "@/lib/media/ticker";

describe("complete media exports", () => {
  it("selects the whole song rather than a 20 or 30 second preview", () => {
    expect(segmentLength(312, 0, null)).toBe(312);
    expect(segmentLength(3600, 0, null)).toBe(3600);
    expect(segmentLength(312, 12, null)).toBe(300);
  });
  it("only shortens a song when an excerpt is requested", () => {
    expect(segmentLength(312, 10, 45)).toBe(45);
    expect(segmentLength(312, 300, 45)).toBe(12);
  });
  it("keeps a long original video selected", () => {
    expect(clampTrim(0, 3600, 3600)).toEqual({ start: 0, end: 3600, length: 3600 });
    expect(outputSize("original", 3840, 2160, 2160)).toEqual({ w: 3840, h: 2160 });
  });
  it("rejects truncated exports before a download is offered", () => {
    expect(durationMatches(30, 300)).toBe(false);
    expect(durationMatches(45.12, 45)).toBe(true);
    expect(durationMatches(Infinity, 300)).toBe(false);
  });
  it("estimates source bitrate from a 1 GiB file without a size-based time cap", () => {
    expect(sourceBitrate(1073741824, 600)).toBe(14316558);
  });
  it("continues the ticker for a long video", () => {
    expect(tickerOffset(3600.5, 160, 800)).toBe(80);
    expect(tickerOffset(30.5, 160, 800)).toBe(80);
  });
});
