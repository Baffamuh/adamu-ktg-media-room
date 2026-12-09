import { createServerFn } from "@tanstack/react-start";
import { copyBriefSchema, type CopyVariation } from "./flyer-copy";
import { generateFlyerCopy } from "./flyer-copy.server";

export const createFlyerCopy = createServerFn({ method: "POST" })
  .inputValidator((d) => copyBriefSchema.parse(d))
  .handler(async ({ data }): Promise<{ variations: CopyVariation[]; error?: string }> => generateFlyerCopy(data));
