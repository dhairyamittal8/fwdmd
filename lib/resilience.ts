// Small in-memory helpers for the public endpoint. Pure, no path aliases, so `node --test` can import them.
// Per server instance and best effort: they cut cost and latency, they are not a source of truth.

/** Remembers which AI providers just failed so the next requests skip them instead of waiting on a doomed call. */
export function makeBreaker(now: () => number = Date.now) {
  const until = new Map<string, number>();
  return {
    isOpen: (name: string) => (until.get(name) ?? 0) > now(),
    /** Bad key, no credit, wrong model: retrying soon won't help, so stay away longer than for a rate limit or outage. */
    trip(name: string, status: number | undefined) {
      const hard = status !== undefined && [400, 401, 402, 403, 404].includes(status);
      until.set(name, now() + (hard ? 10 * 60_000 : 60_000));
    },
    reset: (name: string) => void until.delete(name),
  };
}

/** Normalises a forward so trivially different copies (spacing, case, trailing whitespace) share one cache key. */
export function normalizeForKey(text: string): string {
  return text.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
}

/** Tiny TTL + size-bounded cache. Viral forwards repeat verbatim, so this saves most AI calls. Holds results only. */
export function makeCache<T>(max = 500, ttlMs = 6 * 60 * 60_000, now: () => number = Date.now) {
  const m = new Map<string, { v: T; exp: number }>();
  return {
    get(k: string): T | undefined {
      const e = m.get(k);
      if (!e) return undefined;
      if (e.exp <= now()) {
        m.delete(k);
        return undefined;
      }
      m.delete(k); // refresh recency
      m.set(k, e);
      return e.v;
    },
    set(k: string, v: T) {
      m.delete(k);
      m.set(k, { v, exp: now() + ttlMs });
      if (m.size > max) m.delete(m.keys().next().value as string);
    },
    get size() {
      return m.size;
    },
  };
}
