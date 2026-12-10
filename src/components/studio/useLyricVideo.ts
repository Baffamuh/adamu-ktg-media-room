import { useEffect, useRef, useState } from "react";
import { backgroundTime } from "@/lib/media/song-styles";

/** A muted background follows the audio clock; its soundtrack is never mixed in. */
export function useLyricVideo(url: string | null, playing: boolean, songTime: () => number) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const timeRef = useRef(songTime); timeRef.current = songTime;
  const [error, setError] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  useEffect(() => {
    setError(null); setDuration(0);
    if (!url) { ref.current = null; return; }
    const v = document.createElement("video");
    v.muted = true; v.playsInline = true; v.preload = "auto";
    v.onloadedmetadata = () => {
      if (Number.isFinite(v.duration)) setDuration(v.duration);
      else setError("Background video has no readable duration. Try an MP4 H.264 file.");
    };
    v.onerror = () => setError("This background video cannot play here. Try MP4 H.264 or WebM.");
    v.src = url; ref.current = v;
    return () => { v.pause(); v.onloadedmetadata = null; v.onerror = null; v.removeAttribute("src"); v.load(); ref.current = null; };
  }, [url]);
  useEffect(() => {
    const v = ref.current; if (!v) return;
    let raf = 0, failed = false;
    const loop = () => {
      if (v.readyState >= 2 && Number.isFinite(v.duration)) {
        const target = backgroundTime(timeRef.current(), v.duration);
        if (!v.seeking && Math.abs(v.currentTime - target) > 0.25) v.currentTime = target;
        if (playing && target < v.duration - 0.06 && !failed) {
          if (v.paused) void v.play().catch(() => { failed = true; setError("Background playback failed. Replace the video or use a photo."); });
        } else v.pause();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); v.pause(); };
  }, [url, playing]);
  return { ref, error, duration };
}
