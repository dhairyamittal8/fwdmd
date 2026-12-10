import { test } from "node:test";
import assert from "node:assert/strict";
import { kvConfig, kvGetJson, kvSetJson } from "../lib/kv.ts";

const env = { UPSTASH_REDIS_REST_URL: "https://x.upstash.io/", UPSTASH_REDIS_REST_TOKEN: "t" };

test("kvConfig: off without env, accepts Upstash and Vercel KV names", () => {
  assert.equal(kvConfig({}), null);
  assert.deepEqual(kvConfig(env), { url: "https://x.upstash.io", token: "t" });
  assert.deepEqual(kvConfig({ KV_REST_API_URL: "https://y", KV_REST_API_TOKEN: "k" }), { url: "https://y", token: "k" });
});

test("kv: does nothing and never calls fetch when unconfigured", async () => {
  const f = (() => assert.fail("fetch called")) as unknown as typeof fetch;
  assert.equal(await kvGetJson("a", {}, f), undefined);
  await kvSetJson("a", { z: 1 }, 60, {}, f);
});

test("kv: get parses stored JSON, set sends SET with EX and a prefixed key", async () => {
  const calls: { body: unknown; auth: string }[] = [];
  const f = (async (_u: string, init: RequestInit) => {
    calls.push({ body: JSON.parse(init.body as string), auth: (init.headers as Record<string, string>).authorization });
    return new Response(JSON.stringify({ result: '{"a":1}' }));
  }) as unknown as typeof fetch;
  assert.deepEqual(await kvGetJson("k", env, f), { a: 1 });
  await kvSetJson("k", { a: 1 }, 3600, env, f);
  assert.deepEqual(calls[0].body, ["GET", "fwdmd:v1:k"]);
  assert.deepEqual(calls[1].body, ["SET", "fwdmd:v1:k", '{"a":1}', "EX", 3600]);
  assert.equal(calls[0].auth, "Bearer t");
});

test("kv: errors, bad status and bad JSON all degrade to undefined", async () => {
  const boom = (async () => { throw new Error("net"); }) as unknown as typeof fetch;
  const bad = (async () => new Response("no", { status: 500 })) as unknown as typeof fetch;
  const junk = (async () => new Response(JSON.stringify({ result: "{not json" }))) as unknown as typeof fetch;
  assert.equal(await kvGetJson("k", env, boom), undefined);
  assert.equal(await kvGetJson("k", env, bad), undefined);
  assert.equal(await kvGetJson("k", env, junk), undefined);
});
