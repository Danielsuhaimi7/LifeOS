import test from "node:test";
import assert from "node:assert/strict";
import { allocationAmount, allocationTotals, parseAllocationPlans } from "../src/finance/allocationModel.ts";

test("allocation amounts use integer sen", () => {
  assert.equal(allocationAmount("12.50"), 1250);
  assert.equal(allocationAmount("0"), 0);
  for (const value of ["-1", "1.234", "", "abc"]) assert.equal(allocationAmount(value), null);
});

test("allocation totals show over allocation", () => {
  assert.deepEqual(allocationTotals({ incomeSen: 10000, allocations: [{ id: "a", name: "Bills", amountSen: 12000 }] }), { allocated: 12000, remaining: -2000 });
});

test("stored plans discard invalid months and rows", () => {
  const plans = parseAllocationPlans({ bad: {}, "2026-12": { incomeSen: 10000, allocations: [
    { id: "a", name: "Bills", amountSen: 3000 }, { id: "a", name: "Duplicate", amountSen: 1 },
    { id: "b", name: "", amountSen: 1 },
  ] } });
  assert.deepEqual(plans, { "2026-12": { incomeSen: 10000, allocations: [{ id: "a", name: "Bills", amountSen: 3000 }] } });
});
