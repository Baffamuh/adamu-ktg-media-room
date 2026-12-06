import { createFileRoute } from "@tanstack/react-router";
import { EditorTool } from "@/components/studio/EditorTool";

export const Route = createFileRoute("/tools/editor")({
  head: () => ({
    meta: [
      { title: "Mini Video Editor — ADAMU KTG Media Room" },
      { name: "description", content: "Mini Video Editor by ADAMU KTG Multimedia Creative Studio, rendered in your browser." },
      { property: "og:title", content: "Mini Video Editor — ADAMU KTG Media Room" },
      { property: "og:description", content: "Mini Video Editor by ADAMU KTG Multimedia Creative Studio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EditorTool,
});
