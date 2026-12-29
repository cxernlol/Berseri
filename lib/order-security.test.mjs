import { test } from "node:test";
import assert from "node:assert/strict";
import { isOrderToken } from "./order-access.ts";
import { readJson } from "./read-json.ts";

test("accepts only version 4 order UUIDs", () => {
  assert.equal(isOrderToken("123e4567-e89b-42d3-a456-426614174000"), true);
  assert.equal(isOrderToken("KB-20261229-123456789ABC"), false);
  assert.equal(isOrderToken(null), false);
});

test("bounds request bodies before parsing", async () => {
  const request = (body) => new Request("https://example.test", { method: "POST", body });
  assert.deepEqual(await readJson(request('{"ok":true}'), 20), { ok: true });
  await assert.rejects(readJson(request("x".repeat(21)), 20));
  await assert.rejects(readJson(request("{"), 20));
});
