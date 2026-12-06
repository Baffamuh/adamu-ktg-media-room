import { createFileRoute } from "@tanstack/react-router";
import { TickerTool } from "@/components/studio/TickerTool";

export const Route = createFileRoute("/tools/ticker")({
  head: () => ({
    meta: [
      { title: "Scrolling Headline Ticker — ADAMU KTG Media Room" },
      { name: "description", content: "Scrolling Headline Ticker by ADAMU KTG Multimedia Creative Studio, rendered in your browser." },
      { property: "og:title", content: "Scrolling Headline Ticker — ADAMU KTG Media Room" },
      { property: "og:description", content: "Scrolling Headline Ticker by ADAMU KTG Multimedia Creative Studio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TickerTool,
});
