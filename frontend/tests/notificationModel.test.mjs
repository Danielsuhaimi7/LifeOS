import test from "node:test";
import assert from "node:assert/strict";
import { daysBetween, mergeInbox, notificationEvents } from "../src/notifications/notificationModel.ts";

const sources = {
  tasks: [{ id: "t", title: "Review", date: "2027-01-01", done: false }, { id: "done", title: "Done", date: "2027-01-01", done: true }],
  appointments: [{ id: "a", title: "Meeting", date: "2027-01-02" }],
  bills: [{ id: "b", name: "Internet", dueDate: "2027-01-01", frequency: "monthly", archived: false }],
  billPayments: [{ billId: "b", dueDate: "2027-01-01" }],
  loans: [{ id: "l", name: "Car", nextDueDate: "2027-01-04", outstandingPrincipalSen: 100, archived: false }],
};

test("generates due events without repeating paid or completed items", () => {
  const events = notificationEvents(sources, "2027-01-02");
  assert.deepEqual(events.map((item) => item.id), ["task:t:2027-01-01", "appointment:a:2027-01-02", "loan:l:2027-01-04"]);
  assert.equal(events[0].title, "Task overdue");
  assert.equal(daysBetween("2026-12-31", "2027-01-02"), 2);
  assert.ok(Number.isNaN(daysBetween("", "2027-01-02")));
});

test("retains read history and deduplicates repeated events", () => {
  const events = notificationEvents(sources, "2027-01-02");
  const first = mergeInbox([], [...events, events[0]], "2027-01-02T00:00:00Z");
  assert.equal(first.length, 3);
  const read = [{ ...first[0], readAt: "2027-01-02T01:00:00Z" }, ...first.slice(1)];
  const next = mergeInbox(read, events, "2027-01-03T00:00:00Z");
  assert.equal(next, read);
  assert.equal(next[0].readAt, "2027-01-02T01:00:00Z");
});
