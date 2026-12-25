// In memory, so each server instance counts separately and restarts reset it. Fine for a demo.
const WINDOW_MS = 60 * 60 * 1000;
const hits = new Map<string, number[]>();

export function allow(ip: string): boolean {
  const limit = Number(process.env.RATE_LIMIT ?? 10);
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= limit) return false;
  recent.push(now);
  hits.set(ip, recent);
  return true;
}
