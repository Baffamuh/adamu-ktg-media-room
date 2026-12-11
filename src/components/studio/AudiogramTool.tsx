import { useMoveControls } from "./MoveControls";
import { applyPosition, positioned } from "@/lib/media/position";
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
  const move = useMoveControls();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { logo, fontsTick } = useBrandReady();
  const [audio, setAudio] = useState<File | null>(null);
  const audioUrl = useObjectUrl(audio);
  const [cover, setCover] = useState<File | null>(null);
  const coverImg = useImage(useObjectUrl(cover));
  const [title, setTitle] = useState("Song Title");
  const [artist, setArtist] = useState("Artist Name");
  const [caption, setCaption] = useState("Out now on all platforms");
  const [fmt, setFmt] = useState<Fmt>("landscape");
  const [look, setLook] = useState<"vinyl" | "classic">("vinyl");
  const [announcement, setAnnouncement] = useState("NEW RELEASE · ADAMU KTG");
  const [badge, setBadge] = useState("OUT NOW");
  const [rpm, setRpm] = useState(8);
  const frequencyRef = useRef(new Uint8Array(1024));
  const timeDomainRef = useRef(new Uint8Array(2048));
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

  const stateRef = useRef({ moves: move.positions, title, artist, caption, wave, waveColor, bg, coverImg, logo, W, H, segLen, look, announcement, badge, rpm });
  stateRef.current = { moves: move.positions, title, artist, caption, wave, waveColor, bg, coverImg, logo, W, H, segLen, look, announcement, badge, rpm };

  const layers = useRef(new Map<string, { state: typeof stateRef.current; canvas: HTMLCanvasElement }>());
  function cachedLayer(ctx: CanvasRenderingContext2D, key: string, paint: (ctx: CanvasRenderingContext2D) => void) {
    let entry = layers.current.get(key);
    if (!entry || entry.state !== stateRef.current || entry.canvas.width !== ctx.canvas.width || entry.canvas.height !== ctx.canvas.height) {
      const canvas = document.createElement("canvas"); canvas.width = ctx.canvas.width; canvas.height = ctx.canvas.height;
      const c = canvas.getContext("2d")!; c.scale(canvas.width / W, canvas.height / H); paint(c);
      entry = { state: stateRef.current, canvas }; layers.current.set(key, entry);
    }
    ctx.drawImage(entry.canvas, 0, 0, W, H);
  }
  useEffect(() => () => { layers.current.clear(); }, []);

  function drawVinyl(ctx: CanvasRenderingContext2D, t: number, an: AnalyserNode | null) {
    const s = stateRef.current, { W, H } = s;
    const u = Math.min(W, H) / 720, wide = W > H;
    ctx.save(); ctx.textBaseline = "middle";
    cachedLayer(ctx, "vinyl-background", ctx => {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, s.bg); g.addColorStop(1, BRAND.navyDeep); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (s.coverImg) {
      ctx.save(); ctx.globalAlpha = 0.14; ctx.filter = `blur(${22*u}px)`;
      drawImageBox(ctx, s.coverImg, s.coverImg.naturalWidth, s.coverImg.naturalHeight, -30*u, -30*u, W+60*u, H+60*u); ctx.restore();
    }
    const glow = ctx.createRadialGradient(W*.4,H*.45,0,W*.4,H*.45,W*.65);
    glow.addColorStop(0, `${s.waveColor}33`); glow.addColorStop(1, "transparent"); ctx.fillStyle = glow; ctx.fillRect(0,0,W,H);
    const topBand = ctx.createLinearGradient(0,0,W,0); topBand.addColorStop(0,s.waveColor); topBand.addColorStop(1,"#ffb44a");
    ctx.fillStyle = topBand; ctx.fillRect(0, 0, W, 5*u);
    ctx.save(); applyPosition(ctx, s.moves.text, W, H);
    ctx.font = `900 ${Math.min(34*u, W/Math.max(12,s.announcement.length)*1.5)}px ${FONT}`;
    ctx.textAlign = "left"; ctx.lineWidth = 2.5*u; ctx.strokeStyle = BRAND.white; ctx.fillStyle = BRAND.navyDeep;
    ctx.strokeText(s.announcement.toUpperCase(), W*.06, H*.105, W*.77); ctx.fillText(s.announcement.toUpperCase(), W*.06,H*.105,W*.77);
    ctx.restore();
    if (s.logo) positioned(ctx, s.moves.logo, W, H, () => ctx.drawImage(s.logo!,W-78*u,20*u,56*u,56*u));
    });
    const cs = wide ? Math.min(W*.31,H*.52) : W*.48;
    const cx = W*.07, cy = wide ? H*.27 : H*.22;
    ctx.save(); applyPosition(ctx, s.moves.image, W, H);
    const r = cs*.49, dx = cx + cs*.97, dy = cy+cs*.5;
    // Record spins behind the fixed album sleeve; only the center label rotates.
    ctx.save(); ctx.translate(dx,dy); ctx.rotate(t*s.rpm*Math.PI*2/60);
    ctx.shadowColor = "rgba(0,0,0,0.65)"; ctx.shadowBlur = 20*u;
    ctx.fillStyle = "#080b13"; ctx.beginPath(); ctx.arc(0,0,r,0,Math.PI*2); ctx.fill(); ctx.shadowBlur = 0;
    for (let i=0.45; i<0.98; i+=0.025) {
      ctx.beginPath(); ctx.arc(0,0,r*i,0,Math.PI*2); ctx.strokeStyle = i>0.94 ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.12)"; ctx.lineWidth=u; ctx.stroke();
    }
    for (const a of [0, Math.PI]) {
      ctx.beginPath(); ctx.moveTo(0,0); ctx.arc(0,0,r*.96,a,a+.5); ctx.closePath(); ctx.fillStyle="rgba(255,255,255,0.07)"; ctx.fill();
    }
    ctx.save(); ctx.beginPath(); ctx.arc(0,0,r*.43,0,Math.PI*2); ctx.clip();
    ctx.fillStyle=s.waveColor; ctx.fillRect(-r,-r,r*2,r*2);
    const art=s.coverImg ?? s.logo;
    if (art) drawImageBox(ctx,art,art.naturalWidth,art.naturalHeight,-r*.43,-r*.43,r*.86,r*.86);
    ctx.restore(); ctx.fillStyle=BRAND.navyDeep; ctx.beginPath(); ctx.arc(0,0,4*u,0,Math.PI*2); ctx.fill(); ctx.restore();
    ctx.save(); ctx.shadowColor="rgba(0,0,0,0.5)"; ctx.shadowBlur=20*u;
    ctx.fillStyle=BRAND.navy; ctx.fillRect(cx,cy,cs,cs); ctx.restore();
    if (art) drawImageBox(ctx,art,art.naturalWidth,art.naturalHeight,cx,cy,cs,cs);
    ctx.strokeStyle="rgba(255,255,255,0.4)"; ctx.lineWidth=u; ctx.strokeRect(cx,cy,cs,cs);
    ctx.restore();
    cachedLayer(ctx, "vinyl-copy", ctx => {
    applyPosition(ctx, s.moves.text, W, H);
    const tx=wide ? cx+cs*1.65 : W*.07, tw=wide ? W-tx-W*.06 : W*.86;
    let ty=wide ? cy+16*u : cy+cs+H*.055;
    ctx.textAlign="left";
    ctx.font=`900 ${20*u}px ${FONT}`;
    const badgeW=Math.min(tw,ctx.measureText(s.badge.toUpperCase()).width+24*u);
    ctx.fillStyle=s.waveColor; roundRect(ctx,tx,ty-12*u,badgeW,30*u,3*u); ctx.fill();
    ctx.fillStyle=BRAND.white; ctx.fillText(s.badge.toUpperCase(),tx+12*u,ty+3*u,Math.max(1,badgeW-24*u)); ty+=wide ? 60*u : 45*u;
    ctx.font=`900 ${wide ? 42*u : 38*u}px ${FONT}`; ctx.fillStyle=BRAND.white;
    for (const line of wrapLines(ctx,s.title,tw).slice(0,2)) { ctx.fillText(line,tx,ty,tw); ty+=46*u; }
    ctx.font=`700 ${22*u}px ${FONT}`; ctx.fillStyle=s.waveColor; ctx.fillText(s.artist,tx,ty+4*u,tw);
    ctx.font=`500 ${16*u}px ${FONT}`; ctx.fillStyle="rgba(255,255,255,0.7)"; ctx.fillText(s.caption,tx,ty+38*u,tw);
    });
    const wx=W*.06, ww=W*.88, wy=H*.80, wh=H*.11;
    const freq=frequencyRef.current, time=timeDomainRef.current;
    freq.fill(0); time.fill(128); if(an) { an.getByteFrequencyData(freq); an.getByteTimeDomainData(time); }
    const spectrum=ctx.createLinearGradient(0,wy-wh,0,wy+wh); spectrum.addColorStop(0,"#ffb44a"); spectrum.addColorStop(1,s.waveColor);
    ctx.fillStyle=spectrum; ctx.strokeStyle=spectrum;
    if(s.wave === "bars") {
      const n=48,bw=ww/n;
      for(let i=0;i<n;i++) {
        const v=(freq[Math.floor(Math.pow(i/n,1.6)*400)+2]??0)/255;
        const h=Math.max(4*u,v*wh); roundRect(ctx,wx+i*bw+bw*.17,wy+wh-h,bw*.66,h,3*u); ctx.fill();
        ctx.save(); ctx.globalAlpha=.18; roundRect(ctx,wx+i*bw+bw*.17,wy+wh+7*u,bw*.66,h*.18,3*u); ctx.fill(); ctx.restore();
      }
    } else if (s.wave === "line") {
      ctx.lineWidth=3*u; ctx.beginPath();
      for(let i=0;i<256;i++) { const x=wx+i/255*ww,y=wy+wh*.5+((time[i*8]??128)-128)/128*wh*.5; if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y); } ctx.stroke();
    } else {
      const radius=wh*.26, ccx=W*.5, ccy=wy+wh*.5;
      ctx.lineWidth=2*u;
      for(let i=0;i<90;i++) { const a=i/90*Math.PI*2,len=3*u+(freq[i*3+2]??0)/255*wh*.3;ctx.beginPath();ctx.moveTo(ccx+Math.cos(a)*radius,ccy+Math.sin(a)*radius);ctx.lineTo(ccx+Math.cos(a)*(radius+len),ccy+Math.sin(a)*(radius+len));ctx.stroke(); }
    }
    ctx.fillStyle="rgba(255,255,255,0.18)"; ctx.fillRect(wx,H*.945,ww,2*u);
    ctx.fillStyle=s.waveColor; ctx.fillRect(wx,H*.945,ww*Math.min(1,t/s.segLen),2*u);
    ctx.font=`700 ${11*u}px ${FONT}`; ctx.fillStyle="rgba(255,255,255,0.6)";ctx.fillText(BRAND.name,wx,H*.976);
    ctx.textAlign="right";ctx.fillText(`${fmtTime(t)} / ${fmtTime(s.segLen)}`,wx+ww,H*.976);ctx.restore();
  }

  function draw(ctx: CanvasRenderingContext2D, t: number, an: AnalyserNode | null) {
    const s = stateRef.current;
    if (s.look === "vinyl") { drawVinyl(ctx, t, an); return; }
    const { W, H } = s;
    const u = Math.min(W, H) / 1080;
    const landscape = W > H, cs = (landscape ? 440 : 560) * u, cx = landscape ? 90 * u : (W - cs) / 2, cy = landscape ? (H - cs) / 2 : 150 * u;
    const tx = landscape ? cx + cs + 70 * u : W / 2, maxW = landscape ? W - tx - 70 * u : W - 140 * u;
    ctx.font = `900 ${72 * u}px ${FONT}`;
    const ty = (landscape ? cy + 20 * u : cy + cs + 60 * u) + wrapLines(ctx, s.title, maxW).slice(0, 2).length * 80 * u + 64 * u;
    cachedLayer(ctx, "classic-static", ctx => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, s.bg); g.addColorStop(1, BRAND.navyDeep);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (s.coverImg) { ctx.globalAlpha = 0.18; drawImageBox(ctx, s.coverImg, s.coverImg.naturalWidth, s.coverImg.naturalHeight, 0, 0, W, H); ctx.globalAlpha = 1; }
    const landscape = W > H;
    const cs = (landscape ? 440 : 560) * u;
    const cx = landscape ? 90 * u : (W - cs) / 2;
    const cy = landscape ? (H - cs) / 2 : 150 * u;
    ctx.save(); applyPosition(ctx, s.moves.image, W, H);
    // cover
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 40 * u;
    roundRect(ctx, cx, cy, cs, cs, 24 * u); ctx.fillStyle = BRAND.white; ctx.fill();
    ctx.restore();
    ctx.save(); roundRect(ctx, cx, cy, cs, cs, 24 * u); ctx.clip();
    if (s.coverImg) drawImageBox(ctx, s.coverImg, s.coverImg.naturalWidth, s.coverImg.naturalHeight, cx, cy, cs, cs);
    else if (s.logo) ctx.drawImage(s.logo, cx + cs * 0.06, cy + cs * 0.06, cs * 0.88, cs * 0.88);
    ctx.restore();
    ctx.restore();
    ctx.save(); applyPosition(ctx, s.moves.text, W, H);
    // text
    const tx = landscape ? cx + cs + 70 * u : W / 2;
    const maxW = landscape ? W - tx - 70 * u : W - 140 * u;
    let ty = landscape ? cy + 20 * u : cy + cs + 60 * u;
    ctx.textAlign = landscape ? "left" : "center"; ctx.textBaseline = "top";
    ctx.fillStyle = BRAND.white; ctx.font = `900 ${72 * u}px ${FONT}`;
    for (const l of wrapLines(ctx, s.title, maxW).slice(0, 2)) { ctx.fillText(l, tx, ty); ty += 80 * u; }
    ctx.font = `italic 800 ${42 * u}px ${FONT}`; ctx.fillStyle = s.waveColor;
    ctx.fillText(s.artist, tx, ty + 4 * u); ty += 64 * u;
    ctx.restore();
    });
    // waveform
    const wx = landscape ? tx : 90 * u;
    const ww = landscape ? maxW : W - 180 * u;
    const wh = 150 * u;
    const wy = ty + 30 * u;
    const freq = frequencyRef.current, time = timeDomainRef.current;
    freq.fill(0); time.fill(128);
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
    positioned(ctx, s.moves.text, W, H, () => ctx.fillText(s.caption, landscape ? tx : W / 2, py + 70 * u));
    if (s.logo) positioned(ctx, s.moves.logo, W, H, () => ctx.drawImage(s.logo!, W - 130 * u, H - 130 * u, 100 * u, 100 * u));
    ctx.textAlign = "left"; ctx.font = `800 ${22 * u}px ${FONT}`; ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.fillText(BRAND.name, 36 * u, H - 60 * u);
  }

  useEffect(() => {
    const c = canvasRef.current; if (!c) return;
    const scale = Math.min(1, 960 / Math.max(W, H));
    c.width = Math.round(W * scale); c.height = Math.round(H * scale);
    let raf = 0, lastFrame = 0;
    const loop = (now: number) => {
      if (now - lastFrame < 1000 / 30) { raf = requestAnimationFrame(loop); return; }
      lastFrame = now;
      if (ex.state.status !== "working") { const ctx = c.getContext("2d")!; ctx.setTransform(scale, 0, 0, scale, 0, 0); draw(ctx, pa.time(), pa.playing ? pa.analyserRef.current : null); }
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
      const c = document.createElement("canvas"); c.width = W; c.height = H;
      const el = makeMediaEl("audio", audioUrl);
      try {
      const r = await recordCanvas({
        canvas: c, duration: segLen, signal, onProgress: progress,
        audio: [{ el, start, clock: true }],
        draw: (t, an) => draw(c.getContext("2d")!, t, an),
      });
      return { blob: r.blob, filename: `${slug(title)}-audiogram.${r.mime.ext}`, info: `${W}×${H} ${r.mime.label}` };
      } finally { c.width = 1; c.height = 1; layers.current.clear(); }
    });
  }

  return (
    <ToolShell
      busy={ex.state.status === "working"}
      title="Audiogram Generator"
      subtitle="Turn a song into an animated, branded waveform video"
      controls={
        <>
          {move.controls}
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
            <Field label="Announcement"><TextIn value={announcement} onChange={setAnnouncement} aria-label="Announcement" /></Field>
            <Field label="Release badge"><TextIn value={badge} onChange={setBadge} aria-label="Release badge" /></Field>
            <Field label="Title"><TextIn value={title} onChange={setTitle} aria-label="Song title" /></Field>
            <Field label="Artist"><TextIn value={artist} onChange={setArtist} aria-label="Artist" /></Field>
            <Field label="Caption"><TextIn value={caption} onChange={setCaption} aria-label="Caption" /></Field>
          </Section>
          <Section title="Style">
            <Field label="Visual style"><Select label="Visual style" value={look} onChange={setLook} options={[["vinyl", "Vinyl release · reference style"], ["classic", "Classic cover & waveform"]]} /></Field>
            {look === "vinyl" && <Range label="Record rotation" value={rpm} onChange={setRpm} min={2} max={16} unit="RPM" />}
            <p className="text-xs text-muted-foreground">The spectrum responds to your audio during preview and export; paused bars are intentionally still.</p>
            <Field label="Format"><Select label="Format" value={fmt} onChange={setFmt} options={Object.entries(FMT).map(([k, v]) => [k as Fmt, v[2]])} /></Field>
            <Field label="Waveform"><Select label="Waveform" value={wave} onChange={setWave} options={[["bars", "Bars"], ["line", "Line"], ["circle", "Circle"]]} /></Field>
            <ColorIn label="Waveform colour" value={waveColor} onChange={setWaveColor} />
            <ColorIn label="Background" value={bg} onChange={setBg} />
          </Section>
        </>
      }
      preview={
        <>
          <CanvasStage {...(ex.state.status === "working" ? {} : move.stage)} canvasRef={canvasRef} ratio={W / H} />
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
