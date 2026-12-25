import Anthropic from "@anthropic-ai/sdk";
import { apiError, fail, limited, MODEL } from "@/lib/api";
import { generatePrompt } from "@/lib/prompts";
import { choosePackages, priceText, timeText } from "@/lib/ratecard";
import { FactsSchema, RateCardSchema } from "@/lib/schema";

export const maxDuration = 60;

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const facts = FactsSchema.safeParse(body?.facts);
  const card = RateCardSchema.safeParse(body?.rateCard);
  if (!facts.success || !card.success) return fail(400, "Some fields are missing or too long.");
  const blocked = limited(req);
  if (blocked) return blocked;

  const { business, site, calLink } = card.data;
  const chosenPackages = choosePackages(card.data, facts.data.need).map((p) => ({
    name: p.name,
    includes: p.includes,
    price: priceText(p),
    timeline: timeText(p),
  }));

  try {
    const res = await new Anthropic().beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      system: generatePrompt(business, site),
      messages: [
        {
          role: "user",
          content: `RATE CARD: ${JSON.stringify({ calLink, chosenPackages })}\n\nREVIEWED FACTS: ${JSON.stringify(facts.data)}`,
        },
      ],
    });
    const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("").trim();
    if (res.stop_reason !== "end_turn" || !text)
      return fail(502, "Could not finish the proposal. Try again.");
    return Response.json({ draft: `${text}\n\n---\nDraft for review. Not sent.` });
  } catch (error) {
    return apiError(error);
  }
}
