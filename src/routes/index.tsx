import { createFileRoute, Link } from "@tanstack/react-router";
import { AudioWaveform, Film, Image as ImageIcon, Megaphone, Music2, PanelBottom } from "lucide-react";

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
  { to: "/tools/flyer", title: "Branded Flyer Generator", desc: "Music releases, events and promotions. PNG/JPG in post, square and story sizes.", icon: ImageIcon, out: "PNG · JPG" },
  { to: "/tools/audiogram", title: "Audiogram Generator", desc: "Upload a song, add cover art and details, export an animated waveform video.", icon: AudioWaveform, out: "MP4 / WebM" },
  { to: "/tools/lyrics", title: "Lyrics Video Generator", desc: "Tap-to-sync or paste LRC timings for synchronized, animated lyric videos.", icon: Music2, out: "MP4 / WebM" },
  { to: "/tools/banner", title: "Video Banner Generator", desc: "Animated lower-thirds and name straps with transparent, solid or green-screen backgrounds.", icon: PanelBottom, out: "WebM alpha · MP4" },
  { to: "/tools/editor", title: "Mini Video Editor", desc: "Trim, crop to any aspect ratio, text animations, logo, music, fades and live preview.", icon: Film, out: "MP4 / WebM" },
  { to: "/tools/ticker", title: "Scrolling Headline Ticker", desc: "Continuous right-to-left news ticker with speed, colours, position and transparency.", icon: Megaphone, out: "WebM alpha · MP4" },
] as const;

function Dashboard() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <section className="mb-8 overflow-hidden rounded-2xl bg-brand p-6 text-primary-foreground sm:p-10">
        <div className="grid items-center gap-6 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.3em] text-primary-foreground/80">Media Room</p>
            <h1 className="font-display text-3xl font-black leading-tight sm:text-5xl">Create. Produce. <span className="italic">Inspire.</span></h1>
            <p className="mt-3 max-w-xl text-sm opacity-85 sm:text-base">Pick a tool to make on-brand content. Your files never leave this device — everything is rendered right in the browser.</p>
          </div>
          <img src="/brand/adamu-ktg-logo.png" alt="" width={160} height={160} className="hidden size-40 rounded-full bg-card shadow-2xl sm:block" />
        </div>
      </section>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((t) => (
          <Link key={t.to} to={t.to} className="group flex flex-col rounded-xl border border-border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary hover:shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <span className="flex size-12 items-center justify-center rounded-lg bg-navy text-primary-foreground group-hover:bg-primary"><t.icon className="size-6" /></span>
              <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">{t.out}</span>
            </div>
            <h2 className="font-display text-lg font-extrabold text-foreground">{t.title}</h2>
            <p className="mt-1 flex-1 text-sm text-muted-foreground">{t.desc}</p>
            <span className="mt-4 text-sm font-semibold text-primary">Open tool →</span>
          </Link>
        ))}
      </div>
    </main>
  );
}
