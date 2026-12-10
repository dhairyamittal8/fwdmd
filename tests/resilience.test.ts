import { test } from "node:test";
import assert from "node:assert/strict";
import { makeBreaker, makeCache, normalizeForKey } from "../lib/resilience.ts";

test("breaker: hard failures stay open 10 min, soft ones 1 min, then close", () => {
  let t = 0;
  const b = makeBreaker(() => t);
  assert.equal(b.isOpen("claude"), false);
  b.trip("claude", 400); // e.g. no credit
  b.trip("gemini", 429);
  t = 59_000;
  assert.equal(b.isOpen("claude"), true);
  assert.equal(b.isOpen("gemini"), true);
  t = 61_000;
  assert.equal(b.isOpen("gemini"), false);
  assert.equal(b.isOpen("claude"), true);
  t = 601_000;
  assert.equal(b.isOpen("claude"), false);
});

test("breaker: reset closes it; unknown status is treated as soft", () => {
  const t = 0;
  const b = makeBreaker(() => t);
  b.trip("x", undefined);
  assert.equal(b.isOpen("x"), true);
  b.reset("x");
  assert.equal(b.isOpen("x"), false);
});

test("cache: hit, TTL expiry, size bound evicts the least recently used", () => {
  let t = 0;
  const c = makeCache<number>(2, 1000, () => t);
  c.set("a", 1);
  c.set("b", 2);
  assert.equal(c.get("a"), 1); // a is now most recent
  c.set("c", 3); // evicts b
  assert.equal(c.get("b"), undefined);
  assert.equal(c.get("a"), 1);
  assert.equal(c.get("c"), 3);
  t = 1001;
  assert.equal(c.get("a"), undefined);
});

test("key normalisation merges spacing and case but not different text", () => {
  assert.equal(normalizeForKey("  Garlic   cures\nCOVID "), normalizeForKey("garlic cures covid"));
  assert.notEqual(normalizeForKey("garlic cures covid"), normalizeForKey("garlic prevents covid"));
  assert.equal(normalizeForKey("पपीते का पत्ता"), normalizeForKey("पपीते  का  पत्ता"));
});
