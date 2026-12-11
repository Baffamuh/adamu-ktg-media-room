import { finalizeRecording } from "./finalize";
import { durationMatches, recordingBudget, recoveryAllowed } from "./export-settings";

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
        { mime: "video/mp4;codecs=avc1,mp4a", ext: "mp4", label: "MP4 H.264/AAC" },
        { mime: "video/mp4;codecs=avc1.42E01F,mp4a.40.2", ext: "mp4", label: "MP4 H.264/AAC" },
        { mime: "video/mp4;codecs=avc1,mp4a.40.2", ext: "mp4", label: "MP4 H.264/AAC" },
        { mime: "video/mp4", ext: "mp4", label: "MP4" },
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
  onRecovery?: (message: string) => void;
  maxBytes?: number;
};

export type RecordResult = { blob: Blob; mime: MimeChoice };

function waitEvent(el: HTMLMediaElement, ev: string, ms = 15000, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const cleanup = () => { clearTimeout(to); el.removeEventListener(ev, done); el.removeEventListener("error", failed); signal?.removeEventListener("abort", cancelled); };
    const done = () => { cleanup(); resolve(); };
    const failed = () => { cleanup(); reject(new Error("Media file could not be decoded")); };
    const cancelled = () => { cleanup(); reject(new Error("Export cancelled")); };
    const to = setTimeout(() => { cleanup(); reject(new Error(`Media timed out waiting for ${ev}`)); }, ms);
    signal?.addEventListener("abort", cancelled, { once: true });
    if (signal?.aborted) { cancelled(); return; }
    el.addEventListener(ev, done, { once: true });
    el.addEventListener("error", failed, { once: true });
  });
}

export async function prepareMedia(el: HTMLMediaElement, start: number, signal?: AbortSignal) {
  if (el.readyState < 1) await waitEvent(el, "loadedmetadata", 15000, signal);
  if (Math.abs(el.currentTime - start) > 0.01) {
    const p = waitEvent(el, "seeked", 15000, signal);
    el.currentTime = start;
    await p;
  }
  if (el.readyState < 3) await waitEvent(el, "canplay", 15000, signal);
}

