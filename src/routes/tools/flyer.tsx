import { createFileRoute } from "@tanstack/react-router";
import { FlyerTool } from "@/components/studio/FlyerTool";

export const Route = createFileRoute("/tools/flyer")({
  head: () => ({
    meta: [
      { title: "Branded Flyer Generator — ADAMU KTG Media Room" },
      { name: "description", content: "Branded Flyer Generator by ADAMU KTG Multimedia Creative Studio, rendered in your browser." },
      { property: "og:title", content: "Branded Flyer Generator — ADAMU KTG Media Room" },
      { property: "og:description", content: "Branded Flyer Generator by ADAMU KTG Multimedia Creative Studio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FlyerTool,
});
