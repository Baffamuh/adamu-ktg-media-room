export const BRAND = {
  red: "#E31B23",
  navy: "#0B1F5C",
  navyDeep: "#06123A",
  white: "#FFFFFF",
  name: "ADAMU KTG MULTIMEDIA",
  tagline: "Create • Produce • Inspire",
  logoUrl: "/brand/adamu-ktg-logo.png",
};

let logoPromise: Promise<HTMLImageElement> | null = null;
export function loadLogo(): Promise<HTMLImageElement> {
  if (!logoPromise) logoPromise = loadImage(BRAND.logoUrl);
  return logoPromise;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load image"));
    img.src = src;
  });
}

export type Corner = "top-left" | "top-right" | "bottom-left" | "bottom-right";

export function cornerPos(corner: Corner, W: number, H: number, size: number, margin: number) {
  const x = corner.endsWith("left") ? margin : W - size - margin;
  const y = corner.startsWith("top") ? margin : H - size - margin;
  return { x, y };
}

/** Draw an image so it covers (or fits inside) the target box; panX/panY in -1..1 shift the crop. */
export function drawImageBox(
  ctx: CanvasRenderingContext2D,
  src: CanvasImageSource,
  sw: number,
  sh: number,
  x: number,
  y: number,
  w: number,
  h: number,
  mode: "cover" | "contain" = "cover",
  panX = 0,
  panY = 0,
  zoom = 1,
) {
  if (!sw || !sh) return;
  const scale = (mode === "cover" ? Math.max(w / sw, h / sh) : Math.min(w / sw, h / sh)) * zoom;
  const dw = sw * scale;
  const dh = sh * scale;
  const dx = x + (w - dw) / 2 + ((dw - w) / 2) * panX * (dw > w ? 1 : 0);
  const dy = y + (h - dh) / 2 + ((dh - h) / 2) * panY * (dh > h ? 1 : 0);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(src, dx, dy, dw, dh);
  ctx.restore();
}

export function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    const words = para.split(/\s+/).filter(Boolean);
    let line = "";
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        out.push(line);
        line = w;
      } else line = test;
    }
    out.push(line);
  }
  return out;
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export const easeOut = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

export const FONT = "'Montserrat', 'Arial Black', system-ui, sans-serif";

export function fmtTime(s: number) {
  if (!isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  const sec = s - m * 60;
  return `${m}:${sec.toFixed(1).padStart(4, "0")}`;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function slug(s: string) {
  return (s || "export").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "export";
}
