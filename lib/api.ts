import Anthropic from "@anthropic-ai/sdk";
import { allow } from "./ratelimit";

export const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-opus-5-6";

// Haiku models have no server-side refusal fallback, so only ask for it elsewhere.
export const FALLBACKS = MODEL.includes("haiku")
  ? {}
  : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const };

export const fail = (status: number, error: string) => Response.json({ error }, { status });

/** Returns a 429 response if this visitor is over the limit. */
export function limited(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  return allow(ip) ? null : fail(429, "You've used all the demo runs for this hour. Try again later.");
}

export function apiError(error: unknown) {
  console.error(error);
  if (error instanceof Anthropic.AuthenticationError)
    return fail(500, "The server's Anthropic API key is missing or wrong.");
  if (error instanceof Anthropic.RateLimitError)
    return fail(429, "The AI service is busy. Try again in a minute.");
  return fail(502, "The AI service could not finish. Please try again.");
}
