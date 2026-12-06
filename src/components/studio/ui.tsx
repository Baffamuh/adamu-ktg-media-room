import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Download, Loader2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { downloadBlob } from "@/lib/media/brand";

export function ToolShell({ title, subtitle, controls, preview }: { title: string; subtitle: string; controls: ReactNode; preview: ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-5 flex items-center gap-3">
        <Link to="/" className="inline-flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-card text-foreground hover:bg-accent" aria-label="Back to Media Room">
          <ArrowLeft className="size-4" />
        </Link>
        <div className="min-w-0">
          <h1 className="truncate font-display text-2xl font-extrabold tracking-tight text-foreground">{title}</h1>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-[380px_minmax(0,1fr)]">
        <aside className="space-y-4 rounded-xl border border-border bg-card p-4 lg:max-h-[calc(100vh-140px)] lg:overflow-y-auto">{controls}</aside>
        <section className="min-w-0 space-y-4">{preview}</section>
      </div>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-3 border-b border-border pb-4 last:border-0 last:pb-0">
      <h3 className="text-xs font-bold uppercase tracking-widest text-primary">{title}</h3>
      {children}
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string | undefined }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-foreground">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-hidden focus:ring-2 focus:ring-ring";

export function TextIn(p: { value: string; onChange: (v: string) => void; placeholder?: string; "aria-label"?: string }) {
  return <input className={inputCls} value={p.value} placeholder={p.placeholder} aria-label={p["aria-label"]} onChange={(e) => p.onChange(e.target.value)} />;
}

export function Select<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: [T, string][]; label?: string }) {
  return (
    <select className={inputCls} value={value} aria-label={label} onChange={(e) => onChange(e.target.value as T)}>
      {options.map(([v, l]) => (
        <option key={v} value={v}>{l}</option>
      ))}
    </select>
  );
}

export function Range({ label, value, onChange, min, max, step = 1, unit = "" }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; step?: number; unit?: string }) {
  return (
    <label className="block space-y-1">
      <span className="flex justify-between text-sm text-foreground">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums text-muted-foreground">{Number.isInteger(step) ? value : value.toFixed(2)}{unit}</span>
      </span>
      <input type="range" aria-label={label} className="w-full accent-primary" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

export function ColorIn({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center justify-between gap-2 text-sm font-medium text-foreground">
      {label}
      <input type="color" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="h-8 w-12 cursor-pointer rounded border border-border bg-background" />
    </label>
  );
}

export function FilePick({ label, accept, file, onFile }: { label: string; accept: string; file: File | null; onFile: (f: File | null) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="space-y-1.5">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => ref.current?.click()}>
          <Upload className="size-4" /> {file ? "Replace" : "Upload"}
        </Button>
        <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{file ? file.name : "No file chosen"}</span>
        {file && (
          <button type="button" aria-label={`Remove ${label}`} className="text-muted-foreground hover:text-destructive" onClick={() => onFile(null)}>
            <X className="size-4" />
          </button>
        )}
      </div>
      <input ref={ref} type="file" accept={accept} aria-label={label} className="hidden" onChange={(e) => { onFile(e.target.files?.[0] ?? null); e.target.value = ""; }} />
    </div>
  );
}

export function useObjectUrl(file: File | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) { setUrl(null); return; }
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return url;
}

export function useImage(url: string | null) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!url) { setImg(null); return; }
    const i = new Image();
    i.onload = () => setImg(i);
    i.src = url;
  }, [url]);
  return img;
}

export type ExportState =
  | { status: "idle" }
  | { status: "working"; progress: number; label: string }
  | { status: "done"; blob: Blob; filename: string; info: string }
  | { status: "error"; message: string };

export function useExport() {
  const [state, setState] = useState<ExportState>({ status: "idle" });
  const abort = useRef<AbortController | null>(null);
  async function run(label: string, job: (signal: AbortSignal, progress: (p: number) => void) => Promise<{ blob: Blob; filename: string; info: string }>) {
    abort.current = new AbortController();
    setState({ status: "working", progress: 0, label });
    try {
      const r = await job(abort.current.signal, (p) => setState({ status: "working", progress: p, label }));
      setState({ status: "done", ...r });
    } catch (e) {
      setState({ status: "error", message: e instanceof Error ? e.message : "Export failed" });
    }
  }
  return { state, run, cancel: () => abort.current?.abort(), reset: () => setState({ status: "idle" }) };
}

export function ExportStatus({ x }: { x: ReturnType<typeof useExport> }) {
  const s = x.state;
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => {
    if (s.status !== "done" || !s.blob.type.startsWith("video")) { setPreview(null); return; }
    const u = URL.createObjectURL(s.blob);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [s]);
  if (s.status === "idle") return null;
  return (
    <div className="space-y-3 rounded-xl border border-border bg-card p-4" role="status">
      {s.status === "working" && (
        <>
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 font-medium text-foreground"><Loader2 className="size-4 animate-spin" /> {s.label}</span>
            <span className="tabular-nums text-muted-foreground">{Math.round(s.progress * 100)}%</span>
          </div>
          <Progress value={s.progress * 100} />
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">Rendering in real time — keep this tab open and visible.</p>
            <Button variant="outline" size="sm" onClick={x.cancel}>Cancel</Button>
          </div>
        </>
      )}
      {s.status === "error" && (
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm text-destructive">{s.message}</p>
          <Button variant="outline" size="sm" onClick={x.reset}>Dismiss</Button>
        </div>
      )}
      {s.status === "done" && (
        <>
          <p className="text-sm font-medium text-foreground">Export ready and verified — {s.info} · {(s.blob.size / 1024 / 1024).toFixed(2)} MB</p>
          {preview && <video src={preview} controls className="max-h-64 w-full rounded-md bg-muted" />}
          <Button onClick={() => downloadBlob(s.blob, s.filename)}><Download className="size-4" /> Download {s.filename}</Button>
        </>
      )}
    </div>
  );
}

export function CanvasStage({ canvasRef, ratio, checker }: { canvasRef: React.RefObject<HTMLCanvasElement | null>; ratio: number; checker?: boolean }) {
  return (
    <div className={`flex items-center justify-center rounded-xl border border-border p-3 ${checker ? "bg-checker" : "bg-muted"}`}>
      <canvas ref={canvasRef} className="h-auto max-h-[70vh] w-auto max-w-full rounded-md shadow-lg" style={{ aspectRatio: String(ratio) }} />
    </div>
  );
}
