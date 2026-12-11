import { useMoveControls } from "./MoveControls";
import { applyPosition, positioned } from "@/lib/media/position";
import { useEffect, useRef, useState } from "react";
import { Download, Film, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BRAND, FONT, clamp01, downloadBlob, easeOut, roundRect, slug } from "@/lib/media/brand";
import { recordCanvas } from "@/lib/media/recorder";
import { BgControls, paintBg, type BgMode } from "./BgMode";
import { CanvasStage, ColorIn, ExportStatus, Field, Range, Section, Select, TextIn, ToolShell, inputCls, useExport } from "./ui";
import { useBrandReady } from "./useBrandReady";

type Style = "strap" | "split" | "bug";
type Pos = "bottom-left" | "bottom-center" | "top-left" | "top-right";
type Res = "1080" | "720";

export function BannerTool() {
  const move = useMoveControls(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { logo, fontsTick } = useBrandReady();
  const [name, setName] = useState("Adamu KTG");
  const [role, setRole] = useState("Creative Director · ADAMU KTG Multimedia");
  const [tag, setTag] = useState("LIVE");
  const [style, setStyle] = useState<Style>("strap");
  const [pos, setPos] = useState<Pos>("bottom-left");
  const [res, setRes] = useState<Res>("1080");
  const [primary, setPrimary] = useState<string>(BRAND.red);
  const [secondary, setSecondary] = useState<string>(BRAND.navy);
  const [mode, setMode] = useState<BgMode>("transparent");
  const [bgColor, setBgColor] = useState("#222222");
  const [duration, setDuration] = useState(8);
  const [showLogo, setShowLogo] = useState(true);
  const [playing, setPlaying] = useState(true);
  const ex = useExport();
  const W = res === "1080" ? 1920 : 1280, H = res === "1080" ? 1080 : 720;

  const st = useRef({ moves: move.positions, name, role, tag, style, pos, primary, secondary, mode, bgColor, duration, showLogo, logo, W, H });
  st.current = { moves: move.positions, name, role, tag, style, pos, primary, secondary, mode, bgColor, duration, showLogo, logo, W, H };

  function draw(ctx: CanvasRenderingContext2D, t: number) {
    const s = st.current; const { W, H } = s; const u = W / 1920;
    paintBg(ctx, W, H, s.mode, s.bgColor);
    const inK = easeOut(t / 0.7);
    const outK = easeOut((t - (s.duration - 0.7)) / 0.7);
    const k = clamp01(inK - outK);
    ctx.font = `900 ${64 * u}px ${FONT}`;
    const nameW = ctx.measureText(s.name.toUpperCase()).width;
    ctx.font = `600 ${34 * u}px ${FONT}`;
    const roleW = ctx.measureText(s.role).width;
    const logoS = s.showLogo && s.logo ? 150 * u : 0;
    const boxW = Math.max(nameW, roleW) + 80 * u + (logoS ? logoS + 20 * u : 0);
    const boxH = 170 * u;
    const m = 90 * u;
    let x = s.pos.endsWith("left") ? m : s.pos === "top-right" ? W - boxW - m : (W - boxW) / 2;
    const y = s.pos.startsWith("top") ? m : H - boxH - m;
    const dir = s.pos === "top-right" ? 1 : -1;
    ctx.save();
    ctx.globalAlpha = Math.min(1, k * 1.5);
    x += dir * (1 - k) * (boxW + m);
    if (s.style === "bug") {
      const r = 90 * u;
      ctx.fillStyle = s.secondary; ctx.beginPath(); ctx.arc(x + r, y + boxH / 2, r, 0, Math.PI * 2); ctx.fill();
      if (s.logo) positioned(ctx, s.moves.logo, W, H, () => ctx.drawImage(s.logo!, x + 8 * u, y + boxH / 2 - r + 8 * u, r * 2 - 16 * u, r * 2 - 16 * u));
      ctx.fillStyle = s.primary; roundRect(ctx, x + r * 2 + 10 * u, y + boxH / 2 - 40 * u, (nameW * 0.6 + 60 * u) * k, 80 * u, 40 * u); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.rect(x + r * 2 + 10 * u, y, (nameW * 0.6 + 60 * u) * k, boxH); ctx.clip();
      ctx.font = `900 ${40 * u}px ${FONT}`; ctx.fillStyle = BRAND.white; ctx.textBaseline = "middle";
      positioned(ctx, s.moves.text, W, H, () => ctx.fillText(s.name.toUpperCase(), x + r * 2 + 40 * u, y + boxH / 2)); ctx.restore();
      ctx.restore(); return;
    }
    const nameH = 100 * u;
    if (s.style === "split") {
      ctx.fillStyle = s.secondary; ctx.fillRect(x, y, boxW, nameH);
      ctx.fillStyle = s.primary; ctx.fillRect(x, y + nameH, boxW * clamp01((t - 0.3) / 0.5 + 0.0001) * (1 - outK), boxH - nameH);
    } else {
      ctx.fillStyle = s.secondary; roundRect(ctx, x, y, boxW, boxH, 14 * u); ctx.fill();
      ctx.fillStyle = s.primary; ctx.fillRect(x, y + boxH - 14 * u, boxW, 14 * u);
      ctx.fillRect(x, y, 14 * u, boxH);
    }
    let tx = x + 40 * u;
    if (logoS && s.logo) { positioned(ctx, s.moves.logo, W, H, () => ctx.drawImage(s.logo!, x + 20 * u, y + (boxH - logoS) / 2 - (s.style === "strap" ? 4 * u : 0), logoS, logoS)); tx += logoS + 10 * u; }
    ctx.textBaseline = "middle"; ctx.fillStyle = BRAND.white;
    ctx.font = `900 ${64 * u}px ${FONT}`; positioned(ctx, s.moves.text, W, H, () => ctx.fillText(s.name.toUpperCase(), tx, y + nameH / 2 + 6 * u));
    ctx.font = `600 ${34 * u}px ${FONT}`; ctx.globalAlpha = Math.min(1, k * 1.5) * clamp01((t - 0.4) / 0.4);
    positioned(ctx, s.moves.text, W, H, () => ctx.fillText(s.role, tx, y + nameH + (boxH - nameH) / 2 - (s.style === "strap" ? 8 * u : 0)));
    if (s.tag) {
      ctx.globalAlpha = k;
      ctx.font = `900 ${30 * u}px ${FONT}`;
      const tw = ctx.measureText(s.tag).width + 40 * u;
      ctx.fillStyle = s.primary; roundRect(ctx, x, y - 60 * u, tw, 50 * u, 8 * u); ctx.fill();
      ctx.fillStyle = BRAND.white; positioned(ctx, s.moves.text, W, H, () => ctx.fillText(s.tag, x + 20 * u, y - 35 * u));
    }
    ctx.restore();
  }

  useEffect(() => {
    const c = canvasRef.current; if (!c) return;
    c.width = W; c.height = H;
    let raf = 0; const t0 = performance.now();
    const loop = () => {
      if (ex.state.status !== "working") draw(c.getContext("2d")!, playing ? ((performance.now() - t0) / 1000) % (st.current.duration + 1) : 1.5);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [W, H, playing, ex.state.status, fontsTick]);

  function exportVideo() {
    ex.run("Rendering banner", async (signal, progress) => {
      const c = canvasRef.current!;
      const r = await recordCanvas({ canvas: c, duration, alpha: mode === "transparent", signal, onProgress: progress, draw: (t) => draw(c.getContext("2d")!, t) });
      return { blob: r.blob, filename: `${slug(name)}-banner-${mode}.${r.mime.ext}`, info: `${W}×${H} ${r.mime.label}` };
    });
  }
  function exportPng() {
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    draw(c.getContext("2d")!, 1.5);
    c.toBlob((b) => b && downloadBlob(b, `${slug(name)}-banner.png`), "image/png");
  }

  return (
    <ToolShell
      busy={ex.state.status === "working"}
      title="Video Banner Generator"
      subtitle="Animated lower-thirds and overlays for your videos and live streams"
      controls={
        <>
          {move.controls}
          <Section title="Text">
            <Field label="Name / headline"><TextIn value={name} onChange={setName} aria-label="Name" /></Field>
            <Field label="Title / subline"><TextIn value={role} onChange={setRole} aria-label="Title line" /></Field>
            <Field label="Tag (optional)"><TextIn value={tag} onChange={setTag} aria-label="Tag" /></Field>
          </Section>
          <Section title="Design">
            <Field label="Style"><Select label="Style" value={style} onChange={setStyle} options={[["strap", "Name strap"], ["split", "Split bar"], ["bug", "Logo bug"]]} /></Field>
            <Field label="Position"><Select label="Position" value={pos} onChange={setPos} options={[["bottom-left", "Bottom left"], ["bottom-center", "Bottom centre"], ["top-left", "Top left"], ["top-right", "Top right"]]} /></Field>
            <label className="flex items-center gap-2 text-sm font-medium text-foreground"><input type="checkbox" checked={showLogo} onChange={(e) => setShowLogo(e.target.checked)} className="accent-primary" /> Show logo</label>
            <ColorIn label="Accent" value={primary} onChange={setPrimary} />
            <ColorIn label="Bar" value={secondary} onChange={setSecondary} />
          </Section>
          <Section title="Output">
            <BgControls mode={mode} setMode={setMode} color={bgColor} setColor={setBgColor} />
            <Field label="Resolution"><Select label="Resolution" value={res} onChange={setRes} options={[["1080", "1920×1080"], ["720", "1280×720"]]} /></Field>
            <Field label="Duration in seconds" hint="Set the full length you need; the banner stays on screen until the ending animation."><input type="number" className={inputCls} aria-label="Banner duration seconds" min={1} step={0.5} value={duration} onChange={e => setDuration(Math.max(1, Number(e.target.value) || 1))} /></Field>
            <Range label="Duration" value={duration} onChange={setDuration} min={1} max={Math.max(60, duration)} step={0.5} unit="s" />
          </Section>
        </>
      }
      preview={
        <>
          <CanvasStage {...(ex.state.status === "working" ? {} : move.stage)} canvasRef={canvasRef} ratio={W / H} checker={mode === "transparent"} />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setPlaying(!playing)}>{playing ? <Pause className="size-4" /> : <Play className="size-4" />} {playing ? "Freeze" : "Animate"}</Button>
            <Button onClick={exportVideo} disabled={ex.state.status === "working"}><Film className="size-4" /> Export video</Button>
            <Button variant="outline" onClick={exportPng}><Download className="size-4" /> Still PNG</Button>
          </div>
          <ExportStatus x={ex} />
        </>
      }
    />
  );
}
