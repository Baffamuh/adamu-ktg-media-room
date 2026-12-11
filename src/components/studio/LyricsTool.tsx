import { useMoveControls } from "./MoveControls";
import { applyPosition, positioned } from "@/lib/media/position";
import { useEffect, useRef, useState } from "react";
import { Film, Hand, Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BRAND, FONT, clamp01, drawImageBox, easeOut, fmtTime, slug, wrapLines } from "@/lib/media/brand";
import { activeLine, parseLyrics, toLrc, type LyricLine } from "@/lib/media/lyrics";
import { makeMediaEl, prepareMedia, recordCanvas } from "@/lib/media/recorder";
import { CanvasStage, ColorIn, ExportStatus, Field, FilePick, Range, Section, Select, TextIn, ToolShell, inputCls, useExport, useImage, useObjectUrl } from "./ui";
import { segmentLength } from "@/lib/media/export-settings";
import { useBrandReady } from "./useBrandReady";
import { usePreviewAudio } from "./usePreviewAudio";
import { useLyricVideo } from "./useLyricVideo";
import { backgroundTime, drawHeartGlow, lyricProgress } from "@/lib/media/song-styles";

type Fmt = "landscape" | "story" | "square";
const FMT: Record<Fmt, [number, number, string]> = { landscape: [1280, 720, "Landscape 16:9"], story: [1080, 1920, "Story 9:16"], square: [1080, 1080, "Square 1:1"] };
type Anim = "fade" | "slide" | "karaoke" | "zoom";

const SAMPLE = "[00:00.50] Create, produce, inspire\n[00:04.00] Every beat tells our story\n[00:08.00] From Kano to the world\n[00:12.00] This is ADAMU KTG";

