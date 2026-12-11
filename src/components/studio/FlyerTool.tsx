import { useMoveControls } from "./MoveControls";
import { applyPosition, positioned, type LayerPositions } from "@/lib/media/position";
import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BRAND, FONT, drawImageBox, roundRect, slug, wrapLines, downloadBlob } from "@/lib/media/brand";
import { CanvasStage, ColorIn, Field, FilePick, Range, Section, Select, TextIn, ToolShell, inputCls, useImage, useObjectUrl } from "./ui";
import { useBrandReady } from "./useBrandReady";
import { AiCopyPanel } from "./AiCopyPanel";

type Size = "post" | "square" | "story" | "landscape";
const SIZES: Record<Size, [number, number, string]> = {
  post: [1080, 1350, "Instagram post 4:5"],
  square: [1080, 1080, "Square 1:1"],
  story: [1080, 1920, "Story / Status 9:16"],
  landscape: [1920, 1080, "Landscape 16:9"],
};
type Template = "release" | "event" | "promo" | "editorial";
const TEMPLATES: [Template, string, string][] = [["release", "Music release", "Bold diagonal"], ["event", "Live event", "Framed spotlight"], ["promo", "Promotion", "Statement card"], ["editorial", "Editorial", "Clean split layout"]];

type FlyerOptions = {
  moves: LayerPositions; W: number; H: number; size: Size; template: Template; img: HTMLImageElement | null; logo: HTMLImageElement | null;
  kicker: string; title: string; subtitle: string; details: string; cta: string; contact: string;
  primary: string; secondary: string; overlay: number;
};
function drawFlyer(ctx: CanvasRenderingContext2D, opts: FlyerOptions) {
  const { moves, W, H, size, template, img, logo, kicker, title, subtitle, details, cta, contact, primary, secondary, overlay } = opts;
  ctx.save();
    const u = Math.min(W, H) / 1080;
    const pad = 64 * u;
    const glow = (x: number, y: number, r: number, color: string) => {
      ctx.save(); const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color); g.addColorStop(1, "transparent");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
    };
    const light = template === "editorial";
    const ink = light ? secondary : BRAND.white;
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, secondary); g.addColorStop(1, BRAND.navyDeep);
    ctx.fillStyle = light ? BRAND.white : g; ctx.fillRect(0, 0, W, H);
    glow(W * 0.82, H * 0.18, W * 0.7, `${primary}55`);
    glow(0, H * 0.72, W * 0.8, "rgba(34,76,160,0.3)");
    const landscape = size === "landscape";
    let left = pad, top = H * 0.36, maxW = W - pad * 2;
    const footerY = H - 130 * u;
    if (template === "editorial") {
      const photoW = landscape ? W * 0.46 : W;
      const photoH = landscape ? H : H * 0.36;
      const photoX = landscape ? W - photoW : 0;
      ctx.fillStyle = secondary; ctx.fillRect(photoX, 0, photoW, photoH);
      if (img) { ctx.save(); ctx.beginPath(); ctx.rect(photoX, 0, photoW, photoH); ctx.clip(); positioned(ctx, moves.image, W, H, () => drawImageBox(ctx, img, img.naturalWidth, img.naturalHeight, photoX, 0, photoW, photoH)); ctx.restore(); }
      else {
        ctx.save(); ctx.beginPath(); ctx.rect(photoX, 0, photoW, photoH); ctx.clip();
        ctx.fillStyle = primary; ctx.beginPath(); ctx.arc(photoX + photoW * 0.65, photoH * 0.4, photoW * 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = primary; ctx.fillRect(0, photoH - 12 * u, landscape ? W * 0.54 : W, 12 * u);
      ctx.save(); ctx.fillStyle = secondary; ctx.globalAlpha = 0.045;
      ctx.font = `900 ${300 * u}px ${FONT}`; ctx.textBaseline = "middle";
      ctx.fillText("KTG", pad, H * 0.68); ctx.restore();
      ctx.fillStyle = primary; ctx.fillRect(photoX, 0, 14 * u, photoH);
      top = landscape ? H * 0.23 : photoH + 35 * u;
      maxW = landscape ? W * 0.54 - pad * 2 : maxW;
    } else {
      if (img) {
        positioned(ctx, moves.image, W, H, () => drawImageBox(ctx, img, img.naturalWidth, img.naturalHeight, 0, 0, W, H));
        const shade = ctx.createLinearGradient(0, 0, 0, H);
        shade.addColorStop(0, `rgba(6,18,58,${overlay * 0.4})`);
        shade.addColorStop(1, `rgba(6,18,58,${Math.min(1, overlay + 0.35)})`);
        ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);
      }
      if (template === "release") {
        ctx.save(); ctx.translate(W * 0.78, H * 0.12);
        for (let r = 60; r < 360; r += 15) {
          ctx.beginPath(); ctx.arc(0, 0, r * u, 0, Math.PI * 2);
          ctx.strokeStyle = r % 30 === 0 ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.07)";
          ctx.lineWidth = 2 * u; ctx.stroke();
        }
        ctx.restore();
        ctx.fillStyle = primary; ctx.beginPath(); ctx.moveTo(W * 0.48, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H * 0.34); ctx.closePath(); ctx.fill();
        ctx.save(); ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.moveTo(W * 0.34, 0); ctx.lineTo(W * 0.42, 0); ctx.lineTo(W, H * 0.4); ctx.lineTo(W, H * 0.46); ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.strokeStyle = BRAND.white; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.moveTo(W * 0.46, 0); ctx.lineTo(W, H * 0.38); ctx.stroke();
        ctx.fillRect(pad, H * 0.27, 120 * u, 8 * u);
        top = H * (landscape ? 0.28 : 0.36);
      } else if (template === "event") {
        for (const x of [W * 0.17, W * 0.83]) {
          const beam = ctx.createLinearGradient(x, 0, W / 2, H * 0.65);
          beam.addColorStop(0, "rgba(255,255,255,0.2)"); beam.addColorStop(1, "transparent");
          ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(x, 0);
          ctx.lineTo(W * 0.1, H * 0.7); ctx.lineTo(W * 0.9, H * 0.7); ctx.closePath(); ctx.fill();
        }
        glow(W / 2, H * 0.94, W * 0.8, `${primary}88`);
        ctx.strokeStyle = `${primary}aa`; ctx.lineWidth = 2 * u; ctx.strokeRect(28 * u, 28 * u, W - 56 * u, H - 56 * u);
        ctx.strokeStyle = "rgba(255,255,255,0.22)"; ctx.lineWidth = u; ctx.strokeRect(42 * u, 42 * u, W - 84 * u, H - 84 * u);
        ctx.strokeStyle = BRAND.white; ctx.lineWidth = 5 * u;
        for (const [x, y, dx, dy] of [[28*u,28*u,1,1],[W-28*u,28*u,-1,1],[28*u,H-28*u,1,-1],[W-28*u,H-28*u,-1,-1]]) {
          ctx.beginPath(); ctx.moveTo(x! + dx!*50*u, y!); ctx.lineTo(x!,y!); ctx.lineTo(x!,y!+dy!*50*u); ctx.stroke();
        }
        left = pad + 20 * u; maxW = W - left * 2; top = H * 0.3;
      } else {
        ctx.fillStyle = primary; ctx.fillRect(0, 0, W, H * 0.19);
        ctx.save(); ctx.globalAlpha = 0.16; ctx.strokeStyle = BRAND.white; ctx.lineWidth = 12 * u;
        for (let x = -H; x < W; x += 60 * u) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + H * 0.19, H * 0.19); ctx.stroke(); }
        ctx.restore();
        const cardY = H * 0.25;
        const glass = ctx.createLinearGradient(0, cardY, W, footerY);
        glass.addColorStop(0, "rgba(255,255,255,0.13)"); glass.addColorStop(1, "rgba(255,255,255,0.025)");
        ctx.fillStyle = glass; roundRect(ctx, pad * 0.6, cardY, W - pad * 1.2, footerY - cardY - 25 * u, 24 * u); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.25)"; ctx.lineWidth = u; ctx.stroke();
        const badgeR = 53 * u, badgeX = pad + badgeR;
        ctx.fillStyle = secondary; ctx.beginPath(); ctx.arc(badgeX, H * 0.16, badgeR, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = BRAND.white; ctx.lineWidth = 2 * u; ctx.stroke();
        ctx.fillStyle = BRAND.white; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `900 ${16*u}px ${FONT}`;
        ctx.fillText("KTG", badgeX, H*0.16-10*u); ctx.font = `600 ${10*u}px ${FONT}`; ctx.fillText("EXCLUSIVE", badgeX, H*0.16+12*u);
        ctx.textAlign = "left";
        left = pad * 1.2; maxW = W - left * 2; top = H * 0.29;
      }
    }
    const ls = 120 * u;
    if (logo) positioned(ctx, moves.logo, W, H, () => ctx.drawImage(logo, W - ls - pad, 35 * u, ls, ls));
    ctx.save(); applyPosition(ctx, moves.text, W, H);
    // Fit all copy in the available area; long titles shrink instead of overlapping the footer.
    const areaH = footerY - top - 55 * u;
    const blocks = [
      { text: kicker, weight: "800", base: 30, gap: 24, color: primary },
      { text: title.toUpperCase(), weight: "900", base: template === "editorial" ? 92 : 112, gap: 18, color: ink },
      { text: subtitle, weight: "800", base: 42, gap: 22, color: ink },
      { text: details, weight: "600", base: 32, gap: 0, color: ink },
    ];
    let scale = 1;
    const layout = () => blocks.map(b => {
      const fs = b.base * u * scale;
      ctx.font = `${b.weight} ${fs}px ${FONT}`;
      const lines = b.text ? wrapLines(ctx, b.text, maxW) : [];
      return { ...b, fs, lines, height: lines.length * fs * 1.18 + (lines.length ? b.gap * u * scale : 0) };
    });
    let fitted = layout();
    while (fitted.reduce((a, b) => a + b.height, 0) > areaH && scale > 0.08) { scale *= 0.94; fitted = layout(); }
    let y = top;
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.save();
    if (!light) { ctx.shadowColor = "rgba(0,0,0,0.65)"; ctx.shadowBlur = 14 * u; ctx.shadowOffsetY = 3 * u; }
    for (const b of fitted) {
      ctx.font = `${b.weight} ${b.fs}px ${FONT}`; ctx.fillStyle = b.color;
      for (const line of b.lines) { ctx.fillText(line, left, y, maxW); y += b.fs * 1.18; }
      if (b.lines.length) y += b.gap * u * scale;
    }
    ctx.restore();
    ctx.fillStyle = light ? secondary : BRAND.white;
    if (cta) {
      ctx.font = `900 ${28 * u}px ${FONT}`;
      const cw = Math.min(maxW, ctx.measureText(cta).width + 48 * u);
      roundRect(ctx, left, footerY, cw, 54 * u, template === "event" ? 3 * u : 27 * u); ctx.fill();
      ctx.fillStyle = light ? BRAND.white : secondary; ctx.textBaseline = "middle";
      ctx.fillText(cta, left + 24 * u, footerY + 27 * u, cw - 48 * u);
    }
    ctx.textBaseline = "top"; ctx.font = `600 ${22 * u}px ${FONT}`; ctx.fillStyle = ink;
    ctx.fillText(contact, left, H - 56 * u, maxW);
    ctx.textAlign = "right"; ctx.font = `800 ${16 * u}px ${FONT}`;
    if (!landscape || template !== "editorial") ctx.fillText(BRAND.name, W - pad, H - 26 * u, maxW);
    ctx.textAlign = "left";
    ctx.restore();

  ctx.restore();
}
function TemplatePreview({ opts }: { opts: FlyerOptions }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    c.width = 240; c.height = Math.round(240 * opts.H / opts.W);
    const ctx = c.getContext("2d")!; ctx.scale(240 / opts.W, 240 / opts.W); drawFlyer(ctx, opts);
  }, [opts]);
  return <canvas ref={ref} aria-hidden="true" className="mb-3 w-full rounded-lg" style={{ aspectRatio: opts.W / opts.H }} />;
}

