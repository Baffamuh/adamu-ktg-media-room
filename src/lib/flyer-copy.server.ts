import { GatewayError, PaymentRequiredError, RateLimitError, streamResponse } from "@lovable.dev/ai-gateway";
import { variationsSchema, type CopyBrief, type CopyVariation } from "./flyer-copy";

const CATEGORY = { release: "music release (single, EP or album)", event: "live concert or event", promo: "studio promotion or offer", spotlight: "artist spotlight" };
const TONE = { hype: "high-energy hype", regal: "regal and prestigious", cinematic: "cinematic and moody", direct: "direct and commercial" };

const field = { type: "string" } as const;
const schema = {
  type: "object", additionalProperties: false, required: ["variations"],
  properties: { variations: { type: "array", items: { type: "object", additionalProperties: false,
    required: ["style", "kicker", "title", "subtitle", "details", "cta", "caption"],
    properties: { style: field, kicker: field, title: field, subtitle: field, details: field, cta: field, caption: field } } } },
};

export async function generateFlyerCopy(brief: CopyBrief): Promise<{ variations: CopyVariation[]; error?: string }> {
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: `You write flyer copy for ADAMU KTG MULTIMEDIA, a Northern Nigerian creative studio (tagline "Create • Produce • Inspire"). Style: bold, polished, premium entertainment branding. Return exactly 3 variations with styles "Energetic", "Formal" and "Minimal". Limits: kicker max 3 words uppercase; title max 5 words; subtitle max 8 words; details max 2 short lines separated by a newline; cta max 3 words uppercase; caption is a social post of 1-3 sentences plus 3-6 hashtags. Use only facts from the brief; never invent dates, venues or prices that are not given.`,
      input: [{ role: "user", content: `Flyer type: ${CATEGORY[brief.category]}\nTone: ${TONE[brief.tone]}\nBrief: ${brief.details}` }],
      text: { format: { type: "json_schema", name: "flyer_copy", schema, strict: true } },
    });
    let text = "";
    for await (const ev of stream) {
      if (ev.type === "response.output_text.delta") text += ev.delta;
    }
    const parsed = variationsSchema.safeParse(JSON.parse(text));
    if (!parsed.success) return { variations: [], error: "The AI returned an unexpected answer. Please try again." };
    return { variations: parsed.data.variations.slice(0, 3) };
  } catch (e) {
    console.error(e);
    if (e instanceof PaymentRequiredError) return { variations: [], error: "AI credits have run out for this workspace. You can still type the copy manually." };
    if (e instanceof RateLimitError) return { variations: [], error: "The AI is busy right now. Please wait a moment and try again." };
    if (e instanceof GatewayError) return { variations: [], error: "The AI copy service is unavailable right now. You can still type the copy manually." };
    return { variations: [], error: "Something went wrong generating copy. Please try again." };
  }
}
