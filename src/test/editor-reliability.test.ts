import { describe, expect, it, beforeEach } from "vitest";
import { deviceWarnings, estimatedOutputBytes, exportBitrate, recordingBudget, recoveryAllowed } from "@/lib/media/export-settings";
import { parseProject, readProjects, sourceMatches, writeProjects, type EditorProject } from "@/lib/media/projects";
const project: EditorProject = {
  version: 1, id: "test", name: "Full song", savedAt: "2026-12-08", source: { name: "original.mp4", size: 1000, duration: 3600 }, music: { name: "song.mp3", size: 123 },
  settings: { trimS: 12, trimE: 3590, aspect: "original", short: 1080, quality: "compact", fps: 24, fit: "cover", panX: 0, panY: 0, zoom: 1, brightness: 100, contrast: 100, saturation: 100,
    overlays: [{ id: "1", text: "Song title", start: 0, end: 10, x: 0.5, y: 0.8, size: 64, color: "#FFFFFF", box: true, anim: "slide" }],
    showLogo: true, logoCorner: "top-right", logoSize: 14, logoOpacity: 0.95, vol: 1, musicVol: 0.5, musicOffset: 0, fadeIn: 0.5, fadeOut: 0.8,
    ticker: { enabled: true, text: "Full-length headlines", label: "HEADLINES", speed: 160, size: 44, position: "bottom", background: "#001122", color: "#FFFFFF" } },
};
describe("reliable private editing", () => {
  beforeEach(() => localStorage.clear());
  it("estimates full duration including audio rather than a preview", () => {
    expect(estimatedOutputBytes(300, 6_000_000)).toBe(239166000);
    expect(estimatedOutputBytes(0, 6_000_000)).toBe(0);
  });
  it("updates quality bitrates for the selected frame rate", () => {
    expect(exportBitrate("compact", 0, 300, 30)).toBe(6_000_000);
    expect(exportBitrate("compact", 0, 300, 60)).toBe(12_000_000);
    expect(exportBitrate("source", 1073741824, 600, 24)).toBe(14316558);
  });
  it("warns about large 4K sources and output memory independently", () => {
    expect(deviceWarnings(1e9, 3840, 2160, 2, 1e9)).toHaveLength(3);
    expect(deviceWarnings(1e6, 1280, 720, 8, 1e6)).toEqual([]);
    expect(recordingBudget(2)).toBe(128 * 1024 * 1024);
    expect(recordingBudget(32)).toBe(768 * 1024 * 1024);
  });
  it("allows no more than three recovery attempts", () => {
    expect([0, 1, 2, 3].map(recoveryAllowed)).toEqual([true, true, true, false]);
  });
  it("round trips named projects, complete trim, ticker and export settings locally", () => {
    writeProjects([project]);
    expect(readProjects()).toEqual([project]);
    expect(parseProject(JSON.stringify(project))).toEqual(project);
    writeProjects([{ ...project, name: "Renamed" }]);
    expect(readProjects()[0]?.name).toBe("Renamed");
    writeProjects([]); expect(readProjects()).toEqual([]);
  });
  it("requires the matching source without storing video bytes", () => {
    expect(sourceMatches(project, { name: "original.mp4", size: 1000 })).toBe(true);
    expect(sourceMatches(project, { name: "other.mp4", size: 1000 })).toBe(false);
    expect(sourceMatches(project, { name: "original.mp4", size: 2000 })).toBe(false);
  });
  it("rejects invalid and oversized backups before restore", () => {
    expect(() => parseProject(JSON.stringify({ ...project, version: 2 }))).toThrow();
    expect(() => parseProject(JSON.stringify({ ...project, settings: { ...project.settings, fps: 1000 } }))).toThrow();
    expect(() => parseProject("x".repeat(1_000_001))).toThrow("too large");
  });
});
