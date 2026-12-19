import test from "node:test";
import assert from "node:assert/strict";
import { billOccurrenceDate, firstUnpaidBillOccurrence, nextBillDate, validBillDate } from "../src/finance/billSchedule.ts";

test("validates real calendar dates", () => {
  assert.equal(validBillDate("2028-02-29"), true);
  assert.equal(validBillDate("2027-02-29"), false);
  assert.equal(validBillDate("2026-13-01"), false);
  assert.equal(validBillDate(""), false);
});

test("monthly and yearly schedules preserve the original day", () => {
  assert.equal(billOccurrenceDate("2027-01-31", "monthly", 1), "2027-02-28");
  assert.equal(billOccurrenceDate("2027-01-31", "monthly", 2), "2027-03-31");
  assert.equal(billOccurrenceDate("2028-02-29", "yearly", 4), "2032-02-29");
});

test("finds the next scheduled date without changing the anchor", () => {
  assert.equal(nextBillDate("2027-01-31", "monthly", "2027-03-01"), "2027-03-31");
  assert.equal(nextBillDate("2027-01-01", "weekly", "2027-01-09"), "2027-01-15");
  assert.equal(nextBillDate("2027-01-01", "weekly", "2027-01-08"), "2027-01-08");
  assert.equal(nextBillDate("2027-01-01", "once", "2027-02-01"), "2027-01-01");
  assert.equal(billOccurrenceDate("2027-01-01", "once", 1), null);
  assert.equal(billOccurrenceDate("2027-01-01", "monthly", -1), null);
});

test("finds the first unpaid occurrence and reopens a reversed payment", () => {
  const paid = new Set(["2027-01-31", "2027-02-28"]);
  assert.deepEqual(firstUnpaidBillOccurrence("2027-01-31", "monthly", paid), { date: "2027-03-31", index: 2 });
  paid.delete("2027-02-28");
  assert.deepEqual(firstUnpaidBillOccurrence("2027-01-31", "monthly", paid), { date: "2027-02-28", index: 1 });
  assert.equal(firstUnpaidBillOccurrence("2027-01-31", "once", paid), null);
  assert.deepEqual(firstUnpaidBillOccurrence("2027-01-31", "once", new Set()), { date: "2027-01-31", index: 0 });
});
