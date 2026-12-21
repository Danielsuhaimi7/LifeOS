import test from "node:test";
import assert from "node:assert/strict";
import { moveChecklistItem } from "../src/components/checklistOrder.ts";

test("checked items move to the bottom and unchecked items move to the top", () => {
  const items = [{ text: "Meals", checked: false }, { text: "Spending", checked: false }, { text: "Gym", checked: true }];
  const checked = moveChecklistItem(items.map((item, index) => index === 0 ? { ...item, checked: true } : item), 0, true);
  assert.deepEqual(checked.map((item) => item.text), ["Spending", "Gym", "Meals"]);
  const unchecked = moveChecklistItem(checked.map((item, index) => index === 1 ? { ...item, checked: false } : item), 1, false);
  assert.deepEqual(unchecked.map((item) => item.text), ["Gym", "Spending", "Meals"]);
  assert.equal(items[0].checked, false);
});
