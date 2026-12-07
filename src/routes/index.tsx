import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, ShieldCheck, Clapperboard, AudioWaveform, Film, Image as ImageIcon, Megaphone, Music2, PanelBottom } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Media Room — ADAMU KTG Multimedia Creative Studio" },
      { name: "description", content: "Six branded creative tools: flyers, audiograms, lyric videos, video banners, a mini video editor and a scrolling headline ticker." },
      { property: "og:title", content: "Media Room — ADAMU KTG Multimedia" },
      { property: "og:description", content: "Create • Produce • Inspire — branded media tools in your browser." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

const tools = [
  { to: "/tools/flyer", title: "Branded Flyer Generator", desc: "Four distinct layouts for releases, events, promotions and editorial stories.", icon: ImageIcon, out: "PNG · JPG" },
  { to: "/tools/audiogram", title: "Audiogram Generator", desc: "Upload a song, add cover art and details, export an animated waveform video.", icon: AudioWaveform, out: "MP4 / WebM" },
  { to: "/tools/lyrics", title: "Lyrics Video Generator", desc: "Tap-to-sync or paste LRC timings for synchronized, animated lyric videos.", icon: Music2, out: "MP4 / WebM" },
  { to: "/tools/banner", title: "Video Banner Generator", desc: "Animated lower-thirds and name straps with transparent, solid or green-screen backgrounds.", icon: PanelBottom, out: "WebM alpha · MP4" },
  { to: "/tools/editor", title: "Mini Video Editor", desc: "Edit the complete video, preserve its dimensions, and add an automatic headline ticker.", icon: Film, out: "MP4 / WebM" },
  { to: "/tools/ticker", title: "Scrolling Headline Ticker", desc: "Continuous right-to-left news ticker with speed, colours, position and transparency.", icon: Megaphone, out: "WebM alpha · MP4" },
] as const;

function Dashboard() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:py-10">
      <div className="mb-6 flex items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Your creative workspace</p><h1 className="mt-1 font-display text-2xl font-extrabold text-foreground">Media Room</h1></div><span className="flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-2 text-xs text-muted-foreground"><ShieldCheck className="size-4 text-primary" /> On-device & private</span></div>
      <section className="relative mb-8 overflow-hidden rounded-3xl bg-brand p-7 text-primary-foreground sm:p-10">
        <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_0.7fr]">
          <div>
            <p className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em]"><span className="h-px w-8 bg-primary" /> ADAMU KTG Creative Studio</p>
            <h2 className="max-w-2xl font-display text-4xl font-black leading-[1.08] tracking-tight sm:text-6xl">Your vision.<br />Our tools.<br /><span className="text-primary-foreground/65">Endless possibilities.</span></h2>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-primary-foreground/80">From a new release to your next broadcast. Create branded artwork and full-length videos in one private workspace.</p>
            <Link to="/tools/editor" className="mt-6 inline-flex items-center gap-3 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground transition hover:bg-primary/90"><Clapperboard className="size-4" /> Start editing a video <ArrowUpRight className="size-4" /></Link>
          </div>
          <div className="hidden rounded-2xl border border-primary-foreground/15 bg-navy-deep/60 p-5 lg:block" aria-hidden="true">
            <div className="mb-4 flex justify-between text-[10px] uppercase tracking-widest text-primary-foreground/65"><span>Creative preview</span><span>ADAMU KTG</span></div>
            <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-lg bg-navy"><div className="absolute -right-10 -top-16 size-56 rotate-45 bg-primary/30" /><img src="/brand/adamu-ktg-logo.png" alt="" width={140} height={140} className="relative size-32 rounded-full bg-card shadow-xl" /><div className="absolute inset-x-0 bottom-0 flex text-[9px] font-bold"><span className="bg-primary px-3 py-2">HEADLINES</span><span className="flex-1 bg-navy-deep px-3 py-2">CREATE • PRODUCE • INSPIRE</span></div></div>
            <div className="mt-4 flex h-9 gap-1">{[1, 2, 3, 4, 5, 6, 7, 8].map(n => <div key={n} className={`flex-1 rounded-sm ${n < 4 ? "bg-primary/60" : "bg-primary-foreground/15"}`} />)}</div>
            <div className="mt-2 h-4 rounded-sm bg-primary-foreground/10" />
          </div>
        </div>
      </section>
      <div className="mb-5 flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-widest text-primary">Made for your next project</p><h2 className="mt-1 font-display text-2xl font-extrabold text-foreground">The creative toolkit</h2></div><span className="text-xs text-muted-foreground">06 tools · One studio</span></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((t, i) => (
          <Link key={t.to} to={t.to} className="group flex flex-col rounded-2xl border border-border bg-card p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-ring">
            <div className="mb-5 flex items-center justify-between"><span className="flex size-12 items-center justify-center rounded-xl bg-accent text-secondary transition group-hover:bg-primary group-hover:text-primary-foreground"><t.icon className="size-6" /></span><span className="font-display text-3xl font-extrabold text-muted-foreground/25">0{i + 1}</span></div>
            <h3 className="font-display text-base font-extrabold text-foreground">{t.title}</h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{t.desc}</p>
            <div className="mt-6 flex items-center justify-between border-t border-border pt-4"><span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{t.out}</span><span className="flex items-center gap-1 text-xs font-bold text-primary">Open studio <ArrowUpRight className="size-4" /></span></div>
          </Link>
        ))}
      </div>
      <div className="mt-8 grid gap-4 rounded-2xl border border-border bg-card p-5 text-sm sm:grid-cols-3"><p><span className="mb-1 block font-bold text-foreground">01 · Bring your media</span><span className="text-muted-foreground">Upload directly from your device.</span></p><p><span className="mb-1 block font-bold text-foreground">02 · Make it yours</span><span className="text-muted-foreground">Fine-tune the layout, sound and branding.</span></p><p><span className="mb-1 block font-bold text-foreground">03 · Preview & export</span><span className="text-muted-foreground">Review the result before downloading.</span></p></div>
    </main>
  );
}
