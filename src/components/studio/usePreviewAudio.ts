import { useEffect, useRef, useState } from "react";

/** Preview playback routed through an AnalyserNode so the canvas can react to the music. */
export function usePreviewAudio(url: string | null, start: number, length: number) {
  const elRef = useRef<HTMLAudioElement | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    setPlaying(false);
    setDuration(0);
    if (!url) { elRef.current = null; return; }
    const el = new Audio(url);
    el.preload = "auto";
    el.onloadedmetadata = () => setDuration(el.duration);
    el.onended = () => setPlaying(false);
    elRef.current = el;
    const ctx = new AudioContext();
    const src = ctx.createMediaElementSource(el);
    const an = ctx.createAnalyser();
    an.fftSize = 2048; an.smoothingTimeConstant = 0.75;
    src.connect(an); an.connect(ctx.destination);
    ctxRef.current = ctx; analyserRef.current = an;
    return () => { el.pause(); ctx.close(); analyserRef.current = null; };
  }, [url]);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const el = elRef.current;
      if (el && !el.paused && el.currentTime >= start + length) { el.pause(); setPlaying(false); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [start, length]);

  async function toggle() {
    const el = elRef.current;
    if (!el) return;
    if (playing) { el.pause(); setPlaying(false); return; }
    await ctxRef.current?.resume();
    if (el.currentTime < start || el.currentTime >= start + length - 0.05) el.currentTime = start;
    await el.play();
    setPlaying(true);
  }
  function stop() { const el = elRef.current; if (el) { el.pause(); el.currentTime = start; } setPlaying(false); }

  /** current time relative to segment start */
  const time = () => (elRef.current ? Math.max(0, elRef.current.currentTime - start) : 0);
  return { elRef, analyserRef, playing, toggle, stop, duration, time };
}
