import test from "node:test";
import assert from "node:assert/strict";
import { homeWidgets, moveHomeWidget, parseHomeWidgetOrder } from "../src/settings/homeWidgetOrder.ts";

test("widget orders retain valid choices and restore missing widgets", () => {
  assert.deepEqual(parseHomeWidgetOrder(["upcoming", "upcoming", "unknown", "finance"]), ["upcoming", "finance", "tasks", "transactions"]);
  assert.deepEqual(parseHomeWidgetOrder(null), [...homeWidgets]);
});

test("widgets move without mutating the original order", () => {
  const order = [...homeWidgets];
  assert.deepEqual(moveHomeWidget(order, 2, -1), ["finance", "upcoming", "tasks", "transactions"]);
  assert.deepEqual(moveHomeWidget(order, 0, -1), order);
  assert.deepEqual(order, [...homeWidgets]);
});
