import { z } from "zod";

export const copyBriefSchema = z.object({
  category: z.enum(["release", "event", "promo", "spotlight"]),
  tone: z.enum(["hype", "regal", "cinematic", "direct"]),
  details: z.string().trim().min(3).max(1500),
});
export type CopyBrief = z.infer<typeof copyBriefSchema>;

export const variationSchema = z.object({
  style: z.string(),
  kicker: z.string(),
  title: z.string(),
  subtitle: z.string(),
  details: z.string(),
  cta: z.string(),
  caption: z.string(),
});
export type CopyVariation = z.infer<typeof variationSchema>;
export const variationsSchema = z.object({ variations: z.array(variationSchema).min(1) });

export const QUICK_PROMPTS: { label: string; brief: CopyBrief }[] = [
  { label: "Friday single drop", brief: { category: "release", tone: "hype", details: "New single by an Afro-pop artist from Kano, out this Friday on all streaming platforms." } },
  { label: "Weekend live show", brief: { category: "event", tone: "hype", details: "Live concert this Saturday at 7PM in Kano, featuring headline artists and special guests. Tickets available now." } },
  { label: "Studio recording discount", brief: { category: "promo", tone: "direct", details: "ADAMU KTG Multimedia studio: 30% off recording and music video production sessions this month only." } },
  { label: "Artist spotlight", brief: { category: "spotlight", tone: "cinematic", details: "Introducing a rising Northern Nigerian artist blending Hausa melodies with modern Afrobeats." } },
];
