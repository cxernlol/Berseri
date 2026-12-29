import { test } from "node:test";
import assert from "node:assert/strict";
import { canOptimizeProductImage } from "./product-image.ts";

test("optimizes configured hosts and leaves other image sources direct", () => {
  assert.equal(canOptimizeProductImage("https://images.unsplash.com/photo-123?w=800"), true);
  assert.equal(canOptimizeProductImage("https://abc.supabase.co/storage/v1/object/public/product-images/a.jpg"), true);
  assert.equal(canOptimizeProductImage("https://example.com/photo.jpg"), false);
  assert.equal(canOptimizeProductImage("https://abc.supabase.co/storage/v1/object/sign/avatars/a.jpg"), false);
  assert.equal(canOptimizeProductImage("http://images.unsplash.com/photo.jpg"), false);
  assert.equal(canOptimizeProductImage("invalid"), false);
});
