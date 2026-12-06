import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BRAND, FONT, drawImageBox, roundRect, slug, wrapLines, downloadBlob } from "@/lib/media/brand";
import { CanvasStage, ColorIn, Field, FilePick, Range, Section, Select, TextIn, ToolShell, inputCls, useImage, useObjectUrl } from "./ui";
import { useBrandReady } from "./useBrandReady";

type Size = "post" | "square" | "story" | "landscape";
const SIZES: Record<Size, [number, number, string]> = {
  post: [1080, 1350, "Instagram post 4:5"],
  square: [1080, 1080, "Square 1:1"],
  story: [1080, 1920, "Story / Status 9:16"],
  landscape: [1920, 1080, "Landscape 16:9"],
};
type Template = "release" | "event" | "promo";

export function FlyerTool() {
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

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    c.width = W; c.height = H;
    const ctx = c.getContext("2d")!;
    const u = Math.min(W, H) / 1080;
    // background
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, secondary); g.addColorStop(1, BRAND.navyDeep);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (img) {
      drawImageBox(ctx, img, img.naturalWidth, img.naturalHeight, 0, 0, W, H, "cover");
      const og = ctx.createLinearGradient(0, H * 0.25, 0, H);
      og.addColorStop(0, `rgba(6,18,58,${overlay * 0.3})`);
      og.addColorStop(1, `rgba(6,18,58,${Math.min(1, overlay + 0.35)})`);
      ctx.fillStyle = og; ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = primary; ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(W, H * 0.55); ctx.lineTo(W * 0.35, 0); ctx.fill();
      ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.arc(W * 0.15, H * 0.75, W * 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // template accents
    if (template === "event") {
      ctx.fillStyle = primary; ctx.fillRect(0, 0, W, 18 * u); ctx.fillRect(0, H - 18 * u, W, 18 * u);
    } else if (template === "promo") {
      ctx.strokeStyle = BRAND.white; ctx.lineWidth = 6 * u; ctx.strokeRect(36 * u, 36 * u, W - 72 * u, H - 72 * u);
    } else {
      ctx.fillStyle = primary;
      ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(W * 0.6, H); ctx.lineTo(0, H * 0.82); ctx.fill();
    }
    // logo
    const ls = 170 * u;
    if (logo) ctx.drawImage(logo, W - ls - 50 * u, 50 * u, ls, ls);
    // text
    const pad = 70 * u;
    const maxW = W - pad * 2;
    let y = H * (size === "landscape" ? 0.38 : 0.5);
    ctx.textBaseline = "top";
    ctx.font = `800 ${38 * u}px ${FONT}`;
    const kw = ctx.measureText(kicker).width + 40 * u;
    if (kicker) {
      ctx.fillStyle = primary; roundRect(ctx, pad, y, kw, 62 * u, 8 * u); ctx.fill();
      ctx.fillStyle = BRAND.white; ctx.fillText(kicker, pad + 20 * u, y + 12 * u);
      y += 90 * u;
    }
    let ts = 130 * u;
    ctx.font = `900 ${ts}px ${FONT}`;
    let lines = wrapLines(ctx, title.toUpperCase(), maxW);
    while (lines.length > 3 && ts > 60 * u) { ts -= 8 * u; ctx.font = `900 ${ts}px ${FONT}`; lines = wrapLines(ctx, title.toUpperCase(), maxW); }
    ctx.fillStyle = BRAND.white;
    ctx.shadowColor = "rgba(0,0,0,0.45)"; ctx.shadowBlur = 20 * u;
    for (const l of lines) { ctx.fillText(l, pad, y); y += ts * 1.02; }
    ctx.shadowBlur = 0;
    y += 10 * u;
    ctx.font = `italic 800 ${48 * u}px ${FONT}`; ctx.fillStyle = BRAND.white;
    for (const l of wrapLines(ctx, subtitle, maxW)) { ctx.fillText(l, pad, y); y += 58 * u; }
    ctx.fillStyle = primary; ctx.fillRect(pad, y + 12 * u, 120 * u, 8 * u);
    y += 46 * u;
    ctx.font = `600 ${36 * u}px ${FONT}`; ctx.fillStyle = "rgba(255,255,255,0.92)";
    for (const l of wrapLines(ctx, details, maxW)) { ctx.fillText(l, pad, y); y += 46 * u; }
    // CTA + footer
    const fy = H - 120 * u;
    if (cta) {
      ctx.font = `900 ${38 * u}px ${FONT}`;
      const cw = ctx.measureText(cta).width + 70 * u;
      ctx.fillStyle = BRAND.white; roundRect(ctx, pad, fy - 30 * u, cw, 76 * u, 40 * u); ctx.fill();
      ctx.fillStyle = secondary; ctx.fillText(cta, pad + 35 * u, fy - 10 * u);
    }
    ctx.font = `600 ${28 * u}px ${FONT}`; ctx.fillStyle = BRAND.white; ctx.textAlign = "right";
    ctx.fillText(contact, W - pad, fy - 4 * u);
    ctx.font = `800 ${22 * u}px ${FONT}`; ctx.globalAlpha = 0.8;
    ctx.fillText(BRAND.name, W - pad, fy + 32 * u);
    ctx.globalAlpha = 1; ctx.textAlign = "left";
  }, [W, H, size, template, img, logo, fontsTick, kicker, title, subtitle, details, cta, contact, primary, secondary, overlay]);

  function applyTemplate(t: Template) {
    setTemplate(t);
    if (t === "release") { setKicker("NEW SINGLE"); setCta("STREAM NOW"); }
    if (t === "event") { setKicker("LIVE EVENT"); setCta("GET TICKETS"); setDetails("Sat 20 Dec · 7PM\nMamba Arena, Kano"); }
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
          <Section title="Layout">
            <Field label="Template"><Select label="Template" value={template} onChange={applyTemplate} options={[["release", "Music release"], ["event", "Event"], ["promo", "Promotion"]]} /></Field>
            <Field label="Size"><Select label="Size" value={size} onChange={setSize} options={Object.entries(SIZES).map(([k, v]) => [k as Size, v[2]])} /></Field>
            <FilePick label="Background photo" accept="image/*" file={photo} onFile={setPhoto} />
            {photo && <Range label="Photo darkening" value={overlay} onChange={setOverlay} min={0} max={1} step={0.05} />}
          </Section>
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
          <CanvasStage canvasRef={canvasRef} ratio={W / H} />
          <div className="flex flex-wrap items-center gap-2">
            <Select label="File type" value={format} onChange={setFormat} options={[["png", "PNG (best quality)"], ["jpeg", "JPG (smaller)"]]} />
            <Button onClick={save}><Download className="size-4" /> Download flyer ({W}×{H})</Button>
          </div>
        </>
      }
    />
  );
}