export async function recordCanvas(o: RecordOptions): Promise<RecordResult> {
  if (!Number.isFinite(o.duration) || o.duration <= 0) throw new Error("Wait for the file to finish loading before exporting.");
  const fps = o.fps ?? 30;
  const sources = o.audio ?? [];
  const mime = pickMime({ alpha: !!o.alpha, audio: sources.length > 0 });
  if (!mime) throw new Error("Your browser cannot record video. Please use the latest Chrome, Edge or Firefox.");
  const stream = o.canvas.captureStream(fps);
  let actx: AudioContext | null = null;
  let analyser: AnalyserNode | null = null;
  let rec: MediaRecorder | null = null;
  let stopped: Promise<void> | null = null;
  const gains: [GainNode, AudioSource][] = [];
  const chunks: Blob[] = [];
  let recorderError: Error | null = null;
  let encodedBytes = 0;
  // Reserve working memory for packet indexing and the finalized container.
  const maxBytes = o.maxBytes ?? Math.floor(recordingBudget() / 3);
  const clock = sources.find(s => s.clock) ?? null;
  let buffering = false;
  const pauseForBuffer = () => {
    if (rec?.state !== "recording" || clock?.el.ended) return;
    buffering = true;
    rec.pause();
    for (const s of sources) s.el.pause();
  };
  try {
    if (sources.length) {
      actx = new AudioContext({ sampleRate: 48000 });
      await actx.resume();
      const dest = actx.createMediaStreamDestination();
      analyser = actx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.75;
      for (const s of sources) {
        s.el.muted = false; s.el.volume = 1;
        await prepareMedia(s.el, s.start, o.signal);
        const node = actx.createMediaElementSource(s.el);
        const g = actx.createGain();
        g.gain.value = (s.gain ?? 1) * (s.envelope?.(0) ?? 1);
        gains.push([g, s]); node.connect(g); g.connect(dest); g.connect(analyser);
      }
      for (const tr of dest.stream.getAudioTracks()) stream.addTrack(tr);
    }
    if (o.signal?.aborted) throw new Error("Export cancelled");
    rec = new MediaRecorder(stream, { mimeType: mime.mime, videoBitsPerSecond: o.bitrate ?? 8_000_000, audioBitsPerSecond: 192_000 });
    rec.ondataavailable = e => {
      encodedBytes += e.data.size;
      if (encodedBytes > maxBytes) recorderError = new Error("Export exceeded the safe working-memory budget. Your source is unchanged. Retry with compact quality or explicitly split the clip.");
      else if (e.data.size) chunks.push(e.data);
    };
    rec.onerror = () => { recorderError = new Error("The browser encoder stopped. Try a lower output quality or a shorter clip."); };
    stopped = new Promise<void>(r => { rec!.onstop = () => r(); });
    clock?.el.addEventListener("waiting", pauseForBuffer);
    clock?.el.addEventListener("stalled", pauseForBuffer);
    clock?.el.addEventListener("pause", pauseForBuffer);
    o.draw(0, analyser);
    rec.start(1000);
    await Promise.all(sources.map(s => s.el.play()));
    const t0 = performance.now();
    let lastTime = 0, lastAdvance = t0, retries = 0;
    await new Promise<void>((resolve, reject) => {
      const tick = async () => {
        try {
          if (o.signal?.aborted) throw new Error("Export cancelled");
          if (recorderError) throw recorderError;
          if (document.hidden) throw new Error("Export interrupted because this tab was hidden. Keep it visible until export finishes.");
          const t = clock ? Math.max(0, clock.el.currentTime - clock.start) : (performance.now() - t0) / 1000;
          if (t > lastTime + 0.001) { lastTime = t; lastAdvance = performance.now(); }
          if (clock && performance.now() - lastAdvance > (buffering ? 500 : 2000) && !clock.el.ended) {
            if (!recoveryAllowed(retries)) throw new Error("Playback could not recover after three attempts. Your timeline is preserved. Try Safe export, or convert the original locally to MP4 H.264/AAC if it cannot play.");
            retries++;
            if (rec!.state === "recording") rec!.pause();
            for (const s of sources) s.el.pause();
            o.onRecovery?.(`Recovering playback (attempt ${retries}/3). No footage is skipped.`);
            // Stay on the same frame; seeking forward would lose footage and audio.
            await Promise.all(sources.map(s => prepareMedia(s.el, s.el.currentTime, o.signal)));
            if (o.signal?.aborted) throw new Error("Export cancelled");
            if (document.hidden) throw new Error("Keep this tab visible during export. Your timeline is unchanged.");
            o.draw(Math.min(t, o.duration), analyser);
            buffering = false;
            if (rec!.state === "paused") rec!.resume();
            await Promise.all(sources.filter(s => !s.el.ended).map(s => s.el.play()));
            lastAdvance = performance.now();
            o.onRecovery?.(`Playback recovered after attempt ${retries}/3. Rendering resumed.`);
          }
          if (clock?.el.ended && t < o.duration - 0.3) throw new Error("The source stopped before the selected end. No incomplete download was saved.");
          for (const [g, s] of gains) if (s.envelope) g.gain.value = (s.gain ?? 1) * s.envelope(t);
          o.draw(Math.min(t, o.duration), analyser);
          o.onProgress?.(Math.min(0.98, t / o.duration * 0.98));
          if (t >= o.duration || clock?.el.ended) resolve();
          else setTimeout(() => void tick(), 1000 / fps);
        } catch (e) { reject(e); }
      };
      void tick();
    });
    for (const s of sources) s.el.pause();
    if (rec.state !== "inactive") rec.stop();
    await stopped;
    if (recorderError) throw recorderError;
  } finally {
    clock?.el.removeEventListener("waiting", pauseForBuffer);
    clock?.el.removeEventListener("stalled", pauseForBuffer);
    clock?.el.removeEventListener("pause", pauseForBuffer);
    for (const s of sources) s.el.pause();
    if (rec && rec.state !== "inactive") { rec.stop(); await stopped; }
    stream.getTracks().forEach(t => t.stop());
    if (actx && actx.state !== "closed") await actx.close().catch(() => undefined);
    for (const s of sources) { s.el.removeAttribute("src"); s.el.load(); }
  }
  if (o.signal?.aborted) throw new Error("Export cancelled");
  let blob = new Blob(chunks, { type: mime.mime.split(";")[0] ?? "video/webm" });
  chunks.length = 0;
  o.onProgress?.(0.98);
  blob = await finalizeRecording(blob, o.duration, o.signal, o.onProgress);
  await validateVideo(blob, o.duration);
  o.onProgress?.(1);
  return { blob, mime };
}

/** Confirms the exported file actually decodes as a playable video. */
export async function validateVideo(blob: Blob, expectedDuration?: number): Promise<{ width: number; height: number; duration: number }> {
  if (blob.size < 1000) throw new Error("Export produced an empty file. Please try again.");
  const url = URL.createObjectURL(blob);
  const v = document.createElement("video");
  try {
    v.muted = true;
    v.preload = "auto";
    v.src = url;
    await waitEvent(v, "loadedmetadata", 10000);
    if (!v.videoWidth || !v.videoHeight) throw new Error("Exported video has no picture track.");
    // WebM may not contain duration metadata until the browser scans to the end.
    if (!Number.isFinite(v.duration)) {
      const scanned = waitEvent(v, "seeked", 30000);
      v.currentTime = 1e10;
      await scanned;
    }
    if (expectedDuration !== undefined && !durationMatches(v.duration, expectedDuration)) {
      throw new Error(`Export length did not match the selected clip (${v.duration.toFixed(1)}s instead of ${expectedDuration.toFixed(1)}s). Please retry; no partial download was saved.`);
    }
    const endFrame = waitEvent(v, "seeked", 30000);
    v.currentTime = Math.max(0.01, v.duration - 0.5);
    await endFrame;
    if (v.readyState < 2) await waitEvent(v, "loadeddata", 10000);
    if (Math.abs(v.currentTime - Math.max(0.01, v.duration - 0.5)) > 0.3) throw new Error("Exported video could not seek to its final frames.");
    return { width: v.videoWidth, height: v.videoHeight, duration: v.duration };
  } finally {
    v.pause(); v.removeAttribute("src"); v.load();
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
