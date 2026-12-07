import { useEffect, useRef, useState } from "react";
import { Film, Pause, Play, Plus, Square, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BRAND, FONT, cornerPos, drawImageBox, fmtTime, roundRect, slug, wrapLines, type Corner } from "@/lib/media/brand";
import { ASPECTS, clampTrim, fadeAt, outputSize, overlayState, type Aspect, type Overlay, type TextAnim } from "@/lib/media/editor";
import { drawTicker, type TickerSettings } from "@/lib/media/ticker";
import { sourceBitrate } from "@/lib/media/export-settings";
import { makeMediaEl, recordCanvas, type AudioSource } from "@/lib/media/recorder";
import { CanvasStage, ColorIn, ExportStatus, Field, FilePick, Range, Section, Select, ToolShell, inputCls, useExport, useObjectUrl } from "./ui";
import { useBrandReady } from "./useBrandReady";

type Fit = "cover" | "contain";
let nextId = 1;
const newOverlay = (start: number, end: number): Overlay => ({ id: String(nextId++), text: "Your text here", start, end, x: 0.5, y: 0.8, size: 64, color: "#FFFFFF", box: true, anim: "slide" });

export function EditorTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const musicRef = useRef<HTMLAudioElement>(null);
  const { logo, fontsTick } = useBrandReady();
  const [file, setFile] = useState<File | null>(null);
  const url = useObjectUrl(file);
  const [music, setMusic] = useState<File | null>(null);
  const musicUrl = useObjectUrl(music);
  const [meta, setMeta] = useState<{ d: number; w: number; h: number } | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [trimS, setTrimS] = useState(0);
  const [trimE, setTrimE] = useState(0);
  const [aspect, setAspect] = useState<Aspect>("original");
  const [short, setShort] = useState(0);
  const [quality, setQuality] = useState<"source" | "high" | "compact">("source");
  const [ticker, setTicker] = useState<TickerSettings>({ enabled: true, text: "", label: "HEADLINES", speed: 160, size: 44, position: "bottom", background: BRAND.navy, color: BRAND.white });
  const [fit, setFit] = useState<Fit>("cover");
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [overlays, setOverlays] = useState<Overlay[]>([]);
  const [showLogo, setShowLogo] = useState(true);
  const [logoCorner, setLogoCorner] = useState<Corner>("top-right");
  const [logoSize, setLogoSize] = useState(14);
  const [logoOpacity, setLogoOpacity] = useState(0.95);
  const [vol, setVol] = useState(1);
  const [musicVol, setMusicVol] = useState(0.5);
  const [musicOffset, setMusicOffset] = useState(0);
  const [fadeIn, setFadeIn] = useState(0.5);
  const [fadeOut, setFadeOut] = useState(0.8);
  const [playing, setPlaying] = useState(false);
  const [now, setNow] = useState(0);
  const ex = useExport();

  const trim = clampTrim(trimS, trimE, meta?.d ?? 0);
  const outputShort = short || Math.min(meta?.w ?? 1920, meta?.h ?? 1080);
  const { w: W, h: H } = outputSize(aspect, meta?.w ?? 1920, meta?.h ?? 1080, outputShort);

  useEffect(() => { setMeta(null); setLoadErr(null); setPlaying(false); setNow(0); }, [url]);

  function onMeta() {
    const v = videoRef.current!;
    if (!v.videoWidth) { setLoadErr("This file has no video picture this browser can decode. Try MP4 (H.264) or WebM."); return; }
    if (!Number.isFinite(v.duration) || v.duration <= 0) { setLoadErr("The video has no readable duration. Try an MP4 with complete duration information."); return; }
    setMeta({ d: v.duration, w: v.videoWidth, h: v.videoHeight });
    setTrimS(0); setTrimE(v.duration);
    setOverlays([]);
  }

  const st = useRef({ trim, W, H, fit, panX, panY, zoom, brightness, contrast, saturation, overlays, showLogo, logoCorner, logoSize, logoOpacity, fadeIn, fadeOut, logo, ticker });
  st.current = { trim, W, H, fit, panX, panY, zoom, brightness, contrast, saturation, overlays, showLogo, logoCorner, logoSize, logoOpacity, fadeIn, fadeOut, logo, ticker };

  function draw(ctx: CanvasRenderingContext2D, v: HTMLVideoElement, t: number) {
    const s = st.current; const { W, H } = s; const u = Math.min(W, H) / 1080;
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
    const filter = `brightness(${s.brightness}%) contrast(${s.contrast}%) saturate(${s.saturation}%)`;
    if (v.readyState >= 2) {
      if (s.fit === "contain") {
        ctx.filter = `${filter} blur(${Math.round(30 * u)}px)`; ctx.globalAlpha = 0.6;
        drawImageBox(ctx, v, v.videoWidth, v.videoHeight, 0, 0, W, H, "cover");
        ctx.globalAlpha = 1;
      }
      ctx.filter = filter;
      drawImageBox(ctx, v, v.videoWidth, v.videoHeight, 0, 0, W, H, s.fit, s.panX, s.panY, s.zoom);
      ctx.filter = "none";
    }
    for (const o of s.overlays) {
      const a = overlayState(o, t); if (!a || !a.text) continue;
      ctx.save();
      const fs = o.size * u; ctx.font = `900 ${fs}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const lines = wrapLines(ctx, a.text, W * 0.88);
      const lh = fs * 1.15;
      const cx = o.x * W, cy = o.y * H + a.dy * u;
      ctx.globalAlpha = a.alpha;
      ctx.translate(cx, cy); ctx.scale(a.scale, a.scale);
      const fullW = Math.max(...wrapLines(ctx, o.text, W * 0.88).map((l) => ctx.measureText(l).width));
      const bh = lines.length * lh;
      if (o.box) { ctx.fillStyle = BRAND.navy; roundRect(ctx, -fullW / 2 - 28 * u, -bh / 2 - 14 * u, fullW + 56 * u, bh + 28 * u, 12 * u); ctx.fill(); ctx.fillStyle = BRAND.red; ctx.fillRect(-fullW / 2 - 28 * u, bh / 2 + 6 * u, fullW + 56 * u, 8 * u); }
      else { ctx.shadowColor = "rgba(0,0,0,0.7)"; ctx.shadowBlur = 14 * u; }
      ctx.fillStyle = o.color;
      lines.forEach((l, i) => {
        const lw = ctx.measureText(l).width;
        ctx.textAlign = "left";
        ctx.fillText(l, -(o.anim === "typewriter" ? fullW : lw) / 2, -bh / 2 + lh * (i + 0.5));
      });
      ctx.restore();
    }
    if (s.showLogo && s.logo) {
      const ls = (s.logoSize / 100) * Math.min(W, H);
      const p = cornerPos(s.logoCorner, W, H, ls, 30 * u);
      ctx.globalAlpha = s.logoOpacity; ctx.drawImage(s.logo, p.x, p.y, ls, ls); ctx.globalAlpha = 1;
    }
    drawTicker(ctx, W, H, t, s.ticker);
    const f = fadeAt(t, s.trim.length, s.fadeIn, s.fadeOut);
    if (f < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - f})`; ctx.fillRect(0, 0, W, H); }
  }

  // preview loop
  useEffect(() => {
    const c = canvasRef.current, v = videoRef.current; if (!c || !v) return;
    c.width = W; c.height = H;
    let raf = 0;
    const loop = () => {
      if (ex.state.status !== "working" && meta) {
        const s = st.current;
        const t = v.currentTime - s.trim.start;
        if (!v.paused && v.currentTime >= s.trim.end) { v.pause(); musicRef.current?.pause(); setPlaying(false); }
        const f = fadeAt(Math.max(0, t), s.trim.length, s.fadeIn, s.fadeOut);
        v.volume = Math.min(1, vol * f);
        if (musicRef.current) musicRef.current.volume = Math.min(1, musicVol * f);
        draw(c.getContext("2d")!, v, Math.max(0, t));
        setNow(Math.max(0, t));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [W, H, meta, ex.state.status, fontsTick, vol, musicVol]);

  // redraw paused frame when seeking
  async function seek(rel: number) {
    const v = videoRef.current; if (!v) return;
    v.currentTime = trim.start + Math.max(0, Math.min(rel, trim.length));
    if (musicRef.current) musicRef.current.currentTime = musicOffset + rel;
  }
  async function togglePlay() {
    const v = videoRef.current; if (!v || !meta) return;
    if (playing) { v.pause(); musicRef.current?.pause(); setPlaying(false); return; }
    if (v.currentTime < trim.start || v.currentTime >= trim.end - 0.05) v.currentTime = trim.start;
    const m = musicRef.current;
    if (m && musicUrl) { m.currentTime = musicOffset + (v.currentTime - trim.start); }
    try { await Promise.all([v.play(), m && musicUrl ? m.play() : Promise.resolve()]); setPlaying(true); } catch { setPlaying(false); }
  }
  function stopPlay() { const v = videoRef.current; if (!v) return; v.pause(); musicRef.current?.pause(); v.currentTime = trim.start; setPlaying(false); }

  useEffect(() => { const v = videoRef.current; if (v && meta && !playing) v.currentTime = trim.start; }, [trim.start]); // eslint-disable-line react-hooks/exhaustive-deps

  function upd(id: string, patch: Partial<Overlay>) { setOverlays((os) => os.map((o) => (o.id === id ? { ...o, ...patch } : o))); }

  function exportVideo() {
    if (!url || !meta) return;
    stopPlay();
    const len = trim.length;
    ex.run("Rendering video", async (signal, progress) => {
      const c = canvasRef.current!;
      const v = makeMediaEl("video", url) as HTMLVideoElement;
      const sources: AudioSource[] = [{ el: v, start: trim.start, gain: vol, clock: true, envelope: (t: number) => fadeAt(t, len, fadeIn, fadeOut) }];
      if (musicUrl) sources.push({ el: makeMediaEl("audio", musicUrl), start: musicOffset, gain: musicVol, clock: false, envelope: (t: number) => fadeAt(t, len, fadeIn, fadeOut) });
      const r = await recordCanvas({
        canvas: c, duration: len, signal, onProgress: progress, audio: sources,
        bitrate: quality === "source" ? sourceBitrate(file?.size ?? 0, meta.d) : quality === "high" ? 20_000_000 : 6_000_000,
        draw: (t) => draw(c.getContext("2d")!, v, t),
      });
      v.removeAttribute("src"); v.load();
      return { blob: r.blob, filename: `${slug(file?.name.replace(/\.[^.]+$/, "") ?? "video")}-edit.${r.mime.ext}`, info: `${W}×${H} · ${fmtTime(len)} · ${r.mime.label}` };
    });
  }

  const busy = ex.state.status === "working";
  const dur = meta?.d ?? 0;

  return (
    <ToolShell
      busy={busy}
      title="Mini Video Editor"
      subtitle="Full-length editing · Original-size output · Built-in headline ticker"
      controls={
        <>
          <Section title="Media">
            <FilePick label="Video file" accept="video/*" file={file} onFile={setFile} />
            <FilePick label="Background music (optional)" accept="audio/*" file={music} onFile={setMusic} />
            {loadErr && <p className="text-xs text-destructive">{loadErr}</p>}
            <p className="text-xs text-muted-foreground">Large files stay on your device. There is no upload-size or 30-second limit; available memory and browser support determine capacity.</p>
            {meta && <p className="text-xs text-muted-foreground">Source: {meta.w}×{meta.h} · {fmtTime(meta.d)}</p>}
          </Section>
          {meta && (
            <>
              <Section title="Trim">
                <Button size="sm" variant="secondary" onClick={() => { setTrimS(0); setTrimE(dur); }}>Use full video</Button>
                <Range label="Start" value={trim.start} onChange={setTrimS} min={0} max={dur} step={0.01} unit="s" />
                <Range label="End" value={trim.end} onChange={setTrimE} min={0} max={dur} step={0.01} unit="s" />
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Start (s)"><input type="number" step={0.01} min={0} max={dur} className={inputCls} value={trim.start.toFixed(2)} onChange={(e) => setTrimS(Number(e.target.value))} aria-label="Start seconds" /></Field>
                  <Field label="End (s)"><input type="number" step={0.01} min={0} max={dur} className={inputCls} value={trim.end.toFixed(2)} onChange={(e) => setTrimE(Number(e.target.value))} aria-label="End seconds" /></Field>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => setTrimS(videoRef.current?.currentTime ?? 0)}>Set start here</Button>
                  <Button size="sm" variant="outline" onClick={() => setTrimE(videoRef.current?.currentTime ?? dur)}>Set end here</Button>
                </div>
                <p className="text-xs text-muted-foreground">Clip length: {fmtTime(trim.length)}</p>
              </Section>
              <Section title="Frame & crop">
                <Field label="Aspect ratio"><Select label="Aspect ratio" value={aspect} onChange={setAspect} options={ASPECTS} /></Field>
                <Field label="Resolution"><Select label="Resolution" value={String(short)} onChange={(v) => setShort(Number(v))} options={[["0", "Keep source resolution"], ["480", "480p (smaller)"], ["720", "720p HD"], ["1080", "1080p Full HD"], ["2160", "2160p 4K (memory intensive)"]]} /></Field>
                <Field label="Export quality"><Select label="Export quality" value={quality} onChange={setQuality} options={[["source", "Match estimated source bitrate"], ["high", "High quality · 20 Mbps"], ["compact", "Smaller file · 6 Mbps"]]} /></Field>
                <p className="text-xs text-muted-foreground">Editing creates a new encoded file, not an identical copy. Size may change. Source frame rate and lossless quality are not guaranteed; exports use 30 fps.</p>
                <Field label="Fit"><Select label="Fit" value={fit} onChange={setFit} options={[["cover", "Crop to fill"], ["contain", "Fit (blurred borders)"]]} /></Field>
                <Range label="Zoom" value={zoom} onChange={setZoom} min={1} max={3} step={0.05} unit="×" />
                <Range label="Pan left / right" value={panX} onChange={setPanX} min={-1} max={1} step={0.05} />
                <Range label="Pan up / down" value={panY} onChange={setPanY} min={-1} max={1} step={0.05} />
              </Section>
              <Section title="Colour">
                <Range label="Brightness" value={brightness} onChange={setBrightness} min={50} max={150} unit="%" />
                <Range label="Contrast" value={contrast} onChange={setContrast} min={50} max={150} unit="%" />
                <Range label="Saturation" value={saturation} onChange={setSaturation} min={0} max={200} unit="%" />
              </Section>
              <Section title="Text overlays">
                {overlays.map((o, i) => (
                  <div key={o.id} className="space-y-2 rounded-lg border border-border p-3">
                    <div className="flex items-center justify-between"><span className="text-xs font-bold text-muted-foreground">TEXT {i + 1}</span>
                      <button aria-label={`Delete text ${i + 1}`} onClick={() => setOverlays((os) => os.filter((x) => x.id !== o.id))} className="text-muted-foreground hover:text-destructive"><Trash2 className="size-4" /></button></div>
                    <textarea className={inputCls} rows={2} value={o.text} onChange={(e) => upd(o.id, { text: e.target.value })} aria-label={`Text ${i + 1}`} />
                    <Field label="Animation"><Select label="Animation" value={o.anim} onChange={(v: TextAnim) => upd(o.id, { anim: v })} options={[["slide", "Slide up"], ["fade", "Fade"], ["pop", "Pop"], ["typewriter", "Typewriter"], ["none", "None"]]} /></Field>
                    <Range label="Appears at" value={o.start} onChange={(v) => upd(o.id, { start: Math.min(v, o.end - 0.2) })} min={0} max={trim.length} step={0.1} unit="s" />
                    <Range label="Disappears at" value={o.end} onChange={(v) => upd(o.id, { end: Math.max(v, o.start + 0.2) })} min={0} max={trim.length} step={0.1} unit="s" />
                    <Range label="Horizontal" value={o.x} onChange={(v) => upd(o.id, { x: v })} min={0.05} max={0.95} step={0.01} />
                    <Range label="Vertical" value={o.y} onChange={(v) => upd(o.id, { y: v })} min={0.05} max={0.95} step={0.01} />
                    <Range label="Size" value={o.size} onChange={(v) => upd(o.id, { size: v })} min={20} max={160} />
                    <ColorIn label="Colour" value={o.color} onChange={(v) => upd(o.id, { color: v })} />
                    <label className="flex items-center gap-2 text-sm text-foreground"><input type="checkbox" className="accent-primary" checked={o.box} onChange={(e) => upd(o.id, { box: e.target.checked })} /> Branded box</label>
                  </div>
                ))}
                <Button size="sm" variant="outline" onClick={() => setOverlays((os) => [...os, newOverlay(now, Math.min(trim.length, now + 3))])}><Plus className="size-4" /> Add text at playhead</Button>
              </Section>
              <Section title="Scrolling headline ticker">
                <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" className="accent-primary" checked={ticker.enabled} onChange={e => setTicker(s => ({ ...s, enabled: e.target.checked }))} /> Include ticker in video</label>
                <p className="text-xs text-muted-foreground">Enter your headlines. They scroll automatically throughout the entire selected video, with no separate export.</p>
                {ticker.enabled && <>
                  <Field label="Headlines (one per line)"><textarea className={inputCls} rows={4} aria-label="Editor headlines" placeholder="Enter your real headlines" value={ticker.text} onChange={e => setTicker(s => ({ ...s, text: e.target.value }))} /></Field>
                  <Field label="Ticker label"><input className={inputCls} aria-label="Editor ticker label" value={ticker.label} onChange={e => setTicker(s => ({ ...s, label: e.target.value }))} /></Field>
                  <Range label="Ticker speed" value={ticker.speed} min={30} max={600} step={10} unit=" px/s" onChange={speed => setTicker(s => ({ ...s, speed }))} />
                  <Range label="Ticker text size" value={ticker.size} min={20} max={90} onChange={size => setTicker(s => ({ ...s, size }))} />
                  <Field label="Ticker position"><Select label="Ticker position" value={ticker.position} onChange={position => setTicker(s => ({ ...s, position }))} options={[["bottom", "Bottom"], ["top", "Top"]]} /></Field>
                  <ColorIn label="Ticker bar" value={ticker.background} onChange={background => setTicker(s => ({ ...s, background }))} />
                  <ColorIn label="Ticker text" value={ticker.color} onChange={color => setTicker(s => ({ ...s, color }))} />
                </>}
              </Section>
              <Section title="Logo">
                <label className="flex items-center gap-2 text-sm font-medium text-foreground"><input type="checkbox" className="accent-primary" checked={showLogo} onChange={(e) => setShowLogo(e.target.checked)} /> Show logo</label>
                {showLogo && <>
                  <Field label="Corner"><Select label="Logo corner" value={logoCorner} onChange={setLogoCorner} options={[["top-right", "Top right"], ["top-left", "Top left"], ["bottom-right", "Bottom right"], ["bottom-left", "Bottom left"]]} /></Field>
                  <Range label="Logo size" value={logoSize} onChange={setLogoSize} min={5} max={35} unit="%" />
                  <Range label="Logo opacity" value={logoOpacity} onChange={setLogoOpacity} min={0.1} max={1} step={0.05} />
                </>}
              </Section>
              <Section title="Audio">
                <Range label="Original sound" value={vol} onChange={setVol} min={0} max={1} step={0.05} />
                {music && <>
                  <Range label="Music volume" value={musicVol} onChange={setMusicVol} min={0} max={1} step={0.05} />
                  <Range label="Music starts from" value={musicOffset} onChange={setMusicOffset} min={0} max={Math.max(0, musicRef.current?.duration || 300)} step={0.5} unit="s" />
                </>}
              </Section>
              <Section title="Transitions">
                <Range label="Fade in from black" value={fadeIn} onChange={setFadeIn} min={0} max={3} step={0.1} unit="s" />
                <Range label="Fade out to black" value={fadeOut} onChange={setFadeOut} min={0} max={3} step={0.1} unit="s" />
              </Section>
            </>
          )}
        </>
      }
      preview={
        <>
          <video ref={videoRef} src={url ?? undefined} muted={false} className="pointer-events-none fixed left-0 top-0 size-px opacity-0" playsInline preload="auto" onLoadedMetadata={onMeta} onError={() => url && setLoadErr("This video format can't be played in this browser. Try MP4 (H.264) or WebM.")} onEnded={() => setPlaying(false)} />
          <audio ref={musicRef} src={musicUrl ?? undefined} preload="auto" className="hidden" />
          {meta ? <CanvasStage canvasRef={canvasRef} ratio={W / H} /> : (
            <div className="flex aspect-video items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted p-6 text-center">
              <canvas ref={canvasRef} className="hidden" />
              <div><Film className="mx-auto mb-2 size-10 text-muted-foreground" /><p className="font-semibold text-foreground">Upload a video to start editing</p><p className="text-sm text-muted-foreground">MP4, WebM or MOV (H.264). Files stay on your device.</p></div>
            </div>
          )}
          {meta && (
            <div className="space-y-2 rounded-xl border border-border bg-card p-3">
              <input type="range" aria-label="Playhead" className="w-full accent-primary" min={0} max={trim.length} step={0.01} value={Math.min(now, trim.length)} onChange={(e) => seek(Number(e.target.value))} disabled={busy} />
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" onClick={togglePlay} disabled={busy}>{playing ? <Pause className="size-4" /> : <Play className="size-4" />} {playing ? "Pause" : "Play"}</Button>
                <Button variant="outline" size="sm" onClick={stopPlay} disabled={busy}><Square className="size-4" /> Stop</Button>
                <span className="text-sm tabular-nums text-muted-foreground">{fmtTime(now)} / {fmtTime(trim.length)}</span>
                <span className="ml-auto text-xs text-muted-foreground">Output {W}×{H} · Full clip {fmtTime(trim.length)}</span>
                <Button onClick={exportVideo} disabled={busy}><Film className="size-4" /> Export {fmtTime(trim.length)}</Button>
              </div>
            </div>
          )}
          <ExportStatus x={ex} />
        </>
      }
    />
  );
}
