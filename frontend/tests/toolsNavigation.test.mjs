import test from "node:test";
import assert from "node:assert/strict";
import { toolGroups, toolLocalHref } from "../src/navigation/toolsNavigation.ts";

test("tools have unique destinations and local links", () => {
  const items = toolGroups.flatMap((group) => group.items);
  assert.equal(new Set(items.map((item) => item.id)).size, items.length);
  assert.equal(new Set(items.map((item) => item.path)).size, items.length);
  assert.equal(new Set(items.map(toolLocalHref)).size, items.length);
  assert.ok(items.every((item) => item.path.startsWith("/") && toolLocalHref(item).startsWith("#")));
});

test("finance shortcuts open the matching local view", () => {
  const items = toolGroups.flatMap((group) => group.items);
  for (const id of ["transactions", "bills", "loans", "savings", "net-worth", "reports"]) {
    const item = items.find((entry) => entry.id === id);
    assert.ok(item);
    assert.equal(toolLocalHref(item), `#finance/${id}`);
  }
  assert.equal(toolLocalHref(items.find((item) => item.id === "settings")), "#settings");
});
