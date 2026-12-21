import test from "node:test";
import assert from "node:assert/strict";
import { archivedCategory, categorySuggestions, mergeCatalog, validateCategory } from "../src/categories/categoryCatalog.ts";

test("saved archive state takes precedence over discovered names", () => {
  const entries = mergeCatalog([{ kind: "task", name: "Work", archived: true }], [
    { kind: "task", name: " work " }, { kind: "expense", name: "Work" },
  ]);
  assert.equal(entries.length, 2);
  assert.equal(archivedCategory(entries, "task", "WORK"), true);
  assert.deepEqual(categorySuggestions(entries, "task"), []);
  assert.deepEqual(categorySuggestions(entries, "expense"), ["Work"]);
});

test("validates names within each type and preserves expiry behaviour", () => {
  const entries = [{ kind: "task", name: "Expiry", archived: false }, { kind: "expense", name: "Food", archived: false }];
  assert.ok(validateCategory(" food ", "expense", entries));
  assert.equal(validateCategory("Food", "income", entries), "");
  assert.ok(validateCategory("Renewal", "task", entries, "Expiry"));
  assert.equal(validateCategory("Food", "expense", entries, "Food"), "");
  assert.ok(validateCategory(" ", "task", entries));
});
