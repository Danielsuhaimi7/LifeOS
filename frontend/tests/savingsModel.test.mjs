import test from "node:test";
import assert from "node:assert/strict";
import { parseSavingsAmount, savingsProgress, validateSavingsGoal } from "../src/finance/savingsModel.ts";

test("parses savings amounts in sen", () => {
  assert.equal(parseSavingsAmount("250.05"), 25005);
  assert.equal(parseSavingsAmount("0"), null);
  assert.equal(parseSavingsAmount("1.234"), null);
  assert.equal(parseSavingsAmount("-2"), null);
});

test("validates goal names, targets and dates", () => {
  const goal = { name: "Emergency fund", targetSen: 500000, targetDate: "2028-02-29", archived: false };
  assert.equal(validateSavingsGoal(goal), null);
  assert.ok(validateSavingsGoal({ ...goal, name: " " }));
  assert.ok(validateSavingsGoal({ ...goal, targetSen: 0 }));
  assert.ok(validateSavingsGoal({ ...goal, targetDate: "2027-02-29" }));
});

test("shows remaining savings and caps completed progress", () => {
  assert.deepEqual(savingsProgress(250000, 500000), { remainingSen: 250000, percent: 50, complete: false });
  assert.deepEqual(savingsProgress(550000, 500000), { remainingSen: 0, percent: 100, complete: true });
});
