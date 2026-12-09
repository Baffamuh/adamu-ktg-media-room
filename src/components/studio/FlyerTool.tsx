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
    const pad = 60 * u;
    const light = template === "editorial";
    const ink = light ? secondary : BRAND.white;
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, secondary); g.addColorStop(1, BRAND.navyDeep);
    ctx.fillStyle = light ? BRAND.white : g; ctx.fillRect(0, 0, W, H);
    const landscape = size === "landscape";
    let left = pad, top = H * 0.36, maxW = W - pad * 2;
    const footerY = H - 130 * u;
    if (template === "editorial") {
      const photoW = landscape ? W * 0.46 : W;
      const photoH = landscape ? H : H * 0.36;
      const photoX = landscape ? W - photoW : 0;
      ctx.fillStyle = secondary; ctx.fillRect(photoX, 0, photoW, photoH);
      if (img) drawImageBox(ctx, img, img.naturalWidth, img.naturalHeight, photoX, 0, photoW, photoH);
      else { ctx.fillStyle = primary; ctx.beginPath(); ctx.arc(photoX + photoW * 0.65, photoH * 0.4, photoW * 0.3, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = primary; ctx.fillRect(0, photoH - 12 * u, landscape ? W * 0.54 : W, 12 * u);
      top = landscape ? H * 0.23 : photoH + 35 * u;
      maxW = landscape ? W * 0.54 - pad * 2 : maxW;
    } else {
      if (img) {
        drawImageBox(ctx, img, img.naturalWidth, img.naturalHeight, 0, 0, W, H);
        const shade = ctx.createLinearGradient(0, 0, 0, H);
        shade.addColorStop(0, `rgba(6,18,58,${overlay * 0.4})`);
        shade.addColorStop(1, `rgba(6,18,58,${Math.min(1, overlay + 0.35)})`);
        ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);
      }
      if (template === "release") {
        ctx.fillStyle = primary; ctx.beginPath(); ctx.moveTo(W * 0.45, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H * 0.4); ctx.fill();
        ctx.fillRect(pad, H * 0.27, 120 * u, 10 * u);
        top = H * (landscape ? 0.28 : 0.36);
      } else if (template === "event") {
        ctx.strokeStyle = primary; ctx.lineWidth = 12 * u; ctx.strokeRect(28 * u, 28 * u, W - 56 * u, H - 56 * u);
        ctx.globalAlpha = 0.2; ctx.strokeStyle = BRAND.white; ctx.lineWidth = 2 * u;
        ctx.beginPath(); ctx.arc(W / 2, H * 0.36, W * 0.38, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
        left = pad + 20 * u; maxW = W - left * 2; top = H * 0.3;
      } else {
        ctx.fillStyle = primary; ctx.fillRect(0, 0, W, H * 0.19);
        ctx.fillStyle = secondary; roundRect(ctx, pad * 0.6, H * 0.25, W - pad * 1.2, footerY - H * 0.25 - 25 * u, 30 * u); ctx.fill();
        left = pad * 1.2; maxW = W - left * 2; top = H * 0.29;
      }
    }
    const ls = 135 * u;
    if (logo) ctx.drawImage(logo, W - ls - pad, 35 * u, ls, ls);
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
    for (const b of fitted) {
      ctx.font = `${b.weight} ${b.fs}px ${FONT}`; ctx.fillStyle = b.color;
      for (const line of b.lines) { ctx.fillText(line, left, y, maxW); y += b.fs * 1.18; }
      if (b.lines.length) y += b.gap * u * scale;
    }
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

  }, [W, H, size, template, img, logo, fontsTick, kicker, title, subtitle, details, cta, contact, primary, secondary, overlay]);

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
          <Section title="Layout">
            <div className="grid grid-cols-2 gap-2">{TEMPLATES.map(([key, label, desc]) => <button key={key} type="button" aria-pressed={template === key} onClick={() => applyTemplate(key)} className={`overflow-hidden rounded-xl border p-3 text-left transition ${template === key ? "border-primary bg-accent ring-1 ring-primary" : "border-border bg-background hover:border-primary"}`}>
              <div className={`relative mb-2 h-16 overflow-hidden rounded-md ${key === "editorial" ? "bg-muted" : "bg-navy"}`}><div className={`absolute bg-primary ${key === "release" ? "-right-3 -top-4 size-16 rotate-45" : key === "event" ? "inset-2 border-2 border-primary bg-transparent" : key === "promo" ? "inset-x-0 top-0 h-5" : "right-0 top-0 h-full w-2/5"}`} /><div className={`absolute bottom-3 left-3 h-2 w-1/2 ${key === "editorial" ? "bg-secondary" : "bg-primary-foreground"}`} /></div>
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
