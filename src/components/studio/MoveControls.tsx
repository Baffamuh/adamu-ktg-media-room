import { useState } from "react";
import { Button } from "@/components/ui/button";
import { defaultPositions, movePosition, type LayerPositions } from "@/lib/media/position";
import { Field, Range, Section, Select } from "./ui";

export function useMoveControls(imageLabel: string | null = "Image / artwork") {
  const [positions, setPositions] = useState(defaultPositions);
  const [layer, setLayer] = useState<keyof LayerPositions>("text");
  const [dragging, setDragging] = useState(false);
  const nudge = (dx: number, dy: number) => setPositions(p => ({ ...p, [layer]: movePosition(p[layer], dx, dy) }));
  const patch = (key: "x" | "y" | "scale", value: number) => setPositions(p => ({ ...p, [layer]: { ...p[layer], [key]: value } }));
  return { positions, setPositions, stage: { onMove: dragging ? nudge : undefined }, controls: (
    <Section title="Move image & text">
      <Field label="Selected layer"><Select label="Selected layer" value={layer} onChange={setLayer} options={[...(imageLabel ? [["image", imageLabel] as [keyof LayerPositions, string]] : []), ["text", "Text"], ["logo", "Brand logo"]]} /></Field>
      <Button type="button" size="sm" variant={dragging ? "secondary" : "outline"} aria-pressed={dragging} onClick={() => setDragging(v => !v)}>Drag selected layer {dragging ? "on" : "off"}</Button>
      <p className="text-xs text-muted-foreground">Select a layer, then drag on the preview or use these precise controls. Movement applies to the exported design too.</p>
      <div className="grid grid-cols-4 gap-1">{([["Left", -.02, 0], ["Up", 0, -.02], ["Down", 0, .02], ["Right", .02, 0]] as const).map(([name, x, y]) => <Button key={name} type="button" variant="outline" size="sm" aria-label={`Move ${layer} ${name.toLowerCase()}`} onClick={() => nudge(x, y)}>{name}</Button>)}</div>
      <Range label="Layer horizontal offset" value={positions[layer].x * 100} onChange={v => patch("x", v / 100)} min={-45} max={45} step={1} unit="%" />
      <Range label="Layer vertical offset" value={positions[layer].y * 100} onChange={v => patch("y", v / 100)} min={-45} max={45} step={1} unit="%" />
      <Range label="Layer scale" value={positions[layer].scale} onChange={v => patch("scale", v)} min={.25} max={2} step={.05} unit="×" />
      <Button type="button" size="sm" variant="outline" onClick={() => setPositions(p => ({ ...p, [layer]: defaultPositions()[layer] }))}>Reset selected layer</Button>
    </Section>
  ) };
}
