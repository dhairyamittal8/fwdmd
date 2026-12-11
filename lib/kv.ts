// Optional shared cache over Upstash Redis' REST API (free tier; also what Vercel's "KV"/Upstash integration injects).
// Off unless the env vars exist. Every call is time-boxed and swallows errors: a broken cache must never break a check.
// Stores check RESULTS only, keyed by a hash of the normalised forward; never the forward text itself.
type Env = Record<string, string | undefined>;
type Fetch = typeof fetch;

const PREFIX = "fwdmd:v1:";
const TIMEOUT_MS = 800;

export function kvConfig(env: Env = process.env): { url: string; token: string } | null {
  const url = env.UPSTASH_REDIS_REST_URL ?? env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN ?? env.KV_REST_API_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

/** Run one Redis command. Returns undefined when the store is off or the call fails. */
export async function kvCommand(args: (string | number)[], env: Env, f: Fetch): Promise<unknown> {
  const cfg = kvConfig(env);
  if (!cfg) return undefined;
  try {
    const res = await f(cfg.url, {
      method: "POST",
      headers: { authorization: `Bearer ${cfg.token}`, "content-type": "application/json" },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return undefined;
    return ((await res.json()) as { result?: unknown }).result;
  } catch {
    return undefined;
  }
}

export async function kvGetJson<T>(key: string, env: Env = process.env, f: Fetch = fetch): Promise<T | undefined> {
  const r = await kvCommand(["GET", PREFIX + key], env, f);
  if (typeof r !== "string") return undefined;
  try {
    return JSON.parse(r) as T;
  } catch {
    return undefined;
  }
}

export async function kvSetJson(key: string, value: unknown, ttlSec: number, env: Env = process.env, f: Fetch = fetch): Promise<void> {
  await kvCommand(["SET", PREFIX + key, JSON.stringify(value), "EX", ttlSec], env, f);
}
