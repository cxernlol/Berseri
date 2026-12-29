import { test } from "node:test";
import assert from "node:assert/strict";
import { makeTranslator } from "../lib/translation.ts";

test("translates longest matches and treats punctuation literally", () => {
  const translate = makeTranslator([["Produk", "Product"], ["Produk baru", "New product"], ["Rp.", "IDR"]]);
  assert.equal(translate("Produk baru, Produk Rp. 10"), "New product, Product IDR 10");
  assert.equal(translate("RpX"), "RpX");
  assert.equal(makeTranslator([])("unchanged"), "unchanged");
});
