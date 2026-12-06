import { createFileRoute } from "@tanstack/react-router";
import { AudiogramTool } from "@/components/studio/AudiogramTool";

export const Route = createFileRoute("/tools/audiogram")({
  head: () => ({
    meta: [
      { title: "Audiogram Generator — ADAMU KTG Media Room" },
      { name: "description", content: "Audiogram Generator by ADAMU KTG Multimedia Creative Studio, rendered in your browser." },
      { property: "og:title", content: "Audiogram Generator — ADAMU KTG Media Room" },
      { property: "og:description", content: "Audiogram Generator by ADAMU KTG Multimedia Creative Studio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AudiogramTool,
});
