import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { apiError, fail, limited, MODEL } from "@/lib/api";
import { EXTRACT_PROMPT } from "@/lib/prompts";
import { ExtractSchema, MAX_CHARS } from "@/lib/schema";

export const maxDuration = 60;

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const enquiry = typeof body?.enquiry === "string" ? body.enquiry.trim() : "";
  if (!enquiry) return fail(400, "Paste an enquiry first.");
  if (enquiry.length > MAX_CHARS) return fail(400, `Keep the enquiry under ${MAX_CHARS} characters.`);
  const blocked = limited(req);
  if (blocked) return blocked;

  try {
    const res = await new Anthropic().beta.messages.parse({
      model: MODEL,
      // Thinking counts toward max_tokens on this model, so the cap leaves room for it.
      max_tokens: 3000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: EXTRACT_PROMPT,
      messages: [{ role: "user", content: `<enquiry>\n${enquiry}\n</enquiry>` }],
      output_config: { effort: "low", format: betaZodOutputFormat(ExtractSchema) },
    });
    if (res.stop_reason !== "end_turn" || !res.parsed_output)
      return fail(502, "Could not read that enquiry. Try again.");
    return Response.json(res.parsed_output);
  } catch (error) {
    return apiError(error);
  }
}
