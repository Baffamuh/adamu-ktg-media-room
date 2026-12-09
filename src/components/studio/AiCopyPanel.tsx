import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Copy, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createFlyerCopy } from "@/lib/flyer-copy.functions";
import { QUICK_PROMPTS, type CopyBrief, type CopyVariation } from "@/lib/flyer-copy";
import { Field, Section, Select, inputCls } from "./ui";

export function AiCopyPanel({ onApply }: { onApply: (v: CopyVariation) => void }) {
  const [category, setCategory] = useState<CopyBrief["category"]>("release");
  const [tone, setTone] = useState<CopyBrief["tone"]>("hype");
  const [details, setDetails] = useState("");
  const [copied, setCopied] = useState<number | null>(null);
  const gen = useServerFn(createFlyerCopy);
  const m = useMutation({ mutationFn: (b: CopyBrief) => gen({ data: b }) });
  const run = (b: CopyBrief) => { setCategory(b.category); setTone(b.tone); setDetails(b.details); m.mutate(b); };
  const result = m.data;
  const error = result?.error ?? (m.error ? "Could not reach the AI copy service. Please try again." : null);

  return (
    <Section title="Write with AI">
      <p className="text-xs text-muted-foreground">Describe your release or event and get 3 on-brand copy options.</p>
      <div className="flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((q) => <button key={q.label} type="button" disabled={m.isPending} onClick={() => run(q.brief)} className="rounded-full border border-border px-2.5 py-1 text-[11px] font-semibold hover:border-primary disabled:opacity-50">{q.label}</button>)}
      </div>
      <Field label="Flyer type"><Select label="Flyer type" value={category} onChange={setCategory} options={[["release", "Music release"], ["event", "Live event"], ["promo", "Studio promotion"], ["spotlight", "Artist spotlight"]]} /></Field>
      <Field label="Tone"><Select label="Tone" value={tone} onChange={setTone} options={[["hype", "High energy"], ["regal", "Prestigious"], ["cinematic", "Cinematic"], ["direct", "Direct"]]} /></Field>
      <Field label="Details"><textarea className={inputCls} rows={4} maxLength={1500} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Title, artist, date, venue, where to stream or buy tickets…" aria-label="AI brief" /></Field>
      <Button type="button" disabled={m.isPending || details.trim().length < 3} onClick={() => m.mutate({ category, tone, details })}>
        {m.isPending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />} {m.isPending ? "Writing…" : "Generate copy"}
      </Button>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      {result?.variations.map((v, i) => (
        <div key={i} className="space-y-1.5 rounded-xl border border-border bg-background p-3 text-xs">
          <span className="text-[10px] font-bold uppercase tracking-wide text-primary">{v.style}</span>
          <p className="font-bold text-primary">{v.kicker}</p>
          <p className="text-sm font-black uppercase">{v.title}</p>
          <p className="font-semibold">{v.subtitle}</p>
          <p className="whitespace-pre-line text-muted-foreground">{v.details}</p>
          <p className="font-bold">{v.cta}</p>
          <p className="rounded-md bg-muted p-2 text-muted-foreground">{v.caption}</p>
          <div className="flex gap-2 pt-1">
            <Button size="sm" type="button" onClick={() => onApply(v)}>Apply to flyer</Button>
            <Button size="sm" variant="outline" type="button" onClick={() => { void navigator.clipboard.writeText(v.caption); setCopied(i); }}><Copy className="size-3" /> {copied === i ? "Copied" : "Copy caption"}</Button>
          </div>
        </div>
      ))}
    </Section>
  );
}