export function LyricsTool() {
  const move = useMoveControls();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { logo, fontsTick } = useBrandReady();
  const [audio, setAudio] = useState<File | null>(null);
  const audioUrl = useObjectUrl(audio);
  const [bgFile, setBgFile] = useState<File | null>(null);
  const bgImg = useImage(useObjectUrl(bgFile));
  const [text, setText] = useState(SAMPLE);
  const [lines, setLines] = useState<LyricLine[]>(() => parseLyrics(SAMPLE));
  const [title, setTitle] = useState("Song Title — Artist");
  const [fmt, setFmt] = useState<Fmt>("story");
  const [look, setLook] = useState<"cinematic" | "studio">("cinematic");
  const [position, setPosition] = useState(72);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const videoUrl = useObjectUrl(videoFile);
  const [darkening, setDarkening] = useState(0.45);
  const [anim, setAnim] = useState<Anim>("karaoke");
  const [hl, setHl] = useState<string>(BRAND.red);
  const [bg, setBg] = useState<string>(BRAND.navy);
  const [size, setSize] = useState(42);
  const [start, setStart] = useState(0);
  const [length, setLength] = useState<number | null>(null);
  const [tapIdx, setTapIdx] = useState<number | null>(null);
  const pa = usePreviewAudio(audioUrl, start, length ?? Infinity);
  const ex = useExport();
  const bv = useLyricVideo(videoUrl, pa.playing, () => pa.time() + start);
  const [W, H] = FMT[fmt];
  const maxLen = pa.duration ? Math.max(1, pa.duration - start) : 60;
  const segLen = segmentLength(pa.duration, start, length);
  useEffect(() => { setStart(0); setLength(null); }, [audioUrl]);

  useEffect(() => { setLines(parseLyrics(text)); }, [text]);

  const st = useRef({ moves: move.positions, lines, title, anim, hl, bg, size, bgImg, logo, W, H, start, look, position, darkening });
  st.current = { moves: move.positions, lines, title, anim, hl, bg, size, bgImg, logo, W, H, start, look, position, darkening };

  function draw(ctx: CanvasRenderingContext2D, rel: number, video: HTMLVideoElement | null = bv.ref.current) {
    const s = st.current; const { W, H } = s; const u = Math.min(W, H) / 720;
    const t = rel + s.start;
    ctx.fillStyle = s.look === "cinematic" ? BRAND.navyDeep : s.bg; ctx.fillRect(0, 0, W, H);
    if (video && video.readyState >= 2) {
      positioned(ctx, s.moves.image, W, H, () => drawImageBox(ctx, video, video.videoWidth, video.videoHeight, 0, 0, W, H));
      ctx.fillStyle = `rgba(0,0,0,${s.darkening})`; ctx.fillRect(0, 0, W, H);
    } else if (s.bgImg) { positioned(ctx, s.moves.image, W, H, () => drawImageBox(ctx, s.bgImg!, s.bgImg!.naturalWidth, s.bgImg!.naturalHeight, 0, 0, W, H)); ctx.fillStyle = `rgba(0,0,0,${s.darkening})`; ctx.fillRect(0, 0, W, H); }
    else if (s.look === "cinematic") {
      drawHeartGlow(ctx, W, H, s.hl, t);
      const shade = ctx.createLinearGradient(0, H * 0.35, 0, H);
      shade.addColorStop(0, "transparent"); shade.addColorStop(1, "rgba(0,0,0,0.85)");
      ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);
    } else {
      const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.7);
      g.addColorStop(0, s.bg); g.addColorStop(1, BRAND.navyDeep); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = s.hl; ctx.globalAlpha = 0.15; ctx.lineWidth = 3 * u;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(W / 2, H / 2, (120 + i * 90 + (t * 30) % 90) * u, 0, Math.PI * 2); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = s.hl; ctx.fillRect(0, H - 8 * u, W, 8 * u);
    if (s.logo) positioned(ctx, s.moves.logo, W, H, () => ctx.drawImage(s.logo!, 24 * u, 24 * u, 80 * u, 80 * u));
    ctx.save(); applyPosition(ctx, s.moves.text, W, H);
    ctx.font = `800 ${20 * u}px ${FONT}`; ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.textAlign = "right"; ctx.textBaseline = "middle";
    ctx.fillText(s.title, W - 30 * u, 64 * u, W - 150 * u);

    const idx = activeLine(s.lines, t);
    const cur = s.lines[idx];
    const nextT = s.lines.slice(idx + 1).find((l) => l.time != null)?.time ?? (cur?.time ?? 0) + 4;
    let fs = s.size * u; ctx.textAlign = "center";
    const maxW = W - 120 * u;
    if (cur && cur.time != null) {
      const age = t - cur.time;
      const k = easeOut(age / 0.45);
      ctx.font = `900 ${fs}px ${FONT}`;
      let ls = wrapLines(ctx, cur.text, maxW);
      while (ls.length * fs * 1.2 > H * 0.28 && fs > 14 * u) {
        fs *= 0.94; ctx.font = `${s.look === "cinematic" ? 500 : 900} ${fs}px ${FONT}`; ls = wrapLines(ctx, cur.text, maxW);
      }
      ctx.font = `${s.look === "cinematic" ? 500 : 900} ${fs}px ${FONT}`;
      ls = wrapLines(ctx, cur.text, maxW);
      const lh = fs * 1.15;
      const centerY = H * s.position / 100;
      let y = centerY - ((ls.length - 1) * lh) / 2;
      ctx.save();
      ctx.globalAlpha = s.anim === "karaoke" ? 1 : k;
      if (s.anim === "slide") ctx.translate(0, (1 - k) * 60 * u);
      if (s.anim === "zoom") { ctx.translate(W / 2, H / 2); ctx.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k); ctx.translate(-W / 2, -H / 2); }
      const prog = lyricProgress(t, cur.time, nextT);
      ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 16 * u;
      const total = ls.reduce((a, l) => a + l.length, 0) || 1;
      let used = 0;
      for (const l of ls) {
        const lw = ctx.measureText(l).width;
        ctx.fillStyle = BRAND.white; ctx.fillText(l, W / 2, y);
        if (s.anim === "karaoke") {
          const lp = clamp01((prog * total - used) / l.length);
          ctx.save(); ctx.beginPath(); ctx.rect(W / 2 - lw / 2, y - lh / 2, lw * lp, lh); ctx.clip();
          ctx.fillStyle = s.hl; ctx.fillText(l, W / 2, y); ctx.restore();
        }
        used += l.length; y += lh;
      }
      ctx.restore();
    }
    const nxt = s.lines[idx + 1];
    if (nxt && s.look === "studio") {
      ctx.font = `700 ${fs * 0.5}px ${FONT}`; ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.fillText(nxt.text, W / 2, H - 90 * u);
    }
    ctx.restore();
  }

  useEffect(() => {
    const c = canvasRef.current; if (!c) return;
    const scale = Math.min(1, 960 / Math.max(W, H));
    c.width = Math.round(W * scale); c.height = Math.round(H * scale);
    let raf = 0;
    const loop = () => { if (ex.state.status !== "working") { const ctx = c.getContext("2d")!; ctx.setTransform(scale, 0, 0, scale, 0, 0); draw(ctx, pa.time()); } raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [W, H, ex.state.status, fontsTick]);

  async function startTapSync() {
    if (!pa.elRef.current) return;
    pa.stop();
    setTapIdx(0);
    await pa.toggle();
  }
  function tap() {
    if (tapIdx == null) return;
    const t = (pa.elRef.current?.currentTime ?? 0);
    const next = lines.map((l, i) => (i === tapIdx ? { ...l, time: Math.round(t * 100) / 100 } : l));
    setText(toLrc(next));
    if (tapIdx + 1 >= lines.length) { setTapIdx(null); pa.stop(); } else setTapIdx(tapIdx + 1);
  }
  useEffect(() => {
    if (tapIdx == null) return;
    const h = (e: KeyboardEvent) => { if (e.code === "Space") { e.preventDefault(); tap(); } };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  const untimed = lines.filter((l) => l.time == null).length;

  function exportVideo() {
    if (!audioUrl) return;
    pa.stop();
    ex.run("Rendering lyrics video", async (signal, progress) => {
      const c = document.createElement("canvas"); c.width = W; c.height = H;
      const el = makeMediaEl("audio", audioUrl);
      const video = videoUrl ? makeMediaEl("video", videoUrl) as HTMLVideoElement : null;
      try {
        if (video) await prepareMedia(video, backgroundTime(start, bv.duration), signal);
        const r = await recordCanvas({ canvas: c, duration: segLen, signal, onProgress: progress,
          audio: [{ el, start, clock: true }, ...(video ? [{ el: video, start: backgroundTime(start, bv.duration), gain: 0 }] : [])],
          draw: (t) => draw(c.getContext("2d")!, t, video) });
        return { blob: r.blob, filename: `${slug(title)}-lyrics.${r.mime.ext}`, info: `${W}×${H} ${r.mime.label}` };
      } finally {
        if (video) { video.pause(); video.removeAttribute("src"); video.load(); }
        el.pause(); el.removeAttribute("src"); el.load(); c.width = 1; c.height = 1;
      }
    });
  }

  return (
    <ToolShell
      busy={ex.state.status === "working"}
      title="Lyrics Video Generator"
      subtitle="Synchronized, animated lyrics over your song"
      controls={
        <>
          {move.controls}
          <Section title="Media">
            <FilePick label="Audio file" accept="audio/*" file={audio} onFile={setAudio} />
            <FilePick label="Background image (optional)" accept="image/*" file={bgFile} onFile={f => { setBgFile(f); if (f) setVideoFile(null); }} />
            <FilePick label="Background video (optional)" accept="video/*" file={videoFile} onFile={f => { setVideoFile(f); if (f) setBgFile(null); }} />
            <p className="text-xs text-muted-foreground">Upload your own performance footage for the silhouette look. Video sound is muted; your song supplies the audio. Shorter backgrounds hold their final frame.</p>
            {(bgFile || videoFile) && <Range label="Background darkening" value={darkening} onChange={setDarkening} min={0} max={0.9} step={0.05} />}
            {bv.error && <p role="alert" className="text-xs text-destructive">{bv.error}</p>}
          </Section>
          <Section title="Lyrics & timing">
            <Field label="Lyrics" hint="One line per lyric. Paste LRC like [00:12.50] text, or use tap-to-sync below.">
              <textarea className={`${inputCls} font-mono text-xs`} rows={9} value={text} onChange={(e) => setText(e.target.value)} aria-label="Lyrics" />
            </Field>
            {tapIdx == null ? (
              <Button variant="outline" className="w-full" disabled={!audioUrl || !lines.length} onClick={startTapSync}><Hand className="size-4" /> Tap-to-sync from clip start</Button>
            ) : (
              <div className="space-y-2 rounded-lg bg-muted p-3">
                <p className="text-xs text-muted-foreground">Press the button or Space when this line starts ({tapIdx + 1}/{lines.length}):</p>
                <p className="font-semibold text-foreground">{lines[tapIdx]?.text}</p>
                <Button className="w-full" onClick={tap}>Line starts now</Button>
                <Button variant="ghost" size="sm" onClick={() => { setTapIdx(null); pa.stop(); }}><RotateCcw className="size-4" /> Stop syncing</Button>
              </div>
            )}
            {untimed > 0 && <p className="text-xs text-destructive">{untimed} line(s) have no time yet and won't appear.</p>}
          </Section>
          <Section title="Clip">
            <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" className="accent-primary" checked={length === null} onChange={e => { setStart(0); setLength(e.target.checked ? null : pa.duration); }} /> Full song</label>
            <p className="text-xs text-muted-foreground">{length === null ? "The complete song is selected, not a short preview." : "Custom excerpt selected. Choose Full song to restore the complete file."}</p>
            <Range label="Start at" value={start} onChange={setStart} min={0} max={Math.max(0, (pa.duration || 60) - 1)} step={0.5} unit="s" />
            <Range label="Length" value={segLen} onChange={setLength} min={Math.min(0.2, maxLen)} max={maxLen} step={0.5} unit="s" />
          </Section>
          <Section title="Style">
            <Field label="Visual style"><Select label="Visual style" value={look} onChange={setLook} options={[["cinematic", "Cinematic heart · reference style"], ["studio", "Studio rings · classic"]]} /></Field>
            <Range label="Lyric position" value={position} onChange={setPosition} min={25} max={82} unit="%" />
            <p className="text-xs text-muted-foreground">Red-to-white highlighting follows your line timestamps. Exact word timing requires more detailed timestamps; it is not automatic transcription.</p>
            <Field label="Song label"><TextIn value={title} onChange={setTitle} aria-label="Song label" /></Field>
            <Field label="Format"><Select label="Format" value={fmt} onChange={setFmt} options={Object.entries(FMT).map(([k, v]) => [k as Fmt, v[2]])} /></Field>
            <Field label="Animation"><Select label="Animation" value={anim} onChange={setAnim} options={[["karaoke", "Karaoke highlight"], ["fade", "Fade in"], ["slide", "Slide up"], ["zoom", "Zoom pop"]]} /></Field>
            <Range label="Text size" value={size} onChange={setSize} min={32} max={110} />
            <ColorIn label="Highlight" value={hl} onChange={setHl} />
            <ColorIn label="Background" value={bg} onChange={setBg} />
          </Section>
        </>
      }
      preview={
        <>
          <CanvasStage {...(ex.state.status === "working" ? {} : move.stage)} canvasRef={canvasRef} ratio={W / H} />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={pa.toggle} disabled={!audioUrl || !pa.duration || ex.state.status === "working"}>{pa.playing ? <Pause className="size-4" /> : <Play className="size-4" />} {pa.playing ? "Pause" : "Preview"}</Button>
            <Button onClick={exportVideo} disabled={!audioUrl || !pa.duration || ex.state.status === "working" || tapIdx != null || !!bv.error || (!!videoUrl && !bv.duration)}><Film className="size-4" /> Export video ({fmtTime(segLen)})</Button>
          </div>
          {!audioUrl && <p className="text-sm text-muted-foreground">Upload an audio file to preview, sync and export.</p>}
          {pa.error && <p role="alert" className="text-sm text-destructive">{pa.error}</p>}
          <ExportStatus x={ex} />
        </>
      }
    />
  );
}
