import "server-only";

// In-memory sliding window. Good for one server process; use Redis or the database when running several.
const hits = new Map<string, number[]>();
let lastSweep = 0;

/**
 * Hard ceiling on tracked keys. Login keys are attacker-chosen (any email string), so without a cap a flood
 * of made-up emails would grow this map until the process runs out of memory.
 */
const MAX_KEYS = 50_000;

/** Drop keys whose newest hit is older than an hour, so the map cannot grow without bound. */
function sweep(now: number) {
  if (now - lastSweep < 60_000 && hits.size < MAX_KEYS) return;
  lastSweep = now;
  for (const [key, times] of hits) if (now - (times.at(-1) ?? 0) > 3600_000) hits.delete(key);
  // Still full after expiry: evict the oldest-inserted keys (Map keeps insertion order).
  for (const key of hits.keys()) {
    if (hits.size < MAX_KEYS * 0.9) break;
    hits.delete(key);
  }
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

/** A positive integer from the environment, or the fallback. */
export function envLimit(name: string, fallback: number) {
  const n = Number(process.env[name]);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}
