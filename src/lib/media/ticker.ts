import { BRAND, FONT } from "./brand";

export type TickerSettings = {
  enabled: boolean; text: string; label: string; speed: number; size: number;
  position: "top" | "bottom"; background: string; color: string;
};

/** Modulo keeps a continuous crawl stable even on hour-long videos. */
export function tickerOffset(t: number, speed: number, width: number) {
  return width > 0 ? ((Math.max(0, t) * speed) % width) : 0;
}

export function drawTicker(ctx: CanvasRenderingContext2D, W: number, H: number, t: number, s: TickerSettings) {
  if (!s.enabled || !s.text.trim()) return;
  const u = Math.min(W, H) / 1080;
  const fs = s.size * u, bh = fs * 1.9;
  const y = s.position === "top" ? 24 * u : H - bh - 24 * u;
  ctx.save();
  ctx.font = `800 ${fs}px ${FONT}`;
  ctx.textBaseline = "middle"; ctx.textAlign = "left";
  const labelW = s.label ? Math.min(W * 0.35, ctx.measureText(s.label).width + 40 * u) : 0;
  ctx.fillStyle = s.background; ctx.fillRect(0, y, W, bh);
  ctx.fillStyle = BRAND.red; ctx.fillRect(0, y, W, 4 * u);
  const strip = s.text.split("\n").map(v => v.trim()).filter(Boolean).join("   •   ") + "   •   ";
  const sw = Math.max(1, ctx.measureText(strip).width);
  ctx.save(); ctx.beginPath(); ctx.rect(labelW, y, W - labelW, bh); ctx.clip();
  ctx.fillStyle = s.color;
  for (let x = labelW - tickerOffset(t, s.speed * u, sw); x < W; x += sw) ctx.fillText(strip, x, y + bh / 2);
  ctx.restore();
  if (labelW) {
    ctx.fillStyle = BRAND.red; ctx.fillRect(0, y, labelW, bh);
    ctx.fillStyle = BRAND.white; ctx.font = `900 ${fs * 0.8}px ${FONT}`;
    ctx.fillText(s.label, 16 * u, y + bh / 2, labelW - 32 * u);
  }
  ctx.restore();
}