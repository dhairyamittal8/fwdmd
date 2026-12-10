import { test } from "node:test";
import assert from "node:assert/strict";
import { sharedText } from "../lib/share.ts";

test("prefills from text, de-duplicates title and url, and trims", () => {
  assert.equal(sharedText("?text=%20garlic%20cures%20covid%20"), "garlic cures covid");
  assert.equal(sharedText("?title=a&text=a&url=http%3A%2F%2Fx.test"), "a\nhttp://x.test");
  assert.equal(sharedText(""), "");
  assert.equal(sharedText("?text=" + "a".repeat(7000)).length, 6000);
});

test("handles Hindi text and ignores unrelated params", () => {
  assert.equal(sharedText("?utm=1&text=" + encodeURIComponent("हल्दी से कैंसर ठीक")), "हल्दी से कैंसर ठीक");
});
