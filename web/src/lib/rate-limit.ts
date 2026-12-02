import "server-only";

// In-memory sliding window. Good for one server process; use Redis or the database when running several.
const hits = new Map<string, number[]>();
let lastSweep = 0;

/** Drop keys whose newest hit is older than an hour, so the map cannot grow without bound. */
function sweep(now: number) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [key, times] of hits) if (now - (times.at(-1) ?? 0) > 3600_000) hits.delete(key);
}

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  sweep(now);
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return { ok: false as const, retryInS: Math.ceil((windowMs - (now - recent[0]!)) / 1000) };
  }
  recent.push(now);
  hits.set(key, recent);
  return { ok: true as const };
}
