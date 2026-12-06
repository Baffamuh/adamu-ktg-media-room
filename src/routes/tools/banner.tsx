import { createFileRoute } from "@tanstack/react-router";
import { BannerTool } from "@/components/studio/BannerTool";

export const Route = createFileRoute("/tools/banner")({
  head: () => ({
    meta: [
      { title: "Video Banner Generator — ADAMU KTG Media Room" },
      { name: "description", content: "Video Banner Generator by ADAMU KTG Multimedia Creative Studio, rendered in your browser." },
      { property: "og:title", content: "Video Banner Generator — ADAMU KTG Media Room" },
      { property: "og:description", content: "Video Banner Generator by ADAMU KTG Multimedia Creative Studio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BannerTool,
});
