import { useEffect, useRef, useState } from "react";
import { Film, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BRAND, FONT, drawImageBox, fmtTime, roundRect, slug, wrapLines } from "@/lib/media/brand";
import { makeMediaEl, recordCanvas } from "@/lib/media/recorder";
import { CanvasStage, ColorIn, ExportStatus, Field, FilePick, Range, Section, Select, TextIn, ToolShell, useExport, useImage, useObjectUrl } from "./ui";
import { segmentLength } from "@/lib/media/export-settings";
import { useBrandReady } from "./useBrandReady";
import { usePreviewAudio } from "./usePreviewAudio";

type Fmt = "square" | "portrait" | "story" | "landscape";
const FMT: Record<Fmt, [number, number, string]> = {
  square: [1080, 1080, "Square 1:1"], portrait: [1080, 1350, "Portrait 4:5"], story: [1080, 1920, "Story 9:16"], landscape: [1280, 720, "Landscape 16:9 (720p)"],
};
type Wave = "bars" | "line" | "circle";

export function AudiogramTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { logo, fontsTick } = useBrandReady();
  const [audio, setAudio] = useState<File | null>(null);
  const audioUrl = useObjectUrl(audio);
  const [cover, setCover] = useState<File | null>(null);
  const coverImg = useImage(useObjectUrl(cover));
  const [title, setTitle] = useState("Song Title");
  const [artist, setArtist] = useState("Artist Name");
  const [caption, setCaption] = useState("Out now on all platforms");
  const [fmt, setFmt] = useState<Fmt>("square");
  const [wave, setWave] = useState<Wave>("bars");
  const [waveColor, setWaveColor] = useState<string>(BRAND.red);
  const [bg, setBg] = useState<string>(BRAND.navy);
  const [start, setStart] = useState(0);
  const [length, setLength] = useState<number | null>(null);
  const pa = usePreviewAudio(audioUrl, start, length ?? Infinity);
  const ex = useExport();
  const [W, H] = FMT[fmt];

  const maxLen = pa.duration ? Math.max(1, pa.duration - start) : 60;
  const segLen = segmentLength(pa.duration, start, length);
  useEffect(() => { setStart(0); setLength(null); }, [audioUrl]);

  const stateRef = useRef({ title, artist, caption, wave, waveColor, bg, coverImg, logo, W, H, segLen });
  stateRef.current = { title, artist, caption, wave, waveColor, bg, coverImg, logo, W, H, segLen };

  function draw(ctx: CanvasRenderingContext2D, t: number, an: AnalyserNode | null) {
    const s = stateRef.current;
    const { W, H } = s;
    const u = Math.min(W, H) / 1080;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, s.bg); g.addColorStop(1, BRAND.navyDeep);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (s.coverImg) { ctx.globalAlpha = 0.18; drawImageBox(ctx, s.coverImg, s.coverImg.naturalWidth, s.coverImg.naturalHeight, 0, 0, W, H); ctx.globalAlpha = 1; }
    const landscape = W > H;
    const cs = (landscape ? 440 : 560) * u;
    const cx = landscape ? 90 * u : (W - cs) / 2;
    const cy = landscape ? (H - cs) / 2 : 150 * u;
    // cover
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 40 * u;
    roundRect(ctx, cx, cy, cs, cs, 24 * u); ctx.fillStyle = BRAND.white; ctx.fill();
    ctx.restore();
    ctx.save(); roundRect(ctx, cx, cy, cs, cs, 24 * u); ctx.clip();
    if (s.coverImg) drawImageBox(ctx, s.coverImg, s.coverImg.naturalWidth, s.coverImg.naturalHeight, cx, cy, cs, cs);
    else if (s.logo) ctx.drawImage(s.logo, cx + cs * 0.06, cy + cs * 0.06, cs * 0.88, cs * 0.88);
    ctx.restore();
    // text
    const tx = landscape ? cx + cs + 70 * u : W / 2;
    const maxW = landscape ? W - tx - 70 * u : W - 140 * u;
    let ty = landscape ? cy + 20 * u : cy + cs + 60 * u;
    ctx.textAlign = landscape ? "left" : "center"; ctx.textBaseline = "top";
    ctx.fillStyle = BRAND.white; ctx.font = `900 ${72 * u}px ${FONT}`;
    for (const l of wrapLines(ctx, s.title, maxW).slice(0, 2)) { ctx.fillText(l, tx, ty); ty += 80 * u; }
    ctx.font = `italic 800 ${42 * u}px ${FONT}`; ctx.fillStyle = s.waveColor;
    ctx.fillText(s.artist, tx, ty + 4 * u); ty += 64 * u;
    // waveform
    const wx = landscape ? tx : 90 * u;
    const ww = landscape ? maxW : W - 180 * u;
    const wh = 150 * u;
    const wy = ty + 30 * u;
    const freq = new Uint8Array(1024), time = new Uint8Array(2048);
    if (an) { an.getByteFrequencyData(freq); an.getByteTimeDomainData(time); } else { time.fill(128); }
    ctx.fillStyle = s.waveColor; ctx.strokeStyle = s.waveColor;
    if (s.wave === "bars") {
      const n = 48, bw = ww / n;
      for (let i = 0; i < n; i++) {
        const v = (freq[Math.floor(Math.pow(i / n, 1.6) * 400) + 2] ?? 0) / 255;
        const h = Math.max(8 * u, v * wh);
        roundRect(ctx, wx + i * bw + bw * 0.18, wy + (wh - h) / 2, bw * 0.64, h, bw * 0.3); ctx.fill();
      }
    } else if (s.wave === "line") {
      ctx.lineWidth = 6 * u; ctx.lineJoin = "round"; ctx.beginPath();
      for (let i = 0; i < 256; i++) {
        const v = ((time[i * 8] ?? 128) - 128) / 128;
        const x = wx + (i / 255) * ww, y = wy + wh / 2 + v * wh * 0.9;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.stroke();
    } else {
      const r = wh * 0.45, ccx = wx + ww / 2, ccy = wy + wh / 2, n = 90;
      ctx.lineWidth = 5 * u; ctx.lineCap = "round";
      for (let i = 0; i < n; i++) {
        const v = (freq[Math.floor((i / n) * 300) + 2] ?? 0) / 255;
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        const len = 6 * u + v * wh * 0.55;
        ctx.beginPath(); ctx.moveTo(ccx + Math.cos(a) * r, ccy + Math.sin(a) * r);
        ctx.lineTo(ccx + Math.cos(a) * (r + len), ccy + Math.sin(a) * (r + len)); ctx.stroke();
      }
      if (s.logo) ctx.drawImage(s.logo, ccx - r * 0.9, ccy - r * 0.9, r * 1.8, r * 1.8);
    }
    // progress bar
    const py = wy + wh + 40 * u;
    ctx.fillStyle = "rgba(255,255,255,0.2)"; roundRect(ctx, wx, py, ww, 8 * u, 4 * u); ctx.fill();
    ctx.fillStyle = BRAND.white; roundRect(ctx, wx, py, ww * Math.min(1, t / s.segLen), 8 * u, 4 * u); ctx.fill();
    ctx.font = `600 ${24 * u}px ${FONT}`; ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.textAlign = "left"; ctx.fillText(fmtTime(t), wx, py + 20 * u);
    ctx.textAlign = "right"; ctx.fillText(fmtTime(s.segLen), wx + ww, py + 20 * u);
    // caption + brand
    ctx.textAlign = landscape ? "left" : "center";
    ctx.font = `600 ${30 * u}px ${FONT}`; ctx.fillStyle = BRAND.white;
    ctx.fillText(s.caption, landscape ? tx : W / 2, py + 70 * u);
    if (s.logo) ctx.drawImage(s.logo, W - 130 * u, H - 130 * u, 100 * u, 100 * u);
    ctx.textAlign = "left"; ctx.font = `800 ${22 * u}px ${FONT}`; ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.fillText(BRAND.name, 36 * u, H - 60 * u);
  }

  useEffect(() => {
    const c = canvasRef.current; if (!c) return;
    c.width = W; c.height = H;
    let raf = 0;
    const loop = () => {
      if (ex.state.status !== "working") draw(c.getContext("2d")!, pa.time(), pa.playing ? pa.analyserRef.current : null);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [W, H, pa.playing, ex.state.status, fontsTick]);

  function exportVideo() {
    if (!audioUrl) return;
    pa.stop();
    ex.run("Rendering audiogram", async (signal, progress) => {
      const c = canvasRef.current!;
      const el = makeMediaEl("audio", audioUrl);
      const r = await recordCanvas({
        canvas: c, duration: segLen, signal, onProgress: progress,
        audio: [{ el, start, clock: true }],
        draw: (t, an) => draw(c.getContext("2d")!, t, an),
      });
      return { blob: r.blob, filename: `${slug(title)}-audiogram.${r.mime.ext}`, info: `${W}×${H} ${r.mime.label}` };
    });
  }

  return (
    <ToolShell
      busy={ex.state.status === "working"}
      title="Audiogram Generator"
      subtitle="Turn a song into an animated, branded waveform video"
      controls={
        <>
          <Section title="Media">
            <FilePick label="Audio file" accept="audio/*" file={audio} onFile={setAudio} />
            <FilePick label="Cover art (optional)" accept="image/*" file={cover} onFile={setCover} />
          </Section>
          <Section title="Clip">
            <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" className="accent-primary" checked={length === null} onChange={e => { setStart(0); setLength(e.target.checked ? null : pa.duration); }} /> Full song</label>
            <p className="text-xs text-muted-foreground">{length === null ? "The complete song is selected, not a short preview." : "Custom excerpt selected. Choose Full song to restore the complete file."}</p>
            <Range label="Start at" value={start} onChange={setStart} min={0} max={Math.max(0, (pa.duration || 60) - 1)} step={0.5} unit="s" />
            <Range label="Length" value={segLen} onChange={setLength} min={Math.min(0.2, maxLen)} max={maxLen} step={0.5} unit="s" />
          </Section>
          <Section title="Song details">
            <Field label="Title"><TextIn value={title} onChange={setTitle} aria-label="Song title" /></Field>
            <Field label="Artist"><TextIn value={artist} onChange={setArtist} aria-label="Artist" /></Field>
            <Field label="Caption"><TextIn value={caption} onChange={setCaption} aria-label="Caption" /></Field>
          </Section>
          <Section title="Style">
            <Field label="Format"><Select label="Format" value={fmt} onChange={setFmt} options={Object.entries(FMT).map(([k, v]) => [k as Fmt, v[2]])} /></Field>
            <Field label="Waveform"><Select label="Waveform" value={wave} onChange={setWave} options={[["bars", "Bars"], ["line", "Line"], ["circle", "Circle"]]} /></Field>
            <ColorIn label="Waveform colour" value={waveColor} onChange={setWaveColor} />
            <ColorIn label="Background" value={bg} onChange={setBg} />
          </Section>
        </>
      }
      preview={
        <>
          <CanvasStage canvasRef={canvasRef} ratio={W / H} />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={pa.toggle} disabled={!audioUrl || !pa.duration || ex.state.status === "working"}>{pa.playing ? <Pause className="size-4" /> : <Play className="size-4" />} {pa.playing ? "Pause" : "Preview"}</Button>
            <Button onClick={exportVideo} disabled={!audioUrl || !pa.duration || ex.state.status === "working"}><Film className="size-4" /> Export video ({fmtTime(segLen)})</Button>
          </div>
          {!audioUrl && <p className="text-sm text-muted-foreground">Upload an audio file to preview and export.</p>}
          {pa.error && <p role="alert" className="text-sm text-destructive">{pa.error}</p>}
          <ExportStatus x={ex} />
        </>
      }
    />
  );
}
