/** Background footage uses absolute song time and holds its final frame if shorter. */
export function backgroundTime(songTime: number, duration: number) {
  if (!Number.isFinite(duration) || duration <= 0) return 0;
  return Math.max(0, Math.min(songTime, Math.max(0, duration - 0.05)));
}

/** Line-level LRC provides estimated, not transcribed, word highlighting. */
export function lyricProgress(time: number, lineStart: number, nextStart: number) {
  return Math.max(0, Math.min(1, (time - lineStart) / Math.max(0.5, (nextStart - lineStart) * 0.9)));
}

export function drawHeartGlow(ctx: CanvasRenderingContext2D, W: number, H: number, color: string, time: number) {
  ctx.save();
  const pulse = 1 + 0.025 * Math.sin(time * Math.PI);
  const size = Math.min(W * 0.42, H * 0.3) * pulse;
  ctx.translate(W / 2, H * 0.36); ctx.scale(size, size);
  ctx.beginPath(); ctx.moveTo(0, 0.9);
  ctx.bezierCurveTo(-0.3, 0.65, -1, 0.15, -1, -0.35);
  ctx.bezierCurveTo(-1, -1, -0.3, -1.15, 0, -0.65);
  ctx.bezierCurveTo(0.3, -1.15, 1, -1, 1, -0.35);
  ctx.bezierCurveTo(1, 0.15, 0.3, 0.65, 0, 0.9);
  const g = ctx.createRadialGradient(0, -0.15, 0.1, 0, -0.15, 1.25);
  g.addColorStop(0, color); g.addColorStop(1, `${color}33`);
  ctx.fillStyle = g; ctx.shadowColor = color; ctx.shadowBlur = Math.min(W, H) * 0.09; ctx.fill();
  ctx.restore();
}
