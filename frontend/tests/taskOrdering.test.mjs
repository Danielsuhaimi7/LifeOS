import test from "node:test";
import assert from "node:assert/strict";
import { compareCompletion } from "../src/tasks/taskOrdering.ts";

test("completed tasks sort after open tasks while preserving order within each group", () => {
  const tasks = [{ title: "First", done: true }, { title: "Second", done: false }, { title: "Third", done: true }, { title: "Fourth", done: false }];
  tasks.sort((a, b) => compareCompletion(a.done, b.done));
  assert.deepEqual(tasks.map((item) => item.title), ["Second", "Fourth", "First", "Third"]);
});
