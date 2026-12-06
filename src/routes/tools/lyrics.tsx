import { createFileRoute } from "@tanstack/react-router";
import { LyricsTool } from "@/components/studio/LyricsTool";

export const Route = createFileRoute("/tools/lyrics")({
  head: () => ({
    meta: [
      { title: "Lyrics Video Generator — ADAMU KTG Media Room" },
      { name: "description", content: "Lyrics Video Generator by ADAMU KTG Multimedia Creative Studio, rendered in your browser." },
      { property: "og:title", content: "Lyrics Video Generator — ADAMU KTG Media Room" },
      { property: "og:description", content: "Lyrics Video Generator by ADAMU KTG Multimedia Creative Studio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LyricsTool,
});
