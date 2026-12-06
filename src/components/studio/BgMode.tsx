import { useEffect, useState } from "react";
import { pickMime } from "@/lib/media/recorder";
import { ColorIn, Field, Select } from "./ui";

export type BgMode = "transparent" | "solid" | "chroma";
export const CHROMA = "#00B140";

export function paintBg(ctx: CanvasRenderingContext2D, W: number, H: number, mode: BgMode, color: string) {
  ctx.clearRect(0, 0, W, H);
  if (mode === "solid") { ctx.fillStyle = color; ctx.fillRect(0, 0, W, H); }
  if (mode === "chroma") { ctx.fillStyle = CHROMA; ctx.fillRect(0, 0, W, H); }
}

export function BgControls({ mode, setMode, color, setColor }: { mode: BgMode; setMode: (m: BgMode) => void; color: string; setColor: (c: string) => void }) {
  const [alphaOk, setAlphaOk] = useState(true);
  useEffect(() => setAlphaOk(!!pickMime({ alpha: true })), []);
  return (
    <>
      <Field label="Background" hint={mode === "transparent" ? (alphaOk ? "Exports WebM with a see-through background (works in Chrome/Edge, OBS, Premiere with WebM, DaVinci, CapCut desktop)." : "This browser can't record transparent video — use Chrome/Edge, or choose green screen.") : mode === "chroma" ? "Pure green (#00B140) for chroma-key in any editor." : undefined}>
        <Select label="Background" value={mode} onChange={setMode} options={[["transparent", "Transparent"], ["solid", "Solid colour"], ["chroma", "Green screen"]]} />
      </Field>
      {mode === "solid" && <ColorIn label="Background colour" value={color} onChange={setColor} />}
    </>
  );
}
