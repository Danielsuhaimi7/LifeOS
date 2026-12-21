import test from "node:test";
import assert from "node:assert/strict";
import { shiftDay, shiftMonth, monthDays } from "../src/calendar/calendarDates.ts";
import { isEmptyWorkspace, sampleWorkspace } from "../src/local/sampleWorkspace.ts";
import { emptyLocalData } from "../src/local/localModel.ts";

test("calendar dates cross months, years and leap days", () => {
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  assert.equal(shiftMonth("2027-01", -1), "2026-12");
  assert.equal(shiftDay("2028-02-28", 1), "2028-02-29");
  const sunday = monthDays("2027-02");
  const monday = monthDays("2027-02", true);
  assert.equal(sunday.length, 42);
  assert.equal(sunday[0], "2027-01-31");
  assert.equal(monday[0], "2027-02-01");
  assert.ok(sunday.includes("2027-02-28"));
});

test("sample workspace is populated and references its own account", () => {
  assert.equal(isEmptyWorkspace(emptyLocalData()), true);
  const data = sampleWorkspace("2027-01-01");
  assert.equal(isEmptyWorkspace(data), false);
  assert.equal(data.appointments[1].date, "2027-01-03");
  assert.equal(data.transactions[2].date, "2026-12-31");
  assert.ok(data.transactions.every((item) => data.accounts.some((account) => account.id === item.accountId)));
  assert.ok(data.tasks.length && data.notes.length);
});

test("adding samples preserves existing records and does not duplicate examples", async () => {
  const { addSampleWorkspace } = await import("../src/local/sampleWorkspace.ts");
  const data = emptyLocalData();
  data.notes.push({ id: "personal-note", title: "Mine", body: "Keep", kind: "plain", folder: "" });
  assert.ok(addSampleWorkspace(data, "2027-01-01") > 0);
  assert.equal(data.notes[0].title, "Mine");
  data.tasks[0].title = "Edited example";
  assert.equal(addSampleWorkspace(data, "2027-01-02"), 0);
  assert.equal(data.tasks[0].title, "Edited example");
});
