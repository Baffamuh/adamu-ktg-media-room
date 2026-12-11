import { afterEach, describe, expect, it, vi } from "vitest";
import { pickMime } from "@/lib/media/recorder";
import { defaultPositions, movePosition } from "@/lib/media/position";
import { projectSchema } from "@/lib/media/projects";

afterEach(() => vi.unstubAllGlobals());
describe("mobile export selection", () => {
  it("prefers H.264/AAC MP4 when supported", () => {
    vi.stubGlobal("MediaRecorder", { isTypeSupported: () => true });
    expect(pickMime()?.mime).toBe("video/mp4;codecs=avc1,mp4a");
  });
  it("falls back to generic MP4 before standards-compatible WebM", () => {
    vi.stubGlobal("MediaRecorder", { isTypeSupported: (m: string) => m === "video/mp4" || m.startsWith("video/webm") });
    expect(pickMime()?.ext).toBe("mp4");
    vi.stubGlobal("MediaRecorder", { isTypeSupported: (m: string) => m.startsWith("video/webm") });
    expect(pickMime()?.mime).toBe("video/webm;codecs=vp8,opus");
  });
  it("keeps transparent overlays in alpha-capable WebM", () => {
    vi.stubGlobal("MediaRecorder", { isTypeSupported: () => true });
    expect(pickMime({ alpha: true })?.mime).toBe("video/webm;codecs=vp9");
  });
  it("returns no misleading format when recording is unsupported", () => {
    vi.stubGlobal("MediaRecorder", { isTypeSupported: () => false });
    expect(pickMime()).toBeNull();
  });
});
describe("movable layers", () => {
  it("preserves original designs until a creator moves a layer", () => {
    expect(defaultPositions()).toEqual({ image: { x: 0, y: 0, scale: 1 }, text: { x: 0, y: 0, scale: 1 }, logo: { x: 0, y: 0, scale: 1 } });
  });
  it("moves each axis without changing scale and clamps to visible workspace", () => {
    expect(movePosition({ x: .1, y: -.1, scale: 1.2 }, .02, .02)).toEqual({ x: .12000000000000001, y: -.08, scale: 1.2 });
    expect(movePosition({ x: 0, y: 0, scale: 1 }, 1, -1)).toEqual({ x: .45, y: -.45, scale: 1 });
  });
  it("accepts optional layer positions for old project backups and validates new offsets", () => {
    const schema = projectSchema.shape.settings.shape.positions;
    expect(schema.safeParse(undefined).success).toBe(true);
    expect(schema.safeParse(defaultPositions()).success).toBe(true);
    expect(schema.safeParse({ ...defaultPositions(), text: { x: 9, y: 0, scale: 1 } }).success).toBe(false);
  });
});
