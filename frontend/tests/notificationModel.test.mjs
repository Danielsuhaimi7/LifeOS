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

test("expiry tasks notify within three days and stop when completed", () => {
  const tasks = [
    { id: "near", title: "Passport", date: "2027-01-05", done: false, category: " Expiry " },
    { id: "far", title: "Licence", date: "2027-01-06", done: false, category: "expiry" },
    { id: "old", title: "Permit", date: "2027-01-01", done: false, category: "expiry" },
    { id: "closed", title: "Card", date: "2027-01-02", done: true, category: "expiry" },
    { id: "invalid", title: "Invalid", date: "", done: false, category: "expiry" },
  ];
  const events = notificationEvents({ ...sources, tasks, appointments: [], bills: [], loans: [] }, "2027-01-02");
  assert.deepEqual(events.map(({ id, title }) => [id, title]), [
    ["expiry:near:2027-01-05", "Expiry soon"], ["expiry:old:2027-01-01", "Expired"],
  ]);
});

test("updates a due item's status without duplicating it or losing read state", () => {
  const input = { tasks: [], appointments: [], bills: [], billPayments: [], loans: sources.loans };
  const first = mergeInbox([], notificationEvents(input, "2027-01-02"), "first");
  const read = [{ ...first[0], readAt: "read" }, first[0]];
  const next = mergeInbox(read, notificationEvents(input, "2027-01-05"), "later");
  assert.equal(next.length, 1);
  assert.equal(next[0].title, "Loan payment overdue");
  assert.equal(next[0].readAt, "read");
  assert.equal(next[0].createdAt, "first");
});
