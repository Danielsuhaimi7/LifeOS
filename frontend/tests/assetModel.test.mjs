import test from "node:test";
import assert from "node:assert/strict";
import { parseAssetValue, validateAsset } from "../src/finance/assetModel.ts";

const asset = { name: "Car", type: "vehicle", valueSen: 12500000, valuedOn: "2026-12-20", note: null, archived: false };

test("parses MYR valuations into integer sen, including zero", () => {
  assert.equal(parseAssetValue("125000.25"), 12500025);
  assert.equal(parseAssetValue("0"), 0);
  for (const value of ["-1", "1.234", "", "Infinity", "100000000"]) assert.equal(parseAssetValue(value), null);
});

test("validates asset details and valuation dates", () => {
  assert.equal(validateAsset(asset), null);
  for (const change of [{ name: " " }, { type: "unknown" }, { valueSen: -1 }, { valuedOn: "2026-02-30" }, { note: "a".repeat(501) }]) {
    assert.equal(typeof validateAsset({ ...asset, ...change }), "string");
  }
});
