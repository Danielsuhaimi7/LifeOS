import test from "node:test";
import assert from "node:assert/strict";
import { matchesTaskView } from "../src/tasks/taskOrdering.ts";

test("task views distinguish dates and completed tasks", () => {
  const today = "2026-12-20";
  assert.equal(matchesTaskView("today", false, today, today), true);
  assert.equal(matchesTaskView("upcoming", false, "2026-12-21", today), true);
  assert.equal(matchesTaskView("overdue", false, "2026-12-19", today), true);
  assert.equal(matchesTaskView("today", true, today, today), false);
  assert.equal(matchesTaskView("completed", true, today, today), true);
  assert.equal(matchesTaskView("overdue", false, "", today), false);
});
