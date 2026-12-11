export type LayerPosition = { x: number; y: number; scale: number };
export type LayerPositions = Record<"image" | "text" | "logo", LayerPosition>;
export const defaultPositions = (): LayerPositions => ({ image: { x: 0, y: 0, scale: 1 }, text: { x: 0, y: 0, scale: 1 }, logo: { x: 0, y: 0, scale: 1 } });
export function movePosition(p: LayerPosition, dx: number, dy: number): LayerPosition {
  return { ...p, x: Math.max(-0.45, Math.min(0.45, p.x + dx)), y: Math.max(-0.45, Math.min(0.45, p.y + dy)) };
}
export function applyPosition(ctx: CanvasRenderingContext2D, p: LayerPosition, W: number, H: number) {
  ctx.translate(W * (0.5 + p.x), H * (0.5 + p.y)); ctx.scale(p.scale, p.scale); ctx.translate(-W / 2, -H / 2);
}
export function positioned(ctx: CanvasRenderingContext2D, p: LayerPosition, W: number, H: number, draw: () => void) {
  ctx.save(); applyPosition(ctx, p, W, H); try { draw(); } finally { ctx.restore(); }
}