export function FlyerTool() {
  const move = useMoveControls();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { logo, fontsTick } = useBrandReady();
  const [template, setTemplate] = useState<Template>("release");
  const [size, setSize] = useState<Size>("post");
  const [photo, setPhoto] = useState<File | null>(null);
  const img = useImage(useObjectUrl(photo));
  const [kicker, setKicker] = useState("NEW SINGLE");
  const [title, setTitle] = useState("Rhythm of Kano");
  const [subtitle, setSubtitle] = useState("Adamu KTG ft. Northern Stars");
  const [details, setDetails] = useState("Out Friday 12 December\nOn all streaming platforms");
  const [cta, setCta] = useState("STREAM NOW");
  const [contact, setContact] = useState("@adamuktgmultimedia");
  const [primary, setPrimary] = useState<string>(BRAND.red);
  const [secondary, setSecondary] = useState<string>(BRAND.navy);
  const [overlay, setOverlay] = useState(0.55);
  const [format, setFormat] = useState<"png" | "jpeg">("png");

  const [W, H] = SIZES[size];

  const opts: FlyerOptions = { moves: move.positions, W, H, size, template, img, logo, kicker, title, subtitle, details, cta, contact, primary, secondary, overlay };
  useEffect(() => {
    const c = canvasRef.current; if (!c) return;
    c.width = W; c.height = H; drawFlyer(c.getContext("2d")!, opts);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [W, H, size, template, img, logo, fontsTick, kicker, title, subtitle, details, cta, contact, primary, secondary, overlay, move.positions]);

  function applyTemplate(t: Template) {
    setTemplate(t);
    if (t === "release") { setKicker("NEW SINGLE"); setCta("STREAM NOW"); }
    if (t === "event") { setKicker("LIVE EVENT"); setCta("GET TICKETS"); setDetails("Sat 20 Dec · 7PM\nMamba Arena, Kano"); }
    if (t === "editorial") { setKicker("IN THE SPOTLIGHT"); setCta("DISCOVER MORE"); }
    if (t === "promo") { setKicker("LIMITED OFFER"); setCta("BOOK NOW"); setDetails("30% off video production\nThis month only"); }
  }

  function save() {
    canvasRef.current?.toBlob((b) => { if (b) downloadBlob(b, `${slug(title)}-flyer.${format === "png" ? "png" : "jpg"}`); }, `image/${format}`, 0.95);
  }

  return (
    <ToolShell
      title="Branded Flyer Generator"
      subtitle="Design flyers for releases, events and promotions"
      controls={
        <>
          {move.controls}
          <Section title="Layout">
            <div className="grid grid-cols-2 gap-2">{TEMPLATES.map(([key, label, desc]) => <button key={key} type="button" aria-pressed={template === key} onClick={() => applyTemplate(key)} className={`overflow-hidden rounded-xl border p-3 text-left transition ${template === key ? "border-primary bg-accent ring-1 ring-primary" : "border-border bg-background hover:border-primary"}`}>
              <TemplatePreview opts={{ ...opts, template: key }} />
              <span className="block text-xs font-bold text-foreground">{label}</span><span className="text-[10px] text-muted-foreground">{desc}</span>
            </button>)}</div>
            <Field label="Template"><Select label="Template" value={template} onChange={applyTemplate} options={TEMPLATES.map(([key, label]) => [key, label])} /></Field>
            <Field label="Size"><Select label="Size" value={size} onChange={setSize} options={Object.entries(SIZES).map(([k, v]) => [k as Size, v[2]])} /></Field>
            <FilePick label="Background photo" accept="image/*" file={photo} onFile={setPhoto} />
            {photo && <Range label="Photo darkening" value={overlay} onChange={setOverlay} min={0} max={1} step={0.05} />}
          </Section>
          <AiCopyPanel onApply={(v) => { setKicker(v.kicker); setTitle(v.title); setSubtitle(v.subtitle); setDetails(v.details); setCta(v.cta); }} />
          <Section title="Text">
            <Field label="Label"><TextIn value={kicker} onChange={setKicker} aria-label="Label" /></Field>
            <Field label="Title"><TextIn value={title} onChange={setTitle} aria-label="Title" /></Field>
            <Field label="Subtitle / artist"><TextIn value={subtitle} onChange={setSubtitle} aria-label="Subtitle" /></Field>
            <Field label="Details"><textarea className={inputCls} rows={3} value={details} onChange={(e) => setDetails(e.target.value)} aria-label="Details" /></Field>
            <Field label="Button text"><TextIn value={cta} onChange={setCta} aria-label="Button text" /></Field>
            <Field label="Contact / handle"><TextIn value={contact} onChange={setContact} aria-label="Contact" /></Field>
          </Section>
          <Section title="Colours">
            <ColorIn label="Accent" value={primary} onChange={setPrimary} />
            <ColorIn label="Base" value={secondary} onChange={setSecondary} />
          </Section>
        </>
      }
      preview={
        <>
          <CanvasStage {...move.stage} canvasRef={canvasRef} ratio={W / H} />
          <div className="flex flex-wrap items-center gap-2">
            <Select label="File type" value={format} onChange={setFormat} options={[["png", "PNG (best quality)"], ["jpeg", "JPG (smaller)"]]} />
            <Button onClick={save}><Download className="size-4" /> Download flyer ({W}×{H})</Button>
          </div>
        </>
      }
    />
  );
}
