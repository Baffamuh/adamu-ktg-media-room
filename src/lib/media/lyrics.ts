export type LyricLine = { time: number | null; text: string };

const TAG = /^\s*\[(\d{1,2}):(\d{1,2}(?:\.\d{1,3})?)\]\s*(.*)$/;

/** Parses plain text or LRC ("[01:23.45] line"). */
export function parseLyrics(src: string): LyricLine[] {
  return src
    .split("\n")
    .map((raw) => {
      const m = TAG.exec(raw);
      if (m) return { time: Number(m[1]) * 60 + Number(m[2]), text: (m[3] ?? "").trim() };
      return { time: null, text: raw.trim() };
    })
    .filter((l) => l.text.length > 0);
}

export function toLrc(lines: LyricLine[]): string {
  return lines
    .map((l) => {
      if (l.time == null) return l.text;
      const m = Math.floor(l.time / 60);
      const s = (l.time - m * 60).toFixed(2).padStart(5, "0");
      return `[${String(m).padStart(2, "0")}:${s}] ${l.text}`;
    })
    .join("\n");
}

/** Index of the line active at time t (absolute song time), or -1. */
export function activeLine(lines: LyricLine[], t: number): number {
  let idx = -1;
  for (let i = 0; i < lines.length; i++) {
    const tm = lines[i]?.time;
    if (tm != null && tm <= t) idx = i;
  }
  return idx;
}
