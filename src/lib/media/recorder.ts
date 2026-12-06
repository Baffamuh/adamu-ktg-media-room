/**
 * Browser-only real-time canvas recorder (MediaRecorder + Web Audio).
 * Free, no servers: frames are drawn to a canvas, audio is routed through an AudioContext.
 */
export type MimeChoice = { mime: string; ext: "mp4" | "webm"; label: string };

export function pickMime(opts: { alpha?: boolean; audio?: boolean } = {}): MimeChoice | null {
  if (typeof MediaRecorder === "undefined") return null;
  const list: MimeChoice[] = opts.alpha
    ? [
        { mime: "video/webm;codecs=vp9", ext: "webm", label: "WebM VP9 (alpha)" },
        { mime: "video/webm;codecs=vp8", ext: "webm", label: "WebM VP8 (alpha)" },
      ]
    : [
        { mime: "video/mp4;codecs=avc1.42E01F,mp4a.40.2", ext: "mp4", label: "MP4 H.264/AAC" },
        { mime: "video/mp4;codecs=avc1,mp4a.40.2", ext: "mp4", label: "MP4 H.264/AAC" },
        { mime: "video/mp4", ext: "mp4", label: "MP4" },
        { mime: "video/webm;codecs=vp9,opus", ext: "webm", label: "WebM VP9/Opus" },
        { mime: "video/webm;codecs=vp8,opus", ext: "webm", label: "WebM VP8/Opus" },
        { mime: "video/webm", ext: "webm", label: "WebM" },
      ];
  return list.find((m) => MediaRecorder.isTypeSupported(m.mime)) ?? null;
}

export type AudioSource = {
  /** media element created only for this export (createMediaElementSource takes it over) */
  el: HTMLMediaElement;
  /** where playback starts, seconds */
  start: number;
  gain?: number;
  /** if true, this element is the master clock for the render */
  clock?: boolean;
  /** volume multiplier over render time t (0..1), e.g. for fades */
  envelope?: (t: number) => number;
};

export type RecordOptions = {
  canvas: HTMLCanvasElement;
  duration: number;
  fps?: number;
  alpha?: boolean;
  bitrate?: number;
  audio?: AudioSource[];
  /** called each frame with time (s) and an AnalyserNode if audio exists */
  draw: (t: number, analyser: AnalyserNode | null) => void;
  onProgress?: (p: number) => void;
  signal?: AbortSignal;
};

export type RecordResult = { blob: Blob; mime: MimeChoice };

function waitEvent(el: HTMLMediaElement, ev: string, ms = 15000) {
  return new Promise<void>((resolve, reject) => {
    const to = setTimeout(() => reject(new Error(`Media timed out waiting for ${ev}`)), ms);
    el.addEventListener(ev, () => { clearTimeout(to); resolve(); }, { once: true });
    el.addEventListener("error", () => { clearTimeout(to); reject(new Error("Media file could not be decoded")); }, { once: true });
  });
}

export async function prepareMedia(el: HTMLMediaElement, start: number) {
  if (el.readyState < 1) await waitEvent(el, "loadedmetadata");
  if (Math.abs(el.currentTime - start) > 0.01) {
    const p = waitEvent(el, "seeked");
    el.currentTime = start;
    await p;
  }
  if (el.readyState < 3) await waitEvent(el, "canplay").catch(() => undefined);
}

export async function recordCanvas(o: RecordOptions): Promise<RecordResult> {
  const fps = o.fps ?? 30;
  const sources = o.audio ?? [];
  const mime = pickMime({ alpha: !!o.alpha, audio: sources.length > 0 });
  if (!mime) throw new Error("Your browser cannot record video. Please use the latest Chrome, Edge or Firefox.");

  const stream = o.canvas.captureStream(fps);
  let actx: AudioContext | null = null;
  let analyser: AnalyserNode | null = null;
  const gains: [GainNode, AudioSource][] = [];
  if (sources.length) {
    actx = new AudioContext();
    await actx.resume();
    const dest = actx.createMediaStreamDestination();
    analyser = actx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.75;
    for (const s of sources) {
      s.el.muted = false;
      s.el.volume = 1;
      await prepareMedia(s.el, s.start);
      const node = actx.createMediaElementSource(s.el);
      const g = actx.createGain();
      g.gain.value = (s.gain ?? 1) * (s.envelope?.(0) ?? 1);
      gains.push([g, s]);
      node.connect(g);
      g.connect(dest);
      g.connect(analyser);
    }
    for (const tr of dest.stream.getAudioTracks()) stream.addTrack(tr);
  }

  const chunks: Blob[] = [];
  const rec = new MediaRecorder(stream, {
    mimeType: mime.mime,
    videoBitsPerSecond: o.bitrate ?? 8_000_000,
    audioBitsPerSecond: 192_000,
  });
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const stopped = new Promise<void>((r) => { rec.onstop = () => r(); });

  const clock = sources.find((s) => s.clock) ?? null;
  o.draw(0, analyser);
  rec.start(250);
  const t0 = performance.now();
  await Promise.all(sources.map((s) => s.el.play()));

  let aborted = false;
  await new Promise<void>((resolve) => {
    const tick = () => {
      if (o.signal?.aborted) { aborted = true; resolve(); return; }
      const t = clock ? clock.el.currentTime - clock.start : (performance.now() - t0) / 1000;
      const done = t >= o.duration || (clock?.el.ended ?? false);
      for (const [g, s] of gains) if (s.envelope) g.gain.value = (s.gain ?? 1) * s.envelope(t);
      o.draw(Math.min(t, o.duration), analyser);
      o.onProgress?.(Math.min(1, t / o.duration));
      if (done) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  // let the encoder flush the last frame
  await new Promise((r) => setTimeout(r, 120));
  for (const s of sources) s.el.pause();
  rec.stop();
  await stopped;
  stream.getTracks().forEach((t) => t.stop());
  await actx?.close();
  if (aborted) throw new Error("Export cancelled");
  const blob = new Blob(chunks, { type: mime.mime.split(";")[0] ?? "video/webm" });
  await validateVideo(blob);
  o.onProgress?.(1);
  return { blob, mime };
}

/** Confirms the exported file actually decodes as a playable video. */
export async function validateVideo(blob: Blob): Promise<{ width: number; height: number }> {
  if (blob.size < 1000) throw new Error("Export produced an empty file. Please try again.");
  const url = URL.createObjectURL(blob);
  try {
    const v = document.createElement("video");
    v.muted = true;
    v.preload = "metadata";
    v.src = url;
    await waitEvent(v, "loadedmetadata", 10000);
    if (!v.videoWidth || !v.videoHeight) throw new Error("Exported video has no picture track.");
    return { width: v.videoWidth, height: v.videoHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function makeMediaEl(kind: "audio" | "video", url: string) {
  const el = document.createElement(kind);
  el.src = url;
  el.preload = "auto";
  el.crossOrigin = "anonymous";
  (el as HTMLVideoElement).playsInline = true;
  return el;
}
