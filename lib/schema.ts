import { z } from "zod";

export const MAX_CHARS = 2000;
export const NEEDS = ["website", "assistant", "automation", "other"] as const;

export const ExtractSchema = z.object({
  isSpam: z.boolean(),
  tooVague: z.boolean(),
  businessName: z.string().nullable(),
  businessType: z.string().nullable(),
  city: z.string().nullable(),
  need: z.array(z.enum(NEEDS)),
  currentSituation: z.string().nullable(),
  mustHaves: z.array(z.string()),
  budgetHint: z.string().nullable(),
  deadline: z.string().nullable(),
  gaps: z.array(z.string()),
});
export type Extracted = z.infer<typeof ExtractSchema>;

const text = z.string().max(MAX_CHARS).nullable();
const list = z.array(z.string().max(300)).max(20);

export const FactsSchema = z
  .object({
    businessName: text,
    businessType: text,
    city: text,
    need: z.array(z.enum(NEEDS)).max(NEEDS.length),
    currentSituation: text,
    mustHaves: list,
    budgetHint: text,
    deadline: text,
    gaps: list,
  })
  .refine((f) => JSON.stringify(f).length <= MAX_CHARS * 2, "Facts are too long.");
export type Facts = z.infer<typeof FactsSchema>;

export const RateCardSchema = z.object({
  business: z.string().min(1).max(100),
  site: z.string().max(100),
  calLink: z.string().max(200),
  packages: z
    .array(
      z.object({
        id: z.string().max(40),
        name: z.string().max(100),
        includes: z.array(z.string().max(200)).max(10),
        priceMin: z.number().int().nonnegative(),
        priceMax: z.number().int().nonnegative(),
        timeMin: z.number().int().nonnegative(),
        timeMax: z.number().int().nonnegative(),
        timeUnit: z.enum(["days", "weeks"]),
      }),
    )
    .max(6),
});
