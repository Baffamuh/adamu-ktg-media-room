import { useMoveControls } from "./MoveControls";
import { applyPosition, positioned } from "@/lib/media/position";
import { useEffect, useRef, useState } from "react";
import { Film, Pause, Play, Repeat } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BRAND, FONT, slug } from "@/lib/media/brand";
import { recordCanvas } from "@/lib/media/recorder";
import { BgControls, paintBg, type BgMode } from "./BgMode";
import { CanvasStage, ColorIn, ExportStatus, Field, Range, Section, Select, TextIn, ToolShell, inputCls, useExport } from "./ui";
import { useBrandReady } from "./useBrandReady";

type Pos = "bottom" | "top" | "middle";
type Res = "1080" | "720" | "vertical";
const RES: Record<Res, [number, number, string]> = { "1080": [1920, 1080, "1920×1080"], "720": [1280, 720, "1280×720"], vertical: [1080, 1920, "1080×1920 vertical"] };

export function TickerTool() {
  const move = useMoveControls(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { logo, fontsTick } = useBrandReady();
  const [text, setText] = useState("ADAMU KTG Multimedia unveils new creative studio in Kano\nNew single “Rhythm of Kano” out this Friday\nBook video production, graphics and audio sessions today\nFollow @adamuktgmultimedia for updates");
  const [label, setLabel] = useState("BREAKING NEWS");
  const [speed, setSpeed] = useState(160);
  const [fontSize, setFontSize] = useState(44);
  const [barH, setBarH] = useState(84);
  const [pos, setPos] = useState<Pos>("bottom");
  const [offset, setOffset] = useState(40);
  const [textColor, setTextColor] = useState("#FFFFFF");
  const [barColor, setBarColor] = useState<string>(BRAND.navy);
  const [labelColor, setLabelColor] = useState<string>(BRAND.red);
  const [barOpacity, setBarOpacity] = useState(1);
  const [sep, setSep] = useState("•");
  const [showLogo, setShowLogo] = useState(true);
  const [mode, setMode] = useState<BgMode>("transparent");
  const [bgColor, setBgColor] = useState("#222222");
  const [res, setRes] = useState<Res>("1080");
  const [duration, setDuration] = useState(20);
  const [playing, setPlaying] = useState(true);
  const ex = useExport();
  const [W, H] = RES[res];
  const headlines = text.split("\n").map((s) => s.trim()).filter(Boolean);

  const st = useRef({ moves: move.positions, headlines, label, speed, fontSize, barH, pos, offset, textColor, barColor, labelColor, barOpacity, sep, showLogo, mode, bgColor, logo, W, H });
  st.current = { moves: move.positions, headlines, label, speed, fontSize, barH, pos, offset, textColor, barColor, labelColor, barOpacity, sep, showLogo, mode, bgColor, logo, W, H };

  function stripWidth(ctx: CanvasRenderingContext2D) {
    const s = st.current; const u = Math.min(s.W, s.H) / 1080;
    ctx.font = `800 ${s.fontSize * u}px ${FONT}`;
    const gap = 60 * u;
    return s.headlines.reduce((a, h) => a + ctx.measureText(h).width + gap + ctx.measureText(s.sep).width + gap, 0) || 1;
  }

  function draw(ctx: CanvasRenderingContext2D, t: number) {
    const s = st.current; const { W, H } = s; const u = Math.min(W, H) / 1080;
    paintBg(ctx, W, H, s.mode, s.bgColor);
    const bh = s.barH * u;
    const y = s.pos === "top" ? s.offset * u : s.pos === "middle" ? (H - bh) / 2 : H - bh - s.offset * u;
    ctx.globalAlpha = s.barOpacity; ctx.fillStyle = s.barColor; ctx.fillRect(0, y, W, bh);
    ctx.globalAlpha = 1; ctx.fillStyle = s.labelColor; ctx.fillRect(0, y, W, 4 * u);
    // label block
    ctx.font = `900 ${s.fontSize * 0.8 * u}px ${FONT}`;
    const logoS = s.showLogo && s.logo ? bh * 1.25 : 0;
    const labelW = (s.label ? ctx.measureText(s.label).width + 60 * u : 0) + (logoS ? logoS + 16 * u : 0);
    const sw = stripWidth(ctx);
    const gap = 60 * u;
    ctx.save(); ctx.beginPath(); ctx.rect(labelW, y, W - labelW, bh); ctx.clip();
    ctx.font = `800 ${s.fontSize * u}px ${FONT}`; ctx.textBaseline = "middle"; ctx.fillStyle = s.textColor;
    // the strip enters from the right edge, then repeats back-to-back forever
    const p0 = W - t * s.speed * u;
    const k0 = Math.max(0, Math.ceil((labelW - p0) / sw) - 1);
    const x0 = p0 + k0 * sw;
    for (let x = x0; x < W; x += sw) {
      let cx = x;
      for (const h of s.headlines) {
        positioned(ctx, s.moves.text, W, H, () => ctx.fillText(h, cx, y + bh / 2 + 2 * u)); cx += ctx.measureText(h).width + gap;
        ctx.fillStyle = s.labelColor; positioned(ctx, s.moves.text, W, H, () => ctx.fillText(s.sep, cx, y + bh / 2 + 2 * u)); ctx.fillStyle = s.textColor;
        cx += ctx.measureText(s.sep).width + gap;
      }
    }
    ctx.restore();
    if (labelW) {
      ctx.fillStyle = s.labelColor;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(labelW, y); ctx.lineTo(labelW - 24 * u, y + bh); ctx.lineTo(0, y + bh); ctx.fill();
      let lx = 20 * u;
      if (logoS && s.logo) { positioned(ctx, s.moves.logo, W, H, () => ctx.drawImage(s.logo!, lx, y + bh / 2 - logoS / 2, logoS, logoS)); lx += logoS + 12 * u; }
      ctx.font = `900 ${s.fontSize * 0.8 * u}px ${FONT}`; ctx.fillStyle = BRAND.white; ctx.textBaseline = "middle";
      positioned(ctx, s.moves.text, W, H, () => ctx.fillText(s.label, lx, y + bh / 2 + 2 * u));
    }
  }

  useEffect(() => {
    const c = canvasRef.current; if (!c) return;
    c.width = W; c.height = H;
    let raf = 0; const t0 = performance.now(); let frozen = 0;
    const loop = () => {
      if (ex.state.status !== "working") { if (playing) frozen = (performance.now() - t0) / 1000; draw(c.getContext("2d")!, frozen); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [W, H, playing, ex.state.status, fontsTick]);

  function fitLoop() {
    const c = canvasRef.current; if (!c) return;
    const u = Math.min(W, H) / 1080;
    const sw = stripWidth(c.getContext("2d")!);
    setDuration(Math.max(5, Math.ceil(((sw + W) / (speed * u)) * 10) / 10));
  }

  function exportVideo() {
    ex.run("Rendering ticker", async (signal, progress) => {
      const c = canvasRef.current!;
      const r = await recordCanvas({ canvas: c, duration, alpha: mode === "transparent", signal, onProgress: progress, draw: (t) => draw(c.getContext("2d")!, t) });
      return { blob: r.blob, filename: `${slug(label || "ticker")}-ticker-${mode}.${r.mime.ext}`, info: `${W}×${H} ${r.mime.label}` };
    });
  }

  return (
    <ToolShell
      busy={ex.state.status === "working"}
      title="Scrolling Headline Ticker"
      subtitle="Continuous right-to-left news crawl for broadcasts and streams"
      controls={
        <>
          {move.controls}
          <Section title="Headlines">
            <Field label="Headlines (one per line)"><textarea className={inputCls} rows={6} value={text} onChange={(e) => setText(e.target.value)} aria-label="Headlines" /></Field>
            <Field label="Label"><TextIn value={label} onChange={setLabel} aria-label="Ticker label" /></Field>
            <Field label="Separator"><TextIn value={sep} onChange={setSep} aria-label="Separator" /></Field>
            <label className="flex items-center gap-2 text-sm font-medium text-foreground"><input type="checkbox" checked={showLogo} onChange={(e) => setShowLogo(e.target.checked)} className="accent-primary" /> Show logo</label>
          </Section>
          <Section title="Motion & layout">
            <Range label="Speed" value={speed} onChange={setSpeed} min={30} max={600} step={10} unit=" px/s" />
            <Range label="Text size" value={fontSize} onChange={setFontSize} min={20} max={90} />
            <Range label="Bar height" value={barH} onChange={setBarH} min={40} max={180} />
            <Field label="Position"><Select label="Position" value={pos} onChange={setPos} options={[["bottom", "Bottom"], ["top", "Top"], ["middle", "Middle"]]} /></Field>
            {pos !== "middle" && <Range label="Edge margin" value={offset} onChange={setOffset} min={0} max={300} />}
          </Section>
          <Section title="Colours">
            <ColorIn label="Text" value={textColor} onChange={setTextColor} />
            <ColorIn label="Bar" value={barColor} onChange={setBarColor} />
            <ColorIn label="Label & accent" value={labelColor} onChange={setLabelColor} />
            <Range label="Bar opacity" value={barOpacity} onChange={setBarOpacity} min={0} max={1} step={0.05} />
          </Section>
          <Section title="Output">
            <BgControls mode={mode} setMode={setMode} color={bgColor} setColor={setBgColor} />
            <Field label="Resolution"><Select label="Resolution" value={res} onChange={setRes} options={Object.entries(RES).map(([k, v]) => [k as Res, v[2]])} /></Field>
            <Field label="Duration in seconds" hint="No 20-second cap. Choose the complete length needed for your video."><input type="number" className={inputCls} aria-label="Ticker duration seconds" min={1} step={0.5} value={duration} onChange={e => setDuration(Math.max(1, Number(e.target.value) || 1))} /></Field>
            <Range label="Duration" value={duration} onChange={setDuration} min={1} max={Math.max(120, duration)} step={0.5} unit="s" />
            <Button variant="outline" size="sm" onClick={fitLoop}><Repeat className="size-4" /> Fit to show every headline</Button>
          </Section>
        </>
      }
      preview={
        <>
          <CanvasStage {...(ex.state.status === "working" ? {} : move.stage)} canvasRef={canvasRef} ratio={W / H} checker={mode === "transparent"} />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setPlaying(!playing)}>{playing ? <Pause className="size-4" /> : <Play className="size-4" />} {playing ? "Pause" : "Play"}</Button>
            <Button onClick={exportVideo} disabled={ex.state.status === "working" || !headlines.length}><Film className="size-4" /> Export video ({duration}s)</Button>
          </div>
          <ExportStatus x={ex} />
        </>
      }
    />
  );
}
